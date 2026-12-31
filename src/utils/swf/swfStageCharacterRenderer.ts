/**
 * src/utils/swf/swfStageCharacterRenderer.ts
 *
 * Canonical SVG shape deduplication and recursive character SVG renderer
 * (DefineShape, DefineMorphShape, DefineEditText, DefineSprite, DefineButton/2).
 */

import { composeAvm1When } from "./swfActionAndTagDecoders";
import { mapSwfButtonKeyCode, sanitizeAstIdent, sanitizeAstVarIdent } from "./swfBinaryReader";
import type { SwfEmittedSpriteTimelineCandidate } from "./swfIntentLifter";
import type { SwfAvm1RuleEmitters } from "./swfStageAvm1Rules";
import {
  escapeXmlText,
  extractSvgClipPrimitives as _extractSvgClipPrimitives,
  formatButtonBlendAttr,
  formatMatrixAttr,
  formatNum,
  normalizeShapeSignature,
  registerButtonSvgFilterDef,
  type SwfStageShapeRecord,
} from "./swfStageSvgHelpers";
import type {
  Avm1LiftedStatement,
  SwfButtonDefinition as SwfButtonDef,
  SwfButtonRecord,
  SwfDisplayEntry,
  SwfEditTextDef,
  SwfKeyBindingSpec,
  SwfMatrix,
  SwfMorphShape,
  SwfSpriteDefinition as SwfSpriteDef,
  SwfSurfaceFilter,
} from "./swfTypes";

export interface CanonicalShapeCatalog {
  cachedShapeDefIds: Set<number>;
  canonicalShapeIdMap: Map<number, number>;
  canonicalShapeSvgMap: Map<number, string>;
  referencedCanonicalShapeIds: Set<number>;
  deduplicatedShapeCount: number;
  estimatedDedupBytesSaved: number;
  getSvgUseInstanceCount: () => number;
  emitShapeUseRef: (charId: number) => string;
}

export function buildCanonicalShapeCatalog(shapes: SwfStageShapeRecord[]): CanonicalShapeCatalog {
  const cachedShapeDefIds = new Set<number>();
  const canonicalShapeIdMap = new Map<number, number>();
  const canonicalShapeSvgMap = new Map<number, string>();
  const shapeSigToCanonicalId = new Map<string, number>();
  let deduplicatedShapeCount = 0;
  let estimatedDedupBytesSaved = 0;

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

  return {
    cachedShapeDefIds,
    canonicalShapeIdMap,
    canonicalShapeSvgMap,
    referencedCanonicalShapeIds,
    deduplicatedShapeCount,
    estimatedDedupBytesSaved,
    getSvgUseInstanceCount: () => svgUseInstanceCount,
    emitShapeUseRef,
  };
}

export interface SwfCharacterRendererDeps {
  shapeByCharId: Map<number, SwfStageShapeRecord>;
  morphByCharId: Map<number, SwfMorphShape>;
  sprites: Map<number, SwfSpriteDef>;
  buttons: Map<number, SwfButtonDef>;
  editTexts: Map<number, SwfEditTextDef>;
  shapeCatalog: CanonicalShapeCatalog;
  mainLabelMap: Map<string, number>;
  nativeFps: number;
  frameStepSec: number;
  usedCharIds: Set<number>;
  charRenderCount: Map<number, number>;
  dynamicBindings: string[];
  dynamicRules: string[];
  complexButtonGestures: Array<{ buttonId: number; line: string }>;
  emittedButtonSkills: string[];
  emittedSpriteTimelines: SwfEmittedSpriteTimelineCandidate[];
  maskClipDefs: string[];
  buttonFilterDefs: string[];
  buttonFilterIdByKey: Map<string, string>;
  namedEditTextDomByInst: Map<string, string>;
  ensureVar: (name: string, val: any, min?: number, max?: number) => void;
  registerUsedKeys: (keys?: SwfKeyBindingSpec[]) => void;
  buildLabelMap: (lbls: { frame: number; name: string }[]) => Map<string, number>;
  ruleEmitters: SwfAvm1RuleEmitters;
  onLiftedStateButton: () => void;
  maxLegacySvgChars?: number;
}

export interface SwfCharacterRenderer {
  extractSvgClipPrimitives: (innerSvg: string, matrix?: SwfMatrix | null) => string;
  renderReadOnlyEditTextSvg: (
    charId: number,
    domPrefix: string,
    instanceName?: string
  ) => string | null;
  renderCharacterSvg: (
    charId: number,
    instanceDomPrefix: string,
    instanceVarPrefix?: string,
    parentActiveWhen?: string,
    depth?: number,
    ancestors?: Set<number>
  ) => string;
}

