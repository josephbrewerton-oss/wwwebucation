// src/components/player/LabSheetDrawer.ts
// Lazy-loaded Classroom Lab Sheet & Native Print-to-PDF Drawer (0 KB initial boot cost).
// Synthesizes A4 printable handouts, 150-in-1 wiring manuals, and answer keys on-device
// directly from cartridge AST/ASTB + SVG data, with built-in Chrome Translator API support.

import {
  loadCartridgeDocModel,
  renderLabSheetDocument,
  serializeDocModelToMarkdown,
  translateCartridgeDocModel,
  type CartridgeDocModel,
  type DocUiLabels,
  type LabSheetRenderOptions,
} from '../../utils/cartridgeDocEngine';
import {
  buildLanguageSelectOptionsHtml,
  getSavedLanguage,
} from '../../engine/operational-language';

export interface LabSheetDrawerProps {
  presetId: string;
  baseUrl: string;
  activeProjectIndex?: number;
  onClose: () => void;
}

function prewarmNativeTranslator(langCode: string) {
  if (!langCode || langCode === 'en') return;
  try {
    const win = window as any;
    const api = win.Translator || (typeof self !== 'undefined' ? (self as any).Translator : null);
    if (!api || typeof api.create !== 'function') return;
    const pairKey = `en->${langCode}`;
    if (!win.__stjPrewarmedTranslators) win.__stjPrewarmedTranslators = {};
    if (win.__stjPrewarmedTranslators[pairKey]) return;
    const p = Promise.resolve()
      .then(() => api.create({ sourceLanguage: 'en', targetLanguage: langCode }))
      .catch(() => {
        delete win.__stjPrewarmedTranslators[pairKey];
        return null;
      });
    win.__stjPrewarmedTranslators[pairKey] = p;
  } catch {}
}

