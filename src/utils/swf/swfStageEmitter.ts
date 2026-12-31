/**
 * src/utils/swf/swfStageEmitter.ts
 *
 * Emits pure W3C SVG stage markup (defs, clipPaths, filters, sprites, buttons, morphs)
 * and declarative AST S-Expressions + embedded AVM1/AVM2 VM payloads from parsed SWF state.
 */

import { composeAvm1When } from "./swfActionAndTagDecoders";
import {
  domKeyFromDomCode,
  formatMatrixAttr as _sharedFormatMatrixAttr,
  mapFlashKeyCode,
  mapSwfButtonKeyCode,
  sanitizeAstIdent,
  swfBlendModeToCss,
} from "./swfBinaryReader";
import {
  analyzeAndLiftSwfIntent,
  detectSymbolGridLattices,
  type SwfEmittedSpriteTimelineCandidate,
} from "./swfIntentLifter";
import type { SwfTrackScriptTarget } from "./swfActionScriptLifter";
import { runSwfSpectrumCentrifuge } from "./swfSpectrumCentrifuge";
import {
  buildSwfInteractiveCheckpoints,
  mergeSwfStageVars,
  synthesizeSwfStateMachine,
} from "./swfStageAstAssembler";
import { createSwfAvm1RuleEmitters } from "./swfStageAvm1Rules";
import {
  buildCanonicalShapeCatalog,
  createSwfCharacterRenderer,
} from "./swfStageCharacterRenderer";
import { collectSwfStageKeyBindings } from "./swfStageKeyBindings";
import {
  escapeTitleStr,
  formatMatrixAttr,
  formatNum,
  type SwfStageShapeRecord,
} from "./swfStageSvgHelpers";
import { buildSwfVmPayloadAst } from "./swfVmPayloadBuilder";
import type {
  Avm1LiftedStatement,
  SwfClipAction,
  SwfDisplayEntry,
  SwfKeyBindingSpec,
  SwfMetadata,
  SwfMorphShape,
  SwfParsedStageContext,
  SwfTranspileOptions,
  SwfTranspileResult,
} from "./swfTypes";

