/**
 * src/utils/swf/swfWrapperUnpacker.ts
 *
 * General-purpose SWF container decompressor and nested-SWF preloader unwrapper.
 * Supports:
 *   1. Direct FWS / CWS (zlib) / ZWS (LZMA) SWF decompression.
 *   2. Raw embedded SWF preloaders (Tag 87 DefineBinaryData beginning with FWS/CWS/ZWS).
 *   3. Zlib-compressed embedded SWF preloaders (Tag 87 DefineBinaryData inflating to FWS/CWS/ZWS).
 *   4. Standard MochiCrypt-packed SWF preloaders (Tag 87 DefineBinaryData with trailing 32-byte
 *      RC4 key over up to 0x20000 bytes + zlib inflate -> inner FWS/CWS/ZWS SWF).
 *
 * Strictly general-purpose (zero title/game-specific selectors or hacks), browser + Node safe,
 * and guarded by thin-wrapper heuristics + size/depth safety caps.
 */

import { decompressZwsSwf } from "../swfLzmaDecoder";
import { BitReader, decompressSwfPayload } from "./swfBinaryReader";
import type { SwfUnwrapInfo } from "./swfTypes";

export type SwfSignature = "FWS" | "CWS" | "ZWS";

export interface DecompressedSwfContainer {
  sig: SwfSignature;
  version: number;
  fileLength: number;
  rawBytes: Uint8Array;
  payload: Uint8Array;
  unwrappedFrom?: SwfUnwrapInfo;
}

const MAX_UNWRAPPED_SWF_BYTES = 48 * 1024 * 1024;
const MAX_UNWRAP_DEPTH = 2;

function readSwfSignature(bytes: Uint8Array): SwfSignature | null {
  if (bytes.length < 8) return null;
  const b0 = bytes[0];
  const b1 = bytes[1];
  const b2 = bytes[2];
  if (b1 !== 0x57 || b2 !== 0x53) return null; // 'W', 'S'
  if (b0 === 0x46) return "FWS";
  if (b0 === 0x43) return "CWS";
  if (b0 === 0x5a) return "ZWS";
  return null;
}

function isPlausibleSwfHeader(bytes: Uint8Array): boolean {
  const sig = readSwfSignature(bytes);
  if (!sig) return false;
  const ver = bytes[3];
  if (ver < 1 || ver > 60) return false;
  const declaredLen =
    (bytes[4] | (bytes[5] << 8) | (bytes[6] << 16) | (bytes[7] << 24)) >>> 0;
  if (declaredLen < 16 || declaredLen > MAX_UNWRAPPED_SWF_BYTES) return false;
  if (sig === "FWS" && bytes.length < 16) return false;
  return true;
}

function isPlausibleZlibHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 6) return false;
  const cmf = bytes[0];
  const flg = bytes[1];
  return (cmf & 0x0f) === 8 && (cmf >> 4) <= 7 && (((cmf << 8) | flg) % 31) === 0;
}

/**
 * Standard MochiCrypt RC4 decryptor (key = trailing 32 bytes, XOR over first min(n, 0x20000) bytes).
 */
function decryptMochiCryptRc4(payload: Uint8Array): Uint8Array | null {
  if (payload.length <= 36) return null;
  const n = payload.length - 32;
  const key = payload.subarray(n, payload.length);
  const out = new Uint8Array(n);
  out.set(payload.subarray(0, n), 0);

  const S = new Uint8Array(256);
  for (let i = 0; i < 256; i++) S[i] = i;
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + S[i] + key[i & 31]) & 255;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
  }

  let i = 0;
  j = 0;
  const limit = Math.min(n, 0x20000);
  for (let k = 0; k < limit; k++) {
    i = (i + 1) & 255;
    j = (j + S[i]) & 255;
    const tmp = S[i];
    S[i] = S[j];
    S[j] = tmp;
    out[k] ^= S[(S[i] + S[j]) & 255];
  }
  return out;
}

