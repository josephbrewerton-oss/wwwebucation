// src/utils/microPdfWriter.ts
// Zero-dependency pure-TypeScript PDF 1.4 A4 Document Synthesizer.
// Uses PDF's Standard 14 Type1 fonts (Helvetica, Helvetica-Bold, Courier, Courier-Bold)
// with WinAnsiEncoding — 0 KB embedded fonts, 0 external libraries, 100% offline.

import type {
  CartridgeDocModel,
  DocUiLabels,
  LabSheetRenderOptions,
} from './cartridgeDocEngine';
import type {
  BookletRenderOptions,
  CompiledBooklet,
} from './bookletDocCompiler';

const A4_W = 595.28;
const A4_H = 841.89;
const MARGIN_X = 42;
const MARGIN_TOP = 44;
const MARGIN_BOTTOM = 44;
const CONTENT_W = A4_W - MARGIN_X * 2;

// Compact WinAnsi (Windows-1252) mapping for Unicode chars U+0080..U+26FF
const WINANSI_SPECIAL: Record<number, number> = {
  0x20ac: 0x80, // €
  0x201a: 0x82, // ‚
  0x0192: 0x83, // ƒ
  0x201e: 0x84, // „
  0x2026: 0x85, // …
  0x2020: 0x86, // †
  0x2021: 0x87, // ‡
  0x02c6: 0x88, // ˆ
  0x2030: 0x89, // ‰
  0x0160: 0x8a, // Š
  0x2039: 0x8b, // ‹
  0x0152: 0x8c, // Œ
  0x017d: 0x8e, // Ž
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201c: 0x93, // “
  0x201d: 0x94, // ”
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x02dc: 0x98, // ˜
  0x2122: 0x99, // ™
  0x0161: 0x9a, // š
  0x203a: 0x9b, // ›
  0x0153: 0x9c, // œ
  0x017e: 0x9e, // ž
  0x0178: 0x9f, // Ÿ
};

// Clean typographic ASCII substitutions for technical/math symbols outside WinAnsi
const SYMBOL_FALLBACKS: Record<string, string> = {
  '→': '->',
  '←': '<-',
  '↔': '<->',
  '⇒': '=>',
  '≥': '>=',
  '≤': '<=',
  '≠': '!=',
  '≈': '~=',
  '∞': 'inf',
  'Ω': 'Ohm',
  'ω': 'w',
  'π': 'pi',
  'Δ': 'd',
  'μ': 'u',
  'µ': 'u',
  '√': 'sqrt',
  '²': '^2',
  '³': '^3',
  '₁': '1',
  '₂': '2',
  '₃': '3',
  '☐': '[ ]',
  '☑': '[x]',
  '✓': '[v]',
  '▸': '>',
  '○': 'o',
};

/**
 * Checks whether a document contains predominantly non-Latin scripts
 * (Arabic, Urdu, Hindi, CJK, Cyrillic, etc.) where OS Print-to-PDF gives better font shaping.
 */
export function hasNonWinAnsiScript(text: string): boolean {
  let nonLatin = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code > 0x024f && !(code in WINANSI_SPECIAL) && !(text[i] in SYMBOL_FALLBACKS)) {
      nonLatin++;
      if (nonLatin >= 8) return true;
    }
  }
  return false;
}

/**
 * Normalizes a string into WinAnsi bytes and escapes PDF string delimiters/octals.
 */
function encodePdfString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const mapped = SYMBOL_FALLBACKS[ch];
    if (mapped) {
      out += encodePdfString(mapped);
      continue;
    }
    const code = raw.charCodeAt(i);
    let byte = 0x3f; // '?'
    if (code >= 0x20 && code <= 0x7e) {
      byte = code;
    } else if (code >= 0xa0 && code <= 0xff) {
      byte = code;
    } else if (code in WINANSI_SPECIAL) {
      byte = WINANSI_SPECIAL[code];
    } else if (code === 0x09 || code === 0x0a || code === 0x0d) {
      byte = 0x20;
    } else {
      // Strip emoji / astral surrogate pairs cleanly without emitting junk '?'
      if (code >= 0xd800 && code <= 0xdfff) continue;
      if (code >= 0x2600 && code <= 0x27bf) continue;
      continue;
    }

    if (byte === 0x28 || byte === 0x29 || byte === 0x5c) {
      out += '\\' + String.fromCharCode(byte);
    } else if (byte < 0x20 || byte > 0x7e) {
      out += '\\' + byte.toString(8).padStart(3, '0');
    } else {
      out += String.fromCharCode(byte);
    }
  }
  return out;
}

/**
 * Approximate proportional width in PDF points for Helvetica / Courier text wrapping.
 */
