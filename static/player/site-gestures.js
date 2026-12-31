/**
 * static/player/site-gestures.js
 *
 * St Joseph's Educational Media Suite - Declarative Site Gesture Bridge & Direct Manipulation VM
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Reads platform rules, tools, palette, tones, and default switches from player-gestures.ast,
 * merges per-cartridge (:controls ...) overrides, and drives the SVG stage hardware bridge.
 */

(function (global) {
  'use strict';

  function _getGesturesProfile() {
    return global.ASTGesturesProfile || (typeof window !== 'undefined' ? window.ASTGesturesProfile : undefined);
  }

  function _getGesturesWhiteboard() {
    return global.ASTGesturesWhiteboard || (typeof window !== 'undefined' ? window.ASTGesturesWhiteboard : undefined);
  }

  function _getGesturesHud() {
    return global.ASTGesturesHud || (typeof window !== 'undefined' ? window.ASTGesturesHud : undefined);
  }

  function _getGesturesActions() {
    return global.ASTGesturesActions || (typeof window !== 'undefined' ? window.ASTGesturesActions : undefined);
  }

  function _getGesturesInput() {
    return global.ASTGesturesInput || (typeof window !== 'undefined' ? window.ASTGesturesInput : undefined);
  }

  // Resolve script base URL at load time so player-gestures.ast can be fetched reliably
  const SCRIPT_BASE_URL = (() => {
    try {
      if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
        return document.currentScript.src.replace(/[^/]+$/, '');
      }
    } catch {}
    return '';
  })();

  class ASTDirectGestureSubsystem {
    constructor(engine, options = {}) {
      this.engine = engine;
      if (engine && typeof engine === 'object') engine.gestures = this;
      this.options = options;
      this._scriptBaseUrl = SCRIPT_BASE_URL;
      this.stageSvg = null;
      this.sceneRoot = null;
      this.inkRoot = null;
      this.hudRoot = null;
      this.xrayTooltip = null;

      // Player Gesture Profile & Active Cartridge Controls (seeded by site-gestures-profile.js)
      const _profileMod = _getGesturesProfile();
      this.playerProfile = (_profileMod && typeof _profileMod.createDefaultProfile === 'function')
        ? _profileMod.createDefaultProfile.call(this)
        : {
          defaults: {},
          universalKeys: [],
          mediaRoutes: [],
          whiteboard: { tools: [], widths: [], palette: [] },
          tones: {},
          skills: new Map()
        };
      this.activeControls = { ...(this.playerProfile.defaults || {}) };
      this.controlMask = 0x7ff;
      this._profileLoaded = false;

      // Pointer Drag State (Per-pointer Map for true multi-touch + legacy primary-slot mirrors)
      this._activeDrags = new Map();
      this._pendingTapOrDrag = new Map();
      this._activeKeyboardGrab = null;
      this._ariaLiveEl = null;
      this._announceTimer = null;
      this._lastAnnouncedText = '';
      this.isDragging = false;
      this.dragTarget = null;
      this.dragMode = null; // 'generic', 'rotate', 'trackball', 'bind-input', or registered plugin drag mode
      this.dragStart = { x: 0, y: 0 };
      this.targetInitial = { x: 0, y: 0 };
      this._genericDragCfg = null;
      this._activeAimState = null;
      this._wasPlayingBeforeDrag = false;

      // Pen Annotation Whiteboard State
      this.isPenActive = false;
      this.currentTool = 'pen';
      this.currentInkColor = '#facc15';
      this.currentInkWidth = 3.5;
      this.isDrawing = false;
      this.currentStroke = null;
      this.strokes = [];
      this._undoStack = [];
      this.stylusOnlyMode = false;

      // X-Ray Pedagogical Tooltip Mode
      this.isXRayActive = false;
      this.sonificationEnabled = true;

      // Audio Synthesizer Context
      this.audioCtx = null;

      // Generic Declarative Held Input VM State (Keyboard + Pointer)
      this._heldKeys = new Set();
      this._heldKeyCodeMap = new Map();
      this._heldKeyMeta = new Map();
      this._heldPointerEntries = new Map();
      this._pendingTouchAudio = new Map();
      this._activeHoldVars = new Map();
      this._activeHoverVars = new Map();
      this._activePressVars = new Map();
      this._holdRafId = null;
      this._holdLastTs = 0;
      // Bound listeners, extension registries & media-agnostic input sinks
      this._boundStageSvg = null;
      this._windowListenersBound = false;
      this._customActions = new Map();
      this._customGestureSkills = new Map();
      this._customDragModes = new Map();
      this._mediaInputSinks = new Map();
      this._mediaRouteThrottleTs = new Map();
      this._syncingTimelineVar = false;
      this._lastSyncedTimelineVal = null;
      this._timelineSyncBound = false;
      this._profileVersion = 0;
      this._gestureCache = null;
      this._lastHoverTargetEl = null;
      this._lastHoverCache = null;
      this._hoverScratchMap = new Map();
      this._activeHoverActions = new Map();
      this._hoverActionScratch = new Set();
      this._hoverMatchedGestures = [];
      this._hoverMatchedEls = [];
      this._pointerMatchedGestures = [];
      this._pointerMatchedEls = [];
      this._keyMatchedScratch = [];

      // Host Gesture Policy Envelope (hypervisor-enforced capability bounds, non-overridable by cartridges)
      this.gesturePolicy = this._normalizeGesturePolicy({ preset: 'standard' });
      this._actionWindowStart = 0;
      this._actionWindowCount = 0;

      // Compound Gesture AST runtime state (:sequence, :chord, Motor-Assist latch/sticky lowering)
      this._sequenceStates = new Map();
      this._latchedHolds = new Map();
      this._armedChords = new Map();
      this._heldChordTargets = new Map();

      // Bind methods
      this.handlePointerDown = this.handlePointerDown.bind(this);
      this.handlePointerMove = this.handlePointerMove.bind(this);
      this.handlePointerUp = this.handlePointerUp.bind(this);
      this.handlePointerCancel = this.handlePointerCancel.bind(this);
      this.handlePointerLeave = this.handlePointerLeave.bind(this);
      this.handleContextMenu = this.handleContextMenu.bind(this);
      this.handleWheel = this.handleWheel.bind(this);
      this.handleTouchEnd = this.handleTouchEnd.bind(this);
      this.handleStageClick = this.handleStageClick.bind(this);
      this.handleKeyDown = this.handleKeyDown.bind(this);
      this.handleKeyUp = this.handleKeyUp.bind(this);
      this.handleWindowBlur = this.handleWindowBlur.bind(this);
      this._runHoldLoop = this._runHoldLoop.bind(this);
    }

    /**
     * Initializes and mounts gesture subsystem onto the SVG stage
     */
    init(stageSvg, sceneRoot) {
      this.stageSvg = stageSvg || document.getElementById('stage-svg');
      this.sceneRoot = sceneRoot || document.getElementById('scene-root');
      if (!this.stageSvg) return;

      this.setupDomLayers();
      this.setupEventListeners();
      this.setupGlassHud();
      this.setupXRayTooltip();
      this._syncCartridgeControls();
      this.enhanceSceneInteractivity();

      // Load external player-gestures.ast override (if configured) and re-apply HUD/controls only if profile changed
      const prevProfileVersion = this._profileVersion;
      this.loadPlayerGesturesProfile()
        .then(() => {
          if (this._profileVersion === prevProfileVersion) return;
          const wasPenActive = this.isPenActive;
          this._rebuildGlassHud();
          this._syncCartridgeControls();
          if (wasPenActive && this._isControlEnabled('whiteboard') && !this.isPenActive) {
            this.togglePen(true);
          }
          this.enhanceSceneInteractivity();
        })
        .catch(() => {});

      // Listen for scene load & reset changes (guard duplicate registration)
      if (!this._presetListenerBound && this.engine && typeof this.engine.on === 'function') {
        this._presetListenerBound = true;
        const resetInteractionState = () => {
          this._releaseAllHeldInputs(false);
          if (typeof this.resetCompoundGestureState === 'function') {
            this.resetCompoundGestureState('reset');
          }
          if (this._activeHoverVars) this._activeHoverVars.clear();
          if (this._activePressVars) this._activePressVars.clear();
          this.invalidateGestureCache();
          this._lastSyncedTimelineVal = null;
          if (this._activeDrags) this._activeDrags.clear();
          if (this._pendingTapOrDrag) this._pendingTapOrDrag.clear();
          this._activeKeyboardGrab = null;
          this.isDragging = false;
          this.dragTarget = null;
          this.dragMode = null;
          this._genericDragCfg = null;
          this._activeAimState = null;
          this._wasPlayingBeforeDrag = false;
          this.hideXRayPopup();
          this._syncCartridgeControls();
          this.enhanceSceneInteractivity();
        };
        this.engine.on('presetchange', () => {
          resetInteractionState();
          setTimeout(() => {
            this._syncCartridgeControls();
            this.enhanceSceneInteractivity();
          }, 50);
        });
        this.engine.on('simreset', () => {
          resetInteractionState();
        });
      }

      this._bindTimelineVarSync();
      if (this.engine && typeof this.engine._onGesturesReady === 'function') {
        try { this.engine._onGesturesReady(this); } catch (_) {}
      }
    }

    // =========================================================================
    // player-gestures.ast Loader, Skills Compiler & Controls (delegated to site-gestures-profile.js)
    // =========================================================================

    async loadPlayerGesturesProfile() {
      const _p = _getGesturesProfile();
      const prof = _p && typeof _p.loadPlayerGesturesProfile === 'function' ? await _p.loadPlayerGesturesProfile.call(this) : this.playerProfile;
      this.invalidateGestureCache();
      if (this.engine && this.engine.scene && _p && typeof _p.expandSceneSkills === 'function') {
        const expanded = _p.expandSceneSkills.call(this, this.engine.scene, this.playerProfile && this.playerProfile.skills);
        if (expanded && typeof this.engine.mountSceneAsset === 'function' && this.container) {
          this.engine.mountSceneAsset(this.engine.scene, this.container);
          this._syncCartridgeControls();
        }
      }
      return prof;
    }

    invalidateGestureCache() {
      const _p = _getGesturesProfile();
      if (_p && typeof _p.invalidateGestureCache === 'function') {
        _p.invalidateGestureCache.call(this);
      } else {
        this._profileVersion = (this._profileVersion || 0) + 1;
        this._gestureCache = null;
        this._lastHoverTargetEl = null;
        this._lastHoverCache = null;
      }
    }

    // =========================================================================
    // DOM Layers & Event Listeners
    // =========================================================================

    setupDomLayers() {
      let inkGroup = this.stageSvg.querySelector('#annotation-ink-root');
      if (!inkGroup) {
        inkGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        inkGroup.id = 'annotation-ink-root';
        inkGroup.style.pointerEvents = 'none';
        this.stageSvg.appendChild(inkGroup);
      }
      this.inkRoot = inkGroup;

      let hudGroup = this.stageSvg.querySelector('#stage-hud-root');
      if (!hudGroup) {
        hudGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        hudGroup.id = 'stage-hud-root';
        this.stageSvg.appendChild(hudGroup);
      }
      hudGroup.style.pointerEvents = 'none';
      this.hudRoot = hudGroup;
    }

    setupEventListeners() {
      if (!this.stageSvg) return;

      if (!this.stageSvg.hasAttribute('tabindex')) {
        this.stageSvg.setAttribute('tabindex', '0');
      }
      this.stageSvg.style.outline = 'none';
      this.stageSvg.style.touchAction = 'none';

      if (this._boundStageSvg !== this.stageSvg) {
        if (this._boundStageSvg) {
          this._boundStageSvg.removeEventListener('pointerdown', this.handlePointerDown);
          this._boundStageSvg.removeEventListener('pointerleave', this.handlePointerLeave);
          this._boundStageSvg.removeEventListener('contextmenu', this.handleContextMenu);
          this._boundStageSvg.removeEventListener('wheel', this.handleWheel);
          this._boundStageSvg.removeEventListener('click', this.handleStageClick);
        }
        this.stageSvg.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
        this.stageSvg.addEventListener('pointerleave', this.handlePointerLeave);
        this.stageSvg.addEventListener('contextmenu', this.handleContextMenu);
        this.stageSvg.addEventListener('wheel', this.handleWheel, { passive: true });
        this.stageSvg.addEventListener('click', this.handleStageClick, { passive: true });
        this._boundStageSvg = this.stageSvg;
      }

      if (!this._windowListenersBound && typeof window !== 'undefined') {
        this._windowListenersBound = true;
        this._declarativeKeyBound = true;
        this._onWindowMessage = (ev) => {
          this._handleWhiteboardMessage(ev);
        };
        window.addEventListener('pointermove', this.handlePointerMove, { passive: false });
        window.addEventListener('pointerup', this.handlePointerUp);
        window.addEventListener('pointercancel', this.handlePointerCancel);
        window.addEventListener('touchend', this.handleTouchEnd, { passive: true });
        window.addEventListener('keydown', this.handleKeyDown, true);
        window.addEventListener('keyup', this.handleKeyUp, true);
        window.addEventListener('blur', this.handleWindowBlur);
        window.addEventListener('message', this._onWindowMessage);
      }
    }

    destroy() {
      this._releaseAllHeldInputs(false);
      if (this._activeDrags) this._activeDrags.clear();
      if (this._pendingTapOrDrag) this._pendingTapOrDrag.clear();
      this._activeKeyboardGrab = null;
      if (this._announceTimer) {
        clearTimeout(this._announceTimer);
        this._announceTimer = null;
      }
      if (this._activeHoverVars) this._activeHoverVars.clear();
      if (this._activeHoverActions) this._activeHoverActions.clear();
      if (this._activePressVars) this._activePressVars.clear();
      if (this._boundStageSvg) {
        this._boundStageSvg.removeEventListener('pointerdown', this.handlePointerDown);
        this._boundStageSvg.removeEventListener('pointerleave', this.handlePointerLeave);
        this._boundStageSvg.removeEventListener('contextmenu', this.handleContextMenu);
        this._boundStageSvg.removeEventListener('wheel', this.handleWheel);
        this._boundStageSvg.removeEventListener('click', this.handleStageClick);
        this._boundStageSvg = null;
      }
      if (this._windowListenersBound && typeof window !== 'undefined') {
        window.removeEventListener('pointermove', this.handlePointerMove);
        window.removeEventListener('pointerup', this.handlePointerUp);
        window.removeEventListener('pointercancel', this.handlePointerCancel);
        window.removeEventListener('touchend', this.handleTouchEnd);
        window.removeEventListener('keydown', this.handleKeyDown, true);
        window.removeEventListener('keyup', this.handleKeyUp, true);
        window.removeEventListener('blur', this.handleWindowBlur);
        if (this._onWindowMessage) {
          window.removeEventListener('message', this._onWindowMessage);
          this._onWindowMessage = null;
        }
        this._windowListenersBound = false;
        this._declarativeKeyBound = false;
      }
      if (this._mediaInputSinks) this._mediaInputSinks.clear();
    }

    _handleWhiteboardMessage(ev) {
      const _w = _getGesturesWhiteboard();
      if (_w && typeof _w.handleWhiteboardMessage === 'function') {
        _w.handleWhiteboardMessage.call(this, ev);
        return;
      }
      const t = ev && ev.data && ev.data.type;
      if (
        t === 'IMPORT_WHITEBOARD_INK' ||
        t === 'LOAD_WHITEBOARD_INK' ||
        t === 'CLEAR_WHITEBOARD_INK' ||
        t === 'UNDO_WHITEBOARD_INK' ||
        t === 'REDO_WHITEBOARD_INK' ||
        t === 'EXPORT_WHITEBOARD_INK' ||
        t === 'TOGGLE_PEN'
      ) {
        const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
        if (_ll && typeof _ll.ensureWhiteboard === 'function') {
          _ll.ensureWhiteboard().then((mod) => {
            if (mod && typeof mod.handleWhiteboardMessage === 'function') {
              mod.handleWhiteboardMessage.call(this, ev);
            }
          }).catch(() => {});
        }
      }
    }

    handleStageClick() {
      try {
        const primeFn = (typeof window !== 'undefined' && typeof window.primeMobileAudioAndTts === 'function')
          ? window.primeMobileAudioAndTts
          : (typeof global !== 'undefined' && typeof global.primeMobileAudioAndTts === 'function' ? global.primeMobileAudioAndTts : null);
        if (primeFn) {
          primeFn(this.engine && this.engine.audioSynth);
        } else if (this.engine && this.engine.audioSynth && typeof this.engine.audioSynth.unlock === 'function') {
          this.engine.audioSynth.unlock();
        }
      } catch (_) {}
      this._flushPendingTouchAudio(null);
    }

    // =========================================================================
    // Universal Media-Agnostic Input Route Bus (Decoupled from any media runtime)
    // =========================================================================

    registerMediaInputSink(id, sink) {
      if (!id || !sink || typeof sink !== 'object') return this;
      this._mediaInputSinks.set(String(id), sink);
      return this;
    }

    unregisterMediaInputSink(id) {
      if (!id) return this;
      this._mediaInputSinks.delete(String(id));
      return this;
    }

    hasActiveMediaInputSink(channel = null) {
      if (!this._mediaInputSinks || this._mediaInputSinks.size === 0) return false;
      if (!channel) return true;
      for (const sink of this._mediaInputSinks.values()) {
        if (sink && (typeof sink.onInput === 'function' || typeof sink[channel] === 'function')) {
          return true;
        }
      }
      return false;
    }

    _getMediaInputRoute(eventName) {
      const routes = this.playerProfile && Array.isArray(this.playerProfile.mediaRoutes)
        ? this.playerProfile.mediaRoutes
        : [];
      return routes.find(r => r && r.event === eventName) || null;
    }

    routeMediaInputEvent(eventName, rawEvent, svgPt = null) {
      if (!this._mediaInputSinks || this._mediaInputSinks.size === 0) return null;
      const route = this._getMediaInputRoute(eventName);
      if (!route || !route.channel) return null;
      if (route.switch && !this._isControlEnabled(route.switch)) return null;
      if (route.gate === 'whiteboard' && this.isPenActive && this._isControlEnabled('whiteboard')) {
        return null;
      }
      if (route.throttleMs && route.throttleMs > 0) {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const prev = this._mediaRouteThrottleTs.get(route.channel) || 0;
        if (now - prev < route.throttleMs) return { routed: true, throttled: true };
        this._mediaRouteThrottleTs.set(route.channel, now);
      }

      const payload = {
        channel: route.channel,
        eventName,
        route,
        originalEvent: rawEvent || null,
        svgPt: svgPt || (
          route.coords === 'svg' && rawEvent && typeof rawEvent.clientX === 'number'
            ? this.screenToSvg(rawEvent.clientX, rawEvent.clientY)
            : null
        )
      };

      if (rawEvent && (route.channel === 'key-down' || route.channel === 'key-up')) {
        payload.code = typeof rawEvent.code === 'string' ? rawEvent.code : '';
        payload.key = typeof rawEvent.key === 'string' ? rawEvent.key : '';
        payload.keyCode = typeof rawEvent.keyCode === 'number' ? rawEvent.keyCode : 0;
        payload.shiftKey = Boolean(rawEvent.shiftKey);
        payload.repeat = Boolean(rawEvent.repeat);
      } else if (rawEvent && route.channel === 'wheel') {
        payload.deltaY = typeof rawEvent.deltaY === 'number' ? rawEvent.deltaY : 0;
      }

      let routed = false;
      let consumed = false;
      let exclusive = false;
      for (const sink of this._mediaInputSinks.values()) {
        if (!sink) continue;
        const handler = typeof sink[route.channel] === 'function'
          ? sink[route.channel]
          : (typeof sink.onInput === 'function' ? sink.onInput : null);
        if (!handler) continue;
        routed = true;
        try {
          const res = handler.call(sink, payload);
          if (res === true || (res && res.consumed)) consumed = true;
          if (res && res.exclusive) exclusive = true;
        } catch (err) {
          console.warn('[ASTDirectGestureSubsystem] Media input sink error:', err);
        }
        if (route.channel === 'pointer-down' && sink.exclusivePointer !== false) {
          exclusive = true;
        }
        if (route.channel === 'key-down' && sink.exclusiveKeyboard !== false) {
          exclusive = true;
        }
      }

      if (routed && rawEvent && typeof rawEvent.preventDefault === 'function' && route.channel === 'key-down') {
        const sceneKbs = this.engine && this.engine.scene && Array.isArray(this.engine.scene.keyBindings)
          ? this.engine.scene.keyBindings
          : null;
        const matchesSceneKb = Boolean(
          sceneKbs && sceneKbs.some((kb) => kb && (
            (kb.code && payload.code && kb.code === payload.code) ||
            (kb.key && payload.key && (kb.key === payload.key || (kb.key.length === 1 && payload.key.length === 1 && kb.key.toLowerCase() === payload.key.toLowerCase())))
          ))
        );
        const shouldCapture = consumed || matchesSceneKb || (
          Array.isArray(route.captureKeys) &&
          (route.captureKeys.includes(payload.code) || route.captureKeys.includes(payload.key))
        );
        if (shouldCapture) rawEvent.preventDefault();
      }

      return routed ? { routed, consumed, exclusive, channel: route.channel } : null;
    }

    dispatchExternalMediaInput(channel, payload = {}) {
      if (!this._mediaInputSinks || this._mediaInputSinks.size === 0) return false;
      if (!this._isControlEnabled('media-input')) return false;
      const packet = { ...payload, channel, external: true };
      let routed = false;
      for (const sink of this._mediaInputSinks.values()) {
        if (!sink) continue;
        const handler = typeof sink[channel] === 'function'
          ? sink[channel]
          : (typeof sink.onInput === 'function' ? sink.onInput : null);
        if (!handler) continue;
        routed = true;
        try {
          handler.call(sink, packet);
        } catch (err) {
          console.warn('[ASTDirectGestureSubsystem] External media input sink error:', err);
        }
      }
      return routed;
    }

    togglePen(forceState) {
      const _w = _getGesturesWhiteboard();
      if (_w && typeof _w.togglePen === 'function') {
        _w.togglePen.call(this, forceState);
        return;
      }
      if (forceState === false && !this.isPenActive) return;
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureWhiteboard === 'function') {
        _ll.ensureWhiteboard().then((mod) => {
          if (mod && typeof mod.togglePen === 'function') {
            mod.togglePen.call(this, forceState);
          }
        }).catch(() => {});
      }
    }

    createHudButton(icon, title, onClick) {
      const _h = _getGesturesHud();
      if (_h && typeof _h.createHudButton === 'function') {
        return _h.createHudButton.call(this, icon, title, onClick);
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.title = title;
      btn.textContent = icon;
      btn.onclick = onClick;
      return btn;
    }

    getActiveDragCount() {
      if (this._activeDrags && this._activeDrags.size > 0) return this._activeDrags.size;
      return this.isDragging && this.dragTarget ? 1 : 0;
    }

    /**
     * Registers a named universal key/skill action on this instance without editing core dispatch.
     */
    registerAction(name, handler) {
      if (name && typeof handler === 'function') {
        this._customActions.set(String(name), handler);
        this.invalidateGestureCache();
      }
      return this;
    }

    /**
     * Registers a declarative gesture skill primitive type on this instance.
     * spec: { enhance?(el, g, scene, vm), onPointerDown?(e, g, el, svgPt, scene, vm) }
     */
    registerGestureSkill(type, spec) {
      if (type && spec && typeof spec === 'object') {
        const canonicalType = ASTDirectGestureSubsystem._normalizePrimitiveType(type);
        this._customGestureSkills.set(canonicalType, spec);
        this.invalidateGestureCache();
      }
      return this;
    }

    /**
     * Registers an extensible pointer drag mode handler ({ onMove?(svgPt, ev, vm), onEnd?(ev, vm) }).
     */
    registerDragMode(mode, handler) {
      if (mode && handler && typeof handler === 'object') {
        if (!this._customDragModes) this._customDragModes = new Map();
        this._customDragModes.set(String(mode), handler);
      }
      return this;
    }

    /**
     * Registers additional declarative (:skills ...) AST blocks dynamically on this instance.
     */
    registerSkillsAst(astText) {
      if (!astText || typeof astText !== 'string') return this;
      const _p = _getGesturesProfile();
      if (_p && typeof _p._parseSkillsBlock === 'function' && this.playerProfile) {
        const parsed = _p._parseSkillsBlock.call(this, astText);
        if (!(this.playerProfile.skills instanceof Map)) {
          this.playerProfile.skills = new Map();
        }
        parsed.forEach((def, k) => this.playerProfile.skills.set(k, def));
        this.invalidateGestureCache();
      }
      return this;
    }

    // =========================================================================
    // Host Gesture Policy Envelope (Gesture Hypervision)
    // =========================================================================

    _normalizeGesturePolicy(policyInput) {
      const PRESETS = ASTDirectGestureSubsystem.GESTURE_POLICY_PRESETS;
      const KNOWN_CONTROLS = ASTDirectGestureSubsystem.KNOWN_CONTROL_FLAGS;
      const input = (policyInput && typeof policyInput === 'object') ? policyInput : {};
      const presetKey = (typeof input.preset === 'string' && PRESETS[input.preset]) ? input.preset : 'standard';
      const base = PRESETS[presetKey];

      const lockedControls = {};
      if (base.lockedControls) {
        Object.entries(base.lockedControls).forEach(([k, v]) => {
          if (KNOWN_CONTROLS.has(k) && v === false) lockedControls[k] = false;
        });
      }
      if (input.lockedControls && typeof input.lockedControls === 'object') {
        Object.entries(input.lockedControls).forEach(([rawKey, val]) => {
          const k = String(rawKey || '').replace(/^:/, '').trim().toLowerCase();
          if (!KNOWN_CONTROLS.has(k)) return;
          if (val === false || val === 'off' || val === ':off') {
            lockedControls[k] = false;
          } else if (val === true || val === 'on' || val === ':on') {
            delete lockedControls[k];
          }
        });
      }

      const allowSiteDirectives = typeof input.allowSiteDirectives === 'boolean'
        ? input.allowSiteDirectives
        : base.allowSiteDirectives;

      let allowedDirectiveActions = Array.isArray(base.allowedDirectiveActions)
        ? [...base.allowedDirectiveActions]
        : null;
      if (input.allowedDirectiveActions === null) {
        allowedDirectiveActions = null;
      } else if (Array.isArray(input.allowedDirectiveActions)) {
        allowedDirectiveActions = input.allowedDirectiveActions
          .filter((a) => typeof a === 'string' && a.trim().length > 0)
          .map((a) => a.trim().replace(/-/g, '_'))
          .slice(0, 16);
      }

      const readOnly = typeof input.readOnly === 'boolean' ? input.readOnly : base.readOnly;
      const motorAssist = typeof input.motorAssist === 'boolean' ? input.motorAssist : base.motorAssist;

      let dragThresholdOverride = base.dragThresholdOverride;
      if (input.dragThresholdOverride === null) {
        dragThresholdOverride = null;
      } else if (typeof input.dragThresholdOverride === 'number' && Number.isFinite(input.dragThresholdOverride)) {
        dragThresholdOverride = Math.max(0, Math.min(24, Math.round(input.dragThresholdOverride)));
      }

      let touchPadBoost = base.touchPadBoost;
      if (typeof input.touchPadBoost === 'number' && Number.isFinite(input.touchPadBoost)) {
        touchPadBoost = Math.max(0, Math.min(24, Math.round(input.touchPadBoost)));
      }

      let maxActionsPerSec = base.maxActionsPerSec;
      if (typeof input.maxActionsPerSec === 'number' && Number.isFinite(input.maxActionsPerSec)) {
        maxActionsPerSec = Math.max(0, Math.min(120, Math.round(input.maxActionsPerSec)));
      }

      return {
        preset: presetKey,
        lockedControls,
        allowSiteDirectives,
        allowedDirectiveActions,
        readOnly,
        motorAssist,
        dragThresholdOverride,
        touchPadBoost,
        maxActionsPerSec
      };
    }

    /**
     * Applies a Host Gesture Policy Envelope from the host hypervisor.
     * Policies are strictly non-overridable by cartridge (:controls ...) or skills.
     */
    setGesturePolicy(policyInput) {
      const prevMotorAssist = Boolean(this.gesturePolicy && this.gesturePolicy.motorAssist);
      const nextPolicy = this._normalizeGesturePolicy(policyInput);
      this.gesturePolicy = nextPolicy;
      this._actionWindowStart = 0;
      this._actionWindowCount = 0;

      if (prevMotorAssist && !nextPolicy.motorAssist) {
        this.resetCompoundGestureState('policy');
      }
      if (nextPolicy.readOnly && typeof this.cancelActiveDrag === 'function') {
        this.cancelActiveDrag(null);
      }
      if (typeof this._syncCartridgeControls === 'function') {
        this._syncCartridgeControls();
      }
      if (this.stageSvg && typeof this.enhanceSceneInteractivity === 'function') {
        this.enhanceSceneInteractivity();
      }
      const snapshot = this.getGesturePolicy();
      if (this.engine && typeof this.engine.emit === 'function') {
        this.engine.emit('gesturepolicy', snapshot);
      }
      return snapshot;
    }

    applyGesturePolicyPreset(presetName, overrides = null) {
      const merged = Object.assign({ preset: String(presetName || 'standard') }, overrides && typeof overrides === 'object' ? overrides : {});
      return this.setGesturePolicy(merged);
    }

    getGesturePolicy() {
      const p = this.gesturePolicy || this._normalizeGesturePolicy({ preset: 'standard' });
      return {
        preset: p.preset,
        lockedControls: { ...p.lockedControls },
        allowSiteDirectives: p.allowSiteDirectives,
        allowedDirectiveActions: Array.isArray(p.allowedDirectiveActions) ? [...p.allowedDirectiveActions] : null,
        readOnly: p.readOnly,
        motorAssist: p.motorAssist,
        dragThresholdOverride: p.dragThresholdOverride,
        touchPadBoost: p.touchPadBoost,
        maxActionsPerSec: p.maxActionsPerSec
      };
    }

    /**
     * Resets active compound gesture states (:sequence progress, armed Motor-Assist :chord, latched holds).
     */
    resetCompoundGestureState(reason = 'reset') {
      let changed = false;
      if (this._sequenceStates && this._sequenceStates.size > 0) {
        this._sequenceStates.forEach((st) => {
          if (st && st.progressVar && this.engine && this.engine.vars && this.engine.vars[st.progressVar] !== 0) {
            this._writeEngineVar(st.progressVar, 0);
            changed = true;
          }
        });
        this._sequenceStates.clear();
      }
      if (this._armedChords && this._armedChords.size > 0) {
        this._armedChords.forEach((st) => {
          if (st && st.armedVar && this.engine && this.engine.vars && this.engine.vars[st.armedVar] !== 0) {
            this._writeEngineVar(st.armedVar, 0);
            changed = true;
          }
        });
        this._armedChords.clear();
      }
      if (this._heldChordTargets && this._heldChordTargets.size > 0) {
        this._heldChordTargets.clear();
      }
      if (this._latchedHolds && this._latchedHolds.size > 0) {
        const latched = Array.from(this._latchedHolds.values());
        this._latchedHolds.clear();
        for (let i = 0; i < latched.length; i++) {
          const item = latched[i];
          if (item && item.gesture && this._releaseHoldForGesture(item.gesture)) {
            changed = true;
          }
        }
      }
      if (changed && reason !== 'reset' && this.engine && typeof this.engine.applyBindings === 'function') {
        this.engine.applyBindings(this.engine.progress || 0, 0, false);
      }
      return changed;
    }

    /**
     * Returns active switches, parsed player-gestures.ast primitives, registered skills,
     * active Host Gesture Policy Envelope, and supported compound AST combinators.
     */
    getCapabilities() {
      const mergedSkills = this._buildSceneSkillRegistry
        ? this._buildSceneSkillRegistry(this.engine && this.engine.scene, this.playerProfile && this.playerProfile.skills)
        : (this.playerProfile && this.playerProfile.skills instanceof Map ? this.playerProfile.skills : new Map());
      return {
        controls: { ...this.activeControls },
        controlMask: this.controlMask,
        defaults: { ...this.playerProfile.defaults },
        gesturePolicy: this.getGesturePolicy(),
        compoundCombinators: ['when', 'do', 'sequence', 'chord'],
        primitives: Array.isArray(this.playerProfile.primitives) ? [...this.playerProfile.primitives] : [],
        mediaRoutes: Array.isArray(this.playerProfile.mediaRoutes) ? [...this.playerProfile.mediaRoutes] : [],
        mediaSinks: this._mediaInputSinks ? Array.from(this._mediaInputSinks.keys()) : [],
        universalActions: Array.from(new Set([
          ...this.playerProfile.universalKeys.map(k => k.action).filter(Boolean),
          'step-slide',
          'goto-slide',
          'navigate',
          'load-cartridge',
          'toggle-bsl',
          'toggle-sound',
          'open-tutor',
          'set-render-mode',
          'site-directive',
          'toggle-xray',
          'toggle-audio',
          'seek',
          'seek-if-paused',
          'reset-vars',
          'reset-camera',
          'reset',
          'set-palette',
          'cycle-palette',
          'start-coroutine',
          'stop-coroutine',
          ...Array.from(ASTDirectGestureSubsystem._customActions.keys()),
          ...Array.from(this._customActions.keys())
        ])),
        customDragModes: Array.from(new Set([
          ...Array.from(ASTDirectGestureSubsystem._customDragModes.keys()),
          ...(this._customDragModes ? Array.from(this._customDragModes.keys()) : [])
        ])),
        customGestureSkills: Array.from(new Set([
          ...Array.from(ASTDirectGestureSubsystem._customGestureSkills.keys()),
          ...Array.from(this._customGestureSkills.keys())
        ])),
        astSkills: Array.from(mergedSkills.keys()),
        astSkillGraph: Array.from(mergedSkills.keys()).map((id) => {
          const resolved = this._resolveSkillDefinition(id, mergedSkills);
          return {
            id,
            extends: resolved ? resolved.extends : [],
            chain: resolved ? resolved.chain : [id]
          };
        })
      };
    }

    /**
     * Returns an MCP-style, non-overlapping canonical Gesture Power Bank manifest
     * separating recommended authoring blocks from legacy compatibility aliases
     * so on-device Gemini Nano never gets confused by duplicate skill names.
     */
    getPowerBankManifest() {
      const caps = this.getCapabilities();
      const available = new Set(caps.astSkills || []);
      const legacyAliases = ['stage-timeline', 'wasd-mover', 'arrow-mover', 'hover-button'];
      const pick = (ids) => ids.filter((id) => available.has(id));
      return {
        version: 'power-bank-v1',
        canonical: {
          pagers: pick(['stepped-pager', 'slide-deck', 'storybook-reader', 'hotspot-diagram', 'scenario-quiz']),
          atlases: pick(['interactive-map']),
          puzzles: pick(['puzzle-grid', 'crossword-puzzle', 'drag-match']),
          controls: pick(['state-button', 'hold-button', 'hold-axis', 'mode-screens']),
          timelines: pick(['frame-timeline']),
          workbenches: pick(['electronic-lab', 'brick-builder'])
        },
        unifiedPuzzleActions: [
          'puzzle-select',
          'puzzle-move',
          'puzzle-input',
          'puzzle-backspace',
          'puzzle-check',
          'puzzle-hint',
          'puzzle-reveal',
          'puzzle-reset'
        ].filter((a) => caps.universalActions.includes(a)),
        dragModes: caps.customDragModes,
        legacyAliases: pick(legacyAliases)
      };
    }
  }

  ASTDirectGestureSubsystem.KNOWN_CONTROL_FLAGS = new Set([
    'arrow-step',
    'num-jump',
    'space-play',
    'scrub',
    'quiz-keys',
    'whiteboard',
    'xray',
    'audio',
    'param-hud',
    'player-keys',
    'media-input'
  ]);

  ASTDirectGestureSubsystem.GESTURE_POLICY_PRESETS = Object.freeze({
    standard: Object.freeze({
      preset: 'standard',
      lockedControls: Object.freeze({}),
      allowSiteDirectives: true,
      allowedDirectiveActions: null,
      readOnly: false,
      motorAssist: false,
      dragThresholdOverride: null,
      touchPadBoost: 0,
      maxActionsPerSec: 0
    }),
    exam: Object.freeze({
      preset: 'exam',
      lockedControls: Object.freeze({ xray: false, whiteboard: false, 'param-hud': false }),
      allowSiteDirectives: false,
      allowedDirectiveActions: Object.freeze([]),
      readOnly: false,
      motorAssist: false,
      dragThresholdOverride: null,
      touchPadBoost: 0,
      maxActionsPerSec: 30
    }),
    kiosk: Object.freeze({
      preset: 'kiosk',
      lockedControls: Object.freeze({ whiteboard: false, 'param-hud': false, 'player-keys': false }),
      allowSiteDirectives: false,
      allowedDirectiveActions: Object.freeze([]),
      readOnly: false,
      motorAssist: false,
      dragThresholdOverride: 6,
      touchPadBoost: 6,
      maxActionsPerSec: 25
    }),
    'motor-assist': Object.freeze({
      preset: 'motor-assist',
      lockedControls: Object.freeze({}),
      allowSiteDirectives: true,
      allowedDirectiveActions: null,
      readOnly: false,
      motorAssist: true,
      dragThresholdOverride: 10,
      touchPadBoost: 12,
      maxActionsPerSec: 0
    }),
    readonly: Object.freeze({
      preset: 'readonly',
      lockedControls: Object.freeze({ whiteboard: false, scrub: false, 'param-hud': false }),
      allowSiteDirectives: false,
      allowedDirectiveActions: Object.freeze([]),
      readOnly: true,
      motorAssist: false,
      dragThresholdOverride: null,
      touchPadBoost: 0,
      maxActionsPerSec: 0
    })
  });

  ASTDirectGestureSubsystem._customActions = new Map();
  ASTDirectGestureSubsystem._customGestureSkills = new Map();
  ASTDirectGestureSubsystem._customDragModes = new Map();
  ASTDirectGestureSubsystem._pluginSkillsAst = [];
  ASTDirectGestureSubsystem._pluginSkillsVersion = 0;

  ASTDirectGestureSubsystem._normalizePrimitiveType = function (type) {
    const raw = String(type || '').replace(/^:/, '').trim();
    if (raw === 'on-click' || raw === 'interactive') return 'clickable';
    if (raw === 'on-key') return 'key';
    if (raw === 'on-hover') return 'hoverable';
    if (raw === 'on-context') return 'contextmenu';
    return raw;
  };

  ASTDirectGestureSubsystem.registerAction = function (name, handler) {
    if (name && typeof handler === 'function') {
      ASTDirectGestureSubsystem._customActions.set(String(name), handler);
    }
    return ASTDirectGestureSubsystem;
  };

  ASTDirectGestureSubsystem.registerGestureSkill = function (type, spec) {
    if (type && spec && typeof spec === 'object') {
      const canonicalType = ASTDirectGestureSubsystem._normalizePrimitiveType(type);
      ASTDirectGestureSubsystem._customGestureSkills.set(canonicalType, spec);
    }
    return ASTDirectGestureSubsystem;
  };

  ASTDirectGestureSubsystem.registerDragMode = function (mode, handler) {
    if (mode && handler && typeof handler === 'object') {
      ASTDirectGestureSubsystem._customDragModes.set(String(mode), handler);
    }
    return ASTDirectGestureSubsystem;
  };

  ASTDirectGestureSubsystem.registerSkillsAst = function (astText) {
    if (astText && typeof astText === 'string') {
      if (!ASTDirectGestureSubsystem._pluginSkillsAst.includes(astText)) {
        ASTDirectGestureSubsystem._pluginSkillsAst.push(astText);
        ASTDirectGestureSubsystem._pluginSkillsVersion++;
      }
    }
    return ASTDirectGestureSubsystem;
  };

  // Compact prototype delegation table for peer gesture modules (preserves standalone fallback safety)
  function _installPeerDelegates(proto, getMod, specs) {
    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      const name = typeof spec === 'string' ? spec : spec[0];
      const fallback = typeof spec === 'string' ? undefined : spec[1];
      proto[name] = function () {
        const mod = getMod();
        if (mod && typeof mod[name] === 'function') {
          return mod[name].apply(this, arguments);
        }
        return typeof fallback === 'function' ? fallback.apply(this, arguments) : fallback;
      };
    }
  }

  _installPeerDelegates(ASTDirectGestureSubsystem.prototype, _getGesturesProfile, [
    ['_stripSexpComments', (s) => String(s || '')],
    ['_extractSexpBlock', null],
    ['_extractChildSexps', () => []],
    ['_extractAllSexpBlocks', () => []],
    ['_stripChildSexps', ''],
    ['_kebabToCamel', (k) => String(k || '')],
    ['_escapeTemplateValue', (v) => String(v ?? '')],
    ['_resolveSkillParams', () => ({})],
    ['_expandSkillTemplate', (raw) => raw],
    ['_parseSkillsBlock', () => new Map()],
    ['_parseSkillStepSexp', null],
    ['_expandSkillStep', (step) => step],
    ['_buildSceneSkillRegistry', () => new Map()],
    ['_resolveSkillDefinition', null],
    ['expandSceneSkills', false],
    ['_parseKeywordAttrs', () => ({})],
    ['_parseControlsBlock', () => ({})],
    '_parsePlayerGesturesAST',
    ['_getRawCartridgeAst', ''],
    ['_resolveSceneSkillUsages', () => []],
    ['_resolveSkillGestures', () => []],
    ['_getActiveTimelineSyncSpec', null],
    '_bindTimelineVarSync',
    '_syncCartridgeControls',
    ['_isControlEnabled', function (flagName) { return this.activeControls[flagName] !== false; }],
    '_setElementControlVisibility',
    '_applyControlVisibility',
    ['_normalizeGesture', (g) => g],
    ['_getSceneGestureCache', (scene) => {
      const all = (scene && Array.isArray(scene.gestures)) ? scene.gestures : [];
      return { all, keys: all, pointer: all, hover: all, trackball: all };
    }],
    ['_getNormalizedSceneGestures', (scene) => (scene && Array.isArray(scene.gestures)) ? scene.gestures : []],
    ['_findPrimarySteppedVar', null]
  ]);

  _installPeerDelegates(ASTDirectGestureSubsystem.prototype, _getGesturesActions, [
    '_playNamedTone',
    ['_resolveVarBounds', () => ({ min: -Infinity, max: Infinity })],
    ['_resolveHoldReleaseValue', 0],
    '_writeEngineVar',
    '_speakGestureText',
    '_playToneSpec',
    '_flushPendingTouchAudio',
    'handleTouchEnd',
    '_readMatchedElementAttr',
    '_evalGestureExpr',
    ['_evalConditionExpr', (condExpr) => !condExpr],
    ['_evalGestureGuard', true],
    ['_checkGesturePolicyGate', true],
    ['_emitSiteDirective', false],
    ['_executeDeclarativeAction', false],
    ['_applyGesturePress', false],
    ['_applyContinuousGestureStep', false],
    ['_releaseHoldForGesture', false],
    ['_releasePointerEntry', false],
    '_releaseAllHeldInputs',
    '_ensureHoldLoop',
    '_stopHoldLoop',
    ['stepHoldLoop', false],
    '_runHoldLoop',
    ['_gestureMatchesKey', false],
    '_ensureInteractiveSimPlaying',
    'playAudioTone',
    'playValueTone',
    'announceLive'
  ]);

  _installPeerDelegates(ASTDirectGestureSubsystem.prototype, _getGesturesInput, [
    ['_handleCheckpointModalKeys', false],
    ['_executeUniversalKeyRule', false],
    'handleKeyDown',
    'handleKeyUp',
    'handleWindowBlur',
    'handlePointerLeave',
    'handleContextMenu',
    ['screenToSvg', () => ({ x: 0, y: 0 })],
    'enhanceSceneInteractivity',
    'handlePointerDown',
    'handlePointerMove',
    'handlePointerUp',
    'handlePointerCancel',
    'handleWheel',
    'handleTrackballDrag',
    'handleGenericDrag',
    'handleRotateDrag',
    'handleAimDrag',
    'handleBindInputDrag',
    ['cancelActiveDrag', false]
  ]);

  _installPeerDelegates(ASTDirectGestureSubsystem.prototype, _getGesturesWhiteboard, [
    'startInkStroke',
    'continueInkStroke',
    'endInkStroke',
    'eraseStrokeAt',
    'undoLastStroke',
    'redoLastStroke',
    'clearWhiteboardInk',
    ['exportInkToAST', ''],
    ['importInkFromAST', 0],
    ['exportInkToJSON', () => ({ type: 'AST_INK_SESSION', sceneId: 'whiteboard-session', timestamp: Date.now(), strokeCount: 0, strokes: [] })],
    ['importInkFromJSON', 0],
    'broadcastInkSession',
    'persistInkToSession',
    'restoreInkFromSession',
    'showFloatingNotice'
  ]);

  _installPeerDelegates(ASTDirectGestureSubsystem.prototype, _getGesturesHud, [
    '_rebuildGlassHud',
    'setupGlassHud',
    'setupXRayTooltip',
    'showXRayPopup',
    'hideXRayPopup',
    'createTouchRipple',
    'setupSimParametersHud'
  ]);

  // Expose globally (maintaining backward compatibility with existing index.html bootstrap)
  global.ASTDirectGestureSubsystem = ASTDirectGestureSubsystem;
  global.ASTSiteGestures = ASTDirectGestureSubsystem;

  // Load-order safe hooks: if lazy skill plugins already loaded before site-gestures, attach their actions/skills now.
  if (global.ASTArcadeRuntime && typeof global.ASTArcadeRuntime.registerWithGestures === 'function') {
    global.ASTArcadeRuntime.registerWithGestures(ASTDirectGestureSubsystem);
  }
  if (global.ASTGesturesMap && typeof global.ASTGesturesMap.registerWithGestures === 'function') {
    global.ASTGesturesMap.registerWithGestures(ASTDirectGestureSubsystem);
  }
  if (global.ASTScriptVM && typeof global.ASTScriptVM.registerWithGestures === 'function') {
    global.ASTScriptVM.registerWithGestures(ASTDirectGestureSubsystem);
  }

})(typeof window !== 'undefined' ? window : globalThis);
