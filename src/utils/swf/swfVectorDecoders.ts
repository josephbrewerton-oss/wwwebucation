/**
 * src/utils/swf/swfVectorDecoders.ts
 *
 * SWF vector geometry decoders: Fill/Line style tables, directed edge chaining,
 * DefineShape1-4, DefineFont1-3 Bezier glyphs, DefineText1-2, and DefineMorphShape1-2.
 */

import { BitReader } from "./swfBinaryReader";
import type {
  SwfDirectedEdge,
  SwfFillDefsCollector,
  SwfGlyphCmd,
  SwfGradientDef,
  SwfLineStyle,
  SwfMorphShape,
  SwfShapePrimitive,
  SwfVectorFontDef,
} from "./swfTypes";

export function fmtTwipsPx(twips: number): string {
  const px = Math.round((twips / 20) * 100) / 100;
  const clean = Math.abs(px) < 1e-6 ? 0 : px;
  return Number.isInteger(clean * 10) ? clean.toFixed(1) : clean.toFixed(2);
}

export function formatEdgeCommand(edge: SwfDirectedEdge): string {
  if (edge.isCurve) {
    return `Q ${fmtTwipsPx(edge.cx!)} ${fmtTwipsPx(edge.cy!)} ${fmtTwipsPx(edge.x1)} ${fmtTwipsPx(edge.y1)}`;
  }
  return `L ${fmtTwipsPx(edge.x1)} ${fmtTwipsPx(edge.y1)}`;
}

/**
 * Chains directed half-edges of a single fill style into closed SVG sub-paths (Z).
 */
export function chainFillEdges(rawEdges: SwfDirectedEdge[]): string {
  const edges = rawEdges.filter(e => e.isCurve || e.x0 !== e.x1 || e.y0 !== e.y1);
  if (edges.length === 0) return '';

  const startBuckets = new Map<string, number[]>();
  const bucketCursor = new Map<string, number>();
  for (let i = 0; i < edges.length; i++) {
    const key = `${edges[i].x0},${edges[i].y0}`;
    let list = startBuckets.get(key);
    if (!list) {
      list = [];
      startBuckets.set(key, list);
    }
    list.push(i);
  }

  const used = new Uint8Array(edges.length);
  const popNextEdge = (x: number, y: number): number => {
    const key = `${x},${y}`;
    const list = startBuckets.get(key);
    if (!list) return -1;
    let cursor = bucketCursor.get(key) || 0;
    while (cursor < list.length && used[list[cursor]]) {
      cursor++;
    }
    if (cursor >= list.length) {
      bucketCursor.set(key, cursor);
      return -1;
    }
    const idx = list[cursor];
    bucketCursor.set(key, cursor + 1);
    used[idx] = 1;
    return idx;
  };

  const subPaths: string[] = [];
  for (let i = 0; i < edges.length; i++) {
    if (used[i]) continue;
    used[i] = 1;
    const first = edges[i];
    const startX = first.x0;
    const startY = first.y0;
    let curX = first.x1;
    let curY = first.y1;

    const cmds: string[] = [`M ${fmtTwipsPx(startX)} ${fmtTwipsPx(startY)}`, formatEdgeCommand(first)];

    while (curX !== startX || curY !== startY) {
      const nextIdx = popNextEdge(curX, curY);
      if (nextIdx === -1) break;
      const nextEdge = edges[nextIdx];
      cmds.push(formatEdgeCommand(nextEdge));
      curX = nextEdge.x1;
      curY = nextEdge.y1;
    }

    cmds.push('Z');
    subPaths.push(cmds.join(' '));
  }

  return subPaths.join(' ');
}

/**
 * Chains stroke edges of a single line style into contiguous SVG sub-paths.
 * Starts open polylines from zero in-degree vertices first, and closes loops with Z.
 */
export function chainStrokeEdges(rawEdges: SwfDirectedEdge[]): string {
  const edges = rawEdges.filter(e => e.isCurve || e.x0 !== e.x1 || e.y0 !== e.y1);
  if (edges.length === 0) return '';

  const startBuckets = new Map<string, number[]>();
  const bucketCursor = new Map<string, number>();
  const inDegree = new Map<string, number>();

  for (let i = 0; i < edges.length; i++) {
    const startKey = `${edges[i].x0},${edges[i].y0}`;
    const endKey = `${edges[i].x1},${edges[i].y1}`;
    let list = startBuckets.get(startKey);
    if (!list) {
      list = [];
      startBuckets.set(startKey, list);
    }
    list.push(i);
    inDegree.set(endKey, (inDegree.get(endKey) || 0) + 1);
  }

  const used = new Uint8Array(edges.length);
  const popNextEdge = (x: number, y: number): number => {
    const key = `${x},${y}`;
    const list = startBuckets.get(key);
    if (!list) return -1;
    let cursor = bucketCursor.get(key) || 0;
    while (cursor < list.length && used[list[cursor]]) {
      cursor++;
    }
    if (cursor >= list.length) {
      bucketCursor.set(key, cursor);
      return -1;
    }
    const idx = list[cursor];
    bucketCursor.set(key, cursor + 1);
    used[idx] = 1;
    return idx;
  };

  const subPaths: string[] = [];
  const traceFrom = (startIdx: number) => {
    if (used[startIdx]) return;
    used[startIdx] = 1;
    const first = edges[startIdx];
    const startX = first.x0;
    const startY = first.y0;
    let curX = first.x1;
    let curY = first.y1;

    const cmds: string[] = [`M ${fmtTwipsPx(startX)} ${fmtTwipsPx(startY)}`, formatEdgeCommand(first)];
    while (curX !== startX || curY !== startY) {
      const nextIdx = popNextEdge(curX, curY);
      if (nextIdx === -1) break;
      const nextEdge = edges[nextIdx];
      cmds.push(formatEdgeCommand(nextEdge));
      curX = nextEdge.x1;
      curY = nextEdge.y1;
    }
    if (curX === startX && curY === startY) {
      cmds.push('Z');
    }
    subPaths.push(cmds.join(' '));
  };

  // Pass 1: open polylines starting at vertices with in-degree 0
  for (let i = 0; i < edges.length; i++) {
    const startKey = `${edges[i].x0},${edges[i].y0}`;
    if ((inDegree.get(startKey) || 0) === 0) {
      traceFrom(i);
    }
  }
  // Pass 2: remaining closed loops or branched segments in stream order
  for (let i = 0; i < edges.length; i++) {
    traceFrom(i);
  }

  return subPaths.join(' ');
}