function measureTextWidth(text: string, fontSize: number, fontKey: PdfFontKey): number {
  if (fontKey === 'F3' || fontKey === 'F4') {
    return text.length * fontSize * 0.6;
  }
  let units = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === 'i' || c === 'l' || c === 'I' || c === '.' || c === ',' || c === ':' || c === ';' || c === '!' || c === '|' || c === "'") {
      units += 0.28;
    } else if (c === ' ' || c === 't' || c === 'f' || c === 'r' || c === 'j' || c === '(' || c === ')') {
      units += 0.34;
    } else if (c === 'm' || c === 'w' || c === 'M' || c === 'W') {
      units += 0.82;
    } else if (c >= 'A' && c <= 'Z') {
      units += 0.66;
    } else if (c >= '0' && c <= '9') {
      units += 0.56;
    } else {
      units += 0.53;
    }
  }
  const boldBoost = fontKey === 'F2' ? 1.05 : 1.0;
  return units * fontSize * boldBoost;
}

function wrapLines(text: string, maxWidth: number, fontSize: number, fontKey: PdfFontKey): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureTextWidth(candidate, fontSize, fontKey) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

type PdfFontKey = 'F1' | 'F2' | 'F3' | 'F4';

function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(2) : '0.00';
}

class MicroPdfBuilder {
  private pages: string[][] = [];
  private currentOps: string[] = [];
  private cursorY = A4_H - MARGIN_TOP;
  private runningHeader = '';
  private runningFooter = '';
  private monoOnly = false;

  constructor(header: string, footer: string, monoOnly: boolean) {
    this.runningHeader = header;
    this.runningFooter = footer;
    this.monoOnly = monoOnly;
    this.newPage(true);
  }

  private color(r: number, g: number, b: number): [number, number, number] {
    if (!this.monoOnly) return [r, g, b];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return [lum, lum, lum];
  }

  setFill(r: number, g: number, b: number) {
    const [cr, cg, cb] = this.color(r, g, b);
    this.currentOps.push(`${fmt(cr)} ${fmt(cg)} ${fmt(cb)} rg`);
  }

  setStroke(r: number, g: number, b: number, lineWidth = 0.7) {
    const [cr, cg, cb] = this.color(r, g, b);
    this.currentOps.push(`${fmt(lineWidth)} w ${fmt(cr)} ${fmt(cg)} ${fmt(cb)} RG`);
  }

  rect(x: number, y: number, w: number, h: number, mode: 'S' | 'f' | 'B' = 'S') {
    this.currentOps.push(`${fmt(x)} ${fmt(y)} ${fmt(w)} ${fmt(h)} re ${mode}`);
  }

  line(x1: number, y1: number, x2: number, y2: number) {
    this.currentOps.push(`${fmt(x1)} ${fmt(y1)} m ${fmt(x2)} ${fmt(y2)} l S`);
  }

  text(str: string, x: number, y: number, size: number, font: PdfFontKey = 'F1') {
    const enc = encodePdfString(str);
    if (!enc) return;
    this.currentOps.push(`BT /${font} ${fmt(size)} Tf ${fmt(x)} ${fmt(y)} Td (${enc}) Tj ET`);
  }

  newPage(isFirst = false) {
    this.currentOps = [];
    this.pages.push(this.currentOps);
    this.cursorY = A4_H - MARGIN_TOP;
    if (!isFirst && this.runningHeader) {
      this.setFill(0.38, 0.44, 0.52);
      this.text(this.runningHeader, MARGIN_X, A4_H - 26, 8, 'F1');
      this.setStroke(0.82, 0.85, 0.89, 0.5);
      this.line(MARGIN_X, A4_H - 31, A4_W - MARGIN_X, A4_H - 31);
      this.cursorY = A4_H - 46;
    }
  }

  ensureSpace(neededHeight: number) {
    if (this.cursorY - neededHeight < MARGIN_BOTTOM + 16) {
      this.newPage(false);
    }
  }

  get y(): number {
    return this.cursorY;
  }

  advance(dy: number) {
    this.cursorY -= dy;
  }

  drawSectionHeading(title: string) {
    this.ensureSpace(32);
    this.advance(6);
    this.setFill(0.06, 0.09, 0.16);
    this.text(title.toUpperCase(), MARGIN_X, this.cursorY, 10.5, 'F2');
    this.setStroke(0.65, 0.72, 0.8, 0.9);
    this.line(MARGIN_X, this.cursorY - 4, A4_W - MARGIN_X, this.cursorY - 4);
    this.advance(16);
  }

  drawWrappedText(
    str: string,
    opts: {
      x?: number;
      maxWidth?: number;
      size?: number;
      lineHeight?: number;
      font?: PdfFontKey;
      color?: [number, number, number];
    } = {}
  ) {
    const x = opts.x ?? MARGIN_X;
    const size = opts.size ?? 9.5;
    const lineHeight = opts.lineHeight ?? size * 1.4;
    const font = opts.font ?? 'F1';
    const maxWidth = opts.maxWidth ?? A4_W - MARGIN_X - x;
    const [r, g, b] = opts.color ?? [0.12, 0.16, 0.23];
    const lines = wrapLines(str, maxWidth, size, font);
    for (const ln of lines) {
      this.ensureSpace(lineHeight + 2);
      this.setFill(r, g, b);
      this.text(ln, x, this.cursorY, size, font);
      this.advance(lineHeight);
    }
  }

