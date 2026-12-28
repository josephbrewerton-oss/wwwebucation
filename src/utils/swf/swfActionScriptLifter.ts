/**
 * src/utils/swf/swfActionScriptLifter.ts
 *
 * General-purpose AVM1 ActionScript -> Native Safe Mini-JS (:script ...) Lifter.
 * Statically compiles clean, self-contained AVM1 statements (DoAction frame logic,
 * onEnterFrame loops, onClipEvent handlers, eventHandlers, conditional branches,
 * and keyboard/click scripts) into capability-sandboxed Mini-JS executed by
 * Lumina's lazy ASTScriptVM (static/player/ast-script-vm.js) with zero SWF VM
 * payload and zero eval/DOM access.
 *
 * Honest bailout invariant: if ANY statement, expression, opcode, or target label
 * cannot be statically lifted with exact semantics, returns { lifted: false } so
 * swfIntentLifter retains (:swf-vm "...") cleanly.
 */

import {
  mapFlashKeyCode,
  mapSwfButtonKeyCode,
  sanitizeAstIdent,
} from './swfBinaryReader';
import type {
  Avm1LiftedStatement,
  SwfActionRecord,
  SwfClipAction,
  SwfParsedStageContext,
} from './swfTypes';

export interface SwfTrackScriptTarget {
  domId: string;
  firstActiveFrame: number;
  activeFrames: number[];
  clipActions: SwfClipAction[];
}

export interface SwfLiftedPoolBinding {
  poolId: string;
  spawnOriginActor?: string;
  defaultX: number;
  defaultY: number;
}

export interface SwfActionScriptLiftInput {
  ctx: SwfParsedStageContext;
  entryFrame: number;
  totalFrames: number;
  playableFrameCount: number;
  trackTargets: SwfTrackScriptTarget[];
  /** When true, startDrag/stopDrag are delegated to (:use-skill "stage-drop-zone") while hitTest/score logic runs natively in (:script). */
  allowDragDropCoexist?: boolean;
  /** Map from sanitized poolBase -> native :entity-pool binding when attachMovie/duplicateMovieClip pools are lifted natively. */
  liftedPools?: Map<string, SwfLiftedPoolBinding>;
  /** Pool position vars (e.g. bullet_x, bullet_y) whose constant velocity is integrated directly by native :entity-pool. */
  liftedPoolVelocityVars?: Set<string>;
  /** Exact hitTest `when` guard expressions already delegated to native (:collide ...) rules. */
  liftedCollisionWhenKeys?: Set<string>;
}

export interface SwfActionScriptLiftResult {
  lifted: boolean;
  reason?: string;
  scriptCode: string;
  scriptAst: string;
  scriptGestures: string[];
  referencedVars: string[];
  statementCount: number;
  handlerCount: number;
  timerCount: number;
  liftedButtonIds: number[];
  liftedCapabilities: string[];
  classroomPatterns: string[];
}

const MAX_LIFTED_SCRIPT_CHARS = 24000;
const FORBIDDEN_IDENTS = new Set([
  '__proto__',
  'prototype',
  'constructor',
  'window',
  'document',
  'globalThis',
  'self',
  'eval',
  'Function',
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'localStorage',
  'sessionStorage',
  'indexedDB',
]);

type SExprNode =
  | { kind: 'num'; value: number }
  | { kind: 'str'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'sym'; name: string }
  | { kind: 'list'; items: SExprNode[] };

function escapeSingleJsString(s: string): string {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
}

function escapeAstScriptLiteral(code: string): string {
  // ast-parser.js unescapes \\ and \" inside (:script "...") while keeping real newlines intact
  return code.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function tokenizeSExpr(src: string): string[] | null {
  const tokens: string[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push(ch);
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let out = quote;
      i++;
      let closed = false;
      while (i < n) {
        const c = src[i];
        if (c === '\\' && i + 1 < n) {
          out += c + src[i + 1];
          i += 2;
          continue;
        }
        out += c;
        i++;
        if (c === quote) {
          closed = true;
          break;
        }
      }
      if (!closed) return null;
      tokens.push(out);
      continue;
    }
    let start = i;
    while (i < n && !/[\s()]/.test(src[i])) i++;
    tokens.push(src.slice(start, i));
  }
  return tokens;
}

