/**
 * src/utils/swf/swfVmPayloadBuilder.ts
 *
 * Serializes compact, deduplicated AVM1/AVM2 VM program payloads (`(:swf-vm ...)`)
 * with bytecode interning, ClipActions interning, hold-frame dedup, and optional
 * gzip compression. Extracted from swfStageEmitter.ts for modular clarity.
 */

import type { SwfSoundDef } from "../swfMediaDecoders";
import {
  bytesToBase64,
  compressGzipUtf8,
  domKeyFromDomCode,
  utf8ToBase64,
} from "./swfBinaryReader";
import { formatNum } from "./swfStageSvgHelpers";
import type {
  SwfClipAction,
  SwfDisplayEntry,
  SwfFrameSnapshot,
  SwfKeyBindingSpec,
  SwfMatrix,
  SwfParsedStageContext,
  SwfShapePrimitive,
  SwfTranspileOptions,
} from "./swfTypes";

export interface SwfVmPayloadInput {
  ctx: SwfParsedStageContext;
  options?: SwfTranspileOptions;
  width: number;
  height: number;
  isActionScript3: boolean;
  hasAvm1Bytecode: boolean;
  isDynamicSwf: boolean;
  omitSwfVm: boolean;
  nativeFps: number;
  totalFrames: number;
  entryFrame: number;
  strippedPreloaderFrames: number;
  cachedShapeDefCount: number;
  allUsedKeys: Map<number, SwfKeyBindingSpec>;
}

export interface SwfVmPayloadResult {
  swfVmAst: string;
  vmCompressed: boolean;
}