  drawCheckbox(x: number, baselineY: number, size = 7.5) {
    this.setStroke(0.25, 0.31, 0.39, 0.75);
    this.rect(x, baselineY - 0.5, size, size, 'S');
  }

  buildBytes(): Uint8Array {
    // Stamp page numbers & running footer onto every page
    const total = this.pages.length;
    for (let i = 0; i < total; i++) {
      const ops = this.pages[i];
      const footY = 24;
      const [sr, sg, sb] = this.color(0.78, 0.82, 0.87);
      const [tr, tg, tb] = this.color(0.39, 0.45, 0.55);
      ops.push(`${fmt(0.5)} w ${fmt(sr)} ${fmt(sg)} ${fmt(sb)} RG`);
      ops.push(`${fmt(MARGIN_X)} ${fmt(footY + 10)} m ${fmt(A4_W - MARGIN_X)} ${fmt(footY + 10)} l S`);
      ops.push(`${fmt(tr)} ${fmt(tg)} ${fmt(tb)} rg`);
      const leftFoot = encodePdfString(this.runningFooter);
      ops.push(`BT /F1 7.5 Tf ${fmt(MARGIN_X)} ${fmt(footY)} Td (${leftFoot}) Tj ET`);
      const pageLabel = encodePdfString(`Page ${i + 1} of ${total}`);
      const pw = measureTextWidth(`Page ${i + 1} of ${total}`, 7.5, 'F2');
      ops.push(`BT /F2 7.5 Tf ${fmt(A4_W - MARGIN_X - pw)} ${fmt(footY)} Td (${pageLabel}) Tj ET`);
    }

    // Object numbering:
    // 1: Catalog, 2: Pages, 3..6: Standard 14 Fonts (F1..F4)
    // For each page i: contentObj = 7 + i*2, pageObj = 8 + i*2
    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    const offsets: number[] = [0]; // index 0 = free entry
    let bytePos = 0;

    const pushBytes = (bytes: Uint8Array) => {
      chunks.push(bytes);
      bytePos += bytes.byteLength;
    };
    const pushStr = (s: string) => pushBytes(encoder.encode(s));

    // Binary PDF 1.4 header
    pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

    const addObj = (id: number, body: string) => {
      offsets[id] = bytePos;
      pushStr(`${id} 0 obj\n${body}\nendobj\n`);
    };

    const pageObjIds: number[] = [];
    for (let i = 0; i < total; i++) {
      pageObjIds.push(8 + i * 2);
    }

    addObj(1, `<< /Type /Catalog /Pages 2 0 R >>`);
    addObj(2, `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${total} >>`);
    addObj(3, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`);
    addObj(4, `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>`);
    addObj(5, `<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>`);
    addObj(6, `<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>`);

    const fontRes = `/Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R /F4 6 0 R >>`;

    for (let i = 0; i < total; i++) {
      const contentId = 7 + i * 2;
      const pageId = 8 + i * 2;
      const streamText = this.pages[i].join('\n') + '\n';
      const streamBytes = encoder.encode(streamText);
      offsets[contentId] = bytePos;
      pushStr(`${contentId} 0 obj\n<< /Length ${streamBytes.byteLength} >>\nstream\n`);
      pushBytes(streamBytes);
      pushStr(`endstream\nendobj\n`);

      addObj(
        pageId,
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(A4_W)} ${fmt(A4_H)}] /Resources << ${fontRes} >> /Contents ${contentId} 0 R >>`
      );
    }

