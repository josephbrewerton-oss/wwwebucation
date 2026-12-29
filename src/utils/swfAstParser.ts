/**
 * src/utils/swfAstParser.ts
 *
 * St Joseph's Educational Media Suite - Legacy SWF to AST Vector Transcompiler (Public Facade)
 * Decodes Adobe Flash / Shockwave Flash (.swf) binary vector files (FWS, CWS, ZWS)
 * into pure W3C SVG geometry + declarative AST S-Expressions and AVM1/AVM2 payloads.
 *
 * Modular architecture under src/utils/swf/:
 *   - swfTypes.ts                 : Shared interfaces & schema constants
 *   - swfBinaryReader.ts          : BitReader, zlib decompression, filters, key/blend helpers
 *   - swfVectorDecoders.ts        : Shapes, Fill/Line tables, Font1-3 glyphs, Text1-2, Morphs
 *   - swfActionAndTagDecoders.ts  : AVM1 DoAction lifter, Clips, Buttons, Sprites, Place, DoABC
 *   - swfIntentLifter.ts          : Static SWF Intent Lifter -> pure native .ast/.astb primitives
 *   - swfStageEmitter.ts          : Pure SVG stage + AST/VM payload synthesis
 *   - swfHeaderCensus.ts          : Fast Stage-1 header & Bucket A-D census scanner
 */

import {
  parseDefineButtonSoundTag,
  parseDefineSoundTag,
  parseStartSoundTag,
  parseStartSound2Tag,
  parseSwfBitmapTag,
  parseSwfJpegTablesTag,
  type SwfSoundDef,
  type SwfStartSoundEvent,
  type SwfBitmapDef,
} from "./swfMediaDecoders";
import {
  putSwfHeaderRecord,
  type SwfHeaderIndexRecord,
} from "../services/dbStore";
import {
  BitReader,
  bytesToBase64,
  decompressSwfPayload,
  parseSwfXmpMetadata,
} from "./swf/swfBinaryReader";
import { unwrapNestedSwfContainer } from "./swf/swfWrapperUnpacker";
import {
  parseDefineFontTag,
  parseDefineTextTag,
  parseSwfMorphShape,
  parseSwfShape,
} from "./swf/swfVectorDecoders";
import {
  applyPlaceToDisplayMap,
  parseDefineButton,
  parseDefineSprite,
  parseDoABC,
  parseDoAction,
  parsePlaceObjectTag,
  resetSymbolicLiftBudget,
} from "./swf/swfActionAndTagDecoders";
import { emitSwfStageAndAst } from "./swf/swfStageEmitter";
import { inspectSwfHeaderAndCensus } from "./swf/swfHeaderCensus";
import {
  buildFilmCartridgeFromSwfOverlay,
  extractSwfVideoToFlv,
  parseDefineVideoStreamTag,
  type SwfVideoStreamInfo,
} from "./swf/swfVideoRescue";
import { liftSwfSoundsMap, type SwfAudioLiftSummary } from "./swf/swfAudioLifter";
import {
  SWF_PARSER_SCHEMA_VERSION,
  type Avm1LiftedStatement,
  type SwfAbcBlock,
  type SwfAbcTraitSummary,
  type SwfActionRecord,
  type SwfBitmapPatternDef,
  type SwfButtonCondAction,
  type SwfButtonDefinition,
  type SwfButtonRecord,
  type SwfCentrifugeReport,
  type SwfCentrifugeVerdict,
  type SwfClipAction,
  type SwfColorTransform,
  type SwfDisplayEntry,
  type SwfEditTextDef,
  type SwfFillDefsCollector,
  type SwfFrameSnapshot,
  type SwfGradientDef,
  type SwfHeaderScanResult,
  type SwfIndexedTranspileResult,
  type SwfIntentDetectedClip,
  type SwfIntentDetectedGrid,
  type SwfIntentLiftMode,
  type SwfIntentLiftReport,
  type SwfKeyBindingSpec,
  type SwfMetadata,
  type SwfMorphShape,
  type SwfRawShapeDef,
  type SwfShapePrimitive,
  type SwfSpriteDefinition,
  type SwfSurfaceFilter,
  type SwfTranspileOptions,
  type SwfTranspileResult,
  type SwfUnwrapInfo,
  type SwfVectorFontDef,
  type SwfXmpMetadata,
} from "./swf/swfTypes";