export function readFillStyle(
  reader: BitReader,
  tagVersion: number,
  defsCollector?: SwfFillDefsCollector
): string {
  const fillType = reader.readUI8();
  const hasAlpha = tagVersion >= 3;
  if (fillType === 0x00) {
    // Solid fill
    return reader.readRGBA(hasAlpha);
  } else if (fillType === 0x10 || fillType === 0x12 || fillType === 0x13) {
    // Linear (0x10), radial (0x12), or focal radial (0x13) gradient
    const mat = reader.readMatrix();
    const numGradients = reader.readUI8() & 0x0F;
    let firstColor = '#38bdf8';
    const stops: Array<[number, string]> = [];
    for (let g = 0; g < numGradients; g++) {
      const ratio = reader.readUI8();
      const col = reader.readRGBA(hasAlpha);
      if (g === 0) firstColor = col;
      stops.push([Number((ratio / 255).toFixed(3)), col]);
    }
    let focalPoint: number | undefined;
    if (fillType === 0x13) {
      focalPoint = Number((reader.readSI16() / 256).toFixed(3)); // FocalPoint (FIXED8) in SWF 8+ / DefineShape4
    }
    if (defsCollector && stops.length >= 2) {
      const gid = `swf-g-${defsCollector.gradients.length}`;
      const gDef: SwfGradientDef = {
        id: gid,
        t: fillType === 0x10 ? 'l' : 'r',
        m: [
          Number(mat.scaleX.toFixed(4)),
          Number(mat.rotateSkew0.toFixed(4)),
          Number(mat.rotateSkew1.toFixed(4)),
          Number(mat.scaleY.toFixed(4)),
          Number(mat.transX.toFixed(2)),
          Number(mat.transY.toFixed(2)),
        ],
        st: stops,
      };
      if (focalPoint !== undefined && Math.abs(focalPoint) > 0.001) gDef.fp = focalPoint;
      defsCollector.gradients.push(gDef);
      return `url(#${gid})`;
    }
    return firstColor;
  } else {
    // Pattern or bitmap fill (0x40-0x43)
    const bitmapId = reader.readUI16();
    const mat = reader.readMatrix();
    if (defsCollector && bitmapId !== 0xFFFF && bitmapId > 0) {
      const pid = `swf-p-${defsCollector.patterns.length}`;
      defsCollector.patterns.push({
        id: pid,
        b: bitmapId,
        m: [
          Number((mat.scaleX / 20).toFixed(4)),
          Number((mat.rotateSkew0 / 20).toFixed(4)),
          Number((mat.rotateSkew1 / 20).toFixed(4)),
          Number((mat.scaleY / 20).toFixed(4)),
          Number(mat.transX.toFixed(2)),
          Number(mat.transY.toFixed(2)),
        ],
      });
      return `url(#${pid})`;
    }
    return '#6366f1';
  }
}

export function readFillStyleArray(
  reader: BitReader,
  tagVersion: number,
  defsCollector?: SwfFillDefsCollector
): string[] {
  reader.syncBits();
  let fillCount = reader.readUI8();
  if (fillCount === 0xFF && tagVersion >= 2) {
    fillCount = reader.readUI16();
  }
  const fillStyles: string[] = ['none'];
  for (let f = 0; f < fillCount && reader.offset < reader.length; f++) {
    fillStyles.push(readFillStyle(reader, tagVersion, defsCollector));
  }
  return fillStyles;
}

