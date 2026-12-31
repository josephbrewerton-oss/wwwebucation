/**
 * src/utils/bslLexicon.ts
 *
 * St Joseph's Educational Media Suite - British Sign Language (BSL) Lexicon & Sign Grammar Engine
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Authentic Phase 1 BSL Natural Sign Lexicon:
 * - Hydrated synchronously from the single-source-of-truth S-Expression corpus
 *   (`static/lexicons/bsl-signs.ast`) via `parseAstToCanonicalLexicon`
 * - Multi-keyframe procedural 3D trajectories
 * - Non-Manual Features (NMF: eyebrows, mouthing, head tilts)
 * - Seamless hybrid fallback to BANZSL 2-handed manual alphabet fingerspelling
 */

import {
  Point3D,
  BslHandPose,
  BslNmf,
  BslHandShape,
  BslPalmOrientation,
  BslEaseCurve,
  BslBaseHandMode,
  BslClassifierType,
  BslAspect,
  BslClassifierPredicate,
  BslBuoyType,
  BslBuoy,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  BSL_ALPHABET_POSES,
} from './bslAlphabet';
import { BSL_LEXICON_ALIASES } from '../../../../static/lexicons/bslLexiconAliases';
import { parseAstToCanonicalLexicon } from './bslAstCodec';
import { BSL_SIGNS_AST_SOURCE } from './bslSignsSource';
import type { BslAnatomicalLandmark } from './bslAnatomy';

export type {
  BslNmf,
  BslHandShape,
  BslPalmOrientation,
  BslEaseCurve,
  BslBaseHandMode,
  BslClassifierType,
  BslAspect,
  BslClassifierPredicate,
  BslBuoyType,
  BslBuoy,
};
export type BslCategory = 'faith' | 'school' | 'stem' | 'conversation' | 'grammar' | 'temporal' | 'classifier';

export interface BslSignKeyframe {
  label: string;
  rule: string;
  durationWeight?: number;
  targetTip: Point3D;
  targetKnuckle: Point3D;
  targetWrist: Point3D;
  shape?: BslHandShape;
  palm?: BslPalmOrientation;
  hold?: number;
  ease?: BslEaseCurve;
  baseHandMode?: BslBaseHandMode;
  activeVowelIndex?: number;
  baseHandOverride?: {
    wrist?: Point3D;
    palm?: Point3D;
    knuckle?: Point3D;
    tip?: Point3D;
    shape?: BslHandShape;
    palmOri?: BslPalmOrientation;
    shiftX?: number;
    shiftY?: number;
    shiftZ?: number;
  };
  nmf?: BslNmf;
  classifier?: BslClassifierPredicate;
  aspect?: BslAspect;
  buoy?: BslBuoy;
  anchor?: BslAnatomicalLandmark;
}

export interface BslSign {
  id: string;
  word: string;
  category: BslCategory;
  englishLabel: string;
  gloss: string;
  description: string;
  keyframes: BslSignKeyframe[];
  aliases?: string[];
  isDirectional?: boolean;
  directionalType?: 'subject-to-object' | 'object-to-subject';
  defaultLoci?: { from: string; to: string };
  makatonStage?: number; // Makaton Core Vocabulary Stages 1-8 (UK SEN / Early Communication Standard)
  classifier?: BslClassifierPredicate;
  aspect?: BslAspect;
  buoy?: BslBuoy;
}

/**
 * Foundational BSL Curriculum Lexicon (Phase 1)
 * High-frequency vocabulary across Catholic Faith, STEM, Academic Study & Classroom Conversation.
 * Hydrated losslessly from canonical `static/lexicons/bsl-signs.ast`.
 */
export const BSL_CURRICULUM_LEXICON: Record<string, BslSign> = parseAstToCanonicalLexicon(BSL_SIGNS_AST_SOURCE);

/**
 * Fast alias lookup index for instant O(1) matching of inflected forms
 */
