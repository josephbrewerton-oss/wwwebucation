// src/services/interactiveMapCompiler.ts
/**
 * Interactive Map & Bring-Your-Own-SVG (BYO-SVG) Zero-JS Cartridge Compiler
 *
 * Compiles either:
 *  1. Structured region data (with optional vector paths or auto-generated map tiles), OR
 *  2. Any user-supplied SVG ("Bring Your Own SVG") merged with optional CSV/JSON metadata
 * into a deterministic, 100% offline, zero-JS `.ast` + `.svg` Duo powered by
 * `(:use-skill "interactive-map")`.
 *
 * Pure TypeScript with zero DOMParser or external dependencies — runs identically
 * in browsers, Web Workers, and Node/tsx headless verification harnesses.
 */

import type { CompiledSkillCartridge } from './skillCartridgeCompilers';
import type { StudioV270Extras } from './studioV270Enhancer';
import { packNonOverlappingBoxes } from '../../../utils/appliedMathPacker';

export interface InteractiveMapLayerMeta {
  label: string;
  legend: string;
}

export interface InteractiveMapRegionInput {
  code: string;
  name: string;
  capital?: string;
  group?: string;
  pop?: string;
  area?: string;
  lang?: string;
  currency?: string;
  bloc?: string;
  fact?: string;
  /** Optional SVG path `d` attribute for pure-data vector atlases */
  path?: string;
  /** Optional explicit centroid X in map coordinate space */
  cx?: number;
  /** Optional explicit centroid Y in map coordinate space */
  cy?: number;
  /** Optional explicit thematic layer colors [layer0, layer1, layer2, layer3] */
  colors?: [string?, string?, string?, string?];
  /** Optional SVG element ID to match when merging into a customSvg */
  svgId?: string;
  /** Optional 0-based detected shape index when bound to a customSvg */
  shapeIndex?: number;
  /** When true on a customSvg shape, keeps the geometry visual-only (non-clickable, excluded from quiz/counts) */
  excluded?: boolean;
}

export interface InteractiveMapCartridgeSpec extends StudioV270Extras {
  kind: 'interactive-map';
  id?: string;
  title: string;
  stage: string;
  subtitle?: string;
  /** Custom label for the secondary field (defaults to "Capital") */
  capitalLabel?: string;
  /** Custom label for metric 1 (defaults to "Population") */
  popLabel?: string;
  /** Custom label for metric 2 (defaults to "Area") */
  areaLabel?: string;
  /** Custom label for metric 3 (defaults to "Language") */
  langLabel?: string;
  /** Custom label for metric 4 (defaults to "Currency") */
  currencyLabel?: string;
  /** Default badge code shown before any region is selected (e.g. "MAP", "EU", "WD") */
  defaultBadge?: string;
  /** Optional raw SVG markup ("Bring Your Own SVG") to convert into an interactive atlas */
  customSvg?: string;
  /** Optional CSV or pipe-delimited table merged over regions / customSvg */
  csvData?: string;
  /** Up to 4 thematic choropleth layers */
  layers?: InteractiveMapLayerMeta[];
  /** Region records (required if customSvg has no detectable regions) */
  regions: InteractiveMapRegionInput[];
  /** Number of quiz questions per round (clamped 1..regions.length) */
  quizCount?: number;
}

export interface DetectedSvgRegion {
  index: number;
  tag: string;
  id: string;
  rawId: string;
  parentGroupId?: string;
  code: string;
  name: string;
  hasSemanticLabel: boolean;
  areaPct: number;
  fill?: string;
  cx: number;
  cy: number;
  bbox: { minX: number; minY: number; maxX: number; maxY: number };
}

export interface ByoSvgInspectionResult {
  viewBox: { x: number; y: number; width: number; height: number };
  regions: DetectedSvgRegion[];
  strippedUnsafeCount: number;
  rejectedReason?: 'empty' | 'oversized';
}

const GROUP_PALETTE = [
  '#38bdf8',
  '#10b981',
  '#a78bfa',
  '#f59e0b',
  '#f472b6',
  '#22d3ee',
  '#34d399',
  '#fb7185',
  '#60a5fa',
  '#c084fc',
];

const POLITICAL_PALETTE = [
  '#2563eb',
  '#0d9488',
  '#7c3aed',
  '#d97706',
  '#059669',
  '#db2777',
  '#0284c7',
  '#4f46e5',
  '#ca8a04',
  '#0891b2',
];

function escXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escAst(str: string): string {
  return String(str ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function slugId(raw: string, prefix = 'map'): string {
  const clean = String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 38);
  if (!clean) return `${prefix}-${Date.now().toString(36)}`;
  if (/^(?:map|atlas|geo)-/.test(clean)) return clean;
  return `${prefix}-${clean}`;
}

function normKey(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/^(?:region|country|area|zone|part|shape)[-_:\s]+/i, '')
    .replace(/[^a-z0-9]+/g, '');
}

function deriveCode(name: string, fallbackIdx: number, used: Set<string>): string {
  const words = String(name || '')
    .replace(/[^a-zA-Z0-9\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  let candidate = '';
  if (words.length >= 2) {
    candidate = (words[0][0] + words[1][0]).toUpperCase();
  } else if (words.length === 1) {
    candidate = words[0].slice(0, 2).toUpperCase();
  }
  if (!candidate || candidate.length < 2) candidate = `R${fallbackIdx + 1}`;
  let unique = candidate;
  let suffix = 2;
  while (used.has(unique)) {
    unique = `${candidate.slice(0, 2)}${suffix++}`;
  }
  used.add(unique);
  return unique;
}

function humanizeId(id: string, fallbackIdx: number): string {
  const cleaned = String(id || '')
    .replace(/^(?:region|country|area|zone|part|path|poly|shape)[-_]+/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  if (!cleaned || /^\d+$/.test(cleaned)) return `Region ${fallbackIdx + 1}`;
  return cleaned.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

// ============================================================================
// 1. RFC-4180 CSV & Pipe-Delimited Region Table Parser
// ============================================================================

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Parses either pipe-delimited lines (`CODE | Name | Capital | Group | Fact | Pop | Area`)
 * or comma-separated CSV (with optional header row) into normalized region records.
 */
export function parseInteractiveMapCsv(rawText: string): InteractiveMapRegionInput[] {
  const lines = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('//'));

  if (lines.length === 0) return [];

  const isPipe = lines.some((l) => l.includes('|'));
  const rows = lines.map((l) =>
    isPipe ? l.split('|').map((c) => c.trim()) : splitCsvLine(l)
  );

  // Detect optional header row
  const headerAliases: Record<string, keyof InteractiveMapRegionInput | 'color0' | 'color1' | 'color2' | 'color3'> = {
    code: 'code',
    id: 'svgId',
    svgid: 'svgId',
    name: 'name',
    title: 'name',
    label: 'name',
    country: 'name',
    region: 'name',
    capital: 'capital',
    role: 'capital',
    key: 'capital',
    subtitle: 'capital',
    group: 'group',
    category: 'group',
    subregion: 'group',
    system: 'group',
    pop: 'pop',
    population: 'pop',
    metric1: 'pop',
    area: 'area',
    size: 'area',
    metric2: 'area',
    lang: 'lang',
    language: 'lang',
    languages: 'lang',
    currency: 'currency',
    bloc: 'bloc',
    status: 'bloc',
    tag: 'bloc',
    fact: 'fact',
    facts: 'fact',
    detail: 'fact',
    description: 'fact',
    notes: 'fact',
    color: 'color0',
    color0: 'color0',
    color1: 'color1',
    color2: 'color2',
    color3: 'color3',
  };

  let colMap: Array<string | null> | null = null;
  let startIdx = 0;
  const firstRowNorm = rows[0].map((c) => c.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const matchedHeaders = firstRowNorm.filter((h) => h in headerAliases).length;
  if (matchedHeaders >= 2) {
    colMap = firstRowNorm.map((h) => headerAliases[h] || null);
    startIdx = 1;
  }

  const usedCodes = new Set<string>();
  const regions: InteractiveMapRegionInput[] = [];

  for (let i = startIdx; i < rows.length; i++) {
    const cells = rows[i];
    if (cells.every((c) => !c)) continue;

    if (colMap) {
      const rec: Record<string, string> = {};
      for (let c = 0; c < cells.length && c < colMap.length; c++) {
        const key = colMap[c];
        if (key && cells[c]) rec[key] = cells[c];
      }
      const name = rec.name || rec.code || `Region ${regions.length + 1}`;
      const code = (rec.code || deriveCode(name, regions.length, usedCodes))
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 8) || `R${regions.length + 1}`;
      usedCodes.add(code);
      const colors: [string?, string?, string?, string?] | undefined =
        rec.color0 || rec.color1 || rec.color2 || rec.color3
          ? [rec.color0, rec.color1, rec.color2, rec.color3]
          : undefined;
      regions.push({
        code,
        svgId: rec.svgId,
        name,
        capital: rec.capital,
        group: rec.group,
        pop: rec.pop,
        area: rec.area,
        lang: rec.lang,
        currency: rec.currency,
        bloc: rec.bloc,
        fact: rec.fact,
        colors,
      });
    } else {
      // Positional format:
      // If 2 columns: Name | Fact (or Capital)
      // If 3+ columns: Check if col[0] looks like a short code (<=4 chars, uppercase/alnum)
      let code = '';
      let name = '';
      let capital = '';
      let group = '';
      let fact = '';
      let pop = '';
      let area = '';

      if (cells.length >= 3 && /^[A-Za-z0-9_-]{1,4}$/.test(cells[0]) && cells[1].length >= 2) {
        code = cells[0].toUpperCase();
        name = cells[1];
        capital = cells[2] || '';
        group = cells[3] || '';
        fact = cells[4] || '';
        pop = cells[5] || '';
        area = cells[6] || '';
      } else {
        name = cells[0] || `Region ${regions.length + 1}`;
        code = deriveCode(name, regions.length, usedCodes);
        capital = cells[1] || '';
        group = cells[2] || '';
        fact = cells[3] || '';
        pop = cells[4] || '';
        area = cells[5] || '';
      }
      usedCodes.add(code);
      regions.push({
        code,
        name,
        capital: capital || undefined,
        group: group || undefined,
        fact: fact || undefined,
        pop: pop || undefined,
        area: area || undefined,
      });
    }
  }

  return regions;
}

// ============================================================================
// 2. Pure-TS SVG Sanitizer, Path/Shape Geometry Centroid Extractor & BYO-SVG Engine
// ============================================================================

function parseAttributes(attrStr: string): Map<string, string> {
  const attrs = new Map<string, string>();
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrStr)) !== null) {
    attrs.set(m[1], m[2] !== undefined ? m[2] : (m[3] || ''));
  }
  return attrs;
}

