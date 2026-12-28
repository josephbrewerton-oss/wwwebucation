#!/usr/bin/env python3
"""
scripts/build-player-zip.py

Packages offline Lumina Vector Player release bundles into release-bundles/
(outside static/ and dist/ so Vite never copies pre-compressed zips into the
live web build).

Modes:
  --mode slim  -> release-bundles/lumina-player-seeds.zip
                  Minimal parish / air-gapped offline bundle: core player runtime
                  (no SWF/PICO-8 emulators, no .wat sources) + cartridge-seeds/
                  + cryptographic checksum & manifest digest registries.
  --mode full  -> release-bundles/lumina-vector-player.zip
                  Full offline curriculum suite: complete standalone player +
                  all compiled bytecode/*.astb + cartridges/*.svg (no redundant
                  .ast source duplicates unless --include-ast is set) +
                  checksums & manifest digests.
  --mode all   -> Builds both slim and full release bundles (default).
"""

import argparse
import hashlib
import os
import zipfile

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC_DIR = os.path.join(ROOT_DIR, 'static')
PLAYER_DIR = os.path.join(STATIC_DIR, 'player')
CARTRIDGES_DIR = os.path.join(STATIC_DIR, 'cartridges')
BYTECODE_DIR = os.path.join(STATIC_DIR, 'bytecode')
SEEDS_DIR = os.path.join(ROOT_DIR, 'cartridge-seeds')
CHECKSUMS_FILE = os.path.join(STATIC_DIR, 'cartridge-checksums.json')
DIGESTS_FILE = os.path.join(STATIC_DIR, 'manifest-digests.json')
DEFAULT_OUT_DIR = os.path.join(ROOT_DIR, 'release-bundles')

# Heavy optional retro/legacy emulators excluded from the slim parish/seeds bundle
SLIM_EXCLUDED_PREFIXES = (
    'ast-avm1-',
    'ast-avm2-',
    'ast-swf-',
    'ast-pico8-',
)


def _add_file(zf: zipfile.ZipFile, seen: set, full_path: str, arcname: str) -> int:
    arc = arcname.replace('\\', '/')
    if arc in seen or not os.path.isfile(full_path):
        return 0
    zf.write(full_path, arcname=arc)
    seen.add(arc)
    return 1


def _should_skip_player_file(rel_path: str, filename: str, slim: bool) -> bool:
    if filename.endswith('.zip') or filename.endswith('.tmp') or filename.endswith('.wat'):
        return True
    if slim:
        if filename == 'package.json':
            return True
        if filename.startswith(SLIM_EXCLUDED_PREFIXES):
            return True
    return False


def build_slim_bundle(out_dir: str) -> str:
    os.makedirs(out_dir, exist_ok=True)
    out_zip = os.path.join(out_dir, 'lumina-player-seeds.zip')
    temp_zip = out_zip + '.tmp'
    if os.path.exists(temp_zip):
        os.remove(temp_zip)

    count = 0
    seen = set()
    with zipfile.ZipFile(temp_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        # 1. Core standalone Lumina Player runtime (excluding retro emulators & .wat sources)
        for root, _dirs, files in os.walk(PLAYER_DIR):
            for file in sorted(files):
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, PLAYER_DIR)
                if _should_skip_player_file(rel_path, file, slim=True):
                    continue
                count += _add_file(zf, seen, full_path, rel_path)

        # 2. Seed cartridges (cartridge-seeds/ -> seeds/, compiled .astb + .svg + docs)
        if os.path.isdir(SEEDS_DIR):
            for file in sorted(os.listdir(SEEDS_DIR)):
                if file.endswith(('.astb', '.svg', '.json', '.md')):
                    count += _add_file(zf, seen, os.path.join(SEEDS_DIR, file), os.path.join('seeds', file))

        # 3. Verification registries
        count += _add_file(zf, seen, CHECKSUMS_FILE, 'cartridge-checksums.json')
        count += _add_file(zf, seen, DIGESTS_FILE, 'manifest-digests.json')

    os.replace(temp_zip, out_zip)
    print(f'✅ Slim parish/offline bundle: {out_zip} ({count} files, {os.path.getsize(out_zip):,} bytes)')
    return out_zip


def build_full_bundle(out_dir: str, include_ast: bool = False) -> str:
    os.makedirs(out_dir, exist_ok=True)
    out_zip = os.path.join(out_dir, 'lumina-vector-player.zip')
    temp_zip = out_zip + '.tmp'
    if os.path.exists(temp_zip):
        os.remove(temp_zip)

    count = 0
    seen = set()
    with zipfile.ZipFile(temp_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        # 1. Complete standalone player runtime (excluding .wat sources and zips)
        for root, _dirs, files in os.walk(PLAYER_DIR):
            for file in sorted(files):
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, PLAYER_DIR)
                if _should_skip_player_file(rel_path, file, slim=False):
                    continue
                count += _add_file(zf, seen, full_path, rel_path)

        # 2. Compiled bytecode store (static/bytecode/*.astb -> bytecode/)
        compiled_ids = set()
        if os.path.isdir(BYTECODE_DIR):
            for file in sorted(os.listdir(BYTECODE_DIR)):
                if file.endswith('.astb'):
                    compiled_ids.add(file[:-5])
                    count += _add_file(zf, seen, os.path.join(BYTECODE_DIR, file), os.path.join('bytecode', file))

        # 3. Vector stages (static/cartridges/*.svg -> cartridges/; skip redundant .ast when .astb exists)
        if os.path.isdir(CARTRIDGES_DIR):
            for file in sorted(os.listdir(CARTRIDGES_DIR)):
                if file.endswith('.svg'):
                    count += _add_file(zf, seen, os.path.join(CARTRIDGES_DIR, file), os.path.join('cartridges', file))
                elif file.endswith('.ast') and (include_ast or file[:-4] not in compiled_ids):
                    count += _add_file(zf, seen, os.path.join(CARTRIDGES_DIR, file), os.path.join('cartridges', file))

        # 4. Verification registries
        count += _add_file(zf, seen, CHECKSUMS_FILE, 'cartridge-checksums.json')
        count += _add_file(zf, seen, DIGESTS_FILE, 'manifest-digests.json')

    os.replace(temp_zip, out_zip)
    print(f'✅ Full offline suite bundle:  {out_zip} ({count} files, {os.path.getsize(out_zip):,} bytes)')
    return out_zip