const ALIAS_MAP: Record<string, string> = {};
// Pass 1: Register all canonical keys & words first so aliases never shadow a canonical sign
for (const [canonicalId, sign] of Object.entries(BSL_CURRICULUM_LEXICON)) {
  ALIAS_MAP[canonicalId.toUpperCase()] = canonicalId;
  ALIAS_MAP[sign.word.toUpperCase()] = canonicalId;
}
// Pass 2: Register declared sign aliases only when they do not clobber an existing mapping
for (const [canonicalId, sign] of Object.entries(BSL_CURRICULUM_LEXICON)) {
  if (sign.aliases) {
    for (const alias of sign.aliases) {
      const upperAlias = alias.toUpperCase();
      if (!ALIAS_MAP[upperAlias]) {
        ALIAS_MAP[upperAlias] = canonicalId;
      }
    }
  }
}
// Pass 3: Merge external synonym table without overwriting existing canonical entries or pointing to missing keys
for (const [rawWord, targetId] of Object.entries(BSL_LEXICON_ALIASES)) {
  const upperRaw = rawWord.toUpperCase();
  const upperTarget = targetId.toUpperCase();
  if (BSL_CURRICULUM_LEXICON[upperRaw]) continue;
  const resolvedCanonical = BSL_CURRICULUM_LEXICON[upperTarget] ? upperTarget : ALIAS_MAP[upperTarget];
  if (resolvedCanonical && BSL_CURRICULUM_LEXICON[resolvedCanonical]) {
    ALIAS_MAP[upperRaw] = resolvedCanonical;
  }
}

/**
 * Registers new signs into the active in-memory curriculum lexicon at runtime
 */
export function registerBslSigns(signs: Record<string, BslSign>): number {
  const uniqueSigns = new Map<string, BslSign>();
  for (const sign of Object.values(signs)) {
    if (!sign || !sign.word) continue;
    uniqueSigns.set(sign.word.toUpperCase(), sign);
  }
  let count = 0;
  for (const [key, sign] of uniqueSigns.entries()) {
    BSL_CURRICULUM_LEXICON[key] = sign;
    ALIAS_MAP[key] = key;
    if (sign.id) {
      const upperId = sign.id.toUpperCase();
      if (!BSL_CURRICULUM_LEXICON[upperId] || upperId === key) {
        ALIAS_MAP[upperId] = key;
      }
    }
    count++;
  }
  for (const [key, sign] of uniqueSigns.entries()) {
    if (sign.aliases) {
      for (const alias of sign.aliases) {
        const upperAlias = alias.toUpperCase();
        if (!BSL_CURRICULUM_LEXICON[upperAlias]) {
          ALIAS_MAP[upperAlias] = key;
        }
      }
    }
  }
  return count;
}

/**
 * Looks up a BSL whole-word sign by word or phrase with lemmatization & inflection rules
 */
export function lookupBslSign(word: string): BslSign | null {
  if (!word || typeof word !== 'string') return null;
  const clean = word.trim().toUpperCase().replace(/[^A-Z\s-]/g, '');
  if (!clean) return null;

  // 1. Exact match in canonical IDs or alias index
  const directId = ALIAS_MAP[clean];
  if (directId && BSL_CURRICULUM_LEXICON[directId]) {
    return BSL_CURRICULUM_LEXICON[directId];
  }

  // 2. English Lemmatization / Inflection normalization
  // -S / -ES (plurals & 3rd-person: PLANETS -> PLANET, ORBITS -> ORBIT, STARS -> STAR)
  if (clean.length > 3 && clean.endsWith('S')) {
    const root = clean.endsWith('ES') ? clean.slice(0, -2) : clean.slice(0, -1);
    if (root.length >= 3) {
      const id = ALIAS_MAP[root];
      if (id && BSL_CURRICULUM_LEXICON[id]) return BSL_CURRICULUM_LEXICON[id];
    }
  }

  // -ING (continuous participle: PRAYING -> PRAY, LEARNING -> LEARN, ORBITING -> ORBIT)
  if (clean.length > 4 && clean.endsWith('ING')) {
    const root = clean.slice(0, -3);
    if (root.length >= 3) {
      const id = ALIAS_MAP[root];
      if (id && BSL_CURRICULUM_LEXICON[id]) return BSL_CURRICULUM_LEXICON[id];
      // Double consonant check (e.g. TAPPING -> TAP)
      if (root.length > 3 && root[root.length - 1] === root[root.length - 2]) {
        const single = root.slice(0, -1);
        const id2 = ALIAS_MAP[single];
        if (id2 && BSL_CURRICULUM_LEXICON[id2]) return BSL_CURRICULUM_LEXICON[id2];
      }
    }
  }

  // -ED (past tense: PRAYED -> PRAY, ORBITED -> ORBIT, LEARNED -> LEARN)
  if (clean.length > 3 && clean.endsWith('ED')) {
    const root = clean.slice(0, -2);
    if (root.length >= 3) {
      const id = ALIAS_MAP[root];
      if (id && BSL_CURRICULUM_LEXICON[id]) return BSL_CURRICULUM_LEXICON[id];
    }
  }

  return null;
}

