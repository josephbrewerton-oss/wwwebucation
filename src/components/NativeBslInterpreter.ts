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
 * 3. Makaton Key Word Signing mode (spoken English chronological order, SEN clarity).
 * 4. Dual-Perspective Camera: Receiver POV (front-facing) and Signer POV (1st-person acquisition).
 * 5. Native Browser Document Picture-in-Picture (documentPictureInPicture API) uncoupling
 *    into an always-on-top desktop window while preserving the 60 FPS rendering loop.
 * 6. Integrated Speech Synthesis audio toggle with bslGlobalStore synchronization.
 */

import {
  Point3D,
  BslHandPose,
  BslNmf,
  BslBaseHandMode,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  evaluateBslEase,
} from '../utils/bslAlphabet';
import {
  analyzeAndTransformBslGrammar,
  BslGrammarMode,
  BslGrammarAnalysis,
} from '../utils/bslGrammarEngine';
import { ensureAslLexiconLoaded, isAslLexiconLoaded } from '../utils/aslLexicon';
import { computeHeadTiltOffset, HEAD_TRACKED_LANDMARKS } from '../utils/bslAnatomy';
import {
  isNanoBslEnhancementReady,
  shouldEnhanceBslWithNano,
  getCachedNanoBslAnalysis,
  enhanceBslWithNano,
} from '../utils/nanoBslEnhancer';
import {
  buildBslInterpreterShellHtml,
  buildBslQuickPillsMarkup,
  getMakatonSymbolPictogram,
} from './bsl/bslInterpreterTemplate';
import { BslRetainedSvgRig } from './bsl/bslRetainedSvgRig';
import {
  BslContrastMode,
  BslFocusMode,
  BslViewportCameraState,
  BSL_CONTRAST_PRESETS,
  BSL_FOCUS_PRESETS,
  BSL_STAGE_CENTER_X,
  BSL_STAGE_CENTER_Y,
  buildBslViewportTransform,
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
  BslSpeechPayload,
} from '../services/bslGlobalStore';
import { isSoundEnabled } from '../services/soundHaptics';
import { getLocalJson, setLocalJson } from '../services/localStateStore';

type BslDockCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

type BslReviewSpeed = 1 | 0.75 | 0.5;

interface BslPipLayoutState {
  mode: 'docked' | 'floating';
  corner: BslDockCorner;
  compact: boolean;
  reviewSpeed?: BslReviewSpeed;
  contrastMode?: BslContrastMode;
  focusMode?: BslFocusMode;
  left?: number;
  top?: number;
}

const BSL_PIP_LAYOUT_STORAGE_KEY = 'stj_bsl_pip_layout';

// High-frequency UK BSL signs with well-known regional lexical variation across the UK
// (e.g. London/South, Scotland, Manchester, Bristol, Northern England, Northern Ireland)
const UK_BSL_REGIONAL_VARIANTS = new Set<string>([
  'RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'PURPLE', 'PINK', 'BROWN', 'BLACK', 'WHITE', 'GREY',
  'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
  'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY',
  'MUM', 'MOTHER', 'DAD', 'FATHER', 'BROTHER', 'SISTER', 'FRIEND', 'SCHOOL', 'HOME',
  'WATER', 'MILK', 'BREAD', 'APPLE', 'CAKE', 'DOG', 'CAT', 'BIRD', 'MORNING', 'NIGHT', 'TOMORROW', 'YESTERDAY',
]);

export class NativeBslInterpreterElement extends HTMLElement {
  // PiP and Window state
  private pipWindow: Window | null = null;
  private stageHostContainer: HTMLElement | null = null;
  private avatarWrapper: HTMLElement | null = null;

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
  private pipWatchdogId: number | null = null;
  private lastFrameTimestamp = 0;
  private currentPose: BslHandPose;
  private targetPose: BslHandPose;
  private poseQueue: BslHandPose[] = [];
  private currentPoseStartTime = 0;
  private currentPoseDuration = 380; // ms per sign keyframe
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

  // Subscriptions
  private unsubscribeSpeech?: () => void;
  private unsubscribeVoice?: () => void;
  private unsubscribeSignLang?: () => void;

  // PiP Docking & Drag State
  private layoutState: BslPipLayoutState = {
    mode: 'docked',
    corner: 'bottom-right',
    compact: true,
  };
  private isPointerDownHeader = false;
  private isDraggingCard = false;
  private isFloatingPopout = false;
  private activeDragPointerId: number | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragInitialLeft = 0;
  private dragInitialTop = 0;
  private boundPointerMove?: (e: PointerEvent) => void;
  private boundPointerUp?: (e: PointerEvent) => void;
  private boundWindowResize?: () => void;
  private boundSpeechUnlock?: () => void;
  private boundRouteChange?: () => void;

  // Blinking & Idle Breathing
  private eyeBlinkProgress = 0;
  private nextBlinkTime = 0;
  private lastBroadcastSigning = false;

  private emitSigningState(signing: boolean) {
    const next = Boolean(signing);
    if (next === this.lastBroadcastSigning) return;
    this.lastBroadcastSigning = next;
    broadcastBslSigningState(next);
  }

  constructor() {
    super();
    this.currentPose = this.createRestPose();
    this.targetPose = this.createRestPose();
  }

