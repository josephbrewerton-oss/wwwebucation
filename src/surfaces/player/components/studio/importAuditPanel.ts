// src/components/studio/importAuditPanel.ts
/**
 * Lazy-loaded Import / Remix & Live Preflight Audit Panel for Lumina Cartridge Studio
 *
 * Loaded strictly on demand so 0 bytes are added to the initial SPA boot shell.
 * Capabilities:
 *  1. Import local `.astb` binary, `.ast` + `.svg` pair, or `.ast.svg` single-file capsule
 *  2. Remix any of the 99 built-in curriculum cartridges or Local Vault custom cartridges
 *  3. Run real `verifyCartridge()` preflight audit (exact `.astb` bytes, SVG target cross-check,
 *     checkpoint/gesture counts, BSL readiness, and Lumina version badge)
 */
import { PRESET_OPTIONS } from '../../data/generatedScenes';
import { getCustomCartridges, getCartridge } from '../../../../services/cartridgeStore';
import { UNIFIED_CARTRIDGE_ACCEPT } from '../../services/cartridgeImporter';
import { getVaultCartridge } from '../../../../services/dbStore';
import { getAssetUrl } from '../../../../utils/url';
import { decompileBytecodeToScene, compileAstTextToBytecode } from '../../../../utils/astBytecode';
import { verifyCartridge, type CartridgeVerificationReport } from '../../../../engine/cartridgeVerifier';
import { esc } from './studioEditorContext';

export interface ImportedCartridgePayload {
  id: string;
  title: string;
  stage: string;
  astText: string;
  svgText: string;
  sourceLabel: string;
}

export interface ImportAuditPanelContext {
  bodyEl: HTMLDivElement;
  getCompiledSnapshot: () => { id: string; title: string; astText: string; svgText: string } | null;
  onImportCartridge: (payload: ImportedCartridgePayload) => void;
  setStatus: (msg: string, isError?: boolean) => void;
}

/**
 * Reconstructs clean `.ast` text from a decoded `.astb` scene when the binary
 * does not carry raw source text, preserving vars, shapes, motions, bindings,
 * keyframes, checkpoints, and assessment metadata.
 */
