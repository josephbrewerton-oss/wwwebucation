/**
 * src/utils/bslMorphologyEngine.ts
 *
 * St Joseph's Educational Media Suite - UK BSL (BANZSL) Productive Morphology & Word-Building Engine
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Implements the five foundational productive word-building rules of British Sign Language
 * on top of the verified 232-sign S-Expression corpus (`static/lexicons/bsl-signs.ast`)
 * with ZERO external dependencies and ZERO static lexicon bloat:
 *
 *  1. Inflectional & Derivational Stemming + BSL Mouthing Disambiguation
 *     (e.g. RESISTOR -> RESISTANCE [mouth: "resistor"], EUCHARISTIC -> EUCHARIST [mouth: "eucharistic"])
 *  2. Curated UK BSL Productive Compounding (Phonological Assimilation)
 *     (e.g. CIRCUIT -> CURRENT+CIRCLE, TEMPERATURE -> HEAT+BALANCE, PHOTOSYNTHESIS -> LIGHT+PLANT)
 *  3. Automatic 2-Part English Compound Splitting
 *     (e.g. SUNRISE -> SUN+UP, SCHOOLBOOK -> SCHOOL+BOOK, TIMELINE -> TIME+LINE, UNDERWATER -> UNDER+WATER)
 *  4. BSL Negative Incorporation (Furrowed Brows + Head-Shake + Negation Release)
 *     (e.g. DISLIKE -> NEG(LIKE), UNBALANCED -> NEG(BALANCE), POWERLESS -> NEG(ENERGY))
 *  5. Number, Quantifier & Temporal Incorporation
 *     (e.g. ZERO -> CIRCLE["zero"], TWICE -> TWO+AGAIN, HALF -> FRACTION+TWO, FOUR..TEN -> NUMBER["four".."ten"])
 */

import {
  BslSign,
  BslSignKeyframe,
  BslNmf,
  BslBaseHandMode,
  lookupBslSign,
} from './bslLexicon';

export type BslMorphologyRuleType =
  | 'inflection'
  | 'derivation'
  | 'compound-curated'
  | 'compound-split'
  | 'compound-prefix'
  | 'compound-agent'
  | 'compound-degree'
  | 'compound-place-instrument'
  | 'negative-incorporation'
  | 'number-incorporation'
  | 'number-time-incorporation';

export interface BslMorphologyResult {
  sign: BslSign;
  rule: BslMorphologyRuleType;
  roots: string[];
  gloss: string;
  nmfOverride?: Partial<BslNmf>;
  aspect?: 'habitual' | 'intensive' | 'durative' | 'inceptive';
}

// Mirror of signKeyframeToHandPose base-hand defaults so cloned keyframes never lose
// their anatomical base-hand role when sign.word changes to the target word.
const MIRROR_BASE_WORDS = new Set([
  'PRAY', 'CHURCH', 'FORCE', 'LOVE', 'PEACE', 'BIBLE', 'BOOK', 'EARTH', 'SCIENCE', 'EQUAL', 'HEAT', 'FAST',
  'WHAT', 'WHERE', 'HOW', 'WELCOME', 'WAIT', 'FINISH', 'BIG', 'ALL', 'HOLY', 'TEACHER',
  'GIVE', 'EXPLAIN', 'TODAY', 'NOW', 'DISAGREE', 'WANT', 'CAN', 'FAMILY', 'HOME', 'PLAY', 'BED',
  'PRESSURE', 'VOLTAGE', 'TABERNACLE', 'CONSECRATE', 'RESULT', 'COMPARE',
]);

const VOWEL_BOARD_BASE_WORDS = new Set([
  'SCHOOL', 'HELP', 'LEARN', 'READ', 'WRITE', 'MATHS', 'NUMBER', 'GOOD', 'FRIEND', 'PLANET', 'ORBIT', 'GRAVITY', 'TIME', 'JESUS',
  'CROSS', 'START', 'STOP', 'SIT', 'STAND', 'CORRECT', 'HAPPY', 'MORE', 'AGAIN', 'SLOW',
  'SHOW', 'MORNING', 'AFTERNOON', 'AGREE', 'REMEMBER', 'CANNOT', 'PUPIL', 'DAD', 'WASH',
  'CURRENT', 'RESISTANCE', 'ATOM', 'FRACTION', 'SLOPE', 'PENDULUM', 'CHALICE', 'EUCHARIST', 'GENUFLECT', 'PROVE',
]);

function resolveEffectiveBaseHandMode(sign: BslSign, kf: BslSignKeyframe): BslBaseHandMode {
  if (kf.baseHandMode) return kf.baseHandMode;
  if (kf.buoy || sign.buoy) return 'base-hold';
  if (kf.baseHandOverride) return 'override';
  if (MIRROR_BASE_WORDS.has(sign.word)) return 'mirror';
  if (VOWEL_BOARD_BASE_WORDS.has(sign.word)) return 'vowel-board';
  return 'rest';
}

function cloneKeyframe(
  sign: BslSign,
  kf: BslSignKeyframe,
  overrides?: {
    mouth?: string;
    eyebrows?: BslNmf['eyebrows'];
    headTilt?: BslNmf['headTilt'];
    holdCap?: number;
    labelPrefix?: string;
  }
): BslSignKeyframe {
  const baseNmf: BslNmf = { ...(kf.nmf || {}) };
  if (overrides?.mouth !== undefined) baseNmf.mouth = overrides.mouth;
  if (overrides?.eyebrows !== undefined) baseNmf.eyebrows = overrides.eyebrows;
  if (overrides?.headTilt !== undefined) baseNmf.headTilt = overrides.headTilt;

  const holdVal = overrides?.holdCap !== undefined
    ? Math.min(kf.hold ?? 0.35, overrides.holdCap)
    : kf.hold;

  return {
    ...kf,
    label: overrides?.labelPrefix ? `${overrides.labelPrefix}: ${kf.label}` : kf.label,
    targetTip: { ...kf.targetTip },
    targetKnuckle: { ...kf.targetKnuckle },
    targetWrist: { ...kf.targetWrist },
    shape: kf.shape || 'flat',
    palm: kf.palm || 'in',
    hold: holdVal,
    baseHandMode: resolveEffectiveBaseHandMode(sign, kf),
    baseHandOverride: kf.baseHandOverride ? { ...kf.baseHandOverride } : undefined,
    nmf: Object.keys(baseNmf).length > 0 ? baseNmf : undefined,
  };
}

/**
 * Rule 1a: Curated Irregular Inflections & Mouthing-Disambiguated Derivational Families.
 * Every target value MUST be a canonical verified sign in `static/lexicons/bsl-signs.ast`.
 */
