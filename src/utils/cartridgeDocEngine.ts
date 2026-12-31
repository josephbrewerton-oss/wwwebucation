// src/utils/cartridgeDocEngine.ts
// Zero-bloat client-side Documentation & Lab Sheet Compiler.
// Synthesizes crisp A4 printable worksheets, circuit lab manuals, answer keys,
// and compact Markdown directly from existing cartridge AST/ASTB + SVG data
// with zero static PDFs, zero external dependencies, and on-device translation.

import {
  compileAstTextToBytecode,
  decompileBytecodeToScene,
} from './astBytecode';
import { getCartridge } from '../services/cartridgeStore';
import { getPresetMeta } from '../surfaces/player/pages/player/playerCatalog';
import {
  isRtlLanguage,
  SUPPORTED_LANGUAGES,
} from '../engine/operational-language';

export interface DocInputControl {
  name: string;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  defaultVal?: string | number;
}

export interface DocCheckpoint {
  index: number;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation?: string;
}

export interface DocCircuitWireStep {
  step: number;
  a: string;
  b: string;
  aLabel: string;
  bLabel: string;
}

export interface DocCircuitProject {
  number: number;
  id: string;
  title: string;
  mode: string;
  icId?: string;
  hint?: string;
  wires: DocCircuitWireStep[];
}

export interface DocCircuitIcSpec {
  id: string;
  name: string;
  subtitle: string;
  desc: string;
  pins: string[];
}

export interface DocCircuitLabSection {
  id: string;
  projects: DocCircuitProject[];
  ics: DocCircuitIcSpec[];
  terminalCount: number;
}

export interface CartridgeDocModel {
  id: string;
  title: string;
  subtitle?: string;
  stage: string;
  category: string;
  format: string;
  lang: string;
  rtl: boolean;
  svgMarkup: string | null;
  inputs: DocInputControl[];
  notes: string[];
  checkpoints: DocCheckpoint[];
  circuitLab: DocCircuitLabSection | null;
  sourceByteSize: number;
}

export interface LabSheetRenderOptions {
  includeDiagram: boolean;
  includeAnswerKey: boolean;
  allCircuitProjects: boolean;
  activeProjectIndex: number;
  inkSaver: boolean;
}

const DEFAULT_UI_LABELS = {
  worksheetBadge: 'OFFLINE CLASSROOM LAB SHEET',
  pupilName: 'Name:',
  dateLabel: 'Date:',
  classLabel: 'Class:',
  diagramHeading: 'Visual Diagram',
  circuitManualHeading: 'Electronic Project Lab — Wiring Sequence Manual',
  projectLabel: 'Project',
  requiredIcLabel: 'Required IC:',
  wiringSeqHeading: 'Wiring Sequence Checklist',
  stepCol: '#',
  pairCol: 'Springs',
  connectionCol: 'Connection Path',
  doneCol: 'Check',
  icReferenceHeading: 'Swappable 8-Pin DIP IC Reference',
  controlsHeading: 'Interactive Controls & Variables',
  controlCol: 'Parameter',
  rangeCol: 'Range',
  notesHeading: 'Lesson Narration & Key Concepts',
  questionsHeading: 'Checkpoints & Comprehension Questions',
  answerKeyHeading: 'Teacher Answer Key & Explanations',
  answerPrefix: 'Correct Answer:',
  footerNote: 'Synthesized locally on-device from declarative AST source (0 KB static PDFs • offline ready).',
};

export type DocUiLabels = typeof DEFAULT_UI_LABELS;

function cleanText(raw: unknown): string {
  if (raw == null) return '';
  return String(raw).replace(/\s+/g, ' ').trim();
}

/**
 * Extracts readable narration / subtitle lines directly from raw AST text
 * when present (complements binary bytecode fields cleanly).
 */