function serializeAttributes(attrs: Map<string, string>): string {
  const parts: string[] = [];
  attrs.forEach((val, key) => {
    parts.push(`${key}="${escXml(val)}"`);
  });
  return parts.join(' ');
}

/**
 * Computes an accurate bounding box & centroid for any SVG path `d` string
 * (handles M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, A/a, Z/z).
 */
export function computePathBBox(d: string): { minX: number; minY: number; maxX: number; maxY: number; cx: number; cy: number } | null {
  if (!d) return null;
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  let cmd = '';
  let i = 0;

  const pushPt = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  const nextNum = (): number => {
    if (i >= tokens.length) return NaN;
    const v = parseFloat(tokens[i++]);
    return Number.isFinite(v) ? v : NaN;
  };

  const isCmd = (tok: string) => /^[a-zA-Z]$/.test(tok);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i++];
    } else if (!cmd) {
      i++;
      continue;
    }

    const lower = cmd.toLowerCase();
    const rel = cmd === lower;

    if (lower === 'z') {
      curX = startX;
      curY = startY;
      cmd = '';
      continue;
    }

    if (lower === 'm' || lower === 'l' || lower === 't') {
      const nx = nextNum();
      const ny = nextNum();
      if (Number.isNaN(nx) || Number.isNaN(ny)) break;
      curX = rel ? curX + nx : nx;
      curY = rel ? curY + ny : ny;
      if (lower === 'm') {
        startX = curX;
        startY = curY;
        cmd = rel ? 'l' : 'L';
      }
      pushPt(curX, curY);
    } else if (lower === 'h') {
      const nx = nextNum();
      if (Number.isNaN(nx)) break;
      curX = rel ? curX + nx : nx;
      pushPt(curX, curY);
    } else if (lower === 'v') {
      const ny = nextNum();
      if (Number.isNaN(ny)) break;
      curY = rel ? curY + ny : ny;
      pushPt(curX, curY);
    } else if (lower === 'c') {
      const x1 = nextNum(), y1 = nextNum();
      const x2 = nextNum(), y2 = nextNum();
      const x = nextNum(), y = nextNum();
      if (Number.isNaN(x) || Number.isNaN(y)) break;
      pushPt(rel ? curX + x1 : x1, rel ? curY + y1 : y1);
      pushPt(rel ? curX + x2 : x2, rel ? curY + y2 : y2);
      curX = rel ? curX + x : x;
      curY = rel ? curY + y : y;
      pushPt(curX, curY);
    } else if (lower === 's' || lower === 'q') {
      const x1 = nextNum(), y1 = nextNum();
      const x = nextNum(), y = nextNum();
      if (Number.isNaN(x) || Number.isNaN(y)) break;
      pushPt(rel ? curX + x1 : x1, rel ? curY + y1 : y1);
      curX = rel ? curX + x : x;
      curY = rel ? curY + y : y;
      pushPt(curX, curY);
    } else if (lower === 'a') {
      const _rx = nextNum(), _ry = nextNum(), _rot = nextNum(), _la = nextNum(), _sw = nextNum();
      const x = nextNum(), y = nextNum();
      if (Number.isNaN(x) || Number.isNaN(y)) break;
      void _rx; void _ry; void _rot; void _la; void _sw;
      curX = rel ? curX + x : x;
      curY = rel ? curY + y : y;
      pushPt(curX, curY);
    } else {
      break;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
  };
}

function computeShapeBBox(
  tag: string,
  attrs: Map<string, string>
): { minX: number; minY: number; maxX: number; maxY: number; cx: number; cy: number } | null {
  const t = tag.toLowerCase();
  if (t === 'path') {
    return computePathBBox(attrs.get('d') || '');
  }
  if (t === 'polygon' || t === 'polyline') {
    const nums = (attrs.get('points') || '').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g);
    if (!nums || nums.length < 4) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i + 1 < nums.length; i += 2) {
      const x = parseFloat(nums[i]);
      const y = parseFloat(nums[i + 1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    if (!Number.isFinite(minX)) return null;
    return { minX, minY, maxX, maxY, cx: (minX + maxX) * 0.5, cy: (minY + maxY) * 0.5 };
  }
  if (t === 'rect') {
    const x = parseFloat(attrs.get('x') || '0') || 0;
    const y = parseFloat(attrs.get('y') || '0') || 0;
    const w = parseFloat(attrs.get('width') || '0') || 0;
    const h = parseFloat(attrs.get('height') || '0') || 0;
    if (w <= 0 || h <= 0) return null;
    return { minX: x, minY: y, maxX: x + w, maxY: y + h, cx: x + w * 0.5, cy: y + h * 0.5 };
  }
  if (t === 'circle') {
    const cx = parseFloat(attrs.get('cx') || '0') || 0;
    const cy = parseFloat(attrs.get('cy') || '0') || 0;
    const r = parseFloat(attrs.get('r') || '0') || 0;
    if (r <= 0) return null;
    return { minX: cx - r, minY: cy - r, maxX: cx + r, maxY: cy + r, cx, cy };
  }
  if (t === 'ellipse') {
    const cx = parseFloat(attrs.get('cx') || '0') || 0;
    const cy = parseFloat(attrs.get('cy') || '0') || 0;
    const rx = parseFloat(attrs.get('rx') || '0') || 0;
    const ry = parseFloat(attrs.get('ry') || '0') || 0;
    if (rx <= 0 || ry <= 0) return null;
    return { minX: cx - rx, minY: cy - ry, maxX: cx + rx, maxY: cy + ry, cx, cy };
  }
  return null;
}

export const MAX_BYO_SVG_BYTES = 260_000;

const SAFE_LOCAL_FRAGMENT_RE = /^#[A-Za-z_][A-Za-z0-9_.:-]{0,63}$/;

function decodeObfuscatedUriValue(raw: string): string {
  let out = String(raw || '');
  // Decode HTML numeric hex/decimal entities and common named entities (iteratively for nested encoding)
  for (let pass = 0; pass < 3; pass++) {
    const prev = out;
    out = out
      .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
        const cp = parseInt(hex, 16);
        return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      })
      .replace(/&#([0-9]+);?/g, (_, dec) => {
        const cp = parseInt(dec, 10);
        return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
      })
      .replace(/&colon;?/gi, ':')
      .replace(/&tab;?/gi, '\t')
      .replace(/&newline;?/gi, '\n')
      .replace(/&amp;?/gi, '&');
    // Unescape CSS backslash escapes (e.g. \6a avascript:)
    out = out.replace(/\\([0-9a-f]{1,6})\s?/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    });
    // Iteratively percent-decode nested %25xx / %xx sequences
    try {
      const pctDecoded = decodeURIComponent(out);
      out = pctDecoded;
    } catch {
      out = out.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }
    if (out === prev) break;
  }
  // Strip ASCII control characters and whitespace that browsers ignore inside URL schemes
  return out.replace(/[\u0000-\u0020\u007f]+/g, '').trim();
}

function isSafeLocalFragmentAttr(rawVal: string): boolean {
  const trimmed = String(rawVal || '').trim();
  if (!trimmed || !SAFE_LOCAL_FRAGMENT_RE.test(trimmed)) return false;
  // Ensure decoded form also stays strictly a clean local fragment (blocks nested encoding tricks)
  const decoded = decodeObfuscatedUriValue(trimmed);
  return decoded === trimmed && SAFE_LOCAL_FRAGMENT_RE.test(decoded);
}