export function readLineStyleArray(reader: BitReader, tagVersion: number): SwfLineStyle[] {
  reader.syncBits();
  let lineCount = reader.readUI8();
  if (lineCount === 0xFF && tagVersion >= 2) {
    lineCount = reader.readUI16();
  }
  const lineStyles: SwfLineStyle[] = [{ width: 0, color: 'none' }];
  for (let l = 0; l < lineCount && reader.offset < reader.length; l++) {
    const rawWidth = reader.readUI16() / 20; // twips to px
    const width = rawWidth > 0 ? Number(Math.max(0.5, rawWidth).toFixed(2)) : 1;
    if (tagVersion === 4) {
      // DefineShape4 LineStyle2: exact 16-bit flag word alignment
      const startCapStyle = reader.readUBits(2);
      const joinStyle = reader.readUBits(2);
      const hasFillFlag = reader.readUBits(1);
      reader.readUBits(1); // NoHScaleFlag
      reader.readUBits(1); // NoVScaleFlag
      reader.readUBits(1); // PixelHintingFlag
      reader.readUBits(5); // Reserved
      reader.readUBits(1); // NoClose
      reader.readUBits(2); // EndCapStyle
      let miterLimit: number | undefined;
      if (joinStyle === 2) {
        miterLimit = reader.readUI16() / 256; // 8.8 fixed-point MiterLimitFactor
      }
      const color = hasFillFlag === 1
        ? readFillStyle(reader, tagVersion)
        : reader.readRGBA(true);
      lineStyles.push({ width, color, startCap: startCapStyle, joinStyle, miterLimit });
    } else {
      const color = reader.readRGBA(tagVersion >= 3);
      lineStyles.push({ width, color });
    }
  }
  return lineStyles;
}


export function parseSwfShape(
  reader: BitReader,
  shapeId: number,
  tagVersion: number,
  tagEndOffset?: number,
  defsCollector?: SwfFillDefsCollector
): { id: string; charId: number; svg: string; primitives?: SwfShapePrimitive[]; bbox: { x: number; y: number; w: number; h: number } } {
  const shapeBounds = reader.readRect();
  if (tagVersion === 4) {
    reader.readRect(); // EdgeBounds in DefineShape4
    reader.readUI8();  // Flags (UsesFillWindingRule, UsesNonScalingStrokes, UsesScalingStrokes)
  }
  reader.syncBits();

  const fillStyles = readFillStyleArray(reader, tagVersion, defsCollector);
  const lineStyles = readLineStyleArray(reader, tagVersion);

  reader.syncBits();
  const numFillBits = reader.readUBits(4);
  const numLineBits = reader.readUBits(4);

  const shapeRecords = parseShapeRecords(reader, numFillBits, numLineBits, {
    fillStyles,
    lineStyles,
    tagVersion,
    endOffset: tagEndOffset,
    defsCollector,
  });
  reader.syncBits();

  const shapeSvg = shapeRecords.svgPaths.length > 0
    ? `<g id="swf-shape-${shapeId}">\n      ${shapeRecords.svgPaths.join('\n      ')}\n    </g>`
    : `<g id="swf-shape-${shapeId}" />`;

  return {
    id: `swf-shape-${shapeId}`,
    charId: shapeId,
    svg: shapeSvg,
    primitives: shapeRecords.primitives,
    bbox: {
      x: shapeBounds.xMin,
      y: shapeBounds.yMin,
      w: shapeBounds.width,
      h: shapeBounds.height
    }
  };
}

export interface ParseShapeRecordsOptions {
  fillStyles?: string[];
  lineStyles?: SwfLineStyle[];
  tagVersion?: number;
  initialX?: number;
  initialY?: number;
  endOffset?: number;
  defsCollector?: SwfFillDefsCollector;
}

/**
 * Parses SWF shape records (MoveTo, straight edges, quadratic Bézier curves, and in-place NewStyles 0x10)
 * with per-style half-edge bucketing and closed contour chaining.
 */
