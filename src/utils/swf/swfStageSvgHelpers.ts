/**
 * src/utils/swf/swfStageSvgHelpers.ts
 *
 * Pure stateless SVG formatting, clipPath extraction, shape deduplication,
 * and surface filter/blend-mode helpers used by swfStageEmitter.ts.
 */

import type { SwfMatrix, SwfShapePrimitive, SwfSurfaceFilter } from "./swfTypes";

export interface SwfStageShapeRecord {
  id: string;
  charId: number;
  svg: string;
  primitives?: SwfShapePrimitive[];
  bbox: { x: number; y: number; w: number; h: number };
}

export function formatNum(n: number): string {
  const cleaned = Math.abs(n) < 1e-6 ? 0 : Number(n.toFixed(4));
  return String(cleaned === 0 ? 0 : cleaned);
}

export function formatMatrixAttr(m: SwfMatrix): string {
  return `matrix(${formatNum(m.scaleX)} ${formatNum(m.rotateSkew0)} ${formatNum(m.rotateSkew1)} ${formatNum(m.scaleY)} ${formatNum(m.transX)} ${formatNum(m.transY)})`;
}

export function escapeAstStr(s: string): string {
  return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function escapeTitleStr(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ').trim();
}

export function escapeXmlText(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeShapeSignature(svgStr: string, shapeId: string): string {
  return svgStr
    .replace(`id="${shapeId}"`, 'id="__CANON__"')
    .replace(/\s+/g, ' ')
    .trim();
}

const ALLOWED_CLIP_ATTRS = new Set([
  'd', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'points', 'fill-rule', 'clip-rule',
]);

/**
 * Extracts SVG geometry primitives allowed inside `<clipPath>`, preserving nested
 * `<g transform="...">` chains and expanding `<use href="#swf-shape-N" />` refs.
 */
export function extractSvgClipPrimitives(
  innerSvg: string,
  shapeByCharId: Map<number, SwfStageShapeRecord>,
  matrix?: SwfMatrix | null
): string {
  const expandedSvg = innerSvg.replace(
    /<use\b([^>]*?)\bhref="#swf-shape-(\d+)"([^>]*?)\/?>/gi,
    (_m, pre: string, idStr: string, post: string) => {
      const cid = parseInt(idStr, 10);
      const sh = shapeByCharId.get(cid);
      if (!sh || !sh.svg) return '';
      const combined = `${pre} ${post}`;
      const tm = combined.match(/\btransform="([^"]*)"/i);
      return tm && tm[1] ? `<g transform="${tm[1]}">${sh.svg}</g>` : sh.svg;
    }
  );
  const rootMat = matrix ? formatMatrixAttr(matrix) : '';
  const transformStack: string[] = rootMat ? [rootMat] : [];
  const out: string[] = [];
  const parseAttrMap = (rawAttrs: string): Map<string, string> => {
    const map = new Map<string, string>();
    const attrRe = /([a-zA-Z_][\w:-]*)\s*=\s*"([^"]*)"/g;
    let am: RegExpExecArray | null;
    while ((am = attrRe.exec(rawAttrs)) !== null) {
      map.set(am[1].toLowerCase(), am[2]);
    }
    return map;
  };
  const tokenRe = /<(\/?)(g|path|rect|circle|ellipse|polygon|polyline)\b([^>]*?)(\/?)>/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(expandedSvg)) !== null) {
    const isClose = match[1] === '/';
    const tagName = match[2].toLowerCase();
    const attrMap = parseAttrMap(match[3] || '');
    const isSelfClose = match[4] === '/';
    if (tagName === 'g') {
      if (isClose) {
        if (transformStack.length > (rootMat ? 1 : 0)) transformStack.pop();
      } else if (!isSelfClose) {
        transformStack.push(attrMap.get('transform') || '');
      }
      continue;
    }
    if (isClose) continue;
    const safeParts: string[] = [];
    for (const [k, v] of attrMap.entries()) {
      if (ALLOWED_CLIP_ATTRS.has(k)) {
        safeParts.push(` ${k}="${escapeXmlText(v)}"`);
      }
    }
    const chain = transformStack.filter(Boolean);
    const selfTransform = attrMap.get('transform');
    if (selfTransform) chain.push(selfTransform);
    if (chain.length > 0) {
      safeParts.push(` transform="${escapeXmlText(chain.join(' '))}"`);
    }
    out.push(`<${tagName}${safeParts.join('')} />`);
  }
  return out.join('\n      ');
}

export function registerButtonSvgFilterDef(
  filters: SwfSurfaceFilter[] | undefined,
  buttonFilterIdByKey: Map<string, string>,
  buttonFilterDefs: string[]
): string {
  if (!filters || filters.length === 0) return '';
  const key = JSON.stringify(filters);
  const existing = buttonFilterIdByKey.get(key);
  if (existing) return ` filter="url(#${existing})"`;
  const primitives: string[] = [];
  for (const f of filters) {
    if (f.t === 'bl') {
      const rx = Number(((f.bx ?? 4) / 2.2).toFixed(2));
      const ry = Number(((f.by ?? 4) / 2.2).toFixed(2));
      primitives.push(`<feGaussianBlur stdDeviation="${rx} ${ry}" />`);
    } else if (f.t === 'ds') {
      const rad = ((f.ang ?? 45) * Math.PI) / 180;
      const dist = f.d ?? 4;
      const dx = Number((Math.cos(rad) * dist).toFixed(2));
      const dy = Number((Math.sin(rad) * dist).toFixed(2));
      const std = Number((((f.bx ?? 4) + (f.by ?? 4)) / 4.4).toFixed(2));
      const col = escapeXmlText(f.c || '#000000');
      primitives.push(`<feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${std}" flood-color="${col}" flood-opacity="0.75" />`);
    } else if (f.t === 'gl') {
      const std = Number((((f.bx ?? 6) + (f.by ?? 6)) / 4.4).toFixed(2));
      const col = escapeXmlText(f.c || '#38bdf8');
      primitives.push(`<feDropShadow dx="0" dy="0" stdDeviation="${std}" flood-color="${col}" flood-opacity="0.9" />`);
    } else if (f.t === 'cm' && Array.isArray(f.m) && f.m.length === 20) {
      const vals = f.m.map((v) => Number(v.toFixed(3))).join(' ');
      primitives.push(`<feColorMatrix type="matrix" values="${vals}" />`);
    }
  }
  if (primitives.length === 0) return '';
  const fltId = `swf-btn-flt-${buttonFilterDefs.length + 1}`;
  buttonFilterIdByKey.set(key, fltId);
  buttonFilterDefs.push(`    <filter id="${fltId}" x="-35%" y="-35%" width="170%" height="170%">${primitives.join('')}</filter>`);
  return ` filter="url(#${fltId})"`;
}

const BUTTON_BLEND_MAP: Record<number, string> = {
  3: 'multiply',
  4: 'screen',
  5: 'lighten',
  6: 'darken',
  7: 'difference',
  8: 'plus-lighter',
  13: 'overlay',
  14: 'hard-light',
};

export function formatButtonBlendAttr(blendMode?: number): string {
  const css = blendMode ? BUTTON_BLEND_MAP[blendMode] : '';
  return css ? ` style="mix-blend-mode:${css}"` : '';
}
