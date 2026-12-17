/**
 * @wwwebucation/lumina-player — Official TypeScript SDK & Action Tuple v2 Contract
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 */

export type LuminaTheme = 'dark' | 'light';
export type LuminaLazyMode = 'click' | 'visible' | 'eager';
export type LuminaGesturePolicyPreset = 'standard' | 'exam' | 'readonly' | 'motor-assist';

export interface LuminaGesturePolicyConfig {
  mode?: LuminaGesturePolicyPreset;
  readOnly?: boolean;
  lockedControls?: string[];
  maxActionsPerSec?: number;
  touchPadBoost?: boolean;
  motorAssist?: boolean;
}

export type LuminaAllowedTupleAction =
  | 'step-slide'
  | 'goto-slide'
  | 'reset-drop-zones'
  | 'remediate'
  | 'map-select'
  | 'map-layer'
  | 'map-mode'
  | 'map-zoom'
  | 'map-cycle'
  | 'map-speak'
  | 'map-quiz-hint'
  | 'viewport-zoom'
  | 'viewport-reset'
  | 'snapshot-undo'
  | 'snapshot-redo'
  | 'fx-cycle'
  | 'fx-clear'
  | 'text-clear'
  | 'store-save'
  | 'store-load'
  | 'store-clear'
  | 'call'
  | 'play'
  | 'pause'
  | 'toggle-play'
  | 'reset';

export interface LuminaActionTupleSpec {
  seek?: number;
  highlight?: string;
  highlights?: string[];
  zoom?: string;
  orbit?: { theta: number; phi: number };
  varName?: string;
  varValue?: number | string;
  vars?: Record<string, number | string>;
  step?: number;
  reset?: boolean;
  click?: string;
  action?: LuminaAllowedTupleAction | string;
  say?: string;
}

export interface LuminaTupleDispatchOptions {
  /** Animate spatial/camera transitions via AI Director choreography. */
  animate?: boolean;
  /** RPC timeout in milliseconds (default: 5000). */
  timeoutMs?: number;
}

export interface LuminaStateRequestOptions {
  /** Include raw SVG byte size in summary telemetry. */
  includeSvgBytes?: boolean;
  /** RPC timeout in milliseconds (default: 5000). */
  timeoutMs?: number;
}

export interface LuminaEngineState {
  id?: string | null;
  title?: string | null;
  type?: string | null;
  progress?: number;
  isPlaying?: boolean;
  vars?: Record<string, number | string | boolean>;
  varMeta?: Record<string, { min?: number; max?: number; step?: number; unit?: string }>;
  checkpoints?: unknown[];
  svgBytes?: number;
  [key: string]: unknown;
}

export interface LuminaTupleResult {
  type: 'EXEC_ACTION_RESULT';
  requestId?: string | null;
  ok: boolean;
  executedActions: string[];
  rejectedSelectors: string[];
  rejectedActions: string[];
  state: LuminaEngineState | null;
}

export interface LuminaPlayerEventMap {
  'lumina-hydrated': CustomEvent<{ src: string }>;
  'lumina-ready': CustomEvent<Record<string, unknown>>;
  'lumina-state': CustomEvent<Record<string, unknown>>;
  'lumina-checkpoint': CustomEvent<Record<string, unknown>>;
  'lumina-subtitle': CustomEvent<Record<string, unknown>>;
  'lumina-error': CustomEvent<Record<string, unknown>>;
  'ast-hydrated': CustomEvent<{ src: string }>;
  'ast-ready': CustomEvent<Record<string, unknown>>;
  'ast-state': CustomEvent<Record<string, unknown>>;
  'ast-checkpoint': CustomEvent<Record<string, unknown>>;
  'ast-subtitle': CustomEvent<Record<string, unknown>>;
  'ast-error': CustomEvent<Record<string, unknown>>;
}

export declare class AstPlayerElement extends HTMLElement {
  static readonly observedAttributes: string[];
  static buildActionTuple(input: string | LuminaActionTupleSpec): string;

  readonly isHydrated: boolean;
  readonly isReady: boolean;

  /** Immediately mounts the player iframe when using a static SVG poster facade. */
  hydrate(): this;

  /**
   * Executes a unified Action Tuple v2 `(:act ...)` command (raw S-expression string or
   * structured spec) and resolves with execution metadata + post-action compact state.
   */
  dispatchTuple(
    tupleOrSpec: string | LuminaActionTupleSpec,
    options?: LuminaTupleDispatchOptions
  ): Promise<LuminaTupleResult>;

  /** Returns the current compact player state snapshot without loading raw DOM/AST dumps. */
  getCompactState(options?: LuminaStateRequestOptions): Promise<LuminaEngineState | null>;

  play(): void;
  pause(): void;
  reset(): void;
  seek(progress: number): void;
  setVar(name: string, value: number | string | boolean): void;
  setLanguage(lang: string): void;
  setGesturePolicy(policy: LuminaGesturePolicyPreset | LuminaGesturePolicyConfig): void;
  interrupt(): void;
  loadSrc(url: string): void;
  loadPreset(presetId: string): void;

  addEventListener<K extends keyof LuminaPlayerEventMap>(
    type: K,
    listener: (this: AstPlayerElement, ev: LuminaPlayerEventMap[K]) => unknown,
    options?: boolean | AddEventListenerOptions
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions
  ): void;
}

export declare class LuminaPlayerElement extends AstPlayerElement {}

declare global {
  interface Window {
    AstPlayerElement?: typeof AstPlayerElement;
    LuminaPlayerElement?: typeof LuminaPlayerElement;
  }

  interface HTMLElementTagNameMap {
    'ast-player': AstPlayerElement;
    'lumina-player': LuminaPlayerElement;
  }
}

export {};
