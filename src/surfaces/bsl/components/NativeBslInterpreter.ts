/**
 * src/components/NativeBslInterpreter.ts
 *
 * St Joseph's Curriculum Portal — Sovereign Real-Time In-Vision BSL & Makaton Vector Interpreter
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Features:
 * 1. Zero-Video Procedural 3D Vector Avatar running client-side at 60 FPS (0 KB video feeds).
 * 2. Signature BSL Level 6 Linguistic Syntax Engine:
 *    - 10-Point 3D Spatial Register Grid (ME, YOU, LOCUS_A–F, LOCUS_HIGH, LOCUS_LOW).
 *    - Polycomponential Classifiers (CL:V, CL:B, CL:C, handling-book, handling-cup, proform-1).
 *    - Aspectual Modulators (durative, intensive, habitual, inceptive).
 *    - Constructed Action & Role-Shift torso yaw (±15° to ±20°).
 *    - Adverbial Non-Manual Features (NMF: mm, th, tight-lips, puffed-cheeks, pursed, f-mouth).
 * 3. Makaton Key Word Signing mode (spoken English chronological order, lazy-loaded SEN symbol pack).
 * 4. Dual-Perspective Camera: Receiver POV (front-facing) and Signer POV (1st-person acquisition).
 * 5. Native Browser Document Picture-in-Picture & magnetic 4-corner docking via BslPipController.
 * 6. Integrated Speech Synthesis audio toggle with userActivation guard & bslGlobalStore sync.
 */

import './bsl/lumina-sign.css';
import {
  Point3D,
  BslHandPose,
  BslBaseHandMode,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  evaluateBslEase,
} from '../engine/bslAlphabet';
import {
  analyzeAndTransformBslGrammar,
  BslGrammarMode,
  BslGrammarAnalysis,
} from '../engine/bslGrammarEngine';
import { ensureAslLexiconLoaded, isAslLexiconLoaded } from '../engine/aslLexicon';
import { computeHeadTiltOffset, HEAD_TRACKED_LANDMARKS } from '../engine/bslAnatomy';
import {
  buildBslInterpreterShellHtml,
  buildBslQuickPillsMarkup,
} from './bsl/bslInterpreterTemplate';
import { BslRetainedSvgRig } from './bsl/bslRetainedSvgRig';
import { normalizeHandSegmentPoints } from './bsl/bslRigTypes';
import {
  BslContrastMode,
  BslFocusMode,
  BslViewportCameraState,
  BSL_CONTRAST_PRESETS,
  BSL_FOCUS_PRESETS,
  BSL_STAGE_CENTER_X,
  BSL_STAGE_CENTER_Y,
  buildBslViewportTransform,
  buildBslViewportCssTransform,
  getNextBslContrastMode,
  getNextBslFocusMode,
  isValidBslContrastMode,
  isValidBslFocusMode,
  stepBslViewportCamera,
} from './bsl/bslViewportAccessibility';
import {
  BslArmIkResult,
  BslFacialMorphState,
  buildFacialMorphStateFromNmf,
  createBslArmIkScratch,
  lerpFacialMorphState,
  solveBslArmIk3D,
} from './bsl/bslAvatarMorph';
import { getBslModePresentation } from './bsl/bslModePresentation';
import {
  BslDockCorner,
  BslPipController,
  BslReviewSpeed,
} from './bsl/bslPipController';
import {
  subscribeBslSpeech,
  getLastBslSpeech,
  setBslEnabled,
  getSignLanguage,
  setSignLanguage,
  subscribeSignLanguage,
  getVoiceEnabled,
  toggleVoice,
  subscribeVoice,
  broadcastBslSigningState,
  getBslQuickSignWords,
  subscribeBslQuickSignWords,
  BslSpeechPayload,
} from '../store/bslGlobalStore';
import { isSoundEnabled } from '../../../services/soundHaptics';
import { getLocalState } from '../../../services/localStateStore';

type MakatonSymbolsModule = typeof import('./bsl/bslMakatonSymbols');
type NanoBslEnhancerModule = typeof import('../engine/nanoBslEnhancer');

// High-frequency UK BSL signs with well-known regional lexical variation across the UK
const UK_BSL_REGIONAL_VARIANTS = new Set<string>([
  'RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'PURPLE', 'PINK', 'BROWN', 'BLACK', 'WHITE', 'GREY',
  'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
  'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY',
  'MUM', 'MOTHER', 'DAD', 'FATHER', 'BROTHER', 'SISTER', 'FRIEND', 'SCHOOL', 'HOME',
  'WATER', 'MILK', 'BREAD', 'APPLE', 'CAKE', 'DOG', 'CAT', 'BIRD', 'MORNING', 'NIGHT', 'TOMORROW', 'YESTERDAY',
]);

export class NativeBslInterpreterElement extends HTMLElement {
  // Stage & PiP controller
  private stageHostContainer: HTMLElement | null = null;
  private avatarWrapper: HTMLElement | null = null;
  private readonly pip: BslPipController;

  // Lazy-loaded optional packs (0 KB loaded on default BSL toggle)
  private makatonSymbolsMod: MakatonSymbolsModule | null = null;
  private makatonSymbolsPromise: Promise<MakatonSymbolsModule> | null = null;
  private nanoEnhancerMod: NanoBslEnhancerModule | null = null;
  private nanoEnhancerPromise: Promise<NanoBslEnhancerModule> | null = null;

  // Speech tracking to avoid restarting on word boundaries
  private lastSpokenSubtitle = '';

  // Camera POV & 360-degree drag orbit offsets + elastic spring-back velocity
  private cameraMode: 'receiver' | 'signer' = 'receiver';
  private isOrbitingAvatar = false;
  private orbitYawOffset = 0;
  private orbitPitchOffset = 0;
  private orbitYawVel = 0;
  private orbitPitchVel = 0;
  private readonly cameraConfigs = {
    receiver: { yaw: 180, pitch: -8, distance: 360, fov: 60 },
    signer: { yaw: 0, pitch: 26, distance: 360, fov: 60 },
  };

  // Grammar, Mode, Slow-Motion Speed & Visual Accessibility (Focus Zoom + Optical Contrast)
  private grammarMode: BslGrammarMode = 'bsl-natural';
  private reviewSpeed: BslReviewSpeed = 1;
  private contrastMode: BslContrastMode = 'none';
  private focusMode: BslFocusMode = 'full';
  private readonly liveViewportCam: BslViewportCameraState = {
    zoom: 1,
    cx: BSL_STAGE_CENTER_X,
    cy: BSL_STAGE_CENTER_Y,
  };
  private lastViewportTransformAttr = '';
  private lastHudGlossText = '';
  private lastHudGlossBg = '';
  private lastHudNmfText = '';
  private lastHudClText = '';
  private lastHudClColor = '';
  private lastRegionalBadgeKey = '';
  private static readonly QUEUED_SPEECH_TTL_MS = 12000;
  private voiceEnabled = true;
  private lastUtteranceText = '';
  private pendingSpokenUtterance: string | null = null;
  private pendingSpokenAt = 0;
  private utteranceSeqId = 0;
  private pendingNanoRaceTimer: number | null = null;

  // Animation Loop State
  private animationFrameId: number | null = null;
  private animationFrameWindow: Window | null = null;
  private lastFrameTimestamp = 0;
  private currentPose: BslHandPose;
  private targetPose: BslHandPose;
  private poseQueue: BslHandPose[] = [];
  private currentPoseStartTime = 0;
  private currentPoseDuration = 380;
  private currentAnimProgress = 1;
  private holdRemaining = 0;
  private isIdle = true;
  private hasResetIdleHud = true;

