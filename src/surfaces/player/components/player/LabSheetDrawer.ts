// src/components/player/LabSheetDrawer.ts
// Lazy-loaded Classroom Lab Sheet, Subject Booklet & Technical Dossier Engine
// (0 KB initial boot cost • 0 KB static PDFs • on-device PDF 1.4 + Chrome Translator API).

import {
  loadCartridgeDocModel,
  renderLabSheetDocument,
  serializeDocModelToMarkdown,
  translateCartridgeDocModel,
  type CartridgeDocModel,
  type DocUiLabels,
  type LabSheetRenderOptions,
} from '../../../../utils/cartridgeDocEngine';
import {
  buildLanguageSelectOptionsHtml,
  getSavedLanguage,
} from '../../../../engine/operational-language';
import type {
  BookletPackDescriptor,
  CompiledBooklet,
} from '../../../../utils/bookletDocCompiler';

export type DocDrawerMode = 'single' | 'booklet' | 'dossier';

export interface LabSheetDrawerProps {
  presetId: string;
  baseUrl: string;
  activeProjectIndex?: number;
  initialMode?: DocDrawerMode;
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
    'display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px; padding-bottom:10px; border-bottom:1px solid #1e293b;'
  );

  const leftGroup = document.createElement('div');
  leftGroup.setAttribute('style', 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;');

  const modeTabs = document.createElement('div');
  modeTabs.setAttribute(
    'style',
    'display:inline-flex; gap:4px; background:#0f172a; padding:3px; border-radius:7px; border:1px solid #334155;'
  );

  const makeTabBtn = (id: DocDrawerMode, label: string) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.docMode = id;
    btn.textContent = label;
    btn.setAttribute(
      'style',
      'padding:4px 9px; border-radius:5px; border:none; font-size:0.75rem; font-weight:800; cursor:pointer; background:transparent; color:#94a3b8;'
    );
    return btn;
  };

  const tabSingle = makeTabBtn('single', '📄 Current Lab');
  const tabBooklet = makeTabBtn('booklet', '📚 Subject Booklet');
  const tabDossier = makeTabBtn('dossier', '🏛️ Tech Dossier');
  modeTabs.append(tabSingle, tabBooklet, tabDossier);
  leftGroup.appendChild(modeTabs);

  const statusBadge = document.createElement('span');
  statusBadge.setAttribute('style', 'font-size:0.72rem; color:#94a3b8; font-weight:600;');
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

  const downloadPdfBtn = document.createElement('button');
  downloadPdfBtn.type = 'button';
  downloadPdfBtn.textContent = '⬇️ Download .PDF';
  downloadPdfBtn.title =
    'Synthesize and save a standalone offline A4 .pdf file directly to Downloads (0 KB embedded fonts)';
  downloadPdfBtn.setAttribute(
    'style',
    'padding:5px 11px; border-radius:6px; background:#065f46; color:#ecfdf5; border:1px solid #10b981; font-size:0.78rem; font-weight:800; cursor:pointer;'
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

  rightGroup.append(printBtn, downloadPdfBtn, copyMdBtn, closeBtn);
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

  // Subject Booklet Pack selector (visible only in 'booklet' mode)
  const packSelectWrap = document.createElement('label');
  packSelectWrap.setAttribute(
    'style',
    'display:none; align-items:center; gap:5px; font-weight:600;'
  );
  const packSelectLabel = document.createElement('span');
  packSelectLabel.textContent = 'Subject Pack:';
  const packSelect = document.createElement('select');
  packSelect.setAttribute(
    'style',
    'padding:3px 8px; border-radius:5px; background:#0f172a; color:#f8fafc; border:1px solid #0284c7; font-size:0.75rem; font-weight:700; max-width:250px;'
  );
  packSelectWrap.append(packSelectLabel, packSelect);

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
    packSelectWrap,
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
  let activeMode: DocDrawerMode = props.initialMode || 'single';
  let baseModel: CartridgeDocModel | null = null;
  let activeModel: CartridgeDocModel | null = null;
  let activeLabels: DocUiLabels | undefined = undefined;
  let activeBooklet: CompiledBooklet | null = null;
  let bookletPacks: BookletPackDescriptor[] = [];
  let bookletModulePromise: Promise<typeof import('../../../../utils/bookletDocCompiler')> | null = null;
  let selectedLang = initialLang;
  let renderSeq = 0;

  const loadBookletCompiler = () => {
    if (!bookletModulePromise) {
      bookletModulePromise = import('../../../../utils/bookletDocCompiler').catch((err) => {
        bookletModulePromise = null;
        throw err;
      });
    }
    return bookletModulePromise;
  };

  const getSingleOptions = (): LabSheetRenderOptions => ({
    includeDiagram: diagramToggle.cb.checked,
    includeAnswerKey: answerKeyToggle.cb.checked,
    allCircuitProjects: allProjectsToggle.cb.checked,
    activeProjectIndex: Math.max(0, parseInt(projectSelect.value || '0', 10) || 0),
    inkSaver: inkSaverToggle.cb.checked,
  });

  const syncModeUi = () => {
    for (const btn of [tabSingle, tabBooklet, tabDossier]) {
      const isAct = btn.dataset.docMode === activeMode;
      btn.style.background = isAct ? '#0284c7' : 'transparent';
      btn.style.color = isAct ? '#ffffff' : '#94a3b8';
    }
    const isSingle = activeMode === 'single';
    diagramToggle.lbl.style.display = isSingle ? 'inline-flex' : 'none';
    langWrap.style.display = isSingle ? 'inline-flex' : 'none';
    packSelectWrap.style.display = activeMode === 'booklet' ? 'inline-flex' : 'none';
    if (!isSingle) {
      allProjectsToggle.lbl.style.display = 'none';
      projectSelectWrap.style.display = 'none';
      answerKeyToggle.lbl.style.display = 'inline-flex';
    } else if (baseModel) {
      answerKeyToggle.lbl.style.display = baseModel.checkpoints.length > 0 ? 'inline-flex' : 'none';
      const hasCircuits = Boolean(baseModel.circuitLab && baseModel.circuitLab.projects.length > 0);
      allProjectsToggle.lbl.style.display = hasCircuits ? 'inline-flex' : 'none';
      projectSelectWrap.style.display = hasCircuits ? 'inline-flex' : 'none';
    }
  };

  const paintPreview = () => {
    if (!root.isConnected) return;
    if (activeMode === 'single') {
      if (!activeModel) return;
      const sheetEl = renderLabSheetDocument(activeModel, getSingleOptions(), activeLabels);
      previewFrame.replaceChildren(sheetEl);
    } else if (activeBooklet) {
      void loadBookletCompiler().then(({ renderBookletPreviewDocument }) => {
        if (!root.isConnected || !activeBooklet || activeMode === 'single') return;
        const el = renderBookletPreviewDocument(activeBooklet, {
          includeAnswerKey: answerKeyToggle.cb.checked,
          inkSaver: inkSaverToggle.cb.checked,
        });
        previewFrame.replaceChildren(el);
      });
    }
  };

  const applyTranslationAndPaint = async (lang: string) => {
    if (!baseModel) return;
    const seq = ++renderSeq;
    selectedLang = lang || 'en';
    statusBadge.textContent =
      selectedLang === 'en'
        ? 'Synthesized from AST (0 KB PDFs)'
        : `⏳ Translating on-device (${selectedLang.toUpperCase()})…`;

    const res = await translateCartridgeDocModel(baseModel, selectedLang);
    if (seq !== renderSeq || !root.isConnected || activeMode !== 'single') return;
    activeModel = res.model;
    activeLabels = res.labels;
    statusBadge.textContent = `✓ ${res.engineNote}`;
    paintPreview();
  };

  const loadSingleLab = () => {
    if (baseModel) {
      syncModeUi();
      void applyTranslationAndPaint(selectedLang);
      return;
    }
    const msg = document.createElement('div');
    msg.setAttribute('style', 'padding:24px; text-align:center; color:#94a3b8; font-size:0.82rem;');
    msg.textContent = '⏳ Compiling worksheet directly from cartridge AST…';
    previewFrame.replaceChildren(msg);

    void loadCartridgeDocModel(props.presetId, props.baseUrl)
      .then((model) => {
        if (!root.isConnected) return;
        baseModel = model;
        if (model.circuitLab && model.circuitLab.projects.length > 0) {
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
        syncModeUi();
        if (activeMode === 'single') {
          void applyTranslationAndPaint(selectedLang);
        }
      })
      .catch((err) => {
        if (!root.isConnected) return;
        statusBadge.textContent = 'Could not load cartridge AST source.';
        const errBox = document.createElement('div');
        errBox.setAttribute('style', 'padding:16px; color:#fca5a5; font-size:0.8rem;');
        errBox.textContent = `Could not generate lab sheet: ${err?.message || 'Unknown error'}`;
        previewFrame.replaceChildren(errBox);
      });
  };

  const loadSubjectBooklet = async (packId?: string) => {
    const seq = ++renderSeq;
    syncModeUi();
    statusBadge.textContent = '⏳ Compiling multi-cartridge subject booklet…';
    const msg = document.createElement('div');
    msg.setAttribute('style', 'padding:24px; text-align:center; color:#94a3b8; font-size:0.82rem;');
    msg.textContent = '⏳ Decoding .astb cartridges in parallel on-device…';
    previewFrame.replaceChildren(msg);

    try {
      const mod = await loadBookletCompiler();
      if (bookletPacks.length === 0) {
        bookletPacks = mod.getBookletPacks();
        packSelect.replaceChildren();
        for (const p of bookletPacks) {
          const opt = document.createElement('option');
          opt.value = p.id;
          opt.textContent = `${p.id} (${p.count} modules)`;
          packSelect.appendChild(opt);
        }
      }
      const chosenId = (packId || packSelect.value || bookletPacks[0]?.id) as any;
      if (chosenId) packSelect.value = chosenId;
      const booklet = await mod.compileSubjectBooklet(chosenId, props.baseUrl);
      if (seq !== renderSeq || !root.isConnected || activeMode !== 'booklet') return;
      activeBooklet = booklet;
      statusBadge.textContent = `✓ ${booklet.chapters.length} modules compiled (${(booklet.totalSourceBytes / 1024).toFixed(1)} KB AST source)`;
      paintPreview();
    } catch (err: any) {
      if (!root.isConnected) return;
      statusBadge.textContent = `Could not compile booklet: ${err?.message || 'error'}`;
    }
  };

  const loadTechDossier = async () => {
    const seq = ++renderSeq;
    syncModeUi();
    statusBadge.textContent = '⏳ Compiling Lumina Architecture Dossier…';
    const msg = document.createElement('div');
    msg.setAttribute('style', 'padding:24px; text-align:center; color:#94a3b8; font-size:0.82rem;');
    msg.textContent = '⏳ Parsing lumina-architecture.ast on-device…';
    previewFrame.replaceChildren(msg);

    try {
      const mod = await loadBookletCompiler();
      const dossier = await mod.compileTechnicalDossier(props.baseUrl);
      if (seq !== renderSeq || !root.isConnected || activeMode !== 'dossier') return;
      activeBooklet = dossier;
      statusBadge.textContent = `✓ 5-Chapter Technical Dossier compiled (${(dossier.totalSourceBytes / 1024).toFixed(1)} KB source)`;
      paintPreview();
    } catch (err: any) {
      if (!root.isConnected) return;
      statusBadge.textContent = `Could not compile dossier: ${err?.message || 'error'}`;
    }
  };

  // Mode tab listeners
  const switchMode = (next: DocDrawerMode) => {
    if (activeMode === next && (next === 'single' ? baseModel : activeBooklet)) return;
    activeMode = next;
    activeBooklet = null;
    if (next === 'single') loadSingleLab();
    else if (next === 'booklet') void loadSubjectBooklet();
    else void loadTechDossier();
  };

  tabSingle.addEventListener('click', () => switchMode('single'));
  tabBooklet.addEventListener('click', () => switchMode('booklet'));
  tabDossier.addEventListener('click', () => switchMode('dossier'));
  packSelect.addEventListener('change', () => {
    if (activeMode === 'booklet') void loadSubjectBooklet(packSelect.value);
  });

  // Option listeners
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

  // Native Browser Print / Save as PDF
  printBtn.addEventListener('click', () => {
    if (activeMode === 'single' ? !activeModel : !activeBooklet) return;
    document.body.classList.add('stj-printing-labsheet');
    const cleanup = () => {
      document.body.classList.remove('stj-printing-labsheet');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  });

  // Direct 1-click offline .PDF file synthesizer (lazy-loads microPdfWriter on click)
  downloadPdfBtn.addEventListener('click', () => {
    if (activeMode === 'single' ? !activeModel : !activeBooklet) return;
    downloadPdfBtn.disabled = true;
    downloadPdfBtn.textContent = '⏳ Building .PDF…';
    void import('../../../../utils/microPdfWriter')
      .then(({ downloadLabSheetPdf, downloadBookletPdf }) => {
        if (activeMode === 'single' && activeModel) {
          const { bytes, filename, nonLatinNotice } = downloadLabSheetPdf(
            activeModel,
            getSingleOptions(),
            activeLabels
          );
          const kb = (bytes / 1024).toFixed(1);
          statusBadge.textContent = nonLatinNotice
            ? `✓ Saved ${filename} (${kb} KB) — Tip: use Print / Save PDF for full non-Latin script shaping.`
            : `✓ Saved ${filename} (${kb} KB • 0 KB fonts • offline PDF 1.4)`;
        } else if (activeBooklet) {
          const { bytes, filename } = downloadBookletPdf(activeBooklet, {
            includeAnswerKey: answerKeyToggle.cb.checked,
            inkSaver: inkSaverToggle.cb.checked,
          });
          statusBadge.textContent = `✓ Saved ${filename} (${(bytes / 1024).toFixed(1)} KB • 0 KB fonts • multi-page PDF 1.4)`;
        }
        downloadPdfBtn.textContent = '✓ Saved .PDF';
        setTimeout(() => {
          downloadPdfBtn.textContent = '⬇️ Download .PDF';
          downloadPdfBtn.disabled = false;
        }, 1800);
      })
      .catch(() => {
        statusBadge.textContent = 'Could not generate direct PDF — try Print / Save PDF.';
        downloadPdfBtn.textContent = '⬇️ Download .PDF';
        downloadPdfBtn.disabled = false;
      });
  });

  // Compact Plain-Text / Markdown copy
  copyMdBtn.addEventListener('click', () => {
    const copyText = (txt: string) => {
      if (!navigator.clipboard?.writeText) return;
      navigator.clipboard
        .writeText(txt)
        .then(() => {
          copyMdBtn.textContent = '✓ Copied!';
          setTimeout(() => {
            copyMdBtn.textContent = '📋 Copy Text';
          }, 1800);
        })
        .catch(() => {});
    };

    if (activeMode === 'single' && activeModel) {
      copyText(serializeDocModelToMarkdown(activeModel, getSingleOptions()));
    } else if (activeBooklet) {
      void loadBookletCompiler().then(({ serializeBookletToMarkdown }) => {
        if (!activeBooklet) return;
        copyText(
          serializeBookletToMarkdown(activeBooklet, {
            includeAnswerKey: answerKeyToggle.cb.checked,
            inkSaver: inkSaverToggle.cb.checked,
          })
        );
      });
    }
  });

  // Boot initial mode
  syncModeUi();
  if (activeMode === 'single') loadSingleLab();
  else if (activeMode === 'booklet') void loadSubjectBooklet();
  else void loadTechDossier();

  return root;
}