export async function decompressSwfContainer(
  rawBytes: Uint8Array
): Promise<DecompressedSwfContainer> {
  if (rawBytes.length < 8) {
    throw new Error("File is too short to be a valid SWF binary (min 8 bytes required).");
  }
  const sig = readSwfSignature(rawBytes);
  if (!sig) {
    const rawSig = String.fromCharCode(rawBytes[0], rawBytes[1], rawBytes[2]);
    throw new Error(
      `Unsupported SWF signature: "${rawSig}". Only FWS, CWS (zlib), or ZWS (LZMA) headers are supported.`
    );
  }
  const version = rawBytes[3];
  const fileLength =
    (rawBytes[4] | (rawBytes[5] << 8) | (rawBytes[6] << 16) | (rawBytes[7] << 24)) >>> 0;

  let payload: Uint8Array;
  if (sig === "CWS") {
    const decompressed = await decompressSwfPayload(rawBytes.slice(8));
    payload = new Uint8Array(8 + decompressed.length);
    payload.set(rawBytes.subarray(0, 8), 0);
    payload.set(decompressed, 8);
  } else if (sig === "ZWS") {
    payload = decompressZwsSwf(rawBytes);
  } else {
    payload = rawBytes;
  }

  return {
    sig,
    version,
    fileLength,
    rawBytes,
    payload,
  };
}

interface BinaryBlobCandidate {
  charId: number;
  bytes: Uint8Array;
}

function scanOuterWrapperSummary(payload: Uint8Array): {
  frameCount: number;
  drawableCount: number;
  documentClass: string;
  symbolByCharId: Map<number, string>;
  binaryBlobs: BinaryBlobCandidate[];
} {
  const reader = new BitReader(payload, 8);
  reader.readRect();
  reader.readUI16(); // frameRate
  const frameCount = reader.readUI16();

  let drawableCount = 0;
  let documentClass = "";
  const symbolByCharId = new Map<number, string>();
  const binaryBlobs: BinaryBlobCandidate[] = [];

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

    if (
      tagType === 2 || tagType === 22 || tagType === 32 || tagType === 83 ||
      tagType === 46 || tagType === 84 ||
      tagType === 39 ||
      tagType === 6 || tagType === 20 || tagType === 21 || tagType === 35 || tagType === 36 || tagType === 90 ||
      tagType === 11 || tagType === 33 || tagType === 37
    ) {
      drawableCount++;
    } else if (tagType === 76 && tagBodyStart + 2 <= nextTagOffset) {
      try {
        const count = reader.readUI16();
        for (let i = 0; i < count && reader.offset < nextTagOffset; i++) {
          const symCharId = reader.readUI16();
          const symName = reader.readString();
          if (symName) {
            symbolByCharId.set(symCharId, symName);
            if (symCharId === 0) documentClass = symName;
          }
        }
      } catch {}
    } else if (tagType === 87 && tagBodyStart + 6 < nextTagOffset) {
      const charId = reader.readUI16();
      reader.readUI32(); // reserved
      const blob = payload.subarray(reader.offset, nextTagOffset);
      if (blob.length >= 64) {
        binaryBlobs.push({ charId, bytes: blob });
      }
    }

    if (nextTagOffset <= tagBodyStart && tagLength > 0) break;
    reader.offset = nextTagOffset;
  }

  return { frameCount, drawableCount, documentClass, symbolByCharId, binaryBlobs };
}

/**
 * Decompresses an SWF container and transparently unwraps nested SWF preloaders
 * (raw embedded SWFs, zlib-embedded SWFs, and standard MochiCrypt RC4+zlib wrappers)
 * up to MAX_UNWRAP_DEPTH levels deep.
 */