export async function emitSwfStageAndAst(
  ctx: SwfParsedStageContext,
  options?: SwfTranspileOptions
): Promise<SwfTranspileResult> {
  const preferNativeIntentLift = options?.preferNativeIntentLift !== false;
  const {
    sceneId,
    sig,
    version,
    fileLength,
    effectiveFileLength,
    frameRect,
    frameRate,
    frameCount,
    currentFrame,
    backgroundColor,
    shapes,
    rawShapes = new Map(),
    scalingGrids = new Map(),
    morphShapes,
    sprites,
    buttons,
    editTexts,
    vectorFonts,
    staticTextCount,
    sounds,
    startSounds,
    bitmaps,
    fillDefsCollector,
    exportsMap,
    initActions,
    actionBlocks,
    labels,
    activeDisplay,
    timelineFrames,
    hasMainTimelineMutations,
    isAs3Flag,
    hasDoAbcTag,
    documentClass,
    symbolClassMap,
    abcBlocks,
    abcTraits,
    totalTagsParsed,
    skippedTagIdSet,
    bucketErrors,
    scriptLimits,
    hasXmlMetadata,
    xmpMetadata,
    binaryDataTagCount,
    binaryDataBytes,
    binaryDatas,
  } = ctx;
  const totalShapeCount = shapes.length + rawShapes.size;

  void _sharedFormatMatrixAttr;

    if (timelineFrames.length === 0 && activeDisplay.size > 0) {
      const snap = new Map<number, SwfDisplayEntry>();
      activeDisplay.forEach((v, k) => snap.set(k, { ...v }));
      timelineFrames.push({ frame: 1, entries: snap });
    }

    const totalFrames = Math.max(1, timelineFrames.length, frameCount || 1);
    const width = Math.max(320, Math.round(frameRect.width || 800));
    const height = Math.max(240, Math.round(frameRect.height || 480));
    const duration = Math.max(3, Math.round(totalFrames / (frameRate || 24)));

    const shapeByCharId = new Map<number, SwfStageShapeRecord>();
    for (const s of shapes) shapeByCharId.set(s.charId, s);
    const morphByCharId = new Map<number, SwfMorphShape>();
    for (const m of morphShapes) morphByCharId.set(m.shapeId, m);

    // Collect all (depth, characterId) visual tracks across all frames so character swaps at the same depth
    // (e.g., Loading screen at Depth 1 on Frame 1 replaced by Menu/Game at Depth 1 on Frame 2+) render cleanly.
    interface MainDisplayTrack {
      key: string;
      depth: number;
      characterId: number;
      firstFrame: number;
      firstEntry: SwfDisplayEntry;
      name?: string;
      frameStates: Map<number, SwfDisplayEntry>;
      clipActions: SwfClipAction[];
    }
    const depthCharSets = new Map<number, Set<number>>();
    const allMainTracks = new Map<string, MainDisplayTrack>();

    for (const snap of timelineFrames) {
      snap.entries.forEach((entry, depth) => {
        if (!depthCharSets.has(depth)) depthCharSets.set(depth, new Set<number>());
        depthCharSets.get(depth)!.add(entry.characterId);

        const trackKey = `${depth}:${entry.characterId}`;
        let track = allMainTracks.get(trackKey);
        if (!track) {
          track = {
            key: trackKey,
            depth,
            characterId: entry.characterId,
            firstFrame: snap.frame,
            firstEntry: entry,
            name: entry.name,
            frameStates: new Map<number, SwfDisplayEntry>(),
            clipActions: [],
          };
          allMainTracks.set(trackKey, track);
        }
        if (entry.name && !track.name) track.name = entry.name;
        track.frameStates.set(snap.frame, entry);
        if (entry.clipActions && entry.clipActions.length > 0 && track.clipActions.length === 0) {
          track.clipActions = entry.clipActions;
        }
      });
    }

    // Determine whether this SWF has dynamic timelines, sprites, buttons, named clips, or executable AVM1
    const mainTrackList = Array.from(allMainTracks.values());
    const hasClipActions = mainTrackList.some((t) => t.clipActions.length > 0);
    const hasNamedInstances = mainTrackList.some((t) => Boolean(t.name));
    const hasExecutableMainActions = actionBlocks.some((ab) =>
      (ab.usedKeys && ab.usedKeys.length > 0) ||
      (ab.poolRequests && ab.poolRequests.length > 0) ||
      (ab.referencedProps && ab.referencedProps.size > 0) ||
      (ab.enterFrameStatements && ab.enterFrameStatements.length > 0) ||
      (ab.eventHandlers && ab.eventHandlers.length > 0) ||
      (ab.statements || []).some((st) => st.when || st.kind === 'nextFrame' || st.kind === 'prevFrame' || st.kind === 'spawnPool' || st.kind === 'gotoFrame' || st.kind === 'gotoLabel')
    );
    const isDynamicSwf =
      sprites.size > 0 ||
      buttons.size > 0 ||
      hasMainTimelineMutations ||
      hasClipActions ||
      hasNamedInstances ||
      hasExecutableMainActions;

    // Helper: label name -> 1-based frame number lookup
    const buildLabelMap = (lbls: { frame: number; name: string }[]): Map<string, number> => {
      const m = new Map<string, number>();
      for (const l of lbls) {
        m.set(l.name, l.frame);
        m.set(l.name.toLowerCase(), l.frame);
      }
      return m;
    };
    const mainLabelMap = buildLabelMap(labels);

    // Native continuous simulation pacing interval (seconds per SWF animation step, decoupled from 60Hz/120Hz monitor refresh)
    const nativeFps = Math.max(1, Math.min(60, Math.round(frameRate) || 24));
    const frameStepSec = Number(Math.max(0.008, (1 / nativeFps) - 0.0001).toFixed(4));

    // Helper: render raw SVG geometry for a character ID (shape, morph, sprite, or button) with unique instance prefix
    const usedCharIds = new Set<number>();
    const charRenderCount = new Map<number, number>();
    const dynamicBindings: string[] = [];
    const dynamicRules: string[] = [];
    const actionOwnedRules: string[] = [];
    const deferredMainTimelineRules: string[] = [];
    const dynamicGestures: string[] = [];
    const actionOwnedGestures: string[] = [];
    const complexButtonGestures: Array<{ buttonId: number; line: string }> = [];
    const scriptTrackTargets: SwfTrackScriptTarget[] = [];
    const emittedButtonSkills: string[] = [];
    let liftedStateButtonsCount = 0;
    const reactiveVars = new Map<string, { val: any; min?: number; max?: number; label?: string }>();
    const allUsedKeys = new Map<number, SwfKeyBindingSpec>();
    const poolSlotsCreated: { poolBase: string; sourceClip: string; count: number }[] = [];
    const emittedSpriteTimelines: SwfEmittedSpriteTimelineCandidate[] = [];

    const ensureVar = (name: string, val: any, min?: number, max?: number) => {
      if (!reactiveVars.has(name)) {
        reactiveVars.set(name, { val, min, max });
      }
    };

    const registerUsedKeys = (keys?: SwfKeyBindingSpec[]) => {
      if (!keys) return;
      for (const k of keys) {
        if (!allUsedKeys.has(k.keyCode)) {
          allUsedKeys.set(k.keyCode, k);
          ensureVar(k.varName, 0, 0, 1);
        }
      }
    };

    // Convert lifted AVM1 statements into reactive :rules or gesture :steps
    const ruleEmitters = createSwfAvm1RuleEmitters({
      totalFrames,
      mainLabelMap,
      dynamicRules,
      actionOwnedGestures,
      poolSlotsCreated,
      ensureVar,
    });
    const {
      emitStatementToRules,
      emitStatementToGestureSteps,
      emitEventHandlersToGestures,
    } = ruleEmitters;

    const maskClipDefs: string[] = [];
    const buttonFilterDefs: string[] = [];
    const buttonFilterIdByKey = new Map<string, string>();
    const namedEditTextDomByInst = new Map<string, string>();

    const shapeCatalog = buildCanonicalShapeCatalog(shapes);
    const {
      cachedShapeDefIds,
      canonicalShapeIdMap,
      canonicalShapeSvgMap,
      referencedCanonicalShapeIds,
      deduplicatedShapeCount,
      estimatedDedupBytesSaved,
      emitShapeUseRef,
    } = shapeCatalog;

    const {
      extractSvgClipPrimitives,
      renderReadOnlyEditTextSvg,
      renderCharacterSvg,
    } = createSwfCharacterRenderer({
      shapeByCharId,
      morphByCharId,
      sprites,
      buttons,
      editTexts,
      shapeCatalog,
      mainLabelMap,
      nativeFps,
      frameStepSec,
      usedCharIds,
      charRenderCount,
      dynamicBindings,
      dynamicRules,
      complexButtonGestures,
      emittedButtonSkills,
      emittedSpriteTimelines,
      maskClipDefs,
      buttonFilterDefs,
      buttonFilterIdByKey,
      namedEditTextDomByInst,
      ensureVar,
      registerUsedKeys,
      buildLabelMap,
      ruleEmitters,
      onLiftedStateButton: () => {
        liftedStateButtonsCount++;
      },
    });

    const placedSvgElements: string[] = [];

    let strippedPreloaderFrames = 0;
    let entryFrame = 1;
    let entryStops = false;
    let executionModel: 'sim-continuous' | 'sim-modal' | 'static-vector' = 'static-vector';
    let isComplexVmSwf = false;

    const editTextIds = new Set<number>(editTexts.keys());
    const spriteIds = new Set<number>(sprites.keys());
    const buttonIds = new Set<number>(buttons.keys());
    const morphIds = new Set<number>(morphShapes.map((m) => m.shapeId));
    const entryFrameDisplayEntries =
      timelineFrames.length > 0
        ? Array.from(timelineFrames[0].entries.values())
        : Array.from(activeDisplay.values());
    const detectedGrids = detectSymbolGridLattices(
      entryFrameDisplayEntries,
      shapes,
      editTextIds,
      spriteIds,
      buttonIds,
      morphIds
    );
    const canCollapseStaticGrid =
      !isDynamicSwf &&
      preferNativeIntentLift &&
      detectedGrids.length > 0 &&
      !isAs3Flag &&
      abcBlocks.length === 0 &&
      initActions.length === 0 &&
      sounds.size === 0 &&
      startSounds.length === 0 &&
      editTexts.size === 0 &&
      Object.keys(exportsMap).length === 0 &&
      bitmaps.size === 0 &&
      fillDefsCollector.patterns.length === 0 &&
      actionBlocks.every(
        (ab) =>
          !ab.hasUnliftedBytecode &&
          !ab.usesPreloaderApi &&
          !(ab.branches && ab.branches.length > 0) &&
          !(ab.enterFrameStatements && ab.enterFrameStatements.length > 0) &&
          !(ab.eventHandlers && ab.eventHandlers.length > 0) &&
          !(ab.poolRequests && ab.poolRequests.length > 0) &&
          !(ab.usedKeys && ab.usedKeys.length > 0)
      );
    const collapsedGridDepths = new Set<number>();
    if (canCollapseStaticGrid) {
      for (const g of detectedGrids) {
        for (const d of g.depths) collapsedGridDepths.add(d);
        for (const cid of g.charIds) {
          usedCharIds.add(cid);
          const canonicalId = canonicalShapeIdMap.get(cid) ?? cid;
          referencedCanonicalShapeIds.add(canonicalId);
        }
        g.symbols = g.symbols.map((sym) => {
          const m = sym.match(/^#swf-shape-(\d+)$/);
          if (!m) return sym;
          const cid = Number(m[1]);
          return `#swf-shape-${canonicalShapeIdMap.get(cid) ?? cid}`;
        });
      }
    }

    if (!isDynamicSwf) {
      // Static single-frame SWF path (100% compatible with Sims 1–11)
      const sortedDisplayList = Array.from(activeDisplay.values()).sort((a, b) => a.depth - b.depth);
      const activeStaticMasks: Array<{ clipDepth: number; maskId: string }> = [];
      let emittedGridContainer = false;
      for (const entry of sortedDisplayList) {
        if (canCollapseStaticGrid && collapsedGridDepths.has(entry.depth)) {
          if (!emittedGridContainer) {
            emittedGridContainer = true;
            for (const g of detectedGrids) {
              placedSvgElements.push(`<g id="${g.target.slice(1)}" data-swf-lifted-grid="true" />`);
            }
          }
          continue;
        }
        const dynTextStatic = renderReadOnlyEditTextSvg(entry.characterId, `swf-place-${entry.depth}`);
        if (dynTextStatic !== null) {
          const tAttr = entry.matrix ? ` transform="${formatMatrixAttr(entry.matrix)}"` : '';
          placedSvgElements.push(
            tAttr
              ? `<g id="swf-place-${entry.depth}" data-character-id="${entry.characterId}"${tAttr}>\n      ${dynTextStatic}\n    </g>`
              : dynTextStatic
          );
          continue;
        }
        const targetItem = shapeByCharId.get(entry.characterId) || morphByCharId.get(entry.characterId);
        if (!targetItem) continue;

        usedCharIds.add(entry.characterId);
        const count = (charRenderCount.get(entry.characterId) || 0) + 1;
        charRenderCount.set(entry.characterId, count);

        if (entry.clipDepth && entry.clipDepth > entry.depth) {
          const maskId = `swf-mask-d${entry.depth}-c${entry.characterId}`;
          const geom = extractSvgClipPrimitives(targetItem.svg, entry.matrix);
          if (geom) {
            maskClipDefs.push(`    <clipPath id="${maskId}">\n      ${geom}\n    </clipPath>`);
            activeStaticMasks.push({ clipDepth: entry.clipDepth, maskId });
          }
          continue;
        }

        let innerSvg = cachedShapeDefIds.has(entry.characterId)
          ? emitShapeUseRef(entry.characterId)
          : targetItem.svg;
        if (!cachedShapeDefIds.has(entry.characterId) && count > 1) {
          innerSvg = innerSvg.replace(`id="${targetItem.id}"`, `id="${targetItem.id}-d${entry.depth}"`);
        }

        const matchingMask = activeStaticMasks.find((m) => entry.depth <= m.clipDepth);
        const cssBlend = swfBlendModeToCss(entry.blendMode);
        const needsWrap = Boolean(entry.matrix || (entry.cxform && entry.cxform.alpha < 1) || cssBlend || entry.visible === false);
        const tAttr = entry.matrix ? ` transform="${formatMatrixAttr(entry.matrix)}"` : '';
        const opAttr = entry.cxform && entry.cxform.alpha < 1 ? ` opacity="${formatNum(entry.cxform.alpha)}"` : '';
        const bmAttr = cssBlend ? ` style="mix-blend-mode:${cssBlend}"` : '';
        const visAttr = entry.visible === false ? ' display="none" visibility="hidden"' : '';
        const innerPlaced = needsWrap
          ? `<g id="swf-place-${entry.depth}" data-character-id="${entry.characterId}"${tAttr}${opAttr}${bmAttr}${visAttr}>\n      ${innerSvg}\n    </g>`
          : innerSvg;
        if (matchingMask) {
          placedSvgElements.push(`<g clip-path="url(#${matchingMask.maskId})">\n      ${innerPlaced}\n    </g>`);
        } else {
          placedSvgElements.push(innerPlaced);
        }
      }
    } else {
      // :Sim-First SWF Compiler:
      // 1. Detect & STRIP leading Flash network preloader frames at compile time so the :Sim boots straight into live content.
      // 2. Pace multi-frame animations continuously via sim_dt at the SWF's native FPS (refresh-rate independent).
      const PRELOADER_LABEL_RE = /^(pre-?load(?:er)?|load(?:ing|er)?|buffer)$/i;
      const spriteUsesPreloader = (charId: number, visited = new Set<number>()): boolean => {
        if (visited.has(charId)) return false;
        visited.add(charId);
        const sp = sprites.get(charId);
        if (!sp) return false;
        if (sp.actions.some((a) => a.usesPreloaderApi)) return true;
        for (const snap of sp.frames) {
          for (const e of snap.entries.values()) {
            if (e.clipActions?.some((ca) => ca.actionRecord.usesPreloaderApi)) return true;
            if (spriteUsesPreloader(e.characterId, visited)) return true;
          }
        }
        return false;
      };

      const spriteHasInteractiveControl = (charId: number, visited = new Set<number>()): boolean => {
        if (visited.has(charId)) return false;
        visited.add(charId);
        if (buttons.has(charId)) return true;
        const sp = sprites.get(charId);
        if (!sp) return false;
        if (sp.actions.some((a) => (a.eventHandlers && a.eventHandlers.length > 0) || (a.usedKeys && a.usedKeys.length > 0))) {
          return true;
        }
        for (const snap of sp.frames) {
          for (const e of snap.entries.values()) {
            if (e.clipActions?.some((ca) => ca.events.includes('mouseDown') || ca.events.includes('press') || ca.events.includes('release') || ca.events.includes('keyDown') || ca.events.includes('keyPress'))) {
              return true;
            }
            if (spriteHasInteractiveControl(e.characterId, visited)) return true;
          }
        }
        return false;
      };

      const frameHasInteractiveControl = (frameNum: number): boolean => {
        // Any DefineButton (direct or nested in a DefineSprite) placed on this frame?
        for (const tr of mainTrackList) {
          if (!tr.frameStates.has(frameNum)) continue;
          if (buttons.has(tr.characterId) || spriteHasInteractiveControl(tr.characterId)) return true;
          if (tr.clipActions.some((ca) => ca.events.includes('mouseDown') || ca.events.includes('press') || ca.events.includes('release') || ca.events.includes('keyDown') || ca.events.includes('keyPress'))) {
            return true;
          }
        }
        // Any frame DoAction registering eventHandlers or Key.isDown?
        for (const ab of actionBlocks) {
          if (ab.frame !== frameNum) continue;
          if ((ab.eventHandlers && ab.eventHandlers.length > 0) || (ab.usedKeys && ab.usedKeys.length > 0)) return true;
        }
        return false;
      };

      const isPreloaderFrame = (frameNum: number): boolean => {
        if (totalFrames <= 1 || frameNum >= totalFrames) return false;
        const lbl = labels.find((l) => l.frame === frameNum);
        if (lbl && PRELOADER_LABEL_RE.test(lbl.name.trim())) return true;
        if (actionBlocks.some((ab) => ab.frame === frameNum && ab.usesPreloaderApi)) return true;
        // Any preloader MovieClip / ClipAction exclusive to frames <= frameNum
        for (const tr of mainTrackList) {
          const framesPresent = Array.from(tr.frameStates.keys());
          if (!framesPresent.includes(frameNum)) continue;
          const exclusiveToEarly = framesPresent.every((f) => f <= frameNum);
          if (!exclusiveToEarly) continue;
          if (tr.clipActions.some((ca) => ca.actionRecord.usesPreloaderApi)) return true;
          if (spriteUsesPreloader(tr.characterId)) return true;
        }
        // Dead-end Frame 1 stop() with zero Frame-1 interactive controls and zero non-stop exit statements
        if (frameNum === 1) {
          const f1Actions = actionBlocks.filter((ab) => ab.frame === 1);
          const f1Stops = f1Actions.some((ab) => ab.stops);
          if (f1Stops && !frameHasInteractiveControl(1)) {
            const hasF1ExitStmt = f1Actions.some((ab) =>
              [...(ab.statements || []), ...(ab.enterFrameStatements || [])].some(
                (st) => st.kind === 'gotoFrame' || st.kind === 'gotoLabel' || st.kind === 'play' || st.kind === 'nextFrame'
              )
            );
            const hasF1SpriteRootExit = mainTrackList.some((tr) => {
              if (!tr.frameStates.has(1)) return false;
              const sp = sprites.get(tr.characterId);
              if (sp && sp.actions.some((a) => [...(a.statements || []), ...(a.enterFrameStatements || [])].some((st) => st.targetPrefix === '__root__' && (st.kind === 'gotoFrame' || st.kind === 'gotoLabel' || st.kind === 'play')))) {
                return true;
              }
              return tr.clipActions.some((ca) => (ca.actionRecord.statements || []).some((st) => st.kind === 'gotoFrame' || st.kind === 'gotoLabel' || st.kind === 'play'));
            });
            if (!hasF1ExitStmt && !hasF1SpriteRootExit) return true;
          }
        }
        return false;
      };

      entryFrame = 1;
      while (entryFrame < totalFrames && isPreloaderFrame(entryFrame)) {
        entryFrame++;
      }
      // Also strip classic 2-frame preloader loop-back frame (Frame 2 solely jumping back to Frame 1)
      if (entryFrame === 2 && totalFrames >= 3 && !frameHasInteractiveControl(2)) {
        const f2Acts = actionBlocks.filter((ab) => ab.frame === 2);
        const onlyLoopsTo1 = f2Acts.length > 0 && f2Acts.every((ab) =>
          (ab.statements || []).length > 0 &&
          (ab.statements || []).every((st) => st.kind === 'gotoFrame' && st.frame === 1)
        );
        if (onlyLoopsTo1) entryFrame = 3;
      }

      strippedPreloaderFrames = entryFrame - 1;
      const playableFrameCount = Math.max(1, totalFrames - strippedPreloaderFrames);

      // Strip all preloader-only tracks & actions completely from the compiled :Sim!
      const activeTracks = strippedPreloaderFrames > 0
        ? mainTrackList.filter((tr) => Array.from(tr.frameStates.keys()).some((f) => f >= entryFrame))
        : mainTrackList;
      const activeActionBlocks = strippedPreloaderFrames > 0
        ? actionBlocks.filter((ab) => ab.frame >= entryFrame)
        : actionBlocks;

      // Recompute per-depth character multiplicity across active playable tracks only
      const activeDepthCharSets = new Map<number, Set<number>>();
      for (const tr of activeTracks) {
        if (!activeDepthCharSets.has(tr.depth)) activeDepthCharSets.set(tr.depth, new Set<number>());
        activeDepthCharSets.get(tr.depth)!.add(tr.characterId);
      }

      entryStops = activeActionBlocks.some((ab) => ab.frame === entryFrame && ab.stops);
      const hasInteractiveSimControls =
        buttons.size > 0 ||
        hasClipActions ||
        activeActionBlocks.some((ab) => (ab.usedKeys && ab.usedKeys.length > 0) || (ab.eventHandlers && ab.eventHandlers.length > 0));
      executionModel = (playableFrameCount > 1 && (entryStops || hasInteractiveSimControls))
        ? 'sim-modal'
        : 'sim-continuous';

      // Complex real-world SWFs run directly on the pure-SVG AVM1 Micro-VM (:swf-vm);
      // bypass multi-MB throwaway legacy SVG unrolling and per-frame (case swf_frame ...) bindings.
      let totalSpriteFrames = 0;
      sprites.forEach((sp) => {
        totalSpriteFrames += sp.frameCount;
      });
      isComplexVmSwf =
        totalFrames > 60 ||
        totalShapeCount > 80 ||
        rawShapes.size > 0 ||
        sprites.size >= 15 ||
        totalSpriteFrames > 80 ||
        activeTracks.length > 40 ||
        activeActionBlocks.length > 25;

      ensureVar('sim_dt', 0.0167, 0, 0.2);
      ensureVar('swf_frame', entryFrame, entryFrame, totalFrames);
      ensureVar('swf_playing', entryStops ? 0 : 1, 0, 1);
      ensureVar('swf_totalframes', totalFrames, 1, totalFrames);
      ensureVar('swf_framesloaded', totalFrames, 1, totalFrames);
      if (playableFrameCount > 1) {
        // Start primed at frameStepSec when paused so clicking Play transitions with 0ms latency
        ensureVar('swf_anim_acc', entryStops ? frameStepSec : 0, 0, 10);
      }
      ensureVar('swf_tick', 0);

      if (!isComplexVmSwf) {
      // Process entry-frame DoAction initial variable assignments before clip rules
      // (strictly apply literal values from entryFrame only so later frames never clobber entry visibility/state)
      for (const ab of activeActionBlocks) {
        registerUsedKeys(ab.usedKeys);
        if (ab.frame === entryFrame) {
          for (const sv of ab.setVariables || []) {
            reactiveVars.set(sv.name, { val: sv.value });
          }
        } else {
          for (const sv of ab.setVariables || []) {
            if (!sv.name.endsWith('_visible')) {
              ensureVar(sv.name, 0);
            }
          }
        }
      }

      // Emit main timeline DoAction statements using native player :on-enter rising-edge rules
      // (fires ONCE on entering each mode/screen — zero boilerplate tracking vars, never re-traps play() clicks)
      const mainActionRules: string[] = [];
      for (const ab of activeActionBlocks) {
        const activeFrameGuard = playableFrameCount > 1 ? `(= swf_frame ${ab.frame})` : undefined;
        for (const st of ab.statements || []) {
          if (ab.frame === entryFrame && st.kind === 'stop' && !st.when) continue; // Already folded into swf_playing = 0
          if (ab.frame === entryFrame && st.kind === 'setVar' && !st.when && st.rawVal !== undefined) continue; // Already folded into :vars initial values
          emitStatementToRules(st, mainLabelMap, activeFrameGuard, mainActionRules, playableFrameCount > 1);
        }
        // Continuous onEnterFrame = function() { ... } lifted from frame DoAction
        for (const st of ab.enterFrameStatements || []) {
          emitStatementToRules(st, mainLabelMap, activeFrameGuard, mainActionRules, false);
        }
        // Button/clip event handlers (e.g. playBtn.onRelease = function() { ... })
        emitEventHandlersToGestures(ab.eventHandlers, mainLabelMap);
      }
      actionOwnedRules.push(...mainActionRules);

      // Build presence guard restricted to active playable frames [entryFrame..totalFrames]
      const buildActivePresenceGuard = (frameStates: Map<number, SwfDisplayEntry>): string | undefined => {
        if (playableFrameCount <= 1) return undefined;
        const activeFrames = Array.from(frameStates.keys()).filter((f) => f >= entryFrame).sort((a, b) => a - b);
        if (activeFrames.length >= playableFrameCount || activeFrames.length === 0) return undefined;
        if (activeFrames.length === 1) return `(= swf_frame ${activeFrames[0]})`;
        return `(or ${activeFrames.map((f) => `(= swf_frame ${f})`).join(' ')})`;
      };

      // Emit pre-allocated <g> wrappers for every active (depth, characterId) track
      const sortedTracks = activeTracks.sort((a, b) => a.depth - b.depth || a.firstFrame - b.firstFrame);
      const instanceSourceCharMap = new Map<string, number>();
      const usedMainDomIds = new Set<string>();
      const activeMainMasks: Array<{ clipDepth: number; maskId: string; frames: Set<number> }> = [];

      for (const track of sortedTracks) {
        const safeName = track.name ? sanitizeAstIdent(track.name) : '';
        const swapsAtDepth = (activeDepthCharSets.get(track.depth)?.size || 1) > 1;
        let domId = safeName
          ? `swf-inst-${safeName}`
          : (swapsAtDepth ? `swf-place-${track.depth}-c${track.characterId}` : `swf-place-${track.depth}`);
        if (usedMainDomIds.has(domId)) {
          domId = `${domId}-d${track.depth}-c${track.characterId}`;
        }
        usedMainDomIds.add(domId);

        const entryState = track.frameStates.get(entryFrame) || track.firstEntry;
        if (safeName) instanceSourceCharMap.set(safeName, entryState.characterId);

        const initMat = entryState.matrix || { scaleX: 1, scaleY: 1, rotateSkew0: 0, rotateSkew1: 0, transX: 0, transY: 0 };
        const initAlpha = entryState.cxform ? entryState.cxform.alpha : 1;
        const visibleOnEntry = track.frameStates.has(entryFrame) && entryState.visible !== false;
        const parentActiveWhen = buildActivePresenceGuard(track.frameStates);
        const trackFirstActiveFrame = Math.max(entryFrame, track.firstFrame);

        // Flash PlaceObject2/3 clipDepth > 0 marks an invisible mask layer clipping depths (track.depth+1..clipDepth]
        const trackClipDepth =
          entryState.clipDepth ||
          Array.from(track.frameStates.values()).find((fe) => fe.clipDepth && fe.clipDepth > track.depth)?.clipDepth;
        if (trackClipDepth && trackClipDepth > track.depth) {
          const maskInner = renderCharacterSvg(entryState.characterId, domId, undefined, parentActiveWhen);
          const maskId = `swf-mask-${sanitizeAstIdent(domId)}`;
          const geom = extractSvgClipPrimitives(maskInner, entryState.matrix);
          if (geom) {
            const maskFrames = new Set<number>();
            for (const f of track.frameStates.keys()) {
              if (f >= entryFrame) maskFrames.add(f);
            }
            maskClipDefs.push(`    <clipPath id="${maskId}">\n      ${geom}\n    </clipPath>`);
            activeMainMasks.push({ clipDepth: trackClipDepth, maskId, frames: maskFrames });
          }
          continue;
        }

        // Pre-apply entry-frame onClipEvent(load) _visible overrides so initial SVG attributes match runtime state
        let initVisibleVal = visibleOnEntry ? 1 : 0;
        if (safeName) {
          const visVarKey = `${safeName}_visible`;
          if (reactiveVars.has(visVarKey)) {
            const rawInit = reactiveVars.get(visVarKey)!.val;
            initVisibleVal = rawInit && Number(rawInit) > 0 ? 1 : 0;
          }
          if (trackFirstActiveFrame === entryFrame) {
            for (const ca of track.clipActions) {
              if (!ca.events.includes('load')) continue;
              for (const st of ca.actionRecord.statements || []) {
                if (st.kind === 'setVar' && st.varName === visVarKey && st.rawVal !== undefined && !st.when) {
                  initVisibleVal = st.rawVal && Number(st.rawVal) > 0 ? 1 : 0;
                }
              }
            }
          }
        }
        const startsVisible = visibleOnEntry && initVisibleVal > 0;

        const innerSvg = renderCharacterSvg(entryState.characterId, domId, safeName || undefined, parentActiveWhen);
        // Only apply a mask when every active frame of this track is covered by that mask,
        // and place clip-path on an UN-TRANSFORMED outer <g> so the clipPath evaluates in stage coordinates!
        const matchingMask = activeMainMasks.find((m) => {
          if (track.depth > m.clipDepth) return false;
          let hasActiveFrame = false;
          for (const f of track.frameStates.keys()) {
            if (f < entryFrame) continue;
            hasActiveFrame = true;
            if (!m.frames.has(f)) return false;
          }
          return hasActiveFrame;
        });
        const transformAttr = entryState.matrix ? ` transform="${formatMatrixAttr(initMat)}"` : '';
        const opacityAttr = initAlpha < 1 ? ` opacity="${formatNum(initAlpha)}"` : '';
        const cssBlend = swfBlendModeToCss(entryState.blendMode);
        const blendStyleAttr = cssBlend ? ` style="mix-blend-mode:${cssBlend}"` : '';
        const visibilityAttr = safeName
          ? (startsVisible ? ' visibility="visible" pointer-events="auto"' : ' visibility="hidden" pointer-events="none" display="none"')
          : (!visibleOnEntry ? ' display="none"' : '');
        const nameAttr = track.name ? ` data-swf-name="${track.name}"` : '';

        const trackGroup = `<g id="${domId}" data-character-id="${entryState.characterId}" data-depth="${track.depth}"${nameAttr}${transformAttr}${opacityAttr}${blendStyleAttr}${visibilityAttr}>\n      ${innerSvg}\n    </g>`;
        placedSvgElements.push(
          matchingMask
            ? `<g clip-path="url(#${matchingMask.maskId})">\n      ${trackGroup}\n    </g>`
            : trackGroup
        );

        // If this is a named MovieClip/Button instance, bind Flash properties (_x, _y, _xscale, _yscale, _rotation, _alpha, _visible)
        if (safeName) {
          const rotDeg = Math.atan2(initMat.rotateSkew0, initMat.scaleX) * (180 / Math.PI);
          const scaleXLen = Math.hypot(initMat.scaleX, initMat.rotateSkew0) || 1;
          const scaleYLen = Math.hypot(initMat.rotateSkew1, initMat.scaleY) || 1;

          ensureVar(`${safeName}_x`, Number(formatNum(initMat.transX)), -2000, 4000);
          ensureVar(`${safeName}_y`, Number(formatNum(initMat.transY)), -2000, 4000);
          ensureVar(`${safeName}_xscale`, Number(formatNum(scaleXLen * 100)), -1000, 1000);
          ensureVar(`${safeName}_yscale`, Number(formatNum(scaleYLen * 100)), -1000, 1000);
          ensureVar(`${safeName}_rotation`, Number(formatNum(rotDeg)), -3600, 3600);
          ensureVar(`${safeName}_alpha`, Number(formatNum(initAlpha * 100)), 0, 100);
          reactiveVars.set(`${safeName}_visible`, { val: startsVisible ? 1 : 0, min: 0, max: 1 });

          dynamicBindings.push(
            `    (:target "#${domId}" :attr "transform" :expr "(str 'translate(' ${safeName}_x ', ' ${safeName}_y ') rotate(' ${safeName}_rotation ') scale(' (/ ${safeName}_xscale 100) ', ' (/ ${safeName}_yscale 100) ')')")`
          );
          dynamicBindings.push(
            `    (:target "#${domId}" :attr "opacity" :expr "(/ ${safeName}_alpha 100)")`
          );
          dynamicBindings.push(
            `    (:target "#${domId}" :attr "visibility" :expr "(if (> ${safeName}_visible 0) 'visible' 'hidden')")`
          );
          dynamicBindings.push(
            `    (:target "#${domId}" :attr "pointer-events" :expr "(if (> ${safeName}_visible 0) 'auto' 'none')")`
          );
          dynamicBindings.push(
            `    (:target "#${domId}" :attr "display" :expr "(if (> ${safeName}_visible 0) 'inline' 'none')")`
          );

          // Sync mode-presence visibility via native :on-enter rising-edge rules when a named instance lives on a subset of active modes
          const activePresentFrames: number[] = [];
          const activeAbsentFrames: number[] = [];
          for (let f = entryFrame; f <= totalFrames; f++) {
            if (track.frameStates.has(f)) activePresentFrames.push(f);
            else activeAbsentFrames.push(f);
          }
          if (playableFrameCount > 1 && activePresentFrames.length > 0 && activeAbsentFrames.length > 0) {
            const presentGuard = activePresentFrames.length === 1
              ? `(= swf_frame ${activePresentFrames[0]})`
              : `(or ${activePresentFrames.map((f) => `(= swf_frame ${f})`).join(' ')})`;
            const absentGuard = activeAbsentFrames.length === 1
              ? `(= swf_frame ${activeAbsentFrames[0]})`
              : `(or ${activeAbsentFrames.map((f) => `(= swf_frame ${f})`).join(' ')})`;
            dynamicRules.push(`    (:rule :var "${safeName}_visible" :on-enter "${presentGuard}" :expr "1")`);
            dynamicRules.push(`    (:rule :var "${safeName}_visible" :on-enter "${absentGuard}" :expr "0")`);
          }
        } else if (playableFrameCount > 1) {
          // Pure display-list state/keyframe binding across active playable modes [entryFrame..totalFrames]
          const matClauses: string[] = [];
          const alphaClauses: string[] = [];
          const dispClauses: string[] = [];
          let matChanges = false;
          let alphaChanges = false;
          let dispChanges = false;
          let prevMat: string | null = null;
          let prevAlpha: string | null = null;

          for (let f = entryFrame; f <= totalFrames; f++) {
            const fe = track.frameStates.get(f);
            if (fe) {
              dispClauses.push(`(${f} 'inline')`);
              const mStr = fe.matrix ? formatMatrixAttr(fe.matrix) : 'matrix(1 0 0 1 0 0)';
              if (prevMat !== null && prevMat !== mStr) matChanges = true;
              prevMat = mStr;
              matClauses.push(`(${f} '${mStr}')`);

              const aStr = formatNum(fe.cxform ? fe.cxform.alpha : 1);
              if (prevAlpha !== null && prevAlpha !== aStr) alphaChanges = true;
              prevAlpha = aStr;
              alphaClauses.push(`(${f} ${aStr})`);
            } else {
              dispChanges = true;
              dispClauses.push(`(${f} 'none')`);
            }
          }

          if (matChanges) {
            dynamicBindings.push(
              `    (:target "#${domId}" :attr "transform" :expr "(case swf_frame ${matClauses.join(' ')} (else '${prevMat || 'matrix(1 0 0 1 0 0)'}'))")`
            );
          }
          if (alphaChanges) {
            dynamicBindings.push(
              `    (:target "#${domId}" :attr "opacity" :expr "(case swf_frame ${alphaClauses.join(' ')} (else 1))")`
            );
          }
          if (dispChanges) {
            dynamicBindings.push(
              `    (:target "#${domId}" :attr "display" :expr "(case swf_frame ${dispClauses.join(' ')} (else 'none'))")`
            );
          }
        }

        // Lift PlaceObject2 ClipActions (onClipEvent(load), enterFrame, keyDown, mouseDown)
        if (track.clipActions.length > 0) {
          const trackActiveFrames = Array.from(track.frameStates.keys())
            .filter((f) => f >= entryFrame)
            .sort((a, b) => a - b);
          scriptTrackTargets.push({
            domId,
            firstActiveFrame: trackFirstActiveFrame,
            activeFrames: trackActiveFrames,
            clipActions: track.clipActions,
          });
        }
        for (const ca of track.clipActions) {
          registerUsedKeys(ca.actionRecord.usedKeys);
          const stmts = ca.actionRecord.statements || [];

          if (ca.events.includes('load')) {
            const isEntryLoad = trackFirstActiveFrame === entryFrame;
            const loadGuard = isEntryLoad ? '(= swf_tick 0)' : `(= swf_frame ${trackFirstActiveFrame})`;
            for (const st of stmts) {
              if (isEntryLoad && st.kind === 'setVar' && st.varName && st.rawVal !== undefined && !st.when) {
                reactiveVars.set(st.varName, { val: st.rawVal });
              } else {
                emitStatementToRules(st, mainLabelMap, loadGuard, actionOwnedRules, !isEntryLoad);
              }
            }
          }
          if (ca.events.includes('enterFrame')) {
            for (const st of stmts) {
              emitStatementToRules(st, mainLabelMap, parentActiveWhen, actionOwnedRules);
            }
          }
          if (ca.events.includes('mouseDown')) {
            const steps: string[] = [];
            for (const st of stmts) steps.push(...emitStatementToGestureSteps(st, mainLabelMap));
            if (steps.length > 0) {
              const body = steps.length === 1 ? steps[0] : `(:seq ${steps.join(' ')})`;
              actionOwnedGestures.push(`    (:on-click :target "#${domId}" ${body})`);
            }
          }
          if (ca.events.includes('keyDown') || ca.events.includes('keyPress')) {
            const steps: string[] = [];
            for (const st of stmts) steps.push(...emitStatementToGestureSteps(st, mainLabelMap));
            if (steps.length > 0) {
              const body = steps.length === 1 ? steps[0] : `(:seq ${steps.join(' ')})`;
              const keySpec = ca.keyCode ? mapSwfButtonKeyCode(ca.keyCode) : mapFlashKeyCode(32);
              actionOwnedGestures.push(`    (:on-key :code "${keySpec.domCode}" ${body})`);
            }
          }
        }
      }

      // Continuous sim_dt-paced timeline advancement across playable modes [entryFrame..totalFrames]:
      // Deferred until Intent Lifter decides whether (:use-skill "frame-timeline" ...) owns the main timeline.
      if (playableFrameCount > 1) {
        deferredMainTimelineRules.push(
          `    (:rule :var "swf_anim_acc" :when "(= swf_playing 0)" :expr "${frameStepSec}")`
        );
        deferredMainTimelineRules.push(
          `    (:rule :var "swf_anim_acc" :when "(= swf_playing 1)" :expr "(+ swf_anim_acc sim_dt)")`
        );
        deferredMainTimelineRules.push(
          `    (:rule :var "swf_frame" :when "(and (= swf_playing 1) (>= swf_anim_acc ${frameStepSec}))" :expr "(if (>= swf_frame ${totalFrames}) ${entryFrame} (+ swf_frame 1))")`
        );
        deferredMainTimelineRules.push(
          `    (:rule :var "swf_anim_acc" :when "(and (= swf_playing 1) (>= swf_anim_acc ${frameStepSec}))" :expr "(- swf_anim_acc ${frameStepSec})")`
        );
      }

      // Emit pre-allocated zero-GC projectile / clone pool SVG <g> nodes & bindings
      for (const pool of poolSlotsCreated) {
        const srcCharId = instanceSourceCharMap.get(pool.sourceClip) || shapes[0]?.charId || 0;
        for (let si = 0; si < pool.count; si++) {
          const slotPfx = `${pool.poolBase}_${si}`;
          const poolDomId = `swf-pool-${slotPfx}`;
          const inner = srcCharId ? renderCharacterSvg(srcCharId, poolDomId) : `<circle id="${poolDomId}-dot" r="4" fill="#38bdf8" />`;
          placedSvgElements.push(
            `<g id="${poolDomId}" data-pool-base="${pool.poolBase}" data-pool-slot="${si}" visibility="hidden" pointer-events="none" display="none">\n      ${inner}\n    </g>`
          );
          dynamicBindings.push(
            `    (:target "#${poolDomId}" :attr "transform" :expr "(str 'translate(' ${slotPfx}_x ', ' ${slotPfx}_y ')')")`
          );
          dynamicBindings.push(
            `    (:target "#${poolDomId}" :attr "visibility" :expr "(if (> ${slotPfx}_visible 0) 'visible' 'hidden')")`
          );
          dynamicBindings.push(
            `    (:target "#${poolDomId}" :attr "pointer-events" :expr "(if (> ${slotPfx}_visible 0) 'auto' 'none')")`
          );
          dynamicBindings.push(
            `    (:target "#${poolDomId}" :attr "display" :expr "(if (> ${slotPfx}_visible 0) 'inline' 'none')")`
          );
        }
      }

      // Emit :on-key holdable state flags for all Key.isDown(keyCode) usages
      allUsedKeys.forEach((spec) => {
        dynamicGestures.push(
          `    (:on-key :code "${spec.domCode}" :hold-var "${spec.varName}" :val 1 :release-val 0)`
        );
      });

      // Advance swf_tick at end of each frame tick (omitted when frame-timeline skill owns swf_tick)
      deferredMainTimelineRules.push(`    (:rule :var "swf_tick" :expr "(+ swf_tick 1)")`);
      } // end !isComplexVmSwf
    }

    // Collect keyboard bindings across ALL SWFs (including complex VM SWFs, sprites, buttons, and clipActions)
    const {
      gameplayStaticKeyCount,
      initActionHasKeyPolling,
      initActionOpaqueKeyWrapper,
    } = collectSwfStageKeyBindings({
      actionBlocks,
      sprites,
      timelineFrames,
      buttons,
      initActions,
      exportsMap,
      symbolClassMap,
      editTexts,
      allUsedKeys,
      registerUsedKeys,
    });

    // For dynamic multi-frame SWFs, do NOT dump unplaced library shapes onto the stage (they cover active frames);
    // keep unplaced shapes only for static single-frame SWFs (Sims 1–11 compatibility), referencing cached <defs> symbols.
    const unplacedSvgElements = !isDynamicSwf
      ? [
          ...shapes
            .filter((s) => !usedCharIds.has(s.charId))
            .map((s) => (cachedShapeDefIds.has(s.charId) ? emitShapeUseRef(s.charId) : s.svg)),
          ...morphShapes.filter((m) => !usedCharIds.has(m.shapeId)).map((m) => m.svg),
        ]
      : [];

    const hasAvm1Bytecode =
      actionBlocks.some((a) => Boolean(a.rawBytecodeB64)) ||
      initActions.length > 0 ||
      Array.from(sprites.values()).some((sp) => sp.actions.some((a) => Boolean(a.rawBytecodeB64))) ||
      Array.from(buttons.values()).some((b) => b.actions.some((a) => Boolean(a.actionRecord?.rawBytecodeB64))) ||
      timelineFrames.some((tf) =>
        Array.from(tf.entries.values()).some((e) =>
          Boolean(e.clipActions?.some((ca) => Boolean(ca.actionRecord?.rawBytecodeB64)))
        )
      );
    const isActionScript3 = Boolean(isAs3Flag || (hasDoAbcTag && !hasAvm1Bytecode));

    const totalPoolSlotsPreLift = poolSlotsCreated.reduce((acc, p) => acc + p.count, 0);
    const playableFrameCountFinal = Math.max(1, totalFrames - entryFrame + 1);

    // Pre-compute dedup stats before Intent Lifter so lifted pools can reserve their canonical <defs> symbols
    let preliminaryPruned = 0;
    let preliminaryPrunedBytes = 0;
    canonicalShapeSvgMap.forEach((svgStr, canonicalId) => {
      if (!referencedCanonicalShapeIds.has(canonicalId)) {
        preliminaryPruned++;
        preliminaryPrunedBytes += svgStr.length;
      }
    });
    const preliminaryDedupStats = shapes.length > 0
      ? {
          totalShapes: shapes.length,
          uniqueSymbols: Math.max(0, canonicalShapeSvgMap.size - preliminaryPruned),
          deduplicatedShapes: deduplicatedShapeCount,
          useInstances: shapeCatalog.getSvgUseInstanceCount(),
          prunedUnusedDefs: preliminaryPruned,
          estimatedBytesSaved: estimatedDedupBytesSaved + preliminaryPrunedBytes,
        }
      : undefined;

    const intentLiftOut = analyzeAndLiftSwfIntent({
      ctx,
      entryFrame,
      entryStops,
      totalFrames,
      playableFrameCount: playableFrameCountFinal,
      nativeFps,
      isActionScript3,
      isComplexVmSwf,
      hasDynamicSwf: isDynamicSwf,
      preferNativeIntentLift,
      usedKeysCount: allUsedKeys.size,
      poolSlotCount: totalPoolSlotsPreLift,
      liftedStateButtonsCount,
      emittedSpriteTimelines,
      detectedGrids,
      trackTargets: scriptTrackTargets,
      canonicalShapeIdMap,
      svgDedupStats: preliminaryDedupStats,
    });

    // When native (:entity-pool) lifting succeeded, reserve canonical <defs> shapes for every lifted pool,
    // replace legacy fixed-slot pool <g> nodes with clean native pool layer containers, and strip legacy pool bindings.
    const nativePoolContainers: string[] = [];
    if (intentLiftOut.omitSwfVm && intentLiftOut.liftedPools.length > 0) {
      const liftedPoolBases = new Set(intentLiftOut.liftedPools.map((p) => p.id));
      for (const lp of intentLiftOut.liftedPools) {
        const canonicalId = canonicalShapeIdMap.get(lp.charId) ?? lp.charId;
        referencedCanonicalShapeIds.add(canonicalId);
        usedCharIds.add(lp.charId);
        nativePoolContainers.push(`<g id="swf-pool-layer-${lp.id}" data-native-pool="${lp.id}" />`);
      }
      for (let i = placedSvgElements.length - 1; i >= 0; i--) {
        if (placedSvgElements[i].includes('data-pool-base="')) {
          placedSvgElements.splice(i, 1);
        }
      }
      for (let i = dynamicBindings.length - 1; i >= 0; i--) {
        if (dynamicBindings[i].includes('"#swf-pool-')) {
          dynamicBindings.splice(i, 1);
        }
      }
      for (const base of liftedPoolBases) {
        reactiveVars.delete(`${base}_pool_idx`);
        for (let si = 0; si < 4; si++) {
          reactiveVars.delete(`${base}_${si}_x`);
          reactiveVars.delete(`${base}_${si}_y`);
          reactiveVars.delete(`${base}_${si}_visible`);
        }
      }
    }

    // Bind pure-native AS3 lifted read-only DynamicText instances (.text updates) to reactive SVG <text> elements
    if (intentLiftOut.omitSwfVm && intentLiftOut.as3TextBindings.length > 0) {
      for (const tb of intentLiftOut.as3TextBindings) {
        const domId = namedEditTextDomByInst.get(tb.instanceName);
        if (domId) {
          dynamicBindings.push(`    (:target "#${domId}" :attr "textContent" :expr "${tb.varName}")`);
        }
      }
    }

    const allSvgElements = [...placedSvgElements, ...nativePoolContainers, ...unplacedSvgElements];
    let staticLayerInner = '';
    let dynamicLayerInner = '';
    if (!isDynamicSwf) {
      staticLayerInner = allSvgElements.join('\n      ');
    } else {
      dynamicLayerInner = allSvgElements.join('\n      ');
    }
    const usedPlaceholderCard =
      !isComplexVmSwf &&
      sprites.size === 0 &&
      buttons.size === 0 &&
      editTexts.size === 0 &&
      !staticLayerInner.trim() &&
      !dynamicLayerInner.trim();
    if (usedPlaceholderCard) {
      staticLayerInner = `<!-- Imported SWF Visual Content -->
      <g id="swf-content" transform="translate(40, 40)">
        <rect id="swf-bg-card" width="${width - 80}" height="${height - 80}" rx="16" fill="#1e293b" stroke="#38bdf8" stroke-width="2" />
        <text id="swf-title" x="${(width - 80) / 2}" y="80" text-anchor="middle" fill="#ffffff" font-size="20" font-family="system-ui" font-weight="bold">Imported Flash Asset: ${sceneId}</text>
        <circle id="swf-orbiter" cx="${(width - 80) / 2}" cy="${(height - 80) / 2 + 30}" r="32" fill="#6366f1" />
        <text id="swf-caption" x="${(width - 80) / 2}" y="${height - 120}" text-anchor="middle" fill="#94a3b8" font-size="13">Converted from legacy ${sig} v${version} &bull; ${frameCount} Frames &bull; ${(frameRate).toFixed(0)} FPS</text>
      </g>`;
    }

    // Emit ONLY canonical shapes actually referenced via <use>, lifted grids, or lifted native entity pools.
    const shapeDefsEntries: string[] = [];
    let prunedUnusedDefs = 0;
    let prunedBytesSaved = 0;
    canonicalShapeSvgMap.forEach((svgStr, canonicalId) => {
      if (referencedCanonicalShapeIds.has(canonicalId)) {
        shapeDefsEntries.push(`    ${svgStr}`);
      } else {
        prunedUnusedDefs++;
        prunedBytesSaved += svgStr.length;
      }
    });

    if (intentLiftOut.report.svgDedupStats) {
      intentLiftOut.report.svgDedupStats.uniqueSymbols = shapeDefsEntries.length;
      intentLiftOut.report.svgDedupStats.prunedUnusedDefs = prunedUnusedDefs;
      intentLiftOut.report.svgDedupStats.estimatedBytesSaved = estimatedDedupBytesSaved + prunedBytesSaved;
    }

    // Complex VM SWFs hydrate all shapes lazily on demand from (:swf-vm) prog.sh;
    // omit duplicate multi-MB <defs> shape XML from the static SVG shell when zero <use> refs exist.
    const shapeDefsXml = !isComplexVmSwf && shapeDefsEntries.length > 0 ? `\n${shapeDefsEntries.join('\n')}` : '';
    const maskDefsXml = maskClipDefs.length > 0 ? `\n${maskClipDefs.join('\n')}` : '';
    const buttonFilterDefsXml = buttonFilterDefs.length > 0 ? `\n${buttonFilterDefs.join('\n')}` : '';
    const staticLayerXml = staticLayerInner.trim()
      ? `<g id="stage-static-layer" data-static="true">\n      ${staticLayerInner}\n    </g>`
      : `<g id="stage-static-layer" data-static="true" />`;
    const dynamicLayerXml = dynamicLayerInner.trim()
      ? `<g id="stage-dynamic-layer">\n      ${dynamicLayerInner}\n    </g>`
      : `<g id="stage-dynamic-layer" />`;
    const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
  <defs>
    <clipPath id="swf-stage-clip">
      <rect x="0" y="0" width="${width}" height="${height}" />
    </clipPath>${shapeDefsXml}${maskDefsXml}${buttonFilterDefsXml}
  </defs>
  <rect id="bg" width="${width}" height="${height}" fill="${backgroundColor}" />
  <g id="scene-root" clip-path="url(#swf-stage-clip)">
    ${staticLayerXml}
    ${dynamicLayerXml}
  </g>
</svg>`;

    const targetId = morphShapes[0]?.id || shapes[0]?.id || 'swf-orbiter';

    // Actors
    const actorTargets = [
      ...shapes.map((s) => `#${s.id}`),
      ...morphShapes.map((m) => `#${m.id}`),
    ];
    const actorsAst = actorTargets.length > 0
      ? actorTargets.slice(0, 8).map((t) => `    (:actor :target "${t}" :kinematic true :will-change true)`).join('\n')
      : `    (:actor :target "#${targetId}" :kinematic true :will-change true)`;

    // MorphShape & Vector Bindings
    const morphBindings: string[] = [];
    morphShapes.forEach((m) => {
      morphBindings.push(`    (:target "#${m.id}" :attr "d" :expr "astMorphPath('${m.startD}', '${m.endD}', t)")`);
      if (m.startFill !== m.endFill) {
        morphBindings.push(`    (:target "#${m.id}" :attr "fill" :expr "astMorphColor('${m.startFill}', '${m.endFill}', t)")`);
      }
    });

    const combinedBindings = [...morphBindings, ...dynamicBindings];
    let bindingsAst = '';
    if (combinedBindings.length > 0) {
      bindingsAst = `  (:bindings (\n${combinedBindings.join('\n')}\n  ))`;
    } else if (usedPlaceholderCard) {
      bindingsAst = `  (:bindings (\n    (:target "#swf-orbiter" :attr "transform" :expr "'translate(' + (Math.sin(t * Math.PI * 2) * 40) + ', 0)'")\n  ))`;
    }

    if (intentLiftOut.scriptOwnsActionRules) {
      const liftedBtnSet = new Set(intentLiftOut.liftedScriptButtonIds);
      for (const bg of complexButtonGestures) {
        if (!liftedBtnSet.has(bg.buttonId)) {
          dynamicGestures.push(bg.line);
        }
      }
      if (intentLiftOut.liftedScriptGestures.length > 0) {
        dynamicGestures.push(...intentLiftOut.liftedScriptGestures);
      }
    } else {
      dynamicRules.push(...actionOwnedRules);
      if (actionOwnedGestures.length > 0) {
        dynamicGestures.push(...actionOwnedGestures);
      }
      for (const bg of complexButtonGestures) {
        dynamicGestures.push(bg.line);
      }
      if (intentLiftOut.liftedScriptGestures.length > 0) {
        dynamicGestures.push(...intentLiftOut.liftedScriptGestures);
      }
    }
    if (intentLiftOut.as3ClickGestures.length > 0) {
      dynamicGestures.push(...intentLiftOut.as3ClickGestures);
    }

    if (!intentLiftOut.useFrameTimelineSkill && deferredMainTimelineRules.length > 0) {
      dynamicRules.push(...deferredMainTimelineRules);
    }

    const liftedActor = intentLiftOut.liftedMoverActor;
    const liftedAimActor = intentLiftOut.liftedAimActor;
    const filteredDynamicRules = dynamicRules.filter((r) => {
      if (liftedActor && (r.includes(`:var "${liftedActor}_x"`) || r.includes(`:var "${liftedActor}_y"`))) return false;
      if (liftedAimActor && r.includes(`:var "${liftedAimActor}_rotation"`)) return false;
      return true;
    });

    const rulesAst = filteredDynamicRules.length > 0
      ? `\n  (:rules (\n${filteredDynamicRules.join('\n')}\n  ))\n`
      : '';

    const keyBindingsAst = !liftedActor && allUsedKeys.size > 0
      ? `\n  (:key-bindings (\n${Array.from(allUsedKeys.values())
          .map((spec) => `    (:bind :code "${spec.domCode}" :key "${domKeyFromDomCode(spec.domCode)}" :flash-key ${spec.keyCode} :var "${spec.varName}")`)
          .join('\n')}\n  ))\n`
      : '';

    const gesturesAst = dynamicGestures.length > 0
      ? `\n  (:gestures (\n${dynamicGestures.join('\n')}\n  ))\n`
      : '';

    const { varMap, varsAst } = mergeSwfStageVars({
      version,
      entryFrame,
      reactiveVars,
      actionBlocks,
      as3InitialVars: intentLiftOut.as3InitialVars,
      liftedScriptVars: intentLiftOut.liftedScriptVars,
      useFrameTimelineSkill: intentLiftOut.useFrameTimelineSkill,
      liftedActor,
      liftedAimActor,
    });

    const skillChunks: string[] = [];
    if (intentLiftOut.frameTimelineSkillAst) {
      skillChunks.push(intentLiftOut.frameTimelineSkillAst.trimEnd());
    }
    if (intentLiftOut.takeoverSkillsAst) {
      skillChunks.push(intentLiftOut.takeoverSkillsAst.trimEnd());
    }
    if (emittedButtonSkills.length > 0) {
      skillChunks.push(...emittedButtonSkills);
    }
    const skillsAst = skillChunks.length > 0 ? `\n${skillChunks.join('\n')}\n` : '';

    // :Sim-first design: never clutter interactive simulations with a raw Flash frame scrubber slider
    const inputsAst = '';

    // Synthesize Declarative State Machine only for simple non-interactive multi-phase timelines
    // (interactive VM-driven SWFs with sprites, buttons, clipActions, or keyboard input own their own frame/state transitions)
    const isInteractiveVmApp =
      isComplexVmSwf ||
      hasClipActions ||
      buttons.size > 0 ||
      sprites.size > 0 ||
      allUsedKeys.size > 0;

    const { stateMachinesAst, smMeta } = synthesizeSwfStateMachine({
      isInteractiveVmApp,
      labels,
      actionBlocks,
      frameCount,
      currentFrame,
      usedPlaceholderCard,
    });

    const keyframesAst = labels.length > 0
      ? labels.map((l) => {
          const t = Math.min(1.0, Number(((l.frame - 1) / Math.max(1, totalFrames)).toFixed(2)));
          return `    (:t ${t} :title "${l.name}" :rule "Keyframe step at frame ${l.frame}")`;
        }).join('\n')
      : `    (:t 0.0 :title "Intro" :rule "SWF Timeline Inception")
    (:t 0.5 :title "Midpoint" :rule "Active Simulation Phase")
    (:t 1.0 :title "Conclusion" :rule "Loop Reset")`;

    const controlsAst = `\n  (:controls (:param-hud :off) (:arrow-step :off) (:num-jump :off) (:space-play :off) (:scrub :off))\n`;

    // Compact AVM1/AVM2 Micro-VM Program Payload (lazy-loaded pure-SVG runtime)
    // Omitted completely when Static SWF Intent Lifter achieves 100% pure native .ast / .astb lifting!
    const { swfVmAst, vmCompressed } = await buildSwfVmPayloadAst({
      ctx,
      options,
      width,
      height,
      isActionScript3,
      hasAvm1Bytecode,
      isDynamicSwf,
      omitSwfVm: intentLiftOut.omitSwfVm,
      nativeFps,
      totalFrames,
      entryFrame,
      strippedPreloaderFrames,
      cachedShapeDefCount: cachedShapeDefIds.size,
      allUsedKeys,
    });

    const resolvedTitle = xmpMetadata?.title ? escapeTitleStr(xmpMetadata.title) : `Imported Flash (${sceneId})`;

    const staticElementsAst = usedPlaceholderCard
      ? `    (:element :target "#bg" :cache true)
    (:element :target "#swf-bg-card" :cache true)
    (:element :target "#swf-title" :cache true)
    (:element :target "#swf-caption" :cache true)`
      : `    (:element :target "#bg" :cache true)`;

    // Interactive scripted SWFs (games, interactive labs, AVM1/AVM2 apps) should NOT receive a mismatched
    // generic physics "Kinetic Motion" quiz checkpoint; passive timeline animations keep a topic-aware checkpoint.
    const isScriptedInteractiveSwf =
      isInteractiveVmApp || hasAvm1Bytecode || isActionScript3 || abcBlocks.length > 0;
    const interactiveAst = buildSwfInteractiveCheckpoints(
      isScriptedInteractiveSwf,
      resolvedTitle,
      sceneId,
      labels
    );

    const astSource = `(:scene
  :id "${sceneId}"
  :type "Sim"
  :title "${resolvedTitle}"
  :subject "Transpiled Legacy SWF"
  :duration ${duration}
  :fps ${Math.round(frameRate) || 24}
  :stageWidth ${width}
  :stageHeight ${height}
${controlsAst}${skillsAst}${intentLiftOut.liftedScriptAst}${swfVmAst}${varsAst}${inputsAst}
  (:static (
${staticElementsAst}
  ))

  (:actors (
${actorsAst}
  ))
${stateMachinesAst}${bindingsAst ? `\n${bindingsAst}\n` : ''}${rulesAst}${intentLiftOut.nativePrimitivesAst}${keyBindingsAst}${gesturesAst}
  :keyframes (
${keyframesAst}
  )${interactiveAst}
)`;

    const {
      centrifuge,
      totalActionCount,
      importDebugSummary,
      keyBindingDiagnostics,
    } = runSwfSpectrumCentrifuge({
      ctx,
      isActionScript3,
      totalShapeCount,
      totalFrames,
      dynamicRulesCount: dynamicRules.length,
      stateMachinesMeta: smMeta,
      varMapSize: varMap.size,
      cachedShapeDefCount: cachedShapeDefIds.size,
      allUsedKeys,
      gameplayStaticKeyCount,
      initActionHasKeyPolling,
      initActionOpaqueKeyWrapper,
      omitSwfVm: intentLiftOut.omitSwfVm,
    });

    const totalPoolSlots = poolSlotsCreated.reduce((acc, p) => acc + p.count, 0);
    const metadata: SwfMetadata = {
      signature: sig as any,
      version,
      fileLength,
      width,
      height,
      frameRate,
      frameCount: totalFrames,
      backgroundColor,
      shapeCount: totalShapeCount,
      morphShapeCount: morphShapes.length,
      fontCount: vectorFonts.size,
      staticTextCount,
      spriteCount: sprites.size,
      buttonCount: buttons.size,
      actionCount: totalActionCount,
      ruleCount: dynamicRules.length,
      keyBindingCount: allUsedKeys.size,
      poolSlotCount: totalPoolSlots,
      strippedPreloaderFrames,
      entryFrame,
      isActionScript3,
      hasAvm1Bytecode,
      abcCount: abcBlocks.length,
      documentClass: documentClass || undefined,
      as3Classes: abcTraits.length > 0 ? abcTraits.map((t) => t.name) : undefined,
      traitCount: abcTraits.reduce((acc, t) => acc + t.slots.length + t.methods.length, 0),
      executionModel,
      labels,
      stateMachines: smMeta,
      variables: Array.from(varMap.entries()).map(([k, v]) => ({ name: k, value: v.val })),
      centrifuge,
      intentLift: intentLiftOut.report,
      audioLift: ctx.audioLift,
      videoStreams: ctx.videoStreams && ctx.videoStreams.length > 0 ? ctx.videoStreams : undefined,
      usesNetStream: Boolean(ctx.usesNetStream),
      unwrappedFrom: ctx.unwrappedFrom,
      xmpMetadata,
      lazyShapeCount: rawShapes.size > 0 ? rawShapes.size : undefined,
      vmCompressed: vmCompressed || undefined,
      keyBindingDiagnostics,
      importDebugSummary,
    };

    return {
      success: true,
      metadata,
      svgMarkup,
      astSource,
    };
}
