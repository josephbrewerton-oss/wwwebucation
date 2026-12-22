/**
 * src/utils/filmCartridgeBuilder.ts
 *
 * Shared zero-dependency helper for scaffolding, probing, parsing, and serializing
 * :type "Film" interactive video + pure W3C SVG overlay cartridges.
 *
 * Strictly lazy-imported by file ingestion, SWF-to-Film rescue, and Film Overlay Studio
 * (0 B added to the initial SPA boot bundle).
 */

import type { Mp4ParsedMetadata } from './mp4AtomParser';

export interface FilmSubtitleCue {
  start: number; // normalized t in [0, 1]
  end: number;   // normalized t in [0, 1]
  en: string;
}

export interface FilmChapterItem {
  t: number;     // normalized t in [0, 1]
  title: string;
  rule?: string;
}

export type FilmCalloutAnchor =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-right';

export interface FilmCalloutItem {
  id: string;
  label: string;
  detail?: string;
  start: number; // normalized t in [0, 1]
  end: number;   // normalized t in [0, 1]
  anchor: FilmCalloutAnchor;
  accent?: string;
}

export interface FilmCheckpointItem {
  t: number; // normalized t in [0, 1]
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface FilmCartridgeModel {
  id: string;
  title: string;
  stage: string;
  videoUrl: string;
  videoFit: 'contain' | 'cover' | 'fill';
  durationSec: number;
  width: number;
  height: number;
  subtitles: FilmSubtitleCue[];
  chapters?: FilmChapterItem[];
  callouts: FilmCalloutItem[];
  checkpoints: FilmCheckpointItem[];
  /** Optional preserved base SVG inner markup (e.g. from SWF vector overlay rescue) */
  baseSvgInner?: string;
}

export interface ProbedVideoMetadata {
  videoUrl: string;
  durationSec: number;
  width: number;
  height: number;
  /** Optional zero-copy ISOBMFF/MP4 atom metadata (tags, chapters, embedded captions, codecs) */
  mp4?: Mp4ParsedMetadata | null;
}

export function escapeAstString(raw: string): string {
  return String(raw || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

export function escapeXmlText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return val < 0 ? 0 : val > 1 ? 1 : val;
}

export function formatTimecode(sec: number): string {
  const safe = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const mins = Math.floor(safe / 60);
  const rem = Math.floor(safe % 60);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const ALLOWED_VIDEO_MIMES = new Set(['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime']);
const ALLOWED_BLOB_TOKEN_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';

function resolveSafeVideoMime(file: File | Blob): string {
  const rawType = typeof file.type === 'string' ? file.type.split(';')[0].trim().toLowerCase() : '';
  if (ALLOWED_VIDEO_MIMES.has(rawType)) return rawType;
  const name = typeof (file as File).name === 'string' ? (file as File).name.toLowerCase() : '';
  if (name.endsWith('.webm')) return 'video/webm';
  if (name.endsWith('.ogv') || name.endsWith('.ogg')) return 'video/ogg';
  if (name.endsWith('.mov')) return 'video/quicktime';
  return 'video/mp4';
}

function isIsobmffCandidate(file: File | Blob, safeMime: string): boolean {
  if (safeMime === 'video/mp4' || safeMime === 'video/quicktime') return true;
  const name = typeof (file as File).name === 'string' ? (file as File).name.toLowerCase() : '';
  return name.endsWith('.mp4') || name.endsWith('.m4v') || name.endsWith('.mov');
}

function normalizeStageDimensions(vw: number, vh: number): { width: number; height: number } {
  const safeW = vw > 0 ? vw : 800;
  const safeH = vh > 0 ? vh : 450;
  const normW = 800;
  const normH = Math.max(240, Math.min(720, Math.round((safeH / safeW) * normW)));
  return { width: normW, height: normH };
}

function sanitizeLocalBlobUrl(rawUrl: string): string {
  if (!rawUrl || !rawUrl.startsWith('blob:')) return '';
  let trustedPrefix = '';
  const winOrigin =
    typeof window !== 'undefined' && window.location && typeof window.location.origin === 'string'
      ? window.location.origin
      : '';
  if (winOrigin && winOrigin !== 'null' && rawUrl.startsWith(`blob:${winOrigin}/`)) {
    trustedPrefix = `blob:${winOrigin}/`;
  } else if (rawUrl.startsWith('blob:null/')) {
    trustedPrefix = 'blob:null/';
  } else {
    return '';
  }

  const rawToken = rawUrl.slice(trustedPrefix.length);
  if (rawToken.length < 8 || rawToken.length > 128) return '';
  let cleanToken = '';
  for (let i = 0; i < rawToken.length; i++) {
    const idx = ALLOWED_BLOB_TOKEN_CHARS.indexOf(rawToken.charAt(i));
    if (idx === -1) return '';
    cleanToken += ALLOWED_BLOB_TOKEN_CHARS.charAt(idx);
  }
  return `${trustedPrefix}${cleanToken}`;
}

/**
 * Probes duration, natural dimensions, and (for MP4/M4V/MOV) zero-copy ISOBMFF atom metadata
 * (tags, chapters, embedded captions, codecs) of a local video File/Blob.
 * Re-wraps the file as a zero-copy video-typed Blob slice so non-video MIME types can never be served,
 * and validates the generated local blob: URL before assigning it to the media element.
 */
export async function probeVideoFileMetadata(file: File | Blob): Promise<ProbedVideoMetadata> {
  const safeMime = resolveSafeVideoMime(file);
  const safeBlob =
    typeof file.slice === 'function'
      ? file.slice(0, file.size, safeMime)
      : new Blob([file], { type: safeMime });
  const rawObjectUrl =
    typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(safeBlob)
      : '';
  const videoUrl = sanitizeLocalBlobUrl(rawObjectUrl);

  // Strictly lazy-load the pure-TS MP4 atom parser only for ISOBMFF containers (0 B initial boot).
  const mp4Promise: Promise<Mp4ParsedMetadata | null> = isIsobmffCandidate(file, safeMime)
    ? import('./mp4AtomParser')
        .then((mod) => mod.parseMp4MetadataFromBlob(safeBlob))
        .catch(() => null)
    : Promise.resolve(null);

  const fallbackFromMp4 = (mp4: Mp4ParsedMetadata | null): ProbedVideoMetadata => {
    const dur =
      mp4 && Number.isFinite(mp4.durationSec) && mp4.durationSec > 0
        ? Number(mp4.durationSec.toFixed(2))
        : 30.0;
    const dims =
      mp4 && mp4.width > 0 && mp4.height > 0
        ? normalizeStageDimensions(mp4.width, mp4.height)
        : { width: 800, height: 450 };
    return {
      videoUrl,
      durationSec: dur,
      width: dims.width,
      height: dims.height,
      mp4,
    };
  };

  if (typeof document === 'undefined' || !videoUrl) {
    const mp4 = await mp4Promise;
    return fallbackFromMp4(mp4);
  }

  const domProbe = new Promise<{ durationSec: number; width: number; height: number } | null>((resolve) => {
    let settled = false;
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const finish = (result: { durationSec: number; width: number; height: number } | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.onloadedmetadata = null;
      video.onerror = null;
      try {
        video.removeAttribute('src');
        video.load();
      } catch {}
      resolve(result);
    };

    const timer = setTimeout(() => finish(null), 3200);

    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? Number(video.duration.toFixed(2)) : 0;
      const dims =
        video.videoWidth > 0 && video.videoHeight > 0
          ? normalizeStageDimensions(video.videoWidth, video.videoHeight)
          : { width: 0, height: 0 };
      finish({ durationSec: dur, width: dims.width, height: dims.height });
    };

    video.onerror = () => finish(null);
    video.src = videoUrl;
  });

  const [domMeta, mp4] = await Promise.all([domProbe, mp4Promise]);
  const base = fallbackFromMp4(mp4);
  return {
    videoUrl,
    durationSec: domMeta && domMeta.durationSec > 0 ? domMeta.durationSec : base.durationSec,
    width: domMeta && domMeta.width > 0 ? domMeta.width : base.width,
    height: domMeta && domMeta.height > 0 ? domMeta.height : base.height,
    mp4,
  };
}

function getAnchorCoords(anchor: FilmCalloutAnchor, width: number, height: number): { x: number; y: number } {
  const padX = 28;
  const padY = 26;
  const cardW = 248;
  const cardH = 58;
  switch (anchor) {
    case 'top-center':
      return { x: Math.round((width - cardW) / 2), y: padY };
    case 'top-right':
      return { x: Math.max(padX, width - cardW - padX), y: padY };
    case 'center':
      return { x: Math.round((width - cardW) / 2), y: Math.round((height - cardH) / 2) };
    case 'bottom-left':
      return { x: padX, y: Math.max(padY, height - cardH - 42) };
    case 'bottom-right':
      return { x: Math.max(padX, width - cardW - padX), y: Math.max(padY, height - cardH - 42) };
    case 'top-left':
    default:
      return { x: padX, y: padY };
  }
}

export function renderCalloutSvgGroup(callout: FilmCalloutItem, width: number, height: number): string {
  const { x, y } = getAnchorCoords(callout.anchor, width, height);
  const accent = callout.accent || '#38bdf8';
  const safeId = callout.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const title = escapeXmlText(callout.label.slice(0, 44));
  const detail = callout.detail ? escapeXmlText(callout.detail.slice(0, 56)) : '';
  const boxH = detail ? 58 : 38;
  return [
    `<g id="${safeId}" data-film-callout="1" data-anchor="${callout.anchor}" data-start="${callout.start.toFixed(4)}" data-end="${callout.end.toFixed(4)}" opacity="0" style="transition:opacity 180ms ease;">`,
    `  <rect x="${x}" y="${y}" width="256" height="${boxH}" rx="10" fill="rgba(9,13,22,0.86)" stroke="${accent}" stroke-width="2" />`,
    `  <circle cx="${x + 16}" cy="${y + 19}" r="5" fill="${accent}" />`,
    `  <text x="${x + 28}" y="${y + 23}" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="800">${title}</text>`,
    detail
      ? `  <text x="${x + 28}" y="${y + 44}" fill="#cbd5e1" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500">${detail}</text>`
      : '',
    `</g>`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function serializeFilmModelToCartridge(model: FilmCartridgeModel): {
  svgMarkup: string;
  astSource: string;
} {
  const w = Math.max(320, Math.round(model.width || 800));
  const h = Math.max(180, Math.round(model.height || 450));
  const dur = Number.isFinite(model.durationSec) && model.durationSec > 0 ? Number(model.durationSec.toFixed(2)) : 30.0;
  const trackX = 64;
  const trackW = Math.max(160, w - 128);
  const trackY = h - 18;

  const calloutsSvg = model.callouts.map((c) => renderCalloutSvgGroup(c, w, h)).join('\n');
  const baseLayer = model.baseSvgInner
    ? `<g id="film-swf-base-overlay">\n${model.baseSvgInner}\n</g>`
    : '';

  const svgMarkup = [
    `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">`,
    `  <rect id="film-transparent-backdrop" width="${w}" height="${h}" fill="#000000" fill-opacity="0" pointer-events="none" />`,
    baseLayer,
    `  <g id="film-hud-group" pointer-events="none">`,
    `    <g id="film-overlays">`,
    calloutsSvg,
    `    </g>`,
    `    <line x1="${trackX}" y1="${trackY}" x2="${trackX + trackW}" y2="${trackY}" stroke="rgba(248,250,252,0.28)" stroke-width="3" stroke-linecap="round" />`,
    `    <circle id="film-progress-cursor" cx="${trackX}" cy="${trackY}" r="5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.5" />`,
    `  </g>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');

  const lines: string[] = [
    `(:scene :id "${escapeAstString(model.id)}" :type "Film" :video "${escapeAstString(model.videoUrl)}" :video-fit "${model.videoFit || 'contain'}" :title "${escapeAstString(model.title)}" :stage "${escapeAstString(model.stage || 'INTERACTIVE FILM')}" :duration ${dur}`,
    `  (:vars (`,
    `    (:var :name "showOverlays" :val 1 :min 0 :max 1 :step 1 :label "Show Vector Overlays")`,
    `  ))`,
    `  (:inputs (`,
    `    (:switch :var "showOverlays" :label "Show Vector Overlays")`,
    `  ))`,
  ];

  if (model.subtitles.length > 0) {
    lines.push(`  (:subtitles (`);
    for (const sub of model.subtitles) {
      const s = clamp01(sub.start).toFixed(4);
      const e = clamp01(Math.max(sub.start + 0.01, sub.end)).toFixed(4);
      lines.push(`    (:start ${s} :end ${e} :en "${escapeAstString(sub.en)}")`);
    }
    lines.push(`  ))`);
  }

  // Generate timeline keyframes from explicit MP4 chapters first, then subtitles, then fallback
  const kfEntries: Array<{ t: number; title: string; rule: string }> = [];
  if (model.chapters && model.chapters.length > 0) {
    model.chapters.forEach((ch, idx) => {
      const clampedT = clamp01(ch.t);
      const tc = formatTimecode(clampedT * dur);
      kfEntries.push({
        t: clampedT,
        title: ch.title || `Chapter ${idx + 1} (${tc})`,
        rule: ch.rule || `Chapter ${idx + 1} · ${tc}`,
      });
    });
  } else if (model.subtitles.length > 0) {
    model.subtitles.forEach((s, idx) => {
      kfEntries.push({
        t: clamp01(s.start),
        title: `Scene ${idx + 1} (${formatTimecode(s.start * dur)})`,
        rule: s.en,
      });
    });
  } else {
    kfEntries.push({
      t: 0,
      title: model.title,
      rule: 'Interactive video with synchronized pure-SVG overlays, captions, and checkpoints.',
    });
  }
  lines.push(`  (:keyframes (`);
  for (const kf of kfEntries) {
    lines.push(`    (:t ${kf.t.toFixed(4)} :title "${escapeAstString(kf.title)}" :rule "${escapeAstString(kf.rule)}")`);
  }
  lines.push(`  ))`);

  if (model.checkpoints.length > 0) {
    lines.push(`  (:interactive (`);
    for (const cp of model.checkpoints) {
      const optsStr = cp.options.map((o) => `"${escapeAstString(o)}"`).join(' ');
      lines.push(
        `    (:checkpoint :t ${clamp01(cp.t).toFixed(4)} :prompt "${escapeAstString(cp.prompt)}" :options (${optsStr}) :answer ${Math.max(0, Math.min(cp.options.length - 1, Math.floor(cp.answer || 0)))} :explanation "${escapeAstString(cp.explanation)}")`
      );
    }
    lines.push(`  ))`);
  }

  lines.push(`  (:bindings (`);
  lines.push(`    (:target "#film-hud-group" :attr "opacity" :expr "vars.showOverlays === 0 ? 0 : 1")`);
  lines.push(`    (:target "#film-progress-cursor" :attr "cx" :expr "${trackX} + t * ${trackW}")`);
  for (const c of model.callouts) {
    const safeId = c.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    const s = clamp01(c.start).toFixed(4);
    const e = clamp01(Math.max(c.start + 0.01, c.end)).toFixed(4);
    lines.push(
      `    (:target "#${safeId}" :attr "opacity" :expr "(vars.showOverlays !== 0 && t >= ${s} && t <= ${e}) ? 1 : 0")`
    );
  }
  lines.push(`  ))`);
  lines.push(`)`);

  return {
    svgMarkup,
    astSource: lines.join('\n'),
  };
}

export function buildInteractiveFilmScaffold(opts: {
  id: string;
  title: string;
  stage?: string;
  videoUrl: string;
  videoFit?: 'contain' | 'cover' | 'fill';
  durationSec?: number;
  width?: number;
  height?: number;
  baseSvgInner?: string;
  initialSubtitle?: string;
  subtitles?: FilmSubtitleCue[];
  chapters?: FilmChapterItem[];
}): { svgMarkup: string; astSource: string; model: FilmCartridgeModel } {
  const durationSec = Number.isFinite(opts.durationSec) && (opts.durationSec || 0) > 0 ? Number(opts.durationSec) : 30.0;
  const resolvedSubtitles: FilmSubtitleCue[] =
    opts.subtitles && opts.subtitles.length > 0
      ? opts.subtitles
      : opts.initialSubtitle
        ? [{ start: 0, end: Math.min(1, 5 / Math.max(durationSec, 5)), en: opts.initialSubtitle }]
        : [];
  const model: FilmCartridgeModel = {
    id: opts.id,
    title: opts.title,
    stage: opts.stage || 'INTERACTIVE FILM',
    videoUrl: opts.videoUrl,
    videoFit: opts.videoFit || 'contain',
    durationSec,
    width: opts.width || 800,
    height: opts.height || 450,
    subtitles: resolvedSubtitles,
    chapters: opts.chapters && opts.chapters.length > 0 ? opts.chapters : undefined,
    callouts: [],
    checkpoints: [],
    baseSvgInner: opts.baseSvgInner,
  };
  const built = serializeFilmModelToCartridge(model);
  return { ...built, model };
}

function unescapeAstStr(raw: string): string {
  return String(raw || '')
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, '\\');
}

/**
 * Extracts an editable FilmCartridgeModel from an existing :type "Film" cartridge's AST + SVG.
 */
export function parseFilmModelFromCartridge(
  astSource: string,
  svgMarkup: string,
  fallback: { id: string; title: string; stage?: string; videoUrl?: string }
): FilmCartridgeModel {
  const ast = String(astSource || '');
  const svg = String(svgMarkup || '');

  const idMatch = ast.match(/:id\s+"([^"]+)"/i);
  const titleMatch = ast.match(/:title\s+"((?:[^"\\]|\\.)*)"/i);
  const stageMatch = ast.match(/:stage\s+"((?:[^"\\]|\\.)*)"/i);
  const videoMatch = ast.match(/:video\s+"((?:[^"\\]|\\.)*)"/i) || ast.match(/:film\s+"((?:[^"\\]|\\.)*)"/i);
  const fitMatch = ast.match(/:video-?fit\s+"(contain|cover|fill)"/i);
  const durMatch = ast.match(/:duration\s+([0-9]+(?:\.[0-9]+)?)/i);
  const vbMatch = svg.match(/viewBox=["']\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);

  const subtitles: FilmSubtitleCue[] = [];
  const subRegex = /\(:start\s+([0-9.]+)\s+:end\s+([0-9.]+)\s+:en\s+"((?:[^"\\]|\\.)*)"/gi;
  let m: RegExpExecArray | null;
  while ((m = subRegex.exec(ast)) !== null) {
    subtitles.push({
      start: clamp01(parseFloat(m[1])),
      end: clamp01(parseFloat(m[2])),
      en: unescapeAstStr(m[3]),
    });
  }

  const checkpoints: FilmCheckpointItem[] = [];
  const cpRegex =
    /\(:checkpoint\s+:t\s+([0-9.]+)[\s\S]*?:prompt\s+"((?:[^"\\]|\\.)*)"[\s\S]*?:options\s+\(([\s\S]*?)\)[\s\S]*?:answer\s+(\d+)[\s\S]*?:explanation\s+"((?:[^"\\]|\\.)*)"/gi;
  while ((m = cpRegex.exec(ast)) !== null) {
    const rawOpts = m[3] || '';
    const options: string[] = [];
    const optRe = /"((?:[^"\\]|\\.)*)"/g;
    let om: RegExpExecArray | null;
    while ((om = optRe.exec(rawOpts)) !== null) {
      options.push(unescapeAstStr(om[1]));
    }
    if (options.length >= 2) {
      checkpoints.push({
        t: clamp01(parseFloat(m[1])),
        prompt: unescapeAstStr(m[2]),
        options,
        answer: parseInt(m[4], 10) || 0,
        explanation: unescapeAstStr(m[5]),
      });
    }
  }

  const callouts: FilmCalloutItem[] = [];
  const calloutRegex =
    /<g\s+id="([^"]+)"\s+data-film-callout="1"\s+data-anchor="([^"]+)"\s+data-start="([^"]+)"\s+data-end="([^"]+)"[\s\S]*?<\/g>/gi;
  while ((m = calloutRegex.exec(svg)) !== null) {
    const block = m[0];
    const texts: string[] = [];
    const tRe = /<text[^>]*>([\s\S]*?)<\/text>/gi;
    let tm: RegExpExecArray | null;
    while ((tm = tRe.exec(block)) !== null) {
      texts.push(
        tm[1]
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&amp;/g, '&')
          .trim()
      );
    }
    callouts.push({
      id: m[1],
      anchor: (m[2] as FilmCalloutAnchor) || 'top-left',
      start: clamp01(parseFloat(m[3])),
      end: clamp01(parseFloat(m[4])),
      label: texts[0] || 'Callout',
      detail: texts[1] || undefined,
    });
  }

  const parsedKeyframes: FilmChapterItem[] = [];
  const kfRegex = /\(:t\s+([0-9.]+)\s+:title\s+"((?:[^"\\]|\\.)*)"\s+:rule\s+"((?:[^"\\]|\\.)*)"\)/gi;
  while ((m = kfRegex.exec(ast)) !== null) {
    parsedKeyframes.push({
      t: clamp01(parseFloat(m[1])),
      title: unescapeAstStr(m[2]),
      rule: unescapeAstStr(m[3]),
    });
  }
  const hasExplicitChapters =
    parsedKeyframes.length > 0 &&
    !parsedKeyframes.every((k) => /^Scene \d+ \(\d{2}:\d{2}\)$/.test(k.title)) &&
    !(parsedKeyframes.length === 1 && parsedKeyframes[0].t === 0 && (parsedKeyframes[0].rule || '').startsWith('Interactive video with synchronized'));

  const baseOverlayMatch = svg.match(/<g\s+id="film-swf-base-overlay">([\s\S]*?)<\/g>/i);

  return {
    id: idMatch ? unescapeAstStr(idMatch[1]) : fallback.id,
    title: titleMatch ? unescapeAstStr(titleMatch[1]) : fallback.title,
    stage: stageMatch ? unescapeAstStr(stageMatch[1]) : fallback.stage || 'INTERACTIVE FILM',
    videoUrl: videoMatch ? unescapeAstStr(videoMatch[1]) : fallback.videoUrl || '',
    videoFit: (fitMatch?.[1]?.toLowerCase() as 'contain' | 'cover' | 'fill') || 'contain',
    durationSec: durMatch ? Math.max(1, parseFloat(durMatch[1])) : 30.0,
    width: vbMatch ? Math.round(parseFloat(vbMatch[1])) : 800,
    height: vbMatch ? Math.round(parseFloat(vbMatch[2])) : 450,
    subtitles,
    chapters: hasExplicitChapters ? parsedKeyframes : undefined,
    callouts,
    checkpoints,
    baseSvgInner: baseOverlayMatch ? baseOverlayMatch[1].trim() : undefined,
  };
}
