// src/components/studio/basicLabEditor.ts
/**
 * Strictly lazy-loaded BBC BASIC II & Classic BASIC Editor for Lumina Cartridge Studio.
 * Loaded on demand only when the "BBC BASIC" template tab is active (0 KB initial SPA boot).
 */
import type { BasicLabCartridgeSpec } from '../../services/skillCartridgeCompilers';
import {
  bindCommonMetadata,
  esc,
  renderCommonMetadataHtml,
  type StudioEditorContext,
} from './studioEditorContext';

const BASIC_STARTER_SNIPPETS: Array<{
  id: string;
  label: string;
  dialect: 'bbc-basic' | 'classic-basic';
  title: string;
  code: string;
}> = [
  {
    id: 'rainbow-spiro',
    label: 'MODE 1 Vector Spirograph',
    dialect: 'bbc-basic',
    title: 'BBC BASIC Vector Spirograph',
    code: [
      '10 MODE 1',
      '20 GCOL 0,3 : CLG',
      '30 PRINT "=== BBC BASIC VECTOR LAB ==="',
      '40 FOR I = 0 TO 360 STEP 15',
      '50   R = I * 3.14159 / 180',
      '60   X = 640 + INT(COS(R) * 320)',
      '70   Y = 460 + INT(SIN(R) * 260)',
      '80   GCOL 0, (I MOD 3) + 1',
      '90   MOVE 640, 460 : DRAW X, Y',
      '100 NEXT I',
      '110 SOUND 1, -15, 53, 8',
      '120 END',
    ].join('\n'),
  },
  {
    id: 'ceefax-teletext',
    label: 'MODE 7 Teletext Banner',
    dialect: 'bbc-basic',
    title: 'MODE 7 Teletext Class Bulletin',
    code: [
      '10 MODE 7',
      '20 PRINT CHR$(134); "=== ST JOSEPHS COMPUTING LAB ==="',
      '30 PRINT CHR$(131); "ACORN BBC MODEL B (ZERO-ROM VM)"',
      '40 PRINT',
      '50 FOR N = 1 TO 6',
      '60   PRINT CHR$(130); N; " SQUARED = "; N * N',
      '70 NEXT N',
      '80 PRINT',
      '90 PRINT CHR$(135); "EDIT CODE ON THE LEFT & RUN!"',
      '100 SOUND 1, -15, 101, 10',
      '110 END',
    ].join('\n'),
  },
  {
    id: 'times-table-quiz',
    label: 'Interactive INPUT Quiz',
    dialect: 'bbc-basic',
    title: 'BBC BASIC Times-Tables Drill',
    code: [
      '10 MODE 7',
      '20 PRINT CHR$(134); "TIMES TABLES DRILL"',
      '30 A = 7 : B = 6',
      '40 PRINT "WHAT IS "; A; " X "; B; "?"',
      '50 INPUT "YOUR ANSWER: ", G',
      '60 IF G = A * B THEN PRINT CHR$(130); "CORRECT! WELL DONE!" : SOUND 1, -15, 101, 10 : END',
      '70 PRINT CHR$(129); "TRY AGAIN! ANSWER IS "; A * B',
      '80 SOUND 1, -15, 40, 12',
      '90 END',
    ].join('\n'),
  },
  {
    id: 'classic-sine',
    label: 'Classic BASIC Sine Plot',
    dialect: 'classic-basic',
    title: 'Classic BASIC Sine Wave',
    code: [
      '10 REM CLASSIC SCHOOL BASIC SINE WAVE',
      '20 PRINT "CLASSIC BASIC SINE WAVE"',
      '30 FOR X = 0 TO 18',
      '40   Y = INT(15 + 12 * SIN(X * 0.35))',
      '50   PRINT TAB(Y); "*"',
      '60 NEXT X',
      '70 PRINT "DONE!"',
      '80 END',
    ].join('\n'),
  },
];