/**
 * Converts a BSL Sign Keyframe into a standardized BslHandPose for the render loop
 */
export function signKeyframeToHandPose(sign: BslSign, kf: BslSignKeyframe, index: number, total: number): BslHandPose {
  // Determine anatomical role of the non-dominant hand in natural BSL
  let baseHandMode: BslBaseHandMode = kf.baseHandMode || 'rest';
  if (!kf.baseHandMode) {
    if (kf.buoy || sign.buoy) {
      baseHandMode = 'base-hold';
    } else if (kf.baseHandOverride) {
      baseHandMode = 'override';
    } else if ([
      'PRAY', 'CHURCH', 'FORCE', 'LOVE', 'PEACE', 'BIBLE', 'BOOK', 'EARTH', 'SCIENCE', 'EQUAL', 'HEAT', 'FAST',
      'WHAT', 'WHERE', 'HOW', 'WELCOME', 'WAIT', 'FINISH', 'BIG', 'ALL', 'HOLY', 'TEACHER',
      'GIVE', 'EXPLAIN', 'TODAY', 'NOW', 'DISAGREE', 'WANT', 'CAN', 'FAMILY', 'HOME', 'PLAY', 'BED',
      'PRESSURE', 'VOLTAGE', 'TABERNACLE', 'CONSECRATE', 'RESULT', 'COMPARE'
    ].includes(sign.word)) {
      baseHandMode = 'mirror';
    } else if ([
      'SCHOOL', 'HELP', 'LEARN', 'READ', 'WRITE', 'MATHS', 'NUMBER', 'GOOD', 'FRIEND', 'PLANET', 'ORBIT', 'GRAVITY', 'TIME', 'JESUS',
      'CROSS', 'START', 'STOP', 'SIT', 'STAND', 'CORRECT', 'HAPPY', 'MORE', 'AGAIN', 'SLOW',
      'SHOW', 'MORNING', 'AFTERNOON', 'AGREE', 'REMEMBER', 'CANNOT', 'PUPIL', 'DAD', 'WASH',
      'CURRENT', 'RESISTANCE', 'ATOM', 'FRACTION', 'SLOPE', 'PENDULUM', 'CHALICE', 'EUCHARIST', 'GENUFLECT', 'PROVE'
    ].includes(sign.word)) {
      baseHandMode = 'vowel-board';
    } else {
      baseHandMode = 'rest'; // One-handed signs (GOD, SUN, MOON, HELLO, THANK YOU, PLEASE, YES, NO, LIGHT, WATER, ENERGY, WHO, WHY, WHEN, GOODBYE, NAME, SORRY, WRONG, SAD, SMALL, TELL, ASK, LOOK, YESTERDAY, TOMORROW, FUTURE, PAST, UNDERSTAND, FORGET, THINK, KNOW, NEED, MUST, BECAUSE, IF, ME, YOU, THEY, EAT, DRINK, TOILET, MUM, LIKE, WALK, WHY-RHQ, REASON, SUPPOSE)
    }
  }

  return {
    letter: `${sign.word} [${index + 1}/${total}]`,
    label: `${sign.englishLabel} • ${kf.label}`,
    rule: kf.rule,
    isVowel: Boolean(kf.activeVowelIndex !== undefined),
    activeVowelIndex: kf.activeVowelIndex,
    targetTip: kf.targetTip,
    targetKnuckle: kf.targetKnuckle,
    targetWrist: kf.targetWrist,
    nmf: kf.nmf,
    shape: kf.shape,
    palm: kf.palm,
    hold: kf.hold,
    ease: kf.ease,
    isWholeWordSign: true,
    baseHandMode,
    baseHandOverride: kf.baseHandOverride,
    classifier: kf.classifier || sign.classifier,
    aspect: kf.aspect || sign.aspect,
    buoy: kf.buoy || sign.buoy,
    anchor: kf.anchor,
  };
}

