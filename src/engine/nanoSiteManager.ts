// src/engine/nanoSiteManager.ts
/**
 * St Joseph's Curriculum Portal — Gemini Nano & WebMCP Site Control Plane
 *
 * Unifies site routing, catalog discovery, shared render-boundary telemetry
 * (`static/player/ast-render-boundary.js`), and the `448 KiB` Everyman WASM Kernel
 * behind a compact (< 2.5 KB) JSON manifest and typed action dispatcher so on-device
 * Gemini Nano (`window.LanguageModel` + WebMCP) can inspect and steer the whole site
 * without scraping HTML/DOM trees.
 */

import { getSharedRenderBoundary, type RenderMode } from './sharedRenderBoundary';
import type { EverymanBios } from './everymanBios';
import { getAllCartridges } from '../services/cartridgeStore';
import { getSiteConfig } from '../services/siteConfigStore';
import { setBslEnabled, getBslEnabled } from '../surfaces/bsl/store/bslGlobalStore';
import { setSoundEnabled, isSoundEnabled } from '../services/soundHaptics';
import { getBaseUrl } from '../utils/url';
import {
  validateStudentInput,
  sanitizeAiOutput,
  CHILD_SAFEGUARDING_SYSTEM_PROMPT,
} from '../services/childSafetyFilter';
import { hasUserGrantedAiConsent } from './nanoAvailability';
import { compileTupleMatcher, freezePattern, type PatternNode } from '../utils/safePatternKernel';

export type SiteRouteNavigator = (path: string) => void | Promise<void>;

export type NanoSiteAction =
  | 'read_manifest'
  | 'navigate'
  | 'load_cartridge'
  | 'set_render_mode'
  | 'dispatch_tuple'
  | 'set_var'
  | 'highlight_target'
  | 'toggle_bsl'
  | 'toggle_sound'
  | 'open_tutor'
  | 'set_gesture_policy';

export type HostGesturePolicyPreset = 'standard' | 'exam' | 'kiosk' | 'motor-assist' | 'readonly';

export interface HostGesturePolicy {
  preset: HostGesturePolicyPreset;
  lockedControls: string[];
  allowSiteDirectives: boolean;
  allowedDirectiveActions: string[] | null;
  readOnly: boolean;
  motorAssist: boolean;
  dragThresholdOverride: number | null;
  touchPadBoost: number;
  maxActionsPerSec: number;
}

export const HOST_GESTURE_POLICY_PRESETS: Readonly<Record<HostGesturePolicyPreset, Readonly<HostGesturePolicy>>> = Object.freeze({
  standard: Object.freeze({
    preset: 'standard',
    lockedControls: [],
    allowSiteDirectives: true,
    allowedDirectiveActions: null,
    readOnly: false,
    motorAssist: false,
    dragThresholdOverride: null,
    touchPadBoost: 0,
    maxActionsPerSec: 0,
  }),
  exam: Object.freeze({
    preset: 'exam',
    lockedControls: ['xray', 'whiteboard', 'param-hud'],
    allowSiteDirectives: false,
    allowedDirectiveActions: null,
    readOnly: false,
    motorAssist: false,
    dragThresholdOverride: null,
    touchPadBoost: 0,
    maxActionsPerSec: 30,
  }),
  kiosk: Object.freeze({
    preset: 'kiosk',
    lockedControls: ['whiteboard', 'param-hud'],
    allowSiteDirectives: false,
    allowedDirectiveActions: null,
    readOnly: false,
    motorAssist: false,
    dragThresholdOverride: null,
    touchPadBoost: 0,
    maxActionsPerSec: 25,
  }),
  'motor-assist': Object.freeze({
    preset: 'motor-assist',
    lockedControls: [],
    allowSiteDirectives: true,
    allowedDirectiveActions: null,
    readOnly: false,
    motorAssist: true,
    dragThresholdOverride: 16,
    touchPadBoost: 10,
    maxActionsPerSec: 0,
  }),
  readonly: Object.freeze({
    preset: 'readonly',
    lockedControls: ['scrub', 'whiteboard', 'quiz-keys', 'param-hud'],
    allowSiteDirectives: false,
    allowedDirectiveActions: null,
    readOnly: true,
    motorAssist: false,
    dragThresholdOverride: null,
    touchPadBoost: 0,
    maxActionsPerSec: 15,
  }),
});

const KNOWN_GESTURE_CONTROL_FLAGS: ReadonlySet<string> = new Set([
  'arrow-step',
  'num-jump',
  'scrub',
  'space-play',
  'quiz-keys',
  'whiteboard',
  'xray',
  'audio',
  'param-hud',
  'player-keys',
]);

/** Strict allowlist of host site actions that an AST cartridge may request via SITE_DIRECTIVE.
 *  Note: 'set_gesture_policy' is intentionally EXCLUDED so cartridges can never weaken host policy. */
export const CARTRIDGE_ALLOWED_SITE_ACTIONS: ReadonlySet<NanoSiteAction> = new Set<NanoSiteAction>([
  'navigate',
  'load_cartridge',
  'toggle_bsl',
  'toggle_sound',
  'open_tutor',
  'set_render_mode',
  'highlight_target',
]);

export interface NanoSiteDirective {
  action: NanoSiteAction;
  route?: string;
  presetId?: string;
  autoplay?: boolean;
  surfaceId?: string;
  mode?: RenderMode;
  slotId?: number;
  op?: number;
  arg1?: number;
  arg2?: number;
  name?: string;
  value?: number;
  selector?: string;
  enabled?: boolean;
  prompt?: string;
  policyPreset?: HostGesturePolicyPreset;
  policy?: Partial<HostGesturePolicy>;
}

export interface NanoSiteManifest {
  schemaVersion: 'stj-nano-site/1.0';
  site: {
    name: string;
    version: string;
    currentRoute: string;
    routes: string[];
  };
  gesturePolicy: {
    preset: HostGesturePolicyPreset;
    readOnly: boolean;
    motorAssist: boolean;
    allowSiteDirectives: boolean;
    lockedControls: string[];
  };
  renderBoundary: ReturnType<ReturnType<typeof getSharedRenderBoundary>['getSnapshot']>;
  wasmKernel: {
    active: boolean;
    surfaceId: string | null;
    stateHex: string;
    t: number;
    isPlaying: boolean;
    varCount: number;
    displayListCount: number;
    manifestSlice: Array<{
      s: number;
      st: string;
      k: string;
      tag: string;
      val: number;
    }>;
  } | null;
  catalog: {
    total: number;
    builtinCount: number;
    importedCount: number;
    activePreset: string | null;
    activeCartridge: {
      id: string;
      title: string;
      stage: string;
      type: string;
      source: 'builtin' | 'imported' | 'user';
      isImported: boolean;
      runtimeKind: 'native' | 'epub-book' | 'bbc-basic' | 'classic-basic' | 'bbc-6502' | 'pico8' | 'swf';
    } | null;
    byoRomsInstalled: string[];
    featuredIds: string[];
    importedIds: string[];
    indexCsv: string;
  };
}

export interface PlayerBridgeAdapter {
  loadPreset: (presetId: string, autoplay?: boolean) => void;
  setVar?: (name: string, value: number) => void;
  highlight?: (selector: string) => void;
  openTutor?: (prompt?: string) => void;
  getActivePreset?: () => string;
  setGesturePolicy?: (policy: HostGesturePolicy) => void;
  execActionTuple?: (tuple: string) => void | Promise<{ ok: boolean; executedActions?: string[] }>;
}

const VALID_ROUTES = [
  '/',
  '/player',
  '/media-player',
  '/catholic-life',
  '/practice-lab',
  '/learning-zone',
  '/revision',
  '/studio',
  '/curriculum-studio',
  '/phonics',
  '/languages',
  '/bsl',
  '/shakespeare',
  '/overseas-curriculums',
  '/teacher-beacon',
  '/news',
  '/licensing',
  '/privacy',
  '/child-safety',
  '/profile',
  '/settings',
];

