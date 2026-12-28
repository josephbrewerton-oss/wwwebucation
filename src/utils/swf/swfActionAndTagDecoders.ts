/**
 * src/utils/swf/swfActionAndTagDecoders.ts
 *
 * SWF behavioral & display tag decoders: AVM1 DoAction bytecode lifter,
 * ClipActions, DefineButton1-2, DefineSprite, PlaceObject1-3, and DoABC trait summarizer.
 */

import {
  parseStartSoundTag,
  type SwfStartSoundEvent,
} from "../swfMediaDecoders";
import {
  BitReader,
  bytesToBase64,
  mapFlashKeyCode,
  mapSwfButtonKeyCode,
  parseSwfFilterList,
  sanitizeAstIdent,
  sanitizeAstVarIdent,
} from "./swfBinaryReader";
import type {
  Avm1LiftedStatement,
  ParsedPlaceTag,
  SwfAbcBlock,
  SwfAbcTraitSummary,
  SwfActionRecord,
  SwfButtonCondAction,
  SwfButtonDefinition,
  SwfButtonRecord,
  SwfClipAction,
  SwfColorTransform,
  SwfDisplayEntry,
  SwfFrameSnapshot,
  SwfKeyBindingSpec,
  SwfMatrix,
  SwfSpriteDefinition,
  SwfSurfaceFilter,
} from "./swfTypes";

const FLASH_PROP_INDEX_MAP: Record<number, string> = {
  0: '_x',
  1: '_y',
  2: '_xscale',
  3: '_yscale',
  4: '_currentframe',
  5: '_totalframes',
  6: '_alpha',
  7: '_visible',
  8: '_width',
  9: '_height',
  10: '_rotation',
  12: '_framesloaded',
  15: '_droptarget',
  20: '_xmouse',
  21: '_ymouse',
};

const FLASH_PROP_SUFFIX_MAP: Record<string, string> = {
  _x: 'x',
  _y: 'y',
  _xscale: 'xscale',
  _yscale: 'yscale',
  _rotation: 'rotation',
  _alpha: 'alpha',
  _visible: 'visible',
  _currentframe: 'frame',
  _totalframes: 'totalframes',
  _framesloaded: 'framesloaded',
  _width: 'width',
  _height: 'height',
  _droptarget: 'droptarget',
  _xmouse: 'xmouse',
  _ymouse: 'ymouse',
};

const FLASH_KEY_CONSTS: Record<string, number> = {
  backspace: 8,
  tab: 9,
  enter: 13,
  shift: 16,
  control: 17,
  capslock: 20,
  escape: 27,
  space: 32,
  pgup: 33,
  pgdn: 34,
  end: 35,
  home: 36,
  left: 37,
  up: 38,
  right: 39,
  down: 40,
  insert: 45,
  deletekey: 46,
};

function isValidFlashGameplayKeyCode(kc: number): boolean {
  if (!Number.isInteger(kc)) return false;
  return (
    kc === 8 ||
    kc === 9 ||
    kc === 13 ||
    kc === 16 ||
    kc === 17 ||
    kc === 27 ||
    (kc >= 32 && kc <= 40) ||
    kc === 45 ||
    kc === 46 ||
    (kc >= 48 && kc <= 57) ||
    (kc >= 65 && kc <= 90)
  );
}

export interface Avm1KeyUsageInspection {
  keys: SwfKeyBindingSpec[];
  hasKeyPolling: boolean;
  hasOpaqueKeyWrapper: boolean;
}

/**
 * Control-flow-aware AVM1 bytecode key-usage inspector.
 * Walks reachable instructions including nested ActionDefineFunction/2 bodies,
 * onKeyDown listeners, custom Key wrappers (`var K = Key; K.isDown(37)`,
 * `var down = Key.isDown; down(37)`, `keys[Key.getCode()] = true; keys[37]`),
 * and budget-exceeded blocks while suppressing false positives from:
 *  - Dead trailing bytes after top-level ActionEnd (0x00)
 *  - Stock Flash IDE UI framework classes (mx.*, FUIComponent*) when scanning DoInitAction
 *  - Unreachable forward ActionJump blocks and constant-false/true ActionIf branches
 *  - Cross-function register / variable taint leakage or overwritten variables
 *  - Key.<CONST> constant tables in blocks that never poll Key
 */
export function inspectAvm1BytecodeKeyUsage(
  bytes: Uint8Array,
  options?: { skipFrameworkClasses?: boolean }
): Avm1KeyUsageInspection {
  if (!bytes || bytes.length === 0) {
    return { keys: [], hasKeyPolling: false, hasOpaqueKeyWrapper: false };
  }
  const polledKeys = new Map<number, SwfKeyBindingSpec>();
  const constKeys = new Map<number, SwfKeyBindingSpec>();
  let hasKeyPolling = false;
  let sawDynamicKeyPoll = false;
  const addPolledKey = (kc: number) => {
    hasKeyPolling = true;
    if (!isValidFlashGameplayKeyCode(kc) || polledKeys.has(kc)) return;
    polledKeys.set(kc, mapFlashKeyCode(kc));
  };
  const addConstKey = (kc: number) => {
    if (!isValidFlashGameplayKeyCode(kc) || constKeys.has(kc)) return;
    constKeys.set(kc, mapFlashKeyCode(kc));
  };

  type ScanItem = {
    kind: 'str' | 'num' | 'var' | 'keyCode' | 'keyObj' | 'keyIsDownFn' | 'keyMap' | 'other';
    s?: string;
    n?: number;
  };
  const pool: string[] = [];
  const stack: ScanItem[] = [];
  let regs = new Map<number, ScanItem>();
  let keyCodeVars = new Set<string>();
  let keyObjVars = new Set<string>();
  let keyIsDownFnVars = new Set<string>();
  // keyMapVars can be populated in onKeyDown and read in onEnterFrame within the same script block
  const keyMapVars = new Set<string>();

  const pop = (): ScanItem => (stack.length > 0 ? stack.pop()! : { kind: 'other' });
  const push = (item: ScanItem) => {
    if (stack.length > 64) stack.shift();
    stack.push(item);
  };

  const readCString = (buf: Uint8Array, start: number, end: number): { str: string; next: number } => {
    let p = start;
    while (p < end && buf[p] !== 0) p++;
    let str = '';
    for (let i = start; i < p; i++) str += String.fromCharCode(buf[i]);
    return { str, next: p < end ? p + 1 : end };
  };

  const isKeyObjectItem = (item: ScanItem): boolean =>
    item.kind === 'keyObj' || (item.s || '').toLowerCase() === 'key';

  const len = bytes.length;
  const MAX_SCAN_STEPS = 40000;

  // Pass 0: Collect branch target offsets -> incoming source offsets so dead forward jumps
  // and constant-folded ActionIf branches never skip reachable else/switch blocks.
  const incomingTargets = new Map<number, number[]>();
  {
    let pOff = 0;
    let pSteps = 0;
    const pFnEnds: number[] = [];
    while (pOff < len && pSteps < MAX_SCAN_STEPS) {
      pSteps++;
      while (pFnEnds.length > 0 && pOff >= pFnEnds[pFnEnds.length - 1]) pFnEnds.pop();
      const insStart = pOff;
      const code = bytes[pOff++];
      if (code === 0) {
        if (pFnEnds.length === 0) break;
        const endOff = pFnEnds.pop()!;
        if (endOff > pOff) pOff = endOff;
        continue;
      }
      let pLen = 0;
      if (code >= 0x80) {
        if (pOff + 2 > len) break;
        pLen = bytes[pOff] | (bytes[pOff + 1] << 8);
        pOff += 2;
      }
      const pStart = pOff;
      const pEnd = Math.min(len, pOff + pLen);
      pOff = pEnd;

      if ((code === 0x99 || code === 0x9D) && pStart + 2 <= pEnd) {
        let delta = bytes[pStart] | (bytes[pStart + 1] << 8);
        if (delta >= 0x8000) delta -= 0x10000;
        const target = pEnd + delta;
        if (target >= 0 && target <= len) {
          let list = incomingTargets.get(target);
          if (!list) {
            list = [];
            incomingTargets.set(target, list);
          }
          list.push(insStart);
        }
      } else if ((code === 0x9B || code === 0x8E) && pEnd - pStart >= 2) {
        const codeSize = bytes[pEnd - 2] | (bytes[pEnd - 1] << 8);
        if (codeSize > 0) pFnEnds.push(Math.min(len, pEnd + codeSize));
      }
    }
  }

  const deadIfSources = new Set<number>();
  const hasLiveExternalEntry = (rangeStart: number, rangeEnd: number, skipSource: number): boolean => {
    for (const [target, sources] of incomingTargets.entries()) {
      if (target >= rangeStart && target < rangeEnd) {
        for (const src of sources) {
          if (src === skipSource || deadIfSources.has(src)) continue;
          if (src < rangeStart || src >= rangeEnd) return true;
        }
      }
    }
    return false;
  };

  const FRAMEWORK_POOL_RE =
    /^(?:__Packages\.)?(?:mx\.(?:managers|controls|core|skins|styles|events|effects|containers)\.|fl\.(?:controls|core|managers|containers)\.|FUIComponent|FStyleFormat|FScrollBar|FSelectableList|FTree|FListBox|FComboBox|FPushButton|FCheckBox|FRadioButton)/i;

  const fnScopeStack: Array<{
    endOff: number;
    savedRegs: Map<number, ScanItem>;
    savedKeyCodeVars: Set<string>;
    savedKeyObjVars: Set<string>;
    savedKeyIsDownFnVars: Set<string>;
  }> = [];

  let off = 0;
  let steps = 0;

  while (off < len && steps < MAX_SCAN_STEPS) {
    steps++;
    while (fnScopeStack.length > 0 && off >= fnScopeStack[fnScopeStack.length - 1].endOff) {
      const closed = fnScopeStack.pop()!;
      stack.length = 0;
      regs = closed.savedRegs;
      keyCodeVars = closed.savedKeyCodeVars;
      keyObjVars = closed.savedKeyObjVars;
      keyIsDownFnVars = closed.savedKeyIsDownFnVars;
    }

    const insStart = off;
    const code = bytes[off++];
    if (code === 0) {
      if (fnScopeStack.length === 0) {
        // Top-level ActionEnd: never scan trailing dead bytes past script termination.
        break;
      }
      const closed = fnScopeStack.pop()!;
      stack.length = 0;
      regs = closed.savedRegs;
      keyCodeVars = closed.savedKeyCodeVars;
      keyObjVars = closed.savedKeyObjVars;
      keyIsDownFnVars = closed.savedKeyIsDownFnVars;
      if (closed.endOff > off) off = closed.endOff;
      continue;
    }
    let payloadLen = 0;
    if (code >= 0x80) {
      if (off + 2 > len) break;
      payloadLen = bytes[off] | (bytes[off + 1] << 8);
      off += 2;
    }
    const pStart = off;
    const pEnd = Math.min(len, off + payloadLen);
    off = pEnd;

    if (code === 0x88) {
      // ActionConstantPool
      pool.length = 0;
      if (pStart + 2 <= pEnd) {
        const count = bytes[pStart] | (bytes[pStart + 1] << 8);
        let p = pStart + 2;
        for (let ci = 0; ci < count && p < pEnd; ci++) {
          const r = readCString(bytes, p, pEnd);
          pool.push(r.str);
          if (options?.skipFrameworkClasses && FRAMEWORK_POOL_RE.test(r.str)) {
            return { keys: [], hasKeyPolling: false, hasOpaqueKeyWrapper: false };
          }
          p = r.next;
        }
      }
    } else if (code === 0x96) {
      // ActionPush
      let p = pStart;
      while (p < pEnd) {
        const t = bytes[p++];
        if (t === 0) {
          const r = readCString(bytes, p, pEnd);
          const sl = r.str.toLowerCase();
          if (sl === 'onkeydown' || sl === 'onkeyup') hasKeyPolling = true;
          push({ kind: 'str', s: r.str });
          p = r.next;
        } else if (t === 1 && p + 4 <= pEnd) {
          const dv = new DataView(bytes.buffer, bytes.byteOffset + p, 4);
          push({ kind: 'num', n: dv.getFloat32(0, true) });
          p += 4;
        } else if (t === 2 || t === 3) {
          push({ kind: 'other' });
        } else if (t === 4 && p < pEnd) {
          const rIdx = bytes[p++];
          push(regs.get(rIdx) || { kind: 'other' });
        } else if (t === 5 && p < pEnd) {
          push({ kind: 'num', n: bytes[p++] ? 1 : 0 });
        } else if (t === 6 && p + 8 <= pEnd) {
          const tmp = new Uint8Array(8);
          tmp[0] = bytes[p + 4]; tmp[1] = bytes[p + 5]; tmp[2] = bytes[p + 6]; tmp[3] = bytes[p + 7];
          tmp[4] = bytes[p + 0]; tmp[5] = bytes[p + 1]; tmp[6] = bytes[p + 2]; tmp[7] = bytes[p + 3];
          const dv = new DataView(tmp.buffer);
          push({ kind: 'num', n: dv.getFloat64(0, true) });
          p += 8;
        } else if (t === 7 && p + 4 <= pEnd) {
          const dv = new DataView(bytes.buffer, bytes.byteOffset + p, 4);
          push({ kind: 'num', n: dv.getInt32(0, true) });
          p += 4;
        } else if (t === 8 && p < pEnd) {
          const idx = bytes[p++];
          const ps = pool[idx] ?? '';
          const pl = ps.toLowerCase();
          if (pl === 'onkeydown' || pl === 'onkeyup') hasKeyPolling = true;
          push({ kind: 'str', s: ps });
        } else if (t === 9 && p + 2 <= pEnd) {
          const idx = bytes[p] | (bytes[p + 1] << 8);
          p += 2;
          const ps = pool[idx] ?? '';
          const pl = ps.toLowerCase();
          if (pl === 'onkeydown' || pl === 'onkeyup') hasKeyPolling = true;
          push({ kind: 'str', s: ps });
        } else {
          break;
        }
      }
    } else if (code === 0x12) {
      // ActionNot (enables constant-branch folding for if (false) / if (true))
      const v = pop();
      if (v.kind === 'num' && v.n !== undefined) {
        push({ kind: 'num', n: v.n === 0 || Number.isNaN(v.n) ? 1 : 0 });
      } else {
        push({ kind: 'other' });
      }
    } else if (code === 0x99 && pStart + 2 <= pEnd) {
      // ActionJump: skip unreachable dead forward region if no live branch enters [pEnd, target)
      let delta = bytes[pStart] | (bytes[pStart + 1] << 8);
      if (delta >= 0x8000) delta -= 0x10000;
      const target = pEnd + delta;
      const scopeEnd = fnScopeStack.length > 0 ? fnScopeStack[fnScopeStack.length - 1].endOff : len;
      if (delta > 0 && target <= scopeEnd && !hasLiveExternalEntry(pEnd, target, insStart)) {
        off = target;
        stack.length = 0;
      }
    } else if (code === 0x9D && pStart + 2 <= pEnd) {
      // ActionIf: fold constant-truthy / constant-falsy forward branches
      const cond = pop();
      let delta = bytes[pStart] | (bytes[pStart + 1] << 8);
      if (delta >= 0x8000) delta -= 0x10000;
      const target = pEnd + delta;
      const scopeEnd = fnScopeStack.length > 0 ? fnScopeStack[fnScopeStack.length - 1].endOff : len;
      if (cond.kind === 'num' && cond.n !== undefined) {
        const isTruthy = cond.n !== 0 && !Number.isNaN(cond.n);
        if (isTruthy) {
          if (delta > 0 && target <= scopeEnd && !hasLiveExternalEntry(pEnd, target, insStart)) {
            off = target;
            stack.length = 0;
          }
        } else {
          deadIfSources.add(insStart);
        }
      }
    } else if (code === 0x1C) {
      // ActionGetVariable
      const nv = pop();
      const vn = (nv.s || '').trim();
      const vnL = vn.toLowerCase();
      if (vnL === 'key' || (vnL && keyObjVars.has(vnL))) {
        push({ kind: 'keyObj', s: vn });
      } else if (vnL && keyIsDownFnVars.has(vnL)) {
        push({ kind: 'keyIsDownFn', s: vn });
      } else if (vnL && keyCodeVars.has(vnL)) {
        push({ kind: 'keyCode', s: vn });
      } else if (vnL && keyMapVars.has(vnL)) {
        push({ kind: 'keyMap', s: vn });
      } else {
        push({ kind: 'var', s: vn });
      }
    } else if (code === 0x1D || code === 0x3C) {
      // ActionSetVariable / ActionDefineLocal
      const val = pop();
      const nv = pop();
      if (nv.s) {
        const vnLower = nv.s.toLowerCase();
        if (val.kind === 'keyCode') keyCodeVars.add(vnLower);
        else keyCodeVars.delete(vnLower);
        if (val.kind === 'keyObj') keyObjVars.add(vnLower);
        else keyObjVars.delete(vnLower);
        if (val.kind === 'keyIsDownFn') keyIsDownFnVars.add(vnLower);
        else keyIsDownFnVars.delete(vnLower);
      }
    } else if (code === 0x41) {
      // ActionDefineLocal2 (declares undefined local, clearing prior taint)
      const nv = pop();
      if (nv.s) {
        const vnLower = nv.s.toLowerCase();
        keyCodeVars.delete(vnLower);
        keyObjVars.delete(vnLower);
        keyIsDownFnVars.delete(vnLower);
      }
    } else if (code === 0x87 && pStart < pEnd) {
      // ActionStoreRegister
      const rIdx = bytes[pStart];
      if (stack.length > 0) regs.set(rIdx, stack[stack.length - 1]);
      else regs.delete(rIdx);
    } else if (code === 0x4C) {
      // ActionPushDuplicate
      if (stack.length > 0) push({ ...stack[stack.length - 1] });
    } else if (code === 0x17) {
      pop();
    } else if (code === 0x4E) {
      // ActionGetMember
      const prop = pop();
      const obj = pop();
      const propL = (prop.s || '').toLowerCase();
      if (isKeyObjectItem(obj) && Object.prototype.hasOwnProperty.call(FLASH_KEY_CONSTS, propL)) {
        const kc = FLASH_KEY_CONSTS[propL];
        addConstKey(kc);
        push({ kind: 'num', n: kc });
      } else if (isKeyObjectItem(obj) && propL === 'isdown') {
        push({ kind: 'keyIsDownFn', s: 'isDown' });
      } else if (obj.kind === 'keyMap' && prop.kind === 'num' && prop.n !== undefined) {
        addPolledKey(Math.round(prop.n));
        push({ kind: 'other' });
      } else {
        push({ kind: 'other' });
      }
    } else if (code === 0x4F) {
      // ActionSetMember: pop val, pop prop, pop obj -> detect custom keyMap wrappers like keys[Key.getCode()] = true
      pop();
      const prop = pop();
      const obj = pop();
      if (prop.kind === 'keyCode' && obj.s) {
        keyMapVars.add(obj.s.toLowerCase());
        hasKeyPolling = true;
      }
    } else if (code === 0x3D) {
      // ActionCallFunction: pop fnName, pop argc, pop args[0..argc-1]
      const fnVal = pop();
      const argcVal = pop();
      const argc = Math.max(0, Math.min(16, Math.round(argcVal.n ?? 0)));
      const args: ScanItem[] = [];
      for (let a = 0; a < argc; a++) args.push(pop());
      const fnL = (fnVal.s || '').toLowerCase();
      if (fnVal.kind === 'keyIsDownFn' || (fnL && keyIsDownFnVars.has(fnL))) {
        hasKeyPolling = true;
        if (args[0]?.kind === 'num' && args[0].n !== undefined) {
          addPolledKey(Math.round(args[0].n));
        } else {
          sawDynamicKeyPoll = true;
        }
      }
      push({ kind: 'other' });
    } else if (code === 0x52) {
      // ActionCallMethod
      const mVal = pop();
      const obj = pop();
      const argcVal = pop();
      const argc = Math.max(0, Math.min(16, Math.round(argcVal.n ?? 0)));
      const args: ScanItem[] = [];
      for (let a = 0; a < argc; a++) args.push(pop());
      const mL = (mVal.s || '').toLowerCase();
      if (isKeyObjectItem(obj) && mL === 'isdown') {
        hasKeyPolling = true;
        if (args[0]?.kind === 'num' && args[0].n !== undefined) {
          addPolledKey(Math.round(args[0].n));
        } else {
          sawDynamicKeyPoll = true;
        }
        push({ kind: 'other' });
      } else if (isKeyObjectItem(obj) && (mL === 'getcode' || mL === 'getascii')) {
        hasKeyPolling = true;
        push({ kind: 'keyCode' });
      } else if (isKeyObjectItem(obj) && mL === 'addlistener') {
        hasKeyPolling = true;
        push({ kind: 'other' });
      } else {
        push({ kind: 'other' });
      }
    } else if (code === 0x0E || code === 0x49 || code === 0x66) {
      // ActionEquals / ActionEquals2 / ActionStrictEquals
      const rhs = pop();
      const lhs = pop();
      if (lhs.kind === 'keyCode' && rhs.kind === 'num' && rhs.n !== undefined) {
        addPolledKey(Math.round(rhs.n));
      } else if (rhs.kind === 'keyCode' && lhs.kind === 'num' && lhs.n !== undefined) {
        addPolledKey(Math.round(lhs.n));
      }
      push({ kind: 'other' });
    } else if (code === 0x9B || code === 0x8E) {
      // ActionDefineFunction / ActionDefineFunction2: isolate inner stack, regs, and key taint
      const codeSize = pEnd - pStart >= 2 ? (bytes[pEnd - 2] | (bytes[pEnd - 1] << 8)) : 0;
      if (codeSize > 0) {
        fnScopeStack.push({
          endOff: Math.min(len, pEnd + codeSize),
          savedRegs: new Map(regs),
          savedKeyCodeVars: new Set(keyCodeVars),
          savedKeyObjVars: new Set(keyObjVars),
          savedKeyIsDownFnVars: new Set(keyIsDownFnVars),
        });
      }
      stack.length = 0;
      regs = new Map<number, ScanItem>();
      keyCodeVars = new Set<string>();
      keyObjVars = new Set<string>();
      keyIsDownFnVars = new Set<string>();
    }
  }

  if (hasKeyPolling) {
    constKeys.forEach((spec, kc) => {
      if (!polledKeys.has(kc)) polledKeys.set(kc, spec);
    });
  }

  const keys = Array.from(polledKeys.values());
  const hasOpaqueKeyWrapper = Boolean(hasKeyPolling && (keys.length === 0 || sawDynamicKeyPoll));
  return { keys, hasKeyPolling, hasOpaqueKeyWrapper };
}

