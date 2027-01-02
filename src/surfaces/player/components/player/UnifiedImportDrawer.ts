// src/components/player/UnifiedImportDrawer.ts
/**
 * Unified "One Plughole" Multi-Format Teaching Object Importer Drawer.
 *
 * Strictly lazy-loaded on demand (0 KB added to initial SPA boot shell).
 * Presents one clear drop-box that auto-detects .astb, .ast, .ast.svg, .svg,
 * Flash .swf, interactive video (.mp4/.webm), and Cartridge .json (including .astb+.svg / .ast+.svg duos),
 * while keeping the Quick Builder and Flash Run-to-Convert tabs 1 click away.
 */

import { UNIFIED_CARTRIDGE_ACCEPT } from '../../services/cartridgeImporter';
import { isSignedOnlyPolicyActive } from '../../../../services/siteConfigStore';

export type UnifiedImportTab = 'auto' | 'create' | 'swf';

export interface UnifiedImportDrawerProps {
  initialTab: UnifiedImportTab;
  onTabChange: (tab: UnifiedImportTab) => void;
  onFilesSelected: (files: File[]) => void;
  onLaunchPreset: (presetId: string) => void;
  onMountQuickBuilder: (targetEl: HTMLElement) => void;
  onMountSwfStudio: (targetEl: HTMLElement) => void;
  onClose: () => void;
}

const QUICK_SCIENCE_PRESETS: Array<{ id: string; label: string }> = [
  { id: 'electric-circuits', label: "⚡ Ohm's Law" },
  { id: 'faraday-induction', label: "🧲 Faraday's Law" },
  { id: 'pendulum-lab', label: '⏱️ Pendulum Lab' },
  { id: 'acid-base-lab', label: '🧪 Acid-Base pH' },
  { id: 'balancing-chemical', label: '⚗️ Chemical Equations' },
];