export const DERIVATIONAL_STEM_MAP: Readonly<Record<string, string>> = {
  // Irregular English verb inflections -> canonical BSL roots
  SAYS: 'TELL',
  SAID: 'TELL',
  SPEAK: 'TELL',
  SPEAKS: 'TELL',
  SPEAKING: 'TELL',
  SPOKE: 'TELL',
  SPOKEN: 'TELL',
  GIVEN: 'GIVE',
  TAKE: 'HOLD',
  TAKES: 'HOLD',
  TAKING: 'HOLD',
  TOOK: 'HOLD',
  TAKEN: 'HOLD',
  FALLEN: 'FALL',
  GREW: 'PLANT',
  GROWN: 'PLANT',
  HEARD: 'LISTEN',
  SAW: 'LOOK',
  SEEN: 'LOOK',
  BUILT: 'MAKE',
  FORM: 'MAKE',
  FORMS: 'MAKE',
  FORMED: 'MAKE',
  FORMING: 'MAKE',
  TAUGHT: 'TEACHER',
  WROTE: 'WRITE',
  WRITTEN: 'WRITE',
  BEGAN: 'START',
  BEGUN: 'START',
  STOOD: 'STAND',
  SAT: 'SIT',
  RAN: 'FAST',
  RUN: 'FAST',
  RUNS: 'FAST',
  RUNNING: 'FAST',
  HAPPEN: 'ACT',
  HAPPENS: 'ACT',
  HAPPENED: 'ACT',
  HAPPENING: 'ACT',
  OCCUR: 'ACT',
  OCCURS: 'ACT',
  OCCURRED: 'ACT',
  MODE: 'ACT',
  MODES: 'ACT',
  METHOD: 'ACT',
  PROCESS: 'ACT',
  FUNCTION: 'ACT',
  USE: 'ACT',
  USES: 'ACT',
  USED: 'ACT',
  USING: 'ACT',

  // Curriculum STEM & Electronics mouthing-disambiguated families
  ELECTRICAL: 'CURRENT',
  ELECTRIC: 'CURRENT',
  ELECTRICITY: 'CURRENT',
  CONDUCT: 'CURRENT',
  CONDUCTOR: 'CURRENT',
  RESISTOR: 'RESISTANCE',
  RESISTORS: 'RESISTANCE',
  RESISTIVE: 'RESISTANCE',
  VOLT: 'VOLTAGE',
  EQUIVALENCE: 'EQUAL',
  IDENTICAL: 'EQUAL',
  RADIANCE: 'LIGHT',
  RADIANT: 'LIGHT',
  BRIGHTNESS: 'LIGHT',
  SHINING: 'LIGHT',
  ELEVATION: 'UP',
  ELEVATED: 'UP',
  ASCENT: 'UP',
  RAISE: 'UP',
  RAISED: 'UP',
  RAISES: 'UP',
  INCREASE: 'MORE',
  INCREASES: 'MORE',
  INCREASED: 'MORE',
  INCREASING: 'MORE',
  DECREASE: 'SMALL',
  DECREASES: 'SMALL',
  DECREASED: 'SMALL',
  DECREASING: 'SMALL',
  LOWER: 'UNDER',
  MOLECULES: 'ATOM',
  ELECTRONS: 'ATOM',
  PROTON: 'ATOM',
  PROTONS: 'ATOM',
  NEUTRON: 'ATOM',
  NEUTRONS: 'ATOM',
  PARTICLE: 'ATOM',
  PARTICLES: 'ATOM',
  NUCLEI: 'ATOM',
  CANDLES: 'LAMP',
  BULB: 'LAMP',
  BULBS: 'LAMP',
  TORCH: 'LAMP',
  ROUND: 'CIRCLE',
  ROUNDED: 'CIRCLE',
  LOOP: 'CIRCLE',
  LOOPS: 'CIRCLE',
  RING: 'CIRCLE',
  DIRECTLY: 'LINE',
  DIRECT: 'LINE',
  STRAIGHT: 'LINE',
  PATH: 'LINE',
  PATHS: 'LINE',
  REPRESENT: 'SHOW',
  REPRESENTS: 'SHOW',
  REPRESENTED: 'SHOW',
  DISPLAYS: 'SHOW',
  UNIT: 'ONE',
  UNITS: 'ONE',
  ITEM: 'ONE',
  ITEMS: 'ONE',
  SINGLE: 'ONE',
  SECONDS: 'SECOND',
  HOURS: 'TIME',
  MINUTE: 'TIME',
  MINUTES: 'TIME',
  MOMENT: 'TIME',
  YEAR: 'TIME',
  YEARS: 'TIME',
  MONTH: 'TIME',
  MONTHS: 'TIME',
  WEEK: 'TIME',
  WEEKS: 'TIME',
  ESSENTIAL: 'NEED',
  CRITICAL: 'NEED',
  IMPORTANT: 'NEED',
  NECESSARY: 'NEED',
  GOAL: 'RESULT',
  GOALS: 'RESULT',
  AIM: 'RESULT',
  TARGET: 'RESULT',
  OUTCOME: 'RESULT',

  // Faith, Literacy & Classroom mouthing families
  EUCHARISTIC: 'EUCHARIST',
  BOW: 'GENUFLECT',
  BOWS: 'GENUFLECT',
  BOWING: 'GENUFLECT',
  KNEELS: 'GENUFLECT',
  KNEELING: 'GENUFLECT',
  CHILD: 'PUPIL',
  CHILDREN: 'PUPIL',
  STUDENTS: 'PUPIL',
  LEARNERS: 'PUPIL',
  HUMAN: 'FRIEND',
  HUMANS: 'FRIEND',
  PERSON: 'FRIEND',
  PEOPLE: 'FRIEND',
  CHURCHES: 'CHURCH',
  SCRIPTURES: 'BIBLE',
  GOSPELS: 'BIBLE',
  PRAYERS: 'PRAY',
  LESSONS: 'LEARN',
  LESSON: 'LEARN',
  PAGES: 'BOOK',
  CHAPTER: 'BOOK',
  CHAPTERS: 'BOOK',
  STORY: 'BOOK',
  STORIES: 'BOOK',
  SENTENCE: 'WORD',
  SENTENCES: 'WORD',
  PHRASE: 'WORD',
  PHRASES: 'WORD',
  VOICE: 'SOUND',
  TONE: 'SOUND',
  TONES: 'SOUND',
  PITCH: 'SOUND',
  NOTE: 'MUSIC',
  NOTES: 'MUSIC',
  HYMNS: 'MUSIC',
  SONGS: 'MUSIC',
};

/**
 * Rule 2: Curated Authentic UK BSL Productive Compounds.
 * Each concept chains 2 verified canonical signs with phonological assimilation
 * (brisk hold on the first root so it signs as one fluid lexical compound).
 * Every root MUST exist in `static/lexicons/bsl-signs.ast`.
 */
