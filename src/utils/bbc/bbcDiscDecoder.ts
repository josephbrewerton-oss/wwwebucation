// src/utils/bbc/bbcDiscDecoder.ts
/**
 * Clean-Room Zero-ROM Acorn BBC Micro DFS (.ssd / .dsd) Disc Extractor
 * & BBC BASIC II Detokenizer / Plain-Text (.bas / .bbc) Parser.
 *
 * Strictly lazy-imported on upload (0 KB added to initial SPA boot, 0 copyrighted ROMs).
 * Supports:
 *  - Plain-text BBC BASIC (.bas, .bbc) with automatic line numbering if omitted
 *  - Tokenised BBC BASIC II binary files (0x0D line header, 0x80..0xFF Acorn tokens, 0x8D 3-byte line refs)
 *  - Acorn DFS single-sided (.ssd) & double-sided interleaved (.dsd) floppy disc images
 *  - !BOOT script inspection (CHAIN / RUN / *EXEC startup target detection)
 */

export interface BbcDiscFileEntry {
  name: string;
  dir: string;
  fullName: string;
  locked: boolean;
  loadAddr: number;
  execAddr: number;
  length: number;
  startSector: number;
  isBasic: boolean;
  data: Uint8Array;
}

export type BbcProgramDialect = 'bbc-basic' | 'classic-basic' | 'bbc-6502';

export interface BbcBinaryFilePayload {
  b64: string;
  loadAddr: number;
  execAddr: number;
  length: number;
  startSector?: number;
}

export interface BbcBasicProgramData {
  format: 'bas' | 'ssd' | 'dsd' | 'bbc-tokenised';
  dialect: BbcProgramDialect;
  title: string;
  author: string;
  discTitle: string;
  entryFile: string;
  entryBinary?: string;
  entryRawB64?: string;
  entryLoadAddr?: number;
  osId?: number;
  needs6502?: boolean;
  basicSource: string;
  lineCount: number;
  discFiles: Array<{ name: string; length: number; isBasic: boolean; loadAddr?: number; execAddr?: number }>;
  allBasicFiles: Record<string, string>;
  binaryFiles: Record<string, BbcBinaryFilePayload>;
  dfsCatB64?: string;
}

function encodeBytesToBase64(bytes: Uint8Array): string {
  if (typeof btoa === 'function') {
    const chunkSize = 0x8000;
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode(...bytes.subarray(i, Math.min(i + chunkSize, bytes.length))));
    }
    return btoa(parts.join(''));
  }
  return Buffer.from(bytes).toString('base64');
}

/**
 * Auto-detects whether a plain-text .bas file is BBC BASIC II or Classic/GW-BASIC/QBasic.
 */
export function detectBasicDialect(source: string): 'bbc-basic' | 'classic-basic' {
  const upper = source.toUpperCase();
  let bbcScore = 0;
  let classicScore = 0;
  if (/\b(?:MODE|VDU|GCOL|CLG|OSCLI|ENVELOPE|ENDPROC|REPEAT|UNTIL|COLOUR)\b/.test(upper)) bbcScore += 3;
  if (/\bDEF\s+(?:PROC|FN)|PROC[A-Z]/.test(upper)) bbcScore += 3;
  if (/\b(?:MOVE|DRAW|PLOT)\s+[-0-9A-Z(]/.test(upper)) bbcScore += 2;
  if (/\bINKEY\s*\(\s*-/.test(upper) || /\bTAB\s*\(\s*[^,)]+,/.test(upper)) bbcScore += 2;

  if (/\b(?:LOCATE|SCREEN|WEND|PSET|BEEP|RANDOMIZE|SWAP)\b/.test(upper)) classicScore += 3;
  if (/\bCOLOR\s+\d/.test(upper)) classicScore += 2;
  if (/\bLINE\s*\([^)]+\)\s*-\s*\([^)]+\)/.test(upper)) classicScore += 3;
  if (/\bCIRCLE\s*\([^)]+\)\s*,/.test(upper)) classicScore += 3;
  if (/\bWHILE\b/.test(upper) && /\bWEND\b/.test(upper)) classicScore += 3;
  if (/\bINKEY\$(?!\s*\()/.test(upper)) classicScore += 2;

  return classicScore > bbcScore ? 'classic-basic' : 'bbc-basic';
}