// Grammatical English function words dropped in natural BSL spatial topic-comment structure
const BSL_GRAMMAR_PARTICLES = new Set([
  'THE', 'A', 'AN', 'IS', 'ARE', 'AM', 'WAS', 'WERE', 'BE', 'BEEN', 'BEING',
  'OF', 'TO', 'IN', 'ON', 'AT', 'IT', 'ITS', 'THAT', 'THIS', 'THESE', 'THOSE',
  'WITH', 'AS', 'FOR', 'BY', 'FROM', 'AND', 'BUT', 'OR', 'NOR', 'SO', 'YET',
  'INTO', 'OVER', 'UNDER', 'ABOUT', 'THROUGH', 'DURING', 'BEFORE', 'AFTER',
  'WILL', 'WOULD', 'SHALL', 'SHOULD', 'CAN', 'COULD', 'MAY', 'MIGHT', 'MUST',
  'HAVE', 'HAS', 'HAD', 'DO', 'DOES', 'DID', 'THERE', 'HERE', 'THEIR', 'THEIRS',
  'THEM', 'THEY', 'WE', 'US', 'OUR', 'OURS', 'YOU', 'YOUR', 'YOURS', 'HE', 'HIM',
  'HIS', 'SHE', 'HER', 'HERS', 'MY', 'MINE', 'ME', 'I'
]);

/**
 * Intelligent BSL Stream Decomposer:
 * 1. Greedy Multi-Word Phrase Matching (e.g. "THANK YOU", "HOLY BOOK", "SOLAR SYSTEM").
 * 2. Stemming and inflection resolution (e.g. "ORBITS" -> ORBIT, "PLANETS" -> PLANET).
 * 3. Natural BSL grammatical particle omission (avoids tedious spelling of 'T-H-E', 'I-S').
 * 4. Mode toggle: 'concept' (prioritizes whole-word conceptual signs) vs 'fingerspell' (manual alphabet).
 * 5. Fallback: Letter-by-letter manual alphabet fingerspelling for unknown proper nouns.
 */
export function decomposeTextToBslStreamWithLexicon(
  text: string,
  options?: { mode?: 'concept' | 'fingerspell' }
): BslHandPose[] {
  if (!text || typeof text !== 'string') return [];
  const words = text.trim().split(/\s+/).filter(Boolean);
  const stream: BslHandPose[] = [];
  const isExplicitFingerspell = options?.mode === 'fingerspell';

  for (let wIdx = 0; wIdx < words.length; wIdx++) {
    const rawWord = words[wIdx];
    const cleanWord = rawWord.toUpperCase().replace(/[^A-Z-]/g, '');
    if (!cleanWord) continue;

    // Explicit fingerspelling mode: spell every letter
    if (isExplicitFingerspell) {
      for (const char of cleanWord) {
        if (BSL_ALPHABET_POSES[char]) {
          stream.push(BSL_ALPHABET_POSES[char]);
        }
      }
      if (wIdx < words.length - 1) {
        stream.push({
          letter: ' ',
          label: 'Word Boundary',
          rule: 'Neutral transition between words',
          isVowel: false,
          targetTip: DOMINANT_REST_POSE,
          targetKnuckle: DOMINANT_REST_KNUCKLE,
          targetWrist: DOMINANT_REST_WRIST,
        });
      }
      continue;
    }

    // 1. Try Greedy 2-word phrase lookup (e.g. "THANK YOU", "SOLAR SYSTEM", "HOLY BOOK")
    if (wIdx < words.length - 1) {
      const nextClean = words[wIdx + 1].toUpperCase().replace(/[^A-Z-]/g, '');
      const twoWordPhrase = `${cleanWord} ${nextClean}`;
      const twoWordSign = lookupBslSign(twoWordPhrase);
      if (twoWordSign && twoWordSign.keyframes.length > 0) {
        const totalKf = twoWordSign.keyframes.length;
        twoWordSign.keyframes.forEach((kf, kfIdx) => {
          stream.push(signKeyframeToHandPose(twoWordSign, kf, kfIdx, totalKf));
        });
        wIdx++; // Consume next word as part of phrase
        continue;
      }
    }

    // 2. Single word lookup
    const matchedSign = lookupBslSign(cleanWord);

    if (matchedSign && matchedSign.keyframes.length > 0) {
      // Whole-Word Sign sequence
      const totalKf = matchedSign.keyframes.length;
      matchedSign.keyframes.forEach((kf, kfIdx) => {
        stream.push(signKeyframeToHandPose(matchedSign, kf, kfIdx, totalKf));
      });
    } else if (BSL_GRAMMAR_PARTICLES.has(cleanWord)) {
      // Natural BSL Grammatical Particle: skip English articles/auxiliaries in sentence flow
      continue;
    } else {
      // Un-lexiconed word:
      // If single isolated test word or short noun, fingerspell it.
      // If inside continuous narration sentence, fingerspell only if short (<= 6 chars) to avoid lagging behind speech
      if (words.length === 1 || cleanWord.length <= 6) {
        for (const char of cleanWord) {
          if (BSL_ALPHABET_POSES[char]) {
            stream.push(BSL_ALPHABET_POSES[char]);
          }
        }
      }
    }

    // Add brief neutral transition between words
    if (wIdx < words.length - 1 && stream.length > 0) {
      const lastPose = stream[stream.length - 1];
      if (lastPose && lastPose.letter !== ' ') {
        stream.push({
          letter: ' ',
          label: 'Word Boundary',
          rule: 'Neutral transition between signs',
          isVowel: false,
          targetTip: DOMINANT_REST_POSE,
          targetKnuckle: DOMINANT_REST_KNUCKLE,
          targetWrist: DOMINANT_REST_WRIST,
        });
      }
    }
  }

  return stream;
}

