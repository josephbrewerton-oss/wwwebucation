// src/components/player/FilmOverlayStudioDrawer.ts
/**
 * Lazy-Loaded Interactive Film Overlay Studio Drawer
 * Pure Vanilla TypeScript / DOM (0 B added to the initial SPA boot shell).
 *
 * Lets teachers and authors stamp time-synced:
 *   1. Subtitles / BSL cues (:subtitles + :keyframes)
 *   2. Pure W3C SVG Callout Badges (:bindings opacity driven by t)
 *   3. Pause-and-Check Quiz Checkpoints (:interactive :checkpoint)
 * directly at the live video scrubber timestamp, hot-reloading onto the stage,
 * saving to Local Vault, and exporting standalone .ast + .svg files.
 */

import { getCustomCartridges, type CartridgeDefinition } from '../../../../services/cartridgeStore';
import {
  buildInteractiveFilmScaffold,
  clamp01,
  formatTimecode,
  parseFilmModelFromCartridge,
  serializeFilmModelToCartridge,
  type FilmCalloutAnchor,
  type FilmCartridgeModel,
} from '../../../../utils/filmCartridgeBuilder';

export interface FilmOverlayStudioDrawerProps {
  activePreset: string;
  iframe: HTMLIFrameElement | null;
  postToPlayer: (payload: Record<string, any>) => void;
  onSaveCartridge: (cart: CartridgeDefinition, silent?: boolean) => void;
  onLaunchVideoFile: (file: File) => void;
  onClose: () => void;
}

type StudioTabId = 'subtitle' | 'callout' | 'checkpoint';

const ACCENT_PALETTE: Array<{ label: string; value: string }> = [
  { label: 'Sky Blue', value: '#38bdf8' },
  { label: 'Emerald', value: '#34d399' },
  { label: 'Amber Gold', value: '#fbbf24' },
  { label: 'Rose', value: '#f472b6' },
  { label: 'Violet', value: '#a78bfa' },
];

const ANCHOR_OPTIONS: Array<{ label: string; value: FilmCalloutAnchor }> = [
  { label: 'Top Left', value: 'top-left' },
  { label: 'Top Center', value: 'top-center' },
  { label: 'Top Right', value: 'top-right' },
  { label: 'Center', value: 'center' },
  { label: 'Bottom Left', value: 'bottom-left' },
  { label: 'Bottom Right', value: 'bottom-right' },
];

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function readLiveEngine(iframe: HTMLIFrameElement | null): any | null {
  try {
    return (iframe?.contentWindow as any)?.AST_ENGINE || null;
  } catch {
    return null;
  }
}

function isFilmAstSource(astSource: string): boolean {
  if (!astSource) return false;
  return (
    /:type\s+"Film"/i.test(astSource) ||
    /:video\s+"[^"]+"/i.test(astSource) ||
    /:film\s+"[^"]+"/i.test(astSource)
  );
}