export function hasInline6502Code(source: string): boolean {
  const upper = source.toUpperCase();
  return /\b(?:CALL|USR)\b/.test(upper) || /\[\s*(?:\n|:)*\s*OPT\b/.test(upper);
}

// Official Acorn BBC BASIC II Token Table (0x80..0xFF)
const BBC_TOKENS: Record<number, string> = {
  0x80: 'AND', 0x81: 'DIV', 0x82: 'EOR', 0x83: 'MOD', 0x84: 'OR', 0x85: 'ERROR', 0x86: 'LINE', 0x87: 'OFF',
  0x88: 'STEP', 0x89: 'SPC', 0x8a: 'TAB(', 0x8b: 'ELSE', 0x8c: 'THEN', 0x8e: 'OPENIN', 0x8f: 'PTR',
  0x90: 'PAGE', 0x91: 'TIME', 0x92: 'LOMEM', 0x93: 'HIMEM', 0x94: 'ABS', 0x95: 'ACS', 0x96: 'ADVAL', 0x97: 'ASC',
  0x98: 'ASN', 0x99: 'ATN', 0x9a: 'BGET', 0x9b: 'COS', 0x9c: 'COUNT', 0x9d: 'DEG', 0x9e: 'ERL', 0x9f: 'ERR',
  0xa0: 'EVAL', 0xa1: 'EXP', 0xa2: 'EXT', 0xa3: 'FALSE', 0xa4: 'FN', 0xa5: 'GET', 0xa6: 'INKEY', 0xa7: 'INSTR(',
  0xa8: 'INT', 0xa9: 'LEN', 0xaa: 'LN', 0xab: 'LOG', 0xac: 'NOT', 0xad: 'OPENUP', 0xae: 'OPENOUT', 0xaf: 'PI',
  0xb0: 'POINT(', 0xb1: 'POS', 0xb2: 'RAD', 0xb3: 'RND', 0xb4: 'SGN', 0xb5: 'SIN', 0xb6: 'SQR', 0xb7: 'TAN',
  0xb8: 'TO', 0xb9: 'TRUE', 0xba: 'USR', 0xbb: 'VAL', 0xbc: 'VPOS', 0xbd: 'CHR$', 0xbe: 'GET$', 0xbf: 'INKEY$',
  0xc0: 'LEFT$(', 0xc1: 'MID$(', 0xc2: 'RIGHT$(', 0xc3: 'STR$', 0xc4: 'STRING$(', 0xc5: 'EOF',
  0xc6: 'AUTO', 0xc7: 'DELETE', 0xc8: 'LOAD', 0xc9: 'LIST', 0xca: 'NEW', 0xcb: 'OLD', 0xcc: 'RENUMBER', 0xcd: 'SAVE',
  0xcf: 'PTR', 0xd0: 'PAGE', 0xd1: 'TIME', 0xd2: 'LOMEM', 0xd3: 'HIMEM', 0xd4: 'SOUND', 0xd5: 'BPUT', 0xd6: 'CALL',
  0xd7: 'CHAIN', 0xd8: 'CLEAR', 0xd9: 'CLOSE', 0xda: 'CLG', 0xdb: 'CLS', 0xdc: 'DATA', 0xdd: 'DEF', 0xde: 'DIM',
  0xdf: 'DRAW', 0xe0: 'END', 0xe1: 'ENDPROC', 0xe2: 'ENVELOPE', 0xe3: 'FOR', 0xe4: 'GOSUB', 0xe5: 'GOTO', 0xe6: 'GCOL',
  0xe7: 'IF', 0xe8: 'INPUT', 0xe9: 'LET', 0xea: 'LOCAL', 0xeb: 'MODE', 0xec: 'MOVE', 0xed: 'NEXT', 0xee: 'ON',
  0xef: 'VDU', 0xf0: 'PLOT', 0xf1: 'PRINT', 0xf2: 'PROC', 0xf3: 'READ', 0xf4: 'REM', 0xf5: 'REPEAT', 0xf6: 'REPORT',
  0xf7: 'RESTORE', 0xf8: 'RETURN', 0xf9: 'RUN', 0xfa: 'STOP', 0xfb: 'COLOUR', 0xfc: 'TRACE', 0xfd: 'UNTIL', 0xfe: 'WIDTH',
  0xff: 'OSCLI',
};

/**
 * Checks whether a byte buffer matches Acorn tokenised BBC BASIC II structure:
 * 0x0D <hi> <lo> <len> ... terminating in 0x0D 0xFF.
 */
export function isTokenisedBbcBasic(bytes: Uint8Array): boolean {
  if (bytes.length < 6 || bytes[0] !== 0x0d) return false;
  let pos = 0;
  let lines = 0;
  let prevLineNum = -1;
  while (pos < bytes.length) {
    if (bytes[pos] !== 0x0d) return false;
    if (pos + 1 >= bytes.length) return false;
    if (bytes[pos + 1] === 0xff) return lines > 0;
    if (pos + 3 >= bytes.length) return false;
    const lineNum = (bytes[pos + 1] << 8) | bytes[pos + 2];
    const lineLen = bytes[pos + 3];
    if (lineLen < 4 || pos + lineLen > bytes.length) return false;
    if (lineNum <= prevLineNum || lineNum > 32767) return false;
    prevLineNum = lineNum;
    pos += lineLen;
    lines++;
  }
  return false;
}

/**
 * Detokenizes an Acorn BBC BASIC II binary byte buffer back into readable ASCII BBC BASIC source.
 */
export function detokeniseBbcBasic(bytes: Uint8Array): string {
  const outLines: string[] = [];
  let pos = 0;
  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0x0d) break;
    if (bytes[pos + 1] === 0xff) break;
    if (pos + 3 >= bytes.length) break;
    const lineNum = (bytes[pos + 1] << 8) | bytes[pos + 2];
    const lineLen = bytes[pos + 3];
    if (lineLen < 4 || pos + lineLen > bytes.length) break;

    let lineStr = '';
    let inQuotes = false;
    let inRem = false;
    const end = pos + lineLen;
    for (let i = pos + 4; i < end; i++) {
      const b = bytes[i];
      if (!inRem && b === 0x22) {
        inQuotes = !inQuotes;
        lineStr += '"';
      } else if (!inQuotes && !inRem && b === 0x8d && i + 3 < end) {
        // 3-byte Acorn BASIC encoded line number target
        const b1 = bytes[++i];
        const b2 = bytes[++i];
        const b3 = bytes[++i];
        const lo = b2 ^ ((b1 << 2) & 0xc0);
        const hi = b3 ^ ((b1 << 4) & 0xc0);
        lineStr += String(((hi & 0xff) << 8) | (lo & 0xff));
      } else if (!inQuotes && !inRem && b >= 0x80) {
        const tok = BBC_TOKENS[b];
        if (tok) {
          if (lineStr.length > 0 && /[A-Za-z0-9_$%]$/.test(lineStr) && /^[A-Z]/.test(tok)) {
            lineStr += ' ';
          }
          lineStr += tok;
          if (b === 0xf4) {
            inRem = true; // REM consumes rest of line verbatim
          } else if (b === 0xb8 && i + 1 < end && bytes[i + 1] === 0x50 && !(i + 2 < end && /[A-Za-z0-9_$%]/.test(String.fromCharCode(bytes[i + 2])))) {
            // Acorn BBC BASIC II encodes TOP as token 0xB8 (TO) + ASCII 'P' — keep intact as TOP
          } else if (b !== 0xa4 && b !== 0xf2 && !tok.endsWith('(') && i + 1 < end) {
            // Separate packed Acorn tokens (e.g. MODE7, CALL&FFF7, REPEATUNTILGET, DATA"...", CHAIN"PYR") without affecting FN/PROC/TAB(
            const nxt = bytes[i + 1];
            const nxtNeedsSpace =
              nxt >= 0x80 ||
              (nxt >= 0x30 && nxt <= 0x39) ||
              (nxt >= 0x41 && nxt <= 0x5a) ||
              (nxt >= 0x61 && nxt <= 0x7a) ||
              nxt === 0x5f || nxt === 0x26 || nxt === 0x24 || nxt === 0x3f || nxt === 0x21 ||
              (b === 0xdc && nxt !== 0x20);
            if (nxtNeedsSpace) lineStr += ' ';
          }
        }
      } else if (b >= 0x20 && b <= 0x7e) {
        lineStr += String.fromCharCode(b);
      }
    }
    outLines.push(`${lineNum} ${lineStr.trimEnd()}`);
    pos = end;
  }
  return outLines.join('\n');
}

