/**
 * static/player/site-gestures-compound.js
 *
 * St Joseph's Educational Media Suite — Compound Gesture AST Recognizers (:sequence, :chord & Motor-Assist)
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Zero-dependency UMD/IIFE peer module for site-gestures-input.js / ASTDirectGestureSubsystem.
 * Handles multi-step :sequence chains, simultaneous :chord inputs (key+key, key+pointer, hold+tap),
 * and Motor-Assist sticky chord arming/lowering. Loaded strictly before site-gestures-input.js.
 */

(function (global) {
  'use strict';

  function _nowMs() {
    return (typeof performance !== 'undefined' && typeof performance.now === 'function') ? performance.now() : Date.now();
  }

  function _isMotorAssistActive(host) {
    return Boolean(host && host.gesturePolicy && host.gesturePolicy.motorAssist === true);
  }

  function _resolvePointerId(e) {
    return (e && typeof e.pointerId === 'number' && Number.isFinite(e.pointerId)) ? e.pointerId : 1;
  }

  function _isNodeBlocked(stageSvg, node) {
    let cur = node;
    while (cur && cur !== stageSvg) {
      if (typeof cur.getAttribute === 'function') {
        if (cur.getAttribute('visibility') === 'hidden' || cur.getAttribute('pointer-events') === 'none' || cur.getAttribute('display') === 'none') {
          return true;
        }
      }
      if (cur.style) {
        if (cur.style.visibility === 'hidden' || cur.style.pointerEvents === 'none' || cur.style.display === 'none') {
          return true;
        }
      }
      cur = cur.parentNode;
    }
    return false;
  }

  function _matchGestureTarget(targetEl, g) {
    if (!targetEl || typeof targetEl.closest !== 'function' || !g) return null;
    let hitEl = g.target ? targetEl.closest(g.target) : null;
    if (!hitEl && g.hitTarget) {
      hitEl = targetEl.closest(g.hitTarget);
    }
    return hitEl;
  }

  function _keyEventMatchesToken(e, token) {
    if (!e || !token) return false;
    const t = String(token);
    const tl = t.toLowerCase();
    if (e.code && e.code === t) return true;
    if (e.key && String(e.key).toLowerCase() === tl) return true;
    if (tl === 'shift' && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift')) return true;
    if (tl === 'alt' && (e.code === 'AltLeft' || e.code === 'AltRight' || e.key === 'Alt')) return true;
    if ((tl === 'ctrl' || tl === 'control') && (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.key === 'Control')) return true;
    if (tl === 'meta' && (e.code === 'MetaLeft' || e.code === 'MetaRight' || e.key === 'Meta')) return true;
    return false;
  }

  function _isTokenHeld(host, token, e) {
    if (!token) return false;
    if (e && _keyEventMatchesToken(e, token)) return true;
    const held = host && host._heldKeys;
    const t = String(token);
    const tl = t.toLowerCase();
    if (held && (held.has(t) || held.has(tl))) return true;
    if (tl === 'shift' || t === 'ShiftLeft' || t === 'ShiftRight') {
      if (e && e.shiftKey) {
        if (t === 'ShiftLeft' && held && held.has('ShiftRight') && !held.has('ShiftLeft')) return false;
        if (t === 'ShiftRight' && held && held.has('ShiftLeft') && !held.has('ShiftRight')) return false;
        return true;
      }
      if (tl === 'shift' && held && (held.has('ShiftLeft') || held.has('ShiftRight') || held.has('Shift'))) return true;
    }
    if (tl === 'alt' || t === 'AltLeft' || t === 'AltRight') {
      if (e && e.altKey) return true;
      if (tl === 'alt' && held && (held.has('AltLeft') || held.has('AltRight') || held.has('Alt'))) return true;
    }
    if (tl === 'ctrl' || tl === 'control' || t === 'ControlLeft' || t === 'ControlRight') {
      if (e && e.ctrlKey) return true;
      if ((tl === 'ctrl' || tl === 'control') && held && (held.has('ControlLeft') || held.has('ControlRight') || held.has('Control'))) return true;
    }
    if (tl === 'meta' || t === 'MetaLeft' || t === 'MetaRight') {
      if (e && e.metaKey) return true;
      if (tl === 'meta' && held && (held.has('MetaLeft') || held.has('MetaRight') || held.has('Meta'))) return true;
    }
    return false;
  }

  function _isChordModifierSatisfied(host, g, e) {
    if (!g) return false;
    if (g.mod) return _isTokenHeld(host, g.mod, e);
    if (g.code) return _isTokenHeld(host, g.code, e);
    if (g.key) return _isTokenHeld(host, g.key, e);
    return false;
  }

  function _trackHeldKeyToken(host, e) {
    if (!host || !e) return;
    if (!host._heldKeys) host._heldKeys = new Set();
    if (!host._heldKeyCodeMap) host._heldKeyCodeMap = new Map();
    if (e.code) {
      host._heldKeys.add(e.code);
      if (e.key) host._heldKeyCodeMap.set(e.code, e.key);
    }
    if (e.key) {
      host._heldKeys.add(e.key);
      if (e.key.length === 1 || e.key === 'Shift' || e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta') {
        host._heldKeys.add(e.key.toLowerCase());
      }
    }
  }

  function _playStepTone(host, toneSpec) {
    if (!host) return;
    if (toneSpec) {
      const hz = parseFloat(String(toneSpec));
      if (Number.isFinite(hz) && hz > 0 && typeof host.playAudioTone === 'function') {
        host.playAudioTone(hz, 'sine', 0.05, 0.12);
        return;
      }
      if (typeof host._playNamedTone === 'function') {
        host._playNamedTone(String(toneSpec));
        return;
      }
    }
    if (typeof host._playNamedTone === 'function') host._playNamedTone('click');
  }

  // Unified Motor-Assist chord arming helper (eliminates duplicated arm/var/announce/tone/ripple blocks)
  function _armChord(host, chordKey, g, firstToken, now, noticeSuffix, svgPt) {
    host._armedChords.set(chordKey, { gesture: g, armedAt: now, firstToken, armedVar: g.armedVar || null });
    let dirty = false;
    if (g.armedVar) {
      host._writeEngineVar(g.armedVar, 1);
      dirty = true;
    }
    if (typeof host.announceLive === 'function') {
      host.announceLive((g.label || 'Chord') + ' ' + noticeSuffix);
    }
    if (typeof host._playNamedTone === 'function') host._playNamedTone('click');
    if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
    return dirty;
  }

  // Unified chord trigger helper (clears any armed state, executes press, plays default tone & ripple)
  function _fireChord(host, chordKey, g, hitEl, scene, defaultTone, svgPt, clearArmed) {
    if (clearArmed && host._armedChords.has(chordKey)) {
      host._armedChords.delete(chordKey);
      if (g.armedVar) host._writeEngineVar(g.armedVar, 0);
    }
    host._ensureInteractiveSimPlaying();
    const pressed = host._applyGesturePress(g, hitEl, scene);
    if (!g.tone && !g.toneExpr && typeof host._playNamedTone === 'function') {
      host._playNamedTone(defaultTone);
    }
    if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
    return pressed || clearArmed;
  }

  function handleSequenceInput(host, mode, targetEl, keyEv, svgPt, scene, cache) {
    const seqs = cache && cache.sequences;
    if (!seqs || seqs.length === 0 || !host.engine || !host.engine.vars) return false;
    if (host.gesturePolicy && host.gesturePolicy.readOnly === true) return false;
    if (!host._sequenceStates) host._sequenceStates = new Map();

    const now = _nowMs();
    let consumed = false;
    let bindingsDirty = false;

    for (let i = 0; i < seqs.length; i++) {
      const g = seqs[i];
      if (!g || !Array.isArray(g.seqSteps) || g.seqSteps.length === 0) continue;
      if (typeof host._evalGestureGuard === 'function' && !host._evalGestureGuard(g, mode === 'pointer' ? targetEl : null)) {
        continue;
      }

      const seqKey = g.id || ('seq_' + i);
      let st = host._sequenceStates.get(seqKey);
      if (!st) {
        st = { stepIndex: 0, lastStepAt: 0, lastEl: null, progressVar: g.progressVar || null };
        host._sequenceStates.set(seqKey, st);
      }

      const timeoutMs = (typeof g.timeoutMs === 'number' && Number.isFinite(g.timeoutMs)) ? g.timeoutMs : 4000;
      if (st.stepIndex > 0 && timeoutMs > 0 && (now - st.lastStepAt) > timeoutMs) {
        st.stepIndex = 0;
        st.lastStepAt = 0;
        st.lastEl = null;
        if (g.progressVar) {
          host._writeEngineVar(g.progressVar, 0);
          bindingsDirty = true;
        }
      }

      const expected = g.seqSteps[st.stepIndex];
      if (!expected) {
        st.stepIndex = 0;
        continue;
      }

      let matched = false;
      let hitEl = null;
      if (mode === 'pointer' && expected.target) {
        hitEl = _matchGestureTarget(targetEl, expected);
        if (hitEl && !_isNodeBlocked(host.stageSvg, hitEl)) {
          const stepGuardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(expected, hitEl);
          const sameBlocked = g.allowSame === false && st.stepIndex > 0 && st.lastEl && hitEl === st.lastEl;
          if (stepGuardOk && !sameBlocked) {
            matched = true;
          }
        }
      } else if (mode === 'key' && (expected.code || expected.key)) {
        if (host._gestureMatchesKey(expected, keyEv)) {
          const stepGuardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(expected, null);
          if (stepGuardOk) matched = true;
        }
      }

      if (!matched) {
        if (st.stepIndex > 0 && g.cancelOnMiss === true) {
          const sameModality = (mode === 'pointer' && expected.target) || (mode === 'key' && (expected.code || expected.key));
          if (sameModality) {
            st.stepIndex = 0;
            st.lastStepAt = 0;
            st.lastEl = null;
            if (g.progressVar) {
              host._writeEngineVar(g.progressVar, 0);
              bindingsDirty = true;
            }
            if (typeof host._playNamedTone === 'function') host._playNamedTone('undo');
          }
        }
        continue;
      }

      if (expected.storeVar) {
        let storeVal = expected.val;
        if (expected.fromAttr && hitEl && typeof hitEl.getAttribute === 'function') {
          const rawAttr = hitEl.getAttribute(expected.fromAttr);
          if (rawAttr !== null) {
            const numAttr = Number(rawAttr);
            storeVal = (rawAttr !== '' && Number.isFinite(numAttr)) ? numAttr : rawAttr;
          }
        } else if (storeVal === undefined) {
          storeVal = (hitEl && hitEl.id) ? hitEl.id : (st.stepIndex + 1);
        }
        host._writeEngineVar(expected.storeVar, storeVal);
        bindingsDirty = true;
      }

      st.stepIndex += 1;
      st.lastStepAt = now;
      st.lastEl = hitEl;

      if (st.stepIndex < g.seqSteps.length) {
        if (g.progressVar) {
          host._writeEngineVar(g.progressVar, st.stepIndex);
          bindingsDirty = true;
        }
        _playStepTone(host, expected.tone);
        if (typeof host.announceLive === 'function' && (expected.label || g.label)) {
          host.announceLive(String(expected.label || g.label) + ' step ' + st.stepIndex + ' of ' + g.seqSteps.length);
        }
        if (svgPt && typeof host.createTouchRipple === 'function') {
          host.createTouchRipple(svgPt.x, svgPt.y);
        }
        consumed = true;
      } else {
        host._ensureInteractiveSimPlaying();
        host._applyGesturePress(g, hitEl, scene);
        st.stepIndex = 0;
        st.lastStepAt = 0;
        st.lastEl = null;
        if (g.progressVar) {
          host._writeEngineVar(g.progressVar, 0);
        }
        bindingsDirty = true;
        if (!g.tone && !g.toneExpr) {
          _playStepTone(host, expected.tone);
        }
        if (svgPt && typeof host.createTouchRipple === 'function') {
          host.createTouchRipple(svgPt.x, svgPt.y);
        }
        consumed = true;
      }
    }

    if (bindingsDirty && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return consumed;
  }

  function handleChordKeyDown(host, e, scene, cache) {
    const chords = cache && cache.chords;
    if (!chords || chords.length === 0 || !host.engine || !host.engine.vars) return false;
    if (!host._armedChords) host._armedChords = new Map();

    let keyReferencedByChord = false;
    for (let i = 0; i < chords.length; i++) {
      const g = chords[i];
      if (!g) continue;
      if (Array.isArray(g.keys) && g.keys.some(tok => _keyEventMatchesToken(e, tok))) {
        keyReferencedByChord = true;
        break;
      }
      if ((g.code && _keyEventMatchesToken(e, g.code)) || (g.key && _keyEventMatchesToken(e, g.key)) || (g.mod && _keyEventMatchesToken(e, g.mod))) {
        keyReferencedByChord = true;
        break;
      }
    }
    if (!keyReferencedByChord) return false;
    _trackHeldKeyToken(host, e);

    if (e.repeat) return false;
    const now = _nowMs();
    const motorAssist = _isMotorAssistActive(host);
    let consumed = false;
    let bindingsDirty = false;

    for (let i = 0; i < chords.length; i++) {
      const g = chords[i];
      if (!g) continue;
      if (typeof host._evalGestureGuard === 'function' && !host._evalGestureGuard(g, null)) continue;
      const chordKey = g.id || ('chord_' + i);
      const assistMs = (typeof g.chordAssistMs === 'number' && g.chordAssistMs > 0) ? g.chordAssistMs : 4000;

      // Case A: Key+Key chord (:keys ("KeyA" "KeyB"))
      if (Array.isArray(g.keys) && g.keys.length >= 2) {
        const matchedIdx = g.keys.findIndex(tok => _keyEventMatchesToken(e, tok));
        if (matchedIdx === -1) continue;
        const matchedTok = g.keys[matchedIdx];

        if (g.keys.every(tok => _isTokenHeld(host, tok, e))) {
          if (_fireChord(host, chordKey, g, null, scene, 'key', null, true)) bindingsDirty = true;
          consumed = true;
          continue;
        }

        if (motorAssist) {
          const armed = host._armedChords.get(chordKey);
          if (armed && (now - armed.armedAt) <= assistMs && armed.firstToken !== matchedTok) {
            _fireChord(host, chordKey, g, null, scene, 'key', null, true);
            bindingsDirty = true;
          } else {
            if (_armChord(host, chordKey, g, matchedTok, now, 'armed — press second key', null)) {
              bindingsDirty = true;
            }
          }
          consumed = true;
        }
        continue;
      }

      // Case B: Key+Pointer chord in Motor-Assist mode (press modifier/key once to arm for next click)
      if (motorAssist && g.target && (g.code || g.key || g.mod)) {
        const matchesModKey = (g.code && _keyEventMatchesToken(e, g.code)) ||
          (g.key && _keyEventMatchesToken(e, g.key)) ||
          (g.mod && _keyEventMatchesToken(e, g.mod));
        if (matchesModKey) {
          if (_armChord(host, chordKey, g, g.code || g.key || g.mod, now, 'armed — activate target', null)) {
            bindingsDirty = true;
          }
          consumed = true;
        }
      }
    }

    if (bindingsDirty && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return consumed;
  }

  function handleChordPointerDown(host, targetEl, e, svgPt, scene, cache) {
    const chords = cache && cache.chords;
    if (!chords || chords.length === 0 || !host.engine || !host.engine.vars) return false;
    if (!host._armedChords) host._armedChords = new Map();
    if (!host._heldChordTargets) host._heldChordTargets = new Map();

    const now = _nowMs();
    const motorAssist = _isMotorAssistActive(host);
    const pointerId = _resolvePointerId(e);
    let consumed = false;
    let bindingsDirty = false;

    for (let i = 0; i < chords.length; i++) {
      const g = chords[i];
      if (!g) continue;
      const chordKey = g.id || ('chord_' + i);
      const assistMs = (typeof g.chordAssistMs === 'number' && g.chordAssistMs > 0) ? g.chordAssistMs : 4000;

      // Case 1: Hold-Target + Tap-Target chord (:hold-target "#a" :target "#b")
      if (g.holdTarget && g.target) {
        const tapEl = _matchGestureTarget(targetEl, g);
        if (tapEl && !_isNodeBlocked(host.stageSvg, tapEl)) {
          const guardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(g, tapEl);
          if (guardOk) {
            let holdActive = false;
            host._heldChordTargets.forEach((entry, pid) => {
              if (entry && entry.chordKey === chordKey && pid !== pointerId) holdActive = true;
            });
            const armed = host._armedChords.get(chordKey);
            const isArmed = Boolean(armed && (now - armed.armedAt) <= assistMs);
            if (holdActive || isArmed) {
              _fireChord(host, chordKey, g, tapEl, scene, 'click', svgPt, isArmed);
              bindingsDirty = true;
              consumed = true;
              continue;
            }
          }
        }

        const holdEl = (targetEl && typeof targetEl.closest === 'function') ? targetEl.closest(g.holdTarget) : null;
        if (holdEl && !_isNodeBlocked(host.stageSvg, holdEl)) {
          const guardOk = typeof host._evalGestureGuard !== 'function' || host._evalGestureGuard(g, holdEl);
          if (guardOk) {
            if (motorAssist) {
              if (_armChord(host, chordKey, g, g.holdTarget, now, 'armed — tap second control', svgPt)) {
                bindingsDirty = true;
              }
              consumed = true;
              continue;
            }
            host._heldChordTargets.set(pointerId, { chordKey, gesture: g, el: holdEl, armedVar: g.armedVar || null });
            if (g.armedVar) {
              host._writeEngineVar(g.armedVar, 1);
              bindingsDirty = true;
            }
            if (svgPt && typeof host.createTouchRipple === 'function') host.createTouchRipple(svgPt.x, svgPt.y);
            consumed = true;
            continue;
          }
        }
        continue;
      }

      // Case 2: Key+Pointer chord (:code/:key/:mod + :target)
      if (g.target && (g.code || g.key || g.mod)) {
        const hitEl = _matchGestureTarget(targetEl, g);
        if (!hitEl || _isNodeBlocked(host.stageSvg, hitEl)) continue;
        if (typeof host._evalGestureGuard === 'function' && !host._evalGestureGuard(g, hitEl)) continue;
        const modHeld = _isChordModifierSatisfied(host, g, e);
        const armed = host._armedChords.get(chordKey);
        const isArmed = Boolean(armed && (now - armed.armedAt) <= assistMs);
        if (modHeld || isArmed) {
          _fireChord(host, chordKey, g, hitEl, scene, 'click', svgPt, isArmed);
          bindingsDirty = true;
          consumed = true;
        }
      }
    }

    if (bindingsDirty && typeof host.engine.applyBindings === 'function') {
      host.engine.applyBindings(host.engine.progress || 0, 0, false);
    }
    return consumed;
  }

  function releaseChordPointerHold(host, pointerId) {
    if (!host || !host._heldChordTargets || !host._heldChordTargets.has(pointerId)) return false;
    const entry = host._heldChordTargets.get(pointerId);
    host._heldChordTargets.delete(pointerId);
    if (entry && entry.armedVar && host.engine && host.engine.vars && host.engine.vars[entry.armedVar] !== 0) {
      host._writeEngineVar(entry.armedVar, 0);
      return true;
    }
    return false;
  }

  const ASTGesturesCompound = {
    isMotorAssistActive: _isMotorAssistActive,
    handleSequenceInput,
    handleChordKeyDown,
    handleChordPointerDown,
    releaseChordPointerHold
  };

  global.ASTGesturesCompound = ASTGesturesCompound;
  if (typeof window !== 'undefined') window.ASTGesturesCompound = ASTGesturesCompound;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTGesturesCompound;

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
