/**
 * static/player/ast-avm2-exec.js
 *
 * AVM2 Pre-Decoded Flat ABC Method IR Compiler, Lazy Basic-Block Native JS JIT,
 * and 164-Opcode ActionScript 3 Bytecode Interpreter.
 * Loaded as a lazy peer by ASTLazyLoader.ensureAvm2Vm().
 */
(function (global) {
  "use strict";

  const NS = global.__AST_AVM2__ || {};
  const {
    MAX_OPS_PER_CALL,
    MAX_OPS_PER_TICK,
    TICK_TIME_BUDGET_MS,
    MAX_CALL_DEPTH,
    _nowMs,
    _EMPTY_ARGS,
    AVM2ThrownValue,
    AVM2BudgetExceededError,
    AS3ClassDescriptor,
    _escapeXmlElem,
    _escapeXmlAttr,
    AS3XML,
    AS3XMLList,
    AS3Vector,
  } = NS;

  class _Avm2ExecMethods {
    _compileMethodIR(abc, method) {
      const body = method.body;
      const code = body.code;
      const codeLen = code.length;
      const cpool = abc.cpool;

      const opsArr = [];
      const arg1Arr = [];
      const arg2Arr = [];
      const pcsArr = [];
      const rawBranchTargets = []; // { idx, targetPc }
      const rawSwitches = []; // { idx, opPc, defOff, offsets }
      const pcToIdx = new Int32Array(codeLen + 1);
      pcToIdx.fill(-1);

      let pc = 0;
      const readU8 = () => (pc < codeLen ? code[pc++] : 0);
      const readS8 = () => { const b = readU8(); return b & 0x80 ? b - 256 : b; };
      const readS24 = () => {
        if (pc + 3 > codeLen) { pc = codeLen; return 0; }
        let v = code[pc] | (code[pc + 1] << 8) | (code[pc + 2] << 16);
        pc += 3;
        if (v & 0x800000) v |= ~0xffffff;
        return v;
      };
      const readU30 = () => {
        let res = 0, shift = 0;
        for (let i = 0; i < 5; i++) {
          if (pc >= codeLen) return res >>> 0;
          const b = code[pc++];
          res |= (b & 0x7f) << shift;
          if ((b & 0x80) === 0) break;
          shift += 7;
        }
        return res >>> 0;
      };

      const mnCache = [];
      const cacheStaticMn = (idx, mnIdx) => {
        const mn = cpool.multinames[mnIdx];
        if (mn && !mn.isRuntimeName && !mn.isRuntimeNs) {
          mnCache[idx] = { name: mn.name, ns: mn.ns || '', qname: mn.qname, isPrivate: Boolean(mn.isPrivate), isAttr: Boolean(mn.isAttr), mn };
        } else {
          mnCache[idx] = null;
        }
      };

      let jitEligible = !(body.exceptions && body.exceptions.length > 0);
      let usesScopes = false;

      while (pc < codeLen) {
        const opPc = pc;
        const idx = opsArr.length;
        pcToIdx[opPc] = idx;
        const op = code[pc++];
        let a1 = 0, a2 = 0;

        switch (op) {
          case 0x01: case 0x02: case 0x07: case 0x09: case 0x03:
          case 0x1d: case 0x1e: case 0x1f: case 0x20: case 0x21:
          case 0x23: case 0x26: case 0x27: case 0x28:
          case 0x29: case 0x2a: case 0x2b: case 0x30:
          case 0x35: case 0x36: case 0x37: case 0x38: case 0x39:
          case 0x3a: case 0x3b: case 0x3c: case 0x3d: case 0x3e:
          case 0x47: case 0x48: case 0x50: case 0x51: case 0x52:
          case 0x57: case 0x64: case 0x6b:
          case 0x70: case 0x71: case 0x72: case 0x73: case 0x74: case 0x75: case 0x76: case 0x77: case 0x78:
          case 0x81: case 0x82: case 0x83: case 0x84: case 0x85: case 0x87: case 0x88: case 0x89:
          case 0x90: case 0x91: case 0x93: case 0x95: case 0x96: case 0x97:
          case 0xa0: case 0xa1: case 0xa2: case 0xa3: case 0xa4:
          case 0xa5: case 0xa6: case 0xa7: case 0xa8: case 0xa9: case 0xaa:
          case 0xab: case 0xac: case 0xad: case 0xae: case 0xaf: case 0xb0:
          case 0xb1: case 0xb3: case 0xb4:
          case 0xc0: case 0xc1: case 0xc4: case 0xc5: case 0xc6: case 0xc7:
          case 0xd0: case 0xd1: case 0xd2: case 0xd3:
          case 0xd4: case 0xd5: case 0xd6: case 0xd7:
            if (op === 0x30 || op === 0x1d || op === 0x64) usesScopes = true;
            if (op === 0x57 || op === 0x1e || op === 0x1f || op === 0x23) jitEligible = false;
            break;

          case 0x1c: // pushwith
            usesScopes = true;
            jitEligible = false;
            break;

          case 0x04: case 0x05: // getsuper / setsuper
          case 0x59: // getdescendants
          case 0x5d: case 0x5e: case 0x5f: // findprop*
          case 0x60: case 0x61: case 0x66: case 0x68: case 0x6a: // getlex / setprop / getprop / initprop / delprop
          case 0x80: case 0x86: case 0xb2: // coerce / astype / istype
            a1 = readU30();
            cacheStaticMn(idx, a1);
            if (op === 0x5d || op === 0x5e || op === 0x5f || op === 0x60) usesScopes = true;
            break;

          case 0x45: case 0x46: case 0x4a: case 0x4c: case 0x4e: case 0x4f: // callsuper/callprop/constructprop
            a1 = readU30();
            a2 = readU30();
            cacheStaticMn(idx, a1);
            break;

          case 0x43: case 0x44: // callmethod / callstatic
            a1 = readU30();
            a2 = readU30();
            if (op === 0x44) usesScopes = true;
            break;

          case 0x06: case 0x08: case 0x25: case 0x2c: case 0x2d: case 0x2e: case 0x2f: case 0x31:
          case 0x40: case 0x41: case 0x42: case 0x49: case 0x53:
          case 0x55: case 0x56: case 0x58: case 0x5a:
          case 0x62: case 0x63: case 0x67: case 0x6c: case 0x6d: case 0x6e: case 0x6f:
          case 0x92: case 0x94: case 0xc2: case 0xc3: case 0xf0: case 0xf1:
            a1 = readU30();
            if (op === 0x40 || op === 0x58 || op === 0x67 || op === 0x6e || op === 0x6f) usesScopes = true;
            if (op === 0x5a) jitEligible = false;
            break;

          case 0x24: // pushbyte (s8)
            a1 = readS8();
            break;

          case 0x65: // getscopeobject (u8)
            a1 = readU8();
            usesScopes = true;
            break;

          case 0x32: // hasnext2
            a1 = readU30();
            a2 = readU30();
            jitEligible = false;
            break;

          case 0x0c: case 0x0d: case 0x0e: case 0x0f:
          case 0x10: case 0x11: case 0x12: case 0x13:
          case 0x14: case 0x15: case 0x16: case 0x17:
          case 0x18: case 0x19: case 0x1a: {
            const off = readS24();
            rawBranchTargets.push({ idx, targetPc: pc + off });
            break;
          }

          case 0x1b: { // lookupswitch
            const defOff = readS24();
            const maxIdx = readU30();
            const offsets = [];
            for (let k = 0; k <= maxIdx; k++) offsets.push(readS24());
            rawSwitches.push({ idx, opPc, defOff, offsets });
            jitEligible = false;
            break;
          }

          case 0xef: // debug
            readU8(); readU30(); readU8(); readU30();
            break;

          default:
            jitEligible = false;
            break;
        }

        opsArr.push(op);
        arg1Arr.push(a1);
        arg2Arr.push(a2);
        pcsArr.push(opPc);
      }

      const instCount = opsArr.length;
      pcToIdx[codeLen] = instCount;

      const ops = new Uint8Array(opsArr);
      const arg1 = new Int32Array(arg1Arr);
      const arg2 = new Int32Array(arg2Arr);
      const pcs = new Int32Array(pcsArr);

      for (let i = 0; i < rawBranchTargets.length; i++) {
        const bt = rawBranchTargets[i];
        const tIdx = (bt.targetPc >= 0 && bt.targetPc <= codeLen) ? pcToIdx[bt.targetPc] : instCount;
        arg1[bt.idx] = tIdx >= 0 ? tIdx : instCount;
      }

      let switchTables = null;
      if (rawSwitches.length > 0) {
        switchTables = new Map();
        for (let i = 0; i < rawSwitches.length; i++) {
          const sw = rawSwitches[i];
          const defPc = sw.opPc + sw.defOff;
          const defIdx = (defPc >= 0 && defPc <= codeLen && pcToIdx[defPc] >= 0) ? pcToIdx[defPc] : instCount;
          const targets = new Int32Array(sw.offsets.length);
          for (let k = 0; k < sw.offsets.length; k++) {
            const tp = sw.opPc + sw.offsets[k];
            targets[k] = (tp >= 0 && tp <= codeLen && pcToIdx[tp] >= 0) ? pcToIdx[tp] : instCount;
          }
          switchTables.set(sw.idx, { defIdx, targets });
        }
      }

      let exceptions = null;
      if (body.exceptions && body.exceptions.length > 0) {
        exceptions = body.exceptions.map((ex) => {
          const excMn = ex.excTypeIdx > 0 ? cpool.multinames[ex.excTypeIdx] : null;
          return {
            fromPc: ex.from,
            toPc: ex.to,
            excType: excMn ? (excMn.qname || excMn.name || '*') : '*',
            targetIdx: (ex.target >= 0 && ex.target <= codeLen && pcToIdx[ex.target] >= 0) ? pcToIdx[ex.target] : instCount,
          };
        });
      }

      let activationSlotNames = null;
      if (body.traits && body.traits.length > 0) {
        activationSlotNames = [];
        let nextSid = 1;
        for (let ti = 0; ti < body.traits.length; ti++) {
          const tr = body.traits[ti];
          const sid = tr.slotId > 0 ? tr.slotId : nextSid++;
          activationSlotNames[sid] = tr.name;
          if (sid >= nextSid) nextSid = sid + 1;
        }
      }

      const localCount = Math.max(body.localCount || 0, method.paramCount + 2);
      if (instCount === 0 || instCount > 512 || localCount > 48) jitEligible = false;

      const ir = {
        ops,
        arg1,
        arg2,
        pcs,
        instCount,
        mnCache,
        switchTables,
        exceptions,
        activationSlotNames,
        localCount,
        usesScopes,
        jitEligible,
      };
      method._ir = ir;
      method._callCount = 0;
      method._jitState = 0;
      method._jitFn = null;
      this._irCompiledCount++;
      return ir;
    }

    _tryCompileMethodToJs(abc, method, ir) {
      if (this._jitDisabled || !ir.jitEligible) {
        method._jitState = -1;
        return null;
      }
      const { ops, arg1, arg2, instCount, mnCache, localCount, usesScopes } = ir;
      const isBranchOp = (op) => op >= 0x0c && op <= 0x1a;

      // Identify basic-block leaders
      const isLeader = new Uint8Array(instCount + 1);
      isLeader[0] = 1;
      let hasBranch = false;
      for (let i = 0; i < instCount; i++) {
        const op = ops[i];
        if (isBranchOp(op)) {
          hasBranch = true;
          const t = arg1[i];
          if (t >= 0 && t < instCount) isLeader[t] = 1;
          if (i + 1 < instCount) isLeader[i + 1] = 1;
        } else if (op === 0x47 || op === 0x48 || op === 0x03) {
          if (i + 1 < instCount) isLeader[i + 1] = 1;
        }
      }

      const blockStart = [];
      const instToBlock = new Int32Array(instCount + 1);
      instToBlock.fill(-1);
      for (let i = 0; i < instCount; i++) {
        if (isLeader[i]) {
          instToBlock[i] = blockStart.length;
          blockStart.push(i);
        }
      }
      instToBlock[instCount] = blockStart.length; // exit sentinel

      const L = (r) => `l${r}`;
      const lines = [];
      lines.push('"use strict";');
      // Declare locals in real JS variables so V8 TurboFan keeps loop counters in CPU registers!
      const localDecls = [];
      for (let r = 0; r < localCount; r++) localDecls.push(`l${r}`);
      lines.push(`let ${localDecls.join(',')};`);
      lines.push('l0 = thisObj !== undefined ? thisObj : rt._globalScope;');
      const optStart = method.paramCount - (method.optionals ? method.optionals.length : 0);
      if (method.paramCount > 0) {
        lines.push('const _al = args ? args.length : 0;');
        for (let i = 0; i < method.paramCount; i++) {
          if (i >= optStart && method.optionals) {
            lines.push(`l${i + 1} = _al > ${i} ? args[${i}] : opts[${i - optStart}];`);
          } else {
            lines.push(`l${i + 1} = _al > ${i} ? args[${i}] : undefined;`);
          }
        }
      }
      if (method.flags & 0x04) {
        lines.push(`l${method.paramCount + 1} = args ? args.slice(${method.paramCount}) : [];`);
      } else if (method.flags & 0x01) {
        lines.push(`l${method.paramCount + 1} = args ? args.slice() : [];`);
      }

      lines.push('const st = frame.stack; let sp = 0, callOps = 0, _a, _b, _c, _mn, _args;');
      if (usesScopes) {
        lines.push('const sc = frame.scopes; sc.length = 0;');
        lines.push('if (outerScopes) { for (let _i = 0; _i < outerScopes.length; _i++) sc.push(outerScopes[_i]); } else { sc.push(rt._globalScope); }');
        lines.push('const _scBase = sc.length;');
      }

      const emitMnExpr = (i) => {
        if (mnCache[i]) return `mnCache[${i}]`;
        return `(st.length = sp, _mn = rt._resolveMultiname(cpool, ${arg1[i]}, st), sp = st.length, _mn)`;
      };
      const emitPopArgs = (argc) => {
        if (argc === 0) return '_args = _EMPTY;';
        if (argc === 1) return '_args = [st[--sp]];';
        if (argc === 2) return '_b = st[--sp]; _a = st[--sp]; _args = [_a, _b];';
        return `_args = new Array(${argc}); for (let _k = ${argc - 1}; _k >= 0; _k--) _args[_k] = st[--sp];`;
      };

      const emitInst = (i, blkEnd) => {
        const op = ops[i];
        const a1 = arg1[i];
        const a2 = arg2[i];
        switch (op) {
          case 0x01: case 0x02: case 0x09: case 0x82: case 0xef: case 0xf0: case 0xf1: return;
          case 0x03: lines.push('throw new ThrownVal(st[--sp]);'); return;
          case 0x04: lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._getSuperProp(ownerCls, _a, _mn.name, _mn.qname);`); return;
          case 0x05: lines.push(`_b = st[--sp]; _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._setSuperProp(ownerCls, _a, _mn.name, _b);`); return;
          case 0x06: lines.push(`rt._defaultXmlNs = cpool.strings[${a1}] || "";`); return;
          case 0x07: lines.push('rt._defaultXmlNs = String(st[--sp] || "");'); return;
          case 0x08: lines.push(`${L(a1)} = undefined;`); return;

          case 0x20: lines.push('st[sp++] = null;'); return;
          case 0x21: lines.push('st[sp++] = undefined;'); return;
          case 0x24: case 0x25: lines.push(`st[sp++] = ${a1};`); return;
          case 0x26: lines.push('st[sp++] = true;'); return;
          case 0x27: lines.push('st[sp++] = false;'); return;
          case 0x28: lines.push('st[sp++] = NaN;'); return;
          case 0x29: lines.push('sp--;'); return;
          case 0x2a: lines.push('st[sp] = st[sp - 1]; sp++;'); return;
          case 0x2b: lines.push('_a = st[sp - 1]; st[sp - 1] = st[sp - 2]; st[sp - 2] = _a;'); return;
          case 0x2c: lines.push(`st[sp++] = cpool.strings[${a1}] || "";`); return;
          case 0x2d: lines.push(`st[sp++] = cpool.ints[${a1}] | 0;`); return;
          case 0x2e: lines.push(`st[sp++] = cpool.uints[${a1}] >>> 0;`); return;
          case 0x2f: lines.push(`st[sp++] = cpool.doubles[${a1}];`); return;
          case 0x31: lines.push(`st[sp++] = cpool.namespaces[${a1}] || { kind: 0, name: "" };`); return;

          case 0x30: lines.push('sc.push(st[--sp]);'); return;
          case 0x1d: lines.push('sc.pop();'); return;

          // Alchemy / FlasCC Domain Memory + Sign Extensions
          case 0x35: lines.push('st[sp - 1] = rt._dmLoad(1, st[sp - 1]);'); return;
          case 0x36: lines.push('st[sp - 1] = rt._dmLoad(2, st[sp - 1]);'); return;
          case 0x37: lines.push('st[sp - 1] = rt._dmLoad(4, st[sp - 1]);'); return;
          case 0x38: lines.push('st[sp - 1] = rt._dmLoad(5, st[sp - 1]);'); return;
          case 0x39: lines.push('st[sp - 1] = rt._dmLoad(8, st[sp - 1]);'); return;
          case 0x3a: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(1, _a, _b);'); return;
          case 0x3b: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(2, _a, _b);'); return;
          case 0x3c: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(4, _a, _b);'); return;
          case 0x3d: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(5, _a, _b);'); return;
          case 0x3e: lines.push('_b = st[--sp]; _a = st[--sp]; rt._dmStore(8, _a, _b);'); return;
          case 0x50: lines.push('st[sp - 1] = ((st[sp - 1] | 0) << 31) >> 31;'); return;
          case 0x51: lines.push('st[sp - 1] = ((st[sp - 1] | 0) << 24) >> 24;'); return;
          case 0x52: lines.push('st[sp - 1] = ((st[sp - 1] | 0) << 16) >> 16;'); return;

          case 0x40: lines.push(`{ const _cap = sc.slice(); st[sp++] = (..._fa) => rt._execMethod(abc, ${a1}, rt._globalScope, _fa, _cap, ownerCls); }`); return;
          case 0x41: lines.push(`${emitPopArgs(a1)} _b = st[--sp]; _a = st[--sp]; st[sp++] = rt._opCallValue(_a, _b, _args);`); return;
          case 0x42: lines.push(`${emitPopArgs(a1)} _a = st[--sp]; st[sp++] = rt._instantiateClass(_a, _args);`); return;
          case 0x43: lines.push(`${emitPopArgs(a2)} _a = st[--sp]; st[sp++] = rt._opCallMethod(_a, ${a1}, _args, ownerCls);`); return;
          case 0x44: lines.push(`${emitPopArgs(a2)} _a = st[--sp]; st[sp++] = rt._execMethod(abc, ${a1}, _a, _args, sc, ownerCls);`); return;
          case 0x45: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._opCallSuper(ownerCls, _a, _mn, _args);`); return;
          case 0x4e: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._opCallSuper(ownerCls, _a, _mn, _args);`); return;
          case 0x46: case 0x4c: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._opCallProp(${op}, _mn, _a, _args, ownerCls);`); return;
          case 0x4f: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._opCallProp(0x4f, _mn, _a, _args, ownerCls);`); return;
          case 0x47: lines.push('return undefined;'); return;
          case 0x48: lines.push('return st[--sp];'); return;
          case 0x49: lines.push(`${emitPopArgs(a1)} _a = st[--sp]; rt._opConstructSuper(ownerCls, _a, _args);`); return;
          case 0x4a: lines.push(`${emitPopArgs(a2)} _mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._opConstructProp(_mn, _a, _args, ownerCls);`); return;
          case 0x53: lines.push(`${emitPopArgs(a1)} _a = st[--sp]; st[sp++] = rt._opApplyType(_a, _args);`); return;
          case 0x55: lines.push(`{ const _o = {}; const _n = ${a1}; const _base = sp - _n * 2; for (let _k = 0; _k < _n * 2; _k += 2) _o[String(st[_base + _k])] = st[_base + _k + 1]; sp = _base; st[sp++] = _o; }`); return;
          case 0x56: lines.push(`${emitPopArgs(a1)} st[sp++] = _args === _EMPTY ? [] : _args;`); return;
          case 0x58: lines.push(`sp--; st[sp++] = rt._ensureAbcClass(abc, ${a1}, sc);`); return;
          case 0x59: lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = (_a && typeof _a.descendants === "function") ? _a.descendants(_mn.name) : rt._instantiateClass(rt._classes.get("XMLList"), _EMPTY);`); return;

          case 0x5d: case 0x5e: case 0x5f: lines.push(`_mn = ${emitMnExpr(i)}; st[sp++] = rt._findInScopes(sc, _mn, ${op === 0x5d}, ownerCls);`); return;
          case 0x60: lines.push(`_mn = ${emitMnExpr(i)}; _a = rt._findInScopes(sc, _mn, true, ownerCls); st[sp++] = rt._getProp(_a, _mn.name, _mn.qname, ownerCls, _mn.isPrivate, _mn.isAttr, _mn.rawKey, _mn);`); return;
          case 0x61: case 0x68: {
            const rawMn = abc.cpool.multinames[a1];
            if (rawMn && rawMn.kind === 0x1b && !rawMn.isRuntimeNs) {
              // Fast inline path for arr[i] = val and dict[obj] = val (MultinameL 0x1b)
              lines.push('_c = st[--sp]; _b = st[--sp]; _a = st[--sp]; if (Array.isArray(_a) && typeof _b === "number") _a[_b] = _c; else if (_a instanceof Map) _a.set(_b, _c); else rt._setProp(_a, String(_b), _c, ownerCls, false, false, _b);');
            } else {
              lines.push(`_b = st[--sp]; _mn = ${emitMnExpr(i)}; _a = st[--sp]; rt._setProp(_a, _mn.name, _b, ownerCls, _mn.isPrivate, _mn.isAttr, _mn.rawKey);`);
            }
            return;
          }
          case 0x62: lines.push(`st[sp++] = ${L(a1)};`); return;
          case 0x63: lines.push(`${L(a1)} = st[--sp];`); return;
          case 0x64: lines.push('st[sp++] = sc[0] || rt._globalScope;'); return;
          case 0x65: lines.push(`st[sp++] = sc[_scBase + ${a1}] !== undefined ? sc[_scBase + ${a1}] : (sc[${a1}] || rt._globalScope);`); return;
          case 0x67: lines.push(`st[sp++] = sc[${a1}] || rt._globalScope;`); return;
          case 0x66: {
            const rawMn = abc.cpool.multinames[a1];
            if (rawMn && rawMn.kind === 0x1b && !rawMn.isRuntimeNs) {
              // Fast inline path for arr[i] and dict[obj] (MultinameL 0x1b)
              lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = (Array.isArray(_a) && typeof _b === "number") ? _a[_b] : (_a instanceof Map ? _a.get(_b) : rt._getProp(_a, String(_b), String(_b), ownerCls, false, false, _b));');
            } else {
              lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = rt._getProp(_a, _mn.name, _mn.qname, ownerCls, _mn.isPrivate, _mn.isAttr, _mn.rawKey, _mn);`);
            }
            return;
          }
          case 0x6a: lines.push(`_mn = ${emitMnExpr(i)}; _a = st[--sp]; st[sp++] = (_a && typeof _a === "object") ? (_a instanceof Map ? _a.delete(_mn.rawKey !== undefined ? _mn.rawKey : _mn.name) : delete _a[_mn.name]) : false;`); return;
          case 0x6b: lines.push('_b = st[--sp]; _a = st[--sp]; st[sp++] = (_a && typeof _a === "object") ? (_a instanceof Map ? _a.delete(_b) : delete _a[String(_b)]) : false;'); return;
          case 0x6c: lines.push(`st[sp - 1] = rt._opGetSlot(st[sp - 1], ${a1});`); return;
          case 0x6d: lines.push(`_b = st[--sp]; _a = st[--sp]; rt._opSetSlot(_a, ${a1}, _b);`); return;
          case 0x6e: lines.push(`st[sp++] = rt._opGetSlot(sc[0] || rt._globalScope, ${a1});`); return;
          case 0x6f: lines.push(`rt._opSetSlot(sc[0] || rt._globalScope, ${a1}, st[--sp]);`); return;

          case 0x70: lines.push('_a = st[sp - 1]; st[sp - 1] = _a === null ? "null" : _a === undefined ? "undefined" : String(_a);'); return;
          case 0x71: lines.push('_a = st[sp - 1]; st[sp - 1] = (_a && typeof _a.toXMLString === "function") ? _a.toXMLString() : escElem(_a);'); return;
          case 0x72: lines.push('st[sp - 1] = escAttr(st[sp - 1]);'); return;
          case 0x73: case 0x83: lines.push('st[sp - 1] = Number(st[sp - 1]) | 0;'); return;
          case 0x74: case 0x88: lines.push('st[sp - 1] = Number(st[sp - 1]) >>> 0;'); return;
          case 0x75: case 0x84: lines.push('st[sp - 1] = Number(st[sp - 1]);'); return;
          case 0x76: case 0x81: lines.push('st[sp - 1] = Boolean(st[sp - 1]);'); return;
          case 0x77: lines.push('_a = st[sp - 1]; if (_a === null || _a === undefined) throw new ThrownVal(new TypeError("Cannot convert null or undefined to Object"));'); return;
          case 0x78: lines.push('_a = st[sp - 1]; if (!(_a && typeof _a.toXMLString === "function")) throw new ThrownVal(new TypeError("Filter operator not supported on type"));'); return;
          case 0x80: lines.push(`_mn = mnCache[${i}]; if (_mn) st[sp - 1] = rt._coerceType(st[sp - 1], _mn.name);`); return;
          case 0x85: lines.push('_a = st[sp - 1]; st[sp - 1] = (_a === null || _a === undefined) ? null : String(_a);'); return;
          case 0x86: lines.push(`_mn = mnCache[${i}]; _a = st[sp - 1]; st[sp - 1] = (_mn && rt._isInstanceOf(_a, null, _mn.qname || _mn.name)) ? _a : null;`); return;
          case 0x87: lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = rt._isInstanceOf(_a, _b) ? _a : null;'); return;
          case 0x89: lines.push('if (st[sp - 1] === undefined) st[sp - 1] = null;'); return;

          case 0x90: lines.push('st[sp - 1] = -Number(st[sp - 1]);'); return;
          case 0x91: lines.push('st[sp - 1] = Number(st[sp - 1]) + 1;'); return;
          case 0x92: lines.push(`${L(a1)} = Number(${L(a1)}) + 1;`); return;
          case 0x93: lines.push('st[sp - 1] = Number(st[sp - 1]) - 1;'); return;
          case 0x94: lines.push(`${L(a1)} = Number(${L(a1)}) - 1;`); return;
          case 0x95: lines.push('_a = st[sp - 1]; st[sp - 1] = _a === null ? "object" : typeof _a;'); return;
          case 0x96: lines.push('st[sp - 1] = !Boolean(st[sp - 1]);'); return;
          case 0x97: lines.push('st[sp - 1] = ~(Number(st[sp - 1]) | 0);'); return;

          case 0xa0: lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = (typeof _a === "string" || typeof _b === "string") ? String(_a) + String(_b) : Number(_a) + Number(_b);'); return;
          case 0xa1: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) - Number(_b);'); return;
          case 0xa2: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) * Number(_b);'); return;
          case 0xa3: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) / Number(_b);'); return;
          case 0xa4: lines.push('_b = st[--sp]; st[sp - 1] = Number(st[sp - 1]) % Number(_b);'); return;
          case 0xa5: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) << (Number(_b) & 31);'); return;
          case 0xa6: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) >> (Number(_b) & 31);'); return;
          case 0xa7: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) >>> 0) >>> (Number(_b) & 31);'); return;
          case 0xa8: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) & (Number(_b) | 0);'); return;
          case 0xa9: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) | (Number(_b) | 0);'); return;
          case 0xaa: lines.push('_b = st[--sp]; st[sp - 1] = (Number(st[sp - 1]) | 0) ^ (Number(_b) | 0);'); return;
          case 0xab: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] == _b;'); return;
          case 0xac: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] === _b;'); return;
          case 0xad: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] < _b;'); return;
          case 0xae: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] <= _b;'); return;
          case 0xaf: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] > _b;'); return;
          case 0xb0: lines.push('_b = st[--sp]; st[sp - 1] = st[sp - 1] >= _b;'); return;
          case 0xb1: case 0xb3: lines.push('_b = st[--sp]; st[sp - 1] = rt._isInstanceOf(st[sp - 1], _b);'); return;
          case 0xb2: lines.push(`_mn = mnCache[${i}]; st[sp - 1] = _mn ? rt._isInstanceOf(st[sp - 1], null, _mn.qname || _mn.name) : false;`); return;
          case 0xb4: lines.push('_b = st[--sp]; _a = st[sp - 1]; st[sp - 1] = Boolean(_b && typeof _b === "object" && (_b instanceof Map ? _b.has(_a) : (_a in _b)));'); return;

          case 0xc0: lines.push('st[sp - 1] = ((st[sp - 1] | 0) + 1) | 0;'); return;
          case 0xc1: lines.push('st[sp - 1] = ((st[sp - 1] | 0) - 1) | 0;'); return;
          case 0xc2: lines.push(`${L(a1)} = ((${L(a1)} | 0) + 1) | 0;`); return;
          case 0xc3: lines.push(`${L(a1)} = ((${L(a1)} | 0) - 1) | 0;`); return;
          case 0xc4: lines.push('st[sp - 1] = (-(st[sp - 1] | 0)) | 0;'); return;
          case 0xc5: lines.push('_b = st[--sp]; st[sp - 1] = ((st[sp - 1] | 0) + (_b | 0)) | 0;'); return;
          case 0xc6: lines.push('_b = st[--sp]; st[sp - 1] = ((st[sp - 1] | 0) - (_b | 0)) | 0;'); return;
          case 0xc7: lines.push('_b = st[--sp]; st[sp - 1] = Math.imul(st[sp - 1] | 0, _b | 0);'); return;

          case 0xd0: lines.push('st[sp++] = l0;'); return;
          case 0xd1: lines.push('st[sp++] = l1;'); return;
          case 0xd2: lines.push('st[sp++] = l2;'); return;
          case 0xd3: lines.push('st[sp++] = l3;'); return;
          case 0xd4: lines.push('l0 = st[--sp];'); return;
          case 0xd5: lines.push('l1 = st[--sp];'); return;
          case 0xd6: lines.push('l2 = st[--sp];'); return;
          case 0xd7: lines.push('l3 = st[--sp];'); return;

          // Branches (only reached in multi-block mode)
          case 0x10: lines.push(`bb = ${instToBlock[a1]}; continue;`); return;
          case 0x11: lines.push(`if (Boolean(st[--sp])) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x12: lines.push(`if (!Boolean(st[--sp])) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0c: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a < _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0d: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a <= _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0e: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a > _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x0f: lines.push(`_b = st[--sp]; _a = st[--sp]; if (!(_a >= _b)) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x13: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a == _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x14: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a != _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x15: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a < _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x16: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a <= _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x17: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a > _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x18: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a >= _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x19: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a === _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          case 0x1a: lines.push(`_b = st[--sp]; _a = st[--sp]; if (_a !== _b) { bb = ${instToBlock[a1]}; continue; }`); return;
          default: void blkEnd; return;
        }
      };

      if (!hasBranch) {
        // Straight-line fast path: zero loop/switch overhead!
        lines.push(`callOps += ${instCount}; rt._budgetRemaining -= ${instCount}; if (callOps > MAX_OPS || rt._budgetRemaining <= 0) { rt._budgetHits++; throw new BudgetErr(MAX_TICK); }`);
        for (let i = 0; i < instCount; i++) emitInst(i, instCount);
        lines.push('return undefined;');
      } else {
        lines.push('let bb = 0, nextTimeCheck = 16384;');
        lines.push('while (true) { switch (bb) {');
        for (let b = 0; b < blockStart.length; b++) {
          const start = blockStart[b];
          const end = b + 1 < blockStart.length ? blockStart[b + 1] : instCount;
          const bLen = end - start;
          lines.push(`case ${b}:`);
          lines.push(`callOps += ${bLen}; rt._budgetRemaining -= ${bLen}; if (callOps > MAX_OPS || rt._budgetRemaining <= 0 || (callOps >= nextTimeCheck && ((nextTimeCheck = callOps + 16384), nowMs() > rt._tickDeadlineMs))) { rt._budgetHits++; throw new BudgetErr(MAX_TICK); }`);
          for (let i = start; i < end; i++) emitInst(i, end);
          const lastOp = ops[end - 1];
          if (lastOp !== 0x10 && lastOp !== 0x47 && lastOp !== 0x48 && lastOp !== 0x03) {
            lines.push(`bb = ${b + 1}; continue;`);
          }
        }
        lines.push(`default: return undefined; } }`);
      }

      try {
        const fn = new Function(
          'rt', 'abc', 'cpool', 'mnCache', 'opts', 'ownerCls', 'thisObj', 'args', 'outerScopes', 'frame', 'BudgetErr', 'ThrownVal', 'escElem', 'escAttr', 'MAX_OPS', 'MAX_TICK', '_EMPTY', 'nowMs',
          lines.join('\n')
        );
        method._jitFn = fn;
        method._jitState = 1;
        this._jitCompiledCount++;
        return fn;
      } catch (_) {
        // Strict CSP environment without unsafe-eval: fall back cleanly to Flat IR interpreter
        this._jitDisabled = true;
        method._jitState = -1;
        return null;
      }
    }

    _execMethod(abc, methodIdx, thisObj, args, outerScopes, ownerClass) {
      const method = abc.methods[methodIdx];
      if (!method || !method.body) return undefined;
      if (this._callDepth >= MAX_CALL_DEPTH) {
        this._warnings.push('AVM2 max call stack depth reached');
        return undefined;
      }

      const ir = method._ir || this._compileMethodIR(abc, method);
      method._callCount = (method._callCount || 0) + 1;
      if (method._jitState === 0 && method._callCount >= 4 && ir.jitEligible && !this._jitDisabled) {
        this._tryCompileMethodToJs(abc, method, ir);
      }

      const ownDeadline = this._callDepth === 0 && !this._inTickBudget;
      if (ownDeadline) {
        this._inTickBudget = true;
        this._tickDeadlineMs = _nowMs() + TICK_TIME_BUDGET_MS;
      }

      const frame = this._getFrame(this._callDepth);
      this._callDepth++;

      // Fast Path: Lazy Basic-Block Native JS JIT
      if (method._jitState === 1 && method._jitFn) {
        this._jitCalls++;
        try {
          return method._jitFn(
            this, abc, abc.cpool, ir.mnCache, method.optionals, ownerClass || null,
            thisObj, args, outerScopes, frame, AVM2BudgetExceededError, AVM2ThrownValue,
            _escapeXmlElem, _escapeXmlAttr, MAX_OPS_PER_CALL, MAX_OPS_PER_TICK, _EMPTY_ARGS, _nowMs
          );
        } catch (err) {
          if (err instanceof AVM2BudgetExceededError) throw err;
          // Unwind uncaught exceptions to any enclosing AVM2 try/catch frame!
          if (this._callDepth > 1) throw err;
          const rawErr = err instanceof AVM2ThrownValue ? err.value : err;
          const errMsg = `AVM2 runtime exception: ${rawErr && rawErr.message ? rawErr.message : String(rawErr)}`;
          this._warnings.push(errMsg);
          if (this._rtErrors.size < 16) this._rtErrors.add(errMsg.slice(0, 120));
          return undefined;
        } finally {
          frame.stack.length = 0;
          frame.scopes.length = 0;
          this._callDepth--;
          if (ownDeadline) this._inTickBudget = false;
        }
      }

      // General Path: Pre-Decoded Flat ABC IR Interpreter (Zero per-call closure/array GC!)
      this._irCalls++;
      const cpool = abc.cpool;
      const { ops, arg1, arg2, pcs, instCount, mnCache, switchTables, exceptions } = ir;
      const locals = frame.locals;
      const stack = frame.stack;
      const scopes = frame.scopes;
      stack.length = 0;
      scopes.length = 0;

      if (outerScopes && outerScopes.length) {
        for (let i = 0; i < outerScopes.length; i++) scopes.push(outerScopes[i]);
      } else {
        scopes.push(this._globalScope);
      }
      const baseScopeLen = scopes.length;

      const lc = ir.localCount;
      locals[0] = thisObj !== undefined ? thisObj : this._globalScope;
      const argArr = args || _EMPTY_ARGS;
      const optStart = method.paramCount - (method.optionals ? method.optionals.length : 0);
      for (let i = 0; i < method.paramCount; i++) {
        if (i < argArr.length) locals[i + 1] = argArr[i];
        else if (i >= optStart && method.optionals) locals[i + 1] = method.optionals[i - optStart];
        else locals[i + 1] = undefined;
      }
      for (let i = method.paramCount + 1; i < lc; i++) locals[i] = undefined;
      if (method.flags & 0x04) {
        locals[method.paramCount + 1] = argArr.slice(method.paramCount);
      } else if (method.flags & 0x01) {
        locals[method.paramCount + 1] = argArr.slice();
      }

      let ip = 0;
      let callOps = 0;
      const ownerCls = ownerClass || null;

      try {
        while (ip < instCount) {
          if (++callOps > MAX_OPS_PER_CALL || --this._budgetRemaining <= 0 || ((callOps & 0x3fff) === 0 && _nowMs() > this._tickDeadlineMs)) {
            this._budgetHits++;
            throw new AVM2BudgetExceededError(MAX_OPS_PER_TICK);
          }

          const curIp = ip++;
          const op = ops[curIp];

          try {
            switch (op) {
              case 0x01: case 0x02: case 0x09: case 0x82: case 0xef: case 0xf0: case 0xf1:
                break;

              case 0x03: throw new AVM2ThrownValue(stack.pop());

              case 0x04: { // getsuper
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push(this._getSuperProp(ownerCls, obj, mn.name, mn.qname));
                break;
              }
              case 0x05: { // setsuper
                const val = stack.pop();
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                this._setSuperProp(ownerCls, obj, mn.name, val);
                break;
              }
              case 0x06: this._defaultXmlNs = cpool.strings[arg1[curIp]] || ''; break;
              case 0x07: this._defaultXmlNs = String(stack.pop() || ''); break;
              case 0x08: locals[arg1[curIp]] = undefined; break;

              // Branching (pre-resolved flat instruction index targets!)
              case 0x0c: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 < v2)) ip = arg1[curIp]; break; }
              case 0x0d: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 <= v2)) ip = arg1[curIp]; break; }
              case 0x0e: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 > v2)) ip = arg1[curIp]; break; }
              case 0x0f: { const v2 = stack.pop(), v1 = stack.pop(); if (!(v1 >= v2)) ip = arg1[curIp]; break; }
              case 0x10: ip = arg1[curIp]; break;
              case 0x11: { if (Boolean(stack.pop())) ip = arg1[curIp]; break; }
              case 0x12: { if (!Boolean(stack.pop())) ip = arg1[curIp]; break; }
              case 0x13: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 == v2) ip = arg1[curIp]; break; }
              case 0x14: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 != v2) ip = arg1[curIp]; break; }
              case 0x15: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 < v2) ip = arg1[curIp]; break; }
              case 0x16: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 <= v2) ip = arg1[curIp]; break; }
              case 0x17: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 > v2) ip = arg1[curIp]; break; }
              case 0x18: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 >= v2) ip = arg1[curIp]; break; }
              case 0x19: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 === v2) ip = arg1[curIp]; break; }
              case 0x1a: { const v2 = stack.pop(), v1 = stack.pop(); if (v1 !== v2) ip = arg1[curIp]; break; }
              case 0x1b: { // lookupswitch
                const sw = switchTables && switchTables.get(curIp);
                const idx = stack.pop() | 0;
                if (sw) ip = (idx >= 0 && idx < sw.targets.length) ? sw.targets[idx] : sw.defIdx;
                break;
              }

              case 0x1c: case 0x30: scopes.push(stack.pop()); break;
              case 0x1d: scopes.pop(); break;

              case 0x1e: { // nextname
                const idx = (stack.pop() | 0) - 1;
                const obj = stack.pop();
                const keys = this._getEnumKeys(obj);
                stack.push(idx >= 0 && idx < keys.length ? keys[idx] : '');
                break;
              }
              case 0x1f: { // hasnext
                const curIdx = stack.pop() | 0;
                const obj = stack.pop();
                const keys = this._getEnumKeys(obj);
                stack.push(curIdx >= 0 && curIdx < keys.length ? curIdx + 1 : 0);
                break;
              }
              case 0x23: { // nextvalue
                const idx = (stack.pop() | 0) - 1;
                const obj = stack.pop();
                const keys = this._getEnumKeys(obj);
                stack.push(idx >= 0 && idx < keys.length ? this._getEnumVal(obj, keys[idx]) : undefined);
                break;
              }
              case 0x32: { // hasnext2
                const objReg = arg1[curIp];
                const idxReg = arg2[curIp];
                const obj = locals[objReg];
                const curIdx = (locals[idxReg] | 0);
                const keys = this._getEnumKeys(obj);
                if (curIdx < keys.length) {
                  locals[idxReg] = curIdx + 1;
                  stack.push(true);
                } else {
                  locals[objReg] = null;
                  locals[idxReg] = 0;
                  stack.push(false);
                }
                break;
              }

              // Constants & stack manipulation
              case 0x20: stack.push(null); break;
              case 0x21: stack.push(undefined); break;
              case 0x24: stack.push(arg1[curIp]); break;
              case 0x25: stack.push(arg1[curIp] | 0); break;
              case 0x26: stack.push(true); break;
              case 0x27: stack.push(false); break;
              case 0x28: stack.push(NaN); break;
              case 0x29: stack.pop(); break;
              case 0x2a: stack.push(stack[stack.length - 1]); break;
              case 0x2b: { const a = stack.pop(), b = stack.pop(); stack.push(a, b); break; }
              case 0x2c: stack.push(cpool.strings[arg1[curIp]] || ''); break;
              case 0x2d: stack.push(cpool.ints[arg1[curIp]] | 0); break;
              case 0x2e: stack.push(cpool.uints[arg1[curIp]] >>> 0); break;
              case 0x2f: stack.push(cpool.doubles[arg1[curIp]]); break;
              case 0x31: stack.push(cpool.namespaces[arg1[curIp]] || { kind: 0, name: '' }); break;

              // Alchemy / FlasCC Domain Memory & Sign Extension
              case 0x35: stack.push(this._dmLoad(1, stack.pop())); break;
              case 0x36: stack.push(this._dmLoad(2, stack.pop())); break;
              case 0x37: stack.push(this._dmLoad(4, stack.pop())); break;
              case 0x38: stack.push(this._dmLoad(5, stack.pop())); break;
              case 0x39: stack.push(this._dmLoad(8, stack.pop())); break;
              case 0x3a: { const addr = stack.pop(), val = stack.pop(); this._dmStore(1, val, addr); break; }
              case 0x3b: { const addr = stack.pop(), val = stack.pop(); this._dmStore(2, val, addr); break; }
              case 0x3c: { const addr = stack.pop(), val = stack.pop(); this._dmStore(4, val, addr); break; }
              case 0x3d: { const addr = stack.pop(), val = stack.pop(); this._dmStore(5, val, addr); break; }
              case 0x3e: { const addr = stack.pop(), val = stack.pop(); this._dmStore(8, val, addr); break; }
              case 0x50: stack.push(((stack.pop() | 0) << 31) >> 31); break;
              case 0x51: stack.push(((stack.pop() | 0) << 24) >> 24); break;
              case 0x52: stack.push(((stack.pop() | 0) << 16) >> 16); break;

              // Functions & calls
              case 0x40: { // newfunction
                const mIdx = arg1[curIp];
                const capturedScopes = scopes.slice();
                const fn = (...fnArgs) => this._execMethod(abc, mIdx, this._globalScope, fnArgs, capturedScopes, ownerCls);
                stack.push(fn);
                break;
              }
              case 0x41: { // call
                const argc = arg1[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const receiver = stack.pop();
                const fn = stack.pop();
                stack.push(this._opCallValue(fn, receiver, callArgs));
                break;
              }
              case 0x42: { // construct
                const argc = arg1[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const ctor = stack.pop();
                stack.push(this._instantiateClass(ctor, callArgs));
                break;
              }
              case 0x43: { // callmethod
                const dispId = arg1[curIp];
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const receiver = stack.pop();
                stack.push(this._opCallMethod(receiver, dispId, callArgs, ownerCls));
                break;
              }
              case 0x44: { // callstatic
                const mIdx = arg1[curIp];
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const receiver = stack.pop();
                stack.push(this._execMethod(abc, mIdx, receiver, callArgs, scopes, ownerCls));
                break;
              }
              case 0x45: case 0x4e: { // callsuper / callsupervoid
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const receiver = stack.pop();
                const ret = this._opCallSuper(ownerCls, receiver, mn, callArgs);
                if (op === 0x45) stack.push(ret);
                break;
              }
              case 0x46: case 0x4c: case 0x4f: { // callproperty / callproplex / callpropvoid
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const receiver = stack.pop();
                const ret = this._opCallProp(op, mn, receiver, callArgs, ownerCls);
                if (op !== 0x4f) stack.push(ret);
                break;
              }
              case 0x47: return undefined;
              case 0x48: return stack.pop();
              case 0x49: { // constructsuper
                const argc = arg1[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const obj = stack.pop();
                this._opConstructSuper(ownerCls, obj, callArgs);
                break;
              }
              case 0x4a: { // constructprop
                const argc = arg2[curIp];
                const callArgs = argc > 0 ? stack.splice(stack.length - argc, argc) : _EMPTY_ARGS;
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push(this._opConstructProp(mn, obj, callArgs, ownerCls));
                break;
              }
              case 0x53: { // applytype
                const argCount = arg1[curIp];
                const typeArgs = argCount > 0 ? stack.splice(stack.length - argCount, argCount) : _EMPTY_ARGS;
                const baseType = stack.pop();
                stack.push(this._opApplyType(baseType, typeArgs));
                break;
              }
              case 0x55: { // newobject
                const argc = arg1[curIp];
                const o = {};
                const pairs = stack.splice(stack.length - argc * 2, argc * 2);
                for (let k = 0; k < pairs.length; k += 2) o[String(pairs[k])] = pairs[k + 1];
                stack.push(o);
                break;
              }
              case 0x56: { // newarray
                const argc = arg1[curIp];
                stack.push(argc > 0 ? stack.splice(stack.length - argc, argc) : []);
                break;
              }
              case 0x57: { // newactivation
                const act = {};
                if (ir.activationSlotNames) {
                  Object.defineProperty(act, '_slotNames', { value: ir.activationSlotNames, enumerable: false, configurable: true });
                  for (let si = 1; si < ir.activationSlotNames.length; si++) {
                    const sn = ir.activationSlotNames[si];
                    if (sn) act[sn] = undefined;
                  }
                }
                stack.push(act);
                break;
              }
              case 0x58: { // newclass
                stack.pop();
                stack.push(this._ensureAbcClass(abc, arg1[curIp], scopes));
                break;
              }
              case 0x59: { // getdescendants
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push((obj instanceof AS3XML || obj instanceof AS3XMLList) ? obj.descendants(mn.name) : new AS3XMLList([]));
                break;
              }
              case 0x5a: { // newcatch
                const catchScope = {};
                const exIdx = arg1[curIp];
                const rawEx = method.body && method.body.exceptions && method.body.exceptions[exIdx];
                if (rawEx && rawEx.varNameIdx > 0) {
                  const vmn = cpool.multinames[rawEx.varNameIdx];
                  if (vmn && vmn.name) catchScope[vmn.name] = undefined;
                }
                stack.push(catchScope);
                break;
              }

              // Scope & property lookup
              case 0x5d: case 0x5e: case 0x5f: {
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                stack.push(this._findInScopes(scopes, mn, op === 0x5d, ownerCls));
                break;
              }
              case 0x60: { // getlex
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const owner = this._findInScopes(scopes, mn, true, ownerCls);
                stack.push(this._getProp(owner, mn.name, mn.qname, ownerCls, mn.isPrivate, mn.isAttr, mn.rawKey, mn));
                break;
              }
              case 0x61: case 0x68: { // setproperty / initproperty
                const val = stack.pop();
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                this._setProp(obj, mn.name, val, ownerCls, mn.isPrivate, mn.isAttr, mn.rawKey);
                break;
              }
              case 0x62: stack.push(locals[arg1[curIp]]); break;
              case 0x63: locals[arg1[curIp]] = stack.pop(); break;
              case 0x64: stack.push(scopes[0] || this._globalScope); break;
              case 0x65: {
                const si = baseScopeLen + arg1[curIp];
                stack.push(si < scopes.length ? scopes[si] : (scopes[arg1[curIp]] || this._globalScope));
                break;
              }
              case 0x67: stack.push(scopes[arg1[curIp]] || this._globalScope); break;
              case 0x66: { // getproperty
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                stack.push(this._getProp(obj, mn.name, mn.qname, ownerCls, mn.isPrivate, mn.isAttr, mn.rawKey, mn));
                break;
              }
              case 0x6a: { // deleteproperty
                const mn = mnCache[curIp] || this._resolveMultiname(cpool, arg1[curIp], stack);
                const obj = stack.pop();
                if (obj && typeof obj === 'object') {
                  if (obj instanceof AS3XML && mn.isAttr) {
                    delete obj._attrs[mn.name];
                    stack.push(true);
                  } else {
                    stack.push(obj instanceof Map ? obj.delete(mn.rawKey !== undefined ? mn.rawKey : mn.name) : delete obj[mn.name]);
                  }
                } else {
                  stack.push(false);
                }
                break;
              }
              case 0x6b: { // deletepropertylate
                const key = stack.pop();
                const obj = stack.pop();
                if (obj && typeof obj === 'object') {
                  stack.push(obj instanceof Map ? obj.delete(key) : delete obj[String(key)]);
                } else {
                  stack.push(false);
                }
                break;
              }
              case 0x6c: stack.push(this._opGetSlot(stack.pop(), arg1[curIp])); break;
              case 0x6d: { const val = stack.pop(), obj = stack.pop(); this._opSetSlot(obj, arg1[curIp], val); break; }
              case 0x6e: stack.push(this._opGetSlot(scopes[0] || this._globalScope, arg1[curIp])); break;
              case 0x6f: this._opSetSlot(scopes[0] || this._globalScope, arg1[curIp], stack.pop()); break;

              // Coercions, XML escaping & type tests
              case 0x70: { const v = stack.pop(); stack.push(v === null ? 'null' : v === undefined ? 'undefined' : String(v)); break; }
              case 0x71: { const v = stack.pop(); stack.push((v instanceof AS3XML || v instanceof AS3XMLList) ? v.toXMLString() : _escapeXmlElem(v)); break; }
              case 0x72: stack.push(_escapeXmlAttr(stack.pop())); break;
              case 0x73: case 0x83: stack.push(Number(stack.pop()) | 0); break;
              case 0x74: case 0x88: stack.push(Number(stack.pop()) >>> 0); break;
              case 0x75: case 0x84: stack.push(Number(stack.pop())); break;
              case 0x76: case 0x81: stack.push(Boolean(stack.pop())); break;
              case 0x77: {
                const v = stack.pop();
                if (v === null || v === undefined) throw new AVM2ThrownValue(new TypeError('Cannot convert null or undefined to Object'));
                stack.push(v);
                break;
              }
              case 0x78: {
                const v = stack.pop();
                if (!(v instanceof AS3XML || v instanceof AS3XMLList)) throw new AVM2ThrownValue(new TypeError('Filter operator not supported on type'));
                stack.push(v);
                break;
              }
              case 0x80: {
                const mn = mnCache[curIp] || cpool.multinames[arg1[curIp]];
                stack.push(this._coerceType(stack.pop(), mn ? mn.name : '*'));
                break;
              }
              case 0x85: { const v = stack.pop(); stack.push(v === null || v === undefined ? null : String(v)); break; }
              case 0x86: { // astype
                const mn = mnCache[curIp] || cpool.multinames[arg1[curIp]];
                const v = stack.pop();
                const ok = mn ? this._isInstanceOf(v, null, mn.qname || mn.name) : false;
                stack.push(ok ? v : null);
                break;
              }
              case 0x87: { // astypelate
                const t = stack.pop();
                const v = stack.pop();
                stack.push(this._isInstanceOf(v, t) ? v : null);
                break;
              }
              case 0x89: { const v = stack.pop(); stack.push(v === undefined ? null : v); break; }

              // Arithmetic & logic
              case 0x90: stack.push(-Number(stack.pop())); break;
              case 0x91: stack.push(Number(stack.pop()) + 1); break;
              case 0x92: { const r = arg1[curIp]; locals[r] = Number(locals[r]) + 1; break; }
              case 0x93: stack.push(Number(stack.pop()) - 1); break;
              case 0x94: { const r = arg1[curIp]; locals[r] = Number(locals[r]) - 1; break; }
              case 0x95: { const v = stack.pop(); stack.push(v === null ? 'object' : typeof v); break; }
              case 0x96: stack.push(!Boolean(stack.pop())); break;
              case 0x97: stack.push(~(Number(stack.pop()) | 0)); break;

              case 0xa0: { const b = stack.pop(), a = stack.pop(); stack.push((typeof a === 'string' || typeof b === 'string') ? String(a) + String(b) : Number(a) + Number(b)); break; }
              case 0xa1: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) - Number(b)); break; }
              case 0xa2: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) * Number(b)); break; }
              case 0xa3: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) / Number(b)); break; }
              case 0xa4: { const b = stack.pop(), a = stack.pop(); stack.push(Number(a) % Number(b)); break; }
              case 0xa5: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) << (Number(b) & 0x1f)); break; }
              case 0xa6: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) >> (Number(b) & 0x1f)); break; }
              case 0xa7: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) >>> 0) >>> (Number(b) & 0x1f)); break; }
              case 0xa8: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) & (Number(b) | 0)); break; }
              case 0xa9: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) | (Number(b) | 0)); break; }
              case 0xaa: { const b = stack.pop(), a = stack.pop(); stack.push((Number(a) | 0) ^ (Number(b) | 0)); break; }
              case 0xab: { const b = stack.pop(), a = stack.pop(); stack.push(a == b); break; }
              case 0xac: { const b = stack.pop(), a = stack.pop(); stack.push(a === b); break; }
              case 0xad: { const b = stack.pop(), a = stack.pop(); stack.push(a < b); break; }
              case 0xae: { const b = stack.pop(), a = stack.pop(); stack.push(a <= b); break; }
              case 0xaf: { const b = stack.pop(), a = stack.pop(); stack.push(a > b); break; }
              case 0xb0: { const b = stack.pop(), a = stack.pop(); stack.push(a >= b); break; }
              case 0xb1: case 0xb3: {
                const t = stack.pop();
                const v = stack.pop();
                stack.push(this._isInstanceOf(v, t));
                break;
              }
              case 0xb2: {
                const mn = mnCache[curIp] || cpool.multinames[arg1[curIp]];
                const v = stack.pop();
                stack.push(mn ? this._isInstanceOf(v, null, mn.qname || mn.name) : false);
                break;
              }
              case 0xb4: {
                const obj = stack.pop();
                const k = stack.pop();
                stack.push(Boolean(obj && typeof obj === 'object' && (obj instanceof Map ? obj.has(k) : (k in obj))));
                break;
              }

              // Integer arithmetic
              case 0xc0: stack.push((Number(stack.pop()) | 0) + 1 | 0); break;
              case 0xc1: stack.push((Number(stack.pop()) | 0) - 1 | 0); break;
              case 0xc2: { const r = arg1[curIp]; locals[r] = ((Number(locals[r]) | 0) + 1) | 0; break; }
              case 0xc3: { const r = arg1[curIp]; locals[r] = ((Number(locals[r]) | 0) - 1) | 0; break; }
              case 0xc4: stack.push(-(Number(stack.pop()) | 0) | 0); break;
              case 0xc5: { const b = stack.pop(), a = stack.pop(); stack.push(((a | 0) + (b | 0)) | 0); break; }
              case 0xc6: { const b = stack.pop(), a = stack.pop(); stack.push(((a | 0) - (b | 0)) | 0); break; }
              case 0xc7: { const b = stack.pop(), a = stack.pop(); stack.push(Math.imul(a | 0, b | 0)); break; }

              // Fast local opcodes
              case 0xd0: stack.push(locals[0]); break;
              case 0xd1: stack.push(locals[1]); break;
              case 0xd2: stack.push(locals[2]); break;
              case 0xd3: stack.push(locals[3]); break;
              case 0xd4: locals[0] = stack.pop(); break;
              case 0xd5: locals[1] = stack.pop(); break;
              case 0xd6: locals[2] = stack.pop(); break;
              case 0xd7: locals[3] = stack.pop(); break;

              default: {
                const hexOp = `0x${op.toString(16).toUpperCase().padStart(2, '0')}`;
                if (this._rtUnhandledOpcodes.size < 32) this._rtUnhandledOpcodes.add(hexOp);
                this._warnings.push(`Unsupported AVM2 opcode ${hexOp} at pc=${pcs[curIp]}`);
                break;
              }
            }
          } catch (innerErr) {
            if (innerErr instanceof AVM2BudgetExceededError) throw innerErr;
            const rawVal = innerErr instanceof AVM2ThrownValue ? innerErr.value : innerErr;
            let caught = false;
            if (exceptions && exceptions.length > 0) {
              const opPc = pcs[curIp];
              for (let ei = 0; ei < exceptions.length; ei++) {
                const ex = exceptions[ei];
                if (opPc >= ex.fromPc && opPc < ex.toPc) {
                  const typeOk = !ex.excType || ex.excType === '*' || ex.excType === 'Object' || this._isInstanceOf(rawVal, null, ex.excType);
                  if (typeOk) {
                    stack.length = 0;
                    scopes.length = baseScopeLen;
                    stack.push(rawVal);
                    ip = ex.targetIdx;
                    caught = true;
                    break;
                  }
                }
              }
            }
            if (!caught) {
              // Unwind uncaught exceptions to enclosing AVM2 try/catch frames!
              if (this._callDepth > 1) throw innerErr;
              const errMsg = `AVM2 runtime exception: ${rawVal && rawVal.message ? rawVal.message : String(rawVal)}`;
              this._warnings.push(errMsg);
              if (this._rtErrors.size < 16) this._rtErrors.add(errMsg.slice(0, 120));
              return undefined;
            }
          }
        }
      } finally {
        for (let i = 0; i < lc; i++) locals[i] = undefined;
        stack.length = 0;
        scopes.length = 0;
        this._callDepth--;
        if (ownDeadline) this._inTickBudget = false;
      }
      return undefined;
    }
  }

  NS._Avm2ExecMethods = _Avm2ExecMethods;
  global.__AST_AVM2__ = NS;
  if (typeof module !== "undefined" && module.exports) module.exports = { _Avm2ExecMethods };
})(typeof window !== "undefined" ? window : globalThis);