function readDfsSideSectors(raw: Uint8Array, isDsd: boolean, side: number): Uint8Array {
  if (!isDsd) return raw;
  // Interleaved DSD: alternating 10-sector tracks (2560 bytes per track per side)
  const trackBytes = 10 * 256;
  const totalTracks = Math.floor(raw.length / (trackBytes * 2));
  const out = new Uint8Array(totalTracks * trackBytes);
  for (let t = 0; t < totalTracks; t++) {
    const srcOff = (t * 2 + side) * trackBytes;
    out.set(raw.subarray(srcOff, srcOff + trackBytes), t * trackBytes);
  }
  return out;
}

function detectMasterOsId(sources: string[], fileName = ''): number {
  const joined = sources.join('\n').toUpperCase();
  if (
    /INKEY\s*\(?\s*-256\s*\)?[^\n]*(?:&FD|&F5|\b253\b|\b245\b)/.test(joined) ||
    /\b(?:MODE\s+12[89]|MODE\s+13[0-5]|VDU\s+22\s*,\s*12[89]|VDU\s+22\s*,\s*13[0-5])\b/.test(joined) ||
    /^M128/i.test(fileName)
  ) {
    return 0xfd; // BBC Master 128 (MOS 3.20)
  }
  return 0; // BBC Model B compatible
}

