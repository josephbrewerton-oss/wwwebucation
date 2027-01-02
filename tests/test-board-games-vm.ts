import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const CARTRIDGES_DIR = path.join(ROOT, 'static', 'cartridges');
const PROMPT_SPECS_PATH = path.join(ROOT, 'static', 'player', 'prompt-specs.json');
const BSL_COMPONENT_PATH = path.join(ROOT, 'src', 'surfaces', 'bsl', 'components', 'NativeBslInterpreter.ts');

// Headless safety ceiling: strictly below ASTScriptVM HARD_MAX_STEPS (50,000)
const STEP_CEILING = 45000;
const PURE_SEXPR_MIN_COUNT = 90;
const PROMPT_SPECS_MAX_AVG_TOKENS = 120;

interface ScriptEntry {
  id: string;
  code: string;
  maxSteps: number;
}

interface ParsedCartridge {
  vars: Record<string, any>;
  scripts: ScriptEntry[];
}

interface MockEngine {
  vars: Record<string, any>;
  progress: number;
  applyBindings: () => void;
  playTone: (tone: string) => void;
  scriptVm?: any;
}

// Deterministic fixture seeds (Mulberry32) so CI never flakes on tie-breakers or RNG rolls
const CHESS_SEED = 0x51a7c0de;
const DRAUGHTS_SEED = 0x2d4a891b;
const BACKGAMMON_SEED = 0x9b6e12f3;

function createSeededMath(initialSeed = 0x12345678) {
  let state = initialSeed >>> 0;
  const nextRandom = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const seededMath: Record<string, any> = {};
  for (const k of Object.getOwnPropertyNames(Math)) {
    seededMath[k] = (Math as any)[k];
  }
  seededMath.random = nextRandom;
  return {
    seededMath,
    resetRng: (seed: number) => {
      state = seed >>> 0;
    },
  };
}

function loadVmRuntime() {
  const { seededMath, resetRng } = createSeededMath(CHESS_SEED);
  const sandbox: Record<string, any> = {
    console,
    Math: seededMath,
    Date,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    RegExp,
    Error,
    TypeError,
    RangeError,
    SyntaxError,
    Set,
    Map,
    Uint8Array,
    Int32Array,
    Float64Array,
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;
  sandbox.self = sandbox;

  const ctx = vm.createContext(sandbox);
  for (const mf of ['ast-maths-batch.js', 'ast-maths-grid.js', 'ast-maths-engine.js', 'ast-script-vm.js']) {
    const code = fs.readFileSync(path.join(ROOT, 'static', 'player', mf), 'utf8');
    vm.runInContext(code, ctx, { filename: mf });
  }

  assert.ok(sandbox.ASTMathsEngine, 'ASTMathsEngine must attach to global scope');
  assert.ok(sandbox.ASTScriptVM, 'ASTScriptVM must attach to global scope');
  return {
    ASTMathsEngine: sandbox.ASTMathsEngine,
    ASTScriptVM: sandbox.ASTScriptVM,
    resetRng,
  };
}

/**
 * Lightweight S-expression extractor for `:state` initial vars and `(:script ...)` blocks.
 */
function parseCartridgeScriptsAndVars(astSource: string): ParsedCartridge {
  const vars: Record<string, any> = {};
  const scripts: ScriptEntry[] = [];

  // Parse (:state (:var "name" value) ...)
  const varRegex = /\(:var\s+"([^"]+)"\s+("(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?|true|false)\)/g;
  let m: RegExpExecArray | null;
  while ((m = varRegex.exec(astSource)) !== null) {
    const key = m[1];
    const raw = m[2];
    if (raw.startsWith('"')) {
      vars[key] = JSON.parse(raw);
    } else if (raw === 'true' || raw === 'false') {
      vars[key] = raw === 'true';
    } else {
      vars[key] = Number(raw);
    }
  }

  // Parse (:script ... :max-steps N "...")
  let idx = 0;
  let scriptIndex = 0;
  while ((idx = astSource.indexOf('(:script', idx)) !== -1) {
    let i = idx + 8;
    let maxSteps = 50000;
    let id = `script_${++scriptIndex}`;
    let code = '';

    while (i < astSource.length) {
      while (i < astSource.length && /\s/.test(astSource[i])) i++;
      if (astSource[i] === ')') {
        i++;
        break;
      }
      if (astSource.startsWith(':max-steps', i)) {
        i += 10;
        while (i < astSource.length && /\s/.test(astSource[i])) i++;
        const numMatch = astSource.slice(i).match(/^\d+/);
        if (numMatch) {
          maxSteps = Number(numMatch[0]);
          i += numMatch[0].length;
        }
        continue;
      }
      if (astSource.startsWith(':id', i)) {
        i += 3;
        while (i < astSource.length && /\s/.test(astSource[i])) i++;
        if (astSource[i] === '"') {
          i++;
          let s = '';
          while (i < astSource.length && astSource[i] !== '"') {
            if (astSource[i] === '\\' && i + 1 < astSource.length) {
              s += astSource[i + 1];
              i += 2;
            } else {
              s += astSource[i++];
            }
          }
          i++;
          id = s;
        }
        continue;
      }
      if (astSource[i] === '"') {
        i++;
        let s = '';
        while (i < astSource.length && astSource[i] !== '"') {
          if (astSource[i] === '\\' && i + 1 < astSource.length) {
            const nxt = astSource[i + 1];
            if (nxt === 'n') s += '\n';
            else if (nxt === 't') s += '\t';
            else if (nxt === 'r') s += '\r';
            else s += nxt;
            i += 2;
          } else {
            s += astSource[i++];
          }
        }
        i++;
        code = s;
        continue;
      }
      i++;
    }
    if (code.trim()) {
      scripts.push({ id, code, maxSteps });
    }
    idx = i;
  }

  return { vars, scripts };
}

