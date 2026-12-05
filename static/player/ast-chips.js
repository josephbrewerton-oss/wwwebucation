/**
 * static/player/ast-chips.js
 *
 * St Joseph's Educational Media Suite — Reusable LUT / Register Silicon Chip Bus
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Cartridge-agnostic, zero-allocation IC simulation library backed by flat
 * Float32Array(8) pin registers and 4-bit hardware truth-table LUTs.
 * Any cartridge or runtime (CircuitLab, logic gates, synth clocks, sequencers)
 * can instantiate, wire, and step chips via ASTChipBus without duplicating IC math.
 */

(function (global) {
  'use strict';

  // 4-bit truth-table LUTs for 2-input gates: bit index = (a & 1) | ((b & 1) << 1)
  const GATE_LUT4 = Object.freeze({
    AND:  0b1000,
    OR:   0b1110,
    NAND: 0b0111,
    NOR:  0b0001,
    XOR:  0b0110,
    XNOR: 0b1001
  });

  function evalLut2(lut, a, b) {
    return (lut >> (((a >= 0.5) ? 1 : 0) | (((b >= 0.5) ? 1 : 0) << 1))) & 1;
  }

  function makeDualGateSpec(id, name, subtitle, desc, lut1, lut2, pinout, tieSecondFromFirst) {
    return {
      id,
      name,
      subtitle,
      desc,
      pinout,
      init(inst) {
        inst.pins.fill(0);
        inst.pins[7] = 1; // Pin 8: VCC
      },
      step(inst) {
        const p = inst.pins;
        const vcc = p[7] >= 0.5 ? 1 : 0;
        const a1 = (p[0] >= 0.5) ? 1 : 0;
        const b1 = (p[1] >= 0.5) ? 1 : 0;
        const y1 = vcc ? ((lut1 >> (a1 | (b1 << 1))) & 1) : 0;
        p[2] = y1;
        p[3] = 0; // Pin 4: GND
        if (tieSecondFromFirst && !inst._explicitGate2) {
          // Mirror inputs / invert Y1 when Gate 2 isn't separately wired (matches single-socket lab)
          p[6] = a1;
          p[5] = b1;
          p[4] = vcc ? (lut2 === null ? (y1 ^ 1) : ((lut2 >> (a1 | (b1 << 1))) & 1)) : 0;
        } else {
          const a2 = (p[6] >= 0.5) ? 1 : 0;
          const b2 = (p[5] >= 0.5) ? 1 : 0;
          p[4] = vcc ? ((lut2 === null ? lut1 : lut2) >> (a2 | (b2 << 1))) & 1 : 0;
        }
      }
    };
  }

  const CHIP_CATALOG = Object.create(null);

  // 1. NE555 Precision RC Timer / Oscillator (SR Flip-Flop + Dual Comparator)
  // Pins (1-based): 1:GND, 2:TRIG, 3:OUT, 4:RST, 5:CTRL, 6:THRES, 7:DISCH, 8:VCC
  CHIP_CATALOG['ne555'] = {
    id: 'ne555',
    name: 'NE555',
    subtitle: 'Timer / Osc',
    desc: 'Classic 8-pin RC Timer & Oscillator IC (Comparator + SR Latch)',
    pinout: ['GND', 'TRIG', 'OUT', 'RST', 'CTRL', 'THRES', 'DISCH', 'VCC'],
    init(inst, opts) {
      inst.pins.fill(0);
      inst._cap = (opts && typeof opts.initialCap === 'number') ? opts.initialCap : 0.34;
      inst._q = (opts && opts.initialOut !== undefined) ? (opts.initialOut ? 1 : 0) : 1;
      inst._rcRate = (opts && typeof opts.rcRate === 'number') ? opts.rcRate : 0;
      inst._chargeMul = (opts && typeof opts.chargeMul === 'number') ? opts.chargeMul : 0.58;
      inst._dischargeMul = (opts && typeof opts.dischargeMul === 'number') ? opts.dischargeMul : 0.92;
      inst.pins[0] = 0;
      inst.pins[1] = inst._cap;
      inst.pins[2] = inst._q;
      inst.pins[3] = 1;       // RST active-low (1 = run)
      inst.pins[4] = 0.667;   // CTRL = 2/3 Vcc
      inst.pins[5] = inst._cap;
      inst.pins[6] = inst._q ^ 1;
      inst.pins[7] = 1;       // VCC
    },
    step(inst, dt) {
      const p = inst.pins;
      const vcc = p[7] >= 0.5 ? 1 : 0;
      if (!vcc) {
        p[2] = 0;
        p[6] = 0;
        return;
      }
      const ctrl = p[4] > 0.05 ? p[4] : 0.667;
      const lowThresh = ctrl * 0.5;
      const rstPin = p[3] >= 0.5 ? 1 : 0;

      // Optional internal RC tank integration (astable mode when rcRate > 0)
      if (inst._rcRate > 0 && dt > 0) {
        if (inst._q) {
          inst._cap += dt * inst._rcRate * inst._chargeMul;
          if (inst._cap > ctrl) inst._cap = ctrl;
        } else {
          inst._cap -= dt * inst._rcRate * inst._dischargeMul;
          if (inst._cap < lowThresh) inst._cap = lowThresh;
        }
        p[1] = inst._cap;
        p[5] = inst._cap;
      }

      // Branchless dual-comparator + SR flip-flop register update
      const setBit = (p[1] <= lowThresh) ? 1 : 0;
      const rstBit = (p[5] >= ctrl) ? 1 : 0;
      inst._q = (((inst._q & (rstBit ^ 1)) | setBit) & rstPin) & 1;

      p[0] = 0;
      p[2] = inst._q;
      p[6] = inst._q ^ 1; // Discharge open-collector transistor is inverse of Q
    }
  };

  // 2. 74xx CMOS Logic Gate Family (4-bit LUT truth-table execution)
  CHIP_CATALOG['74hc00'] = makeDualGateSpec(
    '74hc00', '74HC00', 'Dual NAND',
    'Universal 2-input NAND logic gate IC (LUT 0b0111)',
    GATE_LUT4.NAND, null,
    ['A1', 'B1', 'Y1', 'GND', 'Y2', 'B2', 'A2', 'VCC'],
    true
  );
  CHIP_CATALOG['74hc86'] = makeDualGateSpec(
    '74hc86', '74HC86', 'XOR Adder',
    'Half-Adder XOR + Carry AND logic IC (LUT 0b0110 / 0b1000)',
    GATE_LUT4.XOR, GATE_LUT4.AND,
    ['A1', 'B1', 'SUM', 'GND', 'CRY', 'B2', 'A2', 'VCC'],
    true
  );
  CHIP_CATALOG['74hc08'] = makeDualGateSpec(
    '74hc08', '74HC08', 'Dual AND',
    'Dual 2-input AND logic gate IC (LUT 0b1000)',
    GATE_LUT4.AND, GATE_LUT4.AND,
    ['A1', 'B1', 'Y1', 'GND', 'Y2', 'B2', 'A2', 'VCC'],
    false
  );
  CHIP_CATALOG['74hc32'] = makeDualGateSpec(
    '74hc32', '74HC32', 'Dual OR',
    'Dual 2-input OR logic gate IC (LUT 0b1110)',
    GATE_LUT4.OR, GATE_LUT4.OR,
    ['A1', 'B1', 'Y1', 'GND', 'Y2', 'B2', 'A2', 'VCC'],
    false
  );
  CHIP_CATALOG['74hc02'] = makeDualGateSpec(
    '74hc02', '74HC02', 'Dual NOR',
    'Dual 2-input NOR logic gate IC (LUT 0b0001)',
    GATE_LUT4.NOR, GATE_LUT4.NOR,
    ['A1', 'B1', 'Y1', 'GND', 'Y2', 'B2', 'A2', 'VCC'],
    false
  );
  CHIP_CATALOG['74hc04'] = {
    id: '74hc04',
    name: '74HC04',
    subtitle: 'Inverter',
    desc: 'Triple NOT inverter DIP-8 IC (bitwise invert)',
    pinout: ['A1', 'Y1', 'A2', 'GND', 'Y2', 'A3', 'Y3', 'VCC'],
    init(inst) {
      inst.pins.fill(0);
      inst.pins[7] = 1;
    },
    step(inst) {
      const p = inst.pins;
      const vcc = p[7] >= 0.5 ? 1 : 0;
      p[1] = vcc ? ((p[0] >= 0.5 ? 0 : 1)) : 0;
      p[4] = vcc ? ((p[2] >= 0.5 ? 0 : 1)) : 0;
      p[6] = vcc ? ((p[5] >= 0.5 ? 0 : 1)) : 0;
      p[3] = 0;
    }
  };

  // 3. CD4017 Sequential Ring / Decade Counter (Rising-Edge Register + Bitmask Decode)
  // Pins (1-based): 1:CLK, 2:RST, 3:Q0, 4:GND, 5:Q1, 6:Q2, 7:Q3, 8:VCC
  CHIP_CATALOG['cd4017'] = {
    id: 'cd4017',
    name: 'CD4017',
    subtitle: '4-Step Cnt',
    desc: 'Sequential Clock Ring Counter IC (Rising-Edge Shift Register)',
    pinout: ['CLK', 'RST', 'Q0', 'GND', 'Q1', 'Q2', 'Q3', 'VCC'],
    init(inst, opts) {
      inst.pins.fill(0);
      inst._stages = (opts && typeof opts.stages === 'number' && opts.stages >= 2) ? Math.min(10, Math.round(opts.stages)) : 4;
      inst._step = 0;
      inst._prevClk = 0;
      inst._autoRate = (opts && typeof opts.autoRate === 'number') ? opts.autoRate : 0;
      inst._autoAccum = 0;
      inst.pins[2] = 1; // Q0 HIGH on reset
      inst.pins[7] = 1; // VCC
    },
    step(inst, dt) {
      const p = inst.pins;
      const vcc = p[7] >= 0.5 ? 1 : 0;
      if (!vcc) {
        p[2] = 0; p[4] = 0; p[5] = 0; p[6] = 0;
        return;
      }
      const rst = (p[1] >= 0.5) ? 1 : 0;
      const extClk = (p[0] >= 0.5) ? 1 : 0;
      let rising = (extClk & (inst._prevClk ^ 1)) & 1;
      inst._prevClk = extClk;

      if (rst) {
        inst._step = 0;
        inst._autoAccum = 0;
      } else {
        if (inst._autoRate > 0 && dt > 0) {
          inst._autoAccum += dt * inst._autoRate;
          if (inst._autoAccum >= 1.0) {
            inst._autoAccum -= Math.floor(inst._autoAccum);
            rising = 1;
          }
          p[0] = inst._autoAccum < 0.35 ? 1 : 0;
        }
        if (rising) {
          inst._step = (inst._step + 1) % inst._stages;
          if (inst._autoRate > 0) inst._autoAccum = 0;
        }
      }

      // Bitmask decode directly into Q0..Q3 output pins
      const mask = 1 << inst._step;
      p[2] = (mask >> 0) & 1;
      p[3] = 0;
      p[4] = (mask >> 1) & 1;
      p[5] = (mask >> 2) & 1;
      p[6] = (mask >> 3) & 1;
    }
  };

  // 4. LM741 Operational Amplifier / Voltage Comparator
  // Pins (1-based): 1:NULL, 2:IN-, 3:IN+, 4:V-, 5:NULL, 6:OUT, 7:V+, 8:NC
  CHIP_CATALOG['lm741'] = {
    id: 'lm741',
    name: 'LM741',
    subtitle: 'Op-Amp',
    desc: 'Operational Amplifier & Voltage Comparator IC',
    pinout: ['NULL', 'IN-', 'IN+', 'V-', 'NULL', 'OUT', 'V+', 'NC'],
    init(inst, opts) {
      inst.pins.fill(0);
      inst._invert = Boolean(opts && opts.invert);
      inst.pins[6] = 1; // Pin 7: V+
    },
    step(inst) {
      const p = inst.pins;
      const vPlus = p[6] >= 0.5 ? 1 : 0;
      const inMinus = p[1];
      const inPlus = p[2];
      const cmp = inst._invert ? (inPlus < inMinus) : (inPlus > inMinus);
      p[3] = 0;
      p[5] = vPlus ? (cmp ? 1 : 0) : 0;
    }
  };

  // 5. LM386 Low-Voltage Audio Power Amplifier
  // Pins (1-based): 1:GAIN, 2:IN-, 3:IN+, 4:GND, 5:VOUT, 6:VS, 7:BYP, 8:GAIN
  CHIP_CATALOG['lm386'] = {
    id: 'lm386',
    name: 'LM386',
    subtitle: 'Audio Amp',
    desc: 'Low-Voltage Audio Power Amplifier IC (+20dB gain stage)',
    pinout: ['GAIN', 'IN-', 'IN+', 'GND', 'VOUT', 'VS', 'BYP', 'GAIN'],
    init(inst, opts) {
      inst.pins.fill(0);
      inst._gain = (opts && typeof opts.gain === 'number') ? opts.gain : 1.0;
      inst.pins[5] = 1; // Pin 6: VS
    },
    step(inst) {
      const p = inst.pins;
      const vs = p[5] >= 0.1 ? p[5] : 0;
      const diff = (p[2] - p[1]) * inst._gain;
      p[3] = 0;
      p[4] = vs > 0 ? Math.max(0, Math.min(vs, diff)) : 0;
    }
  };

  class ASTChipInstance {
    constructor(id, type, opts) {
      const spec = CHIP_CATALOG[String(type || '').toLowerCase()];
      if (!spec) {
        throw new Error(`[ASTChipBus] Unknown chip type: ${type}`);
      }
      this.id = String(id || type);
      this.type = spec.id;
      this.spec = spec;
      this.opts = opts || {};
      this.pins = new Float32Array(8);
      this._explicitGate2 = Boolean(opts && opts.explicitGate2);
      this.reset();
    }

    reset() {
      if (typeof this.spec.init === 'function') {
        this.spec.init(this, this.opts);
      } else {
        this.pins.fill(0);
      }
    }

    getPin(pinNum1To8) {
      const idx = (pinNum1To8 | 0) - 1;
      return (idx >= 0 && idx < 8) ? this.pins[idx] : 0;
    }

    setPin(pinNum1To8, val) {
      const idx = (pinNum1To8 | 0) - 1;
      if (idx >= 0 && idx < 8) {
        this.pins[idx] = Number(val) || 0;
      }
    }

    step(dt) {
      if (typeof this.spec.step === 'function') {
        this.spec.step(this, dt);
      }
    }
  }

  class ASTChipBus {
    constructor(engine) {
      this.engine = engine || null;
      this.chips = new Map();
      this.chipList = [];
      this.wires = [];
      this.varInputs = [];
      this.varOutputs = [];
    }

    addChip(id, type, opts) {
      const key = String(id || type);
      const inst = new ASTChipInstance(key, type, opts);
      if (this.chips.has(key)) {
        const idx = this.chipList.indexOf(this.chips.get(key));
        if (idx >= 0) this.chipList[idx] = inst;
      } else {
        this.chipList.push(inst);
      }
      this.chips.set(key, inst);
      return inst;
    }

    getChip(id) {
      return this.chips.get(String(id || '')) || null;
    }

    connect(srcChipId, srcPin, dstChipId, dstPin) {
      const src = this.getChip(srcChipId);
      const dst = this.getChip(dstChipId);
      if (!src || !dst) return false;
      this.wires.push({
        src,
        srcIdx: Math.max(0, Math.min(7, (srcPin | 0) - 1)),
        dst,
        dstIdx: Math.max(0, Math.min(7, (dstPin | 0) - 1))
      });
      return true;
    }

    bindVarInput(varName, chipId, pinNum) {
      const chip = this.getChip(chipId);
      if (!chip || !varName) return false;
      this.varInputs.push({ varName: String(varName), chip, idx: Math.max(0, Math.min(7, (pinNum | 0) - 1)) });
      return true;
    }

    bindVarOutput(chipId, pinNum, varName) {
      const chip = this.getChip(chipId);
      if (!chip || !varName) return false;
      this.varOutputs.push({ chip, idx: Math.max(0, Math.min(7, (pinNum | 0) - 1)), varName: String(varName) });
      return true;
    }

    step(dt) {
      const vars = this.engine && this.engine.vars;
      // 1. Latch engine var inputs into chip pins
      if (vars && this.varInputs.length > 0) {
        for (let i = 0; i < this.varInputs.length; i++) {
          const b = this.varInputs[i];
          const v = Number(vars[b.varName]);
          if (Number.isFinite(v)) b.chip.pins[b.idx] = v;
        }
      }

      // 2. Propagate netlist wires before stepping chips
      for (let i = 0; i < this.wires.length; i++) {
        const w = this.wires[i];
        w.dst.pins[w.dstIdx] = w.src.pins[w.srcIdx];
      }

      // 3. Step all chips in deterministic registration order
      for (let i = 0; i < this.chipList.length; i++) {
        this.chipList[i].step(dt);
      }

      // 4. Propagate wires once more so downstream combinatorial gates reflect outputs in same tick
      if (this.wires.length > 0) {
        for (let i = 0; i < this.wires.length; i++) {
          const w = this.wires[i];
          w.dst.pins[w.dstIdx] = w.src.pins[w.srcIdx];
        }
      }

      // 5. Write bound output pins back to engine vars
      if (this.engine && this.varOutputs.length > 0) {
        for (let i = 0; i < this.varOutputs.length; i++) {
          const b = this.varOutputs[i];
          const val = b.chip.pins[b.idx];
          if (typeof this.engine.setVar === 'function') this.engine.setVar(b.varName, val);
          else if (vars) vars[b.varName] = val;
        }
      }
    }

    reset() {
      for (let i = 0; i < this.chipList.length; i++) {
        this.chipList[i].reset();
      }
    }

    clear() {
      this.chips.clear();
      this.chipList.length = 0;
      this.wires.length = 0;
      this.varInputs.length = 0;
      this.varOutputs.length = 0;
    }
  }

  ASTChipBus.GATE_LUT4 = GATE_LUT4;
  ASTChipBus.evalLut2 = evalLut2;
  ASTChipBus.CHIP_CATALOG = CHIP_CATALOG;
  ASTChipBus.registerChipType = function (type, spec) {
    if (type && spec && typeof spec === 'object') {
      const id = String(type).toLowerCase();
      CHIP_CATALOG[id] = { ...spec, id };
    }
    return ASTChipBus;
  };
  ASTChipBus.listChipTypes = function () {
    return Object.keys(CHIP_CATALOG);
  };

  global.ASTChipBus = ASTChipBus;
  global.ASTChipInstance = ASTChipInstance;
  if (typeof window !== 'undefined') {
    window.ASTChipBus = ASTChipBus;
    window.ASTChipInstance = ASTChipInstance;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTChipBus, ASTChipInstance, GATE_LUT4, CHIP_CATALOG, evalLut2 };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