function reconstructAstFromDecodedScene(scene: ReturnType<typeof decompileBytecodeToScene>): string {
  const s = scene as Record<string, any>;
  const escStr = (v: unknown) => String(v ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ');
  const engineVer = String(s.engineVersion || '2.7.0');
  const lines: string[] = [
    `;; Cartridge: ${escStr(scene.title || scene.id)} (${escStr(scene.id || 'imported')})`,
    `;; Stage: ${escStr(scene.stage || 'IMPORTED .ASTB')} | Engine: Lumina v${escStr(engineVer)}`,
    `;; Decompiled from binary .astb inside Lumina Cartridge Studio`,
    `(:scene :id "${escStr(scene.id || 'imported-cartridge')}"`,
    `  :engine-version "${escStr(engineVer)}"`,
    `  :title "${escStr(scene.title || 'Imported Cartridge')}"`,
    `  :stage "${escStr(scene.stage || 'IMPORTED')}"`,
    `  :type "${escStr(scene.type || 'Sim')}"`,
    `  :duration ${Number(scene.duration || 10)}`,
  ];

  if (Array.isArray(s.skills) && s.skills.length > 0) {
    for (const sk of s.skills) {
      const paramPairs = Object.entries(sk.params || {})
        .map(([k, v]) => `:${k} ${typeof v === 'number' || typeof v === 'boolean' ? v : `"${escStr(v)}"`}`)
        .join(' ');
      lines.push(`  (:use-skill "${escStr(sk.id)}"${paramPairs ? ' ' + paramPairs : ''})`);
    }
  }

  const varEntries = Object.entries(scene.vars || {});
  if (varEntries.length > 0) {
    lines.push('  (:vars');
    for (const [k, v] of varEntries) {
      const valLit = typeof v === 'number' || typeof v === 'boolean' ? String(v) : `"${escStr(v)}"`;
      lines.push(`    (:var :name "${escStr(k)}" :val ${valLit})`);
    }
    lines.push('  )');
  }

  if (Array.isArray(s.shapes) && s.shapes.length > 0) {
    lines.push('  (:shapes');
    for (const sh of s.shapes) {
      const kind = String(sh.kind || sh.shape || 'card');
      const attrs = Object.entries(sh)
        .filter(([k, v]) => k !== 'kind' && k !== 'shape' && v != null && v !== '')
        .map(([k, v]) => `:${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())} ${typeof v === 'number' || typeof v === 'boolean' ? v : `"${escStr(v)}"`}`)
        .join(' ');
      lines.push(`    (:use-shape "${escStr(kind)}"${attrs ? ' ' + attrs : ''})`);
    }
    lines.push('  )');
  }

  if (Array.isArray(s.motions) && s.motions.length > 0) {
    lines.push('  (:motions');
    for (const m of s.motions) {
      const kind = String(m.kind || m.motion || 'oscillate');
      const attrs = Object.entries(m)
        .filter(([k, v]) => k !== 'kind' && k !== 'motion' && v != null && v !== '')
        .map(([k, v]) => `:${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())} ${typeof v === 'number' || typeof v === 'boolean' ? v : `"${escStr(v)}"`}`)
        .join(' ');
      lines.push(`    (:use-motion "${escStr(kind)}"${attrs ? ' ' + attrs : ''})`);
    }
    lines.push('  )');
  }

  if (s.controls && typeof s.controls === 'object') {
    const ctrlEntries = Object.entries(s.controls)
      .filter(([, v]) => v === true || v === false || v === 'on' || v === 'off')
      .map(([k, v]) => `(:${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())} ${v === true || v === 'on' ? ':on' : ':off'})`);
    if (ctrlEntries.length > 0) {
      lines.push(`  (:controls ${ctrlEntries.join(' ')})`);
    }
  }

  if (typeof s.bbcVm === 'string' && s.bbcVm) {
    lines.push(`  (:bbc-vm "${escStr(s.bbcVm)}")`);
  }
  if (typeof s.pico8Vm === 'string' && s.pico8Vm) {
    lines.push(`  (:pico8-vm "${escStr(s.pico8Vm)}")`);
  }
  if (typeof s.swfVm === 'string' && s.swfVm) {
    lines.push(`  (:swf-vm "${escStr(s.swfVm)}")`);
  }

  if (Array.isArray(s.subtitles) && s.subtitles.length > 0) {
    lines.push('  (:subtitles');
    for (const sub of s.subtitles) {
      const en = sub.en || sub.text || '';
      const es = sub.es ? ` :es "${escStr(sub.es)}"` : '';
      lines.push(`    (:start ${Number(sub.start ?? 0).toFixed(2)} :end ${Number(sub.end ?? 1).toFixed(2)} :en "${escStr(en)}"${es})`);
    }
    lines.push('  )');
  }

  if (Array.isArray(scene.keyframes) && scene.keyframes.length > 0) {
    lines.push('  (:keyframes');
    for (const kf of scene.keyframes) {
      lines.push(`    (:t ${Number(kf.t ?? 0).toFixed(2)} :title "${escStr(kf.title || '')}" :rule "${escStr(kf.rule || '')}")`);
    }
    lines.push('  )');
  }

  if (Array.isArray(s.gestures) && s.gestures.length > 0) {
    lines.push('  (:gestures');
    for (const g of s.gestures) {
      const kind = String(g.type || 'clickable');
      const attrs = Object.entries(g)
        .filter(([k, v]) => k !== 'type' && v != null && v !== '' && typeof v !== 'object')
        .map(([k, v]) => `:${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())} ${typeof v === 'number' || typeof v === 'boolean' ? v : `"${escStr(v)}"`}`)
        .join(' ');
      lines.push(`    (:${escStr(kind)}${attrs ? ' ' + attrs : ''})`);
    }
    lines.push('  )');
  }

  if (Array.isArray(scene.bindings) && scene.bindings.length > 0) {
    lines.push('  (:bindings');
    for (const b of scene.bindings) {
      if (b.attr) {
        lines.push(`    (:target "${escStr(b.target)}" :attr "${escStr(b.attr)}" :expr "${escStr(b.expr)}")`);
      } else {
        lines.push(`    (:target "${escStr(b.target)}" :text "${escStr(b.expr)}")`);
      }
    }
    lines.push('  )');
  }

  if (scene.assessment) {
    lines.push(
      `  (:assessment :pass-mark ${Number(scene.assessment.passMark ?? 80)} :summary ${scene.assessment.summary !== false ? 'true' : 'false'})`
    );
  }

  const cps = scene.checkpoints || s.interactive?.checkpoints || [];
  if (Array.isArray(cps) && cps.length > 0) {
    lines.push('  (:interactive\n    (:checkpoints');
    for (const cp of cps) {
      const opts = (cp.options || []).map((o: string) => `"${escStr(o)}"`).join(' ');
      lines.push(
        `      (:checkpoint :t ${Number(cp.t ?? 0.5).toFixed(2)} :title "${escStr(cp.title || 'Check')}" :prompt "${escStr(cp.prompt || '')}" :options (${opts}) :answer ${Number(cp.answer ?? 0)} :explanation "${escStr(cp.explanation || '')}")`
      );
    }
    lines.push('    ))');
  }

  lines.push(')');
  return lines.join('\n');
}

function extractCapsuleParts(svgCapsule: string): { astText: string; svgText: string } | null {
  const m = svgCapsule.match(/<script[^>]*type=["']application\/x-ast["'][^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  const astText = m[1].trim();
  const svgText = svgCapsule.replace(m[0], '').trim();
  return { astText, svgText };
}

function parseMetaFromAst(astText: string, fallbackId: string): { id: string; title: string; stage: string } {
  const idMatch = astText.match(/:id\s+"([^"]+)"/);
  const titleMatch = astText.match(/:title\s+"([^"]+)"/);
  const stageMatch = astText.match(/:stage\s+"([^"]+)"/);
  return {
    id: idMatch?.[1] || fallbackId,
    title: titleMatch?.[1] || fallbackId,
    stage: stageMatch?.[1] || 'REMIXED CARTRIDGE',
  };
}

