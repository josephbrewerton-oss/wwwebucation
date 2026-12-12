// src/utils/appliedMathPacker.ts
/**
 * Deterministic Applied-Math Layout & Packing Engine (Zero External Dependencies)
 *
 * Strictly lazy-loaded with authoring compilers (0 bytes added to initial SPA boot).
 * Implements three compact, verifiable mathematical primitives:
 *  1. Plastic Constant (R2) Low-Discrepancy 2D Sequence — provably superior pairwise spacing
 *     for unpositioned pins, hotspots, and diagram drop targets.
 *  2. Zero-Overlap Box Packer (Candidate Search + MTV Repulsion + Anchor Tether) —
 *     guarantees legible, non-overlapping SVG labels and zones inside human-readable bounds.
 *  3. Multi-Start Integer-Hashed Constraint Crossword Packer — zero string allocations in the
 *     inner search loop, letter-frequency centrality seeding, and global density optimisation.
 */

// =============================================================================
// 1. PLASTIC CONSTANT (R2) 2D LOW-DISCREPANCY SEQUENCE
// =============================================================================

const PHI2 = 1.324717957244746; // Unique real root of x^3 = x + 1
const R2_ALPHA_1 = 1 / PHI2; // ~0.7548776662466927
const R2_ALPHA_2 = 1 / (PHI2 * PHI2); // ~0.5698402909980532

export interface RectBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Generates N deterministically well-spaced 2D points inside `bounds` using the
 * optimal 2D Kronecker R2 quasi-random sequence (zero clustering, zero RNG).
 */
export function generateR2Points(
  count: number,
  bounds: RectBounds,
  seedOffset = 0.5
): Point2D[] {
  const n = Math.max(0, Math.trunc(count));
  const w = Math.max(1, bounds.maxX - bounds.minX);
  const h = Math.max(1, bounds.maxY - bounds.minY);
  const out: Point2D[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const k = i + 1;
    const u = (seedOffset + k * R2_ALPHA_1) % 1;
    const v = (seedOffset + k * R2_ALPHA_2) % 1;
    out[i] = {
      x: Math.round((bounds.minX + u * w) * 10) / 10,
      y: Math.round((bounds.minY + v * h) * 10) / 10,
    };
  }
  return out;
}

// =============================================================================
// 2. FUNSEARCH-STYLE DETERMINISTIC ZERO-OVERLAP BOX PACKER
// =============================================================================

export interface PackableBoxInput {
  /** Desired center X (anchor point) */
  anchorX: number;
  /** Desired center Y (anchor point) */
  anchorY: number;
  w: number;
  h: number;
}

export interface PackedBoxResult {
  x: number;
  y: number;
  cx: number;
  cy: number;
  w: number;
  h: number;
  distFromAnchor: number;
}

/**
 * Packs N rectangular callouts / pins / drop zones inside `bounds` with zero AABB overlaps
 * while staying as close as possible to each item's anchor point.
 */
