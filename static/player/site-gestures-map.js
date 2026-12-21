/**
 * static/player/site-gestures-map.js
 *
 * St Joseph's Educational Media Suite — Interactive Atlas / Map Skill Action Plugin
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Lazy-loaded domain skill plugin for (:use-skill "interactive-map").
 * Registers all 10 declarative `map-*` actions via ASTDirectGestureSubsystem.registerAction()
 * so non-map cartridges incur 0 KB boot overhead.
 */

(function (global) {
  'use strict';

  const MAP_ACTION_NAMES = Object.freeze([
    'map-select',
    'map-layer',
    'map-mode',
    'map-zoom',
    'map-cycle',
    'map-speak',
    'map-quiz-style',
    'map-quiz-hint',
    'map-quiz-next',
    'map-quiz-restart'
  ]);

  function _wrapMapLines(text, maxChars = 34, maxLines = 3) {
    const clean = String(text || '').trim().replace(/\s+/g, ' ');
    if (!clean) return ['', '', ''];
    const words = clean.split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const next = cur ? `${cur} ${w}` : w;
      if (next.length <= maxChars || !cur) {
        cur = next;
      } else {
        lines.push(cur);
        cur = w;
        if (lines.length >= maxLines - 1) {
          const rest = words.slice(i).join(' ');
          cur = rest.length > maxChars ? `${rest.slice(0, maxChars - 1)}…` : rest;
          break;
        }
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    while (lines.length < maxLines) lines.push('');
    return lines;
  }

  function _resolveMapSkillSelector(scene, g, camelKey, kebabKey, fallback, prevVal) {
    const fromG = g && (g[camelKey] || g[kebabKey]);
    if (typeof fromG === 'string' && fromG.trim()) return fromG.trim();
    if (typeof prevVal === 'string' && prevVal.trim()) return prevVal.trim();
    if (scene && Array.isArray(scene.skills)) {
      for (let i = 0; i < scene.skills.length; i++) {
        const s = scene.skills[i];
        if (!s || (s.id !== 'interactive-map' && s.name !== 'interactive-map')) continue;
        const fromSkill = s[camelKey] || s[kebabKey] || (s.params && (s.params[camelKey] || s.params[kebabKey]));
        if (typeof fromSkill === 'string' && fromSkill.trim()) return fromSkill.trim();
      }
    }
    return fallback;
  }

  function _getInteractiveMapState(ctx, scene, g) {
    const svg = ctx.stageSvg || (ctx.engine && ctx.engine.container);
    if (!svg || typeof svg.querySelectorAll !== 'function') return null;
    const prev = ctx._interactiveMapState;
    const sameScene = Boolean(prev && prev.scene === scene && prev.svg === svg);
    const regionSel = _resolveMapSkillSelector(scene, g, 'regionTarget', 'region-target', '.map-region', sameScene ? prev.regionSel : '');
    const pinSel = _resolveMapSkillSelector(scene, g, 'pinTarget', 'pin-target', '.map-pin', sameScene ? prev.pinSel : '');
    const viewportSel = _resolveMapSkillSelector(scene, g, 'viewportTarget', 'viewport-target', '#map-viewport', sameScene ? prev.viewportSel : '');

    if (sameScene && prev.regionSel === regionSel && prev.pinSel === pinSel && prev.viewportSel === viewportSel && prev.regions.length > 0) {
      return prev;
    }
    const rawRegions = Array.from(svg.querySelectorAll(regionSel) || []);
    const byCode = new Map();
    const regions = [];
    for (let i = 0; i < rawRegions.length; i++) {
      const el = rawRegions[i];
      if (!el || typeof el.getAttribute !== 'function') continue;
      const code = String(el.getAttribute('data-code') || el.id || `R${i}`).trim();
      if (!code || byCode.has(code)) continue;
      byCode.set(code, el);
      regions.push(el);
    }
    const pinsByCode = new Map();
    const rawPins = Array.from(svg.querySelectorAll(pinSel) || []);
    for (let i = 0; i < rawPins.length; i++) {
      const pin = rawPins[i];
      if (!pin || typeof pin.getAttribute !== 'function') continue;
      const targetCode = String(pin.getAttribute('data-for') || pin.getAttribute('data-code') || '').trim();
      if (targetCode) pinsByCode.set(targetCode, pin);
    }
    const viewport = typeof svg.querySelector === 'function' ? svg.querySelector(viewportSel) : null;
    const state = {
      scene,
      svg,
      regionSel,
      pinSel,
      viewportSel,
      viewport,
      regions,
      byCode,
      pinsByCode,
      visited: new Set(),
      selectedCode: '',
      selectedIndex: -1,
      quizQueue: [],
      quizCursor: 0,
      mastered: new Set(),
      wrongCode: ''
    };
    ctx._interactiveMapState = state;
    if (ctx.engine && ctx.engine.vars && Object.prototype.hasOwnProperty.call(ctx.engine.vars, 'mapTotalCount')) {
      ctx._writeEngineVar('mapTotalCount', regions.length);
    }
    return state;
  }

  function _paintInteractiveMap(state, vars) {
    if (!state || !state.regions.length) return;
    const mode = Number(vars.mapMode) === 1 ? 1 : 0;
    const layer = Math.max(0, Math.min(3, Math.round(Number(vars.mapLayer) || 0)));
    const hintLevel = Math.max(0, Math.min(2, Math.round(Number(vars.mapQuizHintLevel) || 0)));
    const targetEl = (mode === 1 && state.quizCursor < state.quizQueue.length) ? state.quizQueue[state.quizCursor] : null;
    const targetCode = targetEl ? String(targetEl.getAttribute('data-code') || targetEl.id || '') : '';
    const targetGroup = targetEl ? String(targetEl.getAttribute('data-group') || '') : '';

    for (let i = 0; i < state.regions.length; i++) {
      const el = state.regions[i];
      const code = String(el.getAttribute('data-code') || el.id || '');
      const baseFill = el.getAttribute(`data-color-${layer}`) || el.getAttribute('data-color-0') || el.getAttribute('data-base-fill') || '#3b5575';
      const baseStroke = el.getAttribute('data-base-stroke') || '#0f172a';
      let fill = baseFill;
      let stroke = baseStroke;
      let strokeW = '0.85';
      let opacity = '0.96';

      if (mode === 0) {
        if (code && code === state.selectedCode) {
          stroke = '#fde047';
          strokeW = '2.4';
          opacity = '1';
        }
      } else {
        if (state.mastered.has(code)) {
          fill = '#10b981';
          stroke = '#d1fae5';
          strokeW = '1.25';
        } else if (hintLevel >= 2 && code && code === targetCode) {
          fill = '#f59e0b';
          stroke = '#fef08a';
          strokeW = '2.5';
        } else if (code && code === state.wrongCode) {
          fill = '#9f1239';
          stroke = '#fda4af';
          strokeW = '1.9';
        } else if (hintLevel >= 1 && targetGroup && el.getAttribute('data-group') === targetGroup) {
          fill = '#1d4ed8';
          stroke = '#7dd3fc';
          strokeW = '1.35';
        } else {
          fill = '#334e6f';
          stroke = '#0f172a';
          strokeW = '0.85';
        }
      }

      el.setAttribute('fill', fill);
      el.setAttribute('stroke', stroke);
      el.setAttribute('stroke-width', strokeW);
      el.setAttribute('fill-opacity', opacity);

      const pin = state.pinsByCode.get(code);
      if (pin) {
        const isHot = (mode === 0 && code === state.selectedCode) || (mode === 1 && hintLevel >= 2 && code === targetCode);
        pin.setAttribute('fill', mode === 1 && state.mastered.has(code) ? '#10b981' : (isHot ? '#fde047' : fill));
        pin.setAttribute('stroke', isHot ? '#ffffff' : '#e2e8f0');
        pin.setAttribute('stroke-width', isHot ? '2.2' : '1.2');
      }
    }
  }

  function _applyMapViewportTransform(state, zoomVal, focusEl) {
    if (!state || !state.viewport || typeof state.viewport.getAttribute !== 'function') return;
    const vp = state.viewport;
    const baseTx = parseFloat(vp.getAttribute('data-base-tx') || '0');
    const baseTy = parseFloat(vp.getAttribute('data-base-ty') || '0');
    const baseScale = parseFloat(vp.getAttribute('data-base-scale') || '1');
    const boxCx = parseFloat(vp.getAttribute('data-box-cx') || '265');
    const boxCy = parseFloat(vp.getAttribute('data-box-cy') || '248');
    const mapCx = parseFloat(vp.getAttribute('data-map-cx') || '500');
    const mapCy = parseFloat(vp.getAttribute('data-map-cy') || '350');
    const z = Math.max(1.0, Math.min(2.5, Number.isFinite(zoomVal) ? zoomVal : 1.0));
    const scale = baseScale * z;

    if (z <= 1.01) {
      vp.setAttribute('transform', `translate(${baseTx.toFixed(2)}, ${baseTy.toFixed(2)}) scale(${baseScale.toFixed(4)})`);
      return;
    }

    let cx = mapCx;
    let cy = mapCy;
    if (focusEl && typeof focusEl.getAttribute === 'function') {
      const fcx = parseFloat(focusEl.getAttribute('data-cx') || '');
      const fcy = parseFloat(focusEl.getAttribute('data-cy') || '');
      if (Number.isFinite(fcx) && Number.isFinite(fcy)) {
        cx = fcx;
        cy = fcy;
      }
    }
    const tx = boxCx - cx * scale;
    const ty = boxCy - cy * scale;
    vp.setAttribute('transform', `translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})`);
  }

  function _populateRegionDossier(ctx, state, regionEl, speakShort) {
    if (!regionEl || typeof regionEl.getAttribute !== 'function') return;
    const code = String(regionEl.getAttribute('data-code') || regionEl.id || '').trim();
    const name = String(regionEl.getAttribute('data-name') || code).trim();
    const capital = String(regionEl.getAttribute('data-capital') || '—').trim();
    const group = String(regionEl.getAttribute('data-group') || '—').trim();
    const pop = String(regionEl.getAttribute('data-pop') || '—').trim();
    const area = String(regionEl.getAttribute('data-area') || '—').trim();
    const lang = String(regionEl.getAttribute('data-lang') || '—').trim();
    const currency = String(regionEl.getAttribute('data-currency') || '—').trim();
    const bloc = String(regionEl.getAttribute('data-bloc') || '—').trim();
    const fact = String(regionEl.getAttribute('data-fact') || '').trim();
    const lines = _wrapMapLines(fact, 34, 3);

    state.selectedCode = code;
    state.selectedIndex = state.regions.indexOf(regionEl);
    if (code) state.visited.add(code);

    const summary = `${name}. Capital: ${capital}. ${group}. Population: ${pop}. Language: ${lang}. Currency: ${currency}. ${fact}`.trim();
    ctx._writeEngineVar('mapSelectedCode', code);
    ctx._writeEngineVar('mapSelectedName', name);
    ctx._writeEngineVar('mapSelectedCapital', capital);
    ctx._writeEngineVar('mapSelectedGroup', group);
    ctx._writeEngineVar('mapSelectedPop', pop);
    ctx._writeEngineVar('mapSelectedArea', area);
    ctx._writeEngineVar('mapSelectedLang', lang);
    ctx._writeEngineVar('mapSelectedCurrency', currency);
    ctx._writeEngineVar('mapSelectedBloc', bloc);
    ctx._writeEngineVar('mapSelectedFact', fact);
    ctx._writeEngineVar('mapFactLine1', lines[0]);
    ctx._writeEngineVar('mapFactLine2', lines[1]);
    ctx._writeEngineVar('mapFactLine3', lines[2]);
    ctx._writeEngineVar('mapSpeakSummary', summary);
    ctx._writeEngineVar('mapVisitedCount', state.visited.size);
    ctx._writeEngineVar('mapTotalCount', state.regions.length);

    if (speakShort) {
      ctx._speakGestureText(`${name}. Capital: ${capital}.`);
    }

    if (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.postMessage === 'function') {
      try {
        window.parent.postMessage({
          type: 'MAP_REGION_SELECTED',
          id: regionEl.id || '',
          code,
          name
        }, '*');
      } catch (_) {}
    }
  }

  function _setMapQuizFeedback(ctx, msg) {
    const clean = String(msg || '').trim();
    const lines = _wrapMapLines(clean, 34, 2);
    ctx._writeEngineVar('mapQuizFeedback', clean);
    ctx._writeEngineVar('mapFeedbackLine1', lines[0]);
    ctx._writeEngineVar('mapFeedbackLine2', lines[1]);
  }

  function _syncMapQuizPrompt(ctx, state, speakPrompt) {
    const vars = ctx.engine.vars;
    const total = state.quizQueue.length || 1;
    if (state.quizCursor >= state.quizQueue.length) {
      ctx._writeEngineVar('mapQuizDone', 1);
      ctx._writeEngineVar('mapQuizIndex', total);
      ctx._writeEngineVar('mapQuizPrompt', `Round Complete! ${vars.mapQuizScore} / ${total}`);
      ctx._writeEngineVar('mapQuizSubPrompt', 'Tap New Round or switch to Explore');
      _setMapQuizFeedback(ctx, 'Great geography work! Switch to Explore anytime.');
      if (speakPrompt) {
        ctx._speakGestureText(`Round complete! You scored ${vars.mapQuizScore} out of ${total}.`);
      }
      return;
    }
    const target = state.quizQueue[state.quizCursor];
    const name = String(target.getAttribute('data-name') || '').trim();
    const capital = String(target.getAttribute('data-capital') || '').trim();
    const style = Number(vars.mapQuizStyle) === 1 ? 1 : 0;
    const prompt = style === 1 ? `Capital: ${capital}` : `Find: ${name}`;
    const subPrompt = style === 1 ? 'Tap the country with this capital' : 'Tap this country on the map';
    ctx._writeEngineVar('mapQuizDone', 0);
    ctx._writeEngineVar('mapQuizIndex', state.quizCursor + 1);
    ctx._writeEngineVar('mapQuizTotal', total);
    ctx._writeEngineVar('mapQuizPrompt', prompt);
    ctx._writeEngineVar('mapQuizSubPrompt', subPrompt);
    ctx._writeEngineVar('mapQuizHintLevel', 0);
    if (speakPrompt) {
      ctx._speakGestureText(style === 1 ? `Which country has the capital ${capital}?` : `Find ${name} on the map.`);
    }
  }

  function _startMapQuizRound(ctx, state, requestedCount) {
    const eligible = state.regions.filter(el => el.getAttribute('data-quiz') !== '0');
    const pool = eligible.length > 0 ? eligible.slice() : state.regions.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const count = Math.max(1, Math.min(pool.length, Number.isFinite(requestedCount) && requestedCount > 0 ? Math.round(requestedCount) : 10));
    state.quizQueue = pool.slice(0, count);
    state.quizCursor = 0;
    state.mastered.clear();
    state.wrongCode = '';
    ctx._writeEngineVar('mapQuizScore', 0);
    ctx._writeEngineVar('mapQuizStreak', 0);
    ctx._writeEngineVar('mapQuizHintLevel', 0);
    ctx._writeEngineVar('mapQuizDone', 0);
    _setMapQuizFeedback(ctx, 'Tap the matching country on the map.');
    _syncMapQuizPrompt(ctx, state, true);
  }

  function handleInteractiveMapAction(g, matchedEl, attrVal, scene) {
    const vars = this.engine && this.engine.vars;
    if (!vars) return false;
    const state = _getInteractiveMapState(this, scene, g);
    if (!state || state.regions.length === 0) return false;

    const action = g.action;

    if (action === 'map-select') {
      let regionEl = matchedEl;
      if (regionEl && typeof regionEl.getAttribute === 'function') {
        const refCode = regionEl.getAttribute('data-for');
        if (refCode && state.byCode.has(refCode)) {
          regionEl = state.byCode.get(refCode);
        }
      }
      if (!regionEl || !state.regions.includes(regionEl)) return false;

      const mode = Number(vars.mapMode) === 1 ? 1 : 0;
      if (mode === 0) {
        state.wrongCode = '';
        _populateRegionDossier(this, state, regionEl, true);
        _paintInteractiveMap(state, vars);
        if (Number(vars.mapZoom) > 1.01) {
          _applyMapViewportTransform(state, Number(vars.mapZoom), regionEl);
        }
        this._playToneSpec('523.25');
        return true;
      }

      if (Number(vars.mapQuizDone) === 1 || state.quizCursor >= state.quizQueue.length) {
        _populateRegionDossier(this, state, regionEl, true);
        return true;
      }
      const target = state.quizQueue[state.quizCursor];
      const clickedCode = String(regionEl.getAttribute('data-code') || regionEl.id || '');
      const targetCode = String(target.getAttribute('data-code') || target.id || '');
      const clickedName = String(regionEl.getAttribute('data-name') || clickedCode);
      const clickedCap = String(regionEl.getAttribute('data-capital') || '');

      if (clickedCode && clickedCode === targetCode) {
        state.wrongCode = '';
        state.mastered.add(targetCode);
        const nextScore = (Number(vars.mapQuizScore) || 0) + 1;
        const nextStreak = (Number(vars.mapQuizStreak) || 0) + 1;
        this._writeEngineVar('mapQuizScore', nextScore);
        this._writeEngineVar('mapQuizStreak', nextStreak);
        _populateRegionDossier(this, state, target, false);
        _setMapQuizFeedback(this, `Correct! ${clickedName} (${clickedCap})`);
        this._playToneSpec('523.25,659.25,783.99');
        state.quizCursor += 1;
        _syncMapQuizPrompt(this, state, state.quizCursor >= state.quizQueue.length);
        if (state.quizCursor < state.quizQueue.length) {
          const nextEl = state.quizQueue[state.quizCursor];
          const nextLabel = Number(vars.mapQuizStyle) === 1
            ? `Next: capital ${nextEl.getAttribute('data-capital')}`
            : `Next: find ${nextEl.getAttribute('data-name')}`;
          this._speakGestureText(`Correct, ${clickedName}! ${nextLabel}.`);
        }
        _paintInteractiveMap(state, vars);
        return true;
      }

      state.wrongCode = clickedCode;
      this._writeEngineVar('mapQuizStreak', 0);
      _setMapQuizFeedback(this, `That is ${clickedName} (${clickedCap}). Try again!`);
      this._playToneSpec('220');
      this._speakGestureText(`That is ${clickedName}. Try again.`);
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-layer') {
      const raw = attrVal !== undefined ? Number(attrVal) : Number(g.val);
      const nextLayer = Number.isFinite(raw) ? Math.max(0, Math.min(3, Math.round(raw))) : 0;
      this._writeEngineVar('mapLayer', nextLayer);
      if (Number(vars.mapMode) === 1) {
        this._writeEngineVar('mapMode', 0);
      }
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-mode') {
      const nextMode = Number(g.val) === 1 ? 1 : 0;
      this._writeEngineVar('mapMode', nextMode);
      if (nextMode === 1) {
        const count = Number(g.count) || Number(vars.mapQuizTotal) || 10;
        if (state.quizQueue.length === 0 || Number(vars.mapQuizDone) === 1) {
          _startMapQuizRound(this, state, count);
        } else {
          _syncMapQuizPrompt(this, state, true);
        }
      } else {
        state.wrongCode = '';
      }
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-quiz-style') {
      const nextStyle = Number(vars.mapQuizStyle) === 1 ? 0 : 1;
      this._writeEngineVar('mapQuizStyle', nextStyle);
      if (Number(vars.mapMode) === 1 && state.quizQueue.length > 0 && Number(vars.mapQuizDone) !== 1) {
        _syncMapQuizPrompt(this, state, true);
      }
      return true;
    }

    if (action === 'map-quiz-hint') {
      if (Number(vars.mapMode) !== 1 || state.quizCursor >= state.quizQueue.length) return false;
      const target = state.quizQueue[state.quizCursor];
      const nextHint = Math.min(2, (Number(vars.mapQuizHintLevel) || 0) + 1);
      const group = String(target.getAttribute('data-group') || 'this region');
      const capital = String(target.getAttribute('data-capital') || '');
      const name = String(target.getAttribute('data-name') || '');
      this._writeEngineVar('mapQuizHintLevel', nextHint);
      if (nextHint === 1) {
        const clue = Number(vars.mapQuizStyle) === 1
          ? `Hint: ${group} · Starts with "${name.charAt(0)}"`
          : `Hint: ${group} · Capital is ${capital}`;
        _setMapQuizFeedback(this, clue);
        this._speakGestureText(clue);
      } else {
        _setMapQuizFeedback(this, 'Highlighted in gold! Tap it to continue.');
        this._speakGestureText(`Look at the country highlighted in gold in ${group}.`);
      }
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-quiz-next') {
      if (Number(vars.mapMode) !== 1 || state.quizQueue.length === 0) return false;
      if (state.quizCursor < state.quizQueue.length) {
        const skipped = state.quizQueue[state.quizCursor];
        _populateRegionDossier(this, state, skipped, false);
        state.wrongCode = '';
        state.quizCursor += 1;
        this._writeEngineVar('mapQuizStreak', 0);
        _setMapQuizFeedback(this, `Skipped: ${skipped.getAttribute('data-name')} (${skipped.getAttribute('data-capital')})`);
        _syncMapQuizPrompt(this, state, true);
        _paintInteractiveMap(state, vars);
      }
      return true;
    }

    if (action === 'map-quiz-restart') {
      const count = Number(g.count) || Number(vars.mapQuizTotal) || 10;
      this._writeEngineVar('mapMode', 1);
      _startMapQuizRound(this, state, count);
      _paintInteractiveMap(state, vars);
      return true;
    }

    if (action === 'map-zoom') {
      const curZoom = Number(vars.mapZoom) || 1.0;
      let nextZoom = curZoom;
      if (g.val !== undefined && Number.isFinite(Number(g.val))) {
        nextZoom = Number(g.val);
      } else if (typeof g.delta === 'number' && Number.isFinite(g.delta)) {
        nextZoom = curZoom + g.delta;
      }
      nextZoom = Math.round(Math.max(1.0, Math.min(2.5, nextZoom)) * 100) / 100;
      this._writeEngineVar('mapZoom', nextZoom);
      const focusEl = state.selectedCode ? state.byCode.get(state.selectedCode) : null;
      _applyMapViewportTransform(state, nextZoom, focusEl);
      return true;
    }

    if (action === 'map-cycle') {
      if (Number(vars.mapMode) === 1) return false;
      const delta = typeof g.delta === 'number' && g.delta < 0 ? -1 : 1;
      const len = state.regions.length;
      const nextIdx = state.selectedIndex < 0
        ? (delta > 0 ? 0 : len - 1)
        : ((state.selectedIndex + delta) % len + len) % len;
      const nextEl = state.regions[nextIdx];
      _populateRegionDossier(this, state, nextEl, true);
      _paintInteractiveMap(state, vars);
      if (Number(vars.mapZoom) > 1.01) {
        _applyMapViewportTransform(state, Number(vars.mapZoom), nextEl);
      }
      this._playToneSpec('440');
      return true;
    }

    if (action === 'map-speak') {
      if (Number(vars.mapMode) === 1 && state.quizCursor < state.quizQueue.length && Number(vars.mapQuizDone) !== 1) {
        _syncMapQuizPrompt(this, state, true);
      } else {
        this._speakGestureText(vars.mapSpeakSummary || vars.mapSelectedName || '');
      }
      return true;
    }

    return false;
  }

  function _pluginDispatch(g, scene, vm, matchedEl, attrVal) {
    return handleInteractiveMapAction.call(vm || this, g, matchedEl, attrVal, scene);
  }

  function registerWithGestures(ctor) {
    const targetCtor = ctor || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!targetCtor || typeof targetCtor.registerAction !== 'function') return false;
    for (let i = 0; i < MAP_ACTION_NAMES.length; i++) {
      targetCtor.registerAction(MAP_ACTION_NAMES[i], _pluginDispatch);
    }
    return true;
  }

  const ASTGesturesMap = {
    MAP_ACTION_NAMES,
    handleInteractiveMapAction,
    registerWithGestures
  };

  global.ASTGesturesMap = ASTGesturesMap;
  if (typeof window !== 'undefined') window.ASTGesturesMap = ASTGesturesMap;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesMap;

  // Auto-register when loaded after site-gestures.js
  registerWithGestures();

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
