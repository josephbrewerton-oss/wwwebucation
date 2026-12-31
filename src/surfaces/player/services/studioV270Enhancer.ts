// src/services/studioV270Enhancer.ts
/**
 * Lumina v2.7.0 Studio Authoring Enhancer
 *
 * Pure, zero-dependency TypeScript module that upgrades all 8 Cartridge Studio
 * compilers to Lumina v2.7.0:
 *  - Canonical 3-line Nano-readable `;; Cartridge:` header + `:engine-version "2.7.0"`
 *  - Declarative `(:motions ...)` persistence so Visual Stage motions survive form edits
 *  - Declarative `(:assessment ...)` + `(:interactive (:checkpoints ...))` mastery gates
 *  - Procedural Web Audio synth patches (`patch:` / `melody:`) for interactive feedback
 *  - Visual Stage interactions (`:clickable` speak / tone / speak+tone / load-cartridge)
 *  - Cross-cartridge next-step jump chips (`load-cartridge` site directive)
 *  - Offline deterministic checkpoint auto-generator from current cartridge content
 */

import type {
  AnySkillCartridgeSpec,
  CompiledSkillCartridge,
} from './skillCartridgeCompilers';

export const STUDIO_ENGINE_VERSION = '2.7.0';

export type StudioAudioTheme = 'classroom' | 'bell' | 'arcade' | 'calm' | 'silent';

export interface StudioAudioPreset {
  id: StudioAudioTheme;
  label: string;
  desc: string;
  clickPatch: string;
  successPatch: string;
  /** Parameters for live Web Audio preview inside Studio */
  previewFreqs: number[];
  previewWave: OscillatorType;
}

export const STUDIO_AUDIO_PRESETS: ReadonlyArray<StudioAudioPreset> = [
  {
    id: 'classroom',
    label: 'Classroom Chime',
    desc: 'Clear warm triangle chime for schools & training',
    clickPatch: 'patch:wave=triangle;f0=523.25;f1=659.25;dur=0.22;a=0.01;d=0.06;s=0.45;r=0.12;h2=2;vol=0.18',
    successPatch: 'melody:wave=triangle;bpm=210;vol=0.20;notes=523.25:0.35,659.25:0.35,783.99:0.75',
    previewFreqs: [523.25, 659.25, 783.99],
    previewWave: 'triangle',
  },
  {
    id: 'bell',
    label: 'Warm Bell',
    desc: 'Resonant harmonic bell ideal for RE, humanities & reflection',
    clickPatch: 'patch:wave=sine;f0=587.33;f1=587.33;dur=0.38;a=0.008;d=0.12;s=0.35;r=0.24;h2=2.76;vol=0.17',
    successPatch: 'melody:wave=sine;bpm=195;vol=0.19;h2=2.76;notes=587.33:0.45,739.99:0.45,880:0.85',
    previewFreqs: [587.33, 739.99, 880],
    previewWave: 'sine',
  },
  {
    id: 'arcade',
    label: 'Arcade Synth',
    desc: 'Crisp upbeat pulse for quizzes, STEM labs & games',
    clickPatch: 'patch:wave=square;f0=440;f1=880;dur=0.14;a=0.005;d=0.04;s=0.35;r=0.08;vol=0.12',
    successPatch: 'melody:wave=square;bpm=260;vol=0.13;notes=523.25:0.25,659.25:0.25,783.99:0.25,1046.5:0.65',
    previewFreqs: [523.25, 659.25, 783.99, 1046.5],
    previewWave: 'square',
  },
  {
    id: 'calm',
    label: 'Soft Acoustic',
    desc: 'Gentle low-volume sine cue for SEN & quiet rooms',
    clickPatch: 'patch:wave=sine;f0=392;f1=493.88;dur=0.24;a=0.02;d=0.08;s=0.35;r=0.16;vol=0.11',
    successPatch: 'melody:wave=sine;bpm=165;vol=0.12;notes=392:0.4,493.88:0.4,587.33:0.8',
    previewFreqs: [392, 493.88, 587.33],
    previewWave: 'sine',
  },
  {
    id: 'silent',
    label: 'Silent (Visual Only)',
    desc: 'No synthesized chimes on clicks',
    clickPatch: '',
    successPatch: '',
    previewFreqs: [],
    previewWave: 'sine',
  },
];

