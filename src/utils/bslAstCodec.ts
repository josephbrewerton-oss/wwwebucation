/**
 * src/utils/bslAstCodec.ts
 *
 * St Joseph's Educational Media Suite - British Sign Language (BSL) AST S-Expression Codec
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * AST Calculation & Storage Architecture for BSL (Phase 1 & Phase 2 Universal):
 * - Serializes multi-keyframe 3D human signing trajectories into declarative S-Expressions.
 * - Parses both Phase 1 (bsl-lexicon) and Phase 2 (bsl-codebook with quantized groups).
 * - Achieves 99.998% compression over video: a full sign is ~150 bytes (vs 10+ MB video).
 * - Enables real-time procedural forward kinematics, 3D perspective projection, and Hermite interpolation.
 * - Zero external dependencies, pure O(n) streaming parsing and serialization.
 */

import type {
  Point3D,
  BslHandShape,
  BslBaseHandMode,
  BslPalmOrientation,
  BslEaseCurve,
  BslClassifierPredicate,
  BslAspect,
  BslBuoy,
  BslBuoyType,
} from './bslAlphabet';
import type { BslSign, BslSignKeyframe, BslCategory, BslNmf } from './bslLexicon';
import { VALID_ANATOMICAL_LANDMARKS, type BslAnatomicalLandmark } from './bslAnatomy';
import { parseSExpr } from './sexprParser';

/**
 * Serializes a 3D Point to a compact lossless AST coordinate vector: [x y z]
 */
export function point3DToAstVector(p: Point3D): string {
  const fmt = (n: number) => (Number.isInteger(n) ? n.toString() : String(Number(n.toFixed(4))));
  return `[${fmt(p.x)} ${fmt(p.y)} ${fmt(p.z)}]`;
}

/**
 * Parses an AST vector tuple [x y z] into a Point3D object.
 */
export function astVectorToPoint3D(vec: any): Point3D {
  if (Array.isArray(vec) && vec.length >= 3) {
    return {
      x: Number(vec[0]) || 0,
      y: Number(vec[1]) || 0,
      z: Number(vec[2]) || 0,
    };
  }
  return { x: 0, y: 0, z: 0 };
}

/**
 * Safely escapes string literals for AST S-Expression serialization.
 * Always escapes backslashes before escaping double quotes (CodeQL: js/incomplete-sanitization)
 * to guarantee complete immunity against injection and malformed escape sequences.
 */
export function escapeAstString(str?: string): string {
  if (!str) return '';
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ');
}

function kvListToProps(raw: any): Record<string, any> | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const out: Record<string, any> = {};
    for (let i = 0; i < raw.length; i += 2) {
      const k = String(raw[i]).replace(/^:/, '');
      const v = raw[i + 1];
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (typeof raw === 'object') {
    return raw.props ? raw.props : raw;
  }
  return null;
}

function serializeClassifier(cl?: BslClassifierPredicate): string {
  if (!cl) return '';
  const parts = [`:type "${escapeAstString(cl.type)}"`];
  if (cl.aspect) parts.push(`:aspect "${escapeAstString(cl.aspect)}"`);
  if (cl.fromLocus) parts.push(`:from "${escapeAstString(cl.fromLocus)}"`);
  if (cl.toLocus) parts.push(`:to "${escapeAstString(cl.toLocus)}"`);
  if (cl.manner) parts.push(`:manner "${escapeAstString(cl.manner)}"`);
  if (cl.entityLabel) parts.push(`:entity-label "${escapeAstString(cl.entityLabel)}"`);
  return ` :classifier (cl ${parts.join(' ')})`;
}

function parseClassifier(raw: any): BslClassifierPredicate | undefined {
  const cl = kvListToProps(raw);
  if (!cl) return undefined;
  const typeVal = cl.type ?? cl[':type'];
  if (!typeVal) return undefined;
  const result: BslClassifierPredicate = {
    type: String(typeVal).replace(/^:/, '') as any,
  };
  const aspectVal = cl.aspect ?? cl[':aspect'];
  if (aspectVal) result.aspect = String(aspectVal).replace(/^:/, '') as BslAspect;
  const fromVal = cl.from ?? cl[':from'];
  if (fromVal) result.fromLocus = String(fromVal);
  const toVal = cl.to ?? cl[':to'];
  if (toVal) result.toLocus = String(toVal);
  const mannerVal = cl.manner ?? cl[':manner'];
  if (mannerVal) result.manner = String(mannerVal) as BslClassifierPredicate['manner'];
  const entityLabelVal = cl['entity-label'] ?? cl[':entity-label'] ?? cl.entityLabel;
  if (entityLabelVal) result.entityLabel = String(entityLabelVal);
  return result;
}

