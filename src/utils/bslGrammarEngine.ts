/**
 * src/utils/bslGrammarEngine.ts
 *
 * St Joseph's Educational Media Suite - British Sign Language (BSL) Level 2/3 Natural Grammar Engine
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Implements Signature BSL Level 2 / Level 3 Linguistic Standards:
 * 1. Timeline & Chronological Primacy: Time markers anchor the timeline at the front of the utterance.
 * 2. Topic-Comment & OSV (Object-Subject-Verb) Structural Reordering over English SVO.
 * 3. Spatial Referencing & 3D Spatial Loci: Assigns 3D coordinates for 1st person, 2nd person, and 3rd person entities (Loci A & B).
 * 4. Directional / Agreement Verbs: Modulates 3D vector trajectories dynamically between sender and recipient loci (GIVE, ASK, TELL, SHOW, HELP, LOOK).
 * 5. Non-Manual Features (NMF) Syntactic Binding:
 *    - WH-Questions: Post-positioned with furrowed eyebrows and forward chin angle.
 *    - Polar (Yes/No) Questions: Raised eyebrows and forward head tilt.
 *    - Negations: Post-verbal placement with synchronized head shake.
 *    - Affirmations: Assertive head nod.
 * 6. Particle & Copula Suppression: Strips English articles ('the', 'a') and copulas ('is', 'are', 'was') that do not exist in natural BSL.
 */

import {
  Point3D,
  BslHandPose,
  BslNmf,
  BslHandShape,
  BslPalmOrientation,
  BslEaseCurve,
  BslBaseHandMode,
  BslMouthMorpheme,
  BslClassifierType,
  BslAspect,
  BslClassifierPredicate,
  BslDirectionalVerbType,
  BslDirectionalAgreement,
  BslLevel6InstructionTuple,
  BslBuoyType,
  BslBuoy,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  BSL_ALPHABET_POSES,
} from './bslAlphabet';
import { BslSign, BslSignKeyframe, BslCategory, lookupBslSign, signKeyframeToHandPose, lookupMakatonSign } from './bslLexicon';
import { getAslLetterPoses } from './aslAlphabet';
import { lookupAslSign } from './aslLexicon';
import {
  resolveBslWordByMorphology,
  resolveBslNumberTimePhrase,
  synthesizeBslCompound,
  BslMorphologyResult,
  BslMorphologyRuleType,
} from './bslMorphologyEngine';

export { resolveBslWordByMorphology, resolveBslNumberTimePhrase, synthesizeBslCompound };
export type { BslMorphologyResult, BslMorphologyRuleType };

export type {
  BslClassifierType,
  BslAspect,
  BslClassifierPredicate,
  BslDirectionalVerbType,
  BslDirectionalAgreement,
  BslLevel6InstructionTuple,
  BslBuoyType,
  BslBuoy,
};


import {
  DEFAULT_BSL_LOCI,
  TIME_WORDS,
  WH_QUESTION_WORDS,
  POLAR_QUESTION_LEADERS,
  NEGATION_WORDS,
  DIRECTIONAL_VERB_MAP,
  DIRECTIONAL_VERB_WORDS,
  BSL_OMITTED_PARTICLES,
  PRONOUN_1P,
  PRONOUN_2P,
  PRONOUN_3P,
  HIERARCHICAL_HIGH_ENTITIES,
  HIERARCHICAL_LOW_ENTITIES,
  ADVERB_MOUTH_MAP,
  CLASSIFIER_VERB_MAP,
  ASPECT_MARKER_MAP,
  type BslGrammarMode,
  type BslLocusId,
  type BslElevation,
  type BslLocus,
  type BslGrammarRole,
  type BslGrammarToken,
  type BslGrammarAnalysis,
} from './bslSpatialMaps';
import {
  generateClassifierPredicate,
  mapWordToClassifier,
  modulateDirectionalKeyframes,
  generateDirectionalAgreementSign,
} from './bslKinematicsPredicates';

export type {
  BslGrammarMode,
  BslLocusId,
  BslElevation,
  BslLocus,
  BslGrammarRole,
  BslGrammarToken,
  BslGrammarAnalysis,
};
export {
  DEFAULT_BSL_LOCI,
  DIRECTIONAL_VERB_MAP,
  HIERARCHICAL_HIGH_ENTITIES,
  HIERARCHICAL_LOW_ENTITIES,
  ADVERB_MOUTH_MAP,
  CLASSIFIER_VERB_MAP,
  ASPECT_MARKER_MAP,
  generateClassifierPredicate,
  mapWordToClassifier,
  modulateDirectionalKeyframes,
  generateDirectionalAgreementSign,
};

/**
 * Parses a BSL Level 6 Instruction Tuple into a sequence of authentic BslSign objects
 */
export function parseBslInstructionTuple(tuple: BslLevel6InstructionTuple): BslSign[] {
  const result: BslSign[] = [];

  // 1. Topic (Eyebrows Raised)
  if (tuple.topic) {
    const raw = tuple.topic.trim().toUpperCase();
    const sign = lookupBslSign(raw);
    if (sign) {
      result.push({
        ...sign,
        keyframes: sign.keyframes.map((kf) => ({
          ...kf,
          nmf: {
            ...kf.nmf,
            eyebrows: 'raised',
            mouth: tuple.nmfMouth || kf.nmf?.mouth || raw.toLowerCase(),
          },
        })),
      });
    }
  }

  // 2. Rhetorical Question (Level 6 RHQ: Eyebrows Raised with Tilt)
  if (tuple.rhQuestion) {
    const raw = tuple.rhQuestion.trim().toUpperCase();
    const sign = lookupBslSign(raw) || lookupBslSign('WHY-RHQ');
    if (sign) {
      result.push({
        ...sign,
        keyframes: sign.keyframes.map((kf) => ({
          ...kf,
          nmf: {
            ...kf.nmf,
            eyebrows: 'raised',
            headTilt: 'tilt-right',
            mouth: raw.toLowerCase(),
          },
        })),
      });
    }
  }

  // 3. Directional Agreement Verb
  if (tuple.directionalVerb) {
    const dirSign = generateDirectionalAgreementSign(tuple.directionalVerb.verb, {
      fromLocus: tuple.directionalVerb.fromLocus as BslLocusId,
      toLocus: tuple.directionalVerb.toLocus as BslLocusId,
      aspect: tuple.directionalVerb.aspect || tuple.aspect,
      manner: tuple.directionalVerb.manner as any,
    });
    result.push(dirSign);
  }

  // 4. Classifier Predicate (with optional baseHold anchor)
  if (tuple.classifier) {
    const clSign = generateClassifierPredicate(tuple.classifier.type, {
      fromLocus: tuple.classifier.fromLocus as BslLocusId,
      toLocus: tuple.classifier.toLocus as BslLocusId,
      aspect: tuple.classifier.aspect || tuple.aspect,
      manner: tuple.classifier.manner,
      entityLabel: tuple.classifier.entityLabel,
    });
    if (tuple.classifier.baseHold) {
      clSign.keyframes = clSign.keyframes.map((kf) => ({
        ...kf,
        baseHandMode: 'base-hold',
      }));
    }
    result.push(clSign);
  }

  // 5. If Discourse Buoy is defined, anchor the non-dominant base hand across all signs
  if (tuple.buoy) {
    result.forEach((sign) => {
      sign.buoy = tuple.buoy;
      sign.keyframes.forEach((kf) => {
        kf.buoy = tuple.buoy;
        kf.baseHandMode = 'base-hold';
      });
    });
  }

  return result;
}