export const BSL_COMPOUND_RULES: Readonly<Record<string, readonly [string, string]>> = {
  // Electronics, Physics & Engineering
  TEMPERATURE: ['HEAT', 'BALANCE'],
  CIRCUIT: ['CURRENT', 'CIRCLE'],
  CIRCUITS: ['CURRENT', 'CIRCLE'],
  BATTERY: ['ENERGY', 'HOLD'],
  BATTERIES: ['ENERGY', 'HOLD'],
  SWITCH: ['START', 'STOP'],
  SWITCHES: ['START', 'STOP'],
  BUTTON: ['HAND', 'START'],
  BUTTONS: ['HAND', 'START'],
  MAGNET: ['FORCE', 'HOLD'],
  MAGNETS: ['FORCE', 'HOLD'],
  MAGNETIC: ['FORCE', 'HOLD'],
  COLLISION: ['FORCE', 'STOP'],
  COLLISIONS: ['FORCE', 'STOP'],
  KINETIC: ['FAST', 'ENERGY'],
  FREQUENCY: ['FAST', 'AGAIN'],
  RATE: ['FAST', 'TIME'],
  RATES: ['FAST', 'TIME'],
  PHASE: ['TIME', 'CIRCLE'],
  PHASES: ['TIME', 'CIRCLE'],
  FLOW: ['WATER', 'CURRENT'],
  FLOWS: ['WATER', 'CURRENT'],
  FLOWING: ['WATER', 'CURRENT'],
  GLOW: ['LIGHT', 'GOLDEN'],
  GLOWS: ['LIGHT', 'GOLDEN'],
  GLOWING: ['LIGHT', 'GOLDEN'],
  SPEAKER: ['SOUND', 'OUT'],
  SPEAKERS: ['SOUND', 'OUT'],
  SIGNAL: ['SOUND', 'LIGHT'],
  SIGNALS: ['SOUND', 'LIGHT'],
  WAVE: ['CURVE', 'AGAIN'],
  WAVES: ['CURVE', 'AGAIN'],
  PULSE: ['FAST', 'LIGHT'],
  PULSES: ['FAST', 'LIGHT'],
  CHARGE: ['ENERGY', 'CURRENT'],
  CHARGED: ['ENERGY', 'CURRENT'],
  LIGHTNING: ['CURRENT', 'LIGHT'],
  PHOTON: ['LIGHT', 'ATOM'],
  SPECTRUM: ['LIGHT', 'ALL'],
  MIRROR: ['LOOK', 'EQUAL'],
  SHADOW: ['LIGHT', 'NO'],
  SATELLITE: ['ORBIT', 'EARTH'],
  UNIVERSE: ['ALL', 'EARTH'],
  GALAXY: ['ALL', 'STAR'],

  // Chemistry, Biology & Earth Science
  PHOTOSYNTHESIS: ['LIGHT', 'PLANT'],
  RESPIRATION: ['OXYGEN', 'LIFE'],
  OSMOSIS: ['WATER', 'THROUGH'],
  DIFFUSION: ['GAS', 'OUT'],
  MEMBRANE: ['CELL', 'LINE'],
  ENZYME: ['CELL', 'FAST'],
  ENZYMES: ['CELL', 'FAST'],
  HEARTBEAT: ['LIFE', 'FAST'],
  ACID: ['WATER', 'CHEMISTRY'],
  ACIDS: ['WATER', 'CHEMISTRY'],
  ALKALI: ['BASE', 'CHEMISTRY'],
  TITRATION: ['WATER', 'BALANCE'],
  CATALYST: ['FAST', 'CHEMISTRY'],
  BOND: ['FRIEND', 'HOLD'],
  BONDS: ['FRIEND', 'HOLD'],
  MELT: ['SOLID', 'WATER'],
  MELTING: ['SOLID', 'WATER'],
  BOIL: ['WATER', 'HEAT'],
  BOILING: ['WATER', 'HEAT'],
  EVAPORATE: ['WATER', 'GAS'],
  EVAPORATION: ['WATER', 'GAS'],
  CONDENSE: ['GAS', 'WATER'],
  CONDENSATION: ['GAS', 'WATER'],
  WATERFALL: ['WATER', 'FALL'],
  CLOUD: ['WATER', 'UP'],
  CLOUDS: ['WATER', 'UP'],
  WIND: ['GAS', 'FAST'],
  RAINBOW: ['RAIN', 'LIGHT'],
  SUNRISE: ['SUN', 'UP'],
  SUNSET: ['SUN', 'FALL'],
  GROUND: ['EARTH', 'BASE'],
  SPACE: ['EARTH', 'UP'],
  SHELL: ['CIRCLE', 'OUT'],
  SHELLS: ['CIRCLE', 'OUT'],
  WARM: ['HEAT', 'GOOD'],
  COLD: ['HEAT', 'NO'],

  // Mathematics, Computing & Quantitative Concepts
  VOLUME: ['BIG', 'AREA'],
  HEIGHT: ['UP', 'LINE'],
  PEAK: ['UP', 'TRIANGLE'],
  HIGH: ['UP', 'BIG'],
  LOW: ['UNDER', 'BASE'],
  MAXIMUM: ['BIG', 'UP'],
  MINIMUM: ['SMALL', 'UNDER'],
  TOTAL: ['ALL', 'ADD'],
  COMPLETE: ['ALL', 'FINISH'],
  COMPLETES: ['ALL', 'FINISH'],
  SYSTEM: ['ALL', 'BASE'],
  SYSTEMS: ['ALL', 'BASE'],
  GROUP: ['ALL', 'CIRCLE'],
  GROUPS: ['ALL', 'CIRCLE'],
  TOGETHER: ['ALL', 'FRIEND'],
  FACTOR: ['TIMES', 'NUMBER'],
  FACTORS: ['TIMES', 'NUMBER'],
  VALUE: ['NUMBER', 'EQUAL'],
  VALUES: ['NUMBER', 'EQUAL'],
  SCALE: ['BALANCE', 'NUMBER'],
  BINARY: ['TWO', 'NUMBER'],
  GRID: ['SQUARE', 'LINE'],
  SERIES: ['LINE', 'AGAIN'],
  PERCENT: ['FRACTION', 'NUMBER'],
  PERCENTAGE: ['FRACTION', 'NUMBER'],
  AVERAGE: ['CENTER', 'NUMBER'],
  POSITIVE: ['ADD', 'GOOD'],
  LOGIC: ['THINK', 'REAL'],
  INPUT: ['INTO', 'START'],
  OUTPUT: ['OUT', 'RESULT'],
  PART: ['FRACTION', 'SMALL'],
  PARTS: ['FRACTION', 'SMALL'],
  SIZE: ['BIG', 'SMALL'],
  STATE: ['SOLID', 'GAS'],
  STATES: ['SOLID', 'GAS'],
  POSITION: ['STATION', 'CENTER'],
  POINT: ['CENTER', 'ONE'],
  POINTS: ['CENTER', 'ONE'],
  SIDE: ['LINE', 'OUT'],
  SIDES: ['LINE', 'OUT'],
  OUTER: ['OUT', 'AREA'],
  INNER: ['INTO', 'CENTER'],
  LEFT: ['HAND', 'LINE'],
  PRIMARY: ['FIRST', 'BASE'],
  EVERY: ['ALL', 'ONE'],
  MANY: ['MORE', 'ALL'],
  FULL: ['ALL', 'UP'],
  NONE: ['NO', 'ONE'],

  // Classroom, Literacy & Interactive UI Concepts
  PAGE: ['BOOK', 'ONE'],
  LETTER: ['WORD', 'WRITE'],
  LETTERS: ['WORD', 'WRITE'],
  PHONEME: ['SOUND', 'WORD'],
  PHONEMES: ['SOUND', 'WORD'],
  SPEECH: ['WORD', 'SOUND'],
  ANSWER: ['TELL', 'CORRECT'],
  ANSWERS: ['TELL', 'CORRECT'],
  CHALLENGE: ['QUESTION', 'FORCE'],
  TEST: ['QUESTION', 'PROVE'],
  TESTS: ['QUESTION', 'PROVE'],
  TESTING: ['QUESTION', 'PROVE'],
  CHANGE: ['ACT', 'AGAIN'],
  CHANGES: ['ACT', 'AGAIN'],
  CHANGED: ['ACT', 'AGAIN'],
  CHANGING: ['ACT', 'AGAIN'],
  MOVE: ['ACT', 'FAST'],
  MOVES: ['ACT', 'FAST'],
  MOVING: ['ACT', 'FAST'],
  MOVEMENT: ['ACT', 'FAST'],
  ACTIVE: ['ENERGY', 'ACT'],
  CARRY: ['HOLD', 'GO'],
  CARRIES: ['HOLD', 'GO'],
  CARRYING: ['HOLD', 'GO'],
  CLOSED: ['STOP', 'HOLD'],
  CLOSE: ['STOP', 'HOLD'],
  OPEN: ['START', 'OUT'],
  OPENED: ['START', 'OUT'],
  SELECT: ['LOOK', 'GOOD'],
  SELECTED: ['LOOK', 'GOOD'],
  FIXED: ['SOLID', 'HOLD'],
  FIX: ['SOLID', 'HOLD'],
  RESET: ['START', 'AGAIN'],
  SAFE: ['GOOD', 'HOLD'],
  WITHOUT: ['NO', 'HOLD'],
  OFF: ['STOP', 'NO'],
  ON: ['START', 'YES'],
  DURING: ['TIME', 'THROUGH'],
  UNTIL: ['TIME', 'STOP'],
  BETWEEN: ['CENTER', 'TWO'],
  TIMETABLE: ['TIME', 'TABLE'],
  TIMELINE: ['TIME', 'LINE'],
  HOMEWORK: ['HOME', 'WRITE'],
  STORYBOOK: ['BOOK', 'TELL'],
  HEADTEACHER: ['FIRST', 'TEACHER'],
  SCHOOLBOOK: ['SCHOOL', 'BOOK'],
  PLAYGROUND: ['PLAY', 'AREA'],
  WHITEBOARD: ['WHITE', 'WRITE'],
  BLACKBOARD: ['WHITE', 'WRITE'],
  SMARTBOARD: ['LIGHT', 'WRITE'],
  BIRTHDAY: ['BABY', 'DAY'],
  DAYLIGHT: ['DAY', 'LIGHT'],
  MOONLIGHT: ['MOON', 'LIGHT'],
  NIGHTTIME: ['NIGHT', 'TIME'],
  MIDNIGHT: ['CENTER', 'NIGHT'],
  UNDERWATER: ['UNDER', 'WATER'],
  FOOTBALL: ['WALK', 'BALL'],

  // Catholic Faith, Liturgy & Virtues
  LITURGICAL: ['CHURCH', 'PRAY'],
  CHRISTIAN: ['JESUS', 'FAITH'],
  CHRISTIANS: ['JESUS', 'FAITH'],
  CREED: ['FAITH', 'WORD'],
  LATIN: ['CHURCH', 'WORD'],
  PARABLE: ['BIBLE', 'TELL'],
  DISCIPLE: ['JESUS', 'FRIEND'],
  DISCIPLES: ['JESUS', 'FRIEND'],
  APOSTLE: ['JESUS', 'FRIEND'],
  APOSTLES: ['JESUS', 'FRIEND'],
  HEAVEN: ['GOD', 'UP'],
  ANGEL: ['GOD', 'LIGHT'],
  ANGELS: ['GOD', 'LIGHT'],
  FORGIVENESS: ['SORRY', 'LOVE'],
  MERCY: ['LOVE', 'HELP'],
  GRACE: ['GOD', 'GIVE'],
  HOPE: ['THINK', 'GOOD'],
  JUSTICE: ['EQUAL', 'GOOD'],
  WISDOM: ['KNOW', 'GOOD'],
  COURAGE: ['FORCE', 'GOOD'],
  VIRTUE: ['GOOD', 'ACT'],
  VIRTUES: ['GOOD', 'ACT'],
  ROSARY: ['PRAY', 'CIRCLE'],
  TRINITY: ['THREE', 'GOD'],
  ADVENT: ['WAIT', 'JESUS'],
  LENT: ['WAIT', 'EASTER'],
  PENTECOST: ['SPIRIT', 'LIGHT'],
  VESPERS: ['NIGHT', 'PRAY'],
  LAUDS: ['MORNING', 'PRAY'],
};

/**
 * Rule 5: Number & Quantifier Incorporation definitions.
 */
const NUMBER_WORD_MOUTHINGS: Readonly<Record<string, { root: string; secondRoot?: string }>> = {
  ZERO: { root: 'CIRCLE' },
  FOUR: { root: 'NUMBER' },
  FIVE: { root: 'NUMBER' },
  SIX: { root: 'NUMBER' },
  SEVEN: { root: 'NUMBER' },
  EIGHT: { root: 'NUMBER' },
  NINE: { root: 'NUMBER' },
  TEN: { root: 'NUMBER' },
  TWICE: { root: 'TWO', secondRoot: 'AGAIN' },
  HALF: { root: 'FRACTION', secondRoot: 'TWO' },
  QUARTER: { root: 'FRACTION', secondRoot: 'NUMBER' },
};

const SUFFIX_STRIP_RULES: ReadonlyArray<{ suffix: string; replace?: string; rule: BslMorphologyRuleType }> = [
  { suffix: 'IES', replace: 'Y', rule: 'inflection' },
  { suffix: 'IED', replace: 'Y', rule: 'inflection' },
  { suffix: 'ES', rule: 'inflection' },
  { suffix: 'S', rule: 'inflection' },
  { suffix: 'ED', rule: 'inflection' },
  { suffix: 'ING', rule: 'inflection' },
  { suffix: 'ATION', rule: 'derivation' },
  { suffix: 'ITION', rule: 'derivation' },
  { suffix: 'TION', rule: 'derivation' },
  { suffix: 'SION', rule: 'derivation' },
  { suffix: 'ION', rule: 'derivation' },
  { suffix: 'ICAL', rule: 'derivation' },
  { suffix: 'IC', rule: 'derivation' },
  { suffix: 'AL', rule: 'derivation' },
  { suffix: 'IVE', rule: 'derivation' },
  { suffix: 'NESS', rule: 'derivation' },
  { suffix: 'MENT', rule: 'derivation' },
  { suffix: 'ABLE', rule: 'derivation' },
  { suffix: 'IBLE', rule: 'derivation' },
  { suffix: 'FUL', rule: 'derivation' },
  { suffix: 'ITY', rule: 'derivation' },
  { suffix: 'IST', rule: 'derivation' },
  { suffix: 'ISM', rule: 'derivation' },
  { suffix: 'LY', rule: 'derivation' },
  { suffix: 'ER', rule: 'derivation' },
  { suffix: 'OR', rule: 'derivation' },
  { suffix: 'EN', rule: 'derivation' },
  { suffix: 'Y', rule: 'derivation' },
];