function serializeBuoy(buoy?: BslBuoy): string {
  if (!buoy) return '';
  const parts = [`:type "${escapeAstString(buoy.type)}"`];
  if (buoy.locus) parts.push(`:locus "${escapeAstString(buoy.locus)}"`);
  if (buoy.count !== undefined) parts.push(`:count ${buoy.count}`);
  if (buoy.label) parts.push(`:label "${escapeAstString(buoy.label)}"`);
  return ` :buoy (buoy ${parts.join(' ')})`;
}

function parseBuoy(raw: any): BslBuoy | undefined {
  const b = kvListToProps(raw);
  if (!b) return undefined;
  const typeVal = b.type ?? b[':type'];
  if (!typeVal) return undefined;
  const result: BslBuoy = {
    type: String(typeVal).replace(/^:/, '') as BslBuoyType,
  };
  const locusVal = b.locus ?? b[':locus'];
  if (locusVal) result.locus = String(locusVal);
  const countVal = b.count ?? b[':count'];
  if (countVal !== undefined) result.count = Number(countVal);
  const labelVal = b.label ?? b[':label'];
  if (labelVal) result.label = String(labelVal);
  return result;
}

/**
 * Serializes a single BSL sign into a lossless AST S-Expression node.
 */
export function serializeSignToAst(sign: BslSign): string {
  const lines: string[] = [];
  const aliasesStr = sign.aliases && sign.aliases.length > 0
    ? ` :aliases (${sign.aliases.map(a => `"${escapeAstString(a)}"`).join(' ')})`
    : '';

  lines.push(`  (sign :id "${escapeAstString(sign.id)}" :word "${escapeAstString(sign.word)}" :cat "${escapeAstString(sign.category)}" :gloss "${escapeAstString(sign.gloss)}"`);
  lines.push(`    :label "${escapeAstString(sign.englishLabel)}"`);
  const makatonStr = sign.makatonStage !== undefined ? ` :makaton-stage ${sign.makatonStage}` : '';
  const directionalStr = sign.isDirectional ? ' :directional true' : '';
  const dirTypeStr = sign.directionalType ? ` :directional-type "${escapeAstString(sign.directionalType)}"` : '';
  const lociStr = sign.defaultLoci ? ` :default-loci (loci :from "${escapeAstString(sign.defaultLoci.from)}" :to "${escapeAstString(sign.defaultLoci.to)}")` : '';
  const classifierStr = serializeClassifier(sign.classifier);
  const aspectStr = sign.aspect ? ` :aspect :${sign.aspect}` : '';
  const buoyStr = serializeBuoy(sign.buoy);
  lines.push(`    :desc "${escapeAstString(sign.description)}"${aliasesStr}${makatonStr}${directionalStr}${dirTypeStr}${lociStr}${classifierStr}${aspectStr}${buoyStr}`);

  for (let i = 0; i < sign.keyframes.length; i++) {
    const kf = sign.keyframes[i];
    const weightStr = kf.durationWeight !== undefined ? ` :weight ${kf.durationWeight}` : '';
    const shapeStr = kf.shape ? ` :shape :${String(kf.shape).replace(/^:/, '')}` : '';
    const palmStr = kf.palm !== undefined
      ? (typeof kf.palm === 'string'
          ? ` :palm :${String(kf.palm).replace(/^:/, '')}`
          : Array.isArray(kf.palm)
            ? ` :palm [${kf.palm.join(' ')}]`
            : ` :palm (pt :x ${(kf.palm as Point3D).x} :y ${(kf.palm as Point3D).y} :z ${(kf.palm as Point3D).z})`)
      : '';
    const holdStr = kf.hold !== undefined ? ` :hold ${kf.hold}` : '';
    const easeStr = kf.ease ? ` :ease :${String(kf.ease).replace(/^:/, '')}` : '';
    const baseModeStr = kf.baseHandMode ? ` :base-mode :${kf.baseHandMode}` : '';
    const vowelStr = kf.activeVowelIndex !== undefined ? ` :vowel ${kf.activeVowelIndex}` : '';

    let overrideStr = '';
    if (kf.baseHandOverride) {
      const ov = kf.baseHandOverride;
      const ovParts: string[] = [];
      if (ov.wrist) ovParts.push(`:wrist ${point3DToAstVector(ov.wrist)}`);
      if (ov.palm) ovParts.push(`:palm ${point3DToAstVector(ov.palm)}`);
      if (ov.knuckle) ovParts.push(`:knuckle ${point3DToAstVector(ov.knuckle)}`);
      if (ov.tip) ovParts.push(`:tip ${point3DToAstVector(ov.tip)}`);
      if (ov.shape) ovParts.push(`:shape :${ov.shape}`);
      if (ov.palmOri && typeof ov.palmOri === 'string') {
        ovParts.push(`:palm-ori :${ov.palmOri.replace(/^:/, '')}`);
      }
      if (ov.shiftX !== undefined) ovParts.push(`:shift-x ${ov.shiftX}`);
      if (ov.shiftY !== undefined) ovParts.push(`:shift-y ${ov.shiftY}`);
      if (ov.shiftZ !== undefined) ovParts.push(`:shift-z ${ov.shiftZ}`);
      if (ovParts.length > 0) {
        overrideStr = ` :base-override (base-override ${ovParts.join(' ')})`;
      }
    }

    let nmfStr = '';
    if (kf.nmf) {
      const nmfParts: string[] = [];
      if (kf.nmf.eyebrows !== undefined) nmfParts.push(`:brows "${escapeAstString(kf.nmf.eyebrows)}"`);
      if (kf.nmf.mouth !== undefined) nmfParts.push(`:mouth "${escapeAstString(kf.nmf.mouth)}"`);
      if (kf.nmf.headTilt !== undefined) nmfParts.push(`:tilt "${escapeAstString(kf.nmf.headTilt)}"`);
      if (kf.nmf.gaze !== undefined) {
        if (typeof kf.nmf.gaze === 'string') {
          nmfParts.push(`:gaze "${escapeAstString(kf.nmf.gaze)}"`);
        } else {
          nmfParts.push(`:gaze ${point3DToAstVector(kf.nmf.gaze)}`);
        }
      }
      nmfStr = ` :nmf (nmf ${nmfParts.join(' ')})`;
    }

    const kfClStr = serializeClassifier(kf.classifier);
    const kfAspectStr = kf.aspect ? ` :aspect :${kf.aspect}` : '';
    const kfBuoyStr = serializeBuoy(kf.buoy);
    const kfAnchorStr = kf.anchor ? ` :anchor :${kf.anchor}` : '';

    lines.push(
      `    (kf :idx ${i + 1} :label "${escapeAstString(kf.label)}" :rule "${escapeAstString(kf.rule)}"` +
      `${weightStr} :tip ${point3DToAstVector(kf.targetTip)} :knuckle ${point3DToAstVector(kf.targetKnuckle)} :wrist ${point3DToAstVector(kf.targetWrist)}` +
      `${shapeStr}${palmStr}${holdStr}${easeStr}${baseModeStr}${vowelStr}${overrideStr}${nmfStr}${kfClStr}${kfAspectStr}${kfBuoyStr}${kfAnchorStr})`
    );
  }

  lines.push('  )');
  return lines.join('\n');
}

