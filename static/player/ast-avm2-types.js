/**
 * static/player/ast-avm2-types.js
 *
 * Pure-SVG AVM2 Flash Package Types: flash.events, flash.geom, flash.filters,
 * flash.media, flash.utils.Timer, flash.text.TextFormat, and flash.display.Graphics.
 * Loaded as a lazy peer by ASTLazyLoader.ensureAvm2Vm().
 */
(function (global) {
  "use strict";

  const NS = global.__AST_AVM2__ || {};
  const {
    SVG_NS,
    BaseEvent,
    BaseDispatcher,
    hexFromRgbInt,
    clampNum,
    fmtN,
  } = NS;

  class AS3Event extends BaseEvent {
    constructor(type, bubbles, cancelable) {
      super(type, Boolean(bubbles), Boolean(cancelable));
    }
    clone() {
      return new AS3Event(this.type, this.bubbles, this.cancelable);
    }
  }
  AS3Event.ENTER_FRAME = 'enterFrame';
  AS3Event.ADDED = 'added';
  AS3Event.ADDED_TO_STAGE = 'addedToStage';
  AS3Event.REMOVED = 'removed';
  AS3Event.REMOVED_FROM_STAGE = 'removedFromStage';
  AS3Event.COMPLETE = 'complete';
  AS3Event.CHANGE = 'change';
  AS3Event.RESIZE = 'resize';
  AS3Event.SOUND_COMPLETE = 'soundComplete';
  AS3Event.ACTIVATE = 'activate';
  AS3Event.DEACTIVATE = 'deactivate';
  AS3Event.OPEN = 'open';
  AS3Event.INIT = 'init';
  AS3Event.UNLOAD = 'unload';
  AS3Event.RENDER = 'render';
  AS3Event.FRAME_CONSTRUCTED = 'frameConstructed';
  AS3Event.EXIT_FRAME = 'exitFrame';
  AS3Event.SELECT = 'select';
  AS3Event.CANCEL = 'cancel';
  AS3Event.CLOSE = 'close';
  AS3Event.CONNECT = 'connect';
  AS3Event.MOUSE_LEAVE = 'mouseLeave';

  class AS3MouseEvent extends AS3Event {
    constructor(type, bubbles, cancelable, localX, localY, stageX, stageY, delta) {
      super(type, bubbles !== undefined ? bubbles : true, Boolean(cancelable));
      this.localX = Number(localX) || 0;
      this.localY = Number(localY) || 0;
      this.stageX = Number(stageX) || 0;
      this.stageY = Number(stageY) || 0;
      this.delta = Number(delta) || 0;
      this.buttonDown = false;
      this.ctrlKey = false;
      this.shiftKey = false;
      this.altKey = false;
    }
    clone() {
      return new AS3MouseEvent(this.type, this.bubbles, this.cancelable, this.localX, this.localY, this.stageX, this.stageY, this.delta);
    }
  }
  AS3MouseEvent.CLICK = 'click';
  AS3MouseEvent.DOUBLE_CLICK = 'doubleClick';
  AS3MouseEvent.MOUSE_DOWN = 'mouseDown';
  AS3MouseEvent.MOUSE_UP = 'mouseUp';
  AS3MouseEvent.MOUSE_MOVE = 'mouseMove';
  AS3MouseEvent.MOUSE_OVER = 'mouseOver';
  AS3MouseEvent.MOUSE_OUT = 'mouseOut';
  AS3MouseEvent.ROLL_OVER = 'rollOver';
  AS3MouseEvent.ROLL_OUT = 'rollOut';
  AS3MouseEvent.MOUSE_WHEEL = 'mouseWheel';

  class AS3KeyboardEvent extends AS3Event {
    constructor(type, bubbles, cancelable, charCodeValue, keyCodeValue) {
      super(type, bubbles !== undefined ? bubbles : true, Boolean(cancelable));
      this.charCode = Number(charCodeValue) || 0;
      this.keyCode = Number(keyCodeValue) || 0;
      this.keyLocation = 0;
      this.ctrlKey = false;
      this.altKey = false;
      this.shiftKey = false;
    }
    clone() {
      return new AS3KeyboardEvent(this.type, this.bubbles, this.cancelable, this.charCode, this.keyCode);
    }
  }
  AS3KeyboardEvent.KEY_DOWN = 'keyDown';
  AS3KeyboardEvent.KEY_UP = 'keyUp';

  class AS3TimerEvent extends AS3Event {
    constructor(type, bubbles, cancelable) {
      super(type, Boolean(bubbles), Boolean(cancelable));
    }
    updateAfterEvent() {}
    clone() {
      return new AS3TimerEvent(this.type, this.bubbles, this.cancelable);
    }
  }
  AS3TimerEvent.TIMER = 'timer';
  AS3TimerEvent.TIMER_COMPLETE = 'timerComplete';

  class AS3FocusEvent extends AS3Event {
    constructor(type, bubbles, cancelable, relatedObject, shiftKey, keyCode) {
      super(type, bubbles !== undefined ? bubbles : true, Boolean(cancelable));
      this.relatedObject = relatedObject || null;
      this.shiftKey = Boolean(shiftKey);
      this.keyCode = Number(keyCode) || 0;
    }
    clone() { return new AS3FocusEvent(this.type, this.bubbles, this.cancelable, this.relatedObject, this.shiftKey, this.keyCode); }
  }
  AS3FocusEvent.FOCUS_IN = 'focusIn';
  AS3FocusEvent.FOCUS_OUT = 'focusOut';
  AS3FocusEvent.KEY_FOCUS_CHANGE = 'keyFocusChange';
  AS3FocusEvent.MOUSE_FOCUS_CHANGE = 'mouseFocusChange';

  class AS3ProgressEvent extends AS3Event {
    constructor(type, bubbles, cancelable, bytesLoaded, bytesTotal) {
      super(type, Boolean(bubbles), Boolean(cancelable));
      this.bytesLoaded = Number(bytesLoaded) || 0;
      this.bytesTotal = Number(bytesTotal) || 0;
    }
    clone() { return new AS3ProgressEvent(this.type, this.bubbles, this.cancelable, this.bytesLoaded, this.bytesTotal); }
  }
  AS3ProgressEvent.PROGRESS = 'progress';
  AS3ProgressEvent.SOCKET_DATA = 'socketData';

  class AS3TextEvent extends AS3Event {
    constructor(type, bubbles, cancelable, text) {
      super(type, Boolean(bubbles), Boolean(cancelable));
      this.text = String(text || '');
    }
    clone() { return new AS3TextEvent(this.type, this.bubbles, this.cancelable, this.text); }
  }
  AS3TextEvent.TEXT_INPUT = 'textInput';
  AS3TextEvent.LINK = 'link';

  class AS3ErrorEvent extends AS3TextEvent {
    constructor(type, bubbles, cancelable, text, id) {
      super(type, bubbles, cancelable, text);
      this.errorID = Number(id) || 0;
    }
    clone() { return new AS3ErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID); }
  }
  AS3ErrorEvent.ERROR = 'error';

  class AS3IOErrorEvent extends AS3ErrorEvent {
    constructor(type, bubbles, cancelable, text, id) {
      super(type || 'ioError', bubbles, cancelable, text, id);
    }
    clone() { return new AS3IOErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID); }
  }
  AS3IOErrorEvent.IO_ERROR = 'ioError';

  class AS3SecurityErrorEvent extends AS3ErrorEvent {
    constructor(type, bubbles, cancelable, text, id) {
      super(type || 'securityError', bubbles, cancelable, text, id);
    }
    clone() { return new AS3SecurityErrorEvent(this.type, this.bubbles, this.cancelable, this.text, this.errorID); }
  }
  AS3SecurityErrorEvent.SECURITY_ERROR = 'securityError';

  class AS3Vector3D {
    constructor(x, y, z, w) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
      this.z = Number(z) || 0;
      this.w = Number(w) || 0;
    }
    get lengthSquared() { return this.x * this.x + this.y * this.y + this.z * this.z; }
    get length() { return Math.sqrt(this.lengthSquared); }
    clone() { return new AS3Vector3D(this.x, this.y, this.z, this.w); }
    add(a) { return new AS3Vector3D(this.x + (a ? a.x : 0), this.y + (a ? a.y : 0), this.z + (a ? a.z : 0), 0); }
    subtract(a) { return new AS3Vector3D(this.x - (a ? a.x : 0), this.y - (a ? a.y : 0), this.z - (a ? a.z : 0), 0); }
    dotProduct(a) { return a ? (this.x * a.x + this.y * a.y + this.z * a.z) : 0; }
    crossProduct(a) {
      if (!a) return new AS3Vector3D();
      return new AS3Vector3D(this.y * a.z - this.z * a.y, this.z * a.x - this.x * a.z, this.x * a.y - this.y * a.x, 1);
    }
    normalize() {
      const len = this.length;
      if (len > 1e-12) { this.x /= len; this.y /= len; this.z /= len; }
      return len;
    }
    scaleBy(s) { const k = Number(s) || 0; this.x *= k; this.y *= k; this.z *= k; }
    negate() { this.x = -this.x; this.y = -this.y; this.z = -this.z; }
    equals(o, allFour) { return Boolean(o && this.x === o.x && this.y === o.y && this.z === o.z && (!allFour || this.w === o.w)); }
    static distance(a, b) { return Math.hypot((a ? a.x : 0) - (b ? b.x : 0), (a ? a.y : 0) - (b ? b.y : 0), (a ? a.z : 0) - (b ? b.z : 0)); }
    static angleBetween(a, b) {
      if (!a || !b) return 0;
      const denom = a.length * b.length;
      if (!denom) return 0;
      return Math.acos(clampNum(a.dotProduct(b) / denom, -1, 1));
    }
  }
  AS3Vector3D.X_AXIS = new AS3Vector3D(1, 0, 0, 0);
  AS3Vector3D.Y_AXIS = new AS3Vector3D(0, 1, 0, 0);
  AS3Vector3D.Z_AXIS = new AS3Vector3D(0, 0, 1, 0);

  class AS3Matrix3D {
    constructor(v) {
      this.rawData = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      if (v && v.length >= 16) {
        for (let i = 0; i < 16; i++) this.rawData[i] = Number(v[i]) || 0;
      }
    }
    identity() {
      this.rawData.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    }
    clone() { return new AS3Matrix3D(this.rawData); }
    appendTranslation(x, y, z) {
      this.rawData[12] += Number(x) || 0;
      this.rawData[13] += Number(y) || 0;
      this.rawData[14] += Number(z) || 0;
    }
    appendScale(sx, sy, sz) {
      const a = Number(sx) || 0, b = Number(sy) || 0, c = Number(sz) || 0;
      for (let i = 0; i < 4; i++) {
        this.rawData[i * 4] *= a;
        this.rawData[i * 4 + 1] *= b;
        this.rawData[i * 4 + 2] *= c;
      }
    }
    transformVector(v) {
      const m = this.rawData;
      const x = v ? v.x : 0, y = v ? v.y : 0, z = v ? v.z : 0;
      return new AS3Vector3D(
        m[0] * x + m[4] * y + m[8] * z + m[12],
        m[1] * x + m[5] * y + m[9] * z + m[13],
        m[2] * x + m[6] * y + m[10] * z + m[14],
        m[3] * x + m[7] * y + m[11] * z + m[15]
      );
    }
    deltaTransformVector(v) {
      const m = this.rawData;
      const x = v ? v.x : 0, y = v ? v.y : 0, z = v ? v.z : 0;
      return new AS3Vector3D(
        m[0] * x + m[4] * y + m[8] * z,
        m[1] * x + m[5] * y + m[9] * z,
        m[2] * x + m[6] * y + m[10] * z,
        0
      );
    }
  }

  class AS3Point {
    constructor(x, y) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
    }
    get length() { return Math.hypot(this.x, this.y); }
    clone() { return new AS3Point(this.x, this.y); }
    offset(dx, dy) { this.x += Number(dx) || 0; this.y += Number(dy) || 0; }
    add(v) { return new AS3Point(this.x + (v ? v.x : 0), this.y + (v ? v.y : 0)); }
    subtract(v) { return new AS3Point(this.x - (v ? v.x : 0), this.y - (v ? v.y : 0)); }
    normalize(thickness) {
      const len = this.length;
      if (len > 0) {
        const s = (thickness === undefined ? 1 : Number(thickness)) / len;
        this.x *= s;
        this.y *= s;
      }
    }
    equals(o) { return Boolean(o && o.x === this.x && o.y === this.y); }
    toString() { return `(x=${this.x}, y=${this.y})`; }
  }
  AS3Point.distance = (p1, p2) => Math.hypot((p1.x || 0) - (p2.x || 0), (p1.y || 0) - (p2.y || 0));
  AS3Point.polar = (len, angle) => new AS3Point(len * Math.cos(angle), len * Math.sin(angle));
  AS3Point.interpolate = (p1, p2, f) => new AS3Point(p2.x + (p1.x - p2.x) * f, p2.y + (p1.y - p2.y) * f);

  class AS3Rectangle {
    constructor(x, y, width, height) {
      this.x = Number(x) || 0;
      this.y = Number(y) || 0;
      this.width = Number(width) || 0;
      this.height = Number(height) || 0;
    }
    get left() { return this.x; }
    set left(v) { this.width += this.x - v; this.x = v; }
    get right() { return this.x + this.width; }
    set right(v) { this.width = v - this.x; }
    get top() { return this.y; }
    set top(v) { this.height += this.y - v; this.y = v; }
    get bottom() { return this.y + this.height; }
    set bottom(v) { this.height = v - this.y; }
    contains(px, py) {
      return px >= this.x && px < this.x + this.width && py >= this.y && py < this.y + this.height;
    }
    intersects(r) {
      if (!r) return false;
      return !(r.x >= this.x + this.width || r.x + r.width <= this.x || r.y >= this.y + this.height || r.y + r.height <= this.y);
    }
    clone() { return new AS3Rectangle(this.x, this.y, this.width, this.height); }
    isEmpty() { return this.width <= 0 || this.height <= 0; }
    toString() { return `(x=${this.x}, y=${this.y}, w=${this.width}, h=${this.height})`; }
  }

  class AS3ColorTransform {
    constructor(rm, gm, bm, am, ro, go, bo, ao) {
      this.redMultiplier = rm === undefined ? 1 : Number(rm);
      this.greenMultiplier = gm === undefined ? 1 : Number(gm);
      this.blueMultiplier = bm === undefined ? 1 : Number(bm);
      this.alphaMultiplier = am === undefined ? 1 : Number(am);
      this.redOffset = Number(ro) || 0;
      this.greenOffset = Number(go) || 0;
      this.blueOffset = Number(bo) || 0;
      this.alphaOffset = Number(ao) || 0;
    }
    get color() {
      return ((clampNum(this.redOffset, 0, 255) & 0xff) << 16) |
        ((clampNum(this.greenOffset, 0, 255) & 0xff) << 8) |
        (clampNum(this.blueOffset, 0, 255) & 0xff);
    }
    set color(rgb) {
      const c = Number(rgb) || 0;
      this.redMultiplier = 0;
      this.greenMultiplier = 0;
      this.blueMultiplier = 0;
      this.redOffset = (c >> 16) & 0xff;
      this.greenOffset = (c >> 8) & 0xff;
      this.blueOffset = c & 0xff;
    }
  }

  class AS3Matrix {
    constructor(a, b, c, d, tx, ty) {
      this.a = a === undefined ? 1 : Number(a);
      this.b = Number(b) || 0;
      this.c = Number(c) || 0;
      this.d = d === undefined ? 1 : Number(d);
      this.tx = Number(tx) || 0;
      this.ty = Number(ty) || 0;
    }
    identity() { this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.tx = 0; this.ty = 0; }
    translate(dx, dy) { this.tx += dx; this.ty += dy; }
    scale(sx, sy) { this.a *= sx; this.b *= sy; this.c *= sx; this.d *= sy; this.tx *= sx; this.ty *= sy; }
    rotate(angle) {
      const cos = Math.cos(angle), sin = Math.sin(angle);
      const a = this.a, b = this.b, c = this.c, d = this.d, tx = this.tx, ty = this.ty;
      this.a = a * cos - b * sin;
      this.b = a * sin + b * cos;
      this.c = c * cos - d * sin;
      this.d = c * sin + d * cos;
      this.tx = tx * cos - ty * sin;
      this.ty = tx * sin + ty * cos;
    }
    concat(m) {
      if (!m) return;
      const a = this.a, b = this.b, c = this.c, d = this.d, tx = this.tx, ty = this.ty;
      this.a = a * m.a + b * m.c;
      this.b = a * m.b + b * m.d;
      this.c = c * m.a + d * m.c;
      this.d = c * m.b + d * m.d;
      this.tx = tx * m.a + ty * m.c + m.tx;
      this.ty = tx * m.b + ty * m.d + m.ty;
    }
    invert() {
      const det = this.a * this.d - this.b * this.c;
      if (Math.abs(det) < 1e-12) { this.identity(); return; }
      const inv = 1 / det;
      const a = this.a, b = this.b, c = this.c, d = this.d, tx = this.tx, ty = this.ty;
      this.a = d * inv;
      this.b = -b * inv;
      this.c = -c * inv;
      this.d = a * inv;
      this.tx = (c * ty - d * tx) * inv;
      this.ty = (b * tx - a * ty) * inv;
    }
    transformPoint(pt) {
      const px = pt ? Number(pt.x) || 0 : 0;
      const py = pt ? Number(pt.y) || 0 : 0;
      return new AS3Point(this.a * px + this.c * py + this.tx, this.b * px + this.d * py + this.ty);
    }
    deltaTransformPoint(pt) {
      const px = pt ? Number(pt.x) || 0 : 0;
      const py = pt ? Number(pt.y) || 0 : 0;
      return new AS3Point(this.a * px + this.c * py, this.b * px + this.d * py);
    }
    createBox(scaleX, scaleY, rotation, tx, ty) {
      const rad = Number(rotation) || 0;
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const sx = scaleX === undefined ? 1 : Number(scaleX);
      const sy = scaleY === undefined ? 1 : Number(scaleY);
      this.a = cos * sx;
      this.b = sin * sx;
      this.c = -sin * sy;
      this.d = cos * sy;
      this.tx = Number(tx) || 0;
      this.ty = Number(ty) || 0;
    }
    setTo(a, b, c, d, tx, ty) {
      this.a = Number(a) || 0;
      this.b = Number(b) || 0;
      this.c = Number(c) || 0;
      this.d = Number(d) || 0;
      this.tx = Number(tx) || 0;
      this.ty = Number(ty) || 0;
    }
    copyFrom(m) {
      if (!m) return;
      this.a = m.a; this.b = m.b; this.c = m.c; this.d = m.d; this.tx = m.tx; this.ty = m.ty;
    }
    clone() { return new AS3Matrix(this.a, this.b, this.c, this.d, this.tx, this.ty); }
  }

  class AS3BlurFilter {
    constructor(blurX, blurY, quality) {
      this.t = 'bl';
      this.blurX = blurX === undefined ? 4 : Number(blurX);
      this.blurY = blurY === undefined ? 4 : Number(blurY);
      this.quality = quality === undefined ? 1 : Number(quality);
    }
    clone() { return new AS3BlurFilter(this.blurX, this.blurY, this.quality); }
  }

  class AS3GlowFilter {
    constructor(color, alpha, blurX, blurY, strength, quality, inner, knockout) {
      this.t = 'gl';
      this.color = color === undefined ? 0xff0000 : Number(color);
      this.alpha = alpha === undefined ? 1 : Number(alpha);
      this.blurX = blurX === undefined ? 6 : Number(blurX);
      this.blurY = blurY === undefined ? 6 : Number(blurY);
      this.strength = strength === undefined ? 2 : Number(strength);
      this.quality = quality === undefined ? 1 : Number(quality);
      this.inner = Boolean(inner);
      this.knockout = Boolean(knockout);
    }
    clone() {
      return new AS3GlowFilter(this.color, this.alpha, this.blurX, this.blurY, this.strength, this.quality, this.inner, this.knockout);
    }
  }

  class AS3DropShadowFilter {
    constructor(distance, angle, color, alpha, blurX, blurY, strength, quality, inner, knockout, hideObject) {
      this.t = 'ds';
      this.distance = distance === undefined ? 4 : Number(distance);
      this.angle = angle === undefined ? 45 : Number(angle);
      this.color = color === undefined ? 0x000000 : Number(color);
      this.alpha = alpha === undefined ? 1 : Number(alpha);
      this.blurX = blurX === undefined ? 4 : Number(blurX);
      this.blurY = blurY === undefined ? 4 : Number(blurY);
      this.strength = strength === undefined ? 1 : Number(strength);
      this.quality = quality === undefined ? 1 : Number(quality);
      this.inner = Boolean(inner);
      this.knockout = Boolean(knockout);
      this.hideObject = Boolean(hideObject);
    }
    clone() {
      return new AS3DropShadowFilter(
        this.distance, this.angle, this.color, this.alpha, this.blurX, this.blurY,
        this.strength, this.quality, this.inner, this.knockout, this.hideObject
      );
    }
  }

  class AS3ColorMatrixFilter {
    constructor(matrix) {
      this.t = 'cm';
      this.matrix = Array.isArray(matrix) && matrix.length >= 20
        ? matrix.slice(0, 20)
        : [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];
    }
    clone() { return new AS3ColorMatrixFilter(this.matrix); }
  }

  class AS3ConvolutionFilter {
    constructor(matrixX, matrixY, matrix, divisor, bias, preserveAlpha, clamp, color, alpha) {
      this.t = 'cv';
      this.matrixX = this.mx = Math.max(1, Number(matrixX) || 3);
      this.matrixY = this.my = Math.max(1, Number(matrixY) || 3);
      this.matrix = this.m = Array.isArray(matrix) ? matrix.slice() : [0, 0, 0, 0, 1, 0, 0, 0, 0];
      this.divisor = this.dv = divisor === undefined ? 1 : Number(divisor);
      this.bias = this.bi = bias === undefined ? 0 : Number(bias);
      this.preserveAlpha = this.pa = preserveAlpha === undefined ? true : Boolean(preserveAlpha);
      this.clamp = clamp === undefined ? true : Boolean(clamp);
      this.color = color === undefined ? 0 : Number(color);
      this.alpha = alpha === undefined ? 0 : Number(alpha);
    }
    clone() {
      return new AS3ConvolutionFilter(
        this.matrixX, this.matrixY, this.matrix, this.divisor, this.bias,
        this.preserveAlpha, this.clamp, this.color, this.alpha
      );
    }
  }

  class AS3DisplacementMapFilter {
    constructor(mapBitmap, mapPoint, componentX, componentY, scaleX, scaleY, mode, color, alpha) {
      this.t = 'dm';
      this.mapBitmap = mapBitmap || null;
      this.mapPoint = mapPoint || null;
      this.componentX = this.cx = componentX === undefined ? 1 : componentX;
      this.componentY = this.cy = componentY === undefined ? 2 : componentY;
      this.scaleX = this.sx = scaleX === undefined ? 0 : Number(scaleX);
      this.scaleY = this.sy = scaleY === undefined ? 0 : Number(scaleY);
      this.mode = mode || 'wrap';
      this.color = color === undefined ? 0 : Number(color);
      this.alpha = alpha === undefined ? 0 : Number(alpha);
    }
    clone() {
      return new AS3DisplacementMapFilter(
        this.mapBitmap, this.mapPoint, this.componentX, this.componentY,
        this.scaleX, this.scaleY, this.mode, this.color, this.alpha
      );
    }
  }

  class AS3BevelFilter {
    constructor(distance, angle, highlightColor, highlightAlpha, shadowColor, shadowAlpha, blurX, blurY, strength, quality, type, knockout) {
      this.t = 'bv';
      this.distance = distance === undefined ? 4 : Number(distance);
      this.angle = angle === undefined ? 45 : Number(angle);
      this.highlightColor = highlightColor === undefined ? 0xffffff : Number(highlightColor);
      this.highlightAlpha = highlightAlpha === undefined ? 1 : Number(highlightAlpha);
      this.shadowColor = shadowColor === undefined ? 0x000000 : Number(shadowColor);
      this.shadowAlpha = shadowAlpha === undefined ? 1 : Number(shadowAlpha);
      this.blurX = blurX === undefined ? 4 : Number(blurX);
      this.blurY = blurY === undefined ? 4 : Number(blurY);
      this.strength = strength === undefined ? 1 : Number(strength);
      this.quality = quality === undefined ? 1 : Number(quality);
      this.type = type || 'inner';
      this.knockout = Boolean(knockout);
    }
    clone() {
      return new AS3BevelFilter(
        this.distance, this.angle, this.highlightColor, this.highlightAlpha,
        this.shadowColor, this.shadowAlpha, this.blurX, this.blurY,
        this.strength, this.quality, this.type, this.knockout
      );
    }
  }

  class AS3SoundTransform {
    constructor(vol, panning) {
      this._volume = vol === undefined ? 1 : Number(vol);
      this._pan = panning === undefined ? 0 : clampNum(panning, -1, 1);
      this.leftToLeft = Math.min(1, 1 - this._pan);
      this.leftToRight = 0;
      this.rightToLeft = 0;
      this.rightToRight = Math.min(1, 1 + this._pan);
    }
    get volume() { return this._volume; }
    set volume(v) { this._volume = Number(v) || 0; }
    get pan() { return this._pan; }
    set pan(v) {
      this._pan = clampNum(Number(v) || 0, -1, 1);
      this.leftToLeft = Math.min(1, 1 - this._pan);
      this.rightToRight = Math.min(1, 1 + this._pan);
    }
  }

  class AS3SoundChannel extends BaseDispatcher {
    constructor(handle, soundTransform) {
      super();
      this._handle = handle;
      this._soundTransform = soundTransform || new AS3SoundTransform(1, 0);
    }
    get position() {
      if (this._handle && typeof this._handle.getPosition === 'function') {
        return this._handle.getPosition();
      }
      return 0;
    }
    get leftPeak() {
      if (this._handle && typeof this._handle.getPeaks === 'function') {
        return this._handle.getPeaks().left;
      }
      return 0;
    }
    get rightPeak() {
      if (this._handle && typeof this._handle.getPeaks === 'function') {
        return this._handle.getPeaks().right;
      }
      return 0;
    }
    get soundTransform() { return this._soundTransform; }
    set soundTransform(v) {
      this._soundTransform = v || new AS3SoundTransform(1, 0);
      if (this._handle && this._handle.setTransform) this._handle.setTransform(this._soundTransform);
    }
    stop() {
      if (this._handle && this._handle.stop) this._handle.stop();
    }
  }

  class AS3Sound extends BaseDispatcher {
    constructor(vm, soundId) {
      super();
      this._vm = vm;
      this._soundId = Number(soundId) || 0;
      this.url = null;
      this.isBuffering = false;
      this.id3 = { songName: '', artist: '', album: '', comment: '', genre: '', track: '', year: '' };
    }
    get length() {
      if (this._vm && this._vm._soundEngine && typeof this._vm._soundEngine.getSoundInfo === 'function') {
        return this._vm._soundEngine.getSoundInfo(this._soundId).lengthMs;
      }
      return 0;
    }
    get bytesTotal() {
      if (this._vm && this._vm._soundEngine && typeof this._vm._soundEngine.getSoundInfo === 'function') {
        return this._vm._soundEngine.getSoundInfo(this._soundId).bytesTotal;
      }
      return 0;
    }
    get bytesLoaded() {
      return this.bytesTotal;
    }
    play(startTime, loops, sndTransform) {
      const tr = sndTransform || new AS3SoundTransform(1, 0);
      let channel = null;
      const handle = this._vm && this._vm._soundEngine
        ? this._vm._soundEngine.playSound(this._soundId, startTime || 0, loops || 0, tr, () => {
            if (channel) channel.dispatchEvent(new AS3Event(AS3Event.SOUND_COMPLETE));
          })
        : null;
      channel = new AS3SoundChannel(handle, tr);
      return channel;
    }
    extract(target, length, startPosition) {
      if (this._vm && this._vm._soundEngine && typeof this._vm._soundEngine.extractPcm === 'function') {
        return this._vm._soundEngine.extractPcm(this._soundId, target, length, startPosition || 0);
      }
      return 0;
    }
    loadCompressedDataFromByteArray(bytes, bytesLength) {
      if (!bytes || !bytes._buf || !this._vm || !this._vm._soundEngine) return;
      const avail = Math.max(0, (bytes._len || 0) - (bytes._pos || 0));
      const len = bytesLength ? Math.min(avail, Number(bytesLength) >>> 0) : avail;
      if (len <= 0) return;
      const raw = bytes._buf.subarray(bytes._pos, bytes._pos + len);
      bytes._pos += len;
      // Prefix 0 SeekSamples so AVM2SoundEngine MP3 pipeline treats it uniformly
      const withHdr = new Uint8Array(2 + len);
      withHdr.set(raw, 2);
      const b64 = NS.bytesToBase64 ? NS.bytesToBase64(withHdr) : '';
      this._soundId = this._vm._soundEngine.registerDynamicSound({
        id: 0,
        fmt: 2,
        rate: 44100,
        s16: 1,
        st: 1,
        sc: 0,
        seek: 0,
        b64,
      });
    }
    loadPCMFromByteArray(bytes, samples, format, stereo, sampleRate) {
      if (!bytes || !bytes._buf || !this._vm || !this._vm._soundEngine) return;
      const count = Math.max(0, Math.min(44100 * 30, Math.floor(Number(samples) || 0)));
      const isFloat = String(format || 'float').toLowerCase() !== 'short';
      const isStereo = stereo === undefined ? true : Boolean(stereo);
      const rate = Math.max(5512, Math.min(96000, Number(sampleRate) || 44100));
      const chCount = isStereo ? 2 : 1;
      const chs = isStereo ? [new Float32Array(count), new Float32Array(count)] : [new Float32Array(count)];
      let readSamples = 0;
      for (let i = 0; i < count; i++) {
        if (bytes.bytesAvailable < (isFloat ? 4 : 2) * chCount) break;
        for (let c = 0; c < chCount; c++) {
          chs[c][i] = isFloat ? bytes.readFloat() : (bytes.readShort() / 32768);
        }
        readSamples++;
      }
      const trimmed = chs.map((arr) => arr.subarray(0, readSamples));
      this._soundId = this._vm._soundEngine.registerDynamicSound(
        { id: 0, fmt: 3, rate, s16: 1, st: isStereo ? 1 : 0, sc: readSamples, b64: '' },
        { sampleRate: rate, channels: trimmed }
      );
    }
    close() {}
  }

  class AS3Timer extends BaseDispatcher {
    constructor(vm, delay, repeatCount) {
      super();
      this._vm = vm;
      this.delay = Math.max(1, Number(delay) || 1000);
      this.repeatCount = Math.max(0, Number(repeatCount) || 0);
      this.currentCount = 0;
      this.running = false;
      this._accMs = 0;
      if (vm && vm._timers) vm._timers.add(this);
    }
    start() { this.running = true; }
    stop() { this.running = false; }
    reset() { this.running = false; this.currentCount = 0; this._accMs = 0; }
    _step(dtMs) {
      if (!this.running) return;
      this._accMs += dtMs;
      let safety = 0;
      while (this.running && this._accMs >= this.delay && safety < 8) {
        this._accMs -= this.delay;
        this.currentCount++;
        safety++;
        this.dispatchEvent(new AS3TimerEvent(AS3TimerEvent.TIMER));
        if (this.repeatCount > 0 && this.currentCount >= this.repeatCount) {
          this.running = false;
          this.dispatchEvent(new AS3TimerEvent(AS3TimerEvent.TIMER_COMPLETE));
          break;
        }
      }
    }
  }

  class AS3TextFormat {
    constructor(font, size, color, bold, italic, underline, url, target, align) {
      this.font = font || 'system-ui, sans-serif';
      this.size = size !== undefined ? Number(size) : 14;
      this.color = color !== undefined ? Number(color) : 0xffffff;
      this.bold = Boolean(bold);
      this.italic = Boolean(italic);
      this.underline = Boolean(underline);
      this.align = align || 'left';
    }
  }

  // Pure W3C SVG Drawing API (`flash.display.Graphics`)
  class AS3Graphics {
    constructor(owner) {
      this._owner = owner;
      this._cmds = [];
      this._fill = null;
      this._fillAlpha = 1;
      this._stroke = null;
      this._strokeWidth = 0;
      this._strokeAlpha = 1;
      this._curPath = '';
      this._curFillRule = 'evenodd';
      this._curX = 0;
      this._curY = 0;
      this._dirty = false;
      this._bbox = { x: 0, y: 0, w: 0, h: 0 };
    }

    _expandBounds(x, y, r) {
      const pad = Number(r) || 0;
      if (this._cmds.length === 0 && !this._curPath) {
        this._bbox = { x: x - pad, y: y - pad, w: pad * 2, h: pad * 2 };
      } else {
        const minX = Math.min(this._bbox.x, x - pad);
        const minY = Math.min(this._bbox.y, y - pad);
        const maxX = Math.max(this._bbox.x + this._bbox.w, x + pad);
        const maxY = Math.max(this._bbox.y + this._bbox.h, y + pad);
        this._bbox = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
      }
    }

    _markDirty() {
      this._dirty = true;
      if (this._owner && typeof this._owner._markSubtreeDirty === 'function') {
        this._owner._markSubtreeDirty();
      }
    }

    _flushPath() {
      if (!this._curPath) return;
      this._cmds.push({
        kind: 'path',
        d: this._curPath,
        fillRule: this._curFillRule || 'evenodd',
        fill: this._fill,
        fillAlpha: this._fillAlpha,
        stroke: this._stroke,
        strokeWidth: this._strokeWidth,
        strokeAlpha: this._strokeAlpha,
      });
      this._curPath = '';
      this._curFillRule = 'evenodd';
      this._markDirty();
    }

    clear() {
      this._cmds = [];
      this._curPath = '';
      this._fill = null;
      this._stroke = null;
      this._strokeWidth = 0;
      this._bbox = { x: 0, y: 0, w: 0, h: 0 };
      this._markDirty();
    }

    lineStyle(thickness, color, alpha) {
      this._flushPath();
      if (thickness === undefined || thickness === null || Number.isNaN(Number(thickness))) {
        this._stroke = null;
        this._strokeWidth = 0;
      } else {
        this._strokeWidth = Math.max(0.5, Number(thickness) || 1);
        this._stroke = hexFromRgbInt(color === undefined ? 0 : color);
        this._strokeAlpha = alpha === undefined ? 1 : clampNum(alpha, 0, 1);
      }
    }

    beginFill(color, alpha) {
      this._flushPath();
      this._fill = hexFromRgbInt(color === undefined ? 0 : color);
      this._fillAlpha = alpha === undefined ? 1 : clampNum(alpha, 0, 1);
    }

    endFill() {
      this._flushPath();
      this._fill = null;
      this._fillAlpha = 1;
    }

    moveTo(x, y) {
      const nx = Number(x) || 0;
      const ny = Number(y) || 0;
      this._curX = nx;
      this._curY = ny;
      this._curPath += `M${fmtN(nx)} ${fmtN(ny)} `;
      this._expandBounds(nx, ny, this._strokeWidth);
      this._markDirty();
    }

    lineTo(x, y) {
      const nx = Number(x) || 0;
      const ny = Number(y) || 0;
      if (!this._curPath) this._curPath = `M${fmtN(this._curX)} ${fmtN(this._curY)} `;
      this._curPath += `L${fmtN(nx)} ${fmtN(ny)} `;
      this._curX = nx;
      this._curY = ny;
      this._expandBounds(nx, ny, this._strokeWidth);
      this._markDirty();
    }

    curveTo(cx, cy, ax, ay) {
      const ncx = Number(cx) || 0;
      const ncy = Number(cy) || 0;
      const nax = Number(ax) || 0;
      const nay = Number(ay) || 0;
      if (!this._curPath) this._curPath = `M${fmtN(this._curX)} ${fmtN(this._curY)} `;
      this._curPath += `Q${fmtN(ncx)} ${fmtN(ncy)} ${fmtN(nax)} ${fmtN(nay)} `;
      this._curX = nax;
      this._curY = nay;
      this._expandBounds(ncx, ncy, this._strokeWidth);
      this._expandBounds(nax, nay, this._strokeWidth);
      this._markDirty();
    }

    drawRect(x, y, w, h) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nw = Number(w) || 0, nh = Number(h) || 0;
      this._cmds.push({
        kind: 'rect',
        x: nx, y: ny, w: nw, h: nh, rx: 0,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, 0);
      this._expandBounds(nx + nw, ny + nh, 0);
      this._markDirty();
    }

    drawRoundRect(x, y, w, h, ew) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nw = Number(w) || 0, nh = Number(h) || 0;
      this._cmds.push({
        kind: 'rect',
        x: nx, y: ny, w: nw, h: nh, rx: (Number(ew) || 0) / 2,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, 0);
      this._expandBounds(nx + nw, ny + nh, 0);
      this._markDirty();
    }

    drawCircle(x, y, r) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nr = Math.max(0, Number(r) || 0);
      this._cmds.push({
        kind: 'circle',
        cx: nx, cy: ny, r: nr,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, nr);
      this._markDirty();
    }

    drawEllipse(x, y, w, h) {
      this._flushPath();
      const nx = Number(x) || 0, ny = Number(y) || 0, nw = Math.max(0, Number(w) || 0), nh = Math.max(0, Number(h) || 0);
      this._cmds.push({
        kind: 'ellipse',
        cx: nx + nw / 2, cy: ny + nh / 2, rx: nw / 2, ry: nh / 2,
        fill: this._fill, fillAlpha: this._fillAlpha,
        stroke: this._stroke, strokeWidth: this._strokeWidth, strokeAlpha: this._strokeAlpha,
      });
      this._expandBounds(nx, ny, 0);
      this._expandBounds(nx + nw, ny + nh, 0);
      this._markDirty();
    }

    beginGradientFill(type, colors, alphas, ratios, matrix) {
      this._flushPath();
      const colArr = Array.isArray(colors) ? colors : (colors && Array.isArray(colors._items) ? colors._items : []);
      const alpArr = Array.isArray(alphas) ? alphas : (alphas && Array.isArray(alphas._items) ? alphas._items : []);
      const c0 = colArr.length > 0 ? colArr[0] : 0;
      const a0 = alpArr.length > 0 ? alpArr[0] : 1;
      this._fill = hexFromRgbInt(c0);
      this._fillAlpha = clampNum(a0, 0, 1);
    }

    cubicCurveTo(c1x, c1y, c2x, c2y, ax, ay) {
      const x1 = Number(c1x) || 0, y1 = Number(c1y) || 0;
      const x2 = Number(c2x) || 0, y2 = Number(c2y) || 0;
      const x3 = Number(ax) || 0, y3 = Number(ay) || 0;
      if (!this._curPath) this._curPath = `M${fmtN(this._curX)} ${fmtN(this._curY)} `;
      this._curPath += `C${fmtN(x1)} ${fmtN(y1)} ${fmtN(x2)} ${fmtN(y2)} ${fmtN(x3)} ${fmtN(y3)} `;
      this._curX = x3;
      this._curY = y3;
      this._expandBounds(x1, y1, this._strokeWidth);
      this._expandBounds(x2, y2, this._strokeWidth);
      this._expandBounds(x3, y3, this._strokeWidth);
      this._markDirty();
    }

    drawPath(commands, data, winding) {
      const cmds = Array.isArray(commands) ? commands : (commands && Array.isArray(commands._items) ? commands._items : null);
      const pts = Array.isArray(data) ? data : (data && Array.isArray(data._items) ? data._items : null);
      if (!cmds || !pts) return;
      const nextRule = String(winding || 'evenOdd').toLowerCase() === 'nonzero' ? 'nonzero' : 'evenodd';
      if (this._curPath && this._curFillRule !== nextRule) this._flushPath();
      this._curFillRule = nextRule;
      let di = 0;
      for (let i = 0; i < cmds.length; i++) {
        const cmd = cmds[i] | 0;
        if (cmd === 0) continue; // NO_OP
        if (cmd === 1) { // MOVE_TO
          if (di + 1 < pts.length) this.moveTo(pts[di], pts[di + 1]);
          di += 2;
        } else if (cmd === 2) { // LINE_TO
          if (di + 1 < pts.length) this.lineTo(pts[di], pts[di + 1]);
          di += 2;
        } else if (cmd === 3) { // CURVE_TO
          if (di + 3 < pts.length) this.curveTo(pts[di], pts[di + 1], pts[di + 2], pts[di + 3]);
          di += 4;
        } else if (cmd === 4) { // WIDE_MOVE_TO (skip 2 dummy coords, then moveTo)
          if (di + 3 < pts.length) this.moveTo(pts[di + 2], pts[di + 3]);
          di += 4;
        } else if (cmd === 5) { // WIDE_LINE_TO (skip 2 dummy coords, then lineTo)
          if (di + 3 < pts.length) this.lineTo(pts[di + 2], pts[di + 3]);
          di += 4;
        } else if (cmd === 6) { // CUBIC_CURVE_TO
          if (di + 5 < pts.length) this.cubicCurveTo(pts[di], pts[di + 1], pts[di + 2], pts[di + 3], pts[di + 4], pts[di + 5]);
          di += 6;
        }
      }
    }

    drawTriangles(vertices, indices, uvtData, culling) {
      const verts = Array.isArray(vertices) ? vertices : (vertices && Array.isArray(vertices._items) ? vertices._items : null);
      if (!verts || verts.length < 6) return;
      const idxArr = Array.isArray(indices) ? indices : (indices && Array.isArray(indices._items) ? indices._items : null);
      const cull = String(culling || 'none').toLowerCase();
      const triCount = idxArr ? Math.floor(idxArr.length / 3) : Math.floor(verts.length / 6);
      let d = '';
      for (let t = 0; t < triCount; t++) {
        const i0 = idxArr ? (idxArr[t * 3] | 0) : (t * 3);
        const i1 = idxArr ? (idxArr[t * 3 + 1] | 0) : (t * 3 + 1);
        const i2 = idxArr ? (idxArr[t * 3 + 2] | 0) : (t * 3 + 2);
        const x0 = Number(verts[i0 * 2]) || 0, y0 = Number(verts[i0 * 2 + 1]) || 0;
        const x1 = Number(verts[i1 * 2]) || 0, y1 = Number(verts[i1 * 2 + 1]) || 0;
        const x2 = Number(verts[i2 * 2]) || 0, y2 = Number(verts[i2 * 2 + 1]) || 0;
        if (cull !== 'none') {
          const cross = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
          if (cull === 'positive' && cross > 0) continue;
          if (cull === 'negative' && cross < 0) continue;
        }
        d += `M${fmtN(x0)} ${fmtN(y0)} L${fmtN(x1)} ${fmtN(y1)} L${fmtN(x2)} ${fmtN(y2)} Z `;
        this._expandBounds(x0, y0, this._strokeWidth);
        this._expandBounds(x1, y1, this._strokeWidth);
        this._expandBounds(x2, y2, this._strokeWidth);
      }
      if (d) {
        this._flushPath();
        this._cmds.push({
          kind: 'path',
          d,
          fillRule: 'nonzero',
          fill: this._fill,
          fillAlpha: this._fillAlpha,
          stroke: this._stroke,
          strokeWidth: this._strokeWidth,
          strokeAlpha: this._strokeAlpha,
        });
        this._markDirty();
      }
    }

    drawGraphicsData(graphicsData) {
      const list = Array.isArray(graphicsData) ? graphicsData : (graphicsData && Array.isArray(graphicsData._items) ? graphicsData._items : null);
      if (!list) return;
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (!item) continue;
        if (item instanceof AS3GraphicsSolidFill) {
          this.beginFill(item.color, item.alpha);
        } else if (item instanceof AS3GraphicsGradientFill) {
          this.beginGradientFill(item.type, item.colors, item.alphas, item.ratios, item.matrix);
        } else if (item instanceof AS3GraphicsEndFill) {
          this.endFill();
        } else if (item instanceof AS3GraphicsStroke) {
          if (item.fill instanceof AS3GraphicsSolidFill) {
            this.lineStyle(item.thickness, item.fill.color, item.fill.alpha);
          } else {
            this.lineStyle(item.thickness, 0, 1);
          }
        } else if (item instanceof AS3GraphicsPath) {
          this.drawPath(item.commands, item.data, item.winding);
        } else if (item instanceof AS3GraphicsTrianglePath) {
          this.drawTriangles(item.vertices, item.indices, item.uvtData, item.culling);
        }
      }
      this._flushPath();
    }

    copyFrom(src) {
      if (!src || !(src instanceof AS3Graphics)) return;
      src._flushPath();
      this._cmds = src._cmds.map((c) => Object.assign({}, c));
      this._curPath = '';
      this._curFillRule = 'evenodd';
      this._bbox = Object.assign({}, src._bbox);
      this._markDirty();
    }

    syncToSvg(doc, gEl) {
      if (!this._dirty || !doc || !gEl) return;
      this._flushPath();
      this._dirty = false;
      while (gEl.firstChild) gEl.removeChild(gEl.firstChild);
      for (let i = 0; i < this._cmds.length; i++) {
        const c = this._cmds[i];
        let el = null;
        if (c.kind === 'path') {
          el = doc.createElementNS(SVG_NS, 'path');
          el.setAttribute('d', c.d.trim());
          if (c.fillRule && c.fillRule !== 'nonzero') el.setAttribute('fill-rule', c.fillRule);
          else if (c.fillRule === 'nonzero') el.setAttribute('fill-rule', 'nonzero');
          el.setAttribute('stroke-linecap', 'round');
          el.setAttribute('stroke-linejoin', 'round');
        } else if (c.kind === 'rect') {
          el = doc.createElementNS(SVG_NS, 'rect');
          el.setAttribute('x', fmtN(c.x));
          el.setAttribute('y', fmtN(c.y));
          el.setAttribute('width', fmtN(Math.max(0, c.w)));
          el.setAttribute('height', fmtN(Math.max(0, c.h)));
          if (c.rx > 0) el.setAttribute('rx', fmtN(c.rx));
        } else if (c.kind === 'circle') {
          el = doc.createElementNS(SVG_NS, 'circle');
          el.setAttribute('cx', fmtN(c.cx));
          el.setAttribute('cy', fmtN(c.cy));
          el.setAttribute('r', fmtN(c.r));
        } else if (c.kind === 'ellipse') {
          el = doc.createElementNS(SVG_NS, 'ellipse');
          el.setAttribute('cx', fmtN(c.cx));
          el.setAttribute('cy', fmtN(c.cy));
          el.setAttribute('rx', fmtN(c.rx));
          el.setAttribute('ry', fmtN(c.ry));
        }
        if (!el) continue;
        el.setAttribute('fill', c.fill || 'none');
        if (c.fill && c.fillAlpha < 0.999) el.setAttribute('fill-opacity', fmtN(c.fillAlpha));
        if (c.stroke && c.strokeWidth > 0) {
          el.setAttribute('stroke', c.stroke);
          el.setAttribute('stroke-width', fmtN(c.strokeWidth));
          if (c.strokeAlpha < 0.999) el.setAttribute('stroke-opacity', fmtN(c.strokeAlpha));
        } else {
          el.setAttribute('stroke', 'none');
        }
        gEl.appendChild(el);
      }
    }
  }

  const AS3GraphicsPathCommand = Object.freeze({
    NO_OP: 0,
    MOVE_TO: 1,
    LINE_TO: 2,
    CURVE_TO: 3,
    WIDE_MOVE_TO: 4,
    WIDE_LINE_TO: 5,
    CUBIC_CURVE_TO: 6,
  });

  const AS3GraphicsPathWinding = Object.freeze({
    EVEN_ODD: 'evenOdd',
    NON_ZERO: 'nonZero',
  });

  const AS3TriangleCulling = Object.freeze({
    NONE: 'none',
    POSITIVE: 'positive',
    NEGATIVE: 'negative',
  });

  class AS3GraphicsPath {
    constructor(commands, data, winding) {
      this.commands = commands || [];
      this.data = data || [];
      this.winding = winding || 'evenOdd';
    }
    _pushCmd(cmd, coords) {
      const cArr = Array.isArray(this.commands) ? this.commands : (this.commands && this.commands._items ? this.commands._items : (this.commands = []));
      const dArr = Array.isArray(this.data) ? this.data : (this.data && this.data._items ? this.data._items : (this.data = []));
      cArr.push(cmd);
      for (let i = 0; i < coords.length; i++) dArr.push(Number(coords[i]) || 0);
    }
    moveTo(x, y) { this._pushCmd(1, [x, y]); }
    lineTo(x, y) { this._pushCmd(2, [x, y]); }
    curveTo(cx, cy, ax, ay) { this._pushCmd(3, [cx, cy, ax, ay]); }
    wideMoveTo(x, y) { this._pushCmd(4, [0, 0, x, y]); }
    wideLineTo(x, y) { this._pushCmd(5, [0, 0, x, y]); }
    cubicCurveTo(c1x, c1y, c2x, c2y, ax, ay) { this._pushCmd(6, [c1x, c1y, c2x, c2y, ax, ay]); }
  }

  class AS3GraphicsSolidFill {
    constructor(color, alpha) {
      this.color = color === undefined ? 0 : (Number(color) >>> 0);
      this.alpha = alpha === undefined ? 1 : clampNum(alpha, 0, 1);
    }
  }

  class AS3GraphicsGradientFill {
    constructor(type, colors, alphas, ratios, matrix, spreadMethod, interpolationMethod, focalPointRatio) {
      this.type = type || 'linear';
      this.colors = colors || [];
      this.alphas = alphas || [];
      this.ratios = ratios || [];
      this.matrix = matrix || null;
      this.spreadMethod = spreadMethod || 'pad';
      this.interpolationMethod = interpolationMethod || 'rgb';
      this.focalPointRatio = Number(focalPointRatio) || 0;
    }
  }

  class AS3GraphicsStroke {
    constructor(thickness, pixelHinting, scaleMode, caps, joints, miterLimit, fill) {
      this.thickness = thickness === undefined ? NaN : Number(thickness);
      this.pixelHinting = Boolean(pixelHinting);
      this.scaleMode = scaleMode || 'normal';
      this.caps = caps || 'none';
      this.joints = joints || 'round';
      this.miterLimit = miterLimit === undefined ? 3 : Number(miterLimit);
      this.fill = fill || null;
    }
  }

  class AS3GraphicsEndFill {}

  class AS3GraphicsTrianglePath {
    constructor(vertices, indices, uvtData, culling) {
      this.vertices = vertices || [];
      this.indices = indices || null;
      this.uvtData = uvtData || null;
      this.culling = culling || 'none';
    }
  }

  Object.assign(NS, {
    AS3Event,
    AS3MouseEvent,
    AS3KeyboardEvent,
    AS3TimerEvent,
    AS3FocusEvent,
    AS3ProgressEvent,
    AS3TextEvent,
    AS3ErrorEvent,
    AS3IOErrorEvent,
    AS3SecurityErrorEvent,
    AS3Vector3D,
    AS3Matrix3D,
    AS3Point,
    AS3Rectangle,
    AS3ColorTransform,
    AS3Matrix,
    AS3BlurFilter,
    AS3GlowFilter,
    AS3DropShadowFilter,
    AS3ColorMatrixFilter,
    AS3ConvolutionFilter,
    AS3DisplacementMapFilter,
    AS3BevelFilter,
    AS3SoundTransform,
    AS3SoundChannel,
    AS3Sound,
    AS3Timer,
    AS3TextFormat,
    AS3Graphics,
    AS3GraphicsPathCommand,
    AS3GraphicsPathWinding,
    AS3TriangleCulling,
    AS3GraphicsPath,
    AS3GraphicsSolidFill,
    AS3GraphicsGradientFill,
    AS3GraphicsStroke,
    AS3GraphicsEndFill,
    AS3GraphicsTrianglePath,
  });
  global.__AST_AVM2__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = NS;
})(typeof window !== "undefined" ? window : globalThis);