    const totalObjs = 7 + total * 2;
    const xrefOffset = bytePos;
    let xref = `xref\n0 ${totalObjs}\n0000000000 65535 f \n`;
    for (let id = 1; id < totalObjs; id++) {
      xref += `${String(offsets[id] || 0).padStart(10, '0')} 00000 n \n`;
    }
    pushStr(xref);
    pushStr(
      `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
    );

    const out = new Uint8Array(bytePos);
    let pos = 0;
    for (const c of chunks) {
      out.set(c, pos);
      pos += c.byteLength;
    }
    return out;
  }
}

const FALLBACK_LABELS: DocUiLabels = {
  worksheetBadge: 'OFFLINE CLASSROOM LAB SHEET',
  pupilName: 'Name:',
  dateLabel: 'Date:',
  classLabel: 'Class:',
  diagramHeading: 'Visual Diagram',
  circuitManualHeading: 'Electronic Project Lab - Wiring Sequence Manual',
  projectLabel: 'Project',
  requiredIcLabel: 'Required IC:',
  wiringSeqHeading: 'Wiring Sequence Checklist',
  stepCol: '#',
  pairCol: 'Springs',
  connectionCol: 'Connection Path',
  doneCol: 'Done',
  icReferenceHeading: 'Swappable 8-Pin DIP IC Reference',
  controlsHeading: 'Interactive Controls & Variables',
  controlCol: 'Parameter',
  rangeCol: 'Range',
  notesHeading: 'Lesson Narration & Key Concepts',
  questionsHeading: 'Checkpoints & Comprehension Questions',
  answerKeyHeading: 'Teacher Answer Key & Explanations',
  answerPrefix: 'Correct Answer:',
  footerNote: 'Synthesized locally on-device from declarative AST source (0 KB static PDFs).',
};

/**
 * Compiles any CartridgeDocModel into a valid, multi-page A4 PDF 1.4 Uint8Array.
 */
export function buildLabSheetPdfBytes(
  model: CartridgeDocModel,
  options: LabSheetRenderOptions,
  labels: DocUiLabels = FALLBACK_LABELS
): Uint8Array {
  const sourceKb = (model.sourceByteSize / 1024).toFixed(1);
  const footer = `${labels.footerNote}  |  ID: ${model.id} (${sourceKb} KB AST)`;
  const pdf = new MicroPdfBuilder(
    `${model.title}  -  ${model.stage} / ${model.category}`,
    footer,
    options.inkSaver
  );

  // --- Title Header Banner ---
  pdf.setFill(0.06, 0.09, 0.16);
  pdf.text(
    `${labels.worksheetBadge}  -  ${model.stage}  -  ${model.category}`,
    MARGIN_X,
    pdf.y,
    8.2,
    'F2'
  );
  pdf.advance(16);

  pdf.drawWrappedText(model.title, {
    size: 16.5,
    lineHeight: 20,
    font: 'F2',
    color: [0.04, 0.07, 0.14],
  });
  pdf.advance(4);

  // Pupil Name / Date / Class fill-in line
  const fieldY = pdf.y;
  pdf.setFill(0.22, 0.28, 0.36);
  pdf.text(`${labels.pupilName} ______________________`, MARGIN_X, fieldY, 9, 'F1');
  pdf.text(`${labels.classLabel} ______________`, MARGIN_X + 215, fieldY, 9, 'F1');
  pdf.text(`${labels.dateLabel} ______________`, MARGIN_X + 360, fieldY, 9, 'F1');
  pdf.setStroke(0.06, 0.09, 0.16, 1.4);
  pdf.line(MARGIN_X, fieldY - 7, A4_W - MARGIN_X, fieldY - 7);
  pdf.advance(20);

  // --- Circuit Lab Manual (150-in-1 Electronic Project Lab or any :circuit-lab) ---
  if (model.circuitLab && model.circuitLab.projects.length > 0) {
    pdf.drawSectionHeading(labels.circuitManualHeading);
    const activeIdx = Math.max(
      0,
      Math.min(options.activeProjectIndex || 0, model.circuitLab.projects.length - 1)
    );
    const selectedProjects = options.allCircuitProjects
      ? model.circuitLab.projects
      : [model.circuitLab.projects[activeIdx]];
    const icById = new Map(model.circuitLab.ics.map((ic) => [ic.id, ic]));

    for (const proj of selectedProjects) {
      const estHeight = 46 + proj.wires.length * 16 + (proj.hint ? 18 : 0);
      pdf.ensureSpace(Math.min(estHeight, 220));

      // Project header strip
      const stripH = 19;
      pdf.setFill(0.94, 0.96, 0.98);
      pdf.setStroke(0.6, 0.68, 0.78, 0.65);
      pdf.rect(MARGIN_X, pdf.y - 13, CONTENT_W, stripH, 'B');

      pdf.setFill(0.06, 0.09, 0.16);
      const projLabel = `#${String(proj.number).padStart(2, '0')}  ${proj.title}`;
      pdf.text(projLabel, MARGIN_X + 7, pdf.y - 7, 10.5, 'F2');

      if (proj.icId) {
        const icSpec = icById.get(proj.icId);
        const badgeText = `${labels.requiredIcLabel} ${icSpec ? icSpec.name : proj.icId.toUpperCase()}`;
        const bw = measureTextWidth(badgeText, 8.5, 'F4');
        pdf.setFill(0.01, 0.35, 0.56);
        pdf.text(badgeText, A4_W - MARGIN_X - bw - 7, pdf.y - 7, 8.5, 'F4');
      }
      pdf.advance(22);

      if (proj.hint) {
        pdf.drawWrappedText(proj.hint, {
          x: MARGIN_X + 4,
          size: 8.8,
          lineHeight: 12.5,
          font: 'F1',
          color: [0.24, 0.3, 0.39],
        });
        pdf.advance(4);
      }

      // Wiring Sequence Table Header
      const colStepX = MARGIN_X + 6;
      const colPairX = MARGIN_X + 34;
      const colPathX = MARGIN_X + 114;
      const colCheckX = A4_W - MARGIN_X - 28;

      pdf.ensureSpace(22);
      pdf.setFill(0.91, 0.94, 0.97);
      pdf.rect(MARGIN_X, pdf.y - 11, CONTENT_W, 15, 'f');
      pdf.setFill(0.1, 0.14, 0.22);
      pdf.text(labels.stepCol, colStepX, pdf.y - 6, 8.5, 'F2');
      pdf.text(labels.pairCol, colPairX, pdf.y - 6, 8.5, 'F2');
      pdf.text(labels.connectionCol, colPathX, pdf.y - 6, 8.5, 'F2');
      pdf.text(labels.doneCol, colCheckX - 6, pdf.y - 6, 8.5, 'F2');
      pdf.advance(16);

      // Table Rows
      for (let rIdx = 0; rIdx < proj.wires.length; rIdx++) {
        const w = proj.wires[rIdx];
        pdf.ensureSpace(16);
        if (rIdx % 2 === 1) {
          pdf.setFill(0.97, 0.98, 0.99);
          pdf.rect(MARGIN_X, pdf.y - 10, CONTENT_W, 15, 'f');
        }
        const rowY = pdf.y - 6;
        pdf.setFill(0.15, 0.2, 0.28);
        pdf.text(String(w.step), colStepX, rowY, 8.5, 'F2');
        pdf.setFill(0.05, 0.24, 0.44);
        pdf.text(`${w.a} - ${w.b}`, colPairX, rowY, 9, 'F4');
        pdf.setFill(0.15, 0.2, 0.28);
        pdf.text(`${w.aLabel}  ->  ${w.bLabel}`, colPathX, rowY, 8.5, 'F3');
        pdf.drawCheckbox(colCheckX, rowY, 7.5);
        pdf.setStroke(0.86, 0.89, 0.93, 0.4);
        pdf.line(MARGIN_X, pdf.y - 10, A4_W - MARGIN_X, pdf.y - 10);
        pdf.advance(15);
      }
      pdf.advance(10);
    }

