/**
 * src/components/bsl/bslViewportAccessibility.ts
 *
 * Pure, zero-dependency optical contrast presets and smooth Focus Zoom camera
 * framing for the In-Vision BSL / Makaton / ASL Vector Interpreter.
 *
 * Strictly decoupled from Lumina Player / SWF runtimes ("separate but equal"
 * architecture) while mirroring the same pure-SVG feColorMatrix clarity math.
 */

export type BslContrastMode = 'none' | 'high-contrast' | 'hand-glow' | 'deuteranopia' | 'invert';

export type BslFocusMode = 'full' | 'face' | 'hands';

export interface BslContrastPreset {
  id: BslContrastMode;
  label: string;
  shortLabel: string;
  description: string;
  /** Pure-SVG <filter> URL applied to #bsl-viewport-stage (empty = none). */
  stageFilter: string;
  /** Pure-SVG <filter> URL applied to #bsl-layer-base-hand & #bsl-layer-dominant-hand. */
  handFilter: string;
  /** Torso/body opacity (dimmed slightly in hand-glow mode for DeafBlind hand separation). */
  bodyOpacity: string;
}

export interface BslFocusPreset {
  id: BslFocusMode;
  label: string;
  shortLabel: string;
  zoom: number;
  cx: number;
  cy: number;
}

export interface BslViewportCameraState {
  zoom: number;
  cx: number;
  cy: number;
}

/** Canonical center of #bsl-avatar-svg viewBox="0 -8 240 248". */
export const BSL_STAGE_CENTER_X = 120;
export const BSL_STAGE_CENTER_Y = 116;

export const BSL_CONTRAST_ORDER: readonly BslContrastMode[] = [
  'none',
  'high-contrast',
  'hand-glow',
  'deuteranopia',
  'invert',
];

export const BSL_CONTRAST_PRESETS: Readonly<Record<BslContrastMode, BslContrastPreset>> = {
  none: {
    id: 'none',
    label: 'Standard',
    shortLabel: 'Std',
    description: 'Standard stage lighting and skin shading',
    stageFilter: '',
    handFilter: 'url(#bsl-hand-depth-shadow)',
    bodyOpacity: '1',
  },
  'high-contrast': {
    id: 'high-contrast',
    label: 'High Contrast',
    shortLabel: 'Hi-Con',
    description: 'High-contrast luminance boost for low-vision clarity',
    stageFilter: 'url(#bsl-fx-high-contrast)',
    handFilter: 'url(#bsl-hand-depth-shadow)',
    bodyOpacity: '1',
  },
  'hand-glow': {
    id: 'hand-glow',
    label: 'Hand Glow',
    shortLabel: 'Hands+',
    description: 'Crisp hand edge halo with dimmed torso for DeafBlind / Usher clarity',
    stageFilter: '',
    handFilter: 'url(#bsl-fx-hand-glow)',
    bodyOpacity: '0.46',
  },
  deuteranopia: {
    id: 'deuteranopia',
    label: 'Colour-Blind Safe',
    shortLabel: 'CB-Safe',
    description: 'Daltonized red-green colour-blind safe palette',
    stageFilter: 'url(#bsl-fx-deuteranopia)',
    handFilter: 'url(#bsl-hand-depth-shadow)',
    bodyOpacity: '1',
  },
  invert: {
    id: 'invert',
    label: 'Invert / X-Ray',
    shortLabel: 'Invert',
    description: 'Inverted high-visibility light-stage contrast',
    stageFilter: 'url(#bsl-fx-invert)',
    handFilter: 'url(#bsl-hand-depth-shadow)',
    bodyOpacity: '1',
  },
};

export const BSL_FOCUS_ORDER: readonly BslFocusMode[] = ['full', 'face', 'hands'];

export const BSL_FOCUS_PRESETS: Readonly<Record<BslFocusMode, BslFocusPreset>> = {
  full: {
    id: 'full',
    label: 'Full Signing Space',
    shortLabel: 'Full',
    zoom: 1,
    cx: BSL_STAGE_CENTER_X,
    cy: BSL_STAGE_CENTER_Y,
  },
  face: {
    id: 'face',
    label: 'Face / NMF Close-Up',
    shortLabel: 'Face',
    zoom: 1.9,
    cx: BSL_STAGE_CENTER_X,
    cy: 52,
  },
  hands: {
    id: 'hands',
    label: 'Hands / Fingerspelling Focus',
    shortLabel: 'Hands',
    zoom: 1.55,
    cx: BSL_STAGE_CENTER_X,
    cy: 152,
  },
};

