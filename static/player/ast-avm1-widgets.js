/**
 * static/player/ast-avm1-widgets.js
 *
 * Pure-SVG AVM1 Micro-VM — AVM1TextField & AVM1Button Display Objects.
 * Peer lazy module loaded after ast-avm1-core.js via ASTLazyLoader.
 */
(function (global) {
  "use strict";

  const S = global.__AST_SWF_SHARED__ || (typeof window !== "undefined" ? window.__AST_SWF_SHARED__ : null) || {};
  const NS = global.__AST_AVM1__ || (typeof window !== "undefined" ? window.__AST_AVM1__ : null);
  const {
    SVG_NS, AS_DEPTH_OFFSET, MAX_OPS_PER_EXEC, TICK_OPS_BUDGET, BOOT_OPS_BUDGET, TICK_TIME_BUDGET_MS, BOOT_TIME_BUDGET_MS, MAX_CALL_DEPTH, MAX_LIVE_CLIPS, MAX_CHILDREN_PER_CLIP, MAX_DRAW_PATHS, MAX_TRACES, _nowMs, toAvm1Number, _isSwfDebugEnabled, _getSwfDebugSharedState, _countSubtreeElements, matEquals, CE_LOAD, CE_ENTER_FRAME, CE_UNLOAD, CE_MOUSE_MOVE, CE_MOUSE_DOWN, CE_MOUSE_UP, CE_KEY_DOWN, CE_KEY_UP, CE_DATA, CE_INITIALIZE, CE_PRESS, CE_RELEASE, CE_RELEASE_OUTSIDE, CE_ROLL_OVER, CE_ROLL_OUT, CE_DRAG_OVER, CE_DRAG_OUT, CE_KEY_PRESS, CE_CONSTRUCT, BTN_IDLE_TO_OVER_UP, BTN_OVER_UP_TO_IDLE, BTN_OVER_UP_TO_OVER_DOWN, BTN_OVER_DOWN_TO_OVER_UP, BTN_OVER_DOWN_TO_OUT_DOWN, BTN_OUT_DOWN_TO_OVER_DOWN, BTN_OUT_DOWN_TO_IDLE, BTN_IDLE_TO_OVER_DOWN, BTN_OVER_DOWN_TO_IDLE, PROP_BY_INDEX, BTN_KEY_TO_FLASH_CODE, decodeBase64ToBytes, decodeBase64Json, readCString, readUI16, readSI16, readSI32, readFloat32, readSwfDouble, fmtNum, EMPTY_ARR, IDENTITY_MAT, _invMatScratch, _invMatScratch2, _relMatScratch, _intervalScratch, _getMathsEngine, _lookupEventFn, _BUILTIN_PROTOS, _PROTO_CI_CACHE, _getBuiltinProtoCiMap, _flashArraySortOn, _flashArraySort, mulMat, mulMatInto, invertMat, invertMatInto, applyMatPt, decomposeMat, composeMatInto, composeMat, _resolveJump, decodeBytecodeSlice, CODE_TO_FLASH_KEY, mapEventKeyToFlashCode, createSvgEl, parseSvgSnippetToNode
  } = NS;

  class AVM1TextField {
    constructor(vm, charId, def, parentClip, depth, instName) {
      this._vm = vm;
      this._uid = ++vm._uidCounter;
      this._isTextField = true;
      this.charId = charId;
      this.def = def;
      this._parent = parentClip;
      this._depth = depth;
      this._name = instName || '';
      this._x = 0;
      this._y = 0;
      this._xscale = 100;
      this._yscale = 100;
      this._rotation = 0;
      this._alpha = 100;
      this._visible = true;
      this._rawMatrix = null;
      this._scriptModifiedTransform = false;
      this._variable = def.v || '';
      this._isHtml = Boolean(def.html);
      this._htmlText = this._isHtml ? String(def.t || '') : '';
      if (this._isHtml && S && typeof S.parseFlashHtmlToLines === 'function') {
        this._text = S.parseFlashHtmlToLines(this._htmlText, 'left').plainText;
      } else {
        this._text = def.t || '';
      }
      this._editable = Boolean(def.ed);
      this._password = Boolean(def.pw);
      this._multiline = Boolean(def.ml);
      this._maxChars = def.mx || 0;
      this._restrict = null;
      this._textColor = null;
      this._background = Boolean(def.bd);
      this._backgroundColor = null;
      this._border = Boolean(def.bd);
      this._borderColor = null;
      this.tabIndex = undefined;
      this._focused = false;
      this._lastRenderedText = null;
      this._lastTransform = '';
      this._lastOpacity = '';
      this._lastVis = '';

      this.svgEl = createSvgEl(vm.doc, 'g');
      this.svgEl.setAttribute('data-avm1-text', String(charId));
      if (this._name) this.svgEl.setAttribute('data-swf-name', this._name);

      const align = def.al || 0;
      const anchor = align === 1 ? 'end' : (align === 2 ? 'middle' : 'start');
      const tx = align === 1 ? (def.x + def.w) : (align === 2 ? (def.x + def.w / 2) : def.x + (this._editable ? 4 : 0));
      const fs = def.fs || 14;
      const ty = def.y + Math.min(def.h || fs, Math.max(fs, (def.h || fs) * 0.72));
      this._baseTx = tx;
      this._baseTy = ty;
      this._fontSize = fs;

      if (def.bd || this._editable) {
        this.bgRect = createSvgEl(vm.doc, 'rect');
        this.bgRect.setAttribute('x', fmtNum(def.x));
        this.bgRect.setAttribute('y', fmtNum(def.y));
        this.bgRect.setAttribute('width', fmtNum(Math.max(24, def.w || 120)));
        this.bgRect.setAttribute('height', fmtNum(Math.max(fs + 6, def.h || (fs + 8))));
        this.bgRect.setAttribute('rx', '3');
        this.bgRect.setAttribute('fill', def.bd ? 'rgba(15, 23, 42, 0.75)' : 'rgba(255, 255, 255, 0.001)');
        this.bgRect.setAttribute('stroke', def.bd ? '#94a3b8' : 'none');
        this.bgRect.setAttribute('stroke-width', def.bd ? '1' : '0');
        if (this._editable) {
          this.bgRect.setAttribute('pointer-events', 'all');
          this.bgRect.style.cursor = 'text';
          this._onFocusClick = (e) => {
            if (!this._visible || !this._editable) return;
            if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
            if (this._vm._global && this._vm._global.Selection) {
              this._vm._global.Selection.setFocus(this);
            }
          };
          this.bgRect.addEventListener('pointerdown', this._onFocusClick);
        }
        this.svgEl.appendChild(this.bgRect);
      }

      this.textEl = createSvgEl(vm.doc, 'text');
      this.textEl.setAttribute('x', fmtNum(tx));
      this.textEl.setAttribute('y', fmtNum(ty));
      this.textEl.setAttribute('fill', def.col || '#ffffff');
      this.textEl.setAttribute('font-size', String(fs));
      this.textEl.setAttribute('text-anchor', anchor);
      this.textEl.setAttribute('font-family', 'system-ui, sans-serif');
      this.textEl.setAttribute('font-weight', '600');
      this.textEl.setAttribute('pointer-events', 'none');
      if (this._variable) this.textEl.setAttribute('data-swf-var', this._variable);
      this.svgEl.appendChild(this.textEl);

      if (this._editable) {
        this.caretEl = createSvgEl(vm.doc, 'line');
        this.caretEl.setAttribute('stroke', def.col || '#38bdf8');
        this.caretEl.setAttribute('stroke-width', '1.5');
        this.caretEl.setAttribute('display', 'none');
        this.caretEl.setAttribute('pointer-events', 'none');
        this.svgEl.appendChild(this.caretEl);
      }

      this._renderTextDisplay();
    }

    _ensureBgRect() {
      if (this.bgRect) return this.bgRect;
      const fs = this._fontSize || 14;
      const def = this.def || {};
      this.bgRect = createSvgEl(this._vm.doc, 'rect');
      this.bgRect.setAttribute('x', fmtNum(def.x || 0));
      this.bgRect.setAttribute('y', fmtNum(def.y || 0));
      this.bgRect.setAttribute('width', fmtNum(Math.max(24, def.w || 120)));
      this.bgRect.setAttribute('height', fmtNum(Math.max(fs + 6, def.h || (fs + 8))));
      this.bgRect.setAttribute('rx', '3');
      this.bgRect.setAttribute('fill', 'none');
      this.bgRect.setAttribute('stroke', 'none');
      this.bgRect.setAttribute('stroke-width', '0');
      if (this.textEl && this.textEl.parentNode === this.svgEl) {
        this.svgEl.insertBefore(this.bgRect, this.textEl);
      } else {
        this.svgEl.appendChild(this.bgRect);
      }
      return this.bgRect;
    }

    _isCharAllowedByRestrict(ch) {
      const r = this._restrict;
      if (r === null || r === undefined) return true;
      if (r === '') return false;
      const code = ch.charCodeAt(0);
      let allowSpecified = false;
      let allowed = false;
      let excluded = false;
      let modeExclude = false;
      let i = 0;
      const len = r.length;
      const readToken = () => {
        if (i >= len) return null;
        if (r[i] === '\\' && i + 1 < len) {
          i += 2;
          return r.charCodeAt(i - 1);
        }
        return r.charCodeAt(i++);
      };
      while (i < len) {
        if (r[i] === '^') {
          modeExclude = !modeExclude;
          i++;
          continue;
        }
        const startCode = readToken();
        if (startCode === null) break;
        let endCode = startCode;
        if (i < len && r[i] === '-' && i + 1 < len && r[i + 1] !== '^') {
          i++; // consume '-'
          const nextCode = readToken();
          if (nextCode !== null) endCode = nextCode;
        }
        const lo = Math.min(startCode, endCode);
        const hi = Math.max(startCode, endCode);
        if (modeExclude) {
          if (code >= lo && code <= hi) excluded = true;
        } else {
          allowSpecified = true;
          if (code >= lo && code <= hi) allowed = true;
        }
      }
      if (excluded) return false;
      if (allowSpecified) return allowed;
      return true;
    }

    _renderTextDisplay() {
      const shown = this._password ? '•'.repeat(this._text.length) : this._text;
      const useRich = Boolean(!this._password && this._isHtml && S && typeof S.renderFlashHtmlToSvgText === 'function');
      const renderKey = useRich
        ? `H:${this._htmlText}:${this._fontSize}:${this.def.al || 0}`
        : `P:${shown}`;
      if (this._lastRenderedText !== renderKey) {
        this._lastRenderedText = renderKey;
        if (useRich) {
          const al = this.def.al === 1 ? 'right' : (this.def.al === 2 ? 'center' : 'left');
          S.renderFlashHtmlToSvgText(this._vm.doc, this.textEl, this._htmlText, {
            bx: this.def.x || 0,
            by: this.def.y || 0,
            bw: Math.max(24, this.def.w || 120),
            fontSize: this._fontSize,
            align: al,
          });
        } else {
          while (this.textEl.firstChild) this.textEl.removeChild(this.textEl.firstChild);
          this.textEl.textContent = shown;
          if (S && typeof S.hasRtlChars === 'function' && S.hasRtlChars(shown)) {
            this.textEl.setAttribute('direction', 'rtl');
            this.textEl.setAttribute('unicode-bidi', 'plaintext');
          } else {
            this.textEl.removeAttribute('direction');
            this.textEl.removeAttribute('unicode-bidi');
          }
        }
      }
      if (this.caretEl) {
        if (this._focused) {
          const approxWidth = shown.length * (this._fontSize * 0.58);
          const cx = this._baseTx + approxWidth + 2;
          this.caretEl.setAttribute('x1', fmtNum(cx));
          this.caretEl.setAttribute('x2', fmtNum(cx));
          this.caretEl.setAttribute('y1', fmtNum(this._baseTy - this._fontSize * 0.85));
          this.caretEl.setAttribute('y2', fmtNum(this._baseTy + 2));
          this.caretEl.setAttribute('display', 'inline');
        } else {
          this.caretEl.setAttribute('display', 'none');
        }
      }
      if (this.bgRect) {
        const fillVal = this._background
          ? (this._backgroundColor || (this.def.bd ? 'rgba(15, 23, 42, 0.75)' : '#ffffff'))
          : (this._editable ? 'rgba(255, 255, 255, 0.001)' : 'none');
        this.bgRect.setAttribute('fill', fillVal);
        if (this._focused && this._editable) {
          this.bgRect.setAttribute('stroke', '#38bdf8');
          this.bgRect.setAttribute('stroke-width', '1.5');
        } else if (this._border) {
          this.bgRect.setAttribute('stroke', this._borderColor || '#94a3b8');
          this.bgRect.setAttribute('stroke-width', '1');
        } else {
          this.bgRect.setAttribute('stroke', 'none');
          this.bgRect.setAttribute('stroke-width', '0');
        }
      }
    }

    _setFocused(focused) {
      this._focused = Boolean(focused);
      this._renderTextDisplay();
    }

    handleKeyInput(kc, keyStr, shiftKey) {
      if (!this._editable || !this._visible) return false;
      if (kc === 9) {
        if (this._vm && typeof this._vm._cycleEditableTextFocus === 'function') {
          this._vm._cycleEditableTextFocus(shiftKey ? -1 : 1);
        }
        return true;
      }
      let next = this._text;
      if (kc === 8) {
        next = next.slice(0, -1);
      } else if (kc === 27) {
        if (this._vm._global && this._vm._global.Selection) {
          this._vm._global.Selection.setFocus(null);
        }
        return true;
      } else if (kc === 13) {
        if (this._multiline) next += '\n';
      } else {
        let ch = (typeof keyStr === 'string' && keyStr.length === 1) ? keyStr : '';
        if (!ch) {
          if (kc >= 96 && kc <= 105) ch = String(kc - 96);
          else if (kc === 106) ch = '*';
          else if (kc === 107) ch = '+';
          else if (kc === 109) ch = '-';
          else if (kc === 110) ch = '.';
          else if (kc === 111) ch = '/';
        }
        if (!ch) return false;
        if (!this._isCharAllowedByRestrict(ch)) return true;
        if (this._maxChars > 0 && next.length >= this._maxChars) return true;
        next += ch;
      }
      if (next !== this._text) {
        this.text = next;
        if (this._variable && this._parent) {
          this._vm._setVariable(this._variable, next, this._parent, [], []);
        }
        if (typeof this.onChanged === 'function') {
          this._vm._invokeValue(this.onChanged, this, [this]);
        }
      }
      return true;
    }

    get type() { return this._editable ? 'input' : 'dynamic'; }
    set type(v) { this._editable = String(v || '').toLowerCase() === 'input'; }

    get password() { return this._password; }
    set password(v) { this._password = Boolean(v); this._renderTextDisplay(); }

    get maxChars() { return this._maxChars || null; }
    set maxChars(v) { this._maxChars = Math.max(0, Number(v) | 0); }

    get restrict() { return this._restrict; }
    set restrict(v) { this._restrict = (v === null || v === undefined) ? null : String(v); }

    get textColor() {
      if (this._textColor !== null) return this._textColor;
      const hex = String(this.def.col || '#ffffff').replace('#', '');
      const parsed = parseInt(hex, 16);
      return Number.isNaN(parsed) ? 0xffffff : parsed;
    }
    set textColor(v) {
      const rgb = (toAvm1Number(v) & 0xffffff) >>> 0;
      this._textColor = rgb;
      const hex = '#' + rgb.toString(16).padStart(6, '0');
      this.textEl.setAttribute('fill', hex);
      if (this.caretEl) this.caretEl.setAttribute('stroke', hex);
    }

    get background() { return this._background; }
    set background(v) {
      this._background = Boolean(v);
      if (this._background) this._ensureBgRect();
      this._renderTextDisplay();
    }

    get backgroundColor() {
      if (!this._backgroundColor) return 0xffffff;
      return parseInt(this._backgroundColor.replace('#', ''), 16) || 0xffffff;
    }
    set backgroundColor(v) {
      const rgb = (toAvm1Number(v) & 0xffffff) >>> 0;
      this._backgroundColor = '#' + rgb.toString(16).padStart(6, '0');
      this._ensureBgRect();
      this._renderTextDisplay();
    }

    get border() { return this._border; }
    set border(v) {
      this._border = Boolean(v);
      if (this._border) this._ensureBgRect();
      this._renderTextDisplay();
    }

    get borderColor() {
      if (!this._borderColor) return 0x000000;
      return parseInt(this._borderColor.replace('#', ''), 16) || 0x000000;
    }
    set borderColor(v) {
      const rgb = (toAvm1Number(v) & 0xffffff) >>> 0;
      this._borderColor = '#' + rgb.toString(16).padStart(6, '0');
      this._ensureBgRect();
      this._renderTextDisplay();
    }

    get text() { return this._text; }
    set text(v) {
      let s = v == null ? '' : String(v);
      if (this._maxChars > 0 && s.length > this._maxChars) {
        s = s.slice(0, this._maxChars);
      }
      this._isHtml = false;
      this._htmlText = '';
      this._text = s;
      this._renderTextDisplay();
    }

    get htmlText() { return this._isHtml ? this._htmlText : this._text; }
    set htmlText(v) {
      const raw = v == null ? '' : String(v);
      this._htmlText = raw;
      this._isHtml = true;
      let plain;
      if (S && typeof S.parseFlashHtmlToLines === 'function') {
        plain = S.parseFlashHtmlToLines(raw, 'left').plainText;
      } else {
        plain = raw;
        let prev;
        do {
          prev = plain;
          plain = plain.replace(/<[^>]*>/g, '');
        } while (plain !== prev);
        plain = plain.replace(/[<>]/g, '');
      }
      if (this._maxChars > 0 && plain.length > this._maxChars) {
        plain = plain.slice(0, this._maxChars);
      }
      this._text = plain;
      this._renderTextDisplay();
    }

    get variable() { return this._variable; }
    set variable(v) { this._variable = String(v || ''); }

    get _width() {
      const bw = (this.def && typeof this.def.w === 'number') ? this.def.w : 80;
      return bw * Math.abs((this._xscale ?? 100) / 100);
    }
    set _width(v) {
      const n = Math.max(0, toAvm1Number(v) || 0);
      const scale = Math.abs((this._xscale ?? 100) / 100) || 1;
      if (this.def) this.def.w = n / scale;
      if (this.bgRect) this.bgRect.setAttribute('width', fmtNum(Math.max(1, this.def ? this.def.w : n)));
      this._markSubtreeDirty();
    }
    get _height() {
      const bh = (this.def && typeof this.def.h === 'number') ? this.def.h : 20;
      return bh * Math.abs((this._yscale ?? 100) / 100);
    }
    set _height(v) {
      const n = Math.max(0, toAvm1Number(v) || 0);
      const scale = Math.abs((this._yscale ?? 100) / 100) || 1;
      if (this.def) this.def.h = n / scale;
      if (this.bgRect) this.bgRect.setAttribute('height', fmtNum(Math.max(1, this.def ? this.def.h : n)));
      this._markSubtreeDirty();
    }

    getLocalMatrix() {
      if (this._scriptModifiedTransform) {
        return composeMat(this._x, this._y, this._xscale, this._yscale, this._rotation);
      }
      return this._rawMatrix || IDENTITY_MAT;
    }

    _markSubtreeDirty() {
      if (this._parent && typeof this._parent._markSubtreeDirty === 'function') {
        this._parent._markSubtreeDirty();
      }
    }

    _markTransformDirty() {
      this._markSubtreeDirty();
    }

    _markSvgDirty() {
      this.commitSvg();
    }

    syncVariableFromScope() {
      if (!this._variable || !this._parent || this._focused) return;
      const exists = this._vm._hasVariablePath(this._variable, this._parent);
      if (!exists) {
        // Preserve static DefineEditText initialText until the bound variable exists,
        // while ensuring undefined/empty dynamic bindings format as "" (never "undefined").
        if (this._hadBoundVarSync || !this._text) {
          if (this._text !== '') {
            this._text = '';
            this._renderTextDisplay();
          }
        }
        return;
      }
      this._hadBoundVarSync = true;
      const val = this._vm._resolveVariablePath(this._variable, this._parent);
      const s = (val === undefined || val === null) ? '' : String(val);
      if (this._text !== s) {
        this._text = s;
        this._renderTextDisplay();
      }
    }

    applyMatrix(m, alpha) {
      if (!this._scriptModifiedTransform) {
        this._rawMatrix = m ? m.slice() : null;
        const dec = decomposeMat(m);
        this._x = dec.x;
        this._y = dec.y;
        this._xscale = dec.xscale;
        this._yscale = dec.yscale;
        this._rotation = dec.rotation;
        this._markSubtreeDirty();
      }
      if (alpha !== undefined && !this._scriptModifiedAlpha) {
        this._alpha = alpha * 100;
      }
      this.commitSvg();
    }

    commitSvg() {
      const mat = this.getLocalMatrix();
      const tStr = `matrix(${fmtNum(mat[0])} ${fmtNum(mat[1])} ${fmtNum(mat[2])} ${fmtNum(mat[3])} ${fmtNum(mat[4])} ${fmtNum(mat[5])})`;
      if (tStr !== this._lastTransform) {
        this._lastTransform = tStr;
        this.svgEl.setAttribute('transform', tStr);
      }
      const op = fmtNum(Math.max(0, Math.min(1, this._alpha / 100)));
      if (op !== this._lastOpacity) {
        this._lastOpacity = op;
        this.svgEl.setAttribute('opacity', op);
      }
      const vis = this._visible ? 'visible' : 'hidden';
      if (vis !== this._lastVis) {
        this._lastVis = vis;
        this.svgEl.setAttribute('visibility', vis);
        this.svgEl.setAttribute('display', this._visible ? 'inline' : 'none');
      }
    }

    removeTextField() {
      if (this._parent && typeof this._parent._removeSlotAtDepth === 'function') {
        this._parent._removeSlotAtDepth(this._depth);
      }
    }

    setTextFormat(fmt) {
      const f = arguments.length >= 2 ? arguments[arguments.length - 1] : fmt;
      if (!f || typeof f !== 'object') return;
      this._textFormat = f;
      if (f.color !== undefined && f.color !== null) this.textColor = f.color;
      if (f.size !== undefined && Number(f.size) > 0) {
        this._fontSize = Number(f.size);
        this.textEl.setAttribute('font-size', String(this._fontSize));
      }
      if (f.bold !== undefined) {
        this.textEl.setAttribute('font-weight', f.bold ? '700' : '400');
      }
      if (f.font) {
        this.textEl.setAttribute('font-family', `${String(f.font)}, system-ui, sans-serif`);
      }
      if (f.align) {
        const al = String(f.align).toLowerCase();
        const anchor = al === 'right' ? 'end' : (al === 'center' ? 'middle' : 'start');
        this.textEl.setAttribute('text-anchor', anchor);
      }
    }

    setNewTextFormat(fmt) {
      this.setTextFormat(fmt);
    }

    getTextFormat() {
      return this._textFormat || { size: this._fontSize || 12, color: this.textColor };
    }

    destroy() {
      if (this._vm._focusedTarget === this) {
        this._vm._focusedTarget = null;
      }
      if (this.bgRect && this._onFocusClick) {
        this.bgRect.removeEventListener('pointerdown', this._onFocusClick);
      }
    }
  }

  /**
   * Live AVM1 Button (DefineButton / DefineButton2) backed by pure W3C SVG state layers.
   */
  class AVM1Button {
    constructor(vm, charId, def, parentClip, depth, instName) {
      this._vm = vm;
      this._uid = ++vm._uidCounter;
      this._isButton = true;
      this.charId = charId;
      this.def = def;
      this._parent = parentClip;
      this._depth = depth;
      this._name = instName || '';
      this._x = 0;
      this._y = 0;
      this._xscale = 100;
      this._yscale = 100;
      this._rotation = 0;
      this._alpha = 100;
      this._visible = true;
      this.enabled = true;
      this.useHandCursor = true;
      this._state = 'up'; // 'up' | 'over' | 'down'
      this._rawMatrix = null;
      this._scriptModifiedTransform = false;
      this._lastTransform = '';
      this._lastOpacity = '';
      this._lastVis = '';
      this._removed = false;

      this.svgEl = createSvgEl(vm.doc, 'g');
      this.svgEl.setAttribute('data-avm1-btn', String(charId));
      this.svgEl.setAttribute('role', 'button');
      this.svgEl.setAttribute('tabindex', '0');
      this.svgEl.style.cursor = 'pointer';
      if (this._name) this.svgEl.setAttribute('data-swf-name', this._name);

      this._upGroup = createSvgEl(vm.doc, 'g');
      this._overGroup = createSvgEl(vm.doc, 'g');
      this._downGroup = createSvgEl(vm.doc, 'g');
      this._hitGroup = createSvgEl(vm.doc, 'g');
      this._upGroup.setAttribute('pointer-events', 'all');
      this._overGroup.setAttribute('pointer-events', 'all');
      this._downGroup.setAttribute('pointer-events', 'all');
      this._hitGroup.setAttribute('opacity', '0');
      this._hitGroup.setAttribute('pointer-events', 'all');
      this._hitGroup.setAttribute('data-avm1-hit', '1');

      this._localBBox = { x: 0, y: 0, w: 0, h: 0 };
      this._worldBBoxBuf = { x: 0, y: 0, w: 0, h: 0 };
      this._localMatBuf = new Float64Array(6);
      this._worldMatBuf = new Float64Array(6);

      const recs = (def.r || []).slice().sort((a, b) => a.d - b.d);
      let hasUp = false, hasOver = false, hasDown = false, hasHit = false;
      const buildRecEl = (rec) => {
        const wrap = createSvgEl(vm.doc, 'g');
        if (rec.m) {
          wrap.setAttribute('transform', `matrix(${rec.m.map(fmtNum).join(' ')})`);
        }
        if (rec.a !== undefined && rec.a < 1) {
          wrap.setAttribute('opacity', fmtNum(rec.a));
        }
        if ((rec.cx || rec.fl) && typeof vm._applyVisualFx === 'function') {
          vm._applyVisualFx(wrap, rec.cx || null, rec.fl || null);
        }
        if (rec.bm && rec.bm > 1 && typeof vm._applyBlendMode === 'function') {
          vm._applyBlendMode(wrap, rec.bm);
        }
        const inner = vm._instantiateStaticCharSvg(rec.c);
        if (inner) wrap.appendChild(inner);
        return wrap;
      };
      const accumulateBBox = (recList) => {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < recList.length; i++) {
          const rec = recList[i];
          const bb = vm._getStaticCharBBox(rec.c);
          if (!bb || (bb[2] <= 0 && bb[3] <= 0)) continue;
          const m = rec.m || IDENTITY_MAT;
          const rx = bb[0], ry = bb[1], rx2 = rx + bb[2], ry2 = ry + bb[3];
          const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5];
          const xs = [m0 * rx + m2 * ry + m4, m0 * rx2 + m2 * ry + m4, m0 * rx + m2 * ry2 + m4, m0 * rx2 + m2 * ry2 + m4];
          const ys = [m1 * rx + m3 * ry + m5, m1 * rx2 + m3 * ry + m5, m1 * rx + m3 * ry2 + m5, m1 * rx2 + m3 * ry2 + m5];
          for (let k = 0; k < 4; k++) {
            if (xs[k] < minX) minX = xs[k];
            if (xs[k] > maxX) maxX = xs[k];
            if (ys[k] < minY) minY = ys[k];
            if (ys[k] > maxY) maxY = ys[k];
          }
        }
        if (Number.isFinite(minX)) {
          this._localBBox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
        }
      };

      const upRecs = [];
      const hitRecs = [];
      for (let i = 0; i < recs.length; i++) {
        const rec = recs[i];
        if (rec.s & 0x01) { this._upGroup.appendChild(buildRecEl(rec)); hasUp = true; upRecs.push(rec); }
        if (rec.s & 0x02) { this._overGroup.appendChild(buildRecEl(rec)); hasOver = true; }
        if (rec.s & 0x04) { this._downGroup.appendChild(buildRecEl(rec)); hasDown = true; }
        if (rec.s & 0x08) { this._hitGroup.appendChild(buildRecEl(rec)); hasHit = true; hitRecs.push(rec); }
      }
      if (!hasHit) {
        const hitSrc = upRecs.length > 0 ? upRecs : (recs.length > 0 ? [recs[0]] : []);
        for (let i = 0; i < hitSrc.length; i++) {
          this._hitGroup.appendChild(buildRecEl(hitSrc[i]));
          hitRecs.push(hitSrc[i]);
        }
      }
      // Preserve invisible Hit-only Start buttons (!hasUp && hasHit): only fall back visually when neither Up nor Hit exists
      if (!hasUp && !hasHit && recs.length > 0) {
        this._upGroup.appendChild(buildRecEl(recs[0]));
      }
      accumulateBBox(hitRecs.length > 0 ? hitRecs : (upRecs.length > 0 ? upRecs : recs));

      this._hasOver = hasOver;
      this._hasDown = hasDown;
      this._overGroup.setAttribute('display', 'none');
      this._downGroup.setAttribute('display', 'none');

      this.svgEl.appendChild(this._upGroup);
      if (hasOver) this.svgEl.appendChild(this._overGroup);
      if (hasDown) this.svgEl.appendChild(this._downGroup);
      this.svgEl.appendChild(this._hitGroup);

      this._isMouseOver = false;
      this._onEnter = () => {
        if (!this.enabled || this._removed) return;
        this._vm._beginEventBudget();
        this._isMouseOver = true;
        if (this._vm._pressedInteractive === this && this._vm._mouseDown) {
          this._setState('down');
          this._fireCondition(BTN_OUT_DOWN_TO_OVER_DOWN);
          const fn = this._getEventHandler('onDragOver');
          if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
        } else {
          this._setState('over');
          this._playButtonSound('over');
          this._fireCondition(BTN_IDLE_TO_OVER_UP);
          const fn = this._getEventHandler('onRollOver');
          if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
        }
      };
      this._onLeave = () => {
        if (!this.enabled || this._removed) return;
        this._vm._beginEventBudget();
        this._isMouseOver = false;
        const wasPressed = this._vm._pressedInteractive === this && this._vm._mouseDown;
        this._setState('up');
        if (wasPressed) {
          this._fireCondition(BTN_OVER_DOWN_TO_OUT_DOWN);
          const fn = this._getEventHandler('onDragOut');
          if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
        } else {
          this._playButtonSound('out');
          this._fireCondition(BTN_OVER_UP_TO_IDLE);
          const fn = this._getEventHandler('onRollOut');
          if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
        }
      };
      this._onDown = (e) => {
        if (!this.enabled || this._removed) return;
        if (e && typeof e.clientX === 'number') {
          const pt = this._vm._clientToStage(e.clientX, e.clientY);
          this._vm._mouseX = pt.x;
          this._vm._mouseY = pt.y;
        }
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        this._vm._beginEventBudget();
        this._isMouseOver = true;
        this._vm._pressedInteractive = this;
        this._setState('down');
        this._playButtonSound('down');
        this._fireCondition(BTN_OVER_UP_TO_OVER_DOWN | BTN_IDLE_TO_OVER_DOWN);
        const fn = this._getEventHandler('onPress');
        if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
        this._vm._postInteractionCommit(prevFrame, prevPlaying);
      };
      this._onUp = (e) => {
        if (!this.enabled || this._removed) return;
        if (e && typeof e.clientX === 'number') {
          const pt = this._vm._clientToStage(e.clientX, e.clientY);
          this._vm._mouseX = pt.x;
          this._vm._mouseY = pt.y;
        }
        const wasPressed = this._vm._pressedInteractive === this || this._state === 'down';
        if (this._vm._pressedInteractive === this) this._vm._pressedInteractive = null;
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        this._vm._beginEventBudget();
        this._setState('over');
        if (wasPressed) {
          this._playButtonSound('up');
          this._fireCondition(BTN_OVER_DOWN_TO_OVER_UP);
          const fn = this._getEventHandler('onRelease');
          if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
          this._vm._postInteractionCommit(prevFrame, prevPlaying);
        }
      };
      this._fireReleaseFromStage = () => {
        if (!this.enabled || this._removed) return;
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        this._setState(this._isMouseOver ? 'over' : 'up');
        this._playButtonSound('up');
        this._fireCondition(BTN_OVER_DOWN_TO_OVER_UP);
        const fn = this._getEventHandler('onRelease');
        if (typeof fn === 'function') this._vm._invokeValue(fn, this, []);
        this._vm._postInteractionCommit(prevFrame, prevPlaying);
      };
      this._fireReleaseOutside = () => {
        if (!this.enabled || this._removed) return;
        const prevFrame = this._vm.rootClip ? this._vm.rootClip._currentframe : 1;
        const prevPlaying = this._vm.rootClip ? this._vm.rootClip._playing : false;
        this._setState('up');
        this._fireCondition(BTN_OUT_DOWN_TO_IDLE);
        const fn = this._getEventHandler('onReleaseOutside');
        if (typeof fn === 'function') {
          this._vm._invokeValue(fn, this, []);
        }
        this._vm._postInteractionCommit(prevFrame, prevPlaying);
      };
      this._onKeyActivate = (e) => {
        if (!this.enabled || this._removed) return;
        if (e && e.defaultPrevented) return;
        if (e && (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar')) {
          if (typeof e.preventDefault === 'function') e.preventDefault();
          if (typeof e.stopPropagation === 'function') e.stopPropagation();
          this.triggerClick();
        }
      };

      this.svgEl.addEventListener('pointerenter', this._onEnter);
      this.svgEl.addEventListener('pointerleave', this._onLeave);
      this.svgEl.addEventListener('pointerdown', this._onDown);
      this.svgEl.addEventListener('pointerup', this._onUp);
      this.svgEl.addEventListener('keydown', this._onKeyActivate);
      vm._liveButtons.add(this);
    }

    _getEventHandler(name) {
      if (typeof this[name] === 'function') return this[name];
      if (this._vm && this._vm.caseInsensitive) {
        const nl = name.toLowerCase();
        const keys = Object.keys(this);
        for (let i = 0; i < keys.length; i++) {
          if (keys[i].toLowerCase() === nl && typeof this[keys[i]] === 'function') {
            return this[keys[i]];
          }
        }
      }
      return undefined;
    }

    getLocalMatrix() {
      if (this._scriptModifiedTransform) {
        composeMatInto(this._localMatBuf, this._x, this._y, this._xscale, this._yscale, this._rotation);
        return this._localMatBuf;
      }
      return this._rawMatrix || IDENTITY_MAT;
    }

    getWorldMatrix() {
      const local = this.getLocalMatrix();
      if (!this._parent) return local;
      return mulMatInto(this._worldMatBuf, this._parent.getWorldMatrix(), local);
    }

    getLocalBBox() {
      return this._localBBox;
    }

    getWorldBBox() {
      const bb = this._localBBox;
      const wm = this.getWorldMatrix();
      const out = this._worldBBoxBuf;
      if (!bb || (bb.w <= 0 && bb.h <= 0)) {
        out.x = wm[4]; out.y = wm[5]; out.w = 0; out.h = 0;
        return out;
      }
      const bx = bb.x, by = bb.y, bx2 = bx + bb.w, by2 = by + bb.h;
      const m0 = wm[0], m1 = wm[1], m2 = wm[2], m3 = wm[3], m4 = wm[4], m5 = wm[5];
      const x1 = m0 * bx + m2 * by + m4, y1 = m1 * bx + m3 * by + m5;
      const x2 = m0 * bx2 + m2 * by + m4, y2 = m1 * bx2 + m3 * by + m5;
      const x3 = m0 * bx + m2 * by2 + m4, y3 = m1 * bx + m3 * by2 + m5;
      const x4 = m0 * bx2 + m2 * by2 + m4, y4 = m1 * bx2 + m3 * by2 + m5;
      let minX = x1, maxX = x1, minY = y1, maxY = y1;
      if (x2 < minX) minX = x2; if (x2 > maxX) maxX = x2;
      if (x3 < minX) minX = x3; if (x3 > maxX) maxX = x3;
      if (x4 < minX) minX = x4; if (x4 > maxX) maxX = x4;
      if (y2 < minY) minY = y2; if (y2 > maxY) maxY = y2;
      if (y3 < minY) minY = y3; if (y3 > maxY) maxY = y3;
      if (y4 < minY) minY = y4; if (y4 > maxY) maxY = y4;
      out.x = minX; out.y = minY; out.w = maxX - minX; out.h = maxY - minY;
      return out;
    }

    _containsStagePoint(sx, sy) {
      const wb = this.getWorldBBox();
      if (wb.w <= 0 && wb.h <= 0) return false;
      return sx >= wb.x && sx <= wb.x + wb.w && sy >= wb.y && sy <= wb.y + wb.h;
    }

    _setState(next) {
      this._state = next;
      const showOver = next === 'over' && this._hasOver;
      const showDown = next === 'down' && this._hasDown;
      const showUp = !showOver && !showDown;
      this._upGroup.setAttribute('display', showUp ? 'inline' : 'none');
      if (this._hasOver) this._overGroup.setAttribute('display', showOver ? 'inline' : 'none');
      if (this._hasDown) this._downGroup.setAttribute('display', showDown ? 'inline' : 'none');
    }

    _playButtonSound(slot) {
      const snd = this.def && this.def.snd && this.def.snd[slot];
      if (!snd || !snd.id || !this._vm) return;
      if (snd.stop && typeof this._vm._stopSwfSound === 'function') {
        this._vm._stopSwfSound(snd.id);
        return;
      }
      if (typeof this._vm._playSwfSound === 'function') {
        this._vm._playSwfSound(snd.id, {
          loops: snd.loops || 1,
          noMultiple: Boolean(snd.noMult),
          inPt: snd.inPt,
          outPt: snd.outPt,
          env: snd.env,
        });
      }
    }

    _fireCondition(mask) {
      const acts = this.def.a || [];
      for (let i = 0; i < acts.length; i++) {
        const a = acts[i];
        if ((a.f & mask) !== 0) {
          const b64 = this._vm._resolveB64(a);
          if (b64) this._vm.execBytecode(b64, this._parent || this._vm.rootClip);
        }
      }
    }

    _fireKeyPress(flashKeyCode) {
      if (!this.enabled || this._removed || !this._visible) return;
      const acts = this.def.a || [];
      for (let i = 0; i < acts.length; i++) {
        const a = acts[i];
        if (!a.k) continue;
        const b64 = this._vm._resolveB64(a);
        if (!b64) continue;
        const mapped = BTN_KEY_TO_FLASH_CODE[a.k] || a.k;
        if (mapped === flashKeyCode || (a.k >= 97 && a.k <= 122 && (a.k - 32) === flashKeyCode)) {
          this._vm.execBytecode(b64, this._parent || this._vm.rootClip);
        }
      }
    }

    triggerClick() {
      this._onDown();
      this._onUp();
    }

    applyMatrix(m, alpha) {
      if (!this._scriptModifiedTransform) {
        this._rawMatrix = m ? m.slice() : null;
        const dec = decomposeMat(m);
        this._x = dec.x;
        this._y = dec.y;
        this._xscale = dec.xscale;
        this._yscale = dec.yscale;
        this._rotation = dec.rotation;
      }
      if (alpha !== undefined && !this._scriptModifiedAlpha) {
        this._alpha = alpha * 100;
      }
      this.commitSvg();
    }

    commitSvg() {
      const mat = this._scriptModifiedTransform
        ? composeMat(this._x, this._y, this._xscale, this._yscale, this._rotation)
        : (this._rawMatrix || [1, 0, 0, 1, 0, 0]);
      const tStr = `matrix(${fmtNum(mat[0])} ${fmtNum(mat[1])} ${fmtNum(mat[2])} ${fmtNum(mat[3])} ${fmtNum(mat[4])} ${fmtNum(mat[5])})`;
      if (tStr !== this._lastTransform) {
        this._lastTransform = tStr;
        this.svgEl.setAttribute('transform', tStr);
      }
      const op = fmtNum(Math.max(0, Math.min(1, this._alpha / 100)));
      if (op !== this._lastOpacity) {
        this._lastOpacity = op;
        this.svgEl.setAttribute('opacity', op);
      }
      const visKey = `${this._visible ? '1' : '0'}:${this.enabled ? '1' : '0'}`;
      if (visKey !== this._lastVis) {
        this._lastVis = visKey;
        this.svgEl.setAttribute('visibility', this._visible ? 'visible' : 'hidden');
        this.svgEl.setAttribute('pointer-events', (this._visible && this.enabled) ? 'auto' : 'none');
        this.svgEl.setAttribute('display', this._visible ? 'inline' : 'none');
      }
    }

    destroy() {
      this._removed = true;
      this._vm._liveButtons.delete(this);
      this.svgEl.removeEventListener('pointerenter', this._onEnter);
      this.svgEl.removeEventListener('pointerleave', this._onLeave);
      this.svgEl.removeEventListener('pointerdown', this._onDown);
      this.svgEl.removeEventListener('pointerup', this._onUp);
      if (this._onKeyActivate) this.svgEl.removeEventListener('keydown', this._onKeyActivate);
    }
  }

  NS.AVM1TextField = AVM1TextField;
  NS.AVM1Button = AVM1Button;
  if (typeof module !== "undefined" && module.exports) module.exports = { AVM1TextField, AVM1Button };
})(typeof window !== "undefined" ? window : globalThis);
