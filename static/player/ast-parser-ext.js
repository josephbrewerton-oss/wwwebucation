/**
 * static/player/ast-parser-ext.js
 * Extended Cartridge Subsystem Block Parser peer for ast-parser.js
 * (:static, :actors, :emitters, :state-machines, :scope, :ledger, :controls,
 *  :camera-stops, :quests, :use-skill, :entity-pool, :collide, :grid,
 *  :clip-timeline, :crossword, :match-board, :circuit-lab, :brick-builder,
 *  :shapes, :motion, :tracker, :raster-layer).
 * Zero-dependency UMD/IIFE peer module loaded strictly before ast-parser.js.
 */
(function (global) {
  'use strict';

  function parseExtendedBlocks(astContent, helpers) {
    const {
      extractSlot,
      extractQuoted,
      extractSexprBlocks,
      extractKeywordBlocks,
      extractChildForms,
      extractSlotValue
    } = helpers;

    // Static Layer Primitives (:static ((:element :target "#bg" :cache true) ...))
    const staticElements = [];
    const staticBlocks = extractSexprBlocks(astContent, ':static');
    if (staticBlocks.length > 0) {
      const sEntries = extractSexprBlocks(staticBlocks[0], ':element');
      sEntries.forEach(sText => {
        const target = extractSlot.call(null, sText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, sText, /:target\s+([^\s\)]+)/i);
        const layer = extractSlot.call(null, sText, /:layer\s+"([^"]+)"/i) || 'bg';
        const cacheMatch = sText.match(/:cache\s+(true|false)/i);
        if (target) {
          staticElements.push({
            target,
            layer,
            cache: cacheMatch ? cacheMatch[1] === 'true' : true
          });
        }
      });
    }

    // Dynamic Kinematic Actors (:actors ((:actor :target "#piston" :kinematic true) ...))
    const actors = [];
    const actorBlocks = extractSexprBlocks(astContent, ':actors');
    if (actorBlocks.length > 0) {
      const aEntries = extractSexprBlocks(actorBlocks[0], ':actor');
      aEntries.forEach(aText => {
        const target = extractSlot.call(null, aText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, aText, /:target\s+([^\s\)]+)/i);
        const kinematicMatch = aText.match(/:kinematic\s+(true|false)/i);
        const willChangeMatch = aText.match(/:will-change\s+(true|false)/i);
        if (target) {
          actors.push({
            target,
            kinematic: kinematicMatch ? kinematicMatch[1] === 'true' : true,
            willChange: willChangeMatch ? willChangeMatch[1] === 'true' : true
          });
        }
      });
    }

    // Multi-Entity Particle Emitters, Pools & Obstacle Collision Pipelines
    const emitters = [];
    const emitterContainerBlocks = extractSexprBlocks(astContent, ':emitters');
    const emitterBlocks = emitterContainerBlocks.length > 0
      ? extractSexprBlocks(emitterContainerBlocks[0], ':emitter').concat(extractSexprBlocks(emitterContainerBlocks[0], ':particle-pool'))
      : extractSexprBlocks(astContent, ':emitter').concat(extractSexprBlocks(astContent, ':particle-pool'));

    emitterBlocks.forEach(emText => {
      const emId = extractSlot.call(null, emText, /:id\s+"([^"]+)"/i) || extractSlot.call(null, emText, /:id\s+([^\s\)]+)/i) || `emitter_${emitters.length + 1}`;
      const count = parseInt(extractSlot.call(null, emText, /:count\s+(\d+)/i) || '80', 10);
      const speed = parseFloat(extractSlot.call(null, emText, /:speed\s+([\d\.\-]+)/i) || '120');
      const radius = parseFloat(extractSlot.call(null, emText, /:radius\s+([\d\.]+)/i) || '4');
      const gravity = parseFloat(extractSlot.call(null, emText, /:gravity\s+([\d\.\-]+)/i) || '0');
      const fill = extractSlot.call(null, emText, /:fill\s+"([^"]+)"/i) || '#38bdf8';
      const wrapMode = extractSlot.call(null, emText, /:wrapMode\s+"([^"]+)"/i) || 'bounce';
      const boundsEl = extractSlot.call(null, emText, /:boundsElement\s+"([^"]+)"/i) || extractSlot.call(null, emText, /:boundsElement\s+([^\s\)]+)/i);
      const emRestStr = extractSlot.call(null, emText, /:(?:restitution|bounce)\s+([\d\.]+)/i);
      const emFricStr = extractSlot.call(null, emText, /:friction\s+([\d\.]+)/i);
      const emSubStr = extractSlot.call(null, emText, /:substeps\s+(\d+)/i);
      const speedExpr = extractQuoted(emText, 'speed-expr') || extractQuoted(emText, 'speedExpr') || null;
      const countExpr = extractQuoted(emText, 'count-expr') || extractQuoted(emText, 'countExpr') || null;
      const phaseExpr = extractQuoted(emText, 'phase-expr') || extractQuoted(emText, 'phaseExpr') || null;
      const clampXExpr = extractQuoted(emText, 'clamp-x-expr') || extractQuoted(emText, 'clampXExpr') || null;
      const placeholderSelector = extractQuoted(emText, 'placeholder-selector') || extractQuoted(emText, 'placeholderSelector') || null;
      const liquidMinYStr = extractSlot.call(null, emText, /:liquid-min-y\s+([\d\.\-]+)/i);
      const liquidMinY = liquidMinYStr !== null ? parseFloat(liquidMinYStr) : undefined;
      const phaseSyncMatch = emText.match(/:phase-?sync\s+(true|false)/i);
      const phaseSync = phaseSyncMatch ? phaseSyncMatch[1] === 'true' : false;

      // Explicit Bounds
      const minX = parseFloat(extractSlot.call(null, emText, /:minX\s+([\d\.\-]+)/i) || '40');
      const maxX = parseFloat(extractSlot.call(null, emText, /:maxX\s+([\d\.\-]+)/i) || '760');
      const minY = parseFloat(extractSlot.call(null, emText, /:minY\s+([\d\.\-]+)/i) || '40');
      const maxY = parseFloat(extractSlot.call(null, emText, /:maxY\s+([\d\.\-]+)/i) || '440');

      // Obstacles (:obstacles ((:obstacle :target "#piston-assembly" :restitution 1.0 :friction 0.1) ...))
      const obstacles = [];
      const obsContainerBlocks = extractSexprBlocks(emText, ':obstacles');
      if (obsContainerBlocks.length > 0) {
        const obsEntries = extractSexprBlocks(obsContainerBlocks[0], ':obstacle');
        obsEntries.forEach(obText => {
          const target = extractSlot.call(null, obText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, obText, /:target\s+([^\s\)]+)/i);
          const bounce = parseFloat(extractSlot.call(null, obText, /:(?:restitution|bounce)\s+([\d\.]+)/i) || '1.0');
          const refract = parseFloat(extractSlot.call(null, obText, /:refract\s+([\d\.]+)/i) || '0');
          const friction = parseFloat(extractSlot.call(null, obText, /:friction\s+([\d\.]+)/i) || '0');
          if (target) {
            obstacles.push({ target, bounce, refract, friction });
          }
        });
      }

      emitters.push({
        id: emId,
        count,
        speed,
        speedExpr,
        countExpr,
        phaseExpr,
        clampXExpr,
        placeholderSelector,
        liquidMinY,
        phaseSync,
        radius,
        gravity,
        fill,
        wrapMode,
        restitution: emRestStr !== null ? parseFloat(emRestStr) : 1.0,
        friction: emFricStr !== null ? parseFloat(emFricStr) : 0.0,
        substeps: emSubStr !== null ? parseInt(emSubStr, 10) : 4,
        bounds: { minX, maxX, minY, maxY },
        boundsElement: boundsEl,
        obstacles
      });
    });

    // Declarative State Transition Machines (:state-machines)
    const stateMachines = [];
    const smContainerBlocks = extractSexprBlocks(astContent, ':state-machines');
    const smBlocks = smContainerBlocks.length > 0
      ? extractSexprBlocks(smContainerBlocks[0], ':state-machine')
      : extractSexprBlocks(astContent, ':state-machine');

    smBlocks.forEach(smText => {
      const smId = extractSlot.call(null, smText, /:id\s+"([^"]+)"/i) || extractSlot.call(null, smText, /:id\s+([^\s\)]+)/i) || `sm_${stateMachines.length + 1}`;
      const initial = extractSlot.call(null, smText, /:initial\s+"([^"]+)"/i) || extractSlot.call(null, smText, /:initial\s+([^\s\)]+)/i) || 'default';
      const dwell = parseFloat(extractSlot.call(null, smText, /:dwell\s+([\d\.]+)/i) || '0.25');

      // States
      const states = [];
      const stateContainer = extractSexprBlocks(smText, ':states');
      const stateBlocks = stateContainer.length > 0
        ? extractSexprBlocks(stateContainer[0], ':state')
        : extractSexprBlocks(smText, ':state');

      stateBlocks.forEach(stText => {
        const stName = extractSlot.call(null, stText, /:name\s+"([^"]+)"/i) || extractSlot.call(null, stText, /:name\s+([^\s\)]+)/i) || 'state';
        const attrs = Object.create(null);
        const attrBlocks = extractSexprBlocks(stText, ':attr');
        attrBlocks.forEach(atText => {
          const target = extractSlot.call(null, atText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, atText, /:target\s+([^\s\)]+)/i);
          const attr = extractSlot.call(null, atText, /:attr\s+"([^"]+)"/i) || extractSlot.call(null, atText, /:attr\s+([^\s\)]+)/i) || 'fill';
          const val = extractSlot.call(null, atText, /:val\s+"([^"]+)"/i) || extractSlot.call(null, atText, /:val\s+([^\s\)]+)/i);
          if (target && attr) {
            if (!attrs[target]) attrs[target] = Object.create(null);
            attrs[target][attr] = val !== null ? val : '#38bdf8';
          }
        });

        // Emitter sets
        const emitterSets = [];
        const esBlocks = extractSexprBlocks(stText, ':emitter-set');
        esBlocks.forEach(esText => {
          const target = extractSlot.call(null, esText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, esText, /:target\s+([^\s\)]+)/i);
          const speed = parseFloat(extractSlot.call(null, esText, /:speed\s+([\d\.\-]+)/i) || '120');
          const count = parseInt(extractSlot.call(null, esText, /:count\s+(\d+)/i) || '80', 10);
          const gravity = parseFloat(extractSlot.call(null, esText, /:gravity\s+([\d\.\-]+)/i) || '0');
          if (target) {
            emitterSets.push({ target, speed, count, gravity });
          }
        });

        states.push({ name: stName, attrs, emitterSets });
      });

      // Transitions
      const transitions = [];
      const transContainer = extractSexprBlocks(smText, ':transitions');
      const transBlocks = transContainer.length > 0
        ? extractSexprBlocks(transContainer[0], ':transition')
        : extractSexprBlocks(smText, ':transition');

      transBlocks.forEach(trText => {
        const from = extractSlot.call(null, trText, /:from\s+"([^"]+)"/i) || extractSlot.call(null, trText, /:from\s+([^\s\)]+)/i) || '*';
        const to = extractSlot.call(null, trText, /:to\s+"([^"]+)"/i) || extractSlot.call(null, trText, /:to\s+([^\s\)]+)/i);
        const trigger = extractSlot.call(null, trText, /:trigger\s+"([^"]+)"/i) || extractSlot.call(null, trText, /:trigger\s+([^\s\)]+)/i) || 'true';
        const duration = parseFloat(extractSlot.call(null, trText, /:duration\s+([\d\.]+)/i) || '0.5');
        const dwellTime = parseFloat(extractSlot.call(null, trText, /:dwell\s+([\d\.]+)/i) || '0.3');
        if (to) {
          transitions.push({ from, to, trigger, duration, dwellTime });
        }
      });

      stateMachines.push({
        id: smId,
        initial,
        dwellTime: dwell,
        states,
        transitions
      });
    });

    // Live Vector Oscilloscopes (:scope)
    const scopes = [];
    const scopeBlocks = extractSexprBlocks(astContent, ':scope');
    scopeBlocks.forEach(sb => {
      const target = extractQuoted(sb, 'target') || extractSlot.call(null, sb, /:target\s+([^\s\)]+)/i);
      const xExpr = extractQuoted(sb, 'x-expr') || extractQuoted(sb, 'xExpr') || 't';
      const yExpr = extractQuoted(sb, 'y-expr') || extractQuoted(sb, 'yExpr') || '0';
      const samplesStr = extractSlot.call(null, sb, /:samples\s+(\d+)/i);
      const samples = samplesStr ? Math.max(8, Math.min(2048, parseInt(samplesStr, 10))) : 96;
      const xrMatch = sb.match(/:x-?range\s*\(\s*([\d\.\-]+)\s+([\d\.\-]+)\s*\)/i);
      const yrMatch = sb.match(/:y-?range\s*\(\s*([\d\.\-]+)\s+([\d\.\-]+)\s*\)/i);
      const plotMatch = sb.match(/:plot\s*\(\s*([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s*\)/i);
      if (target) {
        const sc = {
          target,
          xExpr,
          yExpr,
          samples,
          xRange: xrMatch ? [parseFloat(xrMatch[1]), parseFloat(xrMatch[2])] : [0, 30],
          yRange: yrMatch ? [parseFloat(yrMatch[1]), parseFloat(yrMatch[2])] : [0, 100]
        };
        if (plotMatch) {
          sc.plot = [
            parseFloat(plotMatch[1]),
            parseFloat(plotMatch[2]),
            parseFloat(plotMatch[3]),
            parseFloat(plotMatch[4])
          ];
        }
        scopes.push(sc);
      }
    });

    // Conservation-Law & Energy-Ledger Meters (:ledger)
    const ledgers = [];
    const ledgerBlocks = extractSexprBlocks(astContent, ':ledger');
    ledgerBlocks.forEach(lb => {
      const lid = extractQuoted(lb, 'id') || `ledger_${ledgers.length + 1}`;
      const target = extractQuoted(lb, 'target') || `#${lid}`;
      const unit = extractQuoted(lb, 'unit') || '';
      const maxExpr = extractQuoted(lb, 'max') || '';
      const lx = parseFloat(extractSlot.call(null, lb, /:x\s+([\d\.\-]+)/i) || '40');
      const ly = parseFloat(extractSlot.call(null, lb, /:y\s+([\d\.\-]+)/i) || '400');
      const lw = parseFloat(extractSlot.call(null, lb, /:width\s+([\d\.]+)/i) || '320');
      const lh = parseFloat(extractSlot.call(null, lb, /:height\s+([\d\.]+)/i) || '20');
      const termBlocks = extractSexprBlocks(lb, ':label');
      const terms = [];
      termBlocks.forEach(tb => {
        const label = extractQuoted(tb, 'label') || 'Term';
        const expr = extractQuoted(tb, 'expr') || '0';
        const color = extractQuoted(tb, 'color') || '#38bdf8';
        terms.push({ label, expr, color });
      });
      if (terms.length > 0) {
        ledgers.push({ id: lid, target, unit, maxExpr, x: lx, y: ly, width: lw, height: lh, terms });
      }
    });

    // Cartridge Feature & UI Controls (:controls (:arrow-step :off) ... or plist)
    let controls = null;
    const controlsBlocks = extractSexprBlocks(astContent, ':controls');
    if (controlsBlocks.length > 0) {
      controls = {};
      controlsBlocks.forEach(cb => {
        const pairRe = /\(\s*:([a-zA-Z0-9_-]+)\s+(:on|:off|:true|:false|on|off|true|false)\s*\)/gi;
        let pm;
        while ((pm = pairRe.exec(cb)) !== null) {
          const flag = pm[1].toLowerCase();
          const tok = pm[2].toLowerCase();
          controls[flag] = (tok === ':on' || tok === 'on' || tok === ':true' || tok === 'true');
        }
        const plistBody = cb.replace(/^\(\s*:controls\b/i, '').replace(/\([^\)]*\)/g, ' ');
        const plistRe = /:([a-zA-Z0-9_-]+)\s+(:on|:off|:true|:false|on|off|true|false)(?=[\s)]|$)/gi;
        let plm;
        while ((plm = plistRe.exec(plistBody)) !== null) {
          const flag = plm[1].toLowerCase();
          const tok = plm[2].toLowerCase();
          controls[flag] = (tok === ':on' || tok === 'on' || tok === ':true' || tok === 'true');
        }
      });
      if (Object.keys(controls).length === 0) controls = null;
    }

    // Declarative 3D Camera Viewpoint Stops (:camera-stops ((:stop :id ... :aliases ... :yaw ... :pitch ... :scale ... :t ... :toast ...)))
    let cameraStops = null;
    const camStopBlocks = extractSexprBlocks(astContent, ':camera-stops');
    if (camStopBlocks.length > 0) {
      const stops = [];
      const stopForms = extractSexprBlocks(camStopBlocks[0], ':stop');
      stopForms.forEach(st => {
        const sid = extractQuoted(st, 'id') || extractSlot.call(null, st, /:id\s+([^\s\)]+)/i);
        if (!sid) return;
        const rawAliases = extractQuoted(st, 'aliases') || '';
        const aliases = rawAliases
          ? rawAliases.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
          : [];
        const yawStr = extractSlot.call(null, st, /:yaw\s+([\d\.\-]+)/i);
        const pitchStr = extractSlot.call(null, st, /:pitch\s+([\d\.\-]+)/i);
        const scaleStr = extractSlot.call(null, st, /:scale\s+([\d\.\-]+)/i);
        const tStr = extractSlot.call(null, st, /:t\s+([\d\.\-]+)/i);
        const toast = extractQuoted(st, 'toast') || '';
        stops.push({
          id: sid.toLowerCase(),
          aliases,
          yaw: yawStr !== null ? parseFloat(yawStr) : 0,
          pitch: pitchStr !== null ? parseFloat(pitchStr) : 0,
          scale: scaleStr !== null ? parseFloat(scaleStr) : 1.0,
          t: tStr !== null ? parseFloat(tStr) : undefined,
          toast
        });
      });
      if (stops.length > 0) cameraStops = stops;
    }

    // Declarative Guided Quest Missions (:quests :title ... (:missions ((:mission ... (:questions ((:q ...)))))))
    let quests = null;
    const questBlocks = extractSexprBlocks(astContent, ':quests');
    if (questBlocks.length > 0) {
      const qb = questBlocks[0];
      const missionsBlocks = extractSexprBlocks(qb, ':missions');
      const headerOnly = missionsBlocks.length > 0 ? qb.replace(missionsBlocks[0], '') : qb;
      const qTitle = extractQuoted(headerOnly, 'title') || '3D Explorer Quest Started!';
      const completionTitle = extractQuoted(headerOnly, 'completion-title') || 'QUEST COMPLETE!';
      const completionDesc = extractQuoted(headerOnly, 'completion-desc') || 'Congratulations! You have completed every mission in this scene.';
      const feedbackWrong = extractQuoted(headerOnly, 'feedback-wrong') || 'Key Insight:';
      const correctToast = extractQuoted(headerOnly, 'correct-toast') || '⭐ Correct! +100 Points';
      const wrongToast = extractQuoted(headerOnly, 'wrong-toast') || 'Notice: Review the explanation below';

      const missionForms = extractSexprBlocks(missionsBlocks.length > 0 ? missionsBlocks[0] : qb, ':mission');
      const missions = [];
      missionForms.forEach((mb, mIdx) => {
        const qSubBlocks = extractSexprBlocks(mb, ':questions');
        const mHeader = qSubBlocks.length > 0 ? mb.replace(qSubBlocks[0], '') : mb;
        const mid = extractQuoted(mHeader, 'id') || `mission_${mIdx + 1}`;
        const mTitle = extractQuoted(mHeader, 'title') || `Mission ${mIdx + 1}`;
        const mDesc = extractQuoted(mHeader, 'desc') || '';
        const tStr = extractSlot.call(null, mHeader, /:t\s+([\d\.\-]+)/i);
        const yawStr = extractSlot.call(null, mHeader, /:yaw\s+([\d\.\-]+)/i);
        const pitchStr = extractSlot.call(null, mHeader, /:pitch\s+([\d\.\-]+)/i);
        const scaleStr = extractSlot.call(null, mHeader, /:scale\s+([\d\.\-]+)/i);
        const hasCam = yawStr !== null || pitchStr !== null || scaleStr !== null;

        const qForms = extractSexprBlocks(qSubBlocks.length > 0 ? qSubBlocks[0] : mb, ':q');
        const questionPool = [];
        qForms.forEach(qf => {
          const prompt = extractQuoted(qf, 'prompt') || '';
          const ansMatch = qf.match(/:answer\s+(\d+)/i);
          const explanation = extractQuoted(qf, 'explanation') || '';
          const options = [];
          const optIdx = qf.indexOf(':options');
          if (optIdx !== -1) {
            const sParen = qf.indexOf('(', optIdx);
            if (sParen !== -1) {
              let depth = 0;
              let inStr = false;
              let eParen = -1;
              for (let i = sParen; i < qf.length; i++) {
                const ch = qf[i];
                if (ch === '"' && (i === 0 || qf[i - 1] !== '\\')) inStr = !inStr;
                else if (!inStr) {
                  if (ch === '(') depth++;
                  else if (ch === ')') {
                    depth--;
                    if (depth === 0) { eParen = i; break; }
                  }
                }
              }
              if (eParen !== -1) {
                const inside = qf.slice(sParen + 1, eParen);
                const optRe = /"((?:[^"\\]|\\.)*)"/g;
                let om;
                while ((om = optRe.exec(inside)) !== null) {
                  options.push(om[1].replace(/\\"/g, '"'));
                }
              }
            }
          }
          if (prompt && options.length > 0) {
            questionPool.push({
              question: prompt,
              options,
              correct: ansMatch ? parseInt(ansMatch[1], 10) : 0,
              explanation
            });
          }
        });

        if (questionPool.length > 0) {
          missions.push({
            id: mid,
            targetT: tStr !== null ? parseFloat(tStr) : 0,
            cam: hasCam ? {
              yaw: yawStr !== null ? parseFloat(yawStr) : 0,
              pitch: pitchStr !== null ? parseFloat(pitchStr) : 0,
              scale: scaleStr !== null ? parseFloat(scaleStr) : 1.0
            } : null,
            title: mTitle,
            desc: mDesc,
            questionPool
          });
        }
      });

      if (missions.length > 0) {
        quests = {
          title: qTitle,
          completionTitle,
          completionDesc,
          feedbackWrong,
          correctToast,
          wrongToast,
          missions
        };
      }
    }

    // Declarative Player AST Skill activations (:use-skill "skill-id" :param val ...)
    const skills = [];
    const useSkillBlocks = extractSexprBlocks(astContent, ':use-skill');
    useSkillBlocks.forEach(sb => {
      const idMatch = sb.match(/^\(\s*:use-skill\s+"([^"]+)"/i) || sb.match(/:id\s+"([^"]+)"/i);
      const skillId = idMatch ? idMatch[1] : null;
      if (!skillId) return;
      const params = {};
      const attrRe = /:([a-zA-Z0-9_-]+)\s+("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)/gi;
      let am;
      while ((am = attrRe.exec(sb)) !== null) {
        const k = am[1];
        if (k === 'id' || k === 'use-skill') continue;
        const raw = am[2];
        if (raw.startsWith('"')) params[k] = raw.slice(1, -1).replace(/\\([\\"])/g, '$1');
        else if (raw === 'true') params[k] = true;
        else if (raw === 'false') params[k] = false;
        else params[k] = Number(raw);
      }
      skills.push({ id: skillId, params });
    });

    // Helper for extracting string list slots like :frames ("#f0" "#f1") or :palette ("#000" "#fff")
    const extractStringList = (block, slotName) => {
      const re = new RegExp(`:${slotName}\\s*\\(`, 'i');
      const m = re.exec(block);
      if (!m) return [];
      const sParen = m.index + m[0].length - 1;
      let depth = 0;
      let inStr = false;
      let eParen = -1;
      for (let i = sParen; i < block.length; i++) {
        const ch = block[i];
        if (ch === '"' && (i === 0 || block[i - 1] !== '\\')) inStr = !inStr;
        else if (!inStr) {
          if (ch === '(') depth++;
          else if (ch === ')') {
            depth--;
            if (depth === 0) { eParen = i; break; }
          }
        }
      }
      if (eParen === -1) return [];
      const inside = block.slice(sParen + 1, eParen);
      const items = [];
      const itemRe = /"((?:[^"\\]|\\.)*)"/g;
      let im;
      while ((im = itemRe.exec(inside)) !== null) {
        items.push(im[1].replace(/\\"/g, '"'));
      }
      return items;
    };

    // 1. Typed Entity Pools (:entity-pool)
    const entityPools = [];
    const poolBlocks = extractSexprBlocks(astContent, ':entity-pool');
    poolBlocks.forEach((pb, idx) => {
      const pid = extractQuoted(pb, 'id') || `pool_${idx + 1}`;
      const sym = extractQuoted(pb, 'symbol');
      const container = extractQuoted(pb, 'container') || extractQuoted(pb, 'target');
      const cap = extractSlotValue(pb, 'capacity');
      const width = extractSlotValue(pb, 'width');
      const height = extractSlotValue(pb, 'height');
      const radius = extractSlotValue(pb, 'radius');
      const gravity = extractSlotValue(pb, 'gravity');
      const drag = extractSlotValue(pb, 'drag');
      const bounds = extractQuoted(pb, 'bounds');
      const boundsRect = extractQuoted(pb, 'bounds-rect') || extractQuoted(pb, 'boundsRect');
      const ttl = extractSlotValue(pb, 'ttl');
      const hp = extractSlotValue(pb, 'hp');
      const autoSpawnRate = extractSlotValue(pb, 'auto-spawn-rate');
      const initialCount = extractSlotValue(pb, 'initial-count');
      const spawnX = extractSlotValue(pb, 'spawn-x');
      const spawnY = extractSlotValue(pb, 'spawn-y');
      const spawnVx = extractSlotValue(pb, 'spawn-vx');
      const spawnVy = extractSlotValue(pb, 'spawn-vy');
      const spawnJitterX = extractSlotValue(pb, 'spawn-jitter-x');
      const spawnJitterY = extractSlotValue(pb, 'spawn-jitter-y');
      const spawnJitterVx = extractSlotValue(pb, 'spawn-jitter-vx');
      const spawnJitterVy = extractSlotValue(pb, 'spawn-jitter-vy');
      const countVar = extractQuoted(pb, 'count-var') || extractQuoted(pb, 'countVar');
      const fill = extractQuoted(pb, 'fill');
      entityPools.push({
        id: pid,
        ...(sym ? { symbol: sym } : {}),
        ...(container ? { container } : {}),
        ...(typeof cap === 'number' ? { capacity: cap } : {}),
        ...(typeof width === 'number' ? { width } : {}),
        ...(typeof height === 'number' ? { height } : {}),
        ...(typeof radius === 'number' ? { radius } : {}),
        ...(typeof gravity === 'number' ? { gravity } : {}),
        ...(typeof drag === 'number' ? { drag } : {}),
        ...(bounds ? { bounds } : {}),
        ...(boundsRect ? { boundsRect } : {}),
        ...(typeof ttl === 'number' ? { ttl } : {}),
        ...(typeof hp === 'number' ? { hp } : {}),
        ...(typeof autoSpawnRate === 'number' ? { autoSpawnRate } : {}),
        ...(typeof initialCount === 'number' ? { initialCount } : {}),
        ...(spawnX !== undefined ? { spawnX } : {}),
        ...(spawnY !== undefined ? { spawnY } : {}),
        ...(spawnVx !== undefined ? { spawnVx } : {}),
        ...(spawnVy !== undefined ? { spawnVy } : {}),
        ...(typeof spawnJitterX === 'number' ? { spawnJitterX } : {}),
        ...(typeof spawnJitterY === 'number' ? { spawnJitterY } : {}),
        ...(typeof spawnJitterVx === 'number' ? { spawnJitterVx } : {}),
        ...(typeof spawnJitterVy === 'number' ? { spawnJitterVy } : {}),
        ...(countVar ? { countVar } : {}),
        ...(fill ? { fill } : {}),
      });
    });

    // 2. Native Pool Collisions (:collide)
    const collisions = [];
    const collideBlocks = extractSexprBlocks(astContent, ':collide');
    collideBlocks.forEach((cb) => {
      const a = extractQuoted(cb, 'a');
      if (!a) return;
      const b = extractQuoted(cb, 'b');
      const target = extractQuoted(cb, 'target');
      const bX = extractSlotValue(cb, 'b-x');
      const bY = extractSlotValue(cb, 'b-y');
      const bR = extractSlotValue(cb, 'b-r');
      const bW = extractSlotValue(cb, 'b-w');
      const bH = extractSlotValue(cb, 'b-h');
      const shape = extractQuoted(cb, 'shape');
      const despawnA = extractSlotValue(cb, 'despawn-a');
      const despawnB = extractSlotValue(cb, 'despawn-b');
      const damageA = extractSlotValue(cb, 'damage-a');
      const damageB = extractSlotValue(cb, 'damage-b');
      const incVar = extractQuoted(cb, 'inc-var') || extractQuoted(cb, 'score-var');
      const delta = extractSlotValue(cb, 'delta');
      const setVar = extractQuoted(cb, 'set-var');
      const setVal = extractSlotValue(cb, 'set-val');
      const spawnPool = extractQuoted(cb, 'spawn-pool');
      const sound = extractSlotValue(cb, 'sound');
      const clipPlay = extractQuoted(cb, 'clip-play');
      collisions.push({
        a,
        ...(b ? { b } : {}),
        ...(target ? { target } : {}),
        ...(bX !== undefined ? { bX } : {}),
        ...(bY !== undefined ? { bY } : {}),
        ...(typeof bR === 'number' ? { bR } : {}),
        ...(typeof bW === 'number' ? { bW } : {}),
        ...(typeof bH === 'number' ? { bH } : {}),
        ...(shape ? { shape } : {}),
        ...(despawnA === true ? { despawnA: true } : {}),
        ...(despawnB === true ? { despawnB: true } : {}),
        ...(typeof damageA === 'number' ? { damageA } : {}),
        ...(typeof damageB === 'number' ? { damageB } : {}),
        ...(incVar ? { incVar } : {}),
        ...(typeof delta === 'number' ? { delta } : {}),
        ...(setVar ? { setVar } : {}),
        ...(setVal !== undefined ? { setVal } : {}),
        ...(spawnPool ? { spawnPool } : {}),
        ...(sound !== undefined ? { sound: String(sound) } : {}),
        ...(clipPlay ? { clipPlay } : {}),
      });
    });

    // 3. 2D Tilemap / Cellular Automata Grids (:grid)
    const grids = [];
    const gridBlocks = extractSexprBlocks(astContent, ':grid');
    gridBlocks.forEach((gb, idx) => {
      const gid = extractQuoted(gb, 'id') || `grid_${idx + 1}`;
      const target = extractQuoted(gb, 'target') || extractQuoted(gb, 'container');
      const cols = extractSlotValue(gb, 'cols');
      const rows = extractSlotValue(gb, 'rows');
      const cellW = extractSlotValue(gb, 'cell-w');
      const cellH = extractSlotValue(gb, 'cell-h');
      const x = extractSlotValue(gb, 'x');
      const y = extractSlotValue(gb, 'y');
      const gap = extractSlotValue(gb, 'gap');
      const rx = extractSlotValue(gb, 'rx');
      const stroke = extractQuoted(gb, 'stroke');
      const palette = extractStringList(gb, 'palette');
      const symbols = extractStringList(gb, 'symbols');
      const initial = extractQuoted(gb, 'initial');
      const rule = extractQuoted(gb, 'rule');
      const stepHz = extractSlotValue(gb, 'step-hz');
      const wrap = extractSlotValue(gb, 'wrap');
      const interactive = extractSlotValue(gb, 'interactive');
      const countVar = extractQuoted(gb, 'count-var') || extractQuoted(gb, 'countVar');
      grids.push({
        id: gid,
        ...(target ? { target } : {}),
        cols: typeof cols === 'number' ? cols : 16,
        rows: typeof rows === 'number' ? rows : 10,
        ...(typeof cellW === 'number' ? { cellW } : {}),
        ...(typeof cellH === 'number' ? { cellH } : {}),
        ...(typeof x === 'number' ? { x } : {}),
        ...(typeof y === 'number' ? { y } : {}),
        ...(typeof gap === 'number' ? { gap } : {}),
        ...(typeof rx === 'number' ? { rx } : {}),
        ...(stroke ? { stroke } : {}),
        ...(palette.length > 0 ? { palette } : {}),
        ...(symbols.length > 0 ? { symbols } : {}),
        ...(initial !== null ? { initial } : {}),
        ...(rule ? { rule } : {}),
        ...(typeof stepHz === 'number' ? { stepHz } : {}),
        ...(typeof wrap === 'boolean' ? { wrap } : {}),
        ...(interactive === true ? { interactive: true } : {}),
        ...(countVar ? { countVar } : {}),
      });
    });

    // 4. Independent Symbol Timelines (:clip-timeline)
    const clipTimelines = [];
    const clipBlocks = extractSexprBlocks(astContent, ':clip-timeline');
    clipBlocks.forEach((tb, idx) => {
      const cid = extractQuoted(tb, 'id') || `clip_${idx + 1}`;
      const target = extractQuoted(tb, 'target');
      const mode = extractQuoted(tb, 'mode');
      const frames = extractStringList(tb, 'frames');
      const fps = extractSlotValue(tb, 'fps');
      const loop = extractSlotValue(tb, 'loop');
      const autoplay = extractSlotValue(tb, 'autoplay');
      const frameVar = extractQuoted(tb, 'frame-var') || extractQuoted(tb, 'frameVar');
      const playingVar = extractQuoted(tb, 'playing-var') || extractQuoted(tb, 'playingVar');
      clipTimelines.push({
        id: cid,
        ...(target ? { target } : {}),
        ...(mode ? { mode } : {}),
        frames,
        ...(typeof fps === 'number' ? { fps } : {}),
        ...(typeof loop === 'boolean' ? { loop } : {}),
        ...(typeof autoplay === 'boolean' ? { autoplay } : {}),
        ...(frameVar ? { frameVar } : {}),
        ...(playingVar ? { playingVar } : {}),
      });
    });

    // 5. Declarative Interactive Crossword Grids (:crossword)
    const crosswords = [];
    const cwBlocks = extractSexprBlocks(astContent, ':crossword');
    cwBlocks.forEach((cb, idx) => {
      const cwid = extractQuoted(cb, 'id') || `crossword_${idx + 1}`;
      const target = extractQuoted(cb, 'target') || extractQuoted(cb, 'container');
      const cluesTarget = extractQuoted(cb, 'clues-target') || extractQuoted(cb, 'cluesTarget');
      const prefix = extractQuoted(cb, 'prefix');
      const cols = extractSlotValue(cb, 'cols');
      const rows = extractSlotValue(cb, 'rows');
      const cellSize = extractSlotValue(cb, 'cell-size') ?? extractSlotValue(cb, 'cellSize');
      const x = extractSlotValue(cb, 'x');
      const y = extractSlotValue(cb, 'y');
      const viewX = extractSlotValue(cb, 'view-x') ?? extractSlotValue(cb, 'viewX');
      const viewY = extractSlotValue(cb, 'view-y') ?? extractSlotValue(cb, 'viewY');
      const viewW = extractSlotValue(cb, 'view-w') ?? extractSlotValue(cb, 'viewW');
      const viewH = extractSlotValue(cb, 'view-h') ?? extractSlotValue(cb, 'viewH');
      const gap = extractSlotValue(cb, 'gap');
      const rx = extractSlotValue(cb, 'rx');
      const clues = [];
      const clueBlocks = extractSexprBlocks(cb, ':clue');
      clueBlocks.forEach((clb) => {
        const num = extractSlotValue(clb, 'num');
        const dirRaw = extractQuoted(clb, 'dir') || 'across';
        const row = extractSlotValue(clb, 'row');
        const col = extractSlotValue(clb, 'col');
        const answer = (extractQuoted(clb, 'answer') || '').toUpperCase().replace(/[^A-Z]/g, '');
        const hint = extractQuoted(clb, 'hint') || extractQuoted(clb, 'clue') || '';
        if (answer && typeof row === 'number' && typeof col === 'number') {
          clues.push({
            ...(typeof num === 'number' ? { num } : {}),
            dir: dirRaw.toLowerCase() === 'down' ? 'down' : 'across',
            row,
            col,
            answer,
            hint
          });
        }
      });
      if (clues.length > 0) {
        crosswords.push({
          id: cwid,
          ...(target ? { target } : {}),
          ...(cluesTarget ? { cluesTarget } : {}),
          ...(prefix ? { prefix } : {}),
          ...(typeof cols === 'number' ? { cols } : {}),
          ...(typeof rows === 'number' ? { rows } : {}),
          ...(typeof cellSize === 'number' ? { cellSize } : {}),
          ...(typeof x === 'number' ? { x } : {}),
          ...(typeof y === 'number' ? { y } : {}),
          ...(typeof viewX === 'number' ? { viewX } : {}),
          ...(typeof viewY === 'number' ? { viewY } : {}),
          ...(typeof viewW === 'number' ? { viewW } : {}),
          ...(typeof viewH === 'number' ? { viewH } : {}),
          ...(typeof gap === 'number' ? { gap } : {}),
          ...(typeof rx === 'number' ? { rx } : {}),
          clues
        });
      }
    });

    // 6. Declarative Drag-and-Drop Match / Label / Sort Boards (:match-board)
    const matchBoards = [];
    const mbBlocks = extractSexprBlocks(astContent, ':match-board');
    mbBlocks.forEach((mb, idx) => {
      const mbid = extractQuoted(mb, 'id') || `match_board_${idx + 1}`;
      const zonesTarget = extractQuoted(mb, 'zones-target') || extractQuoted(mb, 'zonesTarget') || extractQuoted(mb, 'target');
      const trayTarget = extractQuoted(mb, 'tray-target') || extractQuoted(mb, 'trayTarget');
      const prefix = extractQuoted(mb, 'prefix');
      const modeRaw = (extractQuoted(mb, 'mode') || 'match').toLowerCase();
      const mode = modeRaw === 'bucket' || modeRaw === 'sort' ? 'bucket' : (modeRaw === 'order' ? 'order' : 'match');
      const instantCheckRaw = extractSlotValue(mb, 'instant-check') ?? extractSlotValue(mb, 'instantCheck');
      const snapBackRaw = extractSlotValue(mb, 'snap-back') ?? extractSlotValue(mb, 'snapBack');
      const shuffleRaw = extractSlotValue(mb, 'shuffle');
      const itemW = extractSlotValue(mb, 'item-w') ?? extractSlotValue(mb, 'itemW');
      const itemH = extractSlotValue(mb, 'item-h') ?? extractSlotValue(mb, 'itemH');
      const zoneW = extractSlotValue(mb, 'zone-w') ?? extractSlotValue(mb, 'zoneW');
      const zoneH = extractSlotValue(mb, 'zone-h') ?? extractSlotValue(mb, 'zoneH');
      const rx = extractSlotValue(mb, 'rx');

      const zones = [];
      extractSexprBlocks(mb, ':zone').forEach((zb, zIdx) => {
        const zid = extractQuoted(zb, 'id') || `zone_${zIdx + 1}`;
        const label = extractQuoted(zb, 'label') || '';
        const accept = extractQuoted(zb, 'accept') || extractQuoted(zb, 'group') || zid;
        const el = extractQuoted(zb, 'el') || extractQuoted(zb, 'selector');
        const zx = extractSlotValue(zb, 'x');
        const zy = extractSlotValue(zb, 'y');
        const zw = extractSlotValue(zb, 'w') ?? extractSlotValue(zb, 'width');
        const zh = extractSlotValue(zb, 'h') ?? extractSlotValue(zb, 'height');
        const cap = extractSlotValue(zb, 'capacity');
        const hint = extractQuoted(zb, 'hint') || '';
        const color = extractQuoted(zb, 'color') || '';
        if (typeof zx === 'number' && typeof zy === 'number') {
          zones.push({
            id: zid,
            label,
            accept,
            x: zx,
            y: zy,
            ...(typeof zw === 'number' ? { w: zw } : {}),
            ...(typeof zh === 'number' ? { h: zh } : {}),
            ...(typeof cap === 'number' ? { capacity: cap } : {}),
            ...(el ? { el } : {}),
            ...(hint ? { hint } : {}),
            ...(color ? { color } : {})
          });
        }
      });

      const items = [];
      extractSexprBlocks(mb, ':item').forEach((ib, iIdx) => {
        const iid = extractQuoted(ib, 'id') || `item_${iIdx + 1}`;
        const label = extractQuoted(ib, 'label') || iid;
        const group = extractQuoted(ib, 'group') || extractQuoted(ib, 'accept') || iid;
        const el = extractQuoted(ib, 'el') || extractQuoted(ib, 'selector');
        const ix = extractSlotValue(ib, 'x');
        const iy = extractSlotValue(ib, 'y');
        const iw = extractSlotValue(ib, 'w') ?? extractSlotValue(ib, 'width');
        const ih = extractSlotValue(ib, 'h') ?? extractSlotValue(ib, 'height');
        const hint = extractQuoted(ib, 'hint') || '';
        const color = extractQuoted(ib, 'color') || '';
        if (typeof ix === 'number' && typeof iy === 'number') {
          items.push({
            id: iid,
            label,
            group,
            x: ix,
            y: iy,
            ...(typeof iw === 'number' ? { w: iw } : {}),
            ...(typeof ih === 'number' ? { h: ih } : {}),
            ...(el ? { el } : {}),
            ...(hint ? { hint } : {}),
            ...(color ? { color } : {})
          });
        }
      });

      if (zones.length > 0 && items.length > 0) {
        matchBoards.push({
          id: mbid,
          ...(zonesTarget ? { zonesTarget } : {}),
          ...(trayTarget ? { trayTarget } : {}),
          ...(prefix ? { prefix } : {}),
          mode,
          ...(instantCheckRaw !== undefined ? { instantCheck: instantCheckRaw === true || instantCheckRaw === 'true' || instantCheckRaw === 1 } : {}),
          ...(snapBackRaw !== undefined ? { snapBack: !(snapBackRaw === false || snapBackRaw === 'false' || snapBackRaw === 0) } : {}),
          ...(shuffleRaw !== undefined ? { shuffle: shuffleRaw === true || shuffleRaw === 'true' || shuffleRaw === 1 } : {}),
          ...(typeof itemW === 'number' ? { itemW } : {}),
          ...(typeof itemH === 'number' ? { itemH } : {}),
          ...(typeof zoneW === 'number' ? { zoneW } : {}),
          ...(typeof zoneH === 'number' ? { zoneH } : {}),
          ...(typeof rx === 'number' ? { rx } : {}),
          zones,
          items
        });
      }
    });

    // 7. Declarative Spring-Terminal Electronic Circuit Lab (:circuit-lab)
    const circuitLabs = [];
    const clBlocks = extractSexprBlocks(astContent, ':circuit-lab');
    clBlocks.forEach((clb, idx) => {
      const clId = extractQuoted(clb, 'id') || `circuit_lab_${idx + 1}`;
      const terminalsTarget = extractQuoted(clb, 'terminals-target') || extractQuoted(clb, 'terminalsTarget') || '#cl-terminals-root';
      const wiresTarget = extractQuoted(clb, 'wires-target') || extractQuoted(clb, 'wiresTarget') || '#cl-wires-root';
      const icSocketTarget = extractQuoted(clb, 'ic-socket-target') || extractQuoted(clb, 'icSocketTarget') || '#cl-ic-socket-root';
      const checklistTarget = extractQuoted(clb, 'checklist-target') || extractQuoted(clb, 'checklistTarget') || '#cl-checklist-root';
      const prefix = extractQuoted(clb, 'prefix') || 'cl';

      const views = [];
      extractSexprBlocks(clb, ':view').forEach((vb, vIdx) => {
        const vid = extractQuoted(vb, 'id') || `view_${vIdx + 1}`;
        const label = extractQuoted(vb, 'label') || vid;
        const vx = extractSlotValue(vb, 'x');
        const vy = extractSlotValue(vb, 'y');
        const vw = extractSlotValue(vb, 'w') ?? extractSlotValue(vb, 'width');
        const vh = extractSlotValue(vb, 'h') ?? extractSlotValue(vb, 'height');
        if (typeof vx === 'number' && typeof vy === 'number' && typeof vw === 'number' && typeof vh === 'number') {
          views.push({ id: vid, label, x: vx, y: vy, w: vw, h: vh });
        }
      });

      const terminals = [];
      extractSexprBlocks(clb, ':terminal').forEach((tb, tIdx) => {
        const tid = extractQuoted(tb, 'id') || String(tIdx + 1);
        const label = extractQuoted(tb, 'label') || tid;
        const part = extractQuoted(tb, 'part') || 'misc';
        const color = extractQuoted(tb, 'color') || '#f59e0b';
        const tx = extractSlotValue(tb, 'x');
        const ty = extractSlotValue(tb, 'y');
        if (typeof tx === 'number' && typeof ty === 'number') {
          terminals.push({ id: tid, label, part, color, x: tx, y: ty });
        }
      });

      const stations = [];
      extractSexprBlocks(clb, ':station').forEach((sb, sIdx) => {
        const khz = extractSlotValue(sb, 'khz');
        const name = extractQuoted(sb, 'name') || `Station ${sIdx + 1}`;
        const freq = extractSlotValue(sb, 'freq');
        const pattern = extractQuoted(sb, 'pattern') || 'chime';
        if (typeof khz === 'number') {
          stations.push({ khz, name, freq: typeof freq === 'number' ? freq : 523.25, pattern });
        }
      });

      const ics = [];
      extractSexprBlocks(clb, ':ic').forEach((ib, iIdx) => {
        const icId = extractQuoted(ib, 'id') || `ic_${iIdx + 1}`;
        const name = extractQuoted(ib, 'name') || icId.toUpperCase();
        const subtitle = extractQuoted(ib, 'subtitle') || '';
        const family = extractQuoted(ib, 'family') || 'timer';
        const pins = extractSlotValue(ib, 'pins');
        const pinoutStr = extractQuoted(ib, 'pinout') || '';
        const pinout = pinoutStr.split(',').map(s => s.trim()).filter(Boolean);
        const desc = extractQuoted(ib, 'desc') || '';
        ics.push({
          id: icId,
          name,
          subtitle,
          family,
          pins: typeof pins === 'number' ? pins : (pinout.length || 8),
          pinout,
          desc
        });
      });

      const projects = [];
      extractSexprBlocks(clb, ':project').forEach((pb, pIdx) => {
        const pid = extractQuoted(pb, 'id') || `p${pIdx + 1}`;
        const num = extractSlotValue(pb, 'num');
        const pTitle = extractQuoted(pb, 'title') || `Project ${pIdx + 1}`;
        const pMode = extractQuoted(pb, 'mode') || 'radio';
        const pAc = extractSlotValue(pb, 'ac');
        const pIc = extractQuoted(pb, 'ic') || '';
        const wiresStr = extractQuoted(pb, 'wires') || '';
        const wires = wiresStr.split(',').map(s => s.trim()).filter(Boolean).map(pair => {
          const [a, b] = pair.split('-').map(x => x.trim());
          return (a && b) ? [a, b] : null;
        }).filter(Boolean);
        const hint = extractQuoted(pb, 'hint') || '';
        const focusView = extractQuoted(pb, 'view') || '';
        projects.push({
          id: pid,
          num: typeof num === 'number' ? num : (pIdx + 1),
          title: pTitle,
          mode: pMode,
          ac: pAc === 1 || pAc === true || pAc === 'true' ? 1 : 0,
          ...(pIc ? { ic: pIc } : {}),
          wires,
          hint,
          ...(focusView ? { view: focusView } : {})
        });
      });

      if (terminals.length > 0) {
        circuitLabs.push({ id: clId, terminalsTarget, wiresTarget, icSocketTarget, checklistTarget, prefix, views, terminals, stations, ics, projects });
      }
    });

    // 8. Declarative Isometric 3D Brick Builder (:brick-builder)
    const brickBuilders = [];
    const bbBlocks = extractSexprBlocks(astContent, ':brick-builder');
    bbBlocks.forEach((bbb, idx) => {
      const bbId = extractQuoted(bbb, 'id') || `brick_builder_${idx + 1}`;
      const target = extractQuoted(bbb, 'target') || '#brick-builder-root';
      const prefix = extractQuoted(bbb, 'prefix') || 'bb';
      const cols = extractSlotValue(bbb, 'cols');
      const rows = extractSlotValue(bbb, 'rows');
      const maxZ = extractSlotValue(bbb, 'max-z') ?? extractSlotValue(bbb, 'maxZ');
      const originX = extractSlotValue(bbb, 'origin-x') ?? extractSlotValue(bbb, 'originX');
      const originY = extractSlotValue(bbb, 'origin-y') ?? extractSlotValue(bbb, 'originY');
      const tileW = extractSlotValue(bbb, 'tile-w') ?? extractSlotValue(bbb, 'tileW');
      const tileH = extractSlotValue(bbb, 'tile-h') ?? extractSlotValue(bbb, 'tileH');
      const layerH = extractSlotValue(bbb, 'layer-h') ?? extractSlotValue(bbb, 'layerH');
      const initialPreset = extractQuoted(bbb, 'initial-preset') || extractQuoted(bbb, 'initialPreset') || '';

      const presets = [];
      extractSexprBlocks(bbb, ':preset').forEach((pb, pIdx) => {
        const pid = extractQuoted(pb, 'id') || `preset_${pIdx + 1}`;
        const label = extractQuoted(pb, 'label') || pid;
        const bricksStr = extractQuoted(pb, 'bricks') || '';
        const bricks = bricksStr.split(';').map(s => s.trim()).filter(Boolean).map(entry => {
          const parts = entry.split(',').map(x => x.trim());
          if (parts.length < 5) return null;
          return {
            type: parts[0],
            color: parts[1],
            gx: Number(parts[2]) || 0,
            gy: Number(parts[3]) || 0,
            gz: Number(parts[4]) || 0,
            rot: Number(parts[5]) || 0
          };
        }).filter(Boolean);
        presets.push({ id: pid, label, bricks });
      });

      brickBuilders.push({
        id: bbId,
        target,
        prefix,
        cols: typeof cols === 'number' ? cols : 8,
        rows: typeof rows === 'number' ? rows : 8,
        maxZ: typeof maxZ === 'number' ? maxZ : 18,
        originX: typeof originX === 'number' ? originX : 0,
        originY: typeof originY === 'number' ? originY : 34,
        tileW: typeof tileW === 'number' ? tileW : 20,
        tileH: typeof tileH === 'number' ? tileH : 10,
        layerH: typeof layerH === 'number' ? layerH : 7.2,
        ...(initialPreset ? { initialPreset } : {}),
        presets
      });
    });

    // Declarative Shared Empty Primitive Shapes (:shapes ((:use-shape "card" :id "c1" ...))) or top-level (:use-shape ...)
    const shapes = [];
    const shapeBlocks = extractSexprBlocks(astContent, ':use-shape');
    shapeBlocks.forEach((sb) => {
      const posKindM = sb.match(/^\(\s*:use-shape\s+"([^"]+)"/i);
      const kind = (posKindM ? posKindM[1] : (extractQuoted(sb, 'kind') || extractQuoted(sb, 'shape') || '')).trim().toLowerCase();
      if (!kind) return;
      const entry = { kind };
      const setStr = (prop, ...keys) => {
        for (const k of keys) {
          const v = extractQuoted(sb, k);
          if (v !== null && v !== undefined && v !== '') {
            entry[prop] = v;
            return;
          }
        }
      };
      const setNum = (prop, ...keys) => {
        for (const k of keys) {
          const v = extractSlotValue(sb, k);
          if (typeof v === 'number' && Number.isFinite(v)) {
            entry[prop] = v;
            return;
          }
        }
      };
      const setBool = (prop, ...keys) => {
        for (const k of keys) {
          const re = new RegExp(`:${k}\\s+(true|false)\\b`, 'i');
          const m = sb.match(re);
          if (m) {
            entry[prop] = m[1].toLowerCase() === 'true';
            return;
          }
        }
      };
      setStr('id', 'id');
      setStr('target', 'target');
      setStr('fill', 'fill');
      setStr('stroke', 'stroke');
      setStr('dash', 'dash', 'stroke-dasharray');
      setStr('label', 'label');
      setStr('labelFill', 'label-fill', 'labelFill');
      setStr('headerFill', 'header-fill', 'headerFill');
      setStr('ringStroke', 'ring-stroke', 'ringStroke');
      setStr('nucleusFill', 'nucleus-fill', 'nucleusFill');
      setStr('nucleusStroke', 'nucleus-stroke', 'nucleusStroke');
      setStr('mode', 'mode');
      setStr('tail', 'tail');
      setStr('className', 'class', 'className');
      setStr('pedagogical', 'pedagogical', 'data-pedagogical');
      setStr('cursor', 'cursor');
      setStr('rank', 'rank');
      setStr('suit', 'suit');
      setStr('pipFill', 'pip-fill', 'pipFill');
      setStr('backFill', 'back-fill', 'backFill');
      setStr('backStroke', 'back-stroke', 'backStroke');
      setStr('value', 'value');
      setStr('currency', 'currency');
      setStr('rimFill', 'rim-fill', 'rimFill');
      setStr('rimStroke', 'rim-stroke', 'rimStroke');
      setStr('accent', 'accent');
      setStr('dataSlot', 'data-slot', 'dataSlot');
      setStr('dataVal', 'data-val', 'dataVal');
      setStr('role', 'role');
      setStr('ariaLabel', 'aria-label', 'ariaLabel');

      setNum('x', 'x');
      setNum('y', 'y');
      setNum('w', 'w', 'width');
      setNum('h', 'h', 'height');
      setNum('r', 'r', 'radius');
      setNum('rx', 'rx');
      setNum('rotate', 'rotate');
      setNum('scale', 'scale');
      setNum('strokeWidth', 'stroke-width', 'strokeWidth');
      setNum('opacity', 'opacity');
      setNum('fillOpacity', 'fill-opacity', 'fillOpacity');
      setNum('strokeOpacity', 'stroke-opacity', 'strokeOpacity');
      setNum('header', 'header');
      setNum('ringTilt', 'ring-tilt', 'ringTilt');
      setNum('shells', 'shells');
      setNum('nucleusR', 'nucleus-r', 'nucleusR');
      setNum('ticks', 'ticks');
      setNum('sides', 'sides');
      setNum('points', 'points');
      setNum('innerR', 'inner-r', 'innerR');
      setNum('angleOffset', 'angle-offset', 'angleOffset');
      setNum('head', 'head');
      setNum('cols', 'cols');
      setNum('rows', 'rows');
      setNum('fontSize', 'font-size', 'fontSize');
      setNum('tabindex', 'tabindex');

      setBool('ring', 'ring');
      setBool('rim', 'rim');
      setBool('bolts', 'bolts');
      setBool('faceDown', 'face-down', 'faceDown');

      shapes.push(entry);
    });

    // Declarative Zero-GC Motion Primitives (:motions ((:use-motion "orbit" :id "m1" ...))) or top-level (:use-motion ...)
    const motions = [];
    const motionBlocks = extractSexprBlocks(astContent, ':use-motion');
    motionBlocks.forEach((mb) => {
      const posKindM = mb.match(/^\(\s*:use-motion\s+"([^"]+)"/i);
      const kind = (posKindM ? posKindM[1] : (extractQuoted(mb, 'kind') || extractQuoted(mb, 'motion') || '')).trim().toLowerCase();
      if (!kind) return;
      const entry = { kind };
      const setStr = (prop, ...keys) => {
        for (const k of keys) {
          const v = extractQuoted(mb, k);
          if (v !== null && v !== '') { entry[prop] = v; return; }
        }
      };
      const setNum = (prop, ...keys) => {
        for (const k of keys) {
          const m = mb.match(new RegExp(`:${k}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i'));
          if (m) {
            const n = Number(m[1]);
            if (Number.isFinite(n)) { entry[prop] = n; return; }
          }
        }
      };
      const setBool = (prop, ...keys) => {
        for (const k of keys) {
          const m = mb.match(new RegExp(`:${k}\\s+(true|false)\\b`, 'i'));
          if (m) { entry[prop] = m[1].toLowerCase() === 'true'; return; }
        }
      };
      setStr('id', 'id'); setStr('target', 'target'); setStr('ease', 'ease'); setStr('waypoints', 'waypoints');
      setStr('whenVar', 'when-var', 'whenVar'); setStr('triggerVar', 'trigger-var', 'triggerVar');
      setStr('centerXVar', 'center-x-var', 'centerXVar'); setStr('centerYVar', 'center-y-var', 'centerYVar');
      setStr('targetXVar', 'target-x-var', 'targetXVar'); setStr('targetYVar', 'target-y-var', 'targetYVar');
      setStr('speedVar', 'speed-var', 'speedVar');
      setStr('dirXVar', 'dir-x-var', 'dirXVar'); setStr('dirYVar', 'dir-y-var', 'dirYVar');
      setStr('var', 'var'); setStr('varX', 'var-x', 'varX'); setStr('varY', 'var-y', 'varY');
      setStr('varAngle', 'var-angle', 'varAngle'); setStr('varVx', 'var-vx', 'varVx'); setStr('varVy', 'var-vy', 'varVy');
      setStr('varBounces', 'var-bounces', 'varBounces'); setStr('varCol', 'var-col', 'varCol'); setStr('varRow', 'var-row', 'varRow');

      setNum('x', 'x'); setNum('y', 'y');
      setNum('x1', 'x1'); setNum('y1', 'y1'); setNum('x2', 'x2'); setNum('y2', 'y2');
      setNum('cx', 'cx'); setNum('cy', 'cy'); setNum('tx', 'tx'); setNum('ty', 'ty');
      setNum('vx', 'vx'); setNum('vy', 'vy');
      setNum('r', 'r'); setNum('rx', 'rx'); setNum('ry', 'ry'); setNum('radius', 'radius');
      setNum('amp', 'amp'); setNum('ampX', 'amp-x', 'ampX'); setNum('ampY', 'amp-y', 'ampY');
      setNum('ampAngle', 'amp-angle', 'ampAngle'); setNum('ampScale', 'amp-scale', 'ampScale');
      setNum('freq', 'freq'); setNum('phase', 'phase');
      setNum('speed', 'speed'); setNum('maxSpeed', 'max-speed', 'maxSpeed');
      setNum('turnRate', 'turn-rate', 'turnRate'); setNum('lambda', 'lambda'); setNum('stopDist', 'stop-dist', 'stopDist');
      setNum('gravity', 'gravity'); setNum('drag', 'drag'); setNum('restitution', 'restitution'); setNum('floorY', 'floor-y', 'floorY');
      setNum('minX', 'min-x', 'minX'); setNum('maxX', 'max-x', 'maxX'); setNum('minY', 'min-y', 'minY'); setNum('maxY', 'max-y', 'maxY');
      setNum('stiffness', 'stiffness'); setNum('damping', 'damping'); setNum('mass', 'mass');
      setNum('duration', 'duration'); setNum('delay', 'delay'); setNum('pause', 'pause');
      setNum('from', 'from'); setNum('to', 'to'); setNum('angle', 'angle'); setNum('scale', 'scale');
      setNum('cols', 'cols'); setNum('rows', 'rows'); setNum('col', 'col', 'start-col'); setNum('row', 'row', 'start-row');
      setNum('cellW', 'cell-w', 'cellW'); setNum('cellH', 'cell-h', 'cellH'); setNum('cellSize', 'cell-size', 'cellSize');
      setNum('originX', 'origin-x', 'originX'); setNum('originY', 'origin-y', 'originY'); setNum('stepTime', 'step-time', 'stepTime');

      setBool('loop', 'loop'); setBool('yoyo', 'yoyo'); setBool('pingPong', 'ping-pong', 'pingPong');
      setBool('wrap', 'wrap'); setBool('faceDir', 'face-dir', 'faceDir'); setBool('faceTangent', 'face-tangent', 'faceTangent');
      setBool('faceTarget', 'face-target', 'faceTarget'); setBool('active', 'active');

      motions.push(entry);
    });

    // Declarative Multi-Channel Adaptive Pattern Tracker (:tracker ...)
    const trackers = [];
    const trackerBlocks = extractSexprBlocks(astContent, ':tracker');
    trackerBlocks.forEach((tb, tIdx) => {
      const parseChan = (cb, cIdx) => {
        const ch = {};
        const setChStr = (prop, ...keys) => {
          for (const k of keys) {
            const v = extractQuoted(cb, k);
            if (v !== null && v !== '') { ch[prop] = v; return; }
          }
        };
        const setChNum = (prop, ...keys) => {
          for (const k of keys) {
            const m = cb.match(new RegExp(`:${k}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i'));
            if (m) {
              const n = Number(m[1]);
              if (Number.isFinite(n)) { ch[prop] = n; return; }
            }
          }
        };
        const posIdM = cb.match(/^\(\s*:channel\s+"([^"]+)"/i);
        if (posIdM) ch.id = posIdM[1];
        setChStr('id', 'id', 'name');
        if (!ch.id) ch.id = `ch-${cIdx}`;
        setChStr('wave', 'wave', 'type', 'inst');
        setChStr('notes', 'notes', 'steps', 'seq');
        setChNum('volume', 'vol', 'volume');
        setChNum('gate', 'gate');
        setChNum('cutoff', 'cutoff');
        setChNum('minIntensity', 'min-intensity', 'minIntensity');
        setChNum('detune', 'detune');
        return ch;
      };

      const entry = {};
      const posIdM = tb.match(/^\(\s*:tracker\s+"([^"]+)"/i);
      if (posIdM) entry.id = posIdM[1];
      const setStr = (prop, ...keys) => {
        for (const k of keys) {
          const v = extractQuoted(tb, k);
          if (v !== null && v !== '') { entry[prop] = v; return; }
        }
      };
      const setNum = (prop, ...keys) => {
        for (const k of keys) {
          const m = tb.match(new RegExp(`:${k}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i'));
          if (m) {
            const n = Number(m[1]);
            if (Number.isFinite(n)) { entry[prop] = n; return; }
          }
        }
      };
      const setBool = (prop, ...keys) => {
        for (const k of keys) {
          const m = tb.match(new RegExp(`:${k}\\s+(true|false)\\b`, 'i'));
          if (m) { entry[prop] = m[1].toLowerCase() === 'true'; return; }
        }
      };

      setStr('id', 'id');
      if (!entry.id) entry.id = `track-${tIdx}`;
      setNum('bpm', 'bpm');
      setNum('stepsPerBeat', 'steps-per-beat', 'stepsPerBeat');
      setNum('swing', 'swing');
      setNum('volume', 'volume', 'vol');
      setBool('loop', 'loop');
      setBool('autoplay', 'autoplay');
      setStr('intensityVar', 'intensity-var', 'intensityVar');
      setStr('tempoVar', 'tempo-var', 'tempoVar');
      setStr('mutedVar', 'muted-var', 'mutedVar');
      setStr('patternVar', 'pattern-var', 'patternVar');
      setStr('order', 'order');

      const patBlocks = extractSexprBlocks(tb, ':pattern');
      if (patBlocks.length > 0) {
        entry.patterns = patBlocks.map((pb, pIdx) => {
          const posPatM = pb.match(/^\(\s*:pattern\s+"([^"]+)"/i);
          const pid = (posPatM ? posPatM[1] : (extractQuoted(pb, 'id') || `P${pIdx}`)) || `P${pIdx}`;
          const chans = extractSexprBlocks(pb, ':channel').map(parseChan);
          return { id: pid, channels: chans };
        });
      } else {
        const directChans = extractSexprBlocks(tb, ':channel').map(parseChan);
        if (directChans.length > 0) {
          entry.channels = directChans;
        }
      }
      trackers.push(entry);
    });

    // Declarative Hybrid WebGL2 / Canvas2D High-Density Raster Coprocessor (:raster-layer ...)
    const rasterLayers = [];
    const rasterBlocks = extractSexprBlocks(astContent, ':raster-layer');
    rasterBlocks.forEach((rb, rIdx) => {
      const entry = {};
      const posIdM = rb.match(/^\(\s*:raster-layer\s+"([^"]+)"/i);
      if (posIdM) entry.id = posIdM[1];
      const setStr = (prop, ...keys) => {
        for (const k of keys) {
          const v = extractQuoted(rb, k);
          if (v !== null && v !== '') { entry[prop] = v; return; }
        }
      };
      const setNum = (prop, ...keys) => {
        for (const k of keys) {
          const m = rb.match(new RegExp(`:${k}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i'));
          if (m) {
            const n = Number(m[1]);
            if (Number.isFinite(n)) { entry[prop] = n; return; }
          }
        }
      };

      setStr('id', 'id');
      if (!entry.id) entry.id = `raster-${rIdx}`;
      setStr('mode', 'mode');
      setStr('preset', 'preset');
      setStr('presetVar', 'preset-var', 'presetVar');
      setStr('modeVar', 'mode-var', 'modeVar');
      setStr('z', 'z');
      setStr('opacityVar', 'opacity-var', 'opacityVar');
      setStr('countVar', 'count-var', 'countVar');
      setStr('speedVar', 'speed-var', 'speedVar');
      setStr('uniforms', 'uniforms');
      setStr('palette', 'palette');
      setStr('glsl', 'glsl');
      setStr('blend', 'blend');
      setStr('tiles', 'tiles');
      setStr('map', 'map');
      setStr('mapVar', 'map-var', 'mapVar');

      setNum('opacity', 'opacity');
      setNum('width', 'width', 'w');
      setNum('height', 'height', 'h');
      setNum('count', 'count');
      setNum('tileSize', 'tile-size', 'tileSize');

      rasterLayers.push(entry);
    });

    // Declarative Zero-Geometry Color Palettes (:palette ... / :palettes ...)
    // Supports:
    //   (:palette :var "theme" :default "day"
    //     (:swatch "day" :colors ("#0f172a" "#38bdf8" "#f8fafc"))
    //     (:swatch "night" :map (("bg" "#020617") ("accent" "#818cf8"))))
    // and standalone named blocks:
    //   (:palette "day" :var "theme" :colors ("#0f172a" "#38bdf8"))
    const paletteSwatches = {};
    const paletteOrder = [];
    let paletteVar = 'palette';
    let paletteDefault = null;

    if (astContent.includes(':palette') || astContent.includes(':PALETTE')) {
      const parseColorList = (block, kw) => {
        const m = block.match(new RegExp(`:${kw}\\s*\\(([^)]*)\\)`, 'i'));
        if (!m) return [];
        const out = [];
        const re = /"([^"]+)"|([^\s"()]+)/g;
        let tok;
        while ((tok = re.exec(m[1])) !== null) {
          const c = (tok[1] !== undefined ? tok[1] : tok[2]).trim();
          if (c) out.push(c);
        }
        return out;
      };

      const parseColorMap = (block) => {
        const mapBlocks = extractKeywordBlocks(block, ':map');
        const out = {};
        if (mapBlocks.length === 0) return out;
        const pairs = extractChildForms(mapBlocks[0]);
        for (let i = 0; i < pairs.length; i++) {
          const pm = pairs[i].match(/^\(\s*(?:"([^"]+)"|([^\s"()]+))\s+(?:"([^"]+)"|([^\s"()]+))\s*\)$/);
          if (pm) {
            const k = pm[1] !== undefined ? pm[1] : pm[2];
            const v = pm[3] !== undefined ? pm[3] : pm[4];
            if (k && v && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
              out[k] = v;
            }
          }
        }
        return out;
      };

      const registerSwatch = (name, colors, mapObj) => {
        if (!name || name === '__proto__' || name === 'constructor' || name === 'prototype') return;
        const hasColors = Array.isArray(colors) && colors.length > 0;
        const hasMap = mapObj && Object.keys(mapObj).length > 0;
        if (!hasColors && !hasMap) return;
        if (!paletteSwatches[name]) paletteOrder.push(name);
        paletteSwatches[name] = {
          ...(hasColors ? { colors } : {}),
          ...(hasMap ? { map: mapObj } : {})
        };
      };

      const paletteBlocks = [
        ...extractSexprBlocks(astContent, ':palette'),
        ...extractSexprBlocks(astContent, ':palettes')
      ];
      paletteBlocks.forEach((pb) => {
        const vName = extractQuoted(pb, 'var') || extractSlot.call(null, pb, /:var\s+([^\s\)]+)/i);
        if (vName) paletteVar = vName;
        const defName = extractQuoted(pb, 'default') || extractSlot.call(null, pb, /:default\s+([^\s\)]+)/i);
        if (defName) paletteDefault = defName;

        const swatchBlocks = extractSexprBlocks(pb, ':swatch');
        if (swatchBlocks.length > 0) {
          swatchBlocks.forEach((sb, sIdx) => {
            const posM = sb.match(/^\(\s*:swatch\s+"([^"]+)"/i);
            const sName = (posM ? posM[1] : (extractQuoted(sb, 'name') || extractQuoted(sb, 'id') || `p${sIdx}`));
            const colors = parseColorList(sb, 'colors');
            const mapObj = parseColorMap(sb);
            registerSwatch(sName, colors, mapObj);
          });
        } else {
          const posM = pb.match(/^\(\s*:palettes?\s+"([^"]+)"/i);
          const directName = posM ? posM[1] : (extractQuoted(pb, 'name') || extractQuoted(pb, 'id') || null);
          const directColors = parseColorList(pb, 'colors');
          const directMap = parseColorMap(pb);
          if (directName && (directColors.length > 0 || Object.keys(directMap).length > 0)) {
            registerSwatch(directName, directColors, directMap);
          } else {
            // Shorthand child forms: (:day "#000" "#fff") or ("day" "#000" "#fff")
            const children = extractChildForms(pb);
            for (let ci = 0; ci < children.length; ci++) {
              const ch = children[ci];
              const cm = ch.match(/^\(\s*(?:"([^"]+)"|:([a-zA-Z0-9_-]+))\s+([\s\S]+)\)$/);
              if (!cm) continue;
              const cName = cm[1] || cm[2];
              if (!cName || cName === 'colors' || cName === 'map' || cName === 'swatch') continue;
              const cols = [];
              const re = /"([^"]+)"/g;
              let tok;
              while ((tok = re.exec(cm[3])) !== null) {
                if (tok[1]) cols.push(tok[1]);
              }
              if (cols.length > 0) registerSwatch(cName, cols, null);
            }
          }
        }
      });
    }

    const palettes = paletteOrder.length > 0
      ? {
          var: paletteVar,
          default: paletteDefault && paletteSwatches[paletteDefault] ? paletteDefault : paletteOrder[0],
          order: paletteOrder,
          swatches: paletteSwatches
        }
      : null;

    // Declarative Step-by-Step Coroutines (:coroutine "id" :autostart true :loop false (:step ...))
    const coroutines = [];
    if (astContent.includes(':coroutine') || astContent.includes(':COROUTINE')) {
      const parseValAtom = (raw) => {
        if (raw === undefined || raw === null) return 0;
        const t = String(raw).trim();
        if (t === 'true') return true;
        if (t === 'false') return false;
        if (/^-?\d+(?:\.\d+)?$/.test(t)) return Number(t);
        return t.replace(/^"|"$/g, '');
      };

      const parsePairList = (stepBlock, kw) => {
        const pairs = [];
        const kwBlocks = extractKeywordBlocks(stepBlock, ':' + kw);
        if (kwBlocks.length > 0) {
          kwBlocks.forEach((kb) => {
            const singleM = kb.match(/^\(\s*"([^"]+)"\s+("([^"]*)"|[^\s\)]+)\s*\)$/);
            if (singleM) {
              pairs.push([singleM[1], singleM[3] !== undefined ? singleM[3] : parseValAtom(singleM[2])]);
              return;
            }
            const inner = extractChildForms(kb);
            inner.forEach((form) => {
              const fm = form.match(/^\(\s*(?:"([^"]+)"|([^\s"()]+))\s+("([^"]*)"|[^\s\)]+)\s*\)$/);
              if (fm) {
                const k = fm[1] !== undefined ? fm[1] : fm[2];
                const v = fm[4] !== undefined ? fm[4] : parseValAtom(fm[3]);
                if (k && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') {
                  pairs.push([k, v]);
                }
              }
            });
          });
        }
        return pairs;
      };

      const coroBlocks = extractSexprBlocks(astContent, ':coroutine');
      coroBlocks.forEach((cb, cIdx) => {
        const posM = cb.match(/^\(\s*:coroutine\s+"([^"]+)"/i);
        const id = (posM ? posM[1] : (extractQuoted(cb, 'id') || extractQuoted(cb, 'name') || `coro_${cIdx}`));
        const autoM = cb.match(/:autostart\s+(true|false)\b/i);
        const loopM = cb.match(/:loop\s+(true|false)\b/i);
        const stepBlocks = extractSexprBlocks(cb, ':step');
        const steps = [];
        stepBlocks.forEach((sb) => {
          const st = {};
          const setPairs = parsePairList(sb, 'set');
          const setVar = extractQuoted(sb, 'set-var');
          if (setVar) {
            const sv = extractSlotValue(sb, 'val');
            setPairs.push([setVar, sv !== undefined ? sv : 1]);
          }
          if (setPairs.length > 0) st.set = setPairs;

          const addPairs = parsePairList(sb, 'add');
          const addVar = extractQuoted(sb, 'add-var');
          if (addVar) {
            const av = extractSlotValue(sb, 'delta');
            addPairs.push([addVar, typeof av === 'number' ? av : 1]);
          }
          if (addPairs.length > 0) st.add = addPairs;

          const palName = extractQuoted(sb, 'palette');
          if (palName) st.palette = palName;

          const speakTxt = extractQuoted(sb, 'speak');
          if (speakTxt) st.speak = speakTxt;

          const startId = extractQuoted(sb, 'start');
          if (startId) st.start = startId;

          const stopId = extractQuoted(sb, 'stop');
          if (stopId) st.stop = stopId;

          const toneM = sb.match(/:tone\s+(\d+(?:\.\d+)?)\b/i);
          if (toneM) {
            const freq = Number(toneM[1]);
            if (Number.isFinite(freq) && freq > 0) st.tone = freq;
          }

          const waitM = sb.match(/:wait\s+(\d+(?:\.\d+)?)\b/i);
          if (waitM) {
            const w = Number(waitM[1]);
            if (Number.isFinite(w) && w > 0) st.wait = w;
          }

          const waitVarBlocks = extractKeywordBlocks(sb, ':wait-var');
          if (waitVarBlocks.length > 0) {
            const wvText = waitVarBlocks[0];
            const wv3 = wvText.match(/^\(\s*(?:"([^"]+)"|([^\s"()]+))\s+(?:"([^"]+)"|([=!<>]+))\s+("([^"]*)"|[^\s\)]+)\s*\)$/);
            const wv2 = !wv3 ? wvText.match(/^\(\s*(?:"([^"]+)"|([^\s"()]+))\s+("([^"]*)"|[^\s\)]+)\s*\)$/) : null;
            if (wv3) {
              const k = wv3[1] !== undefined ? wv3[1] : wv3[2];
              const op = wv3[3] !== undefined ? wv3[3] : wv3[4];
              const v = wv3[6] !== undefined ? wv3[6] : parseValAtom(wv3[5]);
              st.waitVar = [k, v, op];
            } else if (wv2) {
              const k = wv2[1] !== undefined ? wv2[1] : wv2[2];
              const v = wv2[4] !== undefined ? wv2[4] : parseValAtom(wv2[3]);
              st.waitVar = [k, v, '=='];
            }
          }

          if (Object.keys(st).length > 0) {
            steps.push(st);
          }
        });

        if (steps.length > 0) {
          coroutines.push({
            id,
            autostart: autoM ? autoM[1].toLowerCase() === 'true' : false,
            loop: loopM ? loopM[1].toLowerCase() === 'true' : false,
            steps
          });
        }
      });
    }

    return {
      staticElements,
      actors,
      emitters,
      stateMachines,
      scopes,
      ledgers,
      controls,
      cameraStops,
      quests,
      skills,
      entityPools,
      collisions,
      grids,
      clipTimelines,
      crosswords,
      matchBoards,
      circuitLabs,
      brickBuilders,
      shapes,
      motions,
      trackers,
      rasterLayers,
      palettes,
      coroutines
    };
  }

  const ASTParserExt = { parseExtendedBlocks };
  global.ASTParserExt = ASTParserExt;
  if (typeof window !== 'undefined') {
    window.ASTParserExt = ASTParserExt;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASTParserExt;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
