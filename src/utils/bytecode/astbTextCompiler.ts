// src/utils/bytecode/astbTextCompiler.ts
/**
 * AST S-Expression Text Frontend & `:for` Macro Expander -> Binary `.astb` Compiler.
 */

import type {
  AstAssessmentConfig,
  AstBytecodeCompileOptions,
  AstCheckpointConfig,
  AstLedgerConfig,
  AstLedgerTerm,
  AstScopeConfig,
  AstShapePrimitiveSpec,
  AstMotionPrimitiveSpec,
} from './astbSchema';
import { compileSceneToBytecode } from './astbEncoder';

function extractSexprBlocks(text: string, tag: string): string[] {
  const blocks: string[] = [];
  const safeTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const startRegex = new RegExp('\\(' + safeTag + '[\\s)]', 'gi');
  let m: RegExpExecArray | null;
  while ((m = startRegex.exec(text)) !== null) {
    const startIdx = m.index;
    let depth = 0;
    let inString = false;
    let endIdx = -1;
    for (let i = startIdx; i < text.length; i++) {
      const char = text[i];
      if (!inString && char === ';') {
        const nl = text.indexOf('\n', i);
        if (nl === -1) break;
        i = nl;
        continue;
      }
      if (!inString && char === '<' && text.startsWith('<!--', i)) {
        const endC = text.indexOf('-->', i + 4);
        if (endC === -1) break;
        i = endC + 2;
        continue;
      }
      if (char === '"' && (i === 0 || text[i - 1] !== '\\')) {
        inString = !inString;
      } else if (!inString) {
        if (char === '(') depth++;
        else if (char === ')') {
          depth--;
          if (depth === 0) {
            endIdx = i + 1;
            break;
          }
        }
      }
    }
    if (endIdx !== -1) {
      blocks.push(text.slice(startIdx, endIdx));
    }
  }
  return blocks;
}