  connectedCallback() {
    if (this.dataset.reparenting === '1') {
      delete this.dataset.reparenting;
      this.applyPipLayout();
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
    }
    this.loadSavedLayout();
    this.render();
    this.applyPipLayout();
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
    this.stopPipWatchdog();
    this.stopAnimationLoop();
    this.unsubscribeSpeech?.();
    this.unsubscribeVoice?.();
    this.unsubscribeSignLang?.();
    if (this.boundPointerMove) {
      window.removeEventListener('pointermove', this.boundPointerMove);
      this.boundPointerMove = undefined;
    }
    if (this.boundPointerUp) {
      window.removeEventListener('pointerup', this.boundPointerUp);
      window.removeEventListener('pointercancel', this.boundPointerUp);
      this.boundPointerUp = undefined;
    }
    if (this.boundWindowResize) {
      window.removeEventListener('resize', this.boundWindowResize);
      this.boundWindowResize = undefined;
    }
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
    if (this.pipWindow) {
      this.dockBackFromPiP(true);
    }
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

  private loadSavedLayout() {
    const saved = getLocalJson<Partial<BslPipLayoutState>>(BSL_PIP_LAYOUT_STORAGE_KEY);
    if (!saved || typeof saved !== 'object') return;
    const validCorners: BslDockCorner[] = ['bottom-right', 'bottom-left', 'top-right', 'top-left'];
    if (saved.corner && validCorners.includes(saved.corner)) {
      this.layoutState.corner = saved.corner;
    }
    if (typeof saved.compact === 'boolean') {
      this.layoutState.compact = saved.compact;
    }
    if (saved.reviewSpeed === 0.5 || saved.reviewSpeed === 0.75 || saved.reviewSpeed === 1) {
      this.reviewSpeed = saved.reviewSpeed;
      this.layoutState.reviewSpeed = saved.reviewSpeed;
    }
    if (isValidBslContrastMode(saved.contrastMode)) {
      this.contrastMode = saved.contrastMode;
      this.layoutState.contrastMode = saved.contrastMode;
    }
    if (isValidBslFocusMode(saved.focusMode)) {
      this.focusMode = saved.focusMode;
      this.layoutState.focusMode = saved.focusMode;
      const preset = BSL_FOCUS_PRESETS[saved.focusMode];
      this.liveViewportCam.zoom = preset.zoom;
      this.liveViewportCam.cx = preset.cx;
      this.liveViewportCam.cy = preset.cy;
    }
    if (
      saved.mode === 'floating' &&
      typeof saved.left === 'number' &&
      Number.isFinite(saved.left) &&
      typeof saved.top === 'number' &&
      Number.isFinite(saved.top)
    ) {
      this.layoutState.mode = 'floating';
      this.layoutState.left = saved.left;
      this.layoutState.top = saved.top;
    } else {
      this.layoutState.mode = 'docked';
    }
  }

  private saveLayout() {
    setLocalJson(BSL_PIP_LAYOUT_STORAGE_KEY, this.layoutState);
  }

  private getHeaderClearancePx(): number {
    if (typeof document === 'undefined') return 108;
    const header = document.getElementById('persistent-header-group');
    if (header) {
      const rect = header.getBoundingClientRect();
      if (rect && Number.isFinite(rect.bottom) && rect.bottom > 40) {
        return Math.max(88, Math.ceil(rect.bottom) + 8);
      }
    }
    return 108;
  }

  private computeClampedFloatingCoords(rawLeft: number, rawTop: number): { left: number; top: number } {
    const isCompact = this.layoutState.compact;
    const floatingCard = this.querySelector<HTMLElement>('#bsl-floating-card');
    const minTop = this.getHeaderClearancePx();
    const cardW = isCompact ? 248 : 300;
    const estimatedCardH = isCompact ? 286 : 454;
    const measuredH = floatingCard && floatingCard.offsetHeight > 40 ? floatingCard.offsetHeight : estimatedCardH;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const maxLeft = Math.max(8, vw - cardW - 8);
    const maxTop = Math.max(minTop, vh - Math.min(measuredH, vh - minTop - 12) - 12);
    return {
      left: Math.max(8, Math.min(maxLeft, rawLeft)),
      top: Math.max(minTop, Math.min(maxTop, rawTop)),
    };
  }

  private applyPipLayout() {
    // Read header clearance BEFORE mutating any DOM styles (zero forced reflow)
    const topOffset = this.getHeaderClearancePx();
    const floatingCard = this.querySelector<HTMLElement>('#bsl-floating-card');
    const stageContainer = this.querySelector<HTMLElement>('#bsl-stage-container');
    const pipDockedNotice = this.querySelector<HTMLElement>('#bsl-pip-docked-notice');
    const deck = this.queryAvatarElement<HTMLElement>('#bsl-interactive-deck');
    const titleEl = this.querySelector<HTMLElement>('#bsl-header-title');
    const povBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-pov');
    const voiceBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-voice');
    const compactBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-compact');
    const redockBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-redock');

    const isCompact = this.layoutState.compact;
    const isPoppedOut = Boolean(this.pipWindow && !this.pipWindow.closed);
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const cardW = isCompact ? 248 : 300;
    const maxAllowedStageH = Math.max(185, vh - (isCompact ? 110 : 140));
    const stageH = Math.min(isCompact ? 248 : 396, maxAllowedStageH);

    if (floatingCard) {
      floatingCard.style.width = `${cardW}px`;
      floatingCard.setAttribute('data-dock-corner', this.layoutState.mode === 'floating' ? 'floating' : this.layoutState.corner);

      if (this.layoutState.mode === 'floating' && typeof this.layoutState.left === 'number' && typeof this.layoutState.top === 'number') {
        const clamped = this.computeClampedFloatingCoords(this.layoutState.left, this.layoutState.top);
        this.layoutState.left = clamped.left;
        this.layoutState.top = clamped.top;
        floatingCard.style.left = `${clamped.left}px`;
        floatingCard.style.top = `${clamped.top}px`;
        floatingCard.style.right = 'auto';
        floatingCard.style.bottom = 'auto';
      } else {
        const c = this.layoutState.corner;
        const edgeOffset = 12;
        if (c === 'top-left') {
          floatingCard.style.top = `${topOffset}px`;
          floatingCard.style.left = `${edgeOffset}px`;
          floatingCard.style.right = 'auto';
          floatingCard.style.bottom = 'auto';
        } else if (c === 'top-right') {
          floatingCard.style.top = `${topOffset}px`;
          floatingCard.style.right = `${edgeOffset}px`;
          floatingCard.style.left = 'auto';
          floatingCard.style.bottom = 'auto';
        } else if (c === 'bottom-left') {
          floatingCard.style.bottom = `${edgeOffset}px`;
          floatingCard.style.left = `${edgeOffset}px`;
          floatingCard.style.top = 'auto';
          floatingCard.style.right = 'auto';
        } else {
          floatingCard.style.bottom = `${edgeOffset}px`;
          floatingCard.style.right = `${edgeOffset}px`;
          floatingCard.style.top = 'auto';
          floatingCard.style.left = 'auto';
        }
      }
    }

    if (stageContainer) {
      stageContainer.style.display = isPoppedOut ? 'none' : 'flex';
      stageContainer.style.height = `${stageH}px`;
    }
    if (pipDockedNotice) {
      pipDockedNotice.style.display = isPoppedOut ? 'flex' : 'none';
    }
    if (deck) {
      deck.style.display = (isCompact && !isPoppedOut) ? 'none' : 'flex';
    }
    if (titleEl) {
      const isMakaton = this.grammarMode === 'makaton';
      const isAsl = this.grammarMode === 'asl-natural';
      const isAslSpell = this.grammarMode === 'asl-fingerspell';
      const isSpell = this.grammarMode === 'fingerspell';
      titleEl.textContent = isMakaton
        ? (isCompact ? '🤝 MAKATON' : '🤝 MAKATON (KEY WORD)')
        : isAsl
        ? (isCompact ? '🇺🇸 ASL' : '🇺🇸 ASL (AMERICAN OSV)')
        : isAslSpell
        ? (isCompact ? '🇺🇸 A–Z' : '🇺🇸 ASL FINGERSPELL')
        : isSpell
        ? (isCompact ? '🔤 A–Z' : '🔤 FINGERSPELLING')
        : (isCompact ? '🇬🇧 BSL L6' : '🇬🇧 BSL LEVEL 6 (OSV)');
      titleEl.style.color = isMakaton ? '#34d399' : (isAsl || isAslSpell) ? '#818cf8' : isSpell ? '#fbbf24' : '#38bdf8';
      titleEl.style.borderColor = isMakaton ? 'rgba(52,211,153,0.45)' : (isAsl || isAslSpell) ? 'rgba(129,140,248,0.5)' : isSpell ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.45)';
    }
    if (povBtn) {
      povBtn.textContent = this.cameraMode === 'receiver'
        ? (isCompact ? 'POV' : 'POV: Front')
        : (isCompact ? '1P' : 'POV: Signer');
    }
    if (voiceBtn) {
      voiceBtn.textContent = this.voiceEnabled
        ? (isCompact ? '🔊' : '🔊 Audio')
        : (isCompact ? '🔇' : '🔇 Mute');
    }
    if (compactBtn) {
      compactBtn.textContent = isCompact ? '⊞' : '⊟';
      compactBtn.title = isCompact ? 'Expand signing deck' : 'Compact In-Vision mode';
      compactBtn.setAttribute('aria-label', compactBtn.title);
    }
    if (redockBtn) {
      redockBtn.style.display = this.layoutState.mode === 'floating' ? 'inline-flex' : 'none';
    }
    const pipBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-pip');
    if (pipBtn) {
      const activePopout = isPoppedOut || (this.isFloatingPopout && this.layoutState.mode === 'floating');
      pipBtn.style.background = activePopout ? '#0284c7' : '#1e293b';
      pipBtn.style.color = activePopout ? '#ffffff' : '#38bdf8';
      pipBtn.title = activePopout
        ? 'Dock BSL Avatar Back to Corner'
        : 'Pop-out / Undock BSL Window';
    }

    const cornerBtns = this.querySelectorAll<HTMLButtonElement>('.bsl-corner-btn');
    cornerBtns.forEach((btn) => {
      const c = btn.getAttribute('data-corner');
      const isActive = this.layoutState.mode === 'docked' && c === this.layoutState.corner;
      btn.style.background = isActive ? '#0369a1' : '#1e293b';
      btn.style.borderColor = isActive ? '#38bdf8' : '#334155';
      btn.style.color = isActive ? '#ffffff' : '#cbd5e1';
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    this.syncSpeedControlsUI();
    this.syncAccessibilityControlsUI();
    this.applyContrastFilterToStage();
    this.applyViewportTransformToStage(true);
  }

  private setReviewSpeed(speed: BslReviewSpeed) {
    this.reviewSpeed = speed;
    this.layoutState.reviewSpeed = speed;
    this.syncSpeedControlsUI();
    this.saveLayout();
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
      headerSpeedBtn.style.background = this.reviewSpeed < 1 ? '#854d0e' : '#1e293b';
      headerSpeedBtn.style.borderColor = this.reviewSpeed < 1 ? '#facc15' : '#334155';
      headerSpeedBtn.style.color = this.reviewSpeed < 1 ? '#fef9c3' : '#fde047';
    }
    const speedBtns = this.querySelectorAll<HTMLButtonElement>('.bsl-speed-btn');
    speedBtns.forEach((btn) => {
      const val = Number(btn.getAttribute('data-speed'));
      const active = val === this.reviewSpeed;
      btn.style.background = active ? '#854d0e' : '#1e293b';
      btn.style.borderColor = active ? '#facc15' : '#334155';
      btn.style.color = active ? '#fef9c3' : '#cbd5e1';
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  public setContrastMode(mode: BslContrastMode) {
    if (!isValidBslContrastMode(mode)) return;
    this.contrastMode = mode;
    this.layoutState.contrastMode = mode;
    this.applyContrastFilterToStage();
    this.syncAccessibilityControlsUI();
    this.saveLayout();
  }

  public cycleContrastMode() {
    this.setContrastMode(getNextBslContrastMode(this.contrastMode));
  }

  public setFocusMode(mode: BslFocusMode) {
    if (!isValidBslFocusMode(mode)) return;
    this.focusMode = mode;
    this.layoutState.focusMode = mode;
    this.syncAccessibilityControlsUI();
    this.saveLayout();
  }

  public cycleFocusMode() {
    this.setFocusMode(getNextBslFocusMode(this.focusMode));
  }

  private applyContrastFilterToStage() {
    const preset = BSL_CONTRAST_PRESETS[this.contrastMode] || BSL_CONTRAST_PRESETS.none;
    const stage = this.queryAvatarElement<SVGGElement>('#bsl-viewport-stage');
    if (stage) {
      if (preset.stageFilter) {
        stage.setAttribute('filter', preset.stageFilter);
      } else {
        stage.removeAttribute('filter');
      }
    }
    const bodyLayer = this.queryAvatarElement<SVGGElement>('#bsl-layer-body');
    if (bodyLayer) {
      if (preset.bodyOpacity && preset.bodyOpacity !== '1') {
        bodyLayer.setAttribute('opacity', preset.bodyOpacity);
      } else {
        bodyLayer.removeAttribute('opacity');
      }
    }
    this.svgRig.setHandFilter(preset.handFilter);
  }

  private applyViewportTransformToStage(force = false) {
    const nextTransform = buildBslViewportTransform(this.liveViewportCam);
    if (!force && nextTransform === this.lastViewportTransformAttr) return;
    const stage = this.queryAvatarElement<SVGGElement>('#bsl-viewport-stage');
    if (!stage) return;
    this.lastViewportTransformAttr = nextTransform;
    if (nextTransform) {
      stage.setAttribute('transform', nextTransform);
    } else {
      stage.removeAttribute('transform');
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
      btnFocus.style.background = zoomed ? '#0369a1' : '#1e293b';
      btnFocus.style.borderColor = zoomed ? '#38bdf8' : '#334155';
      btnFocus.style.color = zoomed ? '#ffffff' : '#cbd5e1';
      btnFocus.setAttribute('aria-pressed', zoomed ? 'true' : 'false');
    }

    const btnContrast = this.queryAvatarElement<HTMLButtonElement>('#bsl-btn-contrast');
    if (btnContrast) {
      const filtered = this.contrastMode !== 'none';
      btnContrast.textContent = `◐ ${contrastPreset.shortLabel}`;
      btnContrast.title = `Optical Clarity: ${contrastPreset.label} — ${contrastPreset.description}`;
      btnContrast.style.background = filtered ? '#065f46' : '#1e293b';
      btnContrast.style.borderColor = filtered ? '#34d399' : '#334155';
      btnContrast.style.color = filtered ? '#ecfdf5' : '#cbd5e1';
      btnContrast.setAttribute('aria-pressed', filtered ? 'true' : 'false');
    }

    const deckRoot = this.queryAvatarElement<HTMLElement>('#bsl-interactive-deck') || this;
    deckRoot.querySelectorAll<HTMLButtonElement>('.bsl-focus-btn').forEach((btn) => {
      const active = btn.getAttribute('data-focus') === this.focusMode;
      btn.style.background = active ? '#0369a1' : '#1e293b';
      btn.style.borderColor = active ? '#38bdf8' : '#334155';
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
    const badge = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-regional');
    if (!badge) return;
    const isUkBsl = this.grammarMode === 'bsl-natural';
    const clean = (wordToken || '').toUpperCase().replace(/[^A-Z]/g, '');
    const show = isUkBsl && clean.length > 0 && UK_BSL_REGIONAL_VARIANTS.has(clean);
    badge.style.display = show ? 'inline-block' : 'none';
    if (show) {
      badge.textContent = `UK Regional: ${clean}`;
    }
  }

  public setDockCorner(corner: BslDockCorner) {
    this.isFloatingPopout = false;
    this.layoutState.mode = 'docked';
    this.layoutState.corner = corner;
    delete this.layoutState.left;
    delete this.layoutState.top;
    this.applyPipLayout();
    this.saveLayout();
  }

  public toggleCompactMode() {
    this.layoutState.compact = !this.layoutState.compact;
    this.applyPipLayout();
    this.saveLayout();
  }

  private render() {
    this.innerHTML = buildBslInterpreterShellHtml(this.voiceEnabled, this.grammarMode);
    this.stageHostContainer = this.querySelector('#bsl-stage-container');
    this.avatarWrapper = this.querySelector('#bsl-avatar-wrapper');
  }

  private getQuickPillsMarkup(): string {
    return buildBslQuickPillsMarkup(this.grammarMode);
  }

  private bindQuickPillListeners() {
    const pillsRoot = this.queryAvatarElement('#bsl-quick-pills');
    const btns = pillsRoot ? pillsRoot.querySelectorAll<HTMLButtonElement>('.bsl-pill-btn') : this.querySelectorAll<HTMLButtonElement>('.bsl-pill-btn');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const word = btn.getAttribute('data-word');
        if (word) this.processUtterance(word, true);
      });
    });
  }

  private hasSpeechUserActivation(): boolean {
    const userActivation = typeof navigator !== 'undefined'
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
      // Makaton pairs slightly slower, clearer spoken English alongside key word signs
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
      const isFresh = queuedAt > 0 && (Date.now() - queuedAt) <= NativeBslInterpreterElement.QUEUED_SPEECH_TTL_MS;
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
    const isMakaton = mode === 'makaton';
    const isAsl = mode === 'asl-natural';
    const isAslSpell = mode === 'asl-fingerspell';
    const isAnyAsl = isAsl || isAslSpell;
    const isSpell = mode === 'fingerspell';

    // Always flush stale signing queues, async Nano/ASL races, speech synthesis, badges,
    // role-shift/NMF posture, and duplicate-subtitle caches cleanly on mode switch.
    if (modeChanged || !replayLast) {
      this.cancelActiveSpeechSynthesis();
      this.lastSpokenSubtitle = '';
      this.returnToRest();
      this.resetHudToStandby();
    }

    if (isAsl && !isAslLexiconLoaded()) {
      void ensureAslLexiconLoaded();
    }

    const isCompact = this.layoutState.compact && !(this.pipWindow && !this.pipWindow.closed);
    const titleEl = this.querySelector<HTMLElement>('#bsl-header-title');
    if (titleEl) {
      titleEl.textContent = isMakaton
        ? (isCompact ? '🤝 MAKATON' : '🤝 MAKATON (KEY WORD)')
        : isAsl
        ? (isCompact ? '🇺🇸 ASL' : '🇺🇸 ASL (AMERICAN OSV)')
        : isAslSpell
        ? (isCompact ? '🇺🇸 A–Z' : '🇺🇸 ASL FINGERSPELL')
        : isSpell
        ? (isCompact ? '🔤 A–Z' : '🔤 FINGERSPELLING')
        : (isCompact ? '🇬🇧 BSL L6' : '🇬🇧 BSL LEVEL 6 (OSV)');
      titleEl.style.color = isMakaton ? '#34d399' : isAnyAsl ? '#818cf8' : isSpell ? '#fbbf24' : '#38bdf8';
      titleEl.style.borderColor = isMakaton ? 'rgba(52,211,153,0.45)' : isAnyAsl ? 'rgba(129,140,248,0.5)' : isSpell ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.45)';
    }
    this.syncPipHeaderControls();

    const hudMode = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-mode');
    if (hudMode) {
      hudMode.textContent =
        mode === 'bsl-natural'
          ? 'BSL L6'
          : isMakaton
          ? 'MAKATON'
          : isAsl
          ? 'ASL'
          : isAslSpell
          ? 'ASL A–Z'
          : 'SPELLING';
      hudMode.style.color = isMakaton ? '#34d399' : isAnyAsl ? '#818cf8' : isSpell ? '#fbbf24' : '#38bdf8';
    }

    const selectMode = this.queryAvatarElement<HTMLSelectElement>('#bsl-select-mode');
    if (selectMode && selectMode.value !== mode) {
      selectMode.value = mode;
    }
    const pillsRoot = this.queryAvatarElement<HTMLElement>('#bsl-quick-pills');
    if (pillsRoot) {
      pillsRoot.innerHTML = this.getQuickPillsMarkup();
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
    // 1-Click Header Mode Badge Cycle: BSL -> Makaton -> ASL -> BSL (works even in Compact docked mode)
    const btnHeaderMode = this.querySelector<HTMLButtonElement>('#bsl-header-title');
    btnHeaderMode?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cyclePrimarySignMode();
    });

    // Slow-Motion Sign Review speed controls
    const btnSpeed = this.querySelector<HTMLButtonElement>('#bsl-btn-speed');
    btnSpeed?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleReviewSpeed();
    });
    const speedBtns = this.querySelectorAll<HTMLButtonElement>('.bsl-speed-btn');
    speedBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = Number(btn.getAttribute('data-speed'));
        if (raw === 0.5 || raw === 0.75 || raw === 1) {
          this.setReviewSpeed(raw);
        }
      });
    });

    // POV toggle
    const btnPov = this.querySelector<HTMLButtonElement>('#bsl-btn-pov');
    btnPov?.addEventListener('click', () => {
      this.toggleCameraPov();
    });

    // Compact / Expanded toggle
    const btnCompact = this.querySelector<HTMLButtonElement>('#bsl-btn-compact');
    btnCompact?.addEventListener('click', () => {
      this.toggleCompactMode();
    });

    // 4-Corner Dock Presets & 1-Click Accessible Header Corner Cycle Button
    const cornerOrder: BslDockCorner[] = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
    const btnCornerCycle = this.querySelector<HTMLButtonElement>('#bsl-btn-corner-cycle');
    btnCornerCycle?.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = cornerOrder.indexOf(this.layoutState.corner || 'bottom-right');
      this.setDockCorner(cornerOrder[(idx + 1) % cornerOrder.length]);
    });
    const cornerBtns = this.querySelectorAll<HTMLButtonElement>('.bsl-corner-btn');
    cornerBtns.forEach((btn) => {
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
        if (this.focusMode !== 'full') {
          this.setFocusMode('full');
        }
      });
    }

    // 1-Tap Focus Zoom (Full / Face NMF / Hands) & Optical Contrast Filter Controls
    const btnFocus = this.querySelector<HTMLButtonElement>('#bsl-btn-focus');
    btnFocus?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleFocusMode();
    });
    const btnContrast = this.querySelector<HTMLButtonElement>('#bsl-btn-contrast');
    btnContrast?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.cycleContrastMode();
    });
    this.querySelectorAll<HTMLButtonElement>('.bsl-focus-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-focus');
        if (isValidBslFocusMode(mode)) {
          this.setFocusMode(mode);
        }
      });
    });
    this.querySelectorAll<HTMLButtonElement>('.bsl-contrast-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-contrast');
        if (isValidBslContrastMode(mode)) {
          this.setContrastMode(mode);
        }
      });
    });

    // Voice toggle
    const btnVoice = this.querySelector<HTMLButtonElement>('#bsl-btn-voice');
    btnVoice?.addEventListener('click', () => {
      toggleVoice();
    });

    // PiP Pop-out Window
    const btnPip = this.querySelector<HTMLButtonElement>('#bsl-btn-pip');
    btnPip?.addEventListener('click', () => this.toggleDocumentPiP());

    // Close
    const btnClose = this.querySelector<HTMLButtonElement>('#bsl-btn-close');
    btnClose?.addEventListener('click', () => {
      setBslEnabled(false);
    });

    // Mode select (synchronizes BSL / Makaton / ASL choice with global store)
    const selectMode = this.querySelector<HTMLSelectElement>('#bsl-select-mode');
    selectMode?.addEventListener('change', (e) => {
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

    // Quick Pill Buttons (manual user intent -> speaks audio if voice and sound enabled)
    this.bindQuickPillListeners();

    // Text Input Form (manual user intent -> speaks audio if voice and sound enabled)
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

    // Re-dock from floating mode button & PiP return button
    const btnRedock = this.querySelector<HTMLButtonElement>('#bsl-btn-redock');
    btnRedock?.addEventListener('click', () => {
      this.setDockCorner(this.layoutState.corner || 'bottom-right');
    });
    const btnPipNoticeReturn = this.querySelector<HTMLButtonElement>('#bsl-pip-notice-return');
    btnPipNoticeReturn?.addEventListener('click', () => {
      this.dockBackFromPiP(true);
    });

    // Make floating card draggable via Pointer Events (4px threshold + magnetic corner snap)
    const floatingCard = this.querySelector<HTMLElement>('#bsl-floating-card');
    const headerBar = this.querySelector<HTMLElement>('#bsl-header-bar');
    if (floatingCard && headerBar) {
      headerBar.addEventListener('dblclick', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        if (this.layoutState.mode === 'floating') {
          this.setDockCorner(this.layoutState.corner || 'bottom-right');
        }
      });

      headerBar.addEventListener('pointerdown', (e: PointerEvent) => {
        if ((e.target as HTMLElement).closest('button')) return;
        this.isPointerDownHeader = true;
        this.isDraggingCard = false;
        this.activeDragPointerId = e.pointerId;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
        const rect = floatingCard.getBoundingClientRect();
        const startCoords = this.computeClampedFloatingCoords(rect.left, rect.top);
        this.dragInitialLeft = startCoords.left;
        this.dragInitialTop = startCoords.top;
      });

      this.boundPointerMove = (e: PointerEvent) => {
        if (!this.isPointerDownHeader) return;
        if (this.activeDragPointerId !== null && e.pointerId !== this.activeDragPointerId) return;
        const dx = e.clientX - this.dragStartX;
        const dy = e.clientY - this.dragStartY;

        if (!this.isDraggingCard) {
          if (Math.hypot(dx, dy) < 5) return;
          this.isDraggingCard = true;
          this.layoutState.mode = 'floating';
          floatingCard.setAttribute('data-dock-corner', 'floating');
          floatingCard.style.bottom = 'auto';
          floatingCard.style.right = 'auto';
          headerBar.style.cursor = 'grabbing';
          try {
            headerBar.setPointerCapture?.(e.pointerId);
          } catch (_) {}
          const redockBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-redock');
          if (redockBtn) redockBtn.style.display = 'inline-flex';
          this.querySelectorAll<HTMLButtonElement>('.bsl-corner-btn').forEach((btn) => {
            btn.style.background = '#1e293b';
            btn.style.borderColor = '#334155';
            btn.style.color = '#cbd5e1';
            btn.setAttribute('aria-pressed', 'false');
          });
        }

        const clamped = this.computeClampedFloatingCoords(this.dragInitialLeft + dx, this.dragInitialTop + dy);
        this.layoutState.left = clamped.left;
        this.layoutState.top = clamped.top;
        floatingCard.style.left = `${clamped.left}px`;
        floatingCard.style.top = `${clamped.top}px`;
      };

      const finishCardDrag = (e?: PointerEvent) => {
        if (!this.isPointerDownHeader && !this.isDraggingCard) return;
        if (e && this.activeDragPointerId !== null && e.pointerId !== this.activeDragPointerId) return;
        const wasDragging = this.isDraggingCard;
        const pid = this.activeDragPointerId;
        this.isPointerDownHeader = false;
        this.isDraggingCard = false;
        this.activeDragPointerId = null;
        headerBar.style.cursor = 'grab';
        if (pid !== null) {
          try {
            if (headerBar.hasPointerCapture?.(pid)) {
              headerBar.releasePointerCapture(pid);
            }
          } catch (_) {}
        }

        if (wasDragging) {
          // Magnetic snap-back if dropped near one of the 4 dock corners
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const rect = floatingCard.getBoundingClientRect();
          const SNAP_DIST = 36;
          if (!this.isFloatingPopout) {
            if (rect.left <= SNAP_DIST && vh - rect.bottom <= SNAP_DIST + 20) {
              this.setDockCorner('bottom-left');
              return;
            }
            if (vw - rect.right <= SNAP_DIST && vh - rect.bottom <= SNAP_DIST + 20) {
              this.setDockCorner('bottom-right');
              return;
            }
            if (rect.left <= SNAP_DIST && rect.top <= 74 + SNAP_DIST) {
              this.setDockCorner('top-left');
              return;
            }
            if (vw - rect.right <= SNAP_DIST && rect.top <= 74 + SNAP_DIST) {
              this.setDockCorner('top-right');
              return;
            }
          }
          this.saveLayout();
        }
      };

      this.boundPointerUp = finishCardDrag;
      headerBar.addEventListener('lostpointercapture', () => finishCardDrag());

      this.boundWindowResize = () => {
        if (this.layoutState.mode === 'floating') {
          this.applyPipLayout();
        }
      };

      window.addEventListener('pointermove', this.boundPointerMove);
      window.addEventListener('pointerup', this.boundPointerUp);
      window.addEventListener('pointercancel', this.boundPointerUp);
      window.addEventListener('resize', this.boundWindowResize);
    }
  }

  private subscribeStores() {
    this.unsubscribeVoice = subscribeVoice((enabled) => {
      this.voiceEnabled = enabled;
      if (!enabled) {
        this.clearPendingSpeech();
      }
      const btnVoice = this.querySelector<HTMLButtonElement>('#bsl-btn-voice');
      if (btnVoice) {
        btnVoice.textContent = enabled
          ? (this.layoutState.compact ? '🔊' : '🔊 Audio')
          : (this.layoutState.compact ? '🔇' : '🔇 Mute');
        btnVoice.style.background = enabled ? '#0284c7' : '#1e293b';
        btnVoice.style.borderColor = enabled ? '#38bdf8' : '#334155';
      }
      this.syncPipHeaderControls();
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
      } else if (code === 'BSL' && (this.grammarMode === 'makaton' || this.grammarMode === 'asl-natural' || this.grammarMode === 'asl-fingerspell')) {
        this.applyModeUI('bsl-natural', true);
      }
    });

    this.unsubscribeSpeech = subscribeBslSpeech((payload: BslSpeechPayload) => {
      this.pulseConnectionIndicator();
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
        // Highlighting current spoken word boundary in HUD without resetting the sentence queue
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
    const btnPov = this.querySelector<HTMLButtonElement>('#bsl-btn-pov');
    if (btnPov) {
      btnPov.textContent = this.cameraMode === 'receiver'
        ? (this.layoutState.compact ? 'POV' : 'POV: Front')
        : (this.layoutState.compact ? '1P' : 'POV: Signer');
    }
    this.syncPipHeaderControls();
  }

  private syncPipHeaderControls() {
    if (!this.pipWindow || this.pipWindow.closed || !this.pipWindow.document) return;
    const pipTitle = this.pipWindow.document.querySelector<HTMLButtonElement>('#pip-header-title');
    if (pipTitle) {
      const isMakaton = this.grammarMode === 'makaton';
      const isAsl = this.grammarMode === 'asl-natural';
      const isAslSpell = this.grammarMode === 'asl-fingerspell';
      const isSpell = this.grammarMode === 'fingerspell';
      pipTitle.textContent = isMakaton
        ? '🤝 MAKATON'
        : isAsl
        ? '🇺🇸 ASL'
        : isAslSpell
        ? '🇺🇸 A–Z'
        : isSpell
        ? '🔤 A–Z'
        : '🇬🇧 BSL L6';
      pipTitle.style.color = isMakaton ? '#34d399' : (isAsl || isAslSpell) ? '#818cf8' : isSpell ? '#fbbf24' : '#38bdf8';
      pipTitle.style.borderColor = isMakaton ? 'rgba(52,211,153,0.45)' : (isAsl || isAslSpell) ? 'rgba(129,140,248,0.5)' : isSpell ? 'rgba(251,191,36,0.45)' : 'rgba(56,189,248,0.45)';
    }
    const pipPov = this.pipWindow.document.querySelector<HTMLButtonElement>('#pip-btn-pov');
    if (pipPov) {
      pipPov.textContent = this.cameraMode === 'receiver' ? 'POV' : '1P';
    }
    const pipVoice = this.pipWindow.document.querySelector<HTMLButtonElement>('#pip-btn-voice');
    if (pipVoice) {
      pipVoice.textContent = this.voiceEnabled ? '🔊' : '🔇';
      pipVoice.style.background = this.voiceEnabled ? '#0284c7' : '#1e293b';
      pipVoice.style.borderColor = this.voiceEnabled ? '#38bdf8' : '#334155';
    }
  }

  private pulseConnectionIndicator() {
    if (!this.pipWindow || this.pipWindow.closed || !this.pipWindow.document) return;
    const dot = this.pipWindow.document.querySelector<HTMLElement>('#pip-live-badge');
    if (!dot) return;
    dot.textContent = '● SYNCED';
    dot.style.color = '#4ade80';
  }

  private stopPipWatchdog() {
    if (this.pipWatchdogId !== null) {
      window.clearInterval(this.pipWatchdogId);
      this.pipWatchdogId = null;
    }
  }

  private startPipWatchdog() {
    this.stopPipWatchdog();
    this.pipWatchdogId = window.setInterval(() => {
      if (this.pipWindow && this.pipWindow.closed) {
        this.dockBackFromPiP(false);
      }
    }, 800);
  }

  /**
   * Safe element resolver that queries within both the local custom element
   * and the detached Picture-in-Picture window so animations and HUD updates
   * never fail or disconnect when undocked.
   */
  private queryAvatarElement<T extends Element = HTMLElement>(selector: string): T | null {
    if (this.avatarWrapper) {
      const el = this.avatarWrapper.querySelector<T>(selector);
      if (el) return el;
    }
    if (this.pipWindow && this.pipWindow.document) {
      const el = this.pipWindow.document.querySelector<T>(selector);
      if (el) return el;
    }
    return this.querySelector<T>(selector);
  }

  private getMakatonSymbolPictogram(wordUpper: string): string {
    return getMakatonSymbolPictogram(wordUpper);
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

    if (svgSlot) {
      svgSlot.innerHTML = this.getMakatonSymbolPictogram(rawWord);
    }
    if (wordSlot) {
      wordSlot.textContent = displayWord;
    }
    card.style.display = 'flex';
  }

  /**
   * Parses natural text through the BSL Level 6 grammar engine / Makaton lexicon
   * and queues 3D skeletal keyframe trajectories.
   */
  public processUtterance(text: string, speakAudio: boolean = false) {
    if (!text || typeof text !== 'string') return;
    const cleanText = text.trim();
    if (!cleanText) return;
    this.lastUtteranceText = cleanText;
    this.emitSigningState(true);

    // Optional audio narration via Web Speech API (guarded by userActivation to prevent Chrome deprecation warnings;
    // any pre-gesture utterance queues with a 12s TTL and clears on navigation/cartridge swap/reset)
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

    // Cancel any pending Nano race timer from a previous utterance
    const seqId = ++this.utteranceSeqId;
    if (this.pendingNanoRaceTimer !== null) {
      window.clearTimeout(this.pendingNanoRaceTimer);
      this.pendingNanoRaceTimer = null;
    }

    // Fast <1ms Deterministic Linguistic Grammar Analysis (BSL Level 6 / Makaton / ASL / Fingerspelling)
    const activeMode = this.grammarMode;

    // Wait cleanly for the lazy ASL lexicon (~15ms local fetch) before queueing poses so the
    // avatar never flashes 1-handed fingerspelling and then double-signs when switching to ASL.
    if (activeMode === 'asl-natural' && !isAslLexiconLoaded()) {
      const hudGloss = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-gloss');
      if (hudGloss) hudGloss.textContent = 'ASL: LOADING LEXICON...';
      void ensureAslLexiconLoaded().then(() => {
        if (seqId !== this.utteranceSeqId || this.grammarMode !== 'asl-natural') {
          return;
        }
        const aslBaseline = analyzeAndTransformBslGrammar(cleanText, 'asl-natural');
        this.applyGrammarAnalysis(cleanText, aslBaseline, false);
      });
      return;
    }

    const baseline: BslGrammarAnalysis = analyzeAndTransformBslGrammar(cleanText, activeMode);

    // Optional On-Device Gemini Nano Boost (strictly gated on consent + Tier-1 Nano availability):
    // Resolves unknown words to verified lexicon signs, refines BSL Topic-Comment/spatial grammar,
    // and distils core Makaton keywords — with 0ms LRU cache hits and a 450ms fast-race ceiling
    // so live signing never stalls.
    if (isNanoBslEnhancementReady() && shouldEnhanceBslWithNano(cleanText, activeMode, baseline)) {
      const cached = getCachedNanoBslAnalysis(cleanText, activeMode);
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

      void enhanceBslWithNano(cleanText, activeMode, baseline, 1800).then((enhanced) => {
        if (this.pendingNanoRaceTimer !== null && seqId === this.utteranceSeqId) {
          window.clearTimeout(this.pendingNanoRaceTimer);
          this.pendingNanoRaceTimer = null;
        }
        if (dispatched || seqId !== this.utteranceSeqId || this.grammarMode !== activeMode) {
          return;
        }
        dispatched = true;
        this.applyGrammarAnalysis(cleanText, enhanced || baseline, Boolean(enhanced));
      });
      return;
    }

    this.applyGrammarAnalysis(cleanText, baseline, false);
  }

  private applyGrammarAnalysis(
    cleanText: string,
    analysis: BslGrammarAnalysis,
    nanoEnhanced: boolean = false
  ) {
    const isMakaton = this.grammarMode === 'makaton';
    const isAnyAsl = this.grammarMode === 'asl-natural' || this.grammarMode === 'asl-fingerspell';
    const nanoPrefix = nanoEnhanced ? '✨ ' : '';

    this.currentGloss = analysis.glossSequence || cleanText.toUpperCase();
    this.currentSentenceType = analysis.sentenceType.toUpperCase();
    this.currentNmfText = isMakaton
      ? `SVO Key Words • Lip-read: "${cleanText.slice(0, 18)}"`
      : `Eyebrows: ${analysis.nmfSummary.eyebrows} | Mouth: ${analysis.nmfSummary.mouthCue || 'natural'} | Head: ${analysis.nmfSummary.headTilt}`;

    // Update HUD
    const hudGloss = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-gloss');
    if (hudGloss) {
      hudGloss.style.background = isMakaton
        ? 'rgba(5,150,105,0.9)'
        : isAnyAsl
        ? 'rgba(79,70,229,0.9)'
        : 'rgba(2,132,199,0.85)';
      hudGloss.textContent = isMakaton
        ? `${nanoPrefix}KEY WORDS: ${this.currentGloss.slice(0, 22)}`
        : isAnyAsl
        ? `ASL: ${this.currentGloss.slice(0, 24)}`
        : `${nanoPrefix}GLOSS: ${this.currentGloss.slice(0, 24)}`;
    }

    const hudNmf = this.queryAvatarElement('#bsl-hud-nmf');
    if (hudNmf) hudNmf.textContent = this.currentNmfText;

    // Distinguish Makaton Stage telemetry vs ASL / BSL Level 6 Classifier telemetry
    if (isMakaton) {
      const signedStages = Array.from(
        new Set(analysis.tokens.filter((t) => t.makatonStage !== undefined).map((t) => `S${t.makatonStage}`))
      );
      this.activeClassifierText = signedStages.length > 0 ? `STAGE ${signedStages.join(',')}` : 'SPEECH ONLY';
    } else {
      const clToken = analysis.tokens.find((t) => t.role === 'classifier-predicate' || t.classifier);
      if (clToken && clToken.classifier) {
        this.activeClassifierText = `CL: ${clToken.classifier.type} (${clToken.aspect || 'normal'})`;
      } else {
        this.activeClassifierText = isAnyAsl ? 'ASL OSV' : nanoEnhanced ? 'NANO BSL-6' : 'CL: NONE';
      }
    }
    const hudCl = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-cl');
    if (hudCl) {
      hudCl.style.color = isMakaton ? '#34d399' : isAnyAsl ? '#818cf8' : '#a855f7';
      hudCl.textContent = this.activeClassifierText;
    }

    // Queue keyframe poses
    if (analysis.stream && analysis.stream.length > 0) {
      this.poseQueue = [...analysis.stream];
      this.isIdle = false;
      this.hasResetIdleHud = false;
      this.advanceToNextPose();
    } else if (isMakaton) {
      // In Makaton, sentences with zero core keywords remain in calm ready posture without fingerspelling clutter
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
    const isMakaton = this.grammarMode === 'makaton';
    const isAnyAsl = this.grammarMode === 'asl-natural' || this.grammarMode === 'asl-fingerspell';
    this.currentGloss = 'READY';
    this.currentSentenceType = 'STANDBY';
    this.currentNmfText = isMakaton
      ? 'Speech + Sign + Symbol (SVO)'
      : isAnyAsl
      ? 'ASL Topic-Comment • 1-Hand A–Z'
      : 'NMF: Neutral';
    this.activeClassifierText = isMakaton ? 'SEN SVO' : isAnyAsl ? 'ASL OSV' : 'CL: NONE';
    const hudGloss = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-gloss');
    if (hudGloss) {
      hudGloss.style.background = isMakaton
        ? 'rgba(5,150,105,0.9)'
        : isAnyAsl
        ? 'rgba(79,70,229,0.9)'
        : 'rgba(2,132,199,0.85)';
      hudGloss.textContent = isMakaton
        ? 'KEY WORD: READY'
        : isAnyAsl
        ? 'ASL GLOSS: READY'
        : 'GLOSS: READY';
    }
    const hudNmf = this.queryAvatarElement('#bsl-hud-nmf');
    if (hudNmf) hudNmf.textContent = this.currentNmfText;
    const hudCl = this.queryAvatarElement<HTMLSpanElement>('#bsl-hud-cl');
    if (hudCl) {
      hudCl.style.color = isMakaton ? '#34d399' : isAnyAsl ? '#818cf8' : '#a855f7';
      hudCl.textContent = this.activeClassifierText;
    }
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
      if (this.currentAnimProgress >= 1.0) {
        this.resetHudToStandby();
      }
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
      // Spring briskly from exact live 3D pose back to neutral chest rest pose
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
    const isMakaton = this.grammarMode === 'makaton';
    const isAnyAsl = this.grammarMode === 'asl-natural' || this.grammarMode === 'asl-fingerspell';
    const isBoundary = this.targetPose.letter === ' ';

    // Scale pose transition and apex hold smoothly by reviewSpeed (0.5x = slow-motion inspection)
    const speedScale = 1 / (this.reviewSpeed || 1);
    if (isMakaton) {
      this.currentPoseDuration = Math.round((isBoundary ? 260 : (this.targetPose.hold ? Math.max(480, this.targetPose.hold + 280) : 540)) * speedScale);
      this.holdRemaining = Math.round((isBoundary ? 140 : Math.max(240, (this.targetPose.hold || 120) + 120)) * speedScale);
    } else {
      this.currentPoseDuration = Math.round((isBoundary ? 190 : (this.targetPose.hold ? Math.max(240, this.targetPose.hold + 150) : 360)) * speedScale);
      this.holdRemaining = Math.round((isBoundary ? 30 : (this.targetPose.hold || 60)) * speedScale);
    }

    this.currentPoseStartTime = performance.now();
    this.currentAnimProgress = 0;
    this.isIdle = false;
    this.hasResetIdleHud = false;

    this.updateMakatonSymbolCard(isBoundary ? null : this.targetPose);
    this.updateRegionalVariantBadge(isBoundary ? null : (this.targetPose.letter || this.targetPose.nmf?.mouth));

    const hudGloss = this.queryAvatarElement('#bsl-hud-gloss');
    if (hudGloss && !isBoundary) {
      hudGloss.textContent = isMakaton
        ? `KEY WORD: ${this.targetPose.label || this.targetPose.letter}`
        : isAnyAsl
        ? `ASL: ${this.targetPose.label || this.targetPose.letter}`
        : `SIGN: ${this.targetPose.label || this.targetPose.letter}`;
    }

    const hudNmf = this.queryAvatarElement('#bsl-hud-nmf');
    if (hudNmf && !isBoundary && !isMakaton && this.targetPose.nmf) {
      const brows = this.targetPose.nmf.eyebrows || 'neutral';
      const mouth = this.targetPose.nmf.mouth || 'natural';
      const tilt = this.targetPose.nmf.headTilt || 'neutral';
      this.currentNmfText = `Brows: ${brows} | Mouth: ${mouth} | Head: ${tilt}`;
      hudNmf.textContent = this.currentNmfText;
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

  /**
   * Main 60 FPS Skeletal Kinematic Animation Loop.
   * Dynamically tracks PiP window vs main window requestAnimationFrame
   * and recovers automatically if a PiP window closes or an intermediate frame throws.
   */
  private startAnimationLoop() {
    this.stopAnimationLoop();
    this.lastFrameTimestamp = performance.now();
    const scheduleNext = (cb: FrameRequestCallback) => {
      if (this.pipWindow && this.pipWindow.closed) {
        this.dockBackFromPiP(false);
        return;
      }
      const usePip = Boolean(this.pipWindow && !this.pipWindow.closed && typeof this.pipWindow.requestAnimationFrame === 'function');
      const win = usePip ? this.pipWindow! : window;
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
        const hasOpenPip = Boolean(this.pipWindow && !this.pipWindow.closed);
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
          // Throttle gentle idle breathing to ~12 FPS (~80ms) on low-power devices; full 60 FPS whenever active
          if (!isRestingIdle || (now - this.lastFrameTimestamp) >= 80) {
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

    // Elastic spring-back for 3D camera orbit when pointer is released
    if (!this.isOrbitingAvatar && (this.orbitYawOffset !== 0 || this.orbitPitchOffset !== 0 || this.orbitYawVel !== 0 || this.orbitPitchVel !== 0)) {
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

    // Smooth zero-allocation affine focus zoom interpolation (Full / Face NMF / Hands)
    if (stepBslViewportCamera(this.liveViewportCam, this.focusMode, dt)) {
      this.applyViewportTransformToStage(false);
    }

    // Advance timeline interpolation using unified performance.now() timebase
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

    // Subtle idle breathing oscillation once hands settle at rest
    const idleBreathY = this.isIdle && progress >= 1.0 ? Math.sin(now * 0.0026) * 1.4 : 0;

    const activeShape = this.targetPose.shape || 'flat-closed';
    const activePalm = this.targetPose.palm || 'in';
    const activeNmf = this.targetPose.nmf || { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' };

    // Live anatomical proprioception: when a sign is anchored to a cranial/facial landmark
    // (forehead, temple, lips, chin, ear, eye, nose, cheek), track the moving head during nods/tilts.
    const isTargetFaceAnchored = Boolean(
      this.targetPose.anchor && HEAD_TRACKED_LANDMARKS.has(this.targetPose.anchor)
    );
    const isPrevFaceAnchored = Boolean(
      this.currentPose.anchor && HEAD_TRACKED_LANDMARKS.has(this.currentPose.anchor)
    );
    const headTrackWeight = isTargetFaceAnchored && isPrevFaceAnchored
      ? 1.0
      : isTargetFaceAnchored
      ? easeT
      : isPrevFaceAnchored
      ? 1.0 - easeT
      : 0;
    const headTilt = headTrackWeight > 0.001
      ? computeHeadTiltOffset(activeNmf, this.currentAnimProgress)
      : { x: 0, y: 0 };
    const headTrackX = headTilt.x * headTrackWeight;
    const headTrackY = headTilt.y * headTrackWeight;

    // Single-pass kinematic interpolation (no double-smoothstep sluggishness)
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
        baseMode = (letter === 'B' || letter === 'W') ? 'mirror' : letter === 'G' ? 'base-hold' : 'vowel-board';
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

    // Natural blinking logic
    if (now > this.nextBlinkTime) {
      this.eyeBlinkProgress = 1.0;
      this.nextBlinkTime = now + 2500 + Math.random() * 3000;
    }
    if (this.eyeBlinkProgress > 0) {
      this.eyeBlinkProgress = Math.max(0, this.eyeBlinkProgress - 0.12);
    }

    // Smoothly spring-interpolate Role-Shift torso yaw & elevation pitch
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

    // Standalone zero-allocation 3D analytical 2-bone IK for shoulders & elbows
    const rightArmIk = solveBslArmIk3D('right', wrist, this.rightArmIkOut);
    const leftArmIk = solveBslArmIk3D('left', this.liveBaseWrist, this.leftArmIkOut);

    // Smoothly morph eyebrow tension, forehead creases & mouth morphemes across pose transitions
    const targetFacialMorph = buildFacialMorphStateFromNmf(activeNmf, this.currentAnimProgress, this.isIdle);
    const liveFacialMorph = lerpFacialMorphState(this.prevFacialMorph, targetFacialMorph, easeT);
    this.liveFacialMorph = liveFacialMorph;

    // Render all 5 layers via retained zero-innerHTML SVG scene graph with dynamic Z-ordering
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

  private dockBackFromPiP(closeWindow = false) {
    const pipWin = this.pipWindow;
    this.stopPipWatchdog();
    this.stopAnimationLoop();
    this.pipWindow = null;

    if (this.avatarWrapper && this.stageHostContainer && this.avatarWrapper.parentElement !== this.stageHostContainer) {
      this.avatarWrapper.style.flex = '';
      this.avatarWrapper.style.minHeight = '';
      this.avatarWrapper.style.height = '100%';
      try {
        document.adoptNode(this.avatarWrapper);
      } catch (_) {}
      this.stageHostContainer.appendChild(this.avatarWrapper);
    }

    if (closeWindow && pipWin && !pipWin.closed) {
      try {
        pipWin.close();
      } catch (_) {}
    }

    const pipBtn = this.querySelector<HTMLButtonElement>('#bsl-btn-pip');
    if (pipBtn) {
      pipBtn.style.background = '#1e293b';
      pipBtn.style.color = '#38bdf8';
      pipBtn.title = 'Pop-out / Undock BSL Window';
    }

    this.applyPipLayout();
    if (this.isConnected) {
      try {
        this.updateAvatar(performance.now());
      } catch (_) {}
      this.startAnimationLoop();
    }
  }

  private toggleInPageFloatingPopout() {
    if (this.isFloatingPopout && this.layoutState.mode === 'floating') {
      this.isFloatingPopout = false;
      this.layoutState.compact = true;
      this.setDockCorner(this.layoutState.corner || 'bottom-right');
      return;
    }

    this.isFloatingPopout = true;
    this.layoutState.compact = false;
    this.layoutState.mode = 'floating';
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const coords = this.computeClampedFloatingCoords(vw - 324, 84);
    this.layoutState.left = coords.left;
    this.layoutState.top = coords.top;
    this.applyPipLayout();
    this.saveLayout();

    const hudNmf = this.queryAvatarElement('#bsl-hud-nmf');
    if (hudNmf && this.isIdle) {
      hudNmf.textContent = 'Undocked • Connected to Player';
    }
  }

  /**
   * Native Browser Document Picture-in-Picture Uncoupling
   * Pops out the entire live 60 FPS vector avatar into an always-on-top desktop window
   * while preserving live player sync, controls, and automatic in-viewport fallback in iframes.
   */
  public async toggleDocumentPiP() {
    // 1. If already popped out in native OS PiP, close PiP and dock back cleanly
    if (this.pipWindow && !this.pipWindow.closed) {
      this.dockBackFromPiP(true);
      return;
    }

    // 2. Detect embedded iframe context (W3C Document PiP is restricted to top-level browsing contexts)
    let isEmbeddedIframe = false;
    try {
      isEmbeddedIframe = window.self !== window.top;
    } catch (_) {
      isEmbeddedIframe = true;
    }

    if (isEmbeddedIframe || !('documentPictureInPicture' in window)) {
      this.toggleInPageFloatingPopout();
      return;
    }

    try {
      // 3. Request native always-on-top Document PiP window
      const pipWin: Window = await (window as any).documentPictureInPicture.requestWindow({
        width: 340,
        height: 490,
        disallowReturnToOpener: false,
      });

      if (!pipWin || !this.avatarWrapper || !this.stageHostContainer) return;
      this.pipWindow = pipWin;
      this.isFloatingPopout = false;

      // 4. Copy stylesheets safely to PiP window (skip empty hrefs)
      [...document.styleSheets].forEach((styleSheet) => {
        try {
          const cssRules = [...styleSheet.cssRules].map((rule) => rule.cssText).join('');
          if (cssRules) {
            const style = pipWin.document.createElement('style');
            style.textContent = cssRules;
            pipWin.document.head.appendChild(style);
          }
        } catch (_) {
          const href = (styleSheet as CSSStyleSheet).href;
          if (href) {
            const link = pipWin.document.createElement('link');
            link.rel = 'stylesheet';
            link.type = styleSheet.type || 'text/css';
            link.href = href;
            pipWin.document.head.appendChild(link);
          }
        }
      });

      // 5. Setup PiP body styles as flex column so avatar & deck fit cleanly without overflow
      pipWin.document.title = 'BSL In-Vision Interpreter (Live)';
      pipWin.document.body.style.cssText = 'margin:0; padding:0; width:100vw; height:100vh; display:flex; flex-direction:column; background:#020617; color:#f8fafc; font-family:system-ui, -apple-system, sans-serif; overflow:hidden;';

      // 5b. Full-control Header Bar for PiP window (Mode, POV, Audio, Live Sync Badge, Dock)
      const pipHeader = pipWin.document.createElement('div');
      pipHeader.style.cssText = 'background:#0f172a; padding:6px 10px; border-bottom:1px solid #1e293b; display:flex; align-items:center; justify-content:space-between; gap:6px; user-select:none; flex-shrink:0;';
      pipHeader.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px; min-width:0;">
          <button type="button" id="pip-header-title" style="background:rgba(15,23,42,0.9); border:1px solid rgba(56,189,248,0.45); border-radius:4px; padding:2px 6px; font-size:0.68rem; font-weight:800; color:#38bdf8; cursor:pointer; white-space:nowrap;" title="Switch BSL / Makaton">🇬🇧 BSL L6</button>
          <span id="pip-live-badge" style="font-size:0.62rem; font-weight:800; color:#4ade80; letter-spacing:0.3px; white-space:nowrap;">● LIVE</span>
        </div>
        <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
          <button type="button" id="pip-btn-pov" style="background:#1e293b; border:1px solid #334155; color:#cbd5e1; border-radius:4px; font-size:0.66rem; font-weight:700; padding:2px 6px; cursor:pointer;" title="Toggle Front / Signer POV">POV</button>
          <button type="button" id="pip-btn-voice" style="background:${this.voiceEnabled ? '#0284c7' : '#1e293b'}; border:1px solid ${this.voiceEnabled ? '#38bdf8' : '#334155'}; color:#f8fafc; border-radius:4px; font-size:0.66rem; font-weight:700; padding:2px 6px; cursor:pointer;" title="Toggle Voice Narration">${this.voiceEnabled ? '🔊' : '🔇'}</button>
          <button type="button" id="pip-btn-redock" style="background:#0284c7; border:none; color:#ffffff; border-radius:4px; font-size:0.68rem; font-weight:700; padding:2px 8px; cursor:pointer;" title="Dock back to webpage">⚓ Dock</button>
        </div>
      `;
      pipWin.document.body.appendChild(pipHeader);

      pipHeader.querySelector('#pip-header-title')?.addEventListener('click', () => {
        this.cyclePrimarySignMode();
      });
      pipHeader.querySelector('#pip-btn-pov')?.addEventListener('click', () => {
        this.toggleCameraPov();
      });
      pipHeader.querySelector('#pip-btn-voice')?.addEventListener('click', () => {
        toggleVoice();
      });
      pipHeader.querySelector('#pip-btn-redock')?.addEventListener('click', () => {
        this.dockBackFromPiP(true);
      });

      // 6. Explicitly adopt live avatar wrapper into PiP document and size as flex child
      const deck = this.avatarWrapper.querySelector<HTMLElement>('#bsl-interactive-deck');
      if (deck) deck.style.display = 'flex';
      this.avatarWrapper.style.flex = '1';
      this.avatarWrapper.style.minHeight = '0';
      this.avatarWrapper.style.height = 'auto';
      try {
        pipWin.document.adoptNode(this.avatarWrapper);
      } catch (_) {}
      pipWin.document.body.appendChild(this.avatarWrapper);

      this.applyPipLayout();
      this.syncPipHeaderControls();
      this.startPipWatchdog();
      try {
        this.updateAvatar(performance.now());
      } catch (_) {}
      this.startAnimationLoop();

      // 7. Dock back home cleanly on PiP window close (pagehide + unload fallback)
      const onPipClosed = () => {
        if (this.pipWindow === pipWin) {
          this.dockBackFromPiP(false);
        }
      };
      pipWin.addEventListener('pagehide', onPipClosed);
      pipWin.addEventListener('unload', onPipClosed);
    } catch (err) {
      console.warn('[BSL Interpreter] Native Document PiP unavailable, falling back to floating pop-out:', err);
      this.dockBackFromPiP(false);
      this.toggleInPageFloatingPopout();
    }
  }
}

// Custom Element Registration
if (!customElements.get('native-bsl-interpreter')) {
  customElements.define('native-bsl-interpreter', NativeBslInterpreterElement);
}

export const NativeBslInterpreter = NativeBslInterpreterElement;
export default NativeBslInterpreterElement;