export function renderFilmOverlayStudioDrawer(props: FilmOverlayStudioDrawerProps): HTMLElement {
  const root = document.createElement('div');
  root.style.cssText =
    'padding:14px 18px 16px; background:linear-gradient(180deg, #0b1324 0%, #0f172a 100%); color:#f8fafc; font-size:0.8rem;';

  let model: FilmCartridgeModel | null = null;
  let existingCartMeta: CartridgeDefinition | null = null;
  let activeTab: StudioTabId = 'subtitle';
  let statusMsg: { text: string; kind: 'ok' | 'warn' } | null = null;
  let isLoadingBuiltin = false;
  let liveT = 0;
  let liveDuration = 30;
  let livePlaying = false;

  // Draft form values preserved across tab switches
  let subText = '';
  let subDurSec = 4;
  let calloutLabel = '';
  let calloutDetail = '';
  let calloutAnchor: FilmCalloutAnchor = 'top-left';
  let calloutAccent = '#38bdf8';
  let calloutDurSec = 5;
  let cpPrompt = '';
  let cpOptionsRaw = 'Option A\nOption B\nOption C';
  let cpAnswerIdx = 0;
  let cpExplanation = '';

  function syncLiveClockFromIframe(): { t: number; durationSec: number; isPlaying: boolean } {
    const eng = readLiveEngine(props.iframe);
    if (eng) {
      const vidEl = eng.videoEl as HTMLVideoElement | undefined;
      const vidDur = vidEl && Number.isFinite(vidEl.duration) && vidEl.duration > 0 ? vidEl.duration : 0;
      const engDur = Number.isFinite(eng.durationSec) && eng.durationSec > 0 ? eng.durationSec : 0;
      const dur = vidDur || engDur || model?.durationSec || 30;
      const p =
        vidEl && vidDur > 0 && Number.isFinite(vidEl.currentTime)
          ? clamp01(vidEl.currentTime / vidDur)
          : clamp01(Number(eng.progress || 0));
      liveT = p;
      liveDuration = dur;
      livePlaying = Boolean(eng.isPlaying || (vidEl && !vidEl.paused));
      if (model && vidDur > 0 && Math.abs(model.durationSec - vidDur) > 0.5) {
        model.durationSec = Number(vidDur.toFixed(2));
      }
    }
    return { t: liveT, durationSec: liveDuration, isPlaying: livePlaying };
  }

  function hydrateModelSync(): boolean {
    const custom = getCustomCartridges().find((c) => c.id === props.activePreset) || null;
    existingCartMeta = custom;

    const eng = readLiveEngine(props.iframe);
    const liveScene = eng?.scene || null;
    const liveAst = String(liveScene?.astSource || custom?.astSource || '');
    const liveSvg = String(liveScene?.svgText || custom?.svgMarkup || '');
    const hasFilm =
      Boolean(liveScene?.video || liveScene?.hasVideo || liveScene?.type === 'Film' || liveScene?.cartridgeType === 'Film') ||
      isFilmAstSource(liveAst);

    if (hasFilm && (liveAst || liveScene?.video)) {
      model = parseFilmModelFromCartridge(liveAst, liveSvg, {
        id: String(liveScene?.id || custom?.id || props.activePreset || `film-${Date.now().toString(36)}`),
        title: String(liveScene?.title || custom?.title || 'Interactive Film'),
        stage: String(liveScene?.stage || custom?.stage || 'INTERACTIVE FILM'),
        videoUrl: String(liveScene?.video || ''),
      });
      syncLiveClockFromIframe();
      return true;
    }
    return false;
  }

  async function tryHydrateBuiltinFilm() {
    if (!props.activePreset || isLoadingBuiltin) return;
    isLoadingBuiltin = true;
    render();
    try {
      const [astRes, svgRes] = await Promise.all([
        fetch(`/cartridges/${encodeURIComponent(props.activePreset)}.ast`),
        fetch(`/cartridges/${encodeURIComponent(props.activePreset)}.svg`),
      ]);
      if (astRes.ok) {
        const astText = await astRes.text();
        if (isFilmAstSource(astText)) {
          const svgText = svgRes.ok ? await svgRes.text() : '';
          model = parseFilmModelFromCartridge(astText, svgText, {
            id: props.activePreset,
            title: props.activePreset.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          });
          syncLiveClockFromIframe();
        }
      }
    } catch {
      // Offline or custom non-film preset
    } finally {
      isLoadingBuiltin = false;
      if (root.isConnected) render();
    }
  }

  function commitModelToStageAndVault(feedback: string, silentVault = true) {
    if (!model) return;
    const { t } = syncLiveClockFromIframe();
    const built = serializeFilmModelToCartridge(model);

    // Hot-reload SVG + AST directly into the running player iframe
    props.postToPlayer({ type: 'HOT_RELOAD_SVG', svg: built.svgMarkup });
    props.postToPlayer({ type: 'HOT_RELOAD_AST', ast: built.astSource });
    // Keep playback position anchored at current timestamp
    setTimeout(() => {
      props.postToPlayer({ type: 'SEEK', progress: t });
    }, 60);

    const now = Date.now();
    const cart: CartridgeDefinition = {
      id: model.id,
      title: model.title,
      stage: model.stage || 'INTERACTIVE FILM',
      category: existingCartMeta?.category || 'Interactive Films',
      type: 'Film',
      desc: `Interactive :type "Film" (${formatTimecode(model.durationSec)}) with ${model.subtitles.length} subtitle cue(s), ${model.callouts.length} SVG callout(s), and ${model.checkpoints.length} quiz checkpoint(s).`,
      icon: '🎬',
      source: existingCartMeta?.source && existingCartMeta.source !== 'builtin' ? existingCartMeta.source : 'user',
      svgMarkup: built.svgMarkup,
      astSource: built.astSource,
      author: existingCartMeta?.author || 'Film Overlay Studio',
      version: 'Film AST 1.0',
      invariants: ['Pure W3C SVG Overlay', 'Synchronized Video Timeline', 'Offline Ready'],
      createdAt: existingCartMeta?.createdAt || now,
      updatedAt: now,
    };
    existingCartMeta = cart;
    props.onSaveCartridge(cart, silentVault);
    statusMsg = { text: feedback, kind: 'ok' };
    render();
  }

  function nudgeVideoSeconds(deltaSec: number) {
    const { t, durationSec } = syncLiveClockFromIframe();
    const nextSec = Math.max(0, Math.min(durationSec, t * durationSec + deltaSec));
    const nextT = durationSec > 0 ? clamp01(nextSec / durationSec) : 0;
    liveT = nextT;
    props.postToPlayer({ type: 'SEEK', progress: nextT });
    updateClockBadges();
  }

  let clockTimeEl: HTMLElement | null = null;
  let clockNormEl: HTMLElement | null = null;
  let playToggleBtnEl: HTMLButtonElement | null = null;
  let stampBtnLabels: HTMLElement[] = [];

  function updateClockBadges() {
    const { t, durationSec, isPlaying } = syncLiveClockFromIframe();
    const curSec = t * durationSec;
    const tc = formatTimecode(curSec);
    if (clockTimeEl) {
      clockTimeEl.textContent = `${tc} / ${formatTimecode(durationSec)}`;
    }
    if (clockNormEl) {
      clockNormEl.textContent = `t = ${t.toFixed(3)}`;
    }
    if (playToggleBtnEl) {
      playToggleBtnEl.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    }
    stampBtnLabels.forEach((el) => {
      const prefix = el.getAttribute('data-prefix') || 'Stamp at';
      el.textContent = `${prefix} ${tc}`;
    });
  }

  const tickerId = window.setInterval(() => {
    if (!root.isConnected) {
      window.clearInterval(tickerId);
      return;
    }
    if (model) {
      updateClockBadges();
    }
  }, 250);

  function renderEmptyState() {
    const card = document.createElement('div');
    card.style.cssText =
      'padding:14px 16px; border-radius:10px; background:#0f172a; border:1px solid #334155; display:flex; flex-direction:column; gap:10px;';

    const intro = document.createElement('div');
    intro.style.cssText = 'color:#cbd5e1; line-height:1.45;';
    intro.innerHTML =
      '<strong style="color:#f8fafc;">No video track on the current stage yet.</strong> Load a local <code style="color:#38bdf8;">.mp4</code> or <code style="color:#38bdf8;">.webm</code> file (zero upload, instant local playback) or link a local media path to stamp synchronized pure-SVG callouts, BSL/subtitle cues, and pause-and-check quiz checkpoints.';
    card.appendChild(intro);

    const actionRow = document.createElement('div');
    actionRow.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; gap:8px;';

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.mp4,.webm,video/mp4,video/webm';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', () => {
      const f = fileInput.files?.[0];
      if (f) {
        props.onLaunchVideoFile(f);
        fileInput.value = '';
      }
    });

    const pickBtn = document.createElement('button');
    pickBtn.type = 'button';
    pickBtn.textContent = '📂 Pick Local .mp4 / .webm';
    pickBtn.style.cssText =
      'padding:7px 14px; border-radius:8px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.78rem; font-weight:800; cursor:pointer;';
    pickBtn.addEventListener('click', () => fileInput.click());

    const urlInput = document.createElement('input');
    urlInput.type = 'text';
    urlInput.placeholder = 'Or local URL, e.g. /media/my-lesson.mp4';
    urlInput.style.cssText =
      'flex:1; min-width:220px; padding:7px 10px; border-radius:7px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.78rem; outline:none;';

    const urlStartBtn = document.createElement('button');
    urlStartBtn.type = 'button';
    urlStartBtn.textContent = '🎬 Start Film from URL';
    urlStartBtn.style.cssText =
      'padding:7px 12px; border-radius:8px; background:#1e293b; color:#38bdf8; border:1px solid #0284c7; font-size:0.78rem; font-weight:700; cursor:pointer;';
    urlStartBtn.addEventListener('click', () => {
      const url = urlInput.value.trim();
      if (!url) {
        statusMsg = { text: 'Enter a local video URL (e.g. /media/lesson.mp4) or pick a file.', kind: 'warn' };
        render();
        return;
      }
      const slug =
        url
          .split(/[?#]/)[0]
          .split('/')
          .pop()
          ?.replace(/\.(mp4|webm)$/i, '')
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '-') || `film-${Date.now().toString(36)}`;
      const title = slug.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
      const scaffold = buildInteractiveFilmScaffold({
        id: slug.startsWith('film-') ? slug : `film-${slug}`,
        title: `Film: ${title}`,
        videoUrl: url,
        durationSec: 30,
      });
      model = scaffold.model;
      const now = Date.now();
      const cart: CartridgeDefinition = {
        id: model.id,
        title: model.title,
        stage: model.stage,
        category: 'Interactive Films',
        type: 'Film',
        desc: `Interactive :type "Film" created from ${url}.`,
        icon: '🎬',
        source: 'user',
        svgMarkup: scaffold.svgMarkup,
        astSource: scaffold.astSource,
        author: 'Film Overlay Studio',
        version: 'Film AST 1.0',
        invariants: ['Pure W3C SVG Overlay', 'Synchronized Video Timeline'],
        createdAt: now,
        updatedAt: now,
      };
      existingCartMeta = cart;
      props.onSaveCartridge(cart, false);
      props.postToPlayer({ type: 'LOAD_CUSTOM_CARTRIDGE', cartridge: cart, play: true });
      statusMsg = { text: `Mounted "${cart.title}" — scrub to any moment and stamp overlays below.`, kind: 'ok' };
      render();
    });

    actionRow.append(fileInput, pickBtn, urlInput, urlStartBtn);
    card.appendChild(actionRow);
    return card;
  }

  function renderTimelineItems(): HTMLElement {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex; flex-direction:column; gap:6px; max-height:170px; overflow-y:auto; padding-right:2px;';
    if (!model) return wrap;

    type RowItem =
      | { kind: 'subtitle'; t: number; idx: number; label: string; meta: string }
      | { kind: 'callout'; t: number; idx: number; label: string; meta: string }
      | { kind: 'checkpoint'; t: number; idx: number; label: string; meta: string };

    const items: RowItem[] = [
      ...model.subtitles.map((s, idx) => ({
        kind: 'subtitle' as const,
        t: s.start,
        idx,
        label: s.en,
        meta: `${formatTimecode(s.start * model!.durationSec)}–${formatTimecode(s.end * model!.durationSec)}`,
      })),
      ...model.callouts.map((c, idx) => ({
        kind: 'callout' as const,
        t: c.start,
        idx,
        label: c.detail ? `${c.label} — ${c.detail}` : c.label,
        meta: `${formatTimecode(c.start * model!.durationSec)}–${formatTimecode(c.end * model!.durationSec)} · ${c.anchor}`,
      })),
      ...model.checkpoints.map((cp, idx) => ({
        kind: 'checkpoint' as const,
        t: cp.t,
        idx,
        label: cp.prompt,
        meta: `${formatTimecode(cp.t * model!.durationSec)} · ${cp.options.length} choices`,
      })),
    ].sort((a, b) => a.t - b.t);

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'font-size:0.74rem; color:#64748b; padding:6px 2px;';
      empty.textContent = 'No stamped overlays yet. Scrub the video and stamp a subtitle, SVG callout, or quiz checkpoint.';
      wrap.appendChild(empty);
      return wrap;
    }

    for (const item of items) {
      const row = document.createElement('div');
      row.style.cssText =
        'display:flex; align-items:center; justify-content:space-between; gap:8px; padding:5px 8px; border-radius:6px; background:#020617; border:1px solid #1e293b;';

      const left = document.createElement('div');
      left.style.cssText = 'display:flex; align-items:center; gap:7px; min-width:0; flex:1;';

      const chip = document.createElement('span');
      const chipColor =
        item.kind === 'subtitle'
          ? { bg: 'rgba(56,189,248,0.16)', fg: '#38bdf8', text: '💬 SUB' }
          : item.kind === 'callout'
            ? { bg: 'rgba(52,211,153,0.16)', fg: '#34d399', text: '🏷️ SVG' }
            : { bg: 'rgba(251,191,36,0.16)', fg: '#fbbf24', text: '❓ QUIZ' };
      chip.textContent = chipColor.text;
      chip.style.cssText = `font-size:0.66rem; font-weight:800; padding:2px 6px; border-radius:4px; background:${chipColor.bg}; color:${chipColor.fg}; white-space:nowrap;`;

      const metaSpan = document.createElement('span');
      metaSpan.textContent = item.meta;
      metaSpan.style.cssText = 'font-family:ui-monospace, monospace; font-size:0.7rem; color:#94a3b8; white-space:nowrap;';

      const textSpan = document.createElement('span');
      textSpan.textContent = item.label;
      textSpan.style.cssText = 'color:#e2e8f0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;';

      left.append(chip, metaSpan, textSpan);

      const right = document.createElement('div');
      right.style.cssText = 'display:flex; align-items:center; gap:5px; flex-shrink:0;';

      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.textContent = 'Jump';
      jumpBtn.style.cssText =
        'padding:2px 7px; border-radius:4px; background:#1e293b; color:#38bdf8; border:1px solid #334155; font-size:0.69rem; font-weight:700; cursor:pointer;';
      jumpBtn.addEventListener('click', () => {
        props.postToPlayer({ type: 'SEEK', progress: item.t });
        liveT = item.t;
        updateClockBadges();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.textContent = '✕';
      delBtn.title = 'Remove item';
      delBtn.style.cssText =
        'padding:2px 6px; border-radius:4px; background:#1e293b; color:#f87171; border:1px solid #450a0a; font-size:0.69rem; font-weight:700; cursor:pointer;';
      delBtn.addEventListener('click', () => {
        if (!model) return;
        if (item.kind === 'subtitle') {
          model.subtitles = model.subtitles.filter((_, i) => i !== item.idx);
        } else if (item.kind === 'callout') {
          model.callouts = model.callouts.filter((_, i) => i !== item.idx);
        } else {
          model.checkpoints = model.checkpoints.filter((_, i) => i !== item.idx);
        }
        commitModelToStageAndVault('Removed overlay cue and hot-reloaded stage.');
      });

      right.append(jumpBtn, delBtn);
      row.append(left, right);
      wrap.appendChild(row);
    }

    return wrap;
  }

  function render() {
    root.replaceChildren();
    stampBtnLabels = [];
    clockTimeEl = null;
    clockNormEl = null;
    playToggleBtnEl = null;

    // Header Row
    const header = document.createElement('div');
    header.style.cssText =
      'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid #1e293b;';

    const titleWrap = document.createElement('div');
    titleWrap.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;';
    titleWrap.innerHTML =
      '<span style="font-size:0.95rem; font-weight:800; color:#f8fafc;">🎬 Film Overlay Studio</span>' +
      '<span style="font-size:0.68rem; font-weight:700; padding:2px 7px; border-radius:9999px; background:rgba(56,189,248,0.14); color:#38bdf8; border:1px solid rgba(56,189,248,0.35);">Pure W3C SVG + :type "Film"</span>';

    const headerActions = document.createElement('div');
    headerActions.style.cssText = 'display:flex; align-items:center; gap:6px;';

    const loadAnotherInput = document.createElement('input');
    loadAnotherInput.type = 'file';
    loadAnotherInput.accept = '.mp4,.webm,video/mp4,video/webm';
    loadAnotherInput.style.display = 'none';
    loadAnotherInput.addEventListener('change', () => {
      const f = loadAnotherInput.files?.[0];
      if (f) {
        props.onLaunchVideoFile(f);
        loadAnotherInput.value = '';
      }
    });

    const swapVideoBtn = document.createElement('button');
    swapVideoBtn.type = 'button';
    swapVideoBtn.textContent = '📂 Open .mp4 / .webm';
    swapVideoBtn.style.cssText =
      'padding:4px 10px; border-radius:6px; background:#1e293b; color:#bae6fd; border:1px solid #334155; font-size:0.74rem; font-weight:700; cursor:pointer;';
    swapVideoBtn.addEventListener('click', () => loadAnotherInput.click());

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close ✕';
    closeBtn.style.cssText =
      'padding:4px 10px; border-radius:6px; background:#1e293b; color:#94a3b8; border:1px solid #334155; font-size:0.74rem; font-weight:700; cursor:pointer;';
    closeBtn.addEventListener('click', props.onClose);

    headerActions.append(loadAnotherInput, swapVideoBtn, closeBtn);
    header.append(titleWrap, headerActions);
    root.appendChild(header);

    if (statusMsg) {
      const banner = document.createElement('div');
      banner.style.cssText =
        statusMsg.kind === 'ok'
          ? 'margin-bottom:10px; padding:6px 10px; border-radius:6px; background:rgba(16,185,129,0.14); border:1px solid rgba(16,185,129,0.4); color:#6ee7b7; font-size:0.75rem; font-weight:600;'
          : 'margin-bottom:10px; padding:6px 10px; border-radius:6px; background:rgba(245,158,11,0.15); border:1px solid rgba(245,158,11,0.45); color:#fde68a; font-size:0.75rem; font-weight:600;';
      banner.textContent = statusMsg.text;
      root.appendChild(banner);
    }

    if (isLoadingBuiltin) {
      const loading = document.createElement('div');
      loading.style.cssText = 'padding:10px; color:#94a3b8;';
      loading.textContent = '⏳ Reading film timeline & SVG overlay layer...';
      root.appendChild(loading);
      return;
    }

    if (!model) {
      root.appendChild(renderEmptyState());
      return;
    }

    const { t, durationSec, isPlaying } = syncLiveClockFromIframe();
    const curTc = formatTimecode(t * durationSec);

    // Live Transport Bar
    const transportBar = document.createElement('div');
    transportBar.style.cssText =
      'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding:8px 12px; border-radius:8px; background:#020617; border:1px solid #1e293b; margin-bottom:10px;';

    const clockGroup = document.createElement('div');
    clockGroup.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;';

    clockTimeEl = document.createElement('span');
    clockTimeEl.style.cssText =
      'font-family:ui-monospace, monospace; font-size:0.86rem; font-weight:800; color:#38bdf8;';
    clockTimeEl.textContent = `${curTc} / ${formatTimecode(durationSec)}`;

    clockNormEl = document.createElement('span');
    clockNormEl.style.cssText =
      'font-family:ui-monospace, monospace; font-size:0.72rem; color:#94a3b8; background:#0f172a; padding:2px 6px; border-radius:4px; border:1px solid #1e293b;';
    clockNormEl.textContent = `t = ${t.toFixed(3)}`;

    clockGroup.append(clockTimeEl, clockNormEl);

    const scrubBtns = document.createElement('div');
    scrubBtns.style.cssText = 'display:flex; align-items:center; gap:6px;';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.textContent = '⏪ -2s';
    backBtn.style.cssText =
      'padding:4px 9px; border-radius:5px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.73rem; font-weight:700; cursor:pointer;';
    backBtn.addEventListener('click', () => nudgeVideoSeconds(-2));

    playToggleBtnEl = document.createElement('button');
    playToggleBtnEl.type = 'button';
    playToggleBtnEl.textContent = isPlaying ? '⏸ Pause' : '▶ Play';
    playToggleBtnEl.style.cssText =
      'padding:4px 11px; border-radius:5px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.73rem; font-weight:800; cursor:pointer;';
    playToggleBtnEl.addEventListener('click', () => {
      props.postToPlayer({ type: 'TOGGLE_PLAY' });
      setTimeout(updateClockBadges, 80);
    });

    const fwdBtn = document.createElement('button');
    fwdBtn.type = 'button';
    fwdBtn.textContent = '+2s ⏩';
    fwdBtn.style.cssText =
      'padding:4px 9px; border-radius:5px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.73rem; font-weight:700; cursor:pointer;';
    fwdBtn.addEventListener('click', () => nudgeVideoSeconds(2));

    scrubBtns.append(backBtn, playToggleBtnEl, fwdBtn);
    transportBar.append(clockGroup, scrubBtns);
    root.appendChild(transportBar);

    // Two-column responsive workbench: Left = Stamp Form, Right = Timeline & Export
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid; grid-template-columns:repeat(auto-fit, minmax(300px, 1fr)); gap:12px;';

    // LEFT COLUMN: Stamp Controls
    const leftPane = document.createElement('div');
    leftPane.style.cssText =
      'background:#0f172a; border:1px solid #1e293b; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;';

    const tabRow = document.createElement('div');
    tabRow.style.cssText = 'display:flex; gap:6px; flex-wrap:wrap;';
    const tabs: Array<{ id: StudioTabId; label: string }> = [
      { id: 'subtitle', label: '💬 Subtitle / BSL' },
      { id: 'callout', label: '🏷️ SVG Callout' },
      { id: 'checkpoint', label: '❓ Quiz Checkpoint' },
    ];
    for (const tab of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = tab.label;
      const isAct = activeTab === tab.id;
      btn.style.cssText = isAct
        ? 'padding:5px 10px; border-radius:6px; background:#0369a1; color:#ffffff; border:1px solid #38bdf8; font-size:0.74rem; font-weight:800; cursor:pointer;'
        : 'padding:5px 10px; border-radius:6px; background:#1e293b; color:#94a3b8; border:1px solid #334155; font-size:0.74rem; font-weight:700; cursor:pointer;';
      btn.addEventListener('click', () => {
        activeTab = tab.id;
        render();
      });
      tabRow.appendChild(btn);
    }
    leftPane.appendChild(tabRow);

    if (activeTab === 'subtitle') {
      const input = document.createElement('input');
      input.type = 'text';
      input.value = subText;
      input.placeholder = 'Caption & BSL sign line (e.g. "Notice the bevel cut along the mitre joint")';
      input.style.cssText =
        'width:100%; box-sizing:border-box; padding:7px 9px; border-radius:6px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.78rem;';
      input.addEventListener('input', () => {
        subText = input.value;
      });

      const durRow = document.createElement('div');
      durRow.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;';

      const durLabel = document.createElement('label');
      durLabel.style.cssText = 'display:inline-flex; align-items:center; gap:6px; color:#94a3b8; font-size:0.74rem;';
      durLabel.textContent = 'Display for (sec):';
      const durInput = document.createElement('input');
      durInput.type = 'number';
      durInput.min = '1';
      durInput.max = '60';
      durInput.step = '1';
      durInput.value = String(subDurSec);
      durInput.style.cssText =
        'width:60px; padding:4px 6px; border-radius:5px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.76rem;';
      durInput.addEventListener('input', () => {
        subDurSec = Math.max(1, parseFloat(durInput.value) || 4);
      });
      durLabel.appendChild(durInput);

      const stampBtn = document.createElement('button');
      stampBtn.type = 'button';
      stampBtn.setAttribute('data-prefix', '💬 Stamp Subtitle at');
      stampBtn.textContent = `💬 Stamp Subtitle at ${curTc}`;
      stampBtn.style.cssText =
        'padding:6px 12px; border-radius:6px; background:#16a34a; color:#ffffff; border:1px solid #22c55e; font-size:0.75rem; font-weight:800; cursor:pointer;';
      stampBtnLabels.push(stampBtn);
      stampBtn.addEventListener('click', () => {
        if (!model) return;
        const clean = subText.trim();
        if (!clean) {
          statusMsg = { text: 'Enter subtitle/BSL text before stamping.', kind: 'warn' };
          render();
          return;
        }
        const cur = syncLiveClockFromIframe();
        const spanNorm = Math.max(0.015, subDurSec / Math.max(1, cur.durationSec));
        model.subtitles.push({
          start: cur.t,
          end: clamp01(cur.t + spanNorm),
          en: clean,
        });
        model.subtitles.sort((a, b) => a.start - b.start);
        subText = '';
        commitModelToStageAndVault(`Stamped subtitle at ${formatTimecode(cur.t * cur.durationSec)} and synced BSL cue.`);
      });

      durRow.append(durLabel, stampBtn);
      leftPane.append(input, durRow);
    } else if (activeTab === 'callout') {
      const labelInput = document.createElement('input');
      labelInput.type = 'text';
      labelInput.value = calloutLabel;
      labelInput.placeholder = 'Callout title (e.g. "45° Mitre Corner")';
      labelInput.style.cssText =
        'width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.78rem;';
      labelInput.addEventListener('input', () => {
        calloutLabel = labelInput.value;
      });

      const detailInput = document.createElement('input');
      detailInput.type = 'text';
      detailInput.value = calloutDetail;
      detailInput.placeholder = 'Optional detail note (e.g. "Check grain alignment before pinning")';
      detailInput.style.cssText =
        'width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.75rem;';
      detailInput.addEventListener('input', () => {
        calloutDetail = detailInput.value;
      });

      const optsRow = document.createElement('div');
      optsRow.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;';

      const anchorSel = document.createElement('select');
      anchorSel.style.cssText =
        'padding:4px 7px; border-radius:5px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.74rem;';
      for (const a of ANCHOR_OPTIONS) {
        const opt = document.createElement('option');
        opt.value = a.value;
        opt.textContent = a.label;
        opt.selected = a.value === calloutAnchor;
        anchorSel.appendChild(opt);
      }
      anchorSel.addEventListener('change', () => {
        calloutAnchor = anchorSel.value as FilmCalloutAnchor;
      });

      const accentSel = document.createElement('select');
      accentSel.style.cssText =
        'padding:4px 7px; border-radius:5px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.74rem;';
      for (const c of ACCENT_PALETTE) {
        const opt = document.createElement('option');
        opt.value = c.value;
        opt.textContent = c.label;
        opt.selected = c.value === calloutAccent;
        accentSel.appendChild(opt);
      }
      accentSel.addEventListener('change', () => {
        calloutAccent = accentSel.value;
      });

      const durInput = document.createElement('input');
      durInput.type = 'number';
      durInput.min = '1';
      durInput.max = '60';
      durInput.value = String(calloutDurSec);
      durInput.title = 'Callout duration in seconds';
      durInput.style.cssText =
        'width:54px; padding:4px 6px; border-radius:5px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.74rem;';
      durInput.addEventListener('input', () => {
        calloutDurSec = Math.max(1, parseFloat(durInput.value) || 5);
      });

      const stampBtn = document.createElement('button');
      stampBtn.type = 'button';
      stampBtn.setAttribute('data-prefix', '🏷️ Stamp SVG Callout at');
      stampBtn.textContent = `🏷️ Stamp SVG Callout at ${curTc}`;
      stampBtn.style.cssText =
        'margin-left:auto; padding:6px 11px; border-radius:6px; background:#16a34a; color:#ffffff; border:1px solid #22c55e; font-size:0.74rem; font-weight:800; cursor:pointer;';
      stampBtnLabels.push(stampBtn);
      stampBtn.addEventListener('click', () => {
        if (!model) return;
        const clean = calloutLabel.trim();
        if (!clean) {
          statusMsg = { text: 'Enter a callout title before stamping.', kind: 'warn' };
          render();
          return;
        }
        const cur = syncLiveClockFromIframe();
        const spanNorm = Math.max(0.015, calloutDurSec / Math.max(1, cur.durationSec));
        model.callouts.push({
          id: `film-callout-${Date.now().toString(36)}`,
          label: clean,
          detail: calloutDetail.trim() || undefined,
          start: cur.t,
          end: clamp01(cur.t + spanNorm),
          anchor: calloutAnchor,
          accent: calloutAccent,
        });
        model.callouts.sort((a, b) => a.start - b.start);
        calloutLabel = '';
        calloutDetail = '';
        commitModelToStageAndVault(`Stamped pure-SVG callout at ${formatTimecode(cur.t * cur.durationSec)}.`);
      });

      optsRow.append(anchorSel, accentSel, durInput, stampBtn);
      leftPane.append(labelInput, detailInput, optsRow);
    } else {
      const promptInput = document.createElement('input');
      promptInput.type = 'text';
      promptInput.value = cpPrompt;
      promptInput.placeholder = 'Pause-and-check question at this timestamp...';
      promptInput.style.cssText =
        'width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.77rem;';
      promptInput.addEventListener('input', () => {
        cpPrompt = promptInput.value;
      });

      const optsArea = document.createElement('textarea');
      optsArea.rows = 3;
      optsArea.value = cpOptionsRaw;
      optsArea.placeholder = 'One answer choice per line (2–4 choices)';
      optsArea.style.cssText =
        'width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.74rem; font-family:inherit; resize:vertical;';
      optsArea.addEventListener('input', () => {
        cpOptionsRaw = optsArea.value;
      });

      const expInput = document.createElement('input');
      expInput.type = 'text';
      expInput.value = cpExplanation;
      expInput.placeholder = 'Feedback explanation shown after answering';
      expInput.style.cssText =
        'width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.74rem;';
      expInput.addEventListener('input', () => {
        cpExplanation = expInput.value;
      });

      const bottomRow = document.createElement('div');
      bottomRow.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;';

      const ansLabel = document.createElement('label');
      ansLabel.style.cssText = 'display:inline-flex; align-items:center; gap:5px; color:#94a3b8; font-size:0.73rem;';
      ansLabel.textContent = 'Correct choice #:';
      const ansSel = document.createElement('select');
      ansSel.style.cssText =
        'padding:4px 7px; border-radius:5px; background:#020617; color:#f8fafc; border:1px solid #334155; font-size:0.74rem;';
      [0, 1, 2, 3].forEach((idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = `Choice ${idx + 1}`;
        opt.selected = idx === cpAnswerIdx;
        ansSel.appendChild(opt);
      });
      ansSel.addEventListener('change', () => {
        cpAnswerIdx = parseInt(ansSel.value, 10) || 0;
      });
      ansLabel.appendChild(ansSel);

      const stampBtn = document.createElement('button');
      stampBtn.type = 'button';
      stampBtn.setAttribute('data-prefix', '❓ Stamp Quiz at');
      stampBtn.textContent = `❓ Stamp Quiz at ${curTc}`;
      stampBtn.style.cssText =
        'padding:6px 11px; border-radius:6px; background:#d97706; color:#ffffff; border:1px solid #f59e0b; font-size:0.74rem; font-weight:800; cursor:pointer;';
      stampBtnLabels.push(stampBtn);
      stampBtn.addEventListener('click', () => {
        if (!model) return;
        const prompt = cpPrompt.trim();
        const opts = cpOptionsRaw
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!prompt || opts.length < 2) {
          statusMsg = { text: 'Enter a question prompt and at least 2 answer choices (one per line).', kind: 'warn' };
          render();
          return;
        }
        const cur = syncLiveClockFromIframe();
        model.checkpoints.push({
          t: cur.t,
          prompt,
          options: opts.slice(0, 4),
          answer: Math.max(0, Math.min(opts.length - 1, cpAnswerIdx)),
          explanation: cpExplanation.trim() || `Correct answer: ${opts[Math.min(opts.length - 1, cpAnswerIdx)]}.`,
        });
        model.checkpoints.sort((a, b) => a.t - b.t);
        cpPrompt = '';
        cpExplanation = '';
        commitModelToStageAndVault(`Stamped pause-and-check quiz at ${formatTimecode(cur.t * cur.durationSec)}.`);
      });

      bottomRow.append(ansLabel, stampBtn);
      leftPane.append(promptInput, optsArea, expInput, bottomRow);
    }

    // RIGHT COLUMN: Timeline Cues + Video Source & Export
    const rightPane = document.createElement('div');
    rightPane.style.cssText =
      'background:#0f172a; border:1px solid #1e293b; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;';

    const listHeader = document.createElement('div');
    listHeader.style.cssText = 'display:flex; justify-content:space-between; align-items:center; font-size:0.75rem; font-weight:800; color:#cbd5e1;';
    listHeader.textContent = `Timeline Overlays (${model.subtitles.length} sub · ${model.callouts.length} SVG · ${model.checkpoints.length} quiz)`;
    rightPane.appendChild(listHeader);
    rightPane.appendChild(renderTimelineItems());

    // Video Source & Export Bar
    const exportBox = document.createElement('div');
    exportBox.style.cssText =
      'margin-top:auto; padding-top:8px; border-top:1px solid #1e293b; display:flex; flex-direction:column; gap:6px;';

    const videoRow = document.createElement('div');
    videoRow.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;';

    const videoInput = document.createElement('input');
    videoInput.type = 'text';
    videoInput.value = model.videoUrl;
    videoInput.title = 'Video :video URL (replace blob: with /media/file.mp4 before exporting for offline distribution)';
    videoInput.style.cssText =
      'flex:1; min-width:160px; padding:4px 8px; border-radius:5px; background:#020617; color:#94a3b8; border:1px solid #334155; font-size:0.71rem; font-family:ui-monospace, monospace;';
    videoInput.addEventListener('change', () => {
      if (!model) return;
      model.videoUrl = videoInput.value.trim();
      commitModelToStageAndVault('Updated :video source path.');
    });

    const fitSel = document.createElement('select');
    fitSel.style.cssText =
      'padding:4px 6px; border-radius:5px; background:#020617; color:#cbd5e1; border:1px solid #334155; font-size:0.71rem;';
    (['contain', 'cover', 'fill'] as const).forEach((fit) => {
      const opt = document.createElement('option');
      opt.value = fit;
      opt.textContent = `fit: ${fit}`;
      opt.selected = model!.videoFit === fit;
      fitSel.appendChild(opt);
    });
    fitSel.addEventListener('change', () => {
      if (!model) return;
      model.videoFit = fitSel.value as 'contain' | 'cover' | 'fill';
      commitModelToStageAndVault(`Updated video fit to "${model.videoFit}".`);
    });

    videoRow.append(videoInput, fitSel);
    exportBox.appendChild(videoRow);

    if (model.videoUrl.startsWith('blob:')) {
      const blobHint = document.createElement('div');
      blobHint.style.cssText = 'font-size:0.69rem; color:#fbbf24;';
      blobHint.textContent =
        'Local session video (blob:). To share offline, set :video to a relative path like /media/lesson.mp4 before downloading .ast.';
      exportBox.appendChild(blobHint);
    }

    const btnRow = document.createElement('div');
    btnRow.style.cssText = 'display:flex; align-items:center; gap:6px; flex-wrap:wrap;';

    const saveVaultBtn = document.createElement('button');
    saveVaultBtn.type = 'button';
    saveVaultBtn.textContent = '💾 Save to Vault';
    saveVaultBtn.style.cssText =
      'padding:5px 10px; border-radius:6px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.73rem; font-weight:800; cursor:pointer;';
    saveVaultBtn.addEventListener('click', () => {
      commitModelToStageAndVault(`Saved "${model?.title}" to Local Vault.`, false);
    });

    const dlAstBtn = document.createElement('button');
    dlAstBtn.type = 'button';
    dlAstBtn.textContent = '⬇ Download .ast';
    dlAstBtn.style.cssText =
      'padding:5px 10px; border-radius:6px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.73rem; font-weight:700; cursor:pointer;';
    dlAstBtn.addEventListener('click', () => {
      if (!model) return;
      const built = serializeFilmModelToCartridge(model);
      downloadTextFile(`${model.id}.ast`, built.astSource, 'text/plain;charset=utf-8');
    });

    const dlSvgBtn = document.createElement('button');
    dlSvgBtn.type = 'button';
    dlSvgBtn.textContent = '⬇ Download .svg';
    dlSvgBtn.style.cssText =
      'padding:5px 10px; border-radius:6px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.73rem; font-weight:700; cursor:pointer;';
    dlSvgBtn.addEventListener('click', () => {
      if (!model) return;
      const built = serializeFilmModelToCartridge(model);
      downloadTextFile(`${model.id}.svg`, built.svgMarkup, 'image/svg+xml;charset=utf-8');
    });

    btnRow.append(saveVaultBtn, dlAstBtn, dlSvgBtn);
    exportBox.appendChild(btnRow);
    rightPane.appendChild(exportBox);

    grid.append(leftPane, rightPane);
    root.appendChild(grid);
  }

  // Initial hydration
  if (!hydrateModelSync()) {
    void tryHydrateBuiltinFilm();
  }
  render();

  return root;
}