export function runLivePreflightAudit(astText: string, svgText: string): {
  report: CartridgeVerificationReport;
  duoAstbBytes: number;
  engineVersion: string;
} {
  const report = verifyCartridge({ astText, svgText });
  let duoAstbBytes = report.astbBytes;
  try {
    const duoBin = compileAstTextToBytecode(astText, { svgMarkup: svgText });
    duoAstbBytes = duoBin.byteLength;
  } catch {
    // Fallback to report.astbBytes
  }
  const verMatch = astText.match(/:engine-version\s+"([^"]+)"/);
  return {
    report,
    duoAstbBytes,
    engineVersion: verMatch?.[1] || 'legacy',
  };
}

export function renderImportAuditPanelBody(ctx: ImportAuditPanelContext): void {
  const customCarts = getCustomCartridges().filter((c) => c.source !== 'builtin');
  const builtinOpts = PRESET_OPTIONS.map(
    (p) => `<option value="builtin:${esc(p.id)}">[Built-in] ${esc(p.label)} (${esc(p.id)})</option>`
  ).join('');
  const vaultOpts = customCarts
    .map((c) => `<option value="vault:${esc(c.id)}">[Vault] ${esc(c.title)} (${esc(c.id)})</option>`)
    .join('');

  ctx.bodyEl.innerHTML = `
    <div style="display:grid; gap:12px;">
      <!-- 1. Remix Built-in or Vault Cartridge -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Remix Any Curriculum or Vault Cartridge (${PRESET_OPTIONS.length} Built-in · ${customCarts.length} Vault)</span>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          <input id="studio-remix-filter" class="studio-input" type="search" placeholder="Filter by title or slug…" style="width:180px;" />
          <select id="studio-remix-select" class="studio-input" style="flex:1; min-width:210px;">
            <option value="">Choose a cartridge to remix…</option>
            ${vaultOpts}
            ${builtinOpts}
          </select>
          <button type="button" id="studio-remix-open-btn" class="studio-btn studio-btn-primary">Open in Studio</button>
        </div>
      </div>

      <!-- 2. Import Local Cartridge or Media Files -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Import Any Local File (.astb, .ast+.svg, .epub, .ssd/.dsd/.bas, .p8.png, .swf)</span>
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <input id="studio-import-files" type="file" accept="${esc(UNIFIED_CARTRIDGE_ACCEPT)}" multiple class="studio-input" style="flex:1; min-width:220px;" />
          <button type="button" id="studio-import-load-btn" class="studio-btn studio-btn-ghost">Load Selected</button>
        </div>
        <p class="studio-pane-hint" style="margin:4px 0 0;">
          Supports compiled <code>.astb</code>, <code>.ast</code> + <code>.svg</code> duos, <code>.ast.svg</code> capsules, EPUB books, BBC Micro (<code>.ssd</code>/<code>.dsd</code>/<code>.bas</code>), PICO-8 (<code>.p8</code>/<code>.p8.png</code>), and Flash (<code>.swf</code>).
        </p>
      </div>

      <!-- 3. Live Preflight Audit -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Live Preflight Audit (verifyCartridge)</span>
          <button type="button" id="studio-audit-run-btn" class="studio-mini-btn">Re-run Audit</button>
        </div>
        <div id="studio-audit-results" style="margin-top:6px;"></div>
      </div>
    </div>
  `;

  const resultsEl = ctx.bodyEl.querySelector<HTMLDivElement>('#studio-audit-results')!;
  const remixSelect = ctx.bodyEl.querySelector<HTMLSelectElement>('#studio-remix-select')!;
  const remixFilter = ctx.bodyEl.querySelector<HTMLInputElement>('#studio-remix-filter')!;
  const fileInput = ctx.bodyEl.querySelector<HTMLInputElement>('#studio-import-files')!;

  const allOptionsMeta = [
    ...customCarts.map((c) => ({ value: `vault:${c.id}`, label: `[Vault] ${c.title} (${c.id})` })),
    ...PRESET_OPTIONS.map((p) => ({ value: `builtin:${p.id}`, label: `[Built-in] ${p.label} (${p.id})` })),
  ];

  remixFilter.addEventListener('input', () => {
    const q = remixFilter.value.trim().toLowerCase();
    const filtered = q
      ? allOptionsMeta.filter((o) => o.label.toLowerCase().includes(q))
      : allOptionsMeta;
    remixSelect.innerHTML =
      `<option value="">Matching cartridges (${filtered.length})…</option>` +
      filtered.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
  });

  function renderAuditResults() {
    const snap = ctx.getCompiledSnapshot();
    if (!snap || !snap.astText) {
      resultsEl.innerHTML = '<p class="studio-pane-hint">Compile or import a cartridge to run preflight checks.</p>';
      return;
    }
    const { report, duoAstbBytes, engineVersion } = runLivePreflightAudit(snap.astText, snap.svgText);
    const kb = (duoAstbBytes / 1024).toFixed(1);
    const hasSubtitlesOrSpeech = /:subtitles|:speak|\bnotes\b|aria-label/i.test(snap.astText + snap.svgText);
    const statusColor = report.ok
      ? report.warnings.length === 0
        ? '#10b981'
        : '#f59e0b'
      : '#f43f5e';
    const statusText = report.ok
      ? report.warnings.length === 0
        ? 'PASS · Ready to Publish'
        : `PASS WITH ${report.warnings.length} NOTICE${report.warnings.length === 1 ? '' : 'S'}`
      : `BLOCKED · ${report.errors.length} ERROR${report.errors.length === 1 ? '' : 'S'}`;

    const vmBadge = report.hostedVm
      ? report.hostedVm === 'bbc-vm'
        ? 'BBC Micro VM · '
        : report.hostedVm === 'pico8-vm'
          ? 'PICO-8 VM · '
          : 'Flash SWF VM · '
      : '';

    resultsEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding:6px 8px; border-radius:6px; border:1px solid ${statusColor}; background:rgba(15,23,42,0.06);">
        <strong style="color:${statusColor}; font-size:0.8rem;">${esc(statusText)}</strong>
        <span class="studio-pane-hint">
          Lumina ${esc(engineVersion)} · ${esc(vmBadge)}<strong>${kb} KB</strong> .astb duo ·
          ${report.counts.svgIds} SVG IDs · ${report.counts.bindings} bindings ·
          ${report.counts.gestures} gestures · ${report.counts.checkpoints} checkpoints ·
          BSL/TTS ${hasSubtitlesOrSpeech ? 'Ready' : 'Add notes'}
        </span>
      </div>
      ${
        report.errors.length > 0
          ? `<ul style="margin:6px 0 0 16px; color:#dc2626; font-size:0.78rem;">${report.errors
              .map((e) => `<li>${esc(e)}</li>`)
              .join('')}</ul>`
          : ''
      }
      ${
        report.missingTargets.length > 0
          ? `<p style="margin:6px 0 0; color:#dc2626; font-size:0.76rem;">Missing SVG target IDs: ${report.missingTargets
              .map((t) => `<code>${esc(t)}</code>`)
              .join(', ')}</p>`
          : ''
      }
      ${
        report.warnings.length > 0
          ? `<ul style="margin:6px 0 0 16px; color:#b45309; font-size:0.76rem;">${report.warnings
              .map((w) => `<li>${esc(w)}</li>`)
              .join('')}</ul>`
          : ''
      }
    `;
  }

  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-audit-run-btn')?.addEventListener('click', renderAuditResults);

  // Open built-in or vault cartridge for remixing
  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-remix-open-btn')?.addEventListener('click', () => {
    const val = remixSelect.value;
    if (!val) {
      ctx.setStatus('Select a cartridge from the list first.', true);
      return;
    }
    const [source, id] = val.split(':');
    if (source === 'vault') {
      const memCart = getCartridge(id);
      void Promise.resolve(memCart?.astSource ? memCart : getVaultCartridge(id))
        .then((cart) => {
          if (!cart || !cart.astSource) {
            ctx.setStatus(`Vault cartridge "${id}" has no editable AST source.`, true);
            return;
          }
          ctx.onImportCartridge({
            id: `${cart.id}-remix`,
            title: `${cart.title} (Remix)`,
            stage: cart.stage || 'VAULT REMIX',
            astText: cart.astSource,
            svgText: cart.svgMarkup || '',
            sourceLabel: `Vault Remix: ${cart.title}`,
          });
          renderAuditResults();
        })
        .catch((err) => ctx.setStatus(`Could not load Vault cartridge: ${err?.message || 'error'}`, true));
      return;
    }

    const preset = PRESET_OPTIONS.find((p) => p.id === id);
    const astUrl = getAssetUrl(`cartridges/${id}.ast`);
    const svgUrl = getAssetUrl(`cartridges/${id}.svg`);
    ctx.setStatus(`Loading "${preset?.label || id}" for remix…`);
    void Promise.all([
      fetch(astUrl).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`Missing ${id}.ast`)))),
      fetch(svgUrl).then((r) => (r.ok ? r.text() : '')),
    ])
      .then(([astText, svgText]) => {
        ctx.onImportCartridge({
          id: `${id}-remix`,
          title: `${preset?.label || id} (Remix)`,
          stage: preset?.stage || 'REMIX',
          astText,
          svgText,
          sourceLabel: `Built-in Remix: ${preset?.label || id}`,
        });
        renderAuditResults();
      })
      .catch((err) => ctx.setStatus(`Could not load "${id}": ${err?.message || 'error'}`, true));
  });

  // Load local .astb / .ast + .svg / .ast.svg OR unified EPUB / BBC / PICO-8 / SWF / JSON files
  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-import-load-btn')?.addEventListener('click', () => {
    const files = Array.from(fileInput.files || []);
    if (!files.length) {
      ctx.setStatus('Choose a cartridge, EPUB, BBC Micro, PICO-8, or SWF file first.', true);
      return;
    }

    const isNativeExt = (name: string) => /\.(?:astb|ast|svg)$/i.test(name);
    const hasUnifiedFormat = files.some((f) => !isNativeExt(f.name));

    if (hasUnifiedFormat) {
      ctx.setStatus(`Importing ${files[0].name} via unified Lumina decoder…`);
      void import('../../services/cartridgeImporter')
        .then(({ importCartridgeFilesWithSaver }) =>
          importCartridgeFilesWithSaver(files, () => {
            // Preview & edit in Studio Remix Mode without mutating Local Vault until user clicks Save
          })
        )
        .then((res) => {
          if (!res) {
            ctx.setStatus('No supported file found.', true);
            return;
          }
          const cart = res.cartridge;
          const astText = cart.astSource || '';
          const svgText =
            cart.svgMarkup ||
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480"><rect width="800" height="480" fill="#0b1120"/></svg>`;
          if (!astText) {
            ctx.setStatus(`Imported "${cart.title}", but it contains no editable AST source.`, true);
            return;
          }
          ctx.onImportCartridge({
            id: cart.id,
            title: cart.title,
            stage: cart.stage || res.formatLabel,
            astText,
            svgText,
            sourceLabel: `${res.formatLabel}: ${files[0].name}`,
          });
          ctx.setStatus(res.summary);
          renderAuditResults();
        })
        .catch((err) => ctx.setStatus(`Import failed: ${err?.message || 'unsupported file'}`, true));
      return;
    }

    const astbFile = files.find((f) => f.name.toLowerCase().endsWith('.astb'));
    if (astbFile) {
      void astbFile
        .arrayBuffer()
        .then((buf) => {
          const decoded = decompileBytecodeToScene(new Uint8Array(buf));
          const svgText =
            (decoded as Record<string, any>).svgMarkup ||
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480"><rect width="800" height="480" fill="#0b1120"/></svg>`;
          const astText = reconstructAstFromDecodedScene(decoded);
          ctx.onImportCartridge({
            id: decoded.id || astbFile.name.replace(/\.astb$/i, ''),
            title: decoded.title || astbFile.name.replace(/\.astb$/i, ''),
            stage: decoded.stage || 'IMPORTED .ASTB',
            astText,
            svgText,
            sourceLabel: `Imported Binary: ${astbFile.name}`,
          });
          renderAuditResults();
        })
        .catch((err) => ctx.setStatus(`Could not decode .astb: ${err?.message || 'invalid binary'}`, true));
      return;
    }

    const astFile = files.find((f) => f.name.toLowerCase().endsWith('.ast'));
    const svgFile = files.find((f) => f.name.toLowerCase().endsWith('.svg'));

    void Promise.all([
      astFile ? astFile.text() : Promise.resolve(''),
      svgFile ? svgFile.text() : Promise.resolve(''),
    ])
      .then(([rawAst, rawSvg]) => {
        let astText = rawAst.trim();
        let svgText = rawSvg.trim();
        if (!astText && svgText) {
          const capsule = extractCapsuleParts(svgText);
          if (capsule) {
            astText = capsule.astText;
            svgText = capsule.svgText;
          }
        }
        if (!astText) {
          ctx.setStatus('Could not find AST source. Select a .astb, .ast.svg capsule, or .ast + .svg pair.', true);
          return;
        }
        if (!svgText) {
          svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480"><rect width="800" height="480" fill="#0b1120"/></svg>`;
        }
        const fallbackId = (astFile || svgFile)!.name.replace(/\.(ast\.svg|ast|svg)$/i, '');
        const meta = parseMetaFromAst(astText, fallbackId);
        ctx.onImportCartridge({
          ...meta,
          astText,
          svgText,
          sourceLabel: `Imported File: ${(astFile || svgFile)!.name}`,
        });
        renderAuditResults();
      })
      .catch((err) => ctx.setStatus(`Could not read file: ${err?.message || 'error'}`, true));
  });

  // Run initial live audit immediately on panel open
  renderAuditResults();
}