export function parseShapeRecords(
  reader: BitReader,
  numFillBits: number,
  numLineBits: number,
  options: ParseShapeRecordsOptions = {}
): { pathCommands: string[]; svgPaths: string[]; primitives: SwfShapePrimitive[]; curFill0: number; curFill1: number; curLine: number } {
  let curXTwips = Math.round((options.initialX || 0) * 20);
  let curYTwips = Math.round((options.initialY || 0) * 20);
  const pathCommands: string[] = [];
  const svgPaths: string[] = [];
  const primitives: SwfShapePrimitive[] = [];

  let curNumFillBits = numFillBits;
  let curNumLineBits = numLineBits;
  let curFillStyles: string[] = options.fillStyles || ['none'];
  let curLineStyles: SwfLineStyle[] = options.lineStyles || [{ width: 0, color: 'none' }];
  const tagVersion = options.tagVersion || 1;
  const maxOffset = options.endOffset !== undefined ? Math.min(options.endOffset, reader.length) : reader.length;

  let curFill0 = 0;
  let curFill1 = 0;
  let curLine = 0;

  const fillBuckets = new Map<number, SwfDirectedEdge[]>();
  const lineBuckets = new Map<number, SwfDirectedEdge[]>();

  const flushStyleBuckets = () => {
    const fillKeys = Array.from(fillBuckets.keys()).sort((a, b) => a - b);
    for (const fillIdx of fillKeys) {
      const edges = fillBuckets.get(fillIdx);
      if (!edges || edges.length === 0) continue;
      const fillColor = curFillStyles[fillIdx];
      if (!fillColor || fillColor === 'none') continue;
      const d = chainFillEdges(edges);
      if (d) {
        svgPaths.push(`<path d="${d}" fill="${fillColor}" stroke="none" />`);
        primitives.push([d, fillColor, 'none', 0]);
      }
    }

    const lineKeys = Array.from(lineBuckets.keys()).sort((a, b) => a - b);
    for (const lineIdx of lineKeys) {
      const edges = lineBuckets.get(lineIdx);
      if (!edges || edges.length === 0) continue;
      const lineStyle = curLineStyles[lineIdx];
      if (!lineStyle || lineStyle.color === 'none') continue;
      const d = chainStrokeEdges(edges);
      if (d) {
        svgPaths.push(`<path d="${d}" fill="none" stroke="${lineStyle.color}" stroke-width="${lineStyle.width}" stroke-linecap="round" stroke-linejoin="round" />`);
        primitives.push([d, 'none', lineStyle.color, lineStyle.width]);
      }
    }

    fillBuckets.clear();
    lineBuckets.clear();
  };

  while (reader.offset < maxOffset) {
    const typeFlag = reader.readUBits(1);
    if (typeFlag === 0) {
      // Non-edge record (STYLECHANGERECORD / ENDSHAPERECORD)
      const flags = reader.readUBits(5);
      if (flags === 0) {
        // End of shape record
        break;
      }

      if (flags & 0x01) {
        // MoveTo (absolute coordinates in twips relative to shape origin)
        const moveBits = reader.readUBits(5);
        curXTwips = reader.readSBits(moveBits);
        curYTwips = reader.readSBits(moveBits);
        pathCommands.push(`M ${fmtTwipsPx(curXTwips)} ${fmtTwipsPx(curYTwips)}`);
      }
      if (flags & 0x02) {
        curFill0 = reader.readUBits(curNumFillBits);
      }
      if (flags & 0x04) {
        curFill1 = reader.readUBits(curNumFillBits);
      }
      if (flags & 0x08) {
        curLine = reader.readUBits(curNumLineBits);
      }
      if (flags & 0x10) {
        // In-place StateNewStyles (DefineShape2 / DefineShape3 / DefineShape4)
        flushStyleBuckets();
        reader.syncBits();
        curFillStyles = readFillStyleArray(reader, tagVersion, options.defsCollector);
        curLineStyles = readLineStyleArray(reader, tagVersion);
        reader.syncBits();
        curNumFillBits = reader.readUBits(4);
        curNumLineBits = reader.readUBits(4);
        curFill0 = 0;
        curFill1 = 0;
        curLine = 0;
      }
    } else {
      // Edge record
      const straightFlag = reader.readUBits(1);
      const nbits = reader.readUBits(4) + 2;
      const x0 = curXTwips;
      const y0 = curYTwips;

      if (straightFlag === 1) {
        // Straight edge
        const generalLine = reader.readUBits(1);
        let dx = 0;
        let dy = 0;
        if (generalLine === 1) {
          dx = reader.readSBits(nbits);
          dy = reader.readSBits(nbits);
        } else {
          const vertFlag = reader.readUBits(1);
          if (vertFlag === 1) {
            dy = reader.readSBits(nbits);
          } else {
            dx = reader.readSBits(nbits);
          }
        }
        curXTwips += dx;
        curYTwips += dy;
        pathCommands.push(`L ${fmtTwipsPx(curXTwips)} ${fmtTwipsPx(curYTwips)}`);

        if (curFill1 > 0) {
          let bucket = fillBuckets.get(curFill1);
          if (!bucket) { bucket = []; fillBuckets.set(curFill1, bucket); }
          bucket.push({ x0, y0, x1: curXTwips, y1: curYTwips, isCurve: false });
        }
        if (curFill0 > 0) {
          let bucket = fillBuckets.get(curFill0);
          if (!bucket) { bucket = []; fillBuckets.set(curFill0, bucket); }
          bucket.push({ x0: curXTwips, y0: curYTwips, x1: x0, y1: y0, isCurve: false });
        }
        if (curLine > 0) {
          let bucket = lineBuckets.get(curLine);
          if (!bucket) { bucket = []; lineBuckets.set(curLine, bucket); }
          bucket.push({ x0, y0, x1: curXTwips, y1: curYTwips, isCurve: false });
        }
      } else {
        // Curved edge (Quadratic Bézier)
        const cx = curXTwips + reader.readSBits(nbits);
        const cy = curYTwips + reader.readSBits(nbits);
        const ax = cx + reader.readSBits(nbits);
        const ay = cy + reader.readSBits(nbits);
        curXTwips = ax;
        curYTwips = ay;
        pathCommands.push(`Q ${fmtTwipsPx(cx)} ${fmtTwipsPx(cy)} ${fmtTwipsPx(ax)} ${fmtTwipsPx(ay)}`);

        if (curFill1 > 0) {
          let bucket = fillBuckets.get(curFill1);
          if (!bucket) { bucket = []; fillBuckets.set(curFill1, bucket); }
          bucket.push({ x0, y0, x1: ax, y1: ay, cx, cy, isCurve: true });
        }
        if (curFill0 > 0) {
          let bucket = fillBuckets.get(curFill0);
          if (!bucket) { bucket = []; fillBuckets.set(curFill0, bucket); }
          // Swap endpoints for left-side fill0 while preserving quadratic control point
          bucket.push({ x0: ax, y0: ay, x1: x0, y1: y0, cx, cy, isCurve: true });
        }
        if (curLine > 0) {
          let bucket = lineBuckets.get(curLine);
          if (!bucket) { bucket = []; lineBuckets.set(curLine, bucket); }
          bucket.push({ x0, y0, x1: ax, y1: ay, cx, cy, isCurve: true });
        }
      }
    }
  }

  flushStyleBuckets();

  return { pathCommands, svgPaths, primitives, curFill0, curFill1, curLine };
}