    // Swappable 8-Pin DIP IC Reference Cards
    const activeIcId = selectedProjects.length === 1 ? selectedProjects[0].icId : undefined;
    const relevantIcs = options.allCircuitProjects
      ? model.circuitLab.ics
      : activeIcId
      ? model.circuitLab.ics.filter((ic) => ic.id === activeIcId)
      : [];

    if (relevantIcs.length > 0) {
      pdf.drawSectionHeading(labels.icReferenceHeading);
      for (const ic of relevantIcs) {
        pdf.ensureSpace(44);
        const boxTop = pdf.y + 4;
        pdf.setFill(0.06, 0.09, 0.16);
        pdf.text(`${ic.name}  -  ${ic.subtitle}`, MARGIN_X + 8, pdf.y - 6, 9.5, 'F2');
        pdf.advance(14);
        if (ic.desc) {
          pdf.drawWrappedText(ic.desc, {
            x: MARGIN_X + 8,
            maxWidth: CONTENT_W - 16,
            size: 8.5,
            lineHeight: 11.5,
            color: [0.27, 0.33, 0.42],
          });
        }
        if (ic.pins.length > 0) {
          const pinStr = ic.pins.map((pin, pIdx) => `P${pIdx + 1}:${pin}`).join('  |  ');
          pdf.drawWrappedText(pinStr, {
            x: MARGIN_X + 8,
            maxWidth: CONTENT_W - 16,
            size: 8,
            lineHeight: 11,
            font: 'F3',
            color: [0.06, 0.09, 0.16],
          });
        }
        const boxBottom = pdf.y + 4;
        pdf.setStroke(0.75, 0.8, 0.86, 0.65);
        pdf.rect(MARGIN_X, boxBottom, CONTENT_W, boxTop - boxBottom, 'S');
        pdf.advance(9);
      }
    }
  }

  // --- Interactive Controls & Variables ---
  if (model.inputs.length > 0) {
    pdf.drawSectionHeading(labels.controlsHeading);
    for (const inp of model.inputs) {
      pdf.ensureSpace(15);
      const rangeStr =
        inp.min !== undefined && inp.max !== undefined
          ? `${inp.min} - ${inp.max}${inp.defaultVal !== undefined ? ` (default: ${inp.defaultVal})` : ''}`
          : inp.defaultVal !== undefined
          ? String(inp.defaultVal)
          : '-';
      pdf.setFill(0.1, 0.14, 0.22);
      pdf.text(inp.label, MARGIN_X + 4, pdf.y, 9, 'F2');
      const rw = measureTextWidth(rangeStr, 8.5, 'F3');
      pdf.setFill(0.25, 0.32, 0.41);
      pdf.text(rangeStr, A4_W - MARGIN_X - rw - 4, pdf.y, 8.5, 'F3');
      pdf.setStroke(0.88, 0.91, 0.94, 0.45);
      pdf.line(MARGIN_X, pdf.y - 4, A4_W - MARGIN_X, pdf.y - 4);
      pdf.advance(14);
    }
    pdf.advance(4);
  }

  // --- Lesson Notes & Key Concepts ---
  if (model.notes.length > 0) {
    pdf.drawSectionHeading(labels.notesHeading);
    for (const note of model.notes) {
      pdf.ensureSpace(16);
      pdf.setFill(0.1, 0.14, 0.22);
      pdf.text('-', MARGIN_X + 4, pdf.y, 9.5, 'F2');
      pdf.drawWrappedText(note, {
        x: MARGIN_X + 14,
        size: 9.2,
        lineHeight: 13,
      });
      pdf.advance(3);
    }
    pdf.advance(4);
  }

  // --- Checkpoints & Comprehension Questions ---
  if (model.checkpoints.length > 0) {
    pdf.drawSectionHeading(labels.questionsHeading);
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    for (const cp of model.checkpoints) {
      pdf.ensureSpace(34 + cp.options.length * 14);
      pdf.drawWrappedText(`${cp.index}. ${cp.prompt}`, {
        x: MARGIN_X,
        size: 9.8,
        lineHeight: 13.5,
        font: 'F2',
        color: [0.06, 0.09, 0.16],
      });
      pdf.advance(2);

      for (let oIdx = 0; oIdx < cp.options.length; oIdx++) {
        pdf.ensureSpace(14);
        pdf.drawCheckbox(MARGIN_X + 10, pdf.y, 7.5);
        pdf.drawWrappedText(`${letters[oIdx] || oIdx + 1}) ${cp.options[oIdx]}`, {
          x: MARGIN_X + 23,
          size: 9.2,
          lineHeight: 13,
          font: 'F1',
          color: [0.14, 0.19, 0.28],
        });
      }
      pdf.advance(8);
    }

    // --- Optional Teacher Answer Key ---
    if (options.includeAnswerKey) {
      pdf.ensureSpace(64);
      pdf.setStroke(0.45, 0.52, 0.62, 0.9);
      pdf.line(MARGIN_X, pdf.y + 4, A4_W - MARGIN_X, pdf.y + 4);
      pdf.advance(8);
      pdf.drawSectionHeading(labels.answerKeyHeading);

      for (const cp of model.checkpoints) {
        const ansLetter = letters[cp.answerIndex] || String(cp.answerIndex + 1);
        const ansText = cp.options[cp.answerIndex] || '';
        pdf.ensureSpace(24);
        pdf.drawWrappedText(`Q${cp.index}: ${ansLetter}) ${ansText}`, {
          x: MARGIN_X,
          size: 9.4,
          lineHeight: 13,
          font: 'F2',
          color: [0.06, 0.09, 0.16],
        });
        if (cp.explanation) {
          pdf.drawWrappedText(cp.explanation, {
            x: MARGIN_X + 14,
            size: 8.8,
            lineHeight: 12.5,
            font: 'F1',
            color: [0.27, 0.33, 0.42],
          });
        }
        pdf.advance(5);
      }
    }
  }

  return pdf.buildBytes();
}