function extractTitleAuthorFromBasic(source: string, fallbackTitle: string): { title: string; author: string } {
  const lines = source.split(/\r?\n/).slice(0, 8);
  let title = '';
  let author = 'BBC Micro · Acorn BASIC';
  for (const raw of lines) {
    const m = raw.match(/^\s*\d*\s*REM\s*[:\-\*!>=<]*\s*(.+)$/i);
    if (!m) continue;
    const text = m[1].replace(/[\s:\-\*!>=<]+$/g, '').trim();
    if (!text) continue;
    if (!title) {
      title = text.slice(0, 48);
    } else if (/^(?:by|author)\b/i.test(text)) {
      author = text.replace(/^(?:by|author)\s*:?\s*/i, '').trim().slice(0, 36) || author;
      break;
    }
  }
  return { title: title || fallbackTitle, author };
}

function normalizePlainBasicSource(raw: string): string {
  const rawLines = raw.replace(/\r\n?/g, '\n').split('\n');
  const nonEmpty = rawLines.filter((l) => l.trim().length > 0);
  const hasLineNums = nonEmpty.some((l) => /^\s*\d+\s/.test(l));
  if (hasLineNums) {
    return nonEmpty.map((l) => l.trimEnd()).join('\n');
  }
  // Auto-number unnumbered BBC BASIC programs cleanly (10, 20, 30...)
  return nonEmpty.map((l, idx) => `${(idx + 1) * 10} ${l.trim()}`).join('\n');
}

/**
 * Decodes an Acorn DFS floppy disc image (.ssd or .dsd) and extracts all BBC BASIC programs,
 * honouring !BOOT CHAIN/RUN entrypoints when present.
 */
