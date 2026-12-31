/**
 * src/utils/swf/swfStageAvm1Rules.ts
 *
 * Pure converters turning lifted AVM1 statements and event handlers into
 * Lumina declarative :rules, :gestures steps, and single-action state-button attributes.
 */

import { composeAvm1When } from "./swfActionAndTagDecoders";
import { sanitizeAstIdent } from "./swfBinaryReader";
import { escapeAstStr } from "./swfStageSvgHelpers";
import type { Avm1LiftedStatement, SwfButtonCondAction } from "./swfTypes";

export interface SwfPoolSlotRecord {
  poolBase: string;
  sourceClip: string;
  count: number;
}

export interface SwfAvm1RuleEmitterDeps {
  totalFrames: number;
  mainLabelMap: Map<string, number>;
  dynamicRules: string[];
  actionOwnedGestures: string[];
  poolSlotsCreated: SwfPoolSlotRecord[];
  ensureVar: (name: string, val: any, min?: number, max?: number) => void;
}

export interface SwfAvm1RuleEmitters {
  emitStatementToRules: (
    st: Avm1LiftedStatement,
    labelMap: Map<string, number>,
    extraWhen?: string,
    outRules?: string[],
    isOnEnter?: boolean
  ) => void;
  emitStatementToGestureSteps: (
    st: Avm1LiftedStatement,
    labelMap: Map<string, number>
  ) => string[];
  tryBuildSingleStateButtonAction: (
    actions: SwfButtonCondAction[],
    labelMap: Map<string, number>
  ) => string | null;
  emitEventHandlersToGestures: (
    handlers: { target: string; event: string; statements: Avm1LiftedStatement[] }[] | undefined,
    labelMap: Map<string, number>
  ) => void;
}