// =============================================================================
// MAKATON CORE VOCABULARY STAGES & SEN PEDAGOGY
// Makaton Language Programme: Keyword signing alongside speech in English word order
// =============================================================================

export interface MakatonStageInfo {
  stage: number;
  name: string;
  category: string;
  description: string;
  coreWords: string[];
}

export const MAKATON_CORE_STAGES: Record<number, MakatonStageInfo> = {
  1: {
    stage: 1,
    name: 'Immediate Needs & Greetings',
    category: 'Essential Communication',
    description: 'Basic daily survival, greetings, requests, comfort, and self-advocacy.',
    coreWords: [
      'HELLO', 'GOODBYE', 'PLEASE', 'THANK YOU', 'YES', 'NO', 'EAT', 'DRINK', 'MORE', 'AGAIN',
      'BED', 'TOILET', 'HELP', 'SORRY', 'WANT', 'NEED', 'MILK', 'BISCUIT', 'HUNGRY', 'HURT', 'SICK',
    ],
  },
  2: {
    stage: 2,
    name: 'People, Home, Clothes & Animals',
    category: 'Family, Pets & Everyday Life',
    description: 'Key family members, home environment, familiar animals, clothes, and transport.',
    coreWords: [
      'MUM', 'DAD', 'FAMILY', 'HOME', 'HOUSE', 'BABY', 'BOY', 'GIRL',
      'DOG', 'CAT', 'BIRD', 'FISH', 'DUCK', 'CHAIR', 'TABLE', 'COAT', 'SHOE', 'HAT', 'CAR',
    ],
  },
  3: {
    stage: 3,
    name: 'Food, Colours, Body & Play',
    category: 'Daily Living & Sensory',
    description: 'Nourishment, colours, body parts, farm animals, toys, and size concepts.',
    coreWords: [
      'BOOK', 'PLAY', 'WATER', 'FOOD', 'BREAD', 'APPLE', 'CAKE', 'MUSIC', 'BALL', 'TOY', 'BIG', 'SMALL', 'WHERE',
      'RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'BLACK', 'WHITE', 'PINK', 'PURPLE', 'BROWN',
      'HEAD', 'EYE', 'EAR', 'NOSE', 'MOUTH', 'HAND', 'FOOT', 'FROG', 'HORSE', 'COW', 'SHEEP', 'PIG', 'BUS',
    ],
  },
  4: {
    stage: 4,
    name: 'Actions, Questions & Daily Routines',
    category: 'Core Verbs & Directives',
    description: 'Classroom instructions, core interrogatives, movement, hygiene, and turn-taking.',
    coreWords: [
      'LOOK', 'LISTEN', 'WAIT', 'STOP', 'START', 'GO', 'COME', 'WASH', 'WALK', 'RUN', 'JUMP',
      'LIKE', 'STAND', 'SIT', 'OPEN', 'CLOSE', 'GIVE', 'TAKE', 'TURN', 'MAKE', 'UP', 'OUT', 'INTO',
      'WHAT', 'WHO', 'FAST', 'SLOW', 'QUIET', 'LOUD', 'PURE', 'DIRTY',
    ],
  },
  5: {
    stage: 5,
    name: 'School, Feelings & Community',
    category: 'Education & Social-Emotional',
    description: 'School learning, educators, peers, classroom completion, sharing, and emotional states.',
    coreWords: [
      'SCHOOL', 'TEACHER', 'PUPIL', 'FRIEND', 'HAPPY', 'SAD', 'ANGRY', 'SCARED', 'TIRED', 'EXCITED',
      'GOOD', 'HEART', 'SHARE', 'WRITE', 'READ', 'LEARN', 'FINISH', 'TODAY', 'TOMORROW', 'QUESTION', 'CORRECT', 'WRONG',
    ],
  },
  6: {
    stage: 6,
    name: 'Time, Weather & Natural World',
    category: 'Environment',
    description: 'Daily rhythms, seasons, weather, plants, time concepts, and the physical cosmos.',
    coreWords: [
      'SUN', 'MOON', 'EARTH', 'DAY', 'NIGHT', 'RAIN', 'STAR', 'TIME', 'NOW', 'YESTERDAY',
      'WHEN', 'HOW', 'MORNING', 'AFTERNOON', 'LIGHT', 'HEAT', 'COLD', 'WIND', 'SNOW', 'CLOUD', 'TREE', 'FLOWER', 'PLANT', 'LEAF',
    ],
  },
  7: {
    stage: 7,
    name: 'Faith, Prayer & Community Life',
    category: 'Spiritual & Catholic Life',
    description: 'Sacred life, worship, and reverence in Catholic education.',
    coreWords: ['JESUS', 'GOD', 'PRAY', 'CHURCH', 'BIBLE', 'CROSS', 'HOLY', 'LOVE', 'PEACE', 'CHALICE', 'TABERNACLE', 'EUCHARIST', 'CONSECRATE', 'INCENSE', 'GENUFLECT'],
  },
  8: {
    stage: 8,
    name: 'Expanding Concepts & STEM',
    category: 'STEM & Reasoning',
    description: 'Higher curriculum concepts, quantification, and spatial logic.',
    coreWords: ['MATHS', 'NUMBER', 'EQUAL', 'ALL', 'SCIENCE', 'ENERGY', 'FORCE', 'GRAVITY', 'PLANET', 'ORBIT', 'PRESSURE', 'CURRENT', 'VOLTAGE', 'RESISTANCE', 'ATOM', 'VELOCITY', 'ACCELERATION', 'FRACTION', 'SLOPE', 'PENDULUM'],
  },
};

