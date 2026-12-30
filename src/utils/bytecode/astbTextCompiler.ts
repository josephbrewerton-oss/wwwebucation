// src/utils/bytecode/astbTextCompiler.ts
/**
 * Unified AST S-Expression Text Frontend -> Binary `.astb` Compiler.
 *
 * Delegates all S-expression parsing & `:for` macro expansion to the single
 * authoritative `static/player/ast-parser.js` via `astParserBridge.ts`,
 * eliminating duplicate frontend drift between CLI builds, Studio, verifier,
 * and runtime player.
 */

import type { AstBytecodeCompileOptions, BytecodeCompiledScene } from './astbSchema';
import { compileSceneToBytecode } from './astbEncoder';
import { parseAstSource } from './astParserBridge';

export { parseAstSource };

/**
 * ASI-safe Safe Mini-JS script compactor for `(:script ...)` blocks.
 * Strips // line comments, /* block comments * /, leading/trailing indentation,
 * and blank lines while preserving all string literals and line boundaries.
 */
export function compactSafeScript(source: string): string {
  if (!source || typeof source !== 'string') return '';
  let out = '';
  let i = 0;
  const n = source.length;
  let quote: string | null = null;
  while (i < n) {
    const ch = source[i];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < n) {
        out += source[i + 1];
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && i + 1 < n && source[i + 1] === '/') {
      i += 2;
      while (i < n && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && i + 1 < n && source[i + 1] === '*') {
      i += 2;
      while (i + 1 < n && !(source[i] === '*' && source[i + 1] === '/')) i++;
      i = Math.min(n, i + 2);
      out += ' ';
      continue;
    }
    out += ch;
    i++;
  }
  return out
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

/**
 * Lossless SVG compactor for embedded Duo `.astb` capsules (`OP_SVG_COMPANION`).
 * Strips XML comments and collapses inter-tag whitespace while preserving text nodes.
 */
export function minifySvgSafe(svg: string): string {
  if (!svg || typeof svg !== 'string') return '';
  let out = svg;
  let prev: string;
  do {
    prev = out;
    let cleaned = '';
    let pos = 0;
    while (pos < out.length) {
      const start = out.indexOf('<!--', pos);
      if (start === -1) {
        cleaned += out.slice(pos);
        break;
      }
      cleaned += out.slice(pos, start);
      const end = out.indexOf('-->', start + 4);
      if (end === -1) break;
      pos = end + 3;
    }
    out = cleaned;
  } while (out !== prev);
  return out
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Converts a parsed scene object from `parseAstSource()` into a normalized
 * `BytecodeCompiledScene` ready for `compileSceneToBytecode()`.
 * Single shared IR adapter used by both `compileAstTextToBytecode()` and
 * `scripts/compile-ast-bytecode.ts`.
 */
export function parsedSceneToBytecodeScene(
  parsed: any,
  astText: string,
  options?: AstBytecodeCompileOptions
): BytecodeCompiledScene {
  const rawType = parsed?.type || parsed?.cartridgeType || 'Sim';
  const type: 'Sim' | 'Slide' | 'App' | 'Film' =
    rawType === 'Film' || parsed?.video ? 'Film' :
    rawType === 'Slide' ? 'Slide' :
    rawType === 'App' ? 'App' : 'Sim';

  const interactiveDisabled =
    /:interactive\s+(false|nil|none)\b/i.test(astText) ||
    /:questions\s+(false|nil|none)\b/i.test(astText) ||
    /:type\s+"App"/i.test(astText) ||
    (/:enabled\s+(false|nil)\b/i.test(astText) && /:interactive/i.test(astText));

  const checkpoints = Array.isArray(parsed?.checkpoints) && parsed.checkpoints.length > 0
    ? parsed.checkpoints
    : (parsed?.interactive && Array.isArray(parsed.interactive.checkpoints) ? parsed.interactive.checkpoints : []);

  const gestures = Array.isArray(parsed?.gestures) ? parsed.gestures : [];
  const emitters = Array.isArray(parsed?.emitters) ? parsed.emitters : [];
  const stateMachines = Array.isArray(parsed?.stateMachines) ? parsed.stateMachines : [];
  const skills = Array.isArray(parsed?.skills) ? parsed.skills : [];
  const definedSkills = parsed?.definedSkills || undefined;
  const entityPools = Array.isArray(parsed?.entityPools) ? parsed.entityPools : [];
  const collisions = Array.isArray(parsed?.collisions) ? parsed.collisions : [];
  const grids = Array.isArray(parsed?.grids) ? parsed.grids : [];
  const clipTimelines = Array.isArray(parsed?.clipTimelines) ? parsed.clipTimelines : [];
  const crosswords = Array.isArray(parsed?.crosswords) ? parsed.crosswords : [];
  const matchBoards = Array.isArray(parsed?.matchBoards) ? parsed.matchBoards : [];
  const circuitLabs = Array.isArray(parsed?.circuitLabs) ? parsed.circuitLabs : [];
  const brickBuilders = Array.isArray(parsed?.brickBuilders) ? parsed.brickBuilders : [];
  const shapes = Array.isArray(parsed?.shapes) ? parsed.shapes : [];
  const motions = Array.isArray(parsed?.motions) ? parsed.motions : [];
  const trackers = Array.isArray(parsed?.trackers) ? parsed.trackers : [];
  const rasterLayers = Array.isArray(parsed?.rasterLayers) ? parsed.rasterLayers : [];
  const rawKeyBindings = Array.isArray(parsed?.keyBindings) ? parsed.keyBindings : [];
  const hasExplicitKeyBindings = rawKeyBindings.some((k: any) => k && (k.explicit || k.pressVar || k.latch || k.flashKey !== undefined));
  const keyBindings = hasExplicitKeyBindings ? rawKeyBindings : [];
  const palettes = parsed?.palettes && typeof parsed.palettes === 'object' ? parsed.palettes : null;
  const coroutines = Array.isArray(parsed?.coroutines) ? parsed.coroutines : [];
  const rawScripts = Array.isArray(parsed?.scripts) ? parsed.scripts : [];
  const scripts = rawScripts.map((s: any) => {
    const code = String(s?.code || '');
    return options?.compactScripts || code.length > 58000
      ? { ...s, code: compactSafeScript(code) }
      : s;
  });

  const hasNonDraggableGestures = gestures.some((g: any) => g && g.type && g.type !== 'draggable');
  const hasRichGestures = gestures.some((g: any) =>
    g && (
      g.var || g.varX || g.varY || g.action || g.hoverAction || g.leaveAction ||
      g.onContext || g.steps || g.keys || g.dropZones || g.aimTarget || g.zoneAttr
    )
  );
  const hasCheckpointMeta = checkpoints.some((cp: any) =>
    cp && (cp.rewindTo !== undefined || cp.required || cp.autoRewind || cp.topic || cp.timeout)
  );

  const shouldCompleteBinary = options?.completeBinary !== undefined
    ? Boolean(options.completeBinary)
    : Boolean(
        hasRichGestures ||
        hasNonDraggableGestures ||
        hasCheckpointMeta ||
        parsed?.assessment ||
        emitters.length > 0 ||
        parsed?.physics ||
        stateMachines.length > 0 ||
        skills.length > 0 ||
        definedSkills ||
        entityPools.length > 0 ||
        collisions.length > 0 ||
        grids.length > 0 ||
        clipTimelines.length > 0 ||
        crosswords.length > 0 ||
        matchBoards.length > 0 ||
        circuitLabs.length > 0 ||
        brickBuilders.length > 0 ||
        scripts.length > 0 ||
        shapes.length > 0 ||
        motions.length > 0 ||
        trackers.length > 0 ||
        rasterLayers.length > 0 ||
        hasExplicitKeyBindings ||
        palettes ||
        coroutines.length > 0 ||
        parsed?.controls ||
        parsed?.cameraStops ||
        parsed?.quests ||
        parsed?.bootSound ||
        parsed?.minEngine
      );

  const rawSvg = options?.svgMarkup;
  const svgMarkup = rawSvg
    ? (options?.minifySvg ? minifySvgSafe(rawSvg) : rawSvg)
    : undefined;

  return {
    id: options?.idOverride || parsed?.id || 'custom-scene',
    type,
    title: options?.titleOverride || parsed?.title || options?.idOverride || parsed?.id || 'AST Vector Scene',
    stage: options?.stageOverride || parsed?.stage || 'CURRICULUM',
    duration: typeof parsed?.duration === 'number' && Number.isFinite(parsed.duration) ? parsed.duration : 10.0,
    video: parsed?.video || null,
    videoFit: parsed?.videoFit || 'contain',
    has3D: Boolean(parsed?.has3D || parsed?.camera),
    hasVideo: Boolean(parsed?.video || type === 'Film'),
    camera: parsed?.camera || null,
    keyframes: Array.isArray(parsed?.keyframes) ? parsed.keyframes : [],
    subtitles: Array.isArray(parsed?.subtitles) ? parsed.subtitles : [],
    bindings: Array.isArray(parsed?.bindings) ? parsed.bindings : [],
    checkpoints,
    ...(parsed?.assessment ? { assessment: parsed.assessment } : {}),
    scopes: Array.isArray(parsed?.scopes) ? parsed.scopes : [],
    ledgers: Array.isArray(parsed?.ledgers) ? parsed.ledgers : [],
    gestures,
    vars: parsed?.vars && typeof parsed.vars === 'object' ? parsed.vars : {},
    computed: Array.isArray(parsed?.computed) ? parsed.computed : [],
    inputs: Array.isArray(parsed?.inputs) ? parsed.inputs : [],
    uiControls: Array.isArray(parsed?.uiControls) ? parsed.uiControls : [],
    bindInputs: Array.isArray(parsed?.bindInputs) ? parsed.bindInputs : [],
    ...(keyBindings.length > 0 ? { keyBindings } : {}),
    physics: parsed?.physics || null,
    emitters,
    stateMachines,
    controls: parsed?.controls || null,
    skills,
    ...(definedSkills ? { definedSkills } : {}),
    entityPools,
    collisions,
    grids,
    clipTimelines,
    crosswords,
    matchBoards,
    circuitLabs,
    brickBuilders,
    scripts,
    shapes,
    motions,
    ...(trackers.length > 0 ? { trackers } : {}),
    ...(rasterLayers.length > 0 ? { rasterLayers } : {}),
    ...(palettes ? { palettes } : {}),
    ...(coroutines.length > 0 ? { coroutines } : {}),
    cameraStops: Array.isArray(parsed?.cameraStops) ? parsed.cameraStops : null,
    quests: parsed?.quests || null,
    bootSound: parsed?.bootSound || null,
    ...(parsed?.minEngine ? { minEngine: parsed.minEngine } : {}),
    interactiveDisabled,
    actors: Array.isArray(parsed?.actors) ? parsed.actors : [],
    staticElements: Array.isArray(parsed?.staticElements) ? parsed.staticElements : [],
    ...(shouldCompleteBinary ? { completeBinary: true } : {}),
    ...(svgMarkup ? { svgMarkup } : {}),
  };
}

/**
 * Compiles S-Expression text (and optional paired SVG vector stage) directly into a compact .astb buffer.
 */
export function compileAstTextToBytecode(astText: string, options?: AstBytecodeCompileOptions): Uint8Array {
  if (!astText || typeof astText !== 'string') {
    throw new Error('Empty or invalid AST content for bytecode compilation');
  }
  const parsed = parseAstSource(astText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Failed to parse AST scene for bytecode compilation');
  }
  const scene = parsedSceneToBytecodeScene(parsed, astText, options);
  return compileSceneToBytecode(scene);
}
