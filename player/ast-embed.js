/**
 * static/player/ast-embed.js
 *
 * Lumina AST Vector Player — Zero-Dependency Commercial Drop-In Embed SDK (<ast-player>)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Usage on any external HTML page (zero build step, zero framework required):
 *
 *   <script src="https://YOUR-PLAYER-HOST/player/ast-embed.js" defer></script>
 *   <ast-player
 *     src="https://YOUR-USER.github.io/your-cartridges/seed-frame-starter.astb"
 *     embed="1"
 *     theme="light"
 *     aspect="5/3">
 *   </ast-player>
 */
(function (global) {
  'use strict';

  if (typeof customElements === 'undefined' || typeof HTMLElement === 'undefined') return;
  if (customElements.get('ast-player')) return;

  const SCRIPT_BASE = (() => {
    try {
      const s = document.currentScript;
      if (s && s.src) return new URL('./', s.src).href;
    } catch (_) {}
    return './';
  })();

  const OBSERVED = [
    'src', 'manifest', 'preset', 'player-url', 'embed', 'theme',
    'bg', 'controls', 'autoplay', 'lang', 'aspect', 'reduced-motion', 'touchpad'
  ];

  class AstPlayerElement extends HTMLElement {
    static get observedAttributes() {
      return OBSERVED;
    }

    constructor() {
      super();
      this._iframe = null;
      this._ready = false;
      this._pending = [];
      this._onMessage = this._handleMessage.bind(this);
    }

    connectedCallback() {
      if (!this.style.display) this.style.display = 'block';
      this._applyContainerStyle();
      window.addEventListener('message', this._onMessage);
      this._render();
    }

    disconnectedCallback() {
      window.removeEventListener('message', this._onMessage);
    }

    attributeChangedCallback(name, oldVal, newVal) {
      if (oldVal === newVal) return;
      if (name === 'aspect') {
        this._applyContainerStyle();
        return;
      }
      if (this.isConnected) this._render();
    }

    _applyContainerStyle() {
      const aspect = this.getAttribute('aspect') || '16/10';
      if (!this.style.width) this.style.width = '100%';
      if (!this.style.aspectRatio) this.style.aspectRatio = aspect;
      if (!this.style.position) this.style.position = 'relative';
    }

    _buildIframeUrl() {
      const base = this.getAttribute('player-url') || `${SCRIPT_BASE}index.html`;
      const url = new URL(base, window.location.href);
      const q = url.searchParams;
      const setIf = (attr, param, fallback) => {
        const val = this.getAttribute(attr);
        if (val !== null && val !== '') q.set(param, val);
        else if (fallback !== undefined) q.set(param, fallback);
      };
      setIf('embed', 'embed', '1');
      setIf('src', 'src');
      setIf('manifest', 'manifest');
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

    _render() {
      const nextSrc = this._buildIframeUrl();
      if (!this._iframe) {
        const iframe = document.createElement('iframe');
        iframe.setAttribute('loading', this.getAttribute('loading') || 'lazy');
        iframe.setAttribute('title', this.getAttribute('title') || 'Lumina Interactive Vector Player');
        iframe.setAttribute('allow', 'autoplay');
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = '0';
        iframe.style.display = 'block';
        iframe.style.background = 'transparent';
        this.innerHTML = '';
        this.appendChild(iframe);
        this._iframe = iframe;
      }
      if (this._iframe.src !== nextSrc) {
        this._ready = false;
        this._iframe.src = nextSrc;
      }
    }

    _handleMessage(ev) {
      if (!this._iframe || ev.source !== this._iframe.contentWindow) return;
      const data = ev.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'PLAYER_READY') {
        this._ready = true;
        while (this._pending.length > 0) {
          this._post(this._pending.shift());
        }
        this.dispatchEvent(new CustomEvent('ast-ready', { detail: data, bubbles: true }));
      } else if (data.type === 'STATE_UPDATE' || data.type === 'VAR_CHANGED') {
        this.dispatchEvent(new CustomEvent('ast-state', { detail: data, bubbles: true }));
      } else if (data.type === 'ERROR' || data.type === 'AST_SYNTAX_ERROR') {
        this.dispatchEvent(new CustomEvent('ast-error', { detail: data, bubbles: true }));
      }
    }

    _post(payload) {
      if (!this._iframe || !this._iframe.contentWindow) return;
      if (!this._ready) {
        this._pending.push(payload);
        return;
      }
      try {
        const targetOrigin = new URL(this._iframe.src, window.location.href).origin;
        this._iframe.contentWindow.postMessage(payload, targetOrigin || '*');
      } catch (_) {
        this._iframe.contentWindow.postMessage(payload, '*');
      }
    }

    play() { this._post({ type: 'PLAY' }); }
    pause() { this._post({ type: 'PAUSE' }); }
    reset() { this._post({ type: 'RESET' }); }
    setVar(name, value) { this._post({ type: 'SET_VAR', name, value }); }
    loadSrc(url) { this.setAttribute('src', url); }
  }

  customElements.define('ast-player', AstPlayerElement);
  global.AstPlayerElement = AstPlayerElement;
})(typeof window !== 'undefined' ? window : globalThis);