export function scanAvm1BytecodeUsedKeys(
  bytes: Uint8Array,
  options?: { skipFrameworkClasses?: boolean }
): SwfKeyBindingSpec[] {
  return inspectAvm1BytecodeKeyUsage(bytes, options).keys;
}

interface Avm1StackVal {
  kind: 'num' | 'str' | 'bool' | 'var' | 'member' | 'sexpr' | 'null' | 'func';
  numVal?: number;
  strVal?: string;
  boolVal?: boolean;
  varName?: string;
  obj?: Avm1StackVal;
  prop?: string;
  code?: string;
  bodyStartIdx?: number;
  bodyEndIdx?: number;
  funcName?: string;
}

interface Avm1DecodedIns {
  offset: number;
  endOffset: number;
  code: number;
  payload: Uint8Array;
}

export function composeAvm1When(outerW?: string, innerW?: string): string | undefined {
  if (!outerW) return innerW;
  if (!innerW) return outerW;
  if (outerW === innerW) return outerW;
  return `(and ${outerW} ${innerW})`;
}

export function negateAvm1Cond(expr: string): string {
  const trimmed = expr.trim();
  if (trimmed.startsWith('(not ') && trimmed.endsWith(')')) {
    return trimmed.slice(5, -1).trim();
  }
  return `(not ${trimmed})`;
}

export function resolvePropVarName(targetPrefix: string, rawProp: string): string | null {
  const lower = rawProp.toLowerCase();
  const suffix = FLASH_PROP_SUFFIX_MAP[lower];
  if (!suffix) return null;
  if (!targetPrefix || targetPrefix === '__root__' || targetPrefix === '_root' || targetPrefix === 'root' || targetPrefix === '_level0' || targetPrefix === '_parent' || targetPrefix === '/') {
    return `swf_${suffix}`;
  }
  return `${sanitizeAstIdent(targetPrefix)}_${suffix}`;
}

export function resolveMemberTargetName(obj: Avm1StackVal, propName: string, defaultClipPrefix: string): string {
  const pLower = propName.toLowerCase();
  const objName = obj.kind === 'var' ? (obj.varName || '') : (obj.kind === 'str' ? (obj.strVal || '') : '');
  const isRoot = objName === '_root' || objName === '_level0' || objName === 'root' || objName === '_parent' || objName === '/' || objName === '../';
  const isThis = objName === 'this' || objName === '';

  if (FLASH_PROP_SUFFIX_MAP[pLower]) {
    const clipPrefix = isThis ? defaultClipPrefix : (isRoot ? '__root__' : objName);
    return resolvePropVarName(clipPrefix, pLower) || sanitizeAstIdent(propName);
  }
  if (isRoot || isThis) {
    return sanitizeAstIdent(propName);
  }
  if (obj.kind === 'member' && obj.obj && obj.prop) {
    const base = resolveMemberTargetName(obj.obj, obj.prop, defaultClipPrefix);
    return `${base}_${sanitizeAstIdent(propName)}`;
  }
  return `${sanitizeAstIdent(objName)}_${sanitizeAstIdent(propName)}`;
}

export function avm1ValToSexpr(val: Avm1StackVal | undefined, defaultClipPrefix: string, referencedProps: Set<string>): string {
  if (!val) return '0';
  switch (val.kind) {
    case 'num':
      return Number.isFinite(val.numVal) ? String(Number(val.numVal!.toFixed(4))) : '0';
    case 'bool':
      return val.boolVal ? '1' : '0';
    case 'null':
      return '0';
    case 'str': {
      const s = String(val.strVal ?? '');
      return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
    }
    case 'var': {
      const name = val.varName || '';
      if (name === 'this') return defaultClipPrefix || 'swf';
      if (FLASH_PROP_SUFFIX_MAP[name.toLowerCase()]) {
        const mapped = resolvePropVarName(defaultClipPrefix, name.toLowerCase()) || sanitizeAstVarIdent(name);
        referencedProps.add(mapped);
        return mapped;
      }
      return sanitizeAstVarIdent(name);
    }
    case 'member': {
      const resolved = resolveMemberTargetName(val.obj!, val.prop || '', defaultClipPrefix);
      referencedProps.add(resolved);
      return resolved;
    }
    case 'sexpr':
      return val.code || '0';
    default:
      return '0';
  }
}

export function avm1ValToRawLiteral(val: Avm1StackVal | undefined): any {
  if (!val) return 0;
  if (val.kind === 'num') return val.numVal ?? 0;
  if (val.kind === 'bool') return val.boolVal ? 1 : 0;
  if (val.kind === 'str') return val.strVal ?? '';
  if (val.kind === 'null') return 0;
  return undefined;
}

let _activeSymbolicLiftRemaining = 25000;

/**
 * Full AVM1 (ActionScript 1.0 / 2.0) bytecode lifter for DoAction (Tag 12), DoInitAction (Tag 59),
 * PlaceObject2 ClipActions, and DefineButton / DefineButton2 actions.
 */
