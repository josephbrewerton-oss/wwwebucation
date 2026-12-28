// scripts/compile-ast-bytecode.ts
/**
 * AST Vector Bytecode Compilation Script
 *
 * Compiles all canonical .ast S-Expression cartridges from static/cartridges/
 * into binary-complete, zero-bloat .astb bytecode in static/bytecode/.
 *
 * Uses the single unified parseAstSource() + parsedSceneToBytecodeScene()
 * frontend backed by static/player/ast-parser.js, compacts (:script ...) blocks,
 * validates shapes and Safe Mini-JS scripts at compile time, and caches
 * unchanged cartridges by SHA-256 content + compiler fingerprint.
 */

import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vm from 'node:vm';
import {
  compileSceneToBytecode,
  decompileBytecodeToScene,
  isAstBytecode,
  parseAstSource,
  parsedSceneToBytecodeScene,
} from '../src/utils/astBytecode';
import { lintSafeScripts } from '../src/engine/cartridgeVerifier';

const ROOT_DIR = process.cwd();
const SOURCE_DIR = path.join(ROOT_DIR, 'static', 'cartridges');
const TARGET_DIR = path.join(ROOT_DIR, 'static', 'bytecode');
const CACHE_PATH = path.join(ROOT_DIR, 'node_modules', '.cache', 'lumina-astb-cache.json');
const FORCE_REBUILD = process.argv.includes('--force');

function sha256Hex(data: string | Buffer): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

function computeCompilerFingerprint(): string {
  const compilerFiles = [
    path.join(ROOT_DIR, 'static', 'player', 'ast-parser-gestures.js'),
    path.join(ROOT_DIR, 'static', 'player', 'ast-parser-ext.js'),
    path.join(ROOT_DIR, 'static', 'player', 'ast-parser.js'),
    path.join(ROOT_DIR, 'src', 'utils', 'bytecode', 'astbEncoder.ts'),
    path.join(ROOT_DIR, 'src', 'utils', 'bytecode', 'astbTextCompiler.ts'),
    path.join(ROOT_DIR, 'src', 'utils', 'bytecode', 'astbBinaryExt.ts'),
    path.join(ROOT_DIR, 'src', 'utils', 'bytecode', 't9000ExprCompiler.ts'),
  ];
  const h = crypto.createHash('sha256');
  h.update('lumina-astb-v2-compact-scripts');
  for (const f of compilerFiles) {
    if (fs.existsSync(f)) h.update(fs.readFileSync(f));
  }
  return h.digest('hex').slice(0, 16);
}

interface BuildCache {
  compilerHash: string;
  entries: Record<string, { srcHash: string; binSize: number; type: string }>;
}

function loadBuildCache(compilerHash: string): BuildCache {
  if (FORCE_REBUILD || !fs.existsSync(CACHE_PATH)) {
    return { compilerHash, entries: {} };
  }
  try {
    const raw = JSON.parse(fs.readFileSync(CACHE_PATH, 'utf8')) as BuildCache;
    if (raw && raw.compilerHash === compilerHash && raw.entries && typeof raw.entries === 'object') {
      return raw;
    }
  } catch {
    // Corrupted cache: rebuild cleanly
  }
  return { compilerHash, entries: {} };
}

