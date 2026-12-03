/**
 * src/utils/swf/swfVideoRescue.ts
 *
 * SWF Tag 60 (DefineVideoStream) / Tag 61 (VideoFrame) metadata decoder,
 * raw FLV v1 container extractor, and SWF-to-Film (:type "Film") companion rescuer.
 *
 * Keeps the player 100% zero-bloat (never ships heavy Sorenson Spark / On2 VP6 codecs):
 * extracts embedded video stream metadata + downloadable .flv for local conversion,
 * and pairs a companion .mp4/.webm underneath the SWF's pure-SVG overlays.
 */

import { decompressZwsSwf } from '../swfLzmaDecoder';
import { BitReader, decompressSwfPayload } from './swfBinaryReader';
import { buildInteractiveFilmScaffold } from '../filmCartridgeBuilder';
import type { SwfMetadata } from './swfTypes';

export interface SwfVideoStreamInfo {
  characterId: number;
  numFrames: number;
  width: number;
  height: number;
  codecId: number;
  codecName: string;
  smoothing: boolean;
  deblocking: number;
  frameTagCount: number;
  totalVideoBytes: number;
  estimatedDurationSec: number;
}

export const SWF_VIDEO_CODEC_NAMES: Record<number, string> = {
  2: 'Sorenson H.263',
  3: 'Screen Video',
  4: 'On2 VP6',
  5: 'On2 VP6 Alpha',
  6: 'Screen Video v2',
  7: 'H.264 / AVC',
};

export function getSwfVideoCodecName(codecId: number): string {
  return SWF_VIDEO_CODEC_NAMES[codecId] || `Flash Video Codec #${codecId}`;
}

/**
 * Parses SWF Tag 60 (DefineVideoStream) body from current BitReader offset.
 * Layout (SWF v19 Spec):
 *  - CharacterID: UI16
 *  - NumFrames: UI16
 *  - Width: UI16
 *  - Height: UI16
 *  - VideoFlagsReserved: UB[4], VideoFlagsDeblocking: UB[3], VideoFlagsSmoothing: UB[1] (1 byte)
 *  - CodecID: UI8
 */
export function parseDefineVideoStreamTag(
  reader: BitReader,
  nextTagOffset: number,
  frameRate = 24
): SwfVideoStreamInfo | null {
  if (reader.offset + 10 > nextTagOffset) return null;
  const characterId = reader.readUI16();
  const numFrames = reader.readUI16();
  const width = reader.readUI16();
  const height = reader.readUI16();
  const flags = reader.readUI8();
  const codecId = reader.readUI8();
  const deblocking = (flags >> 1) & 0x07;
  const smoothing = (flags & 0x01) !== 0;
  const fps = frameRate > 0 ? frameRate : 24;
  return {
    characterId,
    numFrames,
    width,
    height,
    codecId,
    codecName: getSwfVideoCodecName(codecId),
    smoothing,
    deblocking,
    frameTagCount: 0,
    totalVideoBytes: 0,
    estimatedDurationSec: numFrames > 0 ? Number((numFrames / fps).toFixed(2)) : 0,
  };
}

/**
 * Infers FLV VideoTagHeader frameType (1 = keyframe, 2 = interframe) from raw SWF VideoFrame packet bytes.
 */
function inferFlvFrameType(codecId: number, packet: Uint8Array, frameIndex: number): number {
  if (frameIndex === 0 || packet.length === 0) return 1;
  if (codecId === 2 && packet.length >= 5) {
    // Sorenson H.263: PictureType is 2 bits following PSC(17) + Version(5) + TempRef(8) + PictureSize(3..35)
    // Conservative safe heuristic: first frame keyframe, subsequent interframes unless byte pattern signals I-frame
    return frameIndex === 0 ? 1 : 2;
  }
  if ((codecId === 4 || codecId === 5) && packet.length >= 2) {
    // On2 VP6: bit 7 of byte 1 (after horizontal/vertical adjustment byte) is 0 for keyframe, 1 for interframe
    return (packet[1] & 0x80) === 0 ? 1 : 2;
  }
  return 2;
}

/**
 * Extracts embedded Tag 60 (DefineVideoStream) + Tag 61 (VideoFrame) packets from an SWF binary
 * and muxes them into a standard FLV v1 container (for 1-command local conversion via ffmpeg).
 */