export async function unwrapNestedSwfContainer(
  rawBytes: Uint8Array
): Promise<DecompressedSwfContainer> {
  let current = await decompressSwfContainer(rawBytes);
  let unwrappedFrom: SwfUnwrapInfo | undefined;

  for (let depth = 1; depth <= MAX_UNWRAP_DEPTH; depth++) {
    const summary = scanOuterWrapperSummary(current.payload);
    if (summary.binaryBlobs.length === 0) break;

    const isMochiCryptNamed =
      /^mochicrypt\./i.test(summary.documentClass) ||
      Array.from(summary.symbolByCharId.values()).some((s) => /^mochicrypt\./i.test(s));

    const isThinWrapperShell =
      summary.frameCount <= 3 && summary.drawableCount <= 12;

    if (!isMochiCryptNamed && !isThinWrapperShell) break;

    // Inspect largest DefineBinaryData blobs first
    const candidates = summary.binaryBlobs
      .slice()
      .sort((a, b) => b.bytes.length - a.bytes.length);

    let extractedBytes: Uint8Array | null = null;
    let wrapperKind: SwfUnwrapInfo["wrapperKind"] | null = null;
    let matchedCharId = 0;

    for (const cand of candidates) {
      const blob = cand.bytes;
      const ratio = blob.length / Math.max(1, current.payload.length);
      const payloadName = summary.symbolByCharId.get(cand.charId) || "";
      const isNamedMochiPayload = /^mochicrypt\./i.test(payloadName);

      // Guard: unless explicitly MochiCrypt-named, require the embedded blob to represent
      // a substantial share of the outer wrapper (or be >= 16 KB inside a <= 6-drawable shell).
      if (
        !isNamedMochiPayload &&
        !(ratio >= 0.45 || (blob.length >= 16384 && summary.drawableCount <= 6))
      ) {
        continue;
      }

      // Strategy A: Direct raw FWS/CWS/ZWS SWF embedded in DefineBinaryData
      if (isPlausibleSwfHeader(blob)) {
        extractedBytes = blob.slice();
        wrapperKind = "embedded-binary-swf";
        matchedCharId = cand.charId;
        break;
      }

      // Strategy B: Zlib-compressed SWF embedded in DefineBinaryData
      if (isPlausibleZlibHeader(blob)) {
        try {
          const inflated = await decompressSwfPayload(blob);
          if (
            inflated.length <= MAX_UNWRAPPED_SWF_BYTES &&
            isPlausibleSwfHeader(inflated)
          ) {
            extractedBytes = inflated;
            wrapperKind = "zlib-embedded-swf";
            matchedCharId = cand.charId;
            break;
          }
        } catch {}
      }

      // Strategy C: Standard MochiCrypt RC4 (last 32 bytes key, up to 0x20000 bytes) + Zlib inflate
      if (blob.length > 36 && (isMochiCryptNamed || ratio >= 0.5)) {
        const decrypted = decryptMochiCryptRc4(blob);
        if (decrypted && isPlausibleZlibHeader(decrypted)) {
          try {
            const inflated = await decompressSwfPayload(decrypted);
            if (
              inflated.length <= MAX_UNWRAPPED_SWF_BYTES &&
              isPlausibleSwfHeader(inflated)
            ) {
              extractedBytes = inflated;
              wrapperKind = "mochicrypt";
              matchedCharId = cand.charId;
              break;
            }
          } catch {}
        }
      }
    }

    if (!extractedBytes || !wrapperKind) break;

    const inner = await decompressSwfContainer(extractedBytes);
    if (inner.payload.length > MAX_UNWRAPPED_SWF_BYTES) break;

    const payloadClassName = summary.symbolByCharId.get(matchedCharId);
    unwrappedFrom = {
      wrapperKind,
      outerDocumentClass: summary.documentClass || undefined,
      payloadClassName: payloadClassName || undefined,
      outerBytes: unwrappedFrom ? unwrappedFrom.outerBytes : rawBytes.length,
      innerBytes: extractedBytes.length,
      depth,
    };
    current = inner;
  }

  if (unwrappedFrom) {
    current.unwrappedFrom = unwrappedFrom;
  }
  return current;
}