export {
  SWF_PARSER_SCHEMA_VERSION,
  inspectSwfHeaderAndCensus,
  unwrapNestedSwfContainer,
  extractSwfVideoToFlv,
  buildFilmCartridgeFromSwfOverlay,
  type SwfVideoStreamInfo,
  type SwfAudioLiftSummary,
  type Avm1LiftedStatement,
  type SwfActionRecord,
  type SwfBitmapPatternDef,
  type SwfButtonCondAction,
  type SwfButtonDefinition,
  type SwfButtonRecord,
  type SwfCentrifugeReport,
  type SwfCentrifugeVerdict,
  type SwfClipAction,
  type SwfColorTransform,
  type SwfDisplayEntry,
  type SwfEditTextDef,
  type SwfFrameSnapshot,
  type SwfGradientDef,
  type SwfHeaderScanResult,
  type SwfIndexedTranspileResult,
  type SwfIntentDetectedClip,
  type SwfIntentDetectedGrid,
  type SwfIntentLiftMode,
  type SwfIntentLiftReport,
  type SwfKeyBindingSpec,
  type SwfMetadata,
  type SwfMorphShape,
  type SwfShapePrimitive,
  type SwfSpriteDefinition,
  type SwfSurfaceFilter,
  type SwfTranspileOptions,
  type SwfTranspileResult,
  type SwfUnwrapInfo,
  type SwfXmpMetadata,
};

/**
 * Main Entry Point: Transpiles SWF file binary array into modern SVG + executable AST S-Expressions.
 */