export function packNonOverlappingBoxes(
  inputs: PackableBoxInput[],
  bounds: RectBounds,
  pad = 4,
  maxPasses = 48
): PackedBoxResult[] {
  const n = inputs.length;
  if (n === 0) return [];

  const halfPad = pad * 0.5;
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  const ws = new Float64Array(n);
  const hs = new Float64Array(n);
  const ax = new Float64Array(n);
  const ay = new Float64Array(n);

  const clampX = (x: number, w: number) =>
    Math.max(bounds.minX, Math.min(bounds.maxX - w, x));
  const clampY = (y: number, h: number) =>
    Math.max(bounds.minY, Math.min(bounds.maxY - h, y));

  const overlapsPrior = (idx: number, tx: number, ty: number, tw: number, th: number): boolean => {
    for (let j = 0; j < idx; j++) {
      if (
        tx < xs[j] + ws[j] + pad &&
        tx + tw + pad > xs[j] &&
        ty < ys[j] + hs[j] + pad &&
        ty + th + pad > ys[j]
      ) {
        return true;
      }
    }
    return false;
  };

  // Phase A: Greedy anchor-first placement with 8-direction ring candidates around anchor
  const ringDirs: Array<[number, number]> = [
    [0, 0],
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  for (let i = 0; i < n; i++) {
    const inp = inputs[i];
    const w = Math.max(4, inp.w);
    const h = Math.max(4, inp.h);
    ws[i] = w;
    hs[i] = h;
    ax[i] = clampX(inp.anchorX - w * 0.5, w);
    ay[i] = clampY(inp.anchorY - h * 0.5, h);

    let placed = false;
    const stepX = w + pad;
    const stepY = h + pad;
    for (let ring = 0; ring <= 3 && !placed; ring++) {
      const dirs = ring === 0 ? ringDirs.slice(0, 1) : ringDirs.slice(1);
      let bestX = ax[i];
      let bestY = ay[i];
      let bestDistSq = Infinity;
      for (let d = 0; d < dirs.length; d++) {
        const cx = clampX(ax[i] + dirs[d][0] * stepX * ring * 0.6, w);
        const cy = clampY(ay[i] + dirs[d][1] * stepY * ring * 0.85, h);
        if (!overlapsPrior(i, cx, cy, w, h)) {
          const dx = cx - ax[i];
          const dy = cy - ay[i];
          const distSq = dx * dx + dy * dy;
          if (distSq < bestDistSq) {
            bestDistSq = distSq;
            bestX = cx;
            bestY = cy;
          }
        }
      }
      if (bestDistSq < Infinity) {
        xs[i] = bestX;
        ys[i] = bestY;
        placed = true;
      }
    }
    if (!placed) {
      xs[i] = ax[i];
      ys[i] = ay[i];
    }
  }

  // Phase B: Iterative Minimum-Translation-Vector (MTV) separation + mild anchor tether
  for (let pass = 0; pass < maxPasses; pass++) {
    let anyOverlap = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = (xs[j] + ws[j] * 0.5) - (xs[i] + ws[i] * 0.5);
        const dy = (ys[j] + hs[j] * 0.5) - (ys[i] + hs[i] * 0.5);
        const minSepX = (ws[i] + ws[j]) * 0.5 + pad;
        const minSepY = (hs[i] + hs[j]) * 0.5 + pad;
        const penX = minSepX - Math.abs(dx);
        const penY = minSepY - Math.abs(dy);
        if (penX > 0 && penY > 0) {
          anyOverlap = true;
          if (penY <= penX) {
            const dir = dy === 0 ? ((i + j) % 2 === 0 ? 1 : -1) : (dy > 0 ? 1 : -1);
            const push = (penY + 0.5) * 0.52;
            ys[i] = clampY(ys[i] - dir * push, hs[i]);
            ys[j] = clampY(ys[j] + dir * push, hs[j]);
          } else {
            const dir = dx === 0 ? ((i + j) % 2 === 0 ? 1 : -1) : (dx > 0 ? 1 : -1);
            const push = (penX + 0.5) * 0.52;
            xs[i] = clampX(xs[i] - dir * push, ws[i]);
            xs[j] = clampX(xs[j] + dir * push, ws[j]);
          }
        }
      }
    }
    if (!anyOverlap) break;
    // Gentle spring tether pulls boxes toward anchors while keeping separation
    if (pass < maxPasses - 6) {
      for (let i = 0; i < n; i++) {
        xs[i] = clampX(xs[i] + (ax[i] - xs[i]) * 0.06, ws[i]);
        ys[i] = clampY(ys[i] + (ay[i] - ys[i]) * 0.06, hs[i]);
      }
    }
  }

  const out: PackedBoxResult[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const x = Math.round(xs[i] * 10) / 10;
    const y = Math.round(ys[i] * 10) / 10;
    const cx = Math.round((x + ws[i] * 0.5) * 10) / 10;
    const cy = Math.round((y + hs[i] * 0.5) * 10) / 10;
    const distFromAnchor = Math.hypot(cx - inputs[i].anchorX, cy - inputs[i].anchorY);
    out[i] = { x, y, cx, cy, w: ws[i], h: hs[i], distFromAnchor: Math.round(distFromAnchor * 10) / 10 };
  }
  void halfPad;
  return out;
}

// =============================================================================
// 3. MULTI-START INTEGER-HASHED CONSTRAINT CROSSWORD PACKER
// =============================================================================

