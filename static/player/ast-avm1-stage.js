/**
 * static/player/ast-avm1-stage.js
 *
 * Pure-SVG AVM1 Micro-VM — Stage Mounting, SVG Defs/Filters/Masks, Web Audio Sound Engine & Input Binding.
 * Peer lazy module loaded after ast-avm1-globals.js via ASTLazyLoader.
 */
(function (global) {
  "use strict";

  const S = global.__AST_SWF_SHARED__ || (typeof window !== "undefined" ? window.__AST_SWF_SHARED__ : null);
  const NS = global.__AST_AVM1__ || (typeof window !== "undefined" ? window.__AST_AVM1__ : null);
  const {
    SVG_NS, AS_DEPTH_OFFSET, MAX_OPS_PER_EXEC, TICK_OPS_BUDGET, BOOT_OPS_BUDGET, TICK_TIME_BUDGET_MS, BOOT_TIME_BUDGET_MS, MAX_CALL_DEPTH, MAX_LIVE_CLIPS, MAX_CHILDREN_PER_CLIP, MAX_DRAW_PATHS, MAX_TRACES, _nowMs, toAvm1Number, _isSwfDebugEnabled, _getSwfDebugSharedState, _countSubtreeElements, matEquals, CE_LOAD, CE_ENTER_FRAME, CE_UNLOAD, CE_MOUSE_MOVE, CE_MOUSE_DOWN, CE_MOUSE_UP, CE_KEY_DOWN, CE_KEY_UP, CE_DATA, CE_INITIALIZE, CE_PRESS, CE_RELEASE, CE_RELEASE_OUTSIDE, CE_ROLL_OVER, CE_ROLL_OUT, CE_DRAG_OVER, CE_DRAG_OUT, CE_KEY_PRESS, CE_CONSTRUCT, BTN_IDLE_TO_OVER_UP, BTN_OVER_UP_TO_IDLE, BTN_OVER_UP_TO_OVER_DOWN, BTN_OVER_DOWN_TO_OVER_UP, BTN_OVER_DOWN_TO_OUT_DOWN, BTN_OUT_DOWN_TO_OVER_DOWN, BTN_OUT_DOWN_TO_IDLE, BTN_IDLE_TO_OVER_DOWN, BTN_OVER_DOWN_TO_IDLE, PROP_BY_INDEX, BTN_KEY_TO_FLASH_CODE, decodeBase64ToBytes, decodeBase64Json, readCString, readUI16, readSI16, readSI32, readFloat32, readSwfDouble, fmtNum, EMPTY_ARR, IDENTITY_MAT, _invMatScratch, _invMatScratch2, _relMatScratch, _intervalScratch, _getMathsEngine, _lookupEventFn, _BUILTIN_PROTOS, _PROTO_CI_CACHE, _getBuiltinProtoCiMap, _flashArraySortOn, _flashArraySort, mulMat, mulMatInto, invertMat, invertMatInto, applyMatPt, decomposeMat, composeMatInto, composeMat, _resolveJump, decodeBytecodeSlice, CODE_TO_FLASH_KEY, mapEventKeyToFlashCode, createSvgEl, parseSvgSnippetToNode
  } = NS;
  const { AVM1TextField, AVM1Button, AVM1MovieClip } = NS;

  class _Avm1StageMethods {
    _recordMissingApi(apiName) {
      if (!apiName) return;
      if (this._rtMissingApis.size < 24) {
        this._rtMissingApis.add(String(apiName).slice(0, 72));
      }
    }

    _recordRtFrameTiming(ms) {
      this._rtFrameMsBuf[this._rtFrameBufIdx] = ms >= 0 ? ms : 0;
      this._rtFrameBufIdx = (this._rtFrameBufIdx + 1) % 60;
      if (this._rtFrameBufCount < 60) this._rtFrameBufCount++;
      if ((this._tickCount & 63) === 1 || this._rtPeakSvgNodes === 0) {
        const nodes = _countSubtreeElements(this.rootClip && this.rootClip.svgEl);
        this._rtLastSvgNodes = nodes;
        if (nodes > this._rtPeakSvgNodes) this._rtPeakSvgNodes = nodes;
      }
    }

    _pushTrace(msg) {
      if (this._traces.length >= MAX_TRACES) {
        this._traces.shift();
      }
      this._traces.push(msg);
    }

    _beginTickBudget(opsBudget, timeBudgetMs) {
      this._tickOpsRemaining = opsBudget;
      this._tickDeadlineMs = _nowMs() + timeBudgetMs;
      this._budgetExceededThisTick = false;
    }

    _beginEventBudget() {
      this._scriptThrottled = false;
      this._consecutiveBudgetExceeds = 0;
      this._skipBgScriptsThisTick = false;
      this._beginTickBudget(BOOT_OPS_BUDGET, BOOT_TIME_BUDGET_MS);
    }

    _grantFrameTransitionBudget() {
      const targetDeadline = _nowMs() + BOOT_TIME_BUDGET_MS;
      if (this._tickOpsRemaining < BOOT_OPS_BUDGET) this._tickOpsRemaining = BOOT_OPS_BUDGET;
      if (this._tickDeadlineMs < targetDeadline) this._tickDeadlineMs = targetDeadline;
      this._budgetExceededThisTick = false;
    }

    _isOverBudget() {
      if (this._budgetExceededThisTick) return true;
      if (this._tickOpsRemaining <= 0 || _nowMs() > this._tickDeadlineMs) {
        this._budgetExceededThisTick = true;
        return true;
      }
      return false;
    }

    _resolveB64(entry) {
      if (!entry) return null;
      if (entry.b64) return entry.b64;
      if (entry.bi !== undefined && this.program && this.program.bc) {
        return this.program.bc[entry.bi] || null;
      }
      return null;
    }

    _resolveClipActions(entry) {
      if (!entry) return [];
      if (entry.ca) return entry.ca;
      if (entry.ci !== undefined && this.program && this.program.cat) {
        return this.program.cat[entry.ci] || [];
      }
      return [];
    }

    _hasShapeDef(charId) {
      return Boolean(
        (this.program.sh && this.program.sh[charId]) ||
        (this.program.rsh && this.program.rsh[charId])
      );
    }

    _getShapeBBoxFast(charId) {
      const sh = this.program.sh && this.program.sh[charId];
      if (sh && Array.isArray(sh.bb) && sh.bb.length === 4) return sh.bb;
      const rsh = this.program.rsh && this.program.rsh[charId];
      if (rsh && Array.isArray(rsh.bb) && rsh.bb.length === 4) return rsh.bb;
      return null;
    }

    _resolveShapeDef(charId) {
      const existing = this.program.sh && this.program.sh[charId];
      if (existing) {
        if (existing.tx && !existing.p && S && typeof S.expandStaticTextShape === 'function') {
          existing.p = S.expandStaticTextShape(existing.tx, this.program.fg);
          delete existing.tx;
        }
        return existing;
      }
      const raw = this.program.rsh && this.program.rsh[charId];
      if (!raw) return null;
      const decoder =
        global.__AST_SWF_SHAPE_DECODER__ ||
        (typeof window !== 'undefined' ? window.__AST_SWF_SHAPE_DECODER__ : null);
      if (!decoder || typeof decoder.decodeRawShape !== 'function') return null;
      if (!this._lazyDefsState) this._lazyDefsState = { gradSeq: 0, patSeq: 0 };
      const decoded = decoder.decodeRawShape(charId, raw, this._lazyDefsState);
      const entry = { p: decoded.p || [], bb: decoded.bb || raw.bb || [0, 0, 0, 0] };
      if (!this.program.sh) this.program.sh = {};
      this.program.sh[charId] = entry;
      delete this.program.rsh[charId];
      this._lazyDecodedShapeCount = (this._lazyDecodedShapeCount || 0) + 1;

      if (decoded.newGradients && decoded.newGradients.length > 0) {
        if (this.defsEl && this.doc) {
          for (let i = 0; i < decoded.newGradients.length; i++) {
            this._appendGradientDef(this.defsEl, decoded.newGradients[i]);
          }
        } else {
          if (!Array.isArray(this.program.gr)) this.program.gr = [];
          for (let i = 0; i < decoded.newGradients.length; i++) {
            this.program.gr.push(decoded.newGradients[i]);
          }
        }
      }
      if (decoded.newPatterns && decoded.newPatterns.length > 0) {
        if (this.defsEl && this.doc) {
          for (let i = 0; i < decoded.newPatterns.length; i++) {
            this._appendBitmapPatternDef(this.defsEl, decoded.newPatterns[i]);
          }
        } else {
          if (!Array.isArray(this.program.bp)) this.program.bp = [];
          for (let i = 0; i < decoded.newPatterns.length; i++) {
            this.program.bp.push(decoded.newPatterns[i]);
          }
        }
      }
      return entry;
    }

    _ensureShapeDef(charId) {
      if (!this.defsEl || !this.doc) return null;
      if (this._shapeDefsMap.has(charId)) {
        return this._shapeDefsMap.get(charId);
      }
      const defId = `swf-shape-${charId}`;
      let g = null;
      const sh = this._resolveShapeDef(charId);
      if (sh && Array.isArray(sh.p)) {
        g = createSvgEl(this.doc, 'g');
        g.setAttribute('id', defId);
        g.setAttribute('data-swf-vm-def', '1');
        const prims = sh.p;
        for (let i = 0; i < prims.length; i++) {
          const pr = prims[i];
          const pEl = createSvgEl(this.doc, 'path');
          pEl.setAttribute('d', pr[0]);
          pEl.setAttribute('fill', pr[1]);
          pEl.setAttribute('fill-rule', 'evenodd');
          pEl.setAttribute('stroke', pr[2]);
          if (pr[2] !== 'none') {
            pEl.setAttribute('stroke-width', String(pr[3] || 1));
            pEl.setAttribute('stroke-linecap', 'round');
            pEl.setAttribute('stroke-linejoin', 'round');
          }
          g.appendChild(pEl);
        }
      } else if (sh && sh.svg) {
        const tpl = parseSvgSnippetToNode(this.doc, sh.svg);
        g = createSvgEl(this.doc, 'g');
        g.setAttribute('id', defId);
        g.setAttribute('data-swf-vm-def', '1');
        if (tpl) g.appendChild(tpl);
      } else {
        const mo = this.program.mo && this.program.mo[charId];
        if (mo && mo.s) {
          g = createSvgEl(this.doc, 'g');
          g.setAttribute('id', defId);
          g.setAttribute('data-swf-vm-def', '1');
          const p = createSvgEl(this.doc, 'path');
          p.setAttribute('d', mo.s);
          p.setAttribute('fill', mo.sf || 'none');
          p.setAttribute('stroke', mo.st || 'none');
          if (mo.sw) p.setAttribute('stroke-width', String(mo.sw));
          g.appendChild(p);
        }
      }
      if (g) {
        this.defsEl.appendChild(g);
        this._shapeDefsMap.set(charId, g);
        return g;
      }
      return null;
    }

    _updateMorphPathEl(pathEl, charId, ratio) {
      if (!pathEl) return;
      const mo = this.program.mo && this.program.mo[charId];
      if (!mo || !mo.s) return;
      const d = S && typeof S.interpolateMorphPath === 'function'
        ? S.interpolateMorphPath(mo.s, mo.e, ratio)
        : (mo.s || '');
      const fill = S && typeof S.interpolateMorphColor === 'function'
        ? S.interpolateMorphColor(mo.sf || 'none', mo.ef || 'none', ratio)
        : (mo.sf || 'none');
      pathEl.setAttribute('d', d);
      pathEl.setAttribute('fill', fill);
    }

    _instantiateStaticCharSvg(charId, visited = null, depth = 0, ratio = 0) {
      if (depth > 16) return null;
      // DefineMorphShape instances animate independently via per-slot PlaceObject2 ratio (0..65535)
      const mo = this.program.mo && this.program.mo[charId];
      if (mo && mo.s) {
        const p = createSvgEl(this.doc, 'path');
        p.setAttribute('data-swf-morph', String(charId));
        p.setAttribute('stroke', mo.st || 'none');
        if (mo.sw) p.setAttribute('stroke-width', String(mo.sw));
        this._updateMorphPathEl(p, charId, ratio || 0);
        return p;
      }
      // Primary path: cache shape once inside <defs> as <g id="swf-shape-{charId}"> and instance via <use>
      if (this.defsEl && this._hasShapeDef(charId)) {
        const defG = this._ensureShapeDef(charId);
        if (defG) {
          const useEl = createSvgEl(this.doc, 'use');
          useEl.setAttribute('href', `#swf-shape-${charId}`);
          return useEl;
        }
      }
      if (this._shapeTemplateCache.has(charId)) {
        return this._shapeTemplateCache.get(charId).cloneNode(true);
      }
      const sh = this._resolveShapeDef(charId);
      if (sh && Array.isArray(sh.p)) {
        const g = createSvgEl(this.doc, 'g');
        const prims = sh.p;
        for (let i = 0; i < prims.length; i++) {
          const pr = prims[i];
          const pEl = createSvgEl(this.doc, 'path');
          pEl.setAttribute('d', pr[0]);
          pEl.setAttribute('fill', pr[1]);
          pEl.setAttribute('stroke', pr[2]);
          if (pr[2] !== 'none') {
            pEl.setAttribute('stroke-width', String(pr[3] || 1));
            pEl.setAttribute('stroke-linecap', 'round');
            pEl.setAttribute('stroke-linejoin', 'round');
          }
          g.appendChild(pEl);
        }
        this._shapeTemplateCache.set(charId, g);
        return g.cloneNode(true);
      }
      if (sh && sh.svg) {
        const tpl = parseSvgSnippetToNode(this.doc, sh.svg);
        this._shapeTemplateCache.set(charId, tpl);
        return tpl.cloneNode(true);
      }
      const sp = this.program.sp && this.program.sp[charId];
      if (sp && sp.fr && Array.isArray(sp.fr[0])) {
        const seen = visited ? new Set(visited) : new Set();
        if (seen.has(charId)) return null;
        seen.add(charId);
        const g = createSvgEl(this.doc, 'g');
        const entries = sp.fr[0];
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          if (e.cd) continue;
          const childWrap = createSvgEl(this.doc, 'g');
          if (e.m) childWrap.setAttribute('transform', `matrix(${e.m.map(fmtNum).join(' ')})`);
          const sub = this._instantiateStaticCharSvg(e.c, seen, depth + 1);
          if (sub) childWrap.appendChild(sub);
          g.appendChild(childWrap);
        }
        this._shapeTemplateCache.set(charId, g);
        return g.cloneNode(true);
      }
      const et = this.program.et && this.program.et[charId];
      if (et) {
        const g = createSvgEl(this.doc, 'g');
        const fs = et.fs || 14;
        const bw = Math.max(16, et.w || 80);
        const bh = Math.max(fs + 4, et.h || (fs + 6));
        const hitRect = createSvgEl(this.doc, 'rect');
        hitRect.setAttribute('x', fmtNum(et.x || 0));
        hitRect.setAttribute('y', fmtNum(et.y || 0));
        hitRect.setAttribute('width', fmtNum(bw));
        hitRect.setAttribute('height', fmtNum(bh));
        hitRect.setAttribute('fill', 'rgba(0,0,0,0)');
        g.appendChild(hitRect);
        if (et.t) {
          const align = et.al || 0;
          const anchor = align === 1 ? 'end' : (align === 2 ? 'middle' : 'start');
          const tx = align === 1 ? ((et.x || 0) + bw) : (align === 2 ? ((et.x || 0) + bw / 2) : (et.x || 0));
          const ty = (et.y || 0) + Math.min(bh, Math.max(fs, bh * 0.72));
          const tEl = createSvgEl(this.doc, 'text');
          tEl.setAttribute('x', fmtNum(tx));
          tEl.setAttribute('y', fmtNum(ty));
          tEl.setAttribute('fill', et.col || '#ffffff');
          tEl.setAttribute('font-size', String(fs));
          tEl.setAttribute('text-anchor', anchor);
          tEl.setAttribute('font-family', 'system-ui, sans-serif');
          tEl.setAttribute('font-weight', '600');
          tEl.textContent = String(et.t);
          g.appendChild(tEl);
        }
        this._shapeTemplateCache.set(charId, g);
        return g.cloneNode(true);
      }
      return null;
    }

    _getStaticCharBBox(charId, depth = 0) {
      if (depth > 8) return null;
      const shBb = this._getShapeBBoxFast(charId);
      if (shBb) return shBb;
      const mo = this.program.mo && this.program.mo[charId];
      if (mo && Array.isArray(mo.bb) && mo.bb.length === 4) return mo.bb;
      const et = this.program.et && this.program.et[charId];
      if (et) {
        const fs = et.fs || 14;
        return [et.x || 0, et.y || 0, Math.max(16, et.w || 80), Math.max(fs + 4, et.h || (fs + 6))];
      }
      const sp = this.program.sp && this.program.sp[charId];
      if (sp && sp.fr && Array.isArray(sp.fr[0])) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        const entries = sp.fr[0];
        for (let i = 0; i < entries.length; i++) {
          const e = entries[i];
          if (!e || e.cd) continue;
          const bb = this._getStaticCharBBox(e.c, depth + 1);
          if (!bb) continue;
          const m = e.m || IDENTITY_MAT;
          const rx = bb[0], ry = bb[1], rx2 = rx + bb[2], ry2 = ry + bb[3];
          const xs = [m[0] * rx + m[2] * ry + m[4], m[0] * rx2 + m[2] * ry + m[4], m[0] * rx + m[2] * ry2 + m[4], m[0] * rx2 + m[2] * ry2 + m[4]];
          const ys = [m[1] * rx + m[3] * ry + m[5], m[1] * rx2 + m[3] * ry + m[5], m[1] * rx + m[3] * ry2 + m[5], m[1] * rx2 + m[3] * ry2 + m[5]];
          for (let k = 0; k < 4; k++) {
            if (xs[k] < minX) minX = xs[k]; if (xs[k] > maxX) maxX = xs[k];
            if (ys[k] < minY) minY = ys[k]; if (ys[k] > maxY) maxY = ys[k];
          }
        }
        if (Number.isFinite(minX)) return [minX, minY, maxX - minX, maxY - minY];
      }
      return null;
    }

    _resolveShapeUseTarget(el) {
      if (!el || typeof el.getAttribute !== 'function') return null;
      const href = el.getAttribute('href') || el.getAttribute('xlink:href') || '';
      if (!href.startsWith('#swf-shape-')) return null;
      const idNum = Number(href.slice('#swf-shape-'.length));
      if (Number.isFinite(idNum) && this._shapeDefsMap.has(idNum)) {
        return this._shapeDefsMap.get(idNum);
      }
      return null;
    }

    _populateClipPath(clipPathEl, charId, matrix, ratio = 0) {
      const node = this._instantiateStaticCharSvg(charId, null, 0, ratio || 0);
      if (!node) return;
      const matStr = matrix ? `matrix(${matrix.map(fmtNum).join(' ')})` : '';
      const collect = (el, chain) => {
        if (!el) return;
        const tag = (el.nodeName || el.tagName || '').toLowerCase();
        const ownT = el.getAttribute && el.getAttribute('transform');
        const nextChain = ownT ? (chain ? `${chain} ${ownT}` : ownT) : chain;
        if (tag === 'use') {
          const targetDef = this._resolveShapeUseTarget(el);
          if (targetDef) collect(targetDef, nextChain);
          return;
        }
        if (tag === 'path' || tag === 'rect' || tag === 'circle' || tag === 'ellipse' || tag === 'polygon' || tag === 'polyline') {
          const clone = el.cloneNode(false);
          if (clone.removeAttribute) {
            clone.removeAttribute('id');
            clone.removeAttribute('fill');
            clone.removeAttribute('stroke');
          }
          if (nextChain && clone.setAttribute) clone.setAttribute('transform', nextChain);
          clipPathEl.appendChild(clone);
          return;
        }
        const kids = el.childNodes || el.children || [];
        for (let i = 0; i < kids.length; i++) collect(kids[i], nextChain);
      };
      collect(node, matStr);
    }


    _populateClipPathFromElement(clipPathEl, sourceEl, rootMatStr, skipRootTransform) {
      if (S && S.populateClipPathFromSvg) {
        S.populateClipPathFromSvg(clipPathEl, sourceEl, rootMatStr, skipRootTransform);
      }
    }

    _ensureSpriteInitAction(charId, targetClip) {
      if (!charId || this._initedSprites.has(charId)) return;
      this._initedSprites.add(charId);
      const ias = this.program.ia || [];
      for (let i = 0; i < ias.length; i++) {
        if (ias[i].c === charId) {
          const b64 = this._resolveB64(ias[i]);
          if (b64) this.execBytecode(b64, targetClip || this.rootClip);
        }
      }
    }

    _attachRegisteredClassProto(mc, explicitLinkage) {
      if (!mc || !this._registeredClasses || this._registeredClasses.size === 0) return null;
      const key = explicitLinkage
        ? String(explicitLinkage).toLowerCase()
        : (mc.charId ? this._exportByCharId.get(mc.charId) : null);
      if (!key) return null;
      const ctor = this._registeredClasses.get(key);
      if (typeof ctor === 'function') {
        mc._proto = ctor.prototype || null;
        if (typeof mc._markStepActive === 'function') mc._markStepActive();
        return ctor;
      }
      return null;
    }

    _applyRegisteredClass(mc, explicitLinkage) {
      const ctor = this._attachRegisteredClassProto(mc, explicitLinkage);
      if (typeof ctor === 'function') {
        this._invokeValue(ctor, mc, []);
        if (mc._hasInteractiveHandler()) {
          mc._ensurePointerListeners();
        }
      }
    }

    _loadAstKeyBindings() {
      this._astKeyByCode.clear();
      this._astKeyByKey.clear();
      const registerBinding = (entry) => {
        if (!entry) return;
        const rawCode = entry.code ? String(entry.code) : '';
        const rawKey = entry.key ? String(entry.key) : '';
        const explicitFlash = entry.flashKey ?? entry.flashKeyCode ?? entry.keyCode ?? entry.fk;
        const flashKeyCode = explicitFlash !== undefined && explicitFlash !== null
          ? Number(explicitFlash)
          : mapEventKeyToFlashCode({ code: rawCode, key: rawKey });
        const varName = entry.var || entry.holdVar || entry.setVar || entry.v || '';
        const rec = {
          code: rawCode,
          key: rawKey,
          flashKeyCode: Number.isFinite(flashKeyCode) && flashKeyCode > 0 ? flashKeyCode : 0,
          varName: varName ? String(varName) : '',
          label: entry.label || '',
        };
        if (rawCode) this._astKeyByCode.set(rawCode, rec);
        if (rawKey) {
          this._astKeyByKey.set(rawKey, rec);
          if (rawKey.length === 1) this._astKeyByKey.set(rawKey.toLowerCase(), rec);
        }
      };

      // 1. SWF program detected keyboard map (program.kb)
      const progKb = this.program && Array.isArray(this.program.kb) ? this.program.kb : [];
      for (let i = 0; i < progKb.length; i++) registerBinding(progKb[i]);

      // 2. AST cartridge (:key-bindings ...) & (:key ...) gestures override / augment program bindings
      const scene = this.engine && this.engine.scene;
      if (scene) {
        if (Array.isArray(scene.keyBindings)) {
          for (let i = 0; i < scene.keyBindings.length; i++) registerBinding(scene.keyBindings[i]);
        }
        if (Array.isArray(scene.gestures)) {
          for (let i = 0; i < scene.gestures.length; i++) {
            const g = scene.gestures[i];
            if (!g || g.type !== 'key') continue;
            const keys = Array.isArray(g.keys) ? g.keys : (g.key ? [g.key] : []);
            const code = g.code || (keys.length === 1 && keys[0].length > 1 ? keys[0] : '');
            const key = keys.length > 0 ? keys[0] : '';
            registerBinding({
              code,
              key,
              flashKey: g.flashKey ?? g.keyCode,
              var: g.holdVar || g.var || g.setVar || '',
              label: g.label || '',
            });
          }
        }
      }
    }

    _resolveAstKeyBinding(payload) {
      if (!payload) return null;
      if (payload.code && this._astKeyByCode.has(payload.code)) {
        return this._astKeyByCode.get(payload.code);
      }
      if (payload.key) {
        if (this._astKeyByKey.has(payload.key)) return this._astKeyByKey.get(payload.key);
        const low = payload.key.length === 1 ? payload.key.toLowerCase() : '';
        if (low && this._astKeyByKey.has(low)) return this._astKeyByKey.get(low);
      }
      return null;
    }

    _resolveFlashKeyFromEvent(payload) {
      const bound = this._resolveAstKeyBinding(payload);
      if (bound && bound.flashKeyCode) return bound.flashKeyCode;
      return mapEventKeyToFlashCode(payload);
    }

    _resolveFlashAsciiFromEvent(payload, kc) {
      const k = payload && typeof payload.key === 'string' ? payload.key : '';
      if (k.length === 1) return k.charCodeAt(0);
      if (kc === 8 || kc === 9 || kc === 13 || kc === 27 || kc === 32) return kc;
      if (kc === 46) return 127;
      return 0;
    }

    _syncAstKeyState(payload, isDown) {
      if (!this.engine) return;
      if (typeof this.engine.setKeyBindingState === 'function') {
        this.engine.setKeyBindingState(payload && payload.code, payload && payload.key, isDown);
        return;
      }
      const bound = this._resolveAstKeyBinding(payload);
      if (bound && bound.varName && this.engine.vars) {
        this.engine.vars[bound.varName] = isDown ? 1 : 0;
      }
    }

    _initRootStaticLayer() {
      const root = this.rootClip;
      if (!root || !this._staticLayerEl) return;
      const frames = root._frames || [];
      const f1 = frames[0] || [];
      const frozenDepths = new Set();
      if (f1.length === 0) {
        root._staticFrozenDepths = frozenDepths;
        return;
      }
      const prog = this.program;
      // Compute frame-1 mask ranges so masked depths remain in the dynamic layer
      const maskedRanges = [];
      for (let i = 0; i < f1.length; i++) {
        if (f1[i].cd && f1[i].cd > f1[i].d) {
          maskedRanges.push([f1[i].d, f1[i].cd]);
        }
      }
      const isMasked = (d) => {
        for (let i = 0; i < maskedRanges.length; i++) {
          if (d >= maskedRanges[i][0] && d <= maskedRanges[i][1]) return true;
        }
        return false;
      };
      const isStaticCandidate = (e) => {
        if (!e || e.cd || e.n || e.ca || e.ci !== undefined) return false;
        if (isMasked(e.d)) return false;
        if ((prog.sp && prog.sp[e.c]) || (prog.bt && prog.bt[e.c]) || (prog.et && prog.et[e.c])) return false;
        if (!this._hasShapeDef(e.c) && !(prog.mo && prog.mo[e.c])) return false;
        return true;
      };

      // Check which frame-1 static candidates stay identical across every root frame
      const staticEligible = new Map();
      for (let i = 0; i < f1.length; i++) {
        const e = f1[i];
        if (!isStaticCandidate(e)) continue;
        let unchanged = true;
        for (let fi = 1; fi < frames.length; fi++) {
          const fr = frames[fi];
          if (fr === f1) continue;
          let found = null;
          for (let j = 0; j < fr.length; j++) {
            if (fr[j].d === e.d) { found = fr[j]; break; }
          }
          if (
            !found ||
            found.c !== e.c ||
            found.cd ||
            found.n ||
            !matEquals(found.m || null, e.m || null) ||
            (found.a !== undefined ? found.a : 1) !== (e.a !== undefined ? e.a : 1) ||
            (found.bm || 0) !== (e.bm || 0) ||
            (found.vis !== 0) !== (e.vis !== 0) ||
            JSON.stringify(found.cx || null) !== JSON.stringify(e.cx || null) ||
            JSON.stringify(found.fl || null) !== JSON.stringify(e.fl || null)
          ) {
            unchanged = false;
            break;
          }
        }
        if (unchanged) staticEligible.set(e.d, e);
      }

      // Preserve exact painter's z-order: only freeze contiguous bottom background depths
      // strictly below the lowest non-static depth across all frames.
      let lowestDynamicDepth = Infinity;
      for (let fi = 0; fi < frames.length; fi++) {
        const fr = frames[fi];
        if (fi > 0 && fr === frames[fi - 1]) continue;
        for (let j = 0; j < fr.length; j++) {
          const d = fr[j].d;
          if (!staticEligible.has(d) && d < lowestDynamicDepth) {
            lowestDynamicDepth = d;
          }
        }
      }

      const sortedStatic = Array.from(staticEligible.values())
        .filter((e) => e.d < lowestDynamicDepth)
        .sort((a, b) => a.d - b.d);

      for (let i = 0; i < sortedStatic.length; i++) {
        const e = sortedStatic[i];
        frozenDepths.add(e.d);
        const wrap = createSvgEl(this.doc, 'g');
        const mat = e.m || [1, 0, 0, 1, 0, 0];
        wrap.setAttribute('transform', `matrix(${mat.map(fmtNum).join(' ')})`);
        if (e.a !== undefined && e.a < 1) wrap.setAttribute('opacity', fmtNum(e.a));
        if (e.vis === 0) {
          wrap.setAttribute('display', 'none');
          wrap.setAttribute('visibility', 'hidden');
        }
        const inner = this._instantiateStaticCharSvg(e.c);
        if (inner) wrap.appendChild(inner);
        if (e.cx || e.fl) this._applyVisualFx(wrap, e.cx || null, e.fl || null);
        if (e.bm && e.bm > 1) this._applyBlendMode(wrap, e.bm);
        this._staticLayerEl.appendChild(wrap);
      }
      root._staticFrozenDepths = frozenDepths;
    }

    /**
     * Mounts the AVM1 pure-SVG runtime onto the stage container, replacing static fallback
     * geometry inside #scene-root with the live hierarchical AVM1 MovieClip SVG DOM tree.
     */
    mount(container, stageSvg) {
      this.container = container || this.container;
      this.stageSvg = stageSvg || this.stageSvg;
      if (!this.container) return false;

      this._shapeDefsMap.clear();
      this._targetPathCache.clear();
      this._rtExternalCalls.clear();
      this._rtMissingApis.clear();
      this._rtErrors.clear();
      this._rtVerdictSent = false;
      this._rtLastSeverity = 0;
      this._rtFrameBufIdx = 0;
      this._rtFrameBufCount = 0;
      this._rtLastSvgNodes = 0;
      this._rtPeakSvgNodes = 0;
      this._dirtySvgClips.length = 0;
      this._deferSvgCommit = false;
      this._treeVersion++;
      this._loadAstKeyBindings();

      if (this.stageSvg && typeof this.stageSvg.setAttribute === 'function') {
        this.stageSvg.setAttribute('viewBox', `0 0 ${this.stageWidth} ${this.stageHeight}`);
      }

      // Preserve any gradient/pattern/filter definitions already present in the stage container before replacing children
      const preservedDefs = [];
      if (typeof this.container.querySelectorAll === 'function') {
        try {
          const existingGrads = this.container.querySelectorAll('defs linearGradient, defs radialGradient, defs pattern, defs filter');
          for (let i = 0; i < existingGrads.length; i++) {
            const gEl = existingGrads[i];
            if (typeof gEl.getAttribute === 'function' && gEl.getAttribute('data-swf-vm-def') === '1') continue;
            preservedDefs.push(gEl.cloneNode(true));
          }
        } catch (_) {}
      }

      // Build clean stage structure: <defs><clipPath id="swf-stage-clip">...</defs><rect id="bg"/><g id="avm1-stage-clip-root" clip-path="..."><g id="avm1-root"><g id="stage-static-layer"/><g id="stage-dynamic-layer"/></g></g>
      const defs = createSvgEl(this.doc, 'defs');
      const stageClip = createSvgEl(this.doc, 'clipPath');
      stageClip.setAttribute('id', 'swf-stage-clip');
      const clipRect = createSvgEl(this.doc, 'rect');
      clipRect.setAttribute('x', '0');
      clipRect.setAttribute('y', '0');
      clipRect.setAttribute('width', String(this.stageWidth));
      clipRect.setAttribute('height', String(this.stageHeight));
      stageClip.appendChild(clipRect);
      defs.appendChild(stageClip);
      for (let i = 0; i < preservedDefs.length; i++) {
        defs.appendChild(preservedDefs[i]);
      }
      this.defsEl = defs;
      this._installProgramDefs(defs);

      const bg = createSvgEl(this.doc, 'rect');
      bg.setAttribute('id', 'bg');
      bg.setAttribute('width', String(this.stageWidth));
      bg.setAttribute('height', String(this.stageHeight));
      bg.setAttribute('fill', this.program.bg || '#0f172a');

      const sceneClipRoot = createSvgEl(this.doc, 'g');
      sceneClipRoot.setAttribute('id', 'avm1-stage-clip-root');
      sceneClipRoot.setAttribute('clip-path', 'url(#swf-stage-clip)');
      // Isolate blend modes so SWF add/multiply/screen composite strictly against the stage background
      if (sceneClipRoot.style) sceneClipRoot.style.isolation = 'isolate';
      else if (typeof sceneClipRoot.setAttribute === 'function') sceneClipRoot.setAttribute('style', 'isolation:isolate');
      this.rootClip.svgEl.setAttribute('id', 'avm1-root');
      this.rootClip.svgEl.setAttribute('pointer-events', 'none');
      this.setQuality(this._quality);

      const staticLayer = createSvgEl(this.doc, 'g');
      staticLayer.setAttribute('id', 'stage-static-layer');
      staticLayer.setAttribute('data-static', 'true');
      const dynamicLayer = createSvgEl(this.doc, 'g');
      dynamicLayer.setAttribute('id', 'stage-dynamic-layer');
      this._staticLayerEl = staticLayer;
      this._dynamicLayerEl = dynamicLayer;
      this.rootClip._staticLayerEl = staticLayer;
      this.rootClip._dynamicLayerEl = dynamicLayer;
      this.rootClip.svgEl.appendChild(staticLayer);
      this.rootClip.svgEl.appendChild(dynamicLayer);

      sceneClipRoot.appendChild(this.rootClip.svgEl);

      if (typeof this.container.replaceChildren === 'function') {
        this.container.replaceChildren(defs, bg, sceneClipRoot);
      } else {
        while (this.container.firstChild) this.container.removeChild(this.container.firstChild);
        this.container.appendChild(defs);
        this.container.appendChild(bg);
        this.container.appendChild(sceneClipRoot);
      }

      this._bindStageInputs();
      this._mounted = true;

      // Register active runtime for console diagnostic inspection
      const dbgShared = _getSwfDebugSharedState();
      dbgShared.activeRuntime = this;
      if (this.program.dbg) {
        dbgShared.importSummary = {
          totalTagsParsed: this.program.dbg.tt || 0,
          cachedDefsShapes: Math.max(this.program.dbg.ds || 0, this._shapeDefsMap.size),
          skippedTagIds: Array.isArray(this.program.dbg.sk) ? this.program.dbg.sk.slice() : [],
        };
      }

      // Populate frozen static background layer once before frame-1 dynamic reconciliation
      this._initRootStaticLayer();

      // Boot frame 1 with a bounded wall-clock & op budget so runaway SWF boot scripts cannot freeze the tab
      this._beginTickBudget(BOOT_OPS_BUDGET, BOOT_TIME_BUDGET_MS);
      this.rootClip._justSpawned = false;
      // Run any top-level DoInitAction tags first
      const ias = this.program.ia || [];
      for (let i = 0; i < ias.length; i++) {
        if (this._isOverBudget()) break;
        if (!this._initedSprites.has(ias[i].c)) {
          const b64 = this._resolveB64(ias[i]);
          if (b64) {
            this._initedSprites.add(ias[i].c);
            this.execBytecode(b64, this.rootClip);
          }
        }
      }
      const pendingBootChildren = [];
      this.rootClip.reconcileDisplayList(1, true, pendingBootChildren);
      if (!this._isOverBudget() && this.rootClip._currentframe === 1) {
        this.rootClip.runFrameActions(1);
      }
      if (!this._isOverBudget() && pendingBootChildren.length > 0) {
        this.rootClip._finishNewlySpawnedClips(pendingBootChildren);
      }
      // If the transpiler detected leading network/dead-end preloader frames (program.ef > 1),
      // first allow any live Frame-1 preloader script (e.g. onEnterFrame, child onClipEvent(enterFrame),
      // or multi-frame byte-check loop) to self-complete natively because all bytes are already loaded
      // offline. This preserves authentic Flash semantics (cleanup via `delete this.onEnterFrame` and
      // the preloader's exact target play/stop state via `nextFrame()` / `gotoAndStop()` / `play()`).
      // Only fall back to an explicit jump to entryFrame when Frame 1 is genuinely stalled.
      const entryFrame = Number(this.program.ef) || 1;
      if (entryFrame > 1 && entryFrame <= this.rootClip._totalframes && !this._isOverBudget()) {
        if (this.rootClip._currentframe < entryFrame && this._hasActivePreloaderDriver(this.rootClip, 0)) {
          const maxPreloaderSteps = Math.min(entryFrame + 4, 8);
          for (let step = 0; step < maxPreloaderSteps; step++) {
            if (this._isOverBudget() || this.rootClip._currentframe >= entryFrame) break;
            this.rootClip.stepFrame();
          }
        }
        const stuckBeforeEntry = this.rootClip._currentframe < entryFrame && !this.rootClip._playing;
        const preloaderStripped = Boolean(this.program.ps) && this.rootClip._currentframe < entryFrame;
        if (stuckBeforeEntry || preloaderStripped) {
          this._clearRootPreloaderEnterFrame();
          this.rootClip.gotoAndPlay(entryFrame);
        }
      }
      this.rootClip.commitSvg();
      this._syncTelemetry(true);
      return true;
    }

    _hasActivePreloaderDriver(clip, depth) {
      if (!clip || clip._removed || depth > 8) return false;
      if (clip._playing && clip._totalframes > 1) return true;
      if (typeof clip._getEventHandler === 'function' && typeof clip._getEventHandler('onEnterFrame') === 'function') {
        return true;
      }
      const cas = clip._clipActions;
      if (Array.isArray(cas)) {
        for (let i = 0; i < cas.length; i++) {
          if (cas[i] && (cas[i].f & CE_ENTER_FRAME) !== 0) return true;
        }
      }
      if (clip._childrenByDepth && clip._childrenByDepth.size > 0) {
        const kids = clip._getChildrenSnapshot();
        for (let i = 0; i < kids.length; i++) {
          const child = kids[i] && kids[i].obj;
          if (child && child._isMovieClip && this._hasActivePreloaderDriver(child, depth + 1)) {
            return true;
          }
        }
      }
      return false;
    }

    _clearRootPreloaderEnterFrame() {
      const root = this.rootClip;
      if (!root || !root._vars) return;
      if (typeof root._vars.onEnterFrame === 'function') {
        delete root._vars.onEnterFrame;
      }
      if (this.caseInsensitive) {
        const keys = Object.keys(root._vars);
        for (let i = 0; i < keys.length; i++) {
          if (keys[i].toLowerCase() === 'onenterframe' && typeof root._vars[keys[i]] === 'function') {
            delete root._vars[keys[i]];
          }
        }
      }
    }

    _clientToStage(clientX, clientY) {
      const svg = this.stageSvg || this.container;
      if (svg && typeof svg.getScreenCTM === 'function' && typeof svg.createSVGPoint === 'function') {
        try {
          const ctm = svg.getScreenCTM();
          if (ctm) {
            const pt = svg.createSVGPoint();
            pt.x = clientX;
            pt.y = clientY;
            const local = pt.matrixTransform(ctm.inverse());
            if (Number.isFinite(local.x) && Number.isFinite(local.y)) {
              return { x: local.x, y: local.y };
            }
          }
        } catch (_) {}
      }
      if (svg && typeof svg.getBoundingClientRect === 'function') {
        const rect = svg.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          return {
            x: ((clientX - rect.left) / rect.width) * this.stageWidth,
            y: ((clientY - rect.top) / rect.height) * this.stageHeight,
          };
        }
      }
      return { x: clientX, y: clientY };
    }

    _bindStageInputs() {
      const target = this.stageSvg || this.container;
      const win = typeof window !== 'undefined' ? window : null;
      const gestureBus = (this.engine && this.engine.gestures && typeof this.engine.gestures.registerMediaInputSink === 'function')
        ? this.engine.gestures
        : (win && win.__astGestures && typeof win.__astGestures.registerMediaInputSink === 'function' ? win.__astGestures : null);

      this._lastPointerMoveMs = 0;

      // Clean up any previous sink or standalone window listeners before rebinding
      if (this._boundGestureBus && this._inputSinkId && typeof this._boundGestureBus.unregisterMediaInputSink === 'function') {
        this._boundGestureBus.unregisterMediaInputSink(this._inputSinkId);
        this._boundGestureBus = null;
      }
      if (this._standaloneListenersBound) {
        if (target && typeof target.removeEventListener === 'function') {
          if (this._onPointerMove) target.removeEventListener('pointermove', this._onPointerMove);
          if (this._onPointerDown) target.removeEventListener('pointerdown', this._onPointerDown);
          if (this._onWheel) target.removeEventListener('wheel', this._onWheel);
        }
        if (win && typeof win.removeEventListener === 'function') {
          if (this._onPointerUp) win.removeEventListener('pointerup', this._onPointerUp);
          if (this._onWindowBlur) {
            win.removeEventListener('pointercancel', this._onWindowBlur);
            win.removeEventListener('blur', this._onWindowBlur);
          }
          if (this._onKeyDown) win.removeEventListener('keydown', this._onKeyDown);
          if (this._onKeyUp) win.removeEventListener('keyup', this._onKeyUp);
        }
        this._standaloneListenersBound = false;
      }

      // Preferred decoupled path: subscribe as an independent sink on the universal gesture route bus.
      // Zero duplicate window/stage listeners — site-gestures.js + player-gestures.ast own DOM & whiteboard gating.
      if (gestureBus) {
        this._inputSinkId = this._inputSinkId || `avm1-media-sink-${++this._instCounter}`;
        this._boundGestureBus = gestureBus;
        this._standaloneListenersBound = false;
        const self = this;
        gestureBus.registerMediaInputSink(this._inputSinkId, {
          exclusiveKeyboard: true,
          exclusivePointer: true,
          'pointer-move'(payload) {
            if (!self._mounted) return;
            const pt = (payload && payload.svgPt)
              ? payload.svgPt
              : (payload && payload.originalEvent ? self._clientToStage(payload.originalEvent.clientX, payload.originalEvent.clientY) : null);
            if (pt) self.setMousePosition(pt.x, pt.y);
          },
          'pointer-down'(payload) {
            if (!self._mounted) return;
            const rawTarget = payload && payload.originalEvent ? payload.originalEvent.target : null;
            if (self._focusedTarget && self._focusedTarget._isTextField && rawTarget !== self._focusedTarget.bgRect) {
              if (self._global && self._global.Selection) {
                self._global.Selection.setFocus(null);
              }
            }
            const pt = (payload && payload.svgPt)
              ? payload.svgPt
              : (payload && payload.originalEvent ? self._clientToStage(payload.originalEvent.clientX, payload.originalEvent.clientY) : null);
            if (pt) self.setMousePosition(pt.x, pt.y);
            self.triggerMouseDown();
            return { exclusive: true };
          },
          'pointer-up'(payload) {
            if (!self._mounted) return;
            const pt = (payload && payload.svgPt)
              ? payload.svgPt
              : (payload && payload.originalEvent && typeof payload.originalEvent.clientX === 'number'
                ? self._clientToStage(payload.originalEvent.clientX, payload.originalEvent.clientY)
                : null);
            if (pt) self.setMousePosition(pt.x, pt.y);
            self.triggerMouseUp();
          },
          'wheel'(payload) {
            if (!self._mounted || self._mouseListeners.length === 0) return;
            const rawDelta = payload && typeof payload.deltaY === 'number' ? payload.deltaY : 0;
            if (rawDelta === 0) return;
            self.triggerMouseWheel(rawDelta < 0 ? 3 : -3);
          },
          'key-down'(payload) {
            if (!self._mounted || !payload) return;
            if (payload.originalEvent) self._syncModifierToggles(payload.originalEvent);
            self._syncAstKeyState(payload, true);
            const kc = self._resolveFlashKeyFromEvent(payload);
            if (!kc) return;
            let consumed = false;
            const shiftHeld = Boolean(payload.shiftKey || (payload.originalEvent && payload.originalEvent.shiftKey));
            if (self._focusedTarget && self._focusedTarget._isTextField && self._focusedTarget._editable) {
              self._focusedTarget.handleKeyInput(kc, payload.key || '', shiftHeld);
              consumed = true;
            } else if (kc === 9 && self._cycleEditableTextFocus(shiftHeld ? -1 : 1)) {
              consumed = true;
            }
            const ascii = self._resolveFlashAsciiFromEvent(payload, kc);
            self.triggerKeyDown(kc, ascii);
            return { consumed, exclusive: true };
          },
          'key-up'(payload) {
            if (!self._mounted || !payload) return;
            if (payload.originalEvent) self._syncModifierToggles(payload.originalEvent);
            self._syncAstKeyState(payload, false);
            const kc = self._resolveFlashKeyFromEvent(payload);
            if (!kc) return;
            self.triggerKeyUp(kc);
          },
          'release-all'() {
            self.releaseAllInputs();
          },
        });
        return;
      }

      // Standalone / headless fallback when ASTAVM1Runtime is mounted without site-gestures.js
      this._standaloneListenersBound = true;
      this._onPointerMove = (e) => {
        const now = _nowMs();
        if (now - this._lastPointerMoveMs < 15) return;
        this._lastPointerMoveMs = now;
        const pt = this._clientToStage(e.clientX, e.clientY);
        this.setMousePosition(pt.x, pt.y);
      };
      this._onPointerDown = (e) => {
        if (win && typeof win.focus === 'function') {
          try { win.focus(); } catch (_) {}
        }
        const pt = this._clientToStage(e.clientX, e.clientY);
        this.setMousePosition(pt.x, pt.y);
        this.triggerMouseDown();
      };
      this._onPointerUp = (e) => {
        if (e && typeof e.clientX === 'number') {
          const pt = this._clientToStage(e.clientX, e.clientY);
          this.setMousePosition(pt.x, pt.y);
        }
        this.triggerMouseUp();
      };
      this._onWheel = (e) => {
        if (!e || this._mouseListeners.length === 0) return;
        const rawDelta = typeof e.deltaY === 'number' ? e.deltaY : 0;
        if (rawDelta === 0) return;
        const flashDelta = rawDelta < 0 ? 3 : -3;
        this.triggerMouseWheel(flashDelta);
      };
      this._onKeyDown = (e) => {
        if (e && e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable)) return;
        this._syncModifierToggles(e);
        this._syncAstKeyState(e, true);
        const kc = this._resolveFlashKeyFromEvent(e);
        if (!kc) return;
        if (this._focusedTarget && this._focusedTarget._isTextField && this._focusedTarget._editable) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          this._focusedTarget.handleKeyInput(kc, e.key || '', Boolean(e.shiftKey));
        } else if (kc === 9 && this._cycleEditableTextFocus(e.shiftKey ? -1 : 1)) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
        } else if (kc === 32 || (kc >= 37 && kc <= 40) || kc === 9) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
        }
        const ascii = this._resolveFlashAsciiFromEvent(e, kc);
        this.triggerKeyDown(kc, ascii);
      };
      this._onKeyUp = (e) => {
        this._syncModifierToggles(e);
        this._syncAstKeyState(e, false);
        const kc = this._resolveFlashKeyFromEvent(e);
        if (!kc) return;
        this.triggerKeyUp(kc);
      };
      this._onWindowBlur = () => {
        this.releaseAllInputs();
      };

      if (target && typeof target.addEventListener === 'function') {
        target.addEventListener('pointermove', this._onPointerMove);
        target.addEventListener('pointerdown', this._onPointerDown);
        target.addEventListener('wheel', this._onWheel, { passive: true });
      }
      if (win && typeof win.addEventListener === 'function') {
        win.addEventListener('pointerup', this._onPointerUp);
        win.addEventListener('pointercancel', this._onWindowBlur);
        win.addEventListener('keydown', this._onKeyDown);
        win.addEventListener('keyup', this._onKeyUp);
        win.addEventListener('blur', this._onWindowBlur);
      }
    }

    _appendGradientDef(defs, g) {
      if (!defs || !this.doc || !g || !g.id || !Array.isArray(g.st)) return;
      const el = createSvgEl(this.doc, g.t === 'r' ? 'radialGradient' : 'linearGradient');
      el.setAttribute('id', g.id);
      el.setAttribute('data-swf-vm-def', '1');
      el.setAttribute('gradientUnits', 'userSpaceOnUse');
      if (g.t === 'r') {
        el.setAttribute('cx', '0');
        el.setAttribute('cy', '0');
        el.setAttribute('r', '819.2');
        if (g.fp) el.setAttribute('fx', fmtNum(g.fp * 819.2));
      } else {
        el.setAttribute('x1', '-819.2');
        el.setAttribute('y1', '0');
        el.setAttribute('x2', '819.2');
        el.setAttribute('y2', '0');
      }
      if (Array.isArray(g.m) && g.m.length === 6) {
        el.setAttribute('gradientTransform', `matrix(${g.m.map(fmtNum).join(' ')})`);
      }
      for (let s = 0; s < g.st.length; s++) {
        const stop = createSvgEl(this.doc, 'stop');
        stop.setAttribute('offset', `${fmtNum((g.st[s][0] || 0) * 100)}%`);
        stop.setAttribute('stop-color', String(g.st[s][1] || '#ffffff'));
        el.appendChild(stop);
      }
      defs.appendChild(el);
    }

    _appendBitmapPatternDef(defs, pat) {
      if (!defs || !this.doc || !pat) return;
      const bitmaps = this.program.bm || {};
      const safeDataUriRe = /^data:image\/(?:png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;
      const bmp = bitmaps[pat.b];
      if (!bmp || !bmp.u || !safeDataUriRe.test(bmp.u)) return;
      const w = bmp.w || 64;
      const h = bmp.h || 64;
      let maskId = '';
      if (bmp.a && safeDataUriRe.test(bmp.a)) {
        maskId = `${pat.id}-amask`;
        const maskEl = createSvgEl(this.doc, 'mask');
        maskEl.setAttribute('id', maskId);
        maskEl.setAttribute('data-swf-vm-def', '1');
        maskEl.setAttribute('maskUnits', 'userSpaceOnUse');
        maskEl.setAttribute('mask-type', 'luminance');
        maskEl.setAttribute('x', '0');
        maskEl.setAttribute('y', '0');
        maskEl.setAttribute('width', String(w));
        maskEl.setAttribute('height', String(h));
        const mImg = createSvgEl(this.doc, 'image');
        mImg.setAttribute('href', bmp.a);
        mImg.setAttribute('width', String(w));
        mImg.setAttribute('height', String(h));
        mImg.setAttribute('preserveAspectRatio', 'none');
        maskEl.appendChild(mImg);
        defs.appendChild(maskEl);
      }
      const pel = createSvgEl(this.doc, 'pattern');
      pel.setAttribute('id', pat.id);
      pel.setAttribute('data-swf-vm-def', '1');
      pel.setAttribute('patternUnits', 'userSpaceOnUse');
      pel.setAttribute('width', String(w));
      pel.setAttribute('height', String(h));
      if (Array.isArray(pat.m) && pat.m.length === 6) {
        pel.setAttribute('patternTransform', `matrix(${pat.m.map(fmtNum).join(' ')})`);
      }
      const img = createSvgEl(this.doc, 'image');
      img.setAttribute('href', bmp.u);
      img.setAttribute('width', String(w));
      img.setAttribute('height', String(h));
      img.setAttribute('preserveAspectRatio', 'none');
      if (maskId) img.setAttribute('mask', `url(#${maskId})`);
      pel.appendChild(img);
      defs.appendChild(pel);
    }

    _installProgramDefs(defs) {
      if (!defs) return;
      // 1. SWF Linear & Radial Gradients (Flash canonical gradient square: -819.2..+819.2 px)
      const grads = this.program.gr || [];
      for (let i = 0; i < grads.length; i++) {
        this._appendGradientDef(defs, grads[i]);
      }

      // 2. SWF Bitmap Fill Patterns (DefineBitsJPEG2/3 & DefineBitsLossless/2 -> pure SVG <pattern><image>)
      const patterns = this.program.bp || [];
      for (let i = 0; i < patterns.length; i++) {
        this._appendBitmapPatternDef(defs, patterns[i]);
      }
    }

    _getOrCreateFxFilter(cx, filters) {
      if (!this.defsEl) return null;
      const hasCx = Array.isArray(cx) && cx.length >= 8;
      const hasFl = Array.isArray(filters) && filters.length > 0;
      if (!hasCx && !hasFl) return null;
      const key = `${hasCx ? cx.join(',') : ''}|${hasFl ? JSON.stringify(filters) : ''}`;
      if (this._fxFilterCache.has(key)) return this._fxFilterCache.get(key);
      if (this._fxFilterCache.size >= 128) return null;

      const fid = `avm1-fx-${++this._fxFilterCounter}`;
      const flEl = createSvgEl(this.doc, 'filter');
      flEl.setAttribute('id', fid);
      flEl.setAttribute('data-swf-vm-def', '1');
      flEl.setAttribute('x', '-30%');
      flEl.setAttribute('y', '-30%');
      flEl.setAttribute('width', '160%');
      flEl.setAttribute('height', '160%');

      let prevRes = 'SourceGraphic';
      let stepIdx = 0;

      if (hasCx) {
        const rm = cx[0] / 256;
        const gm = cx[1] / 256;
        const bm = cx[2] / 256;
        const am = cx[3] / 256;
        const ra = cx[4] / 255;
        const ga = cx[5] / 255;
        const ba = cx[6] / 255;
        const aa = cx[7] / 255;
        const cm = createSvgEl(this.doc, 'feColorMatrix');
        cm.setAttribute('in', prevRes);
        cm.setAttribute('type', 'matrix');
        cm.setAttribute(
          'values',
          `${fmtNum(rm)} 0 0 0 ${fmtNum(ra)} 0 ${fmtNum(gm)} 0 0 ${fmtNum(ga)} 0 0 ${fmtNum(bm)} 0 ${fmtNum(ba)} 0 0 0 ${fmtNum(am)} ${fmtNum(aa)}`
        );
        prevRes = `fx_${++stepIdx}`;
        cm.setAttribute('result', prevRes);
        flEl.appendChild(cm);
      }

      if (hasFl) {
        for (let i = 0; i < filters.length; i++) {
          const f = filters[i];
          if (!f) continue;
          if (f.t === 'bl') {
            const bx = Number(f.bx ?? f.blurX) || 0;
            const by = Number(f.by ?? f.blurY) || 0;
            const blur = createSvgEl(this.doc, 'feGaussianBlur');
            blur.setAttribute('in', prevRes);
            blur.setAttribute('stdDeviation', `${fmtNum(bx / 2.2)} ${fmtNum(by / 2.2)}`);
            prevRes = `fx_${++stepIdx}`;
            blur.setAttribute('result', prevRes);
            flEl.appendChild(blur);
          } else if (f.t === 'ds') {
            const rad = ((Number(f.ang ?? f.angle) || 45) * Math.PI) / 180;
            const dist = Number(f.d ?? f.distance) || 4;
            const ds = createSvgEl(this.doc, 'feDropShadow');
            ds.setAttribute('in', prevRes);
            ds.setAttribute('dx', fmtNum(Math.cos(rad) * dist));
            ds.setAttribute('dy', fmtNum(Math.sin(rad) * dist));
            ds.setAttribute('stdDeviation', `${fmtNum((Number(f.bx ?? f.blurX) || 4) / 2.4)} ${fmtNum((Number(f.by ?? f.blurY) || 4) / 2.4)}`);
            ds.setAttribute('flood-color', f.c || 'rgba(0,0,0,0.6)');
            prevRes = `fx_${++stepIdx}`;
            ds.setAttribute('result', prevRes);
            flEl.appendChild(ds);
          } else if (f.t === 'gl') {
            const blur = createSvgEl(this.doc, 'feGaussianBlur');
            blur.setAttribute('in', 'SourceAlpha');
            blur.setAttribute('stdDeviation', `${fmtNum((Number(f.bx ?? f.blurX) || 6) / 2.2)} ${fmtNum((Number(f.by ?? f.blurY) || 6) / 2.2)}`);
            const bRes = `fx_${++stepIdx}`;
            blur.setAttribute('result', bRes);
            flEl.appendChild(blur);

            const flood = createSvgEl(this.doc, 'feFlood');
            flood.setAttribute('flood-color', f.c || '#38bdf8');
            const fRes = `fx_${++stepIdx}`;
            flood.setAttribute('result', fRes);
            flEl.appendChild(flood);

            const comp = createSvgEl(this.doc, 'feComposite');
            comp.setAttribute('in', fRes);
            comp.setAttribute('in2', bRes);
            comp.setAttribute('operator', 'in');
            const gRes = `fx_${++stepIdx}`;
            comp.setAttribute('result', gRes);
            flEl.appendChild(comp);

            const merge = createSvgEl(this.doc, 'feMerge');
            const n1 = createSvgEl(this.doc, 'feMergeNode');
            n1.setAttribute('in', gRes);
            const n2 = createSvgEl(this.doc, 'feMergeNode');
            n2.setAttribute('in', prevRes);
            merge.appendChild(n1);
            merge.appendChild(n2);
            prevRes = `fx_${++stepIdx}`;
            merge.setAttribute('result', prevRes);
            flEl.appendChild(merge);
          } else if (f.t === 'cm') {
            const rawM = Array.isArray(f.m) ? f.m : (Array.isArray(f.matrix) ? f.matrix : null);
            if (rawM && rawM.length >= 20) {
              const vals = rawM.slice(0, 20);
              vals[4] /= 255; vals[9] /= 255; vals[14] /= 255; vals[19] /= 255;
              const cm = createSvgEl(this.doc, 'feColorMatrix');
              cm.setAttribute('in', prevRes);
              cm.setAttribute('type', 'matrix');
              cm.setAttribute('values', vals.map(fmtNum).join(' '));
              prevRes = `fx_${++stepIdx}`;
              cm.setAttribute('result', prevRes);
              flEl.appendChild(cm);
            }
          } else if ((f.t === 'cv' || f.t === 'dm' || f.t === 'tb' || f.t === 'bv' || f.t === 'gg' || f.t === 'gb') && S && typeof S.appendSurfaceFilterToSvgFilter === 'function') {
            const stepState = { i: stepIdx };
            prevRes = S.appendSurfaceFilterToSvgFilter(this.doc, flEl, f, prevRes, stepState, fmtNum);
            stepIdx = stepState.i;
          }
        }
      }

      this.defsEl.appendChild(flEl);
      this._fxFilterCache.set(key, fid);
      return fid;
    }


    _normalizeBlendModeName(bm) {
      return S.normalizeBlendModeName(bm);
    }

    _blendModeToCss(bm) {
      return S.blendModeToCss(bm);
    }

    _applyBlendMode(el, bm) {
      S.applyBlendMode(el, bm);
    }

    _syncAllCursors() {
      const hide = Boolean(this._mouseHidden);
      const walk = (mc) => {
        if (!mc || mc._removed) return;
        if (typeof mc._syncPointerEvents === 'function') mc._syncPointerEvents();
        if (mc._childrenByDepth) {
          mc._childrenByDepth.forEach((slot) => {
            if (slot && slot.obj && slot.obj._isMovieClip) walk(slot.obj);
          });
        }
      };
      if (this.rootClip) walk(this.rootClip);
      if (this._liveButtons) {
        this._liveButtons.forEach((btn) => {
          if (btn && btn.svgEl && btn.svgEl.style) {
            btn.svgEl.style.cursor = hide ? 'none' : 'pointer';
          }
        });
      }
    }

    setQuality(quality) {
      const raw = String(quality || 'HIGH').trim().toUpperCase();
      const next = raw === 'LOW' ? 'LOW' : (raw === 'MEDIUM' || raw === 'MED' ? 'MEDIUM' : 'HIGH');
      const changed = this._quality !== next;
      this._quality = next;
      if (this.stageSvg && typeof this.stageSvg.setAttribute === 'function') {
        const sr = next === 'LOW' ? 'optimizeSpeed' : (next === 'MEDIUM' ? 'auto' : 'geometricPrecision');
        this.stageSvg.setAttribute('shape-rendering', sr);
      }
      if (changed) {
        const reApplyFx = (mc) => {
          if (!mc || mc._removed) return;
          if (mc.svgEl && (mc.svgEl._swfFxCx || mc.svgEl._swfFxFilters)) {
            this._applyVisualFx(mc.svgEl, mc.svgEl._swfFxCx || null, mc.svgEl._swfFxFilters || null);
          }
          if (mc._childrenByDepth) {
            mc._childrenByDepth.forEach((slot) => {
              if (!slot) return;
              if (slot.svgEl && (slot.svgEl._swfFxCx || slot.svgEl._swfFxFilters)) {
                this._applyVisualFx(slot.svgEl, slot.svgEl._swfFxCx || null, slot.svgEl._swfFxFilters || null);
              }
              if (slot.obj && slot.obj._isMovieClip) reApplyFx(slot.obj);
            });
          }
        };
        if (this.rootClip) reApplyFx(this.rootClip);
        if (this._staticLayerEl) {
          const kids = this._staticLayerEl.children || this._staticLayerEl.childNodes || [];
          for (let i = 0; i < kids.length; i++) {
            const k = kids[i];
            if (k && (k._swfFxCx || k._swfFxFilters)) {
              this._applyVisualFx(k, k._swfFxCx || null, k._swfFxFilters || null);
            }
          }
        }
      }
      return this._quality;
    }

    _applyVisualFx(el, cx, filters) {
      if (!el || typeof el.setAttribute !== 'function') return;
      el._swfFxCx = cx || null;
      el._swfFxFilters = filters || null;
      // Classic Flash LOW quality mode bypasses expensive SVG filter passes while preserving ColorTransform tints
      const effFilters = this._quality === 'LOW' ? null : filters;
      const fid = this._getOrCreateFxFilter(cx, effFilters);
      const nextVal = fid ? `url(#${fid})` : '';
      if (el._lastFilterVal !== nextVal) {
        el._lastFilterVal = nextVal;
        if (nextVal) el.setAttribute('filter', nextVal);
        else if (typeof el.removeAttribute === 'function') el.removeAttribute('filter');
      }
    }

    // =========================================================================
    // Zero-Dependency Web Audio SWF Sound Engine (PCM / SWF IMA ADPCM / MP3)
    // =========================================================================

    _ensureAudioCtx() {
      if (this._audioCtx) return this._audioCtx;
      if (this.engine && this.engine.audioSynth && this.engine.audioSynth.ctx) {
        this._audioCtx = this.engine.audioSynth.ctx;
        return this._audioCtx;
      }
      const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
      if (AC) {
        try {
          this._audioCtx = new AC();
        } catch (_) {}
      }
      return this._audioCtx;
    }


    _decodeSwfAdpcm(bytes, isStereo) {
      return S.decodeSwfAdpcm(bytes, isStereo);
    }

    _decodeSwfPcm(bytes, is16Bit, isStereo, isLittleEndian) {
      const channels = isStereo ? 2 : 1;
      const bytesPerSample = is16Bit ? 2 : 1;
      const frameCount = Math.floor(bytes.length / (channels * bytesPerSample));
      const out = [];
      for (let c = 0; c < channels; c++) out.push(new Float32Array(frameCount));
      let pos = 0;
      for (let i = 0; i < frameCount; i++) {
        for (let c = 0; c < channels; c++) {
          if (is16Bit) {
            const raw = isLittleEndian
              ? (bytes[pos] | (bytes[pos + 1] << 8))
              : ((bytes[pos] << 8) | bytes[pos + 1]);
            const signed = raw & 0x8000 ? raw - 0x10000 : raw;
            out[c][i] = signed / 32768;
            pos += 2;
          } else {
            out[c][i] = (bytes[pos++] - 128) / 128;
          }
        }
      }
      return out;
    }

    _scheduleSoundComplete(delayMs, onComplete) {
      if (typeof onComplete !== 'function') return null;
      const id = this._nextIntervalId++;
      this._intervals.set(id, {
        fn: onComplete,
        thisObj: this.rootClip,
        args: EMPTY_ARR,
        ms: Math.max(50, Math.min(8000, Number(delayMs) || 250)),
        acc: 0,
        once: true,
        isSoundComplete: true,
      });
      return id;
    }

    _playSwfSound(soundId, opts = {}) {
      const def = this.program.sn && this.program.sn[soundId];
      const loops = Math.max(1, Number(opts.loops) || 1);
      const estDurationMs = (def && def.sc && def.rate)
        ? Math.max(120, Math.min(7500, Math.round((def.sc / def.rate) * 1000 * Math.min(loops, 4))))
        : 250;
      let completeFired = false;
      let fallbackTimerId = null;
      const fireCompleteOnce = () => {
        if (completeFired) return;
        completeFired = true;
        if (fallbackTimerId !== null) {
          this._intervals.delete(fallbackTimerId);
          fallbackTimerId = null;
        }
        if (typeof opts.onComplete === 'function') opts.onComplete();
      };
      const armFallback = (ms, replaceExisting = false) => {
        if (typeof opts.onComplete !== 'function' || completeFired) return;
        if (fallbackTimerId !== null) {
          if (!replaceExisting) return;
          this._intervals.delete(fallbackTimerId);
          fallbackTimerId = null;
        }
        fallbackTimerId = this._scheduleSoundComplete(ms, fireCompleteOnce);
      };

      if (!def || (!def.b64 && !def.lifted)) {
        armFallback(estDurationMs);
        return false;
      }
      const volume = opts.volume !== undefined ? Math.max(0, Math.min(100, Number(opts.volume))) : 100;
      const pan = opts.pan !== undefined ? Math.max(-100, Math.min(100, Number(opts.pan))) : 0;

      if (opts.noMultiple) {
        for (const rec of this._activeSoundNodes) {
          if (rec.soundId === soundId) return false;
        }
      }
      this._soundLog.push({ op: 'start', id: soundId, fmt: def.fmt, rate: def.rate, loops, volume, pan, lifted: Boolean(def.lifted) });
      if (this._soundLog.length > 100) this._soundLog.shift();

      if (this.engine && (this.engine.muted || this.engine.isMuted)) {
        armFallback(Math.min(400, estDurationMs));
        return true;
      }
      const ctx = this._ensureAudioCtx();
      if (!ctx) {
        armFallback(Math.min(400, estDurationMs));
        return true;
      }
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try { ctx.resume().catch(() => {}); } catch (_) {}
      }

      // Play browser-native lifted procedural patch/melody when raw audio bytes were stripped
      if (def.lifted && !def.b64) {
        const synth = global.ASTAudioSynth || (typeof window !== 'undefined' ? window.ASTAudioSynth : null);
        const durMs = synth && typeof synth.playSpec === 'function'
          ? synth.playSpec(ctx, def.lifted, { volume: (volume / 100) * 0.9, pan: pan / 100 })
          : estDurationMs;
        armFallback(Math.max(60, durMs || estDurationMs), true);
        return true;
      }

      const startBuffer = (audioBuf) => {
        if (!audioBuf || !this._mounted) {
          armFallback(Math.min(400, estDurationMs));
          return;
        }
        try {
          const src = ctx.createBufferSource();
          src.buffer = audioBuf;
          if (loops > 1) src.loop = true;
          const gain = ctx.createGain();
          gain.gain.value = (volume / 100) * 0.85;
          let dest = ctx.destination;
          let panner = null;
          if (typeof ctx.createStereoPanner === 'function') {
            panner = ctx.createStereoPanner();
            panner.pan.value = Math.max(-1, Math.min(1, pan / 100));
            panner.connect(ctx.destination);
            dest = panner;
          }
          src.connect(gain);
          gain.connect(dest);
          if (Array.isArray(opts.env) && opts.env.length > 0 && S.scheduleSwfSoundEnvelope) {
            S.scheduleSwfSoundEnvelope(ctx, gain, panner, (volume / 100) * 0.85, opts.env, ctx.currentTime || 0);
          }
          const rec = { soundId, src, gain, panner };
          this._activeSoundNodes.add(rec);
          src.onended = () => {
            this._activeSoundNodes.delete(rec);
            fireCompleteOnce();
          };
          const inSec = opts.inPt ? (opts.inPt / 44100) : 0;
          const outSec = opts.outPt ? Math.min(audioBuf.duration, opts.outPt / 44100) : audioBuf.duration;
          const offset = Math.max(0, Number(opts.offsetSec) || inSec);
          const spanSec = Math.max(0.05, outSec - offset);
          if (loops > 1) {
            src.loopStart = offset;
            src.loopEnd = outSec;
          }
          const durSec = loops > 1 && loops < 100
            ? Math.max(0.05, spanSec * loops)
            : spanSec;
          if ((loops > 1 && loops < 100) || (opts.outPt && outSec < audioBuf.duration)) {
            src.start(0, offset, durSec);
          } else {
            src.start(0, offset);
          }
          // Safety fallback in case browser autoplay policy keeps AudioContext suspended
          if (loops < 100) {
            armFallback(Math.round(durSec * 1000) + 250, true);
          }
        } catch (_) {
          armFallback(Math.min(400, estDurationMs), true);
        }
      };

      const cached = this._soundBufferCache.get(soundId);
      if (cached) {
        startBuffer(cached);
        return true;
      }

      const bytes = decodeBase64ToBytes(def.b64);
      if (def.fmt === 2 && typeof ctx.decodeAudioData === 'function') {
        // Arm safety completion timer BEFORE async decodeAudioData so suspended/stalled audio never hangs onSoundComplete
        if (loops < 100) armFallback(estDurationMs + 250);
        // MP3: strip 2-byte SWF SeekSamples prefix + locate valid MPEG sync + trim encoder delay
        const mp3Info = S.extractSwfMp3Payload
          ? S.extractSwfMp3Payload(bytes, def.seek)
          : { mp3Bytes: bytes.length > 2 ? bytes.slice(2) : bytes.slice(), seekSamples: Number(def.seek) || 0 };
        const ab = mp3Info.mp3Bytes.buffer.slice(
          mp3Info.mp3Bytes.byteOffset,
          mp3Info.mp3Bytes.byteOffset + mp3Info.mp3Bytes.byteLength
        );
        ctx.decodeAudioData(ab)
          .then((rawBuf) => {
            const buf = S.trimAudioBufferForSeek
              ? S.trimAudioBufferForSeek(ctx, rawBuf, mp3Info.seekSamples, def.sc)
              : rawBuf;
            this._soundBufferCache.set(soundId, buf);
            startBuffer(buf);
          })
          .catch(() => {
            armFallback(Math.min(400, estDurationMs), true);
          });
        return true;
      }

      // PCM (fmt 0 / 3) or SWF IMA ADPCM (fmt 1) -> synchronous Float32 AudioBuffer
      try {
        const chData = def.fmt === 1
          ? this._decodeSwfAdpcm(bytes, Boolean(def.st))
          : this._decodeSwfPcm(bytes, Boolean(def.s16), Boolean(def.st), def.fmt !== 0);
        const len = chData[0] ? chData[0].length : 0;
        if (len > 0 && typeof ctx.createBuffer === 'function') {
          const buf = ctx.createBuffer(chData.length, len, def.rate || 22050);
          for (let c = 0; c < chData.length; c++) {
            buf.copyToChannel(chData[c], c);
          }
          this._soundBufferCache.set(soundId, buf);
          startBuffer(buf);
        } else {
          armFallback(Math.min(400, estDurationMs));
        }
      } catch (_) {
        armFallback(Math.min(400, estDurationMs));
      }
      return true;
    }

    _updateSwfSoundParams(soundId, volume, pan) {
      for (const rec of this._activeSoundNodes) {
        if (rec.soundId !== soundId) continue;
        if (volume !== null && volume !== undefined && rec.gain && rec.gain.gain) {
          rec.gain.gain.value = (Math.max(0, Math.min(100, Number(volume) || 0)) / 100) * 0.85;
        }
        if (pan !== null && pan !== undefined && rec.panner && rec.panner.pan) {
          rec.panner.pan.value = Math.max(-1, Math.min(1, (Number(pan) || 0) / 100));
        }
      }
    }

    _stopSwfSound(soundId) {
      this._soundLog.push({ op: 'stop', id: soundId });
      for (const rec of Array.from(this._activeSoundNodes)) {
        if (rec.soundId === soundId) {
          this._activeSoundNodes.delete(rec);
          try { rec.src.stop(); } catch (_) {}
        }
      }
    }

    stopAllSounds() {
      this._soundLog.push({ op: 'stopAll' });
      for (const rec of Array.from(this._activeSoundNodes)) {
        this._activeSoundNodes.delete(rec);
        try { rec.src.stop(); } catch (_) {}
      }
    }

    _syncModifierToggles(e) {
      if (!e || typeof e.getModifierState !== 'function') return;
      try {
        if (e.getModifierState('CapsLock')) this._toggledKeys.add(20);
        else this._toggledKeys.delete(20);
        if (e.getModifierState('NumLock')) this._toggledKeys.add(144);
        else this._toggledKeys.delete(144);
        if (e.getModifierState('ScrollLock')) this._toggledKeys.add(145);
        else this._toggledKeys.delete(145);
      } catch (_) {}
    }

    handleForwardedKeyEvent(kind, payload) {
      if (!this._mounted || !payload) return;
      if (kind === 'keydown' || kind === 'key-down') {
        this._syncAstKeyState(payload, true);
        const kc = this._resolveFlashKeyFromEvent(payload);
        if (!kc) return;
        const shiftHeld = Boolean(payload.shiftKey);
        if (this._focusedTarget && this._focusedTarget._isTextField && this._focusedTarget._editable) {
          this._focusedTarget.handleKeyInput(kc, payload.key || '', shiftHeld);
        } else if (kc === 9) {
          this._cycleEditableTextFocus(shiftHeld ? -1 : 1);
        }
        const ascii = (payload.key && payload.key.length === 1) ? payload.key.charCodeAt(0) : kc;
        this.triggerKeyDown(kc, ascii);
      } else if (kind === 'keyup' || kind === 'key-up') {
        this._syncAstKeyState(payload, false);
        const kc = this._resolveFlashKeyFromEvent(payload);
        if (!kc) return;
        this.triggerKeyUp(kc);
      }
    }

    releaseAllInputs() {
      if (this._latchedKeysDown) this._latchedKeysDown.clear();
      const held = Array.from(this._keysDown);
      for (let i = 0; i < held.length; i++) {
        this.triggerKeyUp(held[i]);
      }
      if (this.engine && typeof this.engine.clearKeyBindingsState === 'function') {
        this.engine.clearKeyBindingsState();
      }
      if (this._mouseDown || this._pressedInteractive) {
        this.triggerMouseUp();
      }
      this.stopDragClip();
    }

  }

  NS.installStageMethods = function installStageMethods(proto) {
    S.installPrototypeMethods(proto, _Avm1StageMethods);
  };
  if (typeof module !== "undefined" && module.exports) module.exports = { installStageMethods: NS.installStageMethods };
})(typeof window !== "undefined" ? window : globalThis);