function mountGameCartridge(ASTScriptVM: any, slug: string) {
  const astPath = path.join(CARTRIDGES_DIR, `${slug}.ast`);
  const src = fs.readFileSync(astPath, 'utf8');
  const parsed = parseCartridgeScriptsAndVars(src);
  assert.ok(parsed.scripts.length > 0, `${slug}.ast must declare at least one (:script) block`);

  let bindFlushes = 0;
  // Plumbing guard: verify syncView() uses setVarsBatch and never creeps unbatched setVar() calls back into hot UI paths
  const combinedScript = parsed.scripts.map((s) => s.code).join('\n');
  const syncViewIdx = combinedScript.indexOf('function syncView(');
  assert.ok(syncViewIdx >= 0, `${slug} must define syncView()`);
  let braceDepth = 0;
  let bodyStart = -1;
  let bodyEnd = -1;
  for (let i = syncViewIdx; i < combinedScript.length; i++) {
    const ch = combinedScript[i];
    if (ch === '{') {
      if (bodyStart < 0) bodyStart = i;
      braceDepth++;
    } else if (ch === '}') {
      braceDepth--;
      if (braceDepth === 0 && bodyStart >= 0) {
        bodyEnd = i + 1;
        break;
      }
    }
  }
  const syncViewBody = bodyStart >= 0 && bodyEnd > bodyStart ? combinedScript.slice(bodyStart, bodyEnd) : '';
  assert.match(syncViewBody, /\bsetVarsBatch\s*\(/, `${slug} syncView() must flush UI state via setVarsBatch()`);
  assert.doesNotMatch(
    syncViewBody,
    /\bsetVar\s*\(/,
    `${slug} syncView() must not call unbatched setVar() inside the UI sync path`
  );

  const engine: MockEngine = {
    vars: { ...parsed.vars },
    progress: 0,
    applyBindings: () => {
      bindFlushes++;
    },
    playTone: () => {},
  };

  const scriptVm = new ASTScriptVM(engine);
  engine.scriptVm = scriptVm;
  const mounted = scriptVm.mount({ scripts: parsed.scripts });
  assert.equal(mounted, true, `${slug} VM must mount cleanly`);
  assert.equal(scriptVm.getStats().errors, 0, `${slug} must have 0 boot errors: ${scriptVm.getStats().lastError}`);

  const callChecked = (fnName: string, arg?: any, attr?: any, label = fnName) => {
    const flushesBefore = bindFlushes;
    const res = scriptVm.call(fnName, arg, attr);
    assert.equal(
      res.ok,
      true,
      `[${slug}] ${label} failed: ${res.error ? res.error.message : 'unknown error'} (steps=${res.steps})`
    );
    assert.ok(
      res.steps <= STEP_CEILING,
      `[${slug}] ${label} exceeded safe step ceiling: ${res.steps} > ${STEP_CEILING}`
    );
    assert.ok(
      bindFlushes - flushesBefore <= 1,
      `[${slug}] ${label} triggered multiple binding flushes (${bindFlushes - flushesBefore} > 1)`
    );
    return res;
  };

  return {
    engine,
    scriptVm,
    callChecked,
    getBindFlushes: () => bindFlushes,
  };
}

function countPlacedSprites(vars: Record<string, any>, prefix: string, count: number): number {
  let n = 0;
  for (let i = 0; i < count; i++) {
    const x = Number(vars[`${prefix}${i}_x`]);
    if (Number.isFinite(x) && x >= 0) n++;
  }
  return n;
}

function hasSpriteAtSquare(vars: Record<string, any>, prefix: string, count: number, sq: number, expectedType?: number): boolean {
  const cx = 180 + (sq % 8) * 45 + 22.5;
  const cy = 66 + Math.floor(sq / 8) * 45 + 22.5;
  for (let i = 0; i < count; i++) {
    const x = Number(vars[`${prefix}${i}_x`]);
    const y = Number(vars[`${prefix}${i}_y`]);
    if (Math.abs(x - cx) < 0.5 && Math.abs(y - cy) < 0.5) {
      if (expectedType !== undefined) {
        return Number(vars[`${prefix}${i}_type`]) === expectedType;
      }
      return true;
    }
  }
  return false;
}

function testChess(ASTScriptVM: any, resetRng: (seed: number) => void) {
  resetRng(CHESS_SEED);
  const { engine, scriptVm, callChecked } = mountGameCartridge(ASTScriptVM, 'chess');

  // 1. Opening board: 32 pieces, Ivory to move
  assert.equal(countPlacedSprites(engine.vars, 'p', 32), 32, 'Chess boot must place 32 piece sprites');
  assert.equal(engine.vars.w_rem, 16, 'Chess boot must have 16 White pieces');
  assert.equal(engine.vars.b_rem, 16, 'Chess boot must have 16 Black pieces');
  assert.equal(engine.vars.turn, 1, 'Chess boot must start on Ivory turn');

  // 2. Opening Hint (must stay well below 45k steps)
  const hintRes = callChecked('onHint', undefined, undefined, 'opening hint');
  assert.match(String(engine.vars.status_msg || ''), /Hint: Move [a-h][1-8] -> [a-h][1-8]/i, 'Chess opening hint must suggest a legal move');

  // 3. Player move e2 (52) -> e4 (36), then Undo + Reset round-trip
  callChecked('onClearSel', undefined, undefined, 'clear hint selection');
  engine.vars.ai_level = 0; // 2-player so undo reverts cleanly to White opening state
  callChecked('onDifficultyChange', undefined, undefined, 'set 2P');
  callChecked('onSquareClick', 52, undefined, 'select e2');
  callChecked('onSquareClick', 36, undefined, 'move e2->e4');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 52), false, 'e2 must be empty after e2->e4');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 36, 1), true, 'e4 must hold White pawn after e2->e4');
  assert.equal(engine.vars.turn, -1, 'turn must switch to Ebony after e2->e4');

  callChecked('onUndo', undefined, undefined, 'undo e2->e4');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 52, 1), true, 'e2 pawn must be restored after Undo');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 36), false, 'e4 must be empty after Undo');
  assert.equal(engine.vars.turn, 1, 'turn must return to Ivory after Undo');

  callChecked('onSquareClick', 52, undefined, 'select e2 before reset');
  callChecked('onSquareClick', 36, undefined, 'move e2->e4 before reset');
  callChecked('onNewGame', undefined, undefined, 'new game reset');
  assert.equal(countPlacedSprites(engine.vars, 'p', 32), 32, 'Chess reset must restore 32 pieces');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 52, 1), true, 'Chess reset must restore e2 pawn');
  assert.equal(engine.vars.turn, 1, 'Chess reset must restore Ivory turn');

  // 4. Pawn promotion + Undo round-trip (White pawn a7 [8] -> a8 [0] -> Undo back to pawn on a7)
  const promoBoard = new Array(64).fill(0);
  promoBoard[60] = 6;  // White King e1
  promoBoard[7] = -6;  // Black King h8
  promoBoard[8] = 1;   // White Pawn a7
  callChecked('setTestBoard', promoBoard, { turn: 1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup promotion');
  callChecked('onSquareClick', 8, undefined, 'select a7 pawn');
  callChecked('onSquareClick', 0, undefined, 'promote a7->a8');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 8), false, 'a7 must be empty after promotion');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 0, 5), true, 'a8 must promote to White Queen (type=5)');

  callChecked('onUndo', undefined, undefined, 'undo promotion a7->a8');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 8, 1), true, 'Undo after promotion must restore White pawn (type=1) on a7');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 0), false, 'Undo after promotion must clear a8');

  // 4b. En passant capture + Undo round-trip (verifies enPassantSq + captured pawn restoration)
  const epBoard = new Array(64).fill(0);
  epBoard[60] = 6;  // White King e1
  epBoard[4] = -6;  // Black King e8
  epBoard[28] = 1;  // White Pawn e5
  epBoard[11] = -1; // Black Pawn d7
  callChecked('setTestBoard', epBoard, { turn: -1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup en passant');
  callChecked('onSquareClick', 11, undefined, 'select Black d7 pawn');
  callChecked('onSquareClick', 27, undefined, 'Black double-push d7->d5');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 27), true, 'Black pawn must land on d5 (sq 27)');
  callChecked('onSquareClick', 28, undefined, 'select White e5 pawn for en passant');
  callChecked('onSquareClick', 19, undefined, 'White en passant e5->d6 (sq 19)');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 27), false, 'En passant must capture Black pawn on d5');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 19, 1), true, 'White pawn must land on d6');

  callChecked('onUndo', undefined, undefined, 'undo en passant');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 27), true, 'Undo en passant must restore Black pawn on d5');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 28, 1), true, 'Undo en passant must restore White pawn on e5');
  // Prove enPassantSq itself was restored by re-executing the exact en passant capture!
  callChecked('onSquareClick', 28, undefined, 're-select White e5 after en passant undo');
  callChecked('onSquareClick', 19, undefined, 're-capture en passant e5->d6 after undo');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 27), false, 'En passant square must remain legal after Undo');

  // 4c. Castling rights + Undo round-trip (verifies rook placement & castling flags restored)
  const castleBoard = new Array(64).fill(0);
  castleBoard[60] = 6;  // White King e1
  castleBoard[63] = 4;  // White Rook h1
  castleBoard[4] = -6;  // Black King e8
  callChecked('setTestBoard', castleBoard, { turn: 1, castling: { wK: true, wQ: false, bK: false, bQ: false } }, 'setup castling');
  callChecked('onSquareClick', 60, undefined, 'select White King e1');
  callChecked('onSquareClick', 62, undefined, 'castle kingside e1->g1');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 62, 6), true, 'King must land on g1 after castling');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 61, 4), true, 'Rook must land on f1 after castling');

  callChecked('onUndo', undefined, undefined, 'undo kingside castling');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 60, 6), true, 'Undo castling must restore King on e1');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 63, 4), true, 'Undo castling must restore Rook on h1');
  // Prove castling.wK right itself was restored by castling again immediately!
  callChecked('onSquareClick', 60, undefined, 're-select King e1 after castling undo');
  callChecked('onSquareClick', 62, undefined, 're-castle kingside e1->g1 after undo');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 62, 6), true, 'Kingside castling right must remain valid after Undo');

  // 4d. 2P -> AI mode switch Undo guard:
  // (i) With [Ivory, Ebony] snapshots -> switch to AI -> prunes Ebony, keeps Ivory (can_undo=1), Undo restores Ivory cleanly
  callChecked('onNewGame', undefined, undefined, 'reset for 2P->AI undo check');
  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'enter 2P mode');
  callChecked('onSquareClick', 52, undefined, '2P White select e2');
  callChecked('onSquareClick', 36, undefined, '2P White move e2->e4');
  callChecked('onSquareClick', 12, undefined, '2P Black select e7');
  callChecked('onSquareClick', 28, undefined, '2P Black move e7->e5');
  engine.vars.ai_level = 2;
  callChecked('onDifficultyChange', undefined, undefined, 'switch 2P -> AI mid-game');
  assert.equal(engine.vars.can_undo, 1, 'can_undo must stay 1 when a valid Ivory snapshot survives 2P->AI switch');
  callChecked('onUndo', undefined, undefined, 'AI-mode undo after 2P moves');
  assert.equal(engine.vars.turn, 1, 'AI-mode undo must restore Ivory turn');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 52, 1), true, 'AI-mode undo must roll back past Ebony 2P snapshot to Ivory e2');
  assert.equal(hasSpriteAtSquare(engine.vars, 'p', 32, 12), true, 'AI-mode undo must also roll back Ebony e7 pawn');
  assert.equal(engine.vars.can_undo, 0, 'can_undo must drop to 0 once stack is empty');

  // (ii) With [Ebony-only] snapshot -> switch to AI -> immediately prunes so can_undo=0 (no dead Undo button)
  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'enter 2P for Ebony-only snapshot check');
  const ebOnlyBoard = new Array(64).fill(0);
  ebOnlyBoard[60] = 6;
  ebOnlyBoard[4] = -6;
  ebOnlyBoard[12] = -1;
  callChecked('setTestBoard', ebOnlyBoard, { turn: -1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup Ebony-only turn');
  callChecked('onSquareClick', 12, undefined, '2P Black select e7');
  callChecked('onSquareClick', 20, undefined, '2P Black move e7->e6');
  assert.equal(engine.vars.can_undo, 1, '2P mode can undo Ebony move');
  engine.vars.ai_level = 2;
  callChecked('onDifficultyChange', undefined, undefined, 'switch Ebony-only stack 2P -> AI');
  assert.equal(engine.vars.can_undo, 0, 'can_undo must immediately clear to 0 when only Ebony snapshots existed');
  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'restore 2P for checkmate setup');

  // 4e. Black bishop capturing White bishop (2P): must render strictly in Ebony slot (p16..p31), never Ivory (p0..p15)
  const assertChessVisualParity = (label: string) => {
    const exported = scriptVm.call('onExportState');
    assert.equal(exported.ok, true, `${label}: onExportState must succeed`);
    const b: number[] = exported.value.board;
    for (let sq = 0; sq < 64; sq++) {
      const piece = b[sq];
      const cx = 180 + (sq % 8) * 45 + 22.5;
      const cy = 66 + Math.floor(sq / 8) * 45 + 22.5;
      const whiteVisible: number[] = [];
      const blackVisible: number[] = [];
      for (let k = 0; k < 16; k++) {
        if (
          Number(engine.vars[`p${k}_type`]) > 0 &&
          Math.abs(Number(engine.vars[`p${k}_x`]) - cx) < 0.5 &&
          Math.abs(Number(engine.vars[`p${k}_y`]) - cy) < 0.5
        ) {
          whiteVisible.push(Number(engine.vars[`p${k}_type`]));
        }
      }
      for (let k = 16; k < 32; k++) {
        if (
          Number(engine.vars[`p${k}_type`]) > 0 &&
          Math.abs(Number(engine.vars[`p${k}_x`]) - cx) < 0.5 &&
          Math.abs(Number(engine.vars[`p${k}_y`]) - cy) < 0.5
        ) {
          blackVisible.push(Number(engine.vars[`p${k}_type`]));
        }
      }
      if (piece > 0) {
        assert.deepEqual(whiteVisible, [piece], `${label}: sq ${sq} must show exactly Ivory piece ${piece}`);
        assert.deepEqual(blackVisible, [], `${label}: sq ${sq} must not show any Ebony sprite over Ivory piece`);
      } else if (piece < 0) {
        assert.deepEqual(blackVisible, [-piece], `${label}: sq ${sq} must show exactly Ebony piece ${-piece}`);
        assert.deepEqual(whiteVisible, [], `${label}: sq ${sq} must not show any Ivory sprite over Ebony piece`);
      } else {
        assert.deepEqual(whiteVisible, [], `${label}: empty sq ${sq} must not show Ivory sprite`);
        assert.deepEqual(blackVisible, [], `${label}: empty sq ${sq} must not show Ebony sprite`);
      }
    }
  };

  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'enter 2P for bishop capture check');
  const bishopCapBoard = new Array(64).fill(0);
  bishopCapBoard[60] = 6;   // White King e1
  bishopCapBoard[4] = -6;   // Black King e8
  bishopCapBoard[48] = 1;   // White Pawn a2 (keeps game active instead of K+B vs K draw)
  bishopCapBoard[26] = -3;  // Black Bishop c5
  bishopCapBoard[44] = 3;   // White Bishop e3
  callChecked('setTestBoard', bishopCapBoard, { turn: -1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup 2P bishop capture');
  callChecked('onSquareClick', 26, undefined, 'select Black Bishop c5');
  callChecked('onSquareClick', 44, undefined, 'Black Bishop captures White Bishop e3');
  assert.equal(scriptVm.call('onExportState').value.board[44], -3, 'e3 must contain Black Bishop (-3) after capture');
  assertChessVisualParity('2P Black bishop captures White bishop');
  callChecked('onUndo', undefined, undefined, 'undo 2P bishop capture');
  assert.equal(scriptVm.call('onExportState').value.board[26], -3, 'Undo must restore Black Bishop on c5');
  assert.equal(scriptVm.call('onExportState').value.board[44], 3, 'Undo must restore White Bishop on e3');
  assertChessVisualParity('2P Undo bishop capture');

  // 5. Checkmate endgame edge case (White Queen b7 -> g7 supported by White King f6 vs Black King h8)
  const mateBoard = new Array(64).fill(0);
  mateBoard[7] = -6;   // Black King h8
  mateBoard[21] = 6;   // White King f6
  mateBoard[9] = 5;    // White Queen b7
  callChecked('setTestBoard', mateBoard, { turn: 1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup checkmate');
  callChecked('onSquareClick', 9, undefined, 'select Qb7');
  callChecked('onSquareClick', 14, undefined, 'deliver Qg7#');
  assert.match(String(engine.vars.win_headline || ''), /CHECKMATE/i, 'Qg7# must trigger checkmate headline');
  assert.equal(engine.vars.winner, 1, 'Ivory must be recorded as winner on checkmate');

  // 6. Open middlegame worst-case tactical stress test: Hard AI (ai_level = 3, depth 3) & Midgame Hint
  // Also verifies bit-for-bit deterministic replay under pinned PRNG seed
  const midBoard = [
    -4, 0, -3, -5, 0, -4, -6, 0,
    -1, -1, -1, 0, 0, -1, -1, -1,
    0, 0, -2, -1, 0, -2, 0, 0,
    0, 0, -3, 0, -1, 0, 0, 0,
    0, 0, 3, 0, 1, 0, 0, 0,
    0, 0, 2, 1, 0, 2, 0, 0,
    1, 1, 1, 0, 0, 1, 1, 1,
    4, 0, 3, 5, 0, 4, 6, 0,
  ];
  engine.vars.ai_level = 3;
  resetRng(CHESS_SEED ^ 0x1111);
  callChecked('setTestBoard', midBoard, { turn: -1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup open middlegame #1');
  const aiHardRes = callChecked('onAiStep', undefined, undefined, 'Hard AI depth-3 middlegame');
  const aiMoveMsg1 = String(engine.vars.status_msg || '');
  assert.equal(engine.vars.turn, 1, 'Hard AI must complete a legal reply and hand turn back to Ivory');
  assertChessVisualParity('Hard AI open middlegame #1');
  const midHintRes = callChecked('onHint', undefined, undefined, 'middlegame hint');

  // Replay exact same middlegame with same seed to verify deterministic step count & move selection
  resetRng(CHESS_SEED ^ 0x1111);
  callChecked('setTestBoard', midBoard, { turn: -1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup open middlegame #2');
  const aiHardReplay = callChecked('onAiStep', undefined, undefined, 'Hard AI deterministic replay');
  assert.equal(aiHardReplay.steps, aiHardRes.steps, 'Seeded Chess Hard AI must replay with identical step count');
  assert.equal(String(engine.vars.status_msg || ''), aiMoveMsg1, 'Seeded Chess Hard AI must replay the identical move');

  // 6b. Wide-open 50-move middlegame where Hard AI Black Bishop (c5) captures White Bishop (e3):
  // Regression guard against 50k step-budget aborts mutating live board or leaving stale Ivory sprite on e3.
  const openBishopCapBoard = [
    -4, 0, -3, -5, -6, 0, 0, -4,
    -1, -1, 0, 0, 0, -1, -1, -1,
    0, 0, -2, -1, 0, -2, 0, 0,
    0, 0, -3, 0, -1, 0, 0, 0,
    0, 0, 3, 0, 1, 0, 0, 0,
    0, 0, 2, 1, 3, 2, 0, 0,
    1, 1, 1, 0, 0, 1, 1, 1,
    4, 0, 0, 5, 6, 0, 0, 4,
  ];
  engine.vars.ai_level = 3;
  resetRng(CHESS_SEED ^ 0x2222);
  callChecked('setTestBoard', openBishopCapBoard, { turn: -1, castling: { wK: true, wQ: true, bK: true, bQ: true } }, 'setup 50-move bishop capture');
  callChecked('onAiStep', undefined, undefined, 'Hard AI 50-move Black bishop captures White bishop');
  assert.equal(engine.vars.turn, 1, 'Hard AI must hand turn back to Ivory after bishop capture');
  assert.match(String(engine.vars.status_msg || ''), /Ebony C5 -> E3 \(Capture\)/i, 'Hard AI must play Bxe3 capture');
  assert.equal(scriptVm.call('onExportState').value.board[44], -3, 'e3 must hold Black Bishop (-3) after Hard AI Bxe3');
  assertChessVisualParity('Hard AI 50-move Black bishop captures White bishop');

  // 6b-bis. White Bishop on a5 (sq 24) captured by Black Bishop across all diagonal squares in Medium & Hard AI + 2P:
  // Regression guard for alpha-beta root-jitter fail-low bug and Ebony vs Ivory sprite slot parity on a5.
  for (const diagSq of [17, 10, 3, 33, 42, 51, 60]) {
    const a5Board = new Array(64).fill(0);
    a5Board[63] = 6;       // White King h1
    a5Board[7] = -6;       // Black King h8
    a5Board[55] = 1;       // White Pawn h2 (keeps game active)
    a5Board[24] = 3;       // White Bishop a5
    a5Board[diagSq] = -3;  // Black Bishop on diagonal to a5
    for (const lvl of [2, 3]) {
      engine.vars.ai_level = lvl;
      resetRng(CHESS_SEED ^ (diagSq * 31 + lvl));
      callChecked('setTestBoard', a5Board, { turn: -1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, `setup a5 bishop capture lvl=${lvl} from sq=${diagSq}`);
      callChecked('onAiStep', undefined, undefined, `AI lvl=${lvl} Black bishop captures White bishop on a5 from sq=${diagSq}`);
      assert.equal(
        scriptVm.call('onExportState').value.board[24],
        -3,
        `AI lvl=${lvl} from sq=${diagSq} must capture free White Bishop on a5 with Black Bishop (-3)`
      );
      assertChessVisualParity(`AI lvl=${lvl} Black bishop captures White bishop on a5 from sq=${diagSq}`);
    }
  }

  // 6c. Threefold repetition draw detection + Undo rollback
  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'enter 2P for threefold repetition test');
  const repBoard = new Array(64).fill(0);
  repBoard[60] = 6;   // White King e1
  repBoard[62] = 2;   // White Knight g1
  repBoard[4] = -6;   // Black King e8
  repBoard[6] = -2;   // Black Knight g8
  repBoard[48] = 1;   // White Pawn a2 (prevents insufficient-material draw)
  callChecked('setTestBoard', repBoard, { turn: 1, castling: { wK: false, wQ: false, bK: false, bQ: false } }, 'setup threefold repetition');
  // Cycle 1: Nf3 Nf6 Ng1 Ng8 (2nd occurrence of initial position)
  callChecked('onSquareClick', 62, undefined, 'rep1 select Ng1');
  callChecked('onSquareClick', 45, undefined, 'rep1 Nf3');
  callChecked('onSquareClick', 6, undefined, 'rep1 select Ng8');
  callChecked('onSquareClick', 21, undefined, 'rep1 Nf6');
  callChecked('onSquareClick', 45, undefined, 'rep1 select Nf3');
  callChecked('onSquareClick', 62, undefined, 'rep1 Ng1');
  callChecked('onSquareClick', 21, undefined, 'rep1 select Nf6');
  callChecked('onSquareClick', 6, undefined, 'rep1 Ng8 (2nd occurrence)');
  assert.equal(engine.vars.winner, 0, '2nd occurrence must NOT declare draw yet');

  // Undo Ng8, replay Ng8, then complete Cycle 2 -> 3rd occurrence triggers draw!
  callChecked('onUndo', undefined, undefined, 'undo Ng8 before 2nd occurrence');
  callChecked('onSquareClick', 21, undefined, 're-select Nf6');
  callChecked('onSquareClick', 6, undefined, 'replay Ng8 (still 2nd occurrence)');
  assert.equal(engine.vars.winner, 0, 'Replayed 2nd occurrence after Undo must not falsely trigger 3-fold draw');

  callChecked('onSquareClick', 62, undefined, 'rep2 select Ng1');
  callChecked('onSquareClick', 45, undefined, 'rep2 Nf3');
  callChecked('onSquareClick', 6, undefined, 'rep2 select Ng8');
  callChecked('onSquareClick', 21, undefined, 'rep2 Nf6');
  callChecked('onSquareClick', 45, undefined, 'rep2 select Nf3');
  callChecked('onSquareClick', 62, undefined, 'rep2 Ng1');
  callChecked('onSquareClick', 21, undefined, 'rep2 select Nf6');
  callChecked('onSquareClick', 6, undefined, 'rep2 Ng8 (3rd occurrence)');
  assert.equal(engine.vars.winner, 2, '3rd occurrence of identical position must declare draw (winner=2)');
  assert.match(String(engine.vars.win_headline || ''), /THREEFOLD REPETITION/i, 'Headline must state threefold repetition draw');

  // 7. 50-move rule boundary (noProgress=99 + 1 quiet King move -> 100 half-moves -> draw)
  const fiftyBoard = new Array(64).fill(0);
  fiftyBoard[60] = 6; // White King e1
  fiftyBoard[56] = 4; // White Rook a1
  fiftyBoard[4] = -6; // Black King e8
  callChecked('setTestBoard', fiftyBoard, { turn: 1, noProgress: 99 }, 'setup 50-move boundary (99 plies)');
  callChecked('onSquareClick', 60, undefined, 'select White King e1');
  callChecked('onSquareClick', 59, undefined, 'quiet move Ke1-d1 (100th half-move)');
  assert.equal(engine.vars.winner, 2, '100 half-moves without pawn move or capture must declare 50-move draw (winner=2)');
  assert.match(String(engine.vars.win_headline || ''), /50-MOVE/i, 'Headline must state 50-move rule draw');

  const stats = scriptVm.getStats();
  assert.equal(stats.errors, 0, `Chess must finish with 0 VM errors (last=${stats.lastError})`);
  assert.ok(stats.maxObservedSteps <= STEP_CEILING, `Chess maxObservedSteps ${stats.maxObservedSteps} > ${STEP_CEILING}`);
  return {
    openingHintSteps: hintRes.steps,
    hardAiSteps: aiHardRes.steps,
    midHintSteps: midHintRes.steps,
    maxObservedSteps: stats.maxObservedSteps,
  };
}

function testDraughts(ASTScriptVM: any, resetRng: (seed: number) => void) {
  resetRng(DRAUGHTS_SEED);
  const { engine, scriptVm, callChecked } = mountGameCartridge(ASTScriptVM, 'draughts');

  // 1. Opening board: 24 pieces (12 Ivory, 12 Ebony)
  assert.equal(countPlacedSprites(engine.vars, 'c', 24), 24, 'Draughts boot must place 24 piece sprites');
  assert.equal(engine.vars.w_rem, 12, 'Draughts boot must have 12 Ivory pieces');
  assert.equal(engine.vars.b_rem, 12, 'Draughts boot must have 12 Ebony pieces');

  // 2. Opening Hint
  const hintRes = callChecked('onHint', undefined, undefined, 'opening hint');
  assert.match(String(engine.vars.status_msg || ''), /Hint:/, 'Draughts opening hint must report a move');

  // 3. Player move + Undo + Reset round-trip (2P mode for deterministic undo)
  callChecked('onClearSel', undefined, undefined, 'clear hint selection');
  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'set 2P');
  // Dark square row 5 col 0 = sq 40 -> row 4 col 1 = sq 33
  callChecked('onSquareClick', 40, undefined, 'select sq 40');
  callChecked('onSquareClick', 33, undefined, 'move 40->33');
  assert.equal(hasSpriteAtSquare(engine.vars, 'c', 24, 40), false, 'sq 40 must be empty after move');
  assert.equal(hasSpriteAtSquare(engine.vars, 'c', 24, 33), true, 'sq 33 must contain Ivory man');
  assert.equal(engine.vars.turn, -1, 'turn must switch to Ebony after 40->33');

  callChecked('onUndo', undefined, undefined, 'undo 40->33');
  assert.equal(hasSpriteAtSquare(engine.vars, 'c', 24, 40), true, 'sq 40 must be restored after Undo');
  assert.equal(hasSpriteAtSquare(engine.vars, 'c', 24, 33), false, 'sq 33 must be empty after Undo');
  assert.equal(engine.vars.turn, 1, 'turn must return to Ivory after Undo');

  callChecked('onSquareClick', 40, undefined, 'select 40 before reset');
  callChecked('onSquareClick', 33, undefined, 'move 40->33 before reset');
  callChecked('onNewGame', undefined, undefined, 'new game reset');
  assert.equal(engine.vars.w_rem, 12, 'Draughts reset must restore 12 Ivory pieces');
  assert.equal(engine.vars.b_rem, 12, 'Draughts reset must restore 12 Ebony pieces');

  // 4. Worst-case triple-jump chain + King promotion edge case:
  // Ivory man at row 6 col 1 (sq 49), Ebony men at sq 42, sq 28, sq 14.
  // Jump 1: 49 -> 35 (cap 42), Jump 2: 35 -> 21 (cap 28), Jump 3: 21 -> 7 (cap 14, row 0 -> crowned King!)
  // Keep one distant Ebony king at row 6 col 7 (sq 55) so game stays active to inspect promotion.
  const chainBoard = new Array(64).fill(0);
  chainBoard[49] = 1;
  chainBoard[42] = -1;
  chainBoard[28] = -1;
  chainBoard[14] = -1;
  chainBoard[55] = -2;
  callChecked('setTestBoard', chainBoard, { turn: 1 }, 'setup triple-jump + promotion');
  assert.equal(engine.vars.w_kings, 0, 'Ivory starts with 0 kings before promotion');
  callChecked('onSquareClick', 49, undefined, 'select triple-jumper at 49');
  callChecked('onSquareClick', 35, undefined, 'first jump 49->35');
  assert.equal(engine.vars.b_rem, 3, 'first capture must reduce b_rem to 3');
  assert.equal(engine.vars.locked_from, 35, 'must lock continuation jump on sq 35');
  assert.match(String(engine.vars.status_msg || ''), /multi-jump/i, 'must require 2nd continuation jump');

  callChecked('onSquareClick', 21, undefined, 'second jump 35->21');
  assert.equal(engine.vars.b_rem, 2, 'second capture must reduce b_rem to 2');
  assert.equal(engine.vars.locked_from, 21, 'must lock continuation jump on sq 21');
  assert.match(String(engine.vars.status_msg || ''), /multi-jump/i, 'must require 3rd continuation jump');

  callChecked('onSquareClick', 7, undefined, 'third jump 21->7 with King promotion');
  assert.equal(engine.vars.b_rem, 1, 'third capture must reduce b_rem to 1');
  assert.equal(engine.vars.w_kings, 1, 'Ivory man completing triple-jump to row 0 must promote to King');
  assert.equal(hasSpriteAtSquare(engine.vars, 'c', 24, 7), true, 'promoted King must stand on sq 7');

  // Verify Undo after triple-jump + King promotion cleanly restores pre-chain state
  callChecked('onUndo', undefined, undefined, 'undo triple-jump + King promotion');
  assert.equal(engine.vars.w_kings, 0, 'Undo after triple-jump promotion must restore w_kings=0');
  assert.equal(engine.vars.b_rem, 4, 'Undo after triple-jump must restore all 3 captured Ebony men');
  assert.equal(hasSpriteAtSquare(engine.vars, 'c', 24, 49), true, 'Undo after triple-jump must restore Ivory man on sq 49');

  // 5. Kings-rich midgame Hard AI (ai_level = 3) stress test + deterministic replay check
  const kingsBoard = new Array(64).fill(0);
  kingsBoard[10] = -2;
  kingsBoard[14] = -2;
  kingsBoard[19] = -1;
  kingsBoard[21] = -2;
  kingsBoard[35] = 2;
  kingsBoard[37] = 2;
  kingsBoard[44] = 1;
  kingsBoard[51] = 2;
  engine.vars.ai_level = 3;
  resetRng(DRAUGHTS_SEED ^ 0x2222);
  callChecked('setTestBoard', kingsBoard, { turn: -1 }, 'setup kings-rich midgame #1');
  const aiHardRes = callChecked('onAiStep', undefined, undefined, 'Hard AI kings-rich midgame');
  const aiHardMsg = String(engine.vars.status_msg || '');
  const midHintRes = callChecked('onHint', undefined, undefined, 'kings-rich hint');

  resetRng(DRAUGHTS_SEED ^ 0x2222);
  callChecked('setTestBoard', kingsBoard, { turn: -1 }, 'setup kings-rich midgame #2');
  const aiHardReplay = callChecked('onAiStep', undefined, undefined, 'Hard AI kings-rich deterministic replay');
  assert.equal(aiHardReplay.steps, aiHardRes.steps, 'Seeded Draughts Hard AI must replay with identical step count');
  assert.equal(String(engine.vars.status_msg || ''), aiHardMsg, 'Seeded Draughts Hard AI must replay the identical move');

  // 5b. High-branching 6v6 & 10v10 king-heavy Hard AI stress tests + 1-to-1 sprite visual parity guard
  const assertDraughtsVisualParity = (label: string) => {
    const exported = scriptVm.call('onExportState').value;
    const occupied = new Map<number, { side: number; king: number }>();
    for (let i = 0; i < 24; i++) {
      const cx = Number(engine.vars[`c${i}_x`]);
      const cy = Number(engine.vars[`c${i}_y`]);
      if (!Number.isFinite(cx) || cx < 0) continue;
      const col = Math.round((cx - 202.5) / 45);
      const row = Math.round((cy - 88.5) / 45);
      const sq = row * 8 + col;
      assert.ok(!occupied.has(sq), `${label}: duplicate Draughts sprite on sq ${sq}`);
      occupied.set(sq, { side: i < 12 ? 1 : -1, king: Number(engine.vars[`c${i}_king`]) ? 1 : 0 });
    }
    for (let sq = 0; sq < 64; sq++) {
      const val = exported.board[sq];
      const sp = occupied.get(sq);
      if (val === 0) {
        assert.equal(sp, undefined, `${label}: empty sq ${sq} must not hold a sprite`);
      } else {
        assert.ok(sp, `${label}: sq ${sq} (${val}) missing sprite`);
        assert.equal(sp.side, val > 0 ? 1 : -1, `${label}: sq ${sq} sprite side mismatch`);
        assert.equal(sp.king, Math.abs(val) === 2 ? 1 : 0, `${label}: sq ${sq} sprite king flag mismatch`);
      }
    }
  };

  const open6v6Kings = new Array(64).fill(0);
  for (const sq of [10, 12, 14, 17, 19, 21]) open6v6Kings[sq] = -2;
  for (const sq of [35, 37, 39, 42, 44, 46]) open6v6Kings[sq] = 2;
  engine.vars.ai_level = 3;
  resetRng(DRAUGHTS_SEED ^ 0x3333);
  callChecked('setTestBoard', open6v6Kings, { turn: -1 }, 'setup 6v6 open kings');
  callChecked('onAiStep', undefined, undefined, 'Hard AI 6v6 open kings');
  assertDraughtsVisualParity('Hard AI 6v6 open kings');

  const heavy10v10Kings = new Array(64).fill(0);
  for (const sq of [1, 3, 5, 7, 8, 10, 12, 14, 17, 19]) heavy10v10Kings[sq] = -2;
  for (const sq of [40, 42, 44, 46, 49, 51, 53, 55, 56, 58]) heavy10v10Kings[sq] = 2;
  engine.vars.ai_level = 3;
  resetRng(DRAUGHTS_SEED ^ 0x4444);
  callChecked('setTestBoard', heavy10v10Kings, { turn: -1 }, 'setup 10v10 king-heavy board');
  callChecked('onAiStep', undefined, undefined, 'Hard AI 10v10 king-heavy board');
  assert.equal(engine.vars.turn, 1, 'Hard AI must finish 10v10 king search cleanly without budget abort');
  assertDraughtsVisualParity('Hard AI 10v10 king-heavy board');

  // 6. Draughts 40-move rule boundary (noProgress=79 + 1 King move -> 80 plies -> draw)
  engine.vars.ai_level = 0;
  callChecked('onDifficultyChange', undefined, undefined, 'set 2P for Draughts draw rules');
  const fortyBoard = new Array(64).fill(0);
  fortyBoard[56] = 2; // Ivory King row 7 col 0
  fortyBoard[7] = -2; // Ebony King row 0 col 7
  callChecked('setTestBoard', fortyBoard, { turn: 1, noProgress: 79 }, 'setup Draughts 40-move boundary (79 plies)');
  callChecked('onSquareClick', 56, undefined, 'select Ivory King at 56');
  callChecked('onSquareClick', 49, undefined, 'quiet king move 56->49 (80th ply)');
  assert.equal(engine.vars.winner, 2, '80 plies without capture or man advance must declare 40-move draw (winner=2)');
  assert.match(String(engine.vars.win_subtext || engine.vars.status_msg || ''), /40[\s-]move/i, 'Subtext/status must state 40-move rule draw');

  // 7. Draughts threefold repetition draw (2P mode, Kings oscillating back to identical position 3 times)
  callChecked('setTestBoard', fortyBoard, { turn: 1, noProgress: 0 }, 'setup Draughts repetition position');
  // Cycle 1: 56->49, 7->14, 49->56, 14->7 (2nd occurrence)
  callChecked('onSquareClick', 56, undefined, 'drep1 select 56');
  callChecked('onSquareClick', 49, undefined, 'drep1 56->49');
  callChecked('onSquareClick', 7, undefined, 'drep1 select 7');
  callChecked('onSquareClick', 14, undefined, 'drep1 7->14');
  callChecked('onSquareClick', 49, undefined, 'drep1 select 49');
  callChecked('onSquareClick', 56, undefined, 'drep1 49->56');
  callChecked('onSquareClick', 14, undefined, 'drep1 select 14');
  callChecked('onSquareClick', 7, undefined, 'drep1 14->7 (2nd occurrence)');
  assert.equal(engine.vars.winner, 0, '2nd occurrence in Draughts must not declare draw yet');
  // Cycle 2: 56->49, 7->14, 49->56, 14->7 (3rd occurrence -> draw)
  callChecked('onSquareClick', 56, undefined, 'drep2 select 56');
  callChecked('onSquareClick', 49, undefined, 'drep2 56->49');
  callChecked('onSquareClick', 7, undefined, 'drep2 select 7');
  callChecked('onSquareClick', 14, undefined, 'drep2 7->14');
  callChecked('onSquareClick', 49, undefined, 'drep2 select 49');
  callChecked('onSquareClick', 56, undefined, 'drep2 49->56');
  callChecked('onSquareClick', 14, undefined, 'drep2 select 14');
  callChecked('onSquareClick', 7, undefined, 'drep2 14->7 (3rd occurrence)');
  assert.equal(engine.vars.winner, 2, '3rd occurrence of identical Draughts position must declare draw (winner=2)');
  assert.match(String(engine.vars.win_subtext || engine.vars.status_msg || ''), /threefold|three times/i, 'Subtext/status must state threefold repetition draw');

  const stats = scriptVm.getStats();
  assert.equal(stats.errors, 0, `Draughts must finish with 0 VM errors (last=${stats.lastError})`);
  assert.ok(stats.maxObservedSteps <= STEP_CEILING, `Draughts maxObservedSteps ${stats.maxObservedSteps} > ${STEP_CEILING}`);
  return {
    openingHintSteps: hintRes.steps,
    hardAiSteps: aiHardRes.steps,
    midHintSteps: midHintRes.steps,
    maxObservedSteps: stats.maxObservedSteps,
  };
}

function testBackgammon(ASTScriptVM: any, resetRng: (seed: number) => void) {
  resetRng(BACKGAMMON_SEED);
  const { engine, scriptVm, callChecked } = mountGameCartridge(ASTScriptVM, 'backgammon');

  // 1. Opening board: 30 checkers, symmetric 167 pips each
  assert.equal(countPlacedSprites(engine.vars, 'c', 30), 30, 'Backgammon boot must place 30 checker sprites');
  assert.equal(engine.vars.w_pips, 167, 'Backgammon boot White pips must equal 167');
  assert.equal(engine.vars.b_pips, 167, 'Backgammon boot Black pips must equal 167');

  // 2. Deterministic opening throw + Hint + move + Undo + Reset
  callChecked('setTestOpening', 5, 2, 'opening throw 5-2');
  const openingHintRes = callChecked('onHint', undefined, undefined, 'opening hint');
  assert.match(String(engine.vars.status_msg || ''), /Hint:/i, 'Backgammon opening hint must suggest a move');

  // Play a legal move on point 13 -> 8 using die 5
  callChecked('onPointClick', 13, undefined, 'select point 13');
  callChecked('onPointClick', 8, undefined, 'move 13->8 using die 5');
  assert.equal(engine.vars.w_pips, 162, 'White pips must drop by 5 after 13->8');

  callChecked('onUndo', undefined, undefined, 'undo 13->8');
  assert.equal(engine.vars.w_pips, 167, 'Undo must restore White pips to 167');

  callChecked('onNewGame', undefined, undefined, 'new game reset');
  assert.equal(engine.vars.w_pips, 167, 'Reset must restore White pips to 167');
  assert.equal(engine.vars.b_pips, 167, 'Reset must restore Black pips to 167');

  // 3. Doubles edge case ([6,6,6,6] & [4,4,4,4]): Hint + Hard AI full turn
  callChecked('setTestDice', 6, 6, 'set White doubles 6-6');
  assert.equal(engine.vars.moves_left, 4, 'Doubles 6-6 must grant 4 dice moves');
  assert.equal(engine.vars.is_doubles, 1, 'Doubles 6-6 must set is_doubles=1');
  const doublesHintRes = callChecked('onHint', undefined, undefined, 'doubles 6-6 hint');

  engine.vars.ai_level = 3;
  callChecked('setTestAiDice', 4, 4, 'set Hard AI doubles 4-4');
  let aiDoublesMax = 0;
  for (let s = 0; s < 6; s++) {
    if (engine.vars.turn !== -1 || engine.vars.winner !== 0) break;
    const stepRes = callChecked('onAiStep', undefined, undefined, `Hard AI doubles step ${s + 1}`);
    if (stepRes.steps > aiDoublesMax) aiDoublesMax = stepRes.steps;
  }
  assert.ok(aiDoublesMax > 0, 'Hard AI must execute doubles steps');

  // 4. Worst-case multi-checker bar re-entry against a 4-point prime with doubles ([3,3,3,3])
  // White has 2 checkers on the bar (wb=2); Black holds 24, 23, 21, 20; point 22 (25-3) is open!
  const barPts = new Array(26).fill(0);
  barPts[6] = 5;
  barPts[13] = 4;
  barPts[24] = -2;
  barPts[23] = -2;
  barPts[21] = -2;
  barPts[20] = -2;
  callChecked('setTestBoard', barPts, { turn: 1, wb: 2, bb: 0, wo: 4, bo: 7 }, 'setup 2-checker bar prime');
  callChecked('setTestDice', 3, 3, 'set bar re-entry doubles 3-3');
  const pipsBeforeBar = engine.vars.w_pips;
  // Both bar checkers MUST re-enter on point 22 before any board checker can move
  callChecked('onPointClick', 25, undefined, 'select 1st White bar checker (25)');
  callChecked('onPointClick', 22, undefined, 're-enter 1st bar checker -> 22');
  callChecked('onClearSel', undefined, undefined, 'clear auto-selected bar before explicit click');
  callChecked('onPointClick', 25, undefined, 'select 2nd White bar checker (25)');
  callChecked('onPointClick', 22, undefined, 're-enter 2nd bar checker -> 22');
  assert.equal(engine.vars.w_pips, pipsBeforeBar - 6, 'Both bar checkers must re-enter (-6 pips total)');
  assert.equal(engine.vars.moves_left, 2, '2 doubles dice must remain after 2 bar re-entries');

  // 5. Worst-case doubles overshoot bear-off & win (checkers on pts 5, 4, 2, 1 with roll 6-6 -> bears off all 4!)
  const bearOffPts = new Array(26).fill(0);
  bearOffPts[5] = 1;
  bearOffPts[4] = 1;
  bearOffPts[2] = 1;
  bearOffPts[1] = 1;
  bearOffPts[20] = -2;
  callChecked('setTestBoard', bearOffPts, { turn: 1, wb: 0, bb: 0, wo: 11, bo: 13 }, 'setup doubles overshoot bear-off');
  callChecked('setTestDice', 6, 6, 'set bear-off doubles 6-6');
  for (const pt of [5, 4, 2, 1]) {
    callChecked('onPointClick', pt, undefined, `select checker on point ${pt}`);
    callChecked('onPointClick', 0, undefined, `bear off from point ${pt} with die 6`);
  }
  assert.equal(engine.vars.w_off, 15, 'White must bear off all 4 remaining checkers to reach 15');
  assert.equal(engine.vars.winner, 1, 'White must win when all 15 checkers are borne off');

  // 6. Seeded deterministic replay check for Backgammon doubles Hint
  resetRng(BACKGAMMON_SEED ^ 0x3333);
  callChecked('onNewGame', undefined, undefined, 'reset before deterministic hint #1');
  callChecked('setTestDice', 6, 6, 'set doubles 6-6 #1');
  const detHint1 = callChecked('onHint', undefined, undefined, 'deterministic doubles hint #1');
  const detHintMsg1 = String(engine.vars.status_msg || '');

  resetRng(BACKGAMMON_SEED ^ 0x3333);
  callChecked('onNewGame', undefined, undefined, 'reset before deterministic hint #2');
  callChecked('setTestDice', 6, 6, 'set doubles 6-6 #2');
  const detHint2 = callChecked('onHint', undefined, undefined, 'deterministic doubles hint #2');
  assert.equal(detHint2.steps, detHint1.steps, 'Seeded Backgammon doubles hint must replay with identical step count');
  assert.equal(String(engine.vars.status_msg || ''), detHintMsg1, 'Seeded Backgammon doubles hint must replay identically');

  const stats = scriptVm.getStats();
  assert.equal(stats.errors, 0, `Backgammon must finish with 0 VM errors (last=${stats.lastError})`);
  assert.ok(stats.maxObservedSteps <= STEP_CEILING, `Backgammon maxObservedSteps ${stats.maxObservedSteps} > ${STEP_CEILING}`);
  return {
    openingHintSteps: openingHintRes.steps,
    doublesHintSteps: doublesHintRes.steps,
    hardAiDoublesSteps: aiDoublesMax,
    maxObservedSteps: stats.maxObservedSteps,
  };
}

function testPureSexprCartridgesAndPromptSpecs() {
  const files = fs.readdirSync(CARTRIDGES_DIR).filter((f) => f.endsWith('.ast')).sort();
  const scriptBacked: string[] = [];
  const pureSexpr: string[] = [];
  const knownIds = new Set<string>();

  for (const file of files) {
    const slug = file.slice(0, -4);
    knownIds.add(slug);
    const astPath = path.join(CARTRIDGES_DIR, file);
    const svgPath = path.join(CARTRIDGES_DIR, `${slug}.svg`);
    const content = fs.readFileSync(astPath, 'utf8');
    const idMatch = content.match(/:id\s+"([^"]+)"/);
    if (idMatch) knownIds.add(idMatch[1]);

    assert.ok(fs.existsSync(svgPath), `Cartridge "${slug}" is missing matching SVG stage (${slug}.svg)`);

    if (/\(:script\b/.test(content)) {
      scriptBacked.push(slug);
    } else {
      pureSexpr.push(slug);
      // Guard against accidental inline JS creeping into pure S-expression :expr fields
      const exprRegex = /:expr\s+"((?:\\.|[^"\\])*)"/g;
      let em: RegExpExecArray | null;
      while ((em = exprRegex.exec(content)) !== null) {
        const expr = em[1];
        const codeOnly = expr.replace(/'(?:\\.|[^'\\])*'/g, "''");
        assert.ok(
          !/\b(?:function\s*\w*\s*\(|(?:var|const|let)\s+[A-Za-z_$][\w$]*\s*=|return\b|eval\s*\(|(?:document|window)\.)|=>/.test(codeOnly),
          `Pure S-expression cartridge "${slug}" contains disallowed inline JS in :expr: ${expr}`
        );
      }
    }
  }

  assert.deepEqual(
    scriptBacked,
    ['backgammon', 'chess', 'cribbage', 'draughts', 'pixel-crypt-quest', 'times-tables-football'],
    `Expected exactly [backgammon, chess, cribbage, draughts, pixel-crypt-quest, times-tables-football] to use (:script), found [${scriptBacked.join(', ')}]`
  );
  assert.ok(
    pureSexpr.length >= PURE_SEXPR_MIN_COUNT,
    `Expected at least ${PURE_SEXPR_MIN_COUNT} pure S-expression cartridges, found ${pureSexpr.length}`
  );

  // Verify compact WebMCP prompt-specs.json parity & token budget
  assert.ok(fs.existsSync(PROMPT_SPECS_PATH), 'static/player/prompt-specs.json must exist');
  const promptSpecsRaw = JSON.parse(fs.readFileSync(PROMPT_SPECS_PATH, 'utf8'));
  const specsMap: Record<string, any> = promptSpecsRaw.cartridges || promptSpecsRaw.specs || promptSpecsRaw;
  const specKeys = Object.keys(specsMap).filter((k) => k !== 'version' && k !== 'generatedAt' && k !== 'count');
  assert.ok(specKeys.length >= 75, `prompt-specs.json must cover playable cartridges (found ${specKeys.length})`);

  let totalPromptTokens = 0;
  for (const key of specKeys) {
    assert.ok(
      knownIds.has(key),
      `prompt-specs.json references unknown cartridge id "${key}"`
    );
    const entry = specsMap[key];
    assert.equal(typeof entry?.prompt, 'string', `prompt-specs.json entry "${key}" must include a prompt string`);
    assert.ok(entry.prompt.length > 20, `prompt-specs.json entry "${key}" prompt is unexpectedly empty`);
    const expectedScript = scriptBacked.includes(key);
    assert.equal(
      Boolean(entry.hasScript),
      expectedScript,
      `prompt-specs.json entry "${key}" hasScript mismatch (expected ${expectedScript})`
    );
    totalPromptTokens += Math.ceil(entry.prompt.length / 4);
  }
  const avgTokens = Math.round(totalPromptTokens / specKeys.length);
  assert.ok(
    avgTokens <= PROMPT_SPECS_MAX_AVG_TOKENS,
    `prompt-specs.json average prompt token size regressed: ~${avgTokens} > ${PROMPT_SPECS_MAX_AVG_TOKENS}`
  );

  return {
    totalCartridges: files.length,
    pureSexprCount: pureSexpr.length,
    scriptBackedCount: scriptBacked.length,
    promptSpecCount: specKeys.length,
    avgPromptSpecTokens: avgTokens,
  };
}

function testBslUserActivationFallbackContract() {
  const bslSrc = fs.readFileSync(BSL_COMPONENT_PATH, 'utf8');
  assert.match(bslSrc, /userActivation/, 'NativeBslInterpreter must guard speechSynthesis with navigator.userActivation');
  assert.match(bslSrc, /pendingSpokenUtterance/, 'NativeBslInterpreter must queue pre-gesture spoken utterances');
  assert.match(bslSrc, /QUEUED_SPEECH_TTL_MS/, 'NativeBslInterpreter must expire stale queued speech via TTL');
  assert.match(
    bslSrc,
    /addEventListener\('pointerdown',\s*this\.boundSpeechUnlock,\s*\{\s*capture:\s*true,\s*passive:\s*true\s*\}\)/,
    'NativeBslInterpreter must unlock queued speech on the first capture-phase pointerdown gesture'
  );
  assert.match(
    bslSrc,
    /addEventListener\('keydown',\s*this\.boundSpeechUnlock,\s*\{\s*capture:\s*true,\s*passive:\s*true\s*\}\)/,
    'NativeBslInterpreter must unlock queued speech on the first capture-phase keydown gesture'
  );
  assert.match(
    bslSrc,
    /addEventListener\('spa:route-rendered',\s*this\.boundRouteChange\)/,
    'NativeBslInterpreter must clear queued speech on SPA route navigation'
  );
  assert.match(
    bslSrc,
    /addEventListener\('popstate',\s*this\.boundRouteChange\)/,
    'NativeBslInterpreter must clear queued speech on browser history navigation'
  );
  assert.match(
    bslSrc,
    /returnToRest\(\)\s*\{[\s\S]*?this\.clearPendingSpeech\(\)/,
    'NativeBslInterpreter must clear queued speech on returnToRest / cartridge reset / stopSigning'
  );
  assert.match(
    bslSrc,
    /disconnectedCallback\(\)[\s\S]*?this\.clearPendingSpeech\(\)/,
    'NativeBslInterpreter must clean up speech unlock listeners and queue on disconnect'
  );
}

function testCribbage(ASTScriptVM: any, resetRng: (seed: number) => void) {
  resetRng(0xc41bb46e);
  const { engine, callChecked } = mountGameCartridge(ASTScriptVM, 'cribbage');
  let maxSteps = 0;

  // 1. Verify iconic 29-point hand: 5♠(4), 5♥(17), 5♦(30), J♣(49) with cut 5♣(43)
  const h29 = callChecked('testScoreHand', { cards: [4, 17, 30, 49], cut: 43, isCrib: false });
  assert.equal(h29.value.total, 29, `Expected 29-pt max hand, got ${h29.value.total}`);

  // 2. Verify 24-pt double-double run: 7♠(6), 7♥(19), 8♠(7), 8♥(20) with cut 9♦(34)
  const h24 = callChecked('testScoreHand', { cards: [6, 19, 7, 20], cut: 34, isCrib: false });
  assert.equal(h24.value.total, 24, `Expected 24-pt double-double run, got ${h24.value.total}`);

  // 3. Verify Crib 5-card flush rule vs regular 4-card flush (all-even ranks: 2♠,4♠,6♠,8♠ + K -> zero fifteens/runs)
  const hand4Flush = callChecked('testScoreHand', { cards: [1, 3, 5, 7], cut: 25, isCrib: false }); // + K♥
  const crib4Flush = callChecked('testScoreHand', { cards: [1, 3, 5, 7], cut: 25, isCrib: true });
  const crib5Flush = callChecked('testScoreHand', { cards: [1, 3, 5, 7], cut: 12, isCrib: true });  // + K♠
  assert.equal(hand4Flush.value.total, 4, `Expected 4-card regular flush = 4, got ${hand4Flush.value.total}`);
  assert.equal(crib4Flush.value.total, 0, `Expected 4-card crib flush = 0, got ${crib4Flush.value.total}`);
  assert.equal(crib5Flush.value.total, 5, `Expected 5-card crib flush = 5, got ${crib5Flush.value.total}`);

  // 4. Verify Pegging scorer: out-of-order run 4♠(3), 6♥(18), 5♦(30) => 15 for 2 + Run of 3 (+3) = +5
  const pegRun = callChecked('testScorePeg', { card: 30, run: [3, 18], count: 10 });
  assert.equal(pegRun.value.pts, 5, `Expected pegging 15+Run3 = 5 pts, got ${pegRun.value.pts}`);

  // 5. Play a full seeded hand from Discard -> Pegging -> Show -> Next Deal
  let r = callChecked('onHint');
  maxSteps = Math.max(maxSteps, r.steps || 0);
  r = callChecked('onActionClick'); // commit discards & cut starter
  maxSteps = Math.max(maxSteps, r.steps || 0);

  let guard = 0;
  while (callChecked('getPhase').value === 1 && guard < 80) {
    guard++;
    r = callChecked('onTick', 1.0);
    maxSteps = Math.max(maxSteps, r.steps || 0);
    if (callChecked('getPhase').value !== 1) break;
    let played = false;
    for (let slot = 0; slot < 4; slot++) {
      const prevCount = engine.vars.run_count;
      const prevPhase = callChecked('getPhase').value;
      r = callChecked('onCardClick', String(slot));
      maxSteps = Math.max(maxSteps, r.steps || 0);
      if (engine.vars.run_count !== prevCount || callChecked('getPhase').value !== prevPhase) {
        played = true;
        break;
      }
    }
    if (!played) {
      r = callChecked('onActionClick'); // Say Go
      maxSteps = Math.max(maxSteps, r.steps || 0);
    }
  }
  const showPhase = callChecked('getPhase').value;
  assert.ok(showPhase >= 2 && showPhase <= 5, `Expected Cribbage to reach Show/Finish after pegging, got phase=${showPhase}`);

  // Step through Show phases to next deal (or match end)
  for (let s = 0; s < 4 && callChecked('getPhase').value >= 2 && callChecked('getPhase').value <= 4; s++) {
    r = callChecked('onActionClick');
    maxSteps = Math.max(maxSteps, r.steps || 0);
  }
  assert.ok(maxSteps <= STEP_CEILING, `Cribbage step count ${maxSteps} exceeded ceiling ${STEP_CEILING}`);
  return { maxObservedSteps: maxSteps, scores: callChecked('getScores').value };
}

function testTimesTablesFootball(ASTScriptVM: any, resetRng: (seed: number) => void) {
  resetRng(0xf007ba11);
  const { engine, callChecked } = mountGameCartridge(ASTScriptVM, 'times-tables-football');
  let maxSteps = 0;

  // 1. Verify FIFA pitch geometry math: closer shots have wider open goal angle & higher xG
  const farGeom = callChecked('testShotGeometry', { mx: 28, my: 0, targetY: 2.5 });
  const closeGeom = callChecked('testShotGeometry', { mx: 10, my: 0, targetY: 2.5 });
  maxSteps = Math.max(maxSteps, farGeom.steps || 0, closeGeom.steps || 0);
  assert.ok(Math.abs(farGeom.value.distM - 28) < 0.01, `Expected 28m distance, got ${farGeom.value.distM}`);
  assert.ok(closeGeom.value.openDeg > farGeom.value.openDeg * 2, 'Closer shot must visibly widen goalmouth angle');
  assert.ok(closeGeom.value.xg > farGeom.value.xg, 'Closer shot must increase Expected Goals (xG)');
  assert.ok(closeGeom.value.strikeDeg > 10 && closeGeom.value.strikeDeg < 20, `Expected ~14° strike angle, got ${closeGeom.value.strikeDeg}`);

  // 2. Chain 3 correct answers (Pass 1 -> Pass 2 -> STRIKE) to score a goal & lift possession/press/xG
  const initialState = callChecked('getMatchState').value;
  for (let i = 0; i < 3; i++) {
    const r = callChecked('testSubmitCorrect');
    maxSteps = Math.max(maxSteps, r.steps || 0);
  }
  const afterGoal = callChecked('getMatchState').value;
  assert.equal(afterGoal.homeGoals, 1, `Expected 1 goal after 3-pass chain, got ${afterGoal.homeGoals}`);
  assert.equal(afterGoal.shotsCount, 1, `Expected 1 shot recorded, got ${afterGoal.shotsCount}`);
  assert.ok(afterGoal.totalXg > 0.05, `Expected positive xG, got ${afterGoal.totalXg}`);
  assert.ok(afterGoal.possession > initialState.possession, 'Streak must raise possession %');
  assert.ok(afterGoal.pressLine > initialState.pressLine, 'Streak must push pressing line forward');
  assert.ok(afterGoal.xgMomentum > 1.0, 'Streak must boost xG momentum multiplier');
  assert.equal(engine.vars.tv_tag, 'GOAL!', `Expected GOAL! TV tag, got ${engine.vars.tv_tag}`);

  // 2b. Tactical Set-Piece / Early Shoot choice at Pass 1 -> shoots immediately instead of requiring Pass 2
  const rPass1 = callChecked('testSubmitCorrect');
  const rSetShoot = callChecked('onTacticShoot');
  const rEarlyGoal = callChecked('testSubmitCorrect');
  maxSteps = Math.max(maxSteps, rPass1.steps || 0, rSetShoot.steps || 0, rEarlyGoal.steps || 0);
  assert.equal(rEarlyGoal.value.homeGoals, 2, 'Choosing Shoot/Free-Kick at step 1 must allow immediate strike');

  // 3. Wrong answer triggers counter-attack DEFEND! without dead-stopping flow -> next right answer triggers SAVE!
  const possBeforeMiss = rEarlyGoal.value.possession;
  const rWrong = callChecked('testSubmitWrong');
  maxSteps = Math.max(maxSteps, rWrong.steps || 0);
  assert.equal(rWrong.value.attackStep, -1, 'Miss should trigger counter-attack save challenge');
  assert.ok(rWrong.value.possession < possBeforeMiss, 'Miss should lower possession %');
  assert.equal(engine.vars.tv_tag, 'DEFEND!');
  const rSave = callChecked('testSubmitCorrect');
  maxSteps = Math.max(maxSteps, rSave.steps || 0);
  assert.equal(engine.vars.tv_tag, 'SAVE!', 'Solving save challenge should trigger goalkeeper save');

  // 4. 90' Injury-Time Burst & Finish League Match -> +3 league points for 2-0 win
  const rInj = callChecked('testTriggerInjuryTime');
  maxSteps = Math.max(maxSteps, rInj.steps || 0);
  assert.equal(rInj.value.injuryActive, true, 'Clock reaching 90m must trigger Injury-Time Burst');
  assert.ok(String(engine.vars.clock_txt).startsWith("90'+"), `Expected 90'+ clock label, got ${engine.vars.clock_txt}`);
  const rFt = callChecked('testFinishMatch');
  maxSteps = Math.max(maxSteps, rFt.steps || 0);
  assert.equal(rFt.value.ftOpen, 1, 'Full-time overlay should open on match finish');
  assert.equal(rFt.value.leaguePts, 3, `Expected 3 league points for win, got ${rFt.value.leaguePts}`);

  // 5. Switch to International Friendly mode
  const rNat = callChecked('onNationPick', '1'); // BRA
  const rIntl = callChecked('onPlayFriendly');
  maxSteps = Math.max(maxSteps, rNat.steps || 0, rIntl.steps || 0);
  assert.equal(callChecked('getMatchState').value.compMode, 'friendly', 'Expected friendly competition mode');

  // 6. Training Ground mode: wrong answer shows COACH TIP, never concedes or enters DEFEND!
  const rTrain = callChecked('onPlayTraining');
  const rTrainMiss = callChecked('testSubmitWrong');
  const rTrainHint = callChecked('onTacticShoot');
  maxSteps = Math.max(maxSteps, rTrain.steps || 0, rTrainMiss.steps || 0, rTrainHint.steps || 0);
  assert.equal(rTrainMiss.value.compMode, 'training');
  assert.equal(rTrainMiss.value.awayGoals, 0, 'Training Ground must never concede goals');
  assert.notEqual(rTrainMiss.value.attackStep, -1, 'Training Ground must not trigger DEFEND! turnover');
  assert.equal(engine.vars.tv_tag, 'COACH TIP');

  // 7. Timed Penalty Shootout mode: aim corner + strike advances shootout round
  const rPen = callChecked('onPlayPenalties');
  const rAim = callChecked('onTacticShoot');
  const rKick = callChecked('testSubmitCorrect');
  maxSteps = Math.max(maxSteps, rPen.steps || 0, rAim.steps || 0, rKick.steps || 0);
  assert.equal(rKick.value.compMode, 'penalties');
  assert.equal(rKick.value.penRound, 1, 'Penalty strike must resolve round 1');
  assert.equal(engine.vars.pen_vis, 1, 'Penalty scorebug strip should be visible');

  // 8. SEND / Accessibility toggles: High Contrast, Reduced Motion, Audio Cues
  const rHc = callChecked('onToggleHighContrast');
  const rRm = callChecked('onToggleReducedMotion');
  const rSfx = callChecked('onToggleAudio');
  maxSteps = Math.max(maxSteps, rHc.steps || 0, rRm.steps || 0, rSfx.steps || 0);
  assert.equal(engine.vars.hc_mode, 1, 'High Contrast toggle should enable hc_mode');
  assert.equal(engine.vars.rm_mode, 1, 'Reduced Motion toggle should enable rm_mode');
  assert.equal(engine.vars.sfx_on, 0, 'Audio Cues toggle should mute sfx_on');

  // 9. Pure-Numpad MTC Mode: hides 4 choices, blocks onChoiceClick, requires explicit Enter (↵ GO)
  const rBackLeague = callChecked('onPlayLeague');
  const rMtcOn = callChecked('onToggleMtcMode');
  maxSteps = Math.max(maxSteps, rBackLeague.steps || 0, rMtcOn.steps || 0);
  assert.equal(engine.vars.mtc_mode, 1, 'MTC toggle should enable mtc_mode');
  const stBeforeMtc = callChecked('getMatchState').value;
  // Clicking a choice button must be ignored in MTC strict mode
  callChecked('onChoiceClick', '0');
  assert.equal(callChecked('getMatchState').value.attackStep, stBeforeMtc.attackStep, 'Choice clicks must be ignored in Pure-Numpad MTC mode');
  // Typing exact digits must NOT auto-submit until Enter is pressed
  const ansDigits = String(stBeforeMtc.curAns);
  for (let i = 0; i < ansDigits.length; i++) {
    callChecked('onDigit', ansDigits[i]);
  }
  assert.equal(engine.vars.typed_txt, ansDigits, 'Typed digits should buffer visibly in MTC mode');
  assert.equal(callChecked('getMatchState').value.attackStep, stBeforeMtc.attackStep, 'MTC mode must wait for explicit Enter before submitting');
  const rMtcEnter = callChecked('onEnter');
  maxSteps = Math.max(maxSteps, rMtcEnter.steps || 0);
  assert.equal(callChecked('getMatchState').value.attackStep, stBeforeMtc.attackStep + 1, 'Pressing Enter in MTC mode must submit buffered answer and advance play');

  // 10. Inverse Division Toggle (× / ÷): serves exact inverse division facts & solves cleanly
  const rDivOn = callChecked('onToggleDivision');
  maxSteps = Math.max(maxSteps, rDivOn.steps || 0);
  const stDiv = callChecked('getMatchState').value;
  assert.equal(stDiv.divMode, 1, 'Inverse Division toggle should enable divMode');
  assert.equal(stDiv.curOp, 'div', 'Enabling Inverse Division should immediately surface a division prompt');
  assert.equal(stDiv.curAns, stDiv.curB, 'Inverse division answer must equal exact quotient curB');
  assert.ok(String(engine.vars.q_txt).includes('÷'), `Expected division prompt with ÷, got ${engine.vars.q_txt}`);
  const divDigits = String(stDiv.curAns);
  for (let i = 0; i < divDigits.length; i++) {
    callChecked('onDigit', divDigits[i]);
  }
  const rDivSubmit = callChecked('onEnter');
  maxSteps = Math.max(maxSteps, rDivSubmit.steps || 0);
  assert.equal(callChecked('getMatchState').value.attackStep, stDiv.attackStep + 1, 'Solving inverse division via MTC numpad + Enter must advance attack');

  // 11. Maths Challenge Modes (+/−, Biggest Fraction, KS Mix) & Key Stage Selector (KS1–KS4)
  const rAddSub = callChecked('onSelectTopic', '2');
  maxSteps = Math.max(maxSteps, rAddSub.steps || 0);
  const stAddSub = callChecked('getMatchState').value;
  assert.equal(stAddSub.mathTopic, 'addsub', 'Selecting topic 2 should activate Add & Subtract (+/−)');
  assert.equal(stAddSub.curIsChoiceOnly, 0, 'Add & Subtract numeric questions should allow MTC numpad');
  assert.ok(String(stAddSub.curPrompt).includes('+') || String(stAddSub.curPrompt).includes('−'), `Expected +/− prompt, got ${stAddSub.curPrompt}`);
  assert.equal(new Set(stAddSub.curChoices.map(String)).size, 4, 'Add & Subtract must present 4 unique choices');
  assert.ok(stAddSub.curChoices.map(String).includes(String(stAddSub.curAns)), 'Add & Subtract choices must contain the exact answer');
  const rAddSubSolve = callChecked('testSubmitCorrect');
  maxSteps = Math.max(maxSteps, rAddSubSolve.steps || 0);

  // Biggest / Smallest Fraction mode must auto-switch MTC numpad off (show_numpad === 0) and accept 1–4 choice keys
  const rFrac = callChecked('onSelectTopic', '3');
  maxSteps = Math.max(maxSteps, rFrac.steps || 0);
  const stFrac = callChecked('getMatchState').value;
  assert.equal(stFrac.mathTopic, 'fractions', 'Selecting topic 3 should activate Biggest Fraction mode');
  assert.equal(stFrac.curIsChoiceOnly, 1, 'Fraction comparisons must mark curIsChoiceOnly = 1');
  assert.equal(engine.vars.show_numpad, 0, 'Choice-only fraction questions must hide MTC numpad so user is never trapped');
  assert.equal(new Set(stFrac.curChoices.map(String)).size, 4, 'Fraction comparison must provide 4 distinct choices');
  const fracSlot = stFrac.curChoices.findIndex((c: any) => String(c) === String(stFrac.curAns));
  assert.ok(fracSlot >= 0 && fracSlot < 4, 'Fraction comparison answer must match one of the 4 choice slots');
  const fracStepBefore = stFrac.attackStep;
  const rFracKey = callChecked('onDigit', String(fracSlot + 1));
  maxSteps = Math.max(maxSteps, rFracKey.steps || 0);
  const stAfterFrac = callChecked('getMatchState').value;
  assert.ok(stAfterFrac.attackStep !== fracStepBefore || stAfterFrac.homeGoals > stFrac.homeGoals, 'Pressing matching 1–4 key on choice-only fraction question must resolve play');

  // Key Stage Mixed Challenge across KS1, KS2, KS3, and KS4
  const rKsMix = callChecked('onSelectTopic', '4');
  maxSteps = Math.max(maxSteps, rKsMix.steps || 0);
  assert.equal(callChecked('getMatchState').value.mathTopic, 'ks-mix', 'Selecting topic 4 should activate Key Stage Mix');
  for (const ks of [1, 2, 3, 4]) {
    const rKs = callChecked('onSelectKeyStage', String(ks));
    maxSteps = Math.max(maxSteps, rKs.steps || 0);
    assert.equal(callChecked('getMatchState').value.ksLevel, ks, `Key Stage selector should switch to KS${ks}`);
    assert.equal(engine.vars.ks_btn_lbl, `KS${ks}`, `HUD Key Stage button label should reflect KS${ks}`);
    for (let sample = 0; sample < 12; sample++) {
      const st = callChecked('getMatchState').value;
      assert.ok(st.curPrompt && !String(st.curPrompt).includes('NaN') && !String(st.curPrompt).includes('undefined'), `KS${ks} prompt invalid: ${st.curPrompt}`);
      assert.ok(st.curHint && !String(st.curHint).includes('NaN') && !String(st.curHint).includes('undefined'), `KS${ks} hint invalid: ${st.curHint}`);
      assert.equal(st.curChoices.length, 4, `KS${ks} must always expose 4 choices`);
      assert.equal(new Set(st.curChoices.map(String)).size, 4, `KS${ks} choices must be unique: ${JSON.stringify(st.curChoices)}`);
      assert.ok(st.curChoices.map(String).includes(String(st.curAns)), `KS${ks} choices ${JSON.stringify(st.curChoices)} missing answer ${st.curAns}`);
      const rSolve = callChecked('testSubmitCorrect');
      maxSteps = Math.max(maxSteps, rSolve.steps || 0);
    }
  }
  const rCycKs = callChecked('onCycleKeyStage');
  const rCycTop = callChecked('onCycleTopic');
  maxSteps = Math.max(maxSteps, rCycKs.steps || 0, rCycTop.steps || 0);
  assert.equal(callChecked('getMatchState').value.ksLevel, 1, 'Cycling Key Stage past KS4 should wrap to KS1');
  assert.equal(callChecked('getMatchState').value.mathTopic, 'mul', 'Cycling Maths Challenge past KS Mix should wrap to Times Tables');

  assert.ok(maxSteps <= STEP_CEILING, `Times Table Football Stars step count ${maxSteps} exceeded ceiling ${STEP_CEILING}`);
  return {
    maxObservedSteps: maxSteps,
    farDeg: Math.round(farGeom.value.openDeg),
    closeDeg: Math.round(closeGeom.value.openDeg),
    goals: afterGoal.homeGoals,
  };
}

function testScriptedBootAndLanguageSyncContract(ASTScriptVM: any, resetRng: (seed: number) => void) {
  // 1. Static lifecycle invariants: preload ensureScriptVm & never call resetVars() right after mountSceneAsset
  const loaderSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-loader.js'), 'utf8');
  const engineSrc = fs.readFileSync(path.join(ROOT, 'static/player/ast-engine.js'), 'utf8');
  assert.match(loaderSrc, /ensureScriptVm/, 'ast-loader.js must preload ASTScriptVM before mountSceneAsset');
  assert.doesNotMatch(
    loaderSrc,
    /this\.mountSceneAsset\([^\n]*\);\s*this\.resetVars\(\);/,
    'ast-loader.js must not call resetVars() immediately after mountSceneAsset (wipes script onInit state)'
  );
  assert.doesNotMatch(
    engineSrc,
    /this\.mountSceneAsset\([^\n]*\);\s*\}\s*this\.resetVars\(\);/,
    'ast-engine.js loadScene must not call resetVars() after mountSceneAsset when container is mounted'
  );
  assert.match(
    engineSrc,
    /this\.scriptVm\.reset\(\)/,
    'ast-engine.js resetVars() must keep mounted scriptVm state synced on standalone reset'
  );

  // 2. Runtime regression: TT Soccer Stars opening question must survive SET_LANGUAGE ('en'/'es') without reverting to static placeholders ("6 × 7 = ?" / "42")
  resetRng(0x50cce201);
  const { engine, callChecked } = mountGameCartridge(ASTScriptVM, 'times-tables-football');
  const opening = callChecked('getMatchState').value;
  const displayedChoices = [
    String(engine.vars.a0_txt),
    String(engine.vars.a1_txt),
    String(engine.vars.a2_txt),
    String(engine.vars.a3_txt),
  ];
  const answerIdx = displayedChoices.indexOf(String(opening.curAns));
  assert.ok(answerIdx >= 0, `Opening answer ${opening.curAns} must appear in displayed choices [${displayedChoices.join(', ')}]`);

  // Execute real ASTVectorPlayerEngine.prototype.translateInStageLabels against mock SVG <text> nodes
  const makeMockTextNode = (id: string, liveText: string, staleOrig?: string) => {
    const attrs: Record<string, string> = { id };
    if (staleOrig !== undefined) attrs['data-i18n-orig'] = staleOrig;
    return {
      id,
      textContent: liveText,
      getAttribute: (k: string) => (Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null),
      setAttribute: (k: string, v: string) => { attrs[k] = String(v); },
      closest: () => null,
    };
  };

  const qNode = makeMockTextNode('question-txt', String(engine.vars.q_txt), '6 × 7 = ?');
  const ansNodes = displayedChoices.map((txt, idx) => makeMockTextNode(`ans-${idx}-label`, txt, '42'));
  const staticNode = makeMockTextNode('static-vel-label', 'VELOCITY');
  const allNodes = [qNode, ...ansNodes, staticNode];

  const engineCtx: any = {
    window: { __astI18nPacks: {} },
    document: {},
    console,
    Math,
    Object,
    Array,
    Set,
    Map,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    JSON,
    Date,
    Float32Array,
    Uint8Array,
    Int32Array,
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    setTimeout: () => 0,
    clearTimeout: () => {},
    encodeURIComponent,
  };
  engineCtx.globalThis = engineCtx;
  engineCtx.self = engineCtx;
  vm.createContext(engineCtx);
  vm.runInContext(engineSrc, engineCtx, { filename: 'static/player/ast-engine.js' });
  const EngineCtor = engineCtx.ASTVectorPlayerEngine || engineCtx.window.ASTVectorPlayerEngine;
  assert.equal(typeof EngineCtor?.prototype?.translateInStageLabels, 'function', 'ASTVectorPlayerEngine.translateInStageLabels must exist');

  const fakePlayer = {
    container: { querySelectorAll: (sel: string) => (sel === 'text' ? allNodes : []) },
    currentLang: 'en',
    activeBindings: [
      { node: qNode, attr: 'textContent' },
      ...ansNodes.map((n) => ({ node: n, attr: 'textContent' })),
    ],
    activeLedgers: [],
  };

  // Simulate host SET_LANGUAGE('en') right after boot
  EngineCtor.prototype.translateInStageLabels.call(fakePlayer);
  assert.equal(qNode.textContent, String(engine.vars.q_txt), 'SET_LANGUAGE(en) must not revert #question-txt to stale placeholder "6 × 7 = ?"');
  for (let i = 0; i < 4; i++) {
    assert.equal(ansNodes[i].textContent, displayedChoices[i], `SET_LANGUAGE(en) must not revert #ans-${i}-label to stale placeholder "42"`);
  }

  // Simulate switching to Spanish and back to English: static labels translate, dynamic bound labels stay intact
  fakePlayer.currentLang = 'es';
  EngineCtor.prototype.translateInStageLabels.call(fakePlayer);
  assert.equal(staticNode.textContent, 'VELOCIDAD', 'Static SVG <text> labels must still translate to Spanish');
  assert.equal(qNode.textContent, String(engine.vars.q_txt), 'Dynamic #question-txt must remain untouched during Spanish sync');

  fakePlayer.currentLang = 'en';
  EngineCtor.prototype.translateInStageLabels.call(fakePlayer);
  assert.equal(staticNode.textContent, 'VELOCITY', 'Static SVG <text> labels must restore cleanly to English');

  // Verify clicking the preserved displayed choice wins the opening step cleanly
  const matchingSlot = ansNodes.findIndex((n) => n.textContent === String(opening.curAns));
  assert.equal(matchingSlot, answerIdx, 'Preserved choice button slot must still hold the opening answer');
  callChecked('onChoiceClick', String(matchingSlot));
  const afterOpening = callChecked('getMatchState').value;
  assert.equal(afterOpening.attackStep, opening.attackStep + 1, 'Clicking the displayed opening answer must advance the opening attack step');

  // 3. S-expression comment stripping & 4-mode ai-difficulty cycle across Backgammon, Chess, and Draughts (.ast & .astb)
  const parseCtx: any = {
    window: {},
    console,
    Math,
    Object,
    Array,
    Set,
    Map,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    JSON,
    Date,
    Float32Array,
    Uint8Array,
    Int32Array,
    DataView,
    TextDecoder,
    performance: { now: () => 0 },
  };
  parseCtx.globalThis = parseCtx;
  parseCtx.self = parseCtx;
  vm.createContext(parseCtx);
  for (const f of ['ast-expr.js', 'ast-bytecode-decoder.js', 'ast-parser-gestures.js', 'ast-parser-ext.js', 'ast-parser.js', 'site-gestures-profile.js']) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'static/player', f), 'utf8'), parseCtx, { filename: f });
  }
  const parseAstFn = parseCtx.parseAst || parseCtx.window.parseAst;
  const decompileFn = parseCtx.decompileBytecode || parseCtx.window.decompileBytecode;
  const compileAstFn = parseCtx.compileAstFn || parseCtx.window.compileAstFn;
  const Profile = parseCtx.ASTGesturesProfile || parseCtx.window.ASTGesturesProfile;
  const prof = Profile.createDefaultProfile();

  for (const slug of ['backgammon', 'chess', 'draughts']) {
    const astText = fs.readFileSync(path.join(ROOT, 'static/cartridges', `${slug}.ast`), 'utf8');
    const astbBuf = fs.readFileSync(path.join(ROOT, 'static/bytecode', `${slug}.astb`));
    const astbAb = astbBuf.buffer.slice(astbBuf.byteOffset, astbBuf.byteOffset + astbBuf.byteLength);

    for (const [kind, scene] of [['ast', parseAstFn(astText)], ['astb', decompileFn(astbAb)]] as const) {
      const diffSkills = (scene.skills || []).filter((s: any) => s && s.id === 'ai-difficulty');
      assert.equal(
        diffSkills.length,
        1,
        `${slug}.${kind} must have exactly 1 ai-difficulty skill (found ${diffSkills.length}; comments must not leak :use-skill)`
      );
      const gHost: any = { playerProfile: prof, ...Profile, engine: { scene, vars: {}, compileAstFn } };
      const cache = Profile._getSceneGestureCache.call(gHost, scene);
      const clickHandlers = cache.all.filter((g: any) => g.type === 'clickable' && g.target === '#btn-difficulty');
      const keyHandlers = cache.all.filter((g: any) => g.type === 'key' && g.code === 'KeyD');
      assert.equal(clickHandlers.length, 1, `${slug}.${kind} must have exactly 1 #btn-difficulty click handler (found ${clickHandlers.length})`);
      assert.equal(keyHandlers.length, 1, `${slug}.${kind} must have exactly 1 KeyD handler (found ${keyHandlers.length})`);

      // Simulate 4 clicks starting at ai_level=2 (MED): must cycle 2 -> 3 (HARD) -> 0 (2P) -> 1 (EASY) -> 2 (MED)
      const valFn = compileAstFn(clickHandlers[0].valExpr);
      let lvl = 2;
      const visited: number[] = [];
      for (let click = 0; click < 4; click++) {
        for (const h of clickHandlers) {
          lvl = compileAstFn(h.valExpr)(0, { ai_level: lvl });
        }
        visited.push(lvl);
      }
      assert.deepEqual(
        visited,
        [3, 0, 1, 2],
        `${slug}.${kind} #btn-difficulty must cycle MED(2)->HARD(3)->2P(0)->EASY(1)->MED(2), got [${visited.join(',')}]`
      );
      assert.equal(typeof valFn, 'function');
    }
  }
}