export async function buildSwfVmPayloadAst(
  input: SwfVmPayloadInput
): Promise<SwfVmPayloadResult> {
  const {
    ctx,
    options,
    width,
    height,
    isActionScript3,
    hasAvm1Bytecode,
    isDynamicSwf,
    omitSwfVm,
    nativeFps,
    totalFrames,
    entryFrame,
    strippedPreloaderFrames,
    cachedShapeDefCount,
    allUsedKeys,
  } = input;

  const {
    version,
    backgroundColor,
    effectiveFileLength,
    abcBlocks,
    abcTraits,
    documentClass,
    symbolClassMap,
    rawShapes = new Map(),
    shapes,
    morphShapes,
    vectorFonts,
    editTexts,
    sprites,
    buttons,
    sounds,
    startSounds,
    bitmaps,
    binaryDatas,
    scalingGrids = new Map(),
    fillDefsCollector,
    exportsMap,
    labels,
    initActions,
    actionBlocks,
    timelineFrames,
    totalTagsParsed,
    skippedTagIdSet,
  } = ctx;

  const hasAvm1Content =
    !omitSwfVm &&
    (isDynamicSwf ||
      hasAvm1Bytecode ||
      isActionScript3 ||
      abcBlocks.length > 0 ||
      rawShapes.size > 0 ||
      sprites.size > 0 ||
      buttons.size > 0 ||
      editTexts.size > 0 ||
      sounds.size > 0 ||
      startSounds.length > 0 ||
      Object.keys(exportsMap).length > 0 ||
      timelineFrames.length > 1);

  if (!hasAvm1Content) {
    return { swfVmAst: '', vmCompressed: false };
  }

  const compactMat = (m?: SwfMatrix | null): number[] | undefined => {
    if (!m) return undefined;
    const arr = [
      Number(formatNum(m.scaleX)),
      Number(formatNum(m.rotateSkew0)),
      Number(formatNum(m.rotateSkew1)),
      Number(formatNum(m.scaleY)),
      Number(formatNum(m.transX)),
      Number(formatNum(m.transY)),
    ];
    if (arr[0] === 1 && arr[1] === 0 && arr[2] === 0 && arr[3] === 1 && arr[4] === 0 && arr[5] === 0) {
      return undefined;
    }
    return arr;
  };

  // Deduplicated AVM1 bytecode pool (eliminates repeating multi-KB ActionScript blocks across frames/clips)
  const vmBytecodePool: string[] = [];
  const vmBytecodeIndex = new Map<string, number>();
  const internBytecode = (b64: string): number => {
    const hit = vmBytecodeIndex.get(b64);
    if (hit !== undefined) return hit;
    const idx = vmBytecodePool.length;
    vmBytecodePool.push(b64);
    vmBytecodeIndex.set(b64, idx);
    return idx;
  };

  // Deduplicated ClipActions table (prevents duplicating clipActions on every frame a clip remains on stage)
  const vmClipActionTable: any[][] = [];
  const vmClipActionIndex = new Map<string, number>();
  const internClipActions = (clipActions: SwfClipAction[]): number | undefined => {
    const cas: any[] = [];
    for (let i = 0; i < clipActions.length; i++) {
      const ca = clipActions[i];
      if (ca.actionRecord && ca.actionRecord.rawBytecodeB64) {
        const o: any = { f: ca.eventFlags || 0, bi: internBytecode(ca.actionRecord.rawBytecodeB64) };
        if (ca.keyCode !== undefined) o.k = ca.keyCode;
        cas.push(o);
      }
    }
    if (cas.length === 0) return undefined;
    const key = JSON.stringify(cas);
    const hit = vmClipActionIndex.get(key);
    if (hit !== undefined) return hit;
    const idx = vmClipActionTable.length;
    vmClipActionTable.push(cas);
    vmClipActionIndex.set(key, idx);
    return idx;
  };

  const serializeFrameList = (frameSnaps: SwfFrameSnapshot[], count: number) => {
    const snapByFrame = new Map<number, SwfFrameSnapshot>();
    let maxSnapFrame = 1;
    for (let si = 0; si < frameSnaps.length; si++) {
      const s = frameSnaps[si];
      snapByFrame.set(s.frame, s);
      if (s.frame > maxSnapFrame) maxSnapFrame = s.frame;
    }
    const fallbackSnap = frameSnaps[frameSnaps.length - 1];
    const limit = Math.min(Math.max(1, count), Math.max(1, maxSnapFrame), 2400);
    const out: any[] = [];
    let prevJson = '';
    let prevEntriesMap: Map<number, SwfDisplayEntry> | null = null;
    for (let f = 1; f <= limit; f++) {
      const snap = snapByFrame.get(f) || fallbackSnap;
      if (!snap) {
        if (f > 1 && prevJson === '[]') {
          out.push('=');
        } else {
          prevJson = '[]';
          prevEntriesMap = null;
          out.push([]);
        }
        continue;
      }
      if (f > 1 && prevEntriesMap !== null && snap.entries === prevEntriesMap) {
        // Instant O(1) hold-frame dedup (same Map reference -> zero serialization cost!)
        out.push('=');
        continue;
      }
      const entries: any[] = [];
      const sortedDepths = Array.from(snap.entries.keys()).sort((a, b) => a - b);
      for (const d of sortedDepths) {
        const e = snap.entries.get(d)!;
        const item: any = { d, c: e.characterId };
        const cm = compactMat(e.matrix);
        if (cm) item.m = cm;
        if (e.cxform) {
          if (Math.abs(e.cxform.alpha - 1) > 0.001) {
            item.a = Number(formatNum(e.cxform.alpha));
          }
          const hasRgbTransform =
            e.cxform.rMult !== 256 ||
            e.cxform.gMult !== 256 ||
            e.cxform.bMult !== 256 ||
            e.cxform.rAdd !== 0 ||
            e.cxform.gAdd !== 0 ||
            e.cxform.bAdd !== 0;
          if (hasRgbTransform) {
            item.cx = [
              e.cxform.rMult,
              e.cxform.gMult,
              e.cxform.bMult,
              e.cxform.aMult,
              e.cxform.rAdd,
              e.cxform.gAdd,
              e.cxform.bAdd,
              e.cxform.aAdd,
            ];
          }
        }
        if (e.filters && e.filters.length > 0) item.fl = e.filters;
        if (e.blendMode && e.blendMode > 1) item.bm = e.blendMode;
        if (e.visible === false) item.vis = 0;
        if (e.name) item.n = e.name;
        if (e.clipDepth && e.clipDepth > d) item.cd = e.clipDepth;
        if (e.ratio !== undefined && e.ratio > 0) item.r = e.ratio;
        if (e.placementGen && e.placementGen > 0) item.g = e.placementGen;
        if (e.clipActions && e.clipActions.length > 0) {
          const ci = internClipActions(e.clipActions);
          if (ci !== undefined) item.ci = ci;
        }
        entries.push(item);
      }
      prevEntriesMap = snap.entries;
      const frameJson = JSON.stringify(entries);
      if (f > 1 && frameJson === prevJson) {
        // Identical hold frame marker -> decoded to direct shared array reference in AVM1MovieClip
        out.push('=');
      } else {
        prevJson = frameJson;
        out.push(entries);
      }
    }
    return out;
  };

  const vmShapes: Record<number, { p?: SwfShapePrimitive[]; tx?: any; svg?: string; bb: number[] }> = {};
  const usedFontGlyphs = new Map<number, Set<number>>();
  for (const s of shapes) {
    if (!editTexts.has(s.charId)) {
      const bb = [
        Number(formatNum(s.bbox.x)),
        Number(formatNum(s.bbox.y)),
        Number(formatNum(s.bbox.w)),
        Number(formatNum(s.bbox.h)),
      ];
      if (s.staticText && s.staticText.r && s.staticText.r.length > 0) {
        vmShapes[s.charId] = { tx: s.staticText, bb };
        for (const run of s.staticText.r) {
          const fontId = run[0];
          const pairs = run[5];
          let glyphSet = usedFontGlyphs.get(fontId);
          if (!glyphSet) {
            glyphSet = new Set<number>();
            usedFontGlyphs.set(fontId, glyphSet);
          }
          for (let pi = 0; pi + 1 < pairs.length; pi += 2) {
            const gIdx = pairs[pi];
            if (gIdx >= 0) glyphSet.add(gIdx);
          }
        }
      } else if (s.primitives) {
        vmShapes[s.charId] = { p: s.primitives, bb };
      } else {
        vmShapes[s.charId] = { svg: s.svg, bb };
      }
    }
  }

  const vmFontGlyphs: Record<number, Record<number, string>> = {};
  const fmtGlyphCoord = (v: number): string => String(Math.round(v * 10) / 10);
  usedFontGlyphs.forEach((glyphIndices, fontId) => {
    const fontDef = vectorFonts.get(fontId);
    if (!fontDef) return;
    const gMap: Record<number, string> = {};
    glyphIndices.forEach((gIdx) => {
      const cmds = fontDef.glyphs[gIdx];
      if (!cmds || cmds.length === 0) return;
      let d = '';
      for (let ci = 0; ci < cmds.length; ci++) {
        const cmd = cmds[ci];
        if (cmd[0] === 'M' || cmd[0] === 'L') {
          d += (d ? ' ' : '') + `${cmd[0]} ${fmtGlyphCoord(cmd[1])} ${fmtGlyphCoord(cmd[2])}`;
        } else if (cmd[0] === 'Q') {
          d += (d ? ' ' : '') + `Q ${fmtGlyphCoord(cmd[1])} ${fmtGlyphCoord(cmd[2])} ${fmtGlyphCoord(cmd[3])} ${fmtGlyphCoord(cmd[4])}`;
        }
      }
      if (d) gMap[gIdx] = d;
    });
    if (Object.keys(gMap).length > 0) {
      vmFontGlyphs[fontId] = gMap;
    }
  });

  const vmMorphs: Record<number, any> = {};
  for (const m of morphShapes) {
    vmMorphs[m.shapeId] = {
      s: m.startD,
      e: m.endD,
      sf: m.startFill,
      ef: m.endFill,
      st: m.stroke,
      sw: m.strokeWidth,
      bb: [
        Number(formatNum(m.bbox.x)),
        Number(formatNum(m.bbox.y)),
        Number(formatNum(m.bbox.w)),
        Number(formatNum(m.bbox.h)),
      ],
    };
  }

  const vmEditTexts: Record<number, any> = {};
  editTexts.forEach((et, cid) => {
    const o: any = {
      x: et.x,
      y: et.y,
      w: et.w,
      h: et.h,
      fs: et.fontSize,
      col: et.color,
      al: et.align,
      v: et.varName,
      t: et.text,
      html: et.isHtml ? 1 : 0,
    };
    if (et.editable) o.ed = 1;
    if (et.password) o.pw = 1;
    if (et.multiline) o.ml = 1;
    if (et.border) o.bd = 1;
    if (et.maxLength) o.mx = et.maxLength;
    vmEditTexts[cid] = o;
  });

  const vmButtons: Record<number, any> = {};
  buttons.forEach((btn, bid) => {
    const bObj: any = {
      r: btn.records.map((rec) => {
        const o: any = { s: rec.states, c: rec.characterId, d: rec.depth };
        const cm = compactMat(rec.matrix);
        if (cm) o.m = cm;
        if (rec.cxform) {
          if (Math.abs(rec.cxform.alpha - 1) > 0.001) o.a = Number(formatNum(rec.cxform.alpha));
          const hasRgbTransform =
            rec.cxform.rMult !== 256 ||
            rec.cxform.gMult !== 256 ||
            rec.cxform.bMult !== 256 ||
            rec.cxform.rAdd !== 0 ||
            rec.cxform.gAdd !== 0 ||
            rec.cxform.bAdd !== 0;
          if (hasRgbTransform) {
            o.cx = [
              rec.cxform.rMult,
              rec.cxform.gMult,
              rec.cxform.bMult,
              rec.cxform.aMult,
              rec.cxform.rAdd,
              rec.cxform.gAdd,
              rec.cxform.bAdd,
              rec.cxform.aAdd,
            ];
          }
        }
        if (rec.filters && rec.filters.length > 0) o.fl = rec.filters;
        if (rec.blendMode && rec.blendMode > 1) o.bm = rec.blendMode;
        return o;
      }),
      a: btn.actions
        .filter((a) => a.actionRecord && a.actionRecord.rawBytecodeB64)
        .map((a) => ({ f: a.conditionFlags, k: a.keyCode || 0, bi: internBytecode(a.actionRecord.rawBytecodeB64!) })),
    };
    if (btn.sounds && Object.keys(btn.sounds).length > 0) {
      bObj.snd = btn.sounds;
    }
    vmButtons[bid] = bObj;
  });

  const vmSprites: Record<number, any> = {};
  sprites.forEach((sp, sid) => {
    const spObj: any = {
      fc: sp.frameCount,
      l: sp.labels,
      fr: serializeFrameList(sp.frames, sp.frameCount),
      ac: sp.actions
        .filter((a) => Boolean(a.rawBytecodeB64))
        .map((a) => ({ f: a.frame, bi: internBytecode(a.rawBytecodeB64!) })),
    };
    if (sp.sounds && sp.sounds.length > 0) spObj.sf = sp.sounds;
    vmSprites[sid] = spObj;
  });

  const vmInitActions = initActions.map((ia) => ({
    c: ia.c,
    bi: internBytecode(ia.b64),
  }));

  const vmMainActions = actionBlocks
    .filter((a) => Boolean(a.rawBytecodeB64))
    .map((a) => ({ f: a.frame, bi: internBytecode(a.rawBytecodeB64!) }));

  const vmProgram: Record<string, any> = {
    v: 2,
    swfVer: version,
    w: width,
    h: height,
    fps: nativeFps,
    bg: backgroundColor,
    fl: effectiveFileLength,
    fc: totalFrames,
    ef: entryFrame,
    ps: strippedPreloaderFrames > 0 ? 1 : 0,
    as3: isActionScript3 ? 1 : 0,
    exp: exportsMap,
    l: labels,
    bc: vmBytecodePool,
    cat: vmClipActionTable,
    sh: vmShapes,
    mo: vmMorphs,
    et: vmEditTexts,
    bt: vmButtons,
    sp: vmSprites,
    ia: vmInitActions,
    fr: serializeFrameList(timelineFrames, totalFrames),
    ac: vmMainActions,
  };

  if (sounds.size > 0) {
    const vmSounds: Record<number, SwfSoundDef> = {};
    sounds.forEach((s, id) => { vmSounds[id] = s; });
    vmProgram.sn = vmSounds;
  }
  if (startSounds.length > 0) vmProgram.sf = startSounds;
  if (bitmaps.size > 0) {
    const vmBitmaps: Record<number, { w?: number; h?: number; u: string; a?: string }> = {};
    bitmaps.forEach((b, id) => {
      const entry: { w?: number; h?: number; u: string; a?: string } = { w: b.w, h: b.h, u: b.uri };
      if (b.alphaUri) entry.a = b.alphaUri;
      vmBitmaps[id] = entry;
    });
    vmProgram.bm = vmBitmaps;
  }
  if (binaryDatas.size > 0) {
    const vmBinaryData: Record<number, string> = {};
    binaryDatas.forEach((b64, id) => { vmBinaryData[id] = b64; });
    vmProgram.bd = vmBinaryData;
  }
  if (fillDefsCollector.gradients.length > 0) vmProgram.gr = fillDefsCollector.gradients;
  if (fillDefsCollector.patterns.length > 0) vmProgram.bp = fillDefsCollector.patterns;
  const skippedTagIdsList = Array.from(skippedTagIdSet).sort((a, b) => a - b);
  vmProgram.dbg = {
    tt: totalTagsParsed,
    ds: cachedShapeDefCount,
    sk: skippedTagIdsList,
  };
  if (allUsedKeys.size > 0) {
    vmProgram.kb = Array.from(allUsedKeys.values()).map((spec) => ({
      code: spec.domCode,
      key: domKeyFromDomCode(spec.domCode),
      fk: spec.keyCode,
      v: spec.varName,
    }));
  }
  if (rawShapes.size > 0) {
    const vmRawShapes: Record<number, { v: number; bb: number[]; b64: string }> = {};
    rawShapes.forEach((rs, cid) => {
      if (!editTexts.has(cid)) {
        vmRawShapes[cid] = {
          v: rs.tagVer,
          bb: [
            Number(formatNum(rs.bbox.x)),
            Number(formatNum(rs.bbox.y)),
            Number(formatNum(rs.bbox.w)),
            Number(formatNum(rs.bbox.h)),
          ],
          b64: rs.b64,
        };
      }
    });
    if (Object.keys(vmRawShapes).length > 0) vmProgram.rsh = vmRawShapes;
  }
  if (Object.keys(vmFontGlyphs).length > 0) {
    vmProgram.fg = vmFontGlyphs;
  }
  if (scalingGrids.size > 0) {
    const vmScale9: Record<number, [number, number, number, number]> = {};
    scalingGrids.forEach((grid, cid) => {
      vmScale9[cid] = grid;
    });
    vmProgram.s9 = vmScale9;
  }
  if (documentClass) vmProgram.dc = documentClass;
  if (Object.keys(symbolClassMap).length > 0) vmProgram.sym = symbolClassMap;
  if (abcBlocks.length > 0) vmProgram.abc = abcBlocks;
  if (abcTraits.length > 0) vmProgram.traits = abcTraits;

  const vmJson = JSON.stringify(vmProgram);
  const shouldCompressVm =
    options?.compressVmPayload === true ||
    (options?.compressVmPayload !== false && vmJson.length > 65536);
  let vmPayloadStr = '';
  let vmCompressed = false;
  if (shouldCompressVm) {
    const gzBytes = await compressGzipUtf8(vmJson);
    if (gzBytes && gzBytes.length > 0 && (options?.compressVmPayload === true || gzBytes.length + 3 < vmJson.length)) {
      vmPayloadStr = `gz:${bytesToBase64(gzBytes)}`;
      vmCompressed = true;
    }
  }
  if (!vmPayloadStr) {
    vmPayloadStr = utf8ToBase64(vmJson);
  }
  return {
    swfVmAst: `\n  (:swf-vm "${vmPayloadStr}")\n`,
    vmCompressed,
  };
}