const NEGATIVE_PREFIXES = ['UN', 'DIS', 'NON', 'IN', 'IM', 'ANTI'] as const;

/**
 * Generative Rule A: Productive Semantic & Greek/Latin STEM Prefix -> BSL Compound Rules.
 * Automatically synthesizes 2-root UK BSL compounds for any recognized root without hand-listing.
 */
export const BSL_GENERATIVE_PREFIX_RULES: ReadonlyArray<{
  prefix: string;
  root: string;
  position: 'before' | 'after';
  minBaseLen: number;
}> = [
  // Productive English / academic prefixes
  { prefix: 'RE', root: 'AGAIN', position: 'after', minBaseLen: 3 },
  { prefix: 'OVER', root: 'MORE', position: 'before', minBaseLen: 3 },
  { prefix: 'UNDER', root: 'UNDER', position: 'before', minBaseLen: 3 },
  { prefix: 'SUB', root: 'UNDER', position: 'before', minBaseLen: 4 },
  { prefix: 'SUPER', root: 'BIG', position: 'before', minBaseLen: 3 },
  { prefix: 'HYPER', root: 'BIG', position: 'before', minBaseLen: 3 },
  { prefix: 'MEGA', root: 'BIG', position: 'before', minBaseLen: 3 },
  { prefix: 'MACRO', root: 'BIG', position: 'before', minBaseLen: 3 },
  { prefix: 'MICRO', root: 'SMALL', position: 'before', minBaseLen: 3 },
  { prefix: 'MINI', root: 'SMALL', position: 'before', minBaseLen: 3 },
  { prefix: 'NANO', root: 'SMALL', position: 'before', minBaseLen: 3 },
  { prefix: 'MULTI', root: 'ALL', position: 'before', minBaseLen: 3 },
  { prefix: 'POLY', root: 'ALL', position: 'before', minBaseLen: 4 },
  { prefix: 'OMNI', root: 'ALL', position: 'before', minBaseLen: 4 },
  { prefix: 'SEMI', root: 'FRACTION', position: 'before', minBaseLen: 4 },
  { prefix: 'HALF', root: 'FRACTION', position: 'before', minBaseLen: 3 },
  { prefix: 'HEMI', root: 'FRACTION', position: 'before', minBaseLen: 4 },
  { prefix: 'PRE', root: 'PAST', position: 'before', minBaseLen: 4 },
  { prefix: 'FORE', root: 'PAST', position: 'before', minBaseLen: 4 },
  { prefix: 'POST', root: 'FUTURE', position: 'before', minBaseLen: 4 },
  { prefix: 'OUT', root: 'OUT', position: 'after', minBaseLen: 3 },
  { prefix: 'UP', root: 'UP', position: 'after', minBaseLen: 4 },
  { prefix: 'BI', root: 'TWO', position: 'before', minBaseLen: 5 },
  { prefix: 'TRI', root: 'THREE', position: 'before', minBaseLen: 4 },
  // Classical STEM combining prefixes -> authentic UK BSL roots
  { prefix: 'ELECTRO', root: 'CURRENT', position: 'before', minBaseLen: 4 },
  { prefix: 'THERMO', root: 'HEAT', position: 'before', minBaseLen: 4 },
  { prefix: 'PHOTO', root: 'LIGHT', position: 'before', minBaseLen: 4 },
  { prefix: 'HYDRO', root: 'WATER', position: 'before', minBaseLen: 4 },
  { prefix: 'ASTRO', root: 'STAR', position: 'before', minBaseLen: 4 },
  { prefix: 'CHRONO', root: 'TIME', position: 'before', minBaseLen: 4 },
  { prefix: 'PHONO', root: 'SOUND', position: 'before', minBaseLen: 4 },
  { prefix: 'HELIO', root: 'SUN', position: 'before', minBaseLen: 4 },
  { prefix: 'AERO', root: 'GAS', position: 'before', minBaseLen: 4 },
  { prefix: 'BIO', root: 'BIOLOGY', position: 'before', minBaseLen: 4 },
  { prefix: 'GEO', root: 'EARTH', position: 'before', minBaseLen: 4 },
];

/**
 * Generative Rule B: Gradable Adjective Roots for Comparative (`ROOT+MORE`) & Superlative (`ROOT+UP`).
 */
const GRADABLE_ADJECTIVE_ROOTS = new Set([
  'FAST', 'SLOW', 'BIG', 'SMALL', 'HEAT', 'LIGHT', 'GOOD', 'HAPPY', 'SAD',
  'PURE', 'RED', 'GREEN', 'WHITE', 'SOLID', 'UP', 'UNDER', 'REAL', 'WARM', 'COLD',
  'HIGH', 'LOW', 'SAFE', 'FULL', 'NIGHT',
]);

/**
 * Generative Rule C: Place, Container, Time & Scientific Instrument Suffixes -> BSL Compound Rules.
 */
export const BSL_GENERATIVE_SUFFIX_COMPOUNDS: ReadonlyArray<{
  suffix: string;
  root: string;
}> = [
  { suffix: 'ROOMS', root: 'AREA' },
  { suffix: 'ROOM', root: 'AREA' },
  { suffix: 'HOUSES', root: 'HOME' },
  { suffix: 'HOUSE', root: 'HOME' },
  { suffix: 'YARDS', root: 'AREA' },
  { suffix: 'YARD', root: 'AREA' },
  { suffix: 'FIELDS', root: 'AREA' },
  { suffix: 'FIELD', root: 'AREA' },
  { suffix: 'GROUNDS', root: 'AREA' },
  { suffix: 'GROUND', root: 'AREA' },
  { suffix: 'LANDS', root: 'AREA' },
  { suffix: 'LAND', root: 'AREA' },
  { suffix: 'PLACES', root: 'AREA' },
  { suffix: 'PLACE', root: 'AREA' },
  { suffix: 'ZONES', root: 'AREA' },
  { suffix: 'ZONE', root: 'AREA' },
  { suffix: 'LABS', root: 'SCIENCE' },
  { suffix: 'LAB', root: 'SCIENCE' },
  { suffix: 'HALLS', root: 'AREA' },
  { suffix: 'HALL', root: 'AREA' },
  { suffix: 'BOOKS', root: 'BOOK' },
  { suffix: 'BOOK', root: 'BOOK' },
  { suffix: 'BOXES', root: 'SQUARE' },
  { suffix: 'BOX', root: 'SQUARE' },
  { suffix: 'METERS', root: 'BALANCE' },
  { suffix: 'METRES', root: 'BALANCE' },
  { suffix: 'METER', root: 'BALANCE' },
  { suffix: 'METRE', root: 'BALANCE' },
  { suffix: 'SCOPES', root: 'LOOK' },
  { suffix: 'SCOPE', root: 'LOOK' },
  { suffix: 'GRAPHS', root: 'GRAPH' },
  { suffix: 'GRAPH', root: 'GRAPH' },
  { suffix: 'GRAMS', root: 'GRAPH' },
  { suffix: 'GRAM', root: 'GRAPH' },
  { suffix: 'WORKS', root: 'MAKE' },
  { suffix: 'WORK', root: 'MAKE' },
  { suffix: 'WAYS', root: 'LINE' },
  { suffix: 'WAY', root: 'LINE' },
  { suffix: 'PATHS', root: 'LINE' },
  { suffix: 'PATH', root: 'LINE' },
  { suffix: 'TIMES', root: 'TIME' },
  { suffix: 'TIME', root: 'TIME' },
];

/**
 * Classical STEM combining stems mapped to canonical UK BSL roots for instrument/place suffixes
 * (e.g. THERMO+METER -> HOT+BALANCE, MICRO+SCOPE -> SMALL+LOOK, PHOTO+GRAPH -> LIGHT+GRAPH).
 */
const STEM_COMBINING_FORMS: Readonly<Record<string, string>> = {
  THERMO: 'HEAT',
  PHOTO: 'LIGHT',
  ELECTRO: 'CURRENT',
  HYDRO: 'WATER',
  BIO: 'BIOLOGY',
  GEO: 'EARTH',
  ASTRO: 'STAR',
  TELE: 'STAR',
  MICRO: 'SMALL',
  MACRO: 'BIG',
  PHONO: 'SOUND',
  CHRONO: 'TIME',
  OSCILLO: 'CURVE',
  SPEEDO: 'FAST',
  CHEMO: 'CHEMISTRY',
  AERO: 'GAS',
  HELIO: 'SUN',
  VOLT: 'VOLTAGE',
  AMP: 'CURRENT',
  BARO: 'PRESSURE',
  CALORI: 'HEAT',
  SEISMO: 'EARTH',
  STETHO: 'SOUND',
};

/**
 * Phrase-level Number + Time/Frequency Unit mappings for Rule E (`resolveBslNumberTimePhrase`).
 */