function main() {
  console.log('🧪 Running Deterministic Board-Game VM, Pure S-Expr & BSL Gesture-Queue Regression Suite...');
  const { ASTScriptVM, resetRng } = loadVmRuntime();

  const chess = testChess(ASTScriptVM, resetRng);
  console.log(
    `   ✅ Chess VM (seeded): openingHint=${chess.openingHintSteps}, hardAI=${chess.hardAiSteps}, midHint=${chess.midHintSteps}, max=${chess.maxObservedSteps}/${STEP_CEILING} steps (0 errors)`
  );

  const draughts = testDraughts(ASTScriptVM, resetRng);
  console.log(
    `   ✅ Draughts VM (seeded): openingHint=${draughts.openingHintSteps}, hardAI=${draughts.hardAiSteps}, midHint=${draughts.midHintSteps}, max=${draughts.maxObservedSteps}/${STEP_CEILING} steps (0 errors)`
  );

  const backgammon = testBackgammon(ASTScriptVM, resetRng);
  console.log(
    `   ✅ Backgammon VM (seeded): openingHint=${backgammon.openingHintSteps}, doublesHint=${backgammon.doublesHintSteps}, hardAiDoubles=${backgammon.hardAiDoublesSteps}, max=${backgammon.maxObservedSteps}/${STEP_CEILING} steps (0 errors)`
  );

  const cribbage = testCribbage(ASTScriptVM, resetRng);
  console.log(
    `   ✅ Cribbage VM (seeded): 29-pt/24-pt/crib-flush/pegging + full round passed, scores=${cribbage.scores.p}-${cribbage.scores.a}, max=${cribbage.maxObservedSteps}/${STEP_CEILING} steps (0 errors)`
  );

  const football = testTimesTablesFootball(ASTScriptVM, resetRng);
  console.log(
    `   ✅ Times Table Football Stars VM (seeded): FIFA angle ${football.farDeg}°->${football.closeDeg}°, goal/save/league+3/friendly passed, max=${football.maxObservedSteps}/${STEP_CEILING} steps (0 errors)`
  );

  // Deterministic headless playthrough of Pixel Crypt Quest
  resetRng(4242);
  const { engine: cryptEngine, callChecked: cryptCall } = mountGameCartridge(ASTScriptVM, 'pixel-crypt-quest');
  const getState = () => cryptCall('getQuestState').value;
  let st = getState();
  assert.equal(st.roomIdx, 0, 'Pixel Crypt Quest must start in Room 0');
  assert.equal(st.hx, 2, 'Hero must start at x=2');
  assert.equal(st.hy, 5, 'Hero must start at y=5');
  // Walk to Rune Chest #1 at (5, 2): R×3 then U×3
  for (let i = 0; i < 3; i++) cryptCall('onMove', 'R');
  for (let i = 0; i < 3; i++) cryptCall('onMove', 'U');
  st = getState();
  assert.equal(st.lockActive, true, 'Stepping on Rune Chest #1 at (5,2) must open Rune Lock');
  cryptCall('onAnswerLock', String(st.lockCorrectIdx));
  st = getState();
  assert.equal(st.lockActive, false, 'Answering correctly must unlock Rune Chest #1');
  assert.equal(st.score, 150, 'Unlocking Rune Chest #1 must award +150 pts');
  // Walk back to corridor y=5, grab bonus gem at (10,5), then Rune Chest #2 at (14,8)
  for (let i = 0; i < 3; i++) cryptCall('onMove', 'D');
  for (let i = 0; i < 9; i++) cryptCall('onMove', 'R');
  for (let i = 0; i < 3; i++) cryptCall('onMove', 'D');
  st = getState();
  assert.equal(st.lockActive, true, 'Stepping on Rune Chest #2 at (14,8) must open Rune Lock');
  cryptCall('onAnswerLock', String(st.lockCorrectIdx));
  st = getState();
  assert.equal(st.doorOpen, true, 'Claiming both keys must open the Room 1 Portal');
  assert.ok(String(cryptEngine.vars.roomMap).includes('8'), 'Opening portal must update tilemap var with open portal tile 8');
  // Enter Portal at (18,5) -> advances to Room 2
  for (let i = 0; i < 3; i++) cryptCall('onMove', 'U');
  for (let i = 0; i < 4; i++) cryptCall('onMove', 'R');
  st = getState();
  assert.equal(st.roomIdx, 1, 'Entering open portal must advance to Room 2 (Emerald Moat)');
  assert.equal(st.score, 650, 'Score must reflect 2 keys (300) + gem (100) + room clear (250)');
  console.log(
    `   ✅ Pixel Crypt Quest VM (seeded): rune locks, bonus gem, live tilemap portal unlock & Room 2 transition passed, score=${st.score} (0 errors)`
  );

  testScriptedBootAndLanguageSyncContract(ASTScriptVM, resetRng);
  console.log('   ✅ Scripted Boot & SET_LANGUAGE Sync: ensureScriptVm preload + zero warm-boot wipe + TT Soccer Stars opening answer preserved');

  const corpus = testPureSexprCartridgesAndPromptSpecs();
  console.log(
    `   ✅ Pure S-Expr Corpus: ${corpus.pureSexprCount}/${corpus.totalCartridges} pure S-expr cartridges clean + SVG-paired; prompt-specs=${corpus.promptSpecCount} (~${corpus.avgPromptSpecTokens} tokens avg)`
  );

  testBslUserActivationFallbackContract();
  console.log('   ✅ BSL Avatar: userActivation guard + 12s TTL + route/reset/swap queue clear + disconnect cleanup verified');

  console.log('\n🎉 SUCCESS: All deterministic board-game VM, cartridge S-expr, and BSL lifecycle checks passed!');
}

main();