export function parseGlyphShapeCommands(reader: BitReader, maxOffset: number): SwfGlyphCmd[] {
  reader.syncBits();
  if (reader.offset >= maxOffset) return [];
  const numFillBits = reader.readUBits(4);
  const numLineBits = reader.readUBits(4);
  const cmds: SwfGlyphCmd[] = [];
  let curX = 0;
  let curY = 0;
  let guard = 0;

  while (reader.offset < maxOffset && guard++ < 4096) {
    const typeFlag = reader.readUBits(1);
    if (typeFlag === 0) {
      const flags = reader.readUBits(5);
      if (flags === 0) break; // EndShapeRecord
      if (flags & 0x01) {
        const moveBits = reader.readUBits(5);
        curX = reader.readSBits(moveBits);
        curY = reader.readSBits(moveBits);
        cmds.push(['M', curX, curY]);
      }
      if (flags & 0x02) reader.readUBits(numFillBits);
      if (flags & 0x04) reader.readUBits(numFillBits);
      if (flags & 0x08) reader.readUBits(numLineBits);
      if (flags & 0x10) break; // StateNewStyles not valid in font glyphs
    } else {
      const straightFlag = reader.readUBits(1);
      const nbits = reader.readUBits(4) + 2;
      if (straightFlag === 1) {
        const generalLine = reader.readUBits(1);
        let dx = 0;
        let dy = 0;
        if (generalLine === 1) {
          dx = reader.readSBits(nbits);
          dy = reader.readSBits(nbits);
        } else {
          const vertFlag = reader.readUBits(1);
          if (vertFlag === 1) dy = reader.readSBits(nbits);
          else dx = reader.readSBits(nbits);
        }
        curX += dx;
        curY += dy;
        cmds.push(['L', curX, curY]);
      } else {
        const cx = curX + reader.readSBits(nbits);
        const cy = curY + reader.readSBits(nbits);
        const ax = cx + reader.readSBits(nbits);
        const ay = cy + reader.readSBits(nbits);
        curX = ax;
        curY = ay;
        cmds.push(['Q', cx, cy, ax, ay]);
      }
    }
  }
  return cmds;
}

/**
 * Parses SWF DefineFont (Tag 10), DefineFont2 (Tag 48), and DefineFont3 (Tag 75)
 * into pure-SVG Bézier glyph outline tables (zero external font files required).
 */
export function parseDefineFontTag(
  reader: BitReader,
  tagType: number,
  tagEndOffset: number
): SwfVectorFontDef | null {
  if (reader.offset + 2 > tagEndOffset) return null;
  const fontId = reader.readUI16();
  const isFont3 = tagType === 75;
  const emScale = isFont3 ? 20480 : 1024;

  if (tagType === 10) {
    // DefineFont (Tag 10): OffsetTable[0] / 2 gives glyph count
    const tableStart = reader.offset;
    if (tableStart + 2 > tagEndOffset) {
      return { fontId, name: `Font${fontId}`, isFont3: false, emScale, glyphs: [], codeTable: [], advances: [] };
    }
    const firstOff = reader.readUI16();
    const numGlyphs = Math.min(4096, Math.floor(firstOff / 2));
    const offsets: number[] = [firstOff];
    for (let i = 1; i < numGlyphs && reader.offset + 2 <= tagEndOffset; i++) {
      offsets.push(reader.readUI16());
    }
    const glyphs: SwfGlyphCmd[][] = [];
    for (let i = 0; i < offsets.length; i++) {
      const gStart = tableStart + offsets[i];
      const gEnd = i + 1 < offsets.length ? Math.min(tagEndOffset, tableStart + offsets[i + 1]) : tagEndOffset;
      if (gStart >= tagEndOffset || gStart >= gEnd) {
        glyphs.push([]);
        continue;
      }
      reader.offset = gStart;
      glyphs.push(parseGlyphShapeCommands(reader, gEnd));
    }
    return { fontId, name: `Font${fontId}`, isFont3: false, emScale, glyphs, codeTable: [], advances: [] };
  }

  // DefineFont2 (Tag 48) & DefineFont3 (Tag 75)
  if (reader.offset + 3 > tagEndOffset) return null;
  const flags = reader.readUI8();
  const hasLayout = (flags & 0x80) !== 0;
  const wideOffsets = (flags & 0x08) !== 0;
  const wideCodes = (flags & 0x04) !== 0 || isFont3;
  reader.readUI8(); // LanguageCode
  const nameLen = reader.readUI8();
  let name = '';
  for (let i = 0; i < nameLen && reader.offset < tagEndOffset; i++) {
    const ch = reader.readUI8();
    if (ch !== 0) name += String.fromCharCode(ch);
  }
  if (reader.offset + 2 > tagEndOffset) {
    return { fontId, name: name || `Font${fontId}`, isFont3, emScale, glyphs: [], codeTable: [], advances: [] };
  }
  const numGlyphs = Math.min(4096, reader.readUI16());
  const glyphs: SwfGlyphCmd[][] = [];
  const codeTable: number[] = [];
  const advances: number[] = [];

  if (numGlyphs > 0) {
    const tableStart = reader.offset;
    const offsets: number[] = [];
    for (let i = 0; i < numGlyphs; i++) {
      if (wideOffsets) {
        if (reader.offset + 4 > tagEndOffset) break;
        offsets.push(reader.readUI32());
      } else {
        if (reader.offset + 2 > tagEndOffset) break;
        offsets.push(reader.readUI16());
      }
    }
    let codeTableOffset = tagEndOffset - tableStart;
    if (wideOffsets && reader.offset + 4 <= tagEndOffset) {
      codeTableOffset = reader.readUI32();
    } else if (!wideOffsets && reader.offset + 2 <= tagEndOffset) {
      codeTableOffset = reader.readUI16();
    }

    const codeTableAbs = Math.min(tagEndOffset, tableStart + codeTableOffset);
    for (let i = 0; i < offsets.length; i++) {
      const gStart = tableStart + offsets[i];
      const nextRel = i + 1 < offsets.length ? offsets[i + 1] : codeTableOffset;
      const gEnd = Math.min(tagEndOffset, tableStart + nextRel);
      if (gStart >= tagEndOffset || gStart >= gEnd) {
        glyphs.push([]);
        continue;
      }
      reader.offset = gStart;
      glyphs.push(parseGlyphShapeCommands(reader, gEnd));
    }

    if (codeTableAbs < tagEndOffset) {
      reader.offset = codeTableAbs;
      for (let i = 0; i < numGlyphs; i++) {
        if (wideCodes) {
          if (reader.offset + 2 > tagEndOffset) break;
          codeTable.push(reader.readUI16());
        } else {
          if (reader.offset + 1 > tagEndOffset) break;
          codeTable.push(reader.readUI8());
        }
      }
    }

    if (hasLayout && reader.offset + 6 <= tagEndOffset) {
      reader.readSI16(); // FontAscent
      reader.readSI16(); // FontDescent
      reader.readSI16(); // FontLeading
      for (let i = 0; i < numGlyphs && reader.offset + 2 <= tagEndOffset; i++) {
        advances.push(reader.readSI16());
      }
    }
  }

  return { fontId, name: name || `Font${fontId}`, isFont3, emScale, glyphs, codeTable, advances };
}

