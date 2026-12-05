/**
 * Zero-dependency O(n) S-Expression AST Data Codec.
 * Lossless, human-readable, and compact alternative to JSON for portal manifests,
 * curriculum trees, lesson banks, and configuration files.
 *
 * Grammar:
 *   Object  := '(' ( (':' ident | string) Value )* ')'
 *   Array   := '[' Value* ']'
 *   String  := '"' json-escaped-chars '"'
 *   Number  := standard finite numeric literal
 *   Boolean := 'true' | 'false'
 *   Null    := 'nil' | 'null'
 *   Comment := ';' ... '\n'
 */

const BARE_KEY_RE = /^[A-Za-z_][A-Za-z0-9_.$-]*$/;

export interface SerializeAstDataOptions {
  pretty?: boolean;
  headerComment?: string;
}

function serializeValue(val: unknown, pretty: boolean, depth: number): string {
  if (val === null || val === undefined) return 'nil';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'nil';
  if (typeof val === 'string') return JSON.stringify(val);

  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    const isSimple =
      !pretty ||
      (val.length <= 6 &&
        val.every((item) => item === null || typeof item !== 'object'));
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
    const entries = Object.entries(val as Record<string, unknown>).filter(
      ([, v]) => v !== undefined
    );
    if (entries.length === 0) return '()';
    const isSimple =
      !pretty ||
      (entries.length <= 4 &&
        entries.every(([, v]) => v === null || typeof v !== 'object'));
    const formatKey = (k: string) => (BARE_KEY_RE.test(k) ? `:${k}` : JSON.stringify(k));
    if (isSimple) {
      return (
        '(' +
        entries
          .map(([k, v]) => `${formatKey(k)} ${serializeValue(v, false, depth + 1)}`)
          .join(' ') +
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

export function serializeAstData(
  data: unknown,
  options: SerializeAstDataOptions = {}
): string {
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

export function parseAstData<T = unknown>(input: string): T {
  const len = input.length;
  let i = 0;

  function skipWsAndComments() {
    while (i < len) {
      const c = input.charCodeAt(i);
      if (c === 32 || c === 9 || c === 10 || c === 13 || c === 44) {
        i++;
      } else if (c === 59) {
        // ';' line comment
        while (i < len && input.charCodeAt(i) !== 10) i++;
      } else {
        break;
      }
    }
  }

  function readString(): string {
    const start = i;
    i++; // opening '"'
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

  function readAtom(): string {
    const start = i;
    while (i < len) {
      const c = input.charCodeAt(i);
      if (
        c === 32 ||
        c === 9 ||
        c === 10 ||
        c === 13 ||
        c === 40 ||
        c === 41 ||
        c === 91 ||
        c === 93 ||
        c === 59 ||
        c === 34
      ) {
        break;
      }
      i++;
    }
    return input.slice(start, i);
  }

  function parseValue(): unknown {
    skipWsAndComments();
    if (i >= len) return null;
    const ch = input.charCodeAt(i);

    // Object: (...)
    if (ch === 40) {
      i++;
      const obj: Record<string, unknown> = Object.create(null);
      while (true) {
        skipWsAndComments();
        if (i >= len) throw new SyntaxError('Unterminated object in AST data');
        if (input.charCodeAt(i) === 41) {
          i++;
          return { ...obj };
        }
        let key: string;
        if (input.charCodeAt(i) === 34) {
          key = readString();
        } else {
          const rawKey = readAtom();
          if (!rawKey) throw new SyntaxError(`Unexpected token at ${i}`);
          key = rawKey.startsWith(':') ? rawKey.slice(1) : rawKey;
        }
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          parseValue(); // safely discard prototype-pollution keys
          continue;
        }
        const val = parseValue();
        obj[key] = val;
      }
    }

    // Array: [...]
    if (ch === 91) {
      i++;
      const arr: unknown[] = [];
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

    // String: "..."
    if (ch === 34) {
      return readString();
    }

    // Atom: true | false | nil | null | number | symbol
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

  return parseValue() as T;
}

/**
 * Parses either AST S-Expression data or legacy JSON transparently.
 * Preserves compatibility with external HTTPS JSON catalogs while using AST natively.
 */
export function parseAstOrJson<T = unknown>(text: string): T {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    throw new SyntaxError('Empty AST/JSON payload');
  }
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed) as T;
  }
  if (trimmed.startsWith('[')) {
    // Disambiguate JSON array (contains ',' or '{' at top level) vs AST array
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return parseAstData<T>(trimmed);
    }
  }
  return parseAstData<T>(trimmed);
}