function saveBuildCache(cache: BuildCache): void {
  try {
    fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
    fs.writeFileSync(CACHE_PATH, JSON.stringify(cache), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

function loadShapePrimitivesRegistry(): { isKnown: (kind: string) => boolean } {
  const primPath = path.join(ROOT_DIR, 'static', 'player', 'ast-primitives.js');
  const primCode = fs.readFileSync(primPath, 'utf8');
  const ctx: any = { console, window: {}, globalThis: {} };
  vm.createContext(ctx);
  vm.runInContext(primCode, ctx);
  const reg = ctx.ASTShapePrimitives || ctx.window.ASTShapePrimitives;
  if (!reg || typeof reg.isKnown !== 'function') {
    throw new Error('Failed to load ASTShapePrimitives from static/player/ast-primitives.js');
  }
  return reg;
}

function run() {
  const tStart = performance.now();
  console.log('[AST Bytecode Compiler] Compiling canonical cartridges to binary-complete .astb payloads...');

  if (!fs.existsSync(SOURCE_DIR)) {
    console.error(`[AST Bytecode Compiler] Source directory not found: ${SOURCE_DIR}`);
    process.exit(1);
  }

  const shapePrimitives = loadShapePrimitivesRegistry();
  const compilerHash = computeCompilerFingerprint();
  const cache = loadBuildCache(compilerHash);
  const nextCacheEntries: BuildCache['entries'] = {};

  const files = fs.readdirSync(SOURCE_DIR);
  const astFiles = files.filter((f) => f.endsWith('.ast')).sort();
  const validAstbNames = new Set(astFiles.map((f) => f.replace(/\.ast$/, '.astb')));

  if (!fs.existsSync(TARGET_DIR)) {
    fs.mkdirSync(TARGET_DIR, { recursive: true });
  } else {
    // Keep static/bytecode/ pure (.astb binaries for active cartridges only)
    for (const existing of fs.readdirSync(TARGET_DIR)) {
      if (!existing.endsWith('.astb') || !validAstbNames.has(existing)) {
        fs.rmSync(path.join(TARGET_DIR, existing), { force: true });
      }
    }
  }

  console.log(`[AST Bytecode Compiler] Found ${astFiles.length} canonical cartridges in ${SOURCE_DIR}`);

  let totalSrcBytes = 0;
  let totalBytecodeBytes = 0;
  let compiledCount = 0;
  let cachedCount = 0;

  for (const astFile of astFiles) {
    const srcPath = path.join(SOURCE_DIR, astFile);
    const id = astFile.replace(/\.ast$/, '');
    const targetAstbPath = path.join(TARGET_DIR, `${id}.astb`);

    const astText = fs.readFileSync(srcPath, 'utf8');
    const srcSize = Buffer.byteLength(astText, 'utf8');
    const srcHash = sha256Hex(astText);
    totalSrcBytes += srcSize;

    const cached = cache.entries[id];
    if (
      !FORCE_REBUILD &&
      cached &&
      cached.srcHash === srcHash &&
      fs.existsSync(targetAstbPath) &&
      fs.statSync(targetAstbPath).size === cached.binSize
    ) {
      totalBytecodeBytes += cached.binSize;
      nextCacheEntries[id] = cached;
      cachedCount++;
      continue;
    }

    try {
      const parsed = parseAstSource(astText);
      const compiledScene = parsedSceneToBytecodeScene(parsed, astText, {
        idOverride: parsed?.id || id,
        titleOverride: parsed?.title || id,
        completeBinary: true,
        compactScripts: true,
      });

      if (Array.isArray(compiledScene.shapes) && compiledScene.shapes.length > 0) {
        for (const sh of compiledScene.shapes) {
          if (!sh || !shapePrimitives.isKnown(sh.kind)) {
            throw new Error(`Unknown shape primitive "${sh?.kind}" in ${id}.ast`);
          }
        }
      }

      const scriptErrors: string[] = [];
      const scriptWarnings: string[] = [];
      lintSafeScripts(compiledScene, scriptErrors, scriptWarnings);
      if (scriptErrors.length > 0) {
        throw new Error(`Script lint failed for ${id}: ${scriptErrors.join('; ')}`);
      }

      const bytecode = compileSceneToBytecode(compiledScene);
      const binBuffer = Buffer.from(bytecode.buffer, bytecode.byteOffset, bytecode.byteLength);

      if (!isAstBytecode(bytecode)) {
        throw new Error(`Magic header validation failed for ${id}`);
      }
      const decompiled = decompileBytecodeToScene(bytecode);
      if (!decompiled.id || !decompiled.title || !decompiled.completeBinary) {
        throw new Error(`Decompilation sanity check failed for ${id}`);
      }
      if (decompiled.bindings.length !== compiledScene.bindings.length) {
        throw new Error(`Binding parity mismatch for ${id}: expected ${compiledScene.bindings.length}, got ${decompiled.bindings.length}`);
      }
      if ((decompiled.computed?.length || 0) !== (compiledScene.computed?.length || 0)) {
        throw new Error(`Computed parity mismatch for ${id}`);
      }
      if ((decompiled.shapes?.length || 0) !== (compiledScene.shapes?.length || 0)) {
        throw new Error(`Shape primitive parity mismatch for ${id}: expected ${compiledScene.shapes?.length || 0}, got ${decompiled.shapes?.length || 0}`);
      }
      if ((decompiled.motions?.length || 0) !== (compiledScene.motions?.length || 0)) {
        throw new Error(`Motion primitive parity mismatch for ${id}: expected ${compiledScene.motions?.length || 0}, got ${decompiled.motions?.length || 0}`);
      }

      fs.writeFileSync(targetAstbPath, binBuffer);

      const binSize = binBuffer.byteLength;
      totalBytecodeBytes += binSize;
      nextCacheEntries[id] = { srcHash, binSize, type: decompiled.type };
      const reduction = ((1 - binSize / srcSize) * 100).toFixed(1);

      console.log(`  ✓ ${id.padEnd(28)} : ${srcSize.toString().padStart(5)} B -> ${binSize.toString().padStart(4)} B (-${reduction}%) [${decompiled.type}]`);
      compiledCount++;
    } catch (err: any) {
      console.error(`  ✗ Error compiling ${id}:`, err.message);
      process.exitCode = 1;
    }
  }

  if (!process.exitCode) {
    saveBuildCache({ compilerHash, entries: nextCacheEntries });
  }

  const elapsedMs = (performance.now() - tStart).toFixed(1);
  const overallReduction = totalSrcBytes > 0
    ? ((1 - totalBytecodeBytes / totalSrcBytes) * 100).toFixed(1)
    : '0';

  console.log(`\n======================================================`);
  console.log(`[AST Bytecode Compiler] Ready: ${compiledCount} compiled, ${cachedCount} cached (${elapsedMs} ms)`);
  console.log(`  Original AST Text:  ${(totalSrcBytes / 1024).toFixed(2)} KB`);
  console.log(`  Compiled Bytecode:  ${(totalBytecodeBytes / 1024).toFixed(2)} KB`);
  console.log(`  Total Savings:      -${overallReduction}% reduction`);
  console.log(`======================================================\n`);
}

run();