/**
 * Normalizes an English word to its root lemma for BSL sign lookup
 */
function normalizeToBslLemma(cleanWord: string): string {
  if (['PRAYING', 'PRAYS', 'PRAYED'].includes(cleanWord)) return 'PRAY';
  if (['CHURCHES', 'CHAPEL', 'SANCTUARY'].includes(cleanWord)) return 'CHURCH';
  if (['STUDENTS', 'PUPILS', 'CHILDREN'].includes(cleanWord)) return 'PUPIL';
  if (['TEACHERS', 'TEACHING'].includes(cleanWord)) return 'TEACHER';
  if (['BOOKS', 'READING', 'READS'].includes(cleanWord)) return 'BOOK';
  if (['GIVING', 'GIVES', 'GAVE'].includes(cleanWord)) return 'GIVE';
  if (['HELPING', 'HELPS', 'HELPED'].includes(cleanWord)) return 'HELP';
  if (['SHOWING', 'SHOWS', 'SHOWED'].includes(cleanWord)) return 'SHOW';
  if (['TELLING', 'TELLS', 'TOLD'].includes(cleanWord)) return 'TELL';
  if (['ASKING', 'ASKS', 'ASKED'].includes(cleanWord)) return 'ASK';
  if (['EXPLAINING', 'EXPLAINS', 'EXPLAINED'].includes(cleanWord)) return 'EXPLAIN';
  if (['LOOKING', 'LOOKS', 'LOOKED'].includes(cleanWord)) return 'LOOK';
  if (['UNDERSTANDING', 'UNDERSTOOD'].includes(cleanWord)) return 'UNDERSTAND';
  if (['LOVES', 'LOVING', 'LOVED'].includes(cleanWord)) return 'LOVE';
  if (['STARTING', 'STARTS', 'STARTED'].includes(cleanWord)) return 'START';
  if (['STOPPING', 'STOPS', 'STOPPED'].includes(cleanWord)) return 'STOP';
  if (['FINISHING', 'FINISHES', 'FINISHED'].includes(cleanWord)) return 'FINISH';
  if (['QUESTIONS'].includes(cleanWord)) return 'WHAT';
  return cleanWord;
}

/**
 * Core Linguistic Pipeline: Transforms English Text into BSL Level 2/3 Natural Syntax
 */