function sanitizeSvgMarkup(rawSvg: string): {
  innerMarkup: string;
  viewBox: { x: number; y: number; width: number; height: number };
  strippedUnsafeCount: number;
  rejectedReason?: 'empty' | 'oversized';
} {
  let stripped = 0;
  const rawStr = typeof rawSvg === 'string' ? rawSvg : '';
  if (rawStr.length > MAX_BYO_SVG_BYTES) {
    return {
      innerMarkup: '',
      viewBox: { x: 0, y: 0, width: 800, height: 500 },
      strippedUnsafeCount: 1,
      rejectedReason: 'oversized',
    };
  }
  let s = rawStr.trim();
  if (!s) {
    return {
      innerMarkup: '',
      viewBox: { x: 0, y: 0, width: 800, height: 500 },
      strippedUnsafeCount: 0,
      rejectedReason: 'empty',
    };
  }

  // Strip XML prolog / processing instructions, DOCTYPE, CDATA wrappers, and comments
  s = s.replace(/<\?[\s\S]*?\?>/gi, '');
  s = s.replace(/<!DOCTYPE[\s\S]*?>/gi, '');
  s = s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gi, (_, inner) => {
    stripped++;
    return escXml(inner);
  });
  let prevComments: string;
  do {
    prevComments = s;
    s = s.replace(/<!--[\s\S]*?-->/g, '');
  } while (s !== prevComments);

  // Remove complete dangerous paired or self-closing elements (script, style, foreignObject, SMIL, etc.)
  // in a fixed-point loop, then neutralize any remaining malformed/unclosed dangerous tag starters.
  const DANGEROUS_TAGS =
    'script|foreignObject|iframe|object|embed|audio|video|image|style|meta|link|base|animate|set|animateTransform|animateMotion|handler|listener';
  const dangerousPairedBlock = new RegExp(
    `<\\s*(${DANGEROUS_TAGS})\\b[^>]*>[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>`,
    'gi'
  );
  const dangerousSelfClosing = new RegExp(
    `<\\s*(?:${DANGEROUS_TAGS})\\b[^>]*\\/\\s*>`,
    'gi'
  );
  const dangerousStarter = new RegExp(`<\\s*\\/?\\s*(?:${DANGEROUS_TAGS})\\b`, 'gi');
  let prevDangerous: string;
  do {
    prevDangerous = s;
    s = s.replace(dangerousPairedBlock, () => {
      stripped++;
      return '';
    });
    s = s.replace(dangerousSelfClosing, () => {
      stripped++;
      return '';
    });
  } while (s !== prevDangerous);
  do {
    prevDangerous = s;
    s = s.replace(dangerousStarter, (m) => {
      stripped++;
      return m.replace(/</g, '&lt;');
    });
  } while (s !== prevDangerous);
  // Final defensive pass: ensure no dangerous tag starter remains even for malformed inputs.
  s = s.replace(dangerousStarter, (m) => {
    stripped++;
    return m.replace(/</g, '&lt;');
  });

  // Parse outer <svg ...> attributes for viewBox / width / height
  let vb = { x: 0, y: 0, width: 800, height: 500 };
  const svgOpenMatch = /<svg\b([^>]*)>/i.exec(s);
  if (svgOpenMatch) {
    const rootAttrs = parseAttributes(svgOpenMatch[1]);
    const vbStr = rootAttrs.get('viewBox') || rootAttrs.get('viewbox') || '';
    const vbNums = vbStr.match(/[-+]?(?:\d*\.\d+|\d+\.?)/g);
    if (vbNums && vbNums.length >= 4) {
      const vx = parseFloat(vbNums[0]);
      const vy = parseFloat(vbNums[1]);
      const vw = parseFloat(vbNums[2]);
      const vh = parseFloat(vbNums[3]);
      if (Number.isFinite(vw) && vw > 0 && Number.isFinite(vh) && vh > 0) {
        vb = { x: vx || 0, y: vy || 0, width: vw, height: vh };
      }
    } else {
      const w = parseFloat(rootAttrs.get('width') || '');
      const h = parseFloat(rootAttrs.get('height') || '');
      if (Number.isFinite(w) && w > 0 && Number.isFinite(h) && h > 0) {
        vb = { x: 0, y: 0, width: w, height: h };
      }
    }
    // Extract inner contents of outer <svg>...</svg>
    const openEnd = svgOpenMatch.index + svgOpenMatch[0].length;
    const closeIdx = s.lastIndexOf('</svg>');
    s = closeIdx > openEnd ? s.slice(openEnd, closeIdx) : s.slice(openEnd);
  }

  // Strip inline event handlers (on*) repeatedly until fixed point
  let prev: string;
  do {
    prev = s;
    s = s.replace(/\s+on[a-z0-9_-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, () => {
      stripped++;
      return '';
    });
  } while (s !== prev);

  // Fail-closed allowlist for href / xlink:href (double-quoted, single-quoted, or unquoted):
  // ONLY safe local fragment references (#id) are permitted; all schemes and encoded vectors are stripped.
  const hrefAttrRe = /\s+(?:[a-z0-9_-]+:)?href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  do {
    prev = s;
    s = s.replace(hrefAttrRe, (full, dq?: string, sq?: string, uq?: string) => {
      const val = dq ?? sq ?? uq ?? '';
      if (isSafeLocalFragmentAttr(val)) {
        return full;
      }
      stripped++;
      return '';
    });
  } while (s !== prev);

  // Neutralize unsafe CSS url(...) (allowlist local #id only; handles nested parens in unquoted payloads)
  // and CSS script vectors inside attributes.
  s = s.replace(
    /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*(?:\([^)]*\)[^)]*)*))\s*\)/gi,
    (full, dq?: string, sq?: string, uq?: string) => {
      const inner = dq ?? sq ?? uq ?? '';
      const decoded = decodeObfuscatedUriValue(inner);
      if (SAFE_LOCAL_FRAGMENT_RE.test(decoded) && isSafeLocalFragmentAttr(inner)) {
        return full;
      }
      stripped++;
      return 'none';
    }
  );
  s = s.replace(/(?:expression\s*\(|@import\b|-moz-binding\s*:|behavior\s*:)/gi, () => {
    stripped++;
    return 'blocked-css:';
  });
  // Final defense-in-depth scrub for any remaining raw script/HTML-data URI schemes inside attribute values
  s = s.replace(/(?:javascript|vbscript)\s*:|data\s*:\s*text\/html/gi, () => {
    stripped++;
    return 'blocked-uri:';
  });

  return { innerMarkup: s.trim(), viewBox: vb, strippedUnsafeCount: stripped };
}

export interface FramedCustomSvgResult {
  clipDefSvg: string;
  framedGroupSvg: string;
  viewBox: { x: number; y: number; width: number; height: number };
  strippedUnsafeCount: number;
  hasContent: boolean;
  rejectedReason?: 'empty' | 'oversized';
}

/**
 * Sanitizes any user-supplied SVG (stripping scripts, foreignObject, event handlers,
 * external URIs) and returns an aspect-preserving clipped <g> ready to embed inside
 * hotspot-diagram, drag-bucket, or drag-order cartridge stages with pointer-events="none".
 */
export function sanitizeAndFrameCustomSvg(
  rawSvg: string,
  box: { x: number; y: number; width: number; height: number; pad?: number; clipId?: string; rx?: number }
): FramedCustomSvgResult {
  const { innerMarkup, viewBox, strippedUnsafeCount, rejectedReason } = sanitizeSvgMarkup(rawSvg);
  const pad = box.pad ?? 10;
  const clipId = (box.clipId || 'custom-svg-clip').replace(/[^a-zA-Z0-9_-]/g, '');
  const rx = box.rx ?? 10;

  if (!innerMarkup) {
    return {
      clipDefSvg: '',
      framedGroupSvg: '',
      viewBox,
      strippedUnsafeCount,
      hasContent: false,
      ...(rejectedReason ? { rejectedReason } : {}),
    };
  }

  const availW = Math.max(1, box.width - pad * 2);
  const availH = Math.max(1, box.height - pad * 2);
  const scale = Math.min(availW / Math.max(1, viewBox.width), availH / Math.max(1, viewBox.height));
  const cx = viewBox.x + viewBox.width * 0.5;
  const cy = viewBox.y + viewBox.height * 0.5;
  const boxCx = box.x + box.width * 0.5;
  const boxCy = box.y + box.height * 0.5;
  const tx = boxCx - cx * scale;
  const ty = boxCy - cy * scale;

  const clipDefSvg = `<clipPath id="${clipId}"><rect x="${box.x}" y="${box.y}" width="${box.width}" height="${box.height}" rx="${rx}"/></clipPath>`;
  const framedGroupSvg =
    `  <g id="${clipId}-backdrop" clip-path="url(#${clipId})" pointer-events="none">\n` +
    `    <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale.toFixed(4)})">\n` +
    `${innerMarkup}\n` +
    `    </g>\n` +
    `  </g>`;

  return {
    clipDefSvg,
    framedGroupSvg,
    viewBox,
    strippedUnsafeCount,
    hasContent: true,
  };
}

function isDecorativeBackgroundShape(
  tag: string,
  attrs: Map<string, string>,
  bbox: { minX: number; minY: number; maxX: number; maxY: number },
  vb: { x: number; y: number; width: number; height: number }
): boolean {
  const pe = (attrs.get('pointer-events') || '').toLowerCase();
  if (pe === 'none') return true;
  const cls = (attrs.get('class') || '').toLowerCase();
  if (/\b(?:bg|background|ocean|sea|water|grid|frame|border|decor)\b/.test(cls)) return true;
  const id = (attrs.get('id') || '').toLowerCase();
  if (/^(?:bg|background|ocean|sea|water|grid|frame|border|canvas)/.test(id)) return true;
  if (tag.toLowerCase() === 'rect') {
    const bw = bbox.maxX - bbox.minX;
    const bh = bbox.maxY - bbox.minY;
    if (bw >= vb.width * 0.9 && bh >= vb.height * 0.9 && !attrs.get('data-name') && !attrs.get('data-code')) {
      return true;
    }
  }
  return false;
}

function isGenericSvgId(id: string): boolean {
  const s = String(id || '').trim();
  if (!s) return true;
  return /^(?:path|poly|polygon|rect|circle|ellipse|shape|region|g|layer|group|obj|object|element|svg|use|line)[-_:]?\d+$/i.test(s) || /^\d+$/.test(s);
}

function extractFillColor(attrs: Map<string, string>): string | undefined {
  let raw = (attrs.get('fill') || '').trim();
  if (!raw) {
    const style = attrs.get('style') || '';
    const m = /(?:^|;)\s*fill\s*:\s*([^;]+)/i.exec(style);
    if (m) raw = m[1].trim();
  }
  if (!raw) return undefined;
  const lower = raw.toLowerCase();
  if (lower === 'none' || lower === 'transparent' || lower === 'inherit' || lower.startsWith('url(')) {
    return undefined;
  }
  if (/^#[0-9a-f]{3,8}$/i.test(raw) || /^(?:rgb|hsl)a?\([^)]+\)$/i.test(raw) || /^[a-z]{3,20}$/i.test(raw)) {
    return raw;
  }
  return undefined;
}

interface ScannedSvgShape {
  tag: string;
  attrs: Map<string, string>;
  inner: string;
  bbox: { minX: number; minY: number; maxX: number; maxY: number; cx: number; cy: number };
  parentGroupId: string;
  parentLabel: string;
}

interface GroupCtx {
  id: string;
  label: string;
}

function scanSvgShapesWithGroups(
  withoutDefs: string,
  viewBox: { x: number; y: number; width: number; height: number }
): ScannedSvgShape[] {
  const shapes: ScannedSvgShape[] = [];
  const groupStack: GroupCtx[] = [];
  const tokenRe =
    /<(path|polygon|rect|circle|ellipse)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)|<g\b([^>]*?)(\/?)>|<\/g\s*>|<title\b[^>]*>([\s\S]*?)<\/title>/gi;

  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(withoutDefs)) !== null) {
    if (m[1]) {
      const tag = m[1].toLowerCase();
      const attrs = parseAttributes(m[2] || '');
      const inner = m[3] || '';
      const bbox = computeShapeBBox(tag, attrs);
      if (!bbox || isDecorativeBackgroundShape(tag, attrs, bbox, viewBox)) continue;

      let parentGroupId = '';
      let parentLabel = '';
      for (let i = groupStack.length - 1; i >= 0; i--) {
        const g = groupStack[i];
        if (!parentLabel && g.label) parentLabel = g.label;
        if (!parentGroupId && g.id && !isGenericSvgId(g.id)) parentGroupId = g.id;
        if (parentGroupId && parentLabel) break;
      }

      shapes.push({ tag, attrs, inner, bbox, parentGroupId, parentLabel });
    } else if (m[4] !== undefined) {
      const isSelfClosing = m[5] === '/';
      if (!isSelfClosing) {
        const gAttrs = parseAttributes(m[4]);
        const gId = (gAttrs.get('id') || '').trim();
        const gLabel = (
          gAttrs.get('data-name') ||
          gAttrs.get('inkscape:label') ||
          gAttrs.get('aria-label') ||
          gAttrs.get('title') ||
          ''
        ).trim();
        groupStack.push({ id: gId, label: gLabel });
      }
    } else if (m[6] !== undefined) {
      const t = m[6].trim();
      if (t && groupStack.length > 0 && !groupStack[groupStack.length - 1].label) {
        groupStack[groupStack.length - 1].label = t;
      }
    } else {
      if (groupStack.length > 0) groupStack.pop();
    }
  }

  return shapes;
}