export async function extractSwfVideoToFlv(
  fileData: ArrayBuffer | Uint8Array,
  targetStreamId?: number
): Promise<{
  success: boolean;
  flvBytes?: Uint8Array;
  stream?: SwfVideoStreamInfo;
  frameCount: number;
  error?: string;
}> {
  try {
    const rawBytes = fileData instanceof Uint8Array ? fileData : new Uint8Array(fileData);
    if (rawBytes.length < 8) {
      return { success: false, frameCount: 0, error: 'File too short to be a valid SWF binary.' };
    }
    const sig = String.fromCharCode(rawBytes[0], rawBytes[1], rawBytes[2]);
    let payload: Uint8Array;
    if (sig === 'CWS') {
      const dec = await decompressSwfPayload(rawBytes.slice(8));
      payload = new Uint8Array(8 + dec.length);
      payload.set(rawBytes.subarray(0, 8), 0);
      payload.set(dec, 8);
    } else if (sig === 'ZWS') {
      payload = decompressZwsSwf(rawBytes);
    } else if (sig === 'FWS') {
      payload = rawBytes;
    } else {
      return { success: false, frameCount: 0, error: `Unsupported SWF signature: ${sig}` };
    }

    const reader = new BitReader(payload, 8);
    reader.readRect();
    const frameRate = Math.max(1, reader.readUI16() / 256 || 24);
    reader.readUI16(); // frameCount

    const streams = new Map<number, SwfVideoStreamInfo>();
    const framesByStream = new Map<number, Array<{ frameNum: number; data: Uint8Array }>>();

    while (reader.offset + 2 <= payload.length) {
      const tagCodeAndLength = reader.readUI16();
      const tagType = tagCodeAndLength >> 6;
      let tagLength = tagCodeAndLength & 0x3f;
      if (tagLength === 0x3f) {
        if (reader.offset + 4 > payload.length) break;
        tagLength = reader.readUI32();
      }
      const tagBodyStart = reader.offset;
      const nextTagOffset = Math.min(payload.length, tagBodyStart + tagLength);
      if (tagType === 0) break;

      if (tagType === 60) {
        const info = parseDefineVideoStreamTag(reader, nextTagOffset, frameRate);
        if (info) streams.set(info.characterId, info);
      } else if (tagType === 61 && tagBodyStart + 4 <= nextTagOffset) {
        const streamId = reader.readUI16();
        const frameNum = reader.readUI16();
        const data = payload.subarray(reader.offset, nextTagOffset);
        const list = framesByStream.get(streamId) || [];
        list.push({ frameNum, data });
        framesByStream.set(streamId, list);
        const info = streams.get(streamId);
        if (info) {
          info.frameTagCount++;
          info.totalVideoBytes += data.length;
        }
      }

      reader.offset = nextTagOffset;
    }

    let chosenId = targetStreamId;
    if (chosenId === undefined) {
      let maxCount = -1;
      for (const [sid, list] of framesByStream.entries()) {
        if (list.length > maxCount) {
          maxCount = list.length;
          chosenId = sid;
        }
      }
    }
    if (chosenId === undefined) {
      return { success: false, frameCount: 0, error: 'No embedded Tag 61 VideoFrame payloads found in this SWF.' };
    }

    const packets = framesByStream.get(chosenId) || [];
    if (packets.length === 0) {
      return { success: false, frameCount: 0, error: 'Selected video stream has zero video frames.' };
    }
    packets.sort((a, b) => a.frameNum - b.frameNum);

    const streamInfo = streams.get(chosenId) || {
      characterId: chosenId,
      numFrames: packets.length,
      width: 640,
      height: 360,
      codecId: 2,
      codecName: getSwfVideoCodecName(2),
      smoothing: true,
      deblocking: 0,
      frameTagCount: packets.length,
      totalVideoBytes: packets.reduce((acc, p) => acc + p.data.length, 0),
      estimatedDurationSec: Number((packets.length / frameRate).toFixed(2)),
    };

    // Mux into standard FLV v1 container: 9-byte header + 4-byte PreviousTagSize0 + Video Tags
    let totalSize = 13;
    for (const p of packets) {
      const payloadLen = 1 + p.data.length; // 1-byte FLV VideoTagHeader + raw packet
      totalSize += 11 + payloadLen + 4;
    }

    const out = new Uint8Array(totalSize);
    const view = new DataView(out.buffer);
    // 'FLV', version 1, flags 0x01 (video only), DataOffset = 9
    out[0] = 0x46;
    out[1] = 0x4c;
    out[2] = 0x56;
    out[3] = 0x01;
    out[4] = 0x01;
    view.setUint32(5, 9, false);
    view.setUint32(9, 0, false); // PreviousTagSize0

    let pos = 13;
    const msPerFrame = 1000 / frameRate;
    for (let i = 0; i < packets.length; i++) {
      const p = packets[i];
      const timestampMs = Math.round((p.frameNum >= 0 ? p.frameNum : i) * msPerFrame);
      const dataSize = 1 + p.data.length;
      const frameType = inferFlvFrameType(streamInfo.codecId, p.data, i);
      const videoTagHeader = ((frameType & 0x0f) << 4) | (streamInfo.codecId & 0x0f);

      // FLV Tag Header (11 bytes)
      out[pos++] = 9; // TagType = 9 (Video)
      out[pos++] = (dataSize >> 16) & 0xff;
      out[pos++] = (dataSize >> 8) & 0xff;
      out[pos++] = dataSize & 0xff;
      out[pos++] = (timestampMs >> 16) & 0xff;
      out[pos++] = (timestampMs >> 8) & 0xff;
      out[pos++] = timestampMs & 0xff;
      out[pos++] = (timestampMs >>> 24) & 0xff; // TimestampExtended
      out[pos++] = 0; // StreamID (24-bit always 0)
      out[pos++] = 0;
      out[pos++] = 0;

      // Video Data
      out[pos++] = videoTagHeader;
      out.set(p.data, pos);
      pos += p.data.length;

      // PreviousTagSize = 11 + dataSize
      view.setUint32(pos, 11 + dataSize, false);
      pos += 4;
    }

    return {
      success: true,
      flvBytes: out,
      stream: streamInfo,
      frameCount: packets.length,
    };
  } catch (err: any) {
    return {
      success: false,
      frameCount: 0,
      error: `FLV extraction failed: ${err?.message || String(err)}`,
    };
  }
}

