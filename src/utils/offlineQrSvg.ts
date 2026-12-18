// src/utils/offlineQrSvg.ts
/**
 * 100% Offline Pure-TypeScript ISO/IEC 18004 QR Code Generator (Byte Mode, Versions 1–10)
 *
 * Zero external dependencies, zero <canvas>, zero network calls.
 * Produces crisp pure-SVG QR codes with a guaranteed 4-module pure white (#FFFFFF) quiet zone
 * and pure black (#000000) horizontal-run merged paths for reliable back-of-classroom scanning.
 */

export type QrEcLevel = 'L' | 'M';

/** Maximum UTF-8 byte length that fits inside offline QR Version 10 (EC Level L, Byte Mode). */
export const MAX_OFFLINE_QR_BYTES = 271;
/** Maximum UTF-8 byte length that fits inside offline QR Version 10 at preferred EC Level M. */
export const MAX_OFFLINE_QR_BYTES_EC_M = 213;

export interface QrMatrixResult {
  version: number;
  ecLevel: QrEcLevel;
  size: number;
  modules: Uint8Array; // size * size, 1 = dark, 0 = light
}

export interface QrSvgResult {
  svg: string;
  version: number;
  ecLevel: QrEcLevel;
  moduleCount: number;
}

interface VersionEcSpec {
  version: number;
  totalCodewords: number;
  ecPerBlock: number;
  blocks: Array<[count: number, dataCodewords: number]>;
}

// ISO/IEC 18004 Table 9 for Versions 1–10 (Levels M and L)
const VERSION_SPECS: Record<QrEcLevel, VersionEcSpec[]> = {
  M: [
    { version: 1, totalCodewords: 26, ecPerBlock: 10, blocks: [[1, 16]] },
    { version: 2, totalCodewords: 44, ecPerBlock: 16, blocks: [[1, 28]] },
    { version: 3, totalCodewords: 70, ecPerBlock: 26, blocks: [[1, 44]] },
    { version: 4, totalCodewords: 100, ecPerBlock: 18, blocks: [[2, 32]] },
    { version: 5, totalCodewords: 134, ecPerBlock: 24, blocks: [[2, 43]] },
    { version: 6, totalCodewords: 172, ecPerBlock: 16, blocks: [[4, 27]] },
    { version: 7, totalCodewords: 196, ecPerBlock: 18, blocks: [[4, 31]] },
    { version: 8, totalCodewords: 242, ecPerBlock: 22, blocks: [[2, 38], [2, 39]] },
    { version: 9, totalCodewords: 292, ecPerBlock: 22, blocks: [[3, 36], [2, 37]] },
    { version: 10, totalCodewords: 346, ecPerBlock: 26, blocks: [[4, 43], [1, 44]] },
  ],
  L: [
    { version: 1, totalCodewords: 26, ecPerBlock: 7, blocks: [[1, 19]] },
    { version: 2, totalCodewords: 44, ecPerBlock: 10, blocks: [[1, 34]] },
    { version: 3, totalCodewords: 70, ecPerBlock: 15, blocks: [[1, 55]] },
    { version: 4, totalCodewords: 100, ecPerBlock: 20, blocks: [[1, 80]] },
    { version: 5, totalCodewords: 134, ecPerBlock: 26, blocks: [[1, 108]] },
    { version: 6, totalCodewords: 172, ecPerBlock: 18, blocks: [[2, 68]] },
    { version: 7, totalCodewords: 196, ecPerBlock: 20, blocks: [[2, 78]] },
    { version: 8, totalCodewords: 242, ecPerBlock: 24, blocks: [[2, 97]] },
    { version: 9, totalCodewords: 292, ecPerBlock: 30, blocks: [[2, 116]] },
    { version: 10, totalCodewords: 346, ecPerBlock: 18, blocks: [[2, 68], [2, 69]] },
  ],
};

// Alignment pattern center coordinates (ISO/IEC 18004 Annex E, Versions 1–10)
const ALIGNMENT_CENTERS: number[][] = [
  [],
  [],
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
];

// Version information 18-bit BCH codes for Versions 7–10 (ISO/IEC 18004 Annex D)
const VERSION_INFO_BITS: Record<number, number> = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

// GF(256) exp/log tables with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount], factor);
  }
  return rem;
}

function totalDataCapacity(spec: VersionEcSpec): number {
  let sum = 0;
  for (const [count, dc] of spec.blocks) sum += count * dc;
  return sum;
}

function selectSpec(byteLen: number, preferred: QrEcLevel): { spec: VersionEcSpec; ecLevel: QrEcLevel } {
  const levels: QrEcLevel[] = preferred === 'M' ? ['M', 'L'] : ['L', 'M'];
  for (const lvl of levels) {
    for (const spec of VERSION_SPECS[lvl]) {
      const charCountBits = spec.version <= 9 ? 8 : 16;
      const overheadBits = 4 + charCountBits;
      const capBytes = totalDataCapacity(spec);
      if (overheadBits + byteLen * 8 <= capBytes * 8) {
        return { spec, ecLevel: lvl };
      }
    }
  }
  throw new Error(`Payload (${byteLen} bytes) exceeds offline QR v10 capacity.`);
}

