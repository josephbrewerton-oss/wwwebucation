/**
 * static/player/ast-bbc-6502.js — Clean-Room Zero-ROM MOS 6502 CPU & BBC Model B Hardware Co-Processor
 * Copyright (c) 2026 Joseph Brewerton. SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Strictly lazy-loaded ONLY when a BBC cartridge uses 6502 binaries, CALL/USR, or optional BYO Acorn ROMs
 * (0 KB initial SPA boot; zero copyrighted ROMs shipped; 100% Pure W3C SVG RLE screen renderer; CSP-safe).
 */

(function (global) {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BBC_PALETTE = ['#000000', '#ff0000', '#00ff00', '#ffff00', '#0000ff', '#ff00ff', '#00ffff', '#ffffff'];

  // Status flag bit masks (NV-BDIZC) & Model B clock constants (2.00 MHz / 50 Hz PAL / 100 Hz MOS)
  const F_C = 0x01, F_Z = 0x02, F_I = 0x04, F_D = 0x08, F_B = 0x10, F_U = 0x20, F_V = 0x40, F_N = 0x80;
  const SENTINEL_RET = 0xfff8; // Return sentinel for BASIC CALL/USR
  const CPU_HZ = 2000000;
  const VSYNC_CYCLES = 40000;    // 50 Hz PAL VSync (20 ms)
  const CENTISEC_CYCLES = 20000; // 100 Hz MOS centisecond tick (10 ms)

  function makeViaTimer(freeRun) {
    return { t1c: freeRun ? 9998 : 0xffff, t1l: freeRun ? 9998 : 0xffff, t1Run: freeRun, t2c: 0xffff, t2l: 0xffff, t2Run: false };
  }

  class BbcModelB6502 {
    constructor(runtime) {
      this.rt = runtime;
      this.ram = runtime.ram; // Shared 64 KB buffer (lower 32 KB active RAM)
      this.osRom = null; // Optional BYO 16 KB Acorn OS 1.20 ROM
      this.sidewaysRoms = new Array(16).fill(null); // Optional BYO Sideways ROMs (BASIC II, DFS)
      this.sidewaysRam = { 4: new Uint8Array(16384), 5: new Uint8Array(16384) }; // 32 KB clean-room Sideways RAM
      this.romBank = 15;
      this._binCache = new Map();
      this._execReplaced = false;

      // BBC Model B SHEILA hardware registers
      this.crtcIdx = 0;
      this.crtcRegs = new Uint8Array(18);
      this.ulaCtrl = 0x4b; // Default Mode 7 Teletext bit set
      this.ulaPalette = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7]);
      this.sysVia = new Uint8Array(16);
      this.userVia = new Uint8Array(16);
      this._sv = makeViaTimer(true);
      this._uv = makeViaTimer(false);
      this.ic32 = 0xff;
      this._snLatchCh = 0;
      this._snLatchType = 0;
      this._snTone = new Uint16Array(4);
      this._snVol = new Uint8Array([15, 15, 15, 15]);

      this.screenDirty = false;
      this.screenBase = 0x7c00;
      this._fbGroup = null;
      this._fbPaths = null;
      this._fbPrevD = null;
      this._yieldFrame = false;
      this._waitingVsync = false;
      this._cycleAccum = 0;
      this._vsyncRem = VSYNC_CYCLES;
      this._csRem = CENTISEC_CYCLES;
      this._viaOdd = 0;
      this.centisecs = 0;
      this.vsyncCount = 0;

      this.resetCpu();
    }

    resetCpu() {
      this.A = 0;
      this.X = 0;
      this.Y = 0;
      this.SP = 0xff;
      this.P = F_U | F_I;
      this.PC = 0x0e00;
      this.cycles = 0;
      this.halted = true;
      this._yieldFrame = false;
      this._waitingVsync = false;
      this._execReplaced = false;
      this._cycleAccum = 0;
      this._vsyncRem = VSYNC_CYCLES;
      this._csRem = CENTISEC_CYCLES;
      this._viaOdd = 0;
      this.centisecs = 0;
      this.vsyncCount = 0;
      this.sysVia.fill(0);
      this.userVia.fill(0);
      this.sysVia[0x0b] = 0x40; // T1 free-running (100 Hz MOS tick)
      this.sysVia[0x0e] = 0x42; // Enable T1 + CA1 VSync IRQs
      this._sv = makeViaTimer(true);
      this._uv = makeViaTimer(false);
      // Default HLE IRQ1V vector (&0204 -> &FFF0) so user IRQ chains return cleanly
      if (!this.osRom) { this.ram[0x0204] = 0xf0; this.ram[0x0205] = 0xff; }
    }

    loadRom(kind, bytes) {
      if (!(bytes instanceof Uint8Array) || bytes.length < 4096) return false;
      const rom = new Uint8Array(16384);
      rom.set(bytes.subarray(0, Math.min(16384, bytes.length)));
      const k = String(kind || '').toLowerCase();
      if (k === 'os' || k === 'mos') {
        this.osRom = rom;
        return true;
      }
      if (k === 'basic') {
        this.sidewaysRoms[15] = rom;
        this.romBank = 15;
        return true;
      }
      if (k === 'dfs') {
        this.sidewaysRoms[14] = rom;
        return true;
      }
      const slot = parseInt(k, 10);
      if (slot >= 0 && slot <= 15) {
        this.sidewaysRoms[slot] = rom;
        return true;
      }
      return false;
    }

    bootByoOs() {
      if (!this.osRom) return false;
      this.resetCpu();
      const lo = this.read(0xfffc);
      const hi = this.read(0xfffd);
      this.PC = lo | (hi << 8);
      this.halted = false;
      return true;
    }

    startAt(addr) {
      this.resetCpu();
      this.PC = addr & 0xffff;
      this._push((SENTINEL_RET - 1) >> 8);
      this._push((SENTINEL_RET - 1) & 0xff);
      this.halted = false;
    }

    callSubroutine(addr, a, x, y, maxCycles) {
      const savedPC = this.PC, savedSP = this.SP, savedHalted = this.halted;
      this.A = a & 0xff;
      this.X = x & 0xff;
      this.Y = y & 0xff;
      this.PC = addr & 0xffff;
      this.halted = false;
      this._execReplaced = false;
      this._vsyncHit = false;
      this._push((SENTINEL_RET - 1) >> 8);
      this._push((SENTINEL_RET - 1) & 0xff);
      this.stepBudget(maxCycles || 120000);
      const retVal = (this.A | (this.X << 8) | (this.Y << 16) | (this.P << 24)) | 0;
      if (!this._execReplaced) {
        this.PC = savedPC;
        this.SP = savedSP;
        this.halted = savedHalted;
      }
      if (this.screenDirty) this.flushScreenRamToSvg();
      return retVal;
    }

    // --- Memory & SHEILA I/O Bus ---
    read(addr) {
      const a = addr & 0xffff;
      if (a < 0x8000) return this.ram[a];
      if (a < 0xc000) {
        const bank = this.sidewaysRoms[this.romBank] || this.sidewaysRam[this.romBank];
        return bank ? bank[a - 0x8000] : 0xff;
      }
      if (a >= 0xfe00 && a < 0xff00) return this._readSheila(a);
      if (this.osRom) return this.osRom[a - 0xc000];
      // Clean-room HLE MOS fallback bytes (RTS stub)
      return 0x60;
    }

    write(addr, val) {
      const a = addr & 0xffff;
      const v = val & 0xff;
      if (a < 0x8000) {
        this.ram[a] = v;
        if (a >= ((this.ulaCtrl & 0x02) ? 0x7c00 : 0x3000)) this.screenDirty = true;
        return;
      }
      if (a < 0xc000) {
        if (!this.sidewaysRoms[this.romBank] && this.sidewaysRam[this.romBank]) {
          this.sidewaysRam[this.romBank][a - 0x8000] = v;
        }
        return;
      }
      if (a >= 0xfe00 && a < 0xff00) {
        this._writeSheila(a, v);
      }
    }

    _readVia(via, tm, reg, isSys) {
      if (reg === 0x04) { via[0x0d] &= ~0x40; return tm.t1c & 0xff; }
      if (reg === 0x05) return (tm.t1c >> 8) & 0xff;
      if (reg === 0x06) return tm.t1l & 0xff;
      if (reg === 0x07) return (tm.t1l >> 8) & 0xff;
      if (reg === 0x08) { via[0x0d] &= ~0x20; return tm.t2c & 0xff; }
      if (reg === 0x09) return (tm.t2c >> 8) & 0xff;
      if (reg === 0x0d) {
        const active = via[0x0d] & 0x7f;
        return active | ((active & via[0x0e]) ? 0x80 : 0);
      }
      if (reg === 0x0e) return (via[0x0e] & 0x7f) | 0x80;
      if (isSys && (reg === 0x01 || reg === 0x0f)) {
        const code = via[0x0f] & 0x7f;
        const pressed = this.rt && this.rt._pressedInkeys && this.rt._pressedInkeys.has(-(code + 1));
        return pressed ? (code | 0x80) : code;
      }
      return via[reg];
    }

    _writeVia(via, tm, reg, v, isSys) {
      if (reg === 0x04 || reg === 0x06) { tm.t1l = (tm.t1l & 0xff00) | v; via[reg] = v; return; }
      if (reg === 0x05) {
        tm.t1l = (tm.t1l & 0x00ff) | (v << 8);
        tm.t1c = tm.t1l;
        tm.t1Run = true;
        via[0x0d] &= ~0x40;
        via[reg] = v;
        return;
      }
      if (reg === 0x07) { tm.t1l = (tm.t1l & 0x00ff) | (v << 8); via[0x0d] &= ~0x40; via[reg] = v; return; }
      if (reg === 0x08) { tm.t2l = (tm.t2l & 0xff00) | v; via[reg] = v; return; }
      if (reg === 0x09) {
        tm.t2l = (tm.t2l & 0x00ff) | (v << 8);
        tm.t2c = tm.t2l;
        tm.t2Run = true;
        via[0x0d] &= ~0x20;
        via[reg] = v;
        return;
      }
      if (reg === 0x0d) { via[0x0d] &= ~(v & 0x7f); return; }
      if (reg === 0x0e) {
        if (v & 0x80) via[0x0e] = (via[0x0e] | (v & 0x7f)) & 0x7f;
        else via[0x0e] &= ~(v & 0x7f);
        return;
      }
      via[reg] = v;
      if (isSys && reg === 0x00) {
        const bit = v & 0x07;
        if (v & 0x08) this.ic32 |= (1 << bit);
        else this.ic32 &= ~(1 << bit);
        if ((this.ic32 & 1) === 0) this._writeSn76489(via[0x0f]);
      }
    }

    _readSheila(a) {
      if (a === 0xfe01) return this.crtcRegs[this.crtcIdx] || 0;
      if (a >= 0xfe40 && a <= 0xfe4f) return this._readVia(this.sysVia, this._sv, a & 0x0f, true);
      if (a >= 0xfe60 && a <= 0xfe6f) return this._readVia(this.userVia, this._uv, a & 0x0f, false);
      return 0xff;
    }

    _writeSheila(a, v) {
      if (a === 0xfe00) { this.crtcIdx = v % 18; return; }
      if (a === 0xfe01) {
        this.crtcRegs[this.crtcIdx] = v;
        if (this.crtcIdx === 12 || this.crtcIdx === 13) this.screenDirty = true;
        return;
      }
      if (a === 0xfe20) { this._setUlaCtrl(v); return; }
      if (a === 0xfe21) {
        const log = (v >> 4) & 0x0f;
        const phys = (v & 0x07) ^ 0x07; // Authentic BBC ULA inverted physical bits
        this.ulaPalette[log] = phys;
        if (this.rt && this.rt.palette && log < this.rt.palette.length) this.rt.palette[log] = phys;
        this.screenDirty = true;
        return;
      }
      if (a === 0xfe30) { this.romBank = v & 0x0f; this.ram[0xf4] = this.romBank; return; }
      if (a >= 0xfe40 && a <= 0xfe4f) { this._writeVia(this.sysVia, this._sv, a & 0x0f, v, true); return; }
      if (a >= 0xfe60 && a <= 0xfe6f) { this._writeVia(this.userVia, this._uv, a & 0x0f, v, false); }
    }

    _writeSn76489(byte) {
      if (byte & 0x80) {
        this._snLatchCh = (byte >> 5) & 3;
        this._snLatchType = (byte >> 4) & 1;
        if (this._snLatchType === 1) {
          this._snVol[this._snLatchCh] = byte & 0x0f;
          const att = byte & 0x0f;
          if (att < 15 && this.rt && typeof this.rt._sound === 'function') {
            const period = Math.max(1, this._snTone[this._snLatchCh] || 120);
            const hz = 125000 / period;
            const bbcPitch = Math.max(0, Math.min(255, Math.round(101 + 48 * Math.log2(Math.max(55, hz) / 440))));
            this.rt._sound(this._snLatchCh, -(15 - att), bbcPitch, 2);
          }
        } else {
          this._snTone[this._snLatchCh] = (this._snTone[this._snLatchCh] & 0x3f0) | (byte & 0x0f);
        }
      } else if (this._snLatchType === 0) {
        this._snTone[this._snLatchCh] = (this._snTone[this._snLatchCh] & 0x0f) | ((byte & 0x3f) << 4);
      }
    }

    _setUlaCtrl(v) {
      this.ulaCtrl = v & 0xff;
      this.screenDirty = true;
      if (this.rt) {
        if (v & 0x02) this.rt.modeNum = 7;
        else if (v & 0x10) this.rt.modeNum = (v & 0x0c) === 0x0c ? 0 : (v & 0x0c) === 0x08 ? 1 : 2;
        else this.rt.modeNum = (v & 0x0c) === 0x08 ? 4 : 5;
      }
    }

    // --- Clean-Room Zero-ROM BBC MOS HLE Trap Dispatcher ---
    _tryMosHleTrap(pc) {
      if (this.osRom) return false;
      if (pc === SENTINEL_RET) {
        this.halted = true;
        return true;
      }
      if (pc === 0xfff0) { // HLE default IRQ1V exit (ack T1/VSync, restore A from $FC, RTI)
        this.sysVia[0x0d] &= ~0x42;
        this.A = this.ram[0xfc];
        this.P = (this._pull() & ~F_B) | F_U;
        const lo = this._pull(), hi = this._pull();
        this.PC = lo | (hi << 8);
        this.cycles += 12;
        return true;
      }
      if (pc < 0xffb9) return false;

      const rt = this.rt;
      switch (pc) {
        case 0xffee: // OSWRCH
          if (rt && rt._vdu) rt._vdu(this.A);
          break;
        case 0xffe7: // OSNEWL
          if (rt && rt._vdu) { rt._vdu(10); rt._vdu(13); }
          break;
        case 0xffe3: // OSASCI
          if (this.A === 13) { if (rt && rt._vdu) { rt._vdu(10); rt._vdu(13); } }
          else if (rt && rt._vdu) rt._vdu(this.A);
          break;
        case 0xffe0: // OSRDCH
          if (rt && rt._keyQueue && rt._keyQueue.length > 0) {
            this.A = rt._keyQueue.shift() & 0xff;
            this._setFlag(F_C, this.A === 27);
          } else {
            this._yieldFrame = true;
            return true; // Re-try next frame without popping RTS
          }
          break;
        case 0xfff4: // OSBYTE
          this._execOsByte();
          break;
        case 0xfff1: // OSWORD
          this._execOsWord();
          break;
        case 0xfff7: { // OSCLI
          const ptr = (this.X | (this.Y << 8)) & 0xffff;
          let cmd = '';
          for (let i = 0; i < 128; i++) {
            const c = this.read(ptr + i);
            if (c === 13 || c === 0) break;
            cmd += String.fromCharCode(c);
          }
          if (rt && rt._oscli) rt._oscli(cmd);
          if (this._execReplaced) return true;
          break;
        }
        case 0xffce: { // OSFIND
          if (this.A === 0) {
            if (rt && rt._fileHandles) {
              if (this.Y === 0) rt._fileHandles.clear();
              else rt._fileHandles.delete(this.Y);
            }
          } else {
            const ptr = (this.X | (this.Y << 8)) & 0xffff;
            let name = '';
            for (let i = 0; i < 64; i++) {
              const c = this.read(ptr + i);
              if (c === 13 || c === 0) break;
              name += String.fromCharCode(c);
            }
            const mode = (this.A & 0xc0) === 0x40 ? 'r' : (this.A & 0xc0) === 0x80 ? 'w' : 'rw';
            this.A = rt && rt._openVirtualFile ? (rt._openVirtualFile(name, mode) & 0xff) : 0;
          }
          break;
        }
        case 0xffd7: { // OSBGET
          const f = rt && rt._fileHandles ? rt._fileHandles.get(this.Y) : null;
          if (f && f.pos < f.data.length) {
            this.A = f.data[f.pos++] & 0xff;
            this._setFlag(F_C, false);
          } else {
            this.A = 0xfe;
            this._setFlag(F_C, true);
          }
          break;
        }
        case 0xffd4: { // OSBPUT
          const f = rt && rt._fileHandles ? rt._fileHandles.get(this.Y) : null;
          if (f) f.data[f.pos++] = this.A & 0xff;
          break;
        }
        case 0xffda: // OSARGS
          if (this.A === 0 && this.Y === 0) this.A = 4; // Acorn DFS filing system ID
          break;
        case 0xffd1: { // OSGBPB (A=6: read current drive/dir)
          if (this.A === 6) {
            const ptr = (this.X | (this.Y << 8)) & 0xffff;
            const buf = this.read(ptr + 1) | (this.read(ptr + 2) << 8);
            this.write(buf, 1); this.write(buf + 1, 48); // "0"
            this.write(buf + 2, 1); this.write(buf + 3, 36); // "$"
          }
          break;
        }
        default:
          return false;
      }

      // Emulate RTS from MOS call
      const lo = this._pull();
      const hi = this._pull();
      this.PC = ((lo | (hi << 8)) + 1) & 0xffff;
      this.cycles += 12;
      return true;
    }

    _execOsByte() {
      const rt = this.rt;
      switch (this.A) {
        case 0: this.X = 1; break; // OS 1.20 compatible
        case 15: case 21: if (rt) rt._keyQueue = []; break;
        case 19: this._waitingVsync = true; this._vsyncHit = true; break; // Wait for exact 50 Hz PAL VSync
        case 121: { // Keyboard scan
          const code = this.X & 0x7f;
          const pressed = rt && rt._pressedInkeys && rt._pressedInkeys.has(-(code + 1));
          this.X = pressed ? (code | 0x80) : 0;
          break;
        }
        case 129: { // INKEY(X, Y)
          if (this.Y === 0xff) {
            if (this.X === 0) {
              this.X = (rt && rt.program && rt.program.osId) || 1;
              this.Y = 0;
            } else {
              const negKey = -((256 - this.X) & 0xff);
              const pressed = rt && rt._pressedInkeys && rt._pressedInkeys.has(negKey);
              this.X = pressed ? 0xff : 0x00;
              this.Y = pressed ? 0xff : 0x00;
            }
          } else if (rt && rt._keyQueue && rt._keyQueue.length > 0) {
            this.X = rt._keyQueue.shift() & 0xff;
            this.Y = 0;
            this._setFlag(F_C, false);
          } else {
            this.X = 0;
            this.Y = 0xff;
            this._setFlag(F_C, true);
          }
          break;
        }
        case 131: this.X = 0x00; this.Y = 0x0e; break; // OSHWM (&0E00)
        case 132: { // HIMEM
          const m = rt ? rt.modeNum : 7;
          this.X = 0; this.Y = m === 7 ? 0x7c : (m === 4 || m === 5) ? 0x58 : 0x30;
          break;
        }
        case 133: { // HIMEM for mode X
          const m = this.X & 7;
          this.X = 0; this.Y = m === 7 ? 0x7c : (m === 4 || m === 5) ? 0x58 : m === 6 ? 0x60 : m === 3 ? 0x40 : 0x30;
          break;
        }
        case 134:
          this.X = rt ? (rt.curCol & 0xff) : 0;
          this.Y = rt ? (rt.curRow & 0xff) : 0;
          break;
        case 135:
          this.X = rt && rt.grid && rt.grid[rt.curRow] && rt.grid[rt.curRow][rt.curCol] ? (rt.grid[rt.curRow][rt.curCol].raw & 0xff) : 32;
          this.Y = rt ? (rt.modeNum & 7) : 7;
          break;
        case 154: this._setUlaCtrl(this.X); break; // Write Video ULA control register
        case 252: this.X = 15; break; // Current language ROM slot
        default: break;
      }
    }

    _readVirtualDfsSector(lba) {
      const prog = this.rt && this.rt.program;
      if (!prog) return null;
      if (lba < 2 && prog.cat) {
        let cat = this._binCache.get('__cat');
        if (!cat) { cat = this.rt._decodeBinB64(prog.cat); this._binCache.set('__cat', cat); }
        return cat.subarray(lba * 256, (lba + 1) * 256);
      }
      const bins = prog.bins;
      if (!bins) return null;
      const keys = Object.keys(bins);
      for (let i = 0; i < keys.length; i++) {
        const b = bins[keys[i]];
        if (typeof b.startSector !== 'number') continue;
        const nSec = Math.max(1, Math.ceil(b.length / 256));
        if (lba >= b.startSector && lba < b.startSector + nSec) {
          let bytes = this._binCache.get(keys[i]);
          if (!bytes) { bytes = this.rt._decodeBinB64(b.b64); this._binCache.set(keys[i], bytes); }
          const off = (lba - b.startSector) * 256;
          return bytes.subarray(off, Math.min(bytes.length, off + 256));
        }
      }
      return null;
    }

    _execOsWord() {
      const rt = this.rt;
      const ptr = (this.X | (this.Y << 8)) & 0xffff;
      if (this.A === 1) { // Read deterministic 100 Hz MOS centisecond clock
        const cs = this.centisecs >>> 0;
        this.write(ptr, cs & 0xff);
        this.write(ptr + 1, (cs >>> 8) & 0xff);
        this.write(ptr + 2, (cs >>> 16) & 0xff);
        this.write(ptr + 3, (cs >>> 24) & 0xff);
        this.write(ptr + 4, 0);
      } else if (this.A === 2) { // Write 5-byte centisecond clock
        this.centisecs = (this.read(ptr) | (this.read(ptr + 1) << 8) | (this.read(ptr + 2) << 16) | (this.read(ptr + 3) << 24)) >>> 0;
      } else if (this.A === 5) { // Read byte from I/O processor memory
        const target = this.read(ptr) | (this.read(ptr + 1) << 8);
        this.write(ptr + 4, this.read(target));
      } else if (this.A === 7 && rt && rt._sound) { // SOUND block
        const s16 = (off) => { const v = this.read(ptr + off) | (this.read(ptr + off + 1) << 8); return v >= 0x8000 ? v - 0x10000 : v; };
        rt._sound(s16(0), s16(2), s16(4), s16(6));
      } else if (this.A === 9 && rt && rt._point) { // POINT(x,y)
        const x = this.read(ptr) | (this.read(ptr + 1) << 8);
        const y = this.read(ptr + 2) | (this.read(ptr + 3) << 8);
        this.write(ptr + 4, rt._point(x, y) & 0xff);
      } else if (this.A === 0x7f) { // Acorn DFS virtual sector read (8271 FDC cmd &53)
        const dest = this.read(ptr + 1) | (this.read(ptr + 2) << 8);
        const nParams = this.read(ptr + 5);
        const cmd = this.read(ptr + 6);
        if (cmd === 0x53) {
          const lba0 = this.read(ptr + 7) * 10 + this.read(ptr + 8);
          const cnt = this.read(ptr + 9) & 0x1f;
          for (let s = 0; s < cnt; s++) {
            const sec = this._readVirtualDfsSector(lba0 + s);
            for (let b = 0; b < 256; b++) this.write(dest + s * 256 + b, sec && b < sec.length ? sec[b] : 0);
          }
          this.write(ptr + 7 + nParams, 0);
        }
      }
    }

    // --- Pure-SVG Screen RAM Renderer (Mode 7 Teletext & Bitmap Modes 0/1/2/4/5, <= 8 RLE <path>s) ---
    flushScreenRamToSvg() {
      this.screenDirty = false;
      const rt = this.rt;
      if (!rt || !rt.doc) return;

      const isTeletext = (this.ulaCtrl & 0x02) !== 0 || rt.modeNum === 7;
      if (isTeletext) {
        if (rt.printCount === 0 && rt.grid && rt.grid.length >= 25) {
          // Direct Mode 7 Teletext screen RAM: 0x7C00..0x7FE7 (40 x 25 bytes)
          for (let r = 0; r < 25; r++) {
            for (let c = 0; c < 40; c++) {
              const b = this.ram[0x7c00 + r * 40 + c];
              if (b !== 0) {
                const cell = rt.grid[r][c];
                if (cell.raw !== b) {
                  cell.raw = b;
                  cell.ch = (b >= 32 && b < 127) ? String.fromCharCode(b) : ' ';
                  rt.dirtyRows.add(r);
                }
              }
            }
          }
        }
        return;
      }

      // Bitmap Modes (Mode 2: 160x256 16-col @ &3000; Mode 1: 320x256 4-col @ &3000; Mode 0/4: 2-col)
      if (!rt.gfxRoot) return;
      if (!this._fbGroup || this._fbGroup.parentNode !== rt.gfxRoot) {
        this._fbGroup = rt.doc.createElementNS(SVG_NS, 'g');
        this._fbGroup.setAttribute('id', 'bbc-6502-fb');
        this._fbPaths = new Array(8);
        this._fbPrevD = ['', '', '', '', '', '', '', ''];
        for (let c = 1; c < 8; c++) {
          const p = rt.doc.createElementNS(SVG_NS, 'path');
          p.setAttribute('fill', BBC_PALETTE[c]);
          this._fbGroup.appendChild(p);
          this._fbPaths[c] = p;
        }
        rt.gfxRoot.appendChild(this._fbGroup);
      }

      const mode = rt.modeNum;
      const bpp = mode === 2 ? 4 : (mode === 1 || mode === 5 ? 2 : 1);
      const crtcStart = (((this.crtcRegs[12] & 0x3f) << 8) | this.crtcRegs[13]) * 8;
      const base = (crtcStart >= 0x3000 && crtcStart < 0x8000) ? crtcStart : ((mode === 4 || mode === 5) ? 0x5800 : 0x3000);
      const colsBytes = (mode === 4 || mode === 5) ? 40 : 80;
      const pixPerByte = 8 / bpp;
      const widthPx = colsBytes * pixPerByte;
      const scaleX = 640 / widthPx;
      const scaleY = 2; // 256 -> 512

      const pathsByCol = ['', '', '', '', '', '', '', ''];
      for (let charRow = 0; charRow < 32; charRow++) {
        for (let scan = 0; scan < 8; scan++) {
          const y = (charRow * 8 + scan) * scaleY;
          let runCol = -1, runStart = 0;
          const emitRun = (endX) => {
            if (runCol > 0 && endX > runStart) {
              const rx = (runStart * scaleX).toFixed(1);
              const rw = ((endX - runStart) * scaleX).toFixed(1);
              pathsByCol[runCol] += `M${rx} ${y}h${rw}v${scaleY}h-${rw}z`;
            }
          };
          for (let cb = 0; cb < colsBytes; cb++) {
            const addr = base + (charRow * colsBytes + cb) * 8 + scan;
            const byte = this.ram[addr & 0x7fff];
            for (let p = 0; p < pixPerByte; p++) {
              const px = cb * pixPerByte + p;
              let ulaIdx = 0;
              if (bpp === 4) {
                const shift = 1 - p;
                ulaIdx = (((byte >> (shift + 6)) & 1) << 3) | (((byte >> (shift + 4)) & 1) << 2) |
                         (((byte >> (shift + 2)) & 1) << 1) | ((byte >> shift) & 1);
              } else if (bpp === 2) {
                const shift = 3 - p;
                ulaIdx = (((byte >> (shift + 4)) & 1) << 3) | (((byte >> shift) & 1) << 1);
              } else {
                ulaIdx = ((byte >> (7 - p)) & 1) << 3;
              }
              const phys = (this.ulaPalette[ulaIdx] ?? ulaIdx) & 7;
              if (phys !== runCol) {
                emitRun(px);
                runCol = phys;
                runStart = px;
              }
            }
          }
          emitRun(widthPx);
        }
      }

      for (let c = 1; c < 8; c++) {
        const d = pathsByCol[c];
        if (d !== this._fbPrevD[c]) {
          this._fbPrevD[c] = d;
          this._fbPaths[c].setAttribute('d', d);
        }
      }
    }

    // --- 6502 CPU Core Helpers ---
    _setFlag(mask, cond) { if (cond) this.P |= mask; else this.P &= ~mask; }
    _setZN(v) { const b = v & 0xff; this._setFlag(F_Z, b === 0); this._setFlag(F_N, (b & 0x80) !== 0); return b; }
    _push(v) { this.ram[0x0100 | this.SP] = v & 0xff; this.SP = (this.SP - 1) & 0xff; }
    _pull() { this.SP = (this.SP + 1) & 0xff; return this.ram[0x0100 | this.SP]; }
    _fetch() { const v = this.read(this.PC); this.PC = (this.PC + 1) & 0xffff; return v; }
    _fetch16() { const lo = this._fetch(); return lo | (this._fetch() << 8); }
    _read16(a) { return this.read(a) | (this.read((a + 1) & 0xffff) << 8); }
    _read16Zp(z) { return this.ram[z & 0xff] | (this.ram[(z + 1) & 0xff] << 8); }

    _adc(val) {
      const c = (this.P & F_C) ? 1 : 0;
      if (this.P & F_D) {
        let lo = (this.A & 0x0f) + (val & 0x0f) + c;
        if (lo > 9) lo += 6;
        let hi = (this.A >> 4) + (val >> 4) + (lo > 15 ? 1 : 0);
        const bin = this.A + val + c;
        this._setFlag(F_V, (~(this.A ^ val) & (this.A ^ bin) & 0x80) !== 0);
        if (hi > 9) hi += 6;
        this._setFlag(F_C, hi > 15);
        this.A = ((hi << 4) | (lo & 0x0f)) & 0xff;
        this._setZN(this.A);
      } else {
        const sum = this.A + val + c;
        this._setFlag(F_C, sum > 0xff);
        this._setFlag(F_V, (~(this.A ^ val) & (this.A ^ sum) & 0x80) !== 0);
        this.A = this._setZN(sum);
      }
    }

    _sbc(val) {
      const borrow = (this.P & F_C) ? 0 : 1;
      if (this.P & F_D) {
        let lo = (this.A & 0x0f) - (val & 0x0f) - borrow;
        if (lo < 0) lo = ((lo - 6) & 0x0f) - 0x10;
        let hi = (this.A >> 4) - (val >> 4) - (lo < 0 ? 1 : 0);
        const diff = this.A - val - borrow;
        this._setFlag(F_V, ((this.A ^ val) & (this.A ^ diff) & 0x80) !== 0);
        this._setFlag(F_C, diff >= 0);
        if (hi < 0) hi -= 6;
        this.A = ((hi << 4) | (lo & 0x0f)) & 0xff;
        this._setZN(this.A);
      } else {
        this._adc(val ^ 0xff);
      }
    }

    _cmp(reg, val) {
      const d = reg - val;
      this._setFlag(F_C, reg >= val);
      this._setZN(d);
    }

    _branch(cond) {
      const rel = this._fetch();
      if (cond) {
        const off = rel < 128 ? rel : rel - 256;
        this.PC = (this.PC + off) & 0xffff;
        this.cycles += 1;
      }
    }

    _tickVia(via, tm, ticks) {
      if (tm.t1Run) {
        tm.t1c -= ticks;
        if (tm.t1c < 0) {
          via[0x0d] |= 0x40;
          if (via[0x0b] & 0x40) {
            const period = Math.max(2, tm.t1l + 2);
            tm.t1c = ((tm.t1c % period) + period) % period;
          } else {
            tm.t1c &= 0xffff;
            tm.t1Run = false;
          }
        }
      }
      if (tm.t2Run) {
        tm.t2c -= ticks;
        if (tm.t2c < 0) {
          via[0x0d] |= 0x20;
          tm.t2c &= 0xffff;
          tm.t2Run = false;
        }
      }
    }

    _tickClock(dc) {
      const viaTicks = (this._viaOdd + dc) >> 1;
      this._viaOdd = (this._viaOdd + dc) & 1;
      if (viaTicks > 0) {
        this._tickVia(this.sysVia, this._sv, viaTicks);
        this._tickVia(this.userVia, this._uv, viaTicks);
      }
      this._vsyncRem -= dc;
      while (this._vsyncRem <= 0) {
        this._vsyncRem += VSYNC_CYCLES;
        this.vsyncCount++;
        this.sysVia[0x0d] |= 0x02; // Authentic 50 Hz PAL CA1 VSync flag
        this._waitingVsync = false;
      }
      this._csRem -= dc;
      while (this._csRem <= 0) {
        this._csRem += CENTISEC_CYCLES;
        this.centisecs = (this.centisecs + 1) >>> 0;
      }
      if ((this.P & F_I) === 0 && !this.halted) {
        const irqPending = ((this.sysVia[0x0d] & this.sysVia[0x0e] & 0x7f) | (this.userVia[0x0d] & this.userVia[0x0e] & 0x7f)) !== 0;
        if (irqPending) this._serviceIrq();
      }
    }

    _serviceIrq() {
      if (this.osRom) {
        this._push(this.PC >> 8);
        this._push(this.PC & 0xff);
        this._push((this.P & ~F_B) | F_U);
        this._setFlag(F_I, true);
        this.PC = this._read16(0xfffe);
        this.cycles += 7;
        return;
      }
      const irq1v = this.ram[0x0204] | (this.ram[0x0205] << 8);
      if (irq1v >= 0x0400 && irq1v < 0x8000) {
        this.ram[0xfc] = this.A;
        this._push(this.PC >> 8);
        this._push(this.PC & 0xff);
        this._push((this.P & ~F_B) | F_U);
        this._setFlag(F_I, true);
        this.PC = irq1v;
        this.cycles += 7;
      } else {
        // Default HLE MOS IRQ handler clears System VIA T1 & VSync flags cleanly
        this.sysVia[0x0d] &= ~0x42;
      }
    }

    stepTime(dtSec) {
      const dt = (typeof dtSec === 'number' && dtSec > 0) ? Math.min(0.05, dtSec) : 0.02;
      this._cycleAccum += dt * CPU_HZ;
      const budget = Math.min(100000, this._cycleAccum | 0);
      this._cycleAccum -= budget;
      if (budget > 0) this.stepBudget(budget);
    }

    stepBudget(maxCycles) {
      const limit = maxCycles || VSYNC_CYCLES;
      const startCycles = this.cycles;
      this._yieldFrame = false;

      while (!this.halted && !this._yieldFrame) {
        const elapsed = this.cycles - startCycles;
        if (elapsed >= limit) break;
        if (this._waitingVsync) {
          const skip = Math.min(limit - elapsed, Math.max(2, this._vsyncRem));
          this.cycles += skip;
          this._tickClock(skip);
          continue;
        }
        const prev = this.cycles;
        if (!this._tryMosHleTrap(this.PC)) {
          this._stepOne();
        }
        const dc = Math.max(2, this.cycles - prev);
        this._tickClock(dc);
      }
    }

    _addrZp() { return this._fetch(); }
    _addrZpX() { return (this._fetch() + this.X) & 0xff; }
    _addrZpY() { return (this._fetch() + this.Y) & 0xff; }
    _addrAbs() { return this._fetch16(); }
    _addrAbsX() { return (this._fetch16() + this.X) & 0xffff; }
    _addrAbsY() { return (this._fetch16() + this.Y) & 0xffff; }
    _addrIndX() { return this._read16Zp((this._fetch() + this.X) & 0xff); }
    _addrIndY() { return (this._read16Zp(this._fetch()) + this.Y) & 0xffff; }

    _stepOne() {
      const op = this._fetch();
      let a, v, c;
      switch (op) {
        // LDA
        case 0xa9: this.A = this._setZN(this._fetch()); this.cycles += 2; break;
        case 0xa5: this.A = this._setZN(this.read(this._addrZp())); this.cycles += 3; break;
        case 0xb5: this.A = this._setZN(this.read(this._addrZpX())); this.cycles += 4; break;
        case 0xad: this.A = this._setZN(this.read(this._addrAbs())); this.cycles += 4; break;
        case 0xbd: this.A = this._setZN(this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0xb9: this.A = this._setZN(this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0xa1: this.A = this._setZN(this.read(this._addrIndX())); this.cycles += 6; break;
        case 0xb1: this.A = this._setZN(this.read(this._addrIndY())); this.cycles += 5; break;
        // LDX
        case 0xa2: this.X = this._setZN(this._fetch()); this.cycles += 2; break;
        case 0xa6: this.X = this._setZN(this.read(this._addrZp())); this.cycles += 3; break;
        case 0xb6: this.X = this._setZN(this.read(this._addrZpY())); this.cycles += 4; break;
        case 0xae: this.X = this._setZN(this.read(this._addrAbs())); this.cycles += 4; break;
        case 0xbe: this.X = this._setZN(this.read(this._addrAbsY())); this.cycles += 4; break;
        // LDY
        case 0xa0: this.Y = this._setZN(this._fetch()); this.cycles += 2; break;
        case 0xa4: this.Y = this._setZN(this.read(this._addrZp())); this.cycles += 3; break;
        case 0xb4: this.Y = this._setZN(this.read(this._addrZpX())); this.cycles += 4; break;
        case 0xac: this.Y = this._setZN(this.read(this._addrAbs())); this.cycles += 4; break;
        case 0xbc: this.Y = this._setZN(this.read(this._addrAbsX())); this.cycles += 4; break;
        // STA / STX / STY
        case 0x85: this.write(this._addrZp(), this.A); this.cycles += 3; break;
        case 0x95: this.write(this._addrZpX(), this.A); this.cycles += 4; break;
        case 0x8d: this.write(this._addrAbs(), this.A); this.cycles += 4; break;
        case 0x9d: this.write(this._addrAbsX(), this.A); this.cycles += 5; break;
        case 0x99: this.write(this._addrAbsY(), this.A); this.cycles += 5; break;
        case 0x81: this.write(this._addrIndX(), this.A); this.cycles += 6; break;
        case 0x91: this.write(this._addrIndY(), this.A); this.cycles += 6; break;
        case 0x86: this.write(this._addrZp(), this.X); this.cycles += 3; break;
        case 0x96: this.write(this._addrZpY(), this.X); this.cycles += 4; break;
        case 0x8e: this.write(this._addrAbs(), this.X); this.cycles += 4; break;
        case 0x84: this.write(this._addrZp(), this.Y); this.cycles += 3; break;
        case 0x94: this.write(this._addrZpX(), this.Y); this.cycles += 4; break;
        case 0x8c: this.write(this._addrAbs(), this.Y); this.cycles += 4; break;
        // Transfers
        case 0xaa: this.X = this._setZN(this.A); this.cycles += 2; break;
        case 0xa8: this.Y = this._setZN(this.A); this.cycles += 2; break;
        case 0x8a: this.A = this._setZN(this.X); this.cycles += 2; break;
        case 0x98: this.A = this._setZN(this.Y); this.cycles += 2; break;
        case 0xba: this.X = this._setZN(this.SP); this.cycles += 2; break;
        case 0x9a: this.SP = this.X; this.cycles += 2; break;
        // Stack
        case 0x48: this._push(this.A); this.cycles += 3; break;
        case 0x08: this._push(this.P | F_B | F_U); this.cycles += 3; break;
        case 0x68: this.A = this._setZN(this._pull()); this.cycles += 4; break;
        case 0x28: this.P = (this._pull() & ~F_B) | F_U; this.cycles += 4; break;
        // AND
        case 0x29: this.A = this._setZN(this.A & this._fetch()); this.cycles += 2; break;
        case 0x25: this.A = this._setZN(this.A & this.read(this._addrZp())); this.cycles += 3; break;
        case 0x35: this.A = this._setZN(this.A & this.read(this._addrZpX())); this.cycles += 4; break;
        case 0x2d: this.A = this._setZN(this.A & this.read(this._addrAbs())); this.cycles += 4; break;
        case 0x3d: this.A = this._setZN(this.A & this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0x39: this.A = this._setZN(this.A & this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0x21: this.A = this._setZN(this.A & this.read(this._addrIndX())); this.cycles += 6; break;
        case 0x31: this.A = this._setZN(this.A & this.read(this._addrIndY())); this.cycles += 5; break;
        // ORA
        case 0x09: this.A = this._setZN(this.A | this._fetch()); this.cycles += 2; break;
        case 0x05: this.A = this._setZN(this.A | this.read(this._addrZp())); this.cycles += 3; break;
        case 0x15: this.A = this._setZN(this.A | this.read(this._addrZpX())); this.cycles += 4; break;
        case 0x0d: this.A = this._setZN(this.A | this.read(this._addrAbs())); this.cycles += 4; break;
        case 0x1d: this.A = this._setZN(this.A | this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0x19: this.A = this._setZN(this.A | this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0x01: this.A = this._setZN(this.A | this.read(this._addrIndX())); this.cycles += 6; break;
        case 0x11: this.A = this._setZN(this.A | this.read(this._addrIndY())); this.cycles += 5; break;
        // EOR
        case 0x49: this.A = this._setZN(this.A ^ this._fetch()); this.cycles += 2; break;
        case 0x45: this.A = this._setZN(this.A ^ this.read(this._addrZp())); this.cycles += 3; break;
        case 0x55: this.A = this._setZN(this.A ^ this.read(this._addrZpX())); this.cycles += 4; break;
        case 0x4d: this.A = this._setZN(this.A ^ this.read(this._addrAbs())); this.cycles += 4; break;
        case 0x5d: this.A = this._setZN(this.A ^ this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0x59: this.A = this._setZN(this.A ^ this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0x41: this.A = this._setZN(this.A ^ this.read(this._addrIndX())); this.cycles += 6; break;
        case 0x51: this.A = this._setZN(this.A ^ this.read(this._addrIndY())); this.cycles += 5; break;
        // BIT
        case 0x24: v = this.read(this._addrZp()); this._setFlag(F_Z, (this.A & v) === 0); this._setFlag(F_V, (v & 0x40) !== 0); this._setFlag(F_N, (v & 0x80) !== 0); this.cycles += 3; break;
        case 0x2c: v = this.read(this._addrAbs()); this._setFlag(F_Z, (this.A & v) === 0); this._setFlag(F_V, (v & 0x40) !== 0); this._setFlag(F_N, (v & 0x80) !== 0); this.cycles += 4; break;
        // ADC
        case 0x69: this._adc(this._fetch()); this.cycles += 2; break;
        case 0x65: this._adc(this.read(this._addrZp())); this.cycles += 3; break;
        case 0x75: this._adc(this.read(this._addrZpX())); this.cycles += 4; break;
        case 0x6d: this._adc(this.read(this._addrAbs())); this.cycles += 4; break;
        case 0x7d: this._adc(this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0x79: this._adc(this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0x61: this._adc(this.read(this._addrIndX())); this.cycles += 6; break;
        case 0x71: this._adc(this.read(this._addrIndY())); this.cycles += 5; break;
        // SBC
        case 0xe9: this._sbc(this._fetch()); this.cycles += 2; break;
        case 0xe5: this._sbc(this.read(this._addrZp())); this.cycles += 3; break;
        case 0xf5: this._sbc(this.read(this._addrZpX())); this.cycles += 4; break;
        case 0xed: this._sbc(this.read(this._addrAbs())); this.cycles += 4; break;
        case 0xfd: this._sbc(this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0xf9: this._sbc(this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0xe1: this._sbc(this.read(this._addrIndX())); this.cycles += 6; break;
        case 0xf1: this._sbc(this.read(this._addrIndY())); this.cycles += 5; break;
        // CMP / CPX / CPY
        case 0xc9: this._cmp(this.A, this._fetch()); this.cycles += 2; break;
        case 0xc5: this._cmp(this.A, this.read(this._addrZp())); this.cycles += 3; break;
        case 0xd5: this._cmp(this.A, this.read(this._addrZpX())); this.cycles += 4; break;
        case 0xcd: this._cmp(this.A, this.read(this._addrAbs())); this.cycles += 4; break;
        case 0xdd: this._cmp(this.A, this.read(this._addrAbsX())); this.cycles += 4; break;
        case 0xd9: this._cmp(this.A, this.read(this._addrAbsY())); this.cycles += 4; break;
        case 0xc1: this._cmp(this.A, this.read(this._addrIndX())); this.cycles += 6; break;
        case 0xd1: this._cmp(this.A, this.read(this._addrIndY())); this.cycles += 5; break;
        case 0xe0: this._cmp(this.X, this._fetch()); this.cycles += 2; break;
        case 0xe4: this._cmp(this.X, this.read(this._addrZp())); this.cycles += 3; break;
        case 0xec: this._cmp(this.X, this.read(this._addrAbs())); this.cycles += 4; break;
        case 0xc0: this._cmp(this.Y, this._fetch()); this.cycles += 2; break;
        case 0xc4: this._cmp(this.Y, this.read(this._addrZp())); this.cycles += 3; break;
        case 0xcc: this._cmp(this.Y, this.read(this._addrAbs())); this.cycles += 4; break;
        // INC / DEC / INX / INY / DEX / DEY
        case 0xe6: a = this._addrZp(); this.write(a, this._setZN(this.read(a) + 1)); this.cycles += 5; break;
        case 0xf6: a = this._addrZpX(); this.write(a, this._setZN(this.read(a) + 1)); this.cycles += 6; break;
        case 0xee: a = this._addrAbs(); this.write(a, this._setZN(this.read(a) + 1)); this.cycles += 6; break;
        case 0xfe: a = this._addrAbsX(); this.write(a, this._setZN(this.read(a) + 1)); this.cycles += 7; break;
        case 0xc6: a = this._addrZp(); this.write(a, this._setZN(this.read(a) - 1)); this.cycles += 5; break;
        case 0xd6: a = this._addrZpX(); this.write(a, this._setZN(this.read(a) - 1)); this.cycles += 6; break;
        case 0xce: a = this._addrAbs(); this.write(a, this._setZN(this.read(a) - 1)); this.cycles += 6; break;
        case 0xde: a = this._addrAbsX(); this.write(a, this._setZN(this.read(a) - 1)); this.cycles += 7; break;
        case 0xe8: this.X = this._setZN(this.X + 1); this.cycles += 2; break;
        case 0xc8: this.Y = this._setZN(this.Y + 1); this.cycles += 2; break;
        case 0xca: this.X = this._setZN(this.X - 1); this.cycles += 2; break;
        case 0x88: this.Y = this._setZN(this.Y - 1); this.cycles += 2; break;
        // ASL / LSR / ROL / ROR
        case 0x0a: this._setFlag(F_C, (this.A & 0x80) !== 0); this.A = this._setZN(this.A << 1); this.cycles += 2; break;
        case 0x06: case 0x16: case 0x0e: case 0x1e:
          a = op === 0x06 ? this._addrZp() : op === 0x16 ? this._addrZpX() : op === 0x0e ? this._addrAbs() : this._addrAbsX();
          v = this.read(a); this._setFlag(F_C, (v & 0x80) !== 0); this.write(a, this._setZN(v << 1)); this.cycles += 6; break;
        case 0x4a: this._setFlag(F_C, (this.A & 1) !== 0); this.A = this._setZN(this.A >>> 1); this.cycles += 2; break;
        case 0x46: case 0x56: case 0x4e: case 0x5e:
          a = op === 0x46 ? this._addrZp() : op === 0x56 ? this._addrZpX() : op === 0x4e ? this._addrAbs() : this._addrAbsX();
          v = this.read(a); this._setFlag(F_C, (v & 1) !== 0); this.write(a, this._setZN(v >>> 1)); this.cycles += 6; break;
        case 0x2a: c = (this.P & F_C) ? 1 : 0; this._setFlag(F_C, (this.A & 0x80) !== 0); this.A = this._setZN((this.A << 1) | c); this.cycles += 2; break;
        case 0x26: case 0x36: case 0x2e: case 0x3e:
          a = op === 0x26 ? this._addrZp() : op === 0x36 ? this._addrZpX() : op === 0x2e ? this._addrAbs() : this._addrAbsX();
          v = this.read(a); c = (this.P & F_C) ? 1 : 0; this._setFlag(F_C, (v & 0x80) !== 0); this.write(a, this._setZN((v << 1) | c)); this.cycles += 6; break;
        case 0x6a: c = (this.P & F_C) ? 0x80 : 0; this._setFlag(F_C, (this.A & 1) !== 0); this.A = this._setZN((this.A >>> 1) | c); this.cycles += 2; break;
        case 0x66: case 0x76: case 0x6e: case 0x7e:
          a = op === 0x66 ? this._addrZp() : op === 0x76 ? this._addrZpX() : op === 0x6e ? this._addrAbs() : this._addrAbsX();
          v = this.read(a); c = (this.P & F_C) ? 0x80 : 0; this._setFlag(F_C, (v & 1) !== 0); this.write(a, this._setZN((v >>> 1) | c)); this.cycles += 6; break;
        // Branches
        case 0x90: this._branch((this.P & F_C) === 0); this.cycles += 2; break;
        case 0xb0: this._branch((this.P & F_C) !== 0); this.cycles += 2; break;
        case 0xf0: this._branch((this.P & F_Z) !== 0); this.cycles += 2; break;
        case 0xd0: this._branch((this.P & F_Z) === 0); this.cycles += 2; break;
        case 0x30: this._branch((this.P & F_N) !== 0); this.cycles += 2; break;
        case 0x10: this._branch((this.P & F_N) === 0); this.cycles += 2; break;
        case 0x50: this._branch((this.P & F_V) === 0); this.cycles += 2; break;
        case 0x70: this._branch((this.P & F_V) !== 0); this.cycles += 2; break;
        // Jumps / Calls / Returns / BRK
        case 0x4c: this.PC = this._fetch16(); this.cycles += 3; break;
        case 0x6c: { // Authentic NMOS page-boundary wrap on JMP ($xxFF)
          const ptr = this._fetch16();
          const lo = this.read(ptr);
          const hi = this.read((ptr & 0xff00) | ((ptr + 1) & 0xff));
          this.PC = lo | (hi << 8);
          this.cycles += 5;
          break;
        }
        case 0x20: { // JSR
          const target = this._fetch16();
          const ret = (this.PC - 1) & 0xffff;
          this._push(ret >> 8);
          this._push(ret & 0xff);
          this.PC = target;
          this.cycles += 6;
          break;
        }
        case 0x60: { // RTS
          const lo = this._pull();
          const hi = this._pull();
          this.PC = ((lo | (hi << 8)) + 1) & 0xffff;
          this.cycles += 6;
          break;
        }
        case 0x40: { // RTI
          this.P = (this._pull() & ~F_B) | F_U;
          const lo = this._pull();
          const hi = this._pull();
          this.PC = lo | (hi << 8);
          this.cycles += 6;
          break;
        }
        case 0x00: { // BRK
          if (!this.osRom) { this.halted = true; this.cycles += 7; break; }
          this.PC = (this.PC + 1) & 0xffff;
          this._push(this.PC >> 8);
          this._push(this.PC & 0xff);
          this._push(this.P | F_B | F_U);
          this._setFlag(F_I, true);
          this.PC = this._read16(0xfffe);
          this.cycles += 7;
          break;
        }
        // Flags & NOP
        case 0x18: this._setFlag(F_C, false); this.cycles += 2; break;
        case 0x38: this._setFlag(F_C, true); this.cycles += 2; break;
        case 0x58: this._setFlag(F_I, false); this.cycles += 2; break;
        case 0x78: this._setFlag(F_I, true); this.cycles += 2; break;
        case 0xb8: this._setFlag(F_V, false); this.cycles += 2; break;
        case 0xd8: this._setFlag(F_D, false); this.cycles += 2; break;
        case 0xf8: this._setFlag(F_D, true); this.cycles += 2; break;
        case 0xea: this.cycles += 2; break;
        default: this.cycles += 2; break;
      }
    }
  }

  global.__AST_BBC_6502__ = { BbcModelB6502 };
  if (typeof window !== 'undefined') window.__AST_BBC_6502__ = global.__AST_BBC_6502__;
  if (typeof module !== 'undefined' && module.exports) module.exports = global.__AST_BBC_6502__;
})(typeof window !== 'undefined' ? window : globalThis);
