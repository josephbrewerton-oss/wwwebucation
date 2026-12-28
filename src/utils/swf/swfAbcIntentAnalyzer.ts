/**
 * src/utils/swf/swfAbcIntentAnalyzer.ts
 *
 * General-purpose Static AS3 (DoABC / AVM2) Intent Analyzer & Pure-Native Lifter.
 *
 * Parses ABC v46.16 constant pools, traits, and method bodies from DoABC / DoABC2 tags
 * to detect clean, self-contained AS3 interactive patterns:
 *   - Timeline control: stop(), play(), nextFrame(), prevFrame(), gotoAndStop(), gotoAndPlay()
 *   - Frame scripts registered via addFrameScript(frameIdx0, fn, ...)
 *   - Declarative click listeners: instance.addEventListener(MouseEvent.CLICK / "click", handler)
 *   - Benign UI property flags: buttonMode, useHandCursor, mouseEnabled
 *   - Simple counter/state variable updates & read-only DynamicText (.text) updates
 *
 * Strictly enforces the Honest Bailout Invariant:
 *   If ANY ABC block contains imperative/dynamic APIs (EnterFrame, KeyboardEvent, Timer,
 *   Graphics, addChild/removeChild, Sound, SharedObject, BitmapData, ColorTransform,
 *   URLRequest/Loader, loops/branches, exceptions, obfuscated names, or unrecognized opcodes),
 *   returns { canLiftPureNative: false, reason } so swfIntentLifter honestly retains AVM2.
 */

import { sanitizeAstIdent, sanitizeAstVarIdent } from "./swfBinaryReader";
import type { SwfParsedStageContext } from "./swfTypes";

export interface SwfAbcLiftedAction {
  kind: 'stop' | 'play' | 'nextFrame' | 'prevFrame' | 'gotoFrame' | 'gotoLabel' | 'setVar' | 'setText';
  frame?: number;
  label?: string;
  play?: boolean;
  varName?: string;
  targetInst?: string;
  jsExpr?: string;
  constVal?: string | number | boolean;
}

export interface SwfAbcClickBinding {
  /** Named display instance, or '__stage__' when attached to this/root. */
  target: string;
  handlerName: string;
  actions: SwfAbcLiftedAction[];
}

export interface SwfAbcIntentResult {
  canLiftPureNative: boolean;
  reason?: string;
  entryStops: boolean;
  frameStops: number[];
  clickGestures: string[];
  scriptAst: string;
  scriptGestures: string[];
  referencedVars: Array<{ name: string; initialVal: string | number }>;
  textBindings: Array<{ instanceName: string; varName: string }>;
  liftedHandlerCount: number;
  liftedActionCount: number;
  detectedPatterns: string[];
}

interface ParsedAbcMethodBody {
  methodIdx: number;
  code: Uint8Array;
  exceptionCount: number;
}

interface ParsedAbcFile {
  ints: number[];
  uints: number[];
  doubles: number[];
  strings: string[];
  multinames: Array<{ name: string; ns: string }>;
  methodNames: string[];
  classNames: string[];
  iinitMethods: Set<number>;
  cinitMethods: Set<number>;
  sinitMethods: Set<number>;
  methodByName: Map<string, number>;
  slotDefaults: Map<string, string | number>;
  bodies: Map<number, ParsedAbcMethodBody>;
  hasObfuscatedNames: boolean;
}

type SymVal =
  | { kind: 'this' }
  | { kind: 'param'; idx: number }
  | { kind: 'const'; val: string | number | boolean | null }
  | { kind: 'classRef'; name: string }
  | { kind: 'instRef'; name: string }
  | { kind: 'methodRef'; name: string; methodIdx: number }
  | { kind: 'varExpr'; js: string; vars: string[]; isString?: boolean }
  | { kind: 'unknown' };

const FORBIDDEN_AS3_IDENTIFIERS = new Set([
  'KeyboardEvent',
  'TimerEvent',
  'Timer',
  'ENTER_FRAME',
  'enterFrame',
  'ADDED_TO_STAGE',
  'REMOVED_FROM_STAGE',
  'MOUSE_MOVE',
  'MOUSE_DOWN',
  'MOUSE_UP',
  'MOUSE_WHEEL',
  'KEY_DOWN',
  'KEY_UP',
  'Graphics',
  'graphics',
  'BitmapData',
  'Bitmap',
  'Loader',
  'URLRequest',
  'URLLoader',
  'NetStream',
  'NetConnection',
  'Sound',
  'SoundChannel',
  'SoundTransform',
  'SharedObject',
  'ExternalInterface',
  'navigateToURL',
  'ByteArray',
  'ColorTransform',
  'scrollRect',
  'startDrag',
  'stopDrag',
  'hitTestObject',
  'hitTestPoint',
  'addChild',
  'removeChild',
  'addChildAt',
  'removeChildAt',
  'swapChildren',
  'loadBytes',
  'Socket',
  'FileReference',
  'XMLSocket',
  'Stage',
  'stage',
  'MochiCrypt',
  'DoSWF',
  'SecureSWF',
  'SWFEncrypt',
]);

const BENIGN_UI_PROPS = new Set([
  'buttonMode',
  'useHandCursor',
  'mouseEnabled',
  'mouseChildren',
  'tabEnabled',
]);

const ALLOWED_SUPER_CLASSES = new Set([
  '',
  'Object',
  'MovieClip',
  'Sprite',
  'SimpleButton',
  'DisplayObjectContainer',
]);

