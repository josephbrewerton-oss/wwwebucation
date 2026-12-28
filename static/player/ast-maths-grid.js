/**
 * static/player/ast-maths-grid.js
 * Generic 2D Grid, Raycast, Move Generation, Zobrist Hashing & Fixed-Arena Search Kernels
 * Zero-dependency UMD/IIFE peer module loaded strictly before ast-maths-engine.js.
 */
(function (global) {
  'use strict';

  // ===========================================================================
  // 7b. GENERIC 2D GRID, RAYCAST & WEIGHTED EVALUATION KERNELS
  // Zero-DOM, pure numeric offload for strategy boards, pathfinding, cellular
  // automata, and optics — replaces thousands of interpreted VM loop steps with
  // a single deterministic native pass.
  // ===========================================================================

  function gridFindFirst(grid, value, startIdx) {
    if (!grid || !grid.length) return -1;
    const len = grid.length;
    const start = Math.max(0, Number(startIdx) | 0);
    for (let i = start; i < len; i++) {
      if (grid[i] === value) return i;
    }
    return -1;
  }

  function gridCountSigned(grid, weights) {
    let posCount = 0;
    let negCount = 0;
    let posWeight = 0;
    let negWeight = 0;
    if (grid && grid.length) {
      const hasW = Array.isArray(weights);
      const len = grid.length;
      for (let i = 0; i < len; i++) {
        const v = grid[i];
        if (v > 0) {
          posCount++;
          if (hasW) posWeight += Number(weights[v]) || 0;
        } else if (v < 0) {
          negCount++;
          if (hasW) negWeight += Number(weights[-v]) || 0;
        }
      }
    }
    const out = Object.create(null);
    out.posCount = posCount;
    out.negCount = negCount;
    out.posWeight = posWeight;
    out.negWeight = negWeight;
    out.total = posCount + negCount;
    return out;
  }

  function gridEvalSigned(grid, cols, rows, weights, posTables) {
    if (!grid || !grid.length) return 0;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const len = Math.min(grid.length, cCount * rCount);
    const hasW = Array.isArray(weights);
    const hasT = Array.isArray(posTables);
    let score = 0;
    for (let i = 0; i < len; i++) {
      const v = grid[i];
      if (!v) continue;
      const side = v > 0 ? 1 : -1;
      const absV = side > 0 ? v : -v;
      let cellScore = hasW ? (Number(weights[absV]) || 0) : absV;
      if (hasT) {
        const tbl = posTables[absV];
        if (tbl && tbl.length >= len) {
          const idx = side > 0 ? i : ((rCount - 1 - ((i / cCount) | 0)) * cCount + (i % cCount));
          cellScore += Number(tbl[idx]) || 0;
        }
      }
      score += side * cellScore;
    }
    return score;
  }

  function gridRayHits(grid, cols, rows, sq, dirs, targetSign, absMask, maxDist) {
    if (!grid || !dirs || !dirs.length) return false;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const startSq = Number(sq) | 0;
    if (startSq < 0 || startSq >= cCount * rCount) return false;
    const sr = (startSq / cCount) | 0;
    const sc = startSq % cCount;
    const sign = Number(targetSign) | 0;
    const mask = Number(absMask) | 0;
    const limit = maxDist > 0 ? (Number(maxDist) | 0) : Math.max(cCount, rCount);

    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      if (!dir || dir.length < 2) continue;
      const dr = Number(dir[0]) | 0;
      const dc = Number(dir[1]) | 0;
      if (dr === 0 && dc === 0) continue;
      let nr = sr + dr;
      let nc = sc + dc;
      let step = 0;
      while (step < limit && nr >= 0 && nr < rCount && nc >= 0 && nc < cCount) {
        const v = grid[nr * cCount + nc];
        if (v !== 0) {
          const vSign = v > 0 ? 1 : -1;
          const absV = vSign > 0 ? v : -v;
          if ((sign === 0 || vSign === sign) && (mask === 0 || (absV < 31 && ((mask & (1 << absV)) !== 0)))) {
            return true;
          }
          break;
        }
        nr += dr;
        nc += dc;
        step++;
      }
    }
    return false;
  }

  function gridCollectSide(grid, side) {
    const out = [];
    if (!grid || !grid.length) return out;
    const len = grid.length;
    const s = Number(side) | 0;
    if (s > 0) {
      for (let i = 0; i < len; i++) { if (grid[i] > 0) out.push(i); }
    } else if (s < 0) {
      for (let i = 0; i < len; i++) { if (grid[i] < 0) out.push(i); }
    } else {
      for (let i = 0; i < len; i++) { if (grid[i] !== 0) out.push(i); }
    }
    return out;
  }

  function gridRayHitsMulti(grid, cols, rows, sq, targetSign, specs) {
    if (!grid || !specs || !specs.length) return false;
    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      if (!sp || sp.length < 3) continue;
      if (gridRayHits(grid, cols, rows, sq, sp[0], targetSign, sp[1], sp[2])) return true;
    }
    return false;
  }

  function gridSlideTargets(grid, cols, rows, sq, dirs, side, maxDist) {
    const out = [];
    if (!grid || !dirs || !dirs.length) return out;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const startSq = Number(sq) | 0;
    if (startSq < 0 || startSq >= cCount * rCount) return out;
    const sr = (startSq / cCount) | 0;
    const sc = startSq % cCount;
    const moverSign = Number(side) > 0 ? 1 : (Number(side) < 0 ? -1 : 0);
    const limit = maxDist > 0 ? (Number(maxDist) | 0) : Math.max(cCount, rCount);

    for (let d = 0; d < dirs.length; d++) {
      const dir = dirs[d];
      if (!dir || dir.length < 2) continue;
      const dr = Number(dir[0]) | 0;
      const dc = Number(dir[1]) | 0;
      if (dr === 0 && dc === 0) continue;
      let nr = sr + dr;
      let nc = sc + dc;
      let step = 0;
      while (step < limit && nr >= 0 && nr < rCount && nc >= 0 && nc < cCount) {
        const toSq = nr * cCount + nc;
        const v = grid[toSq];
        if (v === 0) {
          const rec = Object.create(null);
          rec.from = startSq;
          rec.to = toSq;
          rec.cap = -1;
          out.push(rec);
        } else {
          const vSign = v > 0 ? 1 : -1;
          if (moverSign === 0 || vSign === -moverSign) {
            const rec = Object.create(null);
            rec.from = startSq;
            rec.to = toSq;
            rec.cap = toSq;
            out.push(rec);
          }
          break;
        }
        nr += dr;
        nc += dc;
        step++;
      }
    }
    return out;
  }

  function gridSortByScoreDesc(items, scores) {
    if (!Array.isArray(items) || items.length <= 1 || !Array.isArray(scores)) {
      return Array.isArray(items) ? items.slice() : [];
    }
    const n = items.length;
    const idx = new Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    idx.sort((a, b) => (Number(scores[b]) || 0) - (Number(scores[a]) || 0));
    const out = new Array(n);
    for (let i = 0; i < n; i++) out[i] = items[idx[i]];
    return out;
  }

  /**
   * Generic rule-driven 2D grid move collector for signed piece grids.
   * `rules` is indexed by Math.abs(cellValue):
   *   - Standard slide/leap: { dirs: [[dr,dc],...], maxDist: N }
   *   - Forward step/diag-capture: { mode: 'forward', posDr, negDr, posStartRow, negStartRow,
   *       posPromoRow, negPromoRow, promoVal, epSq }
   */
  function gridCollectMoves(grid, cols, rows, side, rules, onlySq) {
    const out = [];
    if (!grid || !rules) return out;
    const cCount = Math.max(1, Number(cols) | 0);
    const rCount = Math.max(1, Number(rows) | 0);
    const total = Math.min(grid.length, cCount * rCount);
    const moverSign = Number(side) > 0 ? 1 : (Number(side) < 0 ? -1 : 0);
    if (moverSign === 0) return out;
    const filterSq = typeof onlySq === 'number' ? (onlySq | 0) : -1;
    const startIdx = filterSq >= 0 ? filterSq : 0;
    const endIdx = filterSq >= 0 ? Math.min(filterSq + 1, total) : total;

    for (let sq = startIdx; sq < endIdx; sq++) {
      const v = grid[sq];
      if (v === 0 || (v > 0 ? 1 : -1) !== moverSign) continue;
      const absV = v > 0 ? v : -v;
      const rule = rules[absV];
      if (!rule) continue;
      const sr = (sq / cCount) | 0;
      const sc = sq % cCount;

      if (rule.mode === 'forward') {
        const dr = moverSign > 0 ? (Number(rule.posDr) | 0) : (Number(rule.negDr) | 0);
        const startRow = moverSign > 0 ? (Number(rule.posStartRow) | 0) : (Number(rule.negStartRow) | 0);
        const promoRow = moverSign > 0 ? (Number(rule.posPromoRow) | 0) : (Number(rule.negPromoRow) | 0);
        const promoVal = Number(rule.promoVal) | 0;
        const epSq = typeof rule.epSq === 'number' ? (rule.epSq | 0) : -1;
        const nr1 = sr + dr;
        if (nr1 >= 0 && nr1 < rCount) {
          const to1 = nr1 * cCount + sc;
          if (grid[to1] === 0) {
            const rec1 = Object.create(null);
            rec1.from = sq; rec1.to = to1; rec1.cap = -1;
            if (promoVal && nr1 === promoRow) rec1.promo = promoVal;
            out.push(rec1);
            if (sr === startRow) {
              const nr2 = sr + dr * 2;
              if (nr2 >= 0 && nr2 < rCount) {
                const to2 = nr2 * cCount + sc;
                if (grid[to2] === 0) {
                  const rec2 = Object.create(null);
                  rec2.from = sq; rec2.to = to2; rec2.cap = -1;
                  out.push(rec2);
                }
              }
            }
          }
          for (let dci = 0; dci < 2; dci++) {
            const nc = sc + (dci === 0 ? -1 : 1);
            if (nc < 0 || nc >= cCount) continue;
            const cTo = nr1 * cCount + nc;
            const tv = grid[cTo];
            if (tv !== 0 && (tv > 0 ? 1 : -1) === -moverSign) {
              const recC = Object.create(null);
              recC.from = sq; recC.to = cTo; recC.cap = cTo;
              if (promoVal && nr1 === promoRow) recC.promo = promoVal;
              out.push(recC);
            } else if (epSq >= 0 && cTo === epSq) {
              const epCap = sr * cCount + nc;
              const ev = grid[epCap];
              if (ev !== 0 && (ev > 0 ? 1 : -1) === -moverSign) {
                const recE = Object.create(null);
                recE.from = sq; recE.to = cTo; recE.cap = epCap;
                out.push(recE);
              }
            }
          }
        }
        continue;
      }

      const dirs = rule.dirs;
      if (!dirs || !dirs.length) continue;
      const limit = rule.maxDist > 0 ? (Number(rule.maxDist) | 0) : Math.max(cCount, rCount);
      for (let d = 0; d < dirs.length; d++) {
        const dir = dirs[d];
        if (!dir || dir.length < 2) continue;
        const dr = Number(dir[0]) | 0;
        const dc = Number(dir[1]) | 0;
        if (dr === 0 && dc === 0) continue;
        let nr = sr + dr;
        let nc = sc + dc;
        let step = 0;
        while (step < limit && nr >= 0 && nr < rCount && nc >= 0 && nc < cCount) {
          const toSq = nr * cCount + nc;
          const tv = grid[toSq];
          if (tv === 0) {
            const rec = Object.create(null);
            rec.from = sq; rec.to = toSq; rec.cap = -1;
            out.push(rec);
          } else {
            if ((tv > 0 ? 1 : -1) === -moverSign) {
              const rec = Object.create(null);
              rec.from = sq; rec.to = toSq; rec.cap = toSq;
              out.push(rec);
            }
            break;
          }
          nr += dr;
          nc += dc;
          step++;
        }
      }
    }
    return out;
  }

  /**
   * Generic 2D grid constraint filter: tests each candidate move in-place on `grid`
   * and keeps only moves that leave `trackedSq` free from all ray/leap threats in `attackSpecs`.
   */
  function gridFilterSafeMoves(grid, cols, rows, moves, trackedSq, enemySign, attackSpecs) {
    const out = [];
    if (!grid || !Array.isArray(moves) || moves.length === 0) return out;
    const tSq = Number(trackedSq) | 0;
    if (tSq < 0) return moves.slice();

    for (let i = 0; i < moves.length; i++) {
      const mv = moves[i];
      if (!mv) continue;
      const from = mv.from | 0;
      const to = mv.to | 0;
      const cap = typeof mv.cap === 'number' ? (mv.cap | 0) : -1;
      const auxFrom = typeof mv.auxFrom === 'number' ? (mv.auxFrom | 0) : -1;
      const auxTo = typeof mv.auxTo === 'number' ? (mv.auxTo | 0) : -1;

      const origFrom = grid[from];
      const origTo = grid[to];
      const hasDistinctCap = cap >= 0 && cap !== to;
      const origCap = hasDistinctCap ? grid[cap] : 0;
      const hasAux = auxFrom >= 0 && auxTo >= 0;
      const origAuxFrom = hasAux ? grid[auxFrom] : 0;
      const origAuxTo = hasAux ? grid[auxTo] : 0;

      grid[from] = 0;
      if (hasDistinctCap) grid[cap] = 0;
      grid[to] = mv.promo ? (origFrom > 0 ? mv.promo : -mv.promo) : origFrom;
      if (hasAux) {
        grid[auxFrom] = 0;
        grid[auxTo] = origAuxFrom;
      }

      const curTracked = from === tSq ? to : tSq;
      const hit = gridRayHitsMulti(grid, cols, rows, curTracked, enemySign, attackSpecs);

      if (hasAux) {
        grid[auxTo] = origAuxTo;
        grid[auxFrom] = origAuxFrom;
      }
      grid[to] = origTo;
      if (hasDistinctCap) grid[cap] = origCap;
      grid[from] = origFrom;

      if (!hit) out.push(mv);
    }
    return out;
  }

  /**
   * Generic 2D grid batch move evaluator: applies each candidate move in-place on `grid`,
   * computes `gridEvalSigned(grid, cols, rows, weights, posTables) * evalSide`, restores `grid`,
   * and returns `{ scores, maxScore, minScore, bestIdx, worstIdx }`.
   */
  function gridEvalMoves(grid, cols, rows, moves, weights, posTables, evalSide) {
    const res = Object.create(null);
    const scores = [];
    let maxScore = -Infinity;
    let minScore = Infinity;
    let bestIdx = -1;
    let worstIdx = -1;
    const sign = Number(evalSide) < 0 ? -1 : 1;

    if (grid && Array.isArray(moves) && moves.length > 0) {
      for (let i = 0; i < moves.length; i++) {
        const mv = moves[i];
        if (!mv) { scores.push(0); continue; }
        const from = mv.from | 0;
        const to = mv.to | 0;
        const cap = typeof mv.cap === 'number' ? (mv.cap | 0) : -1;
        const auxFrom = typeof mv.auxFrom === 'number' ? (mv.auxFrom | 0) : -1;
        const auxTo = typeof mv.auxTo === 'number' ? (mv.auxTo | 0) : -1;

        const origFrom = grid[from];
        const origTo = grid[to];
        const hasDistinctCap = cap >= 0 && cap !== to;
        const origCap = hasDistinctCap ? grid[cap] : 0;
        const hasAux = auxFrom >= 0 && auxTo >= 0;
        const origAuxFrom = hasAux ? grid[auxFrom] : 0;
        const origAuxTo = hasAux ? grid[auxTo] : 0;

        grid[from] = 0;
        if (hasDistinctCap) grid[cap] = 0;
        grid[to] = mv.promo ? (origFrom > 0 ? mv.promo : -mv.promo) : origFrom;
        if (hasAux) {
          grid[auxFrom] = 0;
          grid[auxTo] = origAuxFrom;
        }

        const sc = gridEvalSigned(grid, cols, rows, weights, posTables) * sign;

        if (hasAux) {
          grid[auxTo] = origAuxTo;
          grid[auxFrom] = origAuxFrom;
        }
        grid[to] = origTo;
        if (hasDistinctCap) grid[cap] = origCap;
        grid[from] = origFrom;

        scores.push(sc);
        if (sc > maxScore) { maxScore = sc; bestIdx = i; }
        if (sc < minScore) { minScore = sc; worstIdx = i; }
      }
    }

    res.scores = scores;
    res.maxScore = bestIdx >= 0 ? maxScore : 0;
    res.minScore = worstIdx >= 0 ? minScore : 0;
    res.bestIdx = bestIdx;
    res.worstIdx = worstIdx;
    return res;
  }


  // Lazily allocated deterministic Zobrist table (Int32Array only — safe in minimal VM sandboxes)
  const _ZOB_SQ_MAX = 128;
  const _ZOB_SPAN = 33; // signed pieces -16..+16 mapped to 0..32
  let _zobKeys = null;
  let _zobSideKey = 0;
  let _zobCastleKeys = null;
  let _zobEpKeys = null;

  function _ensureZobrist() {
    if (_zobKeys) return _zobKeys;
    const keys = new Int32Array(_ZOB_SQ_MAX * _ZOB_SPAN);
    let s = 0x51a7c0de | 0;
    const nextKey = () => {
      s ^= (s << 13);
      s ^= (s >>> 17);
      s ^= (s << 5);
      return s | 0;
    };
    for (let i = 0; i < keys.length; i++) {
      keys[i] = nextKey();
    }
    _zobSideKey = nextKey();
    _zobCastleKeys = new Int32Array(16);
    for (let i = 0; i < 16; i++) _zobCastleKeys[i] = nextKey();
    _zobEpKeys = new Int32Array(65);
    for (let i = 0; i < 65; i++) _zobEpKeys[i] = nextKey();
    _zobKeys = keys;
    return keys;
  }

  function gridHashPosition(grid, side, stateBits) {
    if (!grid || !grid.length) return 0;
    const keys = _ensureZobrist();
    const len = grid.length < _ZOB_SQ_MAX ? grid.length : _ZOB_SQ_MAX;
    let h = 0;
    for (let sq = 0; sq < len; sq++) {
      const v = grid[sq] | 0;
      if (v !== 0) {
        let pIdx = v + 16;
        if (pIdx < 0) pIdx = 0;
        else if (pIdx >= _ZOB_SPAN) pIdx = _ZOB_SPAN - 1;
        h ^= keys[sq * _ZOB_SPAN + pIdx];
      }
    }
    if ((Number(side) | 0) < 0) h ^= _zobSideKey;
    const sb = Number(stateBits) | 0;
    if (sb !== 0) {
      h ^= Math.imul(sb ^ 0x9e3779b9, 0x85ebca6b);
    }
    return h >>> 0;
  }

  // Fixed ZX81-style typed-array search arena (~48 KB total, reused across searches with 0 GC)
  const _TT_SIZE = 4096;
  const _TT_MASK = _TT_SIZE - 1;
  const _MAX_PLY = 14;
  const _MOVES_PER_PLY = 256;
  const _UNDO_STRIDE = 10;
  let _searchArena = null;

  function _getSearchArena() {
    if (_searchArena) return _searchArena;
    _ensureZobrist();
    // 0x88 -> 64 and 64 -> 0x88 lookup tables
    const sq64To88 = new Int32Array(64);
    const sq88To64 = new Int32Array(128);
    sq88To64.fill(-1);
    for (let s = 0; s < 64; s++) {
      const s88 = ((s & ~7) << 1) | (s & 7);
      sq64To88[s] = s88;
      sq88To64[s88] = s;
    }
    _searchArena = {
      board88: new Int32Array(128),
      sq64To88,
      sq88To64,
      moveStack: new Int32Array(_MAX_PLY * _MOVES_PER_PLY),
      scoreStack: new Int32Array(_MAX_PLY * _MOVES_PER_PLY),
      undoStack: new Int32Array(_MAX_PLY * _UNDO_STRIDE),
      ttKey: new Int32Array(_TT_SIZE),
      ttScore: new Int32Array(_TT_SIZE),
      ttMeta: new Int32Array(_TT_SIZE), // bits 0..5: depth, 6..7: flag (1=EXACT,2=LOWER,3=UPPER), 8..31: packed move
      ttMove: new Int32Array(_TT_SIZE),
      pstPos: new Float64Array(8 * 64),
      pstNeg: new Float64Array(8 * 64),
      weights: new Float64Array(8),
      historyHashes: new Int32Array(256),
      pathHashes: new Int32Array(_MAX_PLY + 4),
      // Pre-flattened 0x88 direction deltas per piece type (1..7)
      dirOffsets: new Int32Array(8 * 16),
      dirCount: new Int32Array(8),
      dirMaxDist: new Int32Array(8),
      pieceMode: new Int32Array(8), // 0=none, 1=forward, 2=dirs
      fwdPosDr: new Int32Array(8),
      fwdNegDr: new Int32Array(8),
      fwdPosStart: new Int32Array(8),
      fwdNegStart: new Int32Array(8),
      fwdPosPromo: new Int32Array(8),
      fwdNegPromo: new Int32Array(8),
      fwdPromoVal: new Int32Array(8),
      // Flattened attack specs for fast 0x88 ray/leap checks (up to 8 specs × 16 dirs, Pos & Neg)
      atkOffW: new Int32Array(8 * 16),
      atkCntW: new Int32Array(8),
      atkMskW: new Int32Array(8),
      atkDstW: new Int32Array(8),
      atkOffB: new Int32Array(8 * 16),
      atkCntB: new Int32Array(8),
      atkMskB: new Int32Array(8),
      atkDstB: new Int32Array(8),
      rootMoves: new Int32Array(_MOVES_PER_PLY),
      rootScores: new Float64Array(_MOVES_PER_PLY),
      completedScores: new Float64Array(_MOVES_PER_PLY),
      // Pre-allocated draughts 0x88 diagonal offsets
      dgStep88: new Int32Array([-17, -15, 15, 17]),
      dgJump88: new Int32Array([-34, -30, 30, 34]),
      dgDr: new Int32Array([-1, -1, 1, 1]),
      memoryBytes: (
        128 * 4 + 64 * 4 + 128 * 4 +
        _MAX_PLY * _MOVES_PER_PLY * 8 +
        _MAX_PLY * _UNDO_STRIDE * 4 +
        _TT_SIZE * 16 +
        8 * 64 * 16 + 8 * 8 + 256 * 4 + (_MAX_PLY + 4) * 4 +
        _MOVES_PER_PLY * 20
      )
    };
    return _searchArena;
  }

  // Move packing into 32-bit int (zero JS object allocations):
  // bits 0..6: from64 (0..63)
  // bits 7..13: to64 (0..63)
  // bits 14..20: cap64 (0..63, or 127 if none)
  // bits 21..24: promo (0..15)
  // bits 25..28: flags (1=wK, 2=wQ, 3=bK, 4=bQ, 5=enPassant, 6=doublePush)
  function _packMove(from, to, cap, promo, flags) {
    return (from & 127) | ((to & 127) << 7) | (((cap < 0 ? 127 : cap) & 127) << 14) | ((promo & 15) << 21) | ((flags & 15) << 25);
  }

  function _unpackMoveToObj(packed) {
    const out = Object.create(null);
    const from = packed & 127;
    const to = (packed >>> 7) & 127;
    const capRaw = (packed >>> 14) & 127;
    const promo = (packed >>> 21) & 15;
    const flags = (packed >>> 25) & 15;
    out.from = from;
    out.to = to;
    out.cap = capRaw === 127 ? -1 : capRaw;
    if (promo > 0) out.promo = promo;
    if (flags === 1) { out.castle = 'wK'; out.auxFrom = 63; out.auxTo = 61; }
    else if (flags === 2) { out.castle = 'wQ'; out.auxFrom = 56; out.auxTo = 59; }
    else if (flags === 3) { out.castle = 'bK'; out.auxFrom = 7; out.auxTo = 5; }
    else if (flags === 4) { out.castle = 'bQ'; out.auxFrom = 0; out.auxTo = 3; }
    return out;
  }

  /**
   * Generic ZX81 Fixed-Arena Typed-Array Alpha-Beta + Capture Quiescence Search Kernel.
   * Accepts declarative rules, material weights, and piece-square tables from any 8x8 strategy game.
   *
   * Supported modes:
   *   - 'standard' (default): ray/leap/forward-pawn rules + optional king safety, castling, en-passant,
   *     capture quiescence, Zobrist TT, and 3-fold repetition awareness.
   *   - 'jump-chain': diagonal mandatory-capture & multi-jump chaining (e.g. English Draughts),
   *     king-promotion-ends-turn, O(1) incremental PST, Zobrist TT, and jump quiescence.
   */
  function gridSearchBestMove(config) {
    const res = Object.create(null);
    res.move = null;
    res.score = 0;
    res.depth = 0;
    res.nodes = 0;
    res.ttHits = 0;
    res.arenaBytes = 0;

    if (!config || !config.grid || config.grid.length < 64) return res;

    const arena = _getSearchArena();
    res.arenaBytes = arena.memoryBytes;
    const zobKeys = _zobKeys;
    const b88 = arena.board88;
    const sq64To88 = arena.sq64To88;
    const sq88To64 = arena.sq88To64;
    const moveStack = arena.moveStack;
    const scoreStack = arena.scoreStack;
    const undoStack = arena.undoStack;
    const ttKey = arena.ttKey;
    const ttScore = arena.ttScore;
    const ttMeta = arena.ttMeta;
    const ttMove = arena.ttMove;
    const pstPos = arena.pstPos;
    const pstNeg = arena.pstNeg;
    const weights = arena.weights;
    const rootMoves = arena.rootMoves;
    const rootScores = arena.rootScores;
    const completedScores = arena.completedScores;

    const grid = config.grid;
    const mode = config.mode === 'jump-chain' ? 'jump-chain' : 'standard';
    const rootSide = (Number(config.side) | 0) < 0 ? -1 : 1;
    const maxDepth = Math.max(1, Math.min(8, Number(config.depth) | 0 || 3));
    const maxNodes = Math.max(64, Math.min(200000, Number(config.maxNodes) | 0 || 12000));
    const qMaxDepth = Math.max(0, Math.min(6, config.quiescenceDepth !== undefined ? (Number(config.quiescenceDepth) | 0) : 4));
    const jitter = Number.isFinite(Number(config.jitter)) && Number(config.jitter) > 0 ? Number(config.jitter) : 0;

    // Load weights & mirrored PST tables into flat Float64Arrays
    weights.fill(0);
    pstPos.fill(0);
    pstNeg.fill(0);
    const inWeights = Array.isArray(config.weights) ? config.weights : null;
    const inPst = Array.isArray(config.posTables) ? config.posTables : null;
    for (let pt = 1; pt < 8; pt++) {
      const w = inWeights ? (Number(inWeights[pt]) || 0) : 0;
      weights[pt] = w;
      const tbl = inPst ? inPst[pt] : null;
      const baseOff = pt * 64;
      for (let sq = 0; sq < 64; sq++) {
        const mirrorSq = ((7 - (sq >>> 3)) << 3) | (sq & 7);
        const posBonus = (tbl && tbl.length >= 64) ? (Number(tbl[sq]) || 0) : 0;
        const negBonus = (tbl && tbl.length >= 64) ? (Number(tbl[mirrorSq]) || 0) : 0;
        pstPos[baseOff + sq] = w + posBonus;
        pstNeg[baseOff + sq] = w + negBonus;
      }
    }

    // Load board into 0x88 mailbox + compute initial incremental white score & Zobrist hash
    b88.fill(0);
    let initWhiteScore = 0;
    let initHash = 0;
    for (let sq = 0; sq < 64; sq++) {
      const v = grid[sq] | 0;
      b88[sq64To88[sq]] = v;
      if (v > 0) {
        initWhiteScore += pstPos[(v & 7) * 64 + sq];
        initHash ^= zobKeys[sq * _ZOB_SPAN + (v + 16)];
      } else if (v < 0) {
        initWhiteScore -= pstNeg[((-v) & 7) * 64 + sq];
        initHash ^= zobKeys[sq * _ZOB_SPAN + (v + 16)];
      }
    }
    if (rootSide < 0) initHash ^= _zobSideKey;

    // Load optional repetition history hashes
    const histArr = Array.isArray(config.historyHashes) ? config.historyHashes : null;
    const histLen = histArr ? Math.min(256, histArr.length) : 0;
    const histBuf = arena.historyHashes;
    for (let i = 0; i < histLen; i++) histBuf[i] = (Number(histArr[i]) | 0);

    // Clear TT keys for clean deterministic search (16 KB Int32Array fill = <0.01 ms)
    ttKey.fill(0);

    const initNoProgress = Math.max(0, Number(config.noProgressPlies) | 0);
    const noProgressLimit = Math.max(0, Number(config.noProgressLimit) | 0);
    const zobCastle = _zobCastleKeys;
    const zobEp = _zobEpKeys;

    let nodes = 0;
    let ttHits = 0;
    let aborted = false;
    let pathDrawTainted = false;

    function isRepeatHash(h, ply) {
      let count = 0;
      const pathHashes = arena.pathHashes;
      for (let i = ply - 2; i >= 0; i -= 2) {
        if (pathHashes[i] === h) return true;
      }
      for (let i = 0; i < histLen; i++) {
        if (histBuf[i] === h) {
          count++;
          if (count >= 2) return true;
        }
      }
      return false;
    }

    // =========================================================================
    // MODE A: MANDATORY JUMP-CHAIN (e.g. English Draughts)
    // =========================================================================
    if (mode === 'jump-chain') {
      const dgStep88 = arena.dgStep88;
      const dgJump88 = arena.dgJump88;
      const dgDr = arena.dgDr;
      const lockedStart = typeof config.lockedFrom === 'number' ? (config.lockedFrom | 0) : -1;
      const backRankPenalty = Number.isFinite(Number(config.backRankPenalty)) ? Number(config.backRankPenalty) : 0;
      const promoBonus = Number.isFinite(Number(config.promoBonus)) ? Number(config.promoBonus) : 0;

      function hasJumpFrom88(side, s88) {
        const v = b88[s88];
        const isK = (v === 2 || v === -2);
        const reqDr = side === 1 ? -1 : 1;
        for (let d = 0; d < 4; d++) {
          if (!isK && dgDr[d] !== reqDr) continue;
          const land = s88 + dgJump88[d];
          if ((land & 0x88) !== 0 || b88[land] !== 0) continue;
          const mv = b88[s88 + dgStep88[d]];
          if ((side === 1 && mv < 0) || (side === -1 && mv > 0)) return true;
        }
        return false;
      }

      function genDraughtsMoves(side, lockedSq, ply, onlyJumps) {
        const base = ply * _MOVES_PER_PLY;
        let jumpCount = 0;
        let stepCount = 0;
        const reqDr = side === 1 ? -1 : 1;
        const promoRow = side === 1 ? 0 : 7;

        const startSq = lockedSq >= 0 ? lockedSq : 0;
        const endSq = lockedSq >= 0 ? lockedSq + 1 : 64;

        for (let sq = startSq; sq < endSq; sq++) {
          const s88 = sq64To88[sq];
          const v = b88[s88];
          if (v === 0 || (side > 0 ? v < 0 : v > 0)) continue;
          const isK = (v === 2 || v === -2);
          for (let d = 0; d < 4; d++) {
            if (!isK && dgDr[d] !== reqDr) continue;
            const mid88 = s88 + dgStep88[d];
            if ((mid88 & 0x88) !== 0) continue;
            const mv = b88[mid88];
            if (mv === 0) {
              if (!onlyJumps && lockedSq < 0 && jumpCount === 0) {
                const to64 = sq88To64[mid88];
                const promo = (!isK && (to64 >>> 3) === promoRow) ? 2 : 0;
                moveStack[base + stepCount] = _packMove(sq, to64, -1, promo, 0);
                scoreStack[base + stepCount] = (promo ? 200 : 0) + (3 - Math.abs((to64 & 7) - 3.5));
                stepCount++;
              }
            } else if ((side === 1 && mv < 0) || (side === -1 && mv > 0)) {
              const land88 = s88 + dgJump88[d];
              if ((land88 & 0x88) === 0 && b88[land88] === 0) {
                const to64 = sq88To64[land88];
                const cap64 = sq88To64[mid88];
                const promo = (!isK && (to64 >>> 3) === promoRow) ? 2 : 0;
                moveStack[base + jumpCount] = _packMove(sq, to64, cap64, promo, 0);
                scoreStack[base + jumpCount] = 1000 + (promo ? 250 : 0) + (Math.abs(mv) === 2 ? 120 : 60);
                jumpCount++;
              }
            }
          }
        }
        return jumpCount > 0 ? jumpCount : (onlyJumps || lockedSq >= 0 ? 0 : stepCount);
      }

      function sortMoveSlice(base, count, ttBest) {
        if (ttBest !== 0) {
          for (let i = 0; i < count; i++) {
            if (moveStack[base + i] === ttBest) {
              scoreStack[base + i] += 50000;
              break;
            }
          }
        }
        for (let i = 1; i < count; i++) {
          const mv = moveStack[base + i];
          const sc = scoreStack[base + i];
          let j = i - 1;
          while (j >= 0 && scoreStack[base + j] < sc) {
            moveStack[base + j + 1] = moveStack[base + j];
            scoreStack[base + j + 1] = scoreStack[base + j];
            j--;
          }
          moveStack[base + j + 1] = mv;
          scoreStack[base + j + 1] = sc;
        }
      }

      function negamaxDraughts(depth, qLeft, alpha, beta, side, lockedSq, ply, whiteScore, hash, halfMove) {
        nodes++;
        if (nodes >= maxNodes) {
          aborted = true;
          return whiteScore * side;
        }

        if (ply > 0 && lockedSq < 0) {
          if (isRepeatHash(hash | 0, ply) || (noProgressLimit > 0 && halfMove >= noProgressLimit)) {
            pathDrawTainted = true;
            return 0;
          }
        }

        const inQuiesce = depth <= 0 && lockedSq < 0;
        const origAlpha = alpha;
        let ttBest = 0;

        if (!inQuiesce && lockedSq < 0) {
          const slot = hash & _TT_MASK;
          if (ttKey[slot] === (hash | 0)) {
            const meta = ttMeta[slot];
            const ttDepth = meta & 63;
            ttBest = ttMove[slot];
            if (ttDepth >= depth) {
              const flag = (meta >>> 6) & 3;
              const sc = ttScore[slot];
              ttHits++;
              if (flag === 1) return sc;
              if (flag === 2 && sc > alpha) alpha = sc;
              else if (flag === 3 && sc < beta) beta = sc;
              if (alpha >= beta) return sc;
            }
          }
        }

        if (inQuiesce) {
          const standPat = whiteScore * side;
          if (qLeft <= 0 || ply >= _MAX_PLY - 1) return standPat;
          if (standPat >= beta) return beta;
          if (standPat > alpha) alpha = standPat;
        }

        if (lockedSq < 0) arena.pathHashes[ply] = hash | 0;
        const count = genDraughtsMoves(side, lockedSq, ply, inQuiesce);
        if (count === 0) {
          if (inQuiesce) return alpha;
          return -9999 - depth;
        }

        const base = ply * _MOVES_PER_PLY;
        if (count > 1) sortMoveSlice(base, count, ttBest);

        let bestVal = inQuiesce ? alpha : -999999;
        let bestMove = 0;
        let nodeDrawTainted = false;

        for (let i = 0; i < count; i++) {
          const mv = moveStack[base + i];
          const from = mv & 127;
          const to = (mv >>> 7) & 127;
          const capRaw = (mv >>> 14) & 127;
          const cap = capRaw === 127 ? -1 : capRaw;
          const promo = (mv >>> 21) & 15;

          const f88 = sq64To88[from];
          const t88 = sq64To88[to];
          const prevVal = b88[f88];
          const nextVal = promo > 0 ? (side > 0 ? promo : -promo) : prevVal;
          const capVal = cap >= 0 ? b88[sq64To88[cap]] : 0;

          // O(1) incremental score & Zobrist update
          let nextWhiteScore = whiteScore;
          let nextHash = hash;
          if (prevVal > 0) nextWhiteScore -= pstPos[(prevVal & 7) * 64 + from];
          else nextWhiteScore += pstNeg[((-prevVal) & 7) * 64 + from];
          nextHash ^= zobKeys[from * _ZOB_SPAN + (prevVal + 16)];

          b88[f88] = 0;
          if (cap >= 0) {
            b88[sq64To88[cap]] = 0;
            if (capVal > 0) nextWhiteScore -= pstPos[(capVal & 7) * 64 + cap];
            else nextWhiteScore += pstNeg[((-capVal) & 7) * 64 + cap];
            nextHash ^= zobKeys[cap * _ZOB_SPAN + (capVal + 16)];
          }
          b88[t88] = nextVal;
          if (nextVal > 0) nextWhiteScore += pstPos[(nextVal & 7) * 64 + to];
          else nextWhiteScore -= pstNeg[((-nextVal) & 7) * 64 + to];
          nextHash ^= zobKeys[to * _ZOB_SPAN + (nextVal + 16)];

          const continued = cap >= 0 && promo === 0 && hasJumpFrom88(side, t88);
          const nextHalfMove = (cap >= 0 || prevVal === 1 || prevVal === -1)
            ? 0
            : (continued ? halfMove : (halfMove + 1));
          pathDrawTainted = false;
          let val;
          if (continued && ply + 1 < _MAX_PLY) {
            val = negamaxDraughts(depth, qLeft, alpha, beta, side, to, ply + 1, nextWhiteScore, nextHash, nextHalfMove);
          } else {
            nextHash ^= _zobSideKey;
            if (ply + 1 < _MAX_PLY) {
              val = -negamaxDraughts(
                inQuiesce ? 0 : depth - 1,
                inQuiesce ? qLeft - 1 : qLeft,
                -beta, -alpha, -side, -1, ply + 1, nextWhiteScore, nextHash, nextHalfMove
              );
            } else {
              val = nextWhiteScore * side;
            }
          }
          if (pathDrawTainted) nodeDrawTainted = true;

          // Unmake
          b88[f88] = prevVal;
          b88[t88] = 0;
          if (cap >= 0) b88[sq64To88[cap]] = capVal;

          if (aborted) return bestVal;
          if (val > bestVal) {
            bestVal = val;
            bestMove = mv;
          }
          if (val > alpha) alpha = val;
          if (alpha >= beta) break;
        }

        pathDrawTainted = nodeDrawTainted;
        if (!inQuiesce && lockedSq < 0 && !aborted && !nodeDrawTainted) {
          const slot = hash & _TT_MASK;
          const flag = bestVal <= origAlpha ? 3 : (bestVal >= beta ? 2 : 1);
          ttKey[slot] = hash | 0;
          ttScore[slot] = Math.round(bestVal);
          ttMeta[slot] = (depth & 63) | (flag << 6);
          ttMove[slot] = bestMove;
        }
        return bestVal;
      }

      const rootCount = genDraughtsMoves(rootSide, lockedStart, 0, false);
      if (rootCount === 0) return res;
      if (rootCount === 1) {
        res.move = _unpackMoveToObj(moveStack[0]);
        res.score = initWhiteScore * rootSide;
        res.depth = 1;
        res.nodes = 1;
        return res;
      }

      arena.pathHashes[0] = initHash | 0;
      let bestRootMove = moveStack[0];
      let bestRootScore = -999999;
      let completedDepth = 0;
      for (let i = 0; i < rootCount; i++) {
        rootMoves[i] = moveStack[i];
        completedScores[i] = 0;
      }

      for (let d = 1; d <= maxDepth; d++) {
        aborted = false;
        let iterBestMove = rootMoves[0];
        let iterBestScore = -999999;
        let alpha = -999999;

        for (let i = 0; i < rootCount; i++) {
          const mv = rootMoves[i];
          const from = mv & 127;
          const to = (mv >>> 7) & 127;
          const capRaw = (mv >>> 14) & 127;
          const cap = capRaw === 127 ? -1 : capRaw;
          const promo = (mv >>> 21) & 15;
          const f88 = sq64To88[from];
          const t88 = sq64To88[to];
          const prevVal = b88[f88];
          const nextVal = promo > 0 ? (rootSide > 0 ? promo : -promo) : prevVal;
          const capVal = cap >= 0 ? b88[sq64To88[cap]] : 0;

          let nextWhiteScore = initWhiteScore;
          let nextHash = initHash;
          if (prevVal > 0) nextWhiteScore -= pstPos[(prevVal & 7) * 64 + from];
          else nextWhiteScore += pstNeg[((-prevVal) & 7) * 64 + from];
          nextHash ^= zobKeys[from * _ZOB_SPAN + (prevVal + 16)];
          b88[f88] = 0;
          if (cap >= 0) {
            b88[sq64To88[cap]] = 0;
            if (capVal > 0) nextWhiteScore -= pstPos[(capVal & 7) * 64 + cap];
            else nextWhiteScore += pstNeg[((-capVal) & 7) * 64 + cap];
            nextHash ^= zobKeys[cap * _ZOB_SPAN + (capVal + 16)];
          }
          b88[t88] = nextVal;
          if (nextVal > 0) nextWhiteScore += pstPos[(nextVal & 7) * 64 + to];
          else nextWhiteScore -= pstNeg[((-nextVal) & 7) * 64 + to];
          nextHash ^= zobKeys[to * _ZOB_SPAN + (nextVal + 16)];

          const continued = cap >= 0 && promo === 0 && hasJumpFrom88(rootSide, t88);
          const nextHalfMove = (cap >= 0 || prevVal === 1 || prevVal === -1)
            ? 0
            : (continued ? initNoProgress : (initNoProgress + 1));
          const jitterPad = jitter > 0 ? (jitter + Math.abs(backRankPenalty) + Math.abs(promoBonus) + 1) : 0;
          const searchAlpha = jitter > 0 ? Math.max(-999999, alpha - jitterPad) : alpha;
          pathDrawTainted = false;
          let rawVal;
          if (continued) {
            rawVal = negamaxDraughts(d, qMaxDepth, searchAlpha, 999999, rootSide, to, 1, nextWhiteScore, nextHash, nextHalfMove);
          } else {
            rawVal = -negamaxDraughts(d - 1, qMaxDepth, -999999, -searchAlpha, -rootSide, -1, 1, nextWhiteScore, nextHash ^ _zobSideKey, nextHalfMove);
          }
          let val = rawVal;

          if (backRankPenalty !== 0) {
            const fromRow = from >>> 3;
            if ((rootSide === -1 && fromRow === 0) || (rootSide === 1 && fromRow === 7)) val -= backRankPenalty;
          }
          if (promo > 0 && promoBonus !== 0) val += promoBonus;

          b88[f88] = prevVal;
          b88[t88] = 0;
          if (cap >= 0) b88[sq64To88[cap]] = capVal;

          if (aborted) break;
          const failedLow = i > 0 && rawVal <= searchAlpha;
          rootScores[i] = failedLow ? -999999 : val;
          if (!failedLow && val > iterBestScore) {
            iterBestScore = val;
            iterBestMove = mv;
          }
          if (!failedLow && val > alpha) alpha = val;
        }

        if (!aborted) {
          completedDepth = d;
          bestRootMove = iterBestMove;
          bestRootScore = iterBestScore;
          for (let i = 1; i < rootCount; i++) {
            const mv = rootMoves[i];
            const sc = rootScores[i];
            let j = i - 1;
            while (j >= 0 && rootScores[j] < sc) {
              rootMoves[j + 1] = rootMoves[j];
              rootScores[j + 1] = rootScores[j];
              j--;
            }
            rootMoves[j + 1] = mv;
            rootScores[j + 1] = sc;
          }
          for (let i = 0; i < rootCount; i++) completedScores[i] = rootScores[i];
        } else {
          break;
        }
      }

      if (jitter > 0 && completedDepth > 0) {
        let noisyBest = -9999999;
        const minEligible = bestRootScore - jitter;
        for (let i = 0; i < rootCount; i++) {
          const baseScore = completedScores[i];
          if (baseScore <= -900000 || baseScore < minEligible) continue;
          const sc = baseScore + Math.random() * jitter;
          if (sc > noisyBest) {
            noisyBest = sc;
            bestRootMove = rootMoves[i];
            bestRootScore = baseScore;
          }
        }
      }

      res.move = _unpackMoveToObj(bestRootMove);
      res.score = bestRootScore;
      res.depth = completedDepth;
      res.nodes = nodes;
      res.ttHits = ttHits;
      return res;
    }

    // =========================================================================
    // MODE B: STANDARD SIGNED-PIECE 0x88 ENGINE (e.g. Chess & variants)
    // =========================================================================
    const rules = Array.isArray(config.rules) ? config.rules : null;
    if (!rules) return res;

    const dirOffsets = arena.dirOffsets;
    const dirCount = arena.dirCount;
    const dirMaxDist = arena.dirMaxDist;
    const pieceMode = arena.pieceMode;
    const fwdPosDr = arena.fwdPosDr;
    const fwdNegDr = arena.fwdNegDr;
    const fwdPosStart = arena.fwdPosStart;
    const fwdNegStart = arena.fwdNegStart;
    const fwdPosPromo = arena.fwdPosPromo;
    const fwdNegPromo = arena.fwdNegPromo;
    const fwdPromoVal = arena.fwdPromoVal;

    pieceMode.fill(0);
    dirCount.fill(0);
    for (let pt = 1; pt < 8 && pt < rules.length; pt++) {
      const r = rules[pt];
      if (!r) continue;
      if (r.mode === 'forward') {
        pieceMode[pt] = 1;
        fwdPosDr[pt] = Number(r.posDr) | 0;
        fwdNegDr[pt] = Number(r.negDr) | 0;
        fwdPosStart[pt] = Number(r.posStartRow) | 0;
        fwdNegStart[pt] = Number(r.negStartRow) | 0;
        fwdPosPromo[pt] = Number(r.posPromoRow) | 0;
        fwdNegPromo[pt] = Number(r.negPromoRow) | 0;
        fwdPromoVal[pt] = Number(r.promoVal) | 0;
      } else if (Array.isArray(r.dirs)) {
        pieceMode[pt] = 2;
        const dc = Math.min(16, r.dirs.length);
        dirCount[pt] = dc;
        dirMaxDist[pt] = r.maxDist > 0 ? (Number(r.maxDist) | 0) : 7;
        const base = pt * 16;
        for (let d = 0; d < dc; d++) {
          const dr = Number(r.dirs[d][0]) | 0;
          const dcol = Number(r.dirs[d][1]) | 0;
          dirOffsets[base + d] = (dr << 4) + dcol; // 0x88 step offset!
        }
      }
    }

    const kingVal = Number(config.kingVal) | 0;
    const atkByW = Array.isArray(config.attackSpecsPos) ? config.attackSpecsPos : null;
    const atkByB = Array.isArray(config.attackSpecsNeg) ? config.attackSpecsNeg : null;
    const initCastleMask = Number(config.castlingMask) | 0;
    const initEpSq = typeof config.epSq === 'number' ? (config.epSq | 0) : -1;

    function compileAtkSpecs(specs, outOffsets, outCounts, outMasks, outMaxD) {
      if (!specs) return 0;
      const n = Math.min(8, specs.length);
      for (let i = 0; i < n; i++) {
        const sp = specs[i];
        const dirs = sp[0];
        const dc = Math.min(16, dirs.length);
        outCounts[i] = dc;
        outMasks[i] = Number(sp[1]) | 0;
        outMaxD[i] = Number(sp[2]) | 0;
        const base = i * 16;
        for (let d = 0; d < dc; d++) {
          outOffsets[base + d] = ((Number(dirs[d][0]) | 0) << 4) + (Number(dirs[d][1]) | 0);
        }
      }
      return n;
    }

    const atkOffW = arena.atkOffW;
    const atkCntW = arena.atkCntW;
    const atkMskW = arena.atkMskW;
    const atkDstW = arena.atkDstW;
    const atkNumW = compileAtkSpecs(atkByW, atkOffW, atkCntW, atkMskW, atkDstW);

    const atkOffB = arena.atkOffB;
    const atkCntB = arena.atkCntB;
    const atkMskB = arena.atkMskB;
    const atkDstB = arena.atkDstB;
    const atkNumB = compileAtkSpecs(atkByB, atkOffB, atkCntB, atkMskB, atkDstB);

    function isSqAttacked88(target88, bySide) {
      const n = bySide > 0 ? atkNumW : atkNumB;
      if (n <= 0) return false;
      const offs = bySide > 0 ? atkOffW : atkOffB;
      const cnts = bySide > 0 ? atkCntW : atkCntB;
      const msks = bySide > 0 ? atkMskW : atkMskB;
      const dsts = bySide > 0 ? atkDstW : atkDstB;
      for (let i = 0; i < n; i++) {
        const dc = cnts[i];
        const mask = msks[i];
        const maxD = dsts[i];
        const base = i * 16;
        for (let d = 0; d < dc; d++) {
          const delta = offs[base + d];
          let cur = target88 + delta;
          let step = 0;
          while (step < maxD && (cur & 0x88) === 0) {
            const v = b88[cur];
            if (v !== 0) {
              if ((bySide > 0 ? v > 0 : v < 0)) {
                const av = v > 0 ? v : -v;
                if ((mask & (1 << av)) !== 0) return true;
              }
              break;
            }
            cur += delta;
            step++;
          }
        }
      }
      return false;
    }

    let wKing88 = -1;
    let bKing88 = -1;
    if (kingVal > 0) {
      for (let sq = 0; sq < 64; sq++) {
        const s88 = sq64To88[sq];
        if (b88[s88] === kingVal) wKing88 = s88;
        else if (b88[s88] === -kingVal) bKing88 = s88;
      }
    }

    function genPseudo88(side, epSq, castleMask, ply, onlyCaptures) {
      const base = ply * _MOVES_PER_PLY;
      let count = 0;
      const ep88 = epSq >= 0 ? sq64To88[epSq] : -1;

      for (let sq = 0; sq < 64; sq++) {
        const s88 = sq64To88[sq];
        const v = b88[s88];
        if (v === 0 || (side > 0 ? v < 0 : v > 0)) continue;
        const pt = v > 0 ? v : -v;
        const pm = pieceMode[pt];

        if (pm === 1) {
          const dr = side > 0 ? fwdPosDr[pt] : fwdNegDr[pt];
          const dr88 = dr << 4;
          const startRow = side > 0 ? fwdPosStart[pt] : fwdNegStart[pt];
          const promoRow = side > 0 ? fwdPosPromo[pt] : fwdNegPromo[pt];
          const promoV = fwdPromoVal[pt];
          const row = sq >>> 3;

          if (!onlyCaptures) {
            const to88 = s88 + dr88;
            if ((to88 & 0x88) === 0 && b88[to88] === 0) {
              const to64 = sq88To64[to88];
              const isPromo = (promoV > 0 && (to64 >>> 3) === promoRow) ? promoV : 0;
              moveStack[base + count] = _packMove(sq, to64, -1, isPromo, 0);
              scoreStack[base + count] = isPromo ? 9000 : 10;
              count++;
              if (row === startRow) {
                const to2 = to88 + dr88;
                if ((to2 & 0x88) === 0 && b88[to2] === 0) {
                  moveStack[base + count] = _packMove(sq, sq88To64[to2], -1, 0, 6);
                  scoreStack[base + count] = 15;
                  count++;
                }
              }
            }
          }

          for (let dci = 0; dci < 2; dci++) {
            const c88 = s88 + dr88 + (dci === 0 ? -1 : 1);
            if ((c88 & 0x88) !== 0) continue;
            const tv = b88[c88];
            if (tv !== 0 && (side > 0 ? tv < 0 : tv > 0)) {
              const to64 = sq88To64[c88];
              const isPromo = (promoV > 0 && (to64 >>> 3) === promoRow) ? promoV : 0;
              const vic = tv > 0 ? tv : -tv;
              moveStack[base + count] = _packMove(sq, to64, to64, isPromo, 0);
              scoreStack[base + count] = 10000 + vic * 100 - pt + (isPromo ? 8000 : 0);
              count++;
            } else if (ep88 >= 0 && c88 === ep88) {
              const epCap88 = s88 + (dci === 0 ? -1 : 1);
              const ev = b88[epCap88];
              if (ev !== 0 && (side > 0 ? ev < 0 : ev > 0)) {
                moveStack[base + count] = _packMove(sq, sq88To64[c88], sq88To64[epCap88], 0, 5);
                scoreStack[base + count] = 10099;
                count++;
              }
            }
          }
        } else if (pm === 2) {
          const dc = dirCount[pt];
          const maxD = dirMaxDist[pt];
          const dBase = pt * 16;
          for (let d = 0; d < dc; d++) {
            const delta = dirOffsets[dBase + d];
            let cur = s88 + delta;
            let step = 0;
            while (step < maxD && (cur & 0x88) === 0) {
              const tv = b88[cur];
              if (tv === 0) {
                if (!onlyCaptures) {
                  moveStack[base + count] = _packMove(sq, sq88To64[cur], -1, 0, 0);
                  scoreStack[base + count] = 0;
                  count++;
                }
              } else {
                if (side > 0 ? tv < 0 : tv > 0) {
                  const to64 = sq88To64[cur];
                  const vic = tv > 0 ? tv : -tv;
                  moveStack[base + count] = _packMove(sq, to64, to64, 0, 0);
                  scoreStack[base + count] = 10000 + vic * 100 - pt;
                  count++;
                }
                break;
              }
              cur += delta;
              step++;
            }
          }
        }
      }

      if (!onlyCaptures && kingVal === 6 && castleMask !== 0) {
        if (side === 1 && (castleMask & 3) !== 0 && b88[sq64To88[60]] === 6 && !isSqAttacked88(sq64To88[60], -1)) {
          if ((castleMask & 1) !== 0 && b88[sq64To88[61]] === 0 && b88[sq64To88[62]] === 0 && b88[sq64To88[63]] === 4 &&
              !isSqAttacked88(sq64To88[61], -1) && !isSqAttacked88(sq64To88[62], -1)) {
            moveStack[base + count] = _packMove(60, 62, -1, 0, 1);
            scoreStack[base + count] = 500;
            count++;
          }
          if ((castleMask & 2) !== 0 && b88[sq64To88[59]] === 0 && b88[sq64To88[58]] === 0 && b88[sq64To88[57]] === 0 && b88[sq64To88[56]] === 4 &&
              !isSqAttacked88(sq64To88[59], -1) && !isSqAttacked88(sq64To88[58], -1)) {
            moveStack[base + count] = _packMove(60, 58, -1, 0, 2);
            scoreStack[base + count] = 480;
            count++;
          }
        } else if (side === -1 && (castleMask & 12) !== 0 && b88[sq64To88[4]] === -6 && !isSqAttacked88(sq64To88[4], 1)) {
          if ((castleMask & 4) !== 0 && b88[sq64To88[5]] === 0 && b88[sq64To88[6]] === 0 && b88[sq64To88[7]] === -4 &&
              !isSqAttacked88(sq64To88[5], 1) && !isSqAttacked88(sq64To88[6], 1)) {
            moveStack[base + count] = _packMove(4, 6, -1, 0, 3);
            scoreStack[base + count] = 500;
            count++;
          }
          if ((castleMask & 8) !== 0 && b88[sq64To88[3]] === 0 && b88[sq64To88[2]] === 0 && b88[sq64To88[1]] === 0 && b88[sq64To88[0]] === -4 &&
              !isSqAttacked88(sq64To88[3], 1) && !isSqAttacked88(sq64To88[2], 1)) {
            moveStack[base + count] = _packMove(4, 2, -1, 0, 4);
            scoreStack[base + count] = 480;
            count++;
          }
        }
      }

      return count;
    }

    function orderStdMoves(base, count, ttBest) {
      if (ttBest !== 0) {
        for (let i = 0; i < count; i++) {
          if (moveStack[base + i] === ttBest) {
            scoreStack[base + i] += 100000;
            break;
          }
        }
      }
      for (let i = 1; i < count; i++) {
        const mv = moveStack[base + i];
        const sc = scoreStack[base + i];
        let j = i - 1;
        while (j >= 0 && scoreStack[base + j] < sc) {
          moveStack[base + j + 1] = moveStack[base + j];
          scoreStack[base + j + 1] = scoreStack[base + j];
          j--;
        }
        moveStack[base + j + 1] = mv;
        scoreStack[base + j + 1] = sc;
      }
    }

    let _stdNextScore = 0;
    let _stdNextHash = 0;
    let _stdNextCastle = 0;
    let _stdNextEp = -1;
    let _stdNextHalfMove = 0;

    function mixStdTtHash(boardHash, castleMask, epSq) {
      let h = boardHash ^ zobCastle[castleMask & 15];
      if (epSq >= 0 && epSq < 64) h ^= zobEp[epSq];
      return h | 0;
    }

    function makeStdMove(mv, side, castleMask, ply, whiteScore, hash, halfMove) {
      const from = mv & 127;
      const to = (mv >>> 7) & 127;
      const capRaw = (mv >>> 14) & 127;
      const cap = capRaw === 127 ? -1 : capRaw;
      const promo = (mv >>> 21) & 15;
      const flags = (mv >>> 25) & 15;

      const f88 = sq64To88[from];
      const t88 = sq64To88[to];
      const movedVal = b88[f88];
      const capVal = cap >= 0 ? b88[sq64To88[cap]] : 0;
      const nextVal = promo > 0 ? (side > 0 ? promo : -promo) : movedVal;

      const uBase = ply * _UNDO_STRIDE;
      undoStack[uBase] = movedVal;
      undoStack[uBase + 1] = capVal;
      undoStack[uBase + 2] = castleMask;
      undoStack[uBase + 3] = wKing88;
      undoStack[uBase + 4] = bKing88;
      undoStack[uBase + 5] = -1;
      undoStack[uBase + 6] = -1;
      undoStack[uBase + 7] = 0;

      let nextScore = whiteScore;
      let nextHash = hash;

      if (movedVal > 0) nextScore -= pstPos[(movedVal & 7) * 64 + from];
      else nextScore += pstNeg[((-movedVal) & 7) * 64 + from];
      nextHash ^= zobKeys[from * _ZOB_SPAN + (movedVal + 16)];
      b88[f88] = 0;

      if (cap >= 0 && capVal !== 0) {
        b88[sq64To88[cap]] = 0;
        if (capVal > 0) nextScore -= pstPos[(capVal & 7) * 64 + cap];
        else nextScore += pstNeg[((-capVal) & 7) * 64 + cap];
        nextHash ^= zobKeys[cap * _ZOB_SPAN + (capVal + 16)];
      }

      b88[t88] = nextVal;
      if (nextVal > 0) nextScore += pstPos[(nextVal & 7) * 64 + to];
      else nextScore -= pstNeg[((-nextVal) & 7) * 64 + to];
      nextHash ^= zobKeys[to * _ZOB_SPAN + (nextVal + 16)];

      let nextCastle = castleMask;
      if (movedVal === kingVal) {
        wKing88 = t88;
        nextCastle &= ~3;
      } else if (movedVal === -kingVal) {
        bKing88 = t88;
        nextCastle &= ~12;
      }

      if (flags >= 1 && flags <= 4) {
        let rf = -1, rt = -1;
        if (flags === 1) { rf = 63; rt = 61; }
        else if (flags === 2) { rf = 56; rt = 59; }
        else if (flags === 3) { rf = 7; rt = 5; }
        else if (flags === 4) { rf = 0; rt = 3; }
        const rVal = b88[sq64To88[rf]];
        undoStack[uBase + 5] = rf;
        undoStack[uBase + 6] = rt;
        undoStack[uBase + 7] = rVal;
        b88[sq64To88[rf]] = 0;
        b88[sq64To88[rt]] = rVal;
        if (rVal > 0) {
          nextScore -= pstPos[(rVal & 7) * 64 + rf];
          nextScore += pstPos[(rVal & 7) * 64 + rt];
        } else if (rVal < 0) {
          nextScore += pstNeg[((-rVal) & 7) * 64 + rf];
          nextScore -= pstNeg[((-rVal) & 7) * 64 + rt];
        }
        nextHash ^= zobKeys[rf * _ZOB_SPAN + (rVal + 16)];
        nextHash ^= zobKeys[rt * _ZOB_SPAN + (rVal + 16)];
      }

      if (from === 63 || to === 63) nextCastle &= ~1;
      if (from === 56 || to === 56) nextCastle &= ~2;
      if (from === 7 || to === 7) nextCastle &= ~4;
      if (from === 0 || to === 0) nextCastle &= ~8;

      const nextEp = flags === 6 ? ((from + to) >>> 1) : -1;
      undoStack[uBase + 8] = nextCastle;
      undoStack[uBase + 9] = nextEp;

      _stdNextScore = nextScore;
      _stdNextHash = (nextHash ^ _zobSideKey) | 0;
      _stdNextCastle = nextCastle;
      _stdNextEp = nextEp;
      _stdNextHalfMove = (cap >= 0 || movedVal === 1 || movedVal === -1) ? 0 : (halfMove + 1);

      if (kingVal > 0) {
        const myK = side > 0 ? wKing88 : bKing88;
        if (myK >= 0 && isSqAttacked88(myK, -side)) return false;
      }
      return true;
    }

    function unmakeStdMove(mv, ply) {
      const from = mv & 127;
      const to = (mv >>> 7) & 127;
      const capRaw = (mv >>> 14) & 127;
      const cap = capRaw === 127 ? -1 : capRaw;
      const uBase = ply * _UNDO_STRIDE;
      const movedVal = undoStack[uBase];
      const capVal = undoStack[uBase + 1];
      wKing88 = undoStack[uBase + 3];
      bKing88 = undoStack[uBase + 4];
      const rf = undoStack[uBase + 5];
      if (rf >= 0) {
        const rt = undoStack[uBase + 6];
        b88[sq64To88[rf]] = undoStack[uBase + 7];
        b88[sq64To88[rt]] = 0;
      }
      b88[sq64To88[to]] = 0;
      if (cap >= 0) b88[sq64To88[cap]] = capVal;
      b88[sq64To88[from]] = movedVal;
    }

    function quiesceStd(qLeft, alpha, beta, side, epSq, castleMask, ply, whiteScore, hash, halfMove) {
      nodes++;
      if (nodes >= maxNodes) {
        aborted = true;
        return whiteScore * side;
      }
      const myK = kingVal > 0 ? (side > 0 ? wKing88 : bKing88) : -1;
      const inCheck = myK >= 0 && isSqAttacked88(myK, -side);

      if (!inCheck) {
        if (noProgressLimit > 0 && halfMove >= noProgressLimit) {
          pathDrawTainted = true;
          return 0;
        }
        const standPat = whiteScore * side;
        if (qLeft <= 0 || ply >= _MAX_PLY - 1) return standPat;
        if (standPat >= beta) return beta;
        if (standPat > alpha) alpha = standPat;
      } else if (ply >= _MAX_PLY - 1 || qLeft <= -2) {
        return whiteScore * side;
      }

      const count = genPseudo88(side, epSq, castleMask, ply, !inCheck);
      if (count === 0) return inCheck ? (-90000 + ply * 100) : alpha;
      const base = ply * _MOVES_PER_PLY;
      if (count > 1) orderStdMoves(base, count, 0);

      let legalCount = 0;
      let bestVal = inCheck ? -999999 : alpha;
      let qDrawTainted = false;

      for (let i = 0; i < count; i++) {
        const mv = moveStack[base + i];
        const legal = makeStdMove(mv, side, castleMask, ply, whiteScore, hash, halfMove);
        if (!legal) {
          unmakeStdMove(mv, ply);
          continue;
        }
        legalCount++;
        const nSc = _stdNextScore;
        const nH = _stdNextHash;
        const nC = _stdNextCastle;
        const nEp = _stdNextEp;
        const nHm = _stdNextHalfMove;
        pathDrawTainted = false;
        const val = -quiesceStd(qLeft - 1, -beta, -alpha, -side, nEp, nC, ply + 1, nSc, nH, nHm);
        if (pathDrawTainted) qDrawTainted = true;
        unmakeStdMove(mv, ply);

        if (aborted) return bestVal > -999999 ? bestVal : (whiteScore * side);
        if (val > bestVal) bestVal = val;
        if (val >= beta) {
          pathDrawTainted = qDrawTainted;
          return beta;
        }
        if (val > alpha) alpha = val;
      }
      if (inCheck && legalCount === 0) {
        return -90000 + ply * 100;
      }
      pathDrawTainted = qDrawTainted;
      return bestVal;
    }

    function negamaxStd(depth, alpha, beta, side, epSq, castleMask, ply, whiteScore, hash, halfMove) {
      nodes++;
      if (nodes >= maxNodes) {
        aborted = true;
        return whiteScore * side;
      }

      if (ply > 0 && isRepeatHash(hash | 0, ply)) {
        pathDrawTainted = true;
        return 0;
      }
      if (ply > 0 && noProgressLimit > 0 && halfMove >= noProgressLimit) {
        const myK = kingVal > 0 ? (side > 0 ? wKing88 : bKing88) : -1;
        if (myK < 0 || !isSqAttacked88(myK, -side)) {
          pathDrawTainted = true;
          return 0;
        }
      }

      if (depth <= 0 || ply >= _MAX_PLY - 1) {
        return qMaxDepth > 0
          ? quiesceStd(qMaxDepth, alpha, beta, side, epSq, castleMask, ply, whiteScore, hash, halfMove)
          : (whiteScore * side);
      }

      const origAlpha = alpha;
      const ttHash = mixStdTtHash(hash, castleMask, epSq);
      const slot = ttHash & _TT_MASK;
      let ttBest = 0;
      if (ttKey[slot] === ttHash) {
        const meta = ttMeta[slot];
        ttBest = ttMove[slot];
        if ((meta & 63) >= depth) {
          const flag = (meta >>> 6) & 3;
          let sc = ttScore[slot];
          if (sc > 85000) sc -= ply * 100;
          else if (sc < -85000) sc += ply * 100;
          ttHits++;
          if (flag === 1) return sc;
          if (flag === 2 && sc > alpha) alpha = sc;
          else if (flag === 3 && sc < beta) beta = sc;
          if (alpha >= beta) return sc;
        }
      }

      arena.pathHashes[ply] = hash | 0;
      const count = genPseudo88(side, epSq, castleMask, ply, false);
      const base = ply * _MOVES_PER_PLY;
      if (count > 1) orderStdMoves(base, count, ttBest);

      let bestVal = -999999;
      let bestMove = 0;
      let legalCount = 0;
      let nodeDrawTainted = false;

      for (let i = 0; i < count; i++) {
        const mv = moveStack[base + i];
        const legal = makeStdMove(mv, side, castleMask, ply, whiteScore, hash, halfMove);
        if (!legal) {
          unmakeStdMove(mv, ply);
          continue;
        }
        legalCount++;
        const nSc = _stdNextScore;
        const nH = _stdNextHash;
        const nC = _stdNextCastle;
        const nEp = _stdNextEp;
        const nHm = _stdNextHalfMove;
        pathDrawTainted = false;
        const val = -negamaxStd(depth - 1, -beta, -alpha, -side, nEp, nC, ply + 1, nSc, nH, nHm);
        if (pathDrawTainted) nodeDrawTainted = true;
        unmakeStdMove(mv, ply);

        if (aborted) return bestVal > -999999 ? bestVal : (whiteScore * side);
        if (val > bestVal) {
          bestVal = val;
          bestMove = mv;
        }
        if (val > alpha) alpha = val;
        if (alpha >= beta) break;
      }

      if (legalCount === 0) {
        if (kingVal > 0) {
          const myK = side > 0 ? wKing88 : bKing88;
          if (myK >= 0 && isSqAttacked88(myK, -side)) {
            return -90000 + ply * 100;
          }
        }
        return 0;
      }

      if (ply > 0 && noProgressLimit > 0 && halfMove >= noProgressLimit) {
        pathDrawTainted = true;
        return 0;
      }

      pathDrawTainted = nodeDrawTainted;
      if (!aborted && !nodeDrawTainted) {
        const flag = bestVal <= origAlpha ? 3 : (bestVal >= beta ? 2 : 1);
        let storeScore = Math.round(bestVal);
        if (storeScore > 85000) storeScore += ply * 100;
        else if (storeScore < -85000) storeScore -= ply * 100;
        ttKey[slot] = ttHash;
        ttScore[slot] = storeScore;
        ttMeta[slot] = (depth & 63) | (flag << 6);
        ttMove[slot] = bestMove;
      }
      return bestVal;
    }

    // Generate & filter root legal moves directly into pre-allocated rootMoves buffer
    const pseudoRootCount = genPseudo88(rootSide, initEpSq, initCastleMask, 0, false);
    if (pseudoRootCount > 1) orderStdMoves(0, pseudoRootCount, 0);
    let rootCount = 0;
    for (let i = 0; i < pseudoRootCount; i++) {
      const mv = moveStack[i];
      const ok = makeStdMove(mv, rootSide, initCastleMask, 0, initWhiteScore, initHash, initNoProgress);
      unmakeStdMove(mv, 0);
      if (ok) {
        rootMoves[rootCount] = mv;
        completedScores[rootCount] = 0;
        rootCount++;
      }
    }

    if (rootCount === 0) return res;
    if (rootCount === 1) {
      res.move = _unpackMoveToObj(rootMoves[0]);
      res.score = initWhiteScore * rootSide;
      res.depth = 1;
      res.nodes = 1;
      return res;
    }

    arena.pathHashes[0] = initHash | 0;
    let bestRootMove = rootMoves[0];
    let bestRootScore = -999999;
    let completedDepth = 0;

    for (let d = 1; d <= maxDepth; d++) {
      aborted = false;
      let iterBestMove = rootMoves[0];
      let iterBestScore = -999999;
      let alpha = -999999;

      for (let i = 0; i < rootCount; i++) {
        const mv = rootMoves[i];
        makeStdMove(mv, rootSide, initCastleMask, 0, initWhiteScore, initHash, initNoProgress);
        const nSc = _stdNextScore;
        const nH = _stdNextHash;
        const nC = _stdNextCastle;
        const nEp = _stdNextEp;
        const nHm = _stdNextHalfMove;
        const searchAlpha = jitter > 0 ? Math.max(-999999, alpha - jitter - 1) : alpha;
        pathDrawTainted = false;
        const val = -negamaxStd(d - 1, -999999, -searchAlpha, -rootSide, nEp, nC, 1, nSc, nH, nHm);
        unmakeStdMove(mv, 0);

        if (aborted) break;
        const failedLow = i > 0 && val <= searchAlpha;
        rootScores[i] = failedLow ? -999999 : val;
        if (!failedLow && val > iterBestScore) {
          iterBestScore = val;
          iterBestMove = mv;
        }
        if (!failedLow && val > alpha) alpha = val;
      }

      if (!aborted) {
        completedDepth = d;
        bestRootMove = iterBestMove;
        bestRootScore = iterBestScore;
        for (let i = 1; i < rootCount; i++) {
          const mv = rootMoves[i];
          const sc = rootScores[i];
          let j = i - 1;
          while (j >= 0 && rootScores[j] < sc) {
            rootMoves[j + 1] = rootMoves[j];
            rootScores[j + 1] = rootScores[j];
            j--;
          }
          rootMoves[j + 1] = mv;
          rootScores[j + 1] = sc;
        }
        for (let i = 0; i < rootCount; i++) completedScores[i] = rootScores[i];
        if (bestRootScore >= 85000) break;
      } else {
        break;
      }
    }

    if (jitter > 0 && completedDepth > 0) {
      let noisyBest = -9999999;
      const minEligible = bestRootScore - jitter;
      for (let i = 0; i < rootCount; i++) {
        const baseScore = completedScores[i];
        if (baseScore <= -900000 || baseScore < minEligible) continue;
        const sc = baseScore + Math.random() * jitter;
        if (sc > noisyBest) {
          noisyBest = sc;
          bestRootMove = rootMoves[i];
          bestRootScore = baseScore;
        }
      }
    }

    res.move = _unpackMoveToObj(bestRootMove);
    res.score = bestRootScore;
    res.depth = completedDepth;
    res.nodes = nodes;
    res.ttHits = ttHits;
    return res;
  }


  const ASTMathsGrid = Object.freeze({
    gridFindFirst,
    gridCollectSide,
    gridCountSigned,
    gridEvalSigned,
    gridRayHits,
    gridRayHitsMulti,
    gridSlideTargets,
    gridSortByScoreDesc,
    gridCollectMoves,
    gridFilterSafeMoves,
    gridEvalMoves,
    gridHashPosition,
    gridSearchBestMove
  });

  global.ASTMathsGrid = ASTMathsGrid;
  if (typeof window !== 'undefined') window.ASTMathsGrid = ASTMathsGrid;
  if (typeof module !== 'undefined' && module.exports) module.exports = ASTMathsGrid;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