def write_checksums(out_dir: str, paths: list[str]) -> str:
    sums_path = os.path.join(out_dir, 'SHA256SUMS.txt')
    lines = []
    for p in paths:
        h = hashlib.sha256()
        with open(p, 'rb') as fh:
            for chunk in iter(lambda: fh.read(65536), b''):
                h.update(chunk)
        lines.append(f'{h.hexdigest()}  {os.path.basename(p)}\n')
    with open(sums_path, 'w', encoding='utf-8') as fh:
        fh.writelines(lines)
    print(f'🔒 Wrote {sums_path}')
    return sums_path


def verify_bundles(out_dir: str, paths: list[str], sums_path: str) -> None:
    import json
    import re

    # 1. Verify SHA256SUMS.txt matches built archives byte-for-byte
    recorded = {}
    with open(sums_path, 'r', encoding='utf-8') as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            digest, fname = line.split(None, 1)
            recorded[fname.strip()] = digest.strip()

    for p in paths:
        fname = os.path.basename(p)
        if fname not in recorded:
            raise SystemExit(f'❌ {fname} missing from {sums_path}')
        actual = hashlib.sha256(open(p, 'rb').read()).hexdigest()
        if actual != recorded[fname]:
            raise SystemExit(f'❌ SHA-256 mismatch for {fname}: expected {recorded[fname]}, got {actual}')

        # 2. Verify internal manifest-digests.json & cartridge-checksums.json parity
        with zipfile.ZipFile(p, 'r') as zf:
            names = set(zf.namelist())
            md = json.loads(zf.read('manifest-digests.json'))
            cs = json.loads(zf.read('cartridge-checksums.json'))

            for key, expected_prefix in md.get('files', {}).items():
                if key.startswith('player/'):
                    arc = key[len('player/'):]
                    if arc in names:
                        got = hashlib.sha256(zf.read(arc)).hexdigest()[:16]
                        if got != expected_prefix:
                            raise SystemExit(f'❌ {fname}: {arc} digest drift ({got} != {expected_prefix})')

            if fname == 'lumina-vector-player.zip':
                for cid, entry in cs.get('cartridges', {}).items():
                    arc = f'bytecode/{cid}.astb'
                    if arc not in names:
                        raise SystemExit(f'❌ {fname}: missing compiled {arc}')
                    exp = entry.get('astbSha256') or entry.get('bytecodeSha256')
                    if exp:
                        got = hashlib.sha256(zf.read(arc)).hexdigest()
                        if got != exp:
                            raise SystemExit(f'❌ {fname}: {arc} SHA-256 mismatch')

            # 3. Verify player-ui.js fallback asset name matches canonical full archive name
            if 'player-ui.js' in names:
                pui = zf.read('player-ui.js').decode('utf-8', errors='replace')
                m = re.search(r"releaseZipUrl\s*=\s*'([^']+)'", pui)
                if not m or not m.group(1).endswith('/lumina-vector-player.zip'):
                    raise SystemExit(f'❌ {fname}: player-ui.js releaseZipUrl does not target /lumina-vector-player.zip')

    print(f'✅ Verified {len(paths)} bundle(s): SHA256SUMS.txt, manifest-digests.json, cartridge-checksums.json & fallback URL all in sync.')


def main():
    parser = argparse.ArgumentParser(description='Build Lumina Player offline release bundles into release-bundles/')
    parser.add_argument('--mode', choices=('slim', 'full', 'all'), default='all')
    parser.add_argument('--out-dir', default=DEFAULT_OUT_DIR)
    parser.add_argument('--include-ast', action='store_true', help='Also pack raw .ast sources into full bundle')
    parser.add_argument('--verify', action='store_true', help='Verify SHA256SUMS.txt and internal digest/checksum parity')
    args = parser.parse_args()

    built = []
    if args.mode in ('slim', 'all'):
        built.append(build_slim_bundle(args.out_dir))
    if args.mode in ('full', 'all'):
        built.append(build_full_bundle(args.out_dir, include_ast=args.include_ast))
    if built:
        sums_path = write_checksums(args.out_dir, built)
        if args.verify:
            verify_bundles(args.out_dir, built, sums_path)


if __name__ == '__main__':
    main()