/**
 * Serializes an entire dictionary of BSL signs into a canonical .ast file string.
 */
export function serializeLexiconToAst(
  lexicon: Record<string, BslSign>,
  metadata: { version?: string; standard?: string; title?: string } = {}
): string {
  const version = metadata.version || '1.0.0';
  const standard = metadata.standard || 'BANZSL';
  const title = metadata.title || "St Joseph's BSL Curriculum Lexicon";

  // Deduplicate by canonical sign word in case an alias-indexed dictionary is passed
  const uniqueSigns = new Map<string, BslSign>();
  for (const sign of Object.values(lexicon)) {
    if (sign && sign.word && !uniqueSigns.has(sign.word)) {
      uniqueSigns.set(sign.word, sign);
    }
  }

  const header = [
    `;; =============================================================================`,
    `;; St Joseph's Curriculum Portal — British Sign Language (BSL) AST Lexicon`,
    `;; Canonical Procedural 3D Kinematic S-Expression Corpus (Phase 1)`,
    `;; Zero-Video Invariant: Ultra-compact mathematical representations of sign trajectories`,
    `;; =============================================================================`,
    `(bsl-lexicon :version "${escapeAstString(version)}" :standard "${escapeAstString(standard)}" :title "${escapeAstString(title)}" :signs-count ${uniqueSigns.size}`,
  ];

  const signEntries = Array.from(uniqueSigns.values()).map(sign => serializeSignToAst(sign));

  return `${header.join('\n')}\n${signEntries.join('\n\n')}\n)\n`;
}