export function isValidBslContrastMode(value: unknown): value is BslContrastMode {
  return typeof value === 'string' && value in BSL_CONTRAST_PRESETS;
}

export function isValidBslFocusMode(value: unknown): value is BslFocusMode {
  return typeof value === 'string' && value in BSL_FOCUS_PRESETS;
}

export function getNextBslContrastMode(current: BslContrastMode): BslContrastMode {
  const idx = BSL_CONTRAST_ORDER.indexOf(current);
  return BSL_CONTRAST_ORDER[(idx + 1) % BSL_CONTRAST_ORDER.length];
}

export function getNextBslFocusMode(current: BslFocusMode): BslFocusMode {
  const idx = BSL_FOCUS_ORDER.indexOf(current);
  return BSL_FOCUS_ORDER[(idx + 1) % BSL_FOCUS_ORDER.length];
}

/**
 * Frame-rate-independent smooth exponential interpolation toward the active
 * focus preset. Mutates `current` in place (zero per-frame heap allocation)
 * and returns `true` when the camera values changed.
 */
export function stepBslViewportCamera(
  current: BslViewportCameraState,
  targetMode: BslFocusMode,
  dtMs: number
): boolean {
  const preset = BSL_FOCUS_PRESETS[targetMode] || BSL_FOCUS_PRESETS.full;
  const dz = preset.zoom - current.zoom;
  const dx = preset.cx - current.cx;
  const dy = preset.cy - current.cy;

  if (Math.abs(dz) < 0.002 && Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) {
    const snapped =
      current.zoom !== preset.zoom || current.cx !== preset.cx || current.cy !== preset.cy;
    current.zoom = preset.zoom;
    current.cx = preset.cx;
    current.cy = preset.cy;
    return snapped;
  }

  const clampedDt = Math.max(4, Math.min(64, dtMs));
  const alpha = 1 - Math.exp(-clampedDt * 0.014);
  current.zoom += dz * alpha;
  current.cx += dx * alpha;
  current.cy += dy * alpha;
  return true;
}

/**
 * Formats the single affine SVG transform for `<g id="bsl-viewport-stage">`.
 * Returns an empty string at resting `full` framing so the DOM attribute can be
 * omitted cleanly with zero overhead.
 */
export function buildBslViewportTransform(cam: BslViewportCameraState): string {
  if (
    Math.abs(cam.zoom - 1) < 0.001 &&
    Math.abs(cam.cx - BSL_STAGE_CENTER_X) < 0.05 &&
    Math.abs(cam.cy - BSL_STAGE_CENTER_Y) < 0.05
  ) {
    return '';
  }
  const z = cam.zoom.toFixed(3);
  const nx = (-cam.cx).toFixed(2);
  const ny = (-cam.cy).toFixed(2);
  return `translate(${BSL_STAGE_CENTER_X} ${BSL_STAGE_CENTER_Y}) scale(${z}) translate(${nx} ${ny})`;
}

/**
 * GPU-composited CSS transform counterpart for `<g id="bsl-viewport-stage">`
 * (paired with `transform-box: view-box; transform-origin: 0px 0px`).
 */
export function buildBslViewportCssTransform(cam: BslViewportCameraState): string {
  if (
    Math.abs(cam.zoom - 1) < 0.001 &&
    Math.abs(cam.cx - BSL_STAGE_CENTER_X) < 0.05 &&
    Math.abs(cam.cy - BSL_STAGE_CENTER_Y) < 0.05
  ) {
    return '';
  }
  const z = cam.zoom.toFixed(3);
  const nx = (-cam.cx).toFixed(2);
  const ny = (-cam.cy).toFixed(2);
  return `translate3d(${BSL_STAGE_CENTER_X}px,${BSL_STAGE_CENTER_Y}px,0px) scale(${z}) translate3d(${nx}px,${ny}px,0px)`;
}