const ALL_VALID_SITE_ACTIONS: ReadonlySet<NanoSiteAction> = new Set<NanoSiteAction>([
  'read_manifest',
  'navigate',
  'load_cartridge',
  'set_render_mode',
  'dispatch_tuple',
  'set_var',
  'highlight_target',
  'toggle_bsl',
  'toggle_sound',
  'open_tutor',
  'set_gesture_policy',
]);

const VALID_ROUTE_SET: ReadonlySet<string> = new Set(VALID_ROUTES);

const IDENT_CHARS: PatternNode = freezePattern(['set', 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-']);
const ALPHA_UNDER: PatternNode = freezePattern(['set', 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_']);
const ALNUM: PatternNode = freezePattern(['set', 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789']);

const SAFE_PRESET_ID_MATCHER = compileTupleMatcher(
  'site:presetId',
  freezePattern([
    'seq',
    [['anchor', 'start'], ALNUM, ['rep', IDENT_CHARS, 0, 32], ['rep', IDENT_CHARS, 0, 31], ['anchor', 'end']],
  ]),
  ''
);

const SAFE_VAR_NAME_MATCHER = compileTupleMatcher(
  'site:varName',
  freezePattern([
    'seq',
    [['anchor', 'start'], ALPHA_UNDER, ['rep', IDENT_CHARS, 0, 32], ['rep', IDENT_CHARS, 0, 31], ['anchor', 'end']],
  ]),
  ''
);

const SAFE_SELECTOR_MATCHER = compileTupleMatcher(
  'site:selector',
  freezePattern([
    'seq',
    [['anchor', 'start'], ['lit', '#'], ALPHA_UNDER, ['rep', IDENT_CHARS, 0, 32], ['rep', IDENT_CHARS, 0, 31], ['anchor', 'end']],
  ]),
  ''
);

const SAFE_SURFACE_ID_MATCHER = compileTupleMatcher(
  'site:surfaceId',
  freezePattern([
    'seq',
    [['anchor', 'start'], IDENT_CHARS, ['rep', IDENT_CHARS, 0, 32], ['rep', IDENT_CHARS, 0, 31], ['anchor', 'end']],
  ]),
  ''
);

const ALLOWED_TUPLE_OPS: ReadonlySet<number> = new Set([1, 2, 3, 4, 5, 6, 7]);
const MAX_SAFE_NUMERIC_ARG = 1_000_000;
const MAX_SLOT_ID = 1023;
const MAX_GOAL_CHARS = 400;

export type DirectiveValidationResult =
  | { ok: true; directive: NanoSiteDirective }
  | { ok: false; reason: string; blockedBySafety?: boolean; category?: string; safeMessage?: string };

/**
 * Deterministic structural validator for all Ask Nano / WebMCP / cartridge site directives.
 * Enforces explicit allowlists and finite bounds before any state mutation occurs.
 */
export function validateSiteDirective(raw: unknown): DirectiveValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, reason: 'Directive must be a plain object' };
  }
  const d = raw as Record<string, unknown>;
  const action = typeof d.action === 'string' ? d.action.trim() : '';
  if (!action || !ALL_VALID_SITE_ACTIONS.has(action as NanoSiteAction)) {
    return { ok: false, reason: `Unsupported action: ${action || '(empty)'}` };
  }

  let surfaceId: string | undefined;
  if (d.surfaceId !== undefined && d.surfaceId !== null && d.surfaceId !== '') {
    if (typeof d.surfaceId !== 'string' || !SAFE_SURFACE_ID_MATCHER(d.surfaceId.trim())) {
      return { ok: false, reason: 'Invalid surfaceId' };
    }
    surfaceId = d.surfaceId.trim();
  }

  switch (action as NanoSiteAction) {
    case 'read_manifest':
      return { ok: true, directive: { action: 'read_manifest', surfaceId } };

    case 'navigate': {
      const route = typeof d.route === 'string' ? d.route.trim() : '';
      if (!route || !VALID_ROUTE_SET.has(route)) {
        return { ok: false, reason: `Route not in hypervisor allowlist: ${route || '(empty)'}` };
      }
      return { ok: true, directive: { action: 'navigate', route, surfaceId } };
    }

    case 'load_cartridge': {
      const presetId = typeof d.presetId === 'string' ? d.presetId.trim() : '';
      if (!presetId || !SAFE_PRESET_ID_MATCHER(presetId)) {
        return { ok: false, reason: 'Invalid or missing presetId' };
      }
      return {
        ok: true,
        directive: {
          action: 'load_cartridge',
          presetId,
          autoplay: typeof d.autoplay === 'boolean' ? d.autoplay : undefined,
          surfaceId,
        },
      };
    }

    case 'set_render_mode': {
      if (d.mode !== 'svg' && d.mode !== 'canvas' && d.mode !== 'hybrid') {
        return { ok: false, reason: `Invalid render mode: ${String(d.mode)}` };
      }
      return { ok: true, directive: { action: 'set_render_mode', mode: d.mode, surfaceId } };
    }

    case 'dispatch_tuple': {
      const slotId = d.slotId === undefined ? 0 : Number(d.slotId);
      const op = d.op === undefined ? 6 : Number(d.op);
      const arg1 = d.arg1 === undefined ? 0 : Number(d.arg1);
      const arg2 = d.arg2 === undefined ? 0 : Number(d.arg2);
      if (!Number.isInteger(slotId) || slotId < 0 || slotId > MAX_SLOT_ID) {
        return { ok: false, reason: `slotId out of bounds [0..${MAX_SLOT_ID}]` };
      }
      if (!Number.isInteger(op) || !ALLOWED_TUPLE_OPS.has(op)) {
        return { ok: false, reason: `Opcode ${String(op)} not in WASM allowlist (1..7)` };
      }
      if (
        !Number.isFinite(arg1) ||
        !Number.isFinite(arg2) ||
        Math.abs(arg1) > MAX_SAFE_NUMERIC_ARG ||
        Math.abs(arg2) > MAX_SAFE_NUMERIC_ARG
      ) {
        return { ok: false, reason: 'Tuple numeric arguments must be finite and within safe bounds' };
      }
      let safeName: string | undefined;
      if (typeof d.name === 'string' && d.name.trim()) {
        const trimmedName = d.name.trim();
        if (!SAFE_VAR_NAME_MATCHER(trimmedName)) {
          return { ok: false, reason: 'Invalid variable name for dispatch_tuple' };
        }
        safeName = trimmedName;
      }
      return {
        ok: true,
        directive: { action: 'dispatch_tuple', slotId, op, arg1, arg2, name: safeName, surfaceId },
      };
    }

    case 'set_var': {
      const name = typeof d.name === 'string' ? d.name.trim() : '';
      const value = Number(d.value);
      if (!name || !SAFE_VAR_NAME_MATCHER(name)) {
        return { ok: false, reason: 'Invalid variable name' };
      }
      if (!Number.isFinite(value) || Math.abs(value) > MAX_SAFE_NUMERIC_ARG) {
        return { ok: false, reason: 'Variable value must be a finite number within safe bounds' };
      }
      return { ok: true, directive: { action: 'set_var', name, value, surfaceId } };
    }

    case 'highlight_target': {
      const selector = typeof d.selector === 'string' ? d.selector.trim() : '';
      if (!selector || !SAFE_SELECTOR_MATCHER(selector)) {
        return { ok: false, reason: `Unsafe selector rejected: ${selector || '(empty)'}` };
      }
      return { ok: true, directive: { action: 'highlight_target', selector, surfaceId } };
    }

    case 'toggle_bsl':
      return {
        ok: true,
        directive: {
          action: 'toggle_bsl',
          enabled: typeof d.enabled === 'boolean' ? d.enabled : undefined,
          surfaceId,
        },
      };

    case 'toggle_sound':
      return {
        ok: true,
        directive: {
          action: 'toggle_sound',
          enabled: typeof d.enabled === 'boolean' ? d.enabled : undefined,
          surfaceId,
        },
      };

    case 'open_tutor': {
      let safePrompt: string | undefined;
      if (typeof d.prompt === 'string' && d.prompt.trim().length > 0) {
        const rawPrompt = d.prompt.trim().slice(0, MAX_GOAL_CHARS);
        const safety = validateStudentInput(rawPrompt);
        if (!safety.isSafe) {
          return {
            ok: false,
            reason: safety.reason || 'Tutor prompt blocked by child safety policy',
            blockedBySafety: true,
            category: safety.category,
            safeMessage: safety.safeReplacementText,
          };
        }
        safePrompt = sanitizeAiOutput(rawPrompt, 'your lesson').slice(0, MAX_GOAL_CHARS);
      }
      return { ok: true, directive: { action: 'open_tutor', prompt: safePrompt, surfaceId } };
    }

    case 'set_gesture_policy': {
      const rawPreset = typeof d.policyPreset === 'string'
        ? d.policyPreset.trim().toLowerCase()
        : (typeof d.preset === 'string' ? d.preset.trim().toLowerCase() : (d.policy && typeof d.policy === 'object' && typeof (d.policy as any).preset === 'string' ? String((d.policy as any).preset).trim().toLowerCase() : ''));
      if (rawPreset && !(rawPreset in HOST_GESTURE_POLICY_PRESETS)) {
        return { ok: false, reason: `Unknown gesture policy preset: ${rawPreset}` };
      }
      const rawPol = (d.policy && typeof d.policy === 'object' && !Array.isArray(d.policy))
        ? (d.policy as Record<string, unknown>)
        : {};
      const merged = normalizeHostGesturePolicy({
        ...rawPol,
        ...(rawPreset ? { preset: rawPreset as HostGesturePolicyPreset } : {}),
      });
      return {
        ok: true,
        directive: {
          action: 'set_gesture_policy',
          policyPreset: merged.preset,
          policy: merged,
          surfaceId,
        },
      };
    }
  }
}

const DIRECTIVE_JSON_SCHEMA = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: [
        'read_manifest',
        'navigate',
        'load_cartridge',
        'set_render_mode',
        'dispatch_tuple',
        'set_var',
        'highlight_target',
        'toggle_bsl',
        'toggle_sound',
        'open_tutor',
        'set_gesture_policy',
      ],
    },
    route: { type: 'string' },
    presetId: { type: 'string' },
    mode: { type: 'string', enum: ['svg', 'canvas', 'hybrid'] },
    surfaceId: { type: 'string' },
    slotId: { type: 'number' },
    op: { type: 'number' },
    arg1: { type: 'number' },
    arg2: { type: 'number' },
    name: { type: 'string' },
    value: { type: 'number' },
    selector: { type: 'string' },
    enabled: { type: 'boolean' },
    prompt: { type: 'string' },
    policyPreset: { type: 'string', enum: ['standard', 'exam', 'kiosk', 'motor-assist', 'readonly'] },
  },
  required: ['action'],
};

