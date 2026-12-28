/**
 * src/utils/swf/swfIntentLifter.ts
 *
 * General-purpose Static SWF Intent Lifter.
 * Reads structural and behavioral intent from parsed SWF tags (DefineMorphShape,
 * DefineSprite, PlaceObject display lattices, DefineButton/2, DoAction statements)
 * and lifts clean, self-contained SWFs directly into native declarative .ast / .astb
 * primitives (:clip-timeline, :grid, :entity-pool, :collide, zero-JS gestures)
 * without embedding or booting the AVM1/AVM2 VM.
 *
 * When imperative/opaque bytecode, Flash audio, editable text fields, or AS3 ABC
 * are present, honestly retains (:swf-vm "...") while emitting a full intent report
 * (metadata.intentLift) so teachers, Vault tools, and on-device Nano can inspect
 * every recognized pattern and reason.
 */

import {
  analyzeAndLiftAs3Abc,
  type SwfAbcIntentResult,
} from "./swfAbcIntentAnalyzer";
import {
  liftAvm1ToNativeScript,
  type SwfLiftedPoolBinding,
  type SwfTrackScriptTarget,
} from "./swfActionScriptLifter";
import { sanitizeAstIdent } from "./swfBinaryReader";
import type {
  SwfActionRecord,
  SwfDisplayEntry,
  SwfIntentDetectedClip,
  SwfIntentDetectedCollision,
  SwfIntentDetectedGrid,
  SwfIntentDetectedPool,
  SwfIntentLiftMode,
  SwfIntentLiftReport,
  SwfParsedShape,
  SwfParsedStageContext,
  SwfSvgDedupStats,
} from "./swfTypes";

export interface SwfEmittedSpriteTimelineCandidate {
  id: string;
  target: string;
  frames: string[];
  fps: number;
  loop: boolean;
  autoplay: boolean;
  frameVar?: string;
}

export interface SwfIntentLiftInput {
  ctx: SwfParsedStageContext;
  entryFrame: number;
  entryStops: boolean;
  totalFrames: number;
  playableFrameCount?: number;
  nativeFps: number;
  isActionScript3: boolean;
  isComplexVmSwf: boolean;
  hasDynamicSwf: boolean;
  preferNativeIntentLift: boolean;
  usedKeysCount: number;
  poolSlotCount: number;
  liftedStateButtonsCount: number;
  emittedSpriteTimelines: SwfEmittedSpriteTimelineCandidate[];
  detectedGrids: SwfIntentDetectedGrid[];
  trackTargets?: SwfTrackScriptTarget[];
  canonicalShapeIdMap?: Map<number, number>;
  svgDedupStats?: SwfSvgDedupStats;
}

export interface SwfIntentLiftOutput {
  report: SwfIntentLiftReport;
  /** Native S-expression blocks (:clip-timelines, :grids, :entity-pools, :collides) ready for insertion into (:scene ...). */
  nativePrimitivesAst: string;
  /** Reusable (:use-skill "frame-timeline" ...) declaration emitted for clean lifted multi-frame timelines. */
  frameTimelineSkillAst: string;
  /** Additional lifted (:use-skill ...) declarations (e.g. arrow-mover, wasd-mover, morph-mask-reveal). */
  takeoverSkillsAst: string;
  /** Capability-sandboxed (:script :id "swf-lifted-logic" ...) emitted when clean AVM1 or AS3 logic lifts natively. */
  liftedScriptAst: string;
  /** Declarative gestures invoking lifted script handler functions (:action "call" :fn "..."). */
  liftedScriptGestures: string[];
  /** Variable names referenced by the lifted script so (:vars ...) declares every slot. */
  liftedScriptVars: string[];
  /** Button character IDs whose conditional actions were lifted into liftedScriptAst. */
  liftedScriptButtonIds: number[];
  /** True when liftedScriptAst owns main-timeline & clipAction execution (omit redundant legacy rules). */
  scriptOwnsActionRules: boolean;
  /** True when the main timeline is owned by (:use-skill "frame-timeline" ...) instead of raw swf_frame rules. */
  useFrameTimelineSkill: boolean;
  /** Named actor whose movement rules were lifted onto arrow-mover / wasd-mover skill. */
  liftedMoverActor?: string;
  /** Named actor whose pointer-aim rotation was lifted onto aim-target skill. */
  liftedAimActor?: string;
  /** True when drag-and-drop rules were lifted directly onto stage-drop-zone skill. */
  liftedDropZoneActive?: boolean;
  /** Pure-native AS3 (DoABC) lifted click gestures (zero-JS timeline actions). */
  as3ClickGestures: string[];
  /** Initial vars discovered during pure-native AS3 lifting. */
  as3InitialVars: Array<{ name: string; initialVal: string | number }>;
  /** Named read-only DynamicText instances bound by pure-native AS3 lifting. */
  as3TextBindings: Array<{ instanceName: string; varName: string }>;
  /** True when lifted AS3 code calls stop() on frame 1. */
  as3EntryStops: boolean;
  /** Native :entity-pool specs lifted from AVM1 attachMovie / duplicateMovieClip so stage emitter creates containers & <defs>. */
  liftedPools: SwfIntentDetectedPool[];
  /** True when (:swf-vm "...") should be omitted completely for 100% native .ast / .astb execution. */
  omitSwfVm: boolean;
}