const NUMBER_PHRASE_TOKENS: Readonly<Record<string, { root: string; mouth: string }>> = {
  '0': { root: 'CIRCLE', mouth: 'zero' },
  ZERO: { root: 'CIRCLE', mouth: 'zero' },
  '1': { root: 'ONE', mouth: 'one' },
  ONE: { root: 'ONE', mouth: 'one' },
  '2': { root: 'TWO', mouth: 'two' },
  TWO: { root: 'TWO', mouth: 'two' },
  '3': { root: 'THREE', mouth: 'three' },
  THREE: { root: 'THREE', mouth: 'three' },
  '4': { root: 'NUMBER', mouth: 'four' },
  FOUR: { root: 'NUMBER', mouth: 'four' },
  '5': { root: 'NUMBER', mouth: 'five' },
  FIVE: { root: 'NUMBER', mouth: 'five' },
  '6': { root: 'NUMBER', mouth: 'six' },
  SIX: { root: 'NUMBER', mouth: 'six' },
  '7': { root: 'NUMBER', mouth: 'seven' },
  SEVEN: { root: 'NUMBER', mouth: 'seven' },
  '8': { root: 'NUMBER', mouth: 'eight' },
  EIGHT: { root: 'NUMBER', mouth: 'eight' },
  '9': { root: 'NUMBER', mouth: 'nine' },
  NINE: { root: 'NUMBER', mouth: 'nine' },
  '10': { root: 'NUMBER', mouth: 'ten' },
  TEN: { root: 'NUMBER', mouth: 'ten' },
};

const TIME_UNIT_PHRASE_TOKENS: Readonly<Record<string, { root: string; isFrequency?: boolean }>> = {
  DAY: { root: 'DAY' },
  DAYS: { root: 'DAY' },
  HOUR: { root: 'TIME' },
  HOURS: { root: 'TIME' },
  MINUTE: { root: 'TIME' },
  MINUTES: { root: 'TIME' },
  SECOND: { root: 'SECOND' },
  SECONDS: { root: 'SECOND' },
  WEEK: { root: 'TIME' },
  WEEKS: { root: 'TIME' },
  MONTH: { root: 'TIME' },
  MONTHS: { root: 'TIME' },
  YEAR: { root: 'TIME' },
  YEARS: { root: 'TIME' },
  NIGHT: { root: 'NIGHT' },
  NIGHTS: { root: 'NIGHT' },
  TIME: { root: 'AGAIN', isFrequency: true },
  TIMES: { root: 'AGAIN', isFrequency: true },
};

/**
 * Synthesizes a smooth multi-root BSL compound `BslSign` from verified root sign words.
 * Applies BSL phonological assimilation (compressed hold between first and second element)
 * and preserves every anatomical `shape`, `palm`, and `baseHandMode`.
 */
export function synthesizeBslCompound(
  rootWords: readonly string[],
  targetWord: string,
  rule: BslMorphologyRuleType = 'compound-curated'
): BslSign | null {
  if (rootWords.length < 2) return null;
  const resolvedSigns: BslSign[] = [];
  for (const rw of rootWords) {
    const s = lookupBslSign(rw);
    if (!s || !s.keyframes || s.keyframes.length === 0) return null;
    resolvedSigns.push(s);
  }

  const targetUpper = targetWord.trim().toUpperCase();
  const targetMouth = targetUpper.toLowerCase();
  const compoundKeyframes: BslSignKeyframe[] = [];

  resolvedSigns.forEach((partSign, partIdx) => {
    const isLastPart = partIdx === resolvedSigns.length - 1;
    partSign.keyframes.forEach((kf, kfIdx) => {
      const isLastKfOfPart = kfIdx === partSign.keyframes.length - 1;
      // Phonological assimilation: trim trailing hold on leading roots so the compound
      // flows as a single rhythmic UK BSL lexical unit.
      const holdCap = !isLastPart && isLastKfOfPart ? 0.2 : undefined;
      compoundKeyframes.push(
        cloneKeyframe(partSign, kf, {
          mouth: isLastPart ? targetMouth : (kf.nmf?.mouth || partSign.word.toLowerCase()),
          holdCap,
          labelPrefix: partSign.gloss || partSign.word,
        })
      );
    });
  });

  const gloss = resolvedSigns.map((s) => s.gloss || s.word).join('+');
  const label = targetUpper.charAt(0) + targetUpper.slice(1).toLowerCase();

  return {
    id: `morph-${rule}-${targetMouth}`,
    word: targetUpper,
    category: resolvedSigns[0].category,
    englishLabel: `${label} (${gloss})`,
    gloss,
    description: `UK BSL productive compound (${gloss}) synthesized from verified root signs with "${targetMouth}" mouthing.`,
    keyframes: compoundKeyframes,
  };
}

/**
 * Clones a verified root sign for a derived/inflected target word,
 * preserving full 3D kinematics while updating BSL mouthing to match the English target word.
 */
function synthesizeDerivedSign(
  rootSign: BslSign,
  targetWord: string,
  rule: BslMorphologyRuleType
): BslSign {
  const targetUpper = targetWord.trim().toUpperCase();
  const targetMouth = targetUpper.toLowerCase();
  const label = targetUpper.charAt(0) + targetUpper.slice(1).toLowerCase();

  return {
    id: `morph-${rule}-${targetMouth}`,
    word: targetUpper,
    category: rootSign.category,
    englishLabel: `${label} (${rootSign.englishLabel})`,
    gloss: rootSign.gloss || rootSign.word,
    description: `UK BSL ${rule} from root ${rootSign.word} with "${targetMouth}" mouthing disambiguation.`,
    keyframes: rootSign.keyframes.map((kf) =>
      cloneKeyframe(rootSign, kf, { mouth: targetMouth })
    ),
    isDirectional: rootSign.isDirectional,
    directionalType: rootSign.directionalType,
    defaultLoci: rootSign.defaultLoci,
    classifier: rootSign.classifier,
    aspect: rootSign.aspect,
    buoy: rootSign.buoy,
  };
}

/**
 * Synthesizes authentic UK BSL Negative Incorporation:
 * Root sign keyframes signed with furrowed eyebrows + simultaneous head-shake,
 * fused with an outward negative release derived from the verified `NO` sign.
 */
function synthesizeNegativeSign(rootSign: BslSign, targetWord: string): BslSign {
  const targetUpper = targetWord.trim().toUpperCase();
  const targetMouth = targetUpper.toLowerCase();
  const label = targetUpper.charAt(0) + targetUpper.slice(1).toLowerCase();
  const noSign = lookupBslSign('NO');

  const keyframes: BslSignKeyframe[] = rootSign.keyframes.map((kf, idx) =>
    cloneKeyframe(rootSign, kf, {
      mouth: targetMouth,
      eyebrows: 'furrowed',
      headTilt: 'shake',
      holdCap: idx === rootSign.keyframes.length - 1 ? 0.22 : undefined,
      labelPrefix: rootSign.gloss || rootSign.word,
    })
  );

  // Append a concise negative release keyframe (borrowed from verified NO trajectory when present)
  if (noSign && noSign.keyframes.length > 0) {
    const negKf = noSign.keyframes[noSign.keyframes.length - 1];
    keyframes.push(
      cloneKeyframe(noSign, negKf, {
        mouth: targetMouth,
        eyebrows: 'furrowed',
        headTilt: 'shake',
        holdCap: 0.35,
        labelPrefix: 'NEG',
      })
    );
  } else {
    const lastKf = keyframes[keyframes.length - 1];
    keyframes.push({
      ...lastKf,
      label: 'NEG: Outward Negative Twist',
      rule: 'BSL Negative Incorporation: outward lateral twist with simultaneous head-shake and furrowed brows',
      targetTip: { x: lastKf.targetTip.x + 28, y: lastKf.targetTip.y, z: lastKf.targetTip.z + 10 },
      targetKnuckle: { x: lastKf.targetKnuckle.x + 24, y: lastKf.targetKnuckle.y, z: lastKf.targetKnuckle.z + 8 },
      targetWrist: { x: lastKf.targetWrist.x + 20, y: lastKf.targetWrist.y, z: lastKf.targetWrist.z + 6 },
      shape: 'flat',
      palm: 'out',
      hold: 0.35,
      ease: 'ease-out',
      nmf: { eyebrows: 'furrowed', headTilt: 'shake', mouth: targetMouth },
    });
  }

  const rootGloss = rootSign.gloss || rootSign.word;
  return {
    id: `morph-neg-${targetMouth}`,
    word: targetUpper,
    category: rootSign.category,
    englishLabel: `${label} (NEG ${rootSign.englishLabel})`,
    gloss: `NEG(${rootGloss})`,
    description: `UK BSL negative incorporation on ${rootGloss} with furrowed brows, head-shake, and "${targetMouth}" mouthing.`,
    keyframes,
  };
}

/**
 * Helper: resolves a base candidate via direct lexicon lookup or curated stem/compound map
 * (used safely by suffix-stripping and negative-incorporation without unbounded recursion).
 */