/**
 * Triggers a 1-click offline .pdf file download straight from memory (0 server round-trips).
 */
export function downloadLabSheetPdf(
  model: CartridgeDocModel,
  options: LabSheetRenderOptions,
  labels?: DocUiLabels
): { bytes: number; filename: string; nonLatinNotice: boolean } {
  const pdfBytes = buildLabSheetPdfBytes(model, options, labels);
  const safeId = (model.id || 'lab-sheet').replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
  const suffix =
    model.circuitLab && options.allCircuitProjects
      ? '-full-manual'
      : options.includeAnswerKey
      ? '-teacher-key'
      : '-labsheet';
  const langSuffix = model.lang && model.lang !== 'en' ? `-${model.lang.replace(/[^a-z0-9-]/gi, '')}` : '';
  const filename = `${safeId}${suffix}${langSuffix}.pdf`;

  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);

  const sampleText = [model.title, ...model.notes.slice(0, 2), ...(model.checkpoints[0]?.options || [])].join(' ');
  return {
    bytes: pdfBytes.byteLength,
    filename,
    nonLatinNotice: hasNonWinAnsiScript(sampleText),
  };
}

/**
 * Compiles a multi-cartridge Subject Booklet or Technical Architecture Dossier
 * into a crisp, multi-page A4 PDF 1.4 Uint8Array (Cover + TOC + Chapters + Answer Key).
 */