function parseSExpr(src: string): SExprNode | null {
  const trimmed = String(src || '').trim();
  if (!trimmed) return null;
  const tokens = tokenizeSExpr(trimmed);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const parseNode = (depth: number): SExprNode | null => {
    if (depth > 32 || pos >= tokens.length) return null;
    const tok = tokens[pos++];
    if (tok === ')') return null;
    if (tok === '(') {
      const items: SExprNode[] = [];
      while (pos < tokens.length && tokens[pos] !== ')') {
        const child = parseNode(depth + 1);
        if (!child) return null;
        items.push(child);
      }
      if (pos >= tokens.length || tokens[pos] !== ')') return null;
      pos++;
      return { kind: 'list', items };
    }
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
      const inner = tok.slice(1, -1).replace(/\\(["'\\])/g, '$1');
      return { kind: 'str', value: inner };
    }
    if (tok === 'true') return { kind: 'bool', value: true };
    if (tok === 'false') return { kind: 'bool', value: false };
    if (/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(tok)) {
      const num = Number(tok);
      if (Number.isFinite(num)) return { kind: 'num', value: num };
    }
    return { kind: 'sym', name: tok };
  };

  const root = parseNode(0);
  if (!root || pos !== tokens.length) return null;
  return root;
}

function isSafeVarIdent(name: string): boolean {
  if (!name || FORBIDDEN_IDENTS.has(name)) return false;
  return /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name);
}

/**
 * Translates an AVM1-lifted Lumina S-expression into a safe Mini-JS expression
 * targeting ASTScriptVM (using `_n('var')` for numeric reads and `_v('var')` for raw reads).
 * Returns null if any operator or token is unsupported.
 */
export function sexprToSafeJs(
  expr: string,
  referencedVars: Set<string>,
  preferNumeric = false
): string | null {
  const ast = parseSExpr(expr);
  if (!ast) return null;

  const compile = (node: SExprNode, numericCtx: boolean): string | null => {
    if (node.kind === 'num') return String(node.value);
    if (node.kind === 'bool') return node.value ? 'true' : 'false';
    if (node.kind === 'str') return `'${escapeSingleJsString(node.value)}'`;
    if (node.kind === 'sym') {
      if (node.name === 'pi' || node.name === 'PI') return 'Math.PI';
      if (!isSafeVarIdent(node.name)) return null;
      referencedVars.add(node.name);
      return numericCtx
        ? `_n('${escapeSingleJsString(node.name)}')`
        : `_v('${escapeSingleJsString(node.name)}')`;
    }

    const items = node.items;
    if (items.length === 0 || items[0].kind !== 'sym') return null;
    const op = items[0].name;
    const args = items.slice(1);

    // Arithmetic operators
    if (op === '+' || op === '-' || op === '*' || op === '/' || op === '%') {
      if (op === '-' && args.length === 1) {
        const a = compile(args[0], true);
        return a ? `(-(${a}))` : null;
      }
      if (args.length < 2) return null;
      const compiled: string[] = [];
      for (const a of args) {
        const c = compile(a, true);
        if (!c) return null;
        compiled.push(c);
      }
      if (op === '/' || op === '%') {
        if (compiled.length !== 2) return null;
        return op === '/'
          ? `((${compiled[1]}) === 0 ? 0 : ((${compiled[0]}) / (${compiled[1]})))`
          : `((${compiled[1]}) === 0 ? 0 : ((${compiled[0]}) % (${compiled[1]})))`;
      }
      return `(${compiled.join(` ${op} `)})`;
    }

    // String concatenation
    if (op === 'concat' || op === 'str') {
      if (args.length === 0) return "''";
      const parts: string[] = [];
      for (const a of args) {
        const c = compile(a, false);
        if (!c) return null;
        parts.push(`String(${c})`);
      }
      return `(${parts.join(' + ')})`;
    }

    // Equality & ordering comparisons
    if (op === '=' || op === '==' || op === '!=') {
      if (args.length !== 2) return null;
      const hasNum = args[0].kind === 'num' || args[1].kind === 'num';
      const a = compile(args[0], hasNum);
      const b = compile(args[1], hasNum);
      if (!a || !b) return null;
      const jsOp = op === '!=' ? '!==' : '===';
      return `(${a} ${jsOp} ${b})`;
    }
    if (op === '<' || op === '<=' || op === '>' || op === '>=') {
      if (args.length !== 2) return null;
      const a = compile(args[0], true);
      const b = compile(args[1], true);
      if (!a || !b) return null;
      return `(${a} ${op} ${b})`;
    }

    // Logical operators
    if (op === 'and' || op === '&&') {
      if (args.length === 0) return 'true';
      const parts: string[] = [];
      for (const a of args) {
        const c = compile(a, false);
        if (!c) return null;
        parts.push(c);
      }
      return `(${parts.join(' && ')})`;
    }
    if (op === 'or' || op === '||') {
      if (args.length === 0) return 'false';
      const parts: string[] = [];
      for (const a of args) {
        const c = compile(a, false);
        if (!c) return null;
        parts.push(c);
      }
      return `(${parts.join(' || ')})`;
    }
    if (op === 'not' || op === '!') {
      if (args.length !== 1) return null;
      const a = compile(args[0], false);
      return a ? `(!(${a}))` : null;
    }

    // Conditional ternary
    if (op === 'if') {
      if (args.length !== 3) return null;
      const cond = compile(args[0], false);
      const tVal = compile(args[1], numericCtx);
      const fVal = compile(args[2], numericCtx);
      if (!cond || !tVal || !fVal) return null;
      return `((${cond}) ? (${tVal}) : (${fVal}))`;
    }

    // Case expression: (case disc (v1 r1) (v2 r2) (else d))
    if (op === 'case') {
      if (args.length < 2) return null;
      const disc = compile(args[0], false);
      if (!disc) return null;
      let fallback = '0';
      const pairs: Array<{ test: string; res: string }> = [];
      for (let i = 1; i < args.length; i++) {
        const clause = args[i];
        if (clause.kind !== 'list' || clause.items.length !== 2) return null;
        if (clause.items[0].kind === 'sym' && clause.items[0].name === 'else') {
          const fb = compile(clause.items[1], numericCtx);
          if (!fb) return null;
          fallback = fb;
        } else {
          const tv = compile(clause.items[0], false);
          const rv = compile(clause.items[1], numericCtx);
          if (!tv || !rv) return null;
          pairs.push({ test: tv, res: rv });
        }
      }
      let out = fallback;
      for (let i = pairs.length - 1; i >= 0; i--) {
        out = `(((${disc}) === (${pairs[i].test})) ? (${pairs[i].res}) : (${out}))`;
      }
      return out;
    }

    // Math & utility built-ins allowed inside ASTScriptVM
    const mathUnary = new Set(['abs', 'floor', 'ceil', 'round', 'sqrt', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'exp', 'log', 'sign']);
    if (mathUnary.has(op)) {
      if (args.length !== 1) return null;
      const a = compile(args[0], true);
      return a ? `Math.${op}(${a})` : null;
    }
    if (op === 'min' || op === 'max') {
      if (args.length < 2) return null;
      const parts: string[] = [];
      for (const a of args) {
        const c = compile(a, true);
        if (!c) return null;
        parts.push(c);
      }
      return `Math.${op}(${parts.join(', ')})`;
    }
    if (op === 'pow' || op === 'atan2') {
      if (args.length !== 2) return null;
      const a = compile(args[0], true);
      const b = compile(args[1], true);
      return a && b ? `Math.${op}(${a}, ${b})` : null;
    }
    if (op === 'clamp' || op === 'lerp') {
      if (args.length !== 3) return null;
      const a = compile(args[0], true);
      const b = compile(args[1], true);
      const c = compile(args[2], true);
      return a && b && c ? `${op}(${a}, ${b}, ${c})` : null;
    }
    if (op === 'random' || op === 'rand') {
      if (args.length === 0) return 'Math.random()';
      if (args.length === 1) {
        const bound = compile(args[0], true);
        return bound ? `Math.floor(Math.random() * Math.max(1, (${bound})))` : null;
      }
      return null;
    }

    return null;
  };

  return compile(ast, preferNumeric);
}

function isRecordCleanForScriptLift(
  rec: SwfActionRecord | undefined,
  liftedPools?: Map<string, SwfLiftedPoolBinding>
): string | null {
  if (!rec) return null;
  if (rec.usesPreloaderApi) return 'avm1-preloader-api';
  if (rec.hasUnliftedBytecode) return 'avm1-unlifted-bytecode';
  const hasPool = (base?: string): boolean => {
    if (!base || !liftedPools || liftedPools.size === 0) return false;
    const key = sanitizeAstIdent(base);
    return liftedPools.has(key) || liftedPools.has(base);
  };
  if (rec.poolRequests && rec.poolRequests.length > 0) {
    if (!rec.poolRequests.every((pr) => hasPool(pr.poolBase))) {
      return 'avm1-dynamic-clip-spawning';
    }
  }
  const allStmts = [
    ...(rec.statements || []),
    ...(rec.enterFrameStatements || []),
    ...((rec.eventHandlers || []).flatMap((h) => h.statements || [])),
  ];
  for (const st of allStmts) {
    if (st.kind === 'spawnPool' || st.kind === 'removePool') {
      if (!hasPool(st.poolBase)) {
        return 'avm1-dynamic-clip-spawning';
      }
    }
  }
  return null;
}

function compileStatementToJs(
  st: Avm1LiftedStatement,
  labelMap: Map<string, number>,
  totalFrames: number,
  referencedVars: Set<string>,
  indent = '  ',
  liftedPools?: Map<string, SwfLiftedPoolBinding>
): string | null {
  const targetPfx = !st.targetPrefix || st.targetPrefix === '__root__' ? 'swf' : sanitizeAstIdent(st.targetPrefix);
  const frameVar = targetPfx === 'swf' ? 'swf_frame' : `${targetPfx}_frame`;
  const playVar = targetPfx === 'swf' ? 'swf_playing' : `${targetPfx}_playing`;

  let bodyLine: string | null = null;

  if (st.kind === 'setVar') {
    if (!st.varName || !isSafeVarIdent(st.varName) || !st.expr) return null;
    const rhsJs = sexprToSafeJs(st.expr, referencedVars, false);
    if (!rhsJs) return null;
    referencedVars.add(st.varName);
    bodyLine = `setVar('${escapeSingleJsString(st.varName)}', ${rhsJs});`;
  } else if (st.kind === 'stop') {
    referencedVars.add(playVar);
    bodyLine = `setVar('${escapeSingleJsString(playVar)}', 0);`;
  } else if (st.kind === 'play') {
    referencedVars.add(playVar);
    bodyLine = `setVar('${escapeSingleJsString(playVar)}', 1);`;
  } else if (st.kind === 'gotoFrame') {
    if (!st.frame || !Number.isFinite(st.frame)) return null;
    const f = Math.max(1, Math.min(Math.max(totalFrames, st.frame), Math.round(st.frame)));
    referencedVars.add(frameVar);
    referencedVars.add(playVar);
    bodyLine = `_goto('${escapeSingleJsString(frameVar)}', '${escapeSingleJsString(playVar)}', ${f}, ${st.play ? 1 : 0});`;
  } else if (st.kind === 'gotoLabel') {
    if (!st.label) return null;
    const targetFrame = labelMap.get(st.label) ?? labelMap.get(st.label.toLowerCase());
    if (!targetFrame) return null;
    referencedVars.add(frameVar);
    referencedVars.add(playVar);
    bodyLine = `_goto('${escapeSingleJsString(frameVar)}', '${escapeSingleJsString(playVar)}', ${targetFrame}, ${st.play ? 1 : 0});`;
  } else if (st.kind === 'nextFrame') {
    referencedVars.add(frameVar);
    referencedVars.add(playVar);
    bodyLine = `_goto('${escapeSingleJsString(frameVar)}', '${escapeSingleJsString(playVar)}', Math.min(${totalFrames}, _n('${escapeSingleJsString(frameVar)}') + 1), 0);`;
  } else if (st.kind === 'prevFrame') {
    referencedVars.add(frameVar);
    referencedVars.add(playVar);
    bodyLine = `_goto('${escapeSingleJsString(frameVar)}', '${escapeSingleJsString(playVar)}', Math.max(1, _n('${escapeSingleJsString(frameVar)}') - 1), 0);`;
  } else if (st.kind === 'spawnPool' && st.poolBase && liftedPools) {
    const key = sanitizeAstIdent(st.poolBase);
    const binding = liftedPools.get(key) || liftedPools.get(st.poolBase);
    if (!binding) return null;
    if (binding.spawnOriginActor) {
      const xVar = `${binding.spawnOriginActor}_x`;
      const yVar = `${binding.spawnOriginActor}_y`;
      referencedVars.add(xVar);
      referencedVars.add(yVar);
      bodyLine = `spawn('${escapeSingleJsString(binding.poolId)}', { x: _n('${escapeSingleJsString(xVar)}') || ${binding.defaultX}, y: _n('${escapeSingleJsString(yVar)}') || ${binding.defaultY} });`;
    } else {
      bodyLine = `spawn('${escapeSingleJsString(binding.poolId)}', { x: ${binding.defaultX}, y: ${binding.defaultY} });`;
    }
  } else if (st.kind === 'removePool' && st.poolBase && liftedPools) {
    const key = sanitizeAstIdent(st.poolBase);
    const binding = liftedPools.get(key) || liftedPools.get(st.poolBase);
    if (!binding) return null;
    bodyLine = `despawn('${escapeSingleJsString(binding.poolId)}');`;
  } else if (st.kind === 'startDrag' || st.kind === 'stopDrag') {
    // Pointer drag kinematics are owned declaratively by (:use-skill "stage-drop-zone") when coexist mode is enabled.
    return `${indent}/* ${st.kind} delegated to stage-drop-zone */`;
  } else {
    return null;
  }

  if (st.when) {
    const condJs = sexprToSafeJs(st.when, referencedVars, false);
    if (!condJs) return null;
    return `${indent}if (${condJs}) { ${bodyLine} }`;
  }

  return `${indent}${bodyLine}`;
}

function buildFramePresenceGuardJs(activeFrames: number[], playableFrameCount: number): string | null {
  if (playableFrameCount <= 1 || activeFrames.length === 0 || activeFrames.length >= playableFrameCount) {
    return null;
  }
  if (activeFrames.length === 1) return `curFrame === ${activeFrames[0]}`;
  return `(${activeFrames.map((f) => `curFrame === ${f}`).join(' || ')})`;
}

/**
 * Attempts to lift all AVM1 scripts in the SWF into a single pure native
 * capability-sandboxed (:script :id "swf-lifted-logic" ...) block + declarative gestures.
 */
export function liftAvm1ToNativeScript(input: SwfActionScriptLiftInput): SwfActionScriptLiftResult {
  const emptyFail = (reason: string): SwfActionScriptLiftResult => ({
    lifted: false,
    reason,
    scriptCode: '',
    scriptAst: '',
    scriptGestures: [],
    referencedVars: [],
    statementCount: 0,
    handlerCount: 0,
    timerCount: 0,
    liftedButtonIds: [],
    liftedCapabilities: [],
    classroomPatterns: [],
  });

  const {
    ctx,
    entryFrame,
    totalFrames,
    playableFrameCount,
    trackTargets,
    allowDragDropCoexist = false,
    liftedPools,
    liftedPoolVelocityVars,
    liftedCollisionWhenKeys,
  } = input;

  // Build label lookup map
  const labelMap = new Map<string, number>();
  for (const l of ctx.labels || []) {
    if (l && l.name && Number.isFinite(l.frame)) {
      labelMap.set(l.name, l.frame);
      labelMap.set(l.name.toLowerCase(), l.frame);
    }
  }

  // Verify sprite actions don't contain unlifted or side-effecting scripts (e.g. sprite constructor setVar / _root mutation)
  for (const sp of ctx.sprites.values()) {
    for (const ab of sp.actions) {
      const bad = isRecordCleanForScriptLift(ab, liftedPools);
      if (bad) return emptyFail(`sprite-${bad}`);
      if ((ab.enterFrameStatements && ab.enterFrameStatements.length > 0) || (ab.eventHandlers && ab.eventHandlers.length > 0)) {
        return emptyFail('sprite-imperative-handlers');
      }
      if ((ab.statements || []).some((st) => st.when || (st.kind !== 'stop' && st.kind !== 'play'))) {
        return emptyFail('sprite-frame-statements');
      }
    }
  }

  // Bail out if display-list frames use same-depth placement replacement (fresh MovieClip instance lifecycle)
  for (const frameSnap of ctx.timelineFrames || []) {
    for (const entry of frameSnap.entries.values()) {
      if (entry.placementGen && entry.placementGen > 0) {
        return emptyFail('placement-replacement-lifecycle');
      }
    }
  }

  const referencedVars = new Set<string>();
  const liftedCaps = new Set<string>();
  const classroomPatterns = new Set<string>();
  const allUsedKeyVars = new Set<string>();
  let hasGuardedStmt = false;
  let hasDragStmt = false;
  let hasHitTestGuard = false;
  let hasScoreUpdate = false;
  let hasQuizButton = false;
  let hasLiftedPoolStmt = false;
  const initLines: string[] = [];
  const tickLines: string[] = [];
  const timerDeclLines: string[] = [];
  const frameEnterBlocks = new Map<number, string[]>();
  const handlerBlocks: string[] = [];
  const scriptGestures: string[] = [];
  const liftedButtonIds: number[] = [];
  let statementCount = 0;
  let handlerSeq = 0;
  let timerCount = 0;

  const compileStmtChecked = (st: Avm1LiftedStatement, indent: string): string | null => {
    if ((st.kind === 'startDrag' || st.kind === 'stopDrag') && !allowDragDropCoexist) {
      return null;
    }
    if (st.kind === 'startDrag' || st.kind === 'stopDrag') {
      hasDragStmt = true;
    }
    if (st.when && st.when.includes('(abs (- ')) {
      hasHitTestGuard = true;
    }
    if (st.kind === 'setVar' && st.varName && /^(?:score|points|correct|attempts|lives|count|streak|timer|time_left|countdown)/i.test(st.varName)) {
      hasScoreUpdate = true;
    }
    if (st.kind === 'spawnPool' || st.kind === 'removePool') {
      hasLiftedPoolStmt = true;
    }
    // Skip statements already owned by native (:collide ...) or (:entity-pool) physics
    if (st.when && liftedCollisionWhenKeys && liftedCollisionWhenKeys.has(st.when)) {
      hasLiftedPoolStmt = true;
      return `${indent}/* collision handled natively by :collide */`;
    }
    if (st.kind === 'setVar' && !st.when && st.varName && liftedPoolVelocityVars && liftedPoolVelocityVars.has(st.varName)) {
      hasLiftedPoolStmt = true;
      return `${indent}/* pool kinematics handled natively by :entity-pool */`;
    }
    return compileStatementToJs(st, labelMap, totalFrames, referencedVars, indent, liftedPools);
  };

  // 1. Main timeline action blocks (frame >= entryFrame)
  const activeActionBlocks = ctx.actionBlocks.filter((ab) => ab.frame >= entryFrame);
  for (const ab of activeActionBlocks) {
    const bad = isRecordCleanForScriptLift(ab, liftedPools);
    if (bad) return emptyFail(`main-${bad}`);
    for (const uk of ab.usedKeys || []) {
      if (uk?.varName) allUsedKeyVars.add(uk.varName);
    }

    // Frame-entry statements
    for (const st of ab.statements || []) {
      if (ab.frame === entryFrame && st.kind === 'stop' && !st.when) continue;
      if (ab.frame === entryFrame && st.kind === 'setVar' && !st.when && st.rawVal !== undefined) continue;

      const indent = ab.frame === entryFrame ? '  ' : '    ';
      const jsLine = compileStmtChecked(st, indent);
      if (!jsLine) return emptyFail(`unsupported-main-stmt:${st.kind}`);
      if (st.when) hasGuardedStmt = true;
      statementCount++;
      if (ab.frame === entryFrame) {
        initLines.push(jsLine);
      } else {
        const list = frameEnterBlocks.get(ab.frame) || [];
        list.push(jsLine);
        frameEnterBlocks.set(ab.frame, list);
      }
    }

    // Deterministic setInterval classroom timers -> fixed-dt accumulator inside onTick(dt)
    if (ab.timerRequests && ab.timerRequests.length > 0) {
      for (const tr of ab.timerRequests) {
        const trLines: string[] = [];
        for (const st of tr.statements || []) {
          const jsLine = compileStmtChecked(st, '      ');
          if (!jsLine) return emptyFail(`unsupported-timer-stmt:${st.kind}`);
          if (st.when) hasGuardedStmt = true;
          statementCount++;
          trLines.push(jsLine);
        }
        if (trLines.length > 0) {
          const accVar = `_tAcc_${timerCount}`;
          const sec = Number(Math.max(0.016, tr.intervalMs / 1000).toFixed(4));
          timerDeclLines.push(`let ${accVar} = 0;`);
          referencedVars.add('swf_timer_active');
          tickLines.push(
            `  if (_n('swf_timer_active') !== 0) {\n    ${accVar} += dt;\n    if (${accVar} >= ${sec}) {\n      ${accVar} -= ${sec};\n${trLines.join('\n')}\n    }\n  }`
          );
          timerCount++;
          liftedCaps.add('avm1-timer-loop');
          classroomPatterns.add('classroom-timer-loop');
        }
      }
    }

    // Continuous onEnterFrame statements
    if (ab.enterFrameStatements && ab.enterFrameStatements.length > 0) {
      const frameLines: string[] = [];
      const innerIndent = playableFrameCount > 1 ? '    ' : '  ';
      for (const st of ab.enterFrameStatements) {
        const jsLine = compileStmtChecked(st, innerIndent);
        if (!jsLine) return emptyFail(`unsupported-enterframe-stmt:${st.kind}`);
        if (st.when) hasGuardedStmt = true;
        statementCount++;
        frameLines.push(jsLine);
      }
      if (frameLines.length > 0) {
        liftedCaps.add('avm1-enter-frame-loop');
      }
      if (playableFrameCount > 1) {
        tickLines.push(`  if (curFrame === ${ab.frame}) {\n${frameLines.join('\n')}\n  }`);
      } else {
        tickLines.push(...frameLines);
      }
    }

    // Event handlers (e.g., playBtn.onRelease = function() { ... })
    for (const h of ab.eventHandlers || []) {
      const fnLines: string[] = [];
      for (const st of h.statements || []) {
        const jsLine = compileStmtChecked(st, '  ');
        if (!jsLine) return emptyFail(`unsupported-event-stmt:${st.kind}`);
        if (st.when) hasGuardedStmt = true;
        statementCount++;
        fnLines.push(jsLine);
      }
      if (fnLines.length === 0) continue;
      liftedCaps.add('avm1-script-event-handlers');
      handlerSeq++;
      const fnName = `onSwfEv_${handlerSeq}`;
      handlerBlocks.push(`function ${fnName}() {\n${fnLines.join('\n')}\n}`);
      const targetSel = h.target === '__stage__' ? '#scene-root' : `#swf-inst-${sanitizeAstIdent(h.target)}`;
      const evLower = String(h.event || '').toLowerCase();
      if (evLower === 'onrollover' || evLower === 'rollover') {
        scriptGestures.push(`    (:hoverable :target "${targetSel}" :action "call" :fn "${fnName}")`);
      } else if (evLower === 'onrollout' || evLower === 'rollout') {
        scriptGestures.push(`    (:hoverable :target "${targetSel}" :leave-action "call" :fn "${fnName}")`);
      } else {
        scriptGestures.push(`    (:on-click :target "${targetSel}" :action "call" :fn "${fnName}")`);
      }
    }
  }

  // 2. Display-list PlaceObject2/3 ClipActions (onClipEvent(load / enterFrame / mouseDown / keyDown))
  for (const track of trackTargets) {
    for (const ca of track.clipActions) {
      const bad = isRecordCleanForScriptLift(ca.actionRecord, liftedPools);
      if (bad) return emptyFail(`clip-${bad}`);
      for (const uk of ca.actionRecord.usedKeys || []) {
        if (uk?.varName) allUsedKeyVars.add(uk.varName);
      }
      const stmts = ca.actionRecord.statements || [];
      if (stmts.length === 0) continue;

      const supportedEvent = ca.events.some(
        (ev) =>
          ev === 'load' ||
          ev === 'enterFrame' ||
          ev === 'mouseDown' ||
          ev === 'mouseUp' ||
          ev === 'press' ||
          ev === 'release' ||
          ev === 'keyDown' ||
          ev === 'keyPress'
      );
      if (!supportedEvent) {
        return emptyFail(`unsupported-clip-event:${ca.events.join(',')}`);
      }

      if (ca.events.includes('load')) {
        const isEntryLoad = track.firstActiveFrame === entryFrame;
        for (const st of stmts) {
          if (isEntryLoad && st.kind === 'setVar' && st.varName && st.rawVal !== undefined && !st.when) {
            liftedCaps.add('avm1-clip-actions');
            continue;
          }
          const indent = isEntryLoad ? '  ' : '    ';
          const jsLine = compileStmtChecked(st, indent);
          if (!jsLine) return emptyFail(`unsupported-clip-load:${st.kind}`);
          if (st.when) hasGuardedStmt = true;
          liftedCaps.add('avm1-clip-actions');
          statementCount++;
          if (isEntryLoad) {
            initLines.push(jsLine);
          } else {
            const list = frameEnterBlocks.get(track.firstActiveFrame) || [];
            list.push(jsLine);
            frameEnterBlocks.set(track.firstActiveFrame, list);
          }
        }
      }

      if (ca.events.includes('enterFrame')) {
        const presenceGuard = buildFramePresenceGuardJs(track.activeFrames, playableFrameCount);
        const innerIndent = presenceGuard ? '    ' : '  ';
        const efLines: string[] = [];
        for (const st of stmts) {
          const jsLine = compileStmtChecked(st, innerIndent);
          if (!jsLine) return emptyFail(`unsupported-clip-enterframe:${st.kind}`);
          if (st.when) hasGuardedStmt = true;
          statementCount++;
          efLines.push(jsLine);
        }
        if (efLines.length > 0) {
          liftedCaps.add('avm1-clip-actions');
          liftedCaps.add('avm1-enter-frame-loop');
        }
        if (presenceGuard) {
          tickLines.push(`  if (${presenceGuard}) {\n${efLines.join('\n')}\n  }`);
        } else {
          tickLines.push(...efLines);
        }
      }

      if (ca.events.includes('mouseDown') || ca.events.includes('mouseUp') || ca.events.includes('press') || ca.events.includes('release')) {
        const fnLines: string[] = [];
        for (const st of stmts) {
          const jsLine = compileStmtChecked(st, '  ');
          if (!jsLine) return emptyFail(`unsupported-clip-click:${st.kind}`);
          if (st.when) hasGuardedStmt = true;
          statementCount++;
          fnLines.push(jsLine);
        }
        if (fnLines.length > 0) {
          liftedCaps.add('avm1-clip-actions');
          handlerSeq++;
          const fnName = `onSwfEv_${handlerSeq}`;
          handlerBlocks.push(`function ${fnName}() {\n${fnLines.join('\n')}\n}`);
          scriptGestures.push(`    (:on-click :target "#${track.domId}" :action "call" :fn "${fnName}")`);
        }
      }

      if (ca.events.includes('keyDown') || ca.events.includes('keyPress')) {
        const fnLines: string[] = [];
        for (const st of stmts) {
          const jsLine = compileStmtChecked(st, '  ');
          if (!jsLine) return emptyFail(`unsupported-clip-key:${st.kind}`);
          if (st.when) hasGuardedStmt = true;
          statementCount++;
          fnLines.push(jsLine);
        }
        if (fnLines.length > 0) {
          liftedCaps.add('avm1-clip-actions');
          handlerSeq++;
          const fnName = `onSwfEv_${handlerSeq}`;
          handlerBlocks.push(`function ${fnName}() {\n${fnLines.join('\n')}\n}`);
          const keySpec = ca.keyCode ? mapSwfButtonKeyCode(ca.keyCode) : mapFlashKeyCode(32);
          scriptGestures.push(`    (:on-key :code "${keySpec.domCode}" :action "call" :fn "${fnName}")`);
        }
      }
    }
  }

  // 3. Conditional, branching, or quiz-scoring DefineButton actions
  // (simple single-action navigation buttons stay on native state-button/gestures)
  for (const btn of ctx.buttons.values()) {
    let shouldLiftButton = false;
    for (const ba of btn.actions) {
      const bad = isRecordCleanForScriptLift(ba.actionRecord, liftedPools);
      if (bad) return emptyFail(`button-${bad}`);
      for (const uk of ba.actionRecord.usedKeys || []) {
        if (uk?.varName) allUsedKeyVars.add(uk.varName);
      }
      const stmts = ba.actionRecord.statements || [];
      const hasVarMutation = stmts.some((s) => s.kind === 'setVar');
      const hasPoolMutation = stmts.some((s) => s.kind === 'spawnPool' || s.kind === 'removePool');
      const hasNav = stmts.some((s) => s.kind === 'gotoFrame' || s.kind === 'gotoLabel' || s.kind === 'nextFrame' || s.kind === 'prevFrame');
      if (
        (ba.actionRecord.branches && ba.actionRecord.branches.length > 0) ||
        stmts.some((s) => Boolean(s.when)) ||
        hasPoolMutation ||
        (hasVarMutation && (hasNav || stmts.length > 1))
      ) {
        shouldLiftButton = true;
        if (hasVarMutation && hasNav) hasQuizButton = true;
      }
    }
    if (!shouldLiftButton) continue;

    for (const ba of btn.actions) {
      const stmts = ba.actionRecord.statements || [];
      if (stmts.length === 0) continue;
      const fnLines: string[] = [];
      for (const st of stmts) {
        const jsLine = compileStmtChecked(st, '  ');
        if (!jsLine) return emptyFail(`unsupported-btn-stmt:${st.kind}`);
        if (st.when) hasGuardedStmt = true;
        statementCount++;
        fnLines.push(jsLine);
      }
      if (fnLines.length === 0) continue;
      handlerSeq++;
      const fnName = `onSwfEv_${handlerSeq}`;
      handlerBlocks.push(`function ${fnName}() {\n${fnLines.join('\n')}\n}`);
      if (ba.keyCode > 0) {
        const keySpec = mapSwfButtonKeyCode(ba.keyCode);
        scriptGestures.push(`    (:on-key :code "${keySpec.domCode}" :action "call" :fn "${fnName}")`);
      } else {
        scriptGestures.push(`    (:on-click :target "#swf-btn-${btn.buttonId}" :action "call" :fn "${fnName}")`);
      }
    }
    liftedButtonIds.push(btn.buttonId);
  }

  if (hasGuardedStmt) {
    liftedCaps.add('avm1-conditional-branching');
  }
  if (hasLiftedPoolStmt && liftedPools && liftedPools.size > 0) {
    liftedCaps.add('avm1-dynamic-clip-spawning');
    classroomPatterns.add('native-entity-pool-lifted');
  }
  if (hasDragStmt && allowDragDropCoexist) {
    liftedCaps.add('avm1-drag-and-drop');
    classroomPatterns.add('classroom-drag-hittest');
  }
  if (hasHitTestGuard) {
    classroomPatterns.add('classroom-drag-hittest');
  }
  if (hasScoreUpdate) {
    classroomPatterns.add('classroom-score-counter');
  }
  if (hasQuizButton) {
    classroomPatterns.add('classroom-quiz-flow');
  }
  if (allUsedKeyVars.size > 0 && Array.from(allUsedKeyVars).every((kv) => referencedVars.has(kv))) {
    liftedCaps.add('avm1-keyboard-polling');
  }

  if (statementCount === 0) {
    return emptyFail('no-scriptable-statements');
  }

  // Assemble clean, compact, zero-DOM Safe Mini-JS source
  const sections: string[] = [
    "function _v(k) { return getVar(k); }",
    "function _n(k) { const v = getVar(k); return typeof v === 'number' ? v : (Number(v) || 0); }",
    "function _goto(fv, pv, f, p) { setVar(pv, p); setVar(fv, f); }",
  ];

  const needsFrameEdgeTracker = frameEnterBlocks.size > 0;
  const needsElapsedClock = referencedVars.has('swf_elapsed_s');
  if (needsFrameEdgeTracker) {
    sections.push(`let _lastFrame = ${entryFrame};`);
  }
  for (const decl of timerDeclLines) {
    sections.push(decl);
  }

  if (initLines.length > 0 || needsFrameEdgeTracker || timerCount > 0) {
    const initBody = [
      ...(needsFrameEdgeTracker ? [`  _lastFrame = _n('swf_frame') || ${entryFrame};`] : []),
      ...(timerCount > 0 ? [`  setVar('swf_timer_active', 1);`] : []),
      ...initLines,
    ];
    sections.push(`function onInit() {\n${initBody.join('\n')}\n}`);
  }

  if (tickLines.length > 0 || needsFrameEdgeTracker || needsElapsedClock) {
    const tickBody: string[] = [];
    if (needsElapsedClock) {
      tickBody.push(`  setVar('swf_elapsed_s', _n('swf_elapsed_s') + dt);`);
    }
    if (playableFrameCount > 1 || needsFrameEdgeTracker) {
      referencedVars.add('swf_frame');
      tickBody.push(`  const curFrame = _n('swf_frame') || ${entryFrame};`);
    }
    if (needsFrameEdgeTracker) {
      const sortedFrames = Array.from(frameEnterBlocks.keys()).sort((a, b) => a - b);
      const edgeCases = sortedFrames.map((f) => {
        const lines = frameEnterBlocks.get(f) || [];
        return `    if (curFrame === ${f}) {\n${lines.join('\n')}\n    }`;
      });
      tickBody.push(`  if (curFrame !== _lastFrame) {\n    _lastFrame = curFrame;\n${edgeCases.join('\n')}\n  }`);
    }
    tickBody.push(...tickLines);
    sections.push(`function onTick(dt) {\n${tickBody.join('\n')}\n}`);
  }

  for (const hb of handlerBlocks) {
    sections.push(hb);
  }

  const scriptCode = sections.join('\n');
  if (scriptCode.length > MAX_LIFTED_SCRIPT_CHARS) {
    return emptyFail('lifted-script-size-limit');
  }

  const scriptAst = `\n  (:script :id "swf-lifted-logic" :max-steps 20000 "\n${escapeAstScriptLiteral(scriptCode)}\n  ")\n`;

  return {
    lifted: true,
    scriptCode,
    scriptAst,
    scriptGestures,
    referencedVars: Array.from(referencedVars),
    statementCount,
    handlerCount: handlerSeq,
    timerCount,
    liftedButtonIds,
    liftedCapabilities: Array.from(liftedCaps),
    classroomPatterns: Array.from(classroomPatterns),
  };
}