export function renderBasicLabForm(
  spec: BasicLabCartridgeSpec,
  ctx: StudioEditorContext
): void {
  const snippetButtons = BASIC_STARTER_SNIPPETS.map(
    (s) =>
      `<button type="button" class="studio-mini-btn" data-basic-snippet="${esc(s.id)}">${esc(s.label)}</button>`
  ).join('');

  ctx.formHostEl.innerHTML = `
    ${renderCommonMetadataHtml(
      spec,
      `
        <div class="studio-field">
          <label class="studio-label" for="studio-basic-dialect">BASIC Dialect</label>
          <select id="studio-basic-dialect" class="studio-input">
            <option value="bbc-basic"${spec.dialect === 'bbc-basic' ? ' selected' : ''}>BBC BASIC II (Acorn MOS / VDU / SOUND)</option>
            <option value="classic-basic"${spec.dialect === 'classic-basic' ? ' selected' : ''}>Classic BASIC (Dartmouth / School BASIC)</option>
          </select>
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-basic-author">Author / Class Credit</label>
          <input id="studio-basic-author" class="studio-input" type="text" maxlength="28" value="${esc(spec.author || 'Lumina Studio')}" />
        </div>
      `
    )}

    <div class="studio-item-block">
      <div class="studio-item-bar">
        <span class="studio-item-index">Starter Programs</span>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        ${snippetButtons}
      </div>
    </div>

    <div class="studio-item-block">
      <div class="studio-item-bar">
        <span class="studio-item-index">BASIC Program Listing (Live Pure-SVG Microvite CRT)</span>
        <button type="button" id="studio-basic-renumber" class="studio-mini-btn">Renumber 10, 20…</button>
      </div>
      <textarea
        id="studio-basic-source"
        class="studio-textarea"
        rows="15"
        spellcheck="false"
        style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.84rem; line-height: 1.48; tab-size: 2;"
        aria-label="BBC BASIC source listing"
      >${esc(spec.basicSource)}</textarea>
      <p class="studio-pane-hint" style="margin:6px 0 0;">
        Supports <code>MODE 0–7</code>, <code>PRINT</code>, <code>INPUT</code>, <code>FOR..NEXT</code>, <code>REPEAT..UNTIL</code>, <code>DEF PROC/FN</code>, <code>MOVE</code>/<code>DRAW</code>/<code>PLOT</code>, <code>GCOL</code>, <code>VDU 23</code> UDGs, and <code>SOUND</code> — 0 copyrighted ROMs, 100% offline.
      </p>
    </div>
  `;

  bindCommonMetadata(ctx, spec);

  const dialectEl = ctx.formHostEl.querySelector<HTMLSelectElement>('#studio-basic-dialect');
  const authorEl = ctx.formHostEl.querySelector<HTMLInputElement>('#studio-basic-author');
  const sourceEl = ctx.formHostEl.querySelector<HTMLTextAreaElement>('#studio-basic-source');

  dialectEl?.addEventListener('change', () => {
    spec.dialect = dialectEl.value === 'classic-basic' ? 'classic-basic' : 'bbc-basic';
    ctx.compileNow(true);
  });

  authorEl?.addEventListener('input', () => {
    spec.author = authorEl.value;
    ctx.scheduleCompile();
  });

  sourceEl?.addEventListener('input', () => {
    spec.basicSource = sourceEl.value;
    ctx.scheduleCompile();
  });

  ctx.formHostEl.querySelectorAll<HTMLButtonElement>('[data-basic-snippet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const found = BASIC_STARTER_SNIPPETS.find((s) => s.id === btn.dataset.basicSnippet);
      if (!found) return;
      spec.title = found.title;
      spec.dialect = found.dialect;
      spec.basicSource = found.code;
      ctx.renderForm();
      ctx.compileNow(true);
      ctx.setStatus(`Loaded "${found.label}" onto the Microvite CRT.`);
    });
  });

  ctx.formHostEl.querySelector<HTMLButtonElement>('#studio-basic-renumber')?.addEventListener('click', () => {
    const rawLines = spec.basicSource.split(/\r?\n/).filter((l) => l.trim().length > 0);
    spec.basicSource = rawLines
      .map((l, idx) => `${(idx + 1) * 10} ${l.replace(/^\s*\d+\s*/, '')}`)
      .join('\n');
    if (sourceEl) sourceEl.value = spec.basicSource;
    ctx.compileNow(true);
    ctx.setStatus(`Renumbered ${rawLines.length} BASIC lines (10..${rawLines.length * 10}).`);
  });
}