export function decodeBbcDfsDisc(
  input: ArrayBuffer | Uint8Array,
  fileName = 'disc.ssd'
): BbcBasicProgramData {
  const raw = input instanceof Uint8Array ? input : new Uint8Array(input);
  const isDsd = fileName.toLowerCase().endsWith('.dsd');
  const bytes = readDfsSideSectors(raw, isDsd, 0);

  if (bytes.length < 512) {
    throw new Error(`Invalid BBC DFS disc image "${fileName}": file is smaller than 512 bytes.`);
  }

  // Disc title: bytes 0x00..0x07 + bytes 0x100..0x103 (12 chars)
  let discTitle = '';
  for (let i = 0; i < 8; i++) if (bytes[i] >= 0x20 && bytes[i] < 0x7f) discTitle += String.fromCharCode(bytes[i]);
  for (let i = 0; i < 4; i++) if (bytes[0x100 + i] >= 0x20 && bytes[0x100 + i] < 0x7f) discTitle += String.fromCharCode(bytes[0x100 + i]);
  discTitle = discTitle.trim() || fileName.replace(/\.(ssd|dsd)$/i, '');

  const lastEntryByte = bytes[0x105];
  const fileCount = Math.min(31, Math.floor(lastEntryByte / 8));
  const entries: BbcDiscFileEntry[] = [];

  for (let i = 0; i < fileCount; i++) {
    const off = 8 + i * 8;
    const off2 = 0x108 + i * 8;
    let name = '';
    for (let c = 0; c < 7; c++) {
      const ch = bytes[off + c] & 0x7f;
      if (ch >= 0x20 && ch < 0x7f) name += String.fromCharCode(ch);
    }
    name = name.trim();
    if (!name) continue;
    const dirByte = bytes[off + 7];
    const locked = Boolean(dirByte & 0x80);
    const dir = String.fromCharCode(dirByte & 0x7f).trim() || '$';

    const extra = bytes[off2 + 6];
    const loadAddr = bytes[off2] | (bytes[off2 + 1] << 8) | (((extra >> 2) & 3) << 16);
    const execAddr = bytes[off2 + 2] | (bytes[off2 + 3] << 8) | (((extra >> 6) & 3) << 16);
    const length = bytes[off2 + 4] | (bytes[off2 + 5] << 8) | (((extra >> 4) & 3) << 16);
    const startSector = bytes[off2 + 7] | ((extra & 3) << 8);

    const byteStart = startSector * 256;
    const byteEnd = Math.min(bytes.length, byteStart + length);
    const data = byteStart < bytes.length && byteEnd > byteStart
      ? bytes.subarray(byteStart, byteEnd)
      : new Uint8Array(0);
    const isBasic = isTokenisedBbcBasic(data);
    entries.push({
      name,
      dir,
      fullName: dir === '$' ? name : `${dir}.${name}`,
      locked,
      loadAddr,
      execAddr,
      length,
      startSector,
      isBasic,
      data,
    });
  }

  // Inspect !BOOT to find target program (e.g. CHAIN "MENU", *RUN CODE, */CODE)
  let bootTarget = '';
  let bootIsBinaryRun = false;
  const bootEntry = entries.find((e) => e.name.toUpperCase() === '!BOOT');
  if (bootEntry && bootEntry.data.length > 0) {
    const bootText = Array.from(bootEntry.data)
      .map((b) => (b === 0x0d ? '\n' : b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ''))
      .join('');
    const chainMatch = bootText.match(/(?:CHAIN|LOAD)\s*["']?([A-Za-z0-9$.!_-]+)["']?/i);
    const starRunMatch = bootText.match(/\*(?:RUN\s+|\/)?\s*["']?([A-Za-z0-9$.!_-]+)["']?/i);
    if (chainMatch) {
      bootTarget = chainMatch[1].replace(/^\$\./, '').toUpperCase();
    } else if (starRunMatch && !/^(?:BASIC|FX|TV|OPT|KEY|EXEC|TAPE|DISC|DISK|CAT|DIR)$/i.test(starRunMatch[1])) {
      bootTarget = starRunMatch[1].replace(/^\$\./, '').toUpperCase();
      bootIsBinaryRun = true;
    } else {
      const runMatch = bootText.match(/\bRUN\s+["']?([A-Za-z0-9$.!_-]+)["']?/i);
      if (runMatch) bootTarget = runMatch[1].replace(/^\$\./, '').toUpperCase();
    }
  }

  const allBasicFiles: Record<string, string> = {};
  const binaryFiles: Record<string, BbcBinaryFilePayload> = {};
  let binaryBytesTotal = 0;
  const MAX_PACKED_BIN_BYTES = 128 * 1024;

  for (const e of entries) {
    if (e.isBasic) {
      allBasicFiles[e.fullName] = detokeniseBbcBasic(e.data);
    } else if (e.data.length > 0 && binaryBytesTotal + e.data.length <= MAX_PACKED_BIN_BYTES) {
      binaryFiles[e.fullName] = {
        b64: encodeBytesToBase64(e.data),
        loadAddr: e.loadAddr & 0xffff,
        execAddr: e.execAddr & 0xffff,
        length: e.data.length,
        startSector: e.startSector,
      };
      binaryBytesTotal += e.data.length;
    }
  }

  // Pick entry BBC BASIC program or 6502 binary executable
  let chosenEntry: BbcDiscFileEntry | undefined;
  let chosenBinary: BbcDiscFileEntry | undefined;

  if (bootTarget) {
    const matchTarget = (e: BbcDiscFileEntry) =>
      e.name.toUpperCase() === bootTarget || e.fullName.toUpperCase() === bootTarget;
    if (bootIsBinaryRun) {
      chosenBinary = entries.find((e) => !e.isBasic && matchTarget(e));
    }
    if (!chosenBinary) {
      chosenEntry = entries.find((e) => e.isBasic && matchTarget(e));
    }
    if (!chosenEntry && !chosenBinary) {
      chosenBinary = entries.find((e) => !e.isBasic && matchTarget(e));
    }
  }
  if (!chosenEntry && !chosenBinary) {
    chosenEntry = entries
      .filter((e) => e.isBasic)
      .sort((a, b) => b.length - a.length)[0];
  }
  if (!chosenEntry && !chosenBinary) {
    chosenBinary = entries
      .filter((e) => !e.isBasic && e.name.toUpperCase() !== '!BOOT' && e.data.length >= 2 && (e.execAddr & 0xffff) >= 0x0400 && (e.execAddr & 0xffff) < 0x8000)
      .sort((a, b) => b.length - a.length)[0];
  }

  let basicSource = '';
  let entryFile = '';
  let entryBinary: string | undefined;
  let dialect: BbcProgramDialect = 'bbc-basic';

  if (chosenEntry) {
    basicSource = allBasicFiles[chosenEntry.fullName];
    entryFile = chosenEntry.fullName;
    dialect = 'bbc-basic';
  } else if (chosenBinary) {
    entryBinary = chosenBinary.fullName;
    entryFile = chosenBinary.fullName;
    dialect = 'bbc-6502';
    basicSource = [
      `10 REM ${discTitle} (6502 Machine Code: ${chosenBinary.fullName})`,
      '20 MODE 7',
      `30 *RUN ${chosenBinary.fullName}`,
      '40 END',
    ].join('\n');
  } else {
    const listLines = entries
      .slice(0, 14)
      .map((e, i) => `${100 + i * 10} PRINT "${e.fullName.padEnd(10)} &${(e.loadAddr & 0xffff).toString(16).toUpperCase().padStart(4, '0')} ${e.length}B"`)
      .join('\n');
    basicSource = [
      `10 REM ${discTitle}`,
      '20 MODE 7',
      `30 PRINT CHR$(134);"BBC MICRO DFS CATALOG: ${discTitle}"`,
      '40 PRINT "------------------------------------"',
      listLines || '50 PRINT "No files found on disc."',
      '260 PRINT',
      '270 PRINT CHR$(131);"Use *RUN <file> or drop optional"',
      '280 PRINT CHR$(131);"Acorn OS/BASIC ROMs for raw Model B."',
      '290 END',
    ].join('\n');
    entryFile = '!CATALOG';
  }

  const stemTitle = discTitle || fileName.replace(/\.(ssd|dsd)$/i, '').replace(/[-_]+/g, ' ').trim();
  const meta = extractTitleAuthorFromBasic(basicSource, stemTitle);
  const lineCount = basicSource.split('\n').filter((l) => l.trim().length > 0).length;
  const allSources = Object.values(allBasicFiles);
  const needs6502 = Boolean(entryBinary || allSources.some(hasInline6502Code) || hasInline6502Code(basicSource) || Object.keys(binaryFiles).length > 0);
  const osId = detectMasterOsId(allSources.length ? allSources : [basicSource], fileName);
  const entryRawB64 = chosenEntry && chosenEntry.data.length > 0 ? encodeBytesToBase64(chosenEntry.data) : undefined;
  const entryLoadAddr = chosenEntry ? ((chosenEntry.loadAddr & 0xffff) || 0x1900) : undefined;

  return {
    format: isDsd ? 'dsd' : 'ssd',
    dialect,
    title: meta.title,
    author: meta.author,
    discTitle,
    entryFile,
    ...(entryBinary ? { entryBinary } : {}),
    ...(entryRawB64 ? { entryRawB64, entryLoadAddr } : {}),
    ...(osId ? { osId } : {}),
    needs6502,
    basicSource,
    lineCount,
    discFiles: entries.map((e) => ({
      name: e.fullName,
      length: e.length,
      isBasic: e.isBasic,
      loadAddr: e.loadAddr & 0xffff,
      execAddr: e.execAddr & 0xffff,
    })),
    allBasicFiles,
    binaryFiles,
    dfsCatB64: encodeBytesToBase64(bytes.subarray(0, 512)),
  };
}

/**
 * Parses a plain-text BASIC (.bas / .bbc) file or raw tokenised BBC BASIC binary,
 * automatically detecting BBC BASIC II vs Classic/GW-BASIC/QBasic dialects.
 */
export function parseBbcBasicFile(
  input: string | Uint8Array,
  fileName = 'program.bas'
): BbcBasicProgramData {
  const stem = fileName.replace(/\.(bas|bbc)$/i, '').replace(/[-_]+/g, ' ').trim() || 'BBC BASIC Program';
  let basicSource: string;
  let format: 'bas' | 'bbc-tokenised' = 'bas';
  let dialect: BbcProgramDialect = 'bbc-basic';

  if (input instanceof Uint8Array && isTokenisedBbcBasic(input)) {
    basicSource = detokeniseBbcBasic(input);
    format = 'bbc-tokenised';
    dialect = 'bbc-basic';
  } else {
    const rawText = typeof input === 'string' ? input : new TextDecoder('utf-8').decode(input);
    basicSource = normalizePlainBasicSource(rawText);
    dialect = detectBasicDialect(basicSource);
  }

  const meta = extractTitleAuthorFromBasic(basicSource, stem);
  const lineCount = basicSource.split('\n').filter((l) => l.trim().length > 0).length;
  const needs6502 = hasInline6502Code(basicSource);
  const osId = detectMasterOsId([basicSource], fileName);

  return {
    format,
    dialect,
    title: meta.title,
    author: dialect === 'classic-basic' && meta.author === 'BBC Micro · Acorn BASIC' ? 'Classic BASIC (.bas)' : meta.author,
    discTitle: stem,
    entryFile: fileName,
    ...(osId ? { osId } : {}),
    needs6502,
    basicSource,
    lineCount,
    discFiles: [{ name: fileName, length: basicSource.length, isBasic: true }],
    allBasicFiles: { [fileName]: basicSource },
    binaryFiles: {},
  };
}

/**
 * Helper utility (used by tests & exporters) that encodes plain BBC BASIC into authentic
 * Acorn tokenised BASIC bytes and packs it (plus optional !BOOT) into a valid 100 KB .ssd DFS image.
 */
export function encodeTokenisedBbcBasic(source: string): Uint8Array {
  const reverseTokens = new Map<string, number>();
  for (const [byteStr, kw] of Object.entries(BBC_TOKENS)) {
    const code = Number(byteStr);
    if (!reverseTokens.has(kw)) reverseTokens.set(kw, code);
  }
  const sortedKws = Array.from(reverseTokens.keys()).sort((a, b) => b.length - a.length);
  const chunks: number[] = [];

  for (const rawLine of source.split(/\r?\n/)) {
    const m = rawLine.match(/^\s*(\d+)\s*(.*)$/);
    if (!m) continue;
    const lineNum = Math.min(32767, Math.max(0, parseInt(m[1], 10)));
    const body = m[2];
    const bodyBytes: number[] = [];
    let inQuotes = false;
    let inRem = false;

    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (!inRem && ch === '"') {
        inQuotes = !inQuotes;
        bodyBytes.push(0x22);
        continue;
      }
      if (!inQuotes && !inRem) {
        let matched = false;
        const rest = body.slice(i);
        for (const kw of sortedKws) {
          if (rest.startsWith(kw)) {
            const after = rest[kw.length] || '';
            const kwEndsAlpha = /[A-Z]$/.test(kw);
            if (kwEndsAlpha && /[A-Z0-9_]/i.test(after)) continue;
            const tok = reverseTokens.get(kw)!;
            bodyBytes.push(tok);
            i += kw.length - 1;
            if (tok === 0xf4) inRem = true;
            matched = true;
            break;
          }
        }
        if (matched) continue;
      }
      bodyBytes.push(body.charCodeAt(i) & 0x7f);
    }

    const lineLen = 4 + bodyBytes.length;
    chunks.push(0x0d, (lineNum >> 8) & 0xff, lineNum & 0xff, lineLen & 0xff, ...bodyBytes);
  }
  chunks.push(0x0d, 0xff);
  return new Uint8Array(chunks);
}

export function encodeSsdWithBasic(
  discTitle: string,
  files: Array<{ name: string; data: Uint8Array; loadAddr?: number; execAddr?: number }>
): Uint8Array {
  const totalSectors = 400; // Standard 40-track single-sided 100 KB SSD
  const img = new Uint8Array(totalSectors * 256);
  const cleanTitle = discTitle.slice(0, 12).padEnd(12, ' ');
  for (let i = 0; i < 8; i++) img[i] = cleanTitle.charCodeAt(i);
  for (let i = 0; i < 4; i++) img[0x100 + i] = cleanTitle.charCodeAt(8 + i);

  const count = Math.min(31, files.length);
  img[0x105] = count * 8;
  img[0x106] = ((totalSectors >> 8) & 3) | 0x30; // boot option 3 (*EXEC !BOOT)
  img[0x107] = totalSectors & 0xff;

  let nextSector = 2;
  for (let i = 0; i < count; i++) {
    const f = files[i];
    const off = 8 + i * 8;
    const off2 = 0x108 + i * 8;
    const padded = f.name.slice(0, 7).padEnd(7, ' ');
    for (let c = 0; c < 7; c++) img[off + c] = padded.charCodeAt(c);
    img[off + 7] = '$'.charCodeAt(0);

    const load = f.loadAddr ?? 0x1900;
    const exec = f.execAddr ?? 0x8023;
    const len = f.data.length;
    const startSec = nextSector;
    const secNeeded = Math.max(1, Math.ceil(len / 256));

    img[off2] = load & 0xff;
    img[off2 + 1] = (load >> 8) & 0xff;
    img[off2 + 2] = exec & 0xff;
    img[off2 + 3] = (exec >> 8) & 0xff;
    img[off2 + 4] = len & 0xff;
    img[off2 + 5] = (len >> 8) & 0xff;
    img[off2 + 6] =
      ((startSec >> 8) & 3) |
      (((load >> 16) & 3) << 2) |
      (((len >> 16) & 3) << 4) |
      (((exec >> 16) & 3) << 6);
    img[off2 + 7] = startSec & 0xff;

    img.set(f.data, startSec * 256);
    nextSector += secNeeded;
  }
  return img;
}
