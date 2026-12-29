/**
 * src/utils/swf/swfAvm1KeyScanner.ts
 *
 * Control-flow-aware AVM1 bytecode key-usage inspector & Flash key constant tables.
 */

import { mapFlashKeyCode } from "./swfBinaryReader";
import type { SwfKeyBindingSpec } from "./swfTypes";

export const FLASH_KEY_CONSTS: Record<string, number> = {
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

export function isValidFlashGameplayKeyCode(kc: number): boolean {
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