/**
 * Parses SWF DefineText (Tag 11) and DefineText2 (Tag 33) static vector text blocks
 * by transforming embedded DefineFont2/3 Bézier glyphs into pure SVG <path> primitives.
 */
export function parseDefineTextTag(
  reader: BitReader,
  tagType: number,
  tagEndOffset: number,
  fonts: Map<number, SwfVectorFontDef>,
  skipEagerPaths = false
): {
  id: string;
  charId: number;
  svg: string;
  primitives?: SwfShapePrimitive[];
  staticText?: { m?: number[]; r: [number, string, number, number, number, number[]][]; alt?: string };
  bbox: { x: number; y: number; w: number; h: number };
} | null {
  if (reader.offset + 2 > tagEndOffset) return null;
  const charId = reader.readUI16();
  const bounds = reader.readRect();
  const textMatrix = reader.readMatrix();
  const isText2 = tagType === 33;

  if (reader.offset + 2 > tagEndOffset) return null;
  const glyphBits = reader.readUI8();
  const advanceBits = reader.readUI8();

  let currentFontId = 0;
  let currentColor = '#ffffff';
  let currentTextHeight = 16;
  let cursorX = 0;
  let cursorY = 0;

  const pathsByColor = new Map<string, string[]>();
  const extractedChars: string[] = [];
  const compactRuns: [number, string, number, number, number, number[]][] = [];
  let hasAnyVectorGlyph = false;
  let recordGuard = 0;

  const xformPt = (lx: number, ly: number): [number, number] => [
    textMatrix.scaleX * lx + textMatrix.rotateSkew1 * ly + textMatrix.transX,
    textMatrix.rotateSkew0 * lx + textMatrix.scaleY * ly + textMatrix.transY,
  ];
  const fmtPx = (v: number): string => (Math.round(v * 100) / 100).toString();
  const round2 = (v: number): number => Math.round(v * 100) / 100;
  const round5 = (v: number): number => Math.round(v * 100000) / 100000;

  while (reader.offset < tagEndOffset && recordGuard++ < 2048) {
    reader.syncBits();
    if (reader.offset >= tagEndOffset) break;
    const header = reader.readUI8();
    if (header === 0) break; // EndOfRecordsFlag

    const hasFont = (header & 0x08) !== 0;
    const hasColor = (header & 0x04) !== 0;
    const hasYOffset = (header & 0x02) !== 0;
    const hasXOffset = (header & 0x01) !== 0;

    if (hasFont && reader.offset + 2 <= tagEndOffset) {
      currentFontId = reader.readUI16();
    }
    if (hasColor && reader.offset + (isText2 ? 4 : 3) <= tagEndOffset) {
      currentColor = reader.readRGBA(isText2);
    }
    if (hasXOffset && reader.offset + 2 <= tagEndOffset) {
      cursorX = reader.readSI16() / 20;
    }
    if (hasYOffset && reader.offset + 2 <= tagEndOffset) {
      cursorY = reader.readSI16() / 20;
    }
    if (hasFont && reader.offset + 2 <= tagEndOffset) {
      const thTwips = reader.readUI16();
      if (thTwips > 0) currentTextHeight = thTwips / 20;
    }
    if (reader.offset >= tagEndOffset) break;
    const glyphCount = reader.readUI8();
    const font = fonts.get(currentFontId);
    const scale = font && font.emScale > 0 ? currentTextHeight / font.emScale : 1 / 1024;
    const runStartX = cursorX;
    const runStartY = cursorY;
    const runPairs: number[] = [];
    let runHasGlyphOutline = false;

    for (let g = 0; g < glyphCount && reader.offset < tagEndOffset; g++) {
      const glyphIdx = reader.readUBits(glyphBits);
      const advPx = reader.readSBits(advanceBits) / 20;

      if (font) {
        const codePt = font.codeTable[glyphIdx];
        if (codePt && codePt >= 0x20 && codePt !== 0x7f) {
          extractedChars.push(String.fromCharCode(codePt));
        }
        const cmds = font.glyphs[glyphIdx];
        if (cmds && cmds.length > 0) {
          hasAnyVectorGlyph = true;
          runHasGlyphOutline = true;
          runPairs.push(glyphIdx, round2(advPx));
          if (!skipEagerPaths) {
            let bucket = pathsByColor.get(currentColor);
            if (!bucket) {
              bucket = [];
              pathsByColor.set(currentColor, bucket);
            }
            let dParts = '';
            for (let ci = 0; ci < cmds.length; ci++) {
              const cmd = cmds[ci];
              if (cmd[0] === 'M' || cmd[0] === 'L') {
                const [wx, wy] = xformPt(cursorX + cmd[1] * scale, cursorY + cmd[2] * scale);
                dParts += (dParts ? ' ' : '') + `${cmd[0]} ${fmtPx(wx)} ${fmtPx(wy)}`;
              } else if (cmd[0] === 'Q') {
                const [wcx, wcy] = xformPt(cursorX + cmd[1] * scale, cursorY + cmd[2] * scale);
                const [wax, way] = xformPt(cursorX + cmd[3] * scale, cursorY + cmd[4] * scale);
                dParts += (dParts ? ' ' : '') + `Q ${fmtPx(wcx)} ${fmtPx(wcy)} ${fmtPx(wax)} ${fmtPx(way)}`;
              }
            }
            if (dParts) {
              bucket.push(`${dParts} Z`);
            }
          }
        } else {
          // Empty glyph (e.g. space) — preserve advance in runPairs using sentinel -1
          runPairs.push(-1, round2(advPx));
        }
      }
      cursorX += advPx;
    }
    if (font && runHasGlyphOutline && runPairs.length > 0) {
      compactRuns.push([
        currentFontId,
        currentColor,
        round5(scale),
        round2(runStartX),
        round2(runStartY),
        runPairs,
      ]);
    }
    reader.syncBits();
  }

  const plainText = extractedChars.join('').trim();
  const isIdentityMatrix =
    Math.abs(textMatrix.scaleX - 1) < 1e-4 &&
    Math.abs(textMatrix.rotateSkew0) < 1e-4 &&
    Math.abs(textMatrix.rotateSkew1) < 1e-4 &&
    Math.abs(textMatrix.scaleY - 1) < 1e-4 &&
    Math.abs(textMatrix.transX) < 1e-2 &&
    Math.abs(textMatrix.transY) < 1e-2;
  const staticTextDef =
    hasAnyVectorGlyph && compactRuns.length > 0
      ? {
          ...(isIdentityMatrix
            ? {}
            : {
                m: [
                  round5(textMatrix.scaleX),
                  round5(textMatrix.rotateSkew0),
                  round5(textMatrix.rotateSkew1),
                  round5(textMatrix.scaleY),
                  round2(textMatrix.transX),
                  round2(textMatrix.transY),
                ],
              }),
          r: compactRuns,
          ...(plainText ? { alt: plainText.slice(0, 120) } : {}),
        }
      : undefined;

  if (hasAnyVectorGlyph) {
    const primitives: SwfShapePrimitive[] = [];
    const pathEls: string[] = [];
    if (!skipEagerPaths) {
      pathsByColor.forEach((parts, color) => {
        const d = parts.join(' ');
        if (d) {
          primitives.push([d, color, 'none', 0]);
          pathEls.push(`<path d="${d}" fill="${color}" fill-rule="evenodd" stroke="none" />`);
        }
      });
    }
    const ariaAttr = plainText
      ? ` role="img" aria-label="${plainText.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}"`
      : '';
    return {
      id: `swf-statictext-${charId}`,
      charId,
      svg: pathEls.length > 0 ? `<g id="swf-statictext-${charId}"${ariaAttr}>${pathEls.join('')}</g>` : '',
      ...(primitives.length > 0 ? { primitives } : {}),
      ...(staticTextDef ? { staticText: staticTextDef } : {}),
      bbox: { x: bounds.xMin, y: bounds.yMin, w: bounds.width, h: bounds.height },
    };
  }

  // Fallback for device-font DefineText blocks without embedded glyph outlines
  if (plainText) {
    const escapedText = plainText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const [tx, ty] = xformPt(bounds.xMin, bounds.yMin + Math.max(currentTextHeight * 0.8, bounds.height * 0.72));
    return {
      id: `swf-statictext-${charId}`,
      charId,
      svg: `<text id="swf-statictext-${charId}" x="${fmtPx(tx)}" y="${fmtPx(ty)}" fill="${currentColor}" font-size="${Math.max(8, Math.round(currentTextHeight))}" font-family="system-ui, sans-serif">${escapedText}</text>`,
      bbox: { x: bounds.xMin, y: bounds.yMin, w: bounds.width, h: bounds.height },
    };
  }

  return null;
}