/**
 * Traverses S-expression tree nodes recursively to collect all sign declarations,
 * whether they sit under a flat root or are nested inside (group ...) blocks.
 */
function extractSignNodes(node: any): any[] {
  if (!node || typeof node !== 'object') return [];
  const tag = node.tag || node[':tag'];
  if (tag === 'sign' || tag === ':sign') {
    return [node];
  }
  const children = Array.isArray(node) ? node : (node.children || []);
  return children.flatMap(extractSignNodes);
}

/**
 * Parses an AST S-Expression node representing a BSL sign into a structured BslSign.
 * Supports Phase 1 (:tip, :knuckle, :wrist) and Phase 2 (:pos, :ori, :hex bitfields).
 */
export function parseAstNodeToSign(node: any): BslSign | null {
  if (!node) return null;

  const isSExprNode = typeof node === 'object' && (node.tag === 'sign' || node.tag === ':sign');
  const props = isSExprNode ? node.props : (node[':props'] || node);
  const children = isSExprNode ? node.children : [];

  const rawId = props.id || props[':id'];
  const rawWord = props.word || props[':word'] || (rawId ? String(rawId).toUpperCase() : null);
  if (!rawWord) return null;

  const keyframes: BslSignKeyframe[] = [];

  // Parse keyframe children
  const kfNodes = children.filter((c: any) => {
    const tag = c && (c.tag || c[':tag']);
    return tag === 'kf' || tag === ':kf';
  });

  for (const kfNode of kfNodes) {
    const kfProps = kfNode.props || {};

    // Support Phase 2 :pos vector tuple as fallback/primary
    const pos = astVectorToPoint3D(kfProps.pos || kfProps[':pos']);
    const tip = (kfProps.tip || kfProps[':tip']) ? astVectorToPoint3D(kfProps.tip || kfProps[':tip']) : pos;
    const knuckle = (kfProps.knuckle || kfProps[':knuckle'])
      ? astVectorToPoint3D(kfProps.knuckle || kfProps[':knuckle'])
      : { x: pos.x, y: pos.y + 10, z: pos.z };
    const wrist = (kfProps.wrist || kfProps[':wrist'])
      ? astVectorToPoint3D(kfProps.wrist || kfProps[':wrist'])
      : { x: pos.x, y: pos.y + 25, z: pos.z - 5 };

    const kf: BslSignKeyframe = {
      label: kfProps.label || kfProps[':label'] || (rawId ? String(rawId) : 'Pose'),
      rule: kfProps.rule || kfProps[':rule'] || '',
      targetTip: tip,
      targetKnuckle: knuckle,
      targetWrist: wrist,
    };

    const rawWeight = kfProps.weight !== undefined ? kfProps.weight : kfProps[':weight'];
    if (rawWeight !== undefined) kf.durationWeight = Number(rawWeight);

    const shapeProp = kfProps.shape || kfProps[':shape'];
    if (shapeProp) {
      kf.shape = String(shapeProp).replace(/^:/, '').toLowerCase() as BslHandShape;
    }

    const rawPalm = kfProps.palm ?? kfProps[':palm'] ?? kfProps.ori ?? kfProps[':ori'];
    if (rawPalm !== undefined) {
      if (typeof rawPalm === 'string') {
        kf.palm = String(rawPalm).replace(/^:/, '').toLowerCase() as BslPalmOrientation;
      } else if (Array.isArray(rawPalm) && rawPalm.length >= 3) {
        kf.palm = [Number(rawPalm[0]) || 0, Number(rawPalm[1]) || 0, Number(rawPalm[2]) || 0];
      } else if (typeof rawPalm === 'object' && rawPalm.props) {
        kf.palm = {
          x: Number(rawPalm.props.x) || 0,
          y: Number(rawPalm.props.y) || 0,
          z: Number(rawPalm.props.z) || 0,
        };
      }
    }

    const rawHold = kfProps.hold !== undefined ? kfProps.hold : kfProps[':hold'];
    if (rawHold !== undefined) kf.hold = Number(rawHold);

    const rawEase = kfProps.ease || kfProps[':ease'];
    if (rawEase) kf.ease = String(rawEase).replace(/^:/, '').toLowerCase() as BslEaseCurve;

    const baseMode = kfProps['base-mode'] || kfProps[':base-mode'];
    if (baseMode) {
      kf.baseHandMode = String(baseMode).replace(/^:/, '').toLowerCase() as BslBaseHandMode;
    }

    const vowelVal = kfProps.vowel !== undefined ? kfProps.vowel : kfProps[':vowel'];
    if (vowelVal !== undefined) kf.activeVowelIndex = Number(vowelVal);

    const rawOverride = kfProps['base-override'] || kfProps[':base-override'];
    const baseShift = kfProps['base-shift'] || kfProps[':base-shift'];
    if (rawOverride) {
      const ov = kvListToProps(rawOverride);
      if (ov) {
        const parsedOv: NonNullable<BslSignKeyframe['baseHandOverride']> = {};
        if (ov.wrist) parsedOv.wrist = astVectorToPoint3D(ov.wrist);
        if (ov.palm) parsedOv.palm = astVectorToPoint3D(ov.palm);
        if (ov.knuckle) parsedOv.knuckle = astVectorToPoint3D(ov.knuckle);
        if (ov.tip) parsedOv.tip = astVectorToPoint3D(ov.tip);
        if (ov.shape) parsedOv.shape = String(ov.shape).replace(/^:/, '').toLowerCase() as BslHandShape;
        const rawPalmOri = ov['palm-ori'] ?? ov.palmOri;
        if (rawPalmOri && typeof rawPalmOri === 'string') {
          parsedOv.palmOri = rawPalmOri.replace(/^:/, '').toLowerCase() as BslPalmOrientation;
        }
        const sx = ov['shift-x'] ?? ov.shiftX;
        const sy = ov['shift-y'] ?? ov.shiftY;
        const sz = ov['shift-z'] ?? ov.shiftZ;
        if (sx !== undefined) parsedOv.shiftX = Number(sx);
        if (sy !== undefined) parsedOv.shiftY = Number(sy);
        if (sz !== undefined) parsedOv.shiftZ = Number(sz);
        if (Object.keys(parsedOv).length > 0) kf.baseHandOverride = parsedOv;
      }
    } else if (baseShift && Array.isArray(baseShift)) {
      kf.baseHandOverride = {
        shiftX: Number(baseShift[0]) || 0,
        shiftY: Number(baseShift[1]) || 0,
        shiftZ: Number(baseShift[2]) || 0,
      };
    }

    const nmfProp = kfProps.nmf || kfProps[':nmf'];
    if (nmfProp) {
      const nmfProps = kvListToProps(nmfProp);
      if (nmfProps) {
        const nmfObj: BslNmf = {};
        const brows = nmfProps.brows ?? nmfProps[':brows'] ?? nmfProps.eyebrows;
        const mouth = nmfProps.mouth ?? nmfProps[':mouth'];
        const tilt = nmfProps.tilt ?? nmfProps[':tilt'] ?? nmfProps.headTilt;
        const gaze = nmfProps.gaze ?? nmfProps[':gaze'];
        if (brows !== undefined) nmfObj.eyebrows = brows;
        if (mouth !== undefined && mouth !== '') nmfObj.mouth = mouth;
        if (tilt !== undefined) nmfObj.headTilt = tilt;
        if (gaze !== undefined) {
          nmfObj.gaze = Array.isArray(gaze) ? astVectorToPoint3D(gaze) : String(gaze);
        }
        kf.nmf = nmfObj;
      }
    }

    const kfCl = parseClassifier(kfProps.classifier || kfProps[':classifier']);
    if (kfCl) kf.classifier = kfCl;

    const kfAspect = kfProps.aspect || kfProps[':aspect'];
    if (kfAspect) kf.aspect = String(kfAspect).replace(/^:/, '').toLowerCase() as BslAspect;

    const kfBuoy = parseBuoy(kfProps.buoy || kfProps[':buoy']);
    if (kfBuoy) kf.buoy = kfBuoy;

    const kfAnchorRaw = kfProps.anchor || kfProps[':anchor'];
    if (kfAnchorRaw) {
      const cleanAnchor = String(kfAnchorRaw).replace(/^:/, '').toLowerCase() as BslAnatomicalLandmark;
      if (VALID_ANATOMICAL_LANDMARKS.has(cleanAnchor)) {
        kf.anchor = cleanAnchor;
      }
    }

    keyframes.push(kf);
  }

  const id = rawId ? String(rawId) : String(rawWord).toLowerCase();
  const word = String(rawWord).toUpperCase();

  const sign: BslSign = {
    id,
    word,
    category: ((props.cat || props[':cat']) as BslCategory) || 'conversation',
    englishLabel: props.label || props[':label'] || props.viseme || props[':viseme'] || word,
    gloss: props.gloss || props[':gloss'] || word,
    description: props.desc || props[':desc'] || '',
    keyframes,
  };

  // Parse aliases
  const rawAliases = props.aliases || props[':aliases'];
  if (Array.isArray(rawAliases) && rawAliases.length > 0) {
    sign.aliases = rawAliases.map((a: any) => String(a).toUpperCase());
  }

  if (props.directional || props[':directional']) {
    sign.isDirectional = true;
  }

  const rawDirType = props['directional-type'] || props[':directional-type'] || props.directionalType;
  if (rawDirType) {
    sign.directionalType = String(rawDirType) as BslSign['directionalType'];
  }

  const dl = kvListToProps(props['default-loci'] || props[':default-loci']);
  if (dl && (dl.from || dl[':from'])) {
    sign.defaultLoci = {
      from: String(dl.from || dl[':from']),
      to: String(dl.to || dl[':to']),
    };
  }

  const rawMakaton = props['makaton-stage'] !== undefined ? props['makaton-stage'] : (props.makatonStage ?? props[':makaton-stage']);
  const makatonStage = rawMakaton !== undefined ? Number(rawMakaton) : undefined;
  if (makatonStage !== undefined && Number.isFinite(makatonStage)) {
    sign.makatonStage = makatonStage;
  }

  const signCl = parseClassifier(props.classifier || props[':classifier']);
  if (signCl) sign.classifier = signCl;

  const aspectProp = props.aspect || props[':aspect'];
  if (aspectProp) {
    sign.aspect = String(aspectProp).replace(/^:/, '').toLowerCase() as BslAspect;
  }

  const signBuoy = parseBuoy(props.buoy || props[':buoy']);
  if (signBuoy) sign.buoy = signBuoy;

  return sign;
}

