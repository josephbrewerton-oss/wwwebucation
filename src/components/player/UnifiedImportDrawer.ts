// src/components/player/UnifiedImportDrawer.ts
/**
 * Unified "One Plughole" Multi-Format Teaching Object Importer Drawer.
 *
 * Strictly lazy-loaded on demand (0 KB added to initial SPA boot shell).
 * Presents one clear drop-box that auto-detects .astb, .ast, .ast.svg, .svg,
 * Flash .swf, PhET .html/.phet, and Cartridge .json (including .astb+.svg / .ast+.svg duos),
 * while keeping the specialist PhET Inspector and Flash Run-to-Convert tabs 1 click away.
 */

import { UNIFIED_CARTRIDGE_ACCEPT } from '../../services/cartridgeImporter';
import type { SupportedPhetPreset } from '../../utils/phetBridge';

export type UnifiedImportTab = 'auto' | 'phet' | 'swf';

export interface UnifiedImportDrawerProps {
  initialTab: UnifiedImportTab;
  onTabChange: (tab: UnifiedImportTab) => void;
  onFilesSelected: (files: File[]) => void;
  onLaunchBuiltinPhet: (key: SupportedPhetPreset) => void;
  onMountPhetInspector: (targetEl: HTMLElement) => void;
  onMountSwfStudio: (targetEl: HTMLElement) => void;
  onClose: () => void;
}

const QUICK_PHET_PRESETS: Array<{ key: SupportedPhetPreset; label: string }> = [
  { key: 'ohms-law', label: "⚡ Ohm's Law" },
  { key: 'faraday', label: "🧲 Faraday's Law" },
  { key: 'pendulum', label: '⏱️ Pendulum Lab' },
  { key: 'acid-base', label: '🧪 Acid-Base pH' },
  { key: 'balancing-chemical', label: '⚗️ Chemical Equations' },
];

export function renderUnifiedImportDrawer(props: UnifiedImportDrawerProps): HTMLElement {
  const root = document.createElement('div');
  root.className = 'unified-import-drawer';
  root.style.cssText = 'color:#f8fafc; font-family:inherit;';

  // Header & Tab Switcher
  const header = document.createElement('div');
  header.style.cssText =
    'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px; padding-bottom:10px; border-bottom:1px solid #334155;';

  const titleWrap = document.createElement('div');
  const titleEl = document.createElement('div');
  titleEl.style.cssText = 'font-size:0.96rem; font-weight:800; color:#f8fafc; letter-spacing:-0.01em;';
  titleEl.textContent = '📥 Import Any Lab or Teaching Object';
  const subEl = document.createElement('div');
  subEl.style.cssText = 'font-size:0.76rem; color:#94a3b8; margin-top:2px;';
  subEl.textContent =
    'One drop-box for Native Cartridges (.astb, .ast, .ast.svg, .svg), Interactive Videos (.mp4, .webm), HTML5 Sims (.html), Legacy Flash (.swf), and .json — 100% offline.';
  titleWrap.append(titleEl, subEl);

  const controlsWrap = document.createElement('div');
  controlsWrap.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;';

  const tabs: Array<{ id: UnifiedImportTab; label: string }> = [
    { id: 'auto', label: '📥 Auto-Import (Any File)' },
    { id: 'phet', label: '⚛️ HTML5 Sim Inspector' },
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

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close ×';
  closeBtn.style.cssText =
    'padding:5px 10px; border-radius:7px; font-size:0.75rem; font-weight:700; cursor:pointer; background:transparent; color:#94a3b8; border:1px solid #475569;';
  closeBtn.addEventListener('click', props.onClose);
  controlsWrap.appendChild(closeBtn);

  header.append(titleWrap, controlsWrap);
  root.appendChild(header);

  const body = document.createElement('div');
  root.appendChild(body);

  if (props.initialTab === 'phet') {
    props.onMountPhetInspector(body);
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
  headline.textContent = 'Drop any simulation, interactive video, storybook, or legacy Flash file here';

  const hint = document.createElement('div');
  hint.style.cssText = 'font-size:0.78rem; color:#cbd5e1; max-width:640px; margin:0 auto 14px; line-height:1.45;';
  hint.textContent =
    'Automatically detects binary bytecode (.astb), declarative scripts (.ast), vector capsules (.ast.svg / .svg), local videos (.mp4 / .webm -> :type Film), companion pairs (.ast + .svg or .swf + .mp4), standalone HTML5 sims (.html), legacy Flash (.swf), and .json — 100% offline.';

  const pickBtn = document.createElement('button');
  pickBtn.type = 'button';
  pickBtn.textContent = '📂 Choose File(s) from Device';
  pickBtn.style.cssText =
    'padding:8px 18px; border-radius:8px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.82rem; font-weight:800; cursor:pointer;';

  const formatsLine = document.createElement('div');
  formatsLine.style.cssText =
    'margin-top:12px; font-size:0.72rem; color:#94a3b8; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;';
  formatsLine.textContent = '.astb  ·  .ast  ·  .ast.svg  ·  .svg  ·  .mp4  ·  .webm  ·  .html  ·  .swf  ·  .json';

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

  // Compact Quick-Launch Distilled PhET Strip
  const quickStrip = document.createElement('div');
  quickStrip.style.cssText =
    'margin-top:14px; padding-top:12px; border-top:1px solid #1e293b; display:flex; align-items:center; flex-wrap:wrap; gap:8px;';

  const quickLabel = document.createElement('span');
  quickLabel.style.cssText = 'font-size:0.74rem; font-weight:700; color:#94a3b8;';
  quickLabel.textContent = 'Or try an instant built-in interactive science lab:';
  quickStrip.appendChild(quickLabel);

  QUICK_PHET_PRESETS.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item.label;
    btn.style.cssText =
      'padding:4px 10px; border-radius:6px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.74rem; font-weight:700; cursor:pointer;';
    btn.addEventListener('click', () => props.onLaunchBuiltinPhet(item.key));
    quickStrip.appendChild(btn);
  });

  body.append(dropZone, quickStrip);
  return root;
}