export function parseSwfMorphShape(
  reader: BitReader,
  shapeId: number,
  tagVersion: number
): SwfMorphShape {
  const startBounds = reader.readRect();
  const endBounds = reader.readRect();

  if (tagVersion === 2) {
    // DefineMorphShape2 (Tag 84)
    reader.readRect(); // StartEdgeBounds
    reader.readRect(); // EndEdgeBounds
    reader.readUI8();  // Flags
  }

  const offset = reader.readUI32();
  const morphOffsetBase = reader.offset;

  // Read MorphFillStyles
  let fillCount = reader.readUI8();
  if (fillCount === 0xFF) fillCount = reader.readUI16();
  const startFills: string[] = ['none'];
  const endFills: string[] = ['none'];

  for (let f = 0; f < fillCount; f++) {
    const fillType = reader.readUI8();
    if (fillType === 0x00) {
      startFills.push(reader.readRGBA(true));
      endFills.push(reader.readRGBA(true));
    } else if (fillType === 0x10 || fillType === 0x12) {
      reader.readMatrix();
      reader.readMatrix();
      const numGradients = reader.readUI8() & 0x0F;
      let firstColStart = '#38bdf8';
      let firstColEnd = '#818cf8';
      for (let g = 0; g < numGradients; g++) {
        reader.readUI8();
        const cs = reader.readRGBA(true);
        reader.readUI8();
        const ce = reader.readRGBA(true);
        if (g === 0) {
          firstColStart = cs;
          firstColEnd = ce;
        }
      }
      startFills.push(firstColStart);
      endFills.push(firstColEnd);
    } else {
      reader.readUI16();
      reader.readMatrix();
      reader.readMatrix();
      startFills.push('#6366f1');
      endFills.push('#a855f7');
    }
  }

  // Read MorphLineStyles
  let lineCount = reader.readUI8();
  if (lineCount === 0xFF) lineCount = reader.readUI16();
  const startLines: { width: number; color: string }[] = [{ width: 0, color: 'none' }];
  const endLines: { width: number; color: string }[] = [{ width: 0, color: 'none' }];

  for (let l = 0; l < lineCount; l++) {
    const startW = reader.readUI16() / 20;
    const endW = reader.readUI16() / 20;
    if (tagVersion === 2) {
      reader.readUI16(); // LineStyle2 flags
    }
    const startColor = reader.readRGBA(true);
    const endColor = reader.readRGBA(true);
    startLines.push({ width: Math.max(1, startW), color: startColor });
    endLines.push({ width: Math.max(1, endW), color: endColor });
  }

  // Read StartEdges
  reader.syncBits();
  const startNumFillBits = reader.readUBits(4);
  const startNumLineBits = reader.readUBits(4);
  const startEdges = parseShapeRecords(reader, startNumFillBits, startNumLineBits);

  // Jump to EndEdges using offset
  reader.offset = morphOffsetBase + offset;
  reader.syncBits();
  const endNumFillBits = reader.readUBits(4);
  const endNumLineBits = reader.readUBits(4);
  const endEdges = parseShapeRecords(reader, endNumFillBits, endNumLineBits);
  reader.syncBits();

  const startD = startEdges.pathCommands.join(' ') || `M ${startBounds.xMin.toFixed(1)} ${startBounds.yMin.toFixed(1)} h ${startBounds.width.toFixed(1)} v ${startBounds.height.toFixed(1)} h -${startBounds.width.toFixed(1)} Z`;
  const endD = endEdges.pathCommands.join(' ') || `M ${endBounds.xMin.toFixed(1)} ${endBounds.yMin.toFixed(1)} h ${endBounds.width.toFixed(1)} v ${endBounds.height.toFixed(1)} h -${endBounds.width.toFixed(1)} Z`;

  const startFill = startFills[startEdges.curFill0] || (startFills.length > 1 ? startFills[1] : '#38bdf8');
  const endFill = endFills[endEdges.curFill0] || (endFills.length > 1 ? endFills[1] : '#818cf8');
  const stroke = startLines[startEdges.curLine]?.color || 'none';
  const strokeWidth = startLines[startEdges.curLine]?.width || 1;

  const shapeSvg = `<path id="swf-morph-${shapeId}" d="${startD}" fill="${startFill}" stroke="${stroke}" stroke-width="${strokeWidth}" data-morph-end="${endD}" />`;

  return {
    id: `swf-morph-${shapeId}`,
    shapeId,
    startD,
    endD,
    startFill,
    endFill,
    stroke,
    strokeWidth,
    svg: shapeSvg,
    bbox: {
      x: Math.min(startBounds.xMin, endBounds.xMin),
      y: Math.min(startBounds.yMin, endBounds.yMin),
      w: Math.max(startBounds.width, endBounds.width),
      h: Math.max(startBounds.height, endBounds.height)
    }
  };
}