let boundNavigator: SiteRouteNavigator | null = null;
let boundPlayerBridge: PlayerBridgeAdapter | null = null;
let activeNanoAbortController: AbortController | null = null;
const registeredNanoToolNames: string[] = [];

export function normalizeHostGesturePolicy(raw?: Partial<HostGesturePolicy> | HostGesturePolicyPreset | null): HostGesturePolicy {
  const input: Record<string, unknown> =
    typeof raw === 'string'
      ? { preset: raw }
      : (raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {});
  const presetKey =
    typeof input.preset === 'string' && input.preset.trim().toLowerCase() in HOST_GESTURE_POLICY_PRESETS
      ? (input.preset.trim().toLowerCase() as HostGesturePolicyPreset)
      : 'standard';
  const base = HOST_GESTURE_POLICY_PRESETS[presetKey];

  const lockedControls = Array.isArray(input.lockedControls)
    ? Array.from(
        new Set(
          input.lockedControls
            .map((k) => String(k || '').trim().toLowerCase())
            .filter((k) => KNOWN_GESTURE_CONTROL_FLAGS.has(k))
        )
      )
    : [...base.lockedControls];

  let allowedDirectiveActions: string[] | null = base.allowedDirectiveActions ? [...base.allowedDirectiveActions] : null;
  if (input.allowedDirectiveActions === null) {
    allowedDirectiveActions = null;
  } else if (Array.isArray(input.allowedDirectiveActions)) {
    allowedDirectiveActions = Array.from(
      new Set(
        input.allowedDirectiveActions
          .map((a) => String(a || '').trim().replace(/-/g, '_'))
          .filter((a) => CARTRIDGE_ALLOWED_SITE_ACTIONS.has(a as NanoSiteAction))
      )
    );
  }

  let dragThresholdOverride: number | null = base.dragThresholdOverride;
  if (input.dragThresholdOverride === null) {
    dragThresholdOverride = null;
  } else if (typeof input.dragThresholdOverride === 'number' && Number.isFinite(input.dragThresholdOverride)) {
    dragThresholdOverride = Math.max(0, Math.min(24, input.dragThresholdOverride));
  }

  const touchPadBoost =
    typeof input.touchPadBoost === 'number' && Number.isFinite(input.touchPadBoost)
      ? Math.max(0, Math.min(24, input.touchPadBoost))
      : base.touchPadBoost;

  const maxActionsPerSec =
    typeof input.maxActionsPerSec === 'number' && Number.isFinite(input.maxActionsPerSec)
      ? Math.max(0, Math.min(120, Math.floor(input.maxActionsPerSec)))
      : base.maxActionsPerSec;

  return {
    preset: presetKey,
    lockedControls,
    allowSiteDirectives: typeof input.allowSiteDirectives === 'boolean' ? input.allowSiteDirectives : base.allowSiteDirectives,
    allowedDirectiveActions,
    readOnly: typeof input.readOnly === 'boolean' ? input.readOnly : base.readOnly,
    motorAssist: typeof input.motorAssist === 'boolean' ? input.motorAssist : base.motorAssist,
    dragThresholdOverride,
    touchPadBoost,
    maxActionsPerSec,
  };
}

let activeHostGesturePolicy: HostGesturePolicy = normalizeHostGesturePolicy('standard');

export function getHostGesturePolicy(): HostGesturePolicy {
  return {
    ...activeHostGesturePolicy,
    lockedControls: [...activeHostGesturePolicy.lockedControls],
    allowedDirectiveActions: activeHostGesturePolicy.allowedDirectiveActions
      ? [...activeHostGesturePolicy.allowedDirectiveActions]
      : null,
  };
}

export function setHostGesturePolicy(
  policy: Partial<HostGesturePolicy> | HostGesturePolicyPreset | null
): HostGesturePolicy {
  activeHostGesturePolicy = normalizeHostGesturePolicy(policy);
  if (boundPlayerBridge?.setGesturePolicy) {
    try {
      boundPlayerBridge.setGesturePolicy(getHostGesturePolicy());
    } catch (_) {}
  }
  return getHostGesturePolicy();
}

export function applyHostGesturePreset(
  preset: HostGesturePolicyPreset,
  overrides?: Partial<Omit<HostGesturePolicy, 'preset'>>
): HostGesturePolicy {
  return setHostGesturePolicy({
    ...(overrides && typeof overrides === 'object' ? overrides : {}),
    preset,
  });
}

export function bindSiteNavigator(nav: SiteRouteNavigator | null): void {
  boundNavigator = nav;
}

export function bindSitePlayerAdapter(adapter: PlayerBridgeAdapter | null): void {
  boundPlayerBridge = adapter;
  if (adapter?.setGesturePolicy) {
    try {
      adapter.setGesturePolicy(getHostGesturePolicy());
    } catch (_) {}
  }
}

/**
 * Safely binds an embedded player iframe (Home, Practice Arena, Languages Studio,
 * Catholic Life, Latin Chapel) into the Nano site control plane so Nano can inspect
 * `activePreset`, set simulation variables, or spotlight SVG targets on any hub page.
 * Returns an identity-checked unbind callback so departing pages never clobber
 * a newly mounted page's adapter.
 */