export function analyzeAndTransformBslGrammar(
  text: string,
  options?: BslGrammarMode | { mode?: BslGrammarMode }
): BslGrammarAnalysis {
  const mode = typeof options === 'string' ? options : options?.mode || 'bsl-natural';
  const cleanInput = (text || '').trim();

  const loci: Record<BslLocusId, BslLocus> = {
    ME: { ...DEFAULT_BSL_LOCI.ME },
    YOU: { ...DEFAULT_BSL_LOCI.YOU },
    LOCUS_A: { ...DEFAULT_BSL_LOCI.LOCUS_A },
    LOCUS_B: { ...DEFAULT_BSL_LOCI.LOCUS_B },
    LOCUS_C: { ...DEFAULT_BSL_LOCI.LOCUS_C },
    LOCUS_D: { ...DEFAULT_BSL_LOCI.LOCUS_D },
    LOCUS_E: { ...DEFAULT_BSL_LOCI.LOCUS_E },
    LOCUS_F: { ...DEFAULT_BSL_LOCI.LOCUS_F },
    LOCUS_HIGH: { ...DEFAULT_BSL_LOCI.LOCUS_HIGH },
    LOCUS_LOW: { ...DEFAULT_BSL_LOCI.LOCUS_LOW },
  };

  if (!cleanInput) {
    return {
      originalText: '',
      mode,
      sentenceType: 'statement',
      tokens: [],
      glossSequence: '',
      activeLoci: loci,
      nmfSummary: { eyebrows: 'neutral', headTilt: 'neutral', mouthCue: '' },
      stream: [],
    };
  }

  const rawWords = cleanInput.split(/\s+/).filter(Boolean);
  const isQuestionMark = cleanInput.endsWith('?');

  // Detect sentence types
  const upperWords = rawWords.map((w) => w.toUpperCase().replace(/[^A-Z-]/g, ''));
  const hasConditionalLeader = upperWords.length > 0 && (upperWords[0] === 'IF' || upperWords[0] === 'SUPPOSE');
  const hasWhQuestion = upperWords.some((w) => WH_QUESTION_WORDS.has(w));
  const hasPolarLeader = upperWords.length > 0 && POLAR_QUESTION_LEADERS.has(upperWords[0]);
  const hasNegation = upperWords.some((w) => NEGATION_WORDS.has(w));

  let sentenceType: BslGrammarAnalysis['sentenceType'] = 'statement';
  if (hasConditionalLeader) {
    sentenceType = 'conditional';
  } else if (hasWhQuestion) {
    sentenceType = 'wh-question';
  } else if (isQuestionMark || hasPolarLeader) {
    sentenceType = 'polar-question';
  } else if (hasNegation) {
    sentenceType = 'negation';
  }

  // 1. If explicit Fingerspell mode (BANZSL 2-handed or ASL 1-handed)
  if (mode === 'fingerspell' || mode === 'asl-fingerspell') {
    const isAslSpell = mode === 'asl-fingerspell';
    const tokens: BslGrammarToken[] = [];
    const stream: BslHandPose[] = [];

    rawWords.forEach((raw, wIdx) => {
      const clean = raw.toUpperCase().replace(/[^A-Z-]/g, '');
      if (!clean) return;
      tokens.push({
        originalWord: raw,
        cleanWord: clean,
        gloss: clean.split('').join('-'),
        role: 'fingerspell',
        isFingerspelled: true,
      });

      for (const char of clean) {
        if (isAslSpell) {
          const aslPoses = getAslLetterPoses(char);
          if (aslPoses.length > 0) {
            aslPoses.forEach((p) => stream.push({ ...p, baseHandMode: 'rest' }));
          }
        } else if (BSL_ALPHABET_POSES[char]) {
          stream.push(BSL_ALPHABET_POSES[char]);
        }
      }
      if (wIdx < rawWords.length - 1) {
        stream.push({
          letter: ' ',
          label: 'Word Boundary',
          rule: 'Neutral transition between words',
          isVowel: false,
          targetTip: DOMINANT_REST_POSE,
          targetKnuckle: DOMINANT_REST_KNUCKLE,
          targetWrist: DOMINANT_REST_WRIST,
          baseHandMode: 'rest',
        });
      }
    });

    return {
      originalText: cleanInput,
      mode,
      sentenceType,
      tokens,
      glossSequence: tokens.map((t) => t.gloss).join(' '),
      activeLoci: loci,
      nmfSummary: { eyebrows: 'neutral', headTilt: 'neutral', mouthCue: '' },
      stream,
    };
  }

  // 2. If Sign Supported English (SSE / Level 1)
  if (mode === 'sse') {
    const tokens: BslGrammarToken[] = [];
    const stream: BslHandPose[] = [];

    for (let wIdx = 0; wIdx < rawWords.length; wIdx++) {
      const raw = rawWords[wIdx];

      // Generative Rule E: Phrase-level Number + Time/Frequency Incorporation (e.g. "3 days", "2 hours", "5 times")
      if (wIdx < rawWords.length - 1) {
        const numTime = resolveBslNumberTimePhrase(raw, rawWords[wIdx + 1]);
        if (numTime) {
          tokens.push({
            originalWord: `${raw} ${rawWords[wIdx + 1]}`,
            cleanWord: numTime.sign.word,
            gloss: numTime.gloss,
            role: numTime.aspect === 'habitual' ? 'modifier' : 'time',
            sign: numTime.sign,
            nmf: numTime.nmfOverride,
            aspect: numTime.aspect,
          });
          const total = numTime.sign.keyframes.length;
          numTime.sign.keyframes.forEach((kf, idx) => {
            const pose = signKeyframeToHandPose(numTime.sign, kf, idx, total);
            if (numTime.aspect) pose.aspect = numTime.aspect;
            if (numTime.nmfOverride) pose.nmf = { ...pose.nmf, ...numTime.nmfOverride };
            stream.push(pose);
          });
          wIdx++;
          continue;
        }
      }

      const clean = raw.toUpperCase().replace(/[^A-Z-]/g, '');
      if (!clean) continue;

      if (BSL_OMITTED_PARTICLES.has(clean)) {
        tokens.push({
          originalWord: raw,
          cleanWord: clean,
          gloss: `(${clean})`,
          role: 'particle',
        });
        continue;
      }

      const lemma = normalizeToBslLemma(clean);
      const directSign = lookupBslSign(lemma) || lookupBslSign(clean);
      const morphResult = directSign ? null : resolveBslWordByMorphology(clean);
      const sign = directSign || morphResult?.sign || null;

      if (sign) {
        const tokenNmf = morphResult?.nmfOverride;
        tokens.push({
          originalWord: raw,
          cleanWord: clean,
          gloss: morphResult?.gloss || sign.gloss || sign.word,
          role: 'verb',
          sign,
          nmf: tokenNmf,
        });
        const total = sign.keyframes.length;
        sign.keyframes.forEach((kf, idx) => {
          const pose = signKeyframeToHandPose(sign, kf, idx, total);
          if (tokenNmf) {
            pose.nmf = { ...pose.nmf, ...tokenNmf };
          }
          stream.push(pose);
        });
      } else {
        tokens.push({
          originalWord: raw,
          cleanWord: clean,
          gloss: clean.split('').join('-'),
          role: 'fingerspell',
          isFingerspelled: true,
        });
        for (const char of clean) {
          if (BSL_ALPHABET_POSES[char]) {
            stream.push(BSL_ALPHABET_POSES[char]);
          }
        }
      }

      if (wIdx < rawWords.length - 1 && stream.length > 0) {
        stream.push({
          letter: ' ',
          label: 'Word Boundary',
          rule: 'Neutral transition',
          isVowel: false,
          targetTip: DOMINANT_REST_POSE,
          targetKnuckle: DOMINANT_REST_KNUCKLE,
          targetWrist: DOMINANT_REST_WRIST,
        });
      }
    }

    return {
      originalText: cleanInput,
      mode,
      sentenceType,
      tokens,
      glossSequence: tokens.map((t) => t.gloss).join(' '),
      activeLoci: loci,
      nmfSummary: {
        eyebrows: sentenceType === 'wh-question' ? 'furrowed' : sentenceType === 'polar-question' ? 'raised' : 'neutral',
        headTilt: sentenceType === 'negation' ? 'shake' : 'neutral',
        mouthCue: '',
      },
      stream,
    };
  }

  // 3. If Makaton (Keyword Signing / SEN Communication Programme)
  // Essential Key Word Signing in English word order without fingerspelling cognitive clutter
  if (mode === 'makaton') {
    const tokens: BslGrammarToken[] = [];
    const stream: BslHandPose[] = [];

    for (let wIdx = 0; wIdx < rawWords.length; wIdx++) {
      const raw = rawWords[wIdx];
      const clean = raw.toUpperCase().replace(/[^A-Z-]/g, '');
      if (!clean) continue;

      // In Makaton, function words/articles are voiced in spoken speech but omitted from hand signing
      if (BSL_OMITTED_PARTICLES.has(clean)) {
        tokens.push({
          originalWord: raw,
          cleanWord: clean,
          gloss: `(${clean.toLowerCase()})`,
          role: 'particle',
        });
        continue;
      }

      // 1. Try 2-word phrase lookup in Makaton (e.g. "THANK YOU", "SOLAR SYSTEM", "HOLY BOOK")
      if (wIdx < rawWords.length - 1) {
        const nextClean = rawWords[wIdx + 1].toUpperCase().replace(/[^A-Z-]/g, '');
        const phrase = `${clean} ${nextClean}`;
        const makatonMatch = lookupMakatonSign(phrase);
        if (makatonMatch && makatonMatch.sign.keyframes.length > 0) {
          const { sign, stage } = makatonMatch;
          tokens.push({
            originalWord: `${raw} ${rawWords[wIdx + 1]}`,
            cleanWord: phrase,
            gloss: `[S${stage}] ${sign.gloss || sign.word}`,
            role: 'topic',
            sign,
            makatonStage: stage,
          });
          const total = sign.keyframes.length;
          const phraseLabel = `${raw} ${rawWords[wIdx + 1]}`.toLowerCase();
          sign.keyframes.forEach((kf, idx) => {
            const pose = signKeyframeToHandPose(sign, kf, idx, total);
            stream.push({
              ...pose,
              letter: sign.word,
              label: `Makaton S${stage} • ${sign.englishLabel || phraseLabel}`,
              classifier: undefined,
              aspect: undefined,
              buoy: undefined,
              ease: 'smooth',
              nmf: {
                eyebrows: 'raised',
                mouth: phraseLabel,
                headTilt: 'nod',
              },
            });
          });
          wIdx++;
          if (wIdx < rawWords.length - 1 && stream.length > 0) {
            stream.push({
              letter: ' ',
              label: 'Makaton Keyword Pause',
              rule: 'Gentle pause between core concepts',
              isVowel: false,
              targetTip: { ...DOMINANT_REST_POSE },
              targetKnuckle: { ...DOMINANT_REST_KNUCKLE },
              targetWrist: { ...DOMINANT_REST_WRIST },
              baseHandMode: 'rest',
              shape: 'flat-closed',
              palm: 'in',
              ease: 'spring',
            });
          }
          continue;
        }
      }

      // 2. Single keyword lookup strictly in Makaton Core Stages 1–8
      const lemma = normalizeToBslLemma(clean);
      const makatonMatch = lookupMakatonSign(lemma) || lookupMakatonSign(clean);

      if (makatonMatch && makatonMatch.sign.keyframes.length > 0) {
        const { sign, stage } = makatonMatch;
        tokens.push({
          originalWord: raw,
          cleanWord: clean,
          gloss: `[S${stage}] ${sign.gloss || sign.word}`,
          role: 'topic',
          sign,
          makatonStage: stage,
        });
        const total = sign.keyframes.length;
        sign.keyframes.forEach((kf, idx) => {
          const pose = signKeyframeToHandPose(sign, kf, idx, total);
          stream.push({
            ...pose,
            letter: sign.word,
            label: `Makaton S${stage} • ${sign.englishLabel || raw.toLowerCase()}`,
            classifier: undefined,
            aspect: undefined,
            buoy: undefined,
            ease: 'smooth',
            nmf: {
              eyebrows: 'raised',
              mouth: raw.toLowerCase(),
              headTilt: 'nod',
            },
          });
        });
      } else {
        // In Makaton, untranslated or secondary words are spoken naturally without fingerspelling overload
        tokens.push({
          originalWord: raw,
          cleanWord: clean,
          gloss: `~${clean.toLowerCase()}~`,
          role: 'particle',
        });
      }

      if (wIdx < rawWords.length - 1 && stream.length > 0) {
        const lastPose = stream[stream.length - 1];
        if (lastPose && lastPose.letter !== ' ') {
          stream.push({
            letter: ' ',
            label: 'Makaton Keyword Pause',
            rule: 'Gentle pause between core concepts',
            isVowel: false,
            targetTip: { ...DOMINANT_REST_POSE },
            targetKnuckle: { ...DOMINANT_REST_KNUCKLE },
            targetWrist: { ...DOMINANT_REST_WRIST },
            baseHandMode: 'rest',
            shape: 'flat-closed',
            palm: 'in',
            ease: 'spring',
          });
        }
      }
    }

    return {
      originalText: cleanInput,
      mode,
      sentenceType,
      tokens,
      glossSequence: tokens.map((t) => t.gloss).join(' '),
      activeLoci: loci,
      nmfSummary: {
        eyebrows: 'raised',
        headTilt: 'nod',
        mouthCue: cleanInput,
      },
      stream,
    };
  }

  // 4. Natural BSL Level 6 / ASL (Francosign) Topic-Comment Syntactic Transformation
  const isAsl = mode === 'asl-natural';
  const lookupSign = isAsl ? lookupAslSign : lookupBslSign;

  // Parse semantic constituents:
  const timeTokens: BslGrammarToken[] = [];
  const whQuestionTokens: BslGrammarToken[] = [];
  const negationTokens: BslGrammarToken[] = [];
  const coreTokens: {
    raw: string;
    clean: string;
    lemma: string;
    sign?: BslSign;
    role: BslGrammarRole;
    isPronoun1P?: boolean;
    isPronoun2P?: boolean;
    isPronoun3P?: boolean;
    gloss?: string;
    classifier?: BslClassifierPredicate;
    aspect?: BslAspect;
    nmfOverride?: Partial<BslNmf>;
  }[] = [];

  for (let i = 0; i < rawWords.length; i++) {
    const raw = rawWords[i];

    // Generative Rule E (UK BSL only): Phrase-level Number + Time/Frequency Incorporation (e.g. "3 days", "2 hours", "5 times")
    if (!isAsl && i < rawWords.length - 1) {
      const numTime = resolveBslNumberTimePhrase(raw, rawWords[i + 1]);
      if (numTime) {
        if (numTime.aspect === 'habitual') {
          coreTokens.push({
            raw: `${raw} ${rawWords[i + 1]}`,
            clean: numTime.sign.word,
            lemma: numTime.sign.word,
            sign: numTime.sign,
            role: 'modifier',
            gloss: numTime.gloss,
            aspect: numTime.aspect,
            nmfOverride: numTime.nmfOverride,
          });
        } else {
          timeTokens.push({
            originalWord: `${raw} ${rawWords[i + 1]}`,
            cleanWord: numTime.sign.word,
            gloss: numTime.gloss,
            role: 'time',
            sign: numTime.sign,
            nmf: { eyebrows: 'neutral', ...(numTime.nmfOverride || {}) },
          });
        }
        i++;
        continue;
      }
    }

    const clean = raw.toUpperCase().replace(/[^A-Z-]/g, '');
    if (!clean) continue;

    // Check 2-word phrase lookup first (e.g. "THANK YOU", "SOLAR SYSTEM", "HOLY BOOK")
    if (i < rawWords.length - 1) {
      const nextClean = rawWords[i + 1].toUpperCase().replace(/[^A-Z-]/g, '');
      const twoWord = `${clean} ${nextClean}`;
      const phraseSign = lookupSign(twoWord);
      if (phraseSign) {
        coreTokens.push({
          raw: `${raw} ${rawWords[i + 1]}`,
          clean: twoWord,
          lemma: twoWord,
          sign: phraseSign,
          role: 'topic',
        });
        i++;
        continue;
      }
    }

    // Temporal markers -> extracted for timeline fronting
    if (TIME_WORDS.has(clean)) {
      const timeSign = lookupSign(clean) || lookupSign(normalizeToBslLemma(clean));
      timeTokens.push({
        originalWord: raw,
        cleanWord: clean,
        gloss: timeSign?.gloss || clean,
        role: 'time',
        sign: timeSign ?? undefined,
        nmf: { eyebrows: 'neutral', mouth: clean.toLowerCase() },
      });
      continue;
    }

    // WH-Questions -> extracted for sentence-final positioning with furrowed eyebrows
    if (WH_QUESTION_WORDS.has(clean)) {
      const whSign = lookupSign(clean);
      whQuestionTokens.push({
        originalWord: raw,
        cleanWord: clean,
        gloss: whSign?.gloss || clean,
        role: 'question',
        sign: whSign ?? undefined,
        nmf: { eyebrows: 'furrowed', mouth: clean.toLowerCase(), headTilt: 'neutral' },
      });
      continue;
    }

    // Negations -> extracted for post-predicate placement with head shake
    if (NEGATION_WORDS.has(clean)) {
      const negSign = lookupSign('NOT') || lookupSign('NO');
      negationTokens.push({
        originalWord: raw,
        cleanWord: clean,
        gloss: 'NOT',
        role: 'negation',
        sign: negSign ?? undefined,
        nmf: { eyebrows: 'neutral', mouth: 'no', headTilt: 'shake' },
      });
      continue;
    }

    // Level 6 Causal Conjunctions (BECAUSE, SINCE) -> Transpile into Rhetorical Question WHY[RHQ]
    if (clean === 'BECAUSE' || clean === 'SINCE') {
      const whyRhqSign = lookupSign('WHY-RHQ') || lookupSign('WHY');
      coreTokens.push({
        raw,
        clean: 'WHY-RHQ',
        lemma: 'WHY-RHQ',
        sign: whyRhqSign || undefined,
        role: 'rhq',
        gloss: 'WHY[RHQ]',
      });
      continue;
    }

    // Level 6 Conditional Markers (IF, SUPPOSE) -> Transpile into SUPPOSE with raised brows
    if (clean === 'IF' || clean === 'SUPPOSE') {
      const supposeSign = lookupSign('SUPPOSE') || lookupSign('IF');
      coreTokens.push({
        raw,
        clean: 'SUPPOSE',
        lemma: 'SUPPOSE',
        sign: supposeSign || undefined,
        role: 'conditional',
        gloss: 'SUPPOSE',
      });
      continue;
    }

    // Level 6 Consequential Markers (THEREFORE, THUS) -> Transpile into RESULT
    if (clean === 'THEREFORE' || clean === 'THUS') {
      const resultSign = lookupSign('RESULT');
      coreTokens.push({
        raw,
        clean: 'RESULT',
        lemma: 'RESULT',
        sign: resultSign || undefined,
        role: 'topic',
        gloss: 'RESULT',
      });
      continue;
    }

    // Drop English auxiliary particles & copulas
    if (BSL_OMITTED_PARTICLES.has(clean)) {
      continue;
    }

    // Adverbial Non-Manual Markers -> captured as facial mouth morphemes modifying the predicate, not manual signs
    if (ADVERB_MOUTH_MAP[clean]) {
      continue;
    }

    // Temporal Aspect Markers -> modulate predicate trajectory cadence rather than separate manual signs
    if (ASPECT_MARKER_MAP[clean]) {
      continue;
    }

    const lemma = normalizeToBslLemma(clean);
    const directSign = lookupSign(lemma) || lookupSign(clean);

    let role: BslGrammarRole = 'topic';
    const isPronoun1 = PRONOUN_1P.has(clean);
    const isPronoun2 = PRONOUN_2P.has(clean);
    const isPronoun3 = PRONOUN_3P.has(clean);

    const classifierType = CLASSIFIER_VERB_MAP[clean] || CLASSIFIER_VERB_MAP[lemma];
    const isDirectionalWord = DIRECTIONAL_VERB_WORDS.has(clean) || DIRECTIONAL_VERB_WORDS.has(lemma);

    // Apply UK BSL productive word-building rules (compounding, derivation+mouthing,
    // negative incorporation, automatic compound splitting, number incorporation)
    // strictly for UK BSL so British signs never leak into ASL mode.
    const morphResult = !isAsl && !directSign && !classifierType && !isDirectionalWord
      ? resolveBslWordByMorphology(clean)
      : null;
    const sign = directSign || morphResult?.sign || null;

    if (classifierType) {
      role = 'classifier-predicate';
    } else if (isDirectionalWord) {
      role = 'directional-verb';
    } else if (isPronoun1 || isPronoun2 || isPronoun3) {
      role = 'subject';
    } else if (sign?.category === 'faith' || sign?.category === 'stem' || sign?.category === 'school') {
      role = 'topic';
    }

    coreTokens.push({
      raw,
      clean,
      lemma,
      sign: sign ?? undefined,
      role,
      gloss: morphResult?.gloss,
      nmfOverride: morphResult?.nmfOverride,
      isPronoun1P: isPronoun1,
      isPronoun2P: isPronoun2,
      isPronoun3P: isPronoun3,
    });
  }

  // Level 6 Temporal Aspect Markers
  let detectedAspect: BslAspect | undefined = undefined;
  for (const w of upperWords) {
    if (ASPECT_MARKER_MAP[w]) {
      detectedAspect = ASPECT_MARKER_MAP[w];
      break;
    }
  }

  // Level 6 Adverbial Non-Manual Mouth Morphemes
  let detectedAdverbMouth: string | undefined = undefined;
  for (const w of upperWords) {
    if (ADVERB_MOUTH_MAP[w]) {
      detectedAdverbMouth = ADVERB_MOUTH_MAP[w];
      break;
    }
  }

  // Assign Spatial Loci to entities and actors
  let subjectEntity: typeof coreTokens[0] | undefined;
  let objectEntity: typeof coreTokens[0] | undefined;
  let directionalVerb: typeof coreTokens[0] | undefined;
  let classifierPredicateToken: typeof coreTokens[0] | undefined;

  for (const token of coreTokens) {
    if (token.role === 'classifier-predicate') {
      classifierPredicateToken = token;
    } else if (token.role === 'directional-verb') {
      directionalVerb = token;
    }
  }

  if (directionalVerb || classifierPredicateToken) {
    for (const token of coreTokens) {
      if (token === directionalVerb || token === classifierPredicateToken) continue;
      if (!subjectEntity) {
        subjectEntity = token;
      } else if (!objectEntity) {
        objectEntity = token;
      }
    }
  } else {
    // Non-directional sentence
    if (coreTokens.length === 1) {
      subjectEntity = coreTokens[0];
    } else if (coreTokens.length === 2) {
      subjectEntity = coreTokens[0];
      objectEntity = coreTokens[1];
    } else if (coreTokens.length >= 3) {
      // In English S-V-O sentences like "GOD BLESS EARTH" or "PUPIL READ BOOK",
      // the middle constituent is the predicate verb and the last constituent is the object entity.
      const lastToken = coreTokens[coreTokens.length - 1];
      const middleToken = coreTokens[1];
      if (HIERARCHICAL_LOW_ENTITIES.has(lastToken.clean) || HIERARCHICAL_HIGH_ENTITIES.has(lastToken.clean) || !middleToken.sign) {
        subjectEntity = coreTokens[0];
        middleToken.role = 'verb';
        objectEntity = lastToken;
      } else {
        subjectEntity = coreTokens[0];
        objectEntity = coreTokens[1];
      }
    }
  }

  // Allocate spatial loci (Level 6 Multi-Loci & Vertical Elevation Registers)
  let fromLocus: BslLocusId = 'ME';
  let toLocus: BslLocusId = 'YOU';

  if (subjectEntity) {
    if (subjectEntity.isPronoun1P) {
      fromLocus = 'ME';
    } else if (subjectEntity.isPronoun2P) {
      fromLocus = 'YOU';
    } else if (HIERARCHICAL_HIGH_ENTITIES.has(subjectEntity.clean)) {
      fromLocus = 'LOCUS_HIGH';
      loci.LOCUS_HIGH.assignedEntity = subjectEntity.clean;
    } else if (HIERARCHICAL_LOW_ENTITIES.has(subjectEntity.clean)) {
      fromLocus = 'LOCUS_LOW';
      loci.LOCUS_LOW.assignedEntity = subjectEntity.clean;
    } else {
      fromLocus = 'LOCUS_A';
      loci.LOCUS_A.assignedEntity = subjectEntity.clean;
    }
  }

  if (objectEntity) {
    if (objectEntity.isPronoun1P) {
      toLocus = 'ME';
    } else if (objectEntity.isPronoun2P) {
      toLocus = 'YOU';
    } else if (HIERARCHICAL_HIGH_ENTITIES.has(objectEntity.clean)) {
      toLocus = 'LOCUS_HIGH';
      loci.LOCUS_HIGH.assignedEntity = objectEntity.clean;
    } else if (HIERARCHICAL_LOW_ENTITIES.has(objectEntity.clean)) {
      toLocus = 'LOCUS_LOW';
      loci.LOCUS_LOW.assignedEntity = objectEntity.clean;
    } else {
      const fl = fromLocus as string;
      toLocus = fl === 'LOCUS_A' ? 'LOCUS_B' : (fl === 'LOCUS_B' ? 'LOCUS_C' : 'LOCUS_A');
      loci[toLocus].assignedEntity = objectEntity.clean;
    }
  }

  // If classifier predicate is active, synthesize its 3D procedural keyframes
  if (classifierPredicateToken) {
    const clType =
      CLASSIFIER_VERB_MAP[classifierPredicateToken.clean] ||
      CLASSIFIER_VERB_MAP[classifierPredicateToken.lemma] ||
      'proform-v';
    const classifierSign = generateClassifierPredicate(clType, {
      fromLocus,
      toLocus,
      aspect: detectedAspect || 'neutral',
      entityLabel: subjectEntity?.clean,
    });
    classifierPredicateToken.sign = classifierSign;
    classifierPredicateToken.classifier = classifierSign.classifier;
    classifierPredicateToken.aspect = detectedAspect || 'neutral';
    classifierPredicateToken.gloss = classifierSign.gloss;
  }

  // If directional agreement verb is active, synthesize its 3D procedural agreement sign
  if (directionalVerb) {
    const dirType =
      DIRECTIONAL_VERB_MAP[directionalVerb.clean] ||
      DIRECTIONAL_VERB_MAP[directionalVerb.lemma];
    if (dirType) {
      const dirSign = generateDirectionalAgreementSign(dirType, {
        fromLocus,
        toLocus,
        aspect: detectedAspect || 'neutral',
      });
      directionalVerb.sign = dirSign;
      directionalVerb.gloss = dirSign.gloss;
    }
  }

  // Level 6 Constructed Action / Role Shift Detection
  const hasDialogueCue = ['SAID', 'ASKED', 'TOLD', 'EXPLAINED', 'REPLIED', 'SPOKE', 'COMMANDED', 'PRAYED'].some((w) =>
    upperWords.includes(w)
  );
  let activeRoleShift: { agent: string; yaw: number; elevation?: BslElevation } | undefined = undefined;
  if (hasDialogueCue && subjectEntity) {
    const fl = fromLocus as string;
    const isLeftLocus = fl === 'LOCUS_A' || fl === 'LOCUS_C' || fl === 'LOCUS_E';
    const isRightLocus = fl === 'LOCUS_B' || fl === 'LOCUS_D' || fl === 'LOCUS_F';
    const yaw = isLeftLocus ? -20 : isRightLocus ? 20 : -15;
    activeRoleShift = {
      agent: subjectEntity.clean,
      yaw,
      elevation: loci[fromLocus]?.elevation || 'mid',
    };
  }

  // Build the reordered Natural BSL Token Sequence:
  const reorderedTokens: BslGrammarToken[] = [];
  const rhqIndex = coreTokens.findIndex((t) => t.role === 'rhq');

  if (rhqIndex !== -1) {
    // -------------------------------------------------------------------------
    // Level 6 Rhetorical Questioning Architecture:
    // [EFFECT TOPIC/PREDICATE] -> [RHQ: WHY? (brows up, tilt right)] -> [CAUSE (nod)]
    // -------------------------------------------------------------------------
    timeTokens.forEach((t) => reorderedTokens.push(t));

    const effectTokens = coreTokens.slice(0, rhqIndex);
    effectTokens.forEach((t) => {
      reorderedTokens.push({
        originalWord: t.raw,
        cleanWord: t.clean,
        gloss: t.gloss || t.sign?.gloss || t.clean,
        role: 'topic',
        sign: t.sign,
        nmf: {
          eyebrows: 'neutral',
          mouth: t.clean.toLowerCase(),
          ...(t.nmfOverride || {}),
        },
      });
    });

    const rhqTok = coreTokens[rhqIndex];
    reorderedTokens.push({
      originalWord: rhqTok.raw,
      cleanWord: 'WHY-RHQ',
      gloss: 'WHY[RHQ]',
      role: 'rhq',
      sign: rhqTok.sign || lookupSign('WHY-RHQ') || lookupSign('WHY') || undefined,
      nmf: {
        eyebrows: 'raised',
        headTilt: 'tilt-right',
        mouth: 'why',
      },
    });

    const causeTokens = coreTokens.slice(rhqIndex + 1);
    causeTokens.forEach((t) => {
      reorderedTokens.push({
        originalWord: t.raw,
        cleanWord: t.clean,
        gloss: t.gloss || t.sign?.gloss || t.clean,
        role: 'cause',
        sign: t.sign,
        nmf: {
          eyebrows: 'neutral',
          headTilt: 'nod',
          mouth: t.clean.toLowerCase(),
          ...(t.nmfOverride || {}),
        },
      });
    });

    negationTokens.forEach((t) => reorderedTokens.push(t));
    whQuestionTokens.forEach((t) => reorderedTokens.push(t));
  } else if (sentenceType === 'conditional') {
    // -------------------------------------------------------------------------
    // Level 6 Conditional Architecture:
    // [COND] SUPPOSE (brows up) -> Condition Clause (brows up) -> Consequence (nod)
    // -------------------------------------------------------------------------
    timeTokens.forEach((t) => reorderedTokens.push(t));

    const condTok = coreTokens.find((t) => t.role === 'conditional');
    reorderedTokens.push({
      originalWord: condTok?.raw || 'if',
      cleanWord: 'SUPPOSE',
      gloss: 'SUPPOSE',
      role: 'conditional',
      sign: condTok?.sign || lookupSign('SUPPOSE') || lookupSign('IF') || undefined,
      nmf: {
        eyebrows: 'raised',
        headTilt: 'tilt-left',
        mouth: 'suppose',
      },
    });

    const contentTokens = coreTokens.filter((t) => t.role !== 'conditional');
    const midPoint = Math.max(1, Math.floor(contentTokens.length / 2));
    const ifTokens = contentTokens.slice(0, midPoint);
    const thenTokens = contentTokens.slice(midPoint);

    ifTokens.forEach((t) => {
      reorderedTokens.push({
        originalWord: t.raw,
        cleanWord: t.clean,
        gloss: t.gloss || t.sign?.gloss || t.clean,
        role: 'topic',
        sign: t.sign,
        nmf: {
          eyebrows: 'raised',
          headTilt: 'tilt-left',
          mouth: t.clean.toLowerCase(),
          ...(t.nmfOverride || {}),
        },
      });
    });

    thenTokens.forEach((t) => {
      reorderedTokens.push({
        originalWord: t.raw,
        cleanWord: t.clean,
        gloss: t.gloss || t.sign?.gloss || t.clean,
        role: 'topic',
        sign: t.sign,
        nmf: {
          eyebrows: 'neutral',
          headTilt: 'nod',
          mouth: t.clean.toLowerCase(),
          ...(t.nmfOverride || {}),
        },
      });
    });

    negationTokens.forEach((t) => reorderedTokens.push(t));
  } else {
    // Standard Topic-Comment Architecture:
    // Order: [TIME] -> [TOPIC / OBJECT] -> [SUBJECT (Locus)] -> [DIRECTIONAL VERB / CLASSIFIER] -> [NEGATION] -> [WH-QUESTION]
    timeTokens.forEach((t) => {
      reorderedTokens.push(t);
    });

    if (objectEntity) {
      reorderedTokens.push({
        originalWord: objectEntity.raw,
        cleanWord: objectEntity.clean,
        gloss: objectEntity.gloss || objectEntity.sign?.gloss || objectEntity.clean,
        role: 'topic',
        locus: toLocus,
        sign: objectEntity.sign,
        nmf: {
          eyebrows: 'neutral',
          mouth: (detectedAdverbMouth as any) || objectEntity.clean.toLowerCase(),
          ...(objectEntity.nmfOverride || {}),
        },
      });
    }

    if (subjectEntity) {
      reorderedTokens.push({
        originalWord: subjectEntity.raw,
        cleanWord: subjectEntity.clean,
        gloss: subjectEntity.gloss || subjectEntity.sign?.gloss || subjectEntity.clean,
        role: 'subject',
        locus: fromLocus,
        sign: subjectEntity.sign,
        nmf: {
          eyebrows: 'neutral',
          mouth: objectEntity ? subjectEntity.clean.toLowerCase() : (detectedAdverbMouth as any) || subjectEntity.clean.toLowerCase(),
          roleShift: activeRoleShift,
          ...(subjectEntity.nmfOverride || {}),
        },
      });
    }

    coreTokens.forEach((token) => {
      if (token === subjectEntity || token === objectEntity || token === directionalVerb || token === classifierPredicateToken) return;
      const tokenLocus = HIERARCHICAL_HIGH_ENTITIES.has(token.clean)
        ? 'LOCUS_HIGH'
        : HIERARCHICAL_LOW_ENTITIES.has(token.clean)
        ? 'LOCUS_LOW'
        : undefined;
      if (tokenLocus) {
        loci[tokenLocus].assignedEntity = token.clean;
      }
      reorderedTokens.push({
        originalWord: token.raw,
        cleanWord: token.clean,
        gloss: token.gloss || token.sign?.gloss || token.clean,
        role: token.role,
        locus: tokenLocus,
        sign: token.sign,
        nmf: {
          eyebrows: 'neutral',
          mouth: (detectedAdverbMouth as any) || token.clean.toLowerCase(),
          roleShift: activeRoleShift,
          ...(token.nmfOverride || {}),
        },
      });
    });

    if (classifierPredicateToken) {
      reorderedTokens.push({
        originalWord: classifierPredicateToken.raw,
        cleanWord: classifierPredicateToken.clean,
        gloss: classifierPredicateToken.gloss ?? classifierPredicateToken.clean,
        role: 'classifier-predicate',
        directionalFrom: fromLocus,
        directionalTo: toLocus,
        classifier: classifierPredicateToken.classifier,
        aspect: classifierPredicateToken.aspect,
        sign: classifierPredicateToken.sign,
        nmf: {
          eyebrows: 'neutral',
          mouth: (detectedAdverbMouth as any) || classifierPredicateToken.sign?.keyframes[0]?.nmf?.mouth || classifierPredicateToken.clean.toLowerCase(),
          roleShift: activeRoleShift,
        },
      });
    } else if (directionalVerb) {
      reorderedTokens.push({
        originalWord: directionalVerb.raw,
        cleanWord: directionalVerb.clean,
        gloss: directionalVerb.gloss || `${directionalVerb.sign?.gloss || directionalVerb.clean}[${fromLocus}→${toLocus}]`,
        role: 'directional-verb',
        directionalFrom: fromLocus,
        directionalTo: toLocus,
        sign: directionalVerb.sign,
        nmf: {
          eyebrows: sentenceType === 'wh-question' ? 'furrowed' : 'neutral',
          mouth: detectedAdverbMouth || directionalVerb.clean.toLowerCase(),
          roleShift: activeRoleShift,
        },
      });
    }

    negationTokens.forEach((t) => {
      reorderedTokens.push(t);
    });
  }

  // 7. WH-QUESTION AT THE END (with furrowed eyebrows)
  whQuestionTokens.forEach((t) => {
    reorderedTokens.push(t);
  });

  // Authentic BSL Clause-Level Non-Manual Scope:
  // - Polar (Yes/No) questions: raised eyebrows span the entire question clause, with nod on final sign.
  // - WH-questions: furrowed eyebrows span the predicate/final question phrase.
  // - Negations: headshake + furrowed brows span both the negated predicate and the NOT sign.
  if (sentenceType === 'polar-question' && reorderedTokens.length > 0) {
    reorderedTokens.forEach((tok, idx) => {
      tok.nmf = {
        ...tok.nmf,
        eyebrows: 'raised',
        ...(idx === reorderedTokens.length - 1 ? { headTilt: 'nod' } : {}),
      };
    });
  } else if (sentenceType === 'wh-question' && reorderedTokens.length > 0) {
    reorderedTokens.forEach((tok) => {
      if (tok.role === 'question' || tok.role === 'verb' || tok.role === 'directional-verb' || tok.role === 'classifier-predicate') {
        tok.nmf = {
          ...tok.nmf,
          eyebrows: 'furrowed',
        };
      }
    });
  } else if (sentenceType === 'negation' && reorderedTokens.length > 0) {
    reorderedTokens.forEach((tok, idx) => {
      const isNegatedPredicate =
        tok.role === 'negation' ||
        tok.role === 'verb' ||
        tok.role === 'directional-verb' ||
        tok.role === 'classifier-predicate' ||
        idx >= reorderedTokens.length - 2;
      if (isNegatedPredicate) {
        tok.nmf = {
          ...tok.nmf,
          eyebrows: tok.nmf?.eyebrows && tok.nmf.eyebrows !== 'neutral' ? tok.nmf.eyebrows : 'furrowed',
          headTilt: 'shake',
        };
      }
    });
  }

  // Preserve authentic lexicon keyframe NMFs (e.g. HAPPY smile, BIG puffed-cheeks, GOD raised brows)
  // while allowing grammatical clause NMFs (questions, negation, conditionals, adverbial mouth morphemes)
  // to take priority when explicitly non-neutral.
  const SPECIAL_MOUTH_MORPHEMES = new Set([
    'open',
    'puffed-cheeks',
    'pursed',
    'round',
    'tight-lips',
    'mm',
    'th',
    'f-mouth',
    'smile',
  ]);

  const mergeKeyframeAndTokenNmf = (
    kfNmf: BslNmf | undefined,
    tokNmf: BslNmf | undefined
  ): BslNmf | undefined => {
    if (!kfNmf && !tokNmf) return undefined;
    if (!tokNmf) return kfNmf;
    if (!kfNmf) return tokNmf;

    const eyebrows =
      tokNmf.eyebrows && tokNmf.eyebrows !== 'neutral'
        ? tokNmf.eyebrows
        : kfNmf.eyebrows ?? tokNmf.eyebrows;

    const tokMouthIsSpecial = Boolean(tokNmf.mouth && SPECIAL_MOUTH_MORPHEMES.has(tokNmf.mouth));
    const kfMouthIsSpecial = Boolean(kfNmf.mouth && SPECIAL_MOUTH_MORPHEMES.has(kfNmf.mouth));
    const mouth = tokMouthIsSpecial
      ? tokNmf.mouth
      : kfMouthIsSpecial
      ? kfNmf.mouth
      : tokNmf.mouth || kfNmf.mouth;

    const headTilt =
      tokNmf.headTilt && tokNmf.headTilt !== 'neutral'
        ? tokNmf.headTilt
        : kfNmf.headTilt ?? tokNmf.headTilt;

    return {
      ...kfNmf,
      ...tokNmf,
      eyebrows,
      mouth,
      headTilt,
      gaze: tokNmf.gaze ?? kfNmf.gaze,
      roleShift: tokNmf.roleShift ?? kfNmf.roleShift,
    };
  };

  // Synthesize procedural 3D stream with modulated directional vectors
  const stream: BslHandPose[] = [];

  for (let tIdx = 0; tIdx < reorderedTokens.length; tIdx++) {
    const tok = reorderedTokens[tIdx];

    if (tok.role === 'directional-verb' && tok.sign && tok.directionalFrom && tok.directionalTo) {
      // If directional sign is procedurally synthesized with baked loci/curves, use them directly;
      // otherwise modulate keyframes across loci vectors.
      const fromPt = loci[tok.directionalFrom].coords;
      const toPt = loci[tok.directionalTo].coords;
      const modulatedKfs = tok.sign.id.startsWith('dir-')
        ? tok.sign.keyframes
        : modulateDirectionalKeyframes(tok.sign, fromPt, toPt);
      const totalKf = modulatedKfs.length;

      modulatedKfs.forEach((kf, kfIdx) => {
        const pose = signKeyframeToHandPose(tok.sign!, kf, kfIdx, totalKf);
        pose.nmf = mergeKeyframeAndTokenNmf(pose.nmf, tok.nmf);
        stream.push(pose);
      });
    } else if (tok.sign) {
      // Whole-Word sign or Classifier Predicate
      const totalKf = tok.sign.keyframes.length;
      tok.sign.keyframes.forEach((kf, kfIdx) => {
        const pose = signKeyframeToHandPose(tok.sign!, kf, kfIdx, totalKf);
        if (tok.classifier) pose.classifier = tok.classifier;
        if (tok.aspect) pose.aspect = tok.aspect;
        if (tok.buoy) pose.buoy = tok.buoy;
        pose.nmf = mergeKeyframeAndTokenNmf(pose.nmf, tok.nmf);
        stream.push(pose);
      });
    } else {
      // 1. Attempt BSL Level 6 Semantic Classifier Predicate synthesis
      const classifierMatch = mapWordToClassifier(tok.cleanWord);

      if (classifierMatch) {
        const clSign = generateClassifierPredicate(classifierMatch.type, {
          entityLabel: tok.cleanWord,
          ...classifierMatch.options,
        });

        tok.classifier = clSign.classifier || {
          type: classifierMatch.type,
          entityLabel: tok.cleanWord,
        };
        tok.sign = clSign;
        tok.isFingerspelled = false;

        const totalKf = clSign.keyframes.length;
        clSign.keyframes.forEach((kf, kfIdx) => {
          const pose = signKeyframeToHandPose(clSign, kf, kfIdx, totalKf);
          if (tok.classifier) pose.classifier = tok.classifier;
          if (tok.aspect) pose.aspect = tok.aspect;
          if (tok.buoy) pose.buoy = tok.buoy;
          pose.nmf = mergeKeyframeAndTokenNmf(pose.nmf, tok.nmf);
          stream.push(pose);
        });
      } else {
        // 2. Un-lexiconed word without spatial proform: fallback to manual fingerspelling
        //    (ASL 1-handed Francosign alphabet when in ASL mode; BANZSL 2-handed alphabet in BSL mode)
        tok.isFingerspelled = true;
        for (const char of tok.cleanWord) {
          if (isAsl) {
            const aslPoses = getAslLetterPoses(char);
            for (const basePose of aslPoses) {
              const pose = { ...basePose, baseHandMode: 'rest' as BslBaseHandMode };
              if (tok.nmf) pose.nmf = tok.nmf;
              if (tok.buoy) pose.buoy = tok.buoy;
              stream.push(pose);
            }
          } else if (BSL_ALPHABET_POSES[char]) {
            const pose = { ...BSL_ALPHABET_POSES[char] };
            if (tok.nmf) pose.nmf = tok.nmf;
            if (tok.buoy) pose.buoy = tok.buoy;
            stream.push(pose);
          }
        }
      }
    }
    // Add neutral transition boundary between words, smoothly carrying active clause NMF posture
    // (eyebrows, role-shift, negation headshake) so facial grammar doesn't snap flat mid-clause.
    if (tIdx < reorderedTokens.length - 1 && stream.length > 0) {
      const nextTok = reorderedTokens[tIdx + 1];
      const prevPoseNmf = stream[stream.length - 1]?.nmf;
      const carryBrows =
        prevPoseNmf?.eyebrows && prevPoseNmf.eyebrows !== 'neutral' && prevPoseNmf.eyebrows === nextTok?.nmf?.eyebrows
          ? prevPoseNmf.eyebrows
          : 'neutral';
      const carryTilt =
        prevPoseNmf?.headTilt === 'shake' && nextTok?.nmf?.headTilt === 'shake' ? 'shake' : 'neutral';
      const carryRoleShift = prevPoseNmf?.roleShift && nextTok?.nmf?.roleShift ? prevPoseNmf.roleShift : undefined;
      stream.push({
        letter: ' ',
        label: 'Boundary',
        rule: 'Neutral transition between signs',
        isVowel: false,
        targetTip: { ...DOMINANT_REST_POSE },
        targetKnuckle: { ...DOMINANT_REST_KNUCKLE },
        targetWrist: { ...DOMINANT_REST_WRIST },
        baseHandMode: 'rest',
        shape: 'flat-closed',
        palm: 'in',
        ease: 'spring',
        nmf: {
          eyebrows: carryBrows,
          mouth: 'closed',
          headTilt: carryTilt,
          ...(carryRoleShift ? { roleShift: carryRoleShift } : {}),
        },
      });
    }
  }

  // Compose human-readable BSL gloss sequence
  const glossSequence = reorderedTokens
    .map((t) => {
      let badge = `[${t.role.toUpperCase()}]`;
      if (t.role === 'time') badge = '[TIME]';
      if (t.role === 'topic') badge = `[TOPIC]`;
      if (t.role === 'subject') badge = `[SUBJ(${t.locus || ''})]`;
      if (t.role === 'directional-verb') badge = `[DIR-VERB(${t.directionalFrom}→${t.directionalTo})]`;
      if (t.role === 'question') badge = '[WH-?]';
      if (t.role === 'negation') badge = '[NEG]';
      if (t.role === 'rhq') badge = '[RHQ]';
      if (t.role === 'cause') badge = '[CAUSE]';
      if (t.role === 'conditional') badge = '[COND]';
      if (t.role === 'buoy') badge = '[BUOY]';
      return `${badge} ${t.gloss}`;
    })
    .join('  ➔  ');

  return {
    originalText: cleanInput,
    mode,
    sentenceType,
    tokens: reorderedTokens,
    glossSequence,
    activeLoci: loci,
    nmfSummary: {
      eyebrows: sentenceType === 'wh-question' ? 'furrowed' : (sentenceType === 'polar-question' || sentenceType === 'conditional') ? 'raised' : 'neutral',
      headTilt: sentenceType === 'negation' ? 'shake' : (sentenceType === 'polar-question' || sentenceType === 'conditional') ? 'nod' : 'neutral',
      mouthCue: cleanInput.slice(0, 15),
    },
    stream,
  };
}