function resolveSimpleBase(candidate: string): { sign: BslSign; rootWord: string } | null {
  if (!candidate || candidate.length < 2) return null;
  const direct = lookupBslSign(candidate);
  if (direct) return { sign: direct, rootWord: direct.word };

  const mappedRoot = DERIVATIONAL_STEM_MAP[candidate];
  if (mappedRoot) {
    const mappedSign = lookupBslSign(mappedRoot);
    if (mappedSign) return { sign: mappedSign, rootWord: mappedSign.word };
  }

  return null;
}

/**
 * Rule 1: Suffix-stripping inflectional/derivational resolution with mouthing preservation.
 */
function resolveBySuffixStemming(clean: string): BslMorphologyResult | null {
  // 1a. Curated irregular / mouthing family table
  const mappedRoot = DERIVATIONAL_STEM_MAP[clean];
  if (mappedRoot) {
    const rootSign = lookupBslSign(mappedRoot);
    if (rootSign) {
      const sign = synthesizeDerivedSign(rootSign, clean, 'derivation');
      return {
        sign,
        rule: 'derivation',
        roots: [rootSign.word],
        gloss: sign.gloss,
        nmfOverride: { mouth: clean.toLowerCase() },
      };
    }
  }

  // 1b. Productive suffix stripping (requires stem >= 3 chars to avoid false matches)
  for (const { suffix, replace, rule } of SUFFIX_STRIP_RULES) {
    if (!clean.endsWith(suffix)) continue;
    const rawStem = clean.slice(0, clean.length - suffix.length) + (replace || '');
    if (rawStem.length < 3) continue;

    const candidates: string[] = [rawStem];
    // Restore silent final 'E' (e.g. ORBITING -> ORBIT, DIVIDING -> DIVIDE, BALANCING -> BALANCE)
    if (!rawStem.endsWith('E')) candidates.push(`${rawStem}E`);
    // De-geminate doubled final consonant (e.g. STOPPING -> STOP, BIGGER -> BIG)
    if (rawStem.length >= 4 && rawStem[rawStem.length - 1] === rawStem[rawStem.length - 2]) {
      candidates.push(rawStem.slice(0, -1));
    }

    for (const cand of candidates) {
      const matched = lookupBslSign(cand);
      if (matched) {
        const sign = synthesizeDerivedSign(matched, clean, rule);
        return {
          sign,
          rule,
          roots: [matched.word],
          gloss: sign.gloss,
          nmfOverride: { mouth: clean.toLowerCase() },
        };
      }
    }
  }

  return null;
}

/**
 * Rule 4: Negative incorporation via English negation prefixes (UN-, DIS-, NON-, IN-, IM-, ANTI-)
 * and privative suffix (-LESS).
 */
function resolveNegativeIncorporation(clean: string): BslMorphologyResult | null {
  // 4a. Privative suffix -LESS (e.g. POWERLESS, WEIGHTLESS, ENDLESS, HELPLESS, LIGHTLESS)
  if (clean.length >= 7 && clean.endsWith('LESS')) {
    const base = clean.slice(0, -4);
    const resolved = resolveSimpleBase(base) || (base.length >= 4 ? (() => {
      const compoundRoots = BSL_COMPOUND_RULES[base];
      if (!compoundRoots) return null;
      const compoundSign = synthesizeBslCompound(compoundRoots, base, 'compound-curated');
      return compoundSign ? { sign: compoundSign, rootWord: compoundSign.gloss } : null;
    })() : null);

    if (resolved) {
      const negSign = synthesizeNegativeSign(resolved.sign, clean);
      return {
        sign: negSign,
        rule: 'negative-incorporation',
        roots: [resolved.rootWord, 'NO'],
        gloss: negSign.gloss,
        nmfOverride: {
          eyebrows: 'furrowed',
          headTilt: 'shake',
          mouth: clean.toLowerCase(),
        },
      };
    }
  }

  // 4b. Negative prefixes (UN-, DIS-, NON-, IN-, IM-, ANTI-)
  for (const prefix of NEGATIVE_PREFIXES) {
    if (!clean.startsWith(prefix) || clean.length < prefix.length + 3) continue;
    const base = clean.slice(prefix.length);

    let resolved = resolveSimpleBase(base);
    if (!resolved) {
      const compoundRoots = BSL_COMPOUND_RULES[base];
      if (compoundRoots) {
        const compoundSign = synthesizeBslCompound(compoundRoots, base, 'compound-curated');
        if (compoundSign) resolved = { sign: compoundSign, rootWord: compoundSign.gloss };
      }
    }
    if (!resolved) {
      const stemmed = resolveBySuffixStemming(base);
      if (stemmed) resolved = { sign: stemmed.sign, rootWord: stemmed.roots[0] };
    }

    if (resolved) {
      const negSign = synthesizeNegativeSign(resolved.sign, clean);
      return {
        sign: negSign,
        rule: 'negative-incorporation',
        roots: [resolved.rootWord, 'NO'],
        gloss: negSign.gloss,
        nmfOverride: {
          eyebrows: 'furrowed',
          headTilt: 'shake',
          mouth: clean.toLowerCase(),
        },
      };
    }
  }

  return null;
}

/**
 * Rule 3: Automatic 2-part English compound splitting (e.g. SUNLIGHT -> SUN+LIGHT,
 * WORKBOOK, TEXTBOOK, SCHOOLGIRL, WATERLINE, NIGHTFALL, RAINFALL, MOONWALK).
 * Strictly requires both halves to be >= 3 chars and directly verified in the BSL lexicon.
 */
function resolveAutoCompoundSplit(clean: string): BslMorphologyResult | null {
  if (clean.length < 6) return null;

  // Prefer hyphenated explicit compounds first (e.g. CELL-MEMBRANE, WATER-CYCLE)
  if (clean.includes('-')) {
    const parts = clean.split('-').filter(Boolean);
    if (parts.length === 2 && parts[0].length >= 2 && parts[1].length >= 2) {
      const left = lookupBslSign(parts[0]);
      const right = lookupBslSign(parts[1]);
      if (left && right) {
        const sign = synthesizeBslCompound([left.word, right.word], clean, 'compound-split');
        if (sign) {
          return {
            sign,
            rule: 'compound-split',
            roots: [left.word, right.word],
            gloss: sign.gloss,
            nmfOverride: { mouth: clean.toLowerCase() },
          };
        }
      }
    }
  }

  // Scan balanced 2-part splits (both halves >= 3 letters)
  const cleanAlpha = clean.replace(/[^A-Z]/g, '');
  if (cleanAlpha.length < 6) return null;

  for (let splitIdx = 3; splitIdx <= cleanAlpha.length - 3; splitIdx++) {
    const leftWord = cleanAlpha.slice(0, splitIdx);
    const rightWord = cleanAlpha.slice(splitIdx);
    const leftSign = lookupBslSign(leftWord);
    if (!leftSign) continue;
    const rightSign = lookupBslSign(rightWord);
    if (!rightSign) continue;
    // Prevent degenerate self-doubling unless intentional
    if (leftSign.word === rightSign.word) continue;

    const sign = synthesizeBslCompound([leftSign.word, rightSign.word], cleanAlpha, 'compound-split');
    if (sign) {
      return {
        sign,
        rule: 'compound-split',
        roots: [leftSign.word, rightSign.word],
        gloss: sign.gloss,
        nmfOverride: { mouth: cleanAlpha.toLowerCase() },
      };
    }
  }

  return null;
}

/**
 * Rule 5: Number & quantifier incorporation (ZERO, FOUR..TEN, TWICE, HALF, QUARTER).
 */
function resolveNumberIncorporation(clean: string): BslMorphologyResult | null {
  const entry = NUMBER_WORD_MOUTHINGS[clean];
  if (!entry) return null;

  if (entry.secondRoot) {
    const sign = synthesizeBslCompound([entry.root, entry.secondRoot], clean, 'number-incorporation');
    if (sign) {
      return {
        sign,
        rule: 'number-incorporation',
        roots: [entry.root, entry.secondRoot],
        gloss: sign.gloss,
        nmfOverride: { mouth: clean.toLowerCase() },
      };
    }
  } else {
    const rootSign = lookupBslSign(entry.root);
    if (rootSign) {
      const sign = synthesizeDerivedSign(rootSign, clean, 'number-incorporation');
      return {
        sign,
        rule: 'number-incorporation',
        roots: [rootSign.word],
        gloss: sign.gloss,
        nmfOverride: { mouth: clean.toLowerCase() },
      };
    }
  }

  return null;
}

/**
 * Helper: synthesizes the authentic UK BSL PERSON agent-marker sign
 * (two flat B-hands gliding vertically down the sides of the torso, anatomically derived from BODY).
 */
function buildBslPersonAgentMarkerSign(): BslSign | null {
  const bodySign = lookupBslSign('BODY');
  if (!bodySign || bodySign.keyframes.length === 0) return null;
  return {
    ...bodySign,
    id: 'morph-agent-person',
    word: 'PERSON',
    gloss: 'PERSON',
    englishLabel: 'Person (Agent Marker)',
    keyframes: bodySign.keyframes.map((kf) =>
      cloneKeyframe(bodySign, kf, {
        labelPrefix: 'PERSON',
      })
    ).map((kf) => ({ ...kf, palm: 'side', shape: 'flat', baseHandMode: 'mirror' })),
  };
}

/**
 * Helper: resolves a candidate base word into a canonical sign (including silent-e,
 * de-gemination, combining forms, and simple derivational map).
 */