export function bindEmbeddedPlayerAdapter(options: {
  getIframe: () => HTMLIFrameElement | null;
  getActivePreset: () => string;
  onLoadPreset?: (presetId: string, autoplay?: boolean) => void;
}): () => void {
  const origin =
    typeof window !== 'undefined' && window.location && window.location.origin !== 'null'
      ? window.location.origin
      : '*';

  const adapter: PlayerBridgeAdapter = {
    getActivePreset: () => options.getActivePreset(),
    loadPreset: (presetId: string, autoplay?: boolean) => {
      if (options.onLoadPreset) {
        options.onLoadPreset(presetId, autoplay);
        return;
      }
      const win = options.getIframe()?.contentWindow;
      if (win) {
        try {
          win.postMessage({ type: 'SET_PRESET', preset: presetId, autoplay: Boolean(autoplay) }, origin);
          return;
        } catch (_) {}
      }
      if (boundNavigator) {
        boundNavigator(`/player?preset=${encodeURIComponent(presetId)}`);
      }
    },
    setVar: (name: string, value: number) => {
      const win = options.getIframe()?.contentWindow;
      if (win) {
        try {
          win.postMessage({ type: 'SET_VAR', name, value }, origin);
        } catch (_) {}
      }
    },
    highlight: (selector: string) => {
      const win = options.getIframe()?.contentWindow;
      if (win) {
        try {
          win.postMessage({ type: 'HIGHLIGHT_TARGET', selector }, origin);
        } catch (_) {}
      }
    },
    setGesturePolicy: (policy: HostGesturePolicy) => {
      const win = options.getIframe()?.contentWindow;
      if (win) {
        try {
          win.postMessage({ type: 'SET_GESTURE_POLICY', policy }, origin);
        } catch (_) {}
      }
    },
    execActionTuple: (tuple: string) => {
      const win = options.getIframe()?.contentWindow;
      if (win) {
        try {
          win.postMessage({ type: 'EXEC_ACTION_TUPLE', tuple }, origin);
        } catch (_) {}
      }
    },
  };

  boundPlayerBridge = adapter;
  if (adapter.setGesturePolicy) {
    try {
      adapter.setGesturePolicy(getHostGesturePolicy());
    } catch (_) {}
  }

  return () => {
    if (boundPlayerBridge === adapter) {
      boundPlayerBridge = null;
    }
  };
}

function getActiveBiosFromBoundary(surfaceId?: string): { surfaceId: string; bios: EverymanBios } | null {
  try {
    const boundary = getSharedRenderBoundary();
    const preferred = boundary.getSurface(surfaceId);
    if (preferred && preferred.bios && (preferred.bios as EverymanBios).ready) {
      return { surfaceId: preferred.id, bios: preferred.bios as EverymanBios };
    }
    const all = boundary.listSurfaces();
    for (const s of all) {
      const full = boundary.getSurface(s.id);
      if (full && full.bios && (full.bios as EverymanBios).ready) {
        return { surfaceId: full.id, bios: full.bios as EverymanBios };
      }
    }
  } catch (_) {}
  return null;
}

function inferCartridgeRuntimeKind(meta: {
  id?: string;
  stage?: string;
  type?: string;
  desc?: string;
}): 'native' | 'epub-book' | 'bbc-basic' | 'classic-basic' | 'bbc-6502' | 'pico8' | 'swf' {
  const hay = `${meta.id || ''} ${meta.stage || ''} ${meta.type || ''} ${meta.desc || ''}`.toLowerCase();
  if (hay.includes('6502') || hay.includes('model b') || hay.includes('bbc-rom')) return 'bbc-6502';
  if (hay.includes('bbc basic') || hay.includes('bbc micro') || hay.includes('acorn') || String(meta.id || '').toLowerCase().startsWith('bbc-')) return 'bbc-basic';
  if (hay.includes('classic basic') || hay.includes('dartmouth') || hay.includes('gw-basic') || hay.includes('.bas')) return 'classic-basic';
  if (hay.includes('pico-8') || hay.includes('pico8') || String(meta.id || '').toLowerCase().startsWith('pico8-')) return 'pico8';
  if (hay.includes('epub') || hay.includes('e-book') || hay.includes('ebook') || String(meta.id || '').toLowerCase().startsWith('epub-')) return 'epub-book';
  if (hay.includes('swf') || hay.includes('flash') || String(meta.id || '').toLowerCase().startsWith('swf-')) return 'swf';
  return 'native';
}

function readInstalledByoRomSlots(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem('lumina_bbc_byo_roms');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return [];
    return Object.keys(parsed)
      .filter((k) => typeof parsed[k] === 'string' && parsed[k].length > 0 && /^[a-z0-9_-]{1,24}$/i.test(k))
      .sort()
      .slice(0, 8);
  } catch {
    return [];
  }
}

/**
 * Emits a strictly bounded (< 2.5 KB) site + shared render-boundary + WASM kernel manifest
 * tailored for Gemini Nano's local context window.
 */
export function getSiteManifest(surfaceId?: string): NanoSiteManifest {
  const boundary = getSharedRenderBoundary();
  const renderSnapshot = boundary.getSnapshot(surfaceId);
  const activeBios = getActiveBiosFromBoundary(surfaceId);

  let wasmKernel: NanoSiteManifest['wasmKernel'] = null;
  if (activeBios) {
    const tel = activeBios.bios.readTelemetry();
    const rows = activeBios.bios.readManifest().slice(0, 8);
    wasmKernel = {
      active: true,
      surfaceId: activeBios.surfaceId,
      stateHex: tel.stateHex,
      t: tel.t,
      isPlaying: tel.isPlaying,
      varCount: tel.varCount,
      displayListCount: tel.displayListCount,
      manifestSlice: rows.map((r) => ({
        s: r.slotId,
        st: r.stageState,
        k: r.kind,
        tag: r.semanticTag,
        val: Number(Number(r.value).toFixed(3)),
      })),
    };
  }

  let catalogTotal = 0;
  let builtinCount = 0;
  let importedCount = 0;
  let featuredIds: string[] = [];
  let importedIds: string[] = [];
  let indexCsv = '';
  const activePreset = boundPlayerBridge?.getActivePreset ? boundPlayerBridge.getActivePreset() || null : null;
  let activeCartridge: NanoSiteManifest['catalog']['activeCartridge'] = null;
  try {
    const all = getAllCartridges();
    catalogTotal = all.length;
    const builtins = all.filter((c) => !c.source || c.source === 'builtin');
    const imported = all.filter((c) => c.source && c.source !== 'builtin');
    builtinCount = builtins.length;
    importedCount = imported.length;
    featuredIds = builtins.slice(0, 5).map((c) => c.id);
    importedIds = imported.slice(0, 12).map((c) => c.id);

    if (activePreset) {
      const match =
        imported.find((c) => c.id === activePreset) ||
        builtins.find((c) => c.id === activePreset) ||
        all.find((c) => c.id === activePreset);
      if (match) {
        const src: 'builtin' | 'imported' | 'user' =
          match.source === 'user' ? 'user' : match.source && match.source !== 'builtin' ? 'imported' : 'builtin';
        activeCartridge = {
          id: match.id,
          title: match.title || match.id,
          stage: match.stage || (src === 'builtin' ? 'CURRICULUM' : 'LOCAL VAULT'),
          type: String(match.type || 'Sim'),
          source: src,
          isImported: src !== 'builtin',
          runtimeKind: inferCartridgeRuntimeKind(match),
        };
      } else {
        activeCartridge = {
          id: activePreset,
          title: activePreset,
          stage: 'LOCAL VAULT',
          type: 'Sim',
          source: 'imported',
          isImported: true,
          runtimeKind: inferCartridgeRuntimeKind({ id: activePreset }),
        };
      }
    }

    // Keep indexCsv cleanly bounded for Gemini Nano's local context window (built-in catalog IDs)
    const MAX_INDEX_CSV_CHARS = 1320;
    const csvParts: string[] = [];
    let csvLen = 0;
    for (const c of builtins) {
      const addLen = (csvParts.length > 0 ? 1 : 0) + c.id.length;
      if (csvLen + addLen > MAX_INDEX_CSV_CHARS) break;
      csvParts.push(c.id);
      csvLen += addLen;
    }
    indexCsv = csvParts.join(',');
  } catch (_) {}

  const currentRoute =
    typeof window !== 'undefined' && window.location ? window.location.pathname || '/' : '/';

  return {
    schemaVersion: 'stj-nano-site/1.0',
    site: {
      name: getSiteConfig().brand.fullName || 'Lumina Open Cartridge Portal',
      version: '1.0.0',
      currentRoute,
      routes: VALID_ROUTES,
    },
    gesturePolicy: {
      preset: activeHostGesturePolicy.preset,
      readOnly: activeHostGesturePolicy.readOnly,
      motorAssist: activeHostGesturePolicy.motorAssist,
      allowSiteDirectives: activeHostGesturePolicy.allowSiteDirectives,
      lockedControls: [...activeHostGesturePolicy.lockedControls],
    },
    renderBoundary: renderSnapshot,
    wasmKernel,
    catalog: {
      total: catalogTotal,
      builtinCount,
      importedCount,
      activePreset,
      activeCartridge,
      byoRomsInstalled: readInstalledByoRomSlots(),
      featuredIds,
      importedIds,
      indexCsv,
    },
  };
}