export async function transpileSwfToAst(
  fileData: ArrayBuffer | Uint8Array,
  sceneId = 'imported-swf',
  options?: SwfTranspileOptions
): Promise<SwfTranspileResult> {
  resetSymbolicLiftBudget(25000);
  try {
    const rawBytes = fileData instanceof Uint8Array ? fileData : new Uint8Array(fileData);
    const container = await unwrapNestedSwfContainer(rawBytes);
    const sig = container.sig;
    const version = container.version;
    const fileLength = container.fileLength;
    const payload = container.payload;
    const unwrappedFrom = container.unwrappedFrom;

    const reader = new BitReader(payload, 8);
    const frameRect = reader.readRect();
    const frameRate = reader.readUI16() / 256;
    const frameCount = reader.readUI16();

    let backgroundColor = '#0f172a';
    const shapes: { id: string; charId: number; svg: string; primitives?: SwfShapePrimitive[]; staticText?: any; bbox: { x: number; y: number; w: number; h: number } }[] = [];
    const rawShapes = new Map<number, SwfRawShapeDef>();
    const scalingGrids = new Map<number, [number, number, number, number]>();
    const useLazyShapes =
      options?.lazyShapes === true ||
      (options?.lazyShapes !== false && (payload.length > 64 * 1024 || (frameCount > 1 && payload.length > 32 * 1024)));
    const morphShapes: SwfMorphShape[] = [];
    const sprites = new Map<number, SwfSpriteDefinition>();
    const buttons = new Map<number, SwfButtonDefinition>();
    const pendingButtonSounds = new Map<number, NonNullable<SwfButtonDefinition['sounds']>>();
    const pendingButtonCxforms = new Map<number, SwfColorTransform>();
    const editTexts = new Map<number, SwfEditTextDef>();
    const vectorFonts = new Map<number, SwfVectorFontDef>();
    let staticTextCount = 0;
    const sounds = new Map<number, SwfSoundDef>();
    const startSounds: SwfStartSoundEvent[] = [];
    const bitmaps = new Map<number, SwfBitmapDef>();
    const fillDefsCollector: SwfFillDefsCollector = { gradients: [], patterns: [] };
    let totalSoundBytes = 0;
    let totalBitmapBytes = 0;
    const exportsMap: Record<string, number> = {};
    const initActions: { c: number; b64: string }[] = [];
    const actionBlocks: SwfActionRecord[] = [];
    const labels: { frame: number; name: string }[] = [];

    const activeDisplay = new Map<number, SwfDisplayEntry>();
    const mainDepthGen = new Map<number, number>();
    const timelineFrames: SwfFrameSnapshot[] = [];
    let hasMainTimelineMutations = false;
    let sawFrameMutation = false;
    let isAs3Flag = false;
    let hasDoAbcTag = false;
    let documentClass = '';
    const symbolClassMap: Record<number, string> = {};
    const abcBlocks: SwfAbcBlock[] = [];
    const abcTraits: SwfAbcTraitSummary[] = [];
    const abcSignalSet = new Set<string>();
    let totalAbcBytes = 0;

    let currentFrame = 1;
    let totalTagsParsed = 0;
    const skippedTagIdSet = new Set<number>();
    const bucketErrors = { config: 0, assets: 0, code: 0, display: 0 };
    let scriptLimits: { maxRecursionDepth: number; scriptTimeoutSeconds: number } | undefined;
    let hasXmlMetadata = false;
    let xmpMetadata: SwfXmpMetadata | undefined;
    let binaryDataTagCount = 0;
    let binaryDataBytes = 0;
    const binaryDatas = new Map<number, string>();
    const videoStreamMap = new Map<number, SwfVideoStreamInfo>();
    let usesNetStream = false;
    try {
      const scanCap = Math.min(payload.length, 2 * 1024 * 1024);
      const asciiView = new TextDecoder('latin1').decode(payload.subarray(0, scanCap));
      usesNetStream = /\b(?:NetStream|FLVPlayback)\b/.test(asciiView);
    } catch {}
    let totalBinaryDataCap = 0;
    let streamSoundSeq = 65000;
    let activeStream: {
      fmt: number;
      rate: number;
      s16: number;
      st: number;
      firstFrame: number;
      totalSamples: number;
      latencySeek: number;
      chunks: Uint8Array[];
      totalBytes: number;
    } | null = null;
    const flushActiveSoundStream = () => {
      if (!activeStream || activeStream.chunks.length === 0 || activeStream.totalBytes <= 0) {
        activeStream = null;
        return;
      }
      if (totalSoundBytes + activeStream.totalBytes <= 3 * 1024 * 1024) {
        const extraHdr = activeStream.fmt === 2 ? 2 : 0; // MP3 DefineSound expects 2-byte SeekSamples prefix
        const merged = new Uint8Array(extraHdr + activeStream.totalBytes);
        if (extraHdr === 2) {
          const sk = activeStream.latencySeek & 0xffff;
          merged[0] = sk & 0xff;
          merged[1] = (sk >>> 8) & 0xff;
        }
        let off = extraHdr;
        for (const ch of activeStream.chunks) {
          merged.set(ch, off);
          off += ch.length;
        }
        const streamId = ++streamSoundSeq;
        const sndDef: SwfSoundDef = {
          id: streamId,
          fmt: activeStream.fmt,
          rate: activeStream.rate,
          s16: activeStream.s16,
          st: activeStream.st,
          sc: activeStream.totalSamples,
          b64: bytesToBase64(merged),
        };
        if (activeStream.fmt === 2 && activeStream.latencySeek !== 0) {
          sndDef.seek = activeStream.latencySeek;
        }
        sounds.set(streamId, sndDef);
        startSounds.push({ f: Math.max(1, activeStream.firstFrame), id: streamId, noMult: 1 });
        totalSoundBytes += merged.length;
      }
      activeStream = null;
    };

    const effectiveFileLength = Math.max(1024, fileLength || payload.length);
    let jpegTables: Uint8Array | null = null;

    // Parse SWF tags
    while (reader.offset + 2 <= payload.length) {
      const tagStartOffset = reader.offset;
      const tagCodeAndLength = reader.readUI16();
      const tagType = tagCodeAndLength >> 6;
      let tagLength = tagCodeAndLength & 0x3F;
      if (tagLength === 0x3F) {
        tagLength = reader.readUI32();
      }

      const nextTagOffset = Math.min(payload.length, reader.offset + tagLength);

      if (tagType === 0) {
        break;
      }
      totalTagsParsed++;
      if (tagType === 9) {
        backgroundColor = reader.readRGBA(false);
      } else if (tagType === 14) {
        // DefineSound (Tag 14): PCM / SWF IMA ADPCM / MP3 audio asset
        if (totalSoundBytes < 3 * 1024 * 1024) {
          try {
            const snd = parseDefineSoundTag(payload, reader.offset, nextTagOffset);
            if (snd) {
              sounds.set(snd.id, snd);
              totalSoundBytes += Math.ceil((snd.b64.length * 3) / 4);
            }
          } catch {
            bucketErrors.assets++;
          }
        }
      } else if (tagType === 15) {
        // StartSound (Tag 15): timeline sound trigger
        try {
          const ev = parseStartSoundTag(payload, reader.offset, nextTagOffset, currentFrame);
          if (ev) startSounds.push(ev);
        } catch {
          bucketErrors.display++;
        }
      } else if (tagType === 89) {
        // StartSound2 (Tag 89): AS3 class-name timeline sound trigger
        try {
          const ev = parseStartSound2Tag(payload, reader.offset, nextTagOffset, currentFrame);
          if (ev) startSounds.push(ev);
        } catch {
          bucketErrors.display++;
        }
      } else if (tagType === 18 || tagType === 45) {
        // SoundStreamHead (18) / SoundStreamHead2 (45): stitch timeline streaming audio for native Web Audio decode
        flushActiveSoundStream();
        try {
          if (reader.offset + 4 <= nextTagOffset) {
            reader.readUI8(); // PlaybackSound flags
            const streamFlags = reader.readUI8();
            const fmt = (streamFlags >>> 4) & 0x0f;
            const rateIdx = (streamFlags >>> 2) & 0x03;
            const s16 = (streamFlags >>> 1) & 0x01;
            const st = streamFlags & 0x01;
            reader.readUI16(); // AvgStreamSampleCount
            let latencySeek = 0;
            if (fmt === 2 && reader.offset + 2 <= nextTagOffset) latencySeek = reader.readSI16();
            const rates = [5512, 11025, 22050, 44100];
            if (fmt <= 3) {
              activeStream = {
                fmt,
                rate: rates[rateIdx] || 22050,
                s16,
                st,
                firstFrame: 0,
                totalSamples: 0,
                latencySeek,
                chunks: [],
                totalBytes: 0,
              };
            }
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 19) {
        // SoundStreamBlock (19): append raw frame audio payload to active stitched timeline stream
        if (activeStream && reader.offset < nextTagOffset && activeStream.totalBytes < 1024 * 1024) {
          try {
            let dataStart = reader.offset;
            let blockSamples = 0;
            if (activeStream.fmt === 2) {
              if (dataStart + 4 <= nextTagOffset) {
                blockSamples = payload[dataStart] | (payload[dataStart + 1] << 8);
                dataStart += 4; // skip SampleCount(UI16) + SeekSamples(SI16)
              } else {
                dataStart = nextTagOffset;
              }
            }
            const len = nextTagOffset - dataStart;
            if (len > 0) {
              if (activeStream.firstFrame === 0) activeStream.firstFrame = currentFrame;
              const slice = payload.subarray(dataStart, nextTagOffset);
              activeStream.chunks.push(slice);
              activeStream.totalBytes += len;
              activeStream.totalSamples += blockSamples || Math.round(activeStream.rate / Math.max(1, frameRate || 24));
            }
          } catch {
            bucketErrors.assets++;
          }
        }
      } else if (tagType === 8) {
        // JPEGTables (Tag 8): shared quantization/Huffman tables for Tag 6 DefineBits
        try {
          jpegTables = parseSwfJpegTablesTag(payload, reader.offset, nextTagOffset);
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 6 || tagType === 20 || tagType === 21 || tagType === 35 || tagType === 36 || tagType === 90) {
        // DefineBits (6), DefineBitsLossless (20), DefineBitsJPEG2 (21), DefineBitsJPEG3 (35), DefineBitsLossless2 (36), DefineBitsJPEG4 (90)
        if (totalBitmapBytes < 4 * 1024 * 1024) {
          try {
            const bmp = await parseSwfBitmapTag(
              tagType,
              payload,
              reader.offset,
              nextTagOffset,
              decompressSwfPayload,
              jpegTables
            );
            if (bmp) {
              bitmaps.set(bmp.id, bmp);
              totalBitmapBytes += bmp.uri.length + (bmp.alphaUri ? bmp.alphaUri.length : 0);
            }
          } catch {
            bucketErrors.assets++;
          }
        }
      } else if (tagType === 2 || tagType === 22 || tagType === 32 || tagType === 83) {
        const shapeId = reader.readUI16();
        const tagVer = tagType === 2 ? 1 : (tagType === 22 ? 2 : (tagType === 32 ? 3 : 4));
        if (useLazyShapes) {
          try {
            const shapeBodyStart = reader.offset;
            const shapeBounds = reader.readRect();
            const rawSlice = payload.subarray(shapeBodyStart, nextTagOffset);
            rawShapes.set(shapeId, {
              charId: shapeId,
              tagVer,
              bbox: {
                x: shapeBounds.xMin,
                y: shapeBounds.yMin,
                w: shapeBounds.width,
                h: shapeBounds.height,
              },
              b64: bytesToBase64(rawSlice),
            });
          } catch {
            bucketErrors.assets++;
            shapes.push({
              id: `swf-shape-${shapeId}`,
              charId: shapeId,
              svg: `<g id="swf-shape-${shapeId}" />`,
              bbox: { x: 0, y: 0, w: 0, h: 0 },
            });
          }
        } else {
          try {
            const shape = parseSwfShape(reader, shapeId, tagVer, nextTagOffset, fillDefsCollector);
            shapes.push(shape);
          } catch {
            bucketErrors.assets++;
            shapes.push({
              id: `swf-shape-${shapeId}`,
              charId: shapeId,
              svg: `<g id="swf-shape-${shapeId}" />`,
              bbox: { x: 0, y: 0, w: 0, h: 0 },
            });
          }
        }
      } else if (tagType === 46 || tagType === 84) {
        const shapeId = reader.readUI16();
        const morphVer = tagType === 46 ? 1 : 2;
        try {
          const morph = parseSwfMorphShape(reader, shapeId, morphVer);
          morphShapes.push(morph);
        } catch {
          bucketErrors.assets++;
          morphShapes.push({
            id: `swf-morph-${shapeId}`,
            shapeId,
            startD: 'M 40.0 40.0 L 140.0 40.0 L 140.0 100.0 L 40.0 100.0 Z',
            endD: 'M 60.0 20.0 L 180.0 60.0 L 120.0 120.0 L 20.0 80.0 Z',
            startFill: '#38bdf8',
            endFill: '#818cf8',
            stroke: 'none',
            strokeWidth: 1,
            svg: `<path id="swf-morph-${shapeId}" d="M 40.0 40.0 L 140.0 40.0 L 140.0 100.0 L 40.0 100.0 Z" fill="#38bdf8" stroke="none" data-morph-end="M 60.0 20.0 L 180.0 60.0 L 120.0 120.0 L 20.0 80.0 Z" />`,
            bbox: { x: 40, y: 40, w: 100, h: 60 },
          });
        }
      } else if (tagType === 39) {
        // DefineSprite (Tag 39)
        try {
          const spriteDef = parseDefineSprite(reader, nextTagOffset, version, effectiveFileLength);
          sprites.set(spriteDef.spriteId, spriteDef);
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 7 || tagType === 34) {
        // DefineButton (Tag 7) / DefineButton2 (Tag 34)
        try {
          const btnDef = parseDefineButton(reader, nextTagOffset, tagType === 34, currentFrame, effectiveFileLength);
          const pendingSnd = pendingButtonSounds.get(btnDef.buttonId);
          if (pendingSnd) {
            btnDef.sounds = pendingSnd;
            pendingButtonSounds.delete(btnDef.buttonId);
          }
          const pendingCx = pendingButtonCxforms.get(btnDef.buttonId);
          if (pendingCx) {
            for (const rec of btnDef.records) {
              if (!rec.cxform) rec.cxform = pendingCx;
            }
            pendingButtonCxforms.delete(btnDef.buttonId);
          }
          buttons.set(btnDef.buttonId, btnDef);
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 17) {
        // DefineButtonSound (Tag 17): Up/Over/Down/Release button transition audio
        try {
          const parsedBtnSnd = parseDefineButtonSoundTag(payload, reader.offset, nextTagOffset);
          if (parsedBtnSnd) {
            const targetBtn = buttons.get(parsedBtnSnd.buttonId);
            if (targetBtn) {
              targetBtn.sounds = parsedBtnSnd.sounds;
            } else {
              pendingButtonSounds.set(parsedBtnSnd.buttonId, parsedBtnSnd.sounds);
            }
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 23) {
        // DefineButtonCxform (Tag 23): ColorTransform for DefineButton (Tag 7)
        try {
          if (reader.offset + 2 <= nextTagOffset) {
            const btnId = reader.readUI16();
            const cx = reader.readCXForm(false);
            const targetBtn = buttons.get(btnId);
            if (targetBtn) {
              for (const rec of targetBtn.records) {
                if (!rec.cxform) rec.cxform = cx;
              }
            } else {
              pendingButtonCxforms.set(btnId, cx);
            }
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 69) {
        // FileAttributes (Tag 69): bit 3 (0x08) indicates ActionScript 3.0 (AVM2)
        try {
          const attrFlags = reader.readUI32();
          if ((attrFlags & 0x08) !== 0) isAs3Flag = true;
        } catch {
          bucketErrors.config++;
        }
      } else if (tagType === 65) {
        // ScriptLimits (Tag 65): Bucket A VM recursion & timeout bounds
        try {
          const maxRecursionDepth = reader.readUI16();
          const scriptTimeoutSeconds = reader.readUI16();
          scriptLimits = { maxRecursionDepth, scriptTimeoutSeconds };
        } catch {
          bucketErrors.config++;
        }
      } else if (tagType === 77) {
        // Metadata (Tag 77): Bucket A XMP/RDF XML metadata envelope
        hasXmlMetadata = true;
        try {
          const metaEnd = Math.min(nextTagOffset, reader.offset + 128 * 1024);
          let endPos = metaEnd;
          for (let p = reader.offset; p < metaEnd; p++) {
            if (payload[p] === 0) {
              endPos = p;
              break;
            }
          }
          if (endPos > reader.offset) {
            const xmlBytes = payload.subarray(reader.offset, endPos);
            const xmlStr = typeof TextDecoder !== 'undefined'
              ? new TextDecoder('utf-8', { fatal: false }).decode(xmlBytes)
              : Array.from(xmlBytes).map((b) => String.fromCharCode(b)).join('');
            const parsedMeta = parseSwfXmpMetadata(xmlStr);
            if (parsedMeta) xmpMetadata = parsedMeta;
          }
        } catch {
          bucketErrors.config++;
        }
      } else if (tagType === 87) {
        // DefineBinaryData (Tag 87): embedded AS3 ByteArray / ByteArrayAsset payload
        binaryDataTagCount++;
        try {
          if (reader.offset + 6 <= nextTagOffset) {
            const bdCharId = reader.readUI16();
            reader.readUI32(); // reserved (0)
            const bdLen = Math.max(0, nextTagOffset - reader.offset);
            binaryDataBytes += bdLen;
            if (bdLen > 0 && totalBinaryDataCap + bdLen <= 8 * 1024 * 1024) {
              binaryDatas.set(bdCharId, bytesToBase64(payload.subarray(reader.offset, nextTagOffset)));
              totalBinaryDataCap += bdLen;
            }
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 12 || tagType === 59) {
        // DoAction (12) / DoInitAction (59)
        try {
          const initSpriteId = tagType === 59 ? reader.readUI16() : 0;
          const act = parseDoAction(reader, nextTagOffset, currentFrame, {
            fileLength: effectiveFileLength,
            skipSymbolicLift: tagType === 59,
          });
          if (tagType === 59) {
            if (act.rawBytecodeB64) {
              initActions.push({ c: initSpriteId, b64: act.rawBytecodeB64 });
            }
          } else {
            actionBlocks.push(act);
          }
        } catch {
          bucketErrors.code++;
        }
      } else if (tagType === 56) {
        // ExportAssets (Tag 56): linkage names for attachMovie()
        try {
          const count = reader.readUI16();
          for (let ei = 0; ei < count && reader.offset < nextTagOffset; ei++) {
            const expCharId = reader.readUI16();
            const expName = reader.readString();
            if (expName) exportsMap[expName] = expCharId;
          }
        } catch {
          bucketErrors.code++;
        }
      } else if (tagType === 76) {
        // SymbolClass (Tag 76): AS3 linkage names + Document Class (charId === 0)
        try {
          const count = reader.readUI16();
          for (let si = 0; si < count && reader.offset < nextTagOffset; si++) {
            const symCharId = reader.readUI16();
            const symName = reader.readString();
            if (symName) {
              symbolClassMap[symCharId] = symName;
              if (symCharId === 0) documentClass = symName;
              else exportsMap[symName] = symCharId;
            }
          }
        } catch {
          bucketErrors.code++;
        }
      } else if (tagType === 72 || tagType === 82) {
        // DoABCDefine (72) / DoABC2 (82): ActionScript 3.0 (AVM2) bytecode
        hasDoAbcTag = true;
        try {
          const parsedAbc = parseDoABC(reader, tagType, nextTagOffset, currentFrame);
          actionBlocks.push(parsedAbc.record);
          if (parsedAbc.block && totalAbcBytes + parsedAbc.byteLength <= 2 * 1024 * 1024) {
            abcBlocks.push(parsedAbc.block);
            totalAbcBytes += parsedAbc.byteLength;
          }
          if (parsedAbc.traits.length > 0 && abcTraits.length < 128) {
            for (const tr of parsedAbc.traits) {
              if (abcTraits.length < 128) abcTraits.push(tr);
            }
          }
          if (parsedAbc.signals && parsedAbc.signals.length > 0) {
            for (const sig of parsedAbc.signals) abcSignalSet.add(sig);
          }
        } catch {
          bucketErrors.code++;
        }
      } else if (tagType === 4 || tagType === 26 || tagType === 70) {
        try {
          const placed = parsePlaceObjectTag(reader, tagType, nextTagOffset, version, currentFrame, effectiveFileLength);
          if (placed) {
            applyPlaceToDisplayMap(activeDisplay, placed, mainDepthGen);
            if (currentFrame > 1) sawFrameMutation = true;
          }
        } catch {
          bucketErrors.display++;
        }
      } else if (tagType === 5) {
        reader.readUI16(); // CharacterId
        const depth = reader.readUI16();
        activeDisplay.delete(depth);
        if (currentFrame > 1) sawFrameMutation = true;
      } else if (tagType === 28) {
        // RemoveObject2 (Tag 28)
        const depth = reader.readUI16();
        activeDisplay.delete(depth);
        if (currentFrame > 1) sawFrameMutation = true;
      } else if (tagType === 1) {
        // ShowFrame (Tag 1): reuse previous snapshot Map on unchanged hold frames (zero allocations)
        if (!sawFrameMutation && timelineFrames.length > 0) {
          timelineFrames.push({ frame: currentFrame, entries: timelineFrames[timelineFrames.length - 1].entries });
        } else {
          const snap = new Map<number, SwfDisplayEntry>();
          activeDisplay.forEach((v, k) => snap.set(k, { ...v }));
          timelineFrames.push({ frame: currentFrame, entries: snap });
        }
        if (currentFrame > 1 && sawFrameMutation) hasMainTimelineMutations = true;
        sawFrameMutation = false;
        currentFrame++;
      } else if (tagType === 43) {
        const labelName = reader.readString();
        labels.push({ frame: currentFrame, name: labelName });
      } else if (tagType === 37) {
        // DefineEditText (Tag 37): dynamic/input text fields with live variableName binding
        try {
          const charId = reader.readUI16();
          const bounds = reader.readRect();
          reader.syncBits();
          const flags1 = reader.readUI8();
          const flags2 = reader.readUI8();
          const hasFont = (flags1 & 0x01) !== 0;
          const hasMaxLength = (flags1 & 0x02) !== 0;
          const hasTextColor = (flags1 & 0x04) !== 0;
          const isReadOnly = (flags1 & 0x08) !== 0;
          const isPassword = (flags1 & 0x10) !== 0;
          const isMultiline = (flags1 & 0x20) !== 0;
          const hasText = (flags1 & 0x80) !== 0;
          const hasFontClass = (flags2 & 0x80) !== 0;
          const hasLayout = (flags2 & 0x20) !== 0;
          const hasBorder = (flags2 & 0x08) !== 0;
          const isHtml = (flags2 & 0x02) !== 0;

          let fontSize = 14;
          if (hasFont) {
            reader.readUI16(); // FontID
          }
          if (hasFontClass) {
            reader.readString(); // FontClass
          }
          if (hasFont) {
            const fontHeightTwips = reader.readUI16();
            if (fontHeightTwips > 0) fontSize = Math.max(8, Math.min(96, Math.round(fontHeightTwips / 20)));
          }
          let textColor = '#ffffff';
          if (hasTextColor) {
            textColor = reader.readRGBA(true);
          }
          let maxLength = 0;
          if (hasMaxLength) {
            maxLength = reader.readUI16();
          }
          let align = 0;
          if (hasLayout) {
            align = reader.readUI8();
            reader.readUI16();
            reader.readUI16();
            reader.readUI16();
            reader.readSI16();
          }
          const variableName = reader.readString();
          const initialText = hasText ? reader.readString() : '';
          let plainText = String(initialText ?? '');
          if (isHtml) {
            let prev: string;
            do {
              prev = plainText;
              plainText = plainText.replace(/<[^>]*>/g, '');
            } while (plainText !== prev);
            plainText = plainText.replace(/[<>]/g, '');
          }
          editTexts.set(charId, {
            charId,
            x: Number(bounds.xMin.toFixed(2)),
            y: Number(bounds.yMin.toFixed(2)),
            w: Number(bounds.width.toFixed(2)),
            h: Number(bounds.height.toFixed(2)),
            fontSize,
            color: textColor,
            align,
            varName: variableName || '',
            text: plainText,
            isHtml,
            editable: !isReadOnly,
            password: isPassword,
            multiline: isMultiline,
            border: hasBorder,
            maxLength: maxLength > 0 ? maxLength : undefined,
          });

          if (plainText.trim() || variableName) {
            const anchor = align === 1 ? 'end' : (align === 2 ? 'middle' : 'start');
            const tx = align === 1 ? bounds.xMax : (align === 2 ? (bounds.xMin + bounds.xMax) / 2 : bounds.xMin);
            const ty = bounds.yMin + Math.min(bounds.height, Math.max(fontSize, bounds.height * 0.72));
            const escapedText = plainText.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const varAttr = variableName ? ` data-swf-var="${variableName.replace(/"/g, '&quot;')}"` : '';
            const textSvg = `<text id="swf-text-${charId}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="${textColor}" font-size="${fontSize}" text-anchor="${anchor}" font-family="system-ui, sans-serif" font-weight="600"${varAttr}>${escapedText}</text>`;
            shapes.push({
              id: `swf-text-${charId}`,
              charId,
              svg: textSvg,
              bbox: { x: bounds.xMin, y: bounds.yMin, w: bounds.width, h: bounds.height },
            });
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 10 || tagType === 48 || tagType === 75) {
        // DefineFont (10), DefineFont2 (48), DefineFont3 (75): embedded vector glyph outlines
        try {
          const fontDef = parseDefineFontTag(reader, tagType, nextTagOffset);
          if (fontDef) vectorFonts.set(fontDef.fontId, fontDef);
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 88) {
        // DefineFontName (Tag 88): font display name + copyright metadata for an existing DefineFont2/3
        try {
          if (reader.offset + 2 <= nextTagOffset) {
            const fontId = reader.readUI16();
            const fontName = reader.offset < nextTagOffset ? reader.readString() : '';
            if (reader.offset < nextTagOffset) reader.readString(); // copyright
            const existingFont = vectorFonts.get(fontId);
            if (existingFont && fontName && !existingFont.name) {
              existingFont.name = fontName;
            }
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 11 || tagType === 33) {
        // DefineText (11), DefineText2 (33): static vector text rendered via DefineFont2/3 Bézier paths
        try {
          const staticTextShape = parseDefineTextTag(reader, tagType, nextTagOffset, vectorFonts, useLazyShapes);
          if (staticTextShape) {
            shapes.push(staticTextShape);
            staticTextCount++;
          }
        } catch {
          bucketErrors.assets++;
        }
      } else if (tagType === 60) {
        try {
          const vInfo = parseDefineVideoStreamTag(reader, nextTagOffset, frameRate);
          if (vInfo) videoStreamMap.set(vInfo.characterId, vInfo);
        } catch {
          bucketErrors.assets++;
        }
        skippedTagIdSet.add(tagType);
      } else if (tagType === 61) {
        if (tagStartOffset + 4 <= nextTagOffset && reader.offset + 4 <= nextTagOffset) {
          const streamId = reader.readUI16();
          reader.readUI16(); // frameNum
          const payloadBytes = Math.max(0, nextTagOffset - reader.offset);
          const existing = videoStreamMap.get(streamId);
          if (existing) {
            existing.frameTagCount++;
            existing.totalVideoBytes += payloadBytes;
            if (existing.numFrames === 0) {
              existing.estimatedDurationSec = Number((existing.frameTagCount / (frameRate > 0 ? frameRate : 24)).toFixed(2));
            }
          }
        }
        skippedTagIdSet.add(tagType);
      } else if (tagType === 78) {
        // DefineScalingGrid (Tag 78): 9-slice inner scaling rectangle for crisp vector UI scaling
        try {
          if (reader.offset + 2 <= nextTagOffset) {
            const targetCharId = reader.readUI16();
            const splitter = reader.readRect();
            if (splitter.width > 0 && splitter.height > 0) {
              scalingGrids.set(targetCharId, [
                Number(splitter.xMin.toFixed(2)),
                Number(splitter.yMin.toFixed(2)),
                Number(splitter.width.toFixed(2)),
                Number(splitter.height.toFixed(2)),
              ]);
            }
          }
        } catch {
          bucketErrors.assets++;
        }
      } else {
        skippedTagIdSet.add(tagType);
      }

      if (nextTagOffset <= tagStartOffset) break;
      reader.offset = nextTagOffset;
    }
    flushActiveSoundStream();
    const audioLift =
      sounds.size > 0 && options?.liftAudio !== false
        ? await liftSwfSoundsMap(sounds, {
            minStripBytes: options?.audioLiftMinBytes ?? 2048,
            forceStrip: Boolean(options?.forceLiftAudio),
          })
        : undefined;

    return await emitSwfStageAndAst({
      sceneId,
      audioLift,
      sig: sig as "FWS" | "CWS" | "ZWS",
      version,
      fileLength,
      effectiveFileLength,
      frameRect,
      frameRate,
      frameCount,
      currentFrame,
      backgroundColor,
      shapes,
      rawShapes,
      scalingGrids,
      morphShapes,
      sprites,
      buttons,
      editTexts,
      vectorFonts,
      staticTextCount,
      sounds,
      startSounds,
      bitmaps,
      fillDefsCollector,
      exportsMap,
      initActions,
      actionBlocks,
      labels,
      activeDisplay,
      timelineFrames,
      hasMainTimelineMutations,
      isAs3Flag,
      hasDoAbcTag,
      documentClass,
      symbolClassMap,
      abcBlocks,
      abcTraits,
      abcSignals: abcSignalSet.size > 0 ? Array.from(abcSignalSet) : undefined,
      totalTagsParsed,
      skippedTagIdSet,
      bucketErrors,
      scriptLimits,
      hasXmlMetadata,
      xmpMetadata,
      binaryDataTagCount,
      binaryDataBytes,
      binaryDatas,
      videoStreams: videoStreamMap.size > 0 ? Array.from(videoStreamMap.values()) : undefined,
      usesNetStream,
      unwrappedFrom,
    }, options);
  } catch (err: any) {
    return {
      success: false,
      error: `SWF parsing exception: ${err?.message || String(err)}`,
      svgMarkup: "",
      astSource: "",
    };
  }
}

/**
 * Two-Stage SWF Ingestion Pipeline:
 * Stage 1: Scans SWF header + Bucket A–D tag census and persists the compact SwfHeaderIndexRecord into IndexedDB.
 * Stage 2: Runs full SWF -> SVG + AST transpilation and reconciles deep centrifuge findings (external hooks,
 *          sponsor markers, bucket decode errors) back into the IndexedDB header ledger.
 */
export async function indexSwfHeaderAndTranspile(
  fileData: ArrayBuffer | Uint8Array,
  sceneId = 'imported-swf',
  fileName?: string
): Promise<SwfIndexedTranspileResult> {
  const headerScan = await inspectSwfHeaderAndCensus(fileData, sceneId, fileName);
  let headerRecord = headerScan.record;

  if (headerRecord) {
    await putSwfHeaderRecord(headerRecord);
  }

  const transpileResult = await transpileSwfToAst(fileData, sceneId);

  if (headerRecord && transpileResult.success && transpileResult.metadata?.centrifuge) {
    const deep = transpileResult.metadata.centrifuge;
    const mergedSignals = Array.from(new Set([...headerRecord.signalReasons, ...deep.signalReasons]));
    const mergedSuspects = Array.from(new Set([...headerRecord.suspectReasons, ...deep.suspectReasons]));
    const mergedSludge = Array.from(new Set([...headerRecord.sludgeReasons, ...deep.sludgeReasons]));
    const mergedVerdict: SwfHeaderIndexRecord['verdict'] =
      mergedSludge.length > 0 ? 'reject-low-value' : mergedSuspects.length > 0 ? 'suspect' : 'signal';

    headerRecord = {
      ...headerRecord,
      verdict: mergedVerdict,
      signalReasons: mergedSignals,
      suspectReasons: mergedSuspects,
      sludgeReasons: mergedSludge,
      externalDependencyHits: deep.externalDependencyHits,
      sponsorSignalHits: deep.sponsorSignalHits,
      recommendedAction:
        mergedVerdict === 'reject-low-value'
          ? 'reject-sludge'
          : mergedVerdict === 'suspect'
          ? 'inspect-suspect'
          : transpileResult.metadata?.intentLift?.vmOmitted || headerRecord.executionModel === 'static-vector'
          ? 'upgrade-native-ast'
          : 'run-live-vm',
      upgradeStatus: mergedVerdict === 'reject-low-value' ? 'rejected' : 'transpiled',
      vaultCartridgeId: sceneId,
      updatedAt: Date.now(),
    };
    await putSwfHeaderRecord(headerRecord);
  }

  return {
    headerScan,
    headerRecord,
    transpileResult,
  };
}
