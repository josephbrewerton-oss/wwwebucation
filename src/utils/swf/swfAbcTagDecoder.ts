/**
 * src/utils/swf/swfAbcTagDecoder.ts
 *
 * SWF DoABC / DoABC2 (Tags 72 & 82) header parser, class trait summarizer,
 * and AVM2 method-body key-code scanner.
 */

import {
  BitReader,
  bytesToBase64,
  mapFlashKeyCode,
} from "./swfBinaryReader";
import {
  FLASH_KEY_CONSTS,
  isValidFlashGameplayKeyCode,
} from "./swfAvm1KeyScanner";
import type {
  SwfAbcBlock,
  SwfAbcTraitSummary,
  SwfActionRecord,
} from "./swfTypes";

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

