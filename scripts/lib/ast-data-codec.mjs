/**
 * Pure ESM Node helper mirroring src/utils/astDataCodec.ts for build scripts (.mjs/.js).
 * Lossless S-Expression AST data serializer & parser.
 */

const BARE_KEY_RE = /^[A-Za-z_][A-Za-z0-9_.$-]*$/;

function serializeValue(val, pretty, depth) {
  if (val === null || val === undefined) return 'nil';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'nil';
  if (typeof val === 'string') return JSON.stringify(val);

  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    const isSimple =
      !pretty ||
      (val.length <= 6 && val.every((item) => item === null || typeof item !== 'object'));
    if (isSimple) {
      return '[' + val.map((v) => serializeValue(v, false, depth + 1)).join(' ') + ']';
    }
    const pad = '  '.repeat(depth + 1);
    const closePad = '  '.repeat(depth);
    return (
      '[\n' +
      val.map((v) => pad + serializeValue(v, pretty, depth + 1)).join('\n') +
      '\n' +
      closePad +
      ']'
    );
  }

  if (typeof val === 'object') {
    const entries = Object.entries(val).filter(([, v]) => v !== undefined);
    if (entries.length === 0) return '()';
    const isSimple =
      !pretty ||
      (entries.length <= 4 && entries.every(([, v]) => v === null || typeof v !== 'object'));
    const formatKey = (k) => (BARE_KEY_RE.test(k) ? `:${k}` : JSON.stringify(k));
    if (isSimple) {
      return (
        '(' +
        entries.map(([k, v]) => `${formatKey(k)} ${serializeValue(v, false, depth + 1)}`).join(' ') +
        ')'
      );
    }
    const pad = '  '.repeat(depth + 1);
    const closePad = '  '.repeat(depth);
    return (
      '(\n' +
      entries
        .map(([k, v]) => `${pad}${formatKey(k)} ${serializeValue(v, pretty, depth + 1)}`)
        .join('\n') +
      '\n' +
      closePad +
      ')'
    );
  }

  return 'nil';
}

export function serializeAstData(data, options = {}) {
  const body = serializeValue(data, Boolean(options.pretty), 0);
  if (options.headerComment) {
    const lines = options.headerComment
      .split('\n')
      .map((l) => `;; ${l}`)
      .join('\n');
    return `${lines}\n${body}\n`;
  }
  return body + '\n';
}

export function parseAstData(input) {
  const len = input.length;
  let i = 0;

  function skipWsAndComments() {
    while (i < len) {
      const c = input.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13 || c === 44) {
        i++;
      } else if (c === 59) {
        while (i < len && input.charCodeAt(i) !== 10) i++;
      } else {
        break;
      }
    }
  }

  function readString() {
    const start = i;
    i++;
    while (i < len) {
      const c = input.charCodeAt(i);
      if (c === 92) {
        i += 2;
      } else if (c === 34) {
        i++;
        return JSON.parse(input.slice(start, i));
      } else {
        i++;
      }
    }
    throw new SyntaxError('Unterminated string literal in AST data');
  }

  function readAtom() {
    const start = i;
    while (i < len) {
      const c = input.charCodeAt(i);
      if (
        c === 32 || c === 9 || c === 10 || c === 13 ||
        c === 40 || c === 41 || c === 91 || c === 93 || c === 59 || c === 34
      ) {
        break;
      }
      i++;
    }
    return input.slice(start, i);
  }

  function parseValue() {
    skipWsAndComments();
    if (i >= len) return null;
    const ch = input.charCodeAt(i);

    if (ch === 40) {
      i++;
      const obj = Object.create(null);
      while (true) {
        skipWsAndComments();
        if (i >= len) throw new SyntaxError('Unterminated object in AST data');
        if (input.charCodeAt(i) === 41) {
          i++;
          return { ...obj };
        }
        let key;
        if (input.charCodeAt(i) === 34) {
          key = readString();
        } else {
          const rawKey = readAtom();
          if (!rawKey) throw new SyntaxError(`Unexpected token at ${i}`);
          key = rawKey.startsWith(':') ? rawKey.slice(1) : rawKey;
        }
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          parseValue();
          continue;
        }
        obj[key] = parseValue();
      }
    }

    if (ch === 91) {
      i++;
      const arr = [];
      while (true) {
        skipWsAndComments();
        if (i >= len) throw new SyntaxError('Unterminated array in AST data');
        if (input.charCodeAt(i) === 93) {
          i++;
          return arr;
        }
        arr.push(parseValue());
      }
    }

    if (ch === 34) return readString();

    const atom = readAtom();
    if (atom === 'true') return true;
    if (atom === 'false') return false;
    if (atom === 'nil' || atom === 'null') return null;
    if (atom.length > 0) {
      const num = Number(atom);
      if (!Number.isNaN(num)) return num;
    }
    return atom.startsWith(':') ? atom.slice(1) : atom;
  }

  return parseValue();
}

export function parseAstOrJson(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) throw new SyntaxError('Empty AST/JSON payload');
  if (trimmed.startsWith('{')) return JSON.parse(trimmed);
  if (trimmed.startsWith('[')) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return parseAstData(trimmed);
    }
  }
  return parseAstData(trimmed);
}