export function buildBookletPdfBytes(
  booklet: CompiledBooklet,
  options: BookletRenderOptions
): Uint8Array {
  const sourceKb = (booklet.totalSourceBytes / 1024).toFixed(1);
  const footer = `Synthesized locally on-device (0 KB static PDFs, 0 KB embedded fonts)  |  ${booklet.chapters.length} chapters (${sourceKb} KB AST)`;
  const pdf = new MicroPdfBuilder(booklet.title, footer, options.inkSaver);

  // --- Cover Banner ---
  const badge =
    booklet.kind === 'technical-dossier'
      ? 'TECHNICAL ARCHITECTURE DOSSIER  -  ON-DEVICE COMPILED'
      : `CURRICULUM SUBJECT BOOKLET  -  ${booklet.chapters.length} INTERACTIVE MODULES`;
  pdf.setFill(0.06, 0.09, 0.16);
  pdf.text(badge, MARGIN_X, pdf.y, 8.5, 'F2');
  pdf.advance(18);

  pdf.drawWrappedText(booklet.title, {
    size: 19,
    lineHeight: 23,
    font: 'F2',
    color: [0.04, 0.07, 0.14],
  });
  pdf.advance(4);

  pdf.drawWrappedText(booklet.subtitle, {
    size: 10.5,
    lineHeight: 14.5,
    font: 'F1',
    color: [0.22, 0.28, 0.37],
  });
  pdf.advance(6);

  pdf.drawWrappedText(`${booklet.stageSummary}  |  Total AST source: ${sourceKb} KB`, {
    size: 8.5,
    lineHeight: 12,
    font: 'F4',
    color: [0.3, 0.37, 0.46],
  });
  pdf.setStroke(0.06, 0.09, 0.16, 1.5);
  pdf.line(MARGIN_X, pdf.y - 2, A4_W - MARGIN_X, pdf.y - 2);
  pdf.advance(16);

  // --- Table of Contents ---
  pdf.drawSectionHeading('Table of Contents');
  booklet.chapters.forEach((ch, idx) => {
    pdf.ensureSpace(14);
    const metaTags: string[] = [];
    if (ch.circuitLab?.projects.length) metaTags.push(`${ch.circuitLab.projects.length} circuits`);
    if (ch.checkpoints.length) metaTags.push(`${ch.checkpoints.length} checkpoints`);
    const suffix = metaTags.length > 0 ? `  (${metaTags.join(', ')})` : '';
    pdf.drawWrappedText(`${idx + 1}. ${ch.title}${suffix}`, {
      x: MARGIN_X + 6,
      size: 9.2,
      lineHeight: 13,
      font: 'F1',
      color: [0.1, 0.14, 0.22],
    });
  });

  // --- Chapters ---
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const allAnswers: { chapterTitle: string; qIdx: number; answer: string; explanation?: string }[] = [];

  booklet.chapters.forEach((ch, idx) => {
    pdf.ensureSpace(72);
    pdf.advance(10);
    // Chapter banner bar
    pdf.setFill(0.93, 0.95, 0.98);
    pdf.setStroke(0.55, 0.63, 0.74, 0.7);
    pdf.rect(MARGIN_X, pdf.y - 14, CONTENT_W, 20, 'B');
    pdf.setFill(0.05, 0.08, 0.15);
    pdf.text(`${idx + 1}. ${ch.title}`, MARGIN_X + 7, pdf.y - 8, 10.5, 'F2');
    const stageStr = `${ch.stage} / ${ch.format}`;
    const sw = measureTextWidth(stageStr, 7.5, 'F3');
    pdf.setFill(0.35, 0.42, 0.52);
    pdf.text(stageStr, A4_W - MARGIN_X - sw - 6, pdf.y - 7.5, 7.5, 'F3');
    pdf.advance(24);

    // Circuit Lab projects summary (all numbered wire pairs + IC badge)
    if (ch.circuitLab && ch.circuitLab.projects.length > 0) {
      for (const proj of ch.circuitLab.projects) {
        pdf.ensureSpace(26);
        const icTag = proj.icId ? ` [${proj.icId.toUpperCase()}]` : '';
        pdf.drawWrappedText(`#${String(proj.number).padStart(2, '0')} ${proj.title}${icTag}`, {
          x: MARGIN_X + 4,
          size: 9,
          lineHeight: 12.5,
          font: 'F2',
          color: [0.06, 0.09, 0.16],
        });
        const wireStr = 'Wiring Sequence: ' + proj.wires.map((w) => `${w.a}-${w.b}`).join(', ');
        pdf.drawWrappedText(wireStr, {
          x: MARGIN_X + 12,
          size: 8.2,
          lineHeight: 11.5,
          font: 'F3',
          color: [0.1, 0.25, 0.44],
        });
        if (proj.hint) {
          pdf.drawWrappedText(proj.hint, {
            x: MARGIN_X + 12,
            size: 8.2,
            lineHeight: 11.5,
            font: 'F1',
            color: [0.28, 0.34, 0.43],
          });
        }
        pdf.advance(3);
      }
      if (ch.circuitLab.ics.length > 0) {
        pdf.ensureSpace(28);
        pdf.drawWrappedText('Swappable 8-Pin DIP ICs:', {
          x: MARGIN_X + 4,
          size: 8.8,
          lineHeight: 12,
          font: 'F2',
        });
        for (const ic of ch.circuitLab.ics) {
          const pinStr = ic.pins.map((p, i) => `P${i + 1}:${p}`).join(' | ');
          pdf.drawWrappedText(`${ic.name} (${ic.subtitle}): ${pinStr}`, {
            x: MARGIN_X + 10,
            size: 7.8,
            lineHeight: 11,
            font: 'F3',
            color: [0.16, 0.22, 0.3],
          });
        }
        pdf.advance(4);
      }
    }

    // Parameters / Inputs
    if (ch.inputs.length > 0) {
      const paramLine =
        'Controls: ' +
        ch.inputs
          .map((inp) =>
            inp.min !== undefined && inp.max !== undefined
              ? `${inp.label} (${inp.min}-${inp.max})`
              : inp.label
          )
          .join('  |  ');
      pdf.drawWrappedText(paramLine, {
        x: MARGIN_X + 4,
        size: 8.5,
        lineHeight: 12,
        font: 'F3',
        color: [0.22, 0.28, 0.36],
      });
      pdf.advance(3);
    }

    // Notes
    for (const note of ch.notes) {
      pdf.ensureSpace(14);
      pdf.setFill(0.1, 0.14, 0.22);
      pdf.text('-', MARGIN_X + 4, pdf.y, 9, 'F2');
      pdf.drawWrappedText(note, {
        x: MARGIN_X + 14,
        size: 9,
        lineHeight: 12.8,
      });
      pdf.advance(2);
    }

    // Checkpoints
    if (ch.checkpoints.length > 0) {
      pdf.advance(3);
      for (const cp of ch.checkpoints) {
        pdf.ensureSpace(28 + cp.options.length * 13);
        pdf.drawWrappedText(`Q${cp.index}. ${cp.prompt}`, {
          x: MARGIN_X + 4,
          size: 9.2,
          lineHeight: 13,
          font: 'F2',
          color: [0.06, 0.09, 0.16],
        });
        for (let oIdx = 0; oIdx < cp.options.length; oIdx++) {
          pdf.ensureSpace(13);
          pdf.drawCheckbox(MARGIN_X + 12, pdf.y, 7.2);
          pdf.drawWrappedText(`${letters[oIdx] || oIdx + 1}) ${cp.options[oIdx]}`, {
            x: MARGIN_X + 24,
            size: 8.8,
            lineHeight: 12.5,
          });
        }
        pdf.advance(4);

        allAnswers.push({
          chapterTitle: ch.title,
          qIdx: cp.index,
          answer: `${letters[cp.answerIndex] || cp.answerIndex + 1}) ${cp.options[cp.answerIndex] || ''}`,
          explanation: cp.explanation,
        });
      }
    }
  });

  // --- Consolidated Teacher Answer Key ---
  if (options.includeAnswerKey && allAnswers.length > 0) {
    pdf.newPage(false);
    pdf.drawSectionHeading('Consolidated Teacher Answer Key');
    for (const ans of allAnswers) {
      pdf.ensureSpace(24);
      pdf.drawWrappedText(`${ans.chapterTitle} (Q${ans.qIdx}): ${ans.answer}`, {
        x: MARGIN_X,
        size: 9,
        lineHeight: 12.8,
        font: 'F2',
        color: [0.06, 0.09, 0.16],
      });
      if (ans.explanation) {
        pdf.drawWrappedText(ans.explanation, {
          x: MARGIN_X + 12,
          size: 8.5,
          lineHeight: 12,
          font: 'F1',
          color: [0.27, 0.33, 0.42],
        });
      }
      pdf.advance(4);
    }
  }

  return pdf.buildBytes();
}

/**
 * Triggers a 1-click offline .pdf download for a Subject Booklet or Technical Dossier.
 */
export function downloadBookletPdf(
  booklet: CompiledBooklet,
  options: BookletRenderOptions
): { bytes: number; filename: string } {
  const pdfBytes = buildBookletPdfBytes(booklet, options);
  const safeId = (booklet.id || 'curriculum-booklet').replace(/[^a-z0-9_-]/gi, '-').toLowerCase();
  const suffix = options.includeAnswerKey ? '-with-key' : '';
  const filename = `${safeId}${suffix}.pdf`;

  const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);

  return { bytes: pdfBytes.byteLength, filename };
}