function resolveFlexibleRoot(rawStem: string): BslSign | null {
  if (!rawStem || rawStem.length < 3) return null;

  const combining = STEM_COMBINING_FORMS[rawStem];
  if (combining) {
    const s = lookupBslSign(combining);
    if (s) return s;
  }

  const direct = lookupBslSign(rawStem);
  if (direct) return direct;

  const mapped = DERIVATIONAL_STEM_MAP[rawStem];
  if (mapped) {
    const s = lookupBslSign(mapped);
    if (s) return s;
  }

  // Silent 'E' restore (e.g. WRIT -> WRITE, MAK -> MAKE, BALANC -> BALANCE, SCIENC -> SCIENCE)
  if (!rawStem.endsWith('E')) {
    const withE = lookupBslSign(`${rawStem}E`);
    if (withE) return withE;
  }

  // Doubled consonant de-gemination (e.g. HOTT -> HOT, BIGG -> BIG, RUNN -> RUN, STOPP -> STOP)
  if (rawStem.length >= 4 && rawStem[rawStem.length - 1] === rawStem[rawStem.length - 2]) {
    const degem = rawStem.slice(0, -1);
    const s = lookupBslSign(degem) || (DERIVATIONAL_STEM_MAP[degem] ? lookupBslSign(DERIVATIONAL_STEM_MAP[degem]) : null);
    if (s) return s;
  }

  // Trailing 'I' -> 'Y' (e.g. HAPPI -> HAPPY, SILLI -> SILLY)
  if (rawStem.endsWith('I') && rawStem.length >= 4) {
    const withY = lookupBslSign(`${rawStem.slice(0, -1)}Y`);
    if (withY) return withY;
  }

  // Classical -IC / -IST / -IAN root normalization (e.g. SCIENT -> SCIENCE, MATHEMATIC -> MATHS)
  if (rawStem === 'SCIENT') return lookupBslSign('SCIENCE');
  if (rawStem === 'MATHEMATIC') return lookupBslSign('MATHS');
  if (rawStem === 'ELECTRIC') return lookupBslSign('CURRENT');
  if (rawStem === 'HISTOR') return lookupBslSign('PAST');
  if (rawStem === 'BAPT') return lookupBslSign('BAPTISM');

  return null;
}

/**
 * Helper: chains two already-resolved `BslSign` objects into a single smooth UK BSL compound.
 */
function chainTwoSigns(
  firstSign: BslSign,
  secondSign: BslSign,
  targetWord: string,
  rule: BslMorphologyRuleType,
  nmfExtra?: Partial<BslNmf>,
  aspect?: BslMorphologyResult['aspect']
): BslMorphologyResult {
  const targetUpper = targetWord.trim().toUpperCase();
  const targetMouth = targetUpper.toLowerCase();
  const compoundKeyframes: BslSignKeyframe[] = [];

  [firstSign, secondSign].forEach((partSign, partIdx) => {
    const isLastPart = partIdx === 1;
    partSign.keyframes.forEach((kf, kfIdx) => {
      const isLastKfOfPart = kfIdx === partSign.keyframes.length - 1;
      const holdCap = !isLastPart && isLastKfOfPart ? 0.2 : undefined;
      compoundKeyframes.push(
        cloneKeyframe(partSign, kf, {
          mouth: isLastPart ? targetMouth : (kf.nmf?.mouth || partSign.word.toLowerCase()),
          eyebrows: nmfExtra?.eyebrows,
          headTilt: nmfExtra?.headTilt,
          holdCap,
          labelPrefix: partSign.gloss || partSign.word,
        })
      );
    });
  });

  const gloss = `${firstSign.gloss || firstSign.word}+${secondSign.gloss || secondSign.word}`;
  const label = targetUpper.charAt(0) + targetUpper.slice(1).toLowerCase();

  const sign: BslSign = {
    id: `morph-${rule}-${targetMouth}`,
    word: targetUpper,
    category: firstSign.category,
    englishLabel: `${label} (${gloss})`,
    gloss,
    description: `UK BSL generative compound (${gloss}) synthesized via ${rule} with "${targetMouth}" mouthing.`,
    keyframes: compoundKeyframes,
    aspect,
  };

  return {
    sign,
    rule,
    roots: [firstSign.word, secondSign.word],
    gloss,
    nmfOverride: { mouth: targetMouth, ...(nmfExtra || {}) },
    aspect,
  };
}

/**
 * Generative Rule B: Comparative (`-ER` -> `ROOT+MORE`) & Superlative (`-EST` -> `ROOT+UP`).
 */
function resolveDegreeCompound(clean: string): BslMorphologyResult | null {
  // Superlative: -EST / -IEST (e.g. FASTEST, HOTTEST, BRIGHTEST, BIGGEST, SMALLEST, HAPPIEST)
  if (clean.length >= 6 && clean.endsWith('EST')) {
    const stem = clean.slice(0, -3);
    const rootSign = resolveFlexibleRoot(stem);
    if (rootSign && GRADABLE_ADJECTIVE_ROOTS.has(rootSign.word)) {
      const upSign = lookupBslSign('UP');
      if (upSign) {
        return chainTwoSigns(rootSign, upSign, clean, 'compound-degree', { eyebrows: 'raised' }, 'intensive');
      }
    }
  }

  // Comparative: -ER / -IER (e.g. FASTER, HOTTER, BRIGHTER, BIGGER, SMALLER, SLOWER, HAPPIER, HIGHER)
  if (clean.length >= 5 && clean.endsWith('ER')) {
    const stem = clean.slice(0, -2);
    const rootSign = resolveFlexibleRoot(stem);
    if (rootSign && GRADABLE_ADJECTIVE_ROOTS.has(rootSign.word)) {
      const moreSign = lookupBslSign('MORE');
      if (moreSign) {
        return chainTwoSigns(rootSign, moreSign, clean, 'compound-degree');
      }
    }
  }

  return null;
}

/**
 * Generative Rule C: UK BSL Productive Agent / Person Nominalization (`ROOT + PERSON`).
 * Handles singular & plural agent nouns: -ER(S), -OR(S), -IST(S), -IAN(S)
 * (e.g. WRITER -> WRITE+PERSON, SCIENTIST -> SCIENCE+PERSON, MUSICIAN -> MUSIC+PERSON,
 * HELPER -> HELP+PERSON, BUILDER -> MAKE+PERSON, THINKER -> THINK+PERSON).
 */
function resolveAgentCompound(clean: string): BslMorphologyResult | null {
  // Strip optional plural -S on agent noun (WRITERS -> WRITER, SCIENTISTS -> SCIENTIST)
  const baseWord = clean.length >= 6 && clean.endsWith('S') ? clean.slice(0, -1) : clean;
  const agentSuffixes = ['IAN', 'IST', 'ER', 'OR'] as const;

  for (const suffix of agentSuffixes) {
    if (!baseWord.endsWith(suffix) || baseWord.length < suffix.length + 3) continue;
    const stem = baseWord.slice(0, baseWord.length - suffix.length);
    const rootSign = resolveFlexibleRoot(stem);
    if (!rootSign) continue;
    // Skip gradable adjectives (already handled by comparative rule) and existing person roots
    if (suffix === 'ER' && GRADABLE_ADJECTIVE_ROOTS.has(rootSign.word)) continue;
    if (['TEACHER', 'PUPIL', 'FRIEND', 'PRIEST', 'BISHOP', 'KING', 'BABY', 'BOY', 'GIRL', 'MUM', 'DAD'].includes(rootSign.word)) {
      continue;
    }

    const personSign = buildBslPersonAgentMarkerSign();
    if (personSign) {
      return chainTwoSigns(rootSign, personSign, clean, 'compound-agent');
    }
  }

  return null;
}

/**
 * Generative Rule D: Place, Container, Time & Scientific Instrument Suffix Compounds
 * (e.g. PLAYROOM -> PLAY+AREA, GREENHOUSE -> GREEN+HOME, VOLTMETER -> VOLTAGE+BALANCE,
 * MICROSCOPE -> SMALL+LOOK, PHOTOGRAPH -> LIGHT+GRAPH, PRAYERBOOK -> PRAY+BOOK, PLAYTIME -> PLAY+TIME).
 */
function resolvePlaceInstrumentCompound(clean: string): BslMorphologyResult | null {
  if (clean.length < 6) return null;
  const cleanAlpha = clean.replace(/-/g, '');

  for (const { suffix, root } of BSL_GENERATIVE_SUFFIX_COMPOUNDS) {
    if (!cleanAlpha.endsWith(suffix)) continue;
    const stem = cleanAlpha.slice(0, cleanAlpha.length - suffix.length);
    if (stem.length < 3) continue;

    let leftSign = resolveFlexibleRoot(stem);
    // Also support curated compound stems (e.g. STORYTIME -> BOOK+TIME, HIGH+WAY -> UP+LINE)
    if (!leftSign && BSL_COMPOUND_RULES[stem]) {
      leftSign = lookupBslSign(BSL_COMPOUND_RULES[stem][0]);
    }
    if (!leftSign) continue;

    const rightSign = lookupBslSign(root);
    if (!rightSign || leftSign.word === rightSign.word) continue;

    return chainTwoSigns(leftSign, rightSign, clean, 'compound-place-instrument');
  }

  return null;
}

