/**
 * static/player/ast-embed.js
 *
 * Lumina Player — Zero-Dependency Commercial Drop-In Embed SDK (<lumina-player> / <ast-player>)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Usage on any external HTML page (zero build step, zero framework required):
 *
 *   <script src="https://YOUR-PLAYER-HOST/player/ast-embed.js" defer></script>
 *   <lumina-player
 *     src="https://YOUR-HOST/cartridges/ohms-law-lab.astb"
 *     poster="https://YOUR-HOST/cartridges/ohms-law-lab.svg"
 *     poster-label="Launch Ohm's Law Lab"
 *     theme="light"
 *     aspect="5/3">
 *   </lumina-player>
 */
(function (global) {
  'use strict';

  if (typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') return;

  const SCRIPT_BASE = (() => {
    try {
      const s = document.currentScript;
      if (s && s.src) return new URL('./', s.src).href;
    } catch (_) {}
    return './';
  })();

  const OBSERVED = [
    'src', 'manifest', 'preset', 'player-url', 'embed', 'theme',
    'bg', 'controls', 'autoplay', 'lang', 'aspect', 'reduced-motion',
    'touchpad', 'poster', 'poster-alt', 'poster-label', 'lazy', 'loading', 'sandbox'
  ];

  const SAFE_VAR_RE = /^[a-zA-Z0-9_]+$/;
  const SAFE_SEL_RE = /^#[a-zA-Z0-9_\-:]+$/;
  const SAFE_ACT_RE = /^[a-zA-Z0-9_\-]+$/;
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const DEFAULT_SANDBOX = 'allow-scripts allow-same-origin';

  function sanitizeUrl(raw, allowRelative) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    if (/^(?:javascript|vbscript|data:text\/html)/i.test(trimmed)) return '';
    try {
      const base = (typeof window !== 'undefined' && window.location && window.location.href) || 'https://localhost/';
      const parsed = new URL(trimmed, base);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
      if (allowRelative && (parsed.protocol === 'blob:' || parsed.protocol === 'file:')) return parsed.href;
    } catch (_) {}
    return '';
  }

  function sanitizeSandbox(raw) {
    if (!raw || typeof raw !== 'string') return DEFAULT_SANDBOX;
    const allowed = new Set([
      'allow-scripts',
      'allow-same-origin',
      'allow-forms',
      'allow-pointer-lock',
      'allow-downloads',
      'allow-popups',
      'allow-presentation'
    ]);
    const tokens = raw.split(/\s+/).filter((t) => allowed.has(t));
    if (!tokens.includes('allow-scripts')) tokens.unshift('allow-scripts');
    return tokens.join(' ');
  }

  function quoteAst(str) {
    return `"${String(str).replace(/\\/g, '').replace(/"/g, "'")}"`;
  }

  /**
   * Builds a compact Action Tuple v2 `(:act ...)` S-expression string from either a raw tuple
   * string or a structured command object.
   */
  function buildActionTuple(input) {
    if (typeof input === 'string') {
      const trimmed = input.trim();
      if (!trimmed) return '';
      return /^\(:act\b/i.test(trimmed) ? trimmed : `(:act ${trimmed})`;
    }
    if (!input || typeof input !== 'object') return '';

    const parts = [];
    if (typeof input.seek === 'number' && Number.isFinite(input.seek)) {
      parts.push(`:seek ${Math.max(0, Math.min(1, input.seek))}`);
    }
    const hiList = [];
    if (typeof input.highlight === 'string' && input.highlight.trim()) hiList.push(input.highlight.trim());
    if (Array.isArray(input.highlights)) {
      for (let i = 0; i < input.highlights.length; i++) {
        if (typeof input.highlights[i] === 'string' && input.highlights[i].trim()) {
          hiList.push(input.highlights[i].trim());
        }
      }
    }
    for (let i = 0; i < hiList.length; i++) {
      const sel = hiList[i].startsWith('#') ? hiList[i] : `#${hiList[i]}`;
      if (SAFE_SEL_RE.test(sel)) parts.push(`:highlight ${quoteAst(sel)}`);
    }
    if (typeof input.zoom === 'string' && input.zoom.trim()) {
      const sel = input.zoom.trim().startsWith('#') ? input.zoom.trim() : `#${input.zoom.trim()}`;
      if (SAFE_SEL_RE.test(sel)) parts.push(`:zoom ${quoteAst(sel)}`);
    }
    if (input.orbit && Number.isFinite(input.orbit.theta) && Number.isFinite(input.orbit.phi)) {
      parts.push(`:orbit :theta ${input.orbit.theta} :phi ${input.orbit.phi}`);
    }
    const varPairs = [];
    if (typeof input.varName === 'string' && input.varValue !== undefined) {
      varPairs.push([input.varName.trim(), input.varValue]);
    }
    if (input.vars && typeof input.vars === 'object') {
      const keys = Object.keys(input.vars);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i].trim();
        const v = input.vars[keys[i]];
        if (typeof v === 'number' || typeof v === 'string') varPairs.push([k, v]);
      }
    }
    for (let i = 0; i < varPairs.length; i++) {
      const [k, v] = varPairs[i];
      if (SAFE_VAR_RE.test(k) && !FORBIDDEN_KEYS.has(k)) {
        const valToken = typeof v === 'number' && Number.isFinite(v) ? String(v) : quoteAst(v);
        parts.push(`:var ${quoteAst(k)} ${valToken}`);
      }
    }
    if (typeof input.step === 'number' && Number.isFinite(input.step) && input.step >= 0) {
      parts.push(`:step ${Math.floor(input.step)}`);
    }
    if (input.reset === true) parts.push(':reset');
    if (typeof input.click === 'string' && input.click.trim()) {
      const sel = input.click.trim().startsWith('#') ? input.click.trim() : `#${input.click.trim()}`;
      if (SAFE_SEL_RE.test(sel)) parts.push(`:click ${quoteAst(sel)}`);
    }
    if (typeof input.action === 'string' && input.action.trim()) {
      const act = input.action.trim().toLowerCase();
      if (SAFE_ACT_RE.test(act)) parts.push(`:action ${quoteAst(act)}`);
    }
    if (typeof input.say === 'string' && input.say.trim()) {
      parts.push(`:say ${quoteAst(input.say.trim())}`);
    }

    return parts.length > 0 ? `(:act ${parts.join(' ')})` : '';
  }

  class AstPlayerElement extends HTMLElement {
    static get observedAttributes() {
      return OBSERVED;
    }

    constructor() {
      super();
      this._iframe = null;
      this._facade = null;
      this._observer = null;
      this._hydrated = false;
      this._ready = false;
      this._targetOrigin = '';
      this._pending = [];
      this._inflight = new Map();
      this._reqSeq = 0;
      this._onMessage = this._handleMessage.bind(this);
    }

    get isHydrated() {
      return this._hydrated;
    }

    get isReady() {
      return this._ready;
    }

    connectedCallback() {
      if (!this.style.display) this.style.display = 'block';
      this._applyContainerStyle();
      window.addEventListener('message', this._onMessage);
      if (this._shouldUsePosterFacade() && !this._hydrated) {
        this._renderPosterFacade();
      } else {
        this._mountIframe();
      }
    }

    disconnectedCallback() {
      window.removeEventListener('message', this._onMessage);
      this._disconnectObserver();
      for (const entry of this._inflight.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error('Lumina player disconnected'));
      }
      this._inflight.clear();
    }

    attributeChangedCallback(name, oldVal, newVal) {
      if (oldVal === newVal) return;
      if (name === 'aspect') {
        this._applyContainerStyle();
        return;
      }
      if (!this.isConnected) return;
      if (!this._hydrated && this._shouldUsePosterFacade()) {
        this._renderPosterFacade();
      } else {
        this._mountIframe();
      }
    }

    _shouldUsePosterFacade() {
      const lazyMode = (this.getAttribute('lazy') || '').trim().toLowerCase();
      if (lazyMode === 'eager' || lazyMode === 'false' || lazyMode === '0') return false;
      const poster = sanitizeUrl(this.getAttribute('poster'), true);
      if (poster) return true;
      return lazyMode === 'click' || lazyMode === 'visible' || lazyMode === 'true' || lazyMode === '1';
    }

    _disconnectObserver() {
      if (this._observer) {
        try { this._observer.disconnect(); } catch (_) {}
        this._observer = null;
      }
    }

    _applyContainerStyle() {
      const aspect = this.getAttribute('aspect') || '16/10';
      if (!this.style.width) this.style.width = '100%';
      if (!this.style.aspectRatio) this.style.aspectRatio = aspect;
      if (!this.style.position) this.style.position = 'relative';
      if (!this.style.overflow) this.style.overflow = 'hidden';
    }

    _renderPosterFacade() {
      this._disconnectObserver();
      const posterUrl = sanitizeUrl(this.getAttribute('poster'), true);
      const isDark = (this.getAttribute('theme') || 'dark').toLowerCase() !== 'light';
      const label = this.getAttribute('poster-label') || 'Launch Interactive Lab';
      const alt = this.getAttribute('poster-alt') || this.getAttribute('title') || 'Interactive vector preview';

      const wrap = document.createElement('div');
      wrap.setAttribute('data-lumina-facade', '1');
      wrap.style.cssText = [
        'position:relative',
        'width:100%',
        'height:100%',
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'cursor:pointer',
        'user-select:none',
        `background:${isDark ? '#0f172a' : '#f8fafc'}`
      ].join(';');

      if (posterUrl) {
        const img = document.createElement('img');
        img.src = posterUrl;
        img.alt = alt;
        img.decoding = 'async';
        img.loading = this.getAttribute('loading') === 'eager' ? 'eager' : 'lazy';
        img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;';
        wrap.appendChild(img);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', label);
      btn.textContent = `▶ ${label}`;
      btn.style.cssText = [
        'position:relative',
        'z-index:2',
        'padding:10px 18px',
        'border-radius:999px',
        'border:1px solid rgba(56,189,248,0.65)',
        'background:rgba(15,23,42,0.88)',
        'color:#f8fafc',
        'font:700 0.9rem/1.2 system-ui,-apple-system,sans-serif',
        'cursor:pointer',
        'box-shadow:0 8px 24px rgba(15,23,42,0.35)'
      ].join(';');

      const activate = (ev) => {
        if (ev) ev.stopPropagation();
        this.hydrate();
      };
      wrap.addEventListener('click', activate);
      btn.addEventListener('click', activate);
      wrap.appendChild(btn);

      this.replaceChildren(wrap);
      this._facade = wrap;

      const lazyMode = (this.getAttribute('lazy') || '').trim().toLowerCase();
      if (lazyMode === 'visible' && typeof IntersectionObserver !== 'undefined') {
        this._observer = new IntersectionObserver((entries) => {
          for (let i = 0; i < entries.length; i++) {
            if (entries[i].isIntersecting) {
              this.hydrate();
              break;
            }
          }
        }, { rootMargin: '160px' });
        this._observer.observe(this);
      }
    }

    _buildIframeUrl() {
      const rawBase = this.getAttribute('player-url') || `${SCRIPT_BASE}index.html`;
      const safeBase = sanitizeUrl(rawBase, true) || `${SCRIPT_BASE}index.html`;
      const url = new URL(safeBase, window.location.href);
      const q = url.searchParams;
      const setIf = (attr, param, fallback) => {
        const val = this.getAttribute(attr);
        if (val !== null && val !== '') q.set(param, val);
        else if (fallback !== undefined) q.set(param, fallback);
      };
      setIf('embed', 'embed', '1');
      const safeSrc = sanitizeUrl(this.getAttribute('src'), true);
      if (safeSrc) q.set('src', safeSrc);
      const safeManifest = sanitizeUrl(this.getAttribute('manifest'), true);
      if (safeManifest) q.set('manifest', safeManifest);
      setIf('preset', 'preset');
      setIf('theme', 'theme', 'dark');
      setIf('bg', 'bg');
      setIf('controls', 'controls');
      setIf('autoplay', 'autoplay');
      setIf('lang', 'lang');
      setIf('reduced-motion', 'reduced-motion');
      setIf('touchpad', 'touchpad');
      q.set('sandbox', '1');
      if (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null') {
        if (url.origin !== window.location.origin) {
          q.set('hostOrigin', window.location.origin);
        }
      }
      return url.href;
    }

    _mountIframe() {
      this._disconnectObserver();
      const nextSrc = this._buildIframeUrl();
      this._hydrated = true;

      try {
        const parsed = new URL(nextSrc, window.location.href);
        this._targetOrigin = parsed.origin && parsed.origin !== 'null' ? parsed.origin : '';
      } catch (_) {
        this._targetOrigin = '';
      }

      if (!this._iframe) {
        const iframe = document.createElement('iframe');
        iframe.setAttribute('loading', this.getAttribute('loading') || 'lazy');
        iframe.setAttribute('title', this.getAttribute('title') || 'Lumina Interactive Vector Player');
        iframe.setAttribute('allow', 'autoplay');
        iframe.setAttribute('sandbox', sanitizeSandbox(this.getAttribute('sandbox')));
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = '0';
        iframe.style.display = 'block';
        iframe.style.background = 'transparent';
        this.replaceChildren(iframe);
        this._facade = null;
        this._iframe = iframe;
        this._emitDual('hydrated', { src: nextSrc });
      }
      if (this._iframe.src !== nextSrc) {
        this._ready = false;
        this._iframe.src = nextSrc;
      }
    }

    hydrate() {
      if (!this._hydrated || !this._iframe) {
        this._mountIframe();
      }
      return this;
    }

    _emitDual(suffix, detail) {
      this.dispatchEvent(new CustomEvent(`lumina-${suffix}`, { detail, bubbles: true, composed: true }));
      this.dispatchEvent(new CustomEvent(`ast-${suffix}`, { detail, bubbles: true, composed: true }));
    }

    _handleMessage(ev) {
      if (!this._iframe || ev.source !== this._iframe.contentWindow) return;
      if (this._targetOrigin && ev.origin && ev.origin !== 'null' && ev.origin !== this._targetOrigin) {
        return;
      }
      const data = ev.data;
      if (!data || typeof data !== 'object') return;

      // Resolve pending request/response RPC calls first
      if (data.requestId && this._inflight.has(data.requestId)) {
        const entry = this._inflight.get(data.requestId);
        if (!entry.expectedType || data.type === entry.expectedType) {
          this._inflight.delete(data.requestId);
          clearTimeout(entry.timer);
          entry.resolve(data);
        }
      }

      if (data.type === 'PLAYER_READY' || data.type === 'AST_READY') {
        this._ready = true;
        while (this._pending.length > 0) {
          this._post(this._pending.shift());
        }
        this._emitDual('ready', data);
      } else if (data.type === 'STATE_UPDATE' || data.type === 'VAR_CHANGED' || data.type === 'PLAY_STATE_CHANGED') {
        this._emitDual('state', data);
      } else if (data.type === 'CHECKPOINT_ANSWERED') {
        this._emitDual('checkpoint', data);
      } else if (data.type === 'SUBTITLE_UPDATE' || data.type === 'SPEECH_START') {
        this._emitDual('subtitle', data);
      } else if (data.type === 'ERROR' || data.type === 'AST_SYNTAX_ERROR') {
        this._emitDual('error', data);
      }
    }

    _post(payload) {
      if (!this._hydrated || !this._iframe) {
        this._pending.push(payload);
        this._mountIframe();
        return;
      }
      if (!this._ready || !this._iframe.contentWindow) {
        this._pending.push(payload);
        return;
      }
      const targetOrigin = this._targetOrigin || '*';
      try {
        this._iframe.contentWindow.postMessage(payload, targetOrigin);
      } catch (_) {}
    }

    _request(payload, expectedType, timeoutMs) {
      const requestId = `lumina_${++this._reqSeq}_${Date.now()}`;
      const limit = typeof timeoutMs === 'number' && timeoutMs > 0 ? timeoutMs : 5000;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          this._inflight.delete(requestId);
          reject(new Error(`Lumina request timed out (${expectedType || payload.type})`));
        }, limit);
        this._inflight.set(requestId, { resolve, reject, timer, expectedType });
        this._post(Object.assign({}, payload, { requestId }));
      });
    }

    /**
     * Executes a unified Action Tuple v2 `(:act ...)` command (string or structured object)
     * and resolves with the engine's `EXEC_ACTION_RESULT` + post-action compact state.
     */
    dispatchTuple(tupleOrSpec, options) {
      const tuple = buildActionTuple(tupleOrSpec);
      if (!tuple) {
        return Promise.resolve({
          type: 'EXEC_ACTION_RESULT',
          ok: false,
          executedActions: [],
          rejectedSelectors: [],
          rejectedActions: [],
          state: null
        });
      }
      const opts = options && typeof options === 'object' ? options : {};
      return this._request(
        {
          type: 'EXEC_ACTION_TUPLE',
          tuple,
          animate: Boolean(opts.animate)
        },
        'EXEC_ACTION_RESULT',
        opts.timeoutMs
      );
    }

    /**
     * Fetches a compact engine state snapshot (active cartridge, progress, vars, bounds, checkpoints).
     */
    getCompactState(options) {
      const opts = options && typeof options === 'object' ? options : {};
      return this._request(
        {
          type: 'GET_ENGINE_STATE',
          includeSvgBytes: Boolean(opts.includeSvgBytes)
        },
        'ENGINE_STATE_RESPONSE',
        opts.timeoutMs
      ).then((res) => (res && res.state !== undefined ? res.state : null));
    }

    play() { this._post({ type: 'PLAY' }); }
    pause() { this._post({ type: 'PAUSE' }); }
    reset() { this._post({ type: 'RESET' }); }
    seek(progress) {
      const p = Number(progress);
      if (Number.isFinite(p)) this._post({ type: 'SEEK', progress: Math.max(0, Math.min(1, p)) });
    }
    setVar(name, value) {
      if (typeof name === 'string' && SAFE_VAR_RE.test(name) && !FORBIDDEN_KEYS.has(name)) {
        this._post({ type: 'SET_VAR', name, value });
      }
    }
    setLanguage(lang) {
      if (typeof lang === 'string' && lang.trim()) {
        this._post({ type: 'SET_LANGUAGE', lang: lang.trim() });
      }
    }
    setGesturePolicy(policy) {
      if (policy && (typeof policy === 'string' || typeof policy === 'object')) {
        this._post({ type: 'SET_GESTURE_POLICY', policy });
      }
    }
    interrupt() { this._post({ type: 'PUPIL_INTERRUPT' }); }
    loadSrc(url) {
      const safe = sanitizeUrl(url, true);
      if (safe) this.setAttribute('src', safe);
    }
    loadPreset(presetId) {
      if (typeof presetId === 'string' && presetId.trim()) {
        this.setAttribute('preset', presetId.trim());
      }
    }
  }

  class LuminaPlayerElement extends AstPlayerElement {}

  if (!customElements.get('ast-player')) {
    customElements.define('ast-player', AstPlayerElement);
  }
  if (!customElements.get('lumina-player')) {
    customElements.define('lumina-player', LuminaPlayerElement);
  }

  AstPlayerElement.buildActionTuple = buildActionTuple;
  LuminaPlayerElement.buildActionTuple = buildActionTuple;
  global.AstPlayerElement = AstPlayerElement;
  global.LuminaPlayerElement = LuminaPlayerElement;
})(typeof window !== 'undefined' ? window : globalThis);
