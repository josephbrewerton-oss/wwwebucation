/**
 * src/utils/swf/swfStageEmitter.ts
 *
 * Emits pure W3C SVG stage markup (defs, clipPaths, filters, sprites, buttons, morphs)
 * and declarative AST S-Expressions + embedded AVM1/AVM2 VM payloads from parsed SWF state.
 */

import {
  composeAvm1When,
  inspectAvm1BytecodeKeyUsage,
} from "./swfActionAndTagDecoders";
import {
  bytesToBase64,
  compressGzipUtf8,
  domKeyFromDomCode,
  formatMatrixAttr as _sharedFormatMatrixAttr,
  mapFlashKeyCode,
  mapSwfButtonKeyCode,
  sanitizeAstIdent,
  sanitizeAstVarIdent,
  swfBlendModeToCss,
  utf8ToBase64,
} from "./swfBinaryReader";
import type { SwfSoundDef } from "../swfMediaDecoders";
import {
  analyzeAndLiftSwfIntent,
  detectSymbolGridLattices,
  type SwfEmittedSpriteTimelineCandidate,
} from "./swfIntentLifter";
import type { SwfTrackScriptTarget } from "./swfActionScriptLifter";
import type {
  Avm1LiftedStatement,
  SwfActionRecord,
  SwfButtonCondAction,
  SwfButtonRecord,
  SwfCentrifugeReport,
  SwfCentrifugeVerdict,
  SwfClipAction,
  SwfColorTransform,
  SwfDisplayEntry,
  SwfFrameSnapshot,
  SwfKeyBindingSpec,
  SwfMatrix,
  SwfMetadata,
  SwfMorphShape,
  SwfParsedStageContext,
  SwfShapePrimitive,
  SwfSurfaceFilter,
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

    const formatNum = (n: number): string => {
      const cleaned = Math.abs(n) < 1e-6 ? 0 : Number(n.toFixed(4));
      return String(cleaned === 0 ? 0 : cleaned);
    };
    const formatMatrixAttr = (m: SwfMatrix): string =>
      `matrix(${formatNum(m.scaleX)} ${formatNum(m.rotateSkew0)} ${formatNum(m.rotateSkew1)} ${formatNum(m.scaleY)} ${formatNum(m.transX)} ${formatNum(m.transY)})`;

    const shapeByCharId = new Map<number, { id: string; charId: number; svg: string; primitives?: SwfShapePrimitive[]; bbox: { x: number; y: number; w: number; h: number } }>();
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

    const escapeAstStr = (s: string): string => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');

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

    // Convert an Avm1LiftedStatement into reactive :rules or gesture :steps
    const emitStatementToRules = (
      st: Avm1LiftedStatement,
      labelMap: Map<string, number>,
      extraWhen?: string,
      outRules: string[] = dynamicRules,
      isOnEnter = false
    ) => {
      const when = composeAvm1When(extraWhen, st.when);
      const whenAttr = when ? (isOnEnter ? ` :on-enter "${when}"` : ` :when "${when}"`) : '';
      const targetPfx = (!st.targetPrefix || st.targetPrefix === '__root__') ? 'swf' : sanitizeAstIdent(st.targetPrefix);
      const frameVar = targetPfx === 'swf' ? 'swf_frame' : `${targetPfx}_frame`;
      const playVar = targetPfx === 'swf' ? 'swf_playing' : `${targetPfx}_playing`;

      if (st.kind === 'setVar' && st.varName && st.expr) {
        ensureVar(st.varName, st.rawVal !== undefined ? st.rawVal : 0);
        outRules.push(`    (:rule :var "${st.varName}"${whenAttr} :expr "${st.expr}")`);
      } else if (st.kind === 'stop') {
        ensureVar(playVar, 1, 0, 1);
        outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "0")`);
      } else if (st.kind === 'play') {
        ensureVar(playVar, 1, 0, 1);
        outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "1")`);
      } else if (st.kind === 'gotoFrame' && st.frame) {
        ensureVar(frameVar, 1, 1, Math.max(totalFrames, st.frame));
        ensureVar(playVar, 1, 0, 1);
        // Emit playVar BEFORE frameVar so mutating frameVar never invalidates the (= frameVar X) guard on playVar!
        outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "${st.play ? 1 : 0}")`);
        outRules.push(`    (:rule :var "${frameVar}"${whenAttr} :expr "${st.frame}")`);
      } else if (st.kind === 'gotoLabel' && st.label) {
        const targetFrame =
          labelMap.get(st.label) ??
          labelMap.get(st.label.toLowerCase()) ??
          mainLabelMap.get(st.label) ??
          mainLabelMap.get(st.label.toLowerCase()) ??
          1;
        ensureVar(frameVar, 1, 1, Math.max(totalFrames, targetFrame));
        ensureVar(playVar, 1, 0, 1);
        // Emit playVar BEFORE frameVar so mutating frameVar never invalidates the (= frameVar X) guard on playVar!
        outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "${st.play ? 1 : 0}")`);
        outRules.push(`    (:rule :var "${frameVar}"${whenAttr} :expr "${targetFrame}")`);
      } else if (st.kind === 'nextFrame') {
        ensureVar(frameVar, 1, 1, totalFrames);
        ensureVar(playVar, 1, 0, 1);
        outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "0")`);
        outRules.push(`    (:rule :var "${frameVar}"${whenAttr} :expr "(min ${totalFrames} (+ ${frameVar} 1))")`);
      } else if (st.kind === 'prevFrame') {
        ensureVar(frameVar, 1, 1, totalFrames);
        ensureVar(playVar, 1, 0, 1);
        outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "0")`);
        outRules.push(`    (:rule :var "${frameVar}"${whenAttr} :expr "(max 1 (- ${frameVar} 1))")`);
      } else if (st.kind === 'spawnPool' && st.poolBase) {
        const base = sanitizeAstIdent(st.poolBase);
        const src = sanitizeAstIdent(st.sourceClip || 'ship');
        const poolCount = 4;
        if (!poolSlotsCreated.some((p) => p.poolBase === base)) {
          poolSlotsCreated.push({ poolBase: base, sourceClip: src, count: poolCount });
        }
        ensureVar(`${base}_pool_idx`, 0, 0, poolCount - 1);
        for (let si = 0; si < poolCount; si++) {
          const slotPfx = `${base}_${si}`;
          const slotGuard = composeAvm1When(when, `(= ${base}_pool_idx ${si})`);
          const sgAttr = slotGuard ? ` :when "${slotGuard}"` : '';
          ensureVar(`${slotPfx}_x`, 0);
          ensureVar(`${slotPfx}_y`, 0);
          ensureVar(`${slotPfx}_visible`, 0, 0, 1);
          outRules.push(`    (:rule :var "${slotPfx}_x"${sgAttr} :expr "${src}_x")`);
          outRules.push(`    (:rule :var "${slotPfx}_y"${sgAttr} :expr "${src}_y")`);
          outRules.push(`    (:rule :var "${slotPfx}_visible"${sgAttr} :expr "1")`);
        }
        outRules.push(`    (:rule :var "${base}_pool_idx"${whenAttr} :expr "(% (+ ${base}_pool_idx 1) ${poolCount})")`);
      } else if (st.kind === 'removePool' && st.poolBase) {
        const base = sanitizeAstIdent(st.poolBase);
        ensureVar(`${base}_visible`, 1, 0, 1);
        outRules.push(`    (:rule :var "${base}_visible"${whenAttr} :expr "0")`);
      }
    };

    const emitStatementToGestureSteps = (
      st: Avm1LiftedStatement,
      labelMap: Map<string, number>
    ): string[] => {
      const wrapIf = (inner: string): string => (st.when ? `(:if "${st.when}" ${inner})` : inner);
      const targetPfx = (!st.targetPrefix || st.targetPrefix === '__root__') ? 'swf' : sanitizeAstIdent(st.targetPrefix);
      const frameVar = targetPfx === 'swf' ? 'swf_frame' : `${targetPfx}_frame`;
      const playVar = targetPfx === 'swf' ? 'swf_playing' : `${targetPfx}_playing`;

      if (st.kind === 'setVar' && st.varName && st.expr) {
        ensureVar(st.varName, st.rawVal !== undefined ? st.rawVal : 0);
        if (st.rawVal !== undefined && typeof st.rawVal === 'number' && !st.expr.startsWith('(')) {
          return [wrapIf(`(:set-var "${st.varName}" :val ${st.rawVal})`)];
        }
        return [wrapIf(`(:set-var "${st.varName}" :val-expr "${st.expr}")`)];
      }
      if (st.kind === 'stop') {
        ensureVar(playVar, 1, 0, 1);
        return [wrapIf(`(:action "timeline-stop" :timeline "${targetPfx}")`)];
      }
      if (st.kind === 'play') {
        ensureVar(playVar, 1, 0, 1);
        return [wrapIf(`(:action "timeline-play" :timeline "${targetPfx}")`)];
      }
      if (st.kind === 'gotoFrame' && st.frame) {
        ensureVar(frameVar, 1, 1, Math.max(totalFrames, st.frame));
        ensureVar(playVar, 1, 0, 1);
        return [wrapIf(`(:action "timeline-goto" :timeline "${targetPfx}" :frame ${st.frame} :play ${st.play ? 'true' : 'false'})`)];
      }
      if (st.kind === 'gotoLabel' && st.label) {
        const targetFrame =
          labelMap.get(st.label) ??
          labelMap.get(st.label.toLowerCase()) ??
          mainLabelMap.get(st.label) ??
          mainLabelMap.get(st.label.toLowerCase()) ??
          1;
        ensureVar(frameVar, 1, 1, Math.max(totalFrames, targetFrame));
        ensureVar(playVar, 1, 0, 1);
        return [wrapIf(`(:action "timeline-goto" :timeline "${targetPfx}" :frame-label "${escapeAstStr(st.label)}" :frame ${targetFrame} :play ${st.play ? 'true' : 'false'})`)];
      }
      if (st.kind === 'nextFrame') {
        ensureVar(frameVar, 1, 1, totalFrames);
        return [wrapIf(`(:action "timeline-next" :timeline "${targetPfx}" :loop false)`)];
      }
      if (st.kind === 'prevFrame') {
        ensureVar(frameVar, 1, 1, totalFrames);
        return [wrapIf(`(:action "timeline-prev" :timeline "${targetPfx}" :loop false)`)];
      }
      return [];
    };

    const tryBuildSingleStateButtonAction = (
      actions: SwfButtonCondAction[],
      labelMap: Map<string, number>
    ): string | null => {
      const activeActions = actions.filter((ba) => (ba.actionRecord.statements || []).length > 0);
      if (activeActions.length !== 1) return null;
      const ba = activeActions[0];
      if (!ba.isClick || ba.keyCode > 0) return null;
      const stmts = ba.actionRecord.statements || [];
      if (stmts.length !== 1) return null;
      const st = stmts[0];
      if (st.when) return null;
      const targetPfx = (!st.targetPrefix || st.targetPrefix === '__root__') ? 'swf' : sanitizeAstIdent(st.targetPrefix);
      const frameVar = targetPfx === 'swf' ? 'swf_frame' : `${targetPfx}_frame`;
      const playVar = targetPfx === 'swf' ? 'swf_playing' : `${targetPfx}_playing`;

      if (st.kind === 'stop') {
        ensureVar(playVar, 1, 0, 1);
        return `:action "timeline-stop" :timeline "${targetPfx}"`;
      }
      if (st.kind === 'play') {
        ensureVar(playVar, 1, 0, 1);
        return `:action "timeline-play" :timeline "${targetPfx}"`;
      }
      if (st.kind === 'gotoFrame' && st.frame) {
        ensureVar(frameVar, 1, 1, Math.max(totalFrames, st.frame));
        ensureVar(playVar, 1, 0, 1);
        return `:action "timeline-goto" :timeline "${targetPfx}" :frame ${st.frame} :play ${st.play ? 'true' : 'false'}`;
      }
      if (st.kind === 'gotoLabel' && st.label) {
        const targetFrame =
          labelMap.get(st.label) ??
          labelMap.get(st.label.toLowerCase()) ??
          mainLabelMap.get(st.label) ??
          mainLabelMap.get(st.label.toLowerCase()) ??
          1;
        ensureVar(frameVar, 1, 1, Math.max(totalFrames, targetFrame));
        ensureVar(playVar, 1, 0, 1);
        return `:action "timeline-goto" :timeline "${targetPfx}" :frame-label "${escapeAstStr(st.label)}" :frame ${targetFrame} :play ${st.play ? 'true' : 'false'}`;
      }
      if (st.kind === 'nextFrame') {
        ensureVar(frameVar, 1, 1, totalFrames);
        return `:action "timeline-next" :timeline "${targetPfx}"`;
      }
      if (st.kind === 'prevFrame') {
        ensureVar(frameVar, 1, 1, totalFrames);
        return `:action "timeline-prev" :timeline "${targetPfx}"`;
      }
      if (st.kind === 'setVar' && st.varName && st.expr && st.rawVal !== undefined && !st.expr.startsWith('(')) {
        if (typeof st.rawVal === 'number') {
          ensureVar(st.varName, st.rawVal);
          return `:set-var "${st.varName}" :val ${st.rawVal}`;
        }
        if (typeof st.rawVal === 'string') {
          ensureVar(st.varName, st.rawVal);
          return `:set-var "${st.varName}" :val "${escapeAstStr(st.rawVal)}"`;
        }
      }
      return null;
    };

    const emitEventHandlersToGestures = (
      handlers: { target: string; event: string; statements: Avm1LiftedStatement[] }[] | undefined,
      labelMap: Map<string, number>
    ) => {
      if (!handlers || handlers.length === 0) return;
      for (const h of handlers) {
        const steps: string[] = [];
        for (const st of h.statements || []) {
          steps.push(...emitStatementToGestureSteps(st, labelMap));
        }
        if (steps.length === 0) continue;
        const bodySteps = steps.length === 1 ? steps[0] : `(:seq ${steps.join(' ')})`;
        const targetSel = h.target === '__stage__' ? '#scene-root' : `#swf-inst-${sanitizeAstIdent(h.target)}`;
        actionOwnedGestures.push(`    (:on-click :target "${targetSel}" ${bodySteps})`);
      }
    };

    const maskClipDefs: string[] = [];
    const buttonFilterDefs: string[] = [];
    const buttonFilterIdByKey = new Map<string, string>();

    // Extracts SVG geometry primitives allowed inside <clipPath>, preserving nested <g transform="..."> chains
    const extractSvgClipPrimitives = (innerSvg: string, matrix?: SwfMatrix | null): string => {
      const expandedSvg = innerSvg.replace(
        /<use\b([^>]*?)\bhref="#swf-shape-(\d+)"([^>]*?)\/?>/gi,
        (_m, pre: string, idStr: string, post: string) => {
          const cid = parseInt(idStr, 10);
          const sh = shapeByCharId.get(cid);
          if (!sh || !sh.svg) return '';
          const combined = `${pre} ${post}`;
          const tm = combined.match(/\btransform="([^"]*)"/i);
          return tm && tm[1] ? `<g transform="${tm[1]}">${sh.svg}</g>` : sh.svg;
        }
      );
      const rootMat = matrix ? formatMatrixAttr(matrix) : '';
      const transformStack: string[] = rootMat ? [rootMat] : [];
      const out: string[] = [];
      const ALLOWED_CLIP_ATTRS = new Set([
        'd', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'points', 'fill-rule', 'clip-rule'
      ]);
      const escAttr = (val: string): string =>
        val
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      const parseAttrMap = (rawAttrs: string): Map<string, string> => {
        const map = new Map<string, string>();
        const attrRe = /([a-zA-Z_][\w:-]*)\s*=\s*"([^"]*)"/g;
        let am: RegExpExecArray | null;
        while ((am = attrRe.exec(rawAttrs)) !== null) {
          map.set(am[1].toLowerCase(), am[2]);
        }
        return map;
      };
      const tokenRe = /<(\/?)(g|path|rect|circle|ellipse|polygon|polyline)\b([^>]*?)(\/?)>/gi;
      let match: RegExpExecArray | null;
      while ((match = tokenRe.exec(expandedSvg)) !== null) {
        const isClose = match[1] === '/';
        const tagName = match[2].toLowerCase();
        const attrMap = parseAttrMap(match[3] || '');
        const isSelfClose = match[4] === '/';
        if (tagName === 'g') {
          if (isClose) {
            if (transformStack.length > (rootMat ? 1 : 0)) transformStack.pop();
          } else if (!isSelfClose) {
            transformStack.push(attrMap.get('transform') || '');
          }
          continue;
        }
        if (isClose) continue;
        const safeParts: string[] = [];
        for (const [k, v] of attrMap.entries()) {
          if (ALLOWED_CLIP_ATTRS.has(k)) {
            safeParts.push(` ${k}="${escAttr(v)}"`);
          }
        }
        const chain = transformStack.filter(Boolean);
        const selfTransform = attrMap.get('transform');
        if (selfTransform) chain.push(selfTransform);
        if (chain.length > 0) {
          safeParts.push(` transform="${escAttr(chain.join(' '))}"`);
        }
        out.push(`<${tagName}${safeParts.join('')} />`);
      }
      return out.join('\n      ');
    };

    let legacySvgChars = 0;
    const MAX_LEGACY_SVG_CHARS = 350000;

    // Canonical SVG Shape Deduplication:
    // Hash normalized shape geometry + styles (ignoring charId) so identical DefineShape
    // characters share a single <defs> symbol and <use href="#swf-shape-N" /> reference.
    const cachedShapeDefIds = new Set<number>();
    const canonicalShapeIdMap = new Map<number, number>();
    const canonicalShapeSvgMap = new Map<number, string>();
    const shapeSigToCanonicalId = new Map<string, number>();
    let deduplicatedShapeCount = 0;
    let estimatedDedupBytesSaved = 0;

    const normalizeShapeSignature = (svgStr: string, shapeId: string): string => {
      return svgStr
        .replace(`id="${shapeId}"`, 'id="__CANON__"')
        .replace(/\s+/g, ' ')
        .trim();
    };

    for (const sh of shapes) {
      if (sh.id === `swf-shape-${sh.charId}` && !cachedShapeDefIds.has(sh.charId)) {
        cachedShapeDefIds.add(sh.charId);
        const sig = normalizeShapeSignature(sh.svg, sh.id);
        const existingCanonical = shapeSigToCanonicalId.get(sig);
        if (existingCanonical !== undefined) {
          canonicalShapeIdMap.set(sh.charId, existingCanonical);
          deduplicatedShapeCount++;
          estimatedDedupBytesSaved += sh.svg.length;
        } else {
          shapeSigToCanonicalId.set(sig, sh.charId);
          canonicalShapeIdMap.set(sh.charId, sh.charId);
          canonicalShapeSvgMap.set(sh.charId, sh.svg);
        }
      }
    }

    const referencedCanonicalShapeIds = new Set<number>();
    let svgUseInstanceCount = 0;

    const emitShapeUseRef = (charId: number): string => {
      const canonicalId = canonicalShapeIdMap.get(charId) ?? charId;
      referencedCanonicalShapeIds.add(canonicalId);
      svgUseInstanceCount++;
      return `<use href="#swf-shape-${canonicalId}" />`;
    };

    const escapeXmlText = (s: string): string =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const namedEditTextDomByInst = new Map<string, string>();
    const renderReadOnlyEditTextSvg = (charId: number, domPrefix: string, instanceName?: string): string | null => {
      const et = editTexts.get(charId);
      if (!et || et.editable || et.isHtml) return null;
      usedCharIds.add(charId);
      const count = (charRenderCount.get(charId) || 0) + 1;
      charRenderCount.set(charId, count);
      const domId = count > 1 ? `${domPrefix}-swf-dyn-text-${charId}` : `swf-dyn-text-${charId}`;
      if (instanceName && !namedEditTextDomByInst.has(instanceName)) {
        namedEditTextDomByInst.set(instanceName, domId);
      }
      const anchor = et.align === 2 ? 'middle' : et.align === 1 ? 'end' : 'start';
      const tx = et.align === 2 ? et.x + et.w / 2 : et.align === 1 ? et.x + et.w : et.x;
      const fontSize = Math.max(10, Math.round(et.fontSize || 16));
      const ty = et.y + fontSize;
      const fill = et.color || '#f8fafc';
      if (et.varName) {
        const cleanVar = sanitizeAstVarIdent(et.varName.replace(/^_root\.|^_level0\./i, ''));
        if (cleanVar) {
          const trimmed = String(et.text ?? '').trim();
          const numVal = trimmed !== '' && Number.isFinite(Number(trimmed)) ? Number(trimmed) : et.text || '';
          ensureVar(cleanVar, numVal);
          dynamicBindings.push(`    (:target "#${domId}" :attr "textContent" :expr "${cleanVar}")`);
        }
      }
      const out = `<text id="${domId}" x="${formatNum(tx)}" y="${formatNum(ty)}" fill="${escapeXmlText(fill)}" font-size="${fontSize}" text-anchor="${anchor}" font-family="system-ui, sans-serif">${escapeXmlText(et.text || '')}</text>`;
      legacySvgChars += out.length;
      return out;
    };

    const renderCharacterSvg = (
      charId: number,
      instanceDomPrefix: string,
      instanceVarPrefix?: string,
      parentActiveWhen?: string,
      depth = 0,
      ancestors: Set<number> = new Set()
    ): string => {
      if (depth > 12 || legacySvgChars >= MAX_LEGACY_SVG_CHARS) return '';
      const dynText = renderReadOnlyEditTextSvg(charId, instanceDomPrefix, instanceVarPrefix);
      if (dynText !== null) return dynText;
      const shape = shapeByCharId.get(charId);
      if (shape) {
        usedCharIds.add(charId);
        const c = (charRenderCount.get(charId) || 0) + 1;
        charRenderCount.set(charId, c);
        const out = cachedShapeDefIds.has(charId)
          ? emitShapeUseRef(charId)
          : (c > 1
            ? shape.svg.replace(`id="${shape.id}"`, `id="${instanceDomPrefix}-${shape.id}"`)
            : shape.svg);
        legacySvgChars += out.length;
        return out;
      }
      const morph = morphByCharId.get(charId);
      if (morph) {
        usedCharIds.add(charId);
        const c = (charRenderCount.get(charId) || 0) + 1;
        charRenderCount.set(charId, c);
        const out = c > 1
          ? morph.svg.replace(`id="${morph.id}"`, `id="${instanceDomPrefix}-${morph.id}"`)
          : morph.svg;
        legacySvgChars += out.length;
        return out;
      }

      const sprite = sprites.get(charId);
      if (sprite) {
        if (ancestors.has(charId)) return '';
        const nextAncestors = new Set(ancestors);
        nextAncestors.add(charId);
        usedCharIds.add(charId);
        const spPrefix = instanceVarPrefix || `sprite_${charId}`;
        const spFrameVar = `${spPrefix}_frame`;
        const spPlayVar = `${spPrefix}_playing`;
        const spTotalVar = `${spPrefix}_totalframes`;
        const spLoadedVar = `${spPrefix}_framesloaded`;

        // Collect all (depth, characterId) tracks inside this sprite so swapped depth characters work cleanly
        const spDepthCharSets = new Map<number, Set<number>>();
        const spTracks = new Map<string, { depth: number; characterId: number; firstFrame: number; frameMap: Map<number, SwfDisplayEntry> }>();
        for (const snap of sprite.frames) {
          snap.entries.forEach((e, d) => {
            if (!spDepthCharSets.has(d)) spDepthCharSets.set(d, new Set<number>());
            spDepthCharSets.get(d)!.add(e.characterId);
            const tKey = `${d}:${e.characterId}`;
            let tr = spTracks.get(tKey);
            if (!tr) {
              tr = { depth: d, characterId: e.characterId, firstFrame: snap.frame, frameMap: new Map() };
              spTracks.set(tKey, tr);
            }
            tr.frameMap.set(snap.frame, e);
          });
        }

        const spLabelMap = buildLabelMap(sprite.labels);
        const stopsOnFrame1 = sprite.actions.some((a) => a.frame === 1 && a.stops);
        if (sprite.frameCount > 1 || sprite.actions.length > 0) {
          ensureVar(spFrameVar, 1, 1, sprite.frameCount);
          ensureVar(spPlayVar, stopsOnFrame1 ? 0 : 1, 0, 1);
          ensureVar(spTotalVar, sprite.frameCount, 1, sprite.frameCount);
          ensureVar(spLoadedVar, sprite.frameCount, 1, sprite.frameCount);
          if (sprite.frameCount > 1) {
            const spAccVar = `${spPrefix}_anim_acc`;
            ensureVar(spAccVar, 0, 0, 10);
            const spAdvanceGuard = composeAvm1When(parentActiveWhen, `(= ${spPlayVar} 1)`);
            // Continuous sim_dt pacing so multi-frame sprites run at the SWF's native FPS on 60Hz/120Hz displays
            dynamicRules.push(
              `    (:rule :var "${spAccVar}" :when "${spAdvanceGuard}" :expr "(+ ${spAccVar} sim_dt)")`
            );
            dynamicRules.push(
              `    (:rule :var "${spFrameVar}" :when "(and ${spAdvanceGuard} (>= ${spAccVar} ${frameStepSec}))" :expr "(if (>= ${spFrameVar} ${sprite.frameCount}) 1 (+ ${spFrameVar} 1))")`
            );
            dynamicRules.push(
              `    (:rule :var "${spAccVar}" :when "(>= ${spAccVar} ${frameStepSec})" :expr "(- ${spAccVar} ${frameStepSec})")`
            );
          }
          for (const act of sprite.actions) {
            registerUsedKeys(act.usedKeys);
            const spFrameGuard = composeAvm1When(parentActiveWhen, sprite.frameCount > 1 ? `(= ${spFrameVar} ${act.frame})` : undefined);
            for (const st of act.statements || []) {
              const scopedSt: Avm1LiftedStatement = {
                ...st,
                targetPrefix: st.targetPrefix === '__root__' ? '__root__' : (st.targetPrefix ? st.targetPrefix : spPrefix),
              };
              if (act.frame === 1 && st.kind === 'stop' && !st.when && scopedSt.targetPrefix === spPrefix) continue;
              const targetLabels = scopedSt.targetPrefix === '__root__' ? mainLabelMap : spLabelMap;
              emitStatementToRules(scopedSt, targetLabels, spFrameGuard, dynamicRules, sprite.frameCount > 1);
            }
            for (const st of act.enterFrameStatements || []) {
              const scopedSt: Avm1LiftedStatement = {
                ...st,
                targetPrefix: st.targetPrefix === '__root__' ? '__root__' : (st.targetPrefix ? st.targetPrefix : spPrefix),
              };
              const targetLabels = scopedSt.targetPrefix === '__root__' ? mainLabelMap : spLabelMap;
              emitStatementToRules(scopedSt, targetLabels, parentActiveWhen, dynamicRules, false);
            }
            emitEventHandlersToGestures(act.eventHandlers, mainLabelMap);
          }
        }

        const childParts: string[] = [];
        const sortedSpTracks = Array.from(spTracks.values()).sort((a, b) => a.depth - b.depth || a.firstFrame - b.firstFrame);
        const activeSpMasks: Array<{ clipDepth: number; maskId: string; frames: Set<number> }> = [];
        const singleFrameChildren = new Map<number, string>();
        let spriteEligibleForClipTimeline = sprite.frameCount >= 2;

        for (const tr of sortedSpTracks) {
          const { depth: d, characterId: cid, frameMap } = tr;
          const firstSnapEntry = Array.from(frameMap.values())[0];
          const swapsAtDepth = (spDepthCharSets.get(d)?.size || 1) > 1;
          const childDomId = swapsAtDepth ? `${instanceDomPrefix}-d${d}-c${cid}` : `${instanceDomPrefix}-d${d}`;
          const nestedName = firstSnapEntry.name ? sanitizeAstIdent(firstSnapEntry.name) : undefined;
          const childInner = renderCharacterSvg(cid, childDomId, nestedName, parentActiveWhen, depth + 1, nextAncestors);

          // Flash PlaceObject2/3 clipDepth > 0 defines an invisible clipping mask for depths (d+1..clipDepth]
          const spClipDepth = Array.from(frameMap.values()).find((fe) => fe.clipDepth && fe.clipDepth > d)?.clipDepth;
          if (spClipDepth && spClipDepth > d) {
            spriteEligibleForClipTimeline = false;
            const maskId = `swf-mask-${sanitizeAstIdent(childDomId)}`;
            const geom = extractSvgClipPrimitives(childInner, firstSnapEntry.matrix);
            if (geom) {
              maskClipDefs.push(`    <clipPath id="${maskId}">\n      ${geom}\n    </clipPath>`);
              activeSpMasks.push({ clipDepth: spClipDepth, maskId, frames: new Set(frameMap.keys()) });
            }
            continue;
          }

          // Only apply a mask if the child track's active frames are covered by that mask;
          // wrap in an UN-TRANSFORMED outer <g clip-path="..."> so the clipPath stays in parent coordinates!
          const matchingSpMask = activeSpMasks.find((m) => {
            if (d > m.clipDepth) return false;
            for (const f of frameMap.keys()) {
              if (!m.frames.has(f)) return false;
            }
            return true;
          });
          const initMat = firstSnapEntry.matrix ? ` transform="${formatMatrixAttr(firstSnapEntry.matrix)}"` : '';
          const initAlpha = firstSnapEntry.cxform ? ` opacity="${formatNum(firstSnapEntry.cxform.alpha)}"` : '';
          const visibleOn1 = frameMap.has(1);
          const initDisp = !visibleOn1 ? ' display="none"' : '';
          const childGroup = `<g id="${childDomId}" data-sprite-depth="${d}"${initMat}${initAlpha}${initDisp}>${childInner}</g>`;
          childParts.push(matchingSpMask ? `<g clip-path="url(#${matchingSpMask.maskId})">${childGroup}</g>` : childGroup);

          if (sprite.frameCount > 1) {
            const matClauses: string[] = [];
            const alphaClauses: string[] = [];
            const dispClauses: string[] = [];
            let matChanges = false;
            let alphaChanges = false;
            let dispChanges = false;
            let prevMat: string | null = null;
            let prevAlpha: string | null = null;

            for (let f = 1; f <= sprite.frameCount; f++) {
              const fe = frameMap.get(f);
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

            if (frameMap.size === 1 && !matChanges && !alphaChanges) {
              const onlyFrame = Array.from(frameMap.keys())[0];
              if (!singleFrameChildren.has(onlyFrame)) {
                singleFrameChildren.set(onlyFrame, `#${childDomId}`);
              } else {
                spriteEligibleForClipTimeline = false;
              }
            } else {
              spriteEligibleForClipTimeline = false;
            }

            if (matChanges) {
              dynamicBindings.push(`    (:target "#${childDomId}" :attr "transform" :expr "(case ${spFrameVar} ${matClauses.join(' ')} (else '${prevMat || 'matrix(1 0 0 1 0 0)'}'))")`);
            }
            if (alphaChanges) {
              dynamicBindings.push(`    (:target "#${childDomId}" :attr "opacity" :expr "(case ${spFrameVar} ${alphaClauses.join(' ')} (else 1))")`);
            }
            if (dispChanges) {
              dynamicBindings.push(`    (:target "#${childDomId}" :attr "display" :expr "(case ${spFrameVar} ${dispClauses.join(' ')} (else 'none'))")`);
            }
          }
        }

        if (spriteEligibleForClipTimeline && singleFrameChildren.size === sprite.frameCount) {
          const orderedFrames: string[] = [];
          let allFramesPresent = true;
          for (let f = 1; f <= sprite.frameCount; f++) {
            const sel = singleFrameChildren.get(f);
            if (!sel) { allFramesPresent = false; break; }
            orderedFrames.push(sel);
          }
          if (allFramesPresent) {
            const stopsOnLastFrame = sprite.actions.some((a) => a.frame === sprite.frameCount && a.stops);
            emittedSpriteTimelines.push({
              id: `sprite_${spPrefix}`,
              target: `#${instanceDomPrefix}`,
              frames: orderedFrames,
              fps: nativeFps,
              loop: !stopsOnLastFrame,
              autoplay: !stopsOnFrame1,
              frameVar: `${spPrefix}_clip_frame`,
            });
          }
        }
        return childParts.join('\n      ');
      }

      const btn = buttons.get(charId);
      if (btn) {
        usedCharIds.add(charId);
        const bc = (charRenderCount.get(charId) || 0) + 1;
        charRenderCount.set(charId, bc);
        const btnDomId = bc === 1 ? `swf-btn-${btn.buttonId}` : `${instanceDomPrefix}-btn-${btn.buttonId}`;
        // Partition Flash button state records: Up (0x01), Over (0x02), Down (0x04), HitTest-only (0x08)
        const upRecords = btn.records.filter((r) => (r.states & 0x01) !== 0);
        const overOnlyRecords = btn.records.filter((r) => (r.states & 0x02) !== 0 && (r.states & 0x01) === 0);
        const downOnlyRecords = btn.records.filter((r) => (r.states & 0x04) !== 0 && (r.states & 0x01) === 0 && (r.states & 0x02) === 0);
        const hitOnlyRecords = btn.records.filter((r) => (r.states & 0x08) !== 0 && (r.states & 0x07) === 0);
        const hasInteractiveVisualStates = upRecords.length > 0 && (overOnlyRecords.length > 0 || downOnlyRecords.length > 0);
        const displayRecords = upRecords.length > 0 ? upRecords : btn.records.filter((r) => (r.states & 0x07) !== 0);

        const btnAncestors = new Set(ancestors);
        btnAncestors.add(charId);
        const registerButtonSvgFilter = (filters?: SwfSurfaceFilter[]): string => {
          if (!filters || filters.length === 0) return '';
          const key = JSON.stringify(filters);
          const existing = buttonFilterIdByKey.get(key);
          if (existing) return ` filter="url(#${existing})"`;
          const primitives: string[] = [];
          for (const f of filters) {
            if (f.t === 'bl') {
              const rx = Number(((f.bx ?? 4) / 2.2).toFixed(2));
              const ry = Number(((f.by ?? 4) / 2.2).toFixed(2));
              primitives.push(`<feGaussianBlur stdDeviation="${rx} ${ry}" />`);
            } else if (f.t === 'ds') {
              const rad = ((f.ang ?? 45) * Math.PI) / 180;
              const dist = f.d ?? 4;
              const dx = Number((Math.cos(rad) * dist).toFixed(2));
              const dy = Number((Math.sin(rad) * dist).toFixed(2));
              const std = Number((((f.bx ?? 4) + (f.by ?? 4)) / 4.4).toFixed(2));
              const col = escapeXmlText(f.c || '#000000');
              primitives.push(`<feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${std}" flood-color="${col}" flood-opacity="0.75" />`);
            } else if (f.t === 'gl') {
              const std = Number((((f.bx ?? 6) + (f.by ?? 6)) / 4.4).toFixed(2));
              const col = escapeXmlText(f.c || '#38bdf8');
              primitives.push(`<feDropShadow dx="0" dy="0" stdDeviation="${std}" flood-color="${col}" flood-opacity="0.9" />`);
            } else if (f.t === 'cm' && Array.isArray(f.m) && f.m.length === 20) {
              const vals = f.m.map((v) => Number(v.toFixed(3))).join(' ');
              primitives.push(`<feColorMatrix type="matrix" values="${vals}" />`);
            }
          }
          if (primitives.length === 0) return '';
          const fltId = `swf-btn-flt-${buttonFilterDefs.length + 1}`;
          buttonFilterIdByKey.set(key, fltId);
          buttonFilterDefs.push(`    <filter id="${fltId}" x="-35%" y="-35%" width="170%" height="170%">${primitives.join('')}</filter>`);
          return ` filter="url(#${fltId})"`;
        };
        const formatButtonBlendAttr = (blendMode?: number): string => {
          const map: Record<number, string> = {
            3: 'multiply',
            4: 'screen',
            5: 'lighten',
            6: 'darken',
            7: 'difference',
            8: 'plus-lighter',
            13: 'overlay',
            14: 'hard-light',
          };
          const css = blendMode ? map[blendMode] : '';
          return css ? ` style="mix-blend-mode:${css}"` : '';
        };
        const renderBtnStateList = (recs: SwfButtonRecord[], tag: string) =>
          recs
            .slice()
            .sort((a, b) => a.depth - b.depth)
            .map((rec) => {
              const inner = renderCharacterSvg(rec.characterId, `${btnDomId}-${tag}-d${rec.depth}`, undefined, undefined, depth + 1, btnAncestors);
              const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : '';
              const opAttr = rec.cxform ? ` opacity="${formatNum(rec.cxform.alpha)}"` : '';
              const fltAttr = registerButtonSvgFilter(rec.filters);
              const blendAttr = formatButtonBlendAttr(rec.blendMode);
              return `<g id="${btnDomId}-${tag}-${rec.depth}"${matAttr}${opAttr}${fltAttr}${blendAttr}>${inner}</g>`;
            });

        const childGroups: string[] = [];
        const btnStateVarPfx = sanitizeAstIdent(btnDomId);
        const singleSkillAction = tryBuildSingleStateButtonAction(btn.actions, mainLabelMap);
        const useStateButtonSkill = hasInteractiveVisualStates || singleSkillAction !== null;

        if (hasInteractiveVisualStates) {
          const overRecords = btn.records.filter((r) => (r.states & 0x02) !== 0);
          const downRecords = btn.records.filter((r) => (r.states & 0x04) !== 0);
          childGroups.push(`<g id="${btnDomId}-up">${renderBtnStateList(upRecords, 'up').join('')}</g>`);
          if (overRecords.length > 0) {
            childGroups.push(`<g id="${btnDomId}-over" display="none">${renderBtnStateList(overRecords, 'over').join('')}</g>`);
          }
          if (downRecords.length > 0) {
            childGroups.push(`<g id="${btnDomId}-down" display="none">${renderBtnStateList(downRecords, 'down').join('')}</g>`);
          }
        } else {
          for (const rec of displayRecords.sort((a, b) => a.depth - b.depth)) {
            const inner = renderCharacterSvg(rec.characterId, `${btnDomId}-d${rec.depth}`, undefined, undefined, depth + 1, btnAncestors);
            const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : '';
            const opAttr = rec.cxform ? ` opacity="${formatNum(rec.cxform.alpha)}"` : '';
            const fltAttr = registerButtonSvgFilter(rec.filters);
            const blendAttr = formatButtonBlendAttr(rec.blendMode);
            childGroups.push(`<g id="${btnDomId}-s${rec.depth}"${matAttr}${opAttr}${fltAttr}${blendAttr}>${inner}</g>`);
          }
        }
        // Render invisible HitTest-only regions inside #<btn>-hit with pointer-events="all" so transparent Flash buttons remain clickable
        if (hitOnlyRecords.length > 0) {
          const hitChildren = hitOnlyRecords
            .slice()
            .sort((a, b) => a.depth - b.depth)
            .map((rec) => {
              const inner = renderCharacterSvg(rec.characterId, `${btnDomId}-hit-d${rec.depth}`, undefined, undefined, depth + 1, btnAncestors);
              const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : '';
              return `<g id="${btnDomId}-hit-${rec.depth}" opacity="0" pointer-events="all"${matAttr}>${inner}</g>`;
            })
            .join('');
          childGroups.push(`<g id="${btnDomId}-hit" opacity="0" pointer-events="all">${hitChildren}</g>`);
        }
        if (childGroups.length === 0 && btn.records.length > 0) {
          const rec = btn.records[0];
          const inner = renderCharacterSvg(rec.characterId, `${btnDomId}-d${rec.depth}`, undefined, undefined, depth + 1, btnAncestors);
          const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : '';
          childGroups.push(`<g id="${btnDomId}-s${rec.depth}" pointer-events="all"${matAttr}>${inner}</g>`);
        }
        const btnChildren = childGroups.join('\n        ');

        if (useStateButtonSkill) {
          liftedStateButtonsCount++;
          const actionFragment = singleSkillAction ? ` ${singleSkillAction}` : '';
          emittedButtonSkills.push(
            `  (:use-skill "state-button" :btn "${btnStateVarPfx}" :target "#${btnDomId}" :up-target "#${btnDomId}-up" :over-target "#${btnDomId}-over" :down-target "#${btnDomId}-down" :hit-target "#${btnDomId}-hit" :label "SWF Button ${btn.buttonId}" :hover-tone ""${actionFragment})`
          );
        }

        // Compile remaining complex DefineButton / DefineButton2 actions (multi-step, :if, :val-expr, or key triggers)
        for (const ba of btn.actions) {
          registerUsedKeys(ba.actionRecord.usedKeys);
        }
        if (singleSkillAction === null) {
          const hitTargetAttr = hitOnlyRecords.length > 0 ? ` :hit-target "#${btnDomId}-hit"` : '';
          for (const ba of btn.actions) {
            const steps: string[] = [];
            for (const st of ba.actionRecord.statements || []) {
              steps.push(...emitStatementToGestureSteps(st, mainLabelMap));
            }
            if (steps.length > 0) {
              const bodySteps = steps.length === 1 ? steps[0] : `(:seq ${steps.join(' ')})`;
              if (ba.keyCode > 0) {
                const keySpec = mapSwfButtonKeyCode(ba.keyCode);
                complexButtonGestures.push({ buttonId: btn.buttonId, line: `    (:on-key :code "${keySpec.domCode}" ${bodySteps})` });
              }
              if (ba.isClick) {
                complexButtonGestures.push({ buttonId: btn.buttonId, line: `    (:on-click :target "#${btnDomId}"${hitTargetAttr} ${bodySteps})` });
              }
            }
          }
        }

        return `<g id="${btnDomId}" role="button" tabindex="0" aria-label="SWF Button ${btn.buttonId}" pointer-events="all" style="cursor:pointer">\n        ${btnChildren}\n      </g>`;
      }

      return '';
    };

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
    for (const ab of actionBlocks) {
      registerUsedKeys(ab.usedKeys);
    }
    sprites.forEach((sp) => {
      for (const ab of sp.actions) registerUsedKeys(ab.usedKeys);
      for (const snap of sp.frames) {
        snap.entries.forEach((e) => {
          if (e.clipActions) {
            for (const ca of e.clipActions) registerUsedKeys(ca.actionRecord?.usedKeys);
          }
        });
      }
    });
    for (const snap of timelineFrames) {
      snap.entries.forEach((e) => {
        if (e.clipActions) {
          for (const ca of e.clipActions) registerUsedKeys(ca.actionRecord?.usedKeys);
        }
      });
    }
    buttons.forEach((btn) => {
      for (const ba of btn.actions) {
        registerUsedKeys(ba.actionRecord?.usedKeys);
        if (ba.keyCode && ba.keyCode > 0) {
          const btnKeyToFlash: Record<number, number> = {
            1: 37, 2: 39, 3: 36, 4: 35, 5: 45, 6: 46,
            8: 8, 13: 13, 14: 38, 15: 40, 16: 33, 17: 34, 18: 9, 19: 27,
          };
          let fk = btnKeyToFlash[ba.keyCode] || ba.keyCode;
          // DefineButton2 keyCode >= 32 encodes ASCII; map lowercase 'a'-'z' (97-122) to Flash keyCode 'A'-'Z' (65-90)
          if (!btnKeyToFlash[ba.keyCode] && fk >= 97 && fk <= 122) {
            fk -= 32;
          }
          const spec = mapFlashKeyCode(fk);
          if (spec) registerUsedKeys([spec]);
        }
      }
    });
    // Scan Tag 59 DoInitAction (AS2 class bodies) ONLY for active characters (placed on main/nested timelines
    // or exported as non-framework user classes) and skip stock Flash IDE UI framework classes (mx.*, FUIComponent*).
    let initActionHasKeyPolling = false;
    let initActionOpaqueKeyWrapper = false;
    if (initActions.length > 0) {
      const isFrameworkExportName = (name: string): boolean =>
        /^(?:__Packages\.)?(?:mx\.(?:managers|controls|core|skins|styles|events|effects|containers)\.|fl\.(?:controls|core|managers|containers)\.|FUIComponent|FStyleFormat|FScrollBar|FSelectableList|FTree|FListBox|FComboBox|FPushButton|FCheckBox|FRadioButton)/i.test(
          name.trim()
        );
      const activeInitCharIds = new Set<number>();
      const pendingSprites: number[] = [];
      const markCharActive = (cid: number) => {
        if (!Number.isFinite(cid) || cid <= 0 || activeInitCharIds.has(cid)) return;
        activeInitCharIds.add(cid);
        if (sprites.has(cid)) pendingSprites.push(cid);
      };
      for (const snap of timelineFrames) {
        snap.entries.forEach((e) => markCharActive(e.characterId));
      }
      for (const [expName, cid] of Object.entries(exportsMap)) {
        if (!isFrameworkExportName(expName)) markCharActive(cid);
      }
      for (const [cidStr, symName] of Object.entries(symbolClassMap)) {
        if (!isFrameworkExportName(symName)) markCharActive(Number(cidStr));
      }
      while (pendingSprites.length > 0) {
        const sid = pendingSprites.pop()!;
        const sp = sprites.get(sid);
        if (!sp) continue;
        for (const sf of sp.frames) {
          sf.entries.forEach((e) => markCharActive(e.characterId));
        }
      }
      const decodeB64 = (b64: string): Uint8Array => {
        if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'));
        const bin = atob(b64);
        const out = new Uint8Array(bin.length);
        for (let bi = 0; bi < bin.length; bi++) out[bi] = bin.charCodeAt(bi);
        return out;
      };
      for (const ia of initActions) {
        if (ia.b64 && activeInitCharIds.has(ia.c)) {
          try {
            const initKeyInfo = inspectAvm1BytecodeKeyUsage(decodeB64(ia.b64), { skipFrameworkClasses: true });
            if (initKeyInfo.hasKeyPolling) initActionHasKeyPolling = true;
            if (initKeyInfo.hasOpaqueKeyWrapper) initActionOpaqueKeyWrapper = true;
            registerUsedKeys(initKeyInfo.keys);
          } catch {}
        }
      }
    }
    const gameplayStaticKeyCount = allUsedKeys.size;

    // Educational quizzes & math input boxes (editable DefineEditText): auto-register Enter, Backspace & Tab
    // into declarative (:key-bindings ...) so keyboard quiz entry works seamlessly across host player bindings.
    let hasEditableText = false;
    editTexts.forEach((et) => {
      if (et.editable) hasEditableText = true;
    });
    if (hasEditableText) {
      for (const fk of [13, 8, 9]) {
        const spec = mapFlashKeyCode(fk);
        if (spec) registerUsedKeys([spec]);
      }
    }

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
          useInstances: svgUseInstanceCount,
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

    // Merge variables from legacy actionBlocks + reactiveVars + liftedScriptVars + as3InitialVars.
    // Flash AVM1 semantics: SWF <= 6 is case-insensitive (fold aliases to one canonical symbol);
    // SWF >= 7 is strictly case-sensitive (preserve verbatim distinct symbols like Score vs score, quttting, _score).
    const varMap = new Map<string, { val: any; min?: number; max?: number }>();
    const lowerToCanonical = new Map<string, string>();
    const isCaseInsensitiveSwf = version <= 6;
    const isSafeAstVarName = (name: string): boolean =>
      Boolean(name) && name !== '__proto__' && name !== 'constructor' && name !== 'prototype';
    const setVarSafe = (name: string, meta: { val: any; min?: number; max?: number }, overwrite: boolean) => {
      if (!isSafeAstVarName(name)) return;
      if (isCaseInsensitiveSwf) {
        const lower = name.toLowerCase();
        const existingKey = lowerToCanonical.get(lower);
        if (existingKey !== undefined) {
          if (overwrite) varMap.set(existingKey, meta);
          return;
        }
        lowerToCanonical.set(lower, name);
        varMap.set(name, meta);
      } else {
        if (overwrite || !varMap.has(name)) varMap.set(name, meta);
      }
    };
    reactiveVars.forEach((meta, name) => setVarSafe(name, meta, true));
    actionBlocks.forEach((ab) => {
      (ab.setVariables || []).forEach((v) => {
        setVarSafe(v.name, { val: v.value }, false);
      });
    });
    for (const av of intentLiftOut.as3InitialVars) {
      setVarSafe(av.name, { val: av.initialVal }, false);
    }
    for (const vName of intentLiftOut.liftedScriptVars) {
      const defaultVal = vName === 'swf_frame' ? entryFrame : vName === 'swf_timer_active' ? 1 : 0;
      setVarSafe(vName, { val: defaultVal }, false);
    }

    // When (:use-skill "frame-timeline" ...) owns the main timeline, omit duplicated raw timeline vars
    if (intentLiftOut.useFrameTimelineSkill) {
      varMap.delete('swf_frame');
      varMap.delete('swf_playing');
      varMap.delete('swf_anim_acc');
      varMap.delete('swf_tick');
    }

    // When (:use-skill "arrow-mover" / "wasd-mover") owns the moved actor, omit duplicated actor/key vars
    if (liftedActor) {
      for (const suffix of ['_x', '_y', '_rotation', '_scale', '_alpha', '_visible']) {
        varMap.delete(`${liftedActor}${suffix}`);
      }
      for (const k of ['key_left', 'key_right', 'key_up', 'key_down', 'key_w', 'key_a', 'key_s', 'key_d']) {
        varMap.delete(k);
      }
    }
    if (liftedAimActor) {
      varMap.delete(`${liftedAimActor}_rotation`);
      varMap.delete('swf_xmouse');
      varMap.delete('swf_ymouse');
    }

    let varsAst = '';
    if (varMap.size > 0) {
      const varLines: string[] = [];
      varMap.forEach((meta, name) => {
        const val = meta.val;
        const isNum = typeof val === 'number';
        let boundsStr = '';
        if (isNum && meta.min !== undefined && meta.max !== undefined) {
          const lo = Math.min(meta.min, val);
          const hi = Math.max(meta.max, val);
          boundsStr = ` :min ${lo} :max ${hi}`;
        }
        varLines.push(`    (:var :name "${escapeAstStr(name)}" :val ${isNum ? val : `"${escapeAstStr(val)}"`}${boundsStr})`);
      });
      varsAst = `\n  (:vars (\n${varLines.join('\n')}\n  ))\n`;
    }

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

    let stateMachinesAst = '';
    let smMeta: any = undefined;

    const stateList: { name: string; title: string; frame: number }[] = [];
    if (!isInteractiveVmApp) {
      if (labels.length >= 2) {
        labels.forEach((l) => {
          stateList.push({
            name: l.name.toLowerCase().replace(/[^a-z0-9_-]/g, '_'),
            title: l.name,
            frame: l.frame,
          });
        });
      } else if (actionBlocks.some((a) => a.stops || (a.gotoLabels && a.gotoLabels.length > 0) || (a.gotoFrames && a.gotoFrames.length > 0))) {
        stateList.push({ name: 'intro', title: 'Intro Phase', frame: 1 });
        actionBlocks.forEach((ab) => {
          if (ab.stops || (ab.gotoLabels && ab.gotoLabels.length > 0)) {
            stateList.push({ name: `stage_${ab.frame}`, title: `Stage at Frame ${ab.frame}`, frame: ab.frame });
          }
        });
        stateList.push({ name: 'conclusion', title: 'Conclusion Phase', frame: frameCount || currentFrame });
      }
    }

    if (stateList.length >= 2 && actionBlocks.length > 0) {
      const initialState = stateList[0].name;
      const statesAst = stateList
        .map((st) =>
          usedPlaceholderCard
            ? `        (:state :name "${st.name}" (:attr :target "#swf-title" :attr "textContent" :val "${escapeAstStr(st.title)}"))`
            : `        (:state :name "${st.name}")`
        )
        .join('\n');

      const transitionsAstLines: string[] = [];
      for (let i = 0; i < stateList.length - 1; i++) {
        const fromSt = stateList[i];
        const toSt = stateList[i + 1];
        let trigger = 'true';
        for (const ab of actionBlocks) {
          if (ab.frame !== fromSt.frame) continue;
          // Only lift a guard that actually targets this destination frame/label (never grab arbitrary unrelated branches[0])
          const matchingGoto = (ab.statements || []).find(
            (st) =>
              st.when &&
              ((st.kind === 'gotoLabel' && st.label && st.label.toLowerCase() === toSt.title.toLowerCase()) ||
                (st.kind === 'gotoFrame' && st.frame === toSt.frame))
          );
          if (matchingGoto?.when) {
            trigger = matchingGoto.when;
            break;
          }
        }
        transitionsAstLines.push(`        (:transition :from "${fromSt.name}" :to "${toSt.name}" :trigger "${escapeAstStr(trigger)}" :duration 0.4 :dwell 0.25)`);
      }
      transitionsAstLines.push(`        (:transition :from "${stateList[stateList.length - 1].name}" :to "${stateList[0].name}" :trigger "true" :duration 0.4 :dwell 0.25)`);

      stateMachinesAst = `\n  (:state-machines (\n    (:state-machine :id "swf-state-machine" :initial "${initialState}" :dwell 0.25\n      (:states (\n${statesAst}\n      ))\n      (:transitions (\n${transitionsAstLines.join('\n')}\n      ))\n    )\n  ))\n`;

      smMeta = [{
        id: 'swf-state-machine',
        initial: initialState,
        states: stateList.map((s) => s.name),
        transitionsCount: transitionsAstLines.length,
      }];
    }

    const keyframesAst = labels.length > 0
      ? labels.map((l) => {
          const t = Math.min(1.0, Number(((l.frame - 1) / Math.max(1, totalFrames)).toFixed(2)));
          return `    (:t ${t} :title "${l.name}" :rule "Keyframe step at frame ${l.frame}")`;
        }).join('\n')
      : `    (:t 0.0 :title "Intro" :rule "SWF Timeline Inception")
    (:t 0.5 :title "Midpoint" :rule "Active Simulation Phase")
    (:t 1.0 :title "Conclusion" :rule "Loop Reset")`;

    const controlsAst = `\n  (:controls (:param-hud :off) (:arrow-step :off) (:num-jump :off) (:space-play :off) (:scrub :off))\n`;

    // Compact AVM1 Micro-VM Program Payload (Option 2: lazy-loaded pure-SVG AVM1 runtime)
    // Omitted completely when Static SWF Intent Lifter achieves 100% pure native .ast / .astb lifting!
    let swfVmAst = '';
    let vmCompressed = false;
    const hasAvm1Content =
      !intentLiftOut.omitSwfVm &&
      (isDynamicSwf ||
        hasAvm1Bytecode ||
        isActionScript3 ||
        abcBlocks.length > 0 ||
        rawShapes.size > 0 ||
        sprites.size > 0 ||
        buttons.size > 0 ||
        editTexts.size > 0 ||
        sounds.size > 0 ||
        startSounds.length > 0 ||
        Object.keys(exportsMap).length > 0 ||
        timelineFrames.length > 1);

    if (hasAvm1Content) {
      const compactMat = (m?: SwfMatrix | null): number[] | undefined => {
        if (!m) return undefined;
        const arr = [
          Number(formatNum(m.scaleX)),
          Number(formatNum(m.rotateSkew0)),
          Number(formatNum(m.rotateSkew1)),
          Number(formatNum(m.scaleY)),
          Number(formatNum(m.transX)),
          Number(formatNum(m.transY)),
        ];
        if (arr[0] === 1 && arr[1] === 0 && arr[2] === 0 && arr[3] === 1 && arr[4] === 0 && arr[5] === 0) {
          return undefined;
        }
        return arr;
      };

      // Deduplicated AVM1 bytecode pool (eliminates repeating multi-KB ActionScript blocks across frames/clips)
      const vmBytecodePool: string[] = [];
      const vmBytecodeIndex = new Map<string, number>();
      const internBytecode = (b64: string): number => {
        const hit = vmBytecodeIndex.get(b64);
        if (hit !== undefined) return hit;
        const idx = vmBytecodePool.length;
        vmBytecodePool.push(b64);
        vmBytecodeIndex.set(b64, idx);
        return idx;
      };

      // Deduplicated ClipActions table (prevents duplicating clipActions on every frame a clip remains on stage)
      const vmClipActionTable: any[][] = [];
      const vmClipActionIndex = new Map<string, number>();
      const internClipActions = (clipActions: SwfClipAction[]): number | undefined => {
        const cas: any[] = [];
        for (let i = 0; i < clipActions.length; i++) {
          const ca = clipActions[i];
          if (ca.actionRecord && ca.actionRecord.rawBytecodeB64) {
            const o: any = { f: ca.eventFlags || 0, bi: internBytecode(ca.actionRecord.rawBytecodeB64) };
            if (ca.keyCode !== undefined) o.k = ca.keyCode;
            cas.push(o);
          }
        }
        if (cas.length === 0) return undefined;
        const key = JSON.stringify(cas);
        const hit = vmClipActionIndex.get(key);
        if (hit !== undefined) return hit;
        const idx = vmClipActionTable.length;
        vmClipActionTable.push(cas);
        vmClipActionIndex.set(key, idx);
        return idx;
      };

      const serializeFrameList = (frameSnaps: SwfFrameSnapshot[], count: number) => {
        const snapByFrame = new Map<number, SwfFrameSnapshot>();
        let maxSnapFrame = 1;
        for (let si = 0; si < frameSnaps.length; si++) {
          const s = frameSnaps[si];
          snapByFrame.set(s.frame, s);
          if (s.frame > maxSnapFrame) maxSnapFrame = s.frame;
        }
        const fallbackSnap = frameSnaps[frameSnaps.length - 1];
        const limit = Math.min(Math.max(1, count), Math.max(1, maxSnapFrame), 2400);
        const out: any[] = [];
        let prevJson = '';
        let prevEntriesMap: Map<number, SwfDisplayEntry> | null = null;
        for (let f = 1; f <= limit; f++) {
          const snap = snapByFrame.get(f) || fallbackSnap;
          if (!snap) {
            if (f > 1 && prevJson === '[]') {
              out.push('=');
            } else {
              prevJson = '[]';
              prevEntriesMap = null;
              out.push([]);
            }
            continue;
          }
          if (f > 1 && prevEntriesMap !== null && snap.entries === prevEntriesMap) {
            // Instant O(1) hold-frame dedup (same Map reference -> zero serialization cost!)
            out.push('=');
            continue;
          }
          const entries: any[] = [];
          const sortedDepths = Array.from(snap.entries.keys()).sort((a, b) => a - b);
          for (const d of sortedDepths) {
            const e = snap.entries.get(d)!;
            const item: any = { d, c: e.characterId };
            const cm = compactMat(e.matrix);
            if (cm) item.m = cm;
            if (e.cxform) {
              if (Math.abs(e.cxform.alpha - 1) > 0.001) {
                item.a = Number(formatNum(e.cxform.alpha));
              }
              const hasRgbTransform =
                e.cxform.rMult !== 256 ||
                e.cxform.gMult !== 256 ||
                e.cxform.bMult !== 256 ||
                e.cxform.rAdd !== 0 ||
                e.cxform.gAdd !== 0 ||
                e.cxform.bAdd !== 0;
              if (hasRgbTransform) {
                item.cx = [
                  e.cxform.rMult,
                  e.cxform.gMult,
                  e.cxform.bMult,
                  e.cxform.aMult,
                  e.cxform.rAdd,
                  e.cxform.gAdd,
                  e.cxform.bAdd,
                  e.cxform.aAdd,
                ];
              }
            }
            if (e.filters && e.filters.length > 0) item.fl = e.filters;
            if (e.blendMode && e.blendMode > 1) item.bm = e.blendMode;
            if (e.visible === false) item.vis = 0;
            if (e.name) item.n = e.name;
            if (e.clipDepth && e.clipDepth > d) item.cd = e.clipDepth;
            if (e.ratio !== undefined && e.ratio > 0) item.r = e.ratio;
            if (e.placementGen && e.placementGen > 0) item.g = e.placementGen;
            if (e.clipActions && e.clipActions.length > 0) {
              const ci = internClipActions(e.clipActions);
              if (ci !== undefined) item.ci = ci;
            }
            entries.push(item);
          }
          prevEntriesMap = snap.entries;
          const frameJson = JSON.stringify(entries);
          if (f > 1 && frameJson === prevJson) {
            // Identical hold frame marker -> decoded to direct shared array reference in AVM1MovieClip
            out.push('=');
          } else {
            prevJson = frameJson;
            out.push(entries);
          }
        }
        return out;
      };

      const vmShapes: Record<number, { p?: SwfShapePrimitive[]; tx?: any; svg?: string; bb: number[] }> = {};
      const usedFontGlyphs = new Map<number, Set<number>>();
      for (const s of shapes) {
        if (!editTexts.has(s.charId)) {
          const bb = [
            Number(formatNum(s.bbox.x)),
            Number(formatNum(s.bbox.y)),
            Number(formatNum(s.bbox.w)),
            Number(formatNum(s.bbox.h)),
          ];
          if (s.staticText && s.staticText.r && s.staticText.r.length > 0) {
            vmShapes[s.charId] = { tx: s.staticText, bb };
            for (const run of s.staticText.r) {
              const fontId = run[0];
              const pairs = run[5];
              let glyphSet = usedFontGlyphs.get(fontId);
              if (!glyphSet) {
                glyphSet = new Set<number>();
                usedFontGlyphs.set(fontId, glyphSet);
              }
              for (let pi = 0; pi + 1 < pairs.length; pi += 2) {
                const gIdx = pairs[pi];
                if (gIdx >= 0) glyphSet.add(gIdx);
              }
            }
          } else if (s.primitives) {
            vmShapes[s.charId] = { p: s.primitives, bb };
          } else {
            vmShapes[s.charId] = { svg: s.svg, bb };
          }
        }
      }
      const vmFontGlyphs: Record<number, Record<number, string>> = {};
      const fmtGlyphCoord = (v: number): string => String(Math.round(v * 10) / 10);
      usedFontGlyphs.forEach((glyphIndices, fontId) => {
        const fontDef = vectorFonts.get(fontId);
        if (!fontDef) return;
        const gMap: Record<number, string> = {};
        glyphIndices.forEach((gIdx) => {
          const cmds = fontDef.glyphs[gIdx];
          if (!cmds || cmds.length === 0) return;
          let d = '';
          for (let ci = 0; ci < cmds.length; ci++) {
            const cmd = cmds[ci];
            if (cmd[0] === 'M' || cmd[0] === 'L') {
              d += (d ? ' ' : '') + `${cmd[0]} ${fmtGlyphCoord(cmd[1])} ${fmtGlyphCoord(cmd[2])}`;
            } else if (cmd[0] === 'Q') {
              d += (d ? ' ' : '') + `Q ${fmtGlyphCoord(cmd[1])} ${fmtGlyphCoord(cmd[2])} ${fmtGlyphCoord(cmd[3])} ${fmtGlyphCoord(cmd[4])}`;
            }
          }
          if (d) gMap[gIdx] = d;
        });
        if (Object.keys(gMap).length > 0) {
          vmFontGlyphs[fontId] = gMap;
        }
      });
      const vmMorphs: Record<number, any> = {};
      for (const m of morphShapes) {
        vmMorphs[m.shapeId] = {
          s: m.startD,
          e: m.endD,
          sf: m.startFill,
          ef: m.endFill,
          st: m.stroke,
          sw: m.strokeWidth,
          bb: [
            Number(formatNum(m.bbox.x)),
            Number(formatNum(m.bbox.y)),
            Number(formatNum(m.bbox.w)),
            Number(formatNum(m.bbox.h)),
          ],
        };
      }
      const vmEditTexts: Record<number, any> = {};
      editTexts.forEach((et, cid) => {
        const o: any = {
          x: et.x,
          y: et.y,
          w: et.w,
          h: et.h,
          fs: et.fontSize,
          col: et.color,
          al: et.align,
          v: et.varName,
          t: et.text,
          html: et.isHtml ? 1 : 0,
        };
        if (et.editable) o.ed = 1;
        if (et.password) o.pw = 1;
        if (et.multiline) o.ml = 1;
        if (et.border) o.bd = 1;
        if (et.maxLength) o.mx = et.maxLength;
        vmEditTexts[cid] = o;
      });
      const vmButtons: Record<number, any> = {};
      buttons.forEach((btn, bid) => {
        const bObj: any = {
          r: btn.records.map((rec) => {
            const o: any = { s: rec.states, c: rec.characterId, d: rec.depth };
            const cm = compactMat(rec.matrix);
            if (cm) o.m = cm;
            if (rec.cxform) {
              if (Math.abs(rec.cxform.alpha - 1) > 0.001) o.a = Number(formatNum(rec.cxform.alpha));
              const hasRgbTransform =
                rec.cxform.rMult !== 256 ||
                rec.cxform.gMult !== 256 ||
                rec.cxform.bMult !== 256 ||
                rec.cxform.rAdd !== 0 ||
                rec.cxform.gAdd !== 0 ||
                rec.cxform.bAdd !== 0;
              if (hasRgbTransform) {
                o.cx = [
                  rec.cxform.rMult,
                  rec.cxform.gMult,
                  rec.cxform.bMult,
                  rec.cxform.aMult,
                  rec.cxform.rAdd,
                  rec.cxform.gAdd,
                  rec.cxform.bAdd,
                  rec.cxform.aAdd,
                ];
              }
            }
            if (rec.filters && rec.filters.length > 0) o.fl = rec.filters;
            if (rec.blendMode && rec.blendMode > 1) o.bm = rec.blendMode;
            return o;
          }),
          a: btn.actions
            .filter((a) => a.actionRecord && a.actionRecord.rawBytecodeB64)
            .map((a) => ({ f: a.conditionFlags, k: a.keyCode || 0, bi: internBytecode(a.actionRecord.rawBytecodeB64!) })),
        };
        if (btn.sounds && Object.keys(btn.sounds).length > 0) {
          bObj.snd = btn.sounds;
        }
        vmButtons[bid] = bObj;
      });
      const vmSprites: Record<number, any> = {};
      sprites.forEach((sp, sid) => {
        const spObj: any = {
          fc: sp.frameCount,
          l: sp.labels,
          fr: serializeFrameList(sp.frames, sp.frameCount),
          ac: sp.actions
            .filter((a) => Boolean(a.rawBytecodeB64))
            .map((a) => ({ f: a.frame, bi: internBytecode(a.rawBytecodeB64!) })),
        };
        if (sp.sounds && sp.sounds.length > 0) spObj.sf = sp.sounds;
        vmSprites[sid] = spObj;
      });

      const vmInitActions = initActions.map((ia) => ({
        c: ia.c,
        bi: internBytecode(ia.b64),
      }));

      const vmMainActions = actionBlocks
        .filter((a) => Boolean(a.rawBytecodeB64))
        .map((a) => ({ f: a.frame, bi: internBytecode(a.rawBytecodeB64!) }));

      const vmProgram: Record<string, any> = {
        v: 2,
        swfVer: version,
        w: width,
        h: height,
        fps: nativeFps,
        bg: backgroundColor,
        fl: effectiveFileLength,
        fc: totalFrames,
        ef: entryFrame,
        ps: strippedPreloaderFrames > 0 ? 1 : 0,
        as3: isActionScript3 ? 1 : 0,
        exp: exportsMap,
        l: labels,
        bc: vmBytecodePool,
        cat: vmClipActionTable,
        sh: vmShapes,
        mo: vmMorphs,
        et: vmEditTexts,
        bt: vmButtons,
        sp: vmSprites,
        ia: vmInitActions,
        fr: serializeFrameList(timelineFrames, totalFrames),
        ac: vmMainActions,
      };
      if (sounds.size > 0) {
        const vmSounds: Record<number, SwfSoundDef> = {};
        sounds.forEach((s, id) => { vmSounds[id] = s; });
        vmProgram.sn = vmSounds;
      }
      if (startSounds.length > 0) vmProgram.sf = startSounds;
      if (bitmaps.size > 0) {
        const vmBitmaps: Record<number, { w?: number; h?: number; u: string; a?: string }> = {};
        bitmaps.forEach((b, id) => {
          const entry: { w?: number; h?: number; u: string; a?: string } = { w: b.w, h: b.h, u: b.uri };
          if (b.alphaUri) entry.a = b.alphaUri;
          vmBitmaps[id] = entry;
        });
        vmProgram.bm = vmBitmaps;
      }
      if (binaryDatas.size > 0) {
        const vmBinaryData: Record<number, string> = {};
        binaryDatas.forEach((b64, id) => { vmBinaryData[id] = b64; });
        vmProgram.bd = vmBinaryData;
      }
      if (fillDefsCollector.gradients.length > 0) vmProgram.gr = fillDefsCollector.gradients;
      if (fillDefsCollector.patterns.length > 0) vmProgram.bp = fillDefsCollector.patterns;
      const skippedTagIdsList = Array.from(skippedTagIdSet).sort((a, b) => a - b);
      vmProgram.dbg = {
        tt: totalTagsParsed,
        ds: cachedShapeDefIds.size,
        sk: skippedTagIdsList,
      };
      if (allUsedKeys.size > 0) {
        vmProgram.kb = Array.from(allUsedKeys.values()).map((spec) => ({
          code: spec.domCode,
          key: domKeyFromDomCode(spec.domCode),
          fk: spec.keyCode,
          v: spec.varName,
        }));
      }
      if (rawShapes.size > 0) {
        const vmRawShapes: Record<number, { v: number; bb: number[]; b64: string }> = {};
        rawShapes.forEach((rs, cid) => {
          if (!editTexts.has(cid)) {
            vmRawShapes[cid] = {
              v: rs.tagVer,
              bb: [
                Number(formatNum(rs.bbox.x)),
                Number(formatNum(rs.bbox.y)),
                Number(formatNum(rs.bbox.w)),
                Number(formatNum(rs.bbox.h)),
              ],
              b64: rs.b64,
            };
          }
        });
        if (Object.keys(vmRawShapes).length > 0) vmProgram.rsh = vmRawShapes;
      }
      if (Object.keys(vmFontGlyphs).length > 0) {
        vmProgram.fg = vmFontGlyphs;
      }
      if (scalingGrids.size > 0) {
        const vmScale9: Record<number, [number, number, number, number]> = {};
        scalingGrids.forEach((grid, cid) => {
          vmScale9[cid] = grid;
        });
        vmProgram.s9 = vmScale9;
      }
      if (documentClass) vmProgram.dc = documentClass;
      if (Object.keys(symbolClassMap).length > 0) vmProgram.sym = symbolClassMap;
      if (abcBlocks.length > 0) vmProgram.abc = abcBlocks;
      if (abcTraits.length > 0) vmProgram.traits = abcTraits;
      const vmJson = JSON.stringify(vmProgram);
      const shouldCompressVm =
        options?.compressVmPayload === true ||
        (options?.compressVmPayload !== false && vmJson.length > 65536);
      let vmPayloadStr = '';
      if (shouldCompressVm) {
        const gzBytes = await compressGzipUtf8(vmJson);
        if (gzBytes && gzBytes.length > 0 && (options?.compressVmPayload === true || gzBytes.length + 3 < vmJson.length)) {
          vmPayloadStr = `gz:${bytesToBase64(gzBytes)}`;
          vmCompressed = true;
        }
      }
      if (!vmPayloadStr) {
        vmPayloadStr = utf8ToBase64(vmJson);
      }
      swfVmAst = `\n  (:swf-vm "${vmPayloadStr}")\n`;
    }

    const escapeTitleStr = (s: string) => s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ').trim();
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
    let interactiveAst = '';
    if (!isScriptedInteractiveSwf) {
      const topicCorpus = `${resolvedTitle} ${sceneId} ${labels.map((l) => l.name).join(' ')}`.toLowerCase();
      const isPhysicsAnimation = /\b(pendulum|harmonic|kinetic|potential|energy|gravity|velocity|force|wave|motion|physics|orbit)\b/.test(topicCorpus);
      if (isPhysicsAnimation) {
        interactiveAst = `
  :interactive (
    (:checkpoints (
      (:id "chk-swf-1" :t 0.50 :type "multiple-choice" :question "Which physical concept is highlighted during the midpoint of ${resolvedTitle}?"
        :options ("Conservation of Energy" "Kinetic Motion" "Vector Quantities" "Gravitational Force") :correct 1
        :hint "Observe the stage motion and chapter milestones over normalized time t.")
    ))
  )`;
      } else if (labels.length >= 2) {
        const midLabel = escapeAstStr(labels[Math.floor(labels.length / 2)].name);
        const startLabel = escapeAstStr(labels[0].name);
        const endLabel = escapeAstStr(labels[labels.length - 1].name);
        interactiveAst = `
  :interactive (
    (:checkpoints (
      (:id "chk-swf-1" :t 0.50 :type "multiple-choice" :question "Which chapter milestone occurs midway through ${resolvedTitle}?"
        :options ("${startLabel}" "${midLabel}" "${endLabel}" "Reset Loop") :correct 1
        :hint "Review the timeline chapters as the animation progresses.")
    ))
  )`;
      }
    }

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

    const skippedTagIds = Array.from(skippedTagIdSet).sort((a, b) => a - b);

    // Deterministic SWF Spectrum Centrifuge: separate Signal, Suspect/Approximable, and Sludge
    const extDepSet = new Set<string>();
    const sponsorSet = new Set<string>();
    const EXT_DEP_PATTERNS: Array<{ re: RegExp; label: string }> = [
      { re: /\bloadMovie(?:Num)?\b/i, label: 'loadMovie' },
      { re: /\bURLLoader\b|\bLoader\b/i, label: 'Loader/URLLoader' },
      { re: /\bExternalInterface\b/i, label: 'ExternalInterface' },
      { re: /\bnavigateToURL\b|\bgetURL\b/i, label: 'getURL/navigateToURL' },
      { re: /\bXMLSocket\b|\bNetConnection\b/i, label: 'NetworkSocket' },
    ];
    const SPONSOR_PATTERNS: Array<{ re: RegExp; label: string }> = [
      { re: /\bmochi(?:ads|bot|services)?\b/i, label: 'mochi' },
      { re: /\barmor\s*games\b/i, label: 'armor-games' },
      { re: /\bkongregate\b/i, label: 'kongregate' },
      { re: /\bnewgrounds\b/i, label: 'newgrounds' },
      { re: /\bminiclip\b/i, label: 'miniclip' },
      { re: /\bmore\s+games\b|\bsponsor(?:ed)?\b/i, label: 'sponsor-chrome' },
    ];
    const inspectCorpus: string[] = [];
    if (documentClass) inspectCorpus.push(documentClass);
    for (const lbl of labels) inspectCorpus.push(lbl.name);
    for (const tr of abcTraits) inspectCorpus.push(tr.name);
    for (const expName of Object.keys(exportsMap)) inspectCorpus.push(expName);
    for (const symName of Object.values(symbolClassMap)) inspectCorpus.push(symName);
    for (const ed of editTexts.values()) {
      if (ed.text) inspectCorpus.push(ed.text);
      if (ed.varName) inspectCorpus.push(ed.varName);
    }
    const inspectActionRecord = (ab: SwfActionRecord | undefined) => {
      if (!ab) return;
      if (ab.gotoLabels) {
        for (const gl of ab.gotoLabels) inspectCorpus.push(gl);
      }
      if (ab.setVariables) {
        for (const sv of ab.setVariables.slice(0, 64)) {
          if (sv.name) inspectCorpus.push(sv.name);
          if (typeof sv.value === 'string') inspectCorpus.push(sv.value);
        }
      }
      if (ab.referencedProps) {
        for (const prop of ab.referencedProps) inspectCorpus.push(prop);
      }
      if (ab.unliftedReasons) {
        for (const reason of ab.unliftedReasons) inspectCorpus.push(reason);
      }
    };
    const bcB64Seen = new Set<string>();
    const collectBcB64 = (b64: string | undefined) => {
      if (b64 && bcB64Seen.size < 256) bcB64Seen.add(b64);
    };
    for (const ab of actionBlocks) {
      inspectActionRecord(ab);
      collectBcB64(ab.rawBytecodeB64);
    }
    sprites.forEach((sp) => {
      for (const ab of sp.actions || []) {
        inspectActionRecord(ab);
        collectBcB64(ab.rawBytecodeB64);
      }
    });
    buttons.forEach((btn) => {
      for (const ba of btn.actions || []) {
        inspectActionRecord(ba.actionRecord);
        collectBcB64(ba.actionRecord?.rawBytecodeB64);
      }
    });
    for (const ia of initActions) {
      collectBcB64(ia.b64);
    }

    for (const sample of inspectCorpus) {
      for (const pat of EXT_DEP_PATTERNS) {
        if (pat.re.test(sample)) extDepSet.add(pat.label);
      }
      for (const pat of SPONSOR_PATTERNS) {
        if (pat.re.test(sample)) sponsorSet.add(pat.label);
      }
    }

    // Scan AVM1 bytecode constant-pool / literal strings for high-signal external hooks
    // (avoiding generic words like "Loader" that match local preloader clips).
    const AVM1_BC_EXT_PATTERNS: Array<{ re: RegExp; label: string }> = [
      { re: /\bloadMovie(?:Num)?\b|\bMovieClipLoader\b/i, label: 'loadMovie' },
      { re: /\bURLLoader\b/i, label: 'Loader/URLLoader' },
      { re: /\bExternalInterface\b/i, label: 'ExternalInterface' },
      { re: /\bnavigateToURL\b|\bgetURL\b/i, label: 'getURL/navigateToURL' },
      { re: /\bXMLSocket\b|\bNetConnection\b/i, label: 'NetworkSocket' },
      { re: /[A-Za-z0-9_./-]+\.swf\b/i, label: 'external-swf' },
    ];
    if (typeof atob === 'function') {
      bcB64Seen.forEach((b64) => {
        try {
          const bin = atob(b64);
          let cur = '';
          const flushRun = () => {
            if (cur.length >= 6) {
              for (const pat of AVM1_BC_EXT_PATTERNS) {
                if (pat.re.test(cur)) extDepSet.add(pat.label);
              }
              for (const pat of SPONSOR_PATTERNS) {
                if (pat.re.test(cur)) sponsorSet.add(pat.label);
              }
            }
            cur = '';
          };
          for (let i = 0; i < bin.length; i++) {
            const c = bin.charCodeAt(i);
            if (c >= 32 && c <= 126) {
              cur += bin[i];
            } else if (cur.length > 0) {
              flushRun();
            }
          }
          if (cur.length > 0) flushRun();
        } catch {
          // Ignore malformed base64 snippets
        }
      });
    }

    const externalDependencyHits = Array.from(extDepSet);
    const sponsorSignalHits = Array.from(sponsorSet);
    const signalReasons: string[] = [];
    const suspectReasons: string[] = [];
    const sludgeReasons: string[] = [];

    const drawableAssetCount = totalShapeCount + sprites.size + buttons.size + editTexts.size + morphShapes.length;
    const totalActionCount =
      actionBlocks.length +
      Array.from(sprites.values()).reduce((a, sp) => a + (sp.actions ? sp.actions.length : 0), 0) +
      Array.from(buttons.values()).reduce((a, b) => a + (b.actions ? b.actions.length : 0), 0);
    const totalBucketErrors = bucketErrors.config + bucketErrors.assets + bucketErrors.code + bucketErrors.display;

    if (drawableAssetCount > 0) signalReasons.push(`${drawableAssetCount} vector/display definitions extracted`);
    if (buttons.size > 0 || allUsedKeys.size > 0) {
      signalReasons.push(`interactive triggers (${buttons.size} buttons, ${allUsedKeys.size} keys)`);
    }
    if (dynamicRules.length > 0 || (Array.isArray(smMeta) && smMeta.length > 0) || totalActionCount > 0) {
      signalReasons.push(`behavioral core (${totalActionCount} action blocks, ${dynamicRules.length} rules)`);
    }
    if (labels.length > 0) signalReasons.push(`${labels.length} frame labels`);
    if (ctx.unwrappedFrom) {
      const kindLabel =
        ctx.unwrappedFrom.wrapperKind === 'mochicrypt'
          ? 'MochiCrypt preloader'
          : ctx.unwrappedFrom.wrapperKind === 'zlib-embedded-swf'
          ? 'zlib-embedded SWF wrapper'
          : 'embedded SWF wrapper';
      signalReasons.push(
        `auto-unwrapped ${kindLabel}${ctx.unwrappedFrom.outerDocumentClass ? ` (${ctx.unwrappedFrom.outerDocumentClass})` : ''} -> ${(ctx.unwrappedFrom.innerBytes / 1024).toFixed(1)} KB inner SWF`
      );
    }

    if (binaryDataTagCount > 0 && binaryDatas.size < binaryDataTagCount) {
      suspectReasons.push(`Tag 87 DefineBinaryData (${binaryDataTagCount - binaryDatas.size} oversized payload(s) truncated)`);
    }
    if (totalBucketErrors > 0) {
      suspectReasons.push(`${totalBucketErrors} tag decode error(s) recovered safely`);
    }
    if (externalDependencyHits.length > 0) {
      suspectReasons.push(`external dependency hooks detected: ${externalDependencyHits.join(', ')}`);
    }
    if (sponsorSignalHits.length > 0) {
      suspectReasons.push(`sponsor/portal branding markers: ${sponsorSignalHits.join(', ')}`);
    }

    if (drawableAssetCount === 0) {
      sludgeReasons.push('zero surviving displayable assets after Frame 1 commit');
    }
    const isLoaderOnlyStub =
      externalDependencyHits.some((h) => h === 'loadMovie' || h === 'Loader/URLLoader' || h === 'NetworkSocket') &&
      totalShapeCount <= 2 &&
      sprites.size === 0 &&
      buttons.size === 0 &&
      dynamicRules.length === 0;
    if (isLoaderOnlyStub) {
      sludgeReasons.push('external loader stub without self-contained interactive core');
    }
    const isSponsorShellOnly =
      sponsorSignalHits.length > 0 &&
      totalFrames <= 2 &&
      sprites.size === 0 &&
      dynamicRules.length === 0 &&
      varMap.size === 0;
    if (isSponsorShellOnly) {
      sludgeReasons.push('sponsor/preloader shell without substantive multi-state content');
    }

    const centrifugeVerdict: SwfCentrifugeVerdict =
      sludgeReasons.length > 0
        ? 'reject-low-value'
        : suspectReasons.length > 0
        ? 'suspect'
        : 'signal';

    const centrifuge: SwfCentrifugeReport = {
      verdict: centrifugeVerdict,
      signalReasons,
      suspectReasons,
      sludgeReasons,
      bucketErrors,
      binaryDataTagCount,
      binaryDataBytes,
      externalDependencyHits,
      sponsorSignalHits,
      scriptLimits,
      hasXmlMetadata,
    };

    const importDebugSummary = {
      totalTagsParsed,
      cachedDefsShapes: cachedShapeDefIds.size,
      skippedTagIds,
      bucketErrors,
      centrifugeVerdict,
    };

    // Update opt-in global diagnostic import summary without adding per-frame overhead
    try {
      const g: any = typeof window !== 'undefined' ? window : globalThis;
      if (typeof g.__SWF_DEBUG__ === 'undefined') g.__SWF_DEBUG__ = false;
      if (!g.__SWF_DEBUG_STATE__) {
        g.__SWF_DEBUG_STATE__ = { importSummary: importDebugSummary, activeRuntime: null };
      } else {
        g.__SWF_DEBUG_STATE__.importSummary = importDebugSummary;
      }
      if (typeof g.__getSwfDebugReport !== 'function') {
        g.__getSwfDebugReport = () => {
          const st = g.__SWF_DEBUG_STATE__;
          if (st?.activeRuntime && typeof st.activeRuntime.getDebugReport === 'function') {
            return st.activeRuntime.getDebugReport();
          }
          const imp = st?.importSummary || { totalTagsParsed: 0, cachedDefsShapes: 0, skippedTagIds: [] };
          return {
            enabled: g.__SWF_DEBUG__ === true,
            importSummary: {
              totalTagsParsed: imp.totalTagsParsed || 0,
              cachedDefsShapes: imp.cachedDefsShapes || 0,
              skippedTagIds: Array.isArray(imp.skippedTagIds) ? imp.skippedTagIds.slice() : [],
              bucketErrors: imp.bucketErrors || { config: 0, assets: 0, code: 0, display: 0 },
              centrifugeVerdict: imp.centrifugeVerdict || 'signal',
            },
            avm1Faults: { unhandledOpcodes: [], nanProperties: [] },
            frameTiming: { sampleCount: 0, avgAvm1ExecMs: 0, avgSvgRenderMs: 0, activeDynamicDomNodes: 0 },
          };
        };
      }
    } catch {}

    const allActionRecsForKeyDiag = [
      ...actionBlocks,
      ...Array.from(sprites.values()).flatMap((sp) => sp.actions || []),
      ...Array.from(buttons.values()).flatMap((b) => b.actions.map((ba) => ba.actionRecord)),
      ...timelineFrames.flatMap((tf) =>
        Array.from(tf.entries.values()).flatMap((e) => (e.clipActions || []).map((ca) => ca.actionRecord))
      ),
    ];
    const abcSignalList = ctx.abcSignals || [];
    const hasRuntimeKeyboardApi =
      initActionHasKeyPolling ||
      abcSignalList.includes('KeyboardEvent') ||
      allActionRecsForKeyDiag.some((r) => Boolean(r?.usesRuntimeKeyboardApi));
    const opaqueKeyWrapper = Boolean(
      hasRuntimeKeyboardApi &&
      (gameplayStaticKeyCount === 0 ||
        initActionOpaqueKeyWrapper ||
        allActionRecsForKeyDiag.some((r) => Boolean(r?.hasOpaqueKeyWrapper)))
    );
    const packedOrObfuscatedAs3 = Boolean(
      abcSignalList.includes('PackedSWF') ||
      abcSignalList.includes('ObfuscatedABC') ||
      (isActionScript3 && binaryDataTagCount > 0 && abcSignalList.includes('loadBytes') && !ctx.unwrappedFrom)
    );
    const runtimePassthroughActive = !intentLiftOut.omitSwfVm;
    let keyDiagNote: string | undefined;
    if (packedOrObfuscatedAs3 && gameplayStaticKeyCount === 0) {
      keyDiagNote = runtimePassthroughActive
        ? 'Packed or obfuscated AS3 detected with 0 statically enumerable keys; full live VM keyboard passthrough is active.'
        : 'Packed or obfuscated AS3 detected with 0 statically enumerable keys.';
    } else if (opaqueKeyWrapper && gameplayStaticKeyCount === 0) {
      keyDiagNote = runtimePassthroughActive
        ? 'Custom/dynamic keyboard wrapper detected with 0 statically enumerable keys; full live VM keyboard passthrough is active.'
        : 'Custom/dynamic keyboard wrapper detected with 0 statically enumerable keys.';
    }
    const keyBindingDiagnostics = {
      declaredCount: allUsedKeys.size,
      hasRuntimeKeyboardApi,
      opaqueKeyWrapper: Boolean(opaqueKeyWrapper && gameplayStaticKeyCount === 0),
      packedOrObfuscatedAs3,
      runtimePassthroughActive,
      ...(keyDiagNote ? { note: keyDiagNote } : {}),
    };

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