function buildDataCodewords(payload: Uint8Array, spec: VersionEcSpec): Uint8Array {
  const cap = totalDataCapacity(spec);
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Byte mode indicator (0100) + character count
  pushBits(0b0100, 4);
  pushBits(payload.length, spec.version <= 9 ? 8 : 16);
  for (let i = 0; i < payload.length; i++) {
    pushBits(payload[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const maxBits = cap * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);

  // Pad to byte boundary
  while ((bits.length & 7) !== 0) bits.push(0);

  // Pack bits into bytes
  const out = new Uint8Array(cap);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    out[byteIdx++] = b;
  }

  // Pad codewords 0xEC, 0x11 alternating
  let padToggle = 0;
  while (byteIdx < cap) {
    out[byteIdx++] = padToggle === 0 ? 0xec : 0x11;
    padToggle ^= 1;
  }
  return out;
}

function interleaveBlocks(data: Uint8Array, spec: VersionEcSpec): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;
  let maxDataLen = 0;

  for (const [count, dc] of spec.blocks) {
    for (let i = 0; i < count; i++) {
      const slice = data.subarray(offset, offset + dc);
      offset += dc;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, spec.ecPerBlock));
      if (dc > maxDataLen) maxDataLen = dc;
    }
  }

  const out = new Uint8Array(spec.totalCodewords);
  let pos = 0;
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) out[pos++] = blk[i];
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      out[pos++] = ec[i];
    }
  }
  return out;
}