export function renderLabSheetDrawer(props: LabSheetDrawerProps): HTMLElement {
  const root = document.createElement('div');
  root.className = 'stj-labsheet-drawer';
  root.setAttribute(
    'style',
    'padding:14px 18px 18px; background:#0b1220; color:#f8fafc; border-bottom:1px solid #334155;'
  );

  // --- Controls Bar (Hidden during @media print) ---
  const bar = document.createElement('div');
  bar.className = 'no-print';
  bar.setAttribute(
    'style',
    'display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid #1e293b;'
  );

  const leftGroup = document.createElement('div');
  leftGroup.setAttribute('style', 'display:flex; align-items:center; gap:10px; flex-wrap:wrap;');

  const heading = document.createElement('div');
  heading.setAttribute('style', 'font-size:0.86rem; font-weight:800; color:#e2e8f0;');
  heading.textContent = '📄 Lab Sheet & Print-to-PDF Engine';
  leftGroup.appendChild(heading);

  const statusBadge = document.createElement('span');
  statusBadge.setAttribute(
    'style',
    'font-size:0.72rem; color:#94a3b8; font-weight:600;'
  );
  statusBadge.textContent = 'Synthesizing from AST…';
  leftGroup.appendChild(statusBadge);
  bar.appendChild(leftGroup);

  const rightGroup = document.createElement('div');
  rightGroup.setAttribute('style', 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;');

  const printBtn = document.createElement('button');
  printBtn.type = 'button';
  printBtn.textContent = '🖨️ Print / Save PDF';
  printBtn.setAttribute(
    'style',
    'padding:5px 12px; border-radius:6px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.78rem; font-weight:800; cursor:pointer;'
  );

  const copyMdBtn = document.createElement('button');
  copyMdBtn.type = 'button';
  copyMdBtn.textContent = '📋 Copy Text';
  copyMdBtn.setAttribute(
    'style',
    'padding:5px 10px; border-radius:6px; background:#1e293b; color:#cbd5e1; border:1px solid #475569; font-size:0.76rem; font-weight:700; cursor:pointer;'
  );

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕ Close';
  closeBtn.setAttribute(
    'style',
    'padding:5px 10px; border-radius:6px; background:transparent; color:#94a3b8; border:1px solid #334155; font-size:0.76rem; font-weight:700; cursor:pointer;'
  );
  closeBtn.addEventListener('click', props.onClose);

  rightGroup.append(printBtn, copyMdBtn, closeBtn);
  bar.appendChild(rightGroup);
  root.appendChild(bar);

  // --- Options Strip (Hidden during @media print) ---
  const optsBar = document.createElement('div');
  optsBar.className = 'no-print';
  optsBar.setAttribute(
    'style',
    'display:flex; flex-wrap:wrap; align-items:center; gap:12px; margin-bottom:12px; font-size:0.76rem; color:#cbd5e1;'
  );

  const makeToggle = (labelText: string, checked: boolean) => {
    const lbl = document.createElement('label');
    lbl.setAttribute(
      'style',
      'display:inline-flex; align-items:center; gap:5px; cursor:pointer; user-select:none; font-weight:600;'
    );
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = checked;
    const span = document.createElement('span');
    span.textContent = labelText;
    lbl.append(cb, span);
    return { lbl, cb };
  };

  const diagramToggle = makeToggle('Include Diagram', true);
  const answerKeyToggle = makeToggle('Teacher Answer Key', false);
  const inkSaverToggle = makeToggle('Ink-Saver B&W', false);
  const allProjectsToggle = makeToggle('All Lab Projects (Booklet)', false);
  allProjectsToggle.lbl.style.display = 'none';

  const projectSelectWrap = document.createElement('label');
  projectSelectWrap.setAttribute(
    'style',
    'display:none; align-items:center; gap:5px; font-weight:600;'
  );
  const projectSelectLabel = document.createElement('span');
  projectSelectLabel.textContent = 'Project:';
  const projectSelect = document.createElement('select');
  projectSelect.setAttribute(
    'style',
    'padding:3px 8px; border-radius:5px; background:#0f172a; color:#f8fafc; border:1px solid #334155; font-size:0.75rem; font-weight:600; max-width:220px;'
  );
  projectSelectWrap.append(projectSelectLabel, projectSelect);

  const langWrap = document.createElement('label');
  langWrap.setAttribute(
    'style',
    'display:inline-flex; align-items:center; gap:5px; font-weight:600; margin-left:auto;'
  );
  const langSpan = document.createElement('span');
  langSpan.textContent = '🌐 Language:';
  const langSelect = document.createElement('select');
  langSelect.setAttribute(
    'style',
    'padding:3px 8px; border-radius:5px; background:#0f172a; color:#f8fafc; border:1px solid #0284c7; font-size:0.75rem; font-weight:700; max-width:190px;'
  );
  const initialLang = getSavedLanguage() || 'en';
  // buildLanguageSelectOptionsHtml returns trusted static option markup from operational-language.ts
  langSelect.innerHTML = buildLanguageSelectOptionsHtml(initialLang);
  langWrap.append(langSpan, langSelect);

  optsBar.append(
    diagramToggle.lbl,
    answerKeyToggle.lbl,
    inkSaverToggle.lbl,
    allProjectsToggle.lbl,
    projectSelectWrap,
    langWrap
  );
  root.appendChild(optsBar);

  // --- Preview Viewport ---
  const previewFrame = document.createElement('div');
  previewFrame.className = 'stj-labsheet-preview-frame';
  previewFrame.setAttribute(
    'style',
    'max-height:420px; overflow-y:auto; padding:12px; background:#1e293b; border-radius:8px; border:1px solid #334155;'
  );
  const loadingMsg = document.createElement('div');
  loadingMsg.setAttribute('style', 'padding:24px; text-align:center; color:#94a3b8; font-size:0.82rem;');
  loadingMsg.textContent = '⏳ Compiling worksheet directly from cartridge AST…';
  previewFrame.appendChild(loadingMsg);
  root.appendChild(previewFrame);

  // --- Reactive State ---
  let baseModel: CartridgeDocModel | null = null;
  let activeModel: CartridgeDocModel | null = null;
  let activeLabels: DocUiLabels | undefined = undefined;
  let selectedLang = initialLang;
  let renderSeq = 0;

  const getOptions = (): LabSheetRenderOptions => ({
    includeDiagram: diagramToggle.cb.checked,
    includeAnswerKey: answerKeyToggle.cb.checked,
    allCircuitProjects: allProjectsToggle.cb.checked,
    activeProjectIndex: Math.max(0, parseInt(projectSelect.value || '0', 10) || 0),
    inkSaver: inkSaverToggle.cb.checked,
  });

  const paintPreview = () => {
    if (!activeModel || !root.isConnected) return;
    const sheetEl = renderLabSheetDocument(activeModel, getOptions(), activeLabels);
    previewFrame.replaceChildren(sheetEl);
  };

  const applyTranslationAndPaint = async (lang: string) => {
    if (!baseModel) return;
    const seq = ++renderSeq;
    selectedLang = lang || 'en';
    statusBadge.textContent =
      selectedLang === 'en' ? 'Synthesized from AST (0 KB PDFs)' : `⏳ Translating on-device (${selectedLang.toUpperCase()})…`;

    const res = await translateCartridgeDocModel(baseModel, selectedLang);
    if (seq !== renderSeq || !root.isConnected) return;
    activeModel = res.model;
    activeLabels = res.labels;
    statusBadge.textContent = `✓ ${res.engineNote}`;
    paintPreview();
  };

  // Wire controls
  diagramToggle.cb.addEventListener('change', paintPreview);
  answerKeyToggle.cb.addEventListener('change', paintPreview);
  inkSaverToggle.cb.addEventListener('change', paintPreview);
  allProjectsToggle.cb.addEventListener('change', () => {
    projectSelect.disabled = allProjectsToggle.cb.checked;
    paintPreview();
  });
  projectSelect.addEventListener('change', paintPreview);
  langSelect.addEventListener('change', () => {
    const nextLang = langSelect.value || 'en';
    prewarmNativeTranslator(nextLang);
    void applyTranslationAndPaint(nextLang);
  });

  // Native Browser Print / Save as PDF (isolates #vector-printable-worksheet cleanly)
  printBtn.addEventListener('click', () => {
    if (!activeModel) return;
    document.body.classList.add('stj-printing-labsheet');
    const cleanup = () => {
      document.body.classList.remove('stj-printing-labsheet');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    // Safety fallback if browser suppresses afterprint event
    setTimeout(cleanup, 1500);
  });

  copyMdBtn.addEventListener('click', () => {
    if (!activeModel) return;
    const md = serializeDocModelToMarkdown(activeModel, getOptions());
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(md)
        .then(() => {
          copyMdBtn.textContent = '✓ Copied!';
          setTimeout(() => {
            copyMdBtn.textContent = '📋 Copy Text';
          }, 1800);
        })
        .catch(() => {});
    }
  });

  // Load cartridge AST/ASTB asynchronously
  void loadCartridgeDocModel(props.presetId, props.baseUrl)
    .then((model) => {
      if (!root.isConnected) return;
      baseModel = model;

      // Show/hide contextual toggles
      answerKeyToggle.lbl.style.display = model.checkpoints.length > 0 ? 'inline-flex' : 'none';
      if (model.circuitLab && model.circuitLab.projects.length > 0) {
        allProjectsToggle.lbl.style.display = 'inline-flex';
        projectSelectWrap.style.display = 'inline-flex';
        projectSelect.replaceChildren();
        model.circuitLab.projects.forEach((p, idx) => {
          const opt = document.createElement('option');
          opt.value = String(idx);
          opt.textContent = `#${String(p.number).padStart(2, '0')} ${p.title}`;
          projectSelect.appendChild(opt);
        });
        const initIdx = Math.max(
          0,
          Math.min(props.activeProjectIndex || 0, model.circuitLab.projects.length - 1)
        );
        projectSelect.value = String(initIdx);
      }

      void applyTranslationAndPaint(selectedLang);
    })
    .catch((err) => {
      if (!root.isConnected) return;
      statusBadge.textContent = 'Could not load cartridge AST source.';
      const errBox = document.createElement('div');
      errBox.setAttribute('style', 'padding:16px; color:#fca5a5; font-size:0.8rem;');
      errBox.textContent = `Could not generate lab sheet: ${err?.message || 'Unknown error'}`;
      previewFrame.replaceChildren(errBox);
    });

  return root;
}
