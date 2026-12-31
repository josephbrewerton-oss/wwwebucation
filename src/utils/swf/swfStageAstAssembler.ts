/**
 * src/utils/swf/swfStageAstAssembler.ts
 *
 * Pure AST assembly helpers extracted from swfStageEmitter.ts:
 * - Case-sensitivity-aware SWF variable merging (SWF <= 6 vs SWF >= 7)
 * - Passive multi-phase timeline state-machine synthesis
 * - Topic-aware educational checkpoint generation for passive timeline animations
 */

import { escapeAstStr } from "./swfStageSvgHelpers";
import type { SwfActionRecord } from "./swfTypes";

export interface SwfVarMeta {
  val: any;
  min?: number;
  max?: number;
  label?: string;
}

export interface MergeSwfVarsInput {
  version: number;
  entryFrame: number;
  reactiveVars: Map<string, SwfVarMeta>;
  actionBlocks: SwfActionRecord[];
  as3InitialVars: Array<{ name: string; initialVal: any }>;
  liftedScriptVars: string[];
  useFrameTimelineSkill: boolean;
  liftedActor?: string | null;
  liftedAimActor?: string | null;
}

export function mergeSwfStageVars(input: MergeSwfVarsInput): {
  varMap: Map<string, SwfVarMeta>;
  varsAst: string;
} {
  const {
    version,
    entryFrame,
    reactiveVars,
    actionBlocks,
    as3InitialVars,
    liftedScriptVars,
    useFrameTimelineSkill,
    liftedActor,
    liftedAimActor,
  } = input;

  // Flash AVM1 semantics: SWF <= 6 is case-insensitive (fold aliases to one canonical symbol);
  // SWF >= 7 is strictly case-sensitive (preserve verbatim distinct symbols like Score vs score, quttting, _score).
  const varMap = new Map<string, SwfVarMeta>();
  const lowerToCanonical = new Map<string, string>();
  const isCaseInsensitiveSwf = version <= 6;
  const isSafeAstVarName = (name: string): boolean =>
    Boolean(name) && name !== "__proto__" && name !== "constructor" && name !== "prototype";

  const setVarSafe = (name: string, meta: SwfVarMeta, overwrite: boolean) => {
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
  for (const av of as3InitialVars) {
    setVarSafe(av.name, { val: av.initialVal }, false);
  }
  for (const vName of liftedScriptVars) {
    const defaultVal = vName === "swf_frame" ? entryFrame : vName === "swf_timer_active" ? 1 : 0;
    setVarSafe(vName, { val: defaultVal }, false);
  }

  // When (:use-skill "frame-timeline" ...) owns the main timeline, omit duplicated raw timeline vars
  if (useFrameTimelineSkill) {
    varMap.delete("swf_frame");
    varMap.delete("swf_playing");
    varMap.delete("swf_anim_acc");
    varMap.delete("swf_tick");
  }

  // When (:use-skill "arrow-mover" / "wasd-mover") owns the moved actor, omit duplicated actor/key vars
  if (liftedActor) {
    for (const suffix of ["_x", "_y", "_rotation", "_scale", "_alpha", "_visible"]) {
      varMap.delete(`${liftedActor}${suffix}`);
    }
    for (const k of [
      "key_left",
      "key_right",
      "key_up",
      "key_down",
      "key_w",
      "key_a",
      "key_s",
      "key_d",
    ]) {
      varMap.delete(k);
    }
  }
  if (liftedAimActor) {
    varMap.delete(`${liftedAimActor}_rotation`);
    varMap.delete("swf_xmouse");
    varMap.delete("swf_ymouse");
  }

  let varsAst = "";
  if (varMap.size > 0) {
    const varLines: string[] = [];
    varMap.forEach((meta, name) => {
      const val = meta.val;
      const isNum = typeof val === "number";
      let boundsStr = "";
      if (isNum && meta.min !== undefined && meta.max !== undefined) {
        const lo = Math.min(meta.min, val);
        const hi = Math.max(meta.max, val);
        boundsStr = ` :min ${lo} :max ${hi}`;
      }
      varLines.push(
        `    (:var :name "${escapeAstStr(name)}" :val ${isNum ? val : `"${escapeAstStr(val)}"`}${boundsStr})`
      );
    });
    varsAst = `\n  (:vars (\n${varLines.join("\n")}\n  ))\n`;
  }

  return { varMap, varsAst };
}

export interface SynthesizeStateMachineInput {
  isInteractiveVmApp: boolean;
  labels: { frame: number; name: string }[];
  actionBlocks: SwfActionRecord[];
  frameCount: number;
  currentFrame: number;
  usedPlaceholderCard: boolean;
}

export function synthesizeSwfStateMachine(input: SynthesizeStateMachineInput): {
  stateMachinesAst: string;
  smMeta: any;
} {
  const {
    isInteractiveVmApp,
    labels,
    actionBlocks,
    frameCount,
    currentFrame,
    usedPlaceholderCard,
  } = input;

  let stateMachinesAst = "";
  let smMeta: any = undefined;

  const stateList: { name: string; title: string; frame: number }[] = [];
  if (!isInteractiveVmApp) {
    if (labels.length >= 2) {
      labels.forEach((l) => {
        stateList.push({
          name: l.name.toLowerCase().replace(/[^a-z0-9_-]/g, "_"),
          title: l.name,
          frame: l.frame,
        });
      });
    } else if (
      actionBlocks.some(
        (a) =>
          a.stops ||
          (a.gotoLabels && a.gotoLabels.length > 0) ||
          (a.gotoFrames && a.gotoFrames.length > 0)
      )
    ) {
      stateList.push({ name: "intro", title: "Intro Phase", frame: 1 });
      actionBlocks.forEach((ab) => {
        if (ab.stops || (ab.gotoLabels && ab.gotoLabels.length > 0)) {
          stateList.push({
            name: `stage_${ab.frame}`,
            title: `Stage at Frame ${ab.frame}`,
            frame: ab.frame,
          });
        }
      });
      stateList.push({
        name: "conclusion",
        title: "Conclusion Phase",
        frame: frameCount || currentFrame,
      });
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
      .join("\n");

    const transitionsAstLines: string[] = [];
    for (let i = 0; i < stateList.length - 1; i++) {
      const fromSt = stateList[i];
      const toSt = stateList[i + 1];
      let trigger = "true";
      for (const ab of actionBlocks) {
        if (ab.frame !== fromSt.frame) continue;
        // Only lift a guard that actually targets this destination frame/label (never grab arbitrary unrelated branches[0])
        const matchingGoto = (ab.statements || []).find(
          (st) =>
            st.when &&
            ((st.kind === "gotoLabel" &&
              st.label &&
              st.label.toLowerCase() === toSt.title.toLowerCase()) ||
              (st.kind === "gotoFrame" && st.frame === toSt.frame))
        );
        if (matchingGoto?.when) {
          trigger = matchingGoto.when;
          break;
        }
      }
      transitionsAstLines.push(
        `        (:transition :from "${fromSt.name}" :to "${toSt.name}" :trigger "${escapeAstStr(trigger)}" :duration 0.4 :dwell 0.25)`
      );
    }
    transitionsAstLines.push(
      `        (:transition :from "${stateList[stateList.length - 1].name}" :to "${stateList[0].name}" :trigger "true" :duration 0.4 :dwell 0.25)`
    );

    stateMachinesAst = `\n  (:state-machines (\n    (:state-machine :id "swf-state-machine" :initial "${initialState}" :dwell 0.25\n      (:states (\n${statesAst}\n      ))\n      (:transitions (\n${transitionsAstLines.join("\n")}\n      ))\n    )\n  ))\n`;

    smMeta = [
      {
        id: "swf-state-machine",
        initial: initialState,
        states: stateList.map((s) => s.name),
        transitionsCount: transitionsAstLines.length,
      },
    ];
  }

  return { stateMachinesAst, smMeta };
}

export function buildSwfInteractiveCheckpoints(
  isScriptedInteractiveSwf: boolean,
  resolvedTitle: string,
  sceneId: string,
  labels: { frame: number; name: string }[]
): string {
  if (isScriptedInteractiveSwf) return "";
  const topicCorpus =
    `${resolvedTitle} ${sceneId} ${labels.map((l) => l.name).join(" ")}`.toLowerCase();
  const isPhysicsAnimation =
    /\b(pendulum|harmonic|kinetic|potential|energy|gravity|velocity|force|wave|motion|physics|orbit)\b/.test(
      topicCorpus
    );
  if (isPhysicsAnimation) {
    return `
  :interactive (
    (:checkpoints (
      (:id "chk-swf-1" :t 0.50 :type "multiple-choice" :question "Which physical concept is highlighted during the midpoint of ${resolvedTitle}?"
        :options ("Conservation of Energy" "Kinetic Motion" "Vector Quantities" "Gravitational Force") :correct 1
        :hint "Observe the stage motion and chapter milestones over normalized time t.")
    ))
  )`;
  }
  if (labels.length >= 2) {
    const midLabel = escapeAstStr(labels[Math.floor(labels.length / 2)].name);
    const startLabel = escapeAstStr(labels[0].name);
    const endLabel = escapeAstStr(labels[labels.length - 1].name);
    return `
  :interactive (
    (:checkpoints (
      (:id "chk-swf-1" :t 0.50 :type "multiple-choice" :question "Which chapter milestone occurs midway through ${resolvedTitle}?"
        :options ("${startLabel}" "${midLabel}" "${endLabel}" "Reset Loop") :correct 1
        :hint "Review the timeline chapters as the animation progresses.")
    ))
  )`;
  }
  return "";
}