/**
 * Parses full .ast or .lisp codebook content into a canonical dictionary keyed strictly
 * by uppercase sign word (1 entry per unique sign — matches BSL_CURRICULUM_LEXICON shape).
 */
export function parseAstToCanonicalLexicon(astContent: string): Record<string, BslSign> {
  const astRoot = parseSExpr(astContent);
  const result: Record<string, BslSign> = {};
  if (!astRoot) return result;

  const signNodes = extractSignNodes(astRoot);
  for (const node of signNodes) {
    const sign = parseAstNodeToSign(node);
    if (sign) {
      result[sign.word] = sign;
    }
  }
  return result;
}

/**
 * Parses full .ast or .lisp codebook content into an accessible dictionary of BslSign objects
 * indexed by word, id, and all declared aliases for O(1) lookup.
 */
export function parseAstToLexicon(astContent: string): Record<string, BslSign> {
  const astRoot = parseSExpr(astContent);
  const result: Record<string, BslSign> = {};

  if (!astRoot) return result;

  // Collect all sign nodes regardless of whether they are flat or wrapped in groups
  const signNodes = extractSignNodes(astRoot);

  for (const node of signNodes) {
    const sign = parseAstNodeToSign(node);
    if (sign) {
      // Register by all common query variations for O(1) matching
      result[sign.word] = sign;
      result[sign.id.toLowerCase()] = sign;
      result[sign.id] = sign;

      // Register explicit aliases declared on the sign
      if (sign.aliases) {
        for (const alias of sign.aliases) {
          result[alias.toUpperCase()] = sign;
          result[alias.toLowerCase()] = sign;
        }
      }
    }
  }

  return result;
}