export function parseDoAction(
  reader: BitReader,
  tagEndOffset: number,
  currentFrame: number,
  context: {
    clipPrefix?: string;
    fileLength?: number;
    instanceHalfSizes?: Map<string, { hw: number; hh: number }>;
    skipSymbolicLift?: boolean;
  } = {}
): SwfActionRecord {
  const defaultClipPrefix = context.clipPrefix || '';
  const loadedByteCount = Math.max(1024, context.fileLength || 4096);
  const record: SwfActionRecord = {
    frame: currentFrame,
    gotoFrames: [],
    gotoLabels: [],
    setVariables: [],
    branches: [],
    statements: [],
    enterFrameStatements: [],
    eventHandlers: [],
    timerRequests: [],
    usedKeys: [],
    referencedProps: new Set<string>(),
    poolRequests: [],
    dragTargets: [],
    dropTargets: [],
    usesSharedObject: [],
    hasUnliftedBytecode: false,
    unliftedReasons: [],
  };

  const markUnlifted = (reason: string) => {
    record.hasUnliftedBytecode = true;
    if (record.unliftedReasons && record.unliftedReasons.length < 8 && !record.unliftedReasons.includes(reason)) {
      record.unliftedReasons.push(reason);
    }
  };

  // Pass 1: Decode instruction stream with exact byte offsets for ActionIf / ActionJump / ActionDefineFunction resolution
  const rawActionStart = reader.offset;
  if (context.skipSymbolicLift || _activeSymbolicLiftRemaining <= 0) {
    let hasAnyIns = false;
    while (reader.offset < tagEndOffset) {
      const code = reader.readUI8();
      if (code === 0) break; // ActionEnd
      hasAnyIns = true;
      if (code === 0x07) record.stops = true;
      else if (code === 0x06) record.plays = true;
      else if (code === 0x8A || code === 0x8D) record.usesPreloaderApi = true;
      if (code >= 0x80) {
        const length = reader.readUI16();
        const pStart = reader.offset;
        const pEnd = Math.min(tagEndOffset, pStart + length);
        reader.offset = pEnd;
        if ((code === 0x9B || code === 0x8E) && pEnd - pStart >= 2) {
          const codeSize = (reader.bytes[pEnd - 2] | (reader.bytes[pEnd - 1] << 8)) & 0xffff;
          reader.offset = Math.min(tagEndOffset, pEnd + codeSize);
        } else if (code === 0x8F && pEnd - pStart >= 7) {
          const trySize = (reader.bytes[pStart + 1] | (reader.bytes[pStart + 2] << 8)) & 0xffff;
          const catchSize = (reader.bytes[pStart + 3] | (reader.bytes[pStart + 4] << 8)) & 0xffff;
          const finallySize = (reader.bytes[pStart + 5] | (reader.bytes[pStart + 6] << 8)) & 0xffff;
          reader.offset = Math.min(tagEndOffset, pEnd + trySize + catchSize + finallySize);
        }
      }
    }
    if (hasAnyIns) {
      markUnlifted('symbolic-lift-budget-exceeded');
      const rawSlice = reader.sliceBytes(rawActionStart, tagEndOffset);
      if (rawSlice.length > 0) {
        record.rawBytecodeB64 = bytesToBase64(rawSlice);
        const keyInfo = inspectAvm1BytecodeKeyUsage(rawSlice);
        if (keyInfo.hasKeyPolling) record.usesRuntimeKeyboardApi = true;
        if (keyInfo.hasOpaqueKeyWrapper) record.hasOpaqueKeyWrapper = true;
        if (keyInfo.keys.length > 0) {
          record.usedKeys!.push(...keyInfo.keys);
        }
      }
    }
    return record;
  }

  const instrs: Avm1DecodedIns[] = [];
  const offsetToIdx = new Map<number, number>();
  let nestedSkipUntil = 0;
  while (reader.offset < tagEndOffset) {
    const startOff = reader.offset;
    const code = reader.readUI8();
    if (code === 0) {
      // Only treat ActionEnd (0x00) as end-of-block when outside a nested function/try body
      if (startOff >= nestedSkipUntil) break;
      continue;
    }
    let length = 0;
    if (code >= 0x80) {
      length = reader.readUI16();
    }
    const pStart = reader.offset;
    const endOff = Math.min(tagEndOffset, pStart + length);
    const payload = length > 0 ? reader.readBytes(endOff - pStart) : new Uint8Array(0);
    offsetToIdx.set(startOff, instrs.length);
    instrs.push({ offset: startOff, endOffset: endOff, code, payload });
    reader.offset = endOff;
    if ((code === 0x9B || code === 0x8E) && payload.length >= 2) {
      const codeSize = (payload[payload.length - 2] | (payload[payload.length - 1] << 8)) & 0xffff;
      nestedSkipUntil = Math.max(nestedSkipUntil, Math.min(tagEndOffset, endOff + codeSize));
    } else if (code === 0x8F && payload.length >= 7) {
      const trySize = (payload[1] | (payload[2] << 8)) & 0xffff;
      const catchSize = (payload[3] | (payload[4] << 8)) & 0xffff;
      const finallySize = (payload[5] | (payload[6] << 8)) & 0xffff;
      nestedSkipUntil = Math.max(nestedSkipUntil, Math.min(tagEndOffset, endOff + trySize + catchSize + finallySize));
    }
  }
  if (instrs.length > 0) {
    const rawSlice = reader.sliceBytes(rawActionStart, tagEndOffset);
    if (rawSlice.length > 0) {
      record.rawBytecodeB64 = bytesToBase64(rawSlice);
    }
  }

  const constantPool: string[] = [];
  const definedFunctions = new Map<string, { startIdx: number; endIdx: number }>();
  const seenKeys = new Map<number, SwfKeyBindingSpec>();
  const registerKey = (kc: number): SwfKeyBindingSpec => {
    const existing = seenKeys.get(kc);
    if (existing) return existing;
    const spec = mapFlashKeyCode(kc);
    seenKeys.set(kc, spec);
    record.usedKeys!.push(spec);
    return spec;
  };

  const getHalfSize = (clipName: string): { hw: number; hh: number } => {
    const clean = sanitizeAstIdent(clipName);
    const found = context.instanceHalfSizes?.get(clean);
    return found || { hw: 20, hh: 20 };
  };

  const isRootTargetName = (raw: string): boolean => {
    const s = raw.trim();
    return s === '_root' || s === '_level0' || s === 'root' || s === '/' || s === '../' || s === '_parent';
  };

  const resolveClipNameFromVal = (val: Avm1StackVal | undefined, curTarget: string): string => {
    if (!val) return curTarget;
    if (val.kind === 'str') {
      const s = (val.strVal || '').trim();
      if (!s || s === 'this') return curTarget;
      if (isRootTargetName(s)) return '__root__';
      return sanitizeAstIdent(s.replace(/^_root\.|^\/+/, ''));
    }
    if (val.kind === 'var') {
      const v = (val.varName || '').trim();
      if (!v || v === 'this') return curTarget;
      if (isRootTargetName(v)) return '__root__';
      return sanitizeAstIdent(v);
    }
    if (val.kind === 'member' && val.prop) {
      return sanitizeAstIdent(val.prop);
    }
    return curTarget;
  };

  const resolveByteOffsetToIdx = (targetOffset: number, fallbackIdx: number): number => {
    const direct = offsetToIdx.get(targetOffset);
    if (direct !== undefined) return direct;
    const found = instrs.findIndex((x) => x.offset >= targetOffset);
    return found === -1 ? fallbackIdx : found;
  };

  let callInlineDepth = 0;
  let evalStepBudget = Math.min(4000, Math.max(0, _activeSymbolicLiftRemaining));
  const initialEvalStepBudget = evalStepBudget;
  let evalDepth = 0;

  // Pass 2: Structured control-flow + symbolic stack evaluation
  const evalRange = (
    startIdx: number,
    endIdx: number,
    activeGuard: string | undefined,
    stack: Avm1StackVal[],
    outStmts: Avm1LiftedStatement[] = record.statements!,
    initialTargetPrefix: string = defaultClipPrefix,
    registers: Map<number, Avm1StackVal> = new Map()
  ) => {
    if (evalDepth >= 14 || evalStepBudget <= 0 || startIdx >= endIdx) return;
    evalDepth++;
    let i = startIdx;
    let curTarget = initialTargetPrefix;

    const pushStmt = (st: Avm1LiftedStatement) => {
      outStmts.push(st);
    };

    try {
    while (i < endIdx && i < instrs.length && evalStepBudget-- > 0) {
      const ins = instrs[i];
      const code = ins.code;
      const pReader = ins.payload.length > 0 ? new BitReader(ins.payload, 0) : null;

      if (code === 0x07) {
        // ActionStop
        if (!activeGuard && outStmts === record.statements) record.stops = true;
        pushStmt({ kind: 'stop', targetPrefix: curTarget || undefined, when: activeGuard });
      } else if (code === 0x06) {
        // ActionPlay
        if (outStmts === record.statements) record.plays = true;
        pushStmt({ kind: 'play', targetPrefix: curTarget || undefined, when: activeGuard });
      } else if (code === 0x04) {
        // ActionNextFrame
        pushStmt({ kind: 'nextFrame', targetPrefix: curTarget || undefined, when: activeGuard });
      } else if (code === 0x05) {
        // ActionPreviousFrame
        pushStmt({ kind: 'prevFrame', targetPrefix: curTarget || undefined, when: activeGuard });
      } else if (code === 0x8A) {
        // ActionWaitForFrame (ifFrameLoaded): mark preloader API; local SWF is 100% loaded
        record.usesPreloaderApi = true;
      } else if (code === 0x8D) {
        // ActionWaitForFrame2: mark preloader API and pop frame expression
        record.usesPreloaderApi = true;
        stack.pop();
      } else if (code === 0x8B && pReader) {
        // ActionSetTarget (tellTarget)
        const targetStr = pReader.readString().trim();
        if (!targetStr) curTarget = defaultClipPrefix;
        else if (isRootTargetName(targetStr)) curTarget = '__root__';
        else curTarget = sanitizeAstIdent(targetStr.replace(/^\/+|^_root\./, ''));
      } else if (code === 0x20) {
        // ActionSetTarget2
        const targetVal = stack.pop();
        const rawT = targetVal?.kind === 'str' ? (targetVal.strVal || '').trim() : (targetVal?.varName || '').trim();
        if (!rawT) curTarget = defaultClipPrefix;
        else if (isRootTargetName(rawT)) curTarget = '__root__';
        else curTarget = sanitizeAstIdent(rawT.replace(/^\/+|^_root\./, ''));
      } else if (code === 0x81 && pReader) {
        // ActionGotoFrame (0-based in SWF -> 1-based frame).
        // Flash AVM1 compiles gotoAndPlay(N) as ActionGotoFrame(N-1) immediately followed by ActionPlay (0x06) — fuse them!
        const frameNum = pReader.readUI16() + 1;
        const followedByPlay = (i + 1 < endIdx && i + 1 < instrs.length && instrs[i + 1].code === 0x06);
        if (followedByPlay) {
          if (outStmts === record.statements) record.plays = true;
          i++; // consume paired ActionPlay
        }
        record.gotoFrames!.push(frameNum);
        pushStmt({ kind: 'gotoFrame', targetPrefix: curTarget || undefined, frame: frameNum, play: followedByPlay, when: activeGuard });
      } else if (code === 0x8C && pReader) {
        // ActionGoToLabel (spec 0x8C). Fuse immediately following ActionPlay (0x06) for gotoAndPlay("label").
        const lbl = pReader.readString();
        const followedByPlay = (i + 1 < endIdx && i + 1 < instrs.length && instrs[i + 1].code === 0x06);
        if (followedByPlay) {
          if (outStmts === record.statements) record.plays = true;
          i++; // consume paired ActionPlay
        }
        if (lbl) {
          record.gotoLabels!.push(lbl);
          pushStmt({ kind: 'gotoLabel', targetPrefix: curTarget || undefined, label: lbl, play: followedByPlay, when: activeGuard });
        }
      } else if (code === 0x9F && pReader) {
        // ActionGotoFrame2 (spec 0x9F) OR legacy null-terminated label string (Sim 7 compatibility)
        const isLegacyAsciiLabel =
          ins.payload.length >= 2 &&
          ins.payload[ins.payload.length - 1] === 0 &&
          ins.payload.slice(0, -1).every((b) => b >= 32 && b <= 126);
        if (isLegacyAsciiLabel) {
          const lbl = pReader.readString();
          if (lbl) {
            record.gotoLabels!.push(lbl);
            pushStmt({ kind: 'gotoLabel', targetPrefix: curTarget || undefined, label: lbl, play: true, when: activeGuard });
          }
        } else {
          const flags = pReader.readUI8();
          const playFlag = (flags & 0x01) !== 0;
          const sceneBiasFlag = (flags & 0x02) !== 0;
          const sceneBias = sceneBiasFlag ? pReader.readUI16() : 0;
          const targetVal = stack.pop();
          if (targetVal?.kind === 'str' && targetVal.strVal) {
            record.gotoLabels!.push(targetVal.strVal);
            pushStmt({ kind: 'gotoLabel', targetPrefix: curTarget || undefined, label: targetVal.strVal, play: playFlag, when: activeGuard });
          } else if (targetVal?.kind === 'num') {
            const frameNum = Math.max(1, Math.round((targetVal.numVal || 1) + sceneBias));
            record.gotoFrames!.push(frameNum);
            pushStmt({ kind: 'gotoFrame', targetPrefix: curTarget || undefined, frame: frameNum, play: playFlag, when: activeGuard });
          }
        }
      } else if (code === 0x88 && pReader) {
        // ActionConstantPool
        const count = pReader.readUI16();
        constantPool.length = 0;
        for (let c = 0; c < count && pReader.offset < ins.payload.length; c++) {
          constantPool.push(pReader.readString());
        }
      } else if (code === 0x87 && pReader) {
        // ActionStoreRegister: peek top of stack and store into symbolic register (does not pop)
        const regNum = pReader.readUI8();
        if (stack.length > 0) {
          registers.set(regNum, { ...stack[stack.length - 1] });
        }
      } else if (code === 0x96 && pReader) {
        // ActionPush (types 0..9)
        while (pReader.offset < ins.payload.length) {
          const pType = pReader.readUI8();
          if (pType === 0) {
            stack.push({ kind: 'str', strVal: pReader.readString() });
          } else if (pType === 1) {
            stack.push({ kind: 'num', numVal: pReader.readFloat32() });
          } else if (pType === 2 || pType === 3) {
            stack.push({ kind: 'null' });
          } else if (pType === 4) {
            const regNum = pReader.readUI8();
            if (registers.has(regNum)) {
              stack.push({ ...registers.get(regNum)! });
            } else {
              stack.push({ kind: 'var', varName: `reg_${regNum}` });
            }
          } else if (pType === 5) {
            stack.push({ kind: 'bool', boolVal: pReader.readUI8() !== 0 });
          } else if (pType === 6) {
            stack.push({ kind: 'num', numVal: pReader.readDouble() });
          } else if (pType === 7) {
            stack.push({ kind: 'num', numVal: pReader.readSI32() });
          } else if (pType === 8) {
            const idx = pReader.readUI8();
            stack.push({ kind: 'str', strVal: constantPool[idx] ?? `str_${idx}` });
          } else if (pType === 9) {
            const idx = pReader.readUI16();
            stack.push({ kind: 'str', strVal: constantPool[idx] ?? `str_${idx}` });
          } else {
            break;
          }
        }
      } else if ((code === 0x9B && ins.payload.length >= 4 && pReader) || (code === 0x8E && pReader)) {
        // ActionDefineFunction (0x9B) / ActionDefineFunction2 (0x8E)
        const funcName = pReader.readString();
        const numParams = pReader.readUI16();
        if (code === 0x8E) {
          pReader.readUI8(); // RegisterCount
          pReader.readUI16(); // Flags
          for (let p = 0; p < numParams && pReader.offset < ins.payload.length; p++) {
            pReader.readUI8(); // Register
            pReader.readString(); // ParamName
          }
        } else {
          for (let p = 0; p < numParams && pReader.offset < ins.payload.length; p++) {
            pReader.readString(); // ParamName
          }
        }
        const codeSize = pReader.readUI16();
        const bodyEndIdx = Math.min(endIdx, resolveByteOffsetToIdx(ins.endOffset + codeSize, endIdx));
        if (funcName) {
          definedFunctions.set(funcName, { startIdx: i + 1, endIdx: bodyEndIdx });
          const lowerFn = funcName.toLowerCase();
          if (lowerFn === 'onenterframe') {
            evalRange(i + 1, bodyEndIdx, undefined, [], record.enterFrameStatements!, curTarget, new Map());
          } else if (lowerFn === 'onrelease' || lowerFn === 'onpress' || lowerFn === 'onreleaseoutside' || lowerFn === 'onmousedown') {
            const lifted: Avm1LiftedStatement[] = [];
            evalRange(i + 1, bodyEndIdx, undefined, [], lifted, curTarget, new Map());
            if (lifted.length > 0) {
              record.eventHandlers!.push({ target: curTarget || '__stage__', event: lowerFn, statements: lifted });
            }
          }
        } else {
          stack.push({ kind: 'func', bodyStartIdx: i + 1, bodyEndIdx, funcName });
        }
        i = Math.max(i + 1, bodyEndIdx);
        continue;
      } else if (code === 0x17) {
        // ActionPop
        stack.pop();
      } else if (code === 0x4C) {
        // ActionPushDuplicate
        if (stack.length > 0) stack.push({ ...stack[stack.length - 1] });
      } else if (code === 0x1C) {
        // ActionGetVariable
        const nameVal = stack.pop();
        const rawName = nameVal?.kind === 'str' ? (nameVal.strVal || '') : (nameVal?.varName || '');
        stack.push({ kind: 'var', varName: rawName });
      } else if (code === 0x1D || code === 0x3C) {
        // ActionSetVariable (0x1D) / ActionDefineLocal (0x3C): pop value, pop name
        const val = stack.pop();
        const nameVal = stack.pop();
        const rawName = nameVal?.kind === 'str' ? (nameVal.strVal || '') : (nameVal?.varName || '');
        if (rawName && val?.kind === 'func' && val.bodyStartIdx !== undefined && val.bodyEndIdx !== undefined) {
          const lowerFn = rawName.toLowerCase();
          if (lowerFn === 'onenterframe') {
            evalRange(val.bodyStartIdx, val.bodyEndIdx, undefined, [], record.enterFrameStatements!, curTarget, new Map());
          } else if (lowerFn === 'onrelease' || lowerFn === 'onpress' || lowerFn === 'onreleaseoutside' || lowerFn === 'onmousedown') {
            const lifted: Avm1LiftedStatement[] = [];
            evalRange(val.bodyStartIdx, val.bodyEndIdx, undefined, [], lifted, curTarget, new Map());
            if (lifted.length > 0) {
              record.eventHandlers!.push({ target: curTarget || '__stage__', event: lowerFn, statements: lifted });
            }
          } else {
            definedFunctions.set(rawName, { startIdx: val.bodyStartIdx, endIdx: val.bodyEndIdx });
          }
        } else if (rawName) {
          const propVar = FLASH_PROP_SUFFIX_MAP[rawName.toLowerCase()]
            ? resolvePropVarName(curTarget, rawName.toLowerCase())
            : null;
          const astVar = propVar || sanitizeAstVarIdent(rawName);
          if (propVar) record.referencedProps!.add(propVar);
          const expr = avm1ValToSexpr(val, curTarget, record.referencedProps!);
          const rawLit = avm1ValToRawLiteral(val);
          if (!activeGuard && outStmts === record.statements) {
            record.setVariables!.push({ name: astVar, value: rawLit !== undefined ? rawLit : 0 });
          } else if (!record.setVariables!.some((sv) => sv.name === astVar)) {
            record.setVariables!.push({ name: astVar, value: 0 });
          }
          pushStmt({
            kind: 'setVar',
            varName: astVar,
            expr,
            rawVal: rawLit,
            when: activeGuard,
          });
        }
      } else if (code === 0x41) {
        // ActionDefineLocal2: pop name
        const nameVal = stack.pop();
        const rawName = nameVal?.kind === 'str' ? (nameVal.strVal || '') : (nameVal?.varName || '');
        if (rawName) {
          const astVar = sanitizeAstVarIdent(rawName);
          if (!record.setVariables!.some((sv) => sv.name === astVar)) {
            record.setVariables!.push({ name: astVar, value: 0 });
          }
        }
      } else if (code === 0x4E) {
        // ActionGetMember: pop memberName, pop object
        const memberVal = stack.pop();
        const objVal = stack.pop() || { kind: 'var', varName: 'this' };
        const propName = memberVal?.kind === 'str' ? (memberVal.strVal || '') : (memberVal?.varName || '');
        const lowerProp = propName.toLowerCase();
        if (lowerProp === '_framesloaded') {
          record.usesPreloaderApi = true;
        }
        const objNameLower = (objVal.kind === 'var' ? (objVal.varName || '') : (objVal.kind === 'str' ? (objVal.strVal || '') : '')).toLowerCase();
        if (objNameLower === 'key') {
          if (Object.prototype.hasOwnProperty.call(FLASH_KEY_CONSTS, lowerProp)) {
            const kc = FLASH_KEY_CONSTS[lowerProp];
            registerKey(kc);
            stack.push({ kind: 'num', numVal: kc });
            i++;
            continue;
          }
        }
        stack.push({ kind: 'member', obj: objVal, prop: propName });
      } else if (code === 0x4F) {
        // ActionSetMember: pop value, pop memberName, pop object
        const val = stack.pop();
        const memberVal = stack.pop();
        const objVal = stack.pop() || { kind: 'var', varName: 'this' };
        const propName = memberVal?.kind === 'str' ? (memberVal.strVal || '') : (memberVal?.varName || '');
        if (propName && val?.kind === 'func' && val.bodyStartIdx !== undefined && val.bodyEndIdx !== undefined) {
          const lowerProp = propName.toLowerCase();
          const targetClip = resolveClipNameFromVal(objVal, curTarget);
          const bodyTarget = targetClip === '__root__' ? '__root__' : (targetClip || curTarget);
          if (lowerProp === 'onenterframe') {
            evalRange(val.bodyStartIdx, val.bodyEndIdx, undefined, [], record.enterFrameStatements!, bodyTarget, new Map());
          } else if (lowerProp === 'onrelease' || lowerProp === 'onpress' || lowerProp === 'onreleaseoutside' || lowerProp === 'onmousedown') {
            const lifted: Avm1LiftedStatement[] = [];
            evalRange(val.bodyStartIdx, val.bodyEndIdx, undefined, [], lifted, curTarget, new Map());
            if (lifted.length > 0) {
              const handlerTarget = (targetClip && targetClip !== '__root__') ? targetClip : '__stage__';
              record.eventHandlers!.push({ target: handlerTarget, event: lowerProp, statements: lifted });
            }
          } else {
            definedFunctions.set(propName, { startIdx: val.bodyStartIdx, endIdx: val.bodyEndIdx });
          }
        } else if (propName) {
          const astVar = resolveMemberTargetName(objVal, propName, curTarget);
          record.referencedProps!.add(astVar);
          const expr = avm1ValToSexpr(val, curTarget, record.referencedProps!);
          const rawLit = avm1ValToRawLiteral(val);
          if (!activeGuard && outStmts === record.statements && !record.setVariables!.some((sv) => sv.name === astVar)) {
            record.setVariables!.push({ name: astVar, value: rawLit !== undefined ? rawLit : 0 });
          }
          pushStmt({
            kind: 'setVar',
            varName: astVar,
            expr,
            rawVal: rawLit,
            when: activeGuard,
          });
        }
      } else if (code === 0x22) {
        // ActionGetProperty: pop propIndex, pop target
        const idxVal = stack.pop();
        const targetVal = stack.pop();
        const idxNum = idxVal?.kind === 'num' ? Math.round(idxVal.numVal || 0) : parseInt(String(idxVal?.strVal || '0'), 10);
        const propName = FLASH_PROP_INDEX_MAP[idxNum] || '_x';
        if (propName === '_framesloaded') record.usesPreloaderApi = true;
        const clipPrefix = resolveClipNameFromVal(targetVal, curTarget);
        const mapped = resolvePropVarName(clipPrefix, propName) || `${sanitizeAstIdent(clipPrefix)}_x`;
        record.referencedProps!.add(mapped);
        stack.push({ kind: 'sexpr', code: mapped });
      } else if (code === 0x23) {
        // ActionSetProperty: pop value, pop propIndex, pop target
        const val = stack.pop();
        const idxVal = stack.pop();
        const targetVal = stack.pop();
        const idxNum = idxVal?.kind === 'num' ? Math.round(idxVal.numVal || 0) : parseInt(String(idxVal?.strVal || '0'), 10);
        const propName = FLASH_PROP_INDEX_MAP[idxNum] || '_x';
        const clipPrefix = resolveClipNameFromVal(targetVal, curTarget);
        const mapped = resolvePropVarName(clipPrefix, propName) || `${sanitizeAstIdent(clipPrefix)}_x`;
        record.referencedProps!.add(mapped);
        const expr = avm1ValToSexpr(val, curTarget, record.referencedProps!);
        const rawLit = avm1ValToRawLiteral(val);
        if (!activeGuard && outStmts === record.statements && !record.setVariables!.some((sv) => sv.name === mapped)) {
          record.setVariables!.push({ name: mapped, value: rawLit !== undefined ? rawLit : 0 });
        }
        pushStmt({
          kind: 'setVar',
          varName: mapped,
          expr,
          rawVal: rawLit,
          when: activeGuard,
        });
      } else if (
        code === 0x0A || code === 0x47 || // Add / Add2
        code === 0x0B || // Subtract
        code === 0x0C || // Multiply
        code === 0x0D || // Divide
        code === 0x3F || // Modulo
        code === 0x0E || code === 0x49 || code === 0x13 || code === 0x66 || // Equals / Equals2 / StringEquals / StrictEquals
        code === 0x0F || code === 0x48 || // Less / Less2
        code === 0x67 || // Greater
        code === 0x10 || // And
        code === 0x11 || // Or
        code === 0x60 || code === 0x61 || code === 0x62 || // BitAnd / BitOr / BitXor
        code === 0x21 // StringAdd
      ) {
        const rhs = stack.pop();
        const lhs = stack.pop();
        const a = avm1ValToSexpr(lhs, curTarget, record.referencedProps!);
        const b = avm1ValToSexpr(rhs, curTarget, record.referencedProps!);
        let op = '+';
        if (code === 0x0B) op = '-';
        else if (code === 0x0C) op = '*';
        else if (code === 0x0D) op = '/';
        else if (code === 0x3F) op = '%';
        else if (code === 0x0E || code === 0x49 || code === 0x13 || code === 0x66) op = '=';
        else if (code === 0x0F || code === 0x48) op = '<';
        else if (code === 0x67) op = '>';
        else if (code === 0x10) op = 'and';
        else if (code === 0x11) op = 'or';
        else if (code === 0x60) op = 'bitand';
        else if (code === 0x61) op = 'bitor';
        else if (code === 0x62) op = 'bitxor';
        else if (code === 0x21) op = 'str';
        stack.push({ kind: 'sexpr', code: `(${op} ${a} ${b})` });
      } else if (code === 0x12) {
        // ActionNot
        const operand = stack.pop();
        const a = avm1ValToSexpr(operand, curTarget, record.referencedProps!);
        stack.push({ kind: 'sexpr', code: negateAvm1Cond(a) });
      } else if (code === 0x18) {
        // ActionToInteger
        const operand = stack.pop();
        const a = avm1ValToSexpr(operand, curTarget, record.referencedProps!);
        stack.push({ kind: 'sexpr', code: `(floor ${a})` });
      } else if (code === 0x4A) {
        // ActionToNumber (pass-through on symbolic stack)
      } else if (code === 0x50 || code === 0x51) {
        // ActionIncrement (0x50) / ActionDecrement (0x51)
        const operand = stack.pop();
        const a = avm1ValToSexpr(operand, curTarget, record.referencedProps!);
        stack.push({ kind: 'sexpr', code: `(${code === 0x50 ? '+' : '-'} ${a} 1)` });
      } else if (code === 0x30) {
        // ActionRandomNumber: pop max, push random(max)
        const maxVal = stack.pop();
        const mExpr = avm1ValToSexpr(maxVal, curTarget, record.referencedProps!);
        stack.push({ kind: 'sexpr', code: `(random ${mExpr})` });
      } else if (code === 0x24) {
        // ActionDuplicateClip (0x24): pop depth, pop target, pop source
        stack.pop(); // depth
        const targetVal = stack.pop();
        const sourceVal = stack.pop();
        const srcClip = resolveClipNameFromVal(sourceVal, curTarget);
        const poolBase = resolveClipNameFromVal(targetVal, curTarget) || `${srcClip || 'clip'}_pool`;
        record.poolRequests!.push({ sourceClip: srcClip, poolBase });
        pushStmt({ kind: 'spawnPool', sourceClip: srcClip, poolBase, when: activeGuard });
      } else if (code === 0x25) {
        // ActionRemoveClip (0x25): pop target
        const targetVal = stack.pop();
        const clipName = resolveClipNameFromVal(targetVal, curTarget);
        pushStmt({ kind: 'removePool', poolBase: clipName, when: activeGuard });
      } else if (code === 0x27) {
        // ActionStartDrag (0x27): pop target, lockCenter, constrain [, y2, x2, y1, x1]
        const tgtVal = stack.pop();
        stack.pop(); // lockCenter
        const constrainVal = stack.pop();
        const hasBounds = constrainVal && (
          (constrainVal.kind === 'num' && (constrainVal.numVal || 0) !== 0) ||
          (constrainVal.kind === 'bool' && constrainVal.boolVal === true)
        );
        if (hasBounds) {
          stack.pop(); stack.pop(); stack.pop(); stack.pop();
        }
        const dragTarget = resolveClipNameFromVal(tgtVal, curTarget);
        if (dragTarget && dragTarget !== '__root__' && !record.dragTargets!.includes(dragTarget)) {
          record.dragTargets!.push(dragTarget);
        }
        pushStmt({ kind: 'startDrag', targetPrefix: dragTarget || curTarget || undefined, dragTarget: dragTarget || curTarget || undefined, when: activeGuard });
      } else if (code === 0x28) {
        // ActionEndDrag (0x28)
        pushStmt({ kind: 'stopDrag', targetPrefix: curTarget || undefined, when: activeGuard });
      } else if (code === 0x34) {
        // ActionGetTime (0x34): elapsed milliseconds since start -> deterministic swf_elapsed_s clock
        record.referencedProps!.add('swf_elapsed_s');
        stack.push({ kind: 'sexpr', code: '(round (* swf_elapsed_s 1000))' });
      } else if (code === 0x3D || (code === 0x9B && ins.payload.length === 0)) {
        // ActionCallFunction (spec 0x3D; zero-length 0x9B legacy compat): pop funcName, pop numArgs, pop args[0..N-1]
        const funcVal = stack.pop();
        const numArgsVal = stack.pop();
        const funcName = funcVal?.kind === 'str' ? (funcVal.strVal || '') : (funcVal?.varName || '');
        const numArgs = Math.max(0, Math.min(16, Math.round(numArgsVal?.numVal ?? 0)));
        const args: Avm1StackVal[] = [];
        for (let a = 0; a < numArgs; a++) {
          args.push(stack.pop() || { kind: 'num', numVal: 0 });
        }
        handleAvm1Call(funcName, undefined, args, curTarget, activeGuard, stack, outStmts);
      } else if (code === 0x52) {
        // ActionCallMethod (spec 0x52): pop methodName, pop scriptObj, pop numArgs, pop args[0..N-1]
        const methodVal = stack.pop();
        const objVal = stack.pop();
        const numArgsVal = stack.pop();
        const methodName = methodVal?.kind === 'str' ? (methodVal.strVal || '') : (methodVal?.varName || '');
        const numArgs = Math.max(0, Math.min(16, Math.round(numArgsVal?.numVal ?? 0)));
        const args: Avm1StackVal[] = [];
        for (let a = 0; a < numArgs; a++) {
          args.push(stack.pop() || { kind: 'num', numVal: 0 });
        }
        handleAvm1Call(methodName, objVal, args, curTarget, activeGuard, stack, outStmts);
      } else if (code === 0x9D && pReader) {
        // ActionIf (0x9D): pop cond, read signed 16-bit relative byte offset
        const branchOffset = pReader.readSI16();
        const condVal = stack.pop();
        const condStr = condVal?.kind === 'str'
          ? (condVal.strVal || 'true')
          : avm1ValToSexpr(condVal, curTarget, record.referencedProps!);
        record.branches!.push({
          condition: condStr,
          target: branchOffset,
        });

        const targetOffset = ins.endOffset + branchOffset;
        if (branchOffset > 0) {
          let targetIdx = Math.min(endIdx, resolveByteOffsetToIdx(targetOffset, endIdx));

          // Check if instruction immediately before targetIdx is a forward ActionJump (0x99, if/else pattern)
          let elseEndIdx = targetIdx;
          let thenEndIdx = targetIdx;
          if (targetIdx > i + 1 && instrs[targetIdx - 1].code === 0x99 && instrs[targetIdx - 1].payload.length >= 2) {
            const jmpIns = instrs[targetIdx - 1];
            const jmpOff = new BitReader(jmpIns.payload, 0).readSI16();
            if (jmpOff > 0) {
              const afterElseOffset = jmpIns.endOffset + jmpOff;
              thenEndIdx = targetIdx - 1;
              elseEndIdx = Math.min(endIdx, resolveByteOffsetToIdx(afterElseOffset, endIdx));
            }
          }

          // Only structure into guarded rules if condStr is an S-expression / variable (not Sim 7 raw text string)
          const isExecutableCond = condVal && condVal.kind !== 'str';
          if (isExecutableCond && targetIdx > i && elseEndIdx > i && (!activeGuard || activeGuard.length < 1024)) {
            const thenGuard = composeAvm1When(activeGuard, negateAvm1Cond(condStr));
            evalRange(i + 1, thenEndIdx, thenGuard, [...stack], outStmts, curTarget, new Map(registers));
            if (elseEndIdx > targetIdx) {
              const elseGuard = composeAvm1When(activeGuard, condStr);
              evalRange(targetIdx, elseEndIdx, elseGuard, [...stack], outStmts, curTarget, new Map(registers));
            }
            i = Math.max(i + 1, elseEndIdx);
            continue;
          }
        } else if (branchOffset <= 0) {
          markUnlifted('backward-if-loop');
        }
      } else if (code === 0x99 && pReader) {
        // ActionJump (0x99): unconditional branch
        const jumpOff = pReader.readSI16();
        if (jumpOff > 0) {
          const targetOffset = ins.endOffset + jumpOff;
          const targetIdx = offsetToIdx.get(targetOffset);
          if (targetIdx !== undefined && targetIdx > i && targetIdx <= endIdx) {
            i = targetIdx;
            continue;
          }
        } else {
          markUnlifted('backward-jump-loop');
        }
      } else {
        markUnlifted(`opcode-0x${code.toString(16)}`);
      }

      i++;
    }
    } finally {
      evalDepth--;
    }
  };

  const handleAvm1Call = (
    name: string,
    objVal: Avm1StackVal | undefined,
    args: Avm1StackVal[],
    clipPrefix: string,
    activeGuard: string | undefined,
    stack: Avm1StackVal[],
    outStmts: Avm1LiftedStatement[]
  ) => {
    const objName = objVal?.kind === 'var' ? (objVal.varName || '') : (objVal?.kind === 'str' ? (objVal.strVal || '') : '');
    const objNameLower = objName.toLowerCase();
    const nameLower = name.toLowerCase();
    const fullTarget = objVal ? resolveClipNameFromVal(objVal, clipPrefix) : clipPrefix;

    // 0. Preloader byte-count queries: entire SWF binary is already 100% loaded offline in memory!
    if (nameLower === 'getbytesloaded' || nameLower === 'getbytestotal') {
      record.usesPreloaderApi = true;
      stack.push({ kind: 'num', numVal: loadedByteCount });
      return;
    }

    // 1. Key.isDown(keyCode) (case-insensitive for Flash 5/6 e.g. key.isDown(key.Right))
    if ((objNameLower === 'key' && nameLower === 'isdown') || nameLower === 'key.isdown') {
      record.usesRuntimeKeyboardApi = true;
      const kcVal = args[0];
      const kc =
        kcVal?.kind === 'num'
          ? Math.round(kcVal.numVal || 0)
          : kcVal?.kind === 'str' && /^\d+$/.test(kcVal.strVal || '')
            ? parseInt(kcVal.strVal!, 10)
            : NaN;
      if (Number.isFinite(kc) && isValidFlashGameplayKeyCode(kc)) {
        const spec = registerKey(kc);
        stack.push({ kind: 'sexpr', code: `(= ${spec.varName} 1)` });
      } else {
        record.hasOpaqueKeyWrapper = true;
        markUnlifted('dynamic-key-isdown');
        stack.push({ kind: 'num', numVal: 0 });
      }
      return;
    }

    // 2. Math.* functions (case-insensitive for Flash 5/6 e.g. math.floor)
    const mathFnMap: Record<string, string> = {
      sin: 'sin', cos: 'cos', tan: 'tan', asin: 'asin', acos: 'acos', atan: 'atan', atan2: 'atan2',
      abs: 'abs', floor: 'floor', ceil: 'ceil', round: 'round', sqrt: 'sqrt', min: 'min', max: 'max', pow: 'pow',
      random: 'random',
    };
    if (objNameLower === 'math' && mathFnMap[nameLower]) {
      const op = mathFnMap[nameLower];
      if (op === 'random') {
        stack.push({ kind: 'sexpr', code: '(random)' });
      } else {
        const argExprs = args.map((a) => avm1ValToSexpr(a, clipPrefix, record.referencedProps!));
        stack.push({ kind: 'sexpr', code: `(${op} ${argExprs.join(' ')})` });
      }
      return;
    }

    // 3. random(n)
    if (nameLower === 'random') {
      const argExpr = args[0] ? avm1ValToSexpr(args[0], clipPrefix, record.referencedProps!) : '100';
      stack.push({ kind: 'sexpr', code: `(random ${argExpr})` });
      return;
    }

    // 4. hitTest(otherClip) -> pure zero-GC AABB overlap check
    if (nameLower === 'hittest') {
      const clipA = (fullTarget && fullTarget !== '__root__') ? fullTarget : clipPrefix;
      const clipB = resolveClipNameFromVal(args[0], clipPrefix);
      if (clipA && clipB && clipB !== '__root__') {
        if (!record.dropTargets!.includes(clipB)) {
          record.dropTargets!.push(clipB);
        }
        const hsA = getHalfSize(clipA);
        const hsB = getHalfSize(clipB);
        const dxThresh = Math.max(12, Math.round(hsA.hw + hsB.hw));
        const dyThresh = Math.max(12, Math.round(hsA.hh + hsB.hh));
        record.referencedProps!.add(`${clipA}_x`);
        record.referencedProps!.add(`${clipA}_y`);
        record.referencedProps!.add(`${clipA}_visible`);
        record.referencedProps!.add(`${clipB}_x`);
        record.referencedProps!.add(`${clipB}_y`);
        record.referencedProps!.add(`${clipB}_visible`);
        stack.push({
          kind: 'sexpr',
          code: `(and (> ${clipA}_visible 0) (> ${clipB}_visible 0) (< (abs (- ${clipA}_x ${clipB}_x)) ${dxThresh}) (< (abs (- ${clipA}_y ${clipB}_y)) ${dyThresh}))`,
        });
      } else {
        stack.push({ kind: 'bool', boolVal: false });
      }
      return;
    }

    // 4b. startDrag / stopDrag -> declarative stage-drop-zone intent capture
    if (nameLower === 'startdrag') {
      const dragTarget = (fullTarget && fullTarget !== '__root__')
        ? fullTarget
        : (args[0] ? resolveClipNameFromVal(args[0], clipPrefix) : clipPrefix);
      if (dragTarget && dragTarget !== '__root__' && !record.dragTargets!.includes(dragTarget)) {
        record.dragTargets!.push(dragTarget);
      }
      outStmts.push({ kind: 'startDrag', targetPrefix: dragTarget || undefined, dragTarget: dragTarget || undefined, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }
    if (nameLower === 'stopdrag') {
      outStmts.push({ kind: 'stopDrag', targetPrefix: fullTarget || undefined, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }

    // 4b2. getTimer() / setInterval(fn, ms) / clearInterval(id) -> deterministic classroom timers
    if (nameLower === 'gettimer') {
      record.referencedProps!.add('swf_elapsed_s');
      stack.push({ kind: 'sexpr', code: '(round (* swf_elapsed_s 1000))' });
      return;
    }
    if (nameLower === 'setinterval' && args.length >= 2) {
      const fnArg = args[0];
      const msArg = args[1];
      const intervalMs = msArg?.kind === 'num' && Number.isFinite(msArg.numVal) ? Math.max(16, Math.round(msArg.numVal!)) : 0;
      let bodyStart: number | undefined;
      let bodyEnd: number | undefined;
      let resolvedName = `timer_${record.timerRequests!.length + 1}`;
      if (fnArg?.kind === 'func' && fnArg.bodyStartIdx !== undefined && fnArg.bodyEndIdx !== undefined) {
        bodyStart = fnArg.bodyStartIdx;
        bodyEnd = fnArg.bodyEndIdx;
        if (fnArg.funcName) resolvedName = sanitizeAstIdent(fnArg.funcName);
      } else {
        const lookupName = fnArg?.kind === 'var' ? (fnArg.varName || '') : (fnArg?.kind === 'str' ? (fnArg.strVal || '') : '');
        const userFnHit = lookupName ? definedFunctions.get(lookupName) : undefined;
        if (userFnHit) {
          bodyStart = userFnHit.startIdx;
          bodyEnd = userFnHit.endIdx;
          resolvedName = sanitizeAstIdent(lookupName);
        }
      }
      if (intervalMs > 0 && bodyStart !== undefined && bodyEnd !== undefined && callInlineDepth < 4) {
        const timerStmts: Avm1LiftedStatement[] = [];
        callInlineDepth++;
        evalRange(bodyStart, bodyEnd, activeGuard, [], timerStmts, fullTarget || clipPrefix, new Map());
        callInlineDepth--;
        if (timerStmts.length > 0) {
          record.timerRequests!.push({
            fnName: resolvedName,
            intervalMs,
            statements: timerStmts,
          });
          stack.push({ kind: 'num', numVal: record.timerRequests!.length });
          return;
        }
      }
    }
    if (nameLower === 'clearinterval') {
      // Classroom timers auto-clean on cartridge reset/unmount; allow clean script lift when paired with a lifted timer
      if (record.timerRequests && record.timerRequests.length > 0) {
        outStmts.push({ kind: 'setVar', varName: 'swf_timer_active', expr: '0', rawVal: 0, when: activeGuard });
        stack.push({ kind: 'null' });
        return;
      }
    }

    // 4c. SharedObject.getLocal(slotName) -> record local-save skill intent
    if (objNameLower === 'sharedobject' && nameLower === 'getlocal') {
      const rawSlot = args[0]?.kind === 'str' && args[0].strVal ? args[0].strVal.trim() : 'default';
      const cleanSlot = rawSlot.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'default';
      if (!record.usesSharedObject!.includes(cleanSlot)) {
        record.usesSharedObject!.push(cleanSlot);
      }
      markUnlifted('call:SharedObject.getLocal');
      stack.push({ kind: 'var', varName: '__shared_object__' });
      return;
    }

    // 5. Timeline control calls: gotoAndPlay, gotoAndStop, play, stop, nextFrame, prevFrame
    if (nameLower === 'gotoandplay' || nameLower === 'gotoandstop') {
      const playFlag = nameLower === 'gotoandplay';
      const target = args[0];
      if (target?.kind === 'str' && target.strVal) {
        record.gotoLabels!.push(target.strVal);
        outStmts.push({ kind: 'gotoLabel', targetPrefix: fullTarget || undefined, label: target.strVal, play: playFlag, when: activeGuard });
      } else if (target?.kind === 'num') {
        const frameNum = Math.max(1, Math.round(target.numVal || 1));
        record.gotoFrames!.push(frameNum);
        outStmts.push({ kind: 'gotoFrame', targetPrefix: fullTarget || undefined, frame: frameNum, play: playFlag, when: activeGuard });
      }
      stack.push({ kind: 'null' });
      return;
    }
    if (nameLower === 'play') {
      if (outStmts === record.statements) record.plays = true;
      outStmts.push({ kind: 'play', targetPrefix: fullTarget || undefined, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }
    if (nameLower === 'stop') {
      if (!activeGuard && outStmts === record.statements) record.stops = true;
      outStmts.push({ kind: 'stop', targetPrefix: fullTarget || undefined, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }
    if (nameLower === 'nextframe') {
      outStmts.push({ kind: 'nextFrame', targetPrefix: fullTarget || undefined, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }
    if (nameLower === 'prevframe') {
      outStmts.push({ kind: 'prevFrame', targetPrefix: fullTarget || undefined, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }

    // 6. duplicateMovieClip / attachMovie -> zero-GC compile-time clip pool
    if (nameLower === 'duplicatemovieclip' || nameLower === 'attachmovie') {
      const srcClip = resolveClipNameFromVal(args[0], clipPrefix);
      const poolBase = resolveClipNameFromVal(args[1], clipPrefix) || `${srcClip || 'proj'}_pool`;
      record.poolRequests!.push({ sourceClip: srcClip, poolBase });
      outStmts.push({ kind: 'spawnPool', sourceClip: srcClip, poolBase, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }
    if (nameLower === 'removemovieclip') {
      outStmts.push({ kind: 'removePool', poolBase: fullTarget, when: activeGuard });
      stack.push({ kind: 'null' });
      return;
    }

    // 7. Inline-lift user-defined AVM1 functions (e.g. function checkLoaded() { ... })
    const userFn = definedFunctions.get(name);
    if (userFn && callInlineDepth < 4) {
      callInlineDepth++;
      evalRange(userFn.startIdx, userFn.endIdx, activeGuard, [], outStmts, fullTarget || clipPrefix, new Map());
      callInlineDepth--;
      stack.push({ kind: 'null' });
      return;
    }

    markUnlifted(`call:${objName ? `${objName}.` : ''}${name || 'anonymous'}`);
    stack.push({ kind: 'num', numVal: 0 });
  };

  evalRange(0, instrs.length, undefined, [], record.statements!, defaultClipPrefix, new Map());
  if (instrs.length > 0) {
    const rawSliceForKeys = reader.sliceBytes(rawActionStart, tagEndOffset);
    const keyInfo = inspectAvm1BytecodeKeyUsage(rawSliceForKeys);
    if (keyInfo.hasKeyPolling) record.usesRuntimeKeyboardApi = true;
    if (keyInfo.hasOpaqueKeyWrapper) record.hasOpaqueKeyWrapper = true;
    for (const sk of keyInfo.keys) {
      registerKey(sk.keyCode);
    }
  }
  const usedSteps = Math.max(1, initialEvalStepBudget - Math.max(0, evalStepBudget));
  _activeSymbolicLiftRemaining = Math.max(0, _activeSymbolicLiftRemaining - usedSteps);
  return record;
}

/**
 * Parses SWF PlaceObject2 ClipActions (onClipEvent(load), enterFrame, keyDown, mouseDown, etc.).
 */
export function parseClipActions(
  reader: BitReader,
  tagEndOffset: number,
  swfVersion: number,
  currentFrame: number,
  clipPrefix: string,
  fileLength?: number
): SwfClipAction[] {
  const actions: SwfClipAction[] = [];
  if (reader.offset + 4 > tagEndOffset) return actions;

  reader.readUI16(); // Reserved
  if (swfVersion >= 6) reader.readUI32(); // AllEventFlags (32-bit in SWF 6+)
  else reader.readUI16(); // AllEventFlags (16-bit in SWF 5)

  while (reader.offset < tagEndOffset) {
    const prevOffset = reader.offset;
    const eventFlags = swfVersion >= 6 ? reader.readUI32() : reader.readUI16();
    if (eventFlags === 0) break;
    if (reader.offset + 4 > tagEndOffset) break;
    const actionRecordSize = reader.readUI32();
    const recordEnd = Math.min(tagEndOffset, reader.offset + actionRecordSize);

    let keyCode: number | undefined;
    if (swfVersion >= 6 && (eventFlags & 0x20000) !== 0) {
      keyCode = reader.readUI8();
    }

    const events: string[] = [];
    if (eventFlags & 0x0001) events.push('load');
    if (eventFlags & 0x0002) events.push('enterFrame');
    if (eventFlags & 0x0004) events.push('unload');
    if (eventFlags & 0x0008) events.push('mouseMove');
    if (eventFlags & 0x0010) events.push('mouseDown');
    if (eventFlags & 0x0020) events.push('mouseUp');
    if (eventFlags & 0x0040) events.push('keyDown');
    if (eventFlags & 0x0080) events.push('keyUp');
    if (eventFlags & 0x0400) events.push('press');
    if (eventFlags & 0x0800) events.push('release');
    if (eventFlags & 0x1000) events.push('releaseOutside');
    if (eventFlags & 0x2000) events.push('rollOver');
    if (eventFlags & 0x4000) events.push('rollOut');
    if (eventFlags & 0x20000) events.push('keyPress');

    const actionRecord = parseDoAction(reader, recordEnd, currentFrame, { clipPrefix, fileLength });
    actions.push({ events, eventFlags, keyCode, actionRecord });
    if (recordEnd <= prevOffset) break;
    reader.offset = recordEnd;
  }
  return actions;
}

/**
 * Parses SWF DefineButton (Tag 7) and DefineButton2 (Tag 34) state records and action handlers.
 */
export function parseDefineButton(
  reader: BitReader,
  tagEndOffset: number,
  isButton2: boolean,
  currentFrame: number,
  fileLength?: number
): SwfButtonDefinition {
  const buttonId = reader.readUI16();
  let actionOffset = 0;
  let actionOffsetBase = 0;

  if (isButton2) {
    reader.readUI8(); // Flags (TrackAsMenu bit 0)
    actionOffsetBase = reader.offset;
    actionOffset = reader.readUI16();
  }

  const records: SwfButtonRecord[] = [];
  while (reader.offset < tagEndOffset) {
    const stateFlags = reader.readUI8();
    if (stateFlags === 0) break; // ButtonEndFlag
    const characterId = reader.readUI16();
    const depth = reader.readUI16();
    const matrix = reader.readMatrix();
    let cxform: SwfColorTransform | null = null;
    if (isButton2) {
      cxform = reader.readCXForm(true);
    }
    let filters: SwfSurfaceFilter[] | undefined;
    if (isButton2 && (stateFlags & 0x10)) {
      const parsedFilters = parseSwfFilterList(reader, tagEndOffset);
      if (parsedFilters.length > 0) filters = parsedFilters;
    }
    let blendMode: number | undefined;
    if (isButton2 && (stateFlags & 0x20)) {
      blendMode = reader.readUI8(); // BlendMode
    }
    records.push({
      states: stateFlags & 0x0F,
      characterId,
      depth,
      matrix,
      cxform,
      ...(filters ? { filters } : {}),
      ...(blendMode && blendMode > 1 ? { blendMode } : {}),
    });
  }

  const actions: SwfButtonCondAction[] = [];
  if (!isButton2) {
    // DefineButton (Tag 7): remaining bytes until EndAction are click actions
    if (reader.offset < tagEndOffset) {
      const actionRecord = parseDoAction(reader, tagEndOffset, currentFrame, { fileLength });
      actions.push({
        conditionFlags: 0x0008, // OverDownToOverUp (Release)
        keyCode: 0,
        isClick: true,
        isOver: false,
        actionRecord,
      });
    }
  } else if (actionOffset > 0) {
    reader.offset = Math.min(tagEndOffset, actionOffsetBase + actionOffset);
    while (reader.offset + 4 <= tagEndOffset) {
      const condStart = reader.offset;
      const condActionSize = reader.readUI16();
      const condEnd = condActionSize === 0 ? tagEndOffset : Math.min(tagEndOffset, condStart + condActionSize);
      const condFlags = reader.readUI16();
      // SWF BUTTONCONDACTION bit layout (16-bit LE):
      // bits 0..8 = mouse transitions (bit 2 = OverUpToOverDown Press, bit 3 = OverDownToOverUp Release, bit 0 = IdleToOverUp Over)
      // bits 9..15 = CondKeyPress (7-bit Flash key code)
      const keyCode = (condFlags >> 9) & 0x7F;
      const isClick = (condFlags & 0x000C) !== 0 || (keyCode === 0 && (condFlags & 0x01FF) !== 0);
      const isOver = (condFlags & 0x0001) !== 0;
      const actionRecord = parseDoAction(reader, condEnd, currentFrame, { fileLength });
      actions.push({
        conditionFlags: condFlags,
        keyCode,
        isClick,
        isOver,
        actionRecord,
      });
      if (condActionSize === 0 || condEnd <= condStart) break;
      reader.offset = condEnd;
    }
  }

  return { buttonId, isButton2, records, actions };
}

/**
 * Parses a SWF timeline tag stream (used for DefineSprite Tag 39 child timelines).
 */
export function parseDefineSprite(
  reader: BitReader,
  tagEndOffset: number,
  swfVersion: number,
  fileLength?: number
): SwfSpriteDefinition {
  const spriteId = reader.readUI16();
  const declaredFrames = Math.max(1, reader.readUI16());

  const frames: SwfFrameSnapshot[] = [];
  const labels: { frame: number; name: string }[] = [];
  const actions: SwfActionRecord[] = [];
  const sounds: SwfStartSoundEvent[] = [];
  const activeDisplay = new Map<number, SwfDisplayEntry>();
  const depthGen = new Map<number, number>();
  let currentFrame = 1;
  let hasTimelineMotion = false;
  let sawFrameMutation = false;

  while (reader.offset + 2 <= tagEndOffset) {
    const tagStartOffset = reader.offset;
    const tagCodeAndLength = reader.readUI16();
    const tagType = tagCodeAndLength >> 6;
    let tagLength = tagCodeAndLength & 0x3F;
    if (tagLength === 0x3F) tagLength = reader.readUI32();
    const nextTagOffset = Math.min(tagEndOffset, reader.offset + tagLength);

    if (tagType === 0) {
      break;
    } else if (tagType === 1) {
      // ShowFrame: reuse previous snapshot Map on unchanged hold frames (zero allocations)
      if (!sawFrameMutation && frames.length > 0) {
        frames.push({ frame: currentFrame, entries: frames[frames.length - 1].entries });
      } else {
        const snap = new Map<number, SwfDisplayEntry>();
        activeDisplay.forEach((v, k) => snap.set(k, { ...v }));
        frames.push({ frame: currentFrame, entries: snap });
      }
      if (currentFrame > 1 && sawFrameMutation) hasTimelineMotion = true;
      sawFrameMutation = false;
      currentFrame++;
    } else if (tagType === 43) {
      const lbl = reader.readString();
      if (lbl) labels.push({ frame: currentFrame, name: lbl });
    } else if (tagType === 15) {
      const ev = parseStartSoundTag(reader.bytes, reader.offset, nextTagOffset, currentFrame);
      if (ev) sounds.push(ev);
    } else if (tagType === 12 || tagType === 59) {
      if (tagType === 59) reader.readUI16(); // DoInitAction SpriteID
      actions.push(parseDoAction(reader, nextTagOffset, currentFrame, { fileLength }));
    } else if (tagType === 4 || tagType === 26 || tagType === 70) {
      const placed = parsePlaceObjectTag(reader, tagType, nextTagOffset, swfVersion, currentFrame, fileLength);
      if (placed) {
        applyPlaceToDisplayMap(activeDisplay, placed, depthGen);
        if (currentFrame > 1) sawFrameMutation = true;
      }
    } else if (tagType === 5) {
      reader.readUI16(); // CharacterId
      const depth = reader.readUI16();
      activeDisplay.delete(depth);
      if (currentFrame > 1) sawFrameMutation = true;
    } else if (tagType === 28) {
      const depth = reader.readUI16();
      activeDisplay.delete(depth);
      if (currentFrame > 1) sawFrameMutation = true;
    }

    if (nextTagOffset <= tagStartOffset) break;
    reader.offset = nextTagOffset;
  }

  if (frames.length === 0 && activeDisplay.size > 0) {
    const snap = new Map<number, SwfDisplayEntry>();
    activeDisplay.forEach((v, k) => snap.set(k, { ...v }));
    frames.push({ frame: 1, entries: snap });
  }

  return {
    spriteId,
    frameCount: Math.max(declaredFrames, frames.length, 1),
    frames,
    labels,
    actions,
    sounds: sounds.length > 0 ? sounds : undefined,
    hasTimelineMotion: hasTimelineMotion || frames.length > 1,
  };
}

export function resetSymbolicLiftBudget(budget = 25000): void {
  _activeSymbolicLiftRemaining = budget;
}

export function parsePlaceObjectTag(
  reader: BitReader,
  tagType: number,
  tagEndOffset: number,
  swfVersion: number,
  currentFrame: number,
  fileLength?: number
): ParsedPlaceTag | null {
  if (tagType === 4) {
    const characterId = reader.readUI16();
    const depth = reader.readUI16();
    const matrix = reader.readMatrix();
    let cxform: SwfColorTransform | undefined;
    if (reader.offset < tagEndOffset) {
      cxform = reader.readCXForm(false);
    }
    return { depth, hasMove: false, characterId, matrix, cxform };
  }

  if (tagType === 26) {
    const flags = reader.readUI8();
    const depth = reader.readUI16();
    const hasMove = (flags & 0x01) !== 0;
    const hasChar = (flags & 0x02) !== 0;
    const hasMatrix = (flags & 0x04) !== 0;
    const hasColorTransform = (flags & 0x08) !== 0;
    const hasRatio = (flags & 0x10) !== 0;
    const hasName = (flags & 0x20) !== 0;
    const hasClipDepth = (flags & 0x40) !== 0;
    const hasClipActions = (flags & 0x80) !== 0;

    const characterId = hasChar ? reader.readUI16() : undefined;
    const matrix = hasMatrix ? reader.readMatrix() : undefined;
    const cxform = hasColorTransform ? reader.readCXForm(true) : undefined;
    const ratio = hasRatio ? reader.readUI16() : undefined;
    const name = hasName ? reader.readString() : undefined;
    const clipDepth = hasClipDepth ? reader.readUI16() : undefined;
    const clipPrefix = name ? sanitizeAstIdent(name) : `depth_${depth}`;
    const clipActions = hasClipActions ? parseClipActions(reader, tagEndOffset, swfVersion, currentFrame, clipPrefix, fileLength) : undefined;

    return { depth, hasMove, characterId, matrix, cxform, ratio, name, clipDepth, clipActions };
  }

  if (tagType === 70) {
    const flags1 = reader.readUI8();
    const flags2 = reader.readUI8();
    const depth = reader.readUI16();
    const hasMove = (flags1 & 0x01) !== 0;
    const hasChar = (flags1 & 0x02) !== 0;
    const hasMatrix = (flags1 & 0x04) !== 0;
    const hasColorTransform = (flags1 & 0x08) !== 0;
    const hasRatio = (flags1 & 0x10) !== 0;
    const hasName = (flags1 & 0x20) !== 0;
    const hasClipDepth = (flags1 & 0x40) !== 0;
    const hasClipActions = (flags1 & 0x80) !== 0;
    const hasFilterList = (flags2 & 0x01) !== 0;
    const hasBlendMode = (flags2 & 0x02) !== 0;
    const hasCacheAsBitmap = (flags2 & 0x04) !== 0;
    const hasClassName = (flags2 & 0x08) !== 0;
    const hasImage = (flags2 & 0x10) !== 0;
    const hasVisible = (flags2 & 0x20) !== 0;
    const hasOpaqueBg = (flags2 & 0x40) !== 0;

    if (hasClassName || (hasImage && hasChar)) {
      reader.readString(); // ClassName
    }
    const characterId = hasChar ? reader.readUI16() : undefined;
    const matrix = hasMatrix ? reader.readMatrix() : undefined;
    const cxform = hasColorTransform ? reader.readCXForm(true) : undefined;
    const ratio = hasRatio ? reader.readUI16() : undefined;
    const name = hasName ? reader.readString() : undefined;
    const clipDepth = hasClipDepth ? reader.readUI16() : undefined;
    const filters = hasFilterList ? parseSwfFilterList(reader, tagEndOffset) : undefined;
    const blendMode = hasBlendMode ? reader.readUI8() : undefined;
    if (hasCacheAsBitmap) reader.readUI8();
    const visible = hasVisible ? reader.readUI8() !== 0 : undefined;
    if (hasOpaqueBg) reader.readRGBA(true);
    const clipPrefix = name ? sanitizeAstIdent(name) : `depth_${depth}`;
    const clipActions = hasClipActions ? parseClipActions(reader, tagEndOffset, swfVersion, currentFrame, clipPrefix, fileLength) : undefined;

    return {
      depth,
      hasMove,
      characterId,
      matrix,
      cxform,
      filters: filters && filters.length > 0 ? filters : undefined,
      blendMode,
      visible,
      ratio,
      name,
      clipDepth,
      clipActions,
    };
  }

  return null;
}

export function applyPlaceToDisplayMap(
  activeDisplay: Map<number, SwfDisplayEntry>,
  placed: ParsedPlaceTag,
  depthGen?: Map<number, number>
): void {
  const existing = activeDisplay.get(placed.depth);
  const allocateGen = (): number | undefined => {
    if (!depthGen) return undefined;
    const prev = depthGen.get(placed.depth);
    const next = prev === undefined ? 0 : prev + 1;
    depthGen.set(placed.depth, next);
    return next;
  };
  if (existing && (placed.hasMove || placed.characterId === undefined)) {
    // SWF spec: PlaceObject2/3 with hasMove=1 and hasCharacter=1 replaces the instance at depth
    // (advancing placementGen), while inheriting unspecified properties; hasCharacter=0 modifies in place.
    const nextGen = placed.characterId !== undefined ? allocateGen() : existing.placementGen;
    activeDisplay.set(placed.depth, {
      depth: placed.depth,
      characterId: placed.characterId !== undefined ? placed.characterId : existing.characterId,
      matrix: placed.matrix !== undefined ? placed.matrix : existing.matrix,
      cxform: placed.cxform !== undefined ? placed.cxform : existing.cxform,
      filters: placed.filters !== undefined ? placed.filters : existing.filters,
      blendMode: placed.blendMode !== undefined ? placed.blendMode : existing.blendMode,
      visible: placed.visible !== undefined ? placed.visible : existing.visible,
      ratio: placed.ratio !== undefined ? placed.ratio : existing.ratio,
      name: placed.name !== undefined ? placed.name : existing.name,
      clipDepth: placed.clipDepth !== undefined ? placed.clipDepth : existing.clipDepth,
      clipActions: placed.clipActions !== undefined ? placed.clipActions : existing.clipActions,
      placementGen: nextGen,
    });
  } else if (placed.characterId !== undefined) {
    activeDisplay.set(placed.depth, {
      depth: placed.depth,
      characterId: placed.characterId,
      matrix: placed.matrix || null,
      cxform: placed.cxform || null,
      filters: placed.filters,
      blendMode: placed.blendMode,
      visible: placed.visible,
      ratio: placed.ratio,
      name: placed.name,
      clipDepth: placed.clipDepth,
      clipActions: placed.clipActions,
      placementGen: allocateGen(),
    });
  }
}

/**
 * Lightweight, strictly bounds-checked ABC header + class trait summarizer.
 * Extracts class names, superclasses, and instance slot/method blueprints for
 * Run-to-Convert distillation and Importer diagnostics without executing code.
 */
export function summarizeAbcTraits(abcBytes: Uint8Array): SwfAbcTraitSummary[] {
  const summaries: SwfAbcTraitSummary[] = [];
  if (!abcBytes || abcBytes.length < 8) return summaries;
  let pos = 0;
  const len = abcBytes.length;

  const readU8 = (): number => (pos < len ? abcBytes[pos++] : 0);
  const readU16 = (): number => {
    if (pos + 2 > len) { pos = len; return 0; }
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
  const skipBytes = (n: number) => {
    pos = Math.min(len, pos + Math.max(0, n));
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
    if (major < 46 || major > 47 || minor > 32) return summaries;

    // 1. Constant pool
    const intCount = readU30();
    for (let i = 1; i < intCount && pos < len; i++) readU30();
    const uintCount = readU30();
    for (let i = 1; i < uintCount && pos < len; i++) readU30();
    const doubleCount = readU30();
    if (doubleCount > 1) skipBytes((doubleCount - 1) * 8);

    const strCount = Math.min(readU30(), 65536);
    const strings: string[] = [''];
    for (let i = 1; i < strCount && pos < len; i++) {
      const sLen = readU30();
      strings.push(readUtf8(sLen));
    }

    const nsCount = Math.min(readU30(), 65536);
    const namespaces: string[] = [''];
    for (let i = 1; i < nsCount && pos < len; i++) {
      readU8(); // kind
      const nameIdx = readU30();
      namespaces.push(strings[nameIdx] || '');
    }

    const nsSetCount = Math.min(readU30(), 65536);
    for (let i = 1; i < nsSetCount && pos < len; i++) {
      const cnt = readU30();
      for (let j = 0; j < cnt && pos < len; j++) readU30();
    }

    const mnCount = Math.min(readU30(), 65536);
    const multinames: string[] = ['*'];
    for (let i = 1; i < mnCount && pos < len; i++) {
      const kind = readU8();
      if (kind === 0x07 || kind === 0x0d) {
        // QName / QNameA
        const nsIdx = readU30();
        const nameIdx = readU30();
        const ns = namespaces[nsIdx] || '';
        const nm = strings[nameIdx] || '';
        multinames.push(ns ? `${ns}.${nm}` : nm);
      } else if (kind === 0x0f || kind === 0x10) {
        // RTQName / RTQNameA
        const nameIdx = readU30();
        multinames.push(strings[nameIdx] || '');
      } else if (kind === 0x11 || kind === 0x12) {
        multinames.push('*');
      } else if (kind === 0x09 || kind === 0x0e) {
        // Multiname / MultinameA
        const nameIdx = readU30();
        readU30(); // ns_set
        multinames.push(strings[nameIdx] || '');
      } else if (kind === 0x1b || kind === 0x1c) {
        // MultinameL / MultinameLA
        readU30(); // ns_set
        multinames.push('*');
      } else if (kind === 0x1d) {
        // TypeName (Vector.<T>)
        const qn = readU30();
        const pCount = readU30();
        for (let p = 0; p < pCount && pos < len; p++) readU30();
        multinames.push(multinames[qn] || 'Vector');
      } else {
        break;
      }
    }

    // 2. method_info
    const methodCount = Math.min(readU30(), 65536);
    const methodReturnTypes: string[] = [];
    for (let i = 0; i < methodCount && pos < len; i++) {
      const paramCount = readU30();
      const returnTypeIdx = readU30();
      methodReturnTypes.push(multinames[returnTypeIdx] || '*');
      for (let p = 0; p < paramCount && pos < len; p++) readU30();
      readU30(); // name
      const flags = readU8();
      if (flags & 0x08) {
        // HAS_OPTIONAL
        const optCount = readU30();
        for (let o = 0; o < optCount && pos < len; o++) {
          readU30();
          readU8();
        }
      }
      if (flags & 0x80) {
        // HAS_PARAM_NAMES
        for (let p = 0; p < paramCount && pos < len; p++) readU30();
      }
    }

    // 3. metadata_info
    const metaCount = Math.min(readU30(), 65536);
    for (let i = 0; i < metaCount && pos < len; i++) {
      readU30(); // name
      const itemCount = readU30();
      for (let k = 0; k < itemCount && pos < len; k++) {
        readU30();
        readU30();
      }
    }

    // 4. instance_info (classes)
    const classCount = Math.min(readU30(), 1024);
    for (let i = 0; i < classCount && pos < len; i++) {
      const nameIdx = readU30();
      const superIdx = readU30();
      const flags = readU8();
      if (flags & 0x08) readU30(); // protectedNs
      const ifaceCount = readU30();
      for (let k = 0; k < ifaceCount && pos < len; k++) readU30();
      readU30(); // iinit
      const traitCount = Math.min(readU30(), 512);
      const slots: Array<{ name: string; type: string; kind: string }> = [];
      const methods: Array<{ name: string; returnType: string }> = [];
      for (let t = 0; t < traitCount && pos < len; t++) {
        const tNameIdx = readU30();
        const tKindByte = readU8();
        const tKind = tKindByte & 0x0f;
        const tAttrs = (tKindByte >> 4) & 0x0f;
        const tName = multinames[tNameIdx] || '';
        if (tKind === 0 || tKind === 6) {
          // Slot / Const
          readU30(); // slot_id
          const typeIdx = readU30();
          const vindex = readU30();
          if (vindex !== 0) readU8(); // vkind
          if (tName && slots.length < 32) {
            slots.push({ name: tName, type: multinames[typeIdx] || '*', kind: tKind === 6 ? 'const' : 'var' });
          }
        } else if (tKind === 1 || tKind === 2 || tKind === 3) {
          // Method / Getter / Setter
          readU30(); // disp_id
          const mIdx = readU30();
          if (tName && methods.length < 32) {
            methods.push({ name: tName, returnType: methodReturnTypes[mIdx] || '*' });
          }
        } else if (tKind === 4 || tKind === 5) {
          // Class / Function
          readU30();
          readU30();
        }
        if (tAttrs & 0x04) {
          // ATTR_Metadata
          const mc = readU30();
          for (let m = 0; m < mc && pos < len; m++) readU30();
        }
      }
      const clsName = multinames[nameIdx] || `Class_${i}`;
      const superName = multinames[superIdx] || '';
      if (summaries.length < 64) {
        summaries.push({ name: clsName, superName, slots, methods });
      }
    }
  } catch {
    // Graceful truncation guard — return any classes parsed so far
  }

  return summaries;
}

/**
 * Lightweight, strictly bounds-checked AS3 ABC method_body keyCode literal scanner.
 * Recovers gameplay keycodes from `e.keyCode == 37` / `switch (e.keyCode)` comparisons
 * even when an AS3 SWF omits `flash.ui.Keyboard` constants or obfuscates class/method names.
 */
function scanAbcMethodBodiesForKeyCodes(abcBytes: Uint8Array): { keyCodes: number[]; sawKeyCodeProp: boolean; hasObfuscatedNames: boolean } {
  const found = new Set<number>();
  let sawKeyCodeProp = false;
  let hasObfuscatedNames = false;
  if (!abcBytes || abcBytes.length < 16) return { keyCodes: [], sawKeyCodeProp, hasObfuscatedNames };

  let pos = 0;
  const len = abcBytes.length;
  const readU8 = (): number => (pos < len ? abcBytes[pos++] : 0);
  const readU16 = (): number => {
    if (pos + 2 > len) { pos = len; return 0; }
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
        if (shift < 32 && (b & 0x40)) result |= (~0 << shift);
        break;
      }
    }
    return result | 0;
  };
  const skipBytes = (n: number) => { pos = Math.min(len, pos + Math.max(0, n)); };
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
  const skipTraits = () => {
    const tCount = Math.min(readU30(), 2048);
    for (let t = 0; t < tCount && pos < len; t++) {
      readU30(); // name
      const kb = readU8();
      const kind = kb & 0x0f;
      const attrs = (kb >> 4) & 0x0f;
      if (kind === 0 || kind === 6) {
        readU30();
        readU30();
        const vi = readU30();
        if (vi !== 0) readU8();
      } else if (kind === 1 || kind === 2 || kind === 3 || kind === 4 || kind === 5) {
        readU30();
        readU30();
      }
      if (attrs & 0x04) {
        const mc = Math.min(readU30(), 256);
        for (let m = 0; m < mc && pos < len; m++) readU30();
      }
    }
  };

  try {
    const minor = readU16();
    const major = readU16();
    if (major < 46 || major > 47 || minor > 32) return { keyCodes: [], sawKeyCodeProp, hasObfuscatedNames };

    const ints: number[] = [0];
    const intCount = Math.min(readU30(), 65536);
    for (let i = 1; i < intCount && pos < len; i++) ints.push(readS32());

    const uints: number[] = [0];
    const uintCount = Math.min(readU30(), 65536);
    for (let i = 1; i < uintCount && pos < len; i++) uints.push(readU30());

    const doubleCount = Math.min(readU30(), 65536);
    if (doubleCount > 1) skipBytes((doubleCount - 1) * 8);

    const strings: string[] = [''];
    const strCount = Math.min(readU30(), 65536);
    let obfuscatedCount = 0;
    for (let i = 1; i < strCount && pos < len; i++) {
      const s = readUtf8(readU30());
      strings.push(s);
      if (s.length >= 2 && /[\x01-\x08\x0e-\x1f\u00a7]/.test(s)) obfuscatedCount++;
    }
    if (obfuscatedCount >= 3) hasObfuscatedNames = true;

    const nsCount = Math.min(readU30(), 65536);
    for (let i = 1; i < nsCount && pos < len; i++) { readU8(); readU30(); }

    const nsSetCount = Math.min(readU30(), 65536);
    for (let i = 1; i < nsSetCount && pos < len; i++) {
      const cnt = Math.min(readU30(), 1024);
      for (let j = 0; j < cnt && pos < len; j++) readU30();
    }

    const mnCount = Math.min(readU30(), 65536);
    const keyCodeMultinames = new Set<number>();
    const mnLocalNames: string[] = [''];
    for (let i = 1; i < mnCount && pos < len; i++) {
      const kind = readU8();
      let nm = '';
      if (kind === 0x07 || kind === 0x0d) {
        readU30();
        nm = strings[readU30()] || '';
      } else if (kind === 0x0f || kind === 0x10) {
        nm = strings[readU30()] || '';
      } else if (kind === 0x11 || kind === 0x12) {
        nm = '*';
      } else if (kind === 0x09 || kind === 0x0e) {
        nm = strings[readU30()] || '';
        readU30();
      } else if (kind === 0x1b || kind === 0x1c) {
        readU30();
        nm = '*';
      } else if (kind === 0x1d) {
        readU30();
        const pc = Math.min(readU30(), 32);
        for (let p = 0; p < pc && pos < len; p++) readU30();
        nm = 'Vector';
      } else {
        return { keyCodes: [], sawKeyCodeProp, hasObfuscatedNames };
      }
      mnLocalNames.push(nm);
      if (nm === 'keyCode' || nm === 'charCode') {
        keyCodeMultinames.add(i);
        sawKeyCodeProp = true;
      }
    }

    if (keyCodeMultinames.size === 0) {
      return { keyCodes: [], sawKeyCodeProp, hasObfuscatedNames };
    }

    // Skip method_info
    const methodCount = Math.min(readU30(), 65536);
    for (let i = 0; i < methodCount && pos < len; i++) {
      const pc = readU30();
      readU30();
      for (let p = 0; p < pc && pos < len; p++) readU30();
      readU30();
      const fl = readU8();
      if (fl & 0x08) {
        const oc = Math.min(readU30(), 256);
        for (let o = 0; o < oc && pos < len; o++) { readU30(); readU8(); }
      }
      if (fl & 0x80) {
        for (let p = 0; p < pc && pos < len; p++) readU30();
      }
    }
    // Skip metadata_info
    const metaCount = Math.min(readU30(), 65536);
    for (let i = 0; i < metaCount && pos < len; i++) {
      readU30();
      const ic = Math.min(readU30(), 512);
      for (let k = 0; k < ic && pos < len; k++) { readU30(); readU30(); }
    }
    // Skip instance_info + class_info
    const classCount = Math.min(readU30(), 4096);
    for (let i = 0; i < classCount && pos < len; i++) {
      readU30(); readU30();
      const fl = readU8();
      if (fl & 0x08) readU30();
      const ifc = Math.min(readU30(), 256);
      for (let k = 0; k < ifc && pos < len; k++) readU30();
      readU30();
      skipTraits();
    }
    for (let i = 0; i < classCount && pos < len; i++) {
      readU30();
      skipTraits();
    }
    // Skip script_info
    const scriptCount = Math.min(readU30(), 4096);
    for (let i = 0; i < scriptCount && pos < len; i++) {
      readU30();
      skipTraits();
    }

    // Walk method_body_info
    const bodyCount = Math.min(readU30(), 8192);
    let totalSteps = 0;
    const MAX_ABC_SCAN_STEPS = 25000;

    for (let b = 0; b < bodyCount && pos < len && totalSteps < MAX_ABC_SCAN_STEPS; b++) {
      readU30(); // method
      readU30(); // max_stack
      readU30(); // local_count
      readU30(); // init_scope_depth
      readU30(); // max_scope_depth
      const codeLen = readU30();
      const codeStart = pos;
      const codeEnd = Math.min(len, codeStart + codeLen);
      pos = codeEnd;

      // Skip exception_info and traits
      const excCount = Math.min(readU30(), 512);
      for (let e = 0; e < excCount && pos < len; e++) {
        readU30(); readU30(); readU30(); readU30(); readU30();
      }
      skipTraits();

      // Quick check: scan this body's bytecode only if codeLen is reasonable
      if (codeLen === 0 || codeLen > 65536) continue;

      type AbcItem = { kind: 'keyCode' | 'num' | 'other'; n?: number };
      const st: AbcItem[] = [];
      const locals = new Map<number, AbcItem>();
      const popA = (): AbcItem => (st.length > 0 ? st.pop()! : { kind: 'other' });
      const pushA = (it: AbcItem) => { if (st.length > 32) st.shift(); st.push(it); };

      let cp = codeStart;
      const rU8 = () => (cp < codeEnd ? abcBytes[cp++] : 0);
      const rU30 = () => {
        let r = 0; let sh = 0;
        for (let k = 0; k < 5 && cp < codeEnd; k++) {
          const v = abcBytes[cp++];
          r |= (v & 0x7f) << sh;
          if ((v & 0x80) === 0) break;
          sh += 7;
        }
        return r >>> 0;
      };
      const rS24 = () => { cp = Math.min(codeEnd, cp + 3); };

      while (cp < codeEnd && totalSteps < MAX_ABC_SCAN_STEPS) {
        totalSteps++;
        const op = rU8();
        if (op === 0x24) {
          // pushbyte
          const v = rU8();
          pushA({ kind: 'num', n: v >= 128 ? v - 256 : v });
        } else if (op === 0x25) {
          // pushshort
          pushA({ kind: 'num', n: rU30() });
        } else if (op === 0x2D) {
          // pushint
          const idx = rU30();
          pushA({ kind: 'num', n: ints[idx] ?? 0 });
        } else if (op === 0x2E) {
          // pushuint
          const idx = rU30();
          pushA({ kind: 'num', n: uints[idx] ?? 0 });
        } else if (op === 0x66 || op === 0x60) {
          // getproperty / getlex
          const mn = rU30();
          if (op === 0x66) popA();
          if (keyCodeMultinames.has(mn)) {
            pushA({ kind: 'keyCode' });
          } else {
            const localNm = mnLocalNames[mn] || '';
            const kc = localNm === localNm.toUpperCase() && localNm.length >= 2 ? FLASH_KEY_CONSTS[localNm.toLowerCase()] : undefined;
            if (kc !== undefined) pushA({ kind: 'num', n: kc });
            else pushA({ kind: 'other' });
          }
        } else if (op === 0x62) {
          // getlocal
          pushA(locals.get(rU30()) || { kind: 'other' });
        } else if (op === 0x63) {
          // setlocal
          locals.set(rU30(), popA());
        } else if (op >= 0xD0 && op <= 0xD3) {
          // getlocal_0..3
          pushA(locals.get(op - 0xD0) || { kind: 'other' });
        } else if (op >= 0xD4 && op <= 0xD7) {
          // setlocal_0..3
          locals.set(op - 0xD4, popA());
        } else if (op === 0x2A) {
          // dup
          if (st.length > 0) pushA({ ...st[st.length - 1] });
        } else if (op === 0x29) {
          // pop
          popA();
        } else if (op === 0x13 || op === 0x14 || op === 0x19 || op === 0x1A || op === 0xAB || op === 0xAC) {
          // ifeq / ifne / ifstricteq / ifstrictne / equals / strictequals
          if (op <= 0x1A) rS24();
          const rhs = popA();
          const lhs = popA();
          if (lhs.kind === 'keyCode' && rhs.kind === 'num' && rhs.n !== undefined && isValidFlashGameplayKeyCode(rhs.n)) {
            found.add(Math.round(rhs.n));
          } else if (rhs.kind === 'keyCode' && lhs.kind === 'num' && lhs.n !== undefined && isValidFlashGameplayKeyCode(lhs.n)) {
            found.add(Math.round(lhs.n));
          }
          if (op >= 0xAB) pushA({ kind: 'other' });
        } else if (
          op === 0x0C || op === 0x0D || op === 0x0E || op === 0x0F || op === 0x10 || op === 0x11 ||
          op === 0x12 || op === 0x15 || op === 0x16 || op === 0x17 || op === 0x18
        ) {
          rS24();
          st.length = 0;
        } else if (op === 0x1B) {
          // lookupswitch
          rS24();
          const maxCase = Math.min(rU30(), 512);
          for (let c = 0; c <= maxCase && cp < codeEnd; c++) rS24();
          st.length = 0;
        } else if (op === 0x46 || op === 0x4A || op === 0x4C || op === 0x4E || op === 0x4F) {
          // callproperty / constructprop / callproplex / callsupervoid / callpropvoid (u30 mn, u30 argc)
          rU30(); rU30();
          st.length = 0;
        } else if (op === 0x41 || op === 0x42 || op === 0x49) {
          // call / construct / constructsuper (u30 argc)
          rU30();
          st.length = 0;
        } else if (op === 0x43 || op === 0x44) {
          // callmethod / callstatic (u30 idx, u30 argc)
          rU30(); rU30();
          st.length = 0;
        } else if (op === 0x45 || op === 0x4B) {
          // callsuper / callsuperid (u30 mn, u30 argc)
          rU30(); rU30();
          st.length = 0;
        } else if (
          op === 0x04 || op === 0x05 || op === 0x06 || op === 0x08 || op === 0x2C || op === 0x2F ||
          op === 0x31 || op === 0x40 || op === 0x55 || op === 0x56 || op === 0x58 || op === 0x59 ||
          op === 0x5D || op === 0x5E || op === 0x61 || op === 0x65 || op === 0x68 || op === 0x6A ||
          op === 0x6C || op === 0x6D || op === 0x6E || op === 0x6F || op === 0x80 || op === 0x86 ||
          op === 0x92 || op === 0x94 || op === 0xB2 || op === 0xC2 || op === 0xC3 || op === 0xF0 || op === 0xF1
        ) {
          rU30();
        } else if (op === 0x09 || op === 0x20 || op === 0x21 || op === 0x26 || op === 0x27 || op === 0x28 || op === 0x30 || op === 0x47 || op === 0x48 || op === 0x1D || op === 0x73 || op === 0x74 || op === 0x75 || op === 0x76 || op === 0x70 || op === 0xA0 || op === 0xA1 || op === 0xA2 || op === 0xA3 || op === 0xA4 || op === 0x90 || op === 0x91 || op === 0x93 || op === 0x96 || op === 0xA8 || op === 0xA9 || op === 0xAA || op === 0xAD || op === 0xAE || op === 0xAF || op === 0xB0 || op === 0xC5 || op === 0xC6 || op === 0xC7) {
          // 0-operand common opcodes
        } else {
          // Unknown/rare opcode: stop scanning this method body safely rather than desyncing
          break;
        }
      }
    }
  } catch {}

  return { keyCodes: Array.from(found), sawKeyCodeProp, hasObfuscatedNames };
}

/**
 * Extracts ActionScript 3.0 bytecode from DoABCDefine (Tag 72) and DoABC2 (Tag 82) tags.
 */
export function parseDoABC(
  reader: BitReader,
  tagType: number,
  tagEndOffset: number,
  currentFrame: number
): { record: SwfActionRecord; block?: SwfAbcBlock; byteLength: number; traits: SwfAbcTraitSummary[]; signals: string[] } {
  const record: SwfActionRecord = {
    frame: currentFrame,
    gotoFrames: [],
    gotoLabels: [],
    setVariables: [],
    branches: [],
    statements: [],
    enterFrameStatements: [],
    eventHandlers: [],
    usedKeys: [],
    referencedProps: new Set<string>(),
    poolRequests: [],
  };

  let flags = 0;
  let name = '';
  let block: SwfAbcBlock | undefined;
  let byteLength = 0;
  let traits: SwfAbcTraitSummary[] = [];
  const signalSet = new Set<string>();

  try {
    // Tag 82 (DoABC2) carries UI32 flags + NUL-terminated name before raw ABC bytes;
    // Tag 72 (DoABCDefine) starts directly with the raw ABC header (minor/major u16).
    if (tagType === 82) {
      flags = reader.readUI32();
      name = reader.readString();
    }

    const remainingBytes = reader.readBytes(Math.max(0, tagEndOffset - reader.offset));
    byteLength = remainingBytes.length;
    if (remainingBytes.length >= 4) {
      block = {
        n: name || `abc_${currentFrame}`,
        f: flags,
        b64: bytesToBase64(remainingBytes),
      };
      traits = summarizeAbcTraits(remainingBytes);
    }

    let str = '';
    const strings: string[] = [];
    for (let i = 0; i < remainingBytes.length; i++) {
      const b = remainingBytes[i];
      if (b >= 32 && b <= 126) {
        str += String.fromCharCode(b);
      } else {
        if (str.length >= 2) strings.push(str);
        str = '';
      }
    }
    if (str.length >= 2) strings.push(str);

    const knownLabels = ['start', 'intro', 'step1', 'step2', 'step3', 'quiz', 'result', 'win', 'reset', 'game', 'play'];
    const abcSignalPatterns: Array<[string, RegExp]> = [
      ['MouseEvent', /\bMouseEvent\b/],
      ['KeyboardEvent', /\bKeyboardEvent\b/],
      ['ENTER_FRAME', /\b(?:ENTER_FRAME|enterFrame)\b/],
      ['startDrag', /\b(?:startDrag|stopDrag)\b/],
      ['hitTest', /\b(?:hitTestObject|hitTestPoint)\b/],
      ['atan2', /\batan2\b/],
      ['mouseXY', /\b(?:mouseX|mouseY)\b/],
      ['SharedObject', /\bSharedObject\b/],
      ['scrollRect', /\bscrollRect\b/],
      ['ColorTransform', /\bColorTransform\b/],
      ['TextField', /\bTextField\b/],
      ['loadBytes', /\bloadBytes\b/],
      ['PackedSWF', /\b(?:MochiCrypt|DoSWF|SecureSWF|SWFEncrypt|Kindisoft|Amayeta)\b/i],
    ];
    for (const s of strings) {
      if (knownLabels.includes(s.toLowerCase())) {
        record.gotoLabels!.push(s);
      } else if (['score', 'level', 'count', 'energy', 'velocity', 'temp', 'time'].includes(s.toLowerCase())) {
        record.setVariables!.push({ name: s, value: 0 });
      }
      for (let pi = 0; pi < abcSignalPatterns.length; pi++) {
        if (abcSignalPatterns[pi][1].test(s)) {
          signalSet.add(abcSignalPatterns[pi][0]);
        }
      }
    }

    const seenAs3Keys = new Set<number>();
    const hasFlashUiKeyboard =
      strings.includes('Keyboard') && (strings.includes('flash.ui') || signalSet.has('KeyboardEvent'));
    if (hasFlashUiKeyboard) {
      for (const s of strings) {
        if (s === s.toUpperCase() && s.length >= 2) {
          const kc = FLASH_KEY_CONSTS[s.toLowerCase()];
          if (kc !== undefined && !seenAs3Keys.has(kc)) {
            seenAs3Keys.add(kc);
            record.usedKeys!.push(mapFlashKeyCode(kc));
          }
        }
      }
    }

    // Scan actual ABC method_body bytecode for `e.keyCode == <num>` comparisons (works even without
    // flash.ui.Keyboard constants or when class/method identifiers are obfuscated).
    if (remainingBytes.length >= 16) {
      const abcScan = scanAbcMethodBodiesForKeyCodes(remainingBytes);
      if (abcScan.hasObfuscatedNames) signalSet.add('ObfuscatedABC');
      if (abcScan.sawKeyCodeProp || signalSet.has('KeyboardEvent') || hasFlashUiKeyboard) {
        record.usesRuntimeKeyboardApi = true;
      }
      for (const kc of abcScan.keyCodes) {
        if (!seenAs3Keys.has(kc)) {
          seenAs3Keys.add(kc);
          record.usedKeys!.push(mapFlashKeyCode(kc));
        }
      }
      if (record.usesRuntimeKeyboardApi && seenAs3Keys.size === 0) {
        record.hasOpaqueKeyWrapper = true;
      }
    } else if (signalSet.has('KeyboardEvent') || hasFlashUiKeyboard) {
      record.usesRuntimeKeyboardApi = true;
      if (seenAs3Keys.size === 0) record.hasOpaqueKeyWrapper = true;
    }
  } catch {}

  return { record, block, byteLength, traits, signals: Array.from(signalSet) };
}