export function createSwfCharacterRenderer(deps: SwfCharacterRendererDeps): SwfCharacterRenderer {
  const {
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
    onLiftedStateButton,
    maxLegacySvgChars = 350000,
  } = deps;

  const { cachedShapeDefIds, emitShapeUseRef } = shapeCatalog;
  const {
    emitStatementToRules,
    emitStatementToGestureSteps,
    tryBuildSingleStateButtonAction,
    emitEventHandlersToGestures,
  } = ruleEmitters;

  let legacySvgChars = 0;

  const extractSvgClipPrimitives = (innerSvg: string, matrix?: SwfMatrix | null): string =>
    _extractSvgClipPrimitives(innerSvg, shapeByCharId, matrix);

  const renderReadOnlyEditTextSvg = (
    charId: number,
    domPrefix: string,
    instanceName?: string
  ): string | null => {
    const et = editTexts.get(charId);
    if (!et || et.editable || et.isHtml) return null;
    usedCharIds.add(charId);
    const count = (charRenderCount.get(charId) || 0) + 1;
    charRenderCount.set(charId, count);
    const domId = count > 1 ? `${domPrefix}-swf-dyn-text-${charId}` : `swf-dyn-text-${charId}`;
    if (instanceName && !namedEditTextDomByInst.has(instanceName)) {
      namedEditTextDomByInst.set(instanceName, domId);
    }
    const anchor = et.align === 2 ? "middle" : et.align === 1 ? "end" : "start";
    const tx = et.align === 2 ? et.x + et.w / 2 : et.align === 1 ? et.x + et.w : et.x;
    const fontSize = Math.max(10, Math.round(et.fontSize || 16));
    const ty = et.y + fontSize;
    const fill = et.color || "#f8fafc";
    if (et.varName) {
      const cleanVar = sanitizeAstVarIdent(et.varName.replace(/^_root\.|^_level0\./i, ""));
      if (cleanVar) {
        const trimmed = String(et.text ?? "").trim();
        const numVal =
          trimmed !== "" && Number.isFinite(Number(trimmed)) ? Number(trimmed) : et.text || "";
        ensureVar(cleanVar, numVal);
        dynamicBindings.push(`    (:target "#${domId}" :attr "textContent" :expr "${cleanVar}")`);
      }
    }
    const out = `<text id="${domId}" x="${formatNum(tx)}" y="${formatNum(ty)}" fill="${escapeXmlText(fill)}" font-size="${fontSize}" text-anchor="${anchor}" font-family="system-ui, sans-serif">${escapeXmlText(et.text || "")}</text>`;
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
    if (depth > 12 || legacySvgChars >= maxLegacySvgChars) return "";
    const dynText = renderReadOnlyEditTextSvg(charId, instanceDomPrefix, instanceVarPrefix);
    if (dynText !== null) return dynText;
    const shape = shapeByCharId.get(charId);
    if (shape) {
      usedCharIds.add(charId);
      const c = (charRenderCount.get(charId) || 0) + 1;
      charRenderCount.set(charId, c);
      const out = cachedShapeDefIds.has(charId)
        ? emitShapeUseRef(charId)
        : c > 1
          ? shape.svg.replace(`id="${shape.id}"`, `id="${instanceDomPrefix}-${shape.id}"`)
          : shape.svg;
      legacySvgChars += out.length;
      return out;
    }
    const morph = morphByCharId.get(charId);
    if (morph) {
      usedCharIds.add(charId);
      const c = (charRenderCount.get(charId) || 0) + 1;
      charRenderCount.set(charId, c);
      const out =
        c > 1
          ? morph.svg.replace(`id="${morph.id}"`, `id="${instanceDomPrefix}-${morph.id}"`)
          : morph.svg;
      legacySvgChars += out.length;
      return out;
    }

    const sprite = sprites.get(charId);
    if (sprite) {
      if (ancestors.has(charId)) return "";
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
      const spTracks = new Map<
        string,
        {
          depth: number;
          characterId: number;
          firstFrame: number;
          frameMap: Map<number, SwfDisplayEntry>;
        }
      >();
      for (const snap of sprite.frames) {
        snap.entries.forEach((e, d) => {
          if (!spDepthCharSets.has(d)) spDepthCharSets.set(d, new Set<number>());
          spDepthCharSets.get(d)!.add(e.characterId);
          const tKey = `${d}:${e.characterId}`;
          let tr = spTracks.get(tKey);
          if (!tr) {
            tr = {
              depth: d,
              characterId: e.characterId,
              firstFrame: snap.frame,
              frameMap: new Map(),
            };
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
          const spFrameGuard = composeAvm1When(
            parentActiveWhen,
            sprite.frameCount > 1 ? `(= ${spFrameVar} ${act.frame})` : undefined
          );
          for (const st of act.statements || []) {
            const scopedSt: Avm1LiftedStatement = {
              ...st,
              targetPrefix:
                st.targetPrefix === "__root__"
                  ? "__root__"
                  : st.targetPrefix
                    ? st.targetPrefix
                    : spPrefix,
            };
            if (
              act.frame === 1 &&
              st.kind === "stop" &&
              !st.when &&
              scopedSt.targetPrefix === spPrefix
            ) {
              continue;
            }
            const targetLabels = scopedSt.targetPrefix === "__root__" ? mainLabelMap : spLabelMap;
            emitStatementToRules(
              scopedSt,
              targetLabels,
              spFrameGuard,
              dynamicRules,
              sprite.frameCount > 1
            );
          }
          for (const st of act.enterFrameStatements || []) {
            const scopedSt: Avm1LiftedStatement = {
              ...st,
              targetPrefix:
                st.targetPrefix === "__root__"
                  ? "__root__"
                  : st.targetPrefix
                    ? st.targetPrefix
                    : spPrefix,
            };
            const targetLabels = scopedSt.targetPrefix === "__root__" ? mainLabelMap : spLabelMap;
            emitStatementToRules(scopedSt, targetLabels, parentActiveWhen, dynamicRules, false);
          }
          emitEventHandlersToGestures(act.eventHandlers, mainLabelMap);
        }
      }

      const childParts: string[] = [];
      const sortedSpTracks = Array.from(spTracks.values()).sort(
        (a, b) => a.depth - b.depth || a.firstFrame - b.firstFrame
      );
      const activeSpMasks: Array<{ clipDepth: number; maskId: string; frames: Set<number> }> = [];
      const singleFrameChildren = new Map<number, string>();
      let spriteEligibleForClipTimeline = sprite.frameCount >= 2;

      for (const tr of sortedSpTracks) {
        const { depth: d, characterId: cid, frameMap } = tr;
        const firstSnapEntry = Array.from(frameMap.values())[0];
        const swapsAtDepth = (spDepthCharSets.get(d)?.size || 1) > 1;
        const childDomId = swapsAtDepth
          ? `${instanceDomPrefix}-d${d}-c${cid}`
          : `${instanceDomPrefix}-d${d}`;
        const nestedName = firstSnapEntry.name ? sanitizeAstIdent(firstSnapEntry.name) : undefined;
        const childInner = renderCharacterSvg(
          cid,
          childDomId,
          nestedName,
          parentActiveWhen,
          depth + 1,
          nextAncestors
        );

        // Flash PlaceObject2/3 clipDepth > 0 defines an invisible clipping mask for depths (d+1..clipDepth]
        const spClipDepth = Array.from(frameMap.values()).find(
          (fe) => fe.clipDepth && fe.clipDepth > d
        )?.clipDepth;
        if (spClipDepth && spClipDepth > d) {
          spriteEligibleForClipTimeline = false;
          const maskId = `swf-mask-${sanitizeAstIdent(childDomId)}`;
          const geom = extractSvgClipPrimitives(childInner, firstSnapEntry.matrix);
          if (geom) {
            maskClipDefs.push(`    <clipPath id="${maskId}">\n      ${geom}\n    </clipPath>`);
            activeSpMasks.push({
              clipDepth: spClipDepth,
              maskId,
              frames: new Set(frameMap.keys()),
            });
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
        const initMat = firstSnapEntry.matrix
          ? ` transform="${formatMatrixAttr(firstSnapEntry.matrix)}"`
          : "";
        const initAlpha = firstSnapEntry.cxform
          ? ` opacity="${formatNum(firstSnapEntry.cxform.alpha)}"`
          : "";
        const visibleOn1 = frameMap.has(1);
        const initDisp = !visibleOn1 ? ' display="none"' : "";
        const childGroup = `<g id="${childDomId}" data-sprite-depth="${d}"${initMat}${initAlpha}${initDisp}>${childInner}</g>`;
        childParts.push(
          matchingSpMask
            ? `<g clip-path="url(#${matchingSpMask.maskId})">${childGroup}</g>`
            : childGroup
        );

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
              const mStr = fe.matrix ? formatMatrixAttr(fe.matrix) : "matrix(1 0 0 1 0 0)";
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
            dynamicBindings.push(
              `    (:target "#${childDomId}" :attr "transform" :expr "(case ${spFrameVar} ${matClauses.join(" ")} (else '${prevMat || "matrix(1 0 0 1 0 0)"}'))")`
            );
          }
          if (alphaChanges) {
            dynamicBindings.push(
              `    (:target "#${childDomId}" :attr "opacity" :expr "(case ${spFrameVar} ${alphaClauses.join(" ")} (else 1))")`
            );
          }
          if (dispChanges) {
            dynamicBindings.push(
              `    (:target "#${childDomId}" :attr "display" :expr "(case ${spFrameVar} ${dispClauses.join(" ")} (else 'none'))")`
            );
          }
        }
      }

      if (spriteEligibleForClipTimeline && singleFrameChildren.size === sprite.frameCount) {
        const orderedFrames: string[] = [];
        let allFramesPresent = true;
        for (let f = 1; f <= sprite.frameCount; f++) {
          const sel = singleFrameChildren.get(f);
          if (!sel) {
            allFramesPresent = false;
            break;
          }
          orderedFrames.push(sel);
        }
        if (allFramesPresent) {
          const stopsOnLastFrame = sprite.actions.some(
            (a) => a.frame === sprite.frameCount && a.stops
          );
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
      return childParts.join("\n      ");
    }

    const btn = buttons.get(charId);
    if (btn) {
      usedCharIds.add(charId);
      const bc = (charRenderCount.get(charId) || 0) + 1;
      charRenderCount.set(charId, bc);
      const btnDomId =
        bc === 1 ? `swf-btn-${btn.buttonId}` : `${instanceDomPrefix}-btn-${btn.buttonId}`;
      // Partition Flash button state records: Up (0x01), Over (0x02), Down (0x04), HitTest-only (0x08)
      const upRecords = btn.records.filter((r) => (r.states & 0x01) !== 0);
      const overOnlyRecords = btn.records.filter(
        (r) => (r.states & 0x02) !== 0 && (r.states & 0x01) === 0
      );
      const downOnlyRecords = btn.records.filter(
        (r) => (r.states & 0x04) !== 0 && (r.states & 0x01) === 0 && (r.states & 0x02) === 0
      );
      const hitOnlyRecords = btn.records.filter(
        (r) => (r.states & 0x08) !== 0 && (r.states & 0x07) === 0
      );
      const hasInteractiveVisualStates =
        upRecords.length > 0 && (overOnlyRecords.length > 0 || downOnlyRecords.length > 0);
      const displayRecords =
        upRecords.length > 0 ? upRecords : btn.records.filter((r) => (r.states & 0x07) !== 0);

      const btnAncestors = new Set(ancestors);
      btnAncestors.add(charId);
      const registerButtonSvgFilter = (filters?: SwfSurfaceFilter[]): string =>
        registerButtonSvgFilterDef(filters, buttonFilterIdByKey, buttonFilterDefs);
      const renderBtnStateList = (recs: SwfButtonRecord[], tag: string) =>
        recs
          .slice()
          .sort((a, b) => a.depth - b.depth)
          .map((rec) => {
            const inner = renderCharacterSvg(
              rec.characterId,
              `${btnDomId}-${tag}-d${rec.depth}`,
              undefined,
              undefined,
              depth + 1,
              btnAncestors
            );
            const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : "";
            const opAttr = rec.cxform ? ` opacity="${formatNum(rec.cxform.alpha)}"` : "";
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
        childGroups.push(
          `<g id="${btnDomId}-up">${renderBtnStateList(upRecords, "up").join("")}</g>`
        );
        if (overRecords.length > 0) {
          childGroups.push(
            `<g id="${btnDomId}-over" display="none">${renderBtnStateList(overRecords, "over").join("")}</g>`
          );
        }
        if (downRecords.length > 0) {
          childGroups.push(
            `<g id="${btnDomId}-down" display="none">${renderBtnStateList(downRecords, "down").join("")}</g>`
          );
        }
      } else {
        for (const rec of displayRecords.sort((a, b) => a.depth - b.depth)) {
          const inner = renderCharacterSvg(
            rec.characterId,
            `${btnDomId}-d${rec.depth}`,
            undefined,
            undefined,
            depth + 1,
            btnAncestors
          );
          const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : "";
          const opAttr = rec.cxform ? ` opacity="${formatNum(rec.cxform.alpha)}"` : "";
          const fltAttr = registerButtonSvgFilter(rec.filters);
          const blendAttr = formatButtonBlendAttr(rec.blendMode);
          childGroups.push(
            `<g id="${btnDomId}-s${rec.depth}"${matAttr}${opAttr}${fltAttr}${blendAttr}>${inner}</g>`
          );
        }
      }
      // Render invisible HitTest-only regions inside #<btn>-hit with pointer-events="all" so transparent Flash buttons remain clickable
      if (hitOnlyRecords.length > 0) {
        const hitChildren = hitOnlyRecords
          .slice()
          .sort((a, b) => a.depth - b.depth)
          .map((rec) => {
            const inner = renderCharacterSvg(
              rec.characterId,
              `${btnDomId}-hit-d${rec.depth}`,
              undefined,
              undefined,
              depth + 1,
              btnAncestors
            );
            const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : "";
            return `<g id="${btnDomId}-hit-${rec.depth}" opacity="0" pointer-events="all"${matAttr}>${inner}</g>`;
          })
          .join("");
        childGroups.push(
          `<g id="${btnDomId}-hit" opacity="0" pointer-events="all">${hitChildren}</g>`
        );
      }
      if (childGroups.length === 0 && btn.records.length > 0) {
        const rec = btn.records[0];
        const inner = renderCharacterSvg(
          rec.characterId,
          `${btnDomId}-d${rec.depth}`,
          undefined,
          undefined,
          depth + 1,
          btnAncestors
        );
        const matAttr = rec.matrix ? ` transform="${formatMatrixAttr(rec.matrix)}"` : "";
        childGroups.push(
          `<g id="${btnDomId}-s${rec.depth}" pointer-events="all"${matAttr}>${inner}</g>`
        );
      }
      const btnChildren = childGroups.join("\n        ");

      if (useStateButtonSkill) {
        onLiftedStateButton();
        const actionFragment = singleSkillAction ? ` ${singleSkillAction}` : "";
        emittedButtonSkills.push(
          `  (:use-skill "state-button" :btn "${btnStateVarPfx}" :target "#${btnDomId}" :up-target "#${btnDomId}-up" :over-target "#${btnDomId}-over" :down-target "#${btnDomId}-down" :hit-target "#${btnDomId}-hit" :label "SWF Button ${btn.buttonId}" :hover-tone ""${actionFragment})`
        );
      }

      // Compile remaining complex DefineButton / DefineButton2 actions (multi-step, :if, :val-expr, or key triggers)
      for (const ba of btn.actions) {
        registerUsedKeys(ba.actionRecord.usedKeys);
      }
      if (singleSkillAction === null) {
        const hitTargetAttr = hitOnlyRecords.length > 0 ? ` :hit-target "#${btnDomId}-hit"` : "";
        for (const ba of btn.actions) {
          const steps: string[] = [];
          for (const st of ba.actionRecord.statements || []) {
            steps.push(...emitStatementToGestureSteps(st, mainLabelMap));
          }
          if (steps.length > 0) {
            const bodySteps = steps.length === 1 ? steps[0] : `(:seq ${steps.join(" ")})`;
            if (ba.keyCode > 0) {
              const keySpec = mapSwfButtonKeyCode(ba.keyCode);
              complexButtonGestures.push({
                buttonId: btn.buttonId,
                line: `    (:on-key :code "${keySpec.domCode}" ${bodySteps})`,
              });
            }
            if (ba.isClick) {
              complexButtonGestures.push({
                buttonId: btn.buttonId,
                line: `    (:on-click :target "#${btnDomId}"${hitTargetAttr} ${bodySteps})`,
              });
            }
          }
        }
      }

      return `<g id="${btnDomId}" role="button" tabindex="0" aria-label="SWF Button ${btn.buttonId}" pointer-events="all" style="cursor:pointer">\n        ${btnChildren}\n      </g>`;
    }

    return "";
  };

  return {
    extractSvgClipPrimitives,
    renderReadOnlyEditTextSvg,
    renderCharacterSvg,
  };
}