function resolveShapeIdentity(
  s: ScannedSvgShape,
  index: number,
  usedCodes: Set<string>
): {
  rawId: string;
  resolvedId: string;
  elCode: string;
  elName: string;
  name: string;
  code: string;
  hasSemanticLabel: boolean;
} {
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(s.inner);
  const rawId = (s.attrs.get('id') || '').trim();
  const elCode = (s.attrs.get('data-code') || '').trim();
  const explicitShapeName = (
    s.attrs.get('data-name') ||
    s.attrs.get('inkscape:label') ||
    s.attrs.get('aria-label') ||
    s.attrs.get('title') ||
    (titleMatch ? titleMatch[1].trim() : '')
  ).trim();

  const effectiveId = !isGenericSvgId(rawId) ? rawId : (s.parentGroupId || rawId);
  const elName = explicitShapeName || (isGenericSvgId(rawId) ? s.parentLabel : '');
  const hasSemanticLabel = Boolean(elName || (effectiveId && !isGenericSvgId(effectiveId)));

  const name = elName || humanizeId(effectiveId, index);
  const shortIdCandidate =
    effectiveId.length >= 2 && effectiveId.length <= 4 && /^[A-Za-z0-9]+$/.test(effectiveId)
      ? effectiveId.toUpperCase()
      : '';
  const rawCode = (elCode || shortIdCandidate).toUpperCase();
  const code = rawCode && !usedCodes.has(rawCode) ? rawCode : deriveCode(name, index, usedCodes);
  usedCodes.add(code);

  const resolvedId = rawId || `region-${code.toLowerCase()}`;
  return { rawId, resolvedId, elCode, elName, name, code, hasSemanticLabel };
}

/**
 * Inspects a user-supplied SVG and detects interactive candidate regions + bounding boxes/centroids.
 * Reusable by both Phase 1 BYO-SVG compiler and Phase 2 visual Studio preview.
 */
export function inspectByoSvgRegions(rawSvg: string): ByoSvgInspectionResult {
  const { innerMarkup, viewBox, strippedUnsafeCount, rejectedReason } = sanitizeSvgMarkup(rawSvg);
  const regions: DetectedSvgRegion[] = [];
  if (!innerMarkup) {
    return { viewBox, regions, strippedUnsafeCount, ...(rejectedReason ? { rejectedReason } : {}) };
  }
  const usedCodes = new Set<string>();

  // Strip <defs>...</defs> temporarily during region scanning so clipPaths/gradients aren't counted
  const scanSource = innerMarkup.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi, '');
  const shapes = scanSvgShapesWithGroups(scanSource, viewBox);
  const vbArea = Math.max(1, viewBox.width * viewBox.height);

  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    const ident = resolveShapeIdentity(s, i, usedCodes);
    const bw = Math.max(0, s.bbox.maxX - s.bbox.minX);
    const bh = Math.max(0, s.bbox.maxY - s.bbox.minY);
    const areaPct = Math.round(((bw * bh) / vbArea) * 10000) / 100;

    regions.push({
      index: i,
      tag: s.tag,
      id: ident.resolvedId,
      rawId: ident.rawId,
      parentGroupId: s.parentGroupId || undefined,
      code: ident.code,
      name: ident.name,
      hasSemanticLabel: ident.hasSemanticLabel,
      areaPct,
      fill: extractFillColor(s.attrs),
      cx: Math.round(s.bbox.cx * 10) / 10,
      cy: Math.round(s.bbox.cy * 10) / 10,
      bbox: { minX: s.bbox.minX, minY: s.bbox.minY, maxX: s.bbox.maxX, maxY: s.bbox.maxY },
    });
  }

  return { viewBox, regions, strippedUnsafeCount };
}

/**
 * Builds an editable region list directly from a user-supplied SVG's detected shapes.
 * When `preserveMatching` is true (e.g. re-scanning an already-edited SVG), existing
 * user renames and `excluded` toggles are preserved by `shapeIndex`, `svgId`, or `code`.
 */
export function buildRegionsFromByoSvg(
  rawSvg: string,
  existingRegions: InteractiveMapRegionInput[] = [],
  options: { preserveMatching?: boolean } = {}
): { inspection: ByoSvgInspectionResult; regions: InteractiveMapRegionInput[] } {
  const inspection = inspectByoSvgRegions(rawSvg);
  const preserve = Boolean(options.preserveMatching && existingRegions.length > 0);

  const byShapeIdx = new Map<number, InteractiveMapRegionInput>();
  const bySvgId = new Map<string, InteractiveMapRegionInput>();
  const byCode = new Map<string, InteractiveMapRegionInput>();
  if (preserve) {
    for (const r of existingRegions) {
      if (typeof r.shapeIndex === 'number') byShapeIdx.set(r.shapeIndex, r);
      if (r.svgId) bySvgId.set(r.svgId.toLowerCase(), r);
      if (r.code) byCode.set(r.code.toLowerCase(), r);
    }
  }

  const regions: InteractiveMapRegionInput[] = inspection.regions.map((det) => {
    const prev = preserve
      ? (det.rawId ? bySvgId.get(det.rawId.toLowerCase()) : undefined) ||
        bySvgId.get(det.id.toLowerCase()) ||
        byShapeIdx.get(det.index) ||
        byCode.get(det.code.toLowerCase())
      : undefined;

    return {
      code: prev?.code || det.code,
      svgId: det.rawId || det.id,
      shapeIndex: det.index,
      name: prev?.name || det.name,
      capital: prev?.capital || '',
      group: prev?.group || 'General',
      pop: prev?.pop || '',
      area: prev?.area || '',
      lang: prev?.lang || '',
      currency: prev?.currency || '',
      bloc: prev?.bloc || '',
      fact: prev?.fact || '',
      cx: prev?.cx ?? det.cx,
      cy: prev?.cy ?? det.cy,
      colors: prev?.colors,
      excluded: prev?.excluded,
    };
  });

  return { inspection, regions };
}

/**
 * Merges CSV / pipe-delimited rename rows into an existing list of BYO-SVG detected points,
 * matching by `svgId`, `code`, or normalized `name` while preserving `shapeIndex` and `excluded`.
 */
export function mergeCsvIntoSvgRegions(
  existingRegions: InteractiveMapRegionInput[],
  csvRows: InteractiveMapRegionInput[]
): { regions: InteractiveMapRegionInput[]; matchedCount: number; unmatchedCount: number } {
  if (existingRegions.length === 0) {
    return { regions: csvRows, matchedCount: 0, unmatchedCount: csvRows.length };
  }

  const next = existingRegions.map((r) => ({ ...r }));
  const bySvgId = new Map<string, number>();
  const byCode = new Map<string, number>();
  const byNormName = new Map<string, number>();

  next.forEach((r, idx) => {
    if (r.svgId) bySvgId.set(r.svgId.toLowerCase(), idx);
    if (r.code) byCode.set(r.code.toLowerCase(), idx);
    if (r.name) byNormName.set(normKey(r.name), idx);
  });

  let matchedCount = 0;
  let unmatchedCount = 0;

  for (const row of csvRows) {
    const targetIdx =
      (row.svgId ? bySvgId.get(row.svgId.toLowerCase()) : undefined) ??
      (row.code ? bySvgId.get(row.code.toLowerCase()) : undefined) ??
      (row.code ? byCode.get(row.code.toLowerCase()) : undefined) ??
      (row.name ? byNormName.get(normKey(row.name)) : undefined);

    if (targetIdx === undefined) {
      unmatchedCount++;
      continue;
    }

    const cur = next[targetIdx];
    next[targetIdx] = {
      ...cur,
      code: row.code || cur.code,
      name: row.name || cur.name,
      capital: row.capital !== undefined && row.capital !== '' ? row.capital : cur.capital,
      group: row.group !== undefined && row.group !== '' ? row.group : cur.group,
      pop: row.pop !== undefined && row.pop !== '' ? row.pop : cur.pop,
      area: row.area !== undefined && row.area !== '' ? row.area : cur.area,
      lang: row.lang !== undefined && row.lang !== '' ? row.lang : cur.lang,
      currency: row.currency !== undefined && row.currency !== '' ? row.currency : cur.currency,
      bloc: row.bloc !== undefined && row.bloc !== '' ? row.bloc : cur.bloc,
      fact: row.fact !== undefined && row.fact !== '' ? row.fact : cur.fact,
      colors: row.colors || cur.colors,
    };
    matchedCount++;
  }

  return { regions: next, matchedCount, unmatchedCount };
}

function assignLayerColors(regions: InteractiveMapRegionInput[]): Array<[string, string, string, string]> {
  const groupIndexMap = new Map<string, number>();
  const blocIndexMap = new Map<string, number>();
  const currencyIndexMap = new Map<string, number>();

  return regions.map((r, i) => {
    const grp = (r.group || 'General').trim();
    if (!groupIndexMap.has(grp)) groupIndexMap.set(grp, groupIndexMap.size);
    const gIdx = groupIndexMap.get(grp)!;

    const bloc = (r.bloc || grp).trim();
    if (!blocIndexMap.has(bloc)) blocIndexMap.set(bloc, blocIndexMap.size);
    const bIdx = blocIndexMap.get(bloc)!;

    const cur = (r.currency || r.lang || grp).trim();
    if (!currencyIndexMap.has(cur)) currencyIndexMap.set(cur, currencyIndexMap.size);
    const cIdx = currencyIndexMap.get(cur)!;

    const c0 = r.colors?.[0] || POLITICAL_PALETTE[i % POLITICAL_PALETTE.length];
    const c1 = r.colors?.[1] || GROUP_PALETTE[gIdx % GROUP_PALETTE.length];
    const c2 = r.colors?.[2] || GROUP_PALETTE[(bIdx + 2) % GROUP_PALETTE.length];
    const c3 = r.colors?.[3] || GROUP_PALETTE[(cIdx + 4) % GROUP_PALETTE.length];
    return [c0, c1, c2, c3];
  });
}