  // Continuous 3D Joint Tracking for Seamless C0 Spring-Back (Dominant, Base & Torso)
  private liveTip: Point3D = { ...DOMINANT_REST_POSE };
  private liveKnuckle: Point3D = { ...DOMINANT_REST_KNUCKLE };
  private liveWrist: Point3D = { ...DOMINANT_REST_WRIST };
  private liveBaseForearm: Point3D = { x: -66, y: 36, z: -5 };
  private liveBaseWrist: Point3D = { x: -DOMINANT_REST_WRIST.x, y: DOMINANT_REST_WRIST.y, z: DOMINANT_REST_WRIST.z };
  private liveBaseKnuckle: Point3D = { x: -DOMINANT_REST_KNUCKLE.x, y: DOMINANT_REST_KNUCKLE.y, z: DOMINANT_REST_KNUCKLE.z };
  private liveBasePalm: Point3D = { x: -38, y: 54, z: 14 };
  private liveBaseTip: Point3D = { x: -DOMINANT_REST_POSE.x, y: DOMINANT_REST_POSE.y, z: DOMINANT_REST_POSE.z };
  private prevBaseForearm: Point3D = { x: -66, y: 36, z: -5 };
  private prevBaseWrist: Point3D = { x: -DOMINANT_REST_WRIST.x, y: DOMINANT_REST_WRIST.y, z: DOMINANT_REST_WRIST.z };
  private prevBaseKnuckle: Point3D = { x: -DOMINANT_REST_KNUCKLE.x, y: DOMINANT_REST_KNUCKLE.y, z: DOMINANT_REST_KNUCKLE.z };
  private prevBasePalm: Point3D = { x: -38, y: 54, z: 14 };
  private prevBaseTip: Point3D = { x: -DOMINANT_REST_POSE.x, y: DOMINANT_REST_POSE.y, z: DOMINANT_REST_POSE.z };
  private liveRoleYaw = 0;
  private liveRolePitch = 0;
  private prevRoleYaw = 0;
  private prevRolePitch = 0;
  // Pre-allocated 3D 2-bone arm IK scratch buffers (zero per-frame heap allocation)
  private readonly rightArmIkOut: BslArmIkResult = createBslArmIkScratch('right');
  private readonly leftArmIkOut: BslArmIkResult = createBslArmIkScratch('left');

  // Retained Zero-innerHTML SVG Rig & Continuous NMF Facial Morphing State
  private svgRig = new BslRetainedSvgRig();
  private prevFacialMorph: BslFacialMorphState = buildFacialMorphStateFromNmf(undefined, 1, true);
  private liveFacialMorph: BslFacialMorphState = buildFacialMorphStateFromNmf(undefined, 1, true);

  // Active Telemetry
  private currentGloss = 'READY';
  private currentSentenceType = 'STANDBY';
  private currentNmfText = 'Eyebrows: neutral | Mouth: neutral';
  private activeClassifierText = 'CL: NONE';

  // Subscriptions & global listeners
  private unsubscribeSpeech?: () => void;
  private unsubscribeVoice?: () => void;
  private unsubscribeSignLang?: () => void;
  private unsubscribeQuickSignWords?: () => void;
  private boundSpeechUnlock?: () => void;
  private boundRouteChange?: () => void;

  // Blinking & Idle Breathing
  private eyeBlinkProgress = 0;
  private nextBlinkTime = 0;
  private lastBroadcastSigning = false;

  constructor() {
    super();
    this.currentPose = this.createRestPose();
    this.targetPose = this.createRestPose();
    this.pip = new BslPipController({
      host: this,
      getStageHostContainer: () => this.stageHostContainer,
      getAvatarWrapper: () => this.avatarWrapper,
      queryAvatarElement: <T extends Element = HTMLElement>(sel: string) => this.queryAvatarElement<T>(sel),
      getGrammarMode: () => this.grammarMode,
      getCameraMode: () => this.cameraMode,
      getVoiceEnabled: () => this.voiceEnabled,
      isIdle: () => this.isIdle,
      onLayoutRestored: (restored) => {
        if (restored.reviewSpeed !== undefined) this.reviewSpeed = restored.reviewSpeed;
        if (restored.contrastMode !== undefined) this.contrastMode = restored.contrastMode;
        if (restored.focusMode !== undefined) {
          this.focusMode = restored.focusMode;
          const preset = BSL_FOCUS_PRESETS[restored.focusMode];
          this.liveViewportCam.zoom = preset.zoom;
          this.liveViewportCam.cx = preset.cx;
          this.liveViewportCam.cy = preset.cy;
        }
      },
      onSyncAfterLayout: () => {
        this.syncSpeedControlsUI();
        this.syncAccessibilityControlsUI();
        this.applyContrastFilterToStage();
        this.applyViewportTransformToStage(true);
      },
      onStopAnimationLoop: () => this.stopAnimationLoop(),
      onStartAnimationLoop: () => this.startAnimationLoop(),
      onRenderImmediateFrame: () => this.updateAvatar(performance.now()),
      onCyclePrimarySignMode: () => this.cyclePrimarySignMode(),
      onToggleCameraPov: () => this.toggleCameraPov(),
      onToggleVoice: () => {
        toggleVoice();
      },
    });
  }

  private emitSigningState(signing: boolean) {
    const next = Boolean(signing);
    if (next === this.lastBroadcastSigning) return;
    this.lastBroadcastSigning = next;
    broadcastBslSigningState(next);
  }

  private ensureMakatonSymbolsLoaded(): Promise<MakatonSymbolsModule> {
    if (this.makatonSymbolsMod) return Promise.resolve(this.makatonSymbolsMod);
    if (!this.makatonSymbolsPromise) {
      this.makatonSymbolsPromise = import('./bsl/bslMakatonSymbols')
        .then((mod) => {
          this.makatonSymbolsMod = mod;
          return mod;
        })
        .catch((err) => {
          this.makatonSymbolsPromise = null;
          throw err;
        });
    }
    return this.makatonSymbolsPromise;
  }

  private ensureNanoEnhancerLoaded(): Promise<NanoBslEnhancerModule> {
    if (this.nanoEnhancerMod) return Promise.resolve(this.nanoEnhancerMod);
    if (!this.nanoEnhancerPromise) {
      this.nanoEnhancerPromise = import('../engine/nanoBslEnhancer')
        .then((mod) => {
          this.nanoEnhancerMod = mod;
          return mod;
        })
        .catch((err) => {
          this.nanoEnhancerPromise = null;
          throw err;
        });
    }
    return this.nanoEnhancerPromise;
  }

  connectedCallback() {
    if (this.dataset.reparenting === '1') {
      delete this.dataset.reparenting;
      this.pip.applyPipLayout();
      if (this.animationFrameId === null) {
        this.startAnimationLoop();
      }
      return;
    }
    this.voiceEnabled = getVoiceEnabled();
    const initLang = getSignLanguage();
    this.grammarMode = initLang === 'MAKATON' ? 'makaton' : initLang === 'ASL' ? 'asl-natural' : 'bsl-natural';
    if (this.grammarMode === 'asl-natural' && !isAslLexiconLoaded()) {
      void ensureAslLexiconLoaded();
    } else if (this.grammarMode === 'makaton') {
      void this.ensureMakatonSymbolsLoaded().catch(() => {});
    }
    this.pip.loadSavedLayout();
    this.render();
    this.pip.applyPipLayout();
    this.bindDomEvents();
    this.subscribeStores();
    this.boundRouteChange = () => {
      this.clearPendingSpeech();
    };
    window.addEventListener('spa:route-rendered', this.boundRouteChange);
    window.addEventListener('popstate', this.boundRouteChange);
    this.startAnimationLoop();
    const recentSpeech = getLastBslSpeech(12000);
    if (recentSpeech?.subtitle && !recentSpeech.stopSigning) {
      this.lastSpokenSubtitle = recentSpeech.subtitle;
      this.processUtterance(recentSpeech.subtitle, false);
    }
  }

  disconnectedCallback() {
    if (this.dataset.reparenting === '1') {
      return;
    }
    this.emitSigningState(false);
    this.stopAnimationLoop();
    this.unsubscribeSpeech?.();
    this.unsubscribeVoice?.();
    this.unsubscribeSignLang?.();
    this.unsubscribeQuickSignWords?.();
    if (this.boundRouteChange) {
      window.removeEventListener('spa:route-rendered', this.boundRouteChange);
      window.removeEventListener('popstate', this.boundRouteChange);
      this.boundRouteChange = undefined;
    }
    this.clearPendingSpeech();
    if (this.pendingNanoRaceTimer !== null) {
      window.clearTimeout(this.pendingNanoRaceTimer);
      this.pendingNanoRaceTimer = null;
    }
    this.poseQueue = [];
    this.holdRemaining = 0;
    this.utteranceSeqId++;
    this.pip.dispose();
  }