export interface StudioCheckpointSpec {
  title: string;
  topic?: string;
  t: number;
  rewindTo?: number;
  prompt: string;
  options: [string, string, string];
  answer: 0 | 1 | 2;
  explanation: string;
}

export interface StudioAssessmentSpec {
  passMark?: number;
  summary?: boolean;
  requireAll?: boolean;
}

export interface StudioAudioSpec {
  theme?: StudioAudioTheme;
}

export interface StudioMotionSpec {
  id: string;
  kind: string;
  target: string;
  [key: string]: unknown;
}

export type StudioInteractionKind = 'speak' | 'tone' | 'speak-tone' | 'load-cartridge';

export interface StudioInteractionSpec {
  target: string;
  action: StudioInteractionKind;
  text?: string;
  tone?: string;
  cartridgeId?: string;
}

export interface StudioLinkSpec {
  label: string;
  cartridgeId: string;
}

export interface StudioV270Extras {
  checkpoints?: StudioCheckpointSpec[];
  assessment?: StudioAssessmentSpec;
  audio?: StudioAudioSpec;
  motions?: StudioMotionSpec[];
  interactions?: StudioInteractionSpec[];
  links?: StudioLinkSpec[];
}

function escAst(str: unknown): string {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function escXml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function kebabKey(key: string): string {
  return key.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
}

function slugId(raw: string, fallback: string): string {
  const cleaned = String(raw || '')
    .replace(/^#/, '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || fallback;
}

export function getAudioPreset(theme?: StudioAudioTheme): StudioAudioPreset {
  return (
    STUDIO_AUDIO_PRESETS.find((p) => p.id === theme) ||
    STUDIO_AUDIO_PRESETS[0]
  );
}

/**
 * Plays a short procedural Web Audio preview of a Studio audio theme
 * directly in the browser (0 external audio files).
 */
export function previewStudioAudioTheme(theme: StudioAudioTheme): void {
  const preset = getAudioPreset(theme);
  if (!preset.previewFreqs.length || typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    preset.previewFreqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = preset.previewWave;
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.12 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.12 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.26);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignore audio unlock restrictions gracefully
  }
}

const MOTION_STRING_KEYS = new Set(['ease']);
const MOTION_BOOL_KEYS = new Set(['loop', 'yoyo', 'pingPong', 'faceDir', 'faceTangent', 'faceTarget']);
const MOTION_RESERVED_KEYS = new Set(['id', 'kind', 'motion', 'type', 'target']);

export function serializeStudioMotion(m: StudioMotionSpec, idx: number): string {
  const kind = String(m.kind || '').trim().toLowerCase();
  const rawTarget = String(m.target || '').trim();
  if (!kind || !rawTarget) return '';
  const target = rawTarget.startsWith('#') ? rawTarget : `#${rawTarget}`;
  const mid = slugId(m.id || '', `m-${slugId(target, 'el')}-${idx + 1}`);
  const parts = [`(:use-motion "${escAst(kind)}"`, `:id "${escAst(mid)}"`, `:target "${escAst(target)}"`];
  for (const [k, v] of Object.entries(m)) {
    if (MOTION_RESERVED_KEYS.has(k) || v == null || v === '') continue;
    const ak = kebabKey(k);
    if (MOTION_STRING_KEYS.has(k)) {
      parts.push(`:${ak} "${escAst(v)}"`);
    } else if (MOTION_BOOL_KEYS.has(k)) {
      parts.push(`:${ak} ${v ? 'true' : 'false'}`);
    } else {
      const n = Number(v);
      if (Number.isFinite(n)) {
        const rounded = Math.round(n * 100) / 100;
        parts.push(`:${ak} ${Object.is(rounded, -0) ? 0 : rounded}`);
      }
    }
  }
  return parts.join(' ') + ')';
}

export function serializeStudioInteraction(
  inter: StudioInteractionSpec,
  audioTheme?: StudioAudioTheme
): string {
  const rawTarget = String(inter.target || '').trim();
  if (!rawTarget) return '';
  const target = rawTarget.startsWith('#') ? rawTarget : `#${rawTarget}`;
  const preset = getAudioPreset(audioTheme);
  const toneStr = inter.tone || preset.clickPatch || 'patch:wave=triangle;f0=523.25;f1=659.25;dur=0.2;vol=0.18';

  if (inter.action === 'load-cartridge') {
    const cid = slugId(inter.cartridgeId || '', '');
    if (!cid) return '';
    return preset.clickPatch
      ? `(:clickable :target "${escAst(target)}" (:seq (:tone "${escAst(toneStr)}") (:action "load-cartridge" :id "${escAst(cid)}")))`
      : `(:clickable :target "${escAst(target)}" (:action "load-cartridge" :id "${escAst(cid)}"))`;
  }
  if (inter.action === 'tone') {
    return `(:clickable :target "${escAst(target)}" (:tone "${escAst(toneStr)}"))`;
  }
  const speech = escAst(inter.text || 'Element selected.');
  if (inter.action === 'speak-tone' && toneStr) {
    return `(:clickable :target "${escAst(target)}" (:seq (:tone "${escAst(toneStr)}") (:speak "${speech}")))`;
  }
  return `(:clickable :target "${escAst(target)}" (:speak "${speech}"))`;
}

/**
 * Finds the exact start/end indices of a top-level section like `(:gestures ...)`
 * inside an S-expression AST string, or the closing paren of `(:scene ...)`.
 */
function findTopLevelSection(
  astText: string,
  tag: string
): { start: number; end: number; sceneClose: number } {
  let depth = 0;
  let inStr = false;
  let escaped = false;
  let inComment = false;
  let start = -1;
  let end = -1;
  let sceneClose = -1;
  const prefix = `(:${tag}`;

  for (let i = 0; i < astText.length; i++) {
    const ch = astText[i];
    if (inComment) {
      if (ch === '\n') inComment = false;
      continue;
    }
    if (inStr) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === ';') {
      inComment = true;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(') {
      depth++;
      if (
        depth === 2 &&
        start < 0 &&
        astText.startsWith(prefix, i) &&
        (!astText[i + prefix.length] || /[\s(]/.test(astText[i + prefix.length]))
      ) {
        start = i;
      }
    } else if (ch === ')') {
      if (depth === 2 && start >= 0 && end < 0) {
        end = i + 1;
      } else if (depth === 1 && sceneClose < 0) {
        sceneClose = i;
      }
      depth = Math.max(0, depth - 1);
    }
  }
  return { start, end, sceneClose };
}

function appendSectionBlock(astText: string, block: string): string {
  if (!block.trim()) return astText;
  const { sceneClose } = findTopLevelSection(astText, '__none__');
  if (sceneClose < 0) return `${astText.trimEnd()}\n${block}\n`;
  return `${astText.slice(0, sceneClose).replace(/\s*$/, '')}\n\n${block}\n${astText.slice(sceneClose)}`;
}

function appendGestureItems(astText: string, lines: string[]): string {
  const clean = lines.filter(Boolean);
  if (!clean.length) return astText;
  const { start, end } = findTopLevelSection(astText, 'gestures');
  if (start >= 0 && end > start) {
    // Insert right before the closing ')' of (:gestures ...)
    const innerClose = end - 1;
    const prefix = astText.slice(0, innerClose).replace(/\s*$/, '');
    const suffix = astText.slice(innerClose);
    return `${prefix}\n${clean.map((l) => `    ${l}`).join('\n')}${suffix}`;
  }
  const block = `  (:gestures\n${clean.map((l) => `    ${l}`).join('\n')})`;
  return appendSectionBlock(astText, block);
}

function buildCrossLinksSvg(links: StudioLinkSpec[]): { svg: string; gestureLines: string[] } {
  const valid = links
    .map((l) => ({
      label: String(l.label || '').trim().slice(0, 22),
      cartridgeId: slugId(l.cartridgeId || '', ''),
    }))
    .filter((l) => l.label && l.cartridgeId)
    .slice(0, 3);

  if (!valid.length) return { svg: '', gestureLines: [] };

  const chips: string[] = [];
  const gestureLines: string[] = [];
  const chipW = 114;
  const gap = 6;
  const totalW = valid.length * chipW + (valid.length - 1) * gap;
  const startX = Math.max(16, 784 - totalW);

  valid.forEach((lnk, idx) => {
    const x = startX + idx * (chipW + gap);
    const id = `studio-link-${idx}`;
    chips.push(
      `    <g id="${id}" role="button" tabindex="0" style="cursor:pointer">` +
        `<rect x="${x}" y="52" width="${chipW}" height="20" rx="10" fill="#0c2440" stroke="#38bdf8" stroke-width="1"/>` +
        `<text x="${x + chipW / 2}" y="65" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="800" fill="#bae6fd" pointer-events="none">↗ ${escXml(lnk.label.slice(0, 15))}</text>` +
        `</g>`
    );
    gestureLines.push(
      `(:clickable :target "#${id}" (:action "load-cartridge" :id "${escAst(lnk.cartridgeId)}"))`
    );
  });

  const svg = `  <!-- Lumina v2.7.0 Cross-Cartridge Next-Step Links -->\n  <g id="studio-cross-links-layer">\n${chips.join('\n')}\n  </g>`;
  return { svg, gestureLines };
}

/**
 * Upgrades any compiled Studio cartridge to canonical Lumina v2.7.0:
 *  - Canonical 3-line `;; Cartridge:` header
 *  - `:engine-version "2.7.0"`
 *  - First-class `(:motions ...)`, `(:assessment ...)`, `(:interactive (:checkpoints ...))`,
 *    visual interactions, audio theme cues, and cross-cartridge jump chips.
 */
export function applyLuminaV270Envelope(
  compiled: CompiledSkillCartridge,
  spec: AnySkillCartridgeSpec & StudioV270Extras
): CompiledSkillCartridge {
  let astText = compiled.astText;
  let svgText = compiled.svgText;

  const checkpoints = Array.isArray(spec.checkpoints)
    ? spec.checkpoints.filter((cp) => cp && cp.prompt && cp.prompt.trim())
    : [];
  const motions = Array.isArray(spec.motions) ? spec.motions : [];
  const interactions = Array.isArray(spec.interactions) ? spec.interactions : [];
  const links = Array.isArray(spec.links) ? spec.links : [];
  const audioTheme: StudioAudioTheme = spec.audio?.theme || 'classroom';
  const audioPreset = getAudioPreset(audioTheme);

  // 1. Ensure canonical 3-line Nano-readable header (zero verifyCartridge warnings)
  if (!/^;;\s*Cartridge:/m.test(astText.split(/\r?\n/).slice(0, 3).join('\n'))) {
    const header =
      `;; Cartridge: ${escAst(compiled.title)} (${escAst(compiled.id)})\n` +
      `;; Stage: ${escAst(compiled.stage)} | Engine: Lumina v${STUDIO_ENGINE_VERSION} | Template: ${compiled.kind}\n` +
      `;; Zero-JS declarative cartridge authored in Lumina Cartridge Studio\n`;
    astText = header + astText.replace(/^;;[^\n]*\n/, '');
  }

  // 2. Stamp :engine-version "2.7.0" onto (:scene ...)
  if (!/:engine-version\s+"[^"]+"/.test(astText)) {
    astText = astText.replace(
      /(\(:scene\s+:id\s+"[^"]+")/,
      `$1\n  :engine-version "${STUDIO_ENGINE_VERSION}"`
    );
  }

  // 3. If author added timeline checkpoints to an App template, promote :type "App" -> "Sim"
  //    so Lumina's checkpoint runner executes them during playback/scrubbing.
  if (checkpoints.length > 0 && /:type\s+"App"/.test(astText)) {
    astText = astText.replace(/:type\s+"App"/, ':type "Sim"');
  }

  // 4. Emit (:motions ...) if Visual Stage motions are attached to the spec
  if (motions.length > 0) {
    const motionLines = motions.map((m, i) => serializeStudioMotion(m, i)).filter(Boolean);
    if (motionLines.length > 0) {
      const existing = findTopLevelSection(astText, 'motions');
      const block = `  (:motions\n${motionLines.map((l) => `    ${l}`).join('\n')})`;
      if (existing.start >= 0 && existing.end > existing.start) {
        let cs = existing.start;
        while (cs > 0 && (astText[cs - 1] === ' ' || astText[cs - 1] === '\t')) cs--;
        astText = astText.slice(0, cs) + block + astText.slice(existing.end);
      } else {
        astText = appendSectionBlock(astText, block);
      }
    }
  }

  // 5. Emit (:assessment ...) & (:interactive (:checkpoints ...)) when authored
  if (checkpoints.length > 0) {
    const passMark = Math.max(40, Math.min(100, Math.round(spec.assessment?.passMark ?? 80)));
    const summary = spec.assessment?.summary !== false;
    const requireAll = Boolean(spec.assessment?.requireAll);
    const assessBlock =
      `  (:assessment :pass-mark ${passMark} :summary ${summary ? 'true' : 'false'}` +
      `${requireAll ? ' :require-all true' : ''})`;
    astText = appendSectionBlock(astText, assessBlock);

    const cpLines = checkpoints.map((cp, idx) => {
      const tVal = Number.isFinite(cp.t)
        ? Math.max(0.08, Math.min(0.95, Number(cp.t)))
        : Math.round(((idx + 1) / (checkpoints.length + 1)) * 100) / 100;
      const rw = Number.isFinite(cp.rewindTo)
        ? Math.max(0, Math.min(0.9, Number(cp.rewindTo)))
        : Math.max(0, Math.round((tVal - 0.25) * 100) / 100);
      const opts = (cp.options || ['Option A', 'Option B', 'Option C']).slice(0, 4);
      const ans = Math.max(0, Math.min(opts.length - 1, Math.round(cp.answer || 0)));
      const optStr = opts.map((o) => `"${escAst(o || 'Choice')}"`).join(' ');
      return (
        `      (:checkpoint :t ${tVal.toFixed(2)} :title "${escAst(cp.title || `Check ${idx + 1}`)}"` +
        ` :topic "${escAst(cp.topic || cp.title || `Topic ${idx + 1}`)}"` +
        ` :prompt "${escAst(cp.prompt)}"` +
        ` :options (${optStr})` +
        ` :answer ${ans}` +
        ` :rewind-to ${rw.toFixed(2)}` +
        ` :explanation "${escAst(cp.explanation || 'Review the key concept on stage.')}")`
      );
    });

    const interactiveBlock = `  (:interactive\n    (:checkpoints\n${cpLines.join('\n')}))`;
    astText = appendSectionBlock(astText, interactiveBlock);
  }

  // 6. Emit Visual Stage interactions + Cross-cartridge links + optional audio cues
  const extraGestures: string[] = [];
  for (const inter of interactions) {
    const line = serializeStudioInteraction(inter, audioTheme);
    if (line) extraGestures.push(line);
  }

  const { svg: linksSvg, gestureLines: linkGestures } = buildCrossLinksSvg(links);
  if (linksSvg && svgText.includes('</svg>')) {
    svgText = svgText.replace('</svg>', `${linksSvg}\n</svg>`);
    for (const lg of linkGestures) {
      extraGestures.push(
        audioPreset.clickPatch
          ? lg.replace('(:action "load-cartridge"', `(:seq (:tone "${escAst(audioPreset.clickPatch)}") (:action "load-cartridge"`).replace(/\)\)$/, ')))')
          : lg
      );
    }
  }

  // Optional audio theme key cue ('a' replays audio theme chime / success cue)
  if (audioTheme !== 'silent' && audioPreset.successPatch && (checkpoints.length > 0 || interactions.length > 0 || spec.audio?.theme)) {
    extraGestures.push(
      `(:key :code "m" :tone "${escAst(audioPreset.successPatch)}")`
    );
  }

  if (extraGestures.length > 0) {
    astText = appendGestureItems(astText, extraGestures);
  }

  // 7. Enrich stats readout cleanly
  const tags: string[] = [`Lumina v${STUDIO_ENGINE_VERSION}`];
  if (checkpoints.length > 0) tags.push(`${checkpoints.length} checkpoint${checkpoints.length === 1 ? '' : 's'}`);
  if (motions.length > 0) tags.push(`${motions.length} motion${motions.length === 1 ? '' : 's'}`);
  if (interactions.length > 0) tags.push(`${interactions.length} click action${interactions.length === 1 ? '' : 's'}`);
  if (links.length > 0) tags.push(`${links.length} link${links.length === 1 ? '' : 's'}`);

  return {
    ...compiled,
    astText,
    svgText,
    stats: `${compiled.stats} • ${tags.join(' • ')}`,
  };
}