function expandForMacrosTs(src: string, depth = 0): string {
  if (!src || depth > 6 || !/\(\s*:(?:for|repeat)\b/i.test(src)) return src;
  const MAX_ITERS = 512;
  let out = '';
  let i = 0;
  const n = src.length;
  let inStr = false;
  while (i < n) {
    const ch = src[i];
    if (ch === ';' && !inStr) {
      const nl = src.indexOf('\n', i);
      if (nl === -1) { out += src.slice(i); break; }
      out += src.slice(i, nl + 1);
      i = nl + 1;
      continue;
    }
    if (ch === '"' && (i === 0 || src[i - 1] !== '\\')) {
      inStr = !inStr;
      out += ch;
      i++;
      continue;
    }
    if (!inStr && ch === '(' && /^\(\s*:(?:for|repeat)\s+/i.test(src.slice(i, i + 16))) {
      let d = 0;
      let sIn = false;
      let endIdx = -1;
      for (let j = i; j < n; j++) {
        const c = src[j];
        if (c === '"' && (j === 0 || src[j - 1] !== '\\')) sIn = !sIn;
        else if (!sIn) {
          if (c === '(') d++;
          else if (c === ')') {
            d--;
            if (d === 0) { endIdx = j + 1; break; }
          }
        }
      }
      if (endIdx !== -1) {
        const form = src.slice(i, endIdx);
        const hdrMatch = form.match(/^\(\s*:(?:for|repeat)\s+([a-zA-Z_][a-zA-Z0-9_-]*)\s+\(/i);
        if (hdrMatch) {
          const varName = hdrMatch[1];
          const specOpen = hdrMatch[0].length - 1;
          let sd = 0;
          let sStr = false;
          let specEnd = -1;
          for (let j = specOpen; j < form.length; j++) {
            const c = form[j];
            if (c === '"' && (j === 0 || form[j - 1] !== '\\')) sStr = !sStr;
            else if (!sStr) {
              if (c === '(') sd++;
              else if (c === ')') {
                sd--;
                if (sd === 0) { specEnd = j; break; }
              }
            }
          }
          if (specEnd !== -1) {
            const specInside = form.slice(specOpen + 1, specEnd).trim();
            const bodyRaw = form.slice(specEnd + 1, form.length - 1);
            const values: string[] = [];
            const rangeMatch = specInside.match(/^(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)(?:\s+(-?\d+(?:\.\d+)?))?$/);
            if (rangeMatch) {
              const start = Number(rangeMatch[1]);
              const end = Number(rangeMatch[2]);
              let step = rangeMatch[3] !== undefined ? Number(rangeMatch[3]) : (end >= start ? 1 : -1);
              if (!Number.isFinite(step) || step === 0) step = end >= start ? 1 : -1;
              let iter = 0;
              for (let cur = start; step > 0 ? cur <= end + 1e-9 : cur >= end - 1e-9; cur += step) {
                if (++iter > MAX_ITERS) break;
                values.push(Number.isInteger(cur) ? String(cur) : String(Number(cur.toFixed(6))));
              }
            } else {
              const tokRe = /"((?:[^"\\]|\\.)*)"|([^\s()]+)/g;
              let tm: RegExpExecArray | null;
              let iter = 0;
              while ((tm = tokRe.exec(specInside)) !== null && ++iter <= MAX_ITERS) {
                values.push(tm[1] !== undefined ? tm[1].replace(/\\"/g, '"') : tm[2]);
              }
            }
            const safeVar = varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const tplRe = new RegExp(`\\{\\{\\s*${safeVar}(?:\\s*([+\\-*])\\s*(-?\\d+(?:\\.\\d+)?))?\\s*\\}\\}`, 'g');
            let expanded = '';
            for (const vStr of values) {
              const vNum = Number(vStr);
              const substituted = bodyRaw.replace(tplRe, (_all, op, operandStr) => {
                if (!op || !Number.isFinite(vNum)) return vStr;
                const rhs = Number(operandStr);
                const res = op === '+' ? vNum + rhs : (op === '-' ? vNum - rhs : vNum * rhs);
                return Number.isInteger(res) ? String(res) : String(Number(res.toFixed(6)));
              });
              expanded += '\n' + expandForMacrosTs(substituted, depth + 1);
            }
            out += expanded;
            i = endIdx;
            continue;
          }
        }
      }
    }
    out += ch;
    i++;
  }
  return out;
}

function skipWsAndCommentsTs(text: string, pos: number): number {
  let idx = pos;
  while (idx < text.length) {
    if (text[idx] === ';') {
      const nl = text.indexOf('\n', idx);
      idx = nl === -1 ? text.length : nl + 1;
    } else if (text[idx] === '<' && text.startsWith('<!--', idx)) {
      const endC = text.indexOf('-->', idx + 4);
      idx = endC === -1 ? text.length : endC + 3;
    } else if (/\s/.test(text[idx])) {
      idx++;
    } else {
      break;
    }
  }
  return idx;
}

function extractChildFormsTs(blockText: string): string[] {
  const forms: string[] = [];
  if (!blockText) return forms;
  const searchStart = blockText.indexOf('(');
  if (searchStart === -1) return forms;
  const trimmed = blockText.slice(searchStart).trim();
  let innerStart = 1;
  const tagMatch = trimmed.match(/^\(\s*:[a-zA-Z0-9_-]+/);
  if (tagMatch) {
    const p = skipWsAndCommentsTs(trimmed, tagMatch[0].length);
    if (trimmed[p] === '(') {
      const q = skipWsAndCommentsTs(trimmed, p + 1);
      if (trimmed[q] === '(' || trimmed[q] === ')') {
        innerStart = p + 1;
      }
    }
  }
  let i = innerStart;
  while (i < trimmed.length) {
    const ch = trimmed[i];
    if (ch === ';') {
      while (i < trimmed.length && trimmed[i] !== '\n') i++;
      continue;
    }
    if (ch === '<' && trimmed.startsWith('<!--', i)) {
      const endC = trimmed.indexOf('-->', i + 4);
      i = endC === -1 ? trimmed.length : endC + 3;
      continue;
    }
    if (ch === '"') {
      i++;
      while (i < trimmed.length) {
        if (trimmed[i] === '\\') { i += 2; continue; }
        if (trimmed[i] === '"') { i++; break; }
        i++;
      }
      continue;
    }
    if (ch === '(') {
      let depth = 0;
      let inStr = false;
      const fStart = i;
      let fEnd = -1;
      for (; i < trimmed.length; i++) {
        const c = trimmed[i];
        if (!inStr && c === ';') {
          const nl = trimmed.indexOf('\n', i);
          if (nl === -1) { i = trimmed.length; break; }
          i = nl;
          continue;
        }
        if (!inStr && c === '<' && trimmed.startsWith('<!--', i)) {
          const endC = trimmed.indexOf('-->', i + 4);
          if (endC === -1) { i = trimmed.length; break; }
          i = endC + 2;
          continue;
        }
        if (c === '"' && (i === 0 || trimmed[i - 1] !== '\\')) inStr = !inStr;
        else if (!inStr) {
          if (c === '(') depth++;
          else if (c === ')') {
            depth--;
            if (depth === 0) { fEnd = i + 1; i++; break; }
          }
        }
      }
      if (fEnd !== -1) { forms.push(trimmed.slice(fStart, fEnd)); continue; }
    }
    if (ch === ')' && i === trimmed.length - 1) break;
    i++;
  }
  return forms;
}

/**
 * Compiles S-Expression text (and optional paired SVG vector stage) directly into a compact .astb buffer.
 */
export function compileAstTextToBytecode(astText: string, options?: AstBytecodeCompileOptions): Uint8Array {
  if (!astText || typeof astText !== 'string') {
    throw new Error('Empty or invalid AST content for bytecode compilation');
  }
  // Extract & strip (:script ...) blocks BEFORE macro/regex scans so JS syntax never collides with S-expression scanners
  const scripts: Array<{ id: string; code: string; maxSteps?: number }> = [];
  if (astText.includes(':script')) {
    let scanPos = 0;
    let inStrS = false;
    let stripped = '';
    while (scanPos < astText.length) {
      const ch = astText[scanPos];
      if (!inStrS && ch === ';') {
        const nl = astText.indexOf('\n', scanPos);
        if (nl === -1) { stripped += astText.slice(scanPos); break; }
        stripped += astText.slice(scanPos, nl + 1);
        scanPos = nl + 1;
        continue;
      }
      if (ch === '"' && (scanPos === 0 || astText[scanPos - 1] !== '\\')) {
        inStrS = !inStrS;
        stripped += ch;
        scanPos++;
        continue;
      }
      if (!inStrS && ch === '(' && /^\(\s*:script\b/i.test(astText.slice(scanPos, scanPos + 14))) {
        let depth = 0;
        let sIn = false;
        let endPos = -1;
        for (let j = scanPos; j < astText.length; j++) {
          const c = astText[j];
          if (c === '"' && (j === 0 || astText[j - 1] !== '\\')) {
            sIn = !sIn;
          } else if (!sIn) {
            if (c === '(') depth++;
            else if (c === ')') {
              depth--;
              if (depth === 0) { endPos = j + 1; break; }
            }
          }
        }
        if (endPos !== -1) {
          const block = astText.slice(scanPos, endPos);
          const idM = block.match(/:id\s+"((?:[^"\\]|\\.)*)"/i);
          const msM = block.match(/:max-?steps\s+(\d+)/i);
          const codeKeyM = block.match(/:code\s+"((?:[^"\\]|\\.)*)"/i);
          let rawCode: string | null = codeKeyM ? codeKeyM[1] : null;
          if (rawCode === null) {
            const cleaned = block
              .replace(/^\(\s*:script\b/i, '')
              .replace(/:id\s+"(?:[^"\\]|\\.)*"/i, '')
              .replace(/:max-?steps\s+\d+/i, '');
            const posM = cleaned.match(/"((?:[^"\\]|\\.)*)"/);
            if (posM) rawCode = posM[1];
          }
          if (rawCode !== null) {
            const code = rawCode.replace(/\\(["\\])/g, '$1');
            const entry: { id: string; code: string; maxSteps?: number } = {
              id: idM ? idM[1].replace(/\\(["\\])/g, '$1') : `script_${scripts.length + 1}`,
              code,
            };
            if (msM) {
              const ms = parseInt(msM[1], 10);
              if (Number.isFinite(ms) && ms > 0) entry.maxSteps = ms;
            }
            scripts.push(entry);
          }
          stripped += ' ';
          scanPos = endPos;
          continue;
        }
      }
      stripped += ch;
      scanPos++;
    }
    astText = stripped;
  }

  astText = expandForMacrosTs(astText, 0);

  // Extract cartridge-local (:skills (:skill ...)) definitions BEFORE scanning root :vars/:bindings/:rules/:gestures
  let definedSkills: string | undefined;
  if (astText.includes(':skills')) {
    const localSkillBlocks = extractSexprBlocks(astText, ':skills');
    if (localSkillBlocks.length > 0) {
      definedSkills = localSkillBlocks.join('\n');
      for (const lsb of localSkillBlocks) {
        astText = astText.replace(lsb, ' ');
      }
    }
  }

  // Extract (:use-skill "skill-id" :param val ...) activations and strip them before scanning root fields
  const skills: Array<{ id: string; params: Record<string, any> }> = [];
  if (astText.includes(':use-skill')) {
    const useSkillBlocks = extractSexprBlocks(astText, ':use-skill');
    for (const sb of useSkillBlocks) {
      const sidMatch = sb.match(/^\(\s*:use-skill\s+"([^"]+)"/i) || sb.match(/:id\s+"([^"]+)"/i);
      const skillId = sidMatch ? sidMatch[1] : null;
      if (!skillId) continue;
      const params: Record<string, any> = {};
      const attrRe = /:([a-zA-Z0-9_-]+)\s+("(?:[^"\\]|\\.)*"|:on|:off|:true|:false|true|false|-?\d+(?:\.\d+)?)/gi;
      let am: RegExpExecArray | null;
      while ((am = attrRe.exec(sb)) !== null) {
        const k = am[1];
        if (k === 'id' || k === 'use-skill') continue;
        const raw = am[2];
        const lower = raw.toLowerCase();
        if (raw.startsWith('"')) params[k] = raw.slice(1, -1).replace(/\\([\\"])/g, '$1');
        else if (lower === 'true' || lower === ':true' || lower === ':on') params[k] = true;
        else if (lower === 'false' || lower === ':false' || lower === ':off') params[k] = false;
        else params[k] = Number(raw);
      }
      skills.push({ id: skillId, params });
      astText = astText.replace(sb, ' ');
    }
  }

  // Extract declarative shared empty primitive shapes (:shapes ((:use-shape ...))) or top-level (:use-shape ...)
  const shapes: AstShapePrimitiveSpec[] = [];
  if (astText.includes(':use-shape')) {
    const shapeBlocks = extractSexprBlocks(astText, ':use-shape');
    const getShapeStr = (sb: string, key: string): string | null => {
      const m = sb.match(new RegExp(`:${key}\\s+"((?:[^"\\\\]|\\\\.)*)"`, 'i'));
      if (m) return m[1].replace(/\\"/g, '"');
      const fb = sb.match(new RegExp(`:${key}\\s+([^\\s\\)]+)`, 'i'));
      return fb ? fb[1].replace(/^"|"$/g, '') : null;
    };
    const getShapeNum = (sb: string, key: string): number | undefined => {
      const m = sb.match(new RegExp(`:${key}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i'));
      if (!m) return undefined;
      const n = Number(m[1]);
      return Number.isFinite(n) ? n : undefined;
    };
    for (const sb of shapeBlocks) {
      const posKindM = sb.match(/^\(\s*:use-shape\s+"([^"]+)"/i);
      const kind = (posKindM ? posKindM[1] : (getShapeStr(sb, 'kind') || getShapeStr(sb, 'shape') || '')).trim().toLowerCase();
      if (!kind) continue;
      const entry: AstShapePrimitiveSpec = { kind };
      const setStr = (prop: keyof AstShapePrimitiveSpec, ...keys: string[]) => {
        for (const k of keys) {
          const v = getShapeStr(sb, k);
          if (v !== null && v !== '') {
            (entry as any)[prop] = v;
            return;
          }
        }
      };
      const setNum = (prop: keyof AstShapePrimitiveSpec, ...keys: string[]) => {
        for (const k of keys) {
          const v = getShapeNum(sb, k);
          if (v !== undefined) {
            (entry as any)[prop] = v;
            return;
          }
        }
      };
      const setBool = (prop: keyof AstShapePrimitiveSpec, ...keys: string[]) => {
        for (const k of keys) {
          const m = sb.match(new RegExp(`:${k}\\s+(true|false)\\b`, 'i'));
          if (m) {
            (entry as any)[prop] = m[1].toLowerCase() === 'true';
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
      setStr('tabindex', 'tabindex');
      setStr('ariaLabel', 'aria-label', 'ariaLabel');
      setStr('className', 'class', 'className');
      setStr('pedagogical', 'pedagogical', 'data-pedagogical');
      setStr('cursor', 'cursor');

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

      setBool('ring', 'ring');
      setBool('rim', 'rim');
      setBool('bolts', 'bolts');
      setBool('faceDown', 'face-down', 'faceDown');

      shapes.push(entry);
    }
    for (const sb of extractSexprBlocks(astText, ':shapes')) {
      astText = astText.replace(sb, ' ');
    }
    for (const sb of shapeBlocks) {
      astText = astText.replace(sb, ' ');
    }
  }

  // Extract declarative zero-GC motion primitives (:motions ((:use-motion ...))) or top-level (:use-motion ...)
  const motions: AstMotionPrimitiveSpec[] = [];
  if (astText.includes(':use-motion')) {
    const motionBlocks = extractSexprBlocks(astText, ':use-motion');
    const getMotStr = (mb: string, key: string): string | null => {
      const m = mb.match(new RegExp(`:${key}\\s+"((?:[^"\\\\]|\\\\.)*)"`, 'i'));
      if (m) return m[1].replace(/\\"/g, '"');
      const fb = mb.match(new RegExp(`:${key}\\s+([^\\s\\)]+)`, 'i'));
      return fb ? fb[1].replace(/^"|"$/g, '') : null;
    };
    const getMotNum = (mb: string, key: string): number | undefined => {
      const m = mb.match(new RegExp(`:${key}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i'));
      if (!m) return undefined;
      const n = Number(m[1]);
      return Number.isFinite(n) ? n : undefined;
    };
    for (const mb of motionBlocks) {
      const posKindM = mb.match(/^\(\s*:use-motion\s+"([^"]+)"/i);
      const kind = (posKindM ? posKindM[1] : (getMotStr(mb, 'kind') || getMotStr(mb, 'motion') || '')).trim().toLowerCase();
      if (!kind) continue;
      const entry: AstMotionPrimitiveSpec = { kind };
      const setStr = (prop: keyof AstMotionPrimitiveSpec, ...keys: string[]) => {
        for (const k of keys) {
          const v = getMotStr(mb, k);
          if (v !== null && v !== '') {
            (entry as any)[prop] = v;
            return;
          }
        }
      };
      const setNum = (prop: keyof AstMotionPrimitiveSpec, ...keys: string[]) => {
        for (const k of keys) {
          const v = getMotNum(mb, k);
          if (v !== undefined) {
            (entry as any)[prop] = v;
            return;
          }
        }
      };
      const setBool = (prop: keyof AstMotionPrimitiveSpec, ...keys: string[]) => {
        for (const k of keys) {
          const m = mb.match(new RegExp(`:${k}\\s+(true|false)\\b`, 'i'));
          if (m) {
            (entry as any)[prop] = m[1].toLowerCase() === 'true';
            return;
          }
        }
      };
      setStr('id', 'id');
      setStr('target', 'target');
      setStr('ease', 'ease');
      setStr('waypoints', 'waypoints');
      setStr('whenVar', 'when-var', 'whenVar');
      setStr('triggerVar', 'trigger-var', 'triggerVar');
      setStr('centerXVar', 'center-x-var', 'centerXVar');
      setStr('centerYVar', 'center-y-var', 'centerYVar');
      setStr('targetXVar', 'target-x-var', 'targetXVar');
      setStr('targetYVar', 'target-y-var', 'targetYVar');
      setStr('speedVar', 'speed-var', 'speedVar');
      setStr('dirXVar', 'dir-x-var', 'dirXVar');
      setStr('dirYVar', 'dir-y-var', 'dirYVar');
      setStr('var', 'var');
      setStr('varX', 'var-x', 'varX');
      setStr('varY', 'var-y', 'varY');
      setStr('varAngle', 'var-angle', 'varAngle');
      setStr('varVx', 'var-vx', 'varVx');
      setStr('varVy', 'var-vy', 'varVy');
      setStr('varBounces', 'var-bounces', 'varBounces');
      setStr('varCol', 'var-col', 'varCol');
      setStr('varRow', 'var-row', 'varRow');

      setNum('x', 'x'); setNum('y', 'y');
      setNum('x1', 'x1'); setNum('y1', 'y1'); setNum('x2', 'x2'); setNum('y2', 'y2');
      setNum('cx', 'cx'); setNum('cy', 'cy'); setNum('tx', 'tx'); setNum('ty', 'ty');
      setNum('vx', 'vx'); setNum('vy', 'vy');
      setNum('r', 'r'); setNum('rx', 'rx'); setNum('ry', 'ry'); setNum('radius', 'radius');
      setNum('amp', 'amp'); setNum('ampX', 'amp-x', 'ampX'); setNum('ampY', 'amp-y', 'ampY');
      setNum('ampAngle', 'amp-angle', 'ampAngle'); setNum('ampScale', 'amp-scale', 'ampScale');
      setNum('freq', 'freq'); setNum('phase', 'phase');
      setNum('speed', 'speed'); setNum('maxSpeed', 'max-speed', 'maxSpeed');
      setNum('turnRate', 'turn-rate', 'turnRate'); setNum('lambda', 'lambda');
      setNum('stopDist', 'stop-dist', 'stopDist');
      setNum('gravity', 'gravity'); setNum('drag', 'drag');
      setNum('restitution', 'restitution'); setNum('floorY', 'floor-y', 'floorY');
      setNum('minX', 'min-x', 'minX'); setNum('maxX', 'max-x', 'maxX');
      setNum('minY', 'min-y', 'minY'); setNum('maxY', 'max-y', 'maxY');
      setNum('stiffness', 'stiffness'); setNum('damping', 'damping'); setNum('mass', 'mass');
      setNum('duration', 'duration'); setNum('delay', 'delay'); setNum('pause', 'pause');
      setNum('from', 'from'); setNum('to', 'to');
      setNum('angle', 'angle'); setNum('scale', 'scale');
      setNum('cols', 'cols'); setNum('rows', 'rows');
      setNum('col', 'col', 'start-col'); setNum('row', 'row', 'start-row');
      setNum('cellW', 'cell-w', 'cellW'); setNum('cellH', 'cell-h', 'cellH');
      setNum('cellSize', 'cell-size', 'cellSize');
      setNum('originX', 'origin-x', 'originX'); setNum('originY', 'origin-y', 'originY');
      setNum('stepTime', 'step-time', 'stepTime');

      setBool('loop', 'loop');
      setBool('yoyo', 'yoyo');
      setBool('pingPong', 'ping-pong', 'pingPong');
      setBool('wrap', 'wrap');
      setBool('faceDir', 'face-dir', 'faceDir');
      setBool('faceTangent', 'face-tangent', 'faceTangent');
      setBool('faceTarget', 'face-target', 'faceTarget');
      setBool('active', 'active');

      motions.push(entry);
    }
    for (const mb of extractSexprBlocks(astText, ':motions')) {
      astText = astText.replace(mb, ' ');
    }
    for (const mb of motionBlocks) {
      astText = astText.replace(mb, ' ');
    }
  }

  const idMatch = astText.match(/\(:id\s+("([^"]+)"|([^\s\)]+))\)/i)
    || astText.match(/:id\s+("([^"]+)"|([^\s\)]+))/i)
    || astText.match(/\(id\s+("([^"]+)"|([^\s\)]+))\)/i)
    || astText.match(/meta[\s\S]*?\(id\s+("([^"]+)"|([^\s\)]+))\)/i);
  const id = (options?.idOverride && options.idOverride.trim())
    || (idMatch ? (idMatch[2] || idMatch[3] || idMatch[1] || '').replace(/^"|"$/g, '').trim() : 'unnamed');

  const typeMatch = astText.match(/\(:type\s+("([^"]+)"|([^\s\)]+))\)/i)
    || astText.match(/:type\s+("([^"]+)"|([^\s\)]+))/i)
    || astText.match(/\(type\s+("([^"]+)"|([^\s\)]+))\)/i);
  const rawType = typeMatch ? (typeMatch[2] || typeMatch[3] || typeMatch[1] || '').replace(/^"|"$/g, '').trim() : null;

  const videoMatch = astText.match(/:video\s+("([^"]+)"|([^\s\)]+))/i) || astText.match(/:film\s+("([^"]+)"|([^\s\)]+))/i);
  const video = videoMatch ? (videoMatch[2] || videoMatch[3]) : null;

  const videoFitMatch = astText.match(/:video-?fit\s+("([^"]+)"|([^\s\)]+))/i);
  const videoFit: 'contain' | 'cover' | 'fill' = (videoFitMatch ? (videoFitMatch[2] || videoFitMatch[3]).toLowerCase() : 'contain') as any;

  let type: 'Sim' | 'Slide' | 'App' | 'Film' = 'Sim';
  if (rawType) {
    const norm = rawType.toLowerCase();
    if (norm === 'film' || norm === 'video') type = 'Film';
    else if (norm === 'slide') type = 'Slide';
    else if (norm === 'app') type = 'App';
    else type = 'Sim';
  } else if (video) {
    type = 'Film';
  }

  const titleMatch = astText.match(/\(:title\s+"([^"]+)"\)/i)
    || astText.match(/:title\s+"([^"]+)"/i)
    || astText.match(/\(title\s+"([^"]+)"\)/i);
  const title = (options?.titleOverride && options.titleOverride.trim())
    || (titleMatch ? titleMatch[1] : (id !== 'unnamed' ? id.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'AST Scene'));

  const stageMatch = astText.match(/\(:stage\s+"([^"]+)"\)/i)
    || astText.match(/:stage\s+"([^"]+)"/i)
    || astText.match(/\(stage\s+"([^"]+)"\)/i);
  const stage = (options?.stageOverride && options.stageOverride.trim())
    || (stageMatch ? stageMatch[1] : 'CURRICULUM');

  const durationMatch = astText.match(/\(:duration\s+([\d\.]+)\)/i)
    || astText.match(/:duration\s+([\d\.]+)/i)
    || astText.match(/\(duration\s+([\d\.]+)\)/i);
  const duration = durationMatch ? parseFloat(durationMatch[1]) : 14.0;

  // Keyframes
  const keyframes: Array<{ t: number; title: string; rule: string }> = [];
  const kfRegex = /\(:t\s+([\d\.]+)\s+:title\s+"([^"]+)"\s+:rule\s+"([^"]+)"\)/gi;
  let km: RegExpExecArray | null;
  while ((km = kfRegex.exec(astText)) !== null) {
    keyframes.push({
      t: parseFloat(km[1]),
      title: km[2],
      rule: km[3],
    });
  }

  // Subtitles
  const subtitles: Array<{ start: number; end: number; en: string; es?: string; la?: string }> = [];
  const subRegex = /\(:start\s+([\d\.]+)\s+:end\s+([\d\.]+)\s+:en\s+"([^"]+)"(?:\s+:es\s+"([^"]+)")?(?:\s+:la\s+"([^"]+)")?\)/gi;
  let sm: RegExpExecArray | null;
  while ((sm = subRegex.exec(astText)) !== null) {
    subtitles.push({
      start: parseFloat(sm[1]),
      end: parseFloat(sm[2]),
      en: sm[3],
      es: sm[4] || undefined,
      la: sm[5] || undefined,
    });
  }

  // Helper extraction routines
  const extractSlot = (text: string, reg: RegExp): string | null => {
    if (!text || typeof text !== 'string') return null;
    const match = text.match(reg);
    return match ? match[1].trim().replace(/^"|"$/g, '') : null;
  };

  const extractQuoted = (text: string, key: string): string | null => {
    if (!text || typeof text !== 'string') return null;
    const reg = new RegExp(`:${key}\\s+"((?:[^"\\\\]|\\\\.)*)"`, 'i');
    const m = text.match(reg);
    if (m) return m[1].replace(/\\"/g, '"');
    const fallbackReg = new RegExp(`:${key}\\s+([^\\s\\)]+)`, 'i');
    const fb = text.match(fallbackReg);
    return fb ? fb[1].replace(/^"|"$/g, '') : null;
  };

  // Bindings (Supports 2D, 3D, plus nested (:when ...), (:group ...), and multi-attr (:target "#id" (:attr ...) (:text ...)))
  const bindings: Array<any> = [];
  const composeWhenTs = (outerW?: string, innerW?: string | null): string | undefined => {
    if (!outerW) return innerW || undefined;
    if (!innerW) return outerW;
    return `(and ${outerW} ${innerW})`;
  };
  const parseTargetTs = (block: string, inheritedWhen?: string) => {
    const childForms = extractChildFormsTs(block);
    let headerBlock = block;
    for (const cf of childForms) headerBlock = headerBlock.replace(cf, ' ');

    const target = extractQuoted(headerBlock, 'target') || extractSlot(headerBlock, /:target\s+"([^"]+)"/i);
    const nodeType = extractSlot(headerBlock, /:type\s+"([^"]+)"/i);
    const attr = extractQuoted(headerBlock, 'attr') || extractSlot(headerBlock, /:attr\s+"([^"]+)"/i);
    const expr = extractQuoted(headerBlock, 'expr') || extractSlot(headerBlock, /:expr\s+"([^"]+)"/i);
    const when = composeWhenTs(inheritedWhen, extractQuoted(headerBlock, 'when'));

    const zLayerStr = extractSlot(headerBlock, /:z-?layer\s+([\d\.\-]+)/i);
    const zLayer = zLayerStr !== null ? parseFloat(zLayerStr) : undefined;
    const sortAfter = extractQuoted(headerBlock, 'sort-after') || extractQuoted(headerBlock, 'sortAfter') || undefined;
    const zBiasStr = extractSlot(headerBlock, /:z-?bias\s+([\d\.\-]+)/i);
    const zBias = zBiasStr !== null ? parseFloat(zBiasStr) : undefined;

    if (nodeType === '3d-node') {
      const x = extractSlot(block, /:x\s+"([^"]+)"/i) || '0';
      const y = extractSlot(block, /:y\s+"([^"]+)"/i) || '0';
      const z = extractSlot(block, /:z\s+"([^"]+)"/i) || '0';
      const baseRStr = extractSlot(block, /:base-r\s+([\d\.]+)/i);
      const baseR = baseRStr ? parseFloat(baseRStr) : 8;
      const label = extractSlot(block, /:label\s+"([^"]+)"/i);
      const depthFogStr = extractSlot(block, /:depth-fog\s+([^\s\)]+)/i);
      const depthFog = depthFogStr !== 'false';
      bindings.push({ type: '3d-node', target, x, y, z, baseR, label, depthFog, zLayer, sortAfter, zBias });
    } else if (nodeType === '3d-line') {
      const splitExpr = extractQuoted(block, 'split-expr') || extractQuoted(block, 'splitExpr') || undefined;
      const splineA = extractQuoted(block, 'spline-a') || extractQuoted(block, 'splineA') || undefined;
      const splineB = extractQuoted(block, 'spline-b') || extractQuoted(block, 'splineB') || undefined;
      const splineIdxStr = extractSlot(block, /:spline-?index\s+(\d+)/i);
      const splineIndex = splineIdxStr !== null ? parseInt(splineIdxStr, 10) : undefined;
      const depthFogStr = extractSlot(block, /:depth-fog\s+([^\s\)]+)/i);
      const depthFog = depthFogStr !== 'false';
      bindings.push({
        type: '3d-line', target,
        x1: extractSlot(block, /:x1\s+"([^"]+)"/i) || '0',
        y1: extractSlot(block, /:y1\s+"([^"]+)"/i) || '0',
        z1: extractSlot(block, /:z1\s+"([^"]+)"/i) || '0',
        x2: extractSlot(block, /:x2\s+"([^"]+)"/i) || '0',
        y2: extractSlot(block, /:y2\s+"([^"]+)"/i) || '0',
        z2: extractSlot(block, /:z2\s+"([^"]+)"/i) || '0',
        cap1: extractSlot(block, /:cap1\s+"([^"]+)"/i),
        cap2: extractSlot(block, /:cap2\s+"([^"]+)"/i),
        baseR: parseFloat(extractSlot(block, /:base-r\s+([\d\.]+)/i) || '8'),
        depthFog, splitExpr, splineA, splineB, splineIndex, zLayer, sortAfter, zBias,
      });
    } else if (nodeType === '3d-ring') {
      const rStr = extractSlot(block, /:r\s+("[^"]+"|[\d\.]+)/i) || '100';
      const cx = extractSlot(block, /:cx\s+"([^"]+)"/i) || '0';
      const cy = extractSlot(block, /:cy\s+"([^"]+)"/i) || '0';
      const cz = extractSlot(block, /:cz\s+"([^"]+)"/i) || '0';
      const tiltX = extractSlot(block, /:tilt-x\s+("[^"]+"|[\d\.-]+)/i) || '0';
      const tiltY = extractSlot(block, /:tilt-y\s+("[^"]+"|[\d\.-]+)/i) || '0';
      const tiltZ = extractSlot(block, /:tilt-z\s+("[^"]+"|[\d\.-]+)/i) || '0';
      const segsStr = extractSlot(block, /:segments\s+([\d]+)/i);
      const segments = segsStr ? parseInt(segsStr, 10) : 24;
      const depthFogStr = extractSlot(block, /:depth-fog\s+([^\s\)]+)/i);
      const depthFog = depthFogStr !== 'false';
      bindings.push({ type: '3d-ring', target, r: rStr, cx, cy, cz, tiltX, tiltY, tiltZ, segments, depthFog, zLayer, sortAfter, zBias });
    } else if (nodeType === '3d-polygon') {
      const ptsStr = extractSlot(block, /:points\s+"([^"]+)"/i) || extractSlot(block, /:pts\s+"([^"]+)"/i);
      const depthFogStr = extractSlot(block, /:depth-fog\s+([^\s\)]+)/i);
      const depthFog = depthFogStr !== 'false';
      const cullBackfaceStr = extractSlot(block, /:cull-backface\s+([^\s\)]+)/i);
      const cullBackface = cullBackfaceStr === 'true';
      bindings.push({ type: '3d-polygon', target, pointsExpr: ptsStr, depthFog, cullBackface, zLayer, sortAfter, zBias });
    } else {
      const textExpr = extractQuoted(headerBlock, 'text');
      if (target && attr && expr) {
        bindings.push({ type: '2d-attr', target, attr, expr, ...(when ? { when } : {}) });
      } else if (target && textExpr) {
        bindings.push({ type: '2d-attr', target, attr: 'textContent', expr: textExpr, ...(when ? { when } : {}) });
      }
      if (target && childForms.length > 0) {
        childForms.forEach((cf) => walkBindingTs(cf, when, target));
      }
    }
  };
  const walkBindingTs = (form: string, inheritedWhen?: string, inheritedTarget?: string | null) => {
    if (!form) return;
    if (/^\(\s*:when\b/i.test(form)) {
      const children = extractChildFormsTs(form);
      let hdr = form;
      for (const cf of children) hdr = hdr.replace(cf, ' ');
      const condM = hdr.match(/^\(\s*:when\s+(?::(?:if|cond|expr)\s+)?"((?:[^"\\]|\\.)*)"/i);
      const cond = condM ? condM[1].replace(/\\"/g, '"') : (extractQuoted(hdr, 'if') || extractQuoted(hdr, 'cond') || extractQuoted(hdr, 'expr'));
      const nextWhen = composeWhenTs(inheritedWhen, cond);
      children.forEach((cf) => walkBindingTs(cf, nextWhen, inheritedTarget));
      return;
    }
    if (/^\(\s*:group\b/i.test(form)) {
      extractChildFormsTs(form).forEach((cf) => walkBindingTs(cf, inheritedWhen, inheritedTarget));
      return;
    }
    // Unwrap anonymous list wrappers like ( <!-- comment --> (:target ...) ... )
    if (!/^\(\s*:[a-zA-Z]/i.test(form)) {
      extractChildFormsTs(form).forEach((cf) => walkBindingTs(cf, inheritedWhen, inheritedTarget));
      return;
    }
    if (/^\(\s*:target\b/i.test(form)) {
      parseTargetTs(form, inheritedWhen);
      return;
    }
    if (/^\(\s*:attr\b/i.test(form)) {
      const target = extractQuoted(form, 'target') || inheritedTarget;
      let attrName = extractQuoted(form, 'name') || extractQuoted(form, 'attr');
      let expr = extractQuoted(form, 'expr');
      const when = composeWhenTs(inheritedWhen, extractQuoted(form, 'when'));
      if (!attrName || !expr) {
        const posM = form.match(/^\(\s*:attr\s+"((?:[^"\\]|\\.)*)"(?:\s+"((?:[^"\\]|\\.)*)")?/i);
        if (posM) {
          if (!attrName) attrName = posM[1].replace(/\\"/g, '"');
          if (!expr && posM[2] !== undefined) expr = posM[2].replace(/\\"/g, '"');
        }
      }
      if (target && attrName && expr) {
        bindings.push({ type: '2d-attr', target, attr: attrName, expr, ...(when ? { when } : {}) });
      }
      return;
    }
    if (/^\(\s*:on-enter\b/i.test(form)) {
      const innerForms = extractChildFormsTs(form);
      let hdr = form;
      for (const inf of innerForms) hdr = hdr.replace(inf, ' ');
      const explicitWhen = extractQuoted(hdr, 'when') || extractQuoted(hdr, 'if');
      const eqVar = extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
      const eqValMatch = hdr.match(/:val\s+("(?:[^"\\]|\\.)*"|true|false|-?\d+(?:\.\d+)?)/i);
      let eqValExpr: string | null = null;
      if (eqValMatch) {
        const raw = eqValMatch[1];
        eqValExpr = raw.startsWith('"') ? `'${raw.slice(1, -1)}'` : raw;
      }
      const enterGuard = explicitWhen || (eqVar && eqValExpr !== null ? `(= ${eqVar} ${eqValExpr})` : undefined);
      const combinedEnter = composeWhenTs(inheritedWhen, enterGuard);
      const taggedWhen = combinedEnter ? `@enter:${combinedEnter.replace(/^@enter:/, '')}` : inheritedWhen;
      innerForms.forEach((child) => walkBindingTs(child, taggedWhen, inheritedTarget));
      return;
    }
    if (/^\(\s*:(?:var|rule)\b/i.test(form)) {
      const nameMatch = form.match(/^\(\s*:(?:var|rule)\s+(?::(?:name|var)\s+)?"([^"]+)"/i)
        || form.match(/:(?:name|var)\s+"([^"]+)"/i)
        || form.match(/^\(\s*:var\s+([a-zA-Z_$][a-zA-Z0-9_$-]*)/i);
      const varName = nameMatch ? nameMatch[1] : null;
      const expr = extractQuoted(form, 'expr');
      const onEnterRaw = extractQuoted(form, 'on-enter') || extractQuoted(form, 'onEnter');
      const inheritedIsEnter = typeof inheritedWhen === 'string' && inheritedWhen.startsWith('@enter:');
      const cleanInherited = inheritedIsEnter ? inheritedWhen.slice(7) : inheritedWhen;
      const when = composeWhenTs(cleanInherited, extractQuoted(form, 'when') || extractQuoted(form, 'if'));
      const onEnter = onEnterRaw
        ? composeWhenTs(cleanInherited, onEnterRaw)
        : (inheritedIsEnter ? (when || cleanInherited) : undefined);
      if (varName && expr) {
        bindings.push({
          type: 'var-update',
          varName,
          expr,
          ...(onEnter ? { onEnter } : (when ? { when } : {})),
        });
      }
      return;
    }
    if (/^\(\s*:text\b/i.test(form)) {
      const target = extractQuoted(form, 'target') || inheritedTarget;
      let expr = extractQuoted(form, 'expr');
      if (!expr) {
        const posM = form.match(/^\(\s*:text\s+"((?:[^"\\]|\\.)*)"/i);
        if (posM) expr = posM[1].replace(/\\"/g, '"');
      }
      const when = composeWhenTs(inheritedWhen, extractQuoted(form, 'when'));
      if (target && expr) {
        bindings.push({ type: '2d-attr', target, attr: 'textContent', expr, ...(when ? { when } : {}) });
      }
    }
  };
  const extractKeywordBlocksTs = (text: string, tag: string): string[] => {
    if (text.indexOf(tag) === -1 && text.toLowerCase().indexOf(tag.toLowerCase()) === -1) return [];
    const parenBlocks = extractSexprBlocks(text, tag);
    if (parenBlocks.length > 0) return parenBlocks;
    const out: string[] = [];
    const safeTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp('(?:^|[\\s(])' + safeTag + '\\s*\\(', 'gi');
    let m: RegExpExecArray | null;
    while ((m = rx.exec(text)) !== null) {
      const openIdx = text.indexOf('(', m.index + (m[0].startsWith('(') ? 1 : 0));
      if (openIdx === -1) continue;
      let depth = 0;
      let inStr = false;
      let endIdx = -1;
      for (let i = openIdx; i < text.length; i++) {
        const ch = text[i];
        if (ch === '"' && (i === 0 || text[i - 1] !== '\\')) {
          inStr = !inStr;
        } else if (!inStr) {
          if (ch === ';') {
            while (i < text.length && text[i] !== '\n') i++;
            continue;
          }
          if (ch === '<' && text.startsWith('<!--', i)) {
            const closeIdx = text.indexOf('-->', i + 4);
            if (closeIdx !== -1) { i = closeIdx + 2; continue; }
          }
          if (ch === '(') depth++;
          else if (ch === ')') {
            depth--;
            if (depth === 0) { endIdx = i; break; }
          }
        }
      }
      if (endIdx !== -1) {
        out.push(`(${tag} ${text.slice(openIdx, endIdx + 1)})`);
        rx.lastIndex = endIdx + 1;
      }
    }
    return out;
  };
  const bindingsRootBlocks = extractKeywordBlocksTs(astText, ':bindings');
  if (bindingsRootBlocks.length > 0) {
    bindingsRootBlocks.forEach((bb) => {
      extractChildFormsTs(bb).forEach((form) => walkBindingTs(form, undefined, null));
    });
  } else {
    extractSexprBlocks(astText, ':target').forEach((block) => parseTargetTs(block, undefined));
  }
  const rulesRootBlocks = extractKeywordBlocksTs(astText, ':rules');
  if (rulesRootBlocks.length > 0) {
    rulesRootBlocks.forEach((rb) => {
      extractChildFormsTs(rb).forEach((form) => walkBindingTs(form, undefined, null));
    });
  }

  // Fallback for flat 2D bindings
  if (bindings.length === 0) {
    const bindRegex = /\(:target\s+"([^"]+)"\s+:attr\s+"([^"]+)"\s+:expr\s+"([^"]+)"\)/gi;
    let bm: RegExpExecArray | null;
    while ((bm = bindRegex.exec(astText)) !== null) {
      bindings.push({
        type: '2d-attr',
        target: bm[1],
        attr: bm[2],
        expr: bm[3],
      });
    }
  }

  // Checkpoints (:pass-expr, :hold-duration, :on-wrong, remediation & assessment summary supported)
  const checkpoints: AstCheckpointConfig[] = [];
  let hasCheckpointMeta = false;
  let assessment: AstAssessmentConfig | undefined;
  const interactiveBlocks = extractSexprBlocks(astText, ':interactive');
  for (const ib of interactiveBlocks) {
    let ibHdr = ib;
    for (const childCp of extractSexprBlocks(ib, ':checkpoint')) ibHdr = ibHdr.replace(childCp, ' ');
    for (const childHs of extractSexprBlocks(ib, ':hotspot')) ibHdr = ibHdr.replace(childHs, ' ');
    const passMarkStr = extractSlot(ibHdr, /:pass-?mark\s+([\d\.]+)/i);
    const summaryStr = extractSlot(ibHdr, /:summary\s+(true|false)/i);
    const requireAllStr = extractSlot(ibHdr, /:require-?all\s+(true|false)/i);
    if (passMarkStr !== null || summaryStr !== null || requireAllStr !== null) {
      assessment = { ...(assessment || {}) };
      if (passMarkStr !== null) assessment.passMark = parseFloat(passMarkStr);
      if (summaryStr !== null) assessment.summary = summaryStr.toLowerCase() === 'true';
      if (requireAllStr !== null) assessment.requireAll = requireAllStr.toLowerCase() === 'true';
    }
  }

  const cpBlocks = extractSexprBlocks(astText, ':checkpoint');
  for (const cpBlock of cpBlocks) {
    const tStr = extractSlot(cpBlock, /:t\s+([\d\.]+)/i);
    const cpTitle = extractQuoted(cpBlock, 'title') || 'Checkpoint';
    const prompt = extractQuoted(cpBlock, 'prompt') || '';
    const ansStr = extractSlot(cpBlock, /:answer\s+(\d+)/i);
    const explanation = extractQuoted(cpBlock, 'explanation') || '';
    const passExpr = extractQuoted(cpBlock, 'pass-expr') || extractQuoted(cpBlock, 'passExpr') || undefined;
    const holdDurStr = extractSlot(cpBlock, /:hold-?duration\s+([\d\.]+)/i);
    const holdDuration = holdDurStr !== null ? parseFloat(holdDurStr) : undefined;
    const rewindToStr = extractSlot(cpBlock, /:(?:rewind-?to|remediate-?to)\s+([\d\.]+)/i);
    const rewindTo = rewindToStr !== null ? parseFloat(rewindToStr) : undefined;
    const requiredStr = extractSlot(cpBlock, /:required\s+(true|false)/i);
    const required = requiredStr !== null ? requiredStr.toLowerCase() === 'true' : undefined;
    const autoRewindStr = extractSlot(cpBlock, /:auto-?rewind\s+(true|false)/i);
    const autoRewind = autoRewindStr !== null ? autoRewindStr.toLowerCase() === 'true' : undefined;
    const topic = extractQuoted(cpBlock, 'topic') || undefined;
    const timeoutStr = extractSlot(cpBlock, /:timeout\s+([\d\.]+)/i);
    const timeout = timeoutStr !== null ? parseFloat(timeoutStr) : undefined;

    const opts: string[] = [];
    const optTagIdx = cpBlock.search(/:options\b/i);
    if (optTagIdx !== -1) {
      const startParen = cpBlock.indexOf('(', optTagIdx);
      if (startParen !== -1) {
        let depth = 0;
        let inStr = false;
        let endParen = -1;
        for (let i = startParen; i < cpBlock.length; i++) {
          const ch = cpBlock[i];
          if (ch === '"' && (i === 0 || cpBlock[i - 1] !== '\\')) {
            inStr = !inStr;
          } else if (!inStr) {
            if (ch === '(') depth++;
            else if (ch === ')') {
              depth--;
              if (depth === 0) {
                endParen = i;
                break;
              }
            }
          }
        }
        if (endParen !== -1) {
          const inside = cpBlock.slice(startParen + 1, endParen);
          const optRegex = /"((?:[^"\\]|\\.)*)"/g;
          let om: RegExpExecArray | null;
          while ((om = optRegex.exec(inside)) !== null) {
            opts.push(om[1].replace(/\\"/g, '"'));
          }
        }
      }
    }

    // Parse :on-wrong ((0 "hint") (1 "hint")) or multiple (:on-wrong (0 "hint")) entries
    const onWrong: Record<number, string> = {};
    let searchFrom = 0;
    while (true) {
      const owMatchIdx = cpBlock.slice(searchFrom).search(/:on-?wrong\s*\(/i);
      if (owMatchIdx === -1) break;
      const absIdx = searchFrom + owMatchIdx;
      const pStart = cpBlock.indexOf('(', absIdx);
      if (pStart === -1) break;
      let depth = 0;
      let inStr = false;
      let pEnd = -1;
      for (let i = pStart; i < cpBlock.length; i++) {
        const ch = cpBlock[i];
        if (ch === '"' && (i === 0 || cpBlock[i - 1] !== '\\')) {
          inStr = !inStr;
        } else if (!inStr) {
          if (ch === '(') depth++;
          else if (ch === ')') {
            depth--;
            if (depth === 0) {
              pEnd = i;
              break;
            }
          }
        }
      }
      if (pEnd === -1) break;
      const owContent = cpBlock.slice(pStart + 1, pEnd);
      const pairRegex = /(\d+)\s+"((?:[^"\\]|\\.)*)"/g;
      let pm: RegExpExecArray | null;
      while ((pm = pairRegex.exec(owContent)) !== null) {
        onWrong[parseInt(pm[1], 10)] = pm[2].replace(/\\"/g, '"');
      }
      searchFrom = pEnd + 1;
    }

    if (tStr && prompt) {
      const cpObj: AstCheckpointConfig = {
        t: parseFloat(tStr),
        title: cpTitle,
        prompt,
        options: opts,
        answer: ansStr !== null ? parseInt(ansStr, 10) : 0,
        explanation,
      };
      if (passExpr) cpObj.passExpr = passExpr;
      if (holdDuration !== undefined) cpObj.holdDuration = holdDuration;
      if (Object.keys(onWrong).length > 0) cpObj.onWrong = onWrong;
      if (rewindTo !== undefined) { cpObj.rewindTo = rewindTo; hasCheckpointMeta = true; }
      if (required !== undefined) { cpObj.required = required; hasCheckpointMeta = true; }
      if (autoRewind !== undefined) { cpObj.autoRewind = autoRewind; hasCheckpointMeta = true; }
      if (topic) { cpObj.topic = topic; hasCheckpointMeta = true; }
      if (timeout !== undefined) { cpObj.timeout = timeout; hasCheckpointMeta = true; }
      checkpoints.push(cpObj);
    }
  }

  // Fallback: extract (:q ...) / (:question ...) blocks (e.g. oak-data-* cartridges) when no :checkpoint entries exist
  if (checkpoints.length === 0) {
    const nonQuestAst = extractSexprBlocks(astText, ':quests').reduce((acc, qb) => acc.replace(qb, ''), astText);
    const qEntryBlocks = extractSexprBlocks(nonQuestAst, ':q').concat(extractSexprBlocks(nonQuestAst, ':question'));
    if (qEntryBlocks.length > 0) {
      const count = qEntryBlocks.length;
      const dur = Math.max(12.0, count * 3.0);
      qEntryBlocks.forEach((qText, qIdx) => {
        const qPrompt = extractQuoted(qText, 'prompt') || extractQuoted(qText, 'q') || '';
        const qAnsMatch = qText.match(/:answer\s+(\d+)/i) || qText.match(/:ans\s+(\d+)/i);
        const qExplanation = extractQuoted(qText, 'explanation') || extractQuoted(qText, 'hint') || '';
        const qOpts: string[] = [];
        const optTagIdx = qText.search(/:options\b/i);
        if (optTagIdx !== -1) {
          const startParen = qText.indexOf('(', optTagIdx);
          if (startParen !== -1) {
            let depth = 0;
            let inStr = false;
            let endParen = -1;
            for (let i = startParen; i < qText.length; i++) {
              const ch = qText[i];
              if (ch === '"' && (i === 0 || qText[i - 1] !== '\\')) inStr = !inStr;
              else if (!inStr) {
                if (ch === '(') depth++;
                else if (ch === ')') {
                  depth--;
                  if (depth === 0) { endParen = i; break; }
                }
              }
            }
            if (endParen !== -1) {
              const inside = qText.slice(startParen + 1, endParen);
              const optRegex = /"((?:[^"\\]|\\.)*)"/g;
              let om: RegExpExecArray | null;
              while ((om = optRegex.exec(inside)) !== null) {
                qOpts.push(om[1].replace(/\\"/g, '"'));
              }
            }
          }
        }
        if (qPrompt) {
          checkpoints.push({
            t: parseFloat((((qIdx + 1) / (count + 1)) * dur).toFixed(2)),
            title: `Question ${qIdx + 1} of ${count}`,
            prompt: qPrompt,
            options: qOpts.length > 0 ? qOpts : ['Correct', 'Incorrect'],
            answer: qAnsMatch ? parseInt(qAnsMatch[1], 10) : 0,
            explanation: qExplanation,
          });
        }
      });
    }
  }

  // Scopes (:scope :target "#id" :x-expr "..." :y-expr "..." :samples 96 :x-range (0 30) :y-range (0 100))
  const scopes: AstScopeConfig[] = [];
  const scopeBlocks = extractSexprBlocks(astText, ':scope');
  for (const sb of scopeBlocks) {
    const target = extractQuoted(sb, 'target') || extractSlot(sb, /:target\s+([^\s\)]+)/i);
    const xExpr = extractQuoted(sb, 'x-expr') || extractQuoted(sb, 'xExpr') || 't';
    const yExpr = extractQuoted(sb, 'y-expr') || extractQuoted(sb, 'yExpr') || '0';
    const samplesStr = extractSlot(sb, /:samples\s+(\d+)/i);
    const samples = samplesStr ? parseInt(samplesStr, 10) : 96;

    const xrMatch = sb.match(/:x-?range\s*\(\s*([\d\.\-]+)\s+([\d\.\-]+)\s*\)/i);
    const yrMatch = sb.match(/:y-?range\s*\(\s*([\d\.\-]+)\s+([\d\.\-]+)\s*\)/i);
    const plotMatch = sb.match(/:plot\s*\(\s*([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s+([\d\.\-]+)\s*\)/i);

    if (target) {
      const scopeEntry: AstScopeConfig = {
        target,
        xExpr,
        yExpr,
        samples,
        xRange: xrMatch ? [parseFloat(xrMatch[1]), parseFloat(xrMatch[2])] : [0, 30],
        yRange: yrMatch ? [parseFloat(yrMatch[1]), parseFloat(yrMatch[2])] : [0, 100],
      };
      if (plotMatch) {
        scopeEntry.plot = [
          parseFloat(plotMatch[1]),
          parseFloat(plotMatch[2]),
          parseFloat(plotMatch[3]),
          parseFloat(plotMatch[4]),
        ];
      }
      scopes.push(scopeEntry);
    }
  }

  // Ledgers (:ledger :id "..." :terms ((:label "..." :expr "..." :color "#...") ...))
  const ledgers: AstLedgerConfig[] = [];
  const ledgerBlocks = extractSexprBlocks(astText, ':ledger');
  for (const lb of ledgerBlocks) {
    const lid = extractQuoted(lb, 'id') || `ledger_${ledgers.length + 1}`;
    const target = extractQuoted(lb, 'target') || `#${lid}`;
    const unit = extractQuoted(lb, 'unit') || '';
    const maxExpr = extractQuoted(lb, 'max') || '';
    const lx = parseFloat(extractSlot(lb, /:x\s+([\d\.\-]+)/i) || '40');
    const ly = parseFloat(extractSlot(lb, /:y\s+([\d\.\-]+)/i) || '400');
    const lw = parseFloat(extractSlot(lb, /:width\s+([\d\.]+)/i) || '320');
    const lh = parseFloat(extractSlot(lb, /:height\s+([\d\.]+)/i) || '20');
    const termBlocks = extractSexprBlocks(lb, ':label');
    const terms: AstLedgerTerm[] = [];
    for (const tb of termBlocks) {
      const label = extractQuoted(tb, 'label') || 'Term';
      const expr = extractQuoted(tb, 'expr') || '0';
      const color = extractQuoted(tb, 'color') || '#38bdf8';
      terms.push({ label, expr, color });
    }
    if (terms.length > 0) {
      ledgers.push({
        id: lid,
        target,
        unit,
        maxExpr,
        x: lx,
        y: ly,
        width: lw,
        height: lh,
        terms,
      });
    }
  }

  // Gestures (:draggable, :clickable, :on-click, :key, :on-key, :holdable)
  const gestures: Array<any> = [];
  const parseGestureValTs = (text: string, key: string): any => {
    const m = text.match(new RegExp(`:${key}\\s+("((?:[^"\\\\]|\\\\.)*)"|true|false|-?\\d+(?:\\.\\d+)?)`, 'i'));
    if (!m) return undefined;
    if (m[2] !== undefined) return m[2].replace(/\\"/g, '"');
    if (m[1] === 'true') return true;
    if (m[1] === 'false') return false;
    const n = Number(m[1]);
    return Number.isFinite(n) ? n : m[1];
  };
  const parseStepTs = (stepText: string): any => {
    const headM = stepText.match(/^\(\s*:([a-zA-Z0-9_-]+)/i);
    if (!headM) return null;
    const kind = headM[1].toLowerCase();
    const children = extractChildFormsTs(stepText);
    if (kind === 'seq' || kind === 'do') {
      const steps = children.map(parseStepTs).filter(Boolean);
      return steps.length > 0 ? { type: kind, steps } : null;
    }
    if (kind === 'if') {
      let hdr = stepText;
      for (const cf of children) hdr = hdr.replace(cf, ' ');
      const condM = hdr.match(/^\(\s*:if\s+(?::(?:cond|expr)\s+)?"((?:[^"\\]|\\.)*)"/i);
      const cond = condM ? condM[1].replace(/\\"/g, '"') : extractQuoted(hdr, 'cond');
      const thenStep = children[0] ? parseStepTs(children[0]) : null;
      const elseStep = children[1] ? parseStepTs(children[1]) : null;
      return cond && thenStep ? { type: 'if', cond, then: thenStep, ...(elseStep ? { else: elseStep } : {}) } : null;
    }
    if (kind === 'set-var') {
      const posM = stepText.match(/^\(\s*:set-var\s+"((?:[^"\\]|\\.)*)"/i);
      const setVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'var') || extractQuoted(stepText, 'name');
      const val = parseGestureValTs(stepText, 'val');
      const fromAttr = extractQuoted(stepText, 'from-attr') || extractQuoted(stepText, 'fromAttr');
      const attr = extractQuoted(stepText, 'attr');
      const valExpr = extractQuoted(stepText, 'val-expr') || extractQuoted(stepText, 'valExpr') || extractQuoted(stepText, 'expr');
      return setVar ? {
        type: 'set-var',
        setVar,
        ...(val !== undefined ? { val } : {}),
        ...(fromAttr ? { fromAttr } : {}),
        ...(attr ? { attr } : {}),
        ...(valExpr ? { valExpr } : {}),
      } : null;
    }
    if (kind === 'step-var') {
      const posM = stepText.match(/^\(\s*:step-var\s+"((?:[^"\\]|\\.)*)"/i);
      const stepVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'var') || extractQuoted(stepText, 'name');
      const delta = parseGestureValTs(stepText, 'delta');
      const min = parseGestureValTs(stepText, 'min');
      const max = parseGestureValTs(stepText, 'max');
      return stepVar ? {
        type: 'step-var',
        stepVar,
        delta: typeof delta === 'number' ? delta : 1,
        ...(typeof min === 'number' ? { min } : {}),
        ...(typeof max === 'number' ? { max } : {}),
      } : null;
    }
    if (kind === 'toggle-var') {
      const posM = stepText.match(/^\(\s*:toggle-var\s+"((?:[^"\\]|\\.)*)"/i);
      const toggleVar = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'var') || extractQuoted(stepText, 'name');
      return toggleVar ? { type: 'toggle-var', toggleVar } : null;
    }
    if (kind === 'clear-var') {
      const posM = stepText.match(/^\(\s*:clear-var\s+"((?:[^"\\]|\\.)*)"/i);
      const varName = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'var') || extractQuoted(stepText, 'name');
      return varName ? { type: 'clear-var', var: varName } : null;
    }
    if (kind === 'reset-var') {
      const posM = stepText.match(/^\(\s*:reset-var\s+"((?:[^"\\]|\\.)*)"/i);
      const varName = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'var') || extractQuoted(stepText, 'name');
      const val = parseGestureValTs(stepText, 'val');
      return varName ? { type: 'reset-var', var: varName, ...(val !== undefined ? { val } : {}) } : null;
    }
    if (kind === 'tone') {
      const posStrM = stepText.match(/^\(\s*:tone\s+"((?:[^"\\]|\\.)*)"/i);
      const posNumM = !posStrM ? stepText.match(/^\(\s*:tone\s+(-?\d+(?:\.\d+)?)\b/i) : null;
      const valSlot = parseGestureValTs(stepText, 'val');
      const toneVal = posStrM ? posStrM[1] : (posNumM ? posNumM[1] : (valSlot !== undefined ? String(valSlot) : null));
      const toneExpr = extractQuoted(stepText, 'expr') || extractQuoted(stepText, 'tone-expr') || undefined;
      return (toneVal || toneExpr) ? { type: 'tone', ...(toneVal ? { tone: toneVal } : {}), ...(toneExpr ? { toneExpr } : {}) } : null;
    }
    if (kind === 'speak') {
      const posM = stepText.match(/^\(\s*:speak\s+"((?:[^"\\]|\\.)*)"/i);
      const text = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'text') || extractQuoted(stepText, 'val');
      const speakExpr = extractQuoted(stepText, 'expr') || undefined;
      const speakLang = extractQuoted(stepText, 'lang') || extractQuoted(stepText, 'speak-lang') || undefined;
      return (text || speakExpr) ? { type: 'speak', ...(text ? { speak: text } : {}), ...(speakExpr ? { speakExpr } : {}), ...(speakLang ? { speakLang } : {}) } : null;
    }
    if (kind === 'speak-var') {
      const posM = stepText.match(/^\(\s*:speak-var\s+"((?:[^"\\]|\\.)*)"/i);
      const varName = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'var') || extractQuoted(stepText, 'name');
      const fallbackVar = extractQuoted(stepText, 'fallback-var') || extractQuoted(stepText, 'fallback') || undefined;
      return varName ? { type: 'speak-var', speakVar: varName, ...(fallbackVar ? { fallbackVar } : {}) } : null;
    }
    if (kind === 'speak-attr') {
      const posM = stepText.match(/^\(\s*:speak-attr\s+"((?:[^"\\]|\\.)*)"/i);
      const attrName = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'attr') || extractQuoted(stepText, 'name');
      return attrName ? { type: 'speak-attr', speakAttr: attrName } : null;
    }
    if (kind === 'action') {
      const posM = stepText.match(/^\(\s*:action\s+"((?:[^"\\]|\\.)*)"/i);
      const action = (posM ? posM[1].replace(/\\"/g, '"') : null) || extractQuoted(stepText, 'name') || extractQuoted(stepText, 'id');
      if (!action) return null;
      const timeline = extractQuoted(stepText, 'timeline');
      const frame = parseGestureValTs(stepText, 'frame');
      const frameLabel = extractQuoted(stepText, 'frame-label') || extractQuoted(stepText, 'frameLabel');
      const play = parseGestureValTs(stepText, 'play');
      const loop = parseGestureValTs(stepText, 'loop');
      const varName = extractQuoted(stepText, 'var');
      const val = parseGestureValTs(stepText, 'val');
      const delta = parseGestureValTs(stepText, 'delta');
      const count = parseGestureValTs(stepText, 'count');
      const attr = extractQuoted(stepText, 'attr');
      const route = extractQuoted(stepText, 'route');
      const preset = extractQuoted(stepText, 'preset');
      const directive = extractQuoted(stepText, 'directive');
      return {
        type: 'action',
        action,
        ...(timeline ? { timeline } : {}),
        ...(frame !== undefined ? { frame } : {}),
        ...(frameLabel ? { frameLabel } : {}),
        ...(play !== undefined ? { play } : {}),
        ...(loop !== undefined ? { loop } : {}),
        ...(varName ? { var: varName } : {}),
        ...(val !== undefined ? { val } : {}),
        ...(typeof delta === 'number' ? { delta } : {}),
        ...(typeof count === 'number' ? { count } : {}),
        ...(attr ? { attr } : {}),
        ...(route ? { route } : {}),
        ...(preset ? { preset } : {}),
        ...(directive ? { directive } : {}),
      };
    }
    return null;
  };
  const gestureRootBlocks = extractKeywordBlocksTs(astText, ':gestures');
  const rawGestureForms: string[] = [];
  const pushGestureFormUnwrapped = (form: string) => {
    if (!form) return;
    if (!/^\(\s*:[a-zA-Z]/i.test(form)) {
      extractChildFormsTs(form).forEach(pushGestureFormUnwrapped);
      return;
    }
    rawGestureForms.push(form);
  };
  gestureRootBlocks.forEach((gb) => {
    extractChildFormsTs(gb).forEach(pushGestureFormUnwrapped);
  });
  if (astText.includes(':on-click') || astText.includes(':on-key') || astText.includes(':hoverable') || astText.includes(':aimable') || astText.includes(':drop-zone') || astText.includes(':sequence') || astText.includes(':chord')) {
    const seenG = new Set(rawGestureForms);
    const extras = (astText.includes(':on-click') ? extractSexprBlocks(astText, ':on-click') : [])
      .concat(astText.includes(':on-key') ? extractSexprBlocks(astText, ':on-key') : [])
      .concat(astText.includes(':hoverable') ? extractSexprBlocks(astText, ':hoverable') : [])
      .concat(astText.includes(':aimable') ? extractSexprBlocks(astText, ':aimable') : [])
      .concat(astText.includes(':drop-zone') ? extractSexprBlocks(astText, ':drop-zone') : [])
      .concat(astText.includes(':sequence') ? extractSexprBlocks(astText, ':sequence') : [])
      .concat(astText.includes(':chord') ? extractSexprBlocks(astText, ':chord') : []);
    for (const extra of extras) {
      if (!seenG.has(extra)) {
        seenG.add(extra);
        rawGestureForms.push(extra);
      }
    }
  }
  let hasRichGestures = false;
  for (const gText of rawGestureForms) {
    const isDraggable = /^\(\s*:draggable\b/i.test(gText);
    const isTrackball = /^\(\s*:trackball\b/i.test(gText);
    const isRotatable = /^\(\s*:rotatable\b/i.test(gText);
    const isAimable = /^\(\s*:aimable\b/i.test(gText);
    const isDropZone = /^\(\s*:drop-zone\b/i.test(gText);
    const isClickable = /^\(\s*:(?:clickable|on-click)\b/i.test(gText);
    const isKey = /^\(\s*:(?:key|on-key)\b/i.test(gText);
    const isHoldable = /^\(\s*:holdable\b/i.test(gText);
    const isHoverable = /^\(\s*:(?:hoverable|on-hover)\b/i.test(gText);
    const isContextMenu = /^\(\s*:(?:contextmenu|on-context)\b/i.test(gText);
    const isSequence = /^\(\s*:sequence\b/i.test(gText);
    const isChord = /^\(\s*:chord\b/i.test(gText);
    const isInteractive = /^\(\s*:interactive\b/i.test(gText);
    if (!isDraggable && !isTrackball && !isRotatable && !isAimable && !isDropZone && !isClickable && !isKey && !isHoldable && !isHoverable && !isContextMenu && !isSequence && !isChord && !isInteractive) continue;
    let chordKeys: string[] | null = null;
    if (isChord) {
      const keysListM = gText.match(/:keys\s+\(([^)]+)\)/i);
      if (keysListM) {
        const parsedKeys: string[] = [];
        const kRe = /"([^"]+)"|([^\s\)]+)/g;
        let km: RegExpExecArray | null;
        while ((km = kRe.exec(keysListM[1])) !== null) {
          parsedKeys.push(km[1] !== undefined ? km[1] : km[2]);
        }
        if (parsedKeys.length > 0) chordKeys = parsedKeys;
      }
    }
    const nestedForms = extractChildFormsTs(gText);
    const seqSteps: any[] = [];
    const steps: any[] = [];
    for (const nf of nestedForms) {
      if (/^\(\s*:step\b/i.test(nf)) {
        const stBody = nf.replace(/^\(\s*:step\b/i, '(');
        const stTarget = extractQuoted(stBody, 'target');
        const stCode = extractQuoted(stBody, 'code');
        const stKey = extractQuoted(stBody, 'key');
        const stFromAttr = extractQuoted(stBody, 'from-attr') || extractQuoted(stBody, 'fromAttr');
        const stStoreVar = extractQuoted(stBody, 'store-var') || extractQuoted(stBody, 'storeVar');
        const stVal = parseGestureValTs(stBody, 'val');
        const stToneRaw = parseGestureValTs(stBody, 'tone');
        const stWhen = extractQuoted(stBody, 'when');
        const stLabel = extractQuoted(stBody, 'label');
        if (stTarget || stCode || stKey) {
          seqSteps.push({
            ...(stTarget ? { target: stTarget } : {}),
            ...(stCode ? { code: stCode } : {}),
            ...(stKey ? { key: stKey } : {}),
            ...(stFromAttr ? { fromAttr: stFromAttr } : {}),
            ...(stStoreVar ? { storeVar: stStoreVar } : {}),
            ...(stVal !== undefined ? { val: stVal } : {}),
            ...(stToneRaw !== undefined ? { tone: String(stToneRaw) } : {}),
            ...(stWhen ? { when: stWhen } : {}),
            ...(stLabel ? { label: stLabel } : {}),
          });
        }
      } else {
        const parsed = parseStepTs(nf);
        if (parsed) steps.push(parsed);
      }
    }
    let hdr = gText;
    for (const nf of nestedForms) hdr = hdr.replace(nf, ' ');
    const body = hdr.replace(/^\(\s*:[a-zA-Z0-9_-]+/, '(');
    const target = extractQuoted(body, 'target');
    const code = extractQuoted(body, 'code');
    const key = extractQuoted(body, 'key');
    const action = extractQuoted(body, 'action');
    const axis = extractQuoted(body, 'axis') || 'xy';
    const min = parseGestureValTs(body, 'min');
    const max = parseGestureValTs(body, 'max');
    const minX = parseGestureValTs(body, 'min-x') ?? parseGestureValTs(body, 'minX');
    const maxX = parseGestureValTs(body, 'max-x') ?? parseGestureValTs(body, 'maxX');
    const minY = parseGestureValTs(body, 'min-y') ?? parseGestureValTs(body, 'minY');
    const maxY = parseGestureValTs(body, 'max-y') ?? parseGestureValTs(body, 'maxY');
    const varName = extractQuoted(body, 'var') || extractQuoted(body, 'bind-var');
    const varX = extractQuoted(body, 'var-x') || extractQuoted(body, 'varX');
    const varY = extractQuoted(body, 'var-y') || extractQuoted(body, 'varY');
    const setVar = extractQuoted(body, 'set-var') || extractQuoted(body, 'set');
    const toggleVar = extractQuoted(body, 'toggle-var') || extractQuoted(body, 'toggle');
    const stepVar = extractQuoted(body, 'step-var');
    const holdVar = extractQuoted(body, 'hold-var');
    const hoverVar = extractQuoted(body, 'hover-var') || extractQuoted(body, 'hoverVar');
    const pressVar = extractQuoted(body, 'press-var') || extractQuoted(body, 'pressVar');
    const activeVar = extractQuoted(body, 'active-var') || extractQuoted(body, 'activeVar');
    const hitTarget = extractQuoted(body, 'hit-target') || extractQuoted(body, 'hitTarget');
    const label = extractQuoted(body, 'label');
    const toneVal = parseGestureValTs(body, 'tone');
    const stateButton = parseGestureValTs(body, 'state-button') === true || parseGestureValTs(body, 'stateButton') === true;
    const bubble = parseGestureValTs(body, 'bubble') === true;
    const holdRaw = parseGestureValTs(body, 'hold');
    const holdDelayRaw = parseGestureValTs(body, 'hold-delay-ms') ?? parseGestureValTs(body, 'holdDelayMs');
    const holdDelayMs = typeof holdDelayRaw === 'number' && Number.isFinite(holdDelayRaw) && holdDelayRaw >= 0 ? holdDelayRaw : undefined;
    const repeatRaw = parseGestureValTs(body, 'repeat-ms') ?? parseGestureValTs(body, 'repeatMs');
    const repeatMs = typeof repeatRaw === 'number' && Number.isFinite(repeatRaw) && repeatRaw > 0 ? repeatRaw : undefined;
    const rateRaw = parseGestureValTs(body, 'rate') ?? parseGestureValTs(body, 'hold-rate') ?? parseGestureValTs(body, 'holdRate');
    const rate = typeof rateRaw === 'number' && Number.isFinite(rateRaw) ? rateRaw : undefined;
    const val = parseGestureValTs(body, 'val');
    const releaseVal = parseGestureValTs(body, 'release-val');
    const onVal = parseGestureValTs(body, 'on-val') ?? parseGestureValTs(body, 'onVal');
    const offVal = parseGestureValTs(body, 'off-val') ?? parseGestureValTs(body, 'offVal');
    const leaveVal = parseGestureValTs(body, 'leave-val');
    const hoverTone = parseGestureValTs(body, 'hover-tone');
    const valExpr = extractQuoted(body, 'val-expr') || extractQuoted(body, 'valExpr');
    const ifExpr = extractQuoted(body, 'if');
    const delta = parseGestureValTs(body, 'delta');
    const poolId = extractQuoted(body, 'pool');
    const gridId = extractQuoted(body, 'grid');
    const clipId = extractQuoted(body, 'clip');
    const timelineId = extractQuoted(body, 'timeline');
    const frameLabel = extractQuoted(body, 'frame-label') || extractQuoted(body, 'frameLabel');
    const actPlay = parseGestureValTs(body, 'play');
    const actLoop = parseGestureValTs(body, 'loop');
    const actCol = parseGestureValTs(body, 'col');
    const actRow = parseGestureValTs(body, 'row');
    const actFrame = parseGestureValTs(body, 'frame');
    const actX = parseGestureValTs(body, 'x');
    const actY = parseGestureValTs(body, 'y');
    const actVx = parseGestureValTs(body, 'vx');
    const actVy = parseGestureValTs(body, 'vy');
    const actTtl = parseGestureValTs(body, 'ttl');
    const actHp = parseGestureValTs(body, 'hp');
    const actRadius = parseGestureValTs(body, 'radius');
    const actRot = parseGestureValTs(body, 'rot');
    const actScale = parseGestureValTs(body, 'scale');
    const actT = parseGestureValTs(body, 't');
    const fromAttr = extractQuoted(body, 'from-attr') || extractQuoted(body, 'fromAttr');
    const fnName = extractQuoted(body, 'fn') || extractQuoted(body, 'func');
    const callArg = parseGestureValTs(body, 'arg');
    const attrName = extractQuoted(body, 'attr');
    const countVal = parseGestureValTs(body, 'count');
    const yawVar = extractQuoted(body, 'yaw-var') || extractQuoted(body, 'yawVar');
    const pitchVar = extractQuoted(body, 'pitch-var') || extractQuoted(body, 'pitchVar');
    const pitchMin = parseGestureValTs(body, 'pitch-min') ?? parseGestureValTs(body, 'pitchMin');
    const pitchMax = parseGestureValTs(body, 'pitch-max') ?? parseGestureValTs(body, 'pitchMax');
    const cxVal = parseGestureValTs(body, 'cx');
    const cyVal = parseGestureValTs(body, 'cy');
    // Declarative :aimable & :drop-zone slots
    const angleVar = extractQuoted(body, 'angle-var') || extractQuoted(body, 'angleVar');
    const distVar = extractQuoted(body, 'dist-var') || extractQuoted(body, 'distVar');
    const angleOffset = parseGestureValTs(body, 'angle-offset') ?? parseGestureValTs(body, 'angleOffset');
    const targetMin = parseGestureValTs(body, 'target-min') ?? parseGestureValTs(body, 'targetMin');
    const targetMax = parseGestureValTs(body, 'target-max') ?? parseGestureValTs(body, 'targetMax');
    const inZoneVar = extractQuoted(body, 'in-zone-var') || extractQuoted(body, 'inZoneVar');
    const sweepVar = extractQuoted(body, 'sweep-var') || extractQuoted(body, 'sweepVar');
    const sweepRate = parseGestureValTs(body, 'sweep-rate') ?? parseGestureValTs(body, 'sweepRate');
    const stageAim = parseGestureValTs(body, 'stage-aim') === true || parseGestureValTs(body, 'stageAim') === true;
    const trackHover = parseGestureValTs(body, 'track-hover') === true || parseGestureValTs(body, 'trackHover') === true;
    const noTransform = parseGestureValTs(body, 'no-transform') === true || parseGestureValTs(body, 'noTransform') === true;
    const dropZone = extractQuoted(body, 'drop-zone') || extractQuoted(body, 'dropZone');
    const zones = extractQuoted(body, 'zones');
    const snapRaw = parseGestureValTs(body, 'snap');
    const snap = typeof snapRaw === 'boolean' ? snapRaw : undefined;
    const snapRadius = parseGestureValTs(body, 'snap-radius') ?? parseGestureValTs(body, 'snapRadius');
    const bringToFrontRaw = parseGestureValTs(body, 'bring-to-front') ?? parseGestureValTs(body, 'bringToFront');
    const bringToFront = typeof bringToFrontRaw === 'boolean' ? bringToFrontRaw : undefined;
    const lockOnDropRaw = parseGestureValTs(body, 'lock-on-drop') ?? parseGestureValTs(body, 'lockOnDrop');
    const lockOnDrop = typeof lockOnDropRaw === 'boolean' ? lockOnDropRaw : undefined;
    const matchAttr = extractQuoted(body, 'match-attr') || extractQuoted(body, 'matchAttr');
    const countVar = extractQuoted(body, 'count-var') || extractQuoted(body, 'countVar');
    const piecesSel = extractQuoted(body, 'pieces');
    const resetTargetSel = extractQuoted(body, 'reset-target') || extractQuoted(body, 'resetTarget');
    const returnOnMissRaw = parseGestureValTs(body, 'return-on-miss') ?? parseGestureValTs(body, 'returnOnMiss');
    const returnOnMiss = typeof returnOnMissRaw === 'boolean' ? returnOnMissRaw : undefined;
    const hoverZoneVar = extractQuoted(body, 'hover-zone-var') || extractQuoted(body, 'hoverZoneVar');
    const dropVar = extractQuoted(body, 'drop-var') || extractQuoted(body, 'dropVar');
    const dropVal = parseGestureValTs(body, 'drop-val') ?? parseGestureValTs(body, 'dropVal');
    const zoneAttr = extractQuoted(body, 'zone-attr') || extractQuoted(body, 'zoneAttr');
    const missVar = extractQuoted(body, 'miss-var') || extractQuoted(body, 'missVar');
    const missDelta = parseGestureValTs(body, 'miss-delta') ?? parseGestureValTs(body, 'missDelta');
    const dropToneVal = parseGestureValTs(body, 'drop-tone') ?? parseGestureValTs(body, 'dropTone');
    const missToneVal = parseGestureValTs(body, 'miss-tone') ?? parseGestureValTs(body, 'missTone');
    // Compound Gesture AST slots (:when, :sequence, :chord)
    const gestureId = extractQuoted(body, 'id');
    const whenExpr = extractQuoted(body, 'when');
    const fromTarget = extractQuoted(body, 'from-target') || extractQuoted(body, 'fromTarget');
    const toTarget = extractQuoted(body, 'to-target') || extractQuoted(body, 'toTarget');
    const fromVar = extractQuoted(body, 'from-var') || extractQuoted(body, 'fromVar');
    const toVar = extractQuoted(body, 'to-var') || extractQuoted(body, 'toVar');
    const progressVar = extractQuoted(body, 'progress-var') || extractQuoted(body, 'progressVar');
    const timeoutMsRaw = parseGestureValTs(body, 'timeout-ms') ?? parseGestureValTs(body, 'timeoutMs');
    const timeoutMs = typeof timeoutMsRaw === 'number' && Number.isFinite(timeoutMsRaw) ? timeoutMsRaw : undefined;
    const cancelOnMissRaw = parseGestureValTs(body, 'cancel-on-miss') ?? parseGestureValTs(body, 'cancelOnMiss');
    const cancelOnMiss = typeof cancelOnMissRaw === 'boolean' ? cancelOnMissRaw : undefined;
    const allowSameRaw = parseGestureValTs(body, 'allow-same') ?? parseGestureValTs(body, 'allowSame');
    const allowSame = typeof allowSameRaw === 'boolean' ? allowSameRaw : undefined;
    const chordMod = extractQuoted(body, 'mod');
    const holdTarget = extractQuoted(body, 'hold-target') || extractQuoted(body, 'holdTarget');
    const armedVar = extractQuoted(body, 'armed-var') || extractQuoted(body, 'armedVar');
    const chordAssistRaw = parseGestureValTs(body, 'chord-assist-ms') ?? parseGestureValTs(body, 'chordAssistMs');
    const chordAssistMs = typeof chordAssistRaw === 'number' && Number.isFinite(chordAssistRaw) ? chordAssistRaw : undefined;
    const latchRaw = parseGestureValTs(body, 'latch');
    const latch = typeof latchRaw === 'boolean' ? latchRaw : undefined;

    const gType = isSequence ? 'sequence' : (isChord ? 'chord' : (isTrackball ? 'trackball' : (isAimable ? 'aimable' : (isDropZone ? 'drop-zone' : (isRotatable ? 'rotatable' : (isKey ? 'key' : (isHoverable ? 'hoverable' : (isContextMenu ? 'contextmenu' : (isInteractive ? 'interactive' : (isClickable ? 'clickable' : (isHoldable ? 'holdable' : 'draggable')))))))))));
    const isExplicitEventGesture = /^\(\s*:(?:on-click|on-key|hoverable|on-hover|contextmenu|on-context|holdable|rotatable|aimable|drop-zone|sequence|chord)\b/i.test(gText);
    if (isExplicitEventGesture || isSequence || isChord || Boolean(whenExpr) || steps.length > 0 || seqSteps.length > 0 || holdVar || holdDelayMs !== undefined || repeatMs !== undefined || rate !== undefined || hoverVar || pressVar || activeVar || hitTarget || stateButton || bubble || action || timelineId || frameLabel || onVal !== undefined || offVal !== undefined || dropZone || zones || typeof actT === 'number' || typeof countVal === 'number') hasRichGestures = true;
    const resolvedHold = (isHoldable || holdRaw === true || Boolean(holdVar) || repeatMs !== undefined)
      ? true
      : (holdRaw === false ? false : undefined);
    const isValidSequence = isSequence && (seqSteps.length > 0 || Boolean(fromTarget && toTarget));
    const isValidChord = isChord && Boolean(target || holdTarget || code || key || (chordKeys && chordKeys.length > 0));
    if ((isKey && (code || key)) || target || isValidSequence || isValidChord) {
      gestures.push({
        type: gType,
        ...(gestureId ? { id: gestureId } : {}),
        ...(whenExpr ? { when: whenExpr } : {}),
        ...(target ? { target } : {}),
        ...(code ? { code } : {}),
        ...(key ? { key } : {}),
        ...(action ? { action } : {}),
        ...(fnName ? { fn: fnName } : {}),
        ...(callArg !== undefined ? { arg: callArg } : {}),
        ...(isDraggable ? { axis, min: typeof min === 'number' ? min : 0, max: typeof max === 'number' ? max : 100 } : {}),
        ...(isDropZone ? {
          axis,
          ...(typeof min === 'number' ? { min } : {}),
          ...(typeof max === 'number' ? { max } : {}),
        } : {}),
        ...((isDraggable || isDropZone) ? {
          ...(typeof minX === 'number' ? { minX } : {}),
          ...(typeof maxX === 'number' ? { maxX } : {}),
          ...(typeof minY === 'number' ? { minY } : {}),
          ...(typeof maxY === 'number' ? { maxY } : {}),
          ...(varX ? { varX } : {}),
          ...(varY ? { varY } : {}),
        } : {}),
        ...((isRotatable || isAimable) ? {
          ...(typeof min === 'number' ? { min } : {}),
          ...(typeof max === 'number' ? { max } : {}),
          ...(typeof cxVal === 'number' ? { cx: cxVal } : {}),
          ...(typeof cyVal === 'number' ? { cy: cyVal } : {}),
        } : {}),
        ...(varName ? { var: varName } : {}),
        ...(setVar ? { setVar } : {}),
        ...(toggleVar ? { toggleVar } : {}),
        ...(stepVar ? { stepVar } : {}),
        ...(holdVar ? { holdVar } : {}),
        ...(fromAttr ? { fromAttr } : {}),
        ...(attrName ? { attr: attrName } : {}),
        ...(resolvedHold !== undefined ? { hold: resolvedHold } : {}),
        ...(holdDelayMs !== undefined ? { holdDelayMs } : {}),
        ...(repeatMs !== undefined ? { repeatMs } : {}),
        ...(rate !== undefined ? { rate } : {}),
        ...(hoverVar ? { hoverVar } : {}),
        ...(pressVar ? { pressVar } : {}),
        ...(activeVar ? { activeVar } : {}),
        ...(hitTarget ? { hitTarget } : {}),
        ...(label ? { label } : {}),
        ...(toneVal !== undefined ? { tone: String(toneVal) } : {}),
        ...(stateButton ? { stateButton: true } : {}),
        ...(bubble ? { bubble: true } : {}),
        ...(val !== undefined ? { val } : {}),
        ...(releaseVal !== undefined ? { releaseVal } : {}),
        ...(onVal !== undefined ? { onVal } : {}),
        ...(offVal !== undefined ? { offVal } : {}),
        ...(leaveVal !== undefined ? { leaveVal } : {}),
        ...(hoverTone !== undefined ? { hoverTone: String(hoverTone) } : {}),
        ...(valExpr ? { valExpr } : {}),
        ...(ifExpr ? { ifExpr } : {}),
        ...(typeof delta === 'number' ? { delta } : {}),
        ...(typeof countVal === 'number' ? { count: countVal } : {}),
        ...(yawVar ? { yawVar } : {}),
        ...(pitchVar ? { pitchVar } : {}),
        ...(typeof pitchMin === 'number' ? { pitchMin } : {}),
        ...(typeof pitchMax === 'number' ? { pitchMax } : {}),
        ...(poolId ? { pool: poolId } : {}),
        ...(gridId ? { grid: gridId } : {}),
        ...(clipId ? { clip: clipId } : {}),
        ...(timelineId ? { timeline: timelineId } : {}),
        ...(frameLabel ? { frameLabel } : {}),
        ...(actPlay !== undefined ? { play: actPlay } : {}),
        ...(actLoop !== undefined ? { loop: actLoop } : {}),
        ...(actCol !== undefined ? { col: actCol } : {}),
        ...(actRow !== undefined ? { row: actRow } : {}),
        ...(actFrame !== undefined ? { frame: actFrame } : {}),
        ...(actX !== undefined ? { x: actX } : {}),
        ...(actY !== undefined ? { y: actY } : {}),
        ...(actVx !== undefined ? { vx: actVx } : {}),
        ...(actVy !== undefined ? { vy: actVy } : {}),
        ...(actTtl !== undefined ? { ttl: actTtl } : {}),
        ...(actHp !== undefined ? { hp: actHp } : {}),
        ...(actRadius !== undefined ? { radius: actRadius } : {}),
        ...(actRot !== undefined ? { rot: actRot } : {}),
        ...(actScale !== undefined ? { scale: actScale } : {}),
        ...(typeof actT === 'number' ? { t: actT } : {}),
        ...(angleVar ? { angleVar } : {}),
        ...(distVar ? { distVar } : {}),
        ...(typeof angleOffset === 'number' ? { angleOffset } : {}),
        ...(typeof targetMin === 'number' ? { targetMin } : {}),
        ...(typeof targetMax === 'number' ? { targetMax } : {}),
        ...(inZoneVar ? { inZoneVar } : {}),
        ...(sweepVar ? { sweepVar } : {}),
        ...(typeof sweepRate === 'number' ? { sweepRate } : {}),
        ...(stageAim ? { stageAim: true } : {}),
        ...(trackHover ? { trackHover: true } : {}),
        ...(noTransform ? { noTransform: true } : {}),
        ...(dropZone ? { dropZone } : {}),
        ...(zones ? { zones } : {}),
        ...(snap !== undefined ? { snap } : {}),
        ...(typeof snapRadius === 'number' ? { snapRadius } : {}),
        ...(bringToFront !== undefined ? { bringToFront } : {}),
        ...(lockOnDrop !== undefined ? { lockOnDrop } : {}),
        ...(matchAttr ? { matchAttr } : {}),
        ...(countVar ? { countVar } : {}),
        ...(piecesSel ? { pieces: piecesSel } : {}),
        ...(resetTargetSel ? { resetTarget: resetTargetSel } : {}),
        ...(returnOnMiss !== undefined ? { returnOnMiss } : {}),
        ...(hoverZoneVar ? { hoverZoneVar } : {}),
        ...(dropVar ? { dropVar } : {}),
        ...(dropVal !== undefined ? { dropVal } : {}),
        ...(zoneAttr ? { zoneAttr } : {}),
        ...(missVar ? { missVar } : {}),
        ...(typeof missDelta === 'number' ? { missDelta } : {}),
        ...(dropToneVal !== undefined ? { dropTone: String(dropToneVal) } : {}),
        ...(missToneVal !== undefined ? { missTone: String(missToneVal) } : {}),
        ...(fromTarget ? { fromTarget } : {}),
        ...(toTarget ? { toTarget } : {}),
        ...(fromVar ? { fromVar } : {}),
        ...(toVar ? { toVar } : {}),
        ...(progressVar ? { progressVar } : {}),
        ...(timeoutMs !== undefined ? { timeoutMs } : {}),
        ...(cancelOnMiss !== undefined ? { cancelOnMiss } : {}),
        ...(allowSame !== undefined ? { allowSame } : {}),
        ...(chordMod ? { mod: chordMod } : {}),
        ...(holdTarget ? { holdTarget } : {}),
        ...(armedVar ? { armedVar } : {}),
        ...(chordAssistMs !== undefined ? { chordAssistMs } : {}),
        ...(latch !== undefined ? { latch } : {}),
        ...(chordKeys && chordKeys.length > 0 ? { keys: chordKeys } : {}),
        ...(seqSteps.length > 0 ? { seqSteps } : {}),
        ...(steps.length > 0 ? { steps } : {}),
      });
    }
  }
  if (gestures.length === 0) {
    const gestRegex = /\(:draggable\s+:target\s+"([^"]+)"\s+:axis\s+"([^"]+)"\s+:min\s+([\d\.\-]+)\s+:max\s+([\d\.\-]+)\)/gi;
    let gm: RegExpExecArray | null;
    while ((gm = gestRegex.exec(astText)) !== null) {
      gestures.push({
        type: 'draggable',
        target: gm[1],
        axis: gm[2],
        min: parseFloat(gm[3]),
        max: parseFloat(gm[4]),
      });
    }
  }

  // Variables & Inputs (strictly case-sensitive; guard JS prototype pollution hazards)
  const isSafeVarKey = (k: string): boolean =>
    k !== '__proto__' && k !== 'constructor' && k !== 'prototype';
  const vars: Record<string, any> = {};
  const varBlocks = extractSexprBlocks(astText, ':var');
  varBlocks.forEach(vb => {
    const vName = extractSlot(vb, /:name\s+"([^"]+)"/i);
    const rawValMatch = vb.match(/:(?:val|initial)\s+([\d\.\-]+|"((?:[^"\\]|\\.)*)"|true|false)/i);
    if (!vName || !isSafeVarKey(vName) || !rawValMatch) return;
    const rawVal = rawValMatch[1];
    let val: any = 0;
    if (rawVal === 'true') val = true;
    else if (rawVal === 'false') val = false;
    else if (rawVal.startsWith('"')) val = (rawValMatch[2] || '').replace(/\\"/g, '"');
    else val = parseFloat(rawVal);

    const minStr = extractSlot(vb, /:min\s+([\d\.\-]+)/i);
    const maxStr = extractSlot(vb, /:max\s+([\d\.\-]+)/i);
    const stepStr = extractSlot(vb, /:step\s+([\d\.]+)/i);
    const unitStr = extractSlot(vb, /:unit\s+"([^"]+)"/i);
    const labelStr = extractSlot(vb, /:label\s+"([^"]+)"/i);

    if (minStr !== null && maxStr !== null) {
      vars[vName] = {
        val,
        min: parseFloat(minStr),
        max: parseFloat(maxStr),
        step: stepStr ? parseFloat(stepStr) : 1,
        hasMin: true,
        hasMax: true,
        hasStep: stepStr !== null,
        hasExplicitBounds: true,
        unit: unitStr || '',
        label: labelStr || vName,
      };
    } else {
      vars[vName] = val;
    }
  });

  // Flat var regex fallback
  if (Object.keys(vars).length === 0) {
    const varRegex = /\(:var\s+:name\s+"([^"]+)"\s+:(?:val|initial)\s+([\d\.\-]+|"((?:[^"\\]|\\.)*)"|true|false)/gi;
    let vm: RegExpExecArray | null;
    while ((vm = varRegex.exec(astText)) !== null) {
      const vName = vm[1];
      if (!isSafeVarKey(vName)) continue;
      const rawVal = vm[2];
      if (rawVal === 'true') vars[vName] = true;
      else if (rawVal === 'false') vars[vName] = false;
      else if (rawVal.startsWith('"')) vars[vName] = (vm[3] || '').replace(/\\"/g, '"');
      else vars[vName] = parseFloat(rawVal);
    }
  }

  // User Input Controls (:inputs or ui:controls)
  const inputs: Array<any> = [];
  const uiControls: Array<any> = [];
  const uiBlocks = extractSexprBlocks(astText, 'ui:controls')
    .concat(extractSexprBlocks(astText, ':ui-controls'))
    .concat(extractSexprBlocks(astText, ':inputs'));

  if (uiBlocks.length > 0) {
    uiBlocks.forEach((blockText) => {
      const inEntries = extractSexprBlocks(blockText, 'control:slider')
        .concat(extractSexprBlocks(blockText, 'control:toggle'))
        .concat(extractSexprBlocks(blockText, 'control:button'))
        .concat(extractSexprBlocks(blockText, 'control:select'))
        .concat(extractSexprBlocks(blockText, ':slider'))
        .concat(extractSexprBlocks(blockText, ':toggle'))
        .concat(extractSexprBlocks(blockText, ':switch'))
        .concat(extractSexprBlocks(blockText, ':button'))
        .concat(extractSexprBlocks(blockText, ':select'))
        .concat(extractSexprBlocks(blockText, ':number'))
        .concat(extractSexprBlocks(blockText, ':stepper'));

      inEntries.forEach((inText) => {
        let ctrlType = 'slider';
        if (inText.includes('control:toggle') || inText.includes(':toggle') || inText.includes(':switch')) {
          ctrlType = 'toggle';
        } else if (inText.includes('control:button') || inText.includes(':button')) {
          ctrlType = 'button';
        } else if (inText.includes('control:select') || inText.includes(':select')) {
          ctrlType = 'select';
        }

        const ctrlId = extractSlot(inText, /:id\s+"([^"]+)"/i)
          || extractSlot(inText, /:id\s+([^\s\)]+)/i)
          || extractSlot(inText, /:var\s+"([^"]+)"/i)
          || extractSlot(inText, /:var\s+([^\s\)]+)/i)
          || `ctrl_${uiControls.length + 1}`;

        const inLabel = extractSlot(inText, /:label\s+"([^"]+)"/i)
          || extractSlot(inText, /:label\s+([^\s\)]+)/i)
          || ctrlId;

        const rawBind = extractSlot(inText, /:bind\s+"([^"]+)"/i)
          || extractSlot(inText, /:bind\s+([^\s\)]+)/i)
          || extractSlot(inText, /:var\s+"([^"]+)"/i)
          || extractSlot(inText, /:var\s+([^\s\)]+)/i)
          || ctrlId;
        const bind = rawBind.replace(/^\*|\*$/g, '');

        const min = parseFloat(extractSlot(inText, /:min\s+([\d\.\-]+)/i) || '0');
        const max = parseFloat(extractSlot(inText, /:max\s+([\d\.\-]+)/i) || '100');
        const step = parseFloat(extractSlot(inText, /:step\s+([\d\.]+)/i) || '1');
        const defaultStr = extractSlot(inText, /:default\s+"?([^"\s\)]+)"?/i)
          || extractSlot(inText, /:val\s+"?([^"\s\)]+)"?/i);
        const defaultVal = defaultStr !== null ? (isNaN(Number(defaultStr)) ? defaultStr : parseFloat(defaultStr)) : undefined;

        let options: string[] = [];
        const optMatch = inText.match(/:options\s*\(([^)]+)\)/i);
        if (optMatch) {
          const matches = optMatch[1].match(/"([^"]+)"|([^\s"]+)/g);
          if (matches) {
            options = matches.map((s) => s.replace(/^"|"$/g, ''));
          }
        }

        inputs.push({
          type: ctrlType === 'toggle' ? 'switch' : (ctrlType === 'button' ? 'button' : (ctrlType === 'select' ? 'select' : 'slider')),
          var: bind,
          label: inLabel,
          min,
          max,
          step,
          ...(options.length > 0 ? { options } : {}),
        });

        uiControls.push({
          id: ctrlId,
          type: ctrlType,
          label: inLabel,
          bind,
          min,
          max,
          step,
          default: defaultVal,
          ...(options.length > 0 ? { options } : {}),
        });
      });
    });
  }

  // Camera (Supports static and dynamic string expressions)
  let camera: { distance: number; pitch: number | string; yaw: number | string; fov: number } | null = null;
  const camBlocks = extractSexprBlocks(astText, ':camera');
  if (camBlocks.length > 0) {
    const cBody = camBlocks[0];
    const getCamVal = (key: string) => {
      const m = cBody.match(new RegExp(`:${key}\\s+("([^"]+)"|([\\d\\.-]+))`, 'i'));
      return m ? (m[2] !== undefined ? m[2] : m[3]) : null;
    };
    const distStr = getCamVal('distance');
    const pitchStr = getCamVal('pitch');
    const yawStr = getCamVal('yaw');
    const fovStr = getCamVal('fov');
    camera = {
      distance: distStr ? parseFloat(distStr) : 500,
      pitch: pitchStr ? (isNaN(Number(pitchStr)) ? pitchStr : parseFloat(pitchStr)) : 20,
      yaw: yawStr ? (isNaN(Number(yawStr)) ? yawStr : parseFloat(yawStr)) : 0,
      fov: fovStr ? parseFloat(fovStr) : 60,
    };
  } else {
    const camMatch = astText.match(/\(:camera\s+:distance\s+([\d\.]+)\s+:pitch\s+([\d\.\-]+)\s+:yaw\s+([\d\.\-]+)\s+:fov\s+([\d\.]+)\)/i);
    if (camMatch) {
      camera = {
        distance: parseFloat(camMatch[1]),
        pitch: parseFloat(camMatch[2]),
        yaw: parseFloat(camMatch[3]),
        fov: parseFloat(camMatch[4]),
      };
    }
  }

  const extractStringListTs = (block: string, slotName: string): string[] => {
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
    const items: string[] = [];
    const itemRe = /"((?:[^"\\]|\\.)*)"/g;
    let im: RegExpExecArray | null;
    while ((im = itemRe.exec(inside)) !== null) {
      items.push(im[1].replace(/\\"/g, '"'));
    }
    return items;
  };

  const entityPools: Array<any> = [];
  extractSexprBlocks(astText, ':entity-pool').forEach((pb, idx) => {
    const pid = extractQuoted(pb, 'id') || `pool_${idx + 1}`;
    const symbol = extractQuoted(pb, 'symbol');
    const container = extractQuoted(pb, 'container') || extractQuoted(pb, 'target');
    const capacity = parseGestureValTs(pb, 'capacity');
    const width = parseGestureValTs(pb, 'width');
    const height = parseGestureValTs(pb, 'height');
    const radius = parseGestureValTs(pb, 'radius');
    const gravity = parseGestureValTs(pb, 'gravity');
    const drag = parseGestureValTs(pb, 'drag');
    const bounds = extractQuoted(pb, 'bounds');
    const boundsRect = extractQuoted(pb, 'bounds-rect') || extractQuoted(pb, 'boundsRect');
    const ttl = parseGestureValTs(pb, 'ttl');
    const hp = parseGestureValTs(pb, 'hp');
    const autoSpawnRate = parseGestureValTs(pb, 'auto-spawn-rate');
    const initialCount = parseGestureValTs(pb, 'initial-count');
    const spawnX = parseGestureValTs(pb, 'spawn-x');
    const spawnY = parseGestureValTs(pb, 'spawn-y');
    const spawnVx = parseGestureValTs(pb, 'spawn-vx');
    const spawnVy = parseGestureValTs(pb, 'spawn-vy');
    const spawnJitterX = parseGestureValTs(pb, 'spawn-jitter-x');
    const spawnJitterY = parseGestureValTs(pb, 'spawn-jitter-y');
    const spawnJitterVx = parseGestureValTs(pb, 'spawn-jitter-vx');
    const spawnJitterVy = parseGestureValTs(pb, 'spawn-jitter-vy');
    const countVar = extractQuoted(pb, 'count-var') || extractQuoted(pb, 'countVar');
    const fill = extractQuoted(pb, 'fill');
    entityPools.push({
      id: pid,
      ...(symbol ? { symbol } : {}),
      ...(container ? { container } : {}),
      ...(typeof capacity === 'number' ? { capacity } : {}),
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

  const collisions: Array<any> = [];
  extractSexprBlocks(astText, ':collide').forEach((cb) => {
    const a = extractQuoted(cb, 'a');
    if (!a) return;
    const b = extractQuoted(cb, 'b');
    const target = extractQuoted(cb, 'target');
    const bX = parseGestureValTs(cb, 'b-x');
    const bY = parseGestureValTs(cb, 'b-y');
    const bR = parseGestureValTs(cb, 'b-r');
    const bW = parseGestureValTs(cb, 'b-w');
    const bH = parseGestureValTs(cb, 'b-h');
    const shape = extractQuoted(cb, 'shape');
    const despawnA = parseGestureValTs(cb, 'despawn-a');
    const despawnB = parseGestureValTs(cb, 'despawn-b');
    const damageA = parseGestureValTs(cb, 'damage-a');
    const damageB = parseGestureValTs(cb, 'damage-b');
    const incVar = extractQuoted(cb, 'inc-var') || extractQuoted(cb, 'score-var');
    const delta = parseGestureValTs(cb, 'delta');
    const setVar = extractQuoted(cb, 'set-var');
    const setVal = parseGestureValTs(cb, 'set-val');
    const spawnPool = extractQuoted(cb, 'spawn-pool');
    const sound = parseGestureValTs(cb, 'sound');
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

  const grids: Array<any> = [];
  extractSexprBlocks(astText, ':grid').forEach((gb, idx) => {
    const gid = extractQuoted(gb, 'id') || `grid_${idx + 1}`;
    const target = extractQuoted(gb, 'target') || extractQuoted(gb, 'container');
    const cols = parseGestureValTs(gb, 'cols');
    const rows = parseGestureValTs(gb, 'rows');
    const cellW = parseGestureValTs(gb, 'cell-w');
    const cellH = parseGestureValTs(gb, 'cell-h');
    const x = parseGestureValTs(gb, 'x');
    const y = parseGestureValTs(gb, 'y');
    const gap = parseGestureValTs(gb, 'gap');
    const rx = parseGestureValTs(gb, 'rx');
    const stroke = extractQuoted(gb, 'stroke');
    const palette = extractStringListTs(gb, 'palette');
    const symbols = extractStringListTs(gb, 'symbols');
    const initial = extractQuoted(gb, 'initial');
    const rule = extractQuoted(gb, 'rule');
    const stepHz = parseGestureValTs(gb, 'step-hz');
    const wrap = parseGestureValTs(gb, 'wrap');
    const interactive = parseGestureValTs(gb, 'interactive');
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

  const clipTimelines: Array<any> = [];
  extractSexprBlocks(astText, ':clip-timeline').forEach((tb, idx) => {
    const cid = extractQuoted(tb, 'id') || `clip_${idx + 1}`;
    const target = extractQuoted(tb, 'target');
    const mode = extractQuoted(tb, 'mode');
    const frames = extractStringListTs(tb, 'frames');
    const fps = parseGestureValTs(tb, 'fps');
    const loop = parseGestureValTs(tb, 'loop');
    const autoplay = parseGestureValTs(tb, 'autoplay');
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

  const crosswords: Array<any> = [];
  extractSexprBlocks(astText, ':crossword').forEach((cb, idx) => {
    const cwid = extractQuoted(cb, 'id') || `crossword_${idx + 1}`;
    const target = extractQuoted(cb, 'target') || extractQuoted(cb, 'container');
    const cluesTarget = extractQuoted(cb, 'clues-target') || extractQuoted(cb, 'cluesTarget');
    const prefix = extractQuoted(cb, 'prefix');
    const cols = parseGestureValTs(cb, 'cols');
    const rows = parseGestureValTs(cb, 'rows');
    const cellSize = parseGestureValTs(cb, 'cell-size') ?? parseGestureValTs(cb, 'cellSize');
    const x = parseGestureValTs(cb, 'x');
    const y = parseGestureValTs(cb, 'y');
    const gap = parseGestureValTs(cb, 'gap');
    const rx = parseGestureValTs(cb, 'rx');
    const clues: Array<any> = [];
    extractSexprBlocks(cb, ':clue').forEach((clb) => {
      const num = parseGestureValTs(clb, 'num');
      const dirRaw = extractQuoted(clb, 'dir') || 'across';
      const row = parseGestureValTs(clb, 'row');
      const col = parseGestureValTs(clb, 'col');
      const answer = (extractQuoted(clb, 'answer') || '').toUpperCase().replace(/[^A-Z]/g, '');
      const hint = extractQuoted(clb, 'hint') || extractQuoted(clb, 'clue') || '';
      if (answer && typeof row === 'number' && typeof col === 'number') {
        clues.push({
          ...(typeof num === 'number' ? { num } : {}),
          dir: dirRaw.toLowerCase() === 'down' ? 'down' : 'across',
          row,
          col,
          answer,
          hint,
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
        ...(typeof gap === 'number' ? { gap } : {}),
        ...(typeof rx === 'number' ? { rx } : {}),
        clues,
      });
    }
  });

  const matchBoards: Array<any> = [];
  extractSexprBlocks(astText, ':match-board').forEach((mb, idx) => {
    const mbid = extractQuoted(mb, 'id') || `match_board_${idx + 1}`;
    const zonesTarget = extractQuoted(mb, 'zones-target') || extractQuoted(mb, 'zonesTarget') || extractQuoted(mb, 'target');
    const trayTarget = extractQuoted(mb, 'tray-target') || extractQuoted(mb, 'trayTarget');
    const prefix = extractQuoted(mb, 'prefix');
    const modeRaw = (extractQuoted(mb, 'mode') || 'match').toLowerCase();
    const mode = modeRaw === 'bucket' || modeRaw === 'sort' ? 'bucket' : (modeRaw === 'order' ? 'order' : 'match');
    const instantCheckRaw = parseGestureValTs(mb, 'instant-check') ?? parseGestureValTs(mb, 'instantCheck');
    const snapBackRaw = parseGestureValTs(mb, 'snap-back') ?? parseGestureValTs(mb, 'snapBack');
    const shuffleRaw = parseGestureValTs(mb, 'shuffle');
    const itemW = parseGestureValTs(mb, 'item-w') ?? parseGestureValTs(mb, 'itemW');
    const itemH = parseGestureValTs(mb, 'item-h') ?? parseGestureValTs(mb, 'itemH');
    const zoneW = parseGestureValTs(mb, 'zone-w') ?? parseGestureValTs(mb, 'zoneW');
    const zoneH = parseGestureValTs(mb, 'zone-h') ?? parseGestureValTs(mb, 'zoneH');
    const rx = parseGestureValTs(mb, 'rx');

    const zones: Array<any> = [];
    extractSexprBlocks(mb, ':zone').forEach((zb, zIdx) => {
      const zid = extractQuoted(zb, 'id') || `zone_${zIdx + 1}`;
      const label = extractQuoted(zb, 'label') || '';
      const accept = extractQuoted(zb, 'accept') || extractQuoted(zb, 'group') || zid;
      const el = extractQuoted(zb, 'el') || extractQuoted(zb, 'selector');
      const zx = parseGestureValTs(zb, 'x');
      const zy = parseGestureValTs(zb, 'y');
      const zw = parseGestureValTs(zb, 'w') ?? parseGestureValTs(zb, 'width');
      const zh = parseGestureValTs(zb, 'h') ?? parseGestureValTs(zb, 'height');
      const cap = parseGestureValTs(zb, 'capacity');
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
          ...(color ? { color } : {}),
        });
      }
    });

    const items: Array<any> = [];
    extractSexprBlocks(mb, ':item').forEach((ib, iIdx) => {
      const iid = extractQuoted(ib, 'id') || `item_${iIdx + 1}`;
      const label = extractQuoted(ib, 'label') || iid;
      const group = extractQuoted(ib, 'group') || extractQuoted(ib, 'accept') || iid;
      const el = extractQuoted(ib, 'el') || extractQuoted(ib, 'selector');
      const ix = parseGestureValTs(ib, 'x');
      const iy = parseGestureValTs(ib, 'y');
      const iw = parseGestureValTs(ib, 'w') ?? parseGestureValTs(ib, 'width');
      const ih = parseGestureValTs(ib, 'h') ?? parseGestureValTs(ib, 'height');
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
          ...(color ? { color } : {}),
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
        items,
      });
    }
  });

  const circuitLabs: Array<any> = [];
  extractSexprBlocks(astText, ':circuit-lab').forEach((clb, idx) => {
    const clId = extractQuoted(clb, 'id') || `circuit_lab_${idx + 1}`;
    const terminalsTarget = extractQuoted(clb, 'terminals-target') || extractQuoted(clb, 'terminalsTarget') || '#cl-terminals-root';
    const wiresTarget = extractQuoted(clb, 'wires-target') || extractQuoted(clb, 'wiresTarget') || '#cl-wires-root';
    const icSocketTarget = extractQuoted(clb, 'ic-socket-target') || extractQuoted(clb, 'icSocketTarget') || '#cl-ic-socket-root';
    const checklistTarget = extractQuoted(clb, 'checklist-target') || extractQuoted(clb, 'checklistTarget') || '#cl-checklist-root';
    const prefix = extractQuoted(clb, 'prefix') || 'cl';
    const views: Array<any> = [];
    extractSexprBlocks(clb, ':view').forEach((vb, vIdx) => {
      const vid = extractQuoted(vb, 'id') || `view_${vIdx + 1}`;
      const label = extractQuoted(vb, 'label') || vid;
      const vx = parseGestureValTs(vb, 'x');
      const vy = parseGestureValTs(vb, 'y');
      const vw = parseGestureValTs(vb, 'w') ?? parseGestureValTs(vb, 'width');
      const vh = parseGestureValTs(vb, 'h') ?? parseGestureValTs(vb, 'height');
      if (typeof vx === 'number' && typeof vy === 'number' && typeof vw === 'number' && typeof vh === 'number') {
        views.push({ id: vid, label, x: vx, y: vy, w: vw, h: vh });
      }
    });
    const terminals: Array<any> = [];
    extractSexprBlocks(clb, ':terminal').forEach((tb, tIdx) => {
      const tid = extractQuoted(tb, 'id') || String(tIdx + 1);
      const label = extractQuoted(tb, 'label') || tid;
      const part = extractQuoted(tb, 'part') || 'misc';
      const color = extractQuoted(tb, 'color') || '#f59e0b';
      const tx = parseGestureValTs(tb, 'x');
      const ty = parseGestureValTs(tb, 'y');
      if (typeof tx === 'number' && typeof ty === 'number') {
        terminals.push({ id: tid, label, part, color, x: tx, y: ty });
      }
    });
    const stations: Array<any> = [];
    extractSexprBlocks(clb, ':station').forEach((sb, sIdx) => {
      const khz = parseGestureValTs(sb, 'khz');
      const name = extractQuoted(sb, 'name') || `Station ${sIdx + 1}`;
      const freq = parseGestureValTs(sb, 'freq');
      const pattern = extractQuoted(sb, 'pattern') || 'chime';
      if (typeof khz === 'number') {
        stations.push({ khz, name, freq: typeof freq === 'number' ? freq : 523.25, pattern });
      }
    });
    const ics: Array<any> = [];
    extractSexprBlocks(clb, ':ic').forEach((ib, iIdx) => {
      const icId = extractQuoted(ib, 'id') || `ic_${iIdx + 1}`;
      const name = extractQuoted(ib, 'name') || icId.toUpperCase();
      const subtitle = extractQuoted(ib, 'subtitle') || '';
      const family = extractQuoted(ib, 'family') || 'timer';
      const pins = parseGestureValTs(ib, 'pins');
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
        desc,
      });
    });
    const projects: Array<any> = [];
    extractSexprBlocks(clb, ':project').forEach((pb, pIdx) => {
      const pid = extractQuoted(pb, 'id') || `p${pIdx + 1}`;
      const num = parseGestureValTs(pb, 'num');
      const pTitle = extractQuoted(pb, 'title') || `Project ${pIdx + 1}`;
      const pMode = extractQuoted(pb, 'mode') || 'radio';
      const pAc = parseGestureValTs(pb, 'ac');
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
        ...(focusView ? { view: focusView } : {}),
      });
    });
    if (terminals.length > 0) {
      circuitLabs.push({ id: clId, terminalsTarget, wiresTarget, icSocketTarget, checklistTarget, prefix, views, terminals, stations, ics, projects });
    }
  });

  const brickBuilders: Array<any> = [];
  extractSexprBlocks(astText, ':brick-builder').forEach((bbb, idx) => {
    const bbId = extractQuoted(bbb, 'id') || `brick_builder_${idx + 1}`;
    const target = extractQuoted(bbb, 'target') || '#brick-builder-root';
    const prefix = extractQuoted(bbb, 'prefix') || 'bb';
    const cols = parseGestureValTs(bbb, 'cols');
    const rows = parseGestureValTs(bbb, 'rows');
    const maxZ = parseGestureValTs(bbb, 'max-z') ?? parseGestureValTs(bbb, 'maxZ');
    const originX = parseGestureValTs(bbb, 'origin-x') ?? parseGestureValTs(bbb, 'originX');
    const originY = parseGestureValTs(bbb, 'origin-y') ?? parseGestureValTs(bbb, 'originY');
    const tileW = parseGestureValTs(bbb, 'tile-w') ?? parseGestureValTs(bbb, 'tileW');
    const tileH = parseGestureValTs(bbb, 'tile-h') ?? parseGestureValTs(bbb, 'tileH');
    const layerH = parseGestureValTs(bbb, 'layer-h') ?? parseGestureValTs(bbb, 'layerH');
    const initialPreset = extractQuoted(bbb, 'initial-preset') || extractQuoted(bbb, 'initialPreset') || '';
    const presets: Array<any> = [];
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
          rot: Number(parts[5]) || 0,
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
      presets,
    });
  });

  // Particle Emitters (:emitters / :emitter / :particle-pool)
  const emitters: Array<any> = [];
  const emitterContainerBlocks = extractSexprBlocks(astText, ':emitters');
  const emitterBlocks = emitterContainerBlocks.length > 0
    ? extractSexprBlocks(emitterContainerBlocks[0], ':emitter').concat(extractSexprBlocks(emitterContainerBlocks[0], ':particle-pool'))
    : extractSexprBlocks(astText, ':emitter').concat(extractSexprBlocks(astText, ':particle-pool'));
  emitterBlocks.forEach((emText) => {
    const emId = extractSlot(emText, /:id\s+"([^"]+)"/i) || extractSlot(emText, /:id\s+([^\s\)]+)/i) || `emitter_${emitters.length + 1}`;
    const count = parseInt(extractSlot(emText, /:count\s+(\d+)/i) || '80', 10);
    const speed = parseFloat(extractSlot(emText, /:speed\s+([\d\.\-]+)/i) || '120');
    const radius = parseFloat(extractSlot(emText, /:radius\s+([\d\.]+)/i) || '4');
    const gravity = parseFloat(extractSlot(emText, /:gravity\s+([\d\.\-]+)/i) || '0');
    const fill = extractSlot(emText, /:fill\s+"([^"]+)"/i) || '#38bdf8';
    const wrapMode = extractSlot(emText, /:wrapMode\s+"([^"]+)"/i) || 'bounce';
    const boundsEl = extractSlot(emText, /:boundsElement\s+"([^"]+)"/i) || extractSlot(emText, /:boundsElement\s+([^\s\)]+)/i);
    const emRestStr = extractSlot(emText, /:(?:restitution|bounce)\s+([\d\.]+)/i);
    const emFricStr = extractSlot(emText, /:friction\s+([\d\.]+)/i);
    const emSubStr = extractSlot(emText, /:substeps\s+(\d+)/i);
    const speedExpr = extractQuoted(emText, 'speed-expr') || extractQuoted(emText, 'speedExpr') || null;
    const countExpr = extractQuoted(emText, 'count-expr') || extractQuoted(emText, 'countExpr') || null;
    const phaseExpr = extractQuoted(emText, 'phase-expr') || extractQuoted(emText, 'phaseExpr') || null;
    const clampXExpr = extractQuoted(emText, 'clamp-x-expr') || extractQuoted(emText, 'clampXExpr') || null;
    const placeholderSelector = extractQuoted(emText, 'placeholder-selector') || extractQuoted(emText, 'placeholderSelector') || null;
    const liquidMinYStr = extractSlot(emText, /:liquid-min-y\s+([\d\.\-]+)/i);
    const liquidMinY = liquidMinYStr !== null ? parseFloat(liquidMinYStr) : undefined;
    const phaseSyncMatch = emText.match(/:phase-?sync\s+(true|false)/i);
    const phaseSync = phaseSyncMatch ? phaseSyncMatch[1] === 'true' : false;
    const minX = parseFloat(extractSlot(emText, /:minX\s+([\d\.\-]+)/i) || '40');
    const maxX = parseFloat(extractSlot(emText, /:maxX\s+([\d\.\-]+)/i) || '760');
    const minY = parseFloat(extractSlot(emText, /:minY\s+([\d\.\-]+)/i) || '40');
    const maxY = parseFloat(extractSlot(emText, /:maxY\s+([\d\.\-]+)/i) || '440');
    const obstacles: Array<any> = [];
    const obsContainerBlocks = extractSexprBlocks(emText, ':obstacles');
    if (obsContainerBlocks.length > 0) {
      extractSexprBlocks(obsContainerBlocks[0], ':obstacle').forEach((obText) => {
        const obsTarget = extractSlot(obText, /:target\s+"([^"]+)"/i) || extractSlot(obText, /:target\s+([^\s\)]+)/i);
        const bounce = parseFloat(extractSlot(obText, /:(?:restitution|bounce)\s+([\d\.]+)/i) || '1.0');
        const refract = parseFloat(extractSlot(obText, /:refract\s+([\d\.]+)/i) || '0');
        const friction = parseFloat(extractSlot(obText, /:friction\s+([\d\.]+)/i) || '0');
        if (obsTarget) obstacles.push({ target: obsTarget, bounce, refract, friction });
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
      obstacles,
    });
  });

  // Computed Reactive Variables (:computed ((:name "..." :expr "...") ...))
  const computed: Array<{ name: string; expr: string }> = [];
  const computedRootBlocks = extractKeywordBlocksTs(astText, ':computed');
  const pushComputedForm = (form: string) => {
    if (!form) return;
    if (!/^\(\s*:[a-zA-Z]/i.test(form)) {
      extractChildFormsTs(form).forEach(pushComputedForm);
      return;
    }
    const cname = extractQuoted(form, 'name') || extractQuoted(form, 'var');
    const cexpr = extractQuoted(form, 'expr');
    if (cname && cexpr !== null) {
      computed.push({ name: cname, expr: cexpr });
    }
  };
  computedRootBlocks.forEach((cb) => {
    extractChildFormsTs(cb).forEach(pushComputedForm);
  });

  const hasNonDraggableGestures = gestures.some((g) => g && g.type && g.type !== 'draggable');
  const shouldCompleteBinary = options?.completeBinary !== undefined
    ? Boolean(options.completeBinary)
    : Boolean(
        hasRichGestures ||
        hasNonDraggableGestures ||
        hasCheckpointMeta ||
        assessment ||
        emitters.length > 0 ||
        skills.length > 0 ||
        definedSkills ||
        crosswords.length > 0 ||
        matchBoards.length > 0 ||
        circuitLabs.length > 0 ||
        brickBuilders.length > 0 ||
        scripts.length > 0 ||
        shapes.length > 0 ||
        motions.length > 0
      );

  return compileSceneToBytecode({
    id,
    type,
    title,
    stage,
    duration,
    video,
    videoFit,
    has3D: Boolean(camera),
    hasVideo: Boolean(video),
    camera,
    keyframes,
    subtitles,
    bindings,
    checkpoints,
    ...(assessment ? { assessment } : {}),
    scopes,
    ledgers,
    gestures,
    vars,
    ...(computed.length > 0 ? { computed } : {}),
    ...(emitters.length > 0 ? { emitters } : {}),
    inputs,
    uiControls,
    ...(entityPools.length > 0 ? { entityPools } : {}),
    ...(collisions.length > 0 ? { collisions } : {}),
    ...(grids.length > 0 ? { grids } : {}),
    ...(clipTimelines.length > 0 ? { clipTimelines } : {}),
    ...(crosswords.length > 0 ? { crosswords } : {}),
    ...(matchBoards.length > 0 ? { matchBoards } : {}),
    ...(circuitLabs.length > 0 ? { circuitLabs } : {}),
    ...(brickBuilders.length > 0 ? { brickBuilders } : {}),
    ...(scripts.length > 0 ? { scripts } : {}),
    ...(shapes.length > 0 ? { shapes } : {}),
    ...(motions.length > 0 ? { motions } : {}),
    ...(skills.length > 0 ? { skills } : {}),
    ...(definedSkills ? { definedSkills } : {}),
    ...(shouldCompleteBinary ? { completeBinary: true } : {}),
    ...(options?.svgMarkup ? { svgMarkup: options.svgMarkup } : {}),
  });
}