/**
 * Generative Rule A: Productive Semantic & Greek/Latin Prefix-to-Compound Rules
 * (e.g. REHEAT -> HOT+AGAIN, REWRITE -> WRITE+AGAIN, OVERHEAT -> MORE+HOT,
 * SUBATOMIC -> UNDER+ATOM, SEMICIRCLE -> FRACTION+CIRCLE, MULTICELLULAR -> ALL+CELL,
 * MICROCELL -> SMALL+CELL, BIOCHEMISTRY -> BIOLOGY+CHEMISTRY, HYDROELECTRIC -> WATER+CURRENT).
 */
function resolvePrefixCompound(clean: string): BslMorphologyResult | null {
  if (clean.length < 5) return null;
  const cleanAlpha = clean.replace(/-/g, '');

  for (const { prefix, root, position, minBaseLen } of BSL_GENERATIVE_PREFIX_RULES) {
    if (!cleanAlpha.startsWith(prefix)) continue;
    const remainder = cleanAlpha.slice(prefix.length);
    if (remainder.length < minBaseLen) continue;

    let baseSign: BslSign | null = resolveFlexibleRoot(remainder);
    if (!baseSign && BSL_COMPOUND_RULES[remainder]) {
      baseSign = lookupBslSign(BSL_COMPOUND_RULES[remainder][0]);
    }
    if (!baseSign) {
      const stemmed = resolveBySuffixStemming(remainder);
      if (stemmed) baseSign = lookupBslSign(stemmed.roots[0]) || stemmed.sign;
    }
    if (!baseSign) continue;

    const prefixSign = lookupBslSign(root);
    if (!prefixSign || prefixSign.word === baseSign.word) continue;

    return position === 'before'
      ? chainTwoSigns(prefixSign, baseSign, clean, 'compound-prefix')
      : chainTwoSigns(baseSign, prefixSign, clean, 'compound-prefix');
  }

  return null;
}

/**
 * Generative Rule E: Phrase-Level Number + Time / Frequency Incorporation.
 * Fuses adjacent tokens like `"3 days"` -> `THREE+DAY`, `"2 hours"` -> `TWO+TIME`,
 * `"5 times"` -> `NUMBER+AGAIN` (habitual aspect), `"4 seconds"` -> `NUMBER+SECOND`.
 */
export function resolveBslNumberTimePhrase(
  firstWordRaw: string,
  secondWordRaw: string
): BslMorphologyResult | null {
  if (!firstWordRaw || !secondWordRaw) return null;
  const w1 = firstWordRaw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const w2 = secondWordRaw.trim().toUpperCase().replace(/[^A-Z-]/g, '');
  if (!w1 || !w2) return null;

  const timeUnit = TIME_UNIT_PHRASE_TOKENS[w2];
  if (!timeUnit) return null;

  let numRoot: string | null = null;
  let numMouth = w1.toLowerCase();
  if (NUMBER_PHRASE_TOKENS[w1]) {
    numRoot = NUMBER_PHRASE_TOKENS[w1].root;
    numMouth = NUMBER_PHRASE_TOKENS[w1].mouth;
  } else if (/^\d{1,3}$/.test(w1)) {
    numRoot = 'NUMBER';
    numMouth = w1;
  }
  if (!numRoot) return null;

  const numSign = lookupBslSign(numRoot);
  const unitSign = lookupBslSign(timeUnit.root);
  if (!numSign || !unitSign) return null;

  const targetPhrase = `${numMouth} ${w2.toLowerCase()}`;
  const res = chainTwoSigns(
    numSign,
    unitSign,
    `${w1}_${w2}`,
    'number-time-incorporation',
    { mouth: targetPhrase },
    timeUnit.isFrequency ? 'habitual' : undefined
  );
  res.sign.word = `${w1} ${w2}`;
  res.sign.englishLabel = `${firstWordRaw} ${secondWordRaw} (${res.gloss})`;
  return res;
}

/**
 * Primary Entry Point: Resolves an un-lexiconed English word into a valid UK BSL `BslSign`
 * by applying the productive UK BSL word-building rules in linguistic priority order:
 *   1. Number & quantifier incorporation (`ZERO`, `TWICE`, `HALF`, `FOUR`..`TEN`)
 *   2. Curated UK BSL productive compounds (`CIRCUIT`, `TEMPERATURE`, `PHOTOSYNTHESIS`, ...)
 *   3. Curated irregular / mouthing-disambiguated stems (`RESISTOR`, `EUCHARISTIC`, ...)
 *   4. Generative Comparative & Superlative degree compounds (`FASTER` -> `FAST+MORE`, `HOTTEST` -> `HOT+UP`)
 *   5. Generative Agent / Person compounds (`WRITER` -> `WRITE+PERSON`, `SCIENTIST` -> `SCIENCE+PERSON`)
 *   6. Generative Place / Container / Instrument compounds (`PLAYROOM`, `VOLTMETER`, `MICROSCOPE`, `PHOTOGRAPH`)
 *   7. Generative Prefix-to-Compound rules (`REHEAT`, `OVERHEAT`, `SUBATOMIC`, `SEMICIRCLE`, `BIOCHEMISTRY`)
 *   8. General inflectional & derivational suffix stemming + mouthing (`BALANCING`, `ELECTRICAL`, ...)
 *   9. Negative incorporation (`DISLIKE`, `UNBALANCED`, `POWERLESS`, `WEIGHTLESS`, ...)
 *  10. Automatic 2-part English compound splitting (`RAINFALL`, `SCHOOLGIRL`, `WATERLINE`, ...)
 *
 * Returns `null` for genuine proper nouns, acronyms (`LED`, `CAD`), or unmapped terms (`QUARK`)
 * so the caller falls back cleanly to BANZSL 2-handed fingerspelling or Gemini Nano.
 */
export function resolveBslWordByMorphology(word: string): BslMorphologyResult | null {
  if (!word || typeof word !== 'string') return null;
  const clean = word.trim().toUpperCase().replace(/[^A-Z-]/g, '');
  if (clean.length < 2) return null;

  // Priority 1: Number & quantifier incorporation
  const numResult = resolveNumberIncorporation(clean);
  if (numResult) return numResult;

  // Priority 2: Curated UK BSL productive compounds
  const compoundRoots = BSL_COMPOUND_RULES[clean];
  if (compoundRoots) {
    const sign = synthesizeBslCompound(compoundRoots, clean, 'compound-curated');
    if (sign) {
      return {
        sign,
        rule: 'compound-curated',
        roots: [...compoundRoots],
        gloss: sign.gloss,
        nmfOverride: { mouth: clean.toLowerCase() },
      };
    }
  }

  // Priority 3: Curated irregular & domain mouthing-disambiguated stems
  const mappedRoot = DERIVATIONAL_STEM_MAP[clean];
  if (mappedRoot) {
    const rootSign = lookupBslSign(mappedRoot);
    if (rootSign) {
      const sign = synthesizeDerivedSign(rootSign, clean, 'derivation');
      return {
        sign,
        rule: 'derivation',
        roots: [rootSign.word],
        gloss: sign.gloss,
        nmfOverride: { mouth: clean.toLowerCase() },
      };
    }
  }

  // Priority 4: Generative Comparative & Superlative degree compounds (-ER -> +MORE, -EST -> +UP)
  const degreeResult = resolveDegreeCompound(clean);
  if (degreeResult) return degreeResult;

  // Priority 5: Generative Agent / Person nominalization (-ER/-OR/-IST/-IAN -> +PERSON)
  const agentResult = resolveAgentCompound(clean);
  if (agentResult) return agentResult;

  // Priority 6: Generative Place, Container, Time & Instrument suffix compounds
  const placeInstResult = resolvePlaceInstrumentCompound(clean);
  if (placeInstResult) return placeInstResult;

  // Priority 7: Generative Semantic & STEM Prefix-to-Compound rules (RE-, OVER-, SUB-, SEMI-, MICRO-, BIO-, etc.)
  const prefixResult = resolvePrefixCompound(clean);
  if (prefixResult) return prefixResult;

  // Priority 8: General inflectional & derivational suffix stemming + mouthing disambiguation
  const stemResult = resolveBySuffixStemming(clean);
  if (stemResult) return stemResult;

  // Priority 9: Negative incorporation (UN-/DIS-/NON-/IN-/IM-/-LESS)
  const negResult = resolveNegativeIncorporation(clean);
  if (negResult) return negResult;

  // Priority 10: Automatic 2-part English compound splitting
  const splitResult = resolveAutoCompoundSplit(clean);
  if (splitResult) return splitResult;

  return null;
}

/**
 * Diagnostics summary of loaded foundation & generative word-building rules.
 */
export function getBslMorphologyStats() {
  return {
    curatedCompoundCount: Object.keys(BSL_COMPOUND_RULES).length,
    derivationalStemCount: Object.keys(DERIVATIONAL_STEM_MAP).length,
    generativePrefixRuleCount: BSL_GENERATIVE_PREFIX_RULES.length,
    generativeSuffixCompoundCount: BSL_GENERATIVE_SUFFIX_COMPOUNDS.length,
    suffixRuleCount: SUFFIX_STRIP_RULES.length,
    negativePrefixCount: NEGATIVE_PREFIXES.length,
    numberRuleCount: Object.keys(NUMBER_WORD_MOUTHINGS).length,
  };
}