function escapeAstString(s: string): string {
  return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function formatNumCompact(n: number): number {
  return Number(n.toFixed(2));
}

function isSimpleTranslationMatrix(m?: {
  scaleX: number;
  scaleY: number;
  rotateSkew0: number;
  rotateSkew1: number;
  transX: number;
  transY: number;
} | null): boolean {
  if (!m) return true;
  return (
    Math.abs(m.scaleX - 1) <= 0.02 &&
    Math.abs(m.scaleY - 1) <= 0.02 &&
    Math.abs(m.rotateSkew0) <= 0.02 &&
    Math.abs(m.rotateSkew1) <= 0.02
  );
}

/**
 * Clusters a sorted list of numeric coordinates within a tolerance into canonical bucket centers.
 */
function clusterCoords(values: number[], tol: number): number[] {
  if (values.length === 0) return [];
  const sorted = values.slice().sort((a, b) => a - b);
  const clusters: number[][] = [[sorted[0]]];
  for (let i = 1; i < sorted.length; i++) {
    const cur = clusters[clusters.length - 1];
    if (Math.abs(sorted[i] - cur[0]) <= tol) {
      cur.push(sorted[i]);
    } else {
      clusters.push([sorted[i]]);
    }
  }
  return clusters.map((c) => c.reduce((a, b) => a + b, 0) / c.length);
}

function checkUniformStep(centers: number[], tol: number): number | null {
  if (centers.length < 2) return null;
  const diffs: number[] = [];
  for (let i = 1; i < centers.length; i++) {
    const d = centers[i] - centers[i - 1];
    if (d <= 2) return null;
    diffs.push(d);
  }
  const minDiff = Math.min(...diffs);
  if (minDiff <= 2) return null;
  // Every gap must be an integer multiple (1x or 2x for sparse tiles) of minDiff within tolerance
  for (const d of diffs) {
    const mult = Math.round(d / minDiff);
    if (mult < 1 || mult > 2) return null;
    if (Math.abs(d - mult * minDiff) > tol) return null;
  }
  // Compute average single step
  let sum = 0;
  let units = 0;
  for (const d of diffs) {
    const mult = Math.round(d / minDiff);
    sum += d;
    units += mult;
  }
  return units > 0 ? sum / units : null;
}

/**
 * Detects uniform 2D repeating-symbol lattices placed on the entry frame.
 * General-purpose spatial intent recognizer: finds tilemaps, boards, periodic grids,
 * and repeating shape matrices without any scene-specific assumptions.
 */
export function detectSymbolGridLattices(
  entries: SwfDisplayEntry[],
  shapes: SwfParsedShape[],
  editTextIds: Set<number>,
  spriteIds: Set<number>,
  buttonIds: Set<number>,
  morphIds: Set<number>
): SwfIntentDetectedGrid[] {
  const shapeMap = new Map<number, SwfParsedShape>();
  for (const s of shapes) {
    if (!editTextIds.has(s.charId)) shapeMap.set(s.charId, s);
  }

  const candidates: Array<{ entry: SwfDisplayEntry; x: number; y: number }> = [];
  for (const entry of entries) {
    if (entry.name) continue;
    if (entry.clipDepth && entry.clipDepth > entry.depth) continue;
    if (entry.clipActions && entry.clipActions.length > 0) continue;
    if (entry.filters && entry.filters.length > 0) continue;
    if (entry.blendMode && entry.blendMode > 1) continue;
    if (entry.visible === false) continue;
    if (entry.cxform && Math.abs(entry.cxform.alpha - 1) > 0.01) continue;
    if (spriteIds.has(entry.characterId) || buttonIds.has(entry.characterId) || morphIds.has(entry.characterId)) continue;
    if (!shapeMap.has(entry.characterId)) continue;
    if (!isSimpleTranslationMatrix(entry.matrix)) continue;

    const x = entry.matrix ? entry.matrix.transX : 0;
    const y = entry.matrix ? entry.matrix.transY : 0;
    candidates.push({ entry, x, y });
  }

  if (candidates.length < 6) return [];

  // Keep only characters that appear at least twice OR belong to a small shared-size tile palette (<= 8 chars)
  const charCounts = new Map<number, number>();
  for (const c of candidates) {
    charCounts.set(c.entry.characterId, (charCounts.get(c.entry.characterId) || 0) + 1);
  }
  const repeating = candidates.filter((c) => (charCounts.get(c.entry.characterId) || 0) >= 2);
  if (repeating.length < 6) return [];

  const uniqueChars = Array.from(new Set(repeating.map((c) => c.entry.characterId))).sort((a, b) => a - b);
  if (uniqueChars.length === 0 || uniqueChars.length > 8) return [];

  const TOL = 2.0;
  const xs = clusterCoords(repeating.map((c) => c.x), TOL);
  const ys = clusterCoords(repeating.map((c) => c.y), TOL);
  if (xs.length < 2 || ys.length < 2) return [];

  const stepX = checkUniformStep(xs, TOL);
  const stepY = checkUniformStep(ys, TOL);
  if (stepX === null || stepY === null) return [];

  const x0 = xs[0];
  const y0 = ys[0];
  const cols = Math.round((xs[xs.length - 1] - x0) / stepX) + 1;
  const rows = Math.round((ys[ys.length - 1] - y0) / stepY) + 1;
  if (cols < 2 || rows < 2 || cols > 64 || rows > 64) return [];

  const totalCells = cols * rows;
  if (repeating.length > totalCells) return [];
  if (repeating.length / totalCells < 0.65) return [];

  // Map each repeating entry onto its (col, row) slot and verify 1-to-1 occupancy
  const charToPaletteIdx = new Map<number, number>();
  uniqueChars.forEach((cid, idx) => charToPaletteIdx.set(cid, idx + 1));

  const gridCells = new Array<number>(totalCells).fill(0);
  const occupied = new Set<number>();
  const depths: number[] = [];

  for (const item of repeating) {
    const col = Math.round((item.x - x0) / stepX);
    const row = Math.round((item.y - y0) / stepY);
    if (col < 0 || col >= cols || row < 0 || row >= rows) return [];
    const expectedX = x0 + col * stepX;
    const expectedY = y0 + row * stepY;
    if (Math.abs(item.x - expectedX) > TOL || Math.abs(item.y - expectedY) > TOL) return [];
    const cellIdx = row * cols + col;
    if (occupied.has(cellIdx)) return [];
    occupied.add(cellIdx);
    gridCells[cellIdx] = charToPaletteIdx.get(item.entry.characterId) || 1;
    depths.push(item.entry.depth);
  }

  // Build pipe-delimited row string compatible with ASTGrid._loadInitial()
  const rowStrings: string[] = [];
  for (let r = 0; r < rows; r++) {
    const rowSlice = gridCells.slice(r * cols, (r + 1) * cols);
    rowStrings.push(rowSlice.join(','));
  }

  return [
    {
      id: 'swf_grid_0',
      target: '#swf-grid-0',
      cols,
      rows,
      cellW: formatNumCompact(stepX),
      cellH: formatNumCompact(stepY),
      x: formatNumCompact(x0),
      y: formatNumCompact(y0),
      charIds: uniqueChars,
      instanceCount: repeating.length,
      depths,
      symbols: ['', ...uniqueChars.map((cid) => `#swf-shape-${cid}`)],
      initial: rowStrings.join('|'),
    },
  ];
}

function hasRgbColorTransform(entries: Iterable<SwfDisplayEntry>): boolean {
  for (const e of entries) {
    if (!e.cxform) continue;
    if (
      e.cxform.rMult !== 256 ||
      e.cxform.gMult !== 256 ||
      e.cxform.bMult !== 256 ||
      e.cxform.rAdd !== 0 ||
      e.cxform.gAdd !== 0 ||
      e.cxform.bAdd !== 0
    ) {
      return true;
    }
  }
  return false;
}

function hasAnySurfaceFilters(entries: Iterable<SwfDisplayEntry>): boolean {
  for (const e of entries) {
    if (e.filters && e.filters.length > 0) return true;
  }
  return false;
}

function inspectActionRecordForVmBlockers(
  rec: SwfActionRecord | undefined,
  vmFallbackReasons: Set<string>,
  detectedPatterns: Set<string>
): void {
  if (!rec) return;
  if (rec.usesPreloaderApi) {
    vmFallbackReasons.add('avm1-preloader-api');
  }
  if (rec.hasUnliftedBytecode) {
    const sample = rec.unliftedReasons && rec.unliftedReasons.length > 0
      ? `avm1-unlifted-bytecode(${rec.unliftedReasons.slice(0, 3).join(',')})`
      : 'avm1-unlifted-bytecode';
    vmFallbackReasons.add(sample);
  }
  if (rec.enterFrameStatements && rec.enterFrameStatements.length > 0) {
    vmFallbackReasons.add('avm1-enter-frame-loop');
  }
  if (rec.eventHandlers && rec.eventHandlers.length > 0) {
    vmFallbackReasons.add('avm1-script-event-handlers');
  }
  if (rec.timerRequests && rec.timerRequests.length > 0) {
    vmFallbackReasons.add('avm1-timer-loop');
    detectedPatterns.add('classroom-timer-loop');
  }
  if (rec.poolRequests && rec.poolRequests.length > 0) {
    vmFallbackReasons.add('avm1-dynamic-clip-spawning');
    detectedPatterns.add('dynamic-entity-pool-candidate');
  }
  if (rec.usedKeys && rec.usedKeys.length > 0) {
    vmFallbackReasons.add('avm1-keyboard-polling');
    detectedPatterns.add('keyboard-arcade-controls');
  }
  if (rec.branches && rec.branches.length > 0) {
    vmFallbackReasons.add('avm1-conditional-branching');
    for (const br of rec.branches) {
      if (br.condition && br.condition.includes('(abs (- ')) {
        detectedPatterns.add('aabb-collision-candidate');
      }
    }
  }
  if (rec.dragTargets && rec.dragTargets.length > 0) {
    vmFallbackReasons.add('avm1-drag-and-drop');
    detectedPatterns.add('drag-and-drop-candidate');
  }
  if (rec.usesSharedObject && rec.usesSharedObject.length > 0) {
    detectedPatterns.add('local-persistence-save');
  }
  if (rec.referencedProps) {
    for (const rp of rec.referencedProps) {
      if (rp.endsWith('_droptarget')) {
        vmFallbackReasons.add('avm1-drag-and-drop');
        detectedPatterns.add('drag-and-drop-candidate');
      }
    }
  }
  // Check statements for collision expressions, drag/drop, pointer-aim, or dynamic pool spawning
  const allStmts = [
    ...(rec.statements || []),
    ...(rec.enterFrameStatements || []),
    ...((rec.eventHandlers || []).flatMap((eh) => eh.statements || [])),
  ];
  for (const st of allStmts) {
    if (st.when && st.when.includes('(abs (- ')) {
      detectedPatterns.add('aabb-collision-candidate');
    }
    if (st.kind === 'spawnPool' || st.kind === 'removePool') {
      vmFallbackReasons.add('avm1-dynamic-clip-spawning');
      detectedPatterns.add('dynamic-entity-pool-candidate');
    }
    if (st.kind === 'startDrag' || st.kind === 'stopDrag') {
      vmFallbackReasons.add('avm1-drag-and-drop');
      detectedPatterns.add('drag-and-drop-candidate');
    }
    if (
      st.kind === 'setVar' &&
      st.varName &&
      st.varName.endsWith('_rotation') &&
      st.expr &&
      st.expr.includes('(atan2 ') &&
      /xmouse|ymouse/i.test(st.expr)
    ) {
      detectedPatterns.add('pointer-aim-candidate');
    }
  }
}

/**
 * Analyzes full SWF structure + actions and produces native declarative AST primitives
 * (:clip-timeline, :grid) plus an honest liftability verdict (pure-native-ast vs hybrid-vm vs vm-fallback).
 */
export function analyzeAndLiftSwfIntent(input: SwfIntentLiftInput): SwfIntentLiftOutput {
  const {
    ctx,
    entryFrame,
    entryStops,
    totalFrames,
    playableFrameCount = Math.max(1, totalFrames - entryFrame + 1),
    nativeFps,
    isActionScript3,
    isComplexVmSwf,
    hasDynamicSwf,
    preferNativeIntentLift,
    usedKeysCount,
    poolSlotCount,
    liftedStateButtonsCount,
    emittedSpriteTimelines,
    detectedGrids,
    trackTargets = [],
    canonicalShapeIdMap,
    svgDedupStats,
  } = input;

  const vmFallbackReasons = new Set<string>();
  const detectedPatterns = new Set<string>();
  const liftedReasons: string[] = [];

  // 1. Check structural & runtime VM requirements honestly
  if (isActionScript3 || ctx.abcBlocks.length > 0) {
    vmFallbackReasons.add('actionscript3-abc');
  }
  if (ctx.initActions.length > 0) {
    vmFallbackReasons.add('avm1-init-actions');
  }
  if (ctx.sounds.size > 0 || ctx.startSounds.length > 0) {
    vmFallbackReasons.add('swf-audio-engine');
  }
  let liftedDynamicTextCount = 0;
  if (ctx.editTexts.size > 0) {
    const hasEditableOrHtmlText = Array.from(ctx.editTexts.values()).some((et) => Boolean(et.editable || et.isHtml));
    if (hasEditableOrHtmlText) {
      vmFallbackReasons.add('swf-edit-text');
    } else {
      liftedDynamicTextCount = ctx.editTexts.size;
      detectedPatterns.add('classroom-dynamic-text-lifted');
      liftedReasons.push(
        `Lifted ${liftedDynamicTextCount} read-only DynamicText readout(s) directly to reactive SVG <text> bindings`
      );
    }
  }
  if (Object.keys(ctx.exportsMap).length > 0) {
    vmFallbackReasons.add('dynamic-export-linkage');
  }
  if (ctx.bitmaps.size > 0 || ctx.fillDefsCollector.patterns.length > 0) {
    vmFallbackReasons.add('swf-bitmap-defs');
  }
  if (isComplexVmSwf) {
    vmFallbackReasons.add('complex-swf-scale');
  }
  if (ctx.rawShapes && ctx.rawShapes.size > 0) {
    vmFallbackReasons.add('swf-lazy-raw-shapes');
  }

  const morphById = new Map<number, (typeof ctx.morphShapes)[number]>();
  for (const m of ctx.morphShapes) morphById.set(m.shapeId, m);

  const morphMaskCharIds = new Set<number>();
  const phaseGenByActor = new Map<string, number>();
  const namedEntries = new Map<string, SwfDisplayEntry>();

  // Inspect all frame display entries for surface FX, RGB ColorTransforms, ClipActions,
  // morph clipDepth masks (morph-mask-reveal), and same-symbol keyframe replacements (actor-phase-rig).
  const checkDisplayList = (entries: Iterable<SwfDisplayEntry>) => {
    const list = Array.isArray(entries) ? entries : Array.from(entries);
    if (hasAnySurfaceFilters(list)) vmFallbackReasons.add('swf-surface-filters');
    if (hasRgbColorTransform(list)) vmFallbackReasons.add('swf-rgb-color-transform');
    for (const e of list) {
      if (e.name && !namedEntries.has(e.name)) {
        namedEntries.set(e.name, e);
      }
      if (e.clipDepth && e.clipDepth > e.depth && morphById.has(e.characterId)) {
        morphMaskCharIds.add(e.characterId);
      }
      if (e.placementGen && e.placementGen > 0) {
        const actorKey = (e.name || `actor_${e.characterId}`).replace(/[^a-zA-Z0-9_]/g, '_') || `actor_${e.characterId}`;
        const prev = phaseGenByActor.get(actorKey) || 0;
        if (e.placementGen > prev) phaseGenByActor.set(actorKey, e.placementGen);
      }
      if (e.clipActions && e.clipActions.length > 0) {
        vmFallbackReasons.add('avm1-clip-actions');
        for (const ca of e.clipActions) {
          inspectActionRecordForVmBlockers(ca.actionRecord, vmFallbackReasons, detectedPatterns);
        }
      }
    }
  };
  checkDisplayList(ctx.activeDisplay.values());
  for (const tf of ctx.timelineFrames) {
    checkDisplayList(tf.entries.values());
  }

  // Inspect main timeline actions
  for (const ab of ctx.actionBlocks) {
    inspectActionRecordForVmBlockers(ab, vmFallbackReasons, detectedPatterns);
  }

  // Inspect sprite timelines & actions
  ctx.sprites.forEach((sp) => {
    if (sp.sounds && sp.sounds.length > 0) vmFallbackReasons.add('swf-audio-engine');
    for (const ab of sp.actions) {
      inspectActionRecordForVmBlockers(ab, vmFallbackReasons, detectedPatterns);
    }
    for (const snap of sp.frames) {
      checkDisplayList(snap.entries.values());
    }
  });

  // Inspect button actions
  ctx.buttons.forEach((btn) => {
    for (const ba of btn.actions) {
      inspectActionRecordForVmBlockers(ba.actionRecord, vmFallbackReasons, detectedPatterns);
    }
  });

  // 1b. General-purpose Clean Keyboard Mover Takeover detector:
  // When an SWF's only imperative logic is arrow-key or WASD movement of a single named actor
  // (no unlifted opcodes, no pools/audio/editText/ABC/filters/RGB transforms/arbitrary branches),
  // lift it directly onto (:use-skill "arrow-mover" ...) or (:use-skill "wasd-mover" ...) and drop (:swf-vm)!
  const stageW = Math.max(100, Math.round(ctx.frameRect?.width || 640));
  const stageH = Math.max(100, Math.round(ctx.frameRect?.height || 480));
  let liftedMoverSkill: {
    skillId: 'arrow-mover' | 'wasd-mover';
    actor: string;
    target: string;
    startX: number;
    startY: number;
    speed: number;
  } | null = null;

  const moverOnlyBlockers = new Set(['avm1-clip-actions', 'avm1-enter-frame-loop', 'avm1-keyboard-polling', 'avm1-conditional-branching']);
  const hasNonMoverBlocker = Array.from(vmFallbackReasons).some((r) => !moverOnlyBlockers.has(r));
  if (!hasNonMoverBlocker && vmFallbackReasons.has('avm1-keyboard-polling')) {
    const moverRecords: SwfActionRecord[] = [];
    for (const ab of ctx.actionBlocks) {
      if ((ab.enterFrameStatements && ab.enterFrameStatements.length > 0) || (ab.usedKeys && ab.usedKeys.length > 0)) {
        moverRecords.push(ab);
      }
    }
    const collectClipActionRecs = (entries: Iterable<SwfDisplayEntry>) => {
      for (const e of entries) {
        if (!e.clipActions) continue;
        for (const ca of e.clipActions) {
          if (ca.actionRecord) moverRecords.push(ca.actionRecord);
        }
      }
    };
    collectClipActionRecs(ctx.activeDisplay.values());
    for (const tf of ctx.timelineFrames) collectClipActionRecs(tf.entries.values());

    const keyDomCodes = new Set<string>();
    const movedActors = new Set<string>();
    const speeds: number[] = [];
    let allCleanAxisMoves = moverRecords.length > 0;
    const isKeyOnlyCond = (s: string) => /\bkey_(?:left|right|up|down|w|a|s|d)\b/i.test(s);

    for (const rec of moverRecords) {
      if (rec.hasUnliftedBytecode || rec.usesPreloaderApi || (rec.poolRequests && rec.poolRequests.length > 0)) {
        allCleanAxisMoves = false;
        break;
      }
      if (rec.branches && rec.branches.some((b) => !isKeyOnlyCond(String(b.condition || '')))) {
        allCleanAxisMoves = false;
        break;
      }
      for (const k of rec.usedKeys || []) keyDomCodes.add(k.domCode);
      const stmts = [...(rec.statements || []), ...(rec.enterFrameStatements || [])];
      for (const st of stmts) {
        if (st.kind === 'stop' || st.kind === 'play') continue;
        if (st.kind !== 'setVar' || !st.varName || !st.expr) {
          allCleanAxisMoves = false;
          break;
        }
        const mVar = st.varName.match(/^([a-zA-Z0-9_]+)_(x|y)$/);
        if (!mVar) {
          allCleanAxisMoves = false;
          break;
        }
        const whenStr = String(st.when || '');
        if (!isKeyOnlyCond(whenStr)) {
          allCleanAxisMoves = false;
          break;
        }
        const mStep = st.expr.match(/\(\s*[+-]\s+[a-zA-Z0-9_]+_(?:x|y)\s+(\d+(?:\.\d+)?)\s*\)/);
        if (mStep) speeds.push(Number(mStep[1]));
        movedActors.add(mVar[1]);
      }
      if (!allCleanAxisMoves) break;
    }

    const isArrows =
      keyDomCodes.size > 0 &&
      Array.from(keyDomCodes).every((c) => c === 'ArrowLeft' || c === 'ArrowRight' || c === 'ArrowUp' || c === 'ArrowDown');
    const isWasd =
      keyDomCodes.size > 0 &&
      Array.from(keyDomCodes).every((c) => c === 'KeyW' || c === 'KeyA' || c === 'KeyS' || c === 'KeyD');

    if (allCleanAxisMoves && movedActors.size === 1 && (isArrows || isWasd)) {
      const actor = Array.from(movedActors)[0];
      const entry = namedEntries.get(actor);
      const startX = formatNumCompact(entry?.matrix?.transX ?? stageW / 2);
      const startY = formatNumCompact(entry?.matrix?.transY ?? stageH / 2);
      const avgSpeed = speeds.length > 0 ? formatNumCompact(speeds.reduce((a, b) => a + b, 0) / speeds.length) : 8;
      liftedMoverSkill = {
        skillId: isArrows ? 'arrow-mover' : 'wasd-mover',
        actor,
        target: `#swf-inst-${actor}`,
        startX,
        startY,
        speed: Math.max(1, Math.min(40, avgSpeed)),
      };
      vmFallbackReasons.delete('avm1-clip-actions');
      vmFallbackReasons.delete('avm1-enter-frame-loop');
      vmFallbackReasons.delete('avm1-keyboard-polling');
      vmFallbackReasons.delete('avm1-conditional-branching');
      detectedPatterns.add('keyboard-mover-lifted');
      liftedReasons.push(
        `Lifted keyboard-driven actor "${actor}" directly onto reusable (:use-skill "${liftedMoverSkill.skillId}") with zero SWF VM`
      );
    }
  }

  // 1b2. General-purpose Drag-and-Drop (startDrag / stopDrag + hitTest / _droptarget) -> stage-drop-zone detector
  const allActionRecords: SwfActionRecord[] = [...ctx.actionBlocks];
  const collectActionRecsFromEntries = (entries: Iterable<SwfDisplayEntry>) => {
    for (const e of entries) {
      if (!e.clipActions) continue;
      for (const ca of e.clipActions) {
        if (ca.actionRecord) allActionRecords.push(ca.actionRecord);
      }
    }
  };
  collectActionRecsFromEntries(ctx.activeDisplay.values());
  for (const tf of ctx.timelineFrames) collectActionRecsFromEntries(tf.entries.values());
  ctx.sprites.forEach((sp) => {
    for (const ab of sp.actions) allActionRecords.push(ab);
  });
  ctx.buttons.forEach((btn) => {
    for (const ba of btn.actions) {
      if (ba.actionRecord) allActionRecords.push(ba.actionRecord);
    }
  });

  const dragClipSet = new Set<string>();
  const dropZoneSet = new Set<string>();
  const sharedObjectSlots = new Set<string>();
  let aimCandidateActor: { actor: string; target: string; cx: number; cy: number } | null = null;
  let allEnterFrameAreCleanAim = false;

  for (const rec of allActionRecords) {
    for (const dt of rec.dragTargets || []) {
      if (dt && dt !== '__root__') dragClipSet.add(dt);
    }
    for (const zt of rec.dropTargets || []) {
      if (zt && zt !== '__root__') dropZoneSet.add(zt);
    }
    for (const so of rec.usesSharedObject || []) {
      if (so) sharedObjectSlots.add(so);
    }
    for (const eh of rec.eventHandlers || []) {
      for (const st of eh.statements || []) {
        if (st.kind === 'startDrag') {
          const t = st.dragTarget || (eh.target && eh.target !== '__stage__' ? eh.target : '');
          if (t && t !== '__root__') dragClipSet.add(t);
        }
      }
    }
    for (const st of [...(rec.statements || []), ...(rec.enterFrameStatements || [])]) {
      if (st.kind === 'startDrag' && st.dragTarget && st.dragTarget !== '__root__') {
        dragClipSet.add(st.dragTarget);
      }
      if (
        !aimCandidateActor &&
        st.kind === 'setVar' &&
        st.varName &&
        st.varName.endsWith('_rotation') &&
        st.expr &&
        st.expr.includes('(atan2 ') &&
        /xmouse|ymouse/i.test(st.expr)
      ) {
        const actor = st.varName.slice(0, -'_rotation'.length);
        if (actor && actor !== 'swf') {
          const entry = namedEntries.get(actor);
          aimCandidateActor = {
            actor,
            target: `#swf-inst-${actor}`,
            cx: formatNumCompact(entry?.matrix?.transX ?? stageW / 2),
            cy: formatNumCompact(entry?.matrix?.transY ?? stageH / 2),
          };
        }
      }
    }
  }
  // Never treat a dragged clip as its own drop zone if other targets exist
  for (const d of dragClipSet) dropZoneSet.delete(d);

  let liftedDropZoneSkill: { targetSel: string; zonesSel: string; snap: boolean } | null = null;
  const dragOnlyBlockers = new Set([
    'avm1-drag-and-drop',
    'avm1-clip-actions',
    'avm1-script-event-handlers',
    'avm1-conditional-branching',
  ]);
  const hasNonDragBlocker = Array.from(vmFallbackReasons).some((r) => !dragOnlyBlockers.has(r));
  if (!liftedMoverSkill && !hasNonDragBlocker && vmFallbackReasons.has('avm1-drag-and-drop') && dragClipSet.size > 0) {
    let allCleanDrag = true;
    for (const rec of allActionRecords) {
      if (rec.hasUnliftedBytecode || rec.usesPreloaderApi || (rec.poolRequests && rec.poolRequests.length > 0)) {
        allCleanDrag = false;
        break;
      }
      const stmts = [
        ...(rec.statements || []),
        ...(rec.enterFrameStatements || []),
        ...((rec.eventHandlers || []).flatMap((eh) => eh.statements || [])),
      ];
      for (const st of stmts) {
        if (st.kind === 'stop' || st.kind === 'play' || st.kind === 'startDrag' || st.kind === 'stopDrag') continue;
        if (st.kind === 'setVar' && st.when && st.when.includes('(abs (- ')) continue;
        allCleanDrag = false;
        break;
      }
      if (!allCleanDrag) break;
    }
    if (allCleanDrag) {
      const targetSel = Array.from(dragClipSet).map((n) => `#swf-inst-${n}`).join(', ');
      const zonesSel = dropZoneSet.size > 0
        ? Array.from(dropZoneSet).map((n) => `#swf-inst-${n}`).join(', ')
        : '.drop-target';
      liftedDropZoneSkill = { targetSel, zonesSel, snap: dropZoneSet.size > 0 };
      for (const b of dragOnlyBlockers) vmFallbackReasons.delete(b);
      detectedPatterns.add('drag-and-drop-lifted');
      liftedReasons.push(
        `Lifted ${dragClipSet.size} startDrag/hitTest clip(s) directly onto reusable (:use-skill "stage-drop-zone") with zero SWF VM`
      );
    }
  }

  // 1b3. General-purpose Pointer-Aim (Math.atan2 + _xmouse/_ymouse -> _rotation) -> aim-target detector
  let liftedAimSkill: { actor: string; target: string; cx: number; cy: number } | null = null;
  const aimOnlyBlockers = new Set(['avm1-clip-actions', 'avm1-enter-frame-loop']);
  const hasNonAimBlocker = Array.from(vmFallbackReasons).some((r) => !aimOnlyBlockers.has(r));
  if (!liftedMoverSkill && !liftedDropZoneSkill && !hasNonAimBlocker && aimCandidateActor) {
    allEnterFrameAreCleanAim = true;
    let aimStmtCount = 0;
    for (const rec of allActionRecords) {
      if (rec.hasUnliftedBytecode || rec.usesPreloaderApi || (rec.poolRequests && rec.poolRequests.length > 0)) {
        allEnterFrameAreCleanAim = false;
        break;
      }
      for (const st of [...(rec.statements || []), ...(rec.enterFrameStatements || [])]) {
        if (st.kind === 'stop' || st.kind === 'play') continue;
        if (
          st.kind === 'setVar' &&
          st.varName === `${aimCandidateActor.actor}_rotation` &&
          st.expr &&
          st.expr.includes('(atan2 ') &&
          /xmouse|ymouse/i.test(st.expr)
        ) {
          aimStmtCount++;
          continue;
        }
        allEnterFrameAreCleanAim = false;
        break;
      }
      if (!allEnterFrameAreCleanAim) break;
    }
    if (allEnterFrameAreCleanAim && aimStmtCount > 0) {
      liftedAimSkill = aimCandidateActor;
      vmFallbackReasons.delete('avm1-clip-actions');
      vmFallbackReasons.delete('avm1-enter-frame-loop');
      detectedPatterns.add('pointer-aim-lifted');
      liftedReasons.push(
        `Lifted pointer-aiming actor "${liftedAimSkill.actor}" directly onto reusable (:use-skill "aim-target") with zero SWF VM`
      );
    }
  }

  // 1b4. AS3 / AVM2 ABC Signal Recognition & Pure-Native DoABC Lifting
  const abcSignalSet = new Set(ctx.abcSignals || []);
  if (abcSignalSet.size > 0) {
    if (abcSignalSet.has('KeyboardEvent')) detectedPatterns.add('keyboard-arcade-controls');
    if (abcSignalSet.has('MouseEvent')) detectedPatterns.add('as3-mouse-interactive');
    if (abcSignalSet.has('startDrag')) detectedPatterns.add('drag-and-drop-candidate');
    if (abcSignalSet.has('hitTest')) detectedPatterns.add('aabb-collision-candidate');
    if (abcSignalSet.has('atan2') && abcSignalSet.has('mouseXY')) detectedPatterns.add('pointer-aim-candidate');
    if (abcSignalSet.has('SharedObject')) {
      detectedPatterns.add('local-persistence-save');
      if (sharedObjectSlots.size === 0) sharedObjectSlots.add(ctx.sceneId || 'default');
    }
    if (abcSignalSet.has('scrollRect')) detectedPatterns.add('as3-scroll-viewport');
    if (abcSignalSet.has('ColorTransform')) detectedPatterns.add('as3-color-fx');
    if (abcSignalSet.has('TextField')) detectedPatterns.add('as3-text-input');
  }

  let as3LiftResult: SwfAbcIntentResult | null = null;
  if (
    preferNativeIntentLift &&
    vmFallbackReasons.has('actionscript3-abc') &&
    vmFallbackReasons.size === 1 &&
    ctx.abcBlocks.length > 0
  ) {
    const candidateAs3 = analyzeAndLiftAs3Abc(ctx, totalFrames, ctx.labels || []);
    if (candidateAs3.canLiftPureNative) {
      as3LiftResult = candidateAs3;
      vmFallbackReasons.delete('actionscript3-abc');
      for (const pat of candidateAs3.detectedPatterns) detectedPatterns.add(pat);
      liftedReasons.push(
        `Lifted AS3 DoABC (${candidateAs3.liftedHandlerCount} click handler(s), ${candidateAs3.liftedActionCount} action(s)) directly to pure native AST with zero AVM2 VM`
      );
    }
  }

  // 1b5. General-purpose AVM1 attachMovie / duplicateMovieClip + hitTest -> native :entity-pool & :collide detector
  const detectedPools: SwfIntentDetectedPool[] = [];
  const detectedCollisions: SwfIntentDetectedCollision[] = [];
  const liftedPoolBindings = new Map<string, SwfLiftedPoolBinding>();
  const liftedPoolVelocityVars = new Set<string>();
  const liftedCollisionWhenKeys = new Set<string>();
  let allPoolsCleanlyResolved = false;

  const poolAndScriptBlockers = new Set([
    'avm1-dynamic-clip-spawning',
    'dynamic-export-linkage',
    'avm1-clip-actions',
    'avm1-enter-frame-loop',
    'avm1-keyboard-polling',
    'avm1-conditional-branching',
    'avm1-script-event-handlers',
    'avm1-timer-loop',
    ...(dragClipSet.size > 0 ? ['avm1-drag-and-drop'] : []),
  ]);
  const hasHardNonPoolBlocker = Array.from(vmFallbackReasons).some((r) => !poolAndScriptBlockers.has(r));

  if (
    preferNativeIntentLift &&
    !hasHardNonPoolBlocker &&
    vmFallbackReasons.has('avm1-dynamic-clip-spawning')
  ) {
    const shapeByCharId = new Map<number, SwfParsedShape>();
    for (const sh of ctx.shapes) {
      if (!ctx.editTexts.has(sh.charId)) shapeByCharId.set(sh.charId, sh);
    }

    const exportsLower = new Map<string, number>();
    for (const [expName, cid] of Object.entries(ctx.exportsMap || {})) {
      exportsLower.set(expName.toLowerCase(), cid);
    }

    const resolveSimpleShapeCharId = (charId: number | undefined): number | null => {
      if (!charId) return null;
      if (shapeByCharId.has(charId)) return charId;
      const sp = ctx.sprites.get(charId);
      if (sp && sp.frameCount <= 1 && sp.actions.length === 0 && sp.frames.length > 0) {
        const firstEntries = Array.from(sp.frames[0].entries.values());
        if (firstEntries.length === 1 && shapeByCharId.has(firstEntries[0].characterId)) {
          return firstEntries[0].characterId;
        }
      }
      return null;
    };

    const rawPoolRequests = new Map<string, { sourceClip: string; poolBase: string }>();
    for (const rec of allActionRecords) {
      for (const pr of rec.poolRequests || []) {
        const key = sanitizeAstIdent(pr.poolBase);
        if (key && !rawPoolRequests.has(key)) {
          rawPoolRequests.set(key, { sourceClip: pr.sourceClip, poolBase: pr.poolBase });
        }
      }
      const stmts = [
        ...(rec.statements || []),
        ...(rec.enterFrameStatements || []),
        ...((rec.eventHandlers || []).flatMap((eh) => eh.statements || [])),
      ];
      for (const st of stmts) {
        if (st.kind === 'spawnPool' && st.poolBase) {
          const key = sanitizeAstIdent(st.poolBase);
          if (key && !rawPoolRequests.has(key)) {
            rawPoolRequests.set(key, { sourceClip: st.sourceClip || st.poolBase, poolBase: st.poolBase });
          }
        }
      }
    }

    // Collect constant per-frame pool velocities from enterFrame statements (e.g. bullet_y = (- bullet_y 8))
    const poolVelPxPerFrame = new Map<string, { vx: number; vy: number }>();
    for (const rec of allActionRecords) {
      for (const st of [...(rec.enterFrameStatements || []), ...(rec.statements || [])]) {
        if (st.kind !== 'setVar' || st.when || !st.varName || !st.expr) continue;
        const mVar = st.varName.match(/^([a-zA-Z0-9_]+)_(x|y)$/);
        if (!mVar) continue;
        const baseKey = sanitizeAstIdent(mVar[1]);
        if (!rawPoolRequests.has(baseKey)) continue;
        const mStep = st.expr.match(/^\(\s*([+-])\s+([a-zA-Z0-9_]+)_(x|y)\s+(\d+(?:\.\d+)?)\s*\)$/);
        if (!mStep || mStep[2] !== mVar[1] || mStep[3] !== mVar[2]) continue;
        const step = (mStep[1] === '-' ? -1 : 1) * Number(mStep[4]);
        const cur = poolVelPxPerFrame.get(baseKey) || { vx: 0, vy: 0 };
        if (mVar[2] === 'x') cur.vx = step;
        else cur.vy = step;
        poolVelPxPerFrame.set(baseKey, cur);
        liftedPoolVelocityVars.add(st.varName);
      }
    }

    // Resolve each requested pool to a concrete canonical <defs> SVG shape & native :entity-pool spec
    let canResolveAllPools = rawPoolRequests.size > 0;
    const coveredExportCharIds = new Set<number>();

    for (const [poolId, req] of rawPoolRequests.entries()) {
      const exportChar =
        ctx.exportsMap?.[req.sourceClip] ??
        exportsLower.get(req.sourceClip.toLowerCase());
      const namedSrc = namedEntries.get(req.sourceClip);
      const rawCharId = exportChar ?? namedSrc?.characterId;
      const shapeCharId = resolveSimpleShapeCharId(rawCharId);
      if (!shapeCharId) {
        canResolveAllPools = false;
        break;
      }
      if (exportChar !== undefined) coveredExportCharIds.add(exportChar);

      const canonicalId = canonicalShapeIdMap?.get(shapeCharId) ?? shapeCharId;
      const shape = shapeByCharId.get(shapeCharId)!;
      const w = Math.max(8, Math.round(shape.bbox?.w || 20));
      const h = Math.max(8, Math.round(shape.bbox?.h || 20));
      const r = Math.max(6, Math.round(Math.max(w, h) * 0.5));
      const vel = poolVelPxPerFrame.get(poolId) || { vx: 0, vy: 0 };
      const spawnVx = formatNumCompact(vel.vx * Math.max(1, nativeFps));
      const spawnVy = formatNumCompact(vel.vy * Math.max(1, nativeFps));

      const spawnOriginActor =
        namedSrc && req.sourceClip
          ? sanitizeAstIdent(req.sourceClip)
          : undefined;
      const defaultX = formatNumCompact(namedSrc?.matrix?.transX ?? stageW / 2);
      const defaultY = formatNumCompact(namedSrc?.matrix?.transY ?? stageH / 2);

      detectedPools.push({
        id: poolId,
        sourceClip: req.sourceClip,
        charId: shapeCharId,
        symbol: `#swf-shape-${canonicalId}`,
        container: `#swf-pool-layer-${poolId}`,
        capacity: 32,
        width: w,
        height: h,
        radius: r,
        spawnX: defaultX,
        spawnY: defaultY,
        spawnVx,
        spawnVy,
        bounds: 'despawn',
        boundsRect: `0,0,${stageW},${stageH}`,
        ttl: 8,
        ...(spawnOriginActor ? { spawnOriginActor } : {}),
      });
      liftedPoolBindings.set(poolId, {
        poolId,
        spawnOriginActor,
        defaultX,
        defaultY,
      });
    }

    // Ensure every ExportAssets entry is either lifted to a pool or a plain static shape (never an unlifted scripted sprite)
    if (canResolveAllPools && Object.keys(ctx.exportsMap || {}).length > 0) {
      for (const cid of Object.values(ctx.exportsMap)) {
        if (coveredExportCharIds.has(cid)) continue;
        if (!resolveSimpleShapeCharId(cid)) {
          canResolveAllPools = false;
          break;
        }
      }
    }

    if (canResolveAllPools && detectedPools.length > 0) {
      allPoolsCleanlyResolved = true;
      const poolIdSet = new Set(detectedPools.map((p) => p.id));

      // Scan hitTest-guarded statements involving any lifted pool -> native (:collide ...) rules
      const hitTestGroups = new Map<string, { clipA: string; clipB: string; stmts: Array<NonNullable<SwfActionRecord['statements']>[number]> }>();
      const hitTestRe = /\(\s*<\s*\(\s*abs\s*\(\s*-\s+([a-zA-Z0-9_]+)_x\s+([a-zA-Z0-9_]+)_x\s*\)\s*\)\s+(\d+(?:\.\d+)?)\s*\)/;

      for (const rec of allActionRecords) {
        const allSt = [
          ...(rec.statements || []),
          ...(rec.enterFrameStatements || []),
          ...((rec.eventHandlers || []).flatMap((eh) => eh.statements || [])),
        ];
        for (const st of allSt) {
          if (!st.when) continue;
          const m = st.when.match(hitTestRe);
          if (!m) continue;
          const aId = sanitizeAstIdent(m[1]);
          const bId = sanitizeAstIdent(m[2]);
          if (!poolIdSet.has(aId) && !poolIdSet.has(bId)) continue;
          const g = hitTestGroups.get(st.when) || { clipA: aId, clipB: bId, stmts: [] };
          g.stmts.push(st);
          hitTestGroups.set(st.when, g);
        }
      }

      // Check which stage actors actually have reactive x/y movement (vs fixed static placement)
      const dynamicActorVars = new Set<string>();
      for (const rec of allActionRecords) {
        for (const st of [...(rec.statements || []), ...(rec.enterFrameStatements || [])]) {
          if (st.kind === 'setVar' && st.varName) dynamicActorVars.add(st.varName);
        }
      }

      for (const [whenKey, grp] of hitTestGroups.entries()) {
        const aIsPool = poolIdSet.has(grp.clipA);
        const bIsPool = poolIdSet.has(grp.clipB);
        const poolA = aIsPool ? grp.clipA : grp.clipB;
        const other = aIsPool ? grp.clipB : grp.clipA;
        const otherIsPool = aIsPool ? bIsPool : aIsPool;

        let despawnA = false;
        let despawnB = false;
        let incVar: string | undefined;
        let delta: number | undefined;
        let setVar: string | undefined;
        let setVal: string | number | undefined;
        let allStmtsSupported = grp.stmts.length > 0;

        for (const st of grp.stmts) {
          if (st.kind === 'removePool' && st.poolBase) {
            const rid = sanitizeAstIdent(st.poolBase);
            if (rid === poolA) despawnA = true;
            else if (otherIsPool && rid === other) despawnB = true;
            else allStmtsSupported = false;
          } else if (st.kind === 'setVar' && st.varName && st.expr) {
            if (st.varName === `${poolA}_visible` && st.expr.trim() === '0') {
              despawnA = true;
            } else if (otherIsPool && st.varName === `${other}_visible` && st.expr.trim() === '0') {
              despawnB = true;
            } else {
              const mInc = st.expr.match(/^\(\s*([+-])\s+([a-zA-Z0-9_]+)\s+(\d+(?:\.\d+)?)\s*\)$/);
              if (mInc && mInc[2] === st.varName && !incVar) {
                incVar = st.varName;
                delta = (mInc[1] === '-' ? -1 : 1) * Number(mInc[3]);
              } else if (!setVar && /^-?\d+(?:\.\d+)?$/.test(st.expr.trim())) {
                setVar = st.varName;
                setVal = Number(st.expr.trim());
              } else {
                allStmtsSupported = false;
              }
            }
          } else {
            allStmtsSupported = false;
          }
        }

        if (!allStmtsSupported) continue;

        const col: SwfIntentDetectedCollision = {
          a: poolA,
          shape: 'aabb',
          ...(despawnA ? { despawnA: true } : {}),
          ...(despawnB ? { despawnB: true } : {}),
          ...(incVar ? { incVar, delta: delta ?? 1 } : {}),
          ...(setVar !== undefined && setVal !== undefined ? { setVar, setVal } : {}),
          matchedWhenKeys: [whenKey],
        };

        if (otherIsPool) {
          col.b = other;
        } else {
          const otherEntry = namedEntries.get(other);
          const otherShape = otherEntry ? shapeByCharId.get(otherEntry.characterId) : undefined;
          const ow = Math.max(12, Math.round(otherShape?.bbox?.w || 32));
          const oh = Math.max(12, Math.round(otherShape?.bbox?.h || 32));
          if (dynamicActorVars.has(`${other}_x`) || dynamicActorVars.has(`${other}_y`)) {
            col.bX = `${other}_x`;
            col.bY = `${other}_y`;
            col.bW = ow;
            col.bH = oh;
          } else if (otherEntry) {
            col.bX = formatNumCompact((otherEntry.matrix?.transX ?? 0) + (otherShape?.bbox?.x ?? 0) + ow * 0.5);
            col.bY = formatNumCompact((otherEntry.matrix?.transY ?? 0) + (otherShape?.bbox?.y ?? 0) + oh * 0.5);
            col.bW = ow;
            col.bH = oh;
          } else {
            col.target = `#swf-inst-${other}`;
          }
        }

        detectedCollisions.push(col);
        liftedCollisionWhenKeys.add(whenKey);
      }
    } else {
      detectedPools.length = 0;
      liftedPoolBindings.clear();
      liftedPoolVelocityVars.clear();
    }
  }

  // 1c. General-purpose AVM1 ActionScript -> Native Capability-Sandboxed (:script ...) Lifter:
  // When an SWF's remaining blockers are purely clean, self-contained AVM1 scripts (onEnterFrame loops,
  // conditional branches, clipActions, eventHandlers, lifted :entity-pool spawns, or multi-key/score logic)
  // with zero hard VM-only dependencies (no unlifted ABC/AS3, no Flash audio/EditText/bitmaps/filters/RGB transforms),
  // lift directly into a native (:script :id "swf-lifted-logic" ...) module powered by lazy ASTScriptVM and drop (:swf-vm)!
  const scriptLiftOnlyBlockers = new Set([
    'avm1-clip-actions',
    'avm1-enter-frame-loop',
    'avm1-keyboard-polling',
    'avm1-conditional-branching',
    'avm1-script-event-handlers',
    'avm1-timer-loop',
    ...(dragClipSet.size > 0 ? ['avm1-drag-and-drop'] : []),
    ...(allPoolsCleanlyResolved ? ['avm1-dynamic-clip-spawning', 'dynamic-export-linkage'] : []),
  ]);
  let liftedScriptResult: ReturnType<typeof liftAvm1ToNativeScript> | null = null;
  const hasNonScriptBlocker = Array.from(vmFallbackReasons).some((r) => !scriptLiftOnlyBlockers.has(r));
  const hasAnyScriptableBlocker = Array.from(vmFallbackReasons).some((r) => scriptLiftOnlyBlockers.has(r));
  const hasQuizButtons = Array.from(ctx.buttons.values()).some((btn) =>
    btn.actions.some((ba) => {
      const stmts = ba.actionRecord.statements || [];
      return stmts.some((s) => s.kind === 'setVar') && stmts.length > 1;
    })
  );

  if (!liftedMoverSkill && !liftedDropZoneSkill && !liftedAimSkill && !as3LiftResult && !hasNonScriptBlocker && (hasAnyScriptableBlocker || hasQuizButtons)) {
    const candidate = liftAvm1ToNativeScript({
      ctx,
      entryFrame,
      totalFrames,
      playableFrameCount,
      trackTargets,
      allowDragDropCoexist: dragClipSet.size > 0,
      ...(allPoolsCleanlyResolved
        ? {
            liftedPools: liftedPoolBindings,
            liftedPoolVelocityVars,
            liftedCollisionWhenKeys,
          }
        : {}),
    });
    const liftedCapSet = new Set(candidate.liftedCapabilities || []);
    if (allPoolsCleanlyResolved && liftedCapSet.has('avm1-dynamic-clip-spawning')) {
      liftedCapSet.add('dynamic-export-linkage');
    }
    const coversAllRemaining = Array.from(vmFallbackReasons).every((r) => liftedCapSet.has(r));
    if (candidate.lifted && coversAllRemaining) {
      liftedScriptResult = candidate;
      const liftedDragCoexist = vmFallbackReasons.has('avm1-drag-and-drop') && liftedCapSet.has('avm1-drag-and-drop');
      for (const b of liftedCapSet) {
        vmFallbackReasons.delete(b);
      }
      if (liftedDragCoexist && dragClipSet.size > 0 && !liftedDropZoneSkill) {
        const targetSel = Array.from(dragClipSet).map((n) => `#swf-inst-${n}`).join(', ');
        const zonesSel = dropZoneSet.size > 0
          ? Array.from(dropZoneSet).map((n) => `#swf-inst-${n}`).join(', ')
          : '.drop-target';
        liftedDropZoneSkill = { targetSel, zonesSel, snap: dropZoneSet.size > 0 };
        detectedPatterns.add('drag-and-drop-lifted');
      }
      if (allPoolsCleanlyResolved && detectedPools.length > 0) {
        detectedPatterns.add('native-entity-pool-lifted');
        liftedReasons.push(
          `Lifted ${detectedPools.length} AVM1 attachMovie/duplicateMovieClip pool(s)${detectedCollisions.length > 0 ? ` & ${detectedCollisions.length} hitTest collision rule(s)` : ''} directly onto zero-GC (:entity-pool) & (:collide)`
        );
      }
      detectedPatterns.add('avm1-lifted-to-native-script');
      for (const cp of candidate.classroomPatterns || []) {
        detectedPatterns.add(cp);
      }
      liftedReasons.push(
        `Lifted ${candidate.statementCount} AVM1 ActionScript statement(s)${candidate.handlerCount > 0 ? ` & ${candidate.handlerCount} handler(s)` : ''}${candidate.timerCount > 0 ? ` & ${candidate.timerCount} timer(s)` : ''} directly into capability-sandboxed (:script "swf-lifted-logic") with zero SWF VM`
      );
    }
  }

  // 2. Collect lifted native primitives
  const detectedClips: SwfIntentDetectedClip[] = [];

  // A. MorphShape -> native :clip-timeline :mode "morph" (and morph-mask-reveal when used as clipDepth mask)
  for (const m of ctx.morphShapes) {
    detectedClips.push({
      id: `morph_${m.shapeId}`,
      kind: 'morph',
      target: `#${m.id}`,
      mode: 'morph',
      frames: [m.startD, m.endD],
      fps: Math.max(1, Math.round(nativeFps) || 24),
      loop: true,
      autoplay: true,
    });
  }
  if (ctx.morphShapes.length > 0) {
    detectedPatterns.add('morph-animation');
    liftedReasons.push(
      `Lifted ${ctx.morphShapes.length} DefineMorphShape(s) to native :clip-timeline (:mode "morph")`
    );
  }
  if (morphMaskCharIds.size > 0) {
    detectedPatterns.add('morph-mask-reveal');
  }
  if (phaseGenByActor.size > 0) {
    detectedPatterns.add('actor-phase-rig-candidate');
  }

  // B. Clean multi-frame DefineSprite -> native :clip-timeline :mode "visibility"
  for (const st of emittedSpriteTimelines) {
    detectedClips.push({
      id: st.id,
      kind: 'sprite',
      target: st.target,
      mode: 'visibility',
      frames: st.frames,
      fps: st.fps,
      loop: st.loop,
      autoplay: st.autoplay,
      frameVar: st.frameVar,
    });
  }
  if (emittedSpriteTimelines.length > 0) {
    detectedPatterns.add('multi-frame-sprite');
    liftedReasons.push(
      `Lifted ${emittedSpriteTimelines.length} multi-frame DefineSprite(s) to native :clip-timeline (:mode "visibility")`
    );
  }

  // C. Repeating-symbol 2D tilemaps -> native :grid
  if (detectedGrids.length > 0) {
    detectedPatterns.add('symbol-grid-lattice');
    const g0 = detectedGrids[0];
    liftedReasons.push(
      `Detected ${g0.cols}x${g0.rows} repeating-symbol lattice (${g0.instanceCount} instances) -> native :grid`
    );
  }

  // D. Interactive buttons & navigation
  if (ctx.buttons.size > 0) {
    detectedPatterns.add('interactive-buttons');
    if (liftedStateButtonsCount > 0) {
      liftedReasons.push(
        `Lifted ${liftedStateButtonsCount} DefineButton(s) to reusable (:use-skill "state-button" ...) with zero-JS declarative actions`
      );
    } else {
      liftedReasons.push(
        `Lifted ${ctx.buttons.size} DefineButton(s) into declarative SVG states & zero-JS gestures`
      );
    }
  }

  const canDropSwfVm = vmFallbackReasons.size === 0;
  const omitSwfVm = canDropSwfVm && preferNativeIntentLift;
  const useFrameTimelineSkill = Boolean(
    omitSwfVm &&
    hasDynamicSwf &&
    !isComplexVmSwf &&
    entryFrame === 1 &&
    totalFrames > 1
  );

  if (totalFrames > 1) {
    detectedPatterns.add('multi-frame-timeline');
    if (useFrameTimelineSkill) {
      liftedReasons.push(
        `Lifted ${totalFrames}-frame SWF timeline to reusable (:use-skill "frame-timeline" :timeline "swf" :frames ${totalFrames} :fps ${Math.max(1, Math.round(nativeFps) || 24)})`
      );
    } else if (vmFallbackReasons.size === 0) {
      liftedReasons.push(`Lifted ${totalFrames}-frame SWF timeline into native declarative rules & bindings`);
    }
  } else if (ctx.shapes.length > 0 && detectedClips.length === 0 && detectedGrids.length === 0) {
    detectedPatterns.add('static-vector-scene');
    liftedReasons.push(`Extracted ${ctx.shapes.length} pure W3C SVG vector shape(s)`);
  }

  if (usedKeysCount > 0) {
    detectedPatterns.add('keyboard-arcade-controls');
  }
  if (poolSlotCount > 0) {
    detectedPatterns.add('dynamic-entity-pool-candidate');
  }

  // 2b. Synthesize reusable (:use-skill ...) takeover blueprints for Run-to-Convert / Nano / pure-native lifts
  const recommendedSkillsSet = new Set<string>();
  const takeoverSkillAst: string[] = [];
  const emittedTakeoverSkillLines: string[] = [];

  if (liftedMoverSkill) {
    const moverLine = `  (:use-skill "${liftedMoverSkill.skillId}" :actor "${escapeAstString(liftedMoverSkill.actor)}" :target "${escapeAstString(liftedMoverSkill.target)}" :start-x ${liftedMoverSkill.startX} :start-y ${liftedMoverSkill.startY} :min-x 0 :max-x ${stageW} :min-y 0 :max-y ${stageH} :speed ${liftedMoverSkill.speed})`;
    recommendedSkillsSet.add(liftedMoverSkill.skillId);
    takeoverSkillAst.push(moverLine.trim());
    if (omitSwfVm) {
      emittedTakeoverSkillLines.push(moverLine);
    }
  }

  // Drag-and-drop -> (:use-skill "stage-drop-zone" ...)
  if (liftedDropZoneSkill) {
    const dzLine = `  (:use-skill "stage-drop-zone" :target "${escapeAstString(liftedDropZoneSkill.targetSel)}" :zones "${escapeAstString(liftedDropZoneSkill.zonesSel)}" :snap ${liftedDropZoneSkill.snap ? 'true' : 'false'} :return-on-miss false :lock-on-drop false)`;
    recommendedSkillsSet.add('stage-drop-zone');
    takeoverSkillAst.push(dzLine.trim());
    if (omitSwfVm) {
      emittedTakeoverSkillLines.push(dzLine);
    }
  } else if (detectedPatterns.has('drag-and-drop-candidate')) {
    const targetSel = dragClipSet.size > 0
      ? Array.from(dragClipSet).map((n) => `#swf-inst-${n}`).join(', ')
      : '.draggable-item';
    const zonesSel = dropZoneSet.size > 0
      ? Array.from(dropZoneSet).map((n) => `#swf-inst-${n}`).join(', ')
      : '.drop-target';
    recommendedSkillsSet.add('stage-drop-zone');
    takeoverSkillAst.push(
      `(:use-skill "stage-drop-zone" :target "${escapeAstString(targetSel)}" :zones "${escapeAstString(zonesSel)}" :snap true :return-on-miss false)`
    );
  }

  // Pointer-aim -> (:use-skill "aim-target" ...)
  if (liftedAimSkill) {
    const aimLine = `  (:use-skill "aim-target" :target "${escapeAstString(liftedAimSkill.target)}" :cx ${liftedAimSkill.cx} :cy ${liftedAimSkill.cy} :angle-var "${escapeAstString(liftedAimSkill.actor)}_rotation" :min -180 :max 180 :stage-aim true :track-hover true)`;
    recommendedSkillsSet.add('aim-target');
    takeoverSkillAst.push(aimLine.trim());
    if (omitSwfVm) {
      emittedTakeoverSkillLines.push(aimLine);
    }
  } else if (detectedPatterns.has('pointer-aim-candidate')) {
    const target = aimCandidateActor ? aimCandidateActor.target : '#aim-nozzle';
    const cx = aimCandidateActor ? aimCandidateActor.cx : Math.round(stageW / 2);
    const cy = aimCandidateActor ? aimCandidateActor.cy : Math.round(stageH / 2);
    const angleVar = aimCandidateActor ? `${aimCandidateActor.actor}_rotation` : 'aimAngle';
    recommendedSkillsSet.add('aim-target');
    takeoverSkillAst.push(
      `(:use-skill "aim-target" :target "${escapeAstString(target)}" :cx ${cx} :cy ${cy} :angle-var "${escapeAstString(angleVar)}" :min -180 :max 180 :stage-aim true :track-hover true)`
    );
  }

  // SharedObject local persistence -> (:use-skill "local-save" ...)
  if (detectedPatterns.has('local-persistence-save')) {
    const slot = Array.from(sharedObjectSlots)[0] || ctx.sceneId || 'default';
    recommendedSkillsSet.add('local-save');
    takeoverSkillAst.push(
      `(:use-skill "local-save" :slot "${escapeAstString(slot)}" :vars "score" :score-var "score" :best-var "bestScore")`
    );
  }

  // AS3 / AVM2 reusable skill blueprints (state-button, scroll-viewport, color-fx, text-box)
  if (detectedPatterns.has('as3-mouse-interactive') && !recommendedSkillsSet.has('state-button')) {
    recommendedSkillsSet.add('state-button');
    takeoverSkillAst.push(`(:use-skill "state-button" :id "as3-btn" :target "#btn-action")`);
  }
  if (detectedPatterns.has('as3-scroll-viewport')) {
    recommendedSkillsSet.add('scroll-viewport');
    takeoverSkillAst.push(`(:use-skill "scroll-viewport" :target "#viewport-content" :width ${stageW} :height ${stageH})`);
  }
  if (detectedPatterns.has('as3-color-fx')) {
    recommendedSkillsSet.add('color-fx');
    takeoverSkillAst.push(`(:use-skill "color-fx" :target "#fx-stage")`);
  }
  if (detectedPatterns.has('as3-text-input')) {
    recommendedSkillsSet.add('text-box');
    takeoverSkillAst.push(`(:use-skill "text-box" :target "#text-box")`);
  }

  // Morph clipDepth masks -> (:use-skill "morph-mask-reveal" ...)
  if (morphMaskCharIds.size > 0) {
    let emittedMasks = 0;
    morphMaskCharIds.forEach((cid) => {
      if (emittedMasks >= 3) return;
      const m = morphById.get(cid);
      if (!m) return;
      emittedMasks++;
      const maskLine = `  (:use-skill "morph-mask-reveal" :mask "swf_mask_${cid}" :target "#${escapeAstString(m.id)}" :start-d "${escapeAstString(m.startD)}" :end-d "${escapeAstString(m.endD)}" :speed 1.2 :auto-cycle 1 :initial-active 1)`;
      recommendedSkillsSet.add('morph-mask-reveal');
      takeoverSkillAst.push(maskLine.trim());
      if (omitSwfVm) {
        emittedTakeoverSkillLines.push(maskLine);
        liftedReasons.push(`Lifted morph clipDepth mask #${cid} onto reusable (:use-skill "morph-mask-reveal")`);
      }
    });
  }

  // Same-symbol keyframe replacements -> (:use-skill "actor-phase-rig" ...)
  if (phaseGenByActor.size > 0) {
    const topPhased = Array.from(phaseGenByActor.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2);
    for (const [actorName, maxGen] of topPhased) {
      const phaseCount = Math.max(2, Math.min(4, maxGen + 1));
      recommendedSkillsSet.add('actor-phase-rig');
      takeoverSkillAst.push(
        `(:use-skill "actor-phase-rig" :actor "${escapeAstString(actorName)}" :phase-count ${phaseCount} :max-phase ${phaseCount - 1} :auto-cycle 1 :phase-dur 2.0)`
      );
    }
  }

  // Modal labeled screens (e.g. title / game / gameover) -> (:use-skill "mode-screens" ...)
  const distinctLabels = Array.from(new Set((ctx.labels || []).map((l) => l.name.trim()).filter(Boolean)));
  if (distinctLabels.length >= 2 && distinctLabels.length <= 6) {
    const modeCount = Math.max(2, Math.min(4, distinctLabels.length));
    detectedPatterns.add('modal-screen-states');
    recommendedSkillsSet.add('mode-screens');
    takeoverSkillAst.push(`(:use-skill "mode-screens" :mode-var "game_mode" :initial-mode 1 :max-mode ${modeCount})`);
  }

  // Arcade wave / shooter takeover blueprint (keyboard + dynamic pool or collision)
  if (
    !liftedMoverSkill &&
    detectedPatterns.has('keyboard-arcade-controls') &&
    (detectedPatterns.has('dynamic-entity-pool-candidate') || detectedPatterns.has('aabb-collision-candidate'))
  ) {
    const likelyPlayer =
      Array.from(namedEntries.keys()).find((n) => /^(ship|player|hero|craft|tank|fighter)/i.test(n)) ||
      Array.from(namedEntries.keys())[0] ||
      'ship';
    const pEntry = namedEntries.get(likelyPlayer);
    const sx = formatNumCompact(pEntry?.matrix?.transX ?? stageW / 2);
    const sy = formatNumCompact(pEntry?.matrix?.transY ?? Math.round(stageH * 0.85));
    recommendedSkillsSet.add('arcade-wave-loop');
    takeoverSkillAst.push(
      `(:use-skill "arcade-wave-loop" :actor "${escapeAstString(likelyPlayer)}" :target "#${escapeAstString(likelyPlayer)}" :start-x ${sx} :start-y ${sy} :min-x 0 :max-x ${stageW} :min-y 0 :max-y ${stageH} :speed 8)`
    );
  } else if (!liftedMoverSkill && detectedPatterns.has('keyboard-arcade-controls')) {
    recommendedSkillsSet.add('arrow-mover');
    takeoverSkillAst.push(
      `(:use-skill "arrow-mover" :actor "player" :target "#player" :start-x ${Math.round(stageW / 2)} :start-y ${Math.round(stageH / 2)} :min-x 0 :max-x ${stageW} :min-y 0 :max-y ${stageH} :speed 8)`
    );
  }

  const liftedSkills: string[] = [];
  if (useFrameTimelineSkill) liftedSkills.push('frame-timeline');
  if (liftedStateButtonsCount > 0) liftedSkills.push('state-button');
  if (omitSwfVm && liftedMoverSkill) liftedSkills.push(liftedMoverSkill.skillId);
  if (omitSwfVm && liftedDropZoneSkill) liftedSkills.push('stage-drop-zone');
  if (omitSwfVm && liftedAimSkill) liftedSkills.push('aim-target');
  if (omitSwfVm && morphMaskCharIds.size > 0) liftedSkills.push('morph-mask-reveal');

  const hasRecognizedNativeIntents =
    detectedClips.length > 0 ||
    detectedGrids.length > 0 ||
    ctx.buttons.size > 0 ||
    usedKeysCount > 0 ||
    poolSlotCount > 0 ||
    morphMaskCharIds.size > 0 ||
    phaseGenByActor.size > 0 ||
    detectedPatterns.has('aabb-collision-candidate') ||
    detectedPatterns.has('drag-and-drop-candidate') ||
    detectedPatterns.has('pointer-aim-candidate') ||
    detectedPatterns.has('local-persistence-save') ||
    recommendedSkillsSet.size > 0;

  const liftMode: SwfIntentLiftMode = omitSwfVm
    ? 'pure-native-ast'
    : hasRecognizedNativeIntents
    ? 'hybrid-vm'
    : 'vm-fallback';

  // 3. Emit native declarative S-expression blocks when pure-native lifting is active
  // (Never inject extra runtime timers onto VM-owned stages so AVM1/AVM2 retains 100% exclusive authority.)
  const astSections: string[] = [];
  let frameTimelineSkillAst = '';

  const effectiveEntryStops = Boolean(entryStops || as3LiftResult?.entryStops);
  if (useFrameTimelineSkill) {
    const safeFps = Math.max(1, Number(nativeFps.toFixed(2)) || 24);
    const labelPairs: string[] = [];
    for (const lbl of ctx.labels || []) {
      const cleanName = String(lbl.name || '').replace(/[,="\\]/g, '').trim();
      if (cleanName && Number.isFinite(lbl.frame) && lbl.frame >= 1 && lbl.frame <= totalFrames) {
        labelPairs.push(`${cleanName}=${Math.round(lbl.frame)}`);
      }
    }
    const labelsAttr = labelPairs.length > 0 ? ` :labels "${escapeAstString(labelPairs.join(','))}"` : '';
    frameTimelineSkillAst = `  (:use-skill "frame-timeline" :timeline "swf" :frames ${totalFrames} :fps ${safeFps} :start-frame 1 :start-playing ${effectiveEntryStops ? 0 : 1} :loop 1${labelsAttr})\n`;
  }

  if (omitSwfVm && detectedClips.length > 0) {
    const clipLines = detectedClips.map((c) => {
      const framesList = c.frames.map((f) => `"${escapeAstString(f)}"`).join(' ');
      const frameVarAttr = c.frameVar ? ` :frame-var "${escapeAstString(c.frameVar)}"` : '';
      return `    (:clip-timeline :id "${escapeAstString(c.id)}" :target "${escapeAstString(c.target)}" :mode "${c.mode}" :frames (${framesList}) :fps ${c.fps} :loop ${c.loop ? 'true' : 'false'} :autoplay ${c.autoplay ? 'true' : 'false'}${frameVarAttr})`;
    });
    astSections.push(`\n  (:clip-timelines (\n${clipLines.join('\n')}\n  ))\n`);
  }

  if (omitSwfVm && detectedGrids.length > 0) {
    const gridLines = detectedGrids.map((g) => {
      const syms = g.symbols.map((s) => `"${escapeAstString(s)}"`).join(' ');
      return `    (:grid :id "${escapeAstString(g.id)}" :target "${escapeAstString(g.target)}" :cols ${g.cols} :rows ${g.rows} :cell-w ${g.cellW} :cell-h ${g.cellH} :x ${g.x} :y ${g.y} :rule "none" :symbols (${syms}) :initial "${escapeAstString(g.initial)}")`;
    });
    astSections.push(`\n  (:grids (\n${gridLines.join('\n')}\n  ))\n`);
  }

  const poolsLiftedActive = Boolean(omitSwfVm && allPoolsCleanlyResolved && detectedPools.length > 0);
  if (poolsLiftedActive) {
    const poolLines = detectedPools.map((p) =>
      `    (:entity-pool :id "${escapeAstString(p.id)}" :symbol "${escapeAstString(p.symbol)}" :container "${escapeAstString(p.container)}" :capacity ${p.capacity} :width ${p.width} :height ${p.height} :radius ${p.radius} :spawn-x ${p.spawnX} :spawn-y ${p.spawnY} :spawn-vx ${p.spawnVx} :spawn-vy ${p.spawnVy} :bounds "${p.bounds}" :bounds-rect "${escapeAstString(p.boundsRect)}" :ttl ${p.ttl})`
    );
    astSections.push(`\n  (:entity-pools (\n${poolLines.join('\n')}\n  ))\n`);
  }

  if (poolsLiftedActive && detectedCollisions.length > 0) {
    const collideLines = detectedCollisions.map((c) => {
      const parts = [`:a "${escapeAstString(c.a)}"`];
      if (c.b) parts.push(`:b "${escapeAstString(c.b)}"`);
      if (c.target) parts.push(`:target "${escapeAstString(c.target)}"`);
      if (c.bX !== undefined) parts.push(`:b-x ${typeof c.bX === 'number' ? c.bX : `"${escapeAstString(c.bX)}"`}`);
      if (c.bY !== undefined) parts.push(`:b-y ${typeof c.bY === 'number' ? c.bY : `"${escapeAstString(c.bY)}"`}`);
      if (c.bW !== undefined) parts.push(`:b-w ${c.bW}`);
      if (c.bH !== undefined) parts.push(`:b-h ${c.bH}`);
      parts.push(`:shape "${c.shape}"`);
      if (c.despawnA) parts.push(`:despawn-a true`);
      if (c.despawnB) parts.push(`:despawn-b true`);
      if (c.incVar) parts.push(`:inc-var "${escapeAstString(c.incVar)}" :delta ${c.delta ?? 1}`);
      if (c.setVar !== undefined && c.setVal !== undefined) {
        parts.push(`:set-var "${escapeAstString(c.setVar)}" :set-val ${typeof c.setVal === 'number' ? c.setVal : `"${escapeAstString(c.setVal)}"`}`);
      }
      return `    (:collide ${parts.join(' ')})`;
    });
    astSections.push(`\n  (:collides (\n${collideLines.join('\n')}\n  ))\n`);
  }

  if (svgDedupStats && (svgDedupStats.deduplicatedShapes > 0 || svgDedupStats.prunedUnusedDefs > 0)) {
    detectedPatterns.add('svg-symbol-deduplicated');
    liftedReasons.push(
      `Deduplicated ${svgDedupStats.deduplicatedShapes} duplicate shape(s) & pruned ${svgDedupStats.prunedUnusedDefs} unused <defs> (~${(svgDedupStats.estimatedBytesSaved / 1024).toFixed(1)} KiB saved)`
    );
  }

  const recommendedSkills = Array.from(recommendedSkillsSet);
  const as3LiftedActive = Boolean(omitSwfVm && as3LiftResult?.canLiftPureNative);
  const avm1ScriptLiftedActive = Boolean(omitSwfVm && liftedScriptResult?.lifted);
  const as3ScriptLiftedActive = Boolean(as3LiftedActive && as3LiftResult?.scriptAst);
  const scriptLiftedActive = avm1ScriptLiftedActive || as3ScriptLiftedActive;

  const finalScriptAst = avm1ScriptLiftedActive && liftedScriptResult
    ? liftedScriptResult.scriptAst
    : as3ScriptLiftedActive && as3LiftResult
    ? as3LiftResult.scriptAst
    : '';
  const finalScriptGestures = avm1ScriptLiftedActive && liftedScriptResult
    ? liftedScriptResult.scriptGestures
    : as3ScriptLiftedActive && as3LiftResult
    ? as3LiftResult.scriptGestures
    : [];
  const finalScriptVars = avm1ScriptLiftedActive && liftedScriptResult
    ? liftedScriptResult.referencedVars
    : as3ScriptLiftedActive && as3LiftResult
    ? as3LiftResult.referencedVars.map((v) => v.name)
    : [];

  const report: SwfIntentLiftReport = {
    liftMode,
    canDropSwfVm,
    vmOmitted: omitSwfVm,
    nativePrimitives: {
      clipTimelines: omitSwfVm ? detectedClips.filter((c) => c.kind !== 'morph').length : 0,
      morphTimelines: omitSwfVm ? detectedClips.filter((c) => c.kind === 'morph').length : 0,
      grids: omitSwfVm ? detectedGrids.length : 0,
      entityPools: poolsLiftedActive ? detectedPools.length : 0,
      collisions: poolsLiftedActive ? detectedCollisions.length : 0,
      interactiveButtons: ctx.buttons.size,
      keyBindings: usedKeysCount,
      frameTimelines: useFrameTimelineSkill ? 1 : 0,
      stateButtons: liftedStateButtonsCount,
      ...(liftedDynamicTextCount > 0 ? { liftedDynamicTexts: liftedDynamicTextCount } : {}),
      ...(as3LiftedActive && as3LiftResult && as3LiftResult.liftedHandlerCount > 0
        ? { liftedAs3Handlers: as3LiftResult.liftedHandlerCount }
        : {}),
      ...(scriptLiftedActive
        ? {
            liftedScripts: 1,
            liftedScriptHandlers: avm1ScriptLiftedActive
              ? (liftedScriptResult?.handlerCount || 0)
              : (as3LiftResult?.liftedHandlerCount || 0),
            ...(liftedScriptResult && liftedScriptResult.timerCount > 0 ? { liftedTimers: liftedScriptResult.timerCount } : {}),
          }
        : {}),
    },
    ...(liftedSkills.length > 0 ? { liftedSkills } : {}),
    ...(recommendedSkills.length > 0 ? { recommendedSkills } : {}),
    ...(takeoverSkillAst.length > 0 ? { takeoverSkillAst } : {}),
    detectedPatterns: Array.from(detectedPatterns),
    liftedReasons,
    vmFallbackReasons: Array.from(vmFallbackReasons),
    ...(detectedGrids.length > 0 ? { detectedGrids } : {}),
    ...(detectedClips.length > 0 ? { detectedClips } : {}),
    ...(poolsLiftedActive ? { detectedPools } : {}),
    ...(poolsLiftedActive && detectedCollisions.length > 0 ? { detectedCollisions } : {}),
    ...(svgDedupStats ? { svgDedupStats } : {}),
  };

  return {
    report,
    nativePrimitivesAst: astSections.join(''),
    frameTimelineSkillAst,
    takeoverSkillsAst: emittedTakeoverSkillLines.length > 0 ? `${emittedTakeoverSkillLines.join('\n')}\n` : '',
    liftedScriptAst: finalScriptAst,
    liftedScriptGestures: finalScriptGestures,
    liftedScriptVars: finalScriptVars,
    liftedScriptButtonIds: avm1ScriptLiftedActive && liftedScriptResult ? liftedScriptResult.liftedButtonIds : [],
    scriptOwnsActionRules: avm1ScriptLiftedActive,
    useFrameTimelineSkill,
    liftedMoverActor: omitSwfVm && liftedMoverSkill ? liftedMoverSkill.actor : undefined,
    liftedAimActor: omitSwfVm && liftedAimSkill ? liftedAimSkill.actor : undefined,
    liftedDropZoneActive: Boolean(omitSwfVm && liftedDropZoneSkill),
    as3ClickGestures: as3LiftedActive && as3LiftResult ? as3LiftResult.clickGestures : [],
    as3InitialVars: as3LiftedActive && as3LiftResult ? as3LiftResult.referencedVars : [],
    as3TextBindings: as3LiftedActive && as3LiftResult ? as3LiftResult.textBindings : [],
    as3EntryStops: Boolean(as3LiftedActive && as3LiftResult?.entryStops),
    liftedPools: poolsLiftedActive ? detectedPools : [],
    omitSwfVm,
  };
}