const FORBIDDEN_VAR_NAMES = new Set([
  '__proto__',
  'prototype',
  'constructor',
  'window',
  'document',
  'globalThis',
  'eval',
  'Function',
]);

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function escapeAstStr(s: string): string {
  return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function escapeSingleJs(s: string): string {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function parseAbcFile(abcBytes: Uint8Array): ParsedAbcFile | null {
  if (!abcBytes || abcBytes.length < 16) return null;
  let pos = 0;
  const len = abcBytes.length;

  const readU8 = (): number => (pos < len ? abcBytes[pos++] : 0);
  const readU16 = (): number => {
    if (pos + 2 > len) {
      pos = len;
      return 0;
    }
    const v = abcBytes[pos] | (abcBytes[pos + 1] << 8);
    pos += 2;
    return v;
  };
  const readU30 = (): number => {
    let result = 0;
    let shift = 0;
    for (let i = 0; i < 5; i++) {
      if (pos >= len) return result >>> 0;
      const b = abcBytes[pos++];
      result |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return result >>> 0;
  };
  const readS32 = (): number => {
    let result = 0;
    let shift = 0;
    let b = 0;
    for (let i = 0; i < 5; i++) {
      if (pos >= len) return result | 0;
      b = abcBytes[pos++];
      result |= (b & 0x7f) << shift;
      shift += 7;
      if ((b & 0x80) === 0) {
        if (shift < 32 && (b & 0x40)) result |= ~0 << shift;
        break;
      }
    }
    return result | 0;
  };
  const readDouble = (): number => {
    if (pos + 8 > len) {
      pos = len;
      return 0;
    }
    const dv = new DataView(abcBytes.buffer, abcBytes.byteOffset + pos, 8);
    pos += 8;
    return dv.getFloat64(0, true);
  };
  const readUtf8 = (n: number): string => {
    const safeN = Math.min(Math.max(0, n), len - pos);
    const slice = abcBytes.subarray(pos, pos + safeN);
    pos += safeN;
    try {
      return new TextDecoder('utf-8', { fatal: false }).decode(slice);
    } catch {
      let s = '';
      for (let i = 0; i < slice.length; i++) s += String.fromCharCode(slice[i]);
      return s;
    }
  };

  try {
    const minor = readU16();
    const major = readU16();
    if (major < 46 || major > 47 || minor > 32) return null;

    const ints: number[] = [0];
    const intCount = Math.min(readU30(), 65536);
    for (let i = 1; i < intCount && pos < len; i++) ints.push(readS32());

    const uints: number[] = [0];
    const uintCount = Math.min(readU30(), 65536);
    for (let i = 1; i < uintCount && pos < len; i++) uints.push(readU30());

    const doubles: number[] = [NaN];
    const doubleCount = Math.min(readU30(), 65536);
    for (let i = 1; i < doubleCount && pos < len; i++) doubles.push(readDouble());

    const strings: string[] = [''];
    const strCount = Math.min(readU30(), 65536);
    let obfuscatedCount = 0;
    for (let i = 1; i < strCount && pos < len; i++) {
      const s = readUtf8(readU30());
      strings.push(s);
      if (s.length >= 2 && /[\x01-\x08\x0e-\x1f\u00a7]/.test(s)) obfuscatedCount++;
    }

    const nsNames: string[] = [''];
    const nsCount = Math.min(readU30(), 65536);
    for (let i = 1; i < nsCount && pos < len; i++) {
      readU8(); // kind
      nsNames.push(strings[readU30()] || '');
    }

    const nsSetCount = Math.min(readU30(), 65536);
    for (let i = 1; i < nsSetCount && pos < len; i++) {
      const cnt = Math.min(readU30(), 1024);
      for (let j = 0; j < cnt && pos < len; j++) readU30();
    }

    const multinames: Array<{ name: string; ns: string }> = [{ name: '', ns: '' }];
    const mnCount = Math.min(readU30(), 65536);
    for (let i = 1; i < mnCount && pos < len; i++) {
      const kind = readU8();
      let name = '';
      let ns = '';
      if (kind === 0x07 || kind === 0x0d) {
        ns = nsNames[readU30()] || '';
        name = strings[readU30()] || '';
      } else if (kind === 0x0f || kind === 0x10) {
        name = strings[readU30()] || '';
      } else if (kind === 0x11 || kind === 0x12) {
        name = '*';
      } else if (kind === 0x09 || kind === 0x0e) {
        name = strings[readU30()] || '';
        readU30(); // ns_set
      } else if (kind === 0x1b || kind === 0x1c) {
        readU30(); // ns_set
        name = '*';
      } else if (kind === 0x1d) {
        readU30();
        const pc = Math.min(readU30(), 32);
        for (let p = 0; p < pc && pos < len; p++) readU30();
        name = 'Vector';
      } else {
        return null;
      }
      multinames.push({ name, ns });
    }

    const methodNames: string[] = [];
    const methodCount = Math.min(readU30(), 65536);
    for (let i = 0; i < methodCount && pos < len; i++) {
      const pc = readU30();
      readU30(); // return_type
      for (let p = 0; p < pc && pos < len; p++) readU30();
      const nameIdx = readU30();
      methodNames.push(strings[nameIdx] || '');
      const fl = readU8();
      if (fl & 0x08) {
        const oc = Math.min(readU30(), 256);
        for (let o = 0; o < oc && pos < len; o++) {
          readU30();
          readU8();
        }
      }
      if (fl & 0x80) {
        for (let p = 0; p < pc && pos < len; p++) readU30();
      }
    }

    const metaCount = Math.min(readU30(), 65536);
    for (let i = 0; i < metaCount && pos < len; i++) {
      readU30();
      const ic = Math.min(readU30(), 512);
      for (let k = 0; k < ic && pos < len; k++) {
        readU30();
        readU30();
      }
    }

    const classNames: string[] = [];
    const iinitMethods = new Set<number>();
    const cinitMethods = new Set<number>();
    const sinitMethods = new Set<number>();
    const methodByName = new Map<string, number>();
    const slotDefaults = new Map<string, string | number>();

    const parseTraits = (collect: boolean) => {
      const tCount = Math.min(readU30(), 2048);
      for (let t = 0; t < tCount && pos < len; t++) {
        const nameIdx = readU30();
        const tName = multinames[nameIdx]?.name || '';
        const kb = readU8();
        const kind = kb & 0x0f;
        const attrs = (kb >> 4) & 0x0f;
        if (kind === 0 || kind === 6) {
          readU30(); // slot_id
          readU30(); // type_name
          const vindex = readU30();
          let vkind = 0;
          if (vindex !== 0) vkind = readU8();
          if (collect && tName) {
            if (vindex !== 0) {
              if (vkind === 0x03) slotDefaults.set(tName, ints[vindex] ?? 0);
              else if (vkind === 0x04) slotDefaults.set(tName, uints[vindex] ?? 0);
              else if (vkind === 0x06) slotDefaults.set(tName, Number.isFinite(doubles[vindex]) ? doubles[vindex] : 0);
              else if (vkind === 0x01) slotDefaults.set(tName, strings[vindex] ?? '');
            }
          }
        } else if (kind === 1 || kind === 2 || kind === 3) {
          readU30(); // disp_id
          const mIdx = readU30();
          if (collect && tName && kind === 1) {
            methodByName.set(tName, mIdx);
            if (!methodNames[mIdx]) methodNames[mIdx] = tName;
          }
        } else if (kind === 4 || kind === 5) {
          readU30(); // slot_id
          readU30(); // classi / method
        }
        if (attrs & 0x04) {
          const mc = Math.min(readU30(), 256);
          for (let m = 0; m < mc && pos < len; m++) readU30();
        }
      }
    };

    const classCount = Math.min(readU30(), 4096);
    for (let i = 0; i < classCount && pos < len; i++) {
      const cNameIdx = readU30();
      const sNameIdx = readU30();
      const cName = multinames[cNameIdx]?.name || '';
      const sName = multinames[sNameIdx]?.name || '';
      classNames.push(cName);
      if (!ALLOWED_SUPER_CLASSES.has(sName)) {
        // Custom inheritance hierarchy -> let AVM2 handle faithfully
        return null;
      }
      const fl = readU8();
      if (fl & 0x08) readU30(); // protectedNs
      const ifc = Math.min(readU30(), 256);
      for (let k = 0; k < ifc && pos < len; k++) readU30();
      const iinit = readU30();
      iinitMethods.add(iinit);
      parseTraits(true);
    }
    for (let i = 0; i < classCount && pos < len; i++) {
      const cinit = readU30();
      cinitMethods.add(cinit);
      parseTraits(false);
    }

    const scriptCount = Math.min(readU30(), 4096);
    for (let i = 0; i < scriptCount && pos < len; i++) {
      const sinit = readU30();
      sinitMethods.add(sinit);
      parseTraits(false);
    }

    const bodies = new Map<number, ParsedAbcMethodBody>();
    const bodyCount = Math.min(readU30(), 8192);
    for (let b = 0; b < bodyCount && pos < len; b++) {
      const methodIdx = readU30();
      readU30(); // max_stack
      readU30(); // local_count
      readU30(); // init_scope_depth
      readU30(); // max_scope_depth
      const codeLen = readU30();
      const codeStart = pos;
      const codeEnd = Math.min(len, codeStart + codeLen);
      const code = abcBytes.subarray(codeStart, codeEnd);
      pos = codeEnd;
      const exCount = Math.min(readU30(), 512);
      for (let ex = 0; ex < exCount && pos < len; ex++) {
        readU30();
        readU30();
        readU30();
        readU30();
        readU30();
      }
      parseTraits(false);
      bodies.set(methodIdx, { methodIdx, code, exceptionCount: exCount });
    }

    return {
      ints,
      uints,
      doubles,
      strings,
      multinames,
      methodNames,
      classNames,
      iinitMethods,
      cinitMethods,
      sinitMethods,
      methodByName,
      slotDefaults,
      bodies,
      hasObfuscatedNames: obfuscatedCount >= 3,
    };
  } catch {
    return null;
  }
}

function symToJsExpr(v: SymVal): { js: string; vars: string[]; constVal?: string | number | boolean; isString?: boolean } | null {
  if (v.kind === 'const') {
    if (typeof v.val === 'number') return { js: String(v.val), vars: [], constVal: v.val };
    if (typeof v.val === 'boolean') return { js: v.val ? 'true' : 'false', vars: [], constVal: v.val };
    if (typeof v.val === 'string') return { js: `'${escapeSingleJs(v.val)}'`, vars: [], constVal: v.val, isString: true };
    return { js: "''", vars: [], constVal: '', isString: true };
  }
  if (v.kind === 'varExpr') {
    return { js: v.js, vars: v.vars, isString: v.isString };
  }
  return null;
}

interface MethodLiftTrace {
  ok: boolean;
  reason?: string;
  actions: SwfAbcLiftedAction[];
  clickListeners: Array<{ target: string; handlerName: string; handlerMethodIdx: number }>;
  frameScripts: Array<{ frame1Based: number; methodIdx: number }>;
  initVars: Map<string, string | number>;
}

function evaluateAbcBody(
  abc: ParsedAbcFile,
  body: ParsedAbcMethodBody,
  role: 'sinit' | 'cinit' | 'iinit' | 'frame' | 'handler',
  namedInstances: Set<string>,
  namedEditTexts: Set<string>,
  totalFrames: number,
  labelMap: Map<string, number>
): MethodLiftTrace {
  const fail = (reason: string): MethodLiftTrace => ({
    ok: false,
    reason,
    actions: [],
    clickListeners: [],
    frameScripts: [],
    initVars: new Map(),
  });

  if (body.exceptionCount > 0) return fail('as3-exception-handler');

  const code = body.code;
  const codeLen = code.length;
  let cp = 0;
  let steps = 0;
  const MAX_STEPS = 1024;

  const rU8 = (): number => (cp < codeLen ? code[cp++] : 0);
  const rS8 = (): number => {
    const v = rU8();
    return v & 0x80 ? v - 256 : v;
  };
  const rU30 = (): number => {
    let result = 0;
    let shift = 0;
    for (let i = 0; i < 5; i++) {
      if (cp >= codeLen) return result >>> 0;
      const b = code[cp++];
      result |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) break;
      shift += 7;
    }
    return result >>> 0;
  };

  const stack: SymVal[] = [];
  const locals: SymVal[] = [{ kind: 'this' }];
  const push = (v: SymVal) => {
    if (stack.length < 128) stack.push(v);
  };
  const pop = (): SymVal => (stack.length > 0 ? stack.pop()! : { kind: 'unknown' });
  const getLocal = (idx: number): SymVal => {
    if (idx === 0) return { kind: 'this' };
    return locals[idx] || { kind: 'param', idx };
  };
  const setLocal = (idx: number, v: SymVal) => {
    if (idx >= 0 && idx < 64) locals[idx] = v;
  };

  const actions: SwfAbcLiftedAction[] = [];
  const clickListeners: Array<{ target: string; handlerName: string; handlerMethodIdx: number }> = [];
  const frameScripts: Array<{ frame1Based: number; methodIdx: number }> = [];
  const initVars = new Map<string, string | number>();

  const resolveTimelineCall = (methodName: string, args: SymVal[]): boolean => {
    if (methodName === 'stop' && args.length === 0) {
      actions.push({ kind: 'stop' });
      return true;
    }
    if (methodName === 'play' && args.length === 0) {
      actions.push({ kind: 'play' });
      return true;
    }
    if (methodName === 'nextFrame' && args.length === 0) {
      actions.push({ kind: 'nextFrame' });
      return true;
    }
    if (methodName === 'prevFrame' && args.length === 0) {
      actions.push({ kind: 'prevFrame' });
      return true;
    }
    if ((methodName === 'gotoAndStop' || methodName === 'gotoAndPlay') && args.length === 1) {
      const a0 = args[0];
      const shouldPlay = methodName === 'gotoAndPlay';
      if (a0.kind === 'const' && typeof a0.val === 'number' && Number.isFinite(a0.val)) {
        const clamped = Math.max(1, Math.min(Math.max(1, totalFrames), Math.round(a0.val)));
        actions.push({ kind: 'gotoFrame', frame: clamped, play: shouldPlay });
        return true;
      }
      if (a0.kind === 'const' && typeof a0.val === 'string') {
        const lbl = a0.val.trim();
        const mapped = labelMap.get(lbl) ?? labelMap.get(lbl.toLowerCase());
        if (mapped !== undefined) {
          actions.push({ kind: 'gotoLabel', label: lbl, frame: mapped, play: shouldPlay });
          return true;
        }
        return false;
      }
      return false;
    }
    return false;
  };

  const handleCall = (receiver: SymVal, methodName: string, args: SymVal[], pushesResult: boolean): string | null => {
    if (!methodName || FORBIDDEN_AS3_IDENTIFIERS.has(methodName)) {
      return `as3-forbidden-call:${methodName || 'anon'}`;
    }

    // Benign debug trace(...)
    if (methodName === 'trace') {
      if (pushesResult) push({ kind: 'const', val: null });
      return null;
    }

    // String(x) / Number(x) / int(x) conversions
    if (methodName === 'String' && args.length === 1) {
      const ex = symToJsExpr(args[0]);
      if (!ex) return 'as3-unsupported-string-cast';
      if (pushesResult) {
        push({ kind: 'varExpr', js: `String(${ex.js})`, vars: ex.vars, isString: true });
      }
      return null;
    }

    // Timeline control on this/root
    if ((receiver.kind === 'this' || receiver.kind === 'unknown') && resolveTimelineCall(methodName, args)) {
      if (pushesResult) push({ kind: 'const', val: null });
      return null;
    }

    // Flash Animate addFrameScript(0, frame1, 1, frame2, ...) in constructor
    if (methodName === 'addFrameScript' && role === 'iinit' && args.length >= 2 && args.length % 2 === 0) {
      for (let i = 0; i < args.length; i += 2) {
        const fArg = args[i];
        const fnArg = args[i + 1];
        if (fArg.kind !== 'const' || typeof fArg.val !== 'number') {
          return 'as3-dynamic-frame-script-index';
        }
        if (fnArg.kind !== 'methodRef') {
          return 'as3-dynamic-frame-script-fn';
        }
        frameScripts.push({ frame1Based: Math.max(1, Math.round(fArg.val) + 1), methodIdx: fnArg.methodIdx });
      }
      if (pushesResult) push({ kind: 'const', val: null });
      return null;
    }

    // Declarative click listener registration: target.addEventListener(MouseEvent.CLICK | "click", handler)
    if (methodName === 'addEventListener' && (role === 'iinit' || role === 'frame' || role === 'sinit')) {
      if (args.length < 2) return 'as3-invalid-addEventListener';
      const evArg = args[0];
      const fnArg = args[1];
      if (evArg.kind !== 'const' || String(evArg.val).toLowerCase() !== 'click') {
        return `as3-unsupported-event:${evArg.kind === 'const' ? String(evArg.val) : 'dynamic'}`;
      }
      if (fnArg.kind !== 'methodRef') {
        return 'as3-non-static-event-handler';
      }
      let target = '__stage__';
      if (receiver.kind === 'instRef') {
        target = receiver.name;
      } else if (receiver.kind !== 'this') {
        return 'as3-unknown-listener-target';
      }
      clickListeners.push({
        target,
        handlerName: fnArg.name,
        handlerMethodIdx: fnArg.methodIdx,
      });
      if (pushesResult) push({ kind: 'const', val: null });
      return null;
    }

    return `as3-unsupported-call:${methodName}`;
  };

  while (cp < codeLen) {
    if (++steps > MAX_STEPS) return fail('as3-method-too-large');
    const op = rU8();

    if (op === 0x02) {
      // nop
    } else if (op === 0x1D) {
      // popscope
    } else if (op === 0x30) {
      // pushscope
      pop();
    } else if (op === 0x20 || op === 0x21) {
      push({ kind: 'const', val: null });
    } else if (op === 0x24) {
      push({ kind: 'const', val: rS8() });
    } else if (op === 0x25) {
      push({ kind: 'const', val: rU30() });
    } else if (op === 0x26) {
      push({ kind: 'const', val: true });
    } else if (op === 0x27) {
      push({ kind: 'const', val: false });
    } else if (op === 0x28) {
      push({ kind: 'const', val: 0 });
    } else if (op === 0x29) {
      pop();
    } else if (op === 0x2A) {
      const top = stack.length > 0 ? stack[stack.length - 1] : { kind: 'unknown' as const };
      push(top);
    } else if (op === 0x2B) {
      if (stack.length >= 2) {
        const a = stack[stack.length - 1];
        stack[stack.length - 1] = stack[stack.length - 2];
        stack[stack.length - 2] = a;
      }
    } else if (op === 0x2C) {
      push({ kind: 'const', val: abc.strings[rU30()] ?? '' });
    } else if (op === 0x2D) {
      push({ kind: 'const', val: abc.ints[rU30()] ?? 0 });
    } else if (op === 0x2E) {
      push({ kind: 'const', val: abc.uints[rU30()] ?? 0 });
    } else if (op === 0x2F) {
      const d = abc.doubles[rU30()];
      push({ kind: 'const', val: Number.isFinite(d) ? d : 0 });
    } else if (op === 0x47) {
      // returnvoid
      break;
    } else if (op === 0x48) {
      // returnvalue
      pop();
      break;
    } else if (op === 0x49) {
      // constructsuper (argc)
      const argc = rU30();
      if (role !== 'iinit' || argc > 0) return fail('as3-unsupported-constructsuper');
      pop(); // receiver (this)
    } else if (op === 0x58) {
      // newclass (only valid in sinit class registration boilerplate)
      rU30();
      if (role !== 'sinit') return fail('as3-newclass-outside-sinit');
      pop(); // base class
      push({ kind: 'classRef', name: 'Class' });
    } else if (op === 0x62) {
      push(getLocal(rU30()));
    } else if (op === 0x63) {
      setLocal(rU30(), pop());
    } else if (op === 0x64) {
      push({ kind: 'this' });
    } else if (op === 0x65) {
      rU8();
      push({ kind: 'this' });
    } else if (op >= 0xD0 && op <= 0xD3) {
      push(getLocal(op - 0xD0));
    } else if (op >= 0xD4 && op <= 0xD7) {
      setLocal(op - 0xD4, pop());
    } else if (op === 0x5D || op === 0x5E) {
      // findpropstrict / findproperty
      const mn = abc.multinames[rU30()]?.name || '';
      if (FORBIDDEN_AS3_IDENTIFIERS.has(mn)) return fail(`as3-forbidden-symbol:${mn}`);
      if (mn === 'MouseEvent') {
        push({ kind: 'classRef', name: 'MouseEvent' });
      } else {
        push({ kind: 'this' });
      }
    } else if (op === 0x60) {
      // getlex
      const mn = abc.multinames[rU30()]?.name || '';
      if (FORBIDDEN_AS3_IDENTIFIERS.has(mn)) return fail(`as3-forbidden-symbol:${mn}`);
      if (mn === 'MouseEvent' || mn === 'Object' || mn === 'MovieClip' || mn === 'Sprite' || mn === 'SimpleButton' || mn === 'Event') {
        push({ kind: 'classRef', name: mn });
      } else if (abc.methodByName.has(mn)) {
        push({ kind: 'methodRef', name: mn, methodIdx: abc.methodByName.get(mn)! });
      } else if (namedInstances.has(mn) || namedEditTexts.has(mn)) {
        push({ kind: 'instRef', name: mn });
      } else if (mn && !FORBIDDEN_VAR_NAMES.has(mn)) {
        const cleanVar = sanitizeAstVarIdent(mn);
        if (!cleanVar) return fail(`as3-invalid-lex:${mn}`);
        push({ kind: 'varExpr', js: `_n('${escapeSingleJs(cleanVar)}')`, vars: [cleanVar] });
      } else {
        return fail(`as3-unknown-lex:${mn}`);
      }
    } else if (op === 0x66) {
      // getproperty
      const mn = abc.multinames[rU30()]?.name || '';
      const obj = pop();
      if (FORBIDDEN_AS3_IDENTIFIERS.has(mn)) return fail(`as3-forbidden-prop:${mn}`);
      if (obj.kind === 'classRef' && obj.name === 'MouseEvent' && mn === 'CLICK') {
        push({ kind: 'const', val: 'click' });
      } else if (obj.kind === 'this') {
        if (abc.methodByName.has(mn)) {
          push({ kind: 'methodRef', name: mn, methodIdx: abc.methodByName.get(mn)! });
        } else if (namedInstances.has(mn) || namedEditTexts.has(mn)) {
          push({ kind: 'instRef', name: mn });
        } else if (mn && !FORBIDDEN_VAR_NAMES.has(mn)) {
          const cleanVar = sanitizeAstVarIdent(mn);
          if (!cleanVar) return fail(`as3-invalid-prop:${mn}`);
          push({ kind: 'varExpr', js: `_n('${escapeSingleJs(cleanVar)}')`, vars: [cleanVar] });
        } else {
          return fail(`as3-unknown-this-prop:${mn}`);
        }
      } else if (obj.kind === 'instRef' && mn === 'text' && namedEditTexts.has(obj.name)) {
        const txtVar = `swf_txt_${sanitizeAstVarIdent(obj.name)}`;
        push({ kind: 'varExpr', js: `String(_v('${escapeSingleJs(txtVar)}'))`, vars: [txtVar], isString: true });
      } else {
        return fail(`as3-unsupported-getproperty:${mn}`);
      }
    } else if (op === 0x61 || op === 0x68) {
      // setproperty / initproperty
      const mn = abc.multinames[rU30()]?.name || '';
      const val = pop();
      const obj = pop();
      if (FORBIDDEN_AS3_IDENTIFIERS.has(mn)) return fail(`as3-forbidden-setprop:${mn}`);
      if (role === 'sinit' && op === 0x68 && val.kind === 'classRef') {
        // Class registration in sinit (initproperty Main)
        continue;
      }
      if (obj.kind === 'instRef' && BENIGN_UI_PROPS.has(mn)) {
        // buttonMode = true / useHandCursor = true / mouseEnabled = false
        continue;
      }
      if (obj.kind === 'instRef' && mn === 'text' && namedEditTexts.has(obj.name)) {
        const ex = symToJsExpr(val);
        if (!ex) return fail(`as3-unsupported-text-expr:${obj.name}`);
        actions.push({
          kind: 'setText',
          targetInst: obj.name,
          varName: `swf_txt_${sanitizeAstVarIdent(obj.name)}`,
          jsExpr: ex.isString ? ex.js : `String(${ex.js})`,
          constVal: ex.constVal,
        });
        continue;
      }
      if (obj.kind === 'this' && mn && !FORBIDDEN_VAR_NAMES.has(mn)) {
        const cleanVar = sanitizeAstVarIdent(mn);
        const ex = symToJsExpr(val);
        if (!cleanVar || !ex) return fail(`as3-unsupported-var-assign:${mn}`);
        if ((role === 'iinit' || role === 'cinit') && ex.constVal !== undefined && typeof ex.constVal !== 'boolean') {
          initVars.set(cleanVar, ex.constVal);
        } else {
          actions.push({
            kind: 'setVar',
            varName: cleanVar,
            jsExpr: ex.js,
            constVal: ex.constVal,
          });
        }
        continue;
      }
      return fail(`as3-unsupported-setproperty:${mn}`);
    } else if (op === 0x46 || op === 0x4C || op === 0x4F) {
      // callproperty / callproplex / callpropvoid
      const mn = abc.multinames[rU30()]?.name || '';
      const argc = rU30();
      if (argc > 32) return fail('as3-call-argc-overflow');
      const args: SymVal[] = new Array(argc);
      for (let i = argc - 1; i >= 0; i--) args[i] = pop();
      const receiver = pop();
      const err = handleCall(receiver, mn, args, op !== 0x4F);
      if (err) return fail(err);
    } else if (op === 0xA0 || op === 0xC5 || op === 0xA1 || op === 0xC6 || op === 0xA2) {
      // add / add_i / subtract / subtract_i / multiply
      const rhs = pop();
      const lhs = pop();
      const lex = symToJsExpr(lhs);
      const rex = symToJsExpr(rhs);
      if (!lex || !rex) return fail('as3-unsupported-arith');
      const isAdd = op === 0xA0 || op === 0xC5;
      const isStrAdd = op === 0xA0 && (lex.isString || rex.isString);
      const jsOp = isAdd ? '+' : (op === 0xA1 || op === 0xC6 ? '-' : '*');
      if (lex.constVal !== undefined && rex.constVal !== undefined) {
        if (isStrAdd) {
          push({ kind: 'const', val: String(lex.constVal) + String(rex.constVal) });
        } else if (typeof lex.constVal === 'number' && typeof rex.constVal === 'number') {
          const v = isAdd ? lex.constVal + rex.constVal : (jsOp === '-' ? lex.constVal - rex.constVal : lex.constVal * rex.constVal);
          push({ kind: 'const', val: v });
        } else {
          push({ kind: 'varExpr', js: `(${lex.js} ${jsOp} ${rex.js})`, vars: [...lex.vars, ...rex.vars], isString: isStrAdd });
        }
      } else {
        push({ kind: 'varExpr', js: `(${lex.js} ${jsOp} ${rex.js})`, vars: [...lex.vars, ...rex.vars], isString: isStrAdd });
      }
    } else if (op === 0x91 || op === 0xC0 || op === 0x93 || op === 0xC1) {
      // increment / increment_i / decrement / decrement_i
      const v = pop();
      const ex = symToJsExpr(v);
      if (!ex) return fail('as3-unsupported-inc');
      const delta = op === 0x91 || op === 0xC0 ? 1 : -1;
      push({ kind: 'varExpr', js: `(${ex.js} ${delta > 0 ? '+ 1' : '- 1'})`, vars: ex.vars });
    } else if (op === 0x70 || op === 0x85) {
      // convert_s / coerce_s
      const v = pop();
      const ex = symToJsExpr(v);
      if (!ex) return fail('as3-unsupported-coerce-s');
      push({ kind: 'varExpr', js: ex.isString ? ex.js : `String(${ex.js})`, vars: ex.vars, isString: true });
    } else if (op === 0x73 || op === 0x74 || op === 0x75 || op === 0x76 || op === 0x82) {
      // convert_i / convert_u / convert_d / convert_b / coerce_a (no-op on clean values)
    } else if (op === 0x80) {
      // coerce (mn)
      rU30();
    } else if (op === 0xEF) {
      // debug (u8 type, u30 name, u8 reg, u30 extra)
      rU8();
      rU30();
      rU8();
      rU30();
    } else if (op === 0xF0 || op === 0xF1) {
      // debugline / debugfile
      rU30();
    } else {
      return fail(`as3-unsupported-opcode:0x${op.toString(16)}`);
    }
  }

  return {
    ok: true,
    actions,
    clickListeners,
    frameScripts,
    initVars,
  };
}

/**
 * Statically analyzes all DoABC blocks in a parsed SWF context and lifts clean
 * AS3 timelines, click navigation, and simple counter/DynamicText handlers directly
 * into native Lumina declarative gestures and/or capability-sandboxed (:script).
 */
export function analyzeAndLiftAs3Abc(
  ctx: SwfParsedStageContext,
  totalFrames: number,
  labels: Array<{ frame: number; name: string }>
): SwfAbcIntentResult {
  const emptyFail = (reason: string): SwfAbcIntentResult => ({
    canLiftPureNative: false,
    reason,
    entryStops: false,
    frameStops: [],
    clickGestures: [],
    scriptAst: '',
    scriptGestures: [],
    referencedVars: [],
    textBindings: [],
    liftedHandlerCount: 0,
    liftedActionCount: 0,
    detectedPatterns: [],
  });

  if (!ctx.abcBlocks || ctx.abcBlocks.length === 0) {
    return emptyFail('no-abc-blocks');
  }

  const sigSet = new Set(ctx.abcSignals || []);
  for (const badSig of ['KeyboardEvent', 'ENTER_FRAME', 'startDrag', 'hitTest', 'SharedObject', 'scrollRect', 'ColorTransform', 'loadBytes', 'PackedSWF', 'ObfuscatedABC']) {
    if (sigSet.has(badSig)) {
      return emptyFail(`as3-signal:${badSig}`);
    }
  }

  // Collect all named stage instances & read-only named DynamicText instances
  const namedInstances = new Set<string>();
  const namedEditTexts = new Set<string>();
  const editTextInitialByInst = new Map<string, string>();
  const scanEntries = (entries: Iterable<{ name?: string; characterId: number }>) => {
    for (const e of entries) {
      if (!e.name) continue;
      namedInstances.add(e.name);
      const et = ctx.editTexts.get(e.characterId);
      if (et && !et.editable && !et.isHtml) {
        namedEditTexts.add(e.name);
        if (!editTextInitialByInst.has(e.name)) {
          editTextInitialByInst.set(e.name, et.text || '');
        }
      }
    }
  };
  scanEntries(ctx.activeDisplay.values());
  for (const tf of ctx.timelineFrames) scanEntries(tf.entries.values());

  const labelMap = new Map<string, number>();
  for (const l of labels) {
    labelMap.set(l.name, l.frame);
    labelMap.set(l.name.toLowerCase(), l.frame);
  }

  let entryStops = false;
  const frameStops = new Set<number>();
  const clickBindings: SwfAbcClickBinding[] = [];
  const initVars = new Map<string, string | number>();
  const textBindingsMap = new Map<string, string>();

  for (const block of ctx.abcBlocks) {
    if (!block?.b64) return emptyFail('empty-abc-block');
    const abc = parseAbcFile(base64ToBytes(block.b64));
    if (!abc) return emptyFail('abc-parse-failed');
    if (abc.hasObfuscatedNames) return emptyFail('as3-obfuscated-names');

    // Quick pre-check: forbid complex runtime symbols anywhere in multinames
    for (const mn of abc.multinames) {
      if (mn.name && FORBIDDEN_AS3_IDENTIFIERS.has(mn.name)) {
        return emptyFail(`as3-forbidden-multiname:${mn.name}`);
      }
    }

    // Seed default slot values
    abc.slotDefaults.forEach((v, k) => {
      const clean = sanitizeAstVarIdent(k);
      if (clean && !FORBIDDEN_VAR_NAMES.has(clean)) initVars.set(clean, v);
    });

    const inspectedMethods = new Set<number>();
    const pendingFrameScripts: Array<{ frame1Based: number; methodIdx: number }> = [];
    const pendingClickListeners: Array<{ target: string; handlerName: string; handlerMethodIdx: number }> = [];

    // 1. Inspect sinit, cinit, and iinit
    for (const mIdx of abc.sinitMethods) {
      const body = abc.bodies.get(mIdx);
      if (!body) continue;
      inspectedMethods.add(mIdx);
      const tr = evaluateAbcBody(abc, body, 'sinit', namedInstances, namedEditTexts, totalFrames, labelMap);
      if (!tr.ok) return emptyFail(tr.reason || 'as3-sinit-failed');
      pendingClickListeners.push(...tr.clickListeners);
      for (const a of tr.actions) {
        if (a.kind === 'stop') {
          entryStops = true;
          frameStops.add(1);
        }
      }
    }

    for (const mIdx of abc.cinitMethods) {
      const body = abc.bodies.get(mIdx);
      if (!body) continue;
      inspectedMethods.add(mIdx);
      const tr = evaluateAbcBody(abc, body, 'cinit', namedInstances, namedEditTexts, totalFrames, labelMap);
      if (!tr.ok) return emptyFail(tr.reason || 'as3-cinit-failed');
      tr.initVars.forEach((v, k) => initVars.set(k, v));
    }

    for (const mIdx of abc.iinitMethods) {
      const body = abc.bodies.get(mIdx);
      if (!body) continue;
      inspectedMethods.add(mIdx);
      const tr = evaluateAbcBody(abc, body, 'iinit', namedInstances, namedEditTexts, totalFrames, labelMap);
      if (!tr.ok) return emptyFail(tr.reason || 'as3-iinit-failed');
      tr.initVars.forEach((v, k) => initVars.set(k, v));
      pendingFrameScripts.push(...tr.frameScripts);
      pendingClickListeners.push(...tr.clickListeners);
      for (const a of tr.actions) {
        if (a.kind === 'stop') {
          entryStops = true;
          frameStops.add(1);
        } else if (a.kind === 'setText' && a.targetInst && a.varName && a.constVal !== undefined) {
          textBindingsMap.set(a.targetInst, a.varName);
          initVars.set(a.varName, String(a.constVal));
        } else if (a.kind !== 'play') {
          return emptyFail(`as3-unsupported-iinit-action:${a.kind}`);
        }
      }
    }

    // 2. Inspect frame scripts registered via addFrameScript(...)
    for (const fs of pendingFrameScripts) {
      const body = abc.bodies.get(fs.methodIdx);
      if (!body) return emptyFail(`as3-missing-frame-script:${fs.frame1Based}`);
      inspectedMethods.add(fs.methodIdx);
      const tr = evaluateAbcBody(abc, body, 'frame', namedInstances, namedEditTexts, totalFrames, labelMap);
      if (!tr.ok) return emptyFail(tr.reason || `as3-frame-script-failed:${fs.frame1Based}`);
      pendingClickListeners.push(...tr.clickListeners);
      for (const a of tr.actions) {
        if (a.kind === 'stop') {
          frameStops.add(fs.frame1Based);
          if (fs.frame1Based === 1) entryStops = true;
        } else if (a.kind === 'setText' && a.targetInst && a.varName && a.constVal !== undefined) {
          textBindingsMap.set(a.targetInst, a.varName);
          if (fs.frame1Based === 1) initVars.set(a.varName, String(a.constVal));
        } else if (a.kind !== 'play') {
          return emptyFail(`as3-unsupported-frame-action:${a.kind}`);
        }
      }
    }

    // 3. Inspect registered MouseEvent.CLICK handlers
    for (const cl of pendingClickListeners) {
      const body = abc.bodies.get(cl.handlerMethodIdx);
      if (!body) return emptyFail(`as3-missing-click-handler:${cl.handlerName}`);
      inspectedMethods.add(cl.handlerMethodIdx);
      const tr = evaluateAbcBody(abc, body, 'handler', namedInstances, namedEditTexts, totalFrames, labelMap);
      if (!tr.ok) return emptyFail(tr.reason || `as3-handler-failed:${cl.handlerName}`);
      for (const a of tr.actions) {
        if (a.kind === 'setText' && a.targetInst && a.varName) {
          textBindingsMap.set(a.targetInst, a.varName);
          if (!initVars.has(a.varName)) {
            initVars.set(a.varName, editTextInitialByInst.get(a.targetInst) ?? '');
          }
        }
        if (a.kind === 'setVar' && a.varName && !initVars.has(a.varName)) {
          initVars.set(a.varName, 0);
        }
      }
      clickBindings.push({
        target: cl.target,
        handlerName: cl.handlerName,
        actions: tr.actions,
      });
    }

    // 4. Honest coverage invariant: every method body in the ABC must be accounted for
    for (const mIdx of abc.bodies.keys()) {
      if (!inspectedMethods.has(mIdx)) {
        return emptyFail(`as3-unhandled-method:${abc.methodNames[mIdx] || mIdx}`);
      }
    }
  }

  // Decide pure zero-JS declarative gestures vs capability-sandboxed (:script)
  const needsScript =
    clickBindings.some((cb) =>
      cb.actions.length > 1 || cb.actions.some((a) => a.kind === 'setVar' || a.kind === 'setText')
    );

  const clickGestures: string[] = [];
  const scriptGestures: string[] = [];
  const scriptHandlers: string[] = [];
  let liftedActionCount = frameStops.size;

  const targetSelectorFor = (target: string): string =>
    target === '__stage__' ? '#scene-root' : `#swf-inst-${sanitizeAstIdent(target)}`;

  if (!needsScript) {
    for (const cb of clickBindings) {
      if (cb.actions.length === 0) continue;
      const a = cb.actions[0];
      const sel = targetSelectorFor(cb.target);
      liftedActionCount++;
      if (a.kind === 'nextFrame') {
        clickGestures.push(`    (:on-click :target "${sel}" :action "timeline-next" :timeline "swf" :play false)`);
      } else if (a.kind === 'prevFrame') {
        clickGestures.push(`    (:on-click :target "${sel}" :action "timeline-prev" :timeline "swf" :play false)`);
      } else if (a.kind === 'play') {
        clickGestures.push(`    (:on-click :target "${sel}" :action "timeline-play" :timeline "swf")`);
      } else if (a.kind === 'stop') {
        clickGestures.push(`    (:on-click :target "${sel}" :action "timeline-stop" :timeline "swf")`);
      } else if (a.kind === 'gotoFrame' && a.frame !== undefined) {
        clickGestures.push(
          `    (:on-click :target "${sel}" :action "timeline-goto" :timeline "swf" :frame ${a.frame} :play ${a.play ? 'true' : 'false'})`
        );
      } else if (a.kind === 'gotoLabel' && a.label) {
        clickGestures.push(
          `    (:on-click :target "${sel}" :action "timeline-goto" :timeline "swf" :frame-label "${escapeAstStr(a.label)}" :play ${a.play ? 'true' : 'false'})`
        );
      }
    }
  } else {
    let seq = 0;
    const maxF = Math.max(1, totalFrames);
    for (const cb of clickBindings) {
      if (cb.actions.length === 0) continue;
      const lines: string[] = [];
      for (const a of cb.actions) {
        liftedActionCount++;
        if (a.kind === 'stop') {
          lines.push(`  setVar('swf_playing', 0);`);
        } else if (a.kind === 'play') {
          lines.push(`  setVar('swf_playing', 1);`);
        } else if (a.kind === 'nextFrame') {
          lines.push(`  setVar('swf_playing', 0);`);
          lines.push(`  setVar('swf_frame', Math.min(${maxF}, (_n('swf_frame') || 1) + 1));`);
        } else if (a.kind === 'prevFrame') {
          lines.push(`  setVar('swf_playing', 0);`);
          lines.push(`  setVar('swf_frame', Math.max(1, (_n('swf_frame') || 1) - 1));`);
        } else if ((a.kind === 'gotoFrame' || a.kind === 'gotoLabel') && a.frame !== undefined) {
          lines.push(`  setVar('swf_playing', ${a.play ? 1 : 0});`);
          lines.push(`  setVar('swf_frame', ${a.frame});`);
        } else if ((a.kind === 'setVar' || a.kind === 'setText') && a.varName && a.jsExpr) {
          lines.push(`  setVar('${escapeSingleJs(a.varName)}', ${a.jsExpr});`);
        }
      }
      if (lines.length === 0) continue;
      seq++;
      const fnName = `onAs3Click_${seq}`;
      scriptHandlers.push(`function ${fnName}() {\n${lines.join('\n')}\n}`);
      scriptGestures.push(`    (:on-click :target "${targetSelectorFor(cb.target)}" :action "call" :fn "${fnName}")`);
    }
  }

  let scriptAst = '';
  if (scriptHandlers.length > 0) {
    const codeLines = [
      "function _v(k) { return getVar(k); }",
      "function _n(k) { const v = getVar(k); return typeof v === 'number' ? v : (Number(v) || 0); }",
      ...scriptHandlers,
    ].join('\n');
    const escaped = codeLines.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    scriptAst = `\n  (:script :id "swf-lifted-logic" :max-steps 20000 "\n${escaped}\n  ")\n`;
  }

  const detectedPatterns: string[] = ['as3-doabc-lifted-native'];
  if (clickBindings.length > 0) detectedPatterns.push('as3-click-navigation-lifted');
  if (textBindingsMap.size > 0) detectedPatterns.push('as3-dynamic-text-lifted');

  return {
    canLiftPureNative: true,
    entryStops,
    frameStops: Array.from(frameStops).sort((a, b) => a - b),
    clickGestures,
    scriptAst,
    scriptGestures,
    referencedVars: Array.from(initVars.entries()).map(([name, initialVal]) => ({ name, initialVal })),
    textBindings: Array.from(textBindingsMap.entries()).map(([instanceName, varName]) => ({ instanceName, varName })),
    liftedHandlerCount: clickBindings.length,
    liftedActionCount,
    detectedPatterns,
  };
}