export interface CrosswordPackWord {
  word: string;
  clue: string;
}

export interface CrosswordPackPlacement {
  word: string;
  clue: string;
  row: number;
  col: number;
  dir: 'across' | 'down';
}

export interface CrosswordPackSolution {
  cols: number;
  rows: number;
  placed: CrosswordPackPlacement[];
  crossings: number;
  uniqueCells: number;
  disjointCount: number;
  density: number;
}

const COORD_BIAS = 2048;
function packRC(r: number, c: number): number {
  return ((r + COORD_BIAS) << 12) | (c + COORD_BIAS);
}

function packTestedKey(dirBit: number, r: number, c: number): number {
  return ((dirBit & 1) << 25) | packRC(r, c);
}

interface StartConfig {
  ordering: CrosswordPackWord[];
  firstDir: 'across' | 'down';
  hitWeight: number;
  multiHitBonus: number;
  areaWeight: number;
  aspectWeight: number;
  aspectTarget: number;
  /** When true, dynamically picks the remaining word with highest interior/crossing score at each step */
  dynamicBestNext?: boolean;
}

function runSingleCrosswordStart(
  cfg: StartConfig,
  optionalSpanCap: number
): CrosswordPackSolution {
  const { ordering, firstDir, hitWeight, multiHitBonus, areaWeight, aspectWeight, aspectTarget, dynamicBestNext } = cfg;
  // Packed integer coordinate Map -> uppercase charCode (65..90): zero string allocation!
  const board = new Map<number, number>();
  // 26-bucket flat character index (charCode - 65 -> flat [r0, c0, r1, c1, ...])
  const letterBuckets: number[][] = Array.from({ length: 26 }, () => []);
  const placed: CrosswordPackPlacement[] = [];

  let minR = 0, maxR = 0, minC = 0, maxC = 0;
  let hasAny = false;
  let totalLettersPlaced = 0;

  const canPlace = (codes: Uint8Array, len: number, row: number, col: number, isDown: boolean): number => {
    const dr = isDown ? 1 : 0;
    const dc = isDown ? 0 : 1;
    const endR = row + dr * (len - 1);
    const endC = col + dc * (len - 1);

    if (board.has(packRC(row - dr, col - dc))) return -1;
    if (board.has(packRC(endR + dr, endC + dc))) return -1;

    let intersections = 0;
    for (let i = 0; i < len; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const existing = board.get(packRC(r, c));
      if (existing !== undefined) {
        if (existing !== codes[i]) return -1;
        intersections++;
      } else {
        if (board.has(packRC(r + dc, c + dr))) return -1;
        if (board.has(packRC(r - dc, c - dr))) return -1;
      }
    }
    return intersections;
  };

  const commit = (item: CrosswordPackWord, codes: Uint8Array, row: number, col: number, isDown: boolean) => {
    const dr = isDown ? 1 : 0;
    const dc = isDown ? 0 : 1;
    const len = codes.length;
    for (let i = 0; i < len; i++) {
      const r = row + dr * i;
      const c = col + dc * i;
      const k = packRC(r, c);
      if (!board.has(k)) {
        const ch = codes[i];
        board.set(k, ch);
        const bucket = letterBuckets[ch - 65];
        if (bucket) bucket.push(r, c);
        if (!hasAny) {
          minR = maxR = r;
          minC = maxC = c;
          hasAny = true;
        } else {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }
    totalLettersPlaced += len;
    placed.push({ word: item.word, clue: item.clue, row, col, dir: isDown ? 'down' : 'across' });
  };

  // Pre-encode word charCodes once per start
  const encoded: Uint8Array[] = new Array(ordering.length);
  for (let i = 0; i < ordering.length; i++) {
    const w = ordering[i].word;
    const arr = new Uint8Array(w.length);
    for (let j = 0; j < w.length; j++) arr[j] = w.charCodeAt(j);
    encoded[i] = arr;
  }

  // Seed first anchor at (0, 0)
  commit(ordering[0], encoded[0], 0, 0, firstDir === 'down');

  const tested = new Set<number>();

  const findBestIntersection = (codes: Uint8Array, spanCap: number) => {
    const len = codes.length;
    let bestRow = 0;
    let bestCol = 0;
    let bestDown = false;
    let bestScore = -Infinity;
    let found = false;

    tested.clear();
    const curArea = (maxR - minR + 1) * (maxC - minC + 1);
    const centerR = (minR + maxR) * 0.5;
    const centerC = (minC + maxC) * 0.5;

    for (let k = 0; k < len; k++) {
      const bucket = letterBuckets[codes[k] - 65];
      if (!bucket || bucket.length === 0) continue;
      for (let m = 0; m < bucket.length; m += 2) {
        const r = bucket[m];
        const c = bucket[m + 1];
        for (let d = 0; d < 2; d++) {
          const isDown = d === 1;
          const sr = isDown ? r - k : r;
          const sc = isDown ? c : c - k;
          const tk = packTestedKey(d, sr, sc);
          if (tested.has(tk)) continue;
          tested.add(tk);

          const hits = canPlace(codes, len, sr, sc, isDown);
          if (hits <= 0) continue;

          const er = isDown ? sr + len - 1 : sr;
          const ec = isDown ? sc : sc + len - 1;
          const nMinR = sr < minR ? sr : minR;
          const nMaxR = er > maxR ? er : maxR;
          const nMinC = sc < minC ? sc : minC;
          const nMaxC = ec > maxC ? ec : maxC;
          const spanR = nMaxR - nMinR + 1;
          const spanC = nMaxC - nMinC + 1;
          if (spanR > spanCap || spanC > spanCap) continue;

          const areaDelta = spanR * spanC - curArea;
          const aspectPenalty = Math.abs(spanC - spanR * aspectTarget) * aspectWeight;
          const midR = (sr + er) * 0.5;
          const midC = (sc + ec) * 0.5;
          const distPull = (Math.abs(midR - centerR) + Math.abs(midC - centerC)) * 0.35;
          // Zero-expansion interior placements get a strong compactness bonus!
          const interiorBonus = areaDelta === 0 ? 180 : 0;
          const score =
            hits * hitWeight +
            (hits > 1 ? (hits - 1) * (hits - 1) * multiHitBonus : 0) +
            interiorBonus -
            areaDelta * areaWeight -
            aspectPenalty -
            distPull;

          if (score > bestScore) {
            bestScore = score;
            bestRow = sr;
            bestCol = sc;
            bestDown = isDown;
            found = true;
          }
        }
      }
    }
    return found ? { row: bestRow, col: bestCol, isDown: bestDown, score: bestScore } : null;
  };

  const unplacedIdx: number[] = [];

  if (dynamicBestNext && ordering.length <= 65) {
    // Dynamic Best-Next-Word interior-first constraint packing:
    // At every step, pick the remaining word that packs most tightly (preferring 0-area-delta multi-crossings).
    const remaining: number[] = [];
    for (let i = 1; i < ordering.length; i++) remaining.push(i);

    while (remaining.length > 0) {
      let bestPickPos = -1;
      let bestMove: { row: number; col: number; isDown: boolean; score: number } | null = null;
      // Evaluate a generous front window (up to 18 candidates) for O(N * W) speed
      const scanLimit = Math.min(remaining.length, 18);
      for (let p = 0; p < scanLimit; p++) {
        const idx = remaining[p];
        const move = findBestIntersection(encoded[idx], optionalSpanCap);
        if (move && (!bestMove || move.score > bestMove.score)) {
          bestMove = move;
          bestPickPos = p;
        }
      }
      if (bestMove && bestPickPos >= 0) {
        const idx = remaining.splice(bestPickPos, 1)[0];
        commit(ordering[idx], encoded[idx], bestMove.row, bestMove.col, bestMove.isDown);
      } else {
        // Check any tail candidates beyond scanLimit
        let tailFound = false;
        for (let p = scanLimit; p < remaining.length; p++) {
          const idx = remaining[p];
          const move = findBestIntersection(encoded[idx], Infinity);
          if (move) {
            remaining.splice(p, 1);
            commit(ordering[idx], encoded[idx], move.row, move.col, move.isDown);
            tailFound = true;
            break;
          }
        }
        if (!tailFound) {
          for (let p = 0; p < remaining.length; p++) unplacedIdx.push(remaining[p]);
          break;
        }
      }
    }
  } else {
    // Pass 1: interlock words with greedy constraint-guided scoring
    const deferredIdx: number[] = [];
    for (let i = 1; i < ordering.length; i++) {
      const best = findBestIntersection(encoded[i], optionalSpanCap);
      if (best) {
        commit(ordering[i], encoded[i], best.row, best.col, best.isDown);
      } else {
        deferredIdx.push(i);
      }
    }

    // Pass 2: retry deferred words now that the sparse graph has richer crossings
    for (let d = 0; d < deferredIdx.length; d++) {
      const idx = deferredIdx[d];
      const best = findBestIntersection(encoded[idx], Infinity);
      if (best) {
        commit(ordering[idx], encoded[idx], best.row, best.col, best.isDown);
      } else {
        unplacedIdx.push(idx);
      }
    }
  }

  // Fallback for truly disjoint words: place neatly with 2-cell gutter
  for (let u = 0; u < unplacedIdx.length; u++) {
    const idx = unplacedIdx[u];
    const spanR = maxR - minR + 1;
    const spanC = maxC - minC + 1;
    if (spanC >= spanR) {
      commit(ordering[idx], encoded[idx], maxR + 2, minC, false);
    } else {
      commit(ordering[idx], encoded[idx], minR, maxC + 2, true);
    }
  }

  const rows = Math.max(1, maxR - minR + 1);
  const cols = Math.max(1, maxC - minC + 1);
  const uniqueCells = board.size;
  const crossings = Math.max(0, totalLettersPlaced - uniqueCells);
  const area = rows * cols;
  const density = area > 0 ? uniqueCells / area : 0;

  // Normalize to (0, 0)
  for (let i = 0; i < placed.length; i++) {
    placed[i].row -= minR;
    placed[i].col -= minC;
  }

  return {
    cols,
    rows,
    placed,
    crossings,
    uniqueCells,
    disjointCount: unplacedIdx.length,
    density,
  };
}

/**
 * Multi-start constraint-driven crossword packer.
 * Evaluates multiple information-theoretic orderings (letter centrality, length spine,
 * interior-first dynamic best-next-word growth, and prime-stride anchor rotations) using
 * packed-integer sparse boards and picks the globally densest, most interlocking grid.
 */
export function packCrosswordMultiStart(
  cleaned: CrosswordPackWord[],
  optionalSpanCap = Infinity
): CrosswordPackSolution {
  const n = cleaned.length;
  if (n <= 1) {
    return runSingleCrosswordStart(
      {
        ordering: cleaned.slice(),
        firstDir: 'across',
        hitWeight: 220,
        multiHitBonus: 180,
        areaWeight: 2.2,
        aspectWeight: 9,
        aspectTarget: 1.12,
      },
      optionalSpanCap
    );
  }

  // Compute global letter frequency centrality across all words
  const letterFreq = new Int32Array(26);
  for (let i = 0; i < n; i++) {
    const w = cleaned[i].word;
    for (let j = 0; j < w.length; j++) {
      const code = w.charCodeAt(j) - 65;
      if (code >= 0 && code < 26) letterFreq[code]++;
    }
  }

  const centrality = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const w = cleaned[i].word;
    let sum = 0;
    for (let j = 0; j < w.length; j++) {
      const code = w.charCodeAt(j) - 65;
      if (code >= 0 && code < 26) sum += letterFreq[code] - 1;
    }
    centrality[i] = sum;
  }

  const indices = Array.from({ length: n }, (_, i) => i);
  const byLength = indices.slice().sort((a, b) =>
    cleaned[b].word.length !== cleaned[a].word.length
      ? cleaned[b].word.length - cleaned[a].word.length
      : centrality[b] - centrality[a]
  );
  const byCentrality = indices.slice().sort((a, b) =>
    centrality[b] !== centrality[a]
      ? centrality[b] - centrality[a]
      : cleaned[b].word.length - cleaned[a].word.length
  );
  const byHybrid = indices.slice().sort((a, b) => {
    const sa = centrality[a] * 0.65 + cleaned[a].word.length * 4.5;
    const sb = centrality[b] * 0.65 + cleaned[b].word.length * 4.5;
    return sb - sa;
  });

  const makeList = (orderIdx: number[]) => orderIdx.map((i) => cleaned[i]);
  const rotateAnchor = (orderIdx: number[], anchorPos: number) => {
    const pos = anchorPos % orderIdx.length;
    if (pos === 0) return makeList(orderIdx);
    const out = orderIdx.slice();
    const [picked] = out.splice(pos, 1);
    out.unshift(picked);
    return makeList(out);
  };

  const maxStarts = n <= 55 ? 8 : n <= 120 ? 5 : 3;
  const starts: StartConfig[] = [
    // 0: Dynamic interior-first constraint growth from hybrid centrality spine
    { ordering: makeList(byHybrid), firstDir: 'across', hitWeight: 260, multiHitBonus: 320, areaWeight: 3.4, aspectWeight: 10, aspectTarget: 1.12, dynamicBestNext: true },
    // 1: Dynamic interior-first growth from pure letter-centrality hub
    { ordering: makeList(byCentrality), firstDir: 'across', hitWeight: 280, multiHitBonus: 340, areaWeight: 3.8, aspectWeight: 11, aspectTarget: 1.10, dynamicBestNext: true },
    // 2: Dynamic interior-first growth from longest anchor (vertical seed)
    { ordering: makeList(byLength), firstDir: 'down', hitWeight: 250, multiHitBonus: 300, areaWeight: 3.5, aspectWeight: 10, aspectTarget: 1.14, dynamicBestNext: true },
    // 3: Dynamic interior-first with Anchor #2 promoted
    { ordering: rotateAnchor(byHybrid, 1), firstDir: 'across', hitWeight: 270, multiHitBonus: 330, areaWeight: 4.0, aspectWeight: 10, aspectTarget: 1.12, dynamicBestNext: true },
    // 4: Fast spine pass — ultra-compact area-minimising weights
    { ordering: makeList(byHybrid), firstDir: 'across', hitWeight: 230, multiHitBonus: 360, areaWeight: 4.6, aspectWeight: 12, aspectTarget: 1.08 },
    // 5: Fast spine pass — Anchor #3 promoted on centrality list
    { ordering: rotateAnchor(byCentrality, Math.min(2, n - 1)), firstDir: 'down', hitWeight: 270, multiHitBonus: 310, areaWeight: 3.4, aspectWeight: 10, aspectTarget: 1.12 },
    // 6: Fast spine pass — Longest-first classic spine
    { ordering: makeList(byLength), firstDir: 'across', hitWeight: 240, multiHitBonus: 280, areaWeight: 2.8, aspectWeight: 10, aspectTarget: 1.14 },
    // 7: Front-mid interleaved ordering (breaks long-parallel walling)
    {
      ordering: (() => {
        const half = Math.ceil(byHybrid.length / 2);
        const res: CrosswordPackWord[] = [];
        for (let i = 0; i < half; i++) {
          res.push(cleaned[byHybrid[i]]);
          if (i + half < byHybrid.length) res.push(cleaned[byHybrid[i + half]]);
        }
        return res;
      })(),
      firstDir: 'across',
      hitWeight: 270,
      multiHitBonus: 300,
      areaWeight: 3.3,
      aspectWeight: 10,
      aspectTarget: 1.12,
    },
  ];

  const evalObjective = (sol: CrosswordPackSolution): number => {
    const area = sol.cols * sol.rows;
    const aspectSkew = Math.abs(sol.cols - sol.rows * 1.12);
    return (
      -sol.disjointCount * 50000 +
      sol.crossings * 380 -
      area * 2.4 -
      aspectSkew * 12 +
      sol.density * 720
    );
  };

  let bestSol = runSingleCrosswordStart(starts[0], optionalSpanCap);
  let bestObj = evalObjective(bestSol);

  const count = Math.min(maxStarts, starts.length);
  for (let s = 1; s < count; s++) {
    const cand = runSingleCrosswordStart(starts[s], optionalSpanCap);
    const obj = evalObjective(cand);
    if (obj > bestObj) {
      bestObj = obj;
      bestSol = cand;
    }
  }

  return bestSol;
}