function buildInjectedByoSvgContent(
  rawSvg: string,
  metadataRegions: InteractiveMapRegionInput[]
): {
  viewportInnerSvg: string;
  viewBox: { x: number; y: number; width: number; height: number };
  resolvedRegions: InteractiveMapRegionInput[];
} {
  const { innerMarkup, viewBox } = sanitizeSvgMarkup(rawSvg);

  // Build fast lookup tables for merging user metadata onto detected SVG shapes
  const byShapeIndex = new Map<number, InteractiveMapRegionInput>();
  const byExactId = new Map<string, InteractiveMapRegionInput>();
  const byCode = new Map<string, InteractiveMapRegionInput>();
  const byNormName = new Map<string, InteractiveMapRegionInput>();
  let hasSvgBoundMeta = false;
  for (const r of metadataRegions) {
    if (typeof r.shapeIndex === 'number') {
      byShapeIndex.set(r.shapeIndex, r);
      hasSvgBoundMeta = true;
    }
    if (r.svgId) {
      byExactId.set(r.svgId.toLowerCase(), r);
      hasSvgBoundMeta = true;
    }
    if (r.code) byCode.set(r.code.toLowerCase(), r);
    if (r.name) byNormName.set(normKey(r.name), r);
  }

  // Protect <defs>...</defs> blocks from shape matching by replacing with temporary placeholders
  const defsBlocks: string[] = [];
  const withoutDefs = innerMarkup.replace(/<defs\b[^>]*>[\s\S]*?<\/defs>/gi, (block) => {
    const idx = defsBlocks.length;
    defsBlocks.push(block);
    return `__AST_DEFS_BLOCK_${idx}__`;
  });

  // First pass: collect candidate shapes (with parent <g> context) and resolve final region list
  const scannedShapes = scanSvgShapesWithGroups(withoutDefs, viewBox);
  type ShapeDecision =
    | { excluded: true }
    | { excluded: false; meta: InteractiveMapRegionInput; cx: number; cy: number; resolvedIdx: number };
  const shapeDecisions: ShapeDecision[] = [];
  const allResolved: InteractiveMapRegionInput[] = [];
  const usedCodes = new Set<string>();
  const usedMetaSet = new Set<InteractiveMapRegionInput>();

  for (let shapeCursor = 0; shapeCursor < scannedShapes.length; shapeCursor++) {
    const s = scannedShapes[shapeCursor];
    const ident = resolveShapeIdentity(s, shapeCursor, new Set<string>());
    const elId = ident.rawId;
    const elCode = ident.elCode;
    const elName = ident.elName;

    let meta =
      byShapeIndex.get(shapeCursor) ||
      (elId && byExactId.get(elId.toLowerCase())) ||
      (s.parentGroupId && byExactId.get(s.parentGroupId.toLowerCase())) ||
      (elCode && byCode.get(elCode.toLowerCase())) ||
      (elId && byCode.get(elId.toLowerCase())) ||
      (s.parentGroupId && byCode.get(s.parentGroupId.toLowerCase())) ||
      (elName && byNormName.get(normKey(elName))) ||
      (elId && byNormName.get(normKey(elId))) ||
      undefined;

    // Positional fallback only when metadata rows are not already explicitly SVG-bound
    if (!meta && !hasSvgBoundMeta && metadataRegions[shapeCursor] && !usedMetaSet.has(metadataRegions[shapeCursor])) {
      meta = metadataRegions[shapeCursor];
    }
    if (meta) usedMetaSet.add(meta);

    // Excluded shapes remain visible as static vector geometry without becoming interactive targets
    if (meta?.excluded) {
      shapeDecisions.push({ excluded: true });
      continue;
    }

    const finalName = (meta?.name || ident.name).trim();
    const candidateCode = (meta?.code || ident.code).toUpperCase();
    const finalCode = candidateCode && !usedCodes.has(candidateCode) ? candidateCode : deriveCode(finalName, shapeCursor, usedCodes);
    usedCodes.add(finalCode);

    const resolved: InteractiveMapRegionInput = {
      code: finalCode,
      svgId: elId || meta?.svgId || `region-${finalCode.toLowerCase()}`,
      shapeIndex: shapeCursor,
      name: finalName,
      capital: meta?.capital || s.attrs.get('data-capital') || finalName,
      group: meta?.group || s.attrs.get('data-group') || 'General',
      pop: meta?.pop || s.attrs.get('data-pop') || '—',
      area: meta?.area || s.attrs.get('data-area') || '—',
      lang: meta?.lang || s.attrs.get('data-lang') || '—',
      currency: meta?.currency || s.attrs.get('data-currency') || '—',
      bloc: meta?.bloc || s.attrs.get('data-bloc') || (meta?.group || 'Interactive Region'),
      fact: meta?.fact || s.attrs.get('data-fact') || `Explore ${finalName} (${meta?.group || 'Interactive Region'}).`,
      cx: meta?.cx ?? Math.round(s.bbox.cx * 10) / 10,
      cy: meta?.cy ?? Math.round(s.bbox.cy * 10) / 10,
      colors: meta?.colors,
    };

    const resolvedIdx = allResolved.length;
    allResolved.push(resolved);
    shapeDecisions.push({ excluded: false, meta: resolved, cx: resolved.cx!, cy: resolved.cy!, resolvedIdx });
  }

  const layerColors = assignLayerColors(allResolved);

  // Second pass: rewrite matched shapes in place with standard .map-region & data-* attributes
  const shapeRe = /<(path|polygon|rect|circle|ellipse)\b([^>]*?)(\/>|>([\s\S]*?)<\/\1>)/gi;
  let emitIdx = 0;
  let rewritten = withoutDefs.replace(shapeRe, (full, tagRaw: string, attrStr: string, closing: string) => {
    const tag = tagRaw.toLowerCase();
    const attrs = parseAttributes(attrStr);
    const bbox = computeShapeBBox(tag, attrs);
    if (!bbox || isDecorativeBackgroundShape(tag, attrs, bbox, viewBox)) return full;

    const decision = shapeDecisions[emitIdx++];
    if (!decision) return full;

    if (decision.excluded) {
      const cleanedClasses = (attrs.get('class') || '')
        .split(/\s+/)
        .filter((c) => c && c !== 'map-region');
      if (cleanedClasses.length > 0) attrs.set('class', cleanedClasses.join(' '));
      else attrs.delete('class');
      attrs.set('pointer-events', 'none');
      attrs.delete('role');
      attrs.delete('tabindex');
      if (!attrs.has('fill')) attrs.set('fill', '#1e293b');
      if (!attrs.has('opacity')) attrs.set('opacity', '0.55');
      return `<${tagRaw} ${serializeAttributes(attrs)}${closing}`;
    }

    const cols = layerColors[decision.resolvedIdx];
    if (!cols) return full;

    const r = decision.meta;
    const existingClass = (attrs.get('class') || '').trim();
    const classes = existingClass.split(/\s+/).filter(Boolean);
    if (!classes.includes('map-region')) classes.push('map-region');

    attrs.set('id', r.svgId || `region-${r.code.toLowerCase()}`);
    attrs.set('class', classes.join(' '));
    attrs.set('data-code', r.code);
    attrs.set('data-name', r.name);
    attrs.set('data-capital', r.capital || r.name);
    attrs.set('data-group', r.group || 'General');
    attrs.set('data-pop', r.pop || '—');
    attrs.set('data-area', r.area || '—');
    attrs.set('data-lang', r.lang || '—');
    attrs.set('data-currency', r.currency || '—');
    attrs.set('data-bloc', r.bloc || r.group || 'Interactive Region');
    attrs.set('data-fact', r.fact || `Explore ${r.name}.`);
    attrs.set('data-cx', String(decision.cx));
    attrs.set('data-cy', String(decision.cy));
    attrs.set('data-color-0', cols[0]);
    attrs.set('data-color-1', cols[1]);
    attrs.set('data-color-2', cols[2]);
    attrs.set('data-color-3', cols[3]);
    attrs.set('fill', cols[0]);
    if (!attrs.has('stroke')) attrs.set('stroke', '#0f172a');
    if (!attrs.has('stroke-width')) {
      const strokeW = Math.max(0.6, Math.min(3.0, Math.max(viewBox.width, viewBox.height) / 550));
      attrs.set('stroke-width', strokeW.toFixed(2));
    }
    attrs.set('stroke-linejoin', 'round');
    const prevStyle = (attrs.get('style') || '').replace(/;?\s*cursor\s*:[^;]+/gi, '').trim();
    attrs.set('style', prevStyle ? `${prevStyle};cursor:pointer` : 'cursor:pointer');
    attrs.set('role', 'button');
    attrs.set('tabindex', '0');
    attrs.set('aria-label', r.name);

    return `<${tagRaw} ${serializeAttributes(attrs)}${closing}`;
  });

  // Restore <defs> blocks
  rewritten = rewritten.replace(/__AST_DEFS_BLOCK_(\d+)__/g, (_, idxStr) => defsBlocks[Number(idxStr)] || '');

  return {
    viewportInnerSvg: rewritten,
    viewBox,
    resolvedRegions: allResolved,
  };
}

// ============================================================================
// 3. Synthetic Tile-Atlas SVG Builder (When No customSvg or Paths Are Provided)
// ============================================================================