function extractAstNarrationLines(astText: string): string[] {
  if (!astText) return [];
  const lines: string[] = [];
  const seen = new Set<string>();
  const re = /:(?:text|caption|say|narration|subtitle|summary|desc)\s+"((?:[^"\\]|\\.)*)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(astText)) !== null) {
    const val = m[1]
      .replace(/\\"/g, '"')
      .replace(/\\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (val.length < 18 || val.length > 320) continue;
    // Skip technical SVG / selector / code strings
    if (/^[#.]|^M\s*-?\d|rgba?\(|translate\(|^\{\{/.test(val)) continue;
    const key = val.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      lines.push(val);
    }
    if (lines.length >= 14) break;
  }
  return lines;
}

/**
 * Pure, deterministic parser from an AST scene object (from .astb or .ast)
 * into a structured CartridgeDocModel. Works in both browser and Node tests.
 */
export function buildCartridgeDocModelFromScene(
  scene: any,
  meta: {
    id: string;
    title?: string;
    stage?: string;
    category?: string;
    format?: string;
    svgMarkup?: string | null;
    astText?: string;
    sourceByteSize?: number;
  }
): CartridgeDocModel {
  const title = cleanText(scene?.title || meta.title || meta.id);
  const format = cleanText(scene?.type || meta.format || 'Sim');
  const stage = cleanText(meta.stage || 'Curriculum');
  const category = cleanText(meta.category || 'Interactive Lab');

  // 1. Controls / Inputs (from ASTB scene.inputs enriched with scene.vars units & bounds)
  const inputs: DocInputControl[] = [];
  if (Array.isArray(scene?.inputs)) {
    for (const inp of scene.inputs) {
      if (!inp) continue;
      const key = String(inp.var || inp.bind || inp.name || inp.id || '').trim();
      if (!key) continue;
      const lowId = String(inp.id || key).toLowerCase();
      if (inp.type === 'button' && (lowId === 'reset' || lowId === 'bsl')) continue;
      if (lowId === 'bsl' || lowId === 'bsl-active') continue;
      const varEntry =
        scene?.vars && Object.prototype.hasOwnProperty.call(scene.vars, key)
          ? scene.vars[key]
          : null;
      const unit = cleanText(inp.unit || varEntry?.unit || '');
      const rawDefault =
        varEntry && typeof varEntry === 'object'
          ? varEntry.defaultValue ?? varEntry.value
          : varEntry ?? inp.default ?? inp.val;
      const hasBounds = Boolean(inp.hasMin || inp.hasMax || varEntry?.hasMin || varEntry?.hasMax);
      const minVal = hasBounds && typeof inp.min === 'number' ? inp.min : undefined;
      const maxVal = hasBounds && typeof inp.max === 'number' ? inp.max : undefined;
      const labelBase = cleanText(inp.label || varEntry?.label || key);
      inputs.push({
        name: key,
        label: unit && !labelBase.includes(unit) ? `${labelBase} (${unit})` : labelBase,
        min: minVal,
        max: maxVal,
        step: typeof inp.step === 'number' && inp.hasStep ? inp.step : undefined,
        defaultVal:
          typeof rawDefault === 'number' || typeof rawDefault === 'string'
            ? rawDefault
            : undefined,
      });
    }
  }

  // 2. Narration / Subtitles / Notes
  const notes: string[] = [];
  const noteSeen = new Set<string>();
  const pushNote = (text: string) => {
    const t = cleanText(text);
    if (t.length < 10) return;
    const key = t.toLowerCase();
    if (!noteSeen.has(key)) {
      noteSeen.add(key);
      notes.push(t);
    }
  };

  if (Array.isArray(scene?.subtitles)) {
    for (const sub of scene.subtitles) {
      if (sub?.text) pushNote(sub.text);
    }
  }
  if (notes.length === 0 && meta.astText) {
    for (const line of extractAstNarrationLines(meta.astText)) {
      pushNote(line);
    }
  }

  // 3. Checkpoints
  const checkpoints: DocCheckpoint[] = [];
  if (Array.isArray(scene?.checkpoints)) {
    scene.checkpoints.forEach((cp: any, idx: number) => {
      const prompt = cleanText(cp?.prompt);
      const options = Array.isArray(cp?.options)
        ? cp.options.map((o: unknown) => cleanText(o)).filter(Boolean)
        : [];
      if (!prompt || options.length < 2) return;
      const answerIndex =
        typeof cp.answer === 'number' && cp.answer >= 0 && cp.answer < options.length
          ? cp.answer
          : 0;
      checkpoints.push({
        index: idx + 1,
        prompt,
        options,
        answerIndex,
        explanation: cp.explanation ? cleanText(cp.explanation) : undefined,
      });
    });
  }

  // 4. Circuit Lab Manual (150-in-1 Electronic Project Lab or any :circuit-lab cartridge)
  let circuitLab: DocCircuitLabSection | null = null;
  if (Array.isArray(scene?.circuitLabs) && scene.circuitLabs.length > 0) {
    const cl = scene.circuitLabs[0];
    const termLabelById = new Map<string, string>();
    if (Array.isArray(cl.terminals)) {
      for (const t of cl.terminals) {
        if (t && t.id != null) {
          termLabelById.set(String(t.id), cleanText(t.label || `Spring ${t.id}`));
        }
      }
    }

    const ics: DocCircuitIcSpec[] = Array.isArray(cl.ics)
      ? cl.ics.map((ic: any) => ({
          id: String(ic.id || ''),
          name: cleanText(ic.name || ic.id),
          subtitle: cleanText(ic.subtitle || ''),
          desc: cleanText(ic.desc || ''),
          pins: Array.isArray(ic.pins) ? ic.pins.map((p: unknown) => cleanText(p)) : [],
        }))
      : [];

    const projects: DocCircuitProject[] = Array.isArray(cl.projects)
      ? cl.projects.map((p: any, idx: number) => {
          const wires: DocCircuitWireStep[] = Array.isArray(p.wires)
            ? p.wires.map((pair: any, wIdx: number) => {
                const a = String(Array.isArray(pair) ? pair[0] : pair?.a ?? '');
                const b = String(Array.isArray(pair) ? pair[1] : pair?.b ?? '');
                return {
                  step: wIdx + 1,
                  a,
                  b,
                  aLabel: termLabelById.get(a) || `Spring ${a}`,
                  bLabel: termLabelById.get(b) || `Spring ${b}`,
                };
              })
            : [];
          return {
            number: idx + 1,
            id: String(p.id || `proj-${idx + 1}`),
            title: cleanText(p.title || `Project ${idx + 1}`),
            mode: cleanText(p.mode || ''),
            icId: p.ic ? String(p.ic) : undefined,
            hint: p.hint ? cleanText(p.hint) : undefined,
            wires,
          };
        })
      : [];

    circuitLab = {
      id: String(cl.id || 'circuit_lab'),
      projects,
      ics,
      terminalCount: Array.isArray(cl.terminals) ? cl.terminals.length : 0,
    };
  }

  return {
    id: meta.id,
    title,
    stage,
    category,
    format,
    lang: 'en',
    rtl: false,
    svgMarkup: meta.svgMarkup || null,
    inputs,
    notes,
    checkpoints,
    circuitLab,
    sourceByteSize: meta.sourceByteSize || 0,
  };
}

/**
 * Loads the active cartridge from the local vault or static assets
 * (preferring compiled .astb bytecode for sub-ms parsing and minimal bandwidth).
 */
export async function loadCartridgeDocModel(
  presetId: string,
  baseUrl: string = '/'
): Promise<CartridgeDocModel> {
  const safeBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const meta = getPresetMeta(presetId);
  const customCart = getCartridge(presetId);

  let scene: any = null;
  let astText = '';
  let svgMarkup: string | null = customCart?.svgMarkup || null;
  let sourceByteSize = 0;

  // 1. Custom / Vault cartridge already in memory
  if (customCart?.astSource) {
    astText = customCart.astSource;
    sourceByteSize += astText.length;
    try {
      const bc = compileAstTextToBytecode(astText);
      scene = decompileBytecodeToScene(bc);
    } catch {
      scene = { title: customCart.title, type: customCart.type || 'Sim' };
    }
  }

  // 2. Canonical cartridge on static/ (try .astb binary first, fallback to .ast)
  if (!scene) {
    const cleanId = encodeURIComponent(presetId);
    try {
      const astbRes = await fetch(`${safeBase}bytecode/${cleanId}.astb`);
      if (astbRes.ok) {
        const buf = new Uint8Array(await astbRes.arrayBuffer());
        sourceByteSize += buf.byteLength;
        scene = decompileBytecodeToScene(buf);
      }
    } catch {}

    if (!scene) {
      try {
        const astRes = await fetch(`${safeBase}cartridges/${cleanId}.ast`);
        if (astRes.ok) {
          astText = await astRes.text();
          sourceByteSize += astText.length;
          const bc = compileAstTextToBytecode(astText);
          scene = decompileBytecodeToScene(bc);
        }
      } catch {}
    }

    if (!svgMarkup) {
      try {
        const svgRes = await fetch(`${safeBase}cartridges/${cleanId}.svg`);
        if (svgRes.ok) {
          const text = await svgRes.text();
          if (text.includes('<svg')) {
            svgMarkup = text;
            sourceByteSize += text.length;
          }
        }
      } catch {}
    }
  }

  return buildCartridgeDocModelFromScene(scene || {}, {
    id: presetId,
    title: customCart?.title || meta?.label || presetId,
    stage: customCart?.stage || meta?.stage || 'Curriculum',
    category: customCart?.category || customCart?.subject || meta?.subject || 'Interactive Lab',
    format: customCart?.type || meta?.type || 'Sim',
    svgMarkup,
    astText,
    sourceByteSize,
  });
}

/**
 * Translates all prose fields of a CartridgeDocModel + UI labels on-device
 * using the site's 3-tier offline lexicon + Chrome Built-in Translator API.
 * Technical tokens (pin numbers, wire pairs, IC names, ranges) remain untouched.
 */
export async function translateCartridgeDocModel(
  model: CartridgeDocModel,
  targetLang: string
): Promise<{ model: CartridgeDocModel; labels: DocUiLabels; engineNote: string }> {
  const lang = (targetLang || 'en').toLowerCase();
  if (lang === 'en') {
    return {
      model: { ...model, lang: 'en', rtl: false },
      labels: { ...DEFAULT_UI_LABELS },
      engineNote: 'Original English AST source (0 KB extra)',
    };
  }

  const { translateText, detectNativeTranslatorCapability } = await import(
    '../engine/translationService'
  );
  const cap = await detectNativeTranslatorCapability(lang, 'en').catch(() => 'unavailable');
  const langName = SUPPORTED_LANGUAGES[lang]?.nativeLabel || lang.toUpperCase();
  const engineNote =
    cap === 'available' || cap === 'downloadable'
      ? `Translated on-device via Chrome Built-in Translator API (${langName}, 0 cloud calls)`
      : `Translated offline via local curriculum lexicon (${langName})`;

  const tr = async (text: string): Promise<string> => {
    if (!text || !text.trim()) return text;
    try {
      const out = await translateText(text, lang, 'en');
      return out || text;
    } catch {
      return text;
    }
  };

  // Translate UI chrome labels in parallel
  const labelEntries = Object.entries(DEFAULT_UI_LABELS) as [keyof DocUiLabels, string][];
  const translatedLabelVals = await Promise.all(labelEntries.map(([, v]) => tr(v)));
  const labels = { ...DEFAULT_UI_LABELS };
  labelEntries.forEach(([k], idx) => {
    labels[k] = translatedLabelVals[idx];
  });

  const [title, category, inputs, notes, checkpoints] = await Promise.all([
    tr(model.title),
    tr(model.category),
    Promise.all(
      model.inputs.map(async (inp) => ({
        ...inp,
        label: await tr(inp.label),
      }))
    ),
    Promise.all(model.notes.map((n) => tr(n))),
    Promise.all(
      model.checkpoints.map(async (cp) => ({
        ...cp,
        prompt: await tr(cp.prompt),
        options: await Promise.all(cp.options.map((o) => tr(o))),
        explanation: cp.explanation ? await tr(cp.explanation) : undefined,
      }))
    ),
  ]);

  let circuitLab = model.circuitLab;
  if (circuitLab) {
    const [projects, ics] = await Promise.all([
      Promise.all(
        circuitLab.projects.map(async (p) => ({
          ...p,
          title: await tr(p.title),
          hint: p.hint ? await tr(p.hint) : undefined,
        }))
      ),
      Promise.all(
        circuitLab.ics.map(async (ic) => ({
          ...ic,
          subtitle: await tr(ic.subtitle),
          desc: await tr(ic.desc),
        }))
      ),
    ]);
    circuitLab = { ...circuitLab, projects, ics };
  }

  return {
    model: {
      ...model,
      title,
      category,
      lang,
      rtl: isRtlLanguage(lang),
      inputs,
      notes,
      checkpoints,
      circuitLab,
    },
    labels,
    engineNote,
  };
}

/**
 * Safely parses and sanitizes a pure W3C SVG string into a detached SVGElement
 * (strips scripts, foreignObject, inline event handlers, and javascript: URIs).
 */
export function createSanitizedSvgElement(svgMarkup: string): SVGSVGElement | null {
  if (!svgMarkup || typeof DOMParser === 'undefined') return null;
  try {
    const doc = new DOMParser().parseFromString(svgMarkup, 'image/svg+xml');
    const root = doc.documentElement;
    if (!root || root.tagName.toLowerCase() !== 'svg') return null;
    if (doc.querySelector('parsererror')) return null;

    // Strip disallowed elements
    root.querySelectorAll('script, foreignObject, iframe, object, embed').forEach((el) => {
      el.remove();
    });

    // Strip inline event attributes & unsafe hrefs
    const allEls = [root, ...Array.from(root.querySelectorAll('*'))];
    for (const el of allEls) {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'xlink:href') &&
          (val.startsWith('javascript:') || val.startsWith('data:') || val.startsWith('vbscript:'))
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }

    const imported = document.importNode(root, true) as unknown as SVGSVGElement;
    imported.removeAttribute('width');
    imported.removeAttribute('height');
    imported.style.width = '100%';
    imported.style.height = 'auto';
    imported.style.display = 'block';
    return imported;
  } catch {
    return null;
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  opts?: {
    text?: string;
    className?: string;
    style?: string;
    noTranslate?: boolean;
  }
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (opts?.className) node.className = opts.className;
  if (opts?.style) node.setAttribute('style', opts.style);
  if (opts?.noTranslate) node.setAttribute('translate', 'no');
  if (opts?.text !== undefined) node.textContent = opts.text;
  return node;
}

/**
 * Renders the CartridgeDocModel as clean, semantic, XSS-safe DOM inside a container
 * suitable for both on-screen A4 preview and native @media print -> Save as PDF.
 */
export function renderLabSheetDocument(
  model: CartridgeDocModel,
  options: LabSheetRenderOptions,
  labels: DocUiLabels = DEFAULT_UI_LABELS
): HTMLElement {
  const sheet = el('article', {
    className: `stj-lab-sheet${options.inkSaver ? ' stj-lab-sheet--ink-saver' : ''}`,
    style:
      'background:#ffffff; color:#0f172a; font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; padding:24px 28px; border-radius:8px; border:1px solid #cbd5e1; line-height:1.45; font-size:13px;',
  });
  sheet.id = 'vector-printable-worksheet';
  sheet.setAttribute('lang', model.lang || 'en');
  if (model.rtl) sheet.setAttribute('dir', 'rtl');

  // --- Header Banner ---
  const header = el('div', {
    style:
      'border-bottom:2px solid #0f172a; padding-bottom:10px; margin-bottom:14px; display:flex; justify-content:space-between; align-items:flex-end; gap:12px; flex-wrap:wrap;',
  });
  const titleCol = el('div');
  titleCol.appendChild(
    el('div', {
      text: `${labels.worksheetBadge} • ${model.stage} • ${model.category}`,
      style:
        'font-size:10px; font-weight:800; letter-spacing:0.08em; text-transform:uppercase; color:#475569; margin-bottom:3px;',
    })
  );
  titleCol.appendChild(
    el('h1', {
      text: model.title,
      style: 'margin:0; font-size:20px; font-weight:800; color:#0f172a; line-height:1.2;',
    })
  );
  header.appendChild(titleCol);

  const metaBox = el('div', {
    style:
      'display:flex; gap:12px; font-size:11px; color:#334155; font-weight:600; flex-wrap:wrap;',
  });
  for (const field of [labels.pupilName, labels.dateLabel, labels.classLabel]) {
    const span = el('span', { style: 'white-space:nowrap;' });
    span.appendChild(el('strong', { text: `${field} ` }));
    span.appendChild(
      el('span', {
        text: '______________',
        noTranslate: true,
        style: 'color:#64748b;',
      })
    );
    metaBox.appendChild(span);
  }
  header.appendChild(metaBox);
  sheet.appendChild(header);

  // --- Optional Vector Diagram ---
  if (options.includeDiagram && model.svgMarkup) {
    const svgEl = createSanitizedSvgElement(model.svgMarkup);
    if (svgEl) {
      const fig = el('section', {
        className: 'stj-sheet-block',
        style:
          'margin-bottom:16px; border:1px solid #cbd5e1; border-radius:6px; padding:10px; background:#f8fafc; break-inside:avoid;',
      });
      fig.appendChild(
        el('h2', {
          text: labels.diagramHeading,
          style:
            'margin:0 0 8px 0; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#334155;',
        })
      );
      const svgWrap = el('div', {
        noTranslate: true,
        style: options.inkSaver
          ? 'max-height:290px; overflow:hidden; filter:grayscale(1) contrast(1.18);'
          : 'max-height:290px; overflow:hidden;',
      });
      svgWrap.appendChild(svgEl);
      fig.appendChild(svgWrap);
      sheet.appendChild(fig);
    }
  }

  // --- Electronic Project Lab Wiring Manual ---
  if (model.circuitLab && model.circuitLab.projects.length > 0) {
    const clSection = el('section', { style: 'margin-bottom:16px;' });
    clSection.appendChild(
      el('h2', {
        text: labels.circuitManualHeading,
        style:
          'margin:0 0 10px 0; font-size:13px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0f172a; border-bottom:1px solid #cbd5e1; padding-bottom:4px;',
      })
    );

    const activeIdx = Math.max(
      0,
      Math.min(options.activeProjectIndex || 0, model.circuitLab.projects.length - 1)
    );
    const selectedProjects = options.allCircuitProjects
      ? model.circuitLab.projects
      : [model.circuitLab.projects[activeIdx]];

    const icById = new Map(model.circuitLab.ics.map((ic) => [ic.id, ic]));

    for (const proj of selectedProjects) {
      const card = el('div', {
        className: 'stj-sheet-block',
        style:
          'border:1px solid #94a3b8; border-radius:6px; padding:10px 12px; margin-bottom:12px; break-inside:avoid;',
      });

      const headRow = el('div', {
        style:
          'display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;',
      });
      const projHeading = el('h3', {
        style: 'margin:0; font-size:14px; font-weight:800; color:#0f172a;',
      });
      projHeading.appendChild(
        el('span', {
          text: `#${String(proj.number).padStart(2, '0')} `,
          noTranslate: true,
        })
      );
      projHeading.appendChild(document.createTextNode(proj.title));
      headRow.appendChild(projHeading);

      if (proj.icId) {
        const icSpec = icById.get(proj.icId);
        const icTag = el('span', {
          style:
            'font-size:11px; font-weight:700; padding:2px 8px; border:1px solid #334155; border-radius:4px; background:#f1f5f9; color:#0f172a;',
        });
        icTag.appendChild(document.createTextNode(`${labels.requiredIcLabel} `));
        icTag.appendChild(
          el('strong', {
            text: icSpec ? icSpec.name : proj.icId.toUpperCase(),
            noTranslate: true,
          })
        );
        headRow.appendChild(icTag);
      }
      card.appendChild(headRow);

      if (proj.hint) {
        card.appendChild(
          el('p', {
            text: proj.hint,
            style: 'margin:0 0 8px 0; font-size:12px; color:#334155;',
          })
        );
      }

      // Numbered Wiring Sequence Table
      const table = el('table', {
        style: 'width:100%; border-collapse:collapse; font-size:11.5px;',
      });
      const thead = el('thead');
      const hr = el('tr', { style: 'background:#f1f5f9; border-bottom:1px solid #94a3b8;' });
      for (const h of [labels.stepCol, labels.pairCol, labels.connectionCol, labels.doneCol]) {
        hr.appendChild(
          el('th', {
            text: h,
            style: 'text-align:left; padding:4px 6px; font-weight:800; color:#0f172a;',
          })
        );
      }
      thead.appendChild(hr);
      table.appendChild(thead);

      const tbody = el('tbody');
      for (const w of proj.wires) {
        const tr = el('tr', { style: 'border-bottom:1px solid #e2e8f0;' });
        tr.appendChild(
          el('td', {
            text: String(w.step),
            noTranslate: true,
            style: 'padding:4px 6px; font-weight:700; width:28px;',
          })
        );
        tr.appendChild(
          el('td', {
            text: `${w.a} – ${w.b}`,
            noTranslate: true,
            style:
              'padding:4px 6px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:800; width:76px; white-space:nowrap;',
          })
        );
        tr.appendChild(
          el('td', {
            text: `${w.aLabel}  →  ${w.bLabel}`,
            noTranslate: true,
            style: 'padding:4px 6px; color:#1e293b;',
          })
        );
        tr.appendChild(
          el('td', {
            text: '☐',
            noTranslate: true,
            style: 'padding:4px 6px; text-align:center; width:44px; font-size:13px;',
          })
        );
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      card.appendChild(table);
      clSection.appendChild(card);
    }

    // Swappable DIP-8 IC Reference Grid
    if (model.circuitLab.ics.length > 0) {
      const activeIcId = selectedProjects.length === 1 ? selectedProjects[0].icId : undefined;
      const relevantIcs = options.allCircuitProjects
        ? model.circuitLab.ics
        : activeIcId
        ? model.circuitLab.ics.filter((ic) => ic.id === activeIcId)
        : [];

      if (relevantIcs.length > 0) {
        const icBox = el('div', {
          className: 'stj-sheet-block',
          style: 'margin-top:8px; break-inside:avoid;',
        });
        icBox.appendChild(
          el('h3', {
            text: labels.icReferenceHeading,
            style:
              'margin:0 0 6px 0; font-size:12px; font-weight:800; text-transform:uppercase; color:#334155;',
          })
        );
        const grid = el('div', {
          style: 'display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:8px;',
        });
        for (const ic of relevantIcs) {
          const icCard = el('div', {
            style: 'border:1px solid #cbd5e1; border-radius:5px; padding:7px 9px; font-size:11px;',
          });
          const icTitle = el('div', { style: 'font-weight:800; margin-bottom:2px;' });
          icTitle.appendChild(el('span', { text: ic.name, noTranslate: true }));
          icTitle.appendChild(document.createTextNode(` — ${ic.subtitle}`));
          icCard.appendChild(icTitle);
          if (ic.desc) {
            icCard.appendChild(
              el('div', { text: ic.desc, style: 'color:#475569; margin-bottom:4px;' })
            );
          }
          if (ic.pins.length > 0) {
            icCard.appendChild(
              el('div', {
                text: ic.pins.map((pin, pIdx) => `P${pIdx + 1}:${pin}`).join('  •  '),
                noTranslate: true,
                style:
                  'font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:10px; color:#0f172a; background:#f8fafc; padding:3px 5px; border-radius:3px;',
              })
            );
          }
          grid.appendChild(icCard);
        }
        icBox.appendChild(grid);
        clSection.appendChild(icBox);
      }
    }

    sheet.appendChild(clSection);
  }

  // --- Simulation Controls / Variables ---
  if (model.inputs.length > 0) {
    const sec = el('section', {
      className: 'stj-sheet-block',
      style: 'margin-bottom:14px; break-inside:avoid;',
    });
    sec.appendChild(
      el('h2', {
        text: labels.controlsHeading,
        style:
          'margin:0 0 6px 0; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0f172a; border-bottom:1px solid #cbd5e1; padding-bottom:3px;',
      })
    );
    const table = el('table', {
      style: 'width:100%; border-collapse:collapse; font-size:11.5px;',
    });
    const tbody = el('tbody');
    for (const inp of model.inputs) {
      const tr = el('tr', { style: 'border-bottom:1px solid #e2e8f0;' });
      tr.appendChild(el('td', { text: inp.label, style: 'padding:3px 6px; font-weight:700;' }));
      const rangeStr =
        inp.min !== undefined && inp.max !== undefined
          ? `${inp.min} – ${inp.max}${inp.defaultVal !== undefined ? ` (default: ${inp.defaultVal})` : ''}`
          : inp.defaultVal !== undefined
          ? String(inp.defaultVal)
          : '—';
      tr.appendChild(
        el('td', {
          text: rangeStr,
          noTranslate: true,
          style:
            'padding:3px 6px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; color:#334155; text-align:right;',
        })
      );
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    sec.appendChild(table);
    sheet.appendChild(sec);
  }

  // --- Lesson Notes / Subtitles ---
  if (model.notes.length > 0) {
    const sec = el('section', {
      className: 'stj-sheet-block',
      style: 'margin-bottom:14px; break-inside:avoid;',
    });
    sec.appendChild(
      el('h2', {
        text: labels.notesHeading,
        style:
          'margin:0 0 6px 0; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0f172a; border-bottom:1px solid #cbd5e1; padding-bottom:3px;',
      })
    );
    const ul = el('ul', { style: 'margin:0; padding-left:18px;' });
    for (const note of model.notes) {
      ul.appendChild(el('li', { text: note, style: 'margin-bottom:4px; color:#1e293b;' }));
    }
    sec.appendChild(ul);
    sheet.appendChild(sec);
  }

  // --- Checkpoints & Comprehension Questions ---
  if (model.checkpoints.length > 0) {
    const sec = el('section', { style: 'margin-bottom:14px;' });
    sec.appendChild(
      el('h2', {
        text: labels.questionsHeading,
        style:
          'margin:0 0 8px 0; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0f172a; border-bottom:1px solid #cbd5e1; padding-bottom:3px;',
      })
    );

    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    for (const cp of model.checkpoints) {
      const qBox = el('div', {
        className: 'stj-sheet-block',
        style: 'margin-bottom:10px; break-inside:avoid;',
      });
      const qTitle = el('div', { style: 'font-weight:700; margin-bottom:4px; color:#0f172a;' });
      qTitle.appendChild(el('span', { text: `${cp.index}. `, noTranslate: true }));
      qTitle.appendChild(document.createTextNode(cp.prompt));
      qBox.appendChild(qTitle);

      const optsGrid = el('div', {
        style: 'display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:4px 14px; padding-left:14px;',
      });
      cp.options.forEach((opt, oIdx) => {
        const optRow = el('div', { style: 'font-size:12px; color:#1e293b;' });
        optRow.appendChild(
          el('span', {
            text: `☐ ${letters[oIdx] || oIdx + 1}) `,
            noTranslate: true,
            style: 'font-weight:700;',
          })
        );
        optRow.appendChild(document.createTextNode(opt));
        optsGrid.appendChild(optRow);
      });
      qBox.appendChild(optsGrid);
      sec.appendChild(qBox);
    }
    sheet.appendChild(sec);

    // --- Optional Teacher Answer Key ---
    if (options.includeAnswerKey) {
      const keySec = el('section', {
        className: 'stj-sheet-answer-key',
        style:
          'margin-top:16px; padding-top:10px; border-top:2px dashed #64748b; break-before:auto; break-inside:avoid;',
      });
      keySec.appendChild(
        el('h2', {
          text: labels.answerKeyHeading,
          style:
            'margin:0 0 8px 0; font-size:12px; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; color:#0f172a;',
        })
      );
      for (const cp of model.checkpoints) {
        const ansLetter = letters[cp.answerIndex] || String(cp.answerIndex + 1);
        const ansText = cp.options[cp.answerIndex] || '';
        const row = el('div', {
          style: 'margin-bottom:6px; font-size:12px; color:#1e293b;',
        });
        row.appendChild(
          el('strong', {
            text: `Q${cp.index}: ${ansLetter}) `,
            noTranslate: true,
          })
        );
        row.appendChild(document.createTextNode(ansText));
        if (cp.explanation) {
          row.appendChild(
            el('div', {
              text: cp.explanation,
              style: 'color:#475569; padding-left:14px; font-size:11.5px;',
            })
          );
        }
        keySec.appendChild(row);
      }
      sheet.appendChild(keySec);
    }
  }

  // --- Footer Provenance ---
  const foot = el('footer', {
    style:
      'margin-top:14px; padding-top:6px; border-top:1px solid #cbd5e1; display:flex; justify-content:space-between; font-size:10px; color:#64748b; gap:8px; flex-wrap:wrap;',
  });
  foot.appendChild(el('span', { text: labels.footerNote }));
  foot.appendChild(
    el('span', {
      text: `ID: ${model.id} • ${(model.sourceByteSize / 1024).toFixed(1)} KB AST source`,
      noTranslate: true,
    })
  );
  sheet.appendChild(foot);

  return sheet;
}

/**
 * Serializes the active lab sheet into ultra-compact plain Markdown (< 2 KB)
 * for offline USB transfer, LMS paste, or text-only printing.
 */
export function serializeDocModelToMarkdown(
  model: CartridgeDocModel,
  options: LabSheetRenderOptions
): string {
  const out: string[] = [];
  out.push(`# ${model.title}`);
  out.push(`*${model.stage} • ${model.category} • Format: ${model.format}*`);
  out.push('');

  if (model.circuitLab && model.circuitLab.projects.length > 0) {
    const activeIdx = Math.max(
      0,
      Math.min(options.activeProjectIndex || 0, model.circuitLab.projects.length - 1)
    );
    const projects = options.allCircuitProjects
      ? model.circuitLab.projects
      : [model.circuitLab.projects[activeIdx]];
    const icById = new Map(model.circuitLab.ics.map((ic) => [ic.id, ic]));

    out.push('## Electronic Project Lab — Wiring Sequence');
    for (const p of projects) {
      const icName = p.icId ? ` [${icById.get(p.icId)?.name || p.icId.toUpperCase()}]` : '';
      out.push(`### #${String(p.number).padStart(2, '0')} ${p.title}${icName}`);
      if (p.hint) out.push(`> ${p.hint}`);
      for (const w of p.wires) {
        out.push(`- [ ] **${w.a}–${w.b}** (${w.aLabel} → ${w.bLabel})`);
      }
      out.push('');
    }
  }

  if (model.inputs.length > 0) {
    out.push('## Controls & Variables');
    for (const inp of model.inputs) {
      const range =
        inp.min !== undefined && inp.max !== undefined ? ` (${inp.min}–${inp.max})` : '';
      out.push(`- **${inp.label}**${range}`);
    }
    out.push('');
  }

  if (model.notes.length > 0) {
    out.push('## Key Concepts');
    for (const n of model.notes) out.push(`- ${n}`);
    out.push('');
  }

  if (model.checkpoints.length > 0) {
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    out.push('## Questions');
    for (const cp of model.checkpoints) {
      out.push(`${cp.index}. **${cp.prompt}**`);
      cp.options.forEach((o, i) => out.push(`   - [ ] ${letters[i] || i + 1}) ${o}`));
    }
    out.push('');
    if (options.includeAnswerKey) {
      out.push('## Answer Key');
      for (const cp of model.checkpoints) {
        const l = letters[cp.answerIndex] || String(cp.answerIndex + 1);
        out.push(`- **Q${cp.index}:** ${l}) ${cp.options[cp.answerIndex] || ''}`);
        if (cp.explanation) out.push(`  - *${cp.explanation}*`);
      }
      out.push('');
    }
  }

  return out.join('\n');
}