/**
 * Returns all signs in the curriculum lexicon belonging to a specific Makaton stage
 */
export function getMakatonSigns(stage?: number): BslSign[] {
  const allSigns = Object.values(BSL_CURRICULUM_LEXICON);
  if (stage === undefined) {
    return allSigns.filter(s => s.makatonStage !== undefined || Object.values(MAKATON_CORE_STAGES).some(stg => stg.coreWords.includes(s.word)));
  }
  const stageInfo = MAKATON_CORE_STAGES[stage];
  const targetWords = stageInfo ? new Set(stageInfo.coreWords) : new Set<string>();
  return allSigns.filter(s => s.makatonStage === stage || targetWords.has(s.word));
}

/**
 * Checks if a word is part of the Makaton core vocabulary
 */
export function isMakatonWord(word: string): boolean {
  if (!word) return false;
  const clean = word.trim().toUpperCase().replace(/[^A-Z\s-]/g, '');
  const sign = lookupBslSign(clean);
  if (!sign) return false;
  if (sign.makatonStage !== undefined) return true;
  return Object.values(MAKATON_CORE_STAGES).some(stg => stg.coreWords.includes(sign.word) || stg.coreWords.includes(clean));
}

/**
 * Looks up a Makaton Key Word sign strictly within Makaton Core Stages 1–8.
 * Non-Makaton auxiliary verbs, pronouns, and BSL Level 6 discourse operators return null
 * so Makaton genuinely signs only essential Key Words alongside speech.
 */
export function lookupMakatonSign(word: string): { sign: BslSign; stage: number } | null {
  const sign = lookupBslSign(word);
  if (!sign) return null;
  if (sign.makatonStage !== undefined) {
    return { sign, stage: sign.makatonStage };
  }
  const clean = word.trim().toUpperCase().replace(/[^A-Z\s-]/g, '');
  for (const [stgNum, stgInfo] of Object.entries(MAKATON_CORE_STAGES)) {
    if (stgInfo.coreWords.includes(sign.word) || stgInfo.coreWords.includes(clean)) {
      return { sign, stage: Number(stgNum) };
    }
  }
  return null;
}