/**
 * Deterministic dispatcher for Nano/WebMCP site management directives.
 */
export async function executeSiteDirective(
  directive: NanoSiteDirective,
  explicitNavigator?: SiteRouteNavigator
): Promise<{
  ok: boolean;
  action: NanoSiteAction;
  detail: Record<string, any>;
  manifest: NanoSiteManifest;
}> {
  const validated = validateSiteDirective(directive);
  if (!validated.ok) {
    const fallbackAction: NanoSiteAction =
      directive && typeof directive.action === 'string' && ALL_VALID_SITE_ACTIONS.has(directive.action)
        ? directive.action
        : 'read_manifest';
    return {
      ok: false,
      action: fallbackAction,
      detail: {
        reason: validated.reason,
        ...(validated.blockedBySafety
          ? {
              blockedBySafety: true,
              category: validated.category,
              safeMessage: validated.safeMessage,
            }
          : {}),
      },
      manifest: getSiteManifest(),
    };
  }

  const validDir = validated.directive;
  const boundary = getSharedRenderBoundary();
  const nav = explicitNavigator || boundNavigator;
  const detail: Record<string, any> = {};
  let ok = true;

  switch (validDir.action) {
    case 'read_manifest': {
      detail.note = 'Returned current site and render boundary manifest';
      break;
    }

    case 'navigate': {
      const targetRoute = validDir.route!;
      if (nav) {
        await nav(targetRoute);
        detail.navigatedTo = targetRoute;
      } else if (typeof window !== 'undefined' && window.location) {
        const base = getBaseUrl();
        const url = targetRoute === '/' ? base : `${base}${targetRoute.replace(/^\//, '')}`;
        window.history.pushState({}, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
        detail.navigatedTo = targetRoute;
      } else {
        ok = false;
        detail.reason = 'No router available in current environment';
      }
      break;
    }

    case 'load_cartridge': {
      const presetId = validDir.presetId!;
      if (boundPlayerBridge) {
        boundPlayerBridge.loadPreset(presetId, Boolean(validDir.autoplay));
        detail.loadedVia = 'active-player-adapter';
        detail.presetId = presetId;
      } else if (nav) {
        await nav(`/player?preset=${encodeURIComponent(presetId)}`);
        detail.loadedVia = 'router-navigation';
        detail.presetId = presetId;
      } else if (typeof window !== 'undefined') {
        const base = getBaseUrl();
        window.location.href = `${base}player?preset=${encodeURIComponent(presetId)}`;
        detail.loadedVia = 'location-navigation';
        detail.presetId = presetId;
      } else {
        ok = false;
        detail.reason = 'No active player or navigator';
      }
      break;
    }

    case 'set_render_mode': {
      const nextMode: RenderMode = validDir.mode!;
      const res = boundary.setRenderMode(validDir.surfaceId, nextMode);
      ok = res.ok;
      Object.assign(detail, res);
      break;
    }

    case 'dispatch_tuple': {
      const slotId = validDir.slotId ?? 0;
      const op = validDir.op ?? 6;
      const arg1 = validDir.arg1 ?? 0;
      const arg2 = validDir.arg2 ?? 0;
      const targetBios = getActiveBiosFromBoundary(validDir.surfaceId);
      if (targetBios) {
        const rc = targetBios.bios.dispatchTuple(slotId, op, arg1, arg2);
        ok = rc >= 0;
        detail.target = 'everyman-wasm-bios';
        detail.surfaceId = targetBios.surfaceId;
        detail.returnCode = rc;
        detail.stateHex = targetBios.bios.readStateHex();
        break;
      }

      if (boundPlayerBridge?.execActionTuple) {
        let translatedTuple: string | null = null;
        if (op === 1) {
          translatedTuple = `(:act :step ${Math.max(0, Math.floor(slotId))})`;
        } else if (op === 2 || op === 3) {
          translatedTuple = '(:act :reset)';
        } else if (op === 4 && validDir.name) {
          translatedTuple = `(:act :var "${validDir.name}" ${arg1})`;
        } else if (op === 5) {
          translatedTuple = '(:act :action "reset" :reset)';
        } else if (op === 6) {
          translatedTuple = '(:act :action "toggle-play")';
        } else if (op === 7) {
          const clampedT = Math.max(0, Math.min(1, Number(arg1) || 0));
          translatedTuple = `(:act :seek ${clampedT.toFixed(3)})`;
        }

        if (!translatedTuple) {
          ok = false;
          detail.reason =
            op === 4
              ? 'No WASM BIOS kernel mounted; provide variable "name" (or call set_var / ast_dispatch_action) to mutate a Lumina Player variable.'
              : `Unsupported interrupt opcode (${op}) for Lumina Player bridge fallback.`;
          break;
        }

        const bridgeRes = await boundPlayerBridge.execActionTuple(translatedTuple);
        ok = bridgeRes && typeof bridgeRes === 'object' ? Boolean(bridgeRes.ok) : true;
        detail.target = 'lumina-player-bridge';
        detail.bridgedToPlayer = true;
        detail.translatedTuple = translatedTuple;
        detail.presetId = boundPlayerBridge.getActivePreset ? boundPlayerBridge.getActivePreset() || null : null;
        if (bridgeRes && typeof bridgeRes === 'object' && Array.isArray(bridgeRes.executedActions)) {
          detail.executedActions = bridgeRes.executedActions;
        }
        break;
      }

      ok = false;
      detail.reason = 'No active Everyman WASM Kernel or Lumina Player mounted on Shared Render Boundary';
      break;
    }

    case 'set_var': {
      const varName = validDir.name!;
      const varVal = validDir.value!;
      const targetBios = getActiveBiosFromBoundary(validDir.surfaceId);
      let matchedKernel = false;
      if (targetBios) {
        const rows = targetBios.bios.readManifest();
        const match = rows.find((r) => r.kind === 'var' && r.semanticTag === varName);
        if (match) {
          targetBios.bios.dispatchTuple(match.slotId, 4, varVal, 0);
          detail.updatedKernelSlot = match.slotId;
          matchedKernel = true;
        }
      }
      if (boundPlayerBridge?.setVar) {
        boundPlayerBridge.setVar(varName, varVal);
        detail.updatedPlayerVar = varName;
      } else if (!matchedKernel) {
        ok = false;
        detail.reason = `Variable "${varName}" not found in active manifest or player adapter`;
        break;
      }
      detail.name = varName;
      detail.value = varVal;
      break;
    }

    case 'highlight_target': {
      const sel = validDir.selector!;
      const hl = boundary.highlightTarget(sel, 2400, validDir.surfaceId);
      ok = hl.ok;
      Object.assign(detail, hl);
      // Only forward to player bridge if render boundary accepted the selector
      if (hl.ok && boundPlayerBridge?.highlight) {
        boundPlayerBridge.highlight(sel);
      }
      break;
    }

    case 'toggle_bsl': {
      const nextBsl = typeof validDir.enabled === 'boolean' ? validDir.enabled : !getBslEnabled();
      setBslEnabled(nextBsl);
      detail.bslEnabled = nextBsl;
      break;
    }

    case 'toggle_sound': {
      const nextSound = typeof validDir.enabled === 'boolean' ? validDir.enabled : !isSoundEnabled();
      setSoundEnabled(nextSound);
      detail.soundEnabled = nextSound;
      break;
    }

    case 'open_tutor': {
      const safePrompt = validDir.prompt || '';
      if (boundPlayerBridge?.openTutor) {
        boundPlayerBridge.openTutor(safePrompt || undefined);
        detail.openedTutor = true;
        if (safePrompt) detail.prompt = safePrompt;
      } else {
        ok = false;
        detail.reason = 'No active player tutor surface mounted';
      }
      break;
    }

    case 'set_gesture_policy': {
      const applied = setHostGesturePolicy(validDir.policy || validDir.policyPreset || 'standard');
      detail.gesturePolicy = applied;
      break;
    }
  }

  return {
    ok,
    action: validDir.action,
    detail,
    manifest: getSiteManifest(validDir.surfaceId),
  };
}

/**
 * Hypervisor gatekeeper for incoming SITE_DIRECTIVE requests from AST cartridges.
 * Enforces both the explicit CARTRIDGE_ALLOWED_SITE_ACTIONS allowlist AND the active
 * Host Gesture Policy Envelope (defense-in-depth) before forwarding into executeSiteDirective
 * so neither cartridges nor Nano can bypass host authority.
 */
export async function dispatchCartridgeSiteDirective(
  rawDirective: unknown,
  explicitNavigator?: SiteRouteNavigator
): Promise<{
  ok: boolean;
  action: string;
  detail: Record<string, any>;
  manifest: NanoSiteManifest;
}> {
  const dir = rawDirective && typeof rawDirective === 'object' ? (rawDirective as Record<string, any>) : null;
  const rawAction = dir && typeof dir.action === 'string' ? dir.action.trim().replace(/-/g, '_') : '';
  if (!rawAction || !CARTRIDGE_ALLOWED_SITE_ACTIONS.has(rawAction as NanoSiteAction)) {
    return {
      ok: false,
      action: rawAction || 'unknown',
      detail: { reason: `Blocked by hypervisor allowlist: ${rawAction || '(empty)'}` },
      manifest: getSiteManifest(),
    };
  }
  if (!activeHostGesturePolicy.allowSiteDirectives) {
    return {
      ok: false,
      action: rawAction,
      detail: {
        reason: `Blocked by host gesture policy (${activeHostGesturePolicy.preset}): site directives disabled`,
      },
      manifest: getSiteManifest(),
    };
  }
  if (
    Array.isArray(activeHostGesturePolicy.allowedDirectiveActions) &&
    !activeHostGesturePolicy.allowedDirectiveActions.includes(rawAction)
  ) {
    return {
      ok: false,
      action: rawAction,
      detail: {
        reason: `Blocked by host gesture policy (${activeHostGesturePolicy.preset}): action "${rawAction}" not permitted`,
      },
      manifest: getSiteManifest(),
    };
  }
  const normalized: NanoSiteDirective = {
    action: rawAction as NanoSiteAction,
    route: typeof dir?.route === 'string' ? dir.route : undefined,
    presetId: typeof dir?.presetId === 'string' ? dir.presetId : (typeof dir?.preset === 'string' ? dir.preset : undefined),
    autoplay: typeof dir?.autoplay === 'boolean' ? dir.autoplay : undefined,
    surfaceId: typeof dir?.surfaceId === 'string' ? dir.surfaceId : undefined,
    mode: dir?.mode === 'svg' || dir?.mode === 'canvas' || dir?.mode === 'hybrid' ? dir.mode : undefined,
    selector: typeof dir?.selector === 'string' ? dir.selector : undefined,
    enabled: typeof dir?.enabled === 'boolean' ? dir.enabled : undefined,
    prompt: typeof dir?.prompt === 'string' ? dir.prompt : undefined,
  };
  return executeSiteDirective(normalized, explicitNavigator);
}

/**
 * Deterministic command parser when native Chromium LanguageModel is absent,
 * paired with structured LanguageModel JSON-Schema execution when Nano is present.
 */
export async function runNanoSitePrompt(
  goal: string,
  explicitNavigator?: SiteRouteNavigator
): Promise<{
  source: 'gemini-nano' | 'deterministic-router';
  directive: NanoSiteDirective;
  result: Awaited<ReturnType<typeof executeSiteDirective>>;
}> {
  const manifest = getSiteManifest();
  const boundedGoal = typeof goal === 'string' ? goal.trim().slice(0, MAX_GOAL_CHARS) : '';

  // Deterministic fail-closed safeguarding gate BEFORE any LLM invocation or state routing
  const safety = validateStudentInput(boundedGoal);
  if (!safety.isSafe) {
    const blockedDirective: NanoSiteDirective = { action: 'read_manifest' };
    return {
      source: 'deterministic-router',
      directive: blockedDirective,
      result: {
        ok: false,
        action: 'read_manifest',
        detail: {
          blockedBySafety: true,
          category: safety.category,
          reason: safety.reason || 'Blocked by child safeguarding policy',
          safeMessage: safety.safeReplacementText,
        },
        manifest,
      },
    };
  }

  const lm =
    typeof window !== 'undefined'
      ? (window as any).LanguageModel || (typeof self !== 'undefined' ? (self as any).LanguageModel : null)
      : null;

  let directive: NanoSiteDirective | null = null;
  let source: 'gemini-nano' | 'deterministic-router' = 'deterministic-router';

  // Honor Eco Mode / UK GDPR consent: only invoke LanguageModel if user explicitly opted in
  if (hasUserGrantedAiConsent() && lm && typeof lm.create === 'function') {
    try {
      const avail = typeof lm.availability === 'function' ? await lm.availability() : 'available';
      if (avail === 'available' || avail === 'readily') {
        const session = await lm.create({
          initialPrompts: [
            {
              role: 'system',
              content: `${CHILD_SAFEGUARDING_SYSTEM_PROMPT}\nYou are an on-device site controller. Convert the user request into ONE JSON action matching the schema using the provided compact site manifest. Note: catalog.indexCsv lists built-in cartridges, catalog.importedIds lists user-imported cartridges, and catalog.activeCartridge.isImported tells you whether the currently open cartridge is user-imported rather than built-in.`,
            },
          ],
        });
        try {
          const promptText = `Manifest:\n${JSON.stringify(manifest)}\n\nGoal: ${boundedGoal}`;
          const raw = await session.prompt(promptText, { responseConstraint: DIRECTIVE_JSON_SCHEMA });
          const parsed = JSON.parse(String(raw));
          const checked = validateSiteDirective(parsed);
          if (checked.ok) {
            directive = checked.directive;
            source = 'gemini-nano';
          }
        } finally {
          if (typeof session.destroy === 'function') session.destroy();
        }
      }
    } catch (_) {
      directive = null;
      source = 'deterministic-router';
    }
  }

  if (!directive) {
    directive = parseDeterministicSiteGoal(boundedGoal, manifest);
  }

  const result = await executeSiteDirective(directive, explicitNavigator);
  return { source, directive, result };
}

function parseDeterministicSiteGoal(goal: string, manifest: NanoSiteManifest): NanoSiteDirective {
  const g = (goal || '').trim().toLowerCase();
  if (!g || g.includes('manifest') || g.includes('status') || g.includes('inspect')) {
    return { action: 'read_manifest' };
  }
  if (g.includes('exam mode') || g.includes('assessment mode')) return { action: 'set_gesture_policy', policyPreset: 'exam' };
  if (g.includes('kiosk mode')) return { action: 'set_gesture_policy', policyPreset: 'kiosk' };
  if (g.includes('motor assist') || g.includes('motor-assist') || g.includes('sticky chord')) return { action: 'set_gesture_policy', policyPreset: 'motor-assist' };
  if (g.includes('read only mode') || g.includes('readonly mode')) return { action: 'set_gesture_policy', policyPreset: 'readonly' };
  if (g.includes('standard gesture') || g.includes('unlock gestures')) return { action: 'set_gesture_policy', policyPreset: 'standard' };
  if (g.includes('hybrid')) return { action: 'set_render_mode', mode: 'hybrid' };
  if (g.includes('canvas') || g.includes('wasm mode')) return { action: 'set_render_mode', mode: 'canvas' };
  if (g.includes('svg mode')) return { action: 'set_render_mode', mode: 'svg' };
  if (g.includes('bsl')) return { action: 'toggle_bsl', enabled: !g.includes('off') && !g.includes('hide') };
  if (g.includes('mute')) return { action: 'toggle_sound', enabled: false };
  if (g.includes('unmute')) return { action: 'toggle_sound', enabled: true };
  if (g.includes('reset')) return { action: 'dispatch_tuple', slotId: 0, op: 5 };
  if (g.includes('play') || g.includes('pause')) return { action: 'dispatch_tuple', slotId: 0, op: 6 };

  for (const r of manifest.site.routes) {
    const slug = r.replace(/^\//, '');
    if (slug && g.includes(slug)) {
      return { action: 'navigate', route: r };
    }
  }

  // Natural-language route aliases for common pupil/teacher goals
  if (g.includes('spanish') || g.includes('french') || g.includes('mfl') || g.includes('etymology')) {
    return { action: 'navigate', route: '/languages' };
  }
  if (g.includes('flashcard') || g.includes('gcse') || g.includes('6-mark') || g.includes('exam prep')) {
    return { action: 'navigate', route: '/revision' };
  }
  if (g.includes('practice') || g.includes('quiz arena')) {
    return { action: 'navigate', route: '/practice-lab' };
  }
  if (g.includes('sign language') || g.includes('makaton')) {
    return { action: 'navigate', route: '/bsl' };
  }

  // Check all registered cartridge IDs (not just featuredIds or bounded manifest slice)
  let allIds: string[] = [];
  try {
    allIds = getAllCartridges().map((c) => c.id);
  } catch (_) {
    allIds = manifest.catalog.indexCsv
      ? manifest.catalog.indexCsv.split(',').filter(Boolean)
      : manifest.catalog.featuredIds;
  }
  for (const cid of allIds) {
    const lower = cid.toLowerCase();
    if (g.includes(lower) || g.includes(lower.replace(/-/g, ' '))) {
      return { action: 'load_cartridge', presetId: cid, autoplay: true };
    }
  }

  // Friendly cartridge aliases
  const aliasMap: Array<[string, string]> = [
    ['150-in-1', 'electronic-project-lab'],
    ['150 in 1', 'electronic-project-lab'],
    ['electronics lab', 'electronic-project-lab'],
    ['lego', 'modular-bricks'],
    ['brick', 'modular-bricks'],
    ['posture', 'liturgical-postures'],
    ['genuflect', 'liturgical-postures'],
    ['breviary', 'liturgy-of-the-hours'],
    ['vespers', 'liturgy-of-the-hours'],
    ['lauds', 'liturgy-of-the-hours'],
    ['latin prayer', 'latin-mass-prayers'],
    ['pater noster', 'latin-mass-prayers'],
    ['ave maria', 'latin-mass-prayers'],
    ['virtue', 'cst-virtues'],
    ['social teaching', 'cst-virtues'],
    ['liturgical year', 'liturgical-calendar'],
  ];
  for (const [needle, presetId] of aliasMap) {
    if (g.includes(needle)) {
      return { action: 'load_cartridge', presetId, autoplay: true };
    }
  }

  return { action: 'read_manifest' };
}

/**
 * Registers additive site-level WebMCP tools (`site_get_manifest`, `site_manage_surface`,
 * `site_dispatch_wasm_tuple`) without disturbing portal/player tool registrations.
 */
export async function registerNanoSiteWebMcpTools(
  navigatorFn?: SiteRouteNavigator
): Promise<{ registered: boolean; toolNames: string[]; unregister: () => void }> {
  if (navigatorFn) {
    boundNavigator = navigatorFn;
  }

  if (typeof window !== 'undefined') {
    (window as any).__STJ_NANO_SITE__ = {
      getManifest: getSiteManifest,
      executeDirective: executeSiteDirective,
      runPrompt: runNanoSitePrompt,
      getGesturePolicy: getHostGesturePolicy,
      setGesturePolicy: setHostGesturePolicy,
      applyGesturePreset: applyHostGesturePreset,
      searchCurriculum: async (
        query: string,
        scope?: 'all' | 'cartridges' | 'practice' | 'revision' | 'languages' | 'catholic',
        limit?: number
      ) => {
        const mod = await import('../surfaces/site/services/portalCurriculumSearch');
        return mod.searchPortalCurriculum(query, scope, limit);
      },
      listSkillTemplates: async () => {
        const mod = await import('../surfaces/player/services/skillTemplateRegistry');
        return mod.getSkillTemplateManifestSummary();
      },
      getNanoToolCatalog: async () => {
        const mod = await import('./nanoToolBus');
        return mod.getNanoToolCatalog();
      },
      invokeNanoTool: async (call: { tool: string; args?: Record<string, unknown> }, context?: Record<string, unknown>) => {
        const mod = await import('./nanoToolBus');
        return mod.invokeNanoTool(call, context as any);
      },
      runNanoToolPlan: async (calls: Array<{ tool: string; args?: Record<string, unknown> }>, initialContext?: Record<string, unknown>) => {
        const mod = await import('./nanoToolBus');
        return mod.runNanoToolPlan(calls, initialContext as any);
      },
      runNanoToolGoal: async (goal: string, context?: Record<string, unknown>) => {
        const mod = await import('./nanoToolBus');
        return mod.runNanoToolGoal(goal, context as any);
      },
    };
  }

  const mc: any =
    (typeof navigator !== 'undefined' && (navigator as any).modelContext) ||
    (typeof document !== 'undefined' && (document as any).modelContext) ||
    null;

  if (!mc || typeof mc.registerTool !== 'function') {
    return { registered: false, toolNames: [], unregister: () => {} };
  }

  if (activeNanoAbortController) {
    activeNanoAbortController.abort();
    activeNanoAbortController = null;
    registeredNanoToolNames.length = 0;
  }

  const controller = new AbortController();
  activeNanoAbortController = controller;

  const tools = [
    {
      name: 'site_get_manifest',
      title: 'Get Compact Site & Shared Render-Boundary Manifest',
      description:
        'Returns a compact (<2.5 KB) JSON manifest of active portal routes, mounted shared render surfaces (SVG/Canvas/Hybrid), WASM kernel telemetry, and curriculum cartridge catalog.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {
          surfaceId: {
            type: 'string',
            description: 'Optional render surface ID to inspect (defaults to the active primary surface when omitted).',
          },
        },
      },
      outputSchema: {
        type: 'string',
        description:
          'Pretty-printed JSON string containing the NanoSiteManifest snapshot (site metadata, active route, mounted render surfaces, WASM telemetry, and curriculum cartridge list).',
      },
      execute: async (args: { surfaceId?: string }) =>
        JSON.stringify(getSiteManifest(args?.surfaceId), null, 2),
    },
    {
      name: 'site_manage_surface',
      title: 'Steer Site Navigation, Cartridge & Shared Render Boundary',
      description:
        'Navigates SPA routes, loads a curriculum cartridge, switches shared render boundary mode (svg | canvas | hybrid), toggles BSL/audio, or highlights a visual selector.',
      inputSchema: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: ['navigate', 'load_cartridge', 'set_render_mode', 'set_var', 'highlight_target', 'toggle_bsl', 'toggle_sound', 'open_tutor', 'set_gesture_policy'],
            description:
              'Site directive to execute: "navigate" (uses route), "load_cartridge" (uses presetId), "set_render_mode" (uses mode), "set_var" (uses name and value), "highlight_target" (uses selector), "toggle_bsl" / "toggle_sound" (optional enabled), "open_tutor", or "set_gesture_policy" (uses policyPreset: standard | exam | kiosk | motor-assist | readonly).',
          },
          route: {
            type: 'string',
            description: 'Allowlisted SPA route path to navigate to (required when action is "navigate", e.g. "/player", "/cartridges", "/catholic-life").',
          },
          presetId: {
            type: 'string',
            description: 'Registered cartridge preset ID to mount (required when action is "load_cartridge", e.g. "solar-system", "fractions").',
          },
          mode: {
            type: 'string',
            enum: ['svg', 'canvas', 'hybrid'],
            description: 'Target Shared Render Boundary rendering mode (required when action is "set_render_mode").',
          },
          surfaceId: {
            type: 'string',
            description: 'Optional target render surface ID on the Shared Render Boundary; defaults to the active surface when omitted.',
          },
          name: {
            type: 'string',
            description: 'Declared simulation variable identifier to update (required when action is "set_var").',
          },
          value: {
            type: 'number',
            description: 'Finite numeric value to assign to the variable named by "name" (required when action is "set_var").',
          },
          selector: {
            type: 'string',
            description: 'Safe SVG element selector (e.g. "#piston-head") to spotlight on stage (required when action is "highlight_target").',
          },
          enabled: {
            type: 'boolean',
            description:
              'Explicit on/off state for "toggle_bsl" or "toggle_sound". When omitted, the current BSL or sound state is flipped.',
          },
          policyPreset: {
            type: 'string',
            enum: ['standard', 'exam', 'kiosk', 'motor-assist', 'readonly'],
            description:
              'Host Gesture Policy Envelope preset to enforce downward onto the Gesture VM (required when action is "set_gesture_policy").',
          },
        },
        required: ['action'],
      },
      outputSchema: {
        type: 'string',
        description:
          'Pretty-printed JSON string containing the directive execution envelope: { ok: boolean, action: string, detail: object, manifest: NanoSiteManifest }.',
      },
      execute: async (args: NanoSiteDirective) =>
        JSON.stringify(await executeSiteDirective(args), null, 2),
    },
    {
      name: 'site_dispatch_wasm_tuple',
      title: 'Dispatch 4-Slot Interrupt Tuple (WASM Kernel or Lumina Player Bridge)',
      description:
        'Dispatches (slotId, op, arg1, arg2) into the 16-byte WASM Interrupt Mailbox when mounted (/studio), or translates op 1=FOCUS, 2=DOCK, 3=OFFSTAGE, 4=SET_VAL (with name), 5=RESET, 6=TOGGLE_PLAY, 7=SET_T directly to the active Lumina Player (/player).',
      inputSchema: {
        type: 'object',
        properties: {
          slotId: {
            type: 'number',
            description: 'Integer manifest slot index (0..95) identifying the target actor, widget, or variable in the 448 KiB WASM kernel.',
          },
          op: {
            type: 'number',
            description: 'WASM Interrupt Mailbox opcode: 1=FOCUS, 2=DOCK, 3=OFFSTAGE, 4=SET_VAL, 5=RESET, 6=TOGGLE_PLAY, 7=SET_T.',
          },
          arg1: {
            type: 'number',
            description: 'Optional first finite numeric operand for the opcode (e.g. target value for op 4=SET_VAL or normalized time t for op 7=SET_T; defaults to 0).',
          },
          arg2: {
            type: 'number',
            description: 'Optional second finite numeric operand for the opcode (reserved/auxiliary parameter; defaults to 0).',
          },
          name: {
            type: 'string',
            description: 'Optional variable identifier used with op 4 (SET_VAL) when bridging to the Lumina SVG Player without a mounted WASM BIOS kernel.',
          },
          surfaceId: {
            type: 'string',
            description: 'Optional render surface ID hosting the target Everyman WASM kernel; defaults to the active mounted WASM surface when omitted.',
          },
        },
        required: ['slotId', 'op'],
      },
      outputSchema: {
        type: 'string',
        description:
          'Pretty-printed JSON string containing { ok: boolean, action: "dispatch_tuple", detail: { target, surfaceId, returnCode, stateHex } | { target, bridgedToPlayer, translatedTuple } | { reason }, manifest: NanoSiteManifest }.',
      },
      execute: async (args: { slotId: number; op: number; arg1?: number; arg2?: number; name?: string; surfaceId?: string }) =>
        JSON.stringify(
          await executeSiteDirective({
            action: 'dispatch_tuple',
            slotId: args.slotId,
            op: args.op,
            arg1: args.arg1,
            arg2: args.arg2,
            name: args.name,
            surfaceId: args.surfaceId,
          }),
          null,
          2
        ),
    },
    {
      name: 'site_list_skill_templates',
      title: 'List Pre-Written Cartridge Skill Templates',
      description:
        'Returns the canonical Cartridge Skill & Template Library (slide-deck, hotspot-diagram, scenario-quiz, crossword, drag-bucket, drag-order, storybook, interactive-map) plus composable low-level skills, best-for guidance, and exact (:use-skill ...) snippets.',
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: 'object',
        properties: {},
      },
      outputSchema: {
        type: 'string',
        description:
          'Pretty-printed JSON summary of all reusable cartridge skill templates, token savings, required DOM IDs, and authoring rule.',
      },
      execute: async () => {
        const mod = await import('../surfaces/player/services/skillTemplateRegistry');
        return JSON.stringify(mod.getSkillTemplateManifestSummary(), null, 2);
      },
    },
    {
      name: 'site_invoke_nano_tool',
      title: 'Invoke Hypervisor-Gated Nano MCP Cartridge Tool',
      description:
        'Executes one allowlisted, schema-validated Nano MCP block behind the Hypervisor: list_blocks, inspect_cartridge, verify_cartridge (compile-check .astb, SVG target IDs & dry-run testCases), build_from_template (all 8 skill templates including BYO-SVG interactive-map), patch_checkpoints, patch_vars, patch_labels, or add_visual_part (gauge, meter-bar, readout-card, led-indicator, callout-badge, axis-plot). Zero raw HTML/JS execution.',
      inputSchema: {
        type: 'object',
        properties: {
          tool: {
            type: 'string',
            enum: [
              'list_blocks',
              'inspect_cartridge',
              'verify_cartridge',
              'build_from_template',
              'patch_checkpoints',
              'patch_vars',
              'patch_labels',
              'add_visual_part',
            ],
            description: 'Allowlisted Hypervisor Nano MCP tool to invoke.',
          },
          args: {
            type: 'object',
            description: 'Structured JSON arguments for the selected tool (e.g. template fields, checkpoints array, vars array, label patches, or visual part config).',
          },
          astText: {
            type: 'string',
            description: 'Optional existing .ast source context when inspecting or patching a cartridge.',
          },
          svgText: {
            type: 'string',
            description: 'Optional existing .svg source context when inspecting, patching labels, or stamping visual parts.',
          },
        },
        required: ['tool'],
      },
      outputSchema: {
        type: 'string',
        description:
          'Pretty-printed JSON NanoToolResult envelope: { ok, tool, summary, error?, data?, astText?, svgText?, audit }.',
      },
      execute: async (input: {
        tool: string;
        args?: Record<string, unknown>;
        astText?: string;
        svgText?: string;
      }) => {
        const mod = await import('./nanoToolBus');
        const res = await mod.invokeNanoTool(
          { tool: input?.tool || '', args: input?.args || {} },
          { astText: input?.astText, svgText: input?.svgText }
        );
        return JSON.stringify(res, null, 2);
      },
    },
  ];

  for (const t of tools) {
    try {
      await mc.registerTool(t, { signal: controller.signal });
      registeredNanoToolNames.push(t.name);
    } catch (_) {}
  }

  return {
    registered: registeredNanoToolNames.length > 0,
    toolNames: [...registeredNanoToolNames],
    unregister: unregisterNanoSiteWebMcpTools,
  };
}

export function unregisterNanoSiteWebMcpTools(): void {
  if (activeNanoAbortController) {
    activeNanoAbortController.abort();
    activeNanoAbortController = null;
    registeredNanoToolNames.length = 0;
  }
}