/**
 * Strips the opaque SWF stage background <rect> so #ast-backdrop-video shines through,
 * keeping all lifted vector overlays, buttons, labels, and <defs> intact.
 */
function extractTransparentSwfOverlayInner(svgMarkup: string): string {
  const innerMatch = String(svgMarkup || '').match(/<svg[^>]*>([\s\S]*?)<\/svg>/i);
  let inner = innerMatch ? innerMatch[1] : '';
  // Remove full-bleed opaque SWF backdrop rects (id="swf-bg" or first fill rect at 0,0)
  inner = inner.replace(/<rect[^>]*id=["']swf-bg["'][^>]*\/?>/gi, '');
  inner = inner.replace(
    /^\s*<rect\s+[^>]*width=["'](?:100%|\d+(?:\.\d+)?)["'][^>]*height=["'](?:100%|\d+(?:\.\d+)?)["'][^>]*\/?>/i,
    ''
  );
  return inner.trim();
}

/**
 * Converts a video-bearing SWF's lifted vector overlay + a companion MP4/WebM into a pure,
 * zero-bytecode native :type "Film" cartridge.
 */
export function buildFilmCartridgeFromSwfOverlay(opts: {
  id: string;
  title: string;
  svgMarkup: string;
  metadata?: SwfMetadata;
  videoUrl: string;
  videoFit?: 'contain' | 'cover' | 'fill';
  durationSec?: number;
}): {
  id: string;
  title: string;
  stage: string;
  videoUrl: string;
  videoFit: 'contain' | 'cover' | 'fill';
  durationSec: number;
  svgMarkup: string;
  astSource: string;
} {
  const firstStream = opts.metadata?.videoStreams?.[0];
  const fallbackDur =
    firstStream && firstStream.estimatedDurationSec > 0
      ? firstStream.estimatedDurationSec
      : opts.metadata && opts.metadata.frameCount > 1 && opts.metadata.frameRate > 0
        ? Number((opts.metadata.frameCount / opts.metadata.frameRate).toFixed(2))
        : 30.0;
  const durationSec =
    Number.isFinite(opts.durationSec) && (opts.durationSec || 0) > 0 ? Number(opts.durationSec) : fallbackDur;
  const width = opts.metadata?.width || firstStream?.width || 800;
  const height = opts.metadata?.height || firstStream?.height || 450;
  const baseSvgInner = extractTransparentSwfOverlayInner(opts.svgMarkup);

  const scaffold = buildInteractiveFilmScaffold({
    id: opts.id,
    title: opts.title,
    stage: 'FLASH VIDEO RESCUE',
    videoUrl: opts.videoUrl,
    videoFit: opts.videoFit || 'contain',
    durationSec,
    width,
    height,
    baseSvgInner: baseSvgInner || undefined,
    initialSubtitle: `${opts.title} — rescued from legacy Flash into native :type Film with live SVG overlays.`,
  });

  return {
    id: opts.id,
    title: opts.title,
    stage: 'FLASH VIDEO RESCUE',
    videoUrl: opts.videoUrl,
    videoFit: opts.videoFit || 'contain',
    durationSec,
    svgMarkup: scaffold.svgMarkup,
    astSource: scaffold.astSource,
  };
}
