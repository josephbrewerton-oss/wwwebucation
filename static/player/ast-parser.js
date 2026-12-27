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

    // Direct Manipulation & Keyboard Gestures (100% Declarative S-Expression VM)
    // Supports :draggable, :interactive, :clickable, :holdable, :trackball, :rotatable, :key
    // Plus nested pure-AST action trees: (:seq ...), (:if "<cond>" <then> [<else>]), (:set-var ...), (:step-var ...), (:toggle-var ...), (:action ...), (:tone ...), (:speak ...)
    const parseGestureStepForm = (stepForm) => {
      if (!stepForm || typeof stepForm !== 'string') return null;
      const headM = stepForm.match(/^\(\s*:([a-zA-Z0-9_-]+)/);
      if (!headM) return null;
      const kind = headM[1].toLowerCase();
      const subForms = extractChildForms(stepForm);
      let hdr = stepForm;
      for (let si = 0; si < subForms.length; si++) hdr = hdr.replace(subForms[si], ' ');

      if (kind === 'seq' || kind === 'do') {
        const steps = subForms.map(parseGestureStepForm).filter(Boolean);
        return steps.length > 0 ? { type: kind, steps } : null;
      }
      if (kind === 'if') {
        const condM = hdr.match(/^\(\s*:if\s+(?::(?:cond|expr)\s+)?"((?:[^"\\]|\\.)*)"/i);
        const cond = condM ? condM[1].replace(/\\"/g, '"') : (extractQuoted(hdr, 'cond') || extractQuoted(hdr, 'expr'));
        const thenStep = subForms[0] ? parseGestureStepForm(subForms[0]) : null;
        const elseStep = subForms[1] ? parseGestureStepForm(subForms[1]) : null;
        if (!cond || !thenStep) return null;
        return { type: 'if', cond, then: thenStep, else: elseStep || null };
      }

      const firstArgM = hdr.match(/^\(\s*:[a-zA-Z0-9_-]+\s+"((?:[^"\\]|\\.)*)"/i);
      const firstStr = firstArgM ? firstArgM[1].replace(/\\"/g, '"') : null;
      const firstNumM = !firstStr ? hdr.match(/^\(\s*:[a-zA-Z0-9_-]+\s+(-?\d+(?:\.\d+)?)\b/) : null;
      const firstVal = firstStr !== null ? firstStr : (firstNumM ? Number(firstNumM[1]) : undefined);

      if (kind === 'set-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        if (!varName) return null;
        return {
          type: 'set-var',
          setVar: varName,
          val: extractSlotValue(hdr, 'val'),
          fromAttr: extractQuoted(hdr, 'from-attr') || extractQuoted(hdr, 'fromAttr') || undefined,
          attr: extractQuoted(hdr, 'attr') || undefined,
          valExpr: extractQuoted(hdr, 'val-expr') || extractQuoted(hdr, 'valExpr') || undefined,
          expr: extractQuoted(hdr, 'expr') || undefined,
        };
      }
      if (kind === 'toggle-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        return varName ? { type: 'toggle-var', toggleVar: varName } : null;
      }
      if (kind === 'step-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        if (!varName) return null;
        const deltaStr = extractSlot.call(null, hdr, /:delta\s+([\d\.\-]+)/i);
        const minStr = extractSlot.call(null, hdr, /:min\s+([\d\.\-]+)/i);
        const maxStr = extractSlot.call(null, hdr, /:max\s+([\d\.\-]+)/i);
        return {
          type: 'step-var',
          stepVar: varName,
          delta: deltaStr !== null ? parseFloat(deltaStr) : 1,
          min: minStr !== null ? parseFloat(minStr) : undefined,
          max: maxStr !== null ? parseFloat(maxStr) : undefined,
        };
      }
      if (kind === 'clear-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        return varName ? { type: 'clear-var', var: varName } : null;
      }
      if (kind === 'reset-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        return varName ? { type: 'reset-var', var: varName, val: extractSlotValue(hdr, 'val') } : null;
      }
      if (kind === 'action') {
        const actionName = firstStr || extractQuoted(hdr, 'name') || extractQuoted(hdr, 'id');
        if (!actionName) return null;
        const deltaStr = extractSlot.call(null, hdr, /:delta\s+([\d\.\-]+)/i);
        const countRaw = extractSlotValue(hdr, 'count');
        const stepTimeline = extractQuoted(hdr, 'timeline') || undefined;
        const stepFrame = extractSlotValue(hdr, 'frame');
        const stepFrameLabel = extractQuoted(hdr, 'frame-label') || extractQuoted(hdr, 'frameLabel') || undefined;
        const stepPlay = extractSlotValue(hdr, 'play');
        const stepLoop = extractSlotValue(hdr, 'loop');
        const stepT = extractSlotValue(hdr, 't');
        return {
          type: 'action',
          action: actionName,
          var: extractQuoted(hdr, 'var') || undefined,
          delta: deltaStr !== null ? parseFloat(deltaStr) : undefined,
          count: typeof countRaw === 'number' ? countRaw : undefined,
          val: extractSlotValue(hdr, 'val'),
          ...(typeof stepT === 'number' ? { t: stepT } : {}),
          attr: extractQuoted(hdr, 'attr') || undefined,
          clearVar: extractQuoted(hdr, 'clear-var') || undefined,
          resetVar: extractQuoted(hdr, 'reset-var') || undefined,
          resetVal: extractSlotValue(hdr, 'reset-val'),
          route: extractQuoted(hdr, 'route') || undefined,
          preset: extractQuoted(hdr, 'preset') || undefined,
          prompt: extractQuoted(hdr, 'prompt') || undefined,
          mode: extractQuoted(hdr, 'mode') || undefined,
          enabled: extractSlotValue(hdr, 'enabled'),
          directive: extractQuoted(hdr, 'directive') || undefined,
          ...(stepTimeline ? { timeline: stepTimeline } : {}),
          ...(stepFrame !== undefined ? { frame: stepFrame } : {}),
          ...(stepFrameLabel ? { frameLabel: stepFrameLabel } : {}),
          ...(stepPlay !== undefined ? { play: stepPlay } : {}),
          ...(stepLoop !== undefined ? { loop: stepLoop } : {}),
        };
      }
      if (kind === 'tone') {
        const toneVal = firstVal !== undefined ? String(firstVal) : (extractSlotValue(hdr, 'val') !== undefined ? String(extractSlotValue(hdr, 'val')) : null);
        const toneExpr = extractQuoted(hdr, 'expr') || extractQuoted(hdr, 'tone-expr') || undefined;
        return (toneVal || toneExpr) ? { type: 'tone', tone: toneVal, toneExpr } : null;
      }
      if (kind === 'speak') {
        const text = firstStr || extractQuoted(hdr, 'text') || extractQuoted(hdr, 'val');
        const speakExpr = extractQuoted(hdr, 'expr') || undefined;
        const speakRateVar = extractQuoted(hdr, 'rate-var') || extractQuoted(hdr, 'speak-rate-var') || undefined;
        const speakRateRaw = extractSlotValue(hdr, 'rate');
        const speakLang = extractQuoted(hdr, 'lang') || extractQuoted(hdr, 'speak-lang') || undefined;
        const speakLangVar = extractQuoted(hdr, 'lang-var') || extractQuoted(hdr, 'speak-lang-var') || undefined;
        const speakPitchRaw = extractSlotValue(hdr, 'pitch');
        return (text || speakExpr) ? { type: 'speak', speak: text, speakExpr, speakLang, speakLangVar, speakRate: typeof speakRateRaw === 'number' ? speakRateRaw : undefined, speakRateVar, speakPitch: typeof speakPitchRaw === 'number' ? speakPitchRaw : undefined } : null;
      }
      if (kind === 'speak-var') {
        const varName = firstStr || extractQuoted(hdr, 'var') || extractQuoted(hdr, 'name');
        const fallbackVar = extractQuoted(hdr, 'fallback-var') || extractQuoted(hdr, 'fallback') || undefined;
        const speakLang = extractQuoted(hdr, 'lang') || extractQuoted(hdr, 'speak-lang') || undefined;
        const speakLangVar = extractQuoted(hdr, 'lang-var') || extractQuoted(hdr, 'speak-lang-var') || undefined;
        const speakRateRaw = extractSlotValue(hdr, 'rate');
        return varName ? { type: 'speak-var', speakVar: varName, fallbackVar, speakLang, speakLangVar, speakRate: typeof speakRateRaw === 'number' ? speakRateRaw : undefined } : null;
      }
      if (kind === 'speak-attr') {
        const attrName = firstStr || extractQuoted(hdr, 'attr') || extractQuoted(hdr, 'name');
        return attrName ? { type: 'speak-attr', speakAttr: attrName } : null;
      }
      return null;
    };

    const gestures = [];
    const gestureBlocks = extractKeywordBlocks(astContent, ':gestures');
    const gestureEntries = [];
    if (gestureBlocks.length > 0) {
      gestureBlocks.forEach(gBlock => {
        extractChildForms(gBlock).forEach(entry => gestureEntries.push(entry));
      });
    }
    const topLevelOnClick = extractSexprBlocks(astContent, ':on-click');
    const topLevelOnKey = extractSexprBlocks(astContent, ':on-key');
    const topLevelHoverable = extractSexprBlocks(astContent, ':hoverable');
    const topLevelAimable = extractSexprBlocks(astContent, ':aimable');
    const topLevelDropZone = extractSexprBlocks(astContent, ':drop-zone');
    const topLevelSequence = extractSexprBlocks(astContent, ':sequence');
    const topLevelChord = extractSexprBlocks(astContent, ':chord');
    const seenGestureTexts = new Set(gestureEntries);
    topLevelOnClick.concat(topLevelOnKey, topLevelHoverable, topLevelAimable, topLevelDropZone, topLevelSequence, topLevelChord).forEach(entry => {
      if (!seenGestureTexts.has(entry)) {
        seenGestureTexts.add(entry);
        gestureEntries.push(entry);
      }
    });
    if (gestureEntries.length > 0) {
      gestureEntries.forEach(gText => {
        if (gText.startsWith('(:interactive (') || gText.startsWith('(:interactive\n')) return;
        const isDraggable = /^\(\s*:draggable\b/i.test(gText);
        const isRotatable = /^\(\s*:rotatable\b/i.test(gText);
        const isAimable = /^\(\s*:aimable\b/i.test(gText);
        const isDropZone = /^\(\s*:drop-zone\b/i.test(gText);
        const isTrackball = /^\(\s*:trackball\b/i.test(gText);
        const isClickable = /^\(\s*:(?:clickable|on-click)\b/i.test(gText);
        const isHoldable = /^\(\s*:holdable\b/i.test(gText);
        const isHoverable = /^\(\s*:(?:hoverable|on-hover)\b/i.test(gText);
        const isContextMenu = /^\(\s*:(?:contextmenu|on-context)\b/i.test(gText);
        const isKey = /^\(\s*:(?:key|on-key)\b/i.test(gText);
        const isSequence = /^\(\s*:sequence\b/i.test(gText);
        const isChord = /^\(\s*:chord\b/i.test(gText);
        const isInteractive = /^\(\s*:interactive\b/i.test(gText);
        if (!isDraggable && !isRotatable && !isAimable && !isDropZone && !isTrackball && !isClickable && !isHoldable && !isHoverable && !isContextMenu && !isKey && !isSequence && !isChord && !isInteractive) return;

        // Extract (:keys ("KeyA" "KeyB")) list before stripping child forms
        let chordKeys = null;
        if (isChord) {
          const keysListM = gText.match(/:keys\s+\(([^)]+)\)/i);
          if (keysListM) {
            const parsedKeys = [];
            const kRe = /"([^"]+)"|([^\s\)]+)/g;
            let km;
            while ((km = kRe.exec(keysListM[1])) !== null) {
              parsedKeys.push(km[1] !== undefined ? km[1] : km[2]);
            }
            if (parsedKeys.length > 0) chordKeys = parsedKeys;
          }
        }

        // Extract nested step forms (:step for :sequence, plus :do/:seq/:if/:set-var/... action trees)
        const nestedStepForms = extractChildForms(gText);
        const seqSteps = [];
        const steps = [];
        for (let si = 0; si < nestedStepForms.length; si++) {
          const nf = nestedStepForms[si];
          if (/^\(\s*:step\b/i.test(nf)) {
            const stBody = nf.replace(/^\(\s*:step\b/i, '(');
            const stTarget = extractSlot.call(null, stBody, /:target\s+"([^"]+)"/i) || extractSlot.call(null, stBody, /:target\s+([^\s\)]+)/i);
            const stCode = extractSlot.call(null, stBody, /:code\s+"([^"]+)"/i) || extractSlot.call(null, stBody, /:code\s+([^\s\)]+)/i);
            const stKey = extractSlot.call(null, stBody, /:key\s+"([^"]+)"/i) || extractSlot.call(null, stBody, /:key\s+([^\s\)]+)/i);
            const stFromAttr = extractQuoted(stBody, 'from-attr') || extractQuoted(stBody, 'fromAttr') || undefined;
            const stStoreVar = extractQuoted(stBody, 'store-var') || extractQuoted(stBody, 'storeVar') || undefined;
            const stVal = extractSlotValue(stBody, 'val');
            const stToneRaw = extractSlotValue(stBody, 'tone');
            const stTone = stToneRaw !== undefined && stToneRaw !== null ? String(stToneRaw) : undefined;
            const stWhen = extractQuoted(stBody, 'when') || undefined;
            const stLabel = extractQuoted(stBody, 'label') || undefined;
            if (stTarget || stCode || stKey) {
              seqSteps.push({
                ...(stTarget ? { target: stTarget } : {}),
                ...(stCode ? { code: stCode } : {}),
                ...(stKey ? { key: stKey } : {}),
                ...(stFromAttr ? { fromAttr: stFromAttr } : {}),
                ...(stStoreVar ? { storeVar: stStoreVar } : {}),
                ...(stVal !== undefined ? { val: stVal } : {}),
                ...(stTone ? { tone: stTone } : {}),
                ...(stWhen ? { when: stWhen } : {}),
                ...(stLabel ? { label: stLabel } : {}),
              });
            }
          } else {
            const parsed = parseGestureStepForm(nf);
            if (parsed) steps.push(parsed);
          }
        }
        let headerText = gText;
        for (let si = 0; si < nestedStepForms.length; si++) {
          headerText = headerText.replace(nestedStepForms[si], ' ');
        }

        const bodyText = headerText.replace(/^\(\s*:[a-zA-Z0-9_-]+/, '(');
        const target = extractSlot.call(null, bodyText, /:target\s+"([^"]+)"/i) || extractSlot.call(null, bodyText, /:target\s+([^\s\)]+)/i);
        const code = extractSlot.call(null, bodyText, /:code\s+"([^"]+)"/i) || extractSlot.call(null, bodyText, /:code\s+([^\s\)]+)/i);
        const key = extractSlot.call(null, bodyText, /:key\s+"([^"]+)"/i) || extractSlot.call(null, bodyText, /:key\s+([^\s\)]+)/i);
        const axis = extractSlot.call(null, bodyText, /:axis\s+"([^"]+)"/i) || (isTrackball ? 'trackball' : 'xy');
        const action = extractSlot.call(null, bodyText, /:action\s+"([^"]+)"/i);
        const fnName = extractQuoted(bodyText, 'fn') || extractQuoted(bodyText, 'func') || undefined;
        const callArg = extractSlotValue(bodyText, 'arg');

        const minStr = extractSlot.call(null, bodyText, /:min\s+([\d\.\-]+)/i);
        const maxStr = extractSlot.call(null, bodyText, /:max\s+([\d\.\-]+)/i);
        const useDragDefaults = isDraggable || isRotatable || isInteractive;
        const min = minStr !== null ? parseFloat(minStr) : (useDragDefaults ? 0 : undefined);
        const max = maxStr !== null ? parseFloat(maxStr) : (useDragDefaults ? 800 : undefined);

        const minXStr = extractSlot.call(null, bodyText, /:min-?x\s+([\d\.\-]+)/i);
        const maxXStr = extractSlot.call(null, bodyText, /:max-?x\s+([\d\.\-]+)/i);
        const minYStr = extractSlot.call(null, bodyText, /:min-?y\s+([\d\.\-]+)/i);
        const maxYStr = extractSlot.call(null, bodyText, /:max-?y\s+([\d\.\-]+)/i);
        const minX = minXStr !== null ? parseFloat(minXStr) : min;
        const maxX = maxXStr !== null ? parseFloat(maxXStr) : max;
        const minY = minYStr !== null ? parseFloat(minYStr) : min;
        const maxY = maxYStr !== null ? parseFloat(maxYStr) : max;

        const cxStr = extractSlot.call(null, bodyText, /:cx\s+([\d\.\-]+)/i);
        const cyStr = extractSlot.call(null, bodyText, /:cy\s+([\d\.\-]+)/i);
        const cx = cxStr !== null ? parseFloat(cxStr) : undefined;
        const cy = cyStr !== null ? parseFloat(cyStr) : undefined;

        const varName = extractQuoted(bodyText, 'var') || extractQuoted(bodyText, 'bind-var');
        const varX = extractQuoted(bodyText, 'var-x') || extractQuoted(bodyText, 'varX');
        const varY = extractQuoted(bodyText, 'var-y') || extractQuoted(bodyText, 'varY');
        const yawVar = extractSlot.call(null, bodyText, /:yaw-?var\s+"([^"]+)"/i) || null;
        const pitchVar = extractSlot.call(null, bodyText, /:pitch-?var\s+"([^"]+)"/i) || null;
        const pitchMin = parseFloat(extractSlot.call(null, bodyText, /:pitch-?min\s+([\d\.\-]+)/i) || '-65');
        const pitchMax = parseFloat(extractSlot.call(null, bodyText, /:pitch-?max\s+([\d\.\-]+)/i) || '65');

        const toggleVar = extractSlot.call(null, bodyText, /:toggle-var\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:toggle-var\s+([^\s\)]+)/i)
          || extractSlot.call(null, bodyText, /:toggle\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:toggle\s+([^\s\)]+)/i);
        const setVar = extractSlot.call(null, bodyText, /:set-var\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:set-var\s+([^\s\)]+)/i)
          || extractSlot.call(null, bodyText, /:set\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:set\s+([^\s\)]+)/i);
        const rawStepAttr = extractSlotValue(bodyText, 'step');
        const stepVar = extractQuoted(bodyText, 'step-var')
          || (typeof rawStepAttr === 'string' ? rawStepAttr : null);
        const step = typeof rawStepAttr === 'number' ? rawStepAttr : undefined;
        const holdVar = extractSlot.call(null, bodyText, /:hold-var\s+"([^"]+)"/i)
          || extractSlot.call(null, bodyText, /:hold-var\s+([^\s\)]+)/i);

        const expr = extractQuoted(bodyText, 'expr');
        const condExpr = extractQuoted(bodyText, 'if');
        const valExpr = extractQuoted(bodyText, 'val-expr') || extractQuoted(bodyText, 'valExpr');
        const toneRaw = extractSlotValue(bodyText, 'tone');
        const tone = toneRaw !== undefined && toneRaw !== null ? String(toneRaw) : null;
        const toneExpr = extractQuoted(bodyText, 'tone-expr') || extractQuoted(bodyText, 'toneExpr');
        const noteVar = extractQuoted(bodyText, 'note-var') || extractQuoted(bodyText, 'noteVar');
        const speak = extractQuoted(bodyText, 'speak');
        const speakExpr = extractQuoted(bodyText, 'speak-expr') || extractQuoted(bodyText, 'speakExpr');
        const speakAttr = extractQuoted(bodyText, 'speak-attr') || extractQuoted(bodyText, 'speakAttr');
        const speakVar = extractQuoted(bodyText, 'speak-var') || extractQuoted(bodyText, 'speakVar');
        const fallbackVar = extractQuoted(bodyText, 'fallback-var') || extractQuoted(bodyText, 'fallbackVar');
        const fromAttr = extractQuoted(bodyText, 'from-attr') || extractQuoted(bodyText, 'fromAttr');
        const clearVar = extractQuoted(bodyText, 'clear-var') || extractQuoted(bodyText, 'clearVar');
        const resetVar = extractQuoted(bodyText, 'reset-var') || extractQuoted(bodyText, 'resetVar');
        const resetVal = extractSlotValue(bodyText, 'reset-val');
        const countRaw = extractSlotValue(bodyText, 'count');
        const count = typeof countRaw === 'number' ? countRaw : undefined;
        const speakLang = extractQuoted(bodyText, 'speak-lang') || extractQuoted(bodyText, 'speakLang') || undefined;
        const speakLangVar = extractQuoted(bodyText, 'speak-lang-var') || extractQuoted(bodyText, 'speakLangVar') || undefined;
        const speakRateRaw = extractSlotValue(bodyText, 'speak-rate');
        const speakRateAlt = speakRateRaw === undefined ? extractSlotValue(bodyText, 'speakRate') : speakRateRaw;
        const speakRate = typeof speakRateAlt === 'number' ? speakRateAlt : undefined;
        const speakRateVar = extractQuoted(bodyText, 'speak-rate-var') || extractQuoted(bodyText, 'speakRateVar');
        const speakPitchRaw = extractSlotValue(bodyText, 'speak-pitch');
        const speakPitchAlt = speakPitchRaw === undefined ? extractSlotValue(bodyText, 'speakPitch') : speakPitchRaw;
        const speakPitch = typeof speakPitchAlt === 'number' ? speakPitchAlt : undefined;

        const val = extractSlotValue(bodyText, 'val');
        const releaseVal = extractSlotValue(bodyText, 'release-val');
        const onValRaw = extractSlotValue(bodyText, 'on-val');
        const onVal = onValRaw !== undefined ? onValRaw : extractSlotValue(bodyText, 'onVal');
        const offValRaw = extractSlotValue(bodyText, 'off-val');
        const offVal = offValRaw !== undefined ? offValRaw : extractSlotValue(bodyText, 'offVal');
        const hoverVar = extractQuoted(bodyText, 'hover-var') || extractQuoted(bodyText, 'hoverVar');
        const pressVar = extractQuoted(bodyText, 'press-var') || extractQuoted(bodyText, 'pressVar');
        const leaveVal = extractSlotValue(bodyText, 'leave-val');
        const hoverToneRaw = extractSlotValue(bodyText, 'hover-tone');
        const hoverTone = hoverToneRaw !== undefined && hoverToneRaw !== null ? String(hoverToneRaw) : null;
        const holdRaw = extractSlotValue(bodyText, 'hold');
        const holdDelayRaw = extractSlotValue(bodyText, 'hold-delay-ms');
        const holdDelayAlt = holdDelayRaw === undefined ? extractSlotValue(bodyText, 'holdDelayMs') : holdDelayRaw;
        const holdDelayMs = typeof holdDelayAlt === 'number' && Number.isFinite(holdDelayAlt) && holdDelayAlt >= 0 ? holdDelayAlt : undefined;
        const repeatRaw = extractSlotValue(bodyText, 'repeat-ms');
        const repeatAlt = repeatRaw === undefined ? extractSlotValue(bodyText, 'repeatMs') : repeatRaw;
        const repeatMs = typeof repeatAlt === 'number' && Number.isFinite(repeatAlt) && repeatAlt > 0 ? repeatAlt : undefined;
        const hold = (isHoldable || holdRaw === true || Boolean(holdVar) || repeatMs !== undefined)
          ? true
          : (holdRaw === false ? false : undefined);
        const invert = extractSlotValue(bodyText, 'invert') === true;
        const relative = extractSlotValue(bodyText, 'relative') === true;
        const seek = extractSlotValue(bodyText, 'seek') === true;
        const deltaStr = extractSlot.call(null, bodyText, /:delta\s+([\d\.\-]+)/i);
        const delta = deltaStr !== null ? parseFloat(deltaStr) : 1;
        const rateStr = extractSlot.call(null, bodyText, /:(?:hold-)?rate\s+([\d\.\-]+)/i);
        const rate = rateStr !== null ? parseFloat(rateStr) : undefined;
        const attr = extractSlot.call(null, bodyText, /:attr\s+"([^"]+)"/i);
        const flashKeyRaw = extractSlotValue(bodyText, 'flash-key');
        const keyCodeRaw = flashKeyRaw !== undefined ? flashKeyRaw : extractSlotValue(bodyText, 'key-code');
        const flashKey = typeof keyCodeRaw === 'number' ? keyCodeRaw : undefined;
        const labelStr = extractQuoted(bodyText, 'label');
        const snapRadiusStr = extractSlot.call(null, bodyText, /:snap-?radius\s+([\d\.\-]+)/i);
        const snapRadius = snapRadiusStr !== null ? parseFloat(snapRadiusStr) : undefined;
        const activeVar = extractQuoted(bodyText, 'active-var') || extractQuoted(bodyText, 'activeVar');
        const hitTarget = extractQuoted(bodyText, 'hit-target') || extractQuoted(bodyText, 'hitTarget');
        const stateButton = extractSlotValue(bodyText, 'state-button') === true || extractSlotValue(bodyText, 'stateButton') === true;
        const bubble = extractSlotValue(bodyText, 'bubble') === true;
        const angleOffsetStr = extractSlot.call(null, bodyText, /:angle-?offset\s+([\d\.\-]+)/i);
        const angleOffset = angleOffsetStr !== null ? parseFloat(angleOffsetStr) : undefined;

        // Declarative :aimable & :drop-zone slots
        const angleVar = extractQuoted(bodyText, 'angle-var') || extractQuoted(bodyText, 'angleVar');
        const distVar = extractQuoted(bodyText, 'dist-var') || extractQuoted(bodyText, 'distVar');
        const targetMinStr = extractSlot.call(null, bodyText, /:target-?min\s+([\d\.\-]+)/i);
        const targetMin = targetMinStr !== null ? parseFloat(targetMinStr) : undefined;
        const targetMaxStr = extractSlot.call(null, bodyText, /:target-?max\s+([\d\.\-]+)/i);
        const targetMax = targetMaxStr !== null ? parseFloat(targetMaxStr) : undefined;
        const inZoneVar = extractQuoted(bodyText, 'in-zone-var') || extractQuoted(bodyText, 'inZoneVar');
        const sweepVar = extractQuoted(bodyText, 'sweep-var') || extractQuoted(bodyText, 'sweepVar');
        const sweepRateStr = extractSlot.call(null, bodyText, /:sweep-?rate\s+([\d\.\-]+)/i);
        const sweepRate = sweepRateStr !== null ? parseFloat(sweepRateStr) : undefined;
        const stageAim = extractSlotValue(bodyText, 'stage-aim') === true || extractSlotValue(bodyText, 'stageAim') === true;
        const trackHover = extractSlotValue(bodyText, 'track-hover') === true || extractSlotValue(bodyText, 'trackHover') === true;
        const noTransform = extractSlotValue(bodyText, 'no-transform') === true || extractSlotValue(bodyText, 'noTransform') === true;
        const dropZone = extractQuoted(bodyText, 'drop-zone') || extractQuoted(bodyText, 'dropZone');
        const zones = extractQuoted(bodyText, 'zones');
        const snapRaw = extractSlotValue(bodyText, 'snap');
        const snap = typeof snapRaw === 'boolean' ? snapRaw : undefined;
        const bringToFrontRaw = extractSlotValue(bodyText, 'bring-to-front');
        const bringToFrontAlt = bringToFrontRaw === undefined ? extractSlotValue(bodyText, 'bringToFront') : bringToFrontRaw;
        const bringToFront = typeof bringToFrontAlt === 'boolean' ? bringToFrontAlt : undefined;
        const lockOnDropRaw = extractSlotValue(bodyText, 'lock-on-drop');
        const lockOnDropAlt = lockOnDropRaw === undefined ? extractSlotValue(bodyText, 'lockOnDrop') : lockOnDropRaw;
        const lockOnDrop = typeof lockOnDropAlt === 'boolean' ? lockOnDropAlt : undefined;
        const matchAttr = extractQuoted(bodyText, 'match-attr') || extractQuoted(bodyText, 'matchAttr');
        const countVar = extractQuoted(bodyText, 'count-var') || extractQuoted(bodyText, 'countVar');
        const piecesSel = extractQuoted(bodyText, 'pieces');
        const resetTargetSel = extractQuoted(bodyText, 'reset-target') || extractQuoted(bodyText, 'resetTarget');
        const returnOnMissRaw = extractSlotValue(bodyText, 'return-on-miss');
        const returnOnMissAlt = returnOnMissRaw === undefined ? extractSlotValue(bodyText, 'returnOnMiss') : returnOnMissRaw;
        const returnOnMiss = typeof returnOnMissAlt === 'boolean' ? returnOnMissAlt : undefined;
        const hoverZoneVar = extractQuoted(bodyText, 'hover-zone-var') || extractQuoted(bodyText, 'hoverZoneVar');
        const dropVar = extractQuoted(bodyText, 'drop-var') || extractQuoted(bodyText, 'dropVar');
        const dropValRaw = extractSlotValue(bodyText, 'drop-val');
        const dropVal = dropValRaw !== undefined ? dropValRaw : extractSlotValue(bodyText, 'dropVal');
        const zoneAttr = extractQuoted(bodyText, 'zone-attr') || extractQuoted(bodyText, 'zoneAttr');
        const missVar = extractQuoted(bodyText, 'miss-var') || extractQuoted(bodyText, 'missVar');
        const missDeltaStr = extractSlot.call(null, bodyText, /:miss-?delta\s+([\d\.\-]+)/i);
        const missDelta = missDeltaStr !== null ? parseFloat(missDeltaStr) : undefined;
        const dropToneRaw = extractSlotValue(bodyText, 'drop-tone');
        const dropToneAlt = dropToneRaw === undefined ? extractSlotValue(bodyText, 'dropTone') : dropToneRaw;
        const dropTone = dropToneAlt !== undefined && dropToneAlt !== null ? String(dropToneAlt) : null;
        const missToneRaw = extractSlotValue(bodyText, 'miss-tone');
        const missToneAlt = missToneRaw === undefined ? extractSlotValue(bodyText, 'missTone') : missToneRaw;
        const missTone = missToneAlt !== undefined && missToneAlt !== null ? String(missToneAlt) : null;

        // Declarative Arcade & Timeline Runtime action slots (:action "spawn" | "despawn" | "grid-*" | "clip-*" | "timeline-*")
        const poolId = extractQuoted(bodyText, 'pool');
        const gridId = extractQuoted(bodyText, 'grid');
        const clipId = extractQuoted(bodyText, 'clip');
        const timelineId = extractQuoted(bodyText, 'timeline');
        const frameLabel = extractQuoted(bodyText, 'frame-label') || extractQuoted(bodyText, 'frameLabel');
        const actPlay = extractSlotValue(bodyText, 'play');
        const actLoop = extractSlotValue(bodyText, 'loop');
        const actCol = extractSlotValue(bodyText, 'col');
        const actRow = extractSlotValue(bodyText, 'row');
        const actFrame = extractSlotValue(bodyText, 'frame');
        const actX = extractSlotValue(bodyText, 'x');
        const actY = extractSlotValue(bodyText, 'y');
        const actVx = extractSlotValue(bodyText, 'vx');
        const actVy = extractSlotValue(bodyText, 'vy');
        const actTtl = extractSlotValue(bodyText, 'ttl');
        const actHp = extractSlotValue(bodyText, 'hp');
        const actRadius = extractSlotValue(bodyText, 'radius');
        const actRot = extractSlotValue(bodyText, 'rot');
        const actScale = extractSlotValue(bodyText, 'scale');
        const actT = extractSlotValue(bodyText, 't');

        // Compound Gesture AST slots (:when, :sequence, :chord)
        const gestureId = extractQuoted(bodyText, 'id') || undefined;
        const whenExpr = extractQuoted(bodyText, 'when') || undefined;
        const fromTarget = extractQuoted(bodyText, 'from-target') || extractQuoted(bodyText, 'fromTarget') || undefined;
        const toTarget = extractQuoted(bodyText, 'to-target') || extractQuoted(bodyText, 'toTarget') || undefined;
        const fromVar = extractQuoted(bodyText, 'from-var') || extractQuoted(bodyText, 'fromVar') || undefined;
        const toVar = extractQuoted(bodyText, 'to-var') || extractQuoted(bodyText, 'toVar') || undefined;
        const progressVar = extractQuoted(bodyText, 'progress-var') || extractQuoted(bodyText, 'progressVar') || undefined;
        const timeoutMsRaw = extractSlotValue(bodyText, 'timeout-ms');
        const timeoutMsAlt = timeoutMsRaw === undefined ? extractSlotValue(bodyText, 'timeoutMs') : timeoutMsRaw;
        const timeoutMs = typeof timeoutMsAlt === 'number' && Number.isFinite(timeoutMsAlt) ? timeoutMsAlt : undefined;
        const cancelOnMissRaw = extractSlotValue(bodyText, 'cancel-on-miss');
        const cancelOnMissAlt = cancelOnMissRaw === undefined ? extractSlotValue(bodyText, 'cancelOnMiss') : cancelOnMissRaw;
        const cancelOnMiss = typeof cancelOnMissAlt === 'boolean' ? cancelOnMissAlt : undefined;
        const allowSameRaw = extractSlotValue(bodyText, 'allow-same');
        const allowSameAlt = allowSameRaw === undefined ? extractSlotValue(bodyText, 'allowSame') : allowSameRaw;
        const allowSame = typeof allowSameAlt === 'boolean' ? allowSameAlt : undefined;
        const chordMod = extractQuoted(bodyText, 'mod') || undefined;
        const holdTarget = extractQuoted(bodyText, 'hold-target') || extractQuoted(bodyText, 'holdTarget') || undefined;
        const armedVar = extractQuoted(bodyText, 'armed-var') || extractQuoted(bodyText, 'armedVar') || undefined;
        const chordAssistRaw = extractSlotValue(bodyText, 'chord-assist-ms');
        const chordAssistAlt = chordAssistRaw === undefined ? extractSlotValue(bodyText, 'chordAssistMs') : chordAssistRaw;
        const chordAssistMs = typeof chordAssistAlt === 'number' && Number.isFinite(chordAssistAlt) ? chordAssistAlt : undefined;
        const latchRaw = extractSlotValue(bodyText, 'latch');
        const latch = typeof latchRaw === 'boolean' ? latchRaw : undefined;

        const isValidSequence = isSequence && (seqSteps.length > 0 || (fromTarget && toTarget));
        const isValidChord = isChord && Boolean(target || holdTarget || code || key || (chordKeys && chordKeys.length > 0));
        if ((isKey && (code || key)) || target || isValidSequence || isValidChord) {
          let gestureType = 'draggable';
          if (isSequence) gestureType = 'sequence';
          else if (isChord) gestureType = 'chord';
          else if (isKey) gestureType = 'key';
          else if (isAimable) gestureType = 'aimable';
          else if (isDropZone) gestureType = 'drop-zone';
          else if (isHoverable) gestureType = 'hoverable';
          else if (isContextMenu) gestureType = 'contextmenu';
          else if (isHoldable) gestureType = 'holdable';
          else if (isClickable) gestureType = 'clickable';
          else if (isTrackball) gestureType = 'trackball';
          else if (isRotatable) gestureType = 'rotatable';
          else if (!isDraggable) gestureType = 'interactive';

          const gObj = {
            type: gestureType,
            ...(gestureId ? { id: gestureId } : {}),
            ...(whenExpr ? { when: whenExpr } : {}),
            target,
            code,
            key,
            axis,
            action,
            ...(fnName ? { fn: fnName } : {}),
            ...(callArg !== undefined ? { arg: callArg } : {}),
            min,
            max,
            minX,
            maxX,
            minY,
            maxY,
            cx,
            cy,
            var: varName,
            varX,
            varY,
            yawVar,
            pitchVar,
            pitchMin,
            pitchMax,
            toggleVar,
            setVar,
            stepVar,
            step,
            holdVar,
            hoverVar,
            pressVar,
            leaveVal,
            hoverTone,
            expr,
            ifExpr: condExpr,
            valExpr,
            tone,
            toneExpr,
            ...(noteVar ? { noteVar } : {}),
            speak,
            speakExpr,
            speakAttr,
            speakVar,
            fallbackVar,
            fromAttr,
            clearVar,
            resetVar,
            resetVal,
            count,
            speakLang,
            speakLangVar,
            speakRate,
            speakRateVar,
            speakPitch,
            val,
            releaseVal,
            ...(onVal !== undefined ? { onVal } : {}),
            ...(offVal !== undefined ? { offVal } : {}),
            hold,
            ...(holdDelayMs !== undefined ? { holdDelayMs } : {}),
            ...(repeatMs !== undefined ? { repeatMs } : {}),
            invert,
            relative,
            seek,
            delta,
            rate,
            attr,
            ...(flashKey !== undefined ? { flashKey, keyCode: flashKey } : {}),
            ...(labelStr ? { label: labelStr } : {}),
            ...(snapRadius !== undefined ? { snapRadius } : {}),
            ...(activeVar ? { activeVar } : {}),
            ...(hitTarget ? { hitTarget } : {}),
            ...(stateButton ? { stateButton: true } : {}),
            ...(bubble ? { bubble: true } : {}),
            ...(angleOffset !== undefined ? { angleOffset } : {}),
            ...(angleVar ? { angleVar } : {}),
            ...(distVar ? { distVar } : {}),
            ...(targetMin !== undefined ? { targetMin } : {}),
            ...(targetMax !== undefined ? { targetMax } : {}),
            ...(inZoneVar ? { inZoneVar } : {}),
            ...(sweepVar ? { sweepVar } : {}),
            ...(sweepRate !== undefined ? { sweepRate } : {}),
            ...(stageAim ? { stageAim: true } : {}),
            ...(trackHover ? { trackHover: true } : {}),
            ...(noTransform ? { noTransform: true } : {}),
            ...(dropZone ? { dropZone } : {}),
            ...(zones ? { zones } : {}),
            ...(snap !== undefined ? { snap } : {}),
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
            ...(missDelta !== undefined ? { missDelta } : {}),
            ...(dropTone ? { dropTone } : {}),
            ...(missTone ? { missTone } : {}),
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
            ...(seqSteps.length > 0 ? { seqSteps } : {})
          };
          if (steps.length > 0) {
            gObj.steps = steps;
          }
          gestures.push(gObj);
        }
      });
    }

    // Declarative Keyboard Binding Map (:key-bindings ((:bind :code "ArrowLeft" :key "ArrowLeft" :flash-key 37 :var "key_left") ...))
    const keyBindings = [];
    const seenKeyBindings = new Set();
    const kbBlocks = [
      ...extractKeywordBlocks(astContent, ':key-bindings'),
      ...extractKeywordBlocks(astContent, ':keyboard')
    ];
    kbBlocks.forEach(kbText => {
      const entries = [
        ...extractSexprBlocks(kbText, ':bind'),
        ...extractSexprBlocks(kbText, ':key'),
        ...extractSexprBlocks(kbText, ':on-key')
      ];
      entries.forEach(entry => {
        const kbCode = extractSlot.call(null, entry, /:code\s+"([^"]+)"/i) || extractSlot.call(null, entry, /:code\s+([^\s\)]+)/i);
        const kbKey = extractSlot.call(null, entry, /:key\s+"([^"]+)"/i) || extractSlot.call(null, entry, /:key\s+([^\s\)]+)/i);
        if (!kbCode && !kbKey) return;
        const fkRaw = extractSlotValue(entry, 'flash-key');
        const kcRaw = fkRaw !== undefined ? fkRaw : extractSlotValue(entry, 'key-code');
        const flashKey = typeof kcRaw === 'number' ? kcRaw : undefined;
        const kbVar = extractQuoted(entry, 'var') || extractQuoted(entry, 'hold-var') || extractQuoted(entry, 'set-var') || null;
        const kbAction = extractQuoted(entry, 'action') || null;
        const kbLabel = extractQuoted(entry, 'label') || null;
        const kbVal = extractSlotValue(entry, 'val');
        const kbReleaseVal = extractSlotValue(entry, 'release-val');
        const sig = `${kbCode || ''}|${kbKey || ''}|${kbVar || ''}|${flashKey ?? ''}`;
        if (seenKeyBindings.has(sig)) return;
        seenKeyBindings.add(sig);
        const bindingObj = {
          code: kbCode || null,
          key: kbKey || null,
          ...(flashKey !== undefined ? { flashKey, keyCode: flashKey } : {}),
          var: kbVar,
          action: kbAction,
          label: kbLabel,
          val: kbVal !== undefined ? kbVal : 1,
          releaseVal: kbReleaseVal !== undefined ? kbReleaseVal : 0
        };
        keyBindings.push(bindingObj);

        // Auto-wire reactive :key gesture if not already declared in (:gestures ...)
        if (kbVar || kbAction) {
          const alreadyGesture = gestures.some(
            g => g.type === 'key' && ((kbCode && g.code === kbCode) || (kbKey && g.key === kbKey)) && ((kbVar && (g.holdVar === kbVar || g.var === kbVar || g.setVar === kbVar)) || (kbAction && g.action === kbAction))
          );
          if (!alreadyGesture) {
            gestures.push({
              type: 'key',
              target: null,
              code: kbCode || null,
              key: kbKey || null,
              holdVar: kbVar || null,
              var: kbVar || null,
              action: kbAction,
              val: bindingObj.val,
              releaseVal: bindingObj.releaseVal,
              hold: Boolean(kbVar),
              ...(flashKey !== undefined ? { flashKey, keyCode: flashKey } : {}),
              ...(kbLabel ? { label: kbLabel } : {})
            });
          }
        }
      });
    });

    // Mirror explicit (:gestures (:key ...)) entries into scene.keyBindings for unified runtime introspection
    gestures.forEach(g => {
      if (!g || g.type !== 'key') return;
      const gVar = g.holdVar || g.var || g.setVar || g.stepVar || g.toggleVar || null;
      const sig = `${g.code || ''}|${g.key || ''}|${gVar || ''}|${g.flashKey ?? ''}`;
      if (seenKeyBindings.has(sig)) return;
      seenKeyBindings.add(sig);
      keyBindings.push({
        code: g.code || null,
        key: g.key || null,
        ...(g.flashKey !== undefined ? { flashKey: g.flashKey, keyCode: g.flashKey } : {}),
        var: gVar,
        action: g.action || null,
        label: g.label || null,
        val: g.val !== undefined ? g.val : 1,
        releaseVal: g.releaseVal !== undefined ? g.releaseVal : 0
      });
    });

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
        const pairRe = /\(\s*:([a-zA-Z0-9_-]+)\s+(:on|:off|:true|:false|true|false)\s*\)/gi;
        let pm;
        while ((pm = pairRe.exec(cb)) !== null) {
          const flag = pm[1].toLowerCase();
          const tok = pm[2].toLowerCase();
          controls[flag] = (tok === ':on' || tok === ':true' || tok === 'true');
        }
        const plistBody = cb.replace(/^\(\s*:controls\b/i, '').replace(/\([^\)]*\)/g, ' ');
        const plistRe = /:([a-zA-Z0-9_-]+)\s+(:on|:off|:true|:false|true|false)(?=[\s)]|$)/gi;
        let plm;
        while ((plm = plistRe.exec(plistBody)) !== null) {
          const flag = plm[1].toLowerCase();
          const tok = plm[2].toLowerCase();
          controls[flag] = (tok === ':on' || tok === ':true' || tok === 'true');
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
