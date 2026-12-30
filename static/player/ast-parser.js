/**
 * static/player/ast-parser.js
 * Pure S-Expression (.ast) Scene Parser (parseAst)
 * Delegates binary .astb payloads to ast-bytecode-decoder.js; math/expressions live in ast-expr.js.
 */
(function (global) {
  'use strict';

  function _decompileBytecode(buffer) {
    const fn = global.decompileBytecode || (typeof window !== 'undefined' ? window.decompileBytecode : undefined);
    return typeof fn === 'function' ? fn(buffer) : null;
  }

  const _QUOTED_RE_CACHE = Object.create(null);
  const _QUOTED_FB_RE_CACHE = Object.create(null);
  const _SEXPR_RE_CACHE = Object.create(null);
  const _KW_RE_CACHE = Object.create(null);
  const _NUM_RE_CACHE = Object.create(null);
  const _BOOL_RE_CACHE = Object.create(null);

  function _getQuotedRe(key) {
    let r = _QUOTED_RE_CACHE[key];
    if (!r) {
      const safeK = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      r = new RegExp(`:${safeK}\\s+"([^"\\\\]*(?:\\\\.[^"\\\\]*)*)"`, 'i');
      _QUOTED_RE_CACHE[key] = r;
    }
    return r;
  }

  /** Linear O(N) scanner for a `:key "..."` slot inside an S-expression block (zero ReDoS risk). */
  function _scanQuotedSlot(block, key) {
    const lower = block.toLowerCase();
    const needle = ':' + key.toLowerCase();
    let searchFrom = 0;
    while (searchFrom < lower.length) {
      const idx = lower.indexOf(needle, searchFrom);
      if (idx === -1) return null;
      const afterKey = idx + needle.length;
      if (afterKey >= block.length || !/\s/.test(block[afterKey])) {
        searchFrom = afterKey;
        continue;
      }
      let p = afterKey;
      while (p < block.length && /\s/.test(block[p])) p++;
      if (p < block.length && block[p] === '"') {
        let qEnd = -1;
        for (let qi = p + 1; qi < block.length; qi++) {
          const qc = block[qi];
          if (qc === '\\') { qi++; continue; }
          if (qc === '"') { qEnd = qi; break; }
        }
        if (qEnd > p) {
          return { start: idx, end: qEnd + 1, value: block.slice(p + 1, qEnd) };
        }
      }
      searchFrom = afterKey;
    }
    return null;
  }

  function _getQuotedFbRe(key) {
    let r = _QUOTED_FB_RE_CACHE[key];
    if (!r) {
      const safeK = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      r = new RegExp(`:${safeK}\\s+([^\\s\\)]+)`, 'i');
      _QUOTED_FB_RE_CACHE[key] = r;
    }
    return r;
  }

  function _getSexprRe(tag) {
    let r = _SEXPR_RE_CACHE[tag];
    if (!r) {
      const safeTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      r = new RegExp('\\(' + safeTag + '[\\s)]', 'gi');
      _SEXPR_RE_CACHE[tag] = r;
    }
    r.lastIndex = 0;
    return r;
  }

  function _getKwRe(tag) {
    let r = _KW_RE_CACHE[tag];
    if (!r) {
      const safeTag = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      r = new RegExp(`(?:^|[\\s(])${safeTag}\\s+\\(`, 'gi');
      _KW_RE_CACHE[tag] = r;
    }
    r.lastIndex = 0;
    return r;
  }

  function _getNumRe(key) {
    let r = _NUM_RE_CACHE[key];
    if (!r) {
      r = new RegExp(`:${key}\\s+(-?\\d+(?:\\.\\d+)?)\\b`, 'i');
      _NUM_RE_CACHE[key] = r;
    }
    return r;
  }

  function _getBoolRe(key) {
    let r = _BOOL_RE_CACHE[key];
    if (!r) {
      r = new RegExp(`:${key}\\s+(true|false)\\b`, 'i');
      _BOOL_RE_CACHE[key] = r;
    }
    return r;
  }

  /**
   * Parses S-Expression (.ast) or Bytecode (.astb) into structured scene configuration
   * Supports :camera, :keyframes, :subtitles, 2D bindings, and 3D nodes/lines/rings/polygons
   */
  function parseAst(astContent) {
    if (!astContent) return null;
    if (astContent instanceof ArrayBuffer || (typeof Uint8Array !== 'undefined' && astContent instanceof Uint8Array)) {
      return _decompileBytecode(astContent);
    }
    if (typeof astContent === 'string' && astContent.startsWith('ASTB')) {
      const u8 = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(astContent) : null;
      if (u8) return _decompileBytecode(u8);
    }
    if (typeof astContent !== 'string') return null;

    if (astContent.includes('<svg') && (astContent.includes('(:scene') || astContent.includes('(:cartridge'))) {
      const sStart = astContent.search(/\(:(?:scene|cartridge)\b/i);
      if (sStart !== -1) {
        let depth = 0;
        let inStr = false;
        let sEnd = -1;
        for (let i = sStart; i < astContent.length; i++) {
          const ch = astContent[i];
          if (ch === '"' && (i === 0 || astContent[i - 1] !== '\\')) {
            inStr = !inStr;
          } else if (!inStr) {
            if (ch === '(') depth++;
            else if (ch === ')') {
              depth--;
              if (depth === 0) {
                sEnd = i + 1;
                break;
              }
            }
          }
        }
        if (sEnd !== -1) {
          astContent = astContent.slice(sStart, sEnd);
        }
      }
    }

    // Extract & strip optional embedded AVM1 Micro-VM payload (:swf-vm "<base64-json>") BEFORE regex/macro scans
    // so multi-hundred-KB SWF payloads parse in O(N) with zero regex overhead or accidental token collisions.
    let swfVmPayload = null;
    const swfVmMarker = '(:swf-vm "';
    const swfVmIdx = astContent.indexOf(swfVmMarker);
    if (swfVmIdx !== -1) {
      const valStart = swfVmIdx + swfVmMarker.length;
      const valEnd = astContent.indexOf('"', valStart);
      if (valEnd > valStart) {
        swfVmPayload = astContent.slice(valStart, valEnd);
        const closeParen = astContent.indexOf(')', valEnd + 1);
        if (closeParen !== -1) {
          astContent = astContent.slice(0, swfVmIdx) + astContent.slice(closeParen + 1);
        }
      }
    }

    // Extract & strip optional embedded PICO-8 Pure-SVG VM payload (:pico8-vm "<base64-json>") linearly
    let pico8VmPayload = null;
    const pico8VmMarker = '(:pico8-vm "';
    const pico8VmIdx = astContent.indexOf(pico8VmMarker);
    if (pico8VmIdx !== -1) {
      const valStart = pico8VmIdx + pico8VmMarker.length;
      const valEnd = astContent.indexOf('"', valStart);
      if (valEnd > valStart) {
        pico8VmPayload = astContent.slice(valStart, valEnd);
        const closeParen = astContent.indexOf(')', valEnd + 1);
        if (closeParen !== -1) {
          astContent = astContent.slice(0, pico8VmIdx) + astContent.slice(closeParen + 1);
        }
      }
    }

    // Extract & strip optional embedded BBC Micro Pure-SVG VM payload (:bbc-vm "<base64-json>") linearly
    let bbcVmPayload = null;
    const bbcVmMarker = '(:bbc-vm "';
    const bbcVmIdx = astContent.indexOf(bbcVmMarker);
    if (bbcVmIdx !== -1) {
      const valStart = bbcVmIdx + bbcVmMarker.length;
      const valEnd = astContent.indexOf('"', valStart);
      if (valEnd > valStart) {
        bbcVmPayload = astContent.slice(valStart, valEnd);
        const closeParen = astContent.indexOf(')', valEnd + 1);
        if (closeParen !== -1) {
          astContent = astContent.slice(0, bbcVmIdx) + astContent.slice(closeParen + 1);
        }
      }
    }

    // Extract & strip declarative sandboxed inline script blocks (:script "...") or (:script :id "..." :max-steps N :code "...")
    // BEFORE macro/regex scans so JS syntax (for, {}, ;, :keys) never collides with S-expression scanners.
    const scripts = [];
    if (astContent.includes(':script')) {
      let scanPos = 0;
      let inStrS = false;
      let stripped = '';
      while (scanPos < astContent.length) {
        const ch = astContent[scanPos];
        if (!inStrS && ch === ';') {
          const nl = astContent.indexOf('\n', scanPos);
          if (nl === -1) { stripped += astContent.slice(scanPos); break; }
          stripped += astContent.slice(scanPos, nl + 1);
          scanPos = nl + 1;
          continue;
        }
        if (ch === '"' && (scanPos === 0 || astContent[scanPos - 1] !== '\\')) {
          inStrS = !inStrS;
          stripped += ch;
          scanPos++;
          continue;
        }
        if (!inStrS && ch === '(' && /^\(\s*:script\b/i.test(astContent.slice(scanPos, scanPos + 14))) {
          let depth = 0;
          let sIn = false;
          let endPos = -1;
          for (let j = scanPos; j < astContent.length; j++) {
            const c = astContent[j];
            if (c === '"' && (j === 0 || astContent[j - 1] !== '\\')) {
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
            const block = astContent.slice(scanPos, endPos);
            const idSlot = _scanQuotedSlot(block, 'id');
            const msM = block.match(/:max-?steps\s+(\d+)/i);
            const codeSlot = _scanQuotedSlot(block, 'code');
            let rawCode = codeSlot ? codeSlot.value : null;
            if (rawCode === null) {
              let cleaned = block;
              if (idSlot) {
                cleaned = cleaned.slice(0, idSlot.start) + cleaned.slice(idSlot.end);
              }
              cleaned = cleaned
                .replace(/^\(\s*:script\b/i, '')
                .replace(/:max-?steps\s+\d+/i, '');
              const qStart = cleaned.indexOf('"');
              if (qStart !== -1) {
                let qEnd = -1;
                for (let qi = qStart + 1; qi < cleaned.length; qi++) {
                  const qc = cleaned[qi];
                  if (qc === '\\') { qi++; continue; }
                  if (qc === '"') { qEnd = qi; break; }
                }
                if (qEnd > qStart) rawCode = cleaned.slice(qStart + 1, qEnd);
              }
            }
            if (rawCode !== null) {
              const code = rawCode.replace(/\\(["\\])/g, '$1');
              const entry = {
                id: idSlot ? idSlot.value.replace(/\\(["\\])/g, '$1') : `script_${scripts.length + 1}`,
                code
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
      astContent = stripped;
    }

    // Strip S-expression `;` line comments outside double-quoted strings so commented examples
    // (e.g. `;; ... (:use-skill "ai-difficulty")`) are never parsed as live AST declarations.
    if (astContent.indexOf(';') !== -1) {
      let parts = null;
      let segStart = 0;
      let inQuote = false;
      const len = astContent.length;
      for (let i = 0; i < len; i++) {
        const c = astContent.charCodeAt(i);
        if (inQuote) {
          if (c === 92) { // '\\'
            i++;
          } else if (c === 34) { // '"'
            inQuote = false;
          }
          continue;
        }
        if (c === 34) { // '"'
          inQuote = true;
          continue;
        }
        if (c === 59) { // ';'
          if (!parts) parts = [];
          if (i > segStart) parts.push(astContent.slice(segStart, i));
          const nl = astContent.indexOf('\n', i + 1);
          if (nl === -1) {
            segStart = len;
            break;
          }
          segStart = nl; // keep '\n'
          i = nl;
        }
      }
      if (parts) {
        if (segStart < len) parts.push(astContent.slice(segStart));
        astContent = parts.join('');
      }
    }

    // Fail-closed nesting-depth guard (O(N), zero allocations) against pathologically nested hostile AST payloads
    {
      const MAX_SEXPR_DEPTH = 128;
      let d = 0;
      let inQ = false;
      for (let i = 0; i < astContent.length; i++) {
        const cc = astContent.charCodeAt(i);
        if (inQ) {
          if (cc === 92) { i++; continue; }
          if (cc === 34) inQ = false;
          continue;
        }
        if (cc === 34) { inQ = true; continue; }
        if (cc === 40) {
          if (++d > MAX_SEXPR_DEPTH) return null;
        } else if (cc === 41) {
          if (d > 0) d--;
        }
      }
    }

    // Compile-time (:for <var> (<start> <end> [<step>]) body...) / (:for <var> ("a" "b") body...)
    // and (:repeat ...) macro expander — supports nested loops and {{i}} / {{i+N}} / {{i-N}} / {{i*N}} placeholders.
    const expandForMacros = (src, depth = 0) => {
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
        if (!inStr && ch === '(') {
          const headSlice = src.slice(i, i + 16);
          if (/^\(\s*:(?:for|repeat)\s+/i.test(headSlice)) {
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
                  const values = [];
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
                    let tm;
                    let iter = 0;
                    while ((tm = tokRe.exec(specInside)) !== null && ++iter <= MAX_ITERS) {
                      values.push(tm[1] !== undefined ? tm[1].replace(/\\"/g, '"') : tm[2]);
                    }
                  }
                  const safeVar = varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                  const tplRe = new RegExp(`\\{\\{\\s*${safeVar}(?:\\s*([+\\-*])\\s*(-?\\d+(?:\\.\\d+)?))?\\s*\\}\\}`, 'g');
                  let expanded = '';
                  for (let vi = 0; vi < values.length; vi++) {
                    const vStr = values[vi];
                    const vNum = Number(vStr);
                    const substituted = bodyRaw.replace(tplRe, (_all, op, operandStr) => {
                      if (!op) return vStr;
                      if (!Number.isFinite(vNum)) return vStr;
                      const rhs = Number(operandStr);
                      const res = op === '+' ? vNum + rhs : (op === '-' ? vNum - rhs : vNum * rhs);
                      return Number.isInteger(res) ? String(res) : String(Number(res.toFixed(6)));
                    });
                    expanded += '\n' + expandForMacros(substituted, depth + 1);
                  }
                  out += expanded;
                  i = endIdx;
                  continue;
                }
              }
            }
          }
        }
        out += ch;
        i++;
      }
      return out;
    };

    astContent = expandForMacros(astContent, 0);

    const extractSlot = (a, b) => {
      const text = b ? a : astContent;
      const reg = b ? b : a;
      if (!text || typeof text !== 'string') return null;
      const match = text.match(reg);
      return match ? match[1].trim().replace(/^"|"$/g, '') : null;
    };

    let _astLowerCache = null;
    let _astLowerSrc = null;
    let _lastLowerIn = null;
    let _lastLowerOut = '';
    const _getLower = (text) => {
      if (text === astContent) {
        if (_astLowerSrc !== astContent) {
          _astLowerSrc = astContent;
          _astLowerCache = astContent.toLowerCase();
        }
        return _astLowerCache;
      }
      if (text === _lastLowerIn) return _lastLowerOut;
      _lastLowerIn = text;
      _lastLowerOut = text.toLowerCase();
      return _lastLowerOut;
    };

    const extractQuoted = (text, key) => {
      if (!text || typeof text !== 'string') return null;
      const needle = ':' + key;
      if (text.indexOf(needle) === -1 && _getLower(text).indexOf(needle.toLowerCase()) === -1) return null;
      const m = text.match(_getQuotedRe(key));
      if (m) return m[1].replace(/\\"/g, '"');
      const fb = text.match(_getQuotedFbRe(key));
      return fb ? fb[1].replace(/^"|"$/g, '') : null;
    };

    const id = extractSlot(/:id\s+("[^"]+"|[^\s\)]+)/i);
    const rawType = extractSlot(/:type\s+("Sim"|"Slide"|"App"|"Film"|"[^"]+"|[^\s\)]+)/i);
    const video = extractSlot(/:video\s+("((?:[^"\\]|\\.)*)"|[^\s\)]+)/i) || extractQuoted(astContent, 'video') || extractSlot(/:film\s+("((?:[^"\\]|\\.)*)"|[^\s\)]+)/i) || extractQuoted(astContent, 'film');
    const videoFit = extractSlot(/:video-?fit\s+("((?:[^"\\]|\\.)*)"|[^\s\)]+)/i) || extractQuoted(astContent, 'video-fit') || extractQuoted(astContent, 'videoFit') || 'contain';
    let type = 'Sim';
    if (rawType) {
      const norm = rawType.toLowerCase();
      if (norm === 'film' || norm === 'video' || norm === 'movie') type = 'Film';
      else if (norm === 'slide') type = 'Slide';
      else if (norm === 'app') type = 'App';
      else if (norm === 'data') type = 'Data';
      else type = 'Sim';
    } else if (video) {
      type = 'Film';
    } else {
      const hasSubtitles = /:subtitles\s*\(/i.test(astContent);
      const hasGestures = /:gestures\s*\(/i.test(astContent) || /:draggable\s+/i.test(astContent);
      const hasCheckpoints = /:interactive\s*\(/i.test(astContent) || /:checkpoint\s+/i.test(astContent) || /:questions\s*\(/i.test(astContent);
      const hasPhysics = /:physics\s*\(/i.test(astContent) || /:emitter\s+/i.test(astContent);
      if (hasSubtitles && !hasGestures && !hasPhysics) {
        type = 'Slide';
      } else if (hasGestures || hasPhysics || hasCheckpoints) {
        type = 'Sim';
      } else {
        type = 'App';
      }
    }
    const title = extractSlot(/:title\s+"([^"]+)"/i);
    const stage = extractSlot(/:stage\s+"([^"]+)"/i) || 'CURRICULUM';
    const durationStr = extractSlot(/:duration\s+([\d\.]+)/i);
    const duration = durationStr ? parseFloat(durationStr) : 10.0;
    const bootSound = (astContent.indexOf('boot-sound') !== -1 || astContent.indexOf('bootSound') !== -1)
      ? (extractQuoted(astContent, 'boot-sound') || extractQuoted(astContent, 'bootSound') || null)
      : null;
    const minEngine = (astContent.indexOf('min-engine') !== -1 || astContent.indexOf('minEngine') !== -1)
      ? (extractQuoted(astContent, 'min-engine') || extractQuoted(astContent, 'minEngine') || null)
      : null;

    const skipWsAndComments = (text, pos) => {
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
    };

    // Helper to extract S-expression blocks with balanced parentheses and string/comment protection
    const extractSexprBlocks = (text, tag) => {
      if (!text) return [];
      const tagLower = tag.toLowerCase();
      if (text.indexOf(tag) === -1 && _getLower(text).indexOf(tagLower) === -1) return [];
      const blocks = [];
      const startRegex = _getSexprRe(tag);
      let m;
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
    };

    // Extract cartridge-local (:skills (:skill ...)) definitions before root :vars/:bindings/:rules/:gestures scanning
    let definedSkills = null;
    if (astContent.includes('(:skills') || /\(\s*:skills\b/i.test(astContent)) {
      const localSkillBlocks = extractSexprBlocks(astContent, ':skills');
      if (localSkillBlocks.length > 0) {
        definedSkills = localSkillBlocks.join('\n');
        for (const lsb of localSkillBlocks) {
          astContent = astContent.replace(lsb, ' ');
        }
      }
    }

    // Extract either (:tag ( ... )) or plist-style :tag ( ... )
    const extractKeywordBlocks = (text, tag) => {
      if (!text) return [];
      const tagLower = tag.toLowerCase();
      if (text.indexOf(tag) === -1 && _getLower(text).indexOf(tagLower) === -1) return [];
      const direct = extractSexprBlocks(text, tag);
      if (direct.length > 0) return direct;
      const blocks = [];
      const kwRegex = _getKwRe(tag);
      let m;
      while ((m = kwRegex.exec(text)) !== null) {
        const openIdx = text.indexOf('(', m.index + m[0].length - 1);
        if (openIdx === -1) continue;
        let depth = 0;
        let inString = false;
        let endIdx = -1;
        for (let i = openIdx; i < text.length; i++) {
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
          blocks.push(text.slice(openIdx, endIdx));
        }
      }
      return blocks;
    };

    // Extract direct child S-expressions from an enclosing list block
    const extractChildForms = (blockText) => {
      const forms = [];
      if (!blockText) return forms;
      let searchStart = blockText.indexOf('(');
      if (searchStart === -1) return forms;
      // If wrapped as (:tag ((...) ...)) or (:tag ()), unwrap outer form to inner list.
      // Do NOT unwrap when the first paren is itself a child form like (:bindings (:target ...)).
      const trimmed = blockText.slice(searchStart).trim();
      let innerStart = 1;
      const tagMatch = trimmed.match(/^\(\s*:[a-zA-Z0-9_-]+/);
      if (tagMatch) {
        const p = skipWsAndComments(trimmed, tagMatch[0].length);
        if (trimmed[p] === '(') {
          const q = skipWsAndComments(trimmed, p + 1);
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
            if (c === '"' && (i === 0 || trimmed[i - 1] !== '\\')) {
              inStr = !inStr;
            } else if (!inStr) {
              if (c === '(') depth++;
              else if (c === ')') {
                depth--;
                if (depth === 0) {
                  fEnd = i + 1;
                  i++;
                  break;
                }
              }
            }
          }
          if (fEnd !== -1) {
            forms.push(trimmed.slice(fStart, fEnd));
            continue;
          }
        }
        if (ch === ')' && i === trimmed.length - 1) break;
        i++;
      }
      return forms;
    };

    const parseLiteralVal = (raw) => {
      if (raw === null || raw === undefined) return undefined;
      const clean = String(raw).replace(/^"|"$/g, '').replace(/\\"/g, '"');
      if (clean === 'true') return true;
      if (clean === 'false') return false;
      if (clean !== '' && !isNaN(Number(clean))) return Number(clean);
      return clean;
    };

    const extractSlotValue = (text, key) => {
      if (!text || typeof text !== 'string') return undefined;
      const needle = ':' + key;
      if (text.indexOf(needle) === -1 && _getLower(text).indexOf(needle.toLowerCase()) === -1) return undefined;
      const qm = text.match(_getQuotedRe(key));
      if (qm) return qm[1].replace(/\\"/g, '"');
      const am = text.match(_getQuotedFbRe(key));
      if (!am) return undefined;
      return parseLiteralVal(am[1]);
    };

    // Camera definition with balanced parenthesis S-expression extraction
    const camBlocks = extractSexprBlocks(astContent, ':camera');
    let camera = { distance: 500, pitch: 20, yaw: 0, fov: 60 };
    if (camBlocks.length > 0) {
      const cBody = camBlocks[0];
      const getCamVal = (key) => {
        const m = cBody.match(new RegExp(`:${key}\\s+("[^"]+"|[\\d\\.-]+)`, 'i'));
        return m ? m[1].replace(/^"|"$/g, '') : null;
      };
      if (getCamVal('distance')) camera.distance = parseFloat(getCamVal('distance'));
      if (getCamVal('pitch')) camera.pitch = parseFloat(getCamVal('pitch')) || getCamVal('pitch');
      if (getCamVal('yaw')) camera.yaw = parseFloat(getCamVal('yaw')) || getCamVal('yaw');
      if (getCamVal('fov')) camera.fov = parseFloat(getCamVal('fov'));
    }

    // Keyframes
    const keyframes = [];
    const kfRegex = /\(:t\s+([\d\.]+)\s+:title\s+"([^"]+)"\s+:rule\s+"([^"]+)"\)/gi;
    let match;
    while ((match = kfRegex.exec(astContent)) !== null) {
      keyframes.push({
        t: parseFloat(match[1]),
        title: match[2],
        rule: match[3]
      });
    }

    // Subtitles
    const subtitles = [];
    const subRegex = /\(:start\s+([\d\.]+)\s+:end\s+([\d\.]+)\s+:en\s+"([^"]+)"(?:\s+:es\s+"([^"]+)")?(?:\s+:la\s+"([^"]+)")?\)/gi;
    while ((match = subRegex.exec(astContent)) !== null) {
      const subObj = {
        start: parseFloat(match[1]),
        end: parseFloat(match[2]),
        en: match[3]
      };
      if (match[4]) subObj.es = match[4];
      if (match[5]) subObj.la = match[5];
      subtitles.push(subObj);
    }

    // Bindings (2D, Text, Var integration, 3D nodes/lines/rings/polygons,
    // plus nested (:when "<cond>" ...), (:group ...), and multi-attr (:target "#id" (:attr ...) (:text ...)))
    const bindings = [];
    const composeWhen = (outerWhen, innerWhen) => {
      if (!outerWhen) return innerWhen || undefined;
      if (!innerWhen) return outerWhen;
      return `(and ${outerWhen} ${innerWhen})`;
    };

    const parseAttrShorthand = (form, inheritedTarget, inheritedWhen) => {
      const target = extractQuoted(form, 'target') || inheritedTarget;
      let attrName = extractQuoted(form, 'name') || extractQuoted(form, 'attr');
      let expr = extractQuoted(form, 'expr');
      const localWhen = extractQuoted(form, 'when');
      const when = composeWhen(inheritedWhen, localWhen);
      if (!attrName || !expr) {
        const posM = form.match(/^\(\s*:attr\s+"((?:[^"\\]|\\.)*)"(?:\s+"((?:[^"\\]|\\.)*)")?/i);
        if (posM) {
          if (!attrName) attrName = posM[1].replace(/\\"/g, '"');
          if (!expr && posM[2] !== undefined) expr = posM[2].replace(/\\"/g, '"');
        }
      }
      if (target && attrName && expr) {
        const entry = { type: '2d-attr', target, attr: attrName, expr };
        if (when) entry.when = when;
        bindings.push(entry);
      }
    };

    const parseTargetForm = (block, inheritedWhen) => {
      const childForms = extractChildForms(block);
      // Strip nested child forms when reading header attributes on grouped (:target "#id" (:attr ...) ...)
      let headerBlock = block;
      if (childForms.length > 0) {
        for (let ci = 0; ci < childForms.length; ci++) {
          headerBlock = headerBlock.replace(childForms[ci], ' ');
        }
      }
      const target = extractQuoted(headerBlock, 'target') || extractSlot.call(null, headerBlock, /:target\s+"([^"]+)"/i);
      const nodeType = extractSlot.call(null, headerBlock, /:type\s+"([^"]+)"/i);
      const attr = extractQuoted(headerBlock, 'attr') || extractSlot.call(null, headerBlock, /:attr\s+"([^"]+)"/i);
      const expr = extractQuoted(headerBlock, 'expr') || extractSlot.call(null, headerBlock, /:expr\s+"([^"]+)"/i);
      const localWhen = extractQuoted(headerBlock, 'when');
      const when = composeWhen(inheritedWhen, localWhen);

      const zLayerStr = extractSlot.call(null, headerBlock, /:z-layer\s+([\d\.\-]+)/i);
      const zLayer = zLayerStr !== null ? parseFloat(zLayerStr) : undefined;
      const zBiasStr = extractSlot.call(null, headerBlock, /:z-bias\s+([\d\.\-]+)/i);
      const zBias = zBiasStr !== null ? parseFloat(zBiasStr) : undefined;
      const sortAfter = extractQuoted(headerBlock, 'sort-after') || extractQuoted(headerBlock, 'sortAfter') || undefined;

      if (nodeType === '3d-node') {
        const x = extractSlot.call(null, block, /:x\s+"([^"]+)"/i) || '0';
        const y = extractSlot.call(null, block, /:y\s+"([^"]+)"/i) || '0';
        const z = extractSlot.call(null, block, /:z\s+"([^"]+)"/i) || '0';
        const baseRStr = extractSlot.call(null, block, /:base-r\s+([\d\.]+)/i);
        const baseR = baseRStr ? parseFloat(baseRStr) : 8;
        const label = extractSlot.call(null, block, /:label\s+"([^"]+)"/i);
        const depthFogStr = extractSlot.call(null, block, /:depth-fog\s+([^\s\)]+)/i);
        const depthFog = depthFogStr !== 'false';
        const entry = { type: '3d-node', target, x, y, z, baseR, label, depthFog };
        if (zLayer !== undefined) entry.zLayer = zLayer;
        if (zBias !== undefined) entry.zBias = zBias;
        if (sortAfter) entry.sortAfter = sortAfter;
        if (when) entry.when = when;
        bindings.push(entry);
      } else if (nodeType === '3d-line') {
        const splitExpr = extractQuoted(block, 'split-expr') || extractQuoted(block, 'splitExpr') || undefined;
        const splineA = extractQuoted(block, 'spline-a') || extractQuoted(block, 'splineA') || undefined;
        const splineB = extractQuoted(block, 'spline-b') || extractQuoted(block, 'splineB') || undefined;
        const splineIndexStr = extractSlot.call(null, block, /:spline-index\s+(\d+)/i);
        const splineIndex = splineIndexStr !== null ? parseInt(splineIndexStr, 10) : undefined;
        const entry = {
          type: '3d-line',
          target,
          x1: extractSlot.call(null, block, /:x1\s+"([^"]+)"/i) || '0',
          y1: extractSlot.call(null, block, /:y1\s+"([^"]+)"/i) || '0',
          z1: extractSlot.call(null, block, /:z1\s+"([^"]+)"/i) || '0',
          x2: extractSlot.call(null, block, /:x2\s+"([^"]+)"/i) || '0',
          y2: extractSlot.call(null, block, /:y2\s+"([^"]+)"/i) || '0',
          z2: extractSlot.call(null, block, /:z2\s+"([^"]+)"/i) || '0',
          cap1: extractSlot.call(null, block, /:cap1\s+"([^"]+)"/i),
          cap2: extractSlot.call(null, block, /:cap2\s+"([^"]+)"/i),
          baseR: parseFloat(extractSlot.call(null, block, /:base-r\s+([\d\.]+)/i) || '8')
        };
        if (zLayer !== undefined) entry.zLayer = zLayer;
        if (zBias !== undefined) entry.zBias = zBias;
        if (sortAfter) entry.sortAfter = sortAfter;
        if (splitExpr) entry.splitExpr = splitExpr;
        if (splineA) entry.splineA = splineA;
        if (splineB) entry.splineB = splineB;
        if (splineIndex !== undefined) entry.splineIndex = splineIndex;
        if (when) entry.when = when;
        bindings.push(entry);
      } else if (nodeType === '3d-ring') {
        const rStr = extractSlot.call(null, block, /:r\s+("[^"]+"|[\d\.]+)/i) || '100';
        const cx = extractSlot.call(null, block, /:cx\s+"([^"]+)"/i) || '0';
        const cy = extractSlot.call(null, block, /:cy\s+"([^"]+)"/i) || '0';
        const cz = extractSlot.call(null, block, /:cz\s+"([^"]+)"/i) || '0';
        const tiltX = extractSlot.call(null, block, /:tilt-x\s+("[^"]+"|[\d\.-]+)/i) || '0';
        const tiltY = extractSlot.call(null, block, /:tilt-y\s+("[^"]+"|[\d\.-]+)/i) || '0';
        const tiltZ = extractSlot.call(null, block, /:tilt-z\s+("[^"]+"|[\d\.-]+)/i) || '0';
        const segsStr = extractSlot.call(null, block, /:segments\s+([\d]+)/i);
        const segments = segsStr ? parseInt(segsStr, 10) : 24;
        const depthFogStr = extractSlot.call(null, block, /:depth-fog\s+([^\s\)]+)/i);
        const depthFog = depthFogStr !== 'false';
        const entry = { type: '3d-ring', target, r: rStr, cx, cy, cz, tiltX, tiltY, tiltZ, segments, depthFog };
        if (zLayer !== undefined) entry.zLayer = zLayer;
        if (zBias !== undefined) entry.zBias = zBias;
        if (sortAfter) entry.sortAfter = sortAfter;
        if (when) entry.when = when;
        bindings.push(entry);
      } else if (nodeType === '3d-polygon') {
        const ptsStr = extractSlot.call(null, block, /:points\s+"([^"]+)"/i) || extractSlot.call(null, block, /:pts\s+"([^"]+)"/i);
        const depthFogStr = extractSlot.call(null, block, /:depth-fog\s+([^\s\)]+)/i);
        const depthFog = depthFogStr !== 'false';
        const cullBackfaceStr = extractSlot.call(null, block, /:cull-backface\s+([^\s\)]+)/i);
        const cullBackface = cullBackfaceStr === 'true';
        const entry = { type: '3d-polygon', target, pointsExpr: ptsStr, depthFog, cullBackface };
        if (zLayer !== undefined) entry.zLayer = zLayer;
        if (zBias !== undefined) entry.zBias = zBias;
        if (sortAfter) entry.sortAfter = sortAfter;
        if (when) entry.when = when;
        bindings.push(entry);
      } else {
        const textExpr = extractQuoted(headerBlock, 'text');
        if (target && attr && expr) {
          const entry = { type: '2d-attr', target, attr, expr };
          if (when) entry.when = when;
          bindings.push(entry);
        } else if (target && textExpr) {
          const entry = { type: '2d-attr', target, attr: 'textContent', expr: textExpr };
          if (when) entry.when = when;
          bindings.push(entry);
        }
        // Grouped multi-attribute child forms inside (:target "#id" (:attr ...) (:text ...) (:when ...))
        if (target && childForms.length > 0) {
          childForms.forEach(cf => walkBindingForm(cf, when, target));
        }
      }
    };

    const walkBindingForm = (form, inheritedWhen, inheritedTarget) => {
      if (!form) return;
      if (/^\(\s*:when\b/i.test(form)) {
        const children = extractChildForms(form);
        let hdr = form;
        for (let ci = 0; ci < children.length; ci++) hdr = hdr.replace(children[ci], ' ');
        const condMatch = hdr.match(/^\(\s*:when\s+(?::(?:if|cond|expr)\s+)?"((?:[^"\\]|\\.)*)"/i);
        const cond = condMatch ? condMatch[1].replace(/\\"/g, '"') : (extractQuoted(hdr, 'if') || extractQuoted(hdr, 'cond') || extractQuoted(hdr, 'expr'));
        const nextWhen = composeWhen(inheritedWhen, cond);
        children.forEach(cf => walkBindingForm(cf, nextWhen, inheritedTarget));
        return;
      }
      if (/^\(\s*:group\b/i.test(form)) {
        const children = extractChildForms(form);
        children.forEach(cf => walkBindingForm(cf, inheritedWhen, inheritedTarget));
        return;
      }
      // Unwrap anonymous list wrappers like ( <!-- comment --> (:target ...) ... )
      if (!/^\(\s*:[a-zA-Z]/i.test(form)) {
        const children = extractChildForms(form);
        children.forEach(cf => walkBindingForm(cf, inheritedWhen, inheritedTarget));
        return;
      }
      if (/^\(\s*:target\b/i.test(form)) {
        parseTargetForm(form, inheritedWhen);
        return;
      }
      if (/^\(\s*:attr\b/i.test(form)) {
        parseAttrShorthand(form, inheritedTarget, inheritedWhen);
        return;
      }
      if (/^\(\s*:text\b/i.test(form)) {
        const target = extractQuoted(form, 'target') || inheritedTarget;
        let expr = extractQuoted(form, 'expr');
        if (!expr) {
          const posM = form.match(/^\(\s*:text\s+"((?:[^"\\]|\\.)*)"/i);
          if (posM) expr = posM[1].replace(/\\"/g, '"');
        }
        const when = composeWhen(inheritedWhen, extractQuoted(form, 'when'));
        if (target && expr) {
          const entry = { type: '2d-attr', target, attr: 'textContent', expr };
          if (when) entry.when = when;
          bindings.push(entry);
        }
        return;
      }
      if (/^\(\s*:on-enter\b/i.test(form)) {
        const innerForms = extractChildForms(form);
        let hdr = form;
        for (let hi = 0; hi < innerForms.length; hi++) hdr = hdr.replace(innerForms[hi], ' ');
        const explicitWhen = extractQuoted(hdr, 'when') || extractQuoted(hdr, 'if');
        const eqVar = extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        const eqVal = extractSlotValue(hdr, 'val');
        const enterGuard = explicitWhen || (eqVar && eqVal !== undefined ? `(= ${eqVar} ${typeof eqVal === 'string' ? `'${eqVal}'` : eqVal})` : null);
        const combinedEnter = composeWhen(inheritedWhen, enterGuard);
        const taggedWhen = combinedEnter ? `@enter:${combinedEnter.replace(/^@enter:/, '')}` : inheritedWhen;
        innerForms.forEach(child => walkBindingForm(child, taggedWhen, inheritedTarget));
        return;
      }
      if (/^\(\s*:(?:var|rule)\b/i.test(form)) {
        const vMatch = form.match(/^\(\s*:(?:var|rule)\s+(?::(?:name|var)\s+)?"((?:[^"\\]|\\.)*)"/i)
          || form.match(/:(?:name|var)\s+"((?:[^"\\]|\\.)*)"/i)
          || form.match(/^\(\s*:var\s+([^\s\)]+)/i);
        const varName = vMatch ? vMatch[1].replace(/\\"/g, '"') : null;
        const expr = extractQuoted(form, 'expr');
        const onEnterRaw = extractQuoted(form, 'on-enter') || extractQuoted(form, 'onEnter');
        const inheritedIsEnter = typeof inheritedWhen === 'string' && inheritedWhen.startsWith('@enter:');
        const cleanInherited = inheritedIsEnter ? inheritedWhen.slice(7) : inheritedWhen;
        const when = composeWhen(cleanInherited, extractQuoted(form, 'when') || extractQuoted(form, 'if'));
        const onEnter = onEnterRaw
          ? composeWhen(cleanInherited, onEnterRaw)
          : (inheritedIsEnter ? (when || cleanInherited) : null);
        if (varName && expr) {
          const entry = { type: 'var-update', varName, expr };
          if (onEnter) entry.onEnter = onEnter;
          else if (when) entry.when = when;
          bindings.push(entry);
        }
      }
    };

    const bindListBlocks = extractKeywordBlocks(astContent, ':bindings');
    if (bindListBlocks.length > 0) {
      bindListBlocks.forEach(bBlock => {
        const bindForms = extractChildForms(bBlock);
        bindForms.forEach(form => walkBindingForm(form, undefined, null));
      });
    } else {
      // Backwards compatibility for legacy scenes with bare top-level (:target ...) outside (:bindings ...)
      const bindBlocks = extractSexprBlocks(astContent, ':target');
      bindBlocks.forEach(block => parseTargetForm(block, undefined));
    }

    const ruleListBlocks = extractKeywordBlocks(astContent, ':rules');
    if (ruleListBlocks.length > 0) {
      ruleListBlocks.forEach(rBlock => {
        const ruleForms = extractChildForms(rBlock);
        ruleForms.forEach(form => walkBindingForm(form, undefined, null));
      });
    }

    // Checkpoints (Interactive Formative Assessment & Remediation Summary)
    const checkpoints = [];
    let assessment = null;
    const interactiveBlocks = extractSexprBlocks(astContent, ':interactive');
    const isInteractiveExplicitlyDisabled = /:interactive\s+(false|nil|none)\b/i.test(astContent) ||
      /:questions\s+(false|nil|none)\b/i.test(astContent) ||
      /:type\s+"App"/i.test(astContent) ||
      interactiveBlocks.some(b => /:(?:enabled|active|questions)\s+(false|nil)\b/i.test(b));

    interactiveBlocks.forEach(ib => {
      let ibHdr = ib;
      extractSexprBlocks(ib, ':checkpoint').forEach(cp => { ibHdr = ibHdr.replace(cp, ' '); });
      extractSexprBlocks(ib, ':hotspot').forEach(hs => { ibHdr = ibHdr.replace(hs, ' '); });
      const passMarkStr = extractSlot.call(null, ibHdr, /:pass-?mark\s+([\d\.]+)/i);
      const summaryStr = extractSlot.call(null, ibHdr, /:summary\s+(true|false)/i);
      const requireAllStr = extractSlot.call(null, ibHdr, /:require-?all\s+(true|false)/i);
      if (passMarkStr !== null || summaryStr !== null || requireAllStr !== null) {
        if (!assessment) assessment = {};
        if (passMarkStr !== null) assessment.passMark = parseFloat(passMarkStr);
        if (summaryStr !== null) assessment.summary = summaryStr.toLowerCase() === 'true';
        if (requireAllStr !== null) assessment.requireAll = requireAllStr.toLowerCase() === 'true';
      }
    });

    if (!isInteractiveExplicitlyDisabled) {
      const cpEntryBlocks = extractSexprBlocks(astContent, ':checkpoint');
      cpEntryBlocks.forEach(cpText => {
      const tMatch = cpText.match(/:t\s+([\d\.]+)/i);
      const cpTitle = extractQuoted(cpText, 'title') || extractSlot.call(null, cpText, /:title\s+"([^"]+)"/i) || 'Checkpoint';
      const prompt = extractQuoted(cpText, 'prompt') || extractSlot.call(null, cpText, /:prompt\s+"([^"]+)"/i) || '';
      const ansMatch = cpText.match(/:answer\s+(\d+)/i);
      const explanation = extractQuoted(cpText, 'explanation') || extractSlot.call(null, cpText, /:explanation\s+"([^"]+)"/i) || '';
      const passExpr = extractQuoted(cpText, 'pass-expr') || extractQuoted(cpText, 'passExpr') || null;
      const holdDurStr = extractSlot.call(null, cpText, /:hold-?duration\s+([\d\.]+)/i);
      const holdDuration = holdDurStr !== null ? parseFloat(holdDurStr) : undefined;
      const rewindToStr = extractSlot.call(null, cpText, /:(?:rewind-?to|remediate-?to)\s+([\d\.]+)/i);
      const rewindTo = rewindToStr !== null ? parseFloat(rewindToStr) : undefined;
      const requiredStr = extractSlot.call(null, cpText, /:required\s+(true|false)/i);
      const required = requiredStr !== null ? requiredStr.toLowerCase() === 'true' : undefined;
      const autoRewindStr = extractSlot.call(null, cpText, /:auto-?rewind\s+(true|false)/i);
      const autoRewind = autoRewindStr !== null ? autoRewindStr.toLowerCase() === 'true' : undefined;
      const topic = extractQuoted(cpText, 'topic') || undefined;
      const timeoutStr = extractSlot.call(null, cpText, /:timeout\s+([\d\.]+)/i);
      const timeout = timeoutStr !== null ? parseFloat(timeoutStr) : undefined;

      const options = [];
      const optTagIdx = cpText.indexOf(':options');
      if (optTagIdx !== -1) {
        const startParen = cpText.indexOf('(', optTagIdx);
        if (startParen !== -1) {
          let depth = 0;
          let inString = false;
          let endParen = -1;
          for (let i = startParen; i < cpText.length; i++) {
            const ch = cpText[i];
            if (ch === '"' && (i === 0 || cpText[i - 1] !== '\\')) {
              inString = !inString;
            } else if (!inString) {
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
            const inside = cpText.slice(startParen + 1, endParen);
            const optRegex = /"((?:[^"\\]|\\.)*)"/g;
            let om;
            while ((om = optRegex.exec(inside)) !== null) {
              options.push(om[1].replace(/\\"/g, '"'));
            }
          }
        }
      }

      const onWrong = {};
      let owSearch = 0;
      while (true) {
        const relIdx = cpText.slice(owSearch).search(/:on-?wrong\s*\(/i);
        if (relIdx === -1) break;
        const pStart = cpText.indexOf('(', owSearch + relIdx);
        if (pStart === -1) break;
        let depth = 0;
        let inStr = false;
        let pEnd = -1;
        for (let i = pStart; i < cpText.length; i++) {
          const ch = cpText[i];
          if (ch === '"' && (i === 0 || cpText[i - 1] !== '\\')) {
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
        const owInside = cpText.slice(pStart + 1, pEnd);
        const pairRe = /(\d+)\s+"((?:[^"\\]|\\.)*)"/g;
        let pm;
        while ((pm = pairRe.exec(owInside)) !== null) {
          onWrong[parseInt(pm[1], 10)] = pm[2].replace(/\\"/g, '"');
        }
        owSearch = pEnd + 1;
      }

      if (tMatch && prompt) {
        const cpEntry = {
          t: parseFloat(tMatch[1]),
          title: cpTitle,
          prompt: prompt,
          options: passExpr ? options : (options.length > 0 ? options : ['Correct', 'Incorrect']),
          answer: ansMatch ? parseInt(ansMatch[1], 10) : 0,
          explanation: explanation
        };
        if (passExpr) cpEntry.passExpr = passExpr;
        if (holdDuration !== undefined) cpEntry.holdDuration = holdDuration;
        if (Object.keys(onWrong).length > 0) cpEntry.onWrong = onWrong;
        if (rewindTo !== undefined) cpEntry.rewindTo = rewindTo;
        if (required !== undefined) cpEntry.required = required;
        if (autoRewind !== undefined) cpEntry.autoRewind = autoRewind;
        if (topic) cpEntry.topic = topic;
        if (timeout !== undefined) cpEntry.timeout = timeout;
        checkpoints.push(cpEntry);
      }
    });

      // Also extract questions from (:questions ((:q ...))) if no explicit :checkpoint entries were defined
      if (checkpoints.length === 0) {
        const nonQuestAst = extractSexprBlocks(astContent, ':quests').reduce((acc, qb) => acc.replace(qb, ''), astContent);
        const qEntryBlocks = extractSexprBlocks(nonQuestAst, ':q').concat(extractSexprBlocks(nonQuestAst, ':question'));
        if (qEntryBlocks.length > 0) {
          const count = qEntryBlocks.length;
          const dur = Math.max(12.0, count * 3.0);
          qEntryBlocks.forEach((qText, qIdx) => {
            const prompt = extractSlot.call(null, qText, /:prompt\s+"([^"]+)"/i) || extractSlot.call(null, qText, /:q\s+"([^"]+)"/i) || '';
            const ansMatch = qText.match(/:answer\s+(\d+)/i) || qText.match(/:ans\s+(\d+)/i);
            const explanation = extractSlot.call(null, qText, /:explanation\s+"([^"]+)"/i) || '';
            const hint = extractSlot.call(null, qText, /:hint\s+"([^"]+)"/i) || '';
            const optTagIdx = qText.indexOf(':options');
            const options = [];
            if (optTagIdx !== -1) {
              const startParen = qText.indexOf('(', optTagIdx);
              if (startParen !== -1) {
                let depth = 0;
                let inString = false;
                let endParen = -1;
                for (let i = startParen; i < qText.length; i++) {
                  const ch = qText[i];
                  if (ch === '"' && (i === 0 || qText[i - 1] !== '\\')) {
                    inString = !inString;
                  } else if (!inString) {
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
                  const inside = qText.slice(startParen + 1, endParen);
                  const optRegex = /"((?:[^"\\]|\\.)*)"/g;
                  let om;
                  while ((om = optRegex.exec(inside)) !== null) {
                    options.push(om[1]);
                  }
                }
              }
            }
            if (prompt) {
              checkpoints.push({
                t: parseFloat(((qIdx + 1) / (count + 1) * dur).toFixed(2)),
                title: `Question ${qIdx + 1} of ${count}`,
                prompt: prompt,
                options: options.length > 0 ? options : ['Correct', 'Incorrect'],
                answer: ansMatch ? parseInt(ansMatch[1], 10) : 0,
                explanation: explanation || hint || ''
              });
            }
          });
        }
      }
    }

    // Micro-physics block parsing (:physics (:gravity 980 :restitution 0.7 :friction 0.25 :stiffness 120 :damping 4 :substeps 4) (:body ...) (:spring ...))
    const physicsBlocks = extractSexprBlocks(astContent, ':physics');
    let physics = null;
    if (physicsBlocks.length > 0) {
      const pb = physicsBlocks[0];
      const gMatch = pb.match(/:gravity\s+([\d\.\-]+)/i);
      const fMatch = pb.match(/:friction\s+([\d\.]+)/i);
      const rMatch = pb.match(/:(?:restitution|bounce)\s+([\d\.]+)/i);
      const stMatch = pb.match(/:stiffness\s+([\d\.]+)/i);
      const dmpMatch = pb.match(/:damping\s+([\d\.]+)/i);
      const subMatch = pb.match(/:substeps\s+(\d+)/i);
      const drgMatch = pb.match(/:drag\s+([\d\.]+)/i);
      const grMatch = pb.match(/:ground(?:Y)?\s+([\d\.]+)/i);

      const defRestitution = rMatch ? parseFloat(rMatch[1]) : 0.45;
      const defFriction = fMatch ? parseFloat(fMatch[1]) : 0.25;
      const defStiffness = stMatch ? parseFloat(stMatch[1]) : 120;
      const defDamping = dmpMatch ? parseFloat(dmpMatch[1]) : 4.0;

      const bodyBlocks = extractSexprBlocks(pb, ':body');
      const bodies = bodyBlocks.map(bText => {
        const bId = extractSlot(bText, /:id\s+"([^"]+)"/i) || extractSlot(bText, /:id\s+([^\s\)]+)/i);
        const target = extractSlot(bText, /:target\s+"([^"]+)"/i) || extractSlot(bText, /:target\s+([^\s\)]+)/i);
        const x = parseFloat(extractSlot(bText, /:x\s+([\d\.\-]+)/i) || 0);
        const y = parseFloat(extractSlot(bText, /:y\s+([\d\.\-]+)/i) || 0);
        const vx = parseFloat(extractSlot(bText, /:vx\s+([\d\.\-]+)/i) || 0);
        const vy = parseFloat(extractSlot(bText, /:vy\s+([\d\.\-]+)/i) || 0);
        const mass = parseFloat(extractSlot(bText, /:mass\s+([\d\.]+)/i) || 1.0);
        const rStr = extractSlot(bText, /:(?:restitution|bounce)\s+([\d\.]+)/i);
        const bounce = rStr !== null ? parseFloat(rStr) : defRestitution;
        const bfStr = extractSlot(bText, /:friction\s+([\d\.]+)/i);
        const bFriction = bfStr !== null ? parseFloat(bfStr) : defFriction;
        const radius = parseFloat(extractSlot(bText, /:radius\s+([\d\.]+)/i) || 16);
        const groundYStr = extractSlot(bText, /:ground(?:Y)?\s+([\d\.]+)/i);
        const groundY = groundYStr ? parseFloat(groundYStr) : undefined;
        const staticMatch = bText.match(/:(?:isStatic|static)\s+(true|false)/i);
        const isStatic = staticMatch ? staticMatch[1] === 'true' : false;
        const stStr = extractSlot(bText, /:stiffness\s+([\d\.]+)/i);
        const dmStr = extractSlot(bText, /:damping\s+([\d\.]+)/i);
        const lenStr = extractSlot(bText, /:length\s+([\d\.]+)/i);
        const axStr = extractSlot(bText, /:anchor-?x\s+([\d\.\-]+)/i);
        const ayStr = extractSlot(bText, /:anchor-?y\s+([\d\.\-]+)/i);
        const entry = {
          id: bId,
          target: target || `#${bId}`,
          x, y, vx, vy, mass,
          bounce,
          restitution: bounce,
          friction: bFriction,
          radius,
          groundY,
          isStatic
        };
        if (stStr !== null) entry.stiffness = parseFloat(stStr);
        if (dmStr !== null) entry.damping = parseFloat(dmStr);
        if (lenStr !== null) entry.length = parseFloat(lenStr);
        if (axStr !== null) entry.anchorX = parseFloat(axStr);
        if (ayStr !== null) entry.anchorY = parseFloat(ayStr);
        return entry;
      });

      const springBlocks = extractSexprBlocks(pb, ':spring');
      const springs = springBlocks.map((sText, sIdx) => {
        const sId = extractSlot(sText, /:id\s+"([^"]+)"/i) || extractSlot(sText, /:id\s+([^\s\)]+)/i) || `spring_${sIdx + 1}`;
        const a = extractSlot(sText, /:a\s+"([^"]+)"/i) || extractSlot(sText, /:a\s+([^\s\)]+)/i);
        const b = extractSlot(sText, /:b\s+"([^"]+)"/i) || extractSlot(sText, /:b\s+([^\s\)]+)/i)
          || extractSlot(sText, /:target\s+"([^"]+)"/i) || extractSlot(sText, /:target\s+([^\s\)]+)/i);
        const lineTarget = extractSlot(sText, /:line\s+"([^"]+)"/i) || extractSlot(sText, /:line\s+([^\s\)]+)/i);
        const axStr = extractSlot(sText, /:anchor-?x\s+([\d\.\-]+)/i);
        const ayStr = extractSlot(sText, /:anchor-?y\s+([\d\.\-]+)/i);
        const lenStr = extractSlot(sText, /:(?:rest-)?length\s+([\d\.]+)/i);
        const kStr = extractSlot(sText, /:(?:stiffness|k)\s+([\d\.]+)/i);
        const cStr = extractSlot(sText, /:(?:damping|c)\s+([\d\.]+)/i);
        return {
          id: sId,
          a: a || null,
          b: b || null,
          lineTarget: lineTarget || null,
          anchorX: axStr !== null ? parseFloat(axStr) : 0,
          anchorY: ayStr !== null ? parseFloat(ayStr) : 0,
          length: lenStr !== null ? parseFloat(lenStr) : undefined,
          stiffness: kStr !== null ? parseFloat(kStr) : defStiffness,
          damping: cStr !== null ? parseFloat(cStr) : defDamping
        };
      });

      physics = {
        gravity: gMatch ? parseFloat(gMatch[1]) : 980,
        restitution: defRestitution,
        friction: defFriction,
        stiffness: defStiffness,
        damping: defDamping,
        substeps: subMatch ? parseInt(subMatch[1], 10) : 4,
        drag: drgMatch ? parseFloat(drgMatch[1]) : 0,
        groundY: grMatch ? parseFloat(grMatch[1]) : 420,
        bodies,
        springs
      };
    }

    // Reactive State Variables
    // Supports (:vars ((:var :name "volume" :val 1.0 ...))) AND :vars ((posX :default 400.0 :min 90.0 :max 710.0) ...)
    const vars = {};
    const varBlocks = extractKeywordBlocks(astContent, ':vars');
    if (varBlocks.length > 0) {
      const vEntries = extractSexprBlocks(varBlocks[0], ':var');
      vEntries.forEach(vText => {
        const name = extractSlot.call(null, vText, /:name\s+"([^"]+)"/i) || extractSlot.call(null, vText, /:name\s+([^\s\)]+)/i);
        const valRaw = extractSlotValue(vText, 'val') !== undefined ? extractSlotValue(vText, 'val') : extractSlotValue(vText, 'default');
        const minMatch = vText.match(/:min\s+([\d\.\-]+)/i);
        const maxMatch = vText.match(/:max\s+([\d\.\-]+)/i);
        const stepMatch = vText.match(/:step\s+([\d\.]+)/i);
        const unit = extractSlot.call(null, vText, /:unit\s+"([^"]+)"/i) || '';
        const label = extractSlot.call(null, vText, /:label\s+"([^"]+)"/i) || name;
        if (name && valRaw !== undefined) {
          const isNumeric = typeof valRaw === 'number' && Number.isFinite(valRaw);
          const hasMin = Boolean(minMatch);
          const hasMax = Boolean(maxMatch);
          const hasStep = Boolean(stepMatch);
          vars[name] = {
            name,
            value: valRaw,
            defaultValue: valRaw,
            min: hasMin ? parseFloat(minMatch[1]) : (isNumeric ? 0 : undefined),
            max: hasMax ? parseFloat(maxMatch[1]) : (isNumeric ? 100 : undefined),
            step: hasStep ? parseFloat(stepMatch[1]) : (isNumeric ? 1 : undefined),
            hasMin,
            hasMax,
            hasStep,
            hasExplicitBounds: hasMin && hasMax,
            unit,
            label
          };
        }
      });

      const directVarForms = extractChildForms(varBlocks[0]);
      directVarForms.forEach(vText => {
        if (/^\(\s*:var\b/i.test(vText)) return;
        const headMatch = vText.match(/^\(\s*([a-zA-Z_$][a-zA-Z0-9_$-]*)\b/);
        if (!headMatch) return;
        const name = headMatch[1];
        const valRaw = extractSlotValue(vText, 'default') !== undefined ? extractSlotValue(vText, 'default') : extractSlotValue(vText, 'val');
        const minMatch = vText.match(/:min\s+([\d\.\-]+)/i);
        const maxMatch = vText.match(/:max\s+([\d\.\-]+)/i);
        const stepMatch = vText.match(/:step\s+([\d\.]+)/i);
        const unit = extractSlot.call(null, vText, /:unit\s+"([^"]+)"/i) || '';
        const label = extractSlot.call(null, vText, /:label\s+"([^"]+)"/i) || name;
        if (name && valRaw !== undefined) {
          const isNumeric = typeof valRaw === 'number' && Number.isFinite(valRaw);
          const hasMin = Boolean(minMatch);
          const hasMax = Boolean(maxMatch);
          const hasStep = Boolean(stepMatch);
          vars[name] = {
            name,
            value: valRaw,
            defaultValue: valRaw,
            min: hasMin ? parseFloat(minMatch[1]) : (isNumeric ? 0 : undefined),
            max: hasMax ? parseFloat(maxMatch[1]) : (isNumeric ? 100 : undefined),
            step: hasStep ? parseFloat(stepMatch[1]) : (isNumeric ? 1 : undefined),
            hasMin,
            hasMax,
            hasStep,
            hasExplicitBounds: hasMin && hasMax,
            unit,
            label
          };
        }
      });
    }

    // UI Controls Projection Subsystem: Fantasy Console / Lisp Machine Architecture
    // Canonical: (ui:controls (control:button ...) (control:toggle ...) (control:slider ...) (control:select ...))
    // Keyword/Legacy: (:ui-controls (...)) or (:inputs (...))
    const uiControls = [];
    const uiBlocks = extractSexprBlocks(astContent, 'ui:controls')
      .concat(extractSexprBlocks(astContent, ':ui-controls'))
      .concat(extractSexprBlocks(astContent, ':inputs'));

    if (uiBlocks.length > 0) {
      const controlTags = [
        'control:button', 'control:toggle', 'control:slider', 'control:select',
        ':button', ':toggle', ':switch', ':slider', ':number', ':stepper', ':select'
      ];
      uiBlocks.forEach(blockText => {
        const positionedEntries = [];
        controlTags.forEach(tag => {
          const found = extractSexprBlocks(blockText, tag);
          let searchFrom = 0;
          found.forEach(entryText => {
            const pos = blockText.indexOf(entryText, searchFrom);
            searchFrom = pos >= 0 ? pos + entryText.length : searchFrom;
            positionedEntries.push({ entryText, pos });
          });
        });
        positionedEntries.sort((a, b) => a.pos - b.pos);
        const entries = positionedEntries.map(item => item.entryText);

        entries.forEach(entryText => {
          let ctrlType = 'button';
          if (entryText.includes('control:toggle') || entryText.includes(':toggle') || entryText.includes(':switch')) {
            ctrlType = 'toggle';
          } else if (entryText.includes('control:slider') || entryText.includes(':slider') || entryText.includes(':number') || entryText.includes(':stepper')) {
            ctrlType = 'slider';
          } else if (entryText.includes('control:select') || entryText.includes(':select')) {
            ctrlType = 'select';
          } else if (entryText.includes('control:button') || entryText.includes(':button')) {
            ctrlType = 'button';
          }

          const id = extractSlot.call(null, entryText, /:id\s+"([^"]+)"/i) 
            || extractSlot.call(null, entryText, /:id\s+([^\s\)]+)/i)
            || extractSlot.call(null, entryText, /:var\s+"([^"]+)"/i)
            || extractSlot.call(null, entryText, /:var\s+([^\s\)]+)/i)
            || `ctrl_${uiControls.length + 1}`;

          const label = extractSlot.call(null, entryText, /:label\s+"([^"]+)"/i)
            || extractSlot.call(null, entryText, /:label\s+([^\s\)]+)/i)
            || id;

          let bind = extractSlot.call(null, entryText, /:bind\s+"([^"]+)"/i)
            || extractSlot.call(null, entryText, /:bind\s+([^\s\)]+)/i)
            || extractSlot.call(null, entryText, /:var\s+"([^"]+)"/i)
            || extractSlot.call(null, entryText, /:var\s+([^\s\)]+)/i)
            || null;

          let cleanBind = bind ? bind.replace(/^\*|\*$/g, '') : null;

          let action = null;
          const actionMatch = entryText.match(/:action\s+(\([^\)]+\)|"[^"]+"|([^\s\)]+))/i);
          if (actionMatch) {
            action = actionMatch[1].trim().replace(/^"|"$/g, '');
          } else if (ctrlType === 'button' && (id === 'reset' || id === 'sim:reset')) {
            action = '(sim:reset)';
          } else if (ctrlType === 'toggle' && (cleanBind === 'bsl-active' || cleanBind === 'bslActive' || id === 'bsl')) {
            action = '(player:toggle-bsl)';
          }

          const rawMinStr = extractSlot.call(null, entryText, /:min\s+([\d\.\-]+)/i);
          const rawMaxStr = extractSlot.call(null, entryText, /:max\s+([\d\.\-]+)/i);
          const rawStepStr = extractSlot.call(null, entryText, /:step\s+([\d\.]+)/i);
          const unit = extractSlot.call(null, entryText, /:unit\s+"([^"]+)"/i) || '';
          const hasMin = rawMinStr !== null && rawMinStr !== undefined;
          const hasMax = rawMaxStr !== null && rawMaxStr !== undefined;
          const hasStep = rawStepStr !== null && rawStepStr !== undefined;
          const min = parseFloat(rawMinStr || '0');
          const max = parseFloat(rawMaxStr || '100');
          const step = parseFloat(rawStepStr || '1');
          const defaultStr = extractSlot.call(null, entryText, /:default\s+"?([^"\s\)]+)"?/i)
            || extractSlot.call(null, entryText, /:val\s+"?([^"\s\)]+)"?/i);
          let defaultVal = defaultStr !== null ? (isNaN(Number(defaultStr)) ? defaultStr : parseFloat(defaultStr)) : undefined;

          let options = [];
          const optMatch = entryText.match(/:options\s*\(([^)]+)\)/i);
          if (optMatch) {
            const optStr = optMatch[1];
            const matches = optStr.match(/"([^"]+)"|([^\s"]+)/g);
            if (matches) {
              options = matches.map(s => s.replace(/^"|"$/g, ''));
            }
          }

          uiControls.push({
            id,
            type: ctrlType,
            label,
            bind: cleanBind,
            rawBind: bind,
            var: cleanBind,
            action,
            min,
            max,
            step,
            hasMin,
            hasMax,
            hasStep,
            unit,
            default: defaultVal,
            val: defaultVal,
            options
          });
        });
      });
    }
    const inputs = uiControls;

    // Derived & Computed Output Variables
    // Supports (:computed ((:name "pressure" :expr "..."))) AND :computed ((mult "...") ...)
    const computed = [];
    const compBlocks = extractKeywordBlocks(astContent, ':computed');
    if (compBlocks.length > 0) {
      const compEntries = extractSexprBlocks(compBlocks[0], ':name');
      compEntries.forEach(cText => {
        const name = extractSlot.call(null, cText, /:name\s+"([^"]+)"/i) || extractSlot.call(null, cText, /:name\s+([^\s\)]+)/i);
        const expr = extractQuoted(cText, 'expr') || extractSlot.call(null, cText, /:expr\s+"([^"]+)"/i);
        if (name && expr) {
          computed.push({ name, expr });
        }
      });

      const compForms = extractChildForms(compBlocks[0]);
      compForms.forEach(cText => {
        if (/^\(\s*:name\b/i.test(cText)) return;
        const pairMatch = cText.match(/^\(\s*([a-zA-Z_$][a-zA-Z0-9_$-]*)\s+"((?:[^"\\]|\\.)*)"\s*\)$/);
        if (pairMatch) {
          computed.push({
            name: pairMatch[1],
            expr: pairMatch[2].replace(/\\"/g, '"')
          });
        } else {
          const headMatch = cText.match(/^\(\s*([a-zA-Z_$][a-zA-Z0-9_$-]*)\b/);
          const expr = extractQuoted(cText, 'expr');
          if (headMatch && expr) {
            computed.push({ name: headMatch[1], expr });
          }
        }
      });
    }

    // Delegate declarative gestures/key-bindings & extended subsystem blocks to peer modules
    const _parserHelpers = {
      extractSlot,
      extractQuoted,
      extractSexprBlocks,
      extractKeywordBlocks,
      extractChildForms,
      extractSlotValue
    };
    let _gesturesMod = global.ASTParserGestures || (typeof window !== 'undefined' ? window.ASTParserGestures : null);
    if (!_gesturesMod && typeof require === 'function') {
      try { _gesturesMod = require('./ast-parser-gestures.js'); } catch (_) {}
    }
    const { gestures, keyBindings } = (_gesturesMod && typeof _gesturesMod.parseGesturesAndKeys === 'function')
      ? _gesturesMod.parseGesturesAndKeys(astContent, _parserHelpers)
      : { gestures: [], keyBindings: [] };

    let _extMod = global.ASTParserExt || (typeof window !== 'undefined' ? window.ASTParserExt : null);
    if (!_extMod && typeof require === 'function') {
      try { _extMod = require('./ast-parser-ext.js'); } catch (_) {}
    }
    const {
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
    } = (_extMod && typeof _extMod.parseExtendedBlocks === 'function')
      ? _extMod.parseExtendedBlocks(astContent, _parserHelpers)
      : {
          staticElements: [], actors: [], emitters: [], stateMachines: [],
          scopes: [], ledgers: [], controls: {}, cameraStops: [], quests: [],
          skills: [], entityPools: [], collisions: [], grids: [], clipTimelines: [],
          crosswords: [], matchBoards: [], circuitLabs: [], brickBuilders: [],
          shapes: [], motions: [], trackers: [], rasterLayers: [],
          palettes: null, coroutines: []
        };

    const has3D = Boolean((camBlocks && camBlocks.length > 0) || bindings.some(b => b.type && b.type.startsWith('3d-')));

    return {
      id: id || 'custom-scene',
      title: title || 'AST Vector Scene',
      stage,
      type,
      cartridgeType: type,
      duration,
      bootSound,
      ...(minEngine ? { minEngine } : {}),
      video: video || null,
      videoFit: videoFit || 'contain',
      hasVideo: Boolean(video),
      camera: (camBlocks && camBlocks.length > 0) ? camera : null,
      cameraStops,
      quests,
      has3D,
      keyframes,
      subtitles,
      bindings,
      checkpoints,
      scopes,
      ledgers,
      physics,
      stateMachines: stateMachines.length > 0 ? stateMachines : null,
      emitters: emitters.length > 0 ? emitters : null,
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
      ...(trackers.length > 0 ? { trackers } : {}),
      ...(rasterLayers.length > 0 ? { rasterLayers } : {}),
      ...(palettes ? { palettes } : {}),
      ...(coroutines.length > 0 ? { coroutines } : {}),
      vars,
      inputs,
      uiControls,
      computed,
      staticElements,
      actors,
      gestures,
      keyBindings,
      skills,
      ...(definedSkills ? { definedSkills } : {}),
      controls,
      ...(swfVmPayload ? { swfVm: swfVmPayload, swfVmPayload } : {}),
      ...(pico8VmPayload ? { pico8Vm: pico8VmPayload, pico8VmPayload } : {}),
      ...(bbcVmPayload ? { bbcVm: bbcVmPayload, bbcVmPayload } : {}),
      ...(assessment ? { assessment } : {}),
      interactive: checkpoints.length > 0 ? { checkpoints, hotspots: [] } : null
    };
  }

  global.parseAst = parseAst;
  if (typeof window !== 'undefined') {
    window.parseAst = parseAst;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { parseAst };
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