export function renderUnifiedImportDrawer(props: UnifiedImportDrawerProps): HTMLElement {
  const root = document.createElement('div');
  root.className = 'unified-import-drawer';
  root.style.cssText = 'color:#f8fafc; font-family:inherit;';

  const signedOnlyActive = isSignedOnlyPolicyActive();

  // Header & Tab Switcher
  const header = document.createElement('div');
  header.style.cssText =
    'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid #334155;';

  const titleWrap = document.createElement('div');
  const titleEl = document.createElement('div');
  titleEl.style.cssText = 'font-size:0.96rem; font-weight:800; color:#f8fafc; letter-spacing:-0.01em;';
  titleEl.textContent = '📥 Import Any Lab or Teaching Object';
  const subEl = document.createElement('div');
  subEl.style.cssText = 'font-size:0.76rem; color:#94a3b8; margin-top:2px;';
  subEl.textContent =
    'One drop-box for Native Cartridges (.astb, .ast, .svg), IMS Courses (.imscc), EPUB Books (.epub), BBC Micro (.ssd, .dsd, .bas), PICO-8 (.p8.png), Videos (.mp4, .webm), Flash (.swf) & .json — 100% offline.';
  titleWrap.append(titleEl, subEl);

  const controlsWrap = document.createElement('div');
  controlsWrap.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;';

  if (!signedOnlyActive) {
    const tabs: Array<{ id: UnifiedImportTab; label: string }> = [
      { id: 'auto', label: '📥 Auto-Import (Any File)' },
      { id: 'create', label: '✨ Quick Builder' },
      { id: 'swf', label: '⚡ Flash Run-to-Convert' },
    ];

    tabs.forEach((tab) => {
      const isActive = tab.id === props.initialTab;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(isActive));
      btn.textContent = tab.label;
      btn.style.cssText = isActive
        ? 'padding:5px 11px; border-radius:7px; font-size:0.76rem; font-weight:800; cursor:pointer; background:#0284c7; color:#ffffff; border:1px solid #38bdf8;'
        : 'padding:5px 11px; border-radius:7px; font-size:0.76rem; font-weight:700; cursor:pointer; background:#1e293b; color:#cbd5e1; border:1px solid #334155;';
      btn.addEventListener('click', () => {
        if (tab.id !== props.initialTab) {
          props.onTabChange(tab.id);
        }
      });
      controlsWrap.appendChild(btn);
    });
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close ×';
  closeBtn.style.cssText =
    'padding:5px 10px; border-radius:7px; font-size:0.75rem; font-weight:700; cursor:pointer; background:transparent; color:#94a3b8; border:1px solid #475569;';
  closeBtn.addEventListener('click', props.onClose);
  controlsWrap.appendChild(closeBtn);

  header.append(titleWrap, controlsWrap);
  root.appendChild(header);

  // Explicit Safeguarding & Trust-Boundary Notice
  const safetyNotice = document.createElement('div');
  safetyNotice.setAttribute('role', 'note');
  safetyNotice.setAttribute('aria-label', 'External file safety notice');
  if (signedOnlyActive) {
    safetyNotice.style.cssText =
      'margin-bottom:12px; padding:12px 14px; border-radius:9px; background:rgba(127,29,29,0.28); border:1px solid #f87171; color:#fecaca; font-size:0.8rem; line-height:1.45;';
    const lockStrong = document.createElement('strong');
    lockStrong.style.cssText = 'color:#fef2f2; display:block; margin-bottom:4px;';
    lockStrong.textContent = '🔒 Signed-Only Institutional Mode Is Active';
    const lockText = document.createElement('span');
    lockText.textContent =
      'Importing external or unsigned files is disabled under this site policy. Only curated, signed curriculum cartridges can be loaded.';
    safetyNotice.append(lockStrong, lockText);
    root.appendChild(safetyNotice);
    return root;
  }

  safetyNotice.style.cssText =
    'margin-bottom:12px; padding:9px 12px; border-radius:8px; background:rgba(245,158,11,0.12); border:1px solid rgba(251,191,36,0.45); color:#fde68a; font-size:0.76rem; line-height:1.45; display:flex; align-items:flex-start; gap:8px;';
  const warnIcon = document.createElement('span');
  warnIcon.setAttribute('aria-hidden', 'true');
  warnIcon.textContent = '🛡️';
  warnIcon.style.cssText = 'flex-shrink:0; font-size:0.9rem; line-height:1.2;';
  const warnBody = document.createElement('div');
  const warnStrong = document.createElement('strong');
  warnStrong.style.color = '#fef3c7';
  warnStrong.textContent = 'Import only from trusted sources: ';
  const warnText = document.createElement('span');
  warnText.textContent =
    'External files run in a strict sandbox with scripts, tracking links, and unsafe text stripped automatically — however, artwork inside third-party SVGs or Flash files cannot be checked visually, so teachers should preview before showing a class.';
  warnBody.append(warnStrong, warnText);
  safetyNotice.append(warnIcon, warnBody);
  root.appendChild(safetyNotice);

  const body = document.createElement('div');
  root.appendChild(body);

  if (props.initialTab === 'create') {
    safetyNotice.style.display = 'none';
    props.onMountQuickBuilder(body);
    return root;
  }

  if (props.initialTab === 'swf') {
    props.onMountSwfStudio(body);
    return root;
  }

  // Default Tab: Unified Auto-Detecting Dropzone
  const dropZone = document.createElement('div');
  dropZone.style.cssText =
    'border:2px dashed #38bdf8; border-radius:12px; padding:22px 18px; text-align:center; background:rgba(15,23,42,0.75); transition:background 120ms ease, border-color 120ms ease; cursor:pointer;';

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = UNIFIED_CARTRIDGE_ACCEPT;
  fileInput.multiple = true;
  fileInput.style.display = 'none';

  const headline = document.createElement('div');
  headline.style.cssText = 'font-size:0.95rem; font-weight:800; color:#f8fafc; margin-bottom:6px;';
  headline.textContent = 'Drop any subject pack, IMSCC course, simulation, EPUB book, BBC Micro disc, video, PICO-8, or Flash file here';

  const hint = document.createElement('div');
  hint.style.cssText = 'font-size:0.78rem; color:#cbd5e1; max-width:640px; margin:0 auto 14px; line-height:1.45;';
  hint.textContent =
    'Automatically verifies Subject Packs (.astbs), IMS Common Cartridges (.imscc / .zip), native cartridges (.astb / .ast / .svg), EPUB books (.epub -> native BSL/TTS books), BBC Micro (.ssd / .dsd / .bas), PICO-8 (.p8 / .p8.png), videos (.mp4 / .webm), Flash (.swf), and .json — 100% offline.';

  const pickBtn = document.createElement('button');
  pickBtn.type = 'button';
  pickBtn.textContent = 'Choose File(s) from Device';
  pickBtn.style.cssText =
    'padding:8px 18px; border-radius:8px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.82rem; font-weight:700; cursor:pointer;';

  const formatsLine = document.createElement('div');
  formatsLine.style.cssText =
    'margin-top:12px; font-size:0.72rem; color:#94a3b8; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;';
  formatsLine.textContent = '.astbs · .imscc · .astb · .ast · .svg · .epub · .ssd · .dsd · .bas · .p8.png · .swf · .mp4 · .json';

  dropZone.append(fileInput, headline, hint, pickBtn, formatsLine);

  const openPicker = (e: Event) => {
    e.stopPropagation();
    fileInput.click();
  };
  pickBtn.addEventListener('click', openPicker);
  dropZone.addEventListener('click', openPicker);

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      const selected = Array.from(fileInput.files);
      fileInput.value = '';
      props.onFilesSelected(selected);
    }
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.style.background = 'rgba(2,132,199,0.22)';
    dropZone.style.borderColor = '#7dd3fc';
  });
  dropZone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.style.background = 'rgba(15,23,42,0.75)';
    dropZone.style.borderColor = '#38bdf8';
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropZone.style.background = 'rgba(15,23,42,0.75)';
    dropZone.style.borderColor = '#38bdf8';
    if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
      props.onFilesSelected(Array.from(e.dataTransfer.files));
    }
  });

  // Offline .astbs Subject Pack Download Bar (strictly lazy-loaded on click)
  const packStrip = document.createElement('div');
  packStrip.style.cssText =
    'margin-top:14px; padding-top:12px; border-top:1px solid #1e293b; display:flex; flex-direction:column; gap:8px;';

  const packRow = document.createElement('div');
  packRow.style.cssText = 'display:flex; align-items:center; flex-wrap:wrap; gap:8px;';

  const packLabel = document.createElement('label');
  packLabel.htmlFor = 'unified-astbs-pack-select';
  packLabel.style.cssText = 'font-size:0.76rem; font-weight:700; color:#e2e8f0; white-space:nowrap;';
  packLabel.textContent = 'Export Offline Subject Pack (.astbs):';

  const packSelect = document.createElement('select');
  packSelect.id = 'unified-astbs-pack-select';
  packSelect.style.cssText =
    'padding:6px 10px; border-radius:6px; background:#1e293b; color:#f8fafc; border:1px solid #334155; font-size:0.76rem; min-height:36px; flex:1; min-width:220px;';
  const packOptions = [
    { id: 'eyfs-ks1-phonics-readers', label: 'EYFS/KS1 Decodable Phonics Readers (7-in-1)' },
    { id: 'ks3-ks4-science-labs', label: 'KS3/KS4 Science Laboratories (8-in-1)' },
    { id: 'maths-strategy-suite', label: 'Mathematics & Strategy Suite (6-in-1)' },
    { id: 'stem-starter-capsule', label: 'Complete STEM Classroom Starter (8-in-1)' },
  ];
  packOptions.forEach((opt) => {
    const o = document.createElement('option');
    o.value = opt.id;
    o.textContent = opt.label;
    packSelect.appendChild(o);
  });

  const packBtn = document.createElement('button');
  packBtn.type = 'button';
  packBtn.textContent = 'Download Pack';
  packBtn.style.cssText =
    'padding:7px 14px; border-radius:6px; background:#059669; color:#ffffff; border:1px solid #34d399; font-size:0.76rem; font-weight:700; cursor:pointer; white-space:nowrap; min-height:36px;';

  const packStatus = document.createElement('div');
  packStatus.setAttribute('role', 'status');
  packStatus.setAttribute('aria-live', 'polite');
  packStatus.style.cssText =
    'font-size:0.74rem; color:#94a3b8; font-variant-numeric:tabular-nums; display:none;';

  packBtn.addEventListener('click', async () => {
    const selectedPackId = packSelect.value;
    packBtn.disabled = true;
    packBtn.textContent = 'Packing...';
    packStatus.style.display = 'block';
    packStatus.style.color = '#7dd3fc';
    packStatus.textContent = 'Computing SHA-256 digests and building offline capsule...';
    try {
      const mod = await import('../../../../utils/exportAstbsPack');
      const res = await mod.downloadCuratedAstbsPack(selectedPackId);
      const kb = (res.byteLength / 1024).toFixed(1);
      packStatus.style.color = '#34d399';
      packStatus.textContent = `Downloaded ${res.filename} · ${res.entryCount} cartridges · ${kb} KiB · SHA-256 verified.`;
    } catch (err: any) {
      packStatus.style.color = '#f87171';
      packStatus.textContent = `Export failed: ${err?.message || 'Unable to build subject pack.'}`;
    } finally {
      packBtn.disabled = false;
      packBtn.textContent = 'Download Pack';
    }
  });

  packRow.append(packLabel, packSelect, packBtn);
  packStrip.append(packRow, packStatus);

  // Compact Quick-Launch Native Science Labs Strip
  const quickStrip = document.createElement('div');
  quickStrip.style.cssText =
    'margin-top:12px; padding-top:12px; border-top:1px solid #1e293b; display:flex; align-items:center; flex-wrap:wrap; gap:8px;';

  const quickLabel = document.createElement('span');
  quickLabel.style.cssText = 'font-size:0.74rem; font-weight:700; color:#94a3b8;';
  quickLabel.textContent = 'Or try an instant built-in interactive science lab:';
  quickStrip.appendChild(quickLabel);

  QUICK_SCIENCE_PRESETS.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item.label;
    btn.style.cssText =
      'padding:4px 10px; border-radius:6px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.74rem; font-weight:700; cursor:pointer;';
    btn.addEventListener('click', () => props.onLaunchPreset(item.id));
    quickStrip.appendChild(btn);
  });

  body.append(dropZone, packStrip, quickStrip);
  return root;
}