function buildSyntheticAtlasSvg(regions: InteractiveMapRegionInput[]): {
  viewportInnerSvg: string;
  viewBox: { x: number; y: number; width: number; height: number };
  resolvedRegions: InteractiveMapRegionInput[];
} {
  const usedCodes = new Set<string>();
  const normalized: InteractiveMapRegionInput[] = regions.map((r, i) => {
    const name = String(r.name || `Region ${i + 1}`).trim();
    const rawCode = String(r.code || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const code = rawCode && !usedCodes.has(rawCode) ? rawCode : deriveCode(name, i, usedCodes);
    usedCodes.add(code);
    return {
      ...r,
      code,
      svgId: r.svgId || `region-${code.toLowerCase()}`,
      name,
      capital: r.capital || name,
      group: r.group || 'General',
      pop: r.pop || '—',
      area: r.area || '—',
      lang: r.lang || '—',
      currency: r.currency || '—',
      bloc: r.bloc || r.group || 'Atlas Region',
      fact: r.fact || `Explore ${name} in this interactive atlas.`,
    };
  });

  const layerColors = assignLayerColors(normalized);
  const hasAllPaths = normalized.length > 0 && normalized.every((r) => Boolean(r.path && r.path.trim()));

  if (hasAllPaths) {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const pathElements: string[] = [];

    normalized.forEach((r, i) => {
      const bbox = computePathBBox(r.path!) || { minX: 0, minY: 0, maxX: 100, maxY: 100, cx: 50, cy: 50 };
      const cx = r.cx !== undefined ? r.cx : Math.round(bbox.cx * 10) / 10;
      const cy = r.cy !== undefined ? r.cy : Math.round(bbox.cy * 10) / 10;
      r.cx = cx;
      r.cy = cy;
      if (bbox.minX < minX) minX = bbox.minX;
      if (bbox.minY < minY) minY = bbox.minY;
      if (bbox.maxX > maxX) maxX = bbox.maxX;
      if (bbox.maxY > maxY) maxY = bbox.maxY;
      const cols = layerColors[i];

      pathElements.push(
        `    <path id="${escXml(r.svgId!)}" class="map-region" d="${escXml(r.path!)}" ` +
          `data-code="${escXml(r.code)}" data-name="${escXml(r.name)}" data-capital="${escXml(r.capital!)}" ` +
          `data-group="${escXml(r.group!)}" data-pop="${escXml(r.pop!)}" data-area="${escXml(r.area!)}" ` +
          `data-lang="${escXml(r.lang!)}" data-currency="${escXml(r.currency!)}" data-bloc="${escXml(r.bloc!)}" ` +
          `data-fact="${escXml(r.fact!)}" data-cx="${cx}" data-cy="${cy}" ` +
          `data-color-0="${cols[0]}" data-color-1="${cols[1]}" data-color-2="${cols[2]}" data-color-3="${cols[3]}" ` +
          `fill="${cols[0]}" stroke="#0f172a" stroke-width="1.4" stroke-linejoin="round" ` +
          `role="button" tabindex="0" aria-label="${escXml(r.name)}" style="cursor:pointer"/>`
      );
    });

    const padX = Math.max(20, (maxX - minX) * 0.06);
    const padY = Math.max(20, (maxY - minY) * 0.08);
    const vb = {
      x: Math.round((minX - padX) * 10) / 10,
      y: Math.round((minY - padY) * 10) / 10,
      width: Math.max(100, Math.round((maxX - minX + padX * 2) * 10) / 10),
      height: Math.max(80, Math.round((maxY - minY + padY * 2) * 10) / 10),
    };

    // Pack region code labels cleanly with zero overlap inside the computed map viewBox
    const packedCodes = packNonOverlappingBoxes(
      normalized.map((r) => ({
        anchorX: r.cx ?? vb.x + vb.width * 0.5,
        anchorY: r.cy ?? vb.y + vb.height * 0.5,
        w: Math.max(18, r.code.length * 7.5 + 6),
        h: 13,
      })),
      { minX: vb.x + 4, minY: vb.y + 4, maxX: vb.x + vb.width - 4, maxY: vb.y + vb.height - 4 },
      2
    );

    const labelElements = normalized.map((r, i) => {
      const box = packedCodes[i];
      return `    <text x="${box.cx}" y="${(box.cy + 3.5).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#ffffff" stroke="#0f172a" stroke-width="2.5" paint-order="stroke" pointer-events="none">${escXml(r.code)}</text>`;
    });

    return { viewportInnerSvg: [...pathElements, ...labelElements].join('\n'), viewBox: vb, resolvedRegions: normalized };
  }

  // Stylized cartographic tile grid (when pure text/CSV list is provided without paths)
  const n = normalized.length;
  const colsCount = n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5;
  const rowsCount = Math.ceil(n / colsCount);
  const tileW = 136;
  const tileH = 88;
  const gap = 14;
  const totalW = colsCount * tileW + (colsCount - 1) * gap + 48;
  const totalH = rowsCount * tileH + (rowsCount - 1) * gap + 48;

  const elements: string[] = [];
  normalized.forEach((r, i) => {
    const col = i % colsCount;
    const row = Math.floor(i / colsCount);
    const x = 24 + col * (tileW + gap);
    const y = 24 + row * (tileH + gap);
    const cx = Math.round((x + tileW * 0.5) * 10) / 10;
    const cy = Math.round((y + tileH * 0.5) * 10) / 10;
    r.cx = cx;
    r.cy = cy;
    const cols = layerColors[i];

    elements.push(
      `    <rect id="${escXml(r.svgId!)}" class="map-region" x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" ` +
        `data-code="${escXml(r.code)}" data-name="${escXml(r.name)}" data-capital="${escXml(r.capital!)}" ` +
        `data-group="${escXml(r.group!)}" data-pop="${escXml(r.pop!)}" data-area="${escXml(r.area!)}" ` +
        `data-lang="${escXml(r.lang!)}" data-currency="${escXml(r.currency!)}" data-bloc="${escXml(r.bloc!)}" ` +
        `data-fact="${escXml(r.fact!)}" data-cx="${cx}" data-cy="${cy}" ` +
        `data-color-0="${cols[0]}" data-color-1="${cols[1]}" data-color-2="${cols[2]}" data-color-3="${cols[3]}" ` +
        `fill="${cols[0]}" stroke="#0f172a" stroke-width="1.6" role="button" tabindex="0" aria-label="${escXml(r.name)}" style="cursor:pointer"/>`
    );
    const shortName = r.name.length > 16 ? `${r.name.slice(0, 15)}…` : r.name;
    const shortSub = (r.capital && r.capital !== r.name ? r.capital : r.group || '').slice(0, 18);
    elements.push(
      `    <text x="${cx}" y="${cy - 12}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" font-weight="900" fill="rgba(255,255,255,0.85)" pointer-events="none">${escXml(r.code)}</text>`
    );
    elements.push(
      `    <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12.5" font-weight="800" fill="#ffffff" pointer-events="none">${escXml(shortName)}</text>`
    );
    if (shortSub) {
      elements.push(
        `    <text x="${cx}" y="${cy + 23}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9.5" font-weight="600" fill="#e2e8f0" pointer-events="none">${escXml(shortSub)}</text>`
      );
    }
  });

  return {
    viewportInnerSvg: elements.join('\n'),
    viewBox: { x: 0, y: 0, width: totalW, height: totalH },
    resolvedRegions: normalized,
  };
}

// ============================================================================
// 4. Main Zero-JS `interactive-map` Cartridge Compiler
// ============================================================================

export function compileInteractiveMapCartridge(
  spec: InteractiveMapCartridgeSpec
): CompiledSkillCartridge {
  const title = (spec.title || 'Interactive Atlas').trim().slice(0, 72);
  const stage = (spec.stage || 'GEOGRAPHY & ATLAS').trim().toUpperCase().slice(0, 32);
  const id = spec.id ? slugId(spec.id, 'map') : slugId(title, 'map');

  // Merge optional CSV metadata with explicit regions array
  const csvRegions = spec.csvData ? parseInteractiveMapCsv(spec.csvData) : [];
  const inputRegions =
    spec.regions && spec.regions.length > 0
      ? spec.regions
      : csvRegions;

  const hasCustomSvg = Boolean(spec.customSvg && spec.customSvg.trim().includes('<'));
  const customSvgMeta =
    csvRegions.length > 0 && spec.regions && spec.regions.length > 0
      ? mergeCsvIntoSvgRegions(spec.regions, csvRegions).regions
      : csvRegions.length > 0
        ? csvRegions
        : inputRegions;
  const mapBuild = hasCustomSvg
    ? buildInjectedByoSvgContent(spec.customSvg!, customSvgMeta)
    : buildSyntheticAtlasSvg(
        inputRegions.length > 0
          ? inputRegions
          : [
              { code: 'R1', name: 'North Region', capital: 'North Hub', group: 'North', fact: 'Add your own regions or drop an SVG to customise this atlas.' },
              { code: 'R2', name: 'South Region', capital: 'South Hub', group: 'South', fact: 'Every region supports hover tooltips, focus zoom, and Quiz Mode.' },
            ]
      );

  const regions = mapBuild.resolvedRegions;
  const regionCount = Math.max(1, regions.length);
  const quizCount = Math.max(1, Math.min(regionCount, Math.round(spec.quizCount || Math.min(10, regionCount))));

  // Compute viewport fit transform into the 492x372 left map stage (x:16..508, y:54..426)
  const boxX = 16;
  const boxY = 54;
  const boxW = 492;
  const boxH = 372;
  const pad = 16;
  const vb = mapBuild.viewBox;
  const baseScale = Math.min((boxW - pad * 2) / Math.max(1, vb.width), (boxH - pad * 2) / Math.max(1, vb.height));
  const mapCx = vb.x + vb.width * 0.5;
  const mapCy = vb.y + vb.height * 0.5;
  const boxCx = boxX + boxW * 0.5;
  const boxCy = boxY + boxH * 0.5;
  const baseTx = boxCx - mapCx * baseScale;
  const baseTy = boxCy - mapCy * baseScale;

  const defaultBadge = (spec.defaultBadge || 'MAP').toUpperCase().slice(0, 4);
  const defaultGroup = `${regionCount} Interactive Regions`;
  const defaultFact =
    spec.subtitle ||
    `Click or tap any of the ${regionCount} regions to inspect details, switch thematic layers, or launch Quiz Mode.`;
  const wrappedDefault = wrapLines(defaultFact, 34, 3);

  const capitalLabel = (spec.capitalLabel || 'Capital / Key').slice(0, 18);
  const popLabel = (spec.popLabel || 'Population').slice(0, 16);
  const areaLabel = (spec.areaLabel || 'Area').slice(0, 16);
  const langLabel = (spec.langLabel || 'Languages').slice(0, 16);
  const currencyLabel = (spec.currencyLabel || 'Currency').slice(0, 16);

  const layers: InteractiveMapLayerMeta[] =
    spec.layers && spec.layers.length >= 2
      ? spec.layers.slice(0, 4)
      : [
          { label: 'Political', legend: 'Overview · Tap any region to inspect & zoom' },
          { label: 'Groups', legend: 'Grouped by Region / Category' },
          { label: 'Status', legend: 'Grouped by Classification / Bloc' },
          { label: 'Profile', legend: 'Grouped by Secondary Attribute' },
        ];

  while (layers.length < 4) {
    layers.push({ label: `Layer ${layers.length + 1}`, legend: 'Thematic choropleth view' });
  }

  const legendCondExpr =
    `(cond (= mapMode 1) 'Green: Correct · Blue: Hint Group · Gold: Target' ` +
    `(= (round mapLayer) 1) '${escAst(layers[1].legend).replace(/'/g, '')}' ` +
    `(= (round mapLayer) 2) '${escAst(layers[2].legend).replace(/'/g, '')}' ` +
    `(= (round mapLayer) 3) '${escAst(layers[3].legend).replace(/'/g, '')}' ` +
    `true '${escAst(layers[0].legend).replace(/'/g, '')}')`;

  const astText = `;; Cartridge: ${escAst(title)} (${id})
;; Stage: ${escAst(stage)} | Mode: App | Skills: interactive-map${hasCustomSvg ? ' | Source: Bring-Your-Own-SVG' : ''}
(:scene :id "${id}"
  :type "App"
  :title "${escAst(title)}"
  :stage "${escAst(stage)}"
  :duration 10.0

  (:use-skill "interactive-map"
    :quiz-count ${quizCount}
    :default-title "${escAst(title)}"
    :default-group "${escAst(defaultGroup)}"
    :default-fact "${escAst(defaultFact)}")

  (:vars (
    (:var :name "mapTotalCount"       :val ${regionCount})
    (:var :name "mapSelectedCode"     :val "${escAst(defaultBadge)}")
    (:var :name "mapSelectedCapital"  :val "Select a region")
    (:var :name "mapSelectedPop"      :val "—")
    (:var :name "mapSelectedArea"     :val "—")
    (:var :name "mapSelectedLang"     :val "—")
    (:var :name "mapSelectedCurrency" :val "—")
    (:var :name "mapSelectedBloc"     :val "Tap any region on the map")
    (:var :name "mapFactLine1"        :val "${escAst(wrappedDefault[0] || 'Click or tap any region')}")
    (:var :name "mapFactLine2"        :val "${escAst(wrappedDefault[1] || 'to inspect its key facts')}")
    (:var :name "mapFactLine3"        :val "${escAst(wrappedDefault[2] || 'or try Quiz Mode.')}")
    (:var :name "mapSpeakSummary"     :val "${escAst(`Welcome to ${title}. ${defaultFact}`)}")
  ))

  (:subtitles (
    (:start 0.00 :end 0.50 :en "${escAst(defaultFact)}")
    (:start 0.50 :end 1.00 :en "Switch thematic layers along the bottom bar, zoom with + and -, or enter Quiz Mode to test your knowledge!")
  ))

  (:bindings (
    (:target "#panel-explore"        :attr "display"     :expr "(if (= mapMode 0) 'inline' 'none')")
    (:target "#panel-quiz"           :attr "display"     :expr "(if (= mapMode 1) 'inline' 'none')")
    (:target "#btn-mode-explore-bg"  :attr "fill"        :expr "(if (= mapMode 0) '#0284c7' '#1e293b')")
    (:target "#btn-mode-explore-bg"  :attr "stroke"      :expr "(if (= mapMode 0) '#38bdf8' '#334155')")
    (:target "#btn-mode-quiz-bg"     :attr "fill"        :expr "(if (= mapMode 1) '#7c3aed' '#1e293b')")
    (:target "#btn-mode-quiz-bg"     :attr "stroke"      :expr "(if (= mapMode 1) '#a78bfa' '#334155')")

    (:target "#header-progress-text" :attr "textContent" :expr "(if (= mapMode 1) (str 'Quiz Score: ' (round mapQuizScore) ' / ' (round mapQuizTotal) ' · Streak: ' (round mapQuizStreak)) (str 'Explored: ' (round mapVisitedCount) ' / ' (round mapTotalCount)))")

    (:target "#layer-bg-0" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 0)) '#0284c7' '#111d33')")
    (:target "#layer-bg-1" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 1)) '#0284c7' '#111d33')")
    (:target "#layer-bg-2" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 2)) '#0284c7' '#111d33')")
    (:target "#layer-bg-3" :attr "fill"   :expr "(if (and (= mapMode 0) (= (round mapLayer) 3)) '#0284c7' '#111d33')")
    (:target "#layer-bg-0" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 0)) '#38bdf8' '#334155')")
    (:target "#layer-bg-1" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 1)) '#38bdf8' '#334155')")
    (:target "#layer-bg-2" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 2)) '#38bdf8' '#334155')")
    (:target "#layer-bg-3" :attr "stroke" :expr "(if (and (= mapMode 0) (= (round mapLayer) 3)) '#38bdf8' '#334155')")

    (:target "#map-zoom-label"    :attr "textContent" :expr "(str (fixed mapZoom 1) '×')")
    (:target "#map-hover-readout" :attr "textContent" :expr "(if (= mapMode 1) 'Quiz Mode · Tap a region to answer' (if (!= mapHoverName '') (str 'Hovering: ' mapHoverName) 'Hover or tap any region'))")
    (:target "#map-legend-text"   :attr "textContent" :expr "${legendCondExpr}")

    (:target "#dossier-code"     :attr "textContent" :expr "(if (!= mapSelectedCode '') mapSelectedCode '${escAst(defaultBadge)}')")
    (:target "#dossier-name"     :attr "textContent" :expr "(str mapSelectedName)")
    (:target "#dossier-group"    :attr "textContent" :expr "(str mapSelectedGroup)")
    (:target "#dossier-capital"  :attr "textContent" :expr "(str mapSelectedCapital)")
    (:target "#dossier-pop"      :attr "textContent" :expr "(str mapSelectedPop)")
    (:target "#dossier-area"     :attr "textContent" :expr "(str mapSelectedArea)")
    (:target "#dossier-lang"     :attr "textContent" :expr "(str mapSelectedLang)")
    (:target "#dossier-currency" :attr "textContent" :expr "(str mapSelectedCurrency)")
    (:target "#dossier-bloc"     :attr "textContent" :expr "(str mapSelectedBloc)")
    (:target "#dossier-fact-1"   :attr "textContent" :expr "(str mapFactLine1)")
    (:target "#dossier-fact-2"   :attr "textContent" :expr "(str mapFactLine2)")
    (:target "#dossier-fact-3"   :attr "textContent" :expr "(str mapFactLine3)")

    (:target "#quiz-progress-sub" :attr "textContent" :expr "(if (= mapQuizDone 1) 'Round Finished!' (str 'Question ' (round mapQuizIndex) ' of ' (round mapQuizTotal)))")
    (:target "#quiz-style-label"  :attr "textContent" :expr "(if (= mapQuizStyle 1) 'Style: Find by ${escAst(capitalLabel).replace(/'/g, '')} (Tap to Switch)' 'Style: Find Region (Tap to Switch)')")
    (:target "#quiz-prompt"       :attr "textContent" :expr "(str mapQuizPrompt)")
    (:target "#quiz-subprompt"    :attr "textContent" :expr "(str mapQuizSubPrompt)")
    (:target "#quiz-score-val"    :attr "textContent" :expr "(str (round mapQuizScore) ' / ' (round mapQuizTotal))")
    (:target "#quiz-streak-val"   :attr "textContent" :expr "(str (round mapQuizStreak))")
    (:target "#quiz-feedback-1"   :attr "textContent" :expr "(str mapFeedbackLine1)")
    (:target "#quiz-feedback-2"   :attr "textContent" :expr "(str mapFeedbackLine2)")
  ))
)
`;

  const layerBtns = layers
    .map((layer, idx) => {
      const bx = 16 + idx * 82;
      const lbl = layer.label.slice(0, 11);
      return `  <g id="btn-layer-${idx}" class="map-layer-btn" data-layer="${idx}" role="button" tabindex="0" style="cursor:pointer">
    <rect id="layer-bg-${idx}" x="${bx}" y="438" width="76" height="28" rx="6" fill="${idx === 0 ? '#0284c7' : '#111d33'}" stroke="${idx === 0 ? '#38bdf8' : '#334155'}" stroke-width="1.2"/>
    <text x="${bx + 38}" y="456" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="800" fill="#f8fafc" pointer-events="none">${escXml(lbl)}</text>
  </g>`;
    })
    .join('\n');

  const svgText = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480">
  <defs>
    <linearGradient id="atlas-bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#081224"/>
      <stop offset="100%" stop-color="#0f1d38"/>
    </linearGradient>
    <linearGradient id="ocean-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0b2240"/>
      <stop offset="100%" stop-color="#07162b"/>
    </linearGradient>
    <clipPath id="map-clip">
      <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="10"/>
    </clipPath>
  </defs>

  <rect width="800" height="480" fill="url(#atlas-bg)"/>

  <!-- Top Header -->
  <rect x="0" y="0" width="800" height="46" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text x="18" y="21" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#f8fafc">${escXml(title.slice(0, 46))}</text>
  <text id="header-progress-text" x="18" y="37" font-family="ui-monospace,monospace" font-size="10" font-weight="700" fill="#38bdf8">Explored: 0 / ${regionCount}</text>

  <g id="btn-mode-explore" role="button" tabindex="0" style="cursor:pointer">
    <rect id="btn-mode-explore-bg" x="592" y="9" width="96" height="28" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.2"/>
    <text x="640" y="27" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">Explore</text>
  </g>
  <g id="btn-mode-quiz" role="button" tabindex="0" style="cursor:pointer">
    <rect id="btn-mode-quiz-bg" x="694" y="9" width="92" height="28" rx="7" fill="#1e293b" stroke="#334155" stroke-width="1.2"/>
    <text x="740" y="27" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">Quiz Mode</text>
  </g>

  <!-- Interactive Map Viewport Box -->
  <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="10" fill="url(#ocean-grad)" stroke="#1e3a5f" stroke-width="1.5"/>
  <g opacity="0.16" stroke="#38bdf8" stroke-width="0.6" stroke-dasharray="4 4" pointer-events="none">
    <line x1="16" y1="147" x2="508" y2="147"/>
    <line x1="16" y1="240" x2="508" y2="240"/>
    <line x1="16" y1="333" x2="508" y2="333"/>
    <line x1="180" y1="54" x2="180" y2="426"/>
    <line x1="344" y1="54" x2="344" y2="426"/>
  </g>

  <g clip-path="url(#map-clip)">
    <g id="map-viewport"
      data-base-tx="${baseTx.toFixed(2)}"
      data-base-ty="${baseTy.toFixed(2)}"
      data-base-scale="${baseScale.toFixed(4)}"
      data-box-cx="${boxCx.toFixed(1)}"
      data-box-cy="${boxCy.toFixed(1)}"
      data-map-cx="${mapCx.toFixed(2)}"
      data-map-cy="${mapCy.toFixed(2)}"
      transform="translate(${baseTx.toFixed(2)}, ${baseTy.toFixed(2)}) scale(${baseScale.toFixed(4)})">
${mapBuild.viewportInnerSvg}
    </g>
  </g>

  <!-- Hover Pill & Zoom Controls -->
  <rect x="24" y="62" width="218" height="24" rx="6" fill="rgba(8,18,36,0.85)" stroke="#1e3a5f" stroke-width="1"/>
  <text id="map-hover-readout" x="34" y="78" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e0f2fe">Hover or tap any region</text>

  <g id="btn-map-zoom-in" role="button" tabindex="0" style="cursor:pointer">
    <rect x="404" y="62" width="26" height="24" rx="5" fill="#0f1d38" stroke="#334155" stroke-width="1.1"/>
    <text x="417" y="78" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#f8fafc" pointer-events="none">+</text>
  </g>
  <rect x="433" y="62" width="38" height="24" rx="5" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
  <text id="map-zoom-label" x="452" y="78" text-anchor="middle" font-family="ui-monospace,monospace" font-size="10" font-weight="800" fill="#38bdf8">1.0×</text>
  <g id="btn-map-zoom-out" role="button" tabindex="0" style="cursor:pointer">
    <rect x="474" y="62" width="26" height="24" rx="5" fill="#0f1d38" stroke="#334155" stroke-width="1.1"/>
    <text x="487" y="78" text-anchor="middle" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#f8fafc" pointer-events="none">−</text>
  </g>
  <g id="btn-map-zoom-rst" role="button" tabindex="0" style="cursor:pointer">
    <rect x="444" y="394" width="56" height="24" rx="5" fill="rgba(15,29,56,0.9)" stroke="#334155" stroke-width="1.1"/>
    <text x="472" y="410" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#cbd5e1" pointer-events="none">Reset</text>
  </g>

  <!-- Right Inspector Card -->
  <rect x="520" y="54" width="264" height="372" rx="12" fill="#0b1526" stroke="#1e293b" stroke-width="1.5"/>

  <!-- Explore Dossier Panel -->
  <g id="panel-explore" display="inline">
    <rect x="534" y="68" width="46" height="28" rx="6" fill="#0284c7"/>
    <text id="dossier-code" x="557" y="86" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11.5" font-weight="900" fill="#ffffff">${escXml(defaultBadge)}</text>
    <text id="dossier-name" x="588" y="81" font-family="system-ui,sans-serif" font-size="13.5" font-weight="800" fill="#f8fafc">${escXml(title.slice(0, 22))}</text>
    <text id="dossier-group" x="588" y="96" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#38bdf8">${escXml(defaultGroup)}</text>

    <rect x="534" y="108" width="236" height="44" rx="8" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="544" y="123" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">${escXml(capitalLabel.toUpperCase())}</text>
    <text id="dossier-capital" x="544" y="142" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#fde047">Select a region</text>

    <rect x="534" y="158" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="542" y="172" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${escXml(popLabel.toUpperCase())}</text>
    <text id="dossier-pop" x="542" y="190" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="#f8fafc">—</text>

    <rect x="655" y="158" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="663" y="172" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${escXml(areaLabel.toUpperCase())}</text>
    <text id="dossier-area" x="663" y="190" font-family="ui-monospace,monospace" font-size="11" font-weight="800" fill="#f8fafc">—</text>

    <rect x="534" y="206" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="542" y="220" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${escXml(langLabel.toUpperCase())}</text>
    <text id="dossier-lang" x="542" y="238" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0">—</text>

    <rect x="655" y="206" width="115" height="42" rx="7" fill="#111d33" stroke="#1e293b" stroke-width="1"/>
    <text x="663" y="220" font-family="system-ui,sans-serif" font-size="8.5" font-weight="700" fill="#94a3b8">${escXml(currencyLabel.toUpperCase())}</text>
    <text id="dossier-currency" x="663" y="238" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#e2e8f0">—</text>

    <rect x="534" y="254" width="236" height="24" rx="6" fill="#0f2942" stroke="#1e3a5f" stroke-width="1"/>
    <text id="dossier-bloc" x="652" y="270" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" font-weight="700" fill="#7dd3fc">Tap any region on the map</text>

    <rect x="534" y="284" width="236" height="82" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="544" y="300" font-family="system-ui,sans-serif" font-size="8.5" font-weight="800" fill="#38bdf8">KEY FACTS</text>
    <text id="dossier-fact-1" x="544" y="317" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${escXml(wrappedDefault[0] || '')}</text>
    <text id="dossier-fact-2" x="544" y="334" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${escXml(wrappedDefault[1] || '')}</text>
    <text id="dossier-fact-3" x="544" y="351" font-family="system-ui,sans-serif" font-size="10.5" fill="#e2e8f0">${escXml(wrappedDefault[2] || '')}</text>

    <g id="btn-map-prev" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="376" width="56" height="34" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.1"/>
      <text x="562" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">◀ Prev</text>
    </g>
    <g id="btn-map-speak" role="button" tabindex="0" style="cursor:pointer">
      <rect x="596" y="376" width="112" height="34" rx="7" fill="#059669" stroke="#34d399" stroke-width="1.1"/>
      <text x="652" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">🔊 Read &amp; Sign</text>
    </g>
    <g id="btn-map-next" role="button" tabindex="0" style="cursor:pointer">
      <rect x="714" y="376" width="56" height="34" rx="7" fill="#1e293b" stroke="#475569" stroke-width="1.1"/>
      <text x="742" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">Next ▶</text>
    </g>
  </g>

  <!-- Quiz Mode Panel -->
  <g id="panel-quiz" display="none">
    <text x="536" y="82" font-family="system-ui,sans-serif" font-size="14" font-weight="800" fill="#c4b5fd">Atlas Quiz Challenge</text>
    <text id="quiz-progress-sub" x="536" y="99" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700" fill="#94a3b8">Question 1 of ${quizCount}</text>

    <g id="btn-quiz-style" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="110" width="236" height="28" rx="7" fill="#1e1b4b" stroke="#7c3aed" stroke-width="1.2"/>
      <text id="quiz-style-label" x="652" y="128" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="700" fill="#ddd6fe" pointer-events="none">Style: Find Region (Tap to Switch)</text>
    </g>

    <rect x="534" y="146" width="236" height="72" rx="9" fill="#111d33" stroke="#38bdf8" stroke-width="1.4"/>
    <text id="quiz-prompt" x="652" y="176" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="800" fill="#ffffff">Find a region</text>
    <text id="quiz-subprompt" x="652" y="198" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" fill="#94a3b8">Tap the matching shape on the map</text>

    <rect x="534" y="226" width="115" height="44" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="591" y="241" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">SCORE</text>
    <text id="quiz-score-val" x="591" y="261" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" font-weight="900" fill="#34d399">0 / ${quizCount}</text>

    <rect x="655" y="226" width="115" height="44" rx="8" fill="#0f172a" stroke="#1e293b" stroke-width="1"/>
    <text x="712" y="241" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#94a3b8">STREAK</text>
    <text id="quiz-streak-val" x="712" y="261" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" font-weight="900" fill="#fbbf24">0</text>

    <rect x="534" y="278" width="236" height="86" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1"/>
    <text id="quiz-feedback-1" x="544" y="308" font-family="system-ui,sans-serif" font-size="11" font-weight="700" fill="#e2e8f0">Click a region on the map to answer.</text>
    <text id="quiz-feedback-2" x="544" y="328" font-family="system-ui,sans-serif" font-size="10.5" fill="#94a3b8">Use Hint if you need a clue.</text>

    <g id="btn-quiz-hint" role="button" tabindex="0" style="cursor:pointer">
      <rect x="534" y="376" width="74" height="34" rx="7" fill="#b45309" stroke="#f59e0b" stroke-width="1.1"/>
      <text x="571" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">💡 Hint</text>
    </g>
    <g id="btn-quiz-next" role="button" tabindex="0" style="cursor:pointer">
      <rect x="614" y="376" width="76" height="34" rx="7" fill="#0284c7" stroke="#38bdf8" stroke-width="1.1"/>
      <text x="652" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#ffffff" pointer-events="none">Skip ▶</text>
    </g>
    <g id="btn-quiz-restart" role="button" tabindex="0" style="cursor:pointer">
      <rect x="696" y="376" width="74" height="34" rx="7" fill="#334155" stroke="#64748b" stroke-width="1.1"/>
      <text x="733" y="397" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="800" fill="#f8fafc" pointer-events="none">↺ Reset</text>
    </g>
  </g>

  <!-- Bottom Thematic Layer Bar & Dynamic Legend -->
  <rect x="0" y="432" width="800" height="48" fill="#0b1526" stroke="#1e293b" stroke-width="1"/>
${layerBtns}
  <text id="map-legend-text" x="352" y="456" font-family="system-ui,sans-serif" font-size="10.5" font-weight="600" fill="#94a3b8">${escXml(layers[0].legend)}</text>
</svg>
`;

  return {
    id,
    title,
    stage,
    kind: 'interactive-map',
    astText,
    svgText,
    stats: `${regionCount} interactive regions • 4 thematic layers • ${quizCount}-Q quiz${hasCustomSvg ? ' • BYO-SVG' : ''}`,
  };
}