export function createSwfAvm1RuleEmitters(deps: SwfAvm1RuleEmitterDeps): SwfAvm1RuleEmitters {
  const {
    totalFrames,
    mainLabelMap,
    dynamicRules,
    actionOwnedGestures,
    poolSlotsCreated,
    ensureVar,
  } = deps;

  const emitStatementToRules = (
    st: Avm1LiftedStatement,
    labelMap: Map<string, number>,
    extraWhen?: string,
    outRules: string[] = dynamicRules,
    isOnEnter = false
  ) => {
    const when = composeAvm1When(extraWhen, st.when);
    const whenAttr = when ? (isOnEnter ? ` :on-enter "${when}"` : ` :when "${when}"`) : "";
    const targetPfx =
      !st.targetPrefix || st.targetPrefix === "__root__" ? "swf" : sanitizeAstIdent(st.targetPrefix);
    const frameVar = targetPfx === "swf" ? "swf_frame" : `${targetPfx}_frame`;
    const playVar = targetPfx === "swf" ? "swf_playing" : `${targetPfx}_playing`;

    if (st.kind === "setVar" && st.varName && st.expr) {
      ensureVar(st.varName, st.rawVal !== undefined ? st.rawVal : 0);
      outRules.push(`    (:rule :var "${st.varName}"${whenAttr} :expr "${st.expr}")`);
    } else if (st.kind === "stop") {
      ensureVar(playVar, 1, 0, 1);
      outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "0")`);
    } else if (st.kind === "play") {
      ensureVar(playVar, 1, 0, 1);
      outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "1")`);
    } else if (st.kind === "gotoFrame" && st.frame) {
      ensureVar(frameVar, 1, 1, Math.max(totalFrames, st.frame));
      ensureVar(playVar, 1, 0, 1);
      // Emit playVar BEFORE frameVar so mutating frameVar never invalidates the (= frameVar X) guard on playVar!
      outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "${st.play ? 1 : 0}")`);
      outRules.push(`    (:rule :var "${frameVar}"${whenAttr} :expr "${st.frame}")`);
    } else if (st.kind === "gotoLabel" && st.label) {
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
    } else if (st.kind === "nextFrame") {
      ensureVar(frameVar, 1, 1, totalFrames);
      ensureVar(playVar, 1, 0, 1);
      outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "0")`);
      outRules.push(
        `    (:rule :var "${frameVar}"${whenAttr} :expr "(min ${totalFrames} (+ ${frameVar} 1))")`
      );
    } else if (st.kind === "prevFrame") {
      ensureVar(frameVar, 1, 1, totalFrames);
      ensureVar(playVar, 1, 0, 1);
      outRules.push(`    (:rule :var "${playVar}"${whenAttr} :expr "0")`);
      outRules.push(`    (:rule :var "${frameVar}"${whenAttr} :expr "(max 1 (- ${frameVar} 1))")`);
    } else if (st.kind === "spawnPool" && st.poolBase) {
      const base = sanitizeAstIdent(st.poolBase);
      const src = sanitizeAstIdent(st.sourceClip || "ship");
      const poolCount = 4;
      if (!poolSlotsCreated.some((p) => p.poolBase === base)) {
        poolSlotsCreated.push({ poolBase: base, sourceClip: src, count: poolCount });
      }
      ensureVar(`${base}_pool_idx`, 0, 0, poolCount - 1);
      for (let si = 0; si < poolCount; si++) {
        const slotPfx = `${base}_${si}`;
        const slotGuard = composeAvm1When(when, `(= ${base}_pool_idx ${si})`);
        const sgAttr = slotGuard ? ` :when "${slotGuard}"` : "";
        ensureVar(`${slotPfx}_x`, 0);
        ensureVar(`${slotPfx}_y`, 0);
        ensureVar(`${slotPfx}_visible`, 0, 0, 1);
        outRules.push(`    (:rule :var "${slotPfx}_x"${sgAttr} :expr "${src}_x")`);
        outRules.push(`    (:rule :var "${slotPfx}_y"${sgAttr} :expr "${src}_y")`);
        outRules.push(`    (:rule :var "${slotPfx}_visible"${sgAttr} :expr "1")`);
      }
      outRules.push(
        `    (:rule :var "${base}_pool_idx"${whenAttr} :expr "(% (+ ${base}_pool_idx 1) ${poolCount})")`
      );
    } else if (st.kind === "removePool" && st.poolBase) {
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
    const targetPfx =
      !st.targetPrefix || st.targetPrefix === "__root__" ? "swf" : sanitizeAstIdent(st.targetPrefix);
    const frameVar = targetPfx === "swf" ? "swf_frame" : `${targetPfx}_frame`;
    const playVar = targetPfx === "swf" ? "swf_playing" : `${targetPfx}_playing`;

    if (st.kind === "setVar" && st.varName && st.expr) {
      ensureVar(st.varName, st.rawVal !== undefined ? st.rawVal : 0);
      if (st.rawVal !== undefined && typeof st.rawVal === "number" && !st.expr.startsWith("(")) {
        return [wrapIf(`(:set-var "${st.varName}" :val ${st.rawVal})`)];
      }
      return [wrapIf(`(:set-var "${st.varName}" :val-expr "${st.expr}")`)];
    }
    if (st.kind === "stop") {
      ensureVar(playVar, 1, 0, 1);
      return [wrapIf(`(:action "timeline-stop" :timeline "${targetPfx}")`)];
    }
    if (st.kind === "play") {
      ensureVar(playVar, 1, 0, 1);
      return [wrapIf(`(:action "timeline-play" :timeline "${targetPfx}")`)];
    }
    if (st.kind === "gotoFrame" && st.frame) {
      ensureVar(frameVar, 1, 1, Math.max(totalFrames, st.frame));
      ensureVar(playVar, 1, 0, 1);
      return [
        wrapIf(
          `(:action "timeline-goto" :timeline "${targetPfx}" :frame ${st.frame} :play ${st.play ? "true" : "false"})`
        ),
      ];
    }
    if (st.kind === "gotoLabel" && st.label) {
      const targetFrame =
        labelMap.get(st.label) ??
        labelMap.get(st.label.toLowerCase()) ??
        mainLabelMap.get(st.label) ??
        mainLabelMap.get(st.label.toLowerCase()) ??
        1;
      ensureVar(frameVar, 1, 1, Math.max(totalFrames, targetFrame));
      ensureVar(playVar, 1, 0, 1);
      return [
        wrapIf(
          `(:action "timeline-goto" :timeline "${targetPfx}" :frame-label "${escapeAstStr(st.label)}" :frame ${targetFrame} :play ${st.play ? "true" : "false"})`
        ),
      ];
    }
    if (st.kind === "nextFrame") {
      ensureVar(frameVar, 1, 1, totalFrames);
      return [wrapIf(`(:action "timeline-next" :timeline "${targetPfx}" :loop false)`)];
    }
    if (st.kind === "prevFrame") {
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
    const targetPfx =
      !st.targetPrefix || st.targetPrefix === "__root__" ? "swf" : sanitizeAstIdent(st.targetPrefix);
    const frameVar = targetPfx === "swf" ? "swf_frame" : `${targetPfx}_frame`;
    const playVar = targetPfx === "swf" ? "swf_playing" : `${targetPfx}_playing`;

    if (st.kind === "stop") {
      ensureVar(playVar, 1, 0, 1);
      return `:action "timeline-stop" :timeline "${targetPfx}"`;
    }
    if (st.kind === "play") {
      ensureVar(playVar, 1, 0, 1);
      return `:action "timeline-play" :timeline "${targetPfx}"`;
    }
    if (st.kind === "gotoFrame" && st.frame) {
      ensureVar(frameVar, 1, 1, Math.max(totalFrames, st.frame));
      ensureVar(playVar, 1, 0, 1);
      return `:action "timeline-goto" :timeline "${targetPfx}" :frame ${st.frame} :play ${st.play ? "true" : "false"}`;
    }
    if (st.kind === "gotoLabel" && st.label) {
      const targetFrame =
        labelMap.get(st.label) ??
        labelMap.get(st.label.toLowerCase()) ??
        mainLabelMap.get(st.label) ??
        mainLabelMap.get(st.label.toLowerCase()) ??
        1;
      ensureVar(frameVar, 1, 1, Math.max(totalFrames, targetFrame));
      ensureVar(playVar, 1, 0, 1);
      return `:action "timeline-goto" :timeline "${targetPfx}" :frame-label "${escapeAstStr(st.label)}" :frame ${targetFrame} :play ${st.play ? "true" : "false"}`;
    }
    if (st.kind === "nextFrame") {
      ensureVar(frameVar, 1, 1, totalFrames);
      return `:action "timeline-next" :timeline "${targetPfx}"`;
    }
    if (st.kind === "prevFrame") {
      ensureVar(frameVar, 1, 1, totalFrames);
      return `:action "timeline-prev" :timeline "${targetPfx}"`;
    }
    if (
      st.kind === "setVar" &&
      st.varName &&
      st.expr &&
      st.rawVal !== undefined &&
      !st.expr.startsWith("(")
    ) {
      if (typeof st.rawVal === "number") {
        ensureVar(st.varName, st.rawVal);
        return `:set-var "${st.varName}" :val ${st.rawVal}`;
      }
      if (typeof st.rawVal === "string") {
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
      const bodySteps = steps.length === 1 ? steps[0] : `(:seq ${steps.join(" ")})`;
      const targetSel =
        h.target === "__stage__" ? "#scene-root" : `#swf-inst-${sanitizeAstIdent(h.target)}`;
      actionOwnedGestures.push(`    (:on-click :target "${targetSel}" ${bodySteps})`);
    }
  };

  return {
    emitStatementToRules,
    emitStatementToGestureSteps,
    tryBuildSingleStateButtonAction,
    emitEventHandlersToGestures,
  };
}