/**
 * 100% offline deterministic checkpoint generator.
 * Drafts 2–3 remediation checkpoints directly from the current Studio spec
 * so teachers get a running start without needing external AI.
 */
export function autoGenerateCheckpointsFromSpec(
  spec: AnySkillCartridgeSpec
): StudioCheckpointSpec[] {
  const out: StudioCheckpointSpec[] = [];

  if (spec.kind === 'slide-deck') {
    const slides = spec.slides.slice(0, 3);
    slides.forEach((sl, idx) => {
      const keyPoint = sl.bullets[0] || sl.callout || sl.subtitle || sl.heading;
      const otherHeadings = spec.slides
        .filter((_, j) => j !== idx)
        .map((s) => s.bullets[0] || s.heading);
      out.push({
        title: `Slide ${idx + 1} Check`,
        topic: sl.heading.slice(0, 28) || `Slide ${idx + 1}`,
        t: Number(((idx + 1) / (slides.length + 1)).toFixed(2)),
        rewindTo: Number((idx / Math.max(1, spec.slides.length)).toFixed(2)),
        prompt: `Which statement best matches "${sl.heading}"?`,
        options: [
          keyPoint.slice(0, 72),
          (otherHeadings[0] || 'Skip this step and move straight to the end').slice(0, 72),
          (otherHeadings[1] || 'None of the key points apply here').slice(0, 72),
        ],
        answer: 0,
        explanation: sl.callout || sl.notes || `${sl.heading}: ${keyPoint}`,
      });
    });
  } else if (spec.kind === 'hotspot-diagram') {
    const pins = spec.pins.slice(0, 3);
    pins.forEach((pin, idx) => {
      const distractors = spec.pins.filter((_, j) => j !== idx).map((p) => p.label);
      out.push({
        title: `Pin ${idx + 1} Recall`,
        topic: pin.label.slice(0, 28),
        t: Number(((idx + 1) / (pins.length + 1)).toFixed(2)),
        rewindTo: 0.05,
        prompt: `Which diagram part matches: "${pin.detail.slice(0, 78)}"?`,
        options: [
          pin.label,
          distractors[0] || 'Outer Frame',
          distractors[1] || 'Background Guide',
        ],
        answer: 0,
        explanation: `${pin.label}: ${pin.detail}`,
      });
    });
  } else if (spec.kind === 'scenario-quiz') {
    spec.questions.slice(0, 3).forEach((q, idx) => {
      const opts = q.options.slice(0, 3);
      while (opts.length < 3) {
        opts.push({ label: 'Wait for instructions', correct: false, feedback: 'Review the policy.' });
      }
      const correctIdx = Math.max(0, opts.findIndex((o) => o.correct)) as 0 | 1 | 2;
      out.push({
        title: `Decision Check ${idx + 1}`,
        topic: `Scenario ${idx + 1}`,
        t: Number(((idx + 1) / (Math.min(3, spec.questions.length) + 1)).toFixed(2)),
        rewindTo: 0.05,
        prompt: q.situation.slice(0, 96),
        options: [opts[0].label, opts[1].label, opts[2].label],
        answer: correctIdx,
        explanation: opts[correctIdx]?.feedback || 'Review the recommended safe response.',
      });
    });
  } else if (spec.kind === 'storybook') {
    const pages = spec.pages.slice(0, 2);
    pages.forEach((pg, idx) => {
      out.push({
        title: `Reading Check ${idx + 1}`,
        topic: pg.heading || `Page ${idx + 1}`,
        t: Number(((idx + 1) / (pages.length + 1)).toFixed(2)),
        rewindTo: Number((idx / Math.max(1, spec.pages.length)).toFixed(2)),
        prompt: `What happens in "${pg.heading || `Page ${idx + 1}`}"?`,
        options: [
          pg.text.slice(0, 74),
          'The characters fall asleep before starting',
          'Nothing happens on this page',
        ],
        answer: 0,
        explanation: `Re-read the page aloud: "${pg.text}"`,
      });
    });
  } else if (spec.kind === 'interactive-map') {
    const regions = spec.regions.filter((r) => !r.excluded).slice(0, 3);
    regions.forEach((r, idx) => {
      const others = regions.filter((_, j) => j !== idx);
      out.push({
        title: `Atlas Check ${idx + 1}`,
        topic: r.name.slice(0, 28),
        t: Number(((idx + 1) / (regions.length + 1)).toFixed(2)),
        rewindTo: 0.05,
        prompt: r.capital
          ? `What is the ${spec.capitalLabel || 'Capital'} of ${r.name}?`
          : `Which region matches: "${(r.fact || r.group || r.name).slice(0, 72)}"?`,
        options: r.capital
          ? [r.capital, others[0]?.capital || 'Unknown', others[1]?.capital || 'None listed']
          : [r.name, others[0]?.name || 'Other Region', others[1]?.name || 'Unmarked Area'],
        answer: 0,
        explanation: r.fact || `${r.name}${r.capital ? ` — ${r.capital}` : ''}.`,
      });
    });
  } else if (spec.kind === 'crossword') {
    const words = spec.words.slice(0, 3);
    words.forEach((w, idx) => {
      const others = spec.words.filter((_, j) => j !== idx).map((x) => x.word);
      out.push({
        title: `Vocab Check ${idx + 1}`,
        topic: w.word.toUpperCase(),
        t: Number(((idx + 1) / (words.length + 1)).toFixed(2)),
        rewindTo: 0.05,
        prompt: `Which term fits the clue: "${w.clue}"?`,
        options: [w.word.toUpperCase(), (others[0] || 'SYNONYM').toUpperCase(), (others[1] || 'EXAMPLE').toUpperCase()],
        answer: 0,
        explanation: `${w.word.toUpperCase()} — ${w.clue}`,
      });
    });
  } else if (spec.kind === 'basic-lab') {
    const dialectLabel = spec.dialect === 'classic-basic' ? 'Classic BASIC' : 'BBC BASIC II';
    const lineCount = (spec.basicSource || '')
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter(Boolean).length;
    out.push({
      title: 'Computing Check 1',
      topic: dialectLabel,
      t: 0.45,
      rewindTo: 0.05,
      prompt: `Which BASIC dialect is configured for "${spec.title}"?`,
      options: [
        dialectLabel,
        spec.dialect === 'classic-basic' ? 'BBC BASIC II' : 'Classic BASIC',
        'Assembly Machine Code Only',
      ],
      answer: 0,
      explanation: `This cartridge runs on Lumina's clean-room ${dialectLabel} runtime (${lineCount} program lines).`,
    });
  } else {
    // drag-bucket / drag-order
    const items = spec.items.slice(0, 3);
    items.forEach((it, idx) => {
      const zone = spec.zones.find((z) => z.accept === it.group);
      const otherZones = spec.zones.filter((z) => z.accept !== it.group).map((z) => z.label);
      out.push({
        title: `Match Check ${idx + 1}`,
        topic: it.label.slice(0, 28),
        t: Number(((idx + 1) / (items.length + 1)).toFixed(2)),
        rewindTo: 0.05,
        prompt: `Where does "${it.label}" belong?`,
        options: [
          zone?.label || it.group,
          otherZones[0] || 'Unrelated Category',
          otherZones[1] || 'Outside the Sequence',
        ],
        answer: 0,
        explanation: it.hint || `"${it.label}" belongs to ${zone?.label || it.group}.`,
      });
    });
  }

  return out;
}