function computeFormatBits(ecLevel: QrEcLevel, mask: number): number {
  // Format EC indicator: L = 01, M = 00
  const ecBits = ecLevel === 'L' ? 0b01 : 0b00;
  const data = (ecBits << 3) | (mask & 0b111);
  let rem = data << 10;
  const gen = 0x537;
  for (let i = 14; i >= 10; i--) {
    if ((rem & (1 << i)) !== 0) {
      rem ^= gen << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function applyMaskCondition(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return ((r + c) & 1) === 0;
    case 1: return (r & 1) === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (((r >> 1) + Math.floor(c / 3)) & 1) === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return ((((r * c) % 2) + ((r * c) % 3)) & 1) === 0;
    case 7: return ((((r + c) % 2) + ((r * c) % 3)) & 1) === 0;
    default: return false;
  }
}

function scorePenalty(modules: Uint8Array, size: number): number {
  let penalty = 0;

  // N1: 5+ consecutive same-color modules in rows & cols
  for (let r = 0; r < size; r++) {
    let runColor = modules[r * size];
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      const v = modules[r * size + c];
      if (v === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = v;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = modules[c];
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      const v = modules[r * size + c];
      if (v === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = v;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // N2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r * size + c];
      if (
        v === modules[r * size + c + 1] &&
        v === modules[(r + 1) * size + c] &&
        v === modules[(r + 1) * size + c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // N3: finder-like 1:1:3:1:1 patterns (10111010000 or 00001011101)
  const checkPattern = (getBit: (i: number) => number) => {
    for (let i = 0; i <= size - 11; i++) {
      let p1 = true;
      let p2 = true;
      const pat1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
      const pat2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      for (let k = 0; k < 11; k++) {
        const b = getBit(i + k);
        if (b !== pat1[k]) p1 = false;
        if (b !== pat2[k]) p2 = false;
        if (!p1 && !p2) break;
      }
      if (p1 || p2) penalty += 40;
    }
  };
  for (let r = 0; r < size; r++) checkPattern((c) => modules[r * size + c]);
  for (let c = 0; c < size; c++) checkPattern((r) => modules[r * size + c]);

  // N4: dark/light balance
  let dark = 0;
  for (let i = 0; i < modules.length; i++) if (modules[i]) dark++;
  const pct = (dark * 100) / modules.length;
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function encodeQrMatrix(text: string, preferredEcLevel: QrEcLevel = 'M'): QrMatrixResult {
  const payload = new TextEncoder().encode(text);
  const { spec, ecLevel } = selectSpec(payload.length, preferredEcLevel);
  const version = spec.version;
  const size = version * 4 + 17;

  const dataCw = buildDataCodewords(payload, spec);
  const fullCw = interleaveBlocks(dataCw, spec);

  const baseModules = new Uint8Array(size * size);
  const isFunction = new Uint8Array(size * size);

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    baseModules[r * size + c] = dark ? 1 : 0;
    isFunction[r * size + c] = 1;
  };

  // 1. Finder patterns + 1-module separators
  const drawFinder = (topR: number, leftC: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFn(r, c, inOuter && (onBorder || inCore));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // 2. Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFn(6, i, (i & 1) === 0);
    setFn(i, 6, (i & 1) === 0);
  }

  // 3. Alignment patterns
  const centers = ALIGNMENT_CENTERS[version] || [];
  for (const cr of centers) {
    for (const cc of centers) {
      if (isFunction[cr * size + cc]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(cr + dr, cc + dc, dist === 0 || dist === 2);
        }
      }
    }
  }

  // 4. Reserve format information strips + dark module
  for (let i = 0; i <= 8; i++) {
    if (!isFunction[8 * size + i]) setFn(8, i, false);
    if (!isFunction[i * size + 8]) setFn(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
    setFn(size - 1 - i, 8, false);
  }
  setFn(size - 8, 8, true); // Dark module

  // 5. Version info blocks (V7–V10)
  if (version >= 7 && VERSION_INFO_BITS[version] !== undefined) {
    const vBits = VERSION_INFO_BITS[version];
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFn(a, b, dark);
      setFn(b, a, dark);
    }
  }

  // 6. Place data + EC bits in standard 2-column upward/downward zigzag
  let bitIndex = 0;
  const totalBits = fullCw.length * 8;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--; // Skip vertical timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (isFunction[r * size + c]) continue;
        let dark = false;
        if (bitIndex < totalBits) {
          const cw = fullCw[bitIndex >> 3];
          dark = ((cw >>> (7 - (bitIndex & 7))) & 1) === 1;
          bitIndex++;
        }
        baseModules[r * size + c] = dark ? 1 : 0;
      }
    }
    upward = !upward;
  }

  // 7. Evaluate all 8 masks and pick lowest penalty
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestModules = new Uint8Array(size * size);

  const writeFormatInfo = (mods: Uint8Array, mask: number) => {
    const fmt = computeFormatBits(ecLevel, mask);
    // Bit 14 -> MSB, Bit 0 -> LSB
    const bitAt = (i: number) => (fmt >>> i) & 1;

    // Copy 1: around top-left finder
    for (let i = 0; i <= 5; i++) mods[8 * size + i] = bitAt(14 - i);
    mods[8 * size + 7] = bitAt(8);
    mods[8 * size + 8] = bitAt(7);
    mods[7 * size + 8] = bitAt(6);
    for (let i = 9; i < 15; i++) mods[(14 - i) * size + 8] = bitAt(14 - i);

    // Copy 2: bottom-left vertical + top-right horizontal
    for (let i = 0; i < 7; i++) mods[(size - 1 - i) * size + 8] = bitAt(14 - i);
    for (let i = 7; i < 15; i++) mods[8 * size + (size - 15 + i)] = bitAt(14 - i);
  };

  for (let mask = 0; mask < 8; mask++) {
    const candidate = new Uint8Array(baseModules);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        if (!isFunction[idx] && applyMaskCondition(mask, r, c)) {
          candidate[idx] ^= 1;
        }
      }
    }
    writeFormatInfo(candidate, mask);
    const p = scorePenalty(candidate, size);
    if (p < bestPenalty) {
      bestPenalty = p;
      bestMask = mask;
      bestModules = candidate;
    }
  }
  void bestMask;

  return {
    version,
    ecLevel,
    size,
    modules: bestModules,
  };
}

export function renderQrSvg(
  text: string,
  opts?: { sizePx?: number; ecLevel?: QrEcLevel; quietZone?: number; ariaLabel?: string }
): QrSvgResult {
  const quiet = Math.max(4, Math.trunc(opts?.quietZone ?? 4));
  const sizePx = Math.max(120, Math.min(512, Math.trunc(opts?.sizePx ?? 240)));
  const matrix = encodeQrMatrix(text, opts?.ecLevel ?? 'M');
  const totalDim = matrix.size + quiet * 2;

  // Merge contiguous horizontal dark runs into a single compact <path>
  const pathParts: string[] = [];
  for (let r = 0; r < matrix.size; r++) {
    let c = 0;
    while (c < matrix.size) {
      if (matrix.modules[r * matrix.size + c] === 1) {
        const start = c;
        while (c < matrix.size && matrix.modules[r * matrix.size + c] === 1) c++;
        const runLen = c - start;
        pathParts.push(`M${start + quiet} ${r + quiet}h${runLen}v1h-${runLen}z`);
      } else {
        c++;
      }
    }
  }

  const safeLabel = String(opts?.ariaLabel || 'Offline lesson state QR code')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalDim} ${totalDim}" width="${sizePx}" height="${sizePx}" role="img" aria-label="${safeLabel}" shape-rendering="crispEdges">` +
    `<rect width="${totalDim}" height="${totalDim}" fill="#FFFFFF"/>` +
    `<path fill="#000000" d="${pathParts.join('')}"/>` +
    `</svg>`;

  return {
    svg,
    version: matrix.version,
    ecLevel: matrix.ecLevel,
    moduleCount: matrix.size,
  };
}