  private createRestPose(): BslHandPose {
    return {
      letter: 'REST',
      label: 'Neutral Resting Hand',
      rule: 'Hands rest relaxed in ready signing posture',
      isVowel: false,
      targetTip: { ...DOMINANT_REST_POSE },
      targetKnuckle: { ...DOMINANT_REST_KNUCKLE },
      targetWrist: { ...DOMINANT_REST_WRIST },
      baseHandMode: 'rest',
      shape: 'flat-closed',
      palm: 'in',
      ease: 'spring',
      nmf: { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' },
    };
  }

  private lerpRaw3D(a: Point3D, b: Point3D, t: number): Point3D {
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    };
  }

  private setReviewSpeed(speed: BslReviewSpeed) {
    this.reviewSpeed = speed;
    this.pip.layoutState.reviewSpeed = speed;
    this.syncSpeedControlsUI();
    this.pip.saveLayout();
  }

  private cycleReviewSpeed() {
    const next: BslReviewSpeed = this.reviewSpeed === 1 ? 0.75 : this.reviewSpeed === 0.75 ? 0.5 : 1;
    this.setReviewSpeed(next);
  }

  private syncSpeedControlsUI() {
    const label = this.reviewSpeed === 1 ? '1×' : `${this.reviewSpeed}×`;
    const headerSpeedBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-speed');
    if (headerSpeedBtn) {
      headerSpeedBtn.textContent = label;
      headerSpeedBtn.style.background = this.reviewSpeed < 1 ? '#854d0e' : 'var(--bsl-surface-2, #1e293b)';
      headerSpeedBtn.style.borderColor = this.reviewSpeed < 1 ? '#facc15' : 'var(--bsl-border-strong, #334155)';
      headerSpeedBtn.style.color = this.reviewSpeed < 1 ? '#fef9c3' : '#fde047';
    }
    const deckRoot = this.queryAvatarElement<HTMLElement>('#bsl-interactive-deck') || this;
    deckRoot.querySelectorAll<HTMLButtonElement>('.bsl-speed-btn').forEach((btn) => {
      const val = Number(btn.getAttribute('data-speed'));
      const active = val === this.reviewSpeed;
      btn.style.background = active ? '#854d0e' : 'var(--bsl-surface-2, #1e293b)';
      btn.style.borderColor = active ? '#facc15' : 'var(--bsl-border-strong, #334155)';
      btn.style.color = active ? '#fef9c3' : '#cbd5e1';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  public setContrastMode(mode: BslContrastMode) {
    if (!isValidBslContrastMode(mode)) return;
    this.contrastMode = mode;
    this.pip.layoutState.contrastMode = mode;
    this.applyContrastFilterToStage();
    this.syncAccessibilityControlsUI();
    this.pip.saveLayout();
  }

  public cycleContrastMode() {
    this.setContrastMode(getNextBslContrastMode(this.contrastMode));
  }

  public setFocusMode(mode: BslFocusMode) {
    if (!isValidBslFocusMode(mode)) return;
    this.focusMode = mode;
    this.pip.layoutState.focusMode = mode;
    this.syncAccessibilityControlsUI();
    this.pip.saveLayout();
  }

  public cycleFocusMode() {
    this.setFocusMode(getNextBslFocusMode(this.focusMode));
  }

  private applyContrastFilterToStage() {
    const preset = BSL_CONTRAST_PRESETS[this.contrastMode] || BSL_CONTRAST_PRESETS.none;
    const stage = this.queryAvatarElement<SVGGElement>('#bsl-viewport-stage');
    if (stage) {
      if (preset.stageFilter) stage.setAttribute('filter', preset.stageFilter);
      else stage.removeAttribute('filter');
    }
    const bodyLayer = this.queryAvatarElement<SVGGElement>('#bsl-layer-body');
    if (bodyLayer) {
      if (preset.bodyOpacity && preset.bodyOpacity !== '1') bodyLayer.setAttribute('opacity', preset.bodyOpacity);
      else bodyLayer.removeAttribute('opacity');
    }
    this.svgRig.setHandFilter(preset.handFilter);
  }

  private applyViewportTransformToStage(force = false) {
    const nextTransform = buildBslViewportTransform(this.liveViewportCam);
    if (!force && nextTransform === this.lastViewportTransformAttr) return;
    const stage = this.queryAvatarElement<SVGGElement>('#bsl-viewport-stage');
    if (!stage) return;
    this.lastViewportTransformAttr = nextTransform;
    if (typeof SVGElement !== 'undefined' && stage instanceof SVGElement && stage.style) {
      const cssTransform = buildBslViewportCssTransform(this.liveViewportCam);
      if (stage.hasAttribute('transform')) stage.removeAttribute('transform');
      if (cssTransform) {
        stage.style.transformBox = 'view-box';
        stage.style.transformOrigin = '0px 0px';
        stage.style.willChange = 'transform';
        stage.style.transform = cssTransform;
      } else {
        stage.style.transform = '';
        stage.style.willChange = '';
      }
      return;
    }
    if (nextTransform) stage.setAttribute('transform', nextTransform);
    else stage.removeAttribute('transform');
  }

  private writeHudGloss(text: string, bg?: string) {
    const hudGloss = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-gloss');
    if (!hudGloss) return;
    if (bg !== undefined && bg !== this.lastHudGlossBg) {
      this.lastHudGlossBg = bg;
      hudGloss.style.background = bg;
    }
    if (text !== this.lastHudGlossText) {
      this.lastHudGlossText = text;
      hudGloss.textContent = text;
    }
  }

  private writeHudNmf(text: string) {
    if (text === this.lastHudNmfText) return;
    const hudNmf = this.queryAvatarElement('#bsl-hud-nmf');
    if (!hudNmf) return;
    this.lastHudNmfText = text;
    hudNmf.textContent = text;
  }

  private writeHudCl(text: string, color?: string) {
    const hudCl = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-cl');
    if (!hudCl) return;
    if (color !== undefined && color !== this.lastHudClColor) {
      this.lastHudClColor = color;
      hudCl.style.color = color;
    }
    if (text !== this.lastHudClText) {
      this.lastHudClText = text;
      hudCl.textContent = text;
    }
  }

  private syncAccessibilityControlsUI() {
    const focusPreset = BSL_FOCUS_PRESETS[this.focusMode] || BSL_FOCUS_PRESETS.full;
    const contrastPreset = BSL_CONTRAST_PRESETS[this.contrastMode] || BSL_CONTRAST_PRESETS.none;

    const btnFocus = this.queryAvatarElement<HTMLButtonElement>('#bsl-btn-focus');
    if (btnFocus) {
      const zoomed = this.focusMode !== 'full';
      btnFocus.textContent = `🔍 ${focusPreset.shortLabel}`;
      btnFocus.title = `Focus Zoom: ${focusPreset.label} (click to cycle Full / Face / Hands)`;
      btnFocus.style.background = zoomed ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)';
      btnFocus.style.borderColor = zoomed ? 'var(--bsl-accent, #38bdf8)' : 'var(--bsl-border-strong, #334155)';
      btnFocus.style.color = zoomed ? '#ffffff' : '#cbd5e1';
      btnFocus.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
    }

    const btnContrast = this.queryAvatarElement<HTMLButtonElement>('#bsl-btn-contrast');
    if (btnContrast) {
      const filtered = this.contrastMode !== 'none';
      btnContrast.textContent = `◐ ${contrastPreset.shortLabel}`;
      btnContrast.title = `Optical Clarity: ${contrastPreset.label} — ${contrastPreset.description}`;
      btnContrast.style.background = filtered ? '#065f46' : 'var(--bsl-surface-2, #1e293b)';
      btnContrast.style.borderColor = filtered ? '#34d399' : 'var(--bsl-border-strong, #334155)';
      btnContrast.style.color = filtered ? '#ecfdf5' : '#cbd5e1';
      btnContrast.setAttribute('aria-pressed', filtered ? 'true' : 'false');
    }

    const deckRoot = this.queryAvatarElement<HTMLElement>('#bsl-interactive-deck') || this;
    deckRoot.querySelectorAll<HTMLButtonElement>('.bsl-focus-btn').forEach((btn) => {
      const active = btn.getAttribute('data-focus') === this.focusMode;
      btn.style.background = active ? 'var(--stj-primary-solid, #0369a1)' : 'var(--bsl-surface-2, #1e293b)';
      btn.style.borderColor = active ? 'var(--bsl-accent, #38bdf8)' : 'var(--bsl-border-strong, #334155)';
      btn.style.color = active ? '#ffffff' : '#cbd5e1';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    deckRoot.querySelectorAll<HTMLButtonElement>('.bsl-contrast-btn').forEach((btn) => {
      const active = btn.getAttribute('data-contrast') === this.contrastMode;
      btn.style.background = active ? '#065f46' : '#1e293b';
      btn.style.borderColor = active ? '#34d399' : '#334155';
      btn.style.color = active ? '#ecfdf5' : '#cbd5e1';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  private updateRegionalVariantBadge(wordToken?: string | null) {
    const isUkBsl = this.grammarMode === 'bsl-natural';
    const clean = (wordToken || '').toUpperCase().replace(/[^A-Z]/g, '');
    const show = isUkBsl && clean.length > 0 && UK_BSL_REGIONAL_VARIANTS.has(clean);
    const key = show ? `1:${clean}` : '0';
    if (key === this.lastRegionalBadgeKey) return;
    const badge = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-regional');
    if (!badge) return;
    this.lastRegionalBadgeKey = key;
    badge.style.display = show ? 'inline-block' : 'none';
    if (show) badge.textContent = `UK Regional: ${clean}`;
  }

  public setDockCorner(corner: BslDockCorner) {
    this.pip.setDockCorner(corner);
  }

  public toggleCompactMode() {
    this.pip.toggleCompactMode();
  }

  public async toggleDocumentPiP() {
    return this.pip.toggleDocumentPiP();
  }

  private render() {
    this.innerHTML = buildBslInterpreterShellHtml(this.voiceEnabled, this.grammarMode, getBslQuickSignWords());
    this.stageHostContainer = this.querySelector('#bsl-stage-container');
    this.avatarWrapper = this.querySelector('#bsl-avatar-wrapper');
    this.lastHudGlossText = '';
    this.lastHudGlossBg = '';
    this.lastHudNmfText = '';
    this.lastHudClText = '';
    this.lastHudClColor = '';
    this.lastRegionalBadgeKey = '';
  }

  private bindQuickPillListeners() {
    const pillsRoot = this.queryAvatarElement('#bsl-quick-pills');
    const btns = pillsRoot
      ? pillsRoot.querySelectorAll<HTMLButtonElement>('.bsl-pill-btn')
      : this.querySelectorAll<HTMLButtonElement>('.bsl-pill-btn');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = btn.getAttribute('data-word');
        if (word) this.processUtterance(word, true);
      });
    });
  }

  private hasSpeechUserActivation(): boolean {
    const userActivation =
      typeof navigator !== 'undefined'
        ? (navigator as Navigator & { userActivation?: { hasBeenActive?: boolean; isActive?: boolean } }).userActivation
        : undefined;
    return !userActivation || Boolean(userActivation.hasBeenActive || userActivation.isActive);
  }

  private speakTextNow(cleanText: string) {
    if (!cleanText || !this.voiceEnabled || !isSoundEnabled() || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = this.grammarMode === 'makaton' ? 0.9 : 1.0;
      utterance.pitch = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('[BSL Interpreter] Speech synthesis error:', err);
    }
  }

  private unbindSpeechUnlockListener() {
    if (!this.boundSpeechUnlock || typeof window === 'undefined') return;
    window.removeEventListener('pointerdown', this.boundSpeechUnlock, true);
    window.removeEventListener('keydown', this.boundSpeechUnlock, true);
    this.boundSpeechUnlock = undefined;
  }

  private clearPendingSpeech() {
    this.pendingSpokenUtterance = null;
    this.pendingSpokenAt = 0;
    this.unbindSpeechUnlockListener();
  }

  private ensureSpeechUnlockListener() {
    if (this.boundSpeechUnlock || typeof window === 'undefined') return;
    this.boundSpeechUnlock = () => {
      const queued = this.pendingSpokenUtterance;
      const queuedAt = this.pendingSpokenAt;
      this.clearPendingSpeech();
      const isFresh = queuedAt > 0 && Date.now() - queuedAt <= NativeBslInterpreterElement.QUEUED_SPEECH_TTL_MS;
      if (queued && isFresh && this.isConnected && this.voiceEnabled && isSoundEnabled()) {
        this.speakTextNow(queued);
      }
    };
    window.addEventListener('pointerdown', this.boundSpeechUnlock, { capture: true, passive: true });
    window.addEventListener('keydown', this.boundSpeechUnlock, { capture: true, passive: true });
  }

  private cancelActiveSpeechSynthesis() {
    this.clearPendingSpeech();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch (_) {}
    }
  }

  private applyModeUI(mode: BslGrammarMode, replayLast = false) {
    const modeChanged = this.grammarMode !== mode;
    this.grammarMode = mode;
    const pres = getBslModePresentation(mode);

    if (modeChanged || !replayLast) {
      this.cancelActiveSpeechSynthesis();
      this.lastSpokenSubtitle = '';
      this.returnToRest();
      this.resetHudToStandby();
    }

    if (pres.isAsl && !isAslLexiconLoaded()) {
      void ensureAslLexiconLoaded();
    } else if (pres.isMakaton) {
      void this.ensureMakatonSymbolsLoaded().catch(() => {});
    }

    const titleEl = this.querySelector<HTMLElement>('#bsl-header-title');
    if (titleEl) {
      titleEl.textContent = pres.headerBadgeCompact;
      titleEl.style.color = pres.accentColor;
      titleEl.style.borderColor = pres.accentBorder;
    }
    this.pip.syncPipHeaderControls();

    const hudMode = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-mode');
    if (hudMode) {
      hudMode.textContent = pres.modeBadge;
      hudMode.style.color = pres.accentColor;
    }

    const selectMode = this.queryAvatarElement<HTMLSelectElement>('#bsl-select-mode');
    if (selectMode && selectMode.value !== mode) {
      selectMode.value = mode;
    }
    const pillsRoot = this.queryAvatarElement<HTMLElement>('#bsl-quick-pills');
    if (pillsRoot) {
      pillsRoot.innerHTML = buildBslQuickPillsMarkup(this.grammarMode, getBslQuickSignWords());
      this.bindQuickPillListeners();
    }

    if (replayLast && this.lastUtteranceText) {
      this.processUtterance(this.lastUtteranceText, false);
    }
  }

  private cyclePrimarySignMode() {
    const nextMode: BslGrammarMode =
      this.grammarMode === 'bsl-natural' || this.grammarMode === 'fingerspell' || this.grammarMode === 'sse'
        ? 'makaton'
        : this.grammarMode === 'makaton'
          ? 'asl-natural'
          : 'bsl-natural';
    this.applyModeUI(nextMode, true);
    setSignLanguage(nextMode === 'makaton' ? 'MAKATON' : nextMode === 'asl-natural' ? 'ASL' : 'BSL');
  }

  private bindDomEvents() {
    this.querySelector<HTMLButtonElement>('#bsl-header-title')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cyclePrimarySignMode();
    });

    this.querySelector<HTMLButtonElement>('#bsl-btn-speed')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleReviewSpeed();
    });
    this.querySelectorAll<HTMLButtonElement>('.bsl-speed-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = Number(btn.getAttribute('data-speed'));
        if (raw === 0.5 || raw === 0.75 || raw === 1) this.setReviewSpeed(raw);
      });
    });

    this.querySelector<HTMLButtonElement>('#bsl-btn-pov')?.addEventListener('click', () => this.toggleCameraPov());
    this.querySelector<HTMLButtonElement>('#bsl-btn-compact')?.addEventListener('click', () => this.toggleCompactMode());

    const cornerOrder: BslDockCorner[] = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
    this.querySelector<HTMLButtonElement>('#bsl-btn-corner-cycle')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = cornerOrder.indexOf(this.pip.layoutState.corner || 'bottom-right');
      this.setDockCorner(cornerOrder[(idx + 1) % cornerOrder.length]);
    });
    this.querySelectorAll<HTMLButtonElement>('.bsl-corner-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const corner = btn.getAttribute('data-corner') as BslDockCorner | null;
        if (corner) this.setDockCorner(corner);
      });
    });

    // 360-degree drag-to-orbit on Avatar SVG viewport (springs back to front on release)
    const avatarSvg = this.querySelector<SVGSVGElement>('#bsl-avatar-svg');
    if (avatarSvg) {
      let orbitPointerId: number | null = null;
      let startX = 0;
      let startY = 0;
      let baseYaw = 0;
      let basePitch = 0;
      avatarSvg.style.cursor = 'grab';
      avatarSvg.addEventListener('pointerdown', (e) => {
        this.isOrbitingAvatar = true;
        orbitPointerId = e.pointerId;
        this.orbitYawVel = 0;
        this.orbitPitchVel = 0;
        startX = e.clientX;
        startY = e.clientY;
        baseYaw = this.orbitYawOffset;
        basePitch = this.orbitPitchOffset;
        avatarSvg.style.cursor = 'grabbing';
        try {
          avatarSvg.setPointerCapture?.(e.pointerId);
        } catch (_) {}
      });
      avatarSvg.addEventListener('pointermove', (e) => {
        if (!this.isOrbitingAvatar) return;
        if (orbitPointerId !== null && e.pointerId !== orbitPointerId) return;
        this.orbitYawOffset = Math.max(-150, Math.min(150, baseYaw + (e.clientX - startX) * 0.65));
        this.orbitPitchOffset = Math.max(-45, Math.min(45, basePitch + (e.clientY - startY) * 0.45));
      });
      const stopOrbit = () => {
        if (this.isOrbitingAvatar) {
          this.isOrbitingAvatar = false;
          avatarSvg.style.cursor = 'grab';
          if (orbitPointerId !== null) {
            try {
              if (avatarSvg.hasPointerCapture?.(orbitPointerId)) {
                avatarSvg.releasePointerCapture(orbitPointerId);
              }
            } catch (_) {}
            orbitPointerId = null;
          }
        }
      };
      avatarSvg.addEventListener('pointerup', stopOrbit);
      avatarSvg.addEventListener('pointercancel', stopOrbit);
      avatarSvg.addEventListener('lostpointercapture', stopOrbit);
      avatarSvg.addEventListener('dblclick', () => {
        this.isOrbitingAvatar = false;
        this.orbitYawOffset = 0;
        this.orbitPitchOffset = 0;
        this.orbitYawVel = 0;
        this.orbitPitchVel = 0;
        if (this.focusMode !== 'full') this.setFocusMode('full');
      });
    }

    this.querySelector<HTMLButtonElement>('#bsl-btn-focus')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleFocusMode();
    });
    this.querySelector<HTMLButtonElement>('#bsl-btn-contrast')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleContrastMode();
    });
    this.querySelectorAll<HTMLButtonElement>('.bsl-focus-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-focus');
        if (isValidBslFocusMode(mode)) this.setFocusMode(mode);
      });
    });
    this.querySelectorAll<HTMLButtonElement>('.bsl-contrast-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-contrast');
        if (isValidBslContrastMode(mode)) this.setContrastMode(mode);
      });
    });

    this.querySelector<HTMLButtonElement>('#bsl-btn-voice')?.addEventListener('click', () => {
      toggleVoice();
    });
    this.querySelector<HTMLButtonElement>('#bsl-btn-pip')?.addEventListener('click', () => this.toggleDocumentPiP());
    this.querySelector<HTMLButtonElement>('#bsl-btn-close')?.addEventListener('click', () => {
      setBslEnabled(false);
    });

    this.querySelector<HTMLSelectElement>('#bsl-select-mode')?.addEventListener('change', (e) => {
      const nextMode = (e.target as HTMLSelectElement).value as BslGrammarMode;
      this.applyModeUI(nextMode, true);
      if (nextMode === 'makaton') {
        setSignLanguage('MAKATON');
      } else if (nextMode === 'asl-natural' || nextMode === 'asl-fingerspell') {
        setSignLanguage('ASL');
      } else if (nextMode === 'bsl-natural' || nextMode === 'fingerspell') {
        setSignLanguage('BSL');
      }
    });

    this.querySelector<HTMLButtonElement>('#bsl-btn-options')?.addEventListener('click', () => {
      const btn = this.queryAvatarElement<HTMLButtonElement>('#bsl-btn-options');
      const tray = this.queryAvatarElement<HTMLElement>('#bsl-options-tray');
      if (!btn || !tray) return;
      const isOpen = !tray.hidden;
      tray.hidden = isOpen;
      btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });

    this.bindQuickPillListeners();

    const textForm = this.querySelector<HTMLFormElement>('#bsl-text-form');
    const textInput = this.querySelector<HTMLInputElement>('#bsl-text-input');
    textForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = textInput?.value.trim();
      if (val) {
        this.processUtterance(val, true);
        if (textInput) textInput.value = '';
      }
    });

    this.querySelector<HTMLButtonElement>('#bsl-btn-redock')?.addEventListener('click', () => {
      this.setDockCorner(this.pip.layoutState.corner || 'bottom-right');
    });
    this.querySelector<HTMLButtonElement>('#bsl-pip-notice-return')?.addEventListener('click', () => {
      this.pip.dockBackFromPiP(true);
    });

    this.pip.bindCardDragEvents();
  }

  private subscribeStores() {
    this.unsubscribeVoice = subscribeVoice((enabled) => {
      this.voiceEnabled = enabled;
      if (!enabled) this.clearPendingSpeech();
      const btnVoice = this.querySelector<HTMLButtonElement>('#bsl-btn-voice');
      if (btnVoice) {
        btnVoice.textContent = enabled ? '🔊' : '🔇';
        btnVoice.classList.toggle('is-primary', enabled);
        btnVoice.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        btnVoice.title = enabled ? 'Speech Narration: ON (click to mute)' : 'Speech Narration: Muted (click to enable)';
      }
      this.pip.syncPipHeaderControls();
    });

    this.unsubscribeQuickSignWords = subscribeBslQuickSignWords((words) => {
      const pillsRoot = this.queryAvatarElement<HTMLElement>('#bsl-quick-pills');
      if (pillsRoot) {
        pillsRoot.innerHTML = buildBslQuickPillsMarkup(this.grammarMode, words);
        this.bindQuickPillListeners();
      }
    });

    this.unsubscribeSignLang = subscribeSignLanguage((code) => {
      if (code === 'OFF') {
        this.cancelActiveSpeechSynthesis();
        this.lastSpokenSubtitle = '';
        this.returnToRest();
        this.resetHudToStandby();
      } else if (code === 'MAKATON' && this.grammarMode !== 'makaton') {
        this.applyModeUI('makaton', true);
      } else if (code === 'ASL' && this.grammarMode !== 'asl-natural' && this.grammarMode !== 'asl-fingerspell') {
        this.applyModeUI('asl-natural', true);
      } else if (
        code === 'BSL' &&
        (this.grammarMode === 'makaton' || this.grammarMode === 'asl-natural' || this.grammarMode === 'asl-fingerspell')
      ) {
        this.applyModeUI('bsl-natural', true);
      }
    });

    this.unsubscribeSpeech = subscribeBslSpeech((payload: BslSpeechPayload) => {
      this.pip.pulseConnectionIndicator();
      if (payload.stopSigning) {
        this.lastSpokenSubtitle = '';
        this.returnToRest();
        return;
      }
      if (payload.subtitle) {
        if (payload.subtitle !== this.lastSpokenSubtitle || this.isIdle) {
          this.lastSpokenSubtitle = payload.subtitle;
          this.processUtterance(payload.subtitle, false);
        }
      } else if (payload.word) {
        const hudGloss = this.queryAvatarElement('#bsl-hud-gloss');
        if (hudGloss && !this.isIdle) {
          hudGloss.textContent = `WORD: ${payload.word.toUpperCase()}`;
        }
        if (!this.lastSpokenSubtitle && this.isIdle) {
          this.processUtterance(payload.word, false);
        }
      }
      if (payload.isSpeaking === false) {
        this.lastSpokenSubtitle = '';
        if (this.isIdle && this.currentAnimProgress >= 1.0) {
          this.resetHudToStandby();
        }
      }
    });
  }

  private toggleCameraPov() {
    this.cameraMode = this.cameraMode === 'receiver' ? 'signer' : 'receiver';
    this.orbitYawOffset = 0;
    this.orbitPitchOffset = 0;
    const btnPov = this.queryAvatarElement<HTMLButtonElement>('#bsl-btn-pov');
    if (btnPov) {
      btnPov.textContent = this.cameraMode === 'receiver' ? 'POV: Front' : 'POV: Signer';
    }
    this.pip.syncPipHeaderControls();
  }

  private queryAvatarElement<T extends Element = HTMLElement>(selector: string): T | null {
    if (this.avatarWrapper) {
      const el = this.avatarWrapper.querySelector<T>(selector);
      if (el) return el;
    }
    if (this.pip.pipWindow && this.pip.pipWindow.document) {
      const el = this.pip.pipWindow.document.querySelector<T>(selector);
      if (el) return el;
    }
    return this.querySelector<T>(selector);
  }

  private updateMakatonSymbolCard(pose: BslHandPose | null) {
    const card = this.queryAvatarElement<HTMLElement>('#bsl-makaton-symbol-card');
    if (!card) return;
    if (this.grammarMode !== 'makaton' || !pose || !pose.letter || pose.letter === ' ' || pose.letter === 'REST') {
      card.style.display = 'none';
      return;
    }
    const svgSlot = this.queryAvatarElement<HTMLElement>('#bsl-makaton-symbol-svg');
    const wordSlot = this.queryAvatarElement<HTMLElement>('#bsl-makaton-symbol-word');
    const rawWord = (pose.letter || '').trim().toUpperCase();
    const displayWord = ((pose.label || '').split('•')[1] || rawWord).trim().toLowerCase();

    if (wordSlot) wordSlot.textContent = displayWord;
    card.style.display = 'flex';

    if (svgSlot) {
      if (this.makatonSymbolsMod) {
        svgSlot.innerHTML = this.makatonSymbolsMod.getMakatonSymbolPictogram(rawWord);
      } else {
        svgSlot.textContent = '';
        void this.ensureMakatonSymbolsLoaded()
          .then((mod) => {
            if (!this.isConnected || this.grammarMode !== 'makaton' || this.targetPose !== pose) return;
            const liveSlot = this.queryAvatarElement<HTMLElement>('#bsl-makaton-symbol-svg');
            if (liveSlot) liveSlot.innerHTML = mod.getMakatonSymbolPictogram(rawWord);
          })
          .catch(() => {});
      }
    }
  }

  public processUtterance(text: string, speakAudio: boolean = false) {
    if (!text || typeof text !== 'string') return;
    const cleanText = text.trim();
    if (!cleanText) return;
    this.lastUtteranceText = cleanText;
    this.emitSigningState(true);

    this.clearPendingSpeech();
    if (speakAudio && this.voiceEnabled && isSoundEnabled() && 'speechSynthesis' in window) {
      if (this.hasSpeechUserActivation()) {
        this.speakTextNow(cleanText);
      } else {
        this.pendingSpokenUtterance = cleanText;
        this.pendingSpokenAt = Date.now();
        this.ensureSpeechUnlockListener();
      }
    }

    const seqId = ++this.utteranceSeqId;
    if (this.pendingNanoRaceTimer !== null) {
      window.clearTimeout(this.pendingNanoRaceTimer);
      this.pendingNanoRaceTimer = null;
    }

    const activeMode = this.grammarMode;

    if (activeMode === 'asl-natural' && !isAslLexiconLoaded()) {
      const hudGloss = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-gloss');
      if (hudGloss) hudGloss.textContent = 'ASL: LOADING LEXICON...';
      void ensureAslLexiconLoaded().then(() => {
        if (seqId !== this.utteranceSeqId || this.grammarMode !== 'asl-natural') return;
        const aslBaseline = analyzeAndTransformBslGrammar(cleanText, 'asl-natural');
        this.applyGrammarAnalysis(cleanText, aslBaseline, false);
      });
      return;
    }

    const baseline: BslGrammarAnalysis = analyzeAndTransformBslGrammar(cleanText, activeMode);

    // Optional On-Device Gemini Nano Boost: zero eager download unless user granted AI consent
    const hasAiConsent = getLocalState('ai_model_download_consent') === 'granted';
    if (hasAiConsent) {
      const runWithEnhancer = (mod: NanoBslEnhancerModule) => {
        if (seqId !== this.utteranceSeqId || this.grammarMode !== activeMode) return;
        if (!mod.isNanoBslEnhancementReady() || !mod.shouldEnhanceBslWithNano(cleanText, activeMode, baseline)) {
          this.applyGrammarAnalysis(cleanText, baseline, false);
          return;
        }
        const cached = mod.getCachedNanoBslAnalysis(cleanText, activeMode);
        if (cached) {
          this.applyGrammarAnalysis(cleanText, cached, true);
          return;
        }
        let dispatched = false;
        this.pendingNanoRaceTimer = window.setTimeout(() => {
          this.pendingNanoRaceTimer = null;
          if (!dispatched && seqId === this.utteranceSeqId && this.grammarMode === activeMode) {
            dispatched = true;
            this.applyGrammarAnalysis(cleanText, baseline, false);
          }
        }, 450);

        void mod.enhanceBslWithNano(cleanText, activeMode, baseline, 1800).then((enhanced) => {
          if (this.pendingNanoRaceTimer !== null && seqId === this.utteranceSeqId) {
            window.clearTimeout(this.pendingNanoRaceTimer);
            this.pendingNanoRaceTimer = null;
          }
          if (dispatched || seqId !== this.utteranceSeqId || this.grammarMode !== activeMode) return;
          dispatched = true;
          this.applyGrammarAnalysis(cleanText, enhanced || baseline, Boolean(enhanced));
        });
      };

      if (this.nanoEnhancerMod) {
        runWithEnhancer(this.nanoEnhancerMod);
        return;
      }
      // First utterance while enhancer chunk warms: apply deterministic baseline immediately so signing never waits
      void this.ensureNanoEnhancerLoaded().catch(() => {});
    }

    this.applyGrammarAnalysis(cleanText, baseline, false);
  }

  private applyGrammarAnalysis(cleanText: string, analysis: BslGrammarAnalysis, nanoEnhanced: boolean = false) {
    const pres = getBslModePresentation(this.grammarMode);
    const nanoPrefix = nanoEnhanced ? '✨ ' : '';

    this.currentGloss = analysis.glossSequence || cleanText.toUpperCase();
    this.currentSentenceType = analysis.sentenceType.toUpperCase();
    this.currentNmfText = pres.isMakaton
      ? `SVO Key Words • Lip-read: "${cleanText.slice(0, 18)}"`
      : `Eyebrows: ${analysis.nmfSummary.eyebrows} | Mouth: ${analysis.nmfSummary.mouthCue || 'natural'} | Head: ${analysis.nmfSummary.headTilt}`;

    const nextGlossText = pres.isMakaton
      ? `${nanoPrefix}KEY WORDS: ${this.currentGloss.slice(0, 22)}`
      : pres.isAnyAsl
        ? `ASL: ${this.currentGloss.slice(0, 24)}`
        : `${nanoPrefix}GLOSS: ${this.currentGloss.slice(0, 24)}`;
    this.writeHudGloss(nextGlossText, pres.glossBg);
    this.writeHudNmf(this.currentNmfText);

    if (pres.isMakaton) {
      const signedStages = Array.from(
        new Set(analysis.tokens.filter((t) => t.makatonStage !== undefined).map((t) => `S${t.makatonStage}`))
      );
      this.activeClassifierText = signedStages.length > 0 ? `STAGE ${signedStages.join(',')}` : 'SPEECH ONLY';
    } else {
      const clToken = analysis.tokens.find((t) => t.role === 'classifier-predicate' || t.classifier);
      if (clToken && clToken.classifier) {
        this.activeClassifierText = `CL: ${clToken.classifier.type} (${clToken.aspect || 'normal'})`;
      } else {
        this.activeClassifierText = pres.isAnyAsl ? 'ASL OSV' : nanoEnhanced ? 'NANO BSL-6' : 'CL: NONE';
      }
    }
    this.writeHudCl(this.activeClassifierText, pres.classifierColor);

    if (analysis.stream && analysis.stream.length > 0) {
      this.poseQueue = [...analysis.stream];
      this.isIdle = false;
      this.hasResetIdleHud = false;
      this.advanceToNextPose();
    } else if (pres.isMakaton) {
      this.updateMakatonSymbolCard(null);
      this.returnToRest();
    } else {
      this.emitSigningState(false);
    }
  }

  private snapshotLivePose() {
    this.currentPose = {
      ...this.targetPose,
      targetTip: { ...this.liveTip },
      targetKnuckle: { ...this.liveKnuckle },
      targetWrist: { ...this.liveWrist },
    };
    this.prevBaseForearm = { ...this.liveBaseForearm };
    this.prevBaseWrist = { ...this.liveBaseWrist };
    this.prevBaseKnuckle = { ...this.liveBaseKnuckle };
    this.prevBasePalm = { ...this.liveBasePalm };
    this.prevBaseTip = { ...this.liveBaseTip };
    this.prevRoleYaw = this.liveRoleYaw;
    this.prevRolePitch = this.liveRolePitch;
    this.prevFacialMorph = this.liveFacialMorph;
  }

  private resetHudToStandby() {
    const pres = getBslModePresentation(this.grammarMode);
    this.currentGloss = 'READY';
    this.currentSentenceType = 'STANDBY';
    this.currentNmfText = pres.standbyNmf;
    this.activeClassifierText = pres.standbyClassifier;
    this.writeHudGloss(pres.standbyGloss, pres.glossBg);
    this.writeHudNmf(this.currentNmfText);
    this.writeHudCl(this.activeClassifierText, pres.classifierColor);
    this.updateMakatonSymbolCard(null);
    this.updateRegionalVariantBadge(null);
    this.hasResetIdleHud = true;
  }

  public returnToRest() {
    this.utteranceSeqId++;
    this.clearPendingSpeech();
    if (this.pendingNanoRaceTimer !== null) {
      window.clearTimeout(this.pendingNanoRaceTimer);
      this.pendingNanoRaceTimer = null;
    }
    this.poseQueue = [];
    this.emitSigningState(false);
    this.updateMakatonSymbolCard(null);
    this.updateRegionalVariantBadge(null);
    if (this.isIdle && this.targetPose.letter === 'REST') {
      if (this.currentAnimProgress >= 1.0) this.resetHudToStandby();
      return;
    }
    this.snapshotLivePose();
    this.targetPose = this.createRestPose();
    this.currentPoseDuration = 320;
    this.currentPoseStartTime = performance.now();
    this.currentAnimProgress = 0;
    this.holdRemaining = 0;
    this.isIdle = true;
    this.hasResetIdleHud = false;
  }

  private advanceToNextPose() {
    this.snapshotLivePose();

    if (this.poseQueue.length === 0) {
      this.emitSigningState(false);
      this.updateMakatonSymbolCard(null);
      this.updateRegionalVariantBadge(null);
      this.targetPose = this.createRestPose();
      this.currentPoseDuration = 340;
      this.currentPoseStartTime = performance.now();
      this.currentAnimProgress = 0;
      this.holdRemaining = 0;
      this.isIdle = true;
      this.hasResetIdleHud = false;
      return;
    }

    this.targetPose = this.poseQueue.shift()!;
    const pres = getBslModePresentation(this.grammarMode);
    const isBoundary = this.targetPose.letter === ' ';
    const speedScale = 1 / (this.reviewSpeed || 1);

    if (pres.isMakaton) {
      this.currentPoseDuration = Math.round(
        (isBoundary ? 260 : this.targetPose.hold ? Math.max(480, this.targetPose.hold + 280) : 540) * speedScale
      );
      this.holdRemaining = Math.round(
        (isBoundary ? 140 : Math.max(240, (this.targetPose.hold || 120) + 120)) * speedScale
      );
    } else {
      this.currentPoseDuration = Math.round(
        (isBoundary ? 190 : this.targetPose.hold ? Math.max(240, this.targetPose.hold + 150) : 360) * speedScale
      );
      this.holdRemaining = Math.round((isBoundary ? 30 : this.targetPose.hold || 60) * speedScale);
    }

    this.currentPoseStartTime = performance.now();
    this.currentAnimProgress = 0;
    this.isIdle = false;
    this.hasResetIdleHud = false;

    this.updateMakatonSymbolCard(isBoundary ? null : this.targetPose);
    this.updateRegionalVariantBadge(isBoundary ? null : this.targetPose.letter || this.targetPose.nmf?.mouth);

    if (!isBoundary) {
      this.writeHudGloss(
        pres.isMakaton
          ? `KEY WORD: ${this.targetPose.label || this.targetPose.letter}`
          : pres.isAnyAsl
            ? `ASL: ${this.targetPose.label || this.targetPose.letter}`
            : `SIGN: ${this.targetPose.label || this.targetPose.letter}`
      );
    }

    if (!isBoundary && !pres.isMakaton && this.targetPose.nmf) {
      const brows = this.targetPose.nmf.eyebrows || 'neutral';
      const mouth = this.targetPose.nmf.mouth || 'natural';
      const tilt = this.targetPose.nmf.headTilt || 'neutral';
      this.currentNmfText = `Brows: ${brows} | Mouth: ${mouth} | Head: ${tilt}`;
      this.writeHudNmf(this.currentNmfText);
    }
  }

  private stopAnimationLoop() {
    if (this.animationFrameId !== null) {
      const targetWin = this.animationFrameWindow || window;
      try {
        if (typeof targetWin.cancelAnimationFrame === 'function') {
          targetWin.cancelAnimationFrame(this.animationFrameId);
        } else {
          window.cancelAnimationFrame(this.animationFrameId);
        }
      } catch (_) {
        try {
          window.cancelAnimationFrame(this.animationFrameId);
        } catch (_) {}
      }
      this.animationFrameId = null;
      this.animationFrameWindow = null;
    }
  }

  private startAnimationLoop() {
    this.stopAnimationLoop();
    this.lastFrameTimestamp = performance.now();
    const scheduleNext = (cb: FrameRequestCallback) => {
      if (this.pip.pipWindow && this.pip.pipWindow.closed) {
        this.pip.dockBackFromPiP(false);
        return;
      }
      const usePip = Boolean(
        this.pip.pipWindow && !this.pip.pipWindow.closed && typeof this.pip.pipWindow.requestAnimationFrame === 'function'
      );
      const win = usePip ? this.pip.pipWindow! : window;
      this.animationFrameWindow = win;
      try {
        this.animationFrameId = win.requestAnimationFrame(cb);
      } catch (_) {
        this.animationFrameWindow = window;
        this.animationFrameId = window.requestAnimationFrame(cb);
      }
    };
    const loop = () => {
      try {
        const now = performance.now();
        const hasOpenPip = this.pip.isPoppedOut();
        const tabHidden = typeof document !== 'undefined' && document.hidden && !hasOpenPip;
        if (!tabHidden) {
          const isRestingIdle =
            this.isIdle &&
            this.currentAnimProgress >= 1.0 &&
            this.hasResetIdleHud &&
            !this.isOrbitingAvatar &&
            this.orbitYawOffset === 0 &&
            this.orbitPitchOffset === 0 &&
            this.orbitYawVel === 0 &&
            this.orbitPitchVel === 0 &&
            this.eyeBlinkProgress === 0 &&
            now < this.nextBlinkTime;
          if (!isRestingIdle || now - this.lastFrameTimestamp >= 80) {
            this.updateAvatar(now);
          }
        }
      } catch (err) {
        console.warn('[BSL Interpreter] Frame update recovered:', err);
      }
      scheduleNext(loop);
    };
    scheduleNext(loop);
  }

  private updateAvatar(now: number) {
    const dt = this.lastFrameTimestamp > 0 ? Math.min(84, Math.max(4, now - this.lastFrameTimestamp)) : 16.6;
    this.lastFrameTimestamp = now;

    const svg = this.queryAvatarElement<SVGSVGElement>('#bsl-avatar-svg');
    if (!svg) return;

    if (
      !this.isOrbitingAvatar &&
      (this.orbitYawOffset !== 0 || this.orbitPitchOffset !== 0 || this.orbitYawVel !== 0 || this.orbitPitchVel !== 0)
    ) {
      this.orbitYawVel = (this.orbitYawVel - this.orbitYawOffset * 0.16) * 0.74;
      this.orbitPitchVel = (this.orbitPitchVel - this.orbitPitchOffset * 0.16) * 0.74;
      this.orbitYawOffset += this.orbitYawVel;
      this.orbitPitchOffset += this.orbitPitchVel;
      if (Math.abs(this.orbitYawOffset) < 0.08 && Math.abs(this.orbitYawVel) < 0.08) {
        this.orbitYawOffset = 0;
        this.orbitYawVel = 0;
      }
      if (Math.abs(this.orbitPitchOffset) < 0.08 && Math.abs(this.orbitPitchVel) < 0.08) {
        this.orbitPitchOffset = 0;
        this.orbitPitchVel = 0;
      }
    }

    if (stepBslViewportCamera(this.liveViewportCam, this.focusMode, dt)) {
      this.applyViewportTransformToStage(false);
    }

    let progress = 1.0;
    if (this.currentPoseDuration > 0 && this.currentPoseStartTime > 0) {
      const elapsed = Math.max(0, now - this.currentPoseStartTime);
      progress = Math.min(1.0, elapsed / this.currentPoseDuration);
    }

    if (progress >= 1.0 && !this.isIdle) {
      if (this.holdRemaining > 0) {
        this.holdRemaining -= dt;
      } else {
        this.advanceToNextPose();
        progress = 0.0;
      }
    }

    this.currentAnimProgress = progress;
    if (this.isIdle && progress >= 1.0 && !this.hasResetIdleHud) {
      this.resetHudToStandby();
    }

    const easeType = this.targetPose.ease || (this.isIdle ? 'spring' : 'smooth');
    const easeT = evaluateBslEase(easeType, progress);
    const idleBreathY = this.isIdle && progress >= 1.0 ? Math.sin(now * 0.0026) * 1.4 : 0;

    const activeShape = this.targetPose.shape || 'flat-closed';
    const activePalm = this.targetPose.palm || 'in';
    const activeNmf = this.targetPose.nmf || { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' };

    const isTargetFaceAnchored = Boolean(this.targetPose.anchor && HEAD_TRACKED_LANDMARKS.has(this.targetPose.anchor));
    const isPrevFaceAnchored = Boolean(this.currentPose.anchor && HEAD_TRACKED_LANDMARKS.has(this.currentPose.anchor));
    const headTrackWeight =
      isTargetFaceAnchored && isPrevFaceAnchored
        ? 1.0
        : isTargetFaceAnchored
          ? easeT
          : isPrevFaceAnchored
            ? 1.0 - easeT
            : 0;
    const headTilt =
      headTrackWeight > 0.001 ? computeHeadTiltOffset(activeNmf, this.currentAnimProgress) : { x: 0, y: 0 };
    const headTrackX = headTilt.x * headTrackWeight;
    const headTrackY = headTilt.y * headTrackWeight;

    const rawTip = this.lerpRaw3D(this.currentPose.targetTip, this.targetPose.targetTip, easeT);
    const rawKnuckle = this.lerpRaw3D(this.currentPose.targetKnuckle, this.targetPose.targetKnuckle, easeT);
    const rawWrist = this.lerpRaw3D(this.currentPose.targetWrist, this.targetPose.targetWrist, easeT);
    const tip: Point3D = { x: rawTip.x + headTrackX, y: rawTip.y + idleBreathY + headTrackY, z: rawTip.z };
    const knuckle: Point3D = { x: rawKnuckle.x + headTrackX, y: rawKnuckle.y + idleBreathY + headTrackY, z: rawKnuckle.z };
    const wrist: Point3D = { x: rawWrist.x + headTrackX * 0.75, y: rawWrist.y + idleBreathY + headTrackY * 0.75, z: rawWrist.z };
    this.liveTip = tip;
    this.liveKnuckle = knuckle;
    this.liveWrist = wrist;

    let baseMode: BslBaseHandMode = this.targetPose.baseHandMode || 'rest';
    if (!this.targetPose.baseHandMode) {
      const letter = this.targetPose.letter;
      const isAslMode = this.grammarMode === 'asl-natural' || this.grammarMode === 'asl-fingerspell';
      if (!isAslMode && (this.targetPose.isVowel || (letter && letter.length === 1 && letter >= 'A' && letter <= 'Z'))) {
        baseMode = letter === 'B' || letter === 'W' ? 'mirror' : letter === 'G' ? 'base-hold' : 'vowel-board';
      } else if (!this.isIdle) {
        const wordClean = (this.targetPose.label || '').toUpperCase();
        if (
          wordClean.includes('PRAY') || wordClean.includes('CHURCH') || wordClean.includes('EQUAL') ||
          wordClean.includes('WHAT') || wordClean.includes('SCIENCE') || wordClean.includes('BIBLE') ||
          wordClean.includes('FORCE') || wordClean.includes('PEACE') || wordClean.includes('LOVE')
        ) {
          baseMode = 'mirror';
        } else {
          baseMode = 'rest';
        }
      } else {
        baseMode = 'rest';
      }
    }

    const cam = this.cameraConfigs[this.cameraMode];
    const originX = 120;
    const originY = 120;

    if (now > this.nextBlinkTime) {
      this.eyeBlinkProgress = 1.0;
      this.nextBlinkTime = now + 2500 + Math.random() * 3000;
    }
    if (this.eyeBlinkProgress > 0) {
      this.eyeBlinkProgress = Math.max(0, this.eyeBlinkProgress - 0.12);
    }

    const targetRoleYaw = activeNmf.roleShift?.yaw || 0;
    const targetRolePitch = activeNmf.roleShift?.elevation === 'high' ? -4 : activeNmf.roleShift?.elevation === 'low' ? 4 : 0;
    const roleYaw = this.prevRoleYaw + (targetRoleYaw - this.prevRoleYaw) * easeT;
    const rolePitch = this.prevRolePitch + (targetRolePitch - this.prevRolePitch) * easeT;
    this.liveRoleYaw = roleYaw;
    this.liveRolePitch = rolePitch;

    const activeCam = {
      yaw: cam.yaw + (this.cameraMode === 'receiver' ? -roleYaw : roleYaw) + this.orbitYawOffset,
      pitch: cam.pitch + rolePitch + this.orbitPitchOffset,
      distance: cam.distance,
      fov: cam.fov,
    };

    const normDom = normalizeHandSegmentPoints(wrist, knuckle, tip);
    const rightArmIk = solveBslArmIk3D('right', normDom.wrist, this.rightArmIkOut);
    const leftArmIk = solveBslArmIk3D('left', this.liveBaseWrist, this.leftArmIkOut);

    const targetFacialMorph = buildFacialMorphStateFromNmf(activeNmf, this.currentAnimProgress, this.isIdle);
    const liveFacialMorph = lerpFacialMorphState(this.prevFacialMorph, targetFacialMorph, easeT);
    this.liveFacialMorph = liveFacialMorph;

    const frameRes = this.svgRig.renderFrame(svg, {
      cam: activeCam,
      ox: originX,
      oy: originY,
      grammarMode: this.grammarMode,
      leftElbow3D: leftArmIk.elbow,
      rightElbow3D: rightArmIk.elbow,
      leftShoulder3D: leftArmIk.shoulder,
      rightShoulder3D: rightArmIk.shoulder,
      nmf: activeNmf,
      facialMorph: liveFacialMorph,
      currentAnimProgress: this.currentAnimProgress,
      eyeBlinkProgress: this.eyeBlinkProgress,
      isIdle: this.isIdle,
      wrist,
      knuckle,
      tip,
      prevShape: this.currentPose.shape,
      activeShape,
      prevPalm: this.currentPose.palm,
      activePalm,
      baseMode,
      easeT,
      idleBreathY,
      targetPose: this.targetPose,
      prevBaseWrist: this.prevBaseWrist,
      prevBaseKnuckle: this.prevBaseKnuckle,
      prevBasePalm: this.prevBasePalm,
      prevBaseTip: this.prevBaseTip,
    });

    this.liveBaseForearm = frameRes.liveBaseForearm;
    this.liveBaseWrist = frameRes.liveBaseWrist;
    this.liveBaseKnuckle = frameRes.liveBaseKnuckle;
    this.liveBasePalm = frameRes.liveBasePalm;
    this.liveBaseTip = frameRes.liveBaseTip;
  }
}

// Custom Element Registration
if (!customElements.get('native-bsl-interpreter')) {
  customElements.define('native-bsl-interpreter', NativeBslInterpreterElement);
}

export const NativeBslInterpreter = NativeBslInterpreterElement;
export default NativeBslInterpreterElement;
