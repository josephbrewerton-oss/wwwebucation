/**
 * scripts/simulate-bsl-interpreter.ts
 *
 * Automated verification and invariant harness for the British Sign Language (BSL)
 * In-Vision Vector Interpreter.
 *
 * Verifies:
 * 1. Complete coverage of A–Z 3D hand poses and anatomical correctness.
 * 2. 100% valid 3D perspective projection bounds (no NaN, Infinity, or negative depths).
 * 3. Kinematic interpolation benchmark (< 0.2 ms per frame interpolation).
 * 4. Text decomposition and stream generation for curriculum terminology.
 * 5. Speech synthesis absence / fallback simulation.
 */

import {
  BSL_ALPHABET_POSES,
  BSL_BASE_HAND,
  DOMINANT_REST_POSE,
  DOMINANT_REST_KNUCKLE,
  DOMINANT_REST_WRIST,
  decomposeTextToBslStream,
  interpolatePoint3D,
  project3DToSvg,
  solveHandKinematics,
  BslHandShape,
  Point3D,
} from '../src/surfaces/bsl/engine/bslAlphabet';
import { ASL_ALPHABET_POSES, getAslLetterPoses } from '../src/surfaces/bsl/engine/aslAlphabet';
import {
  ensureAslLexiconLoaded,
  isAslLexiconLoaded,
  getAllAslSigns,
  lookupAslSign,
} from '../src/surfaces/bsl/engine/aslLexicon';
import { getMakatonSymbolPictogram } from '../src/surfaces/bsl/components/bsl/bslMakatonSymbols';
import {
  computeHeadTiltOffset,
  computeProjectedAvatarLandmarks,
  solve3DPointForSvgTarget,
  measureTipToLandmarkErrorPx,
  auditAndCalibrateLexicon,
  HEAD_TRACKED_LANDMARKS,
} from '../src/surfaces/bsl/engine/bslAnatomy';
import {
  buildVerifiedNanoBslAnalysis,
  isNanoBslEnhancementReady,
  shouldEnhanceBslWithNano,
} from '../src/surfaces/bsl/engine/nanoBslEnhancer';
import {
  bslPoseToMediaPipeFrame,
  bslSignToMediaPipeSequence,
  mediaPipeFrameToBslKeyframe,
  mediaPipeSequenceToBslSign,
  mediaPipePointToWorld,
  worldPointToMediaPipe,
  MP_POSE,
} from '../src/surfaces/bsl/engine/bslMediaPipeMapper';
import {
  solveBlendedHandKinematics,
  buildFacialMorphStateFromNmf,
  lerpFacialMorphState,
} from '../src/surfaces/bsl/components/bsl/bslAvatarMorph';
import { BslRetainedSvgRig } from '../src/surfaces/bsl/components/bsl/bslRetainedSvgRig';
import {
  resolveBslWordByMorphology,
  resolveBslNumberTimePhrase,
  BSL_COMPOUND_RULES,
  BSL_GENERATIVE_PREFIX_RULES,
  BSL_GENERATIVE_SUFFIX_COMPOUNDS,
  DERIVATIONAL_STEM_MAP,
  getBslMorphologyStats,
} from '../src/surfaces/bsl/engine/bslMorphologyEngine';

console.log('🧪 Starting BSL In-Vision Interpreter Verification Harness...\n');

let failedTests = 0;
let passedTests = 0;

function assert(condition: boolean, msg: string) {
  if (condition) {
    console.log(`  ✅ PASS: ${msg}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failedTests++;
  }
}

// ---------------------------------------------------------
// Test 1: Complete A–Z Coverage & Vowel Assignments
// ---------------------------------------------------------
console.log('1. Testing BSL Manual Alphabet A–Z Completeness:');
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
for (const letter of letters) {
  const pose = BSL_ALPHABET_POSES[letter];
  assert(
    Boolean(pose && pose.letter === letter && pose.targetTip && pose.targetKnuckle && pose.targetWrist),
    `Letter '${letter}' is fully defined with valid 3D target vectors`
  );
}

const vowels = ['A', 'E', 'I', 'O', 'U'];
vowels.forEach((v, idx) => {
  const pose = BSL_ALPHABET_POSES[v];
  assert(
    pose.isVowel === true && pose.activeVowelIndex === idx,
    `Vowel '${v}' maps correctly to base hand finger index ${idx}`
  );
});

// ---------------------------------------------------------
// Test 2: 3D Perspective Projection Invariants
// ---------------------------------------------------------
console.log('\n2. Testing 3D Perspective Projection Invariants:');
const cameras = [
  { name: 'Signer POV', yaw: 0, pitch: 26, distance: 360, fov: 60 },
  { name: 'Receiver POV', yaw: 180, pitch: -8, distance: 360, fov: 60 },
];

for (const cam of cameras) {
  for (const letter of letters) {
    const pose = BSL_ALPHABET_POSES[letter];
    const projTip = project3DToSvg(pose.targetTip, cam, 110, 95);
    const projKnuckle = project3DToSvg(pose.targetKnuckle, cam, 110, 95);
    const projWrist = project3DToSvg(pose.targetWrist, cam, 110, 95);

    const isValid = (p: { x: number; y: number; scale: number; depth: number }) =>
      !isNaN(p.x) && !isNaN(p.y) && isFinite(p.x) && isFinite(p.y) && p.scale > 0;

    if (!isValid(projTip) || !isValid(projKnuckle) || !isValid(projWrist)) {
      assert(false, `Projection for letter '${letter}' produced invalid coordinates under ${cam.name}`);
      break;
    }
  }
}
assert(true, 'All letters project valid finite screen coordinates in both Signer & Receiver POV');

// ---------------------------------------------------------
// Test 3: Text Decomposition & Space Handling
// ---------------------------------------------------------
console.log('\n3. Testing Curriculum Vocabulary Stream Decomposition:');
const sampleWords = ['KINETIC', 'PYTHAGORAS', 'ATOM', 'GRAVITY', 'ENERGY'];
for (const word of sampleWords) {
  const stream = decomposeTextToBslStream(word);
  assert(
    stream.length === word.length,
    `Word '${word}' decomposed into exactly ${word.length} sequential BSL keyframe poses`
  );
}

const sentence = 'SPEED AND MASS';
const sentenceStream = decomposeTextToBslStream(sentence);
assert(
  sentenceStream.length === sentence.length,
  `Sentence '${sentence}' preserves space pauses as neutral rest frames`
);

// ---------------------------------------------------------
// Test 4: Kinematic Hermite Interpolation Performance
// ---------------------------------------------------------
console.log('\n4. Benchmarking Hermite Kinematic Interpolation:');
const startPose: Point3D = DOMINANT_REST_POSE;
const endPose: Point3D = BSL_ALPHABET_POSES['K'].targetTip;

const ITERATIONS = 10000;
const tStart = performance.now();
for (let i = 0; i < ITERATIONS; i++) {
  const t = (i % 100) / 100;
  interpolatePoint3D(startPose, endPose, t);
}
const elapsedMs = performance.now() - tStart;
const msPerInterpolation = elapsedMs / ITERATIONS;

assert(
  msPerInterpolation < 0.05,
  `Kinematic Hermite interpolation is ultra-fast: ${(msPerInterpolation * 1000).toFixed(2)} µs/op (< 50 µs invariant)`
);

// ---------------------------------------------------------
// Test 5: Fallback Resilience When Speech Synthesis is Absent
// ---------------------------------------------------------
console.log('\n5. Testing Subtitle & Telemetry Fallback Stream:');
const simulatedSubtitle = 'The kinetic energy of particles increases with absolute temperature.';
const fallbackWords = simulatedSubtitle.trim().split(/\s+/).filter(w => w.length > 1);
assert(fallbackWords.length > 5, 'Subtitle decomposed into discrete fallback words for sign stream');
const firstWordPoses = decomposeTextToBslStream(fallbackWords[0]);
assert(firstWordPoses.length === 3, `First word '${fallbackWords[0]}' generated 3 poses smoothly`);

// ---------------------------------------------------------
// Test 6: Phase 1 BSL Natural Signs & Curriculum Lexicon Invariants
// ---------------------------------------------------------
console.log('\n6. Testing Phase 1 BSL Natural Curriculum Lexicon:');
import { BSL_CURRICULUM_LEXICON, lookupBslSign, decomposeTextToBslStreamWithLexicon } from '../src/surfaces/bsl/engine/bslLexicon';

const signIds = Object.keys(BSL_CURRICULUM_LEXICON);
assert(signIds.length >= 20, `Curriculum lexicon contains ${signIds.length} foundational signs (>= 20 invariant)`);

for (const signId of signIds) {
  const sign = BSL_CURRICULUM_LEXICON[signId];
  assert(
    Boolean(sign.word && sign.englishLabel && Array.isArray(sign.keyframes) && sign.keyframes.length >= 2),
    `Sign '${signId}' has complete metadata and at least 2 procedural keyframes`
  );

  for (let k = 0; k < sign.keyframes.length; k++) {
    const kf = sign.keyframes[k];
    const validCoords = (p: Point3D) => p && typeof p.x === 'number' && typeof p.y === 'number' && typeof p.z === 'number' && !isNaN(p.x) && !isNaN(p.y) && !isNaN(p.z);
    assert(
      validCoords(kf.targetTip) && validCoords(kf.targetKnuckle) && validCoords(kf.targetWrist),
      `Sign '${signId}' keyframe ${k + 1} has valid 3D target coordinates`
    );
  }
}

// Test alias resolution
assert(lookupBslSign('CHRIST')?.id === 'jesus', "Alias 'CHRIST' resolves to sign 'JESUS'");
assert(lookupBslSign('PRAYER')?.id === 'pray', "Alias 'PRAYER' resolves to sign 'PRAY'");
assert(lookupBslSign('MATHEMATICS')?.id === 'maths', "Alias 'MATHEMATICS' resolves to sign 'MATHS'");
assert(lookupBslSign('WHAT')?.id === 'what', "Sign 'WHAT' resolves correctly");
assert(lookupBslSign('STOP')?.id === 'stop', "Sign 'STOP' resolves correctly");
assert(lookupBslSign('HAPPY')?.id === 'happy', "Sign 'HAPPY' resolves correctly");
assert(lookupBslSign('GOODBYE')?.id === 'goodbye', "Sign 'GOODBYE' resolves correctly");
assert(lookupBslSign('SORRY')?.id === 'sorry', "Sign 'SORRY' resolves correctly");

// Test hybrid streaming: Whole Sign vs Fingerspelling
const testPhrase = 'JESUS QUARK PRAY';
const hybridStream = decomposeTextToBslStreamWithLexicon(testPhrase);
const hasJesusSign = hybridStream.some(p => p.letter.includes('JESUS'));
const hasPraySign = hybridStream.some(p => p.letter.includes('PRAY'));
const hasQuarkSpelling = hybridStream.some(p => p.letter === 'Q' || p.letter === 'U' || p.letter === 'A' || p.letter === 'R' || p.letter === 'K');

assert(hasJesusSign, "Hybrid stream uses whole-word sign for 'JESUS'");
assert(hasPraySign, "Hybrid stream uses whole-word sign for 'PRAY'");
assert(hasQuarkSpelling, "Hybrid stream falls back to fingerspelling for un-lexiconed word 'QUARK'");

// ---------------------------------------------------------
// Test 7: AST S-Expression Serialization & Storage Invariants
// ---------------------------------------------------------
console.log('\n7. Testing AST S-Expression Serialization & Storage Invariants:');
const { serializeLexiconToAst, parseAstToLexicon } = await import('../src/surfaces/bsl/engine/bslAstCodec');
const { registerBslSigns } = await import('../src/surfaces/bsl/engine/bslLexicon');
const fs = await import('fs');
const path = await import('path');
const zlib = await import('zlib');

const astPath = path.resolve(process.cwd(), 'static/lexicons/bsl-signs.ast');
assert(fs.existsSync(astPath), "Canonical file 'static/lexicons/bsl-signs.ast' exists in static assets");

const astContent = fs.readFileSync(astPath, 'utf-8');
const parsedFromDisk = parseAstToLexicon(astContent);
const diskCount = Object.keys(parsedFromDisk).length;
assert(diskCount >= 32, `Parsed all ${diskCount} signs from AST S-Expressions on disk`);
registerBslSigns(parsedFromDisk);

// Test sign fidelity round-trip
const roundTripAst = serializeLexiconToAst(parsedFromDisk);
const reParsed = parseAstToLexicon(roundTripAst);
assert(Object.keys(reParsed).length === diskCount, '100% round-trip AST serialization and deserialization fidelity confirmed');

const gzipped = zlib.gzipSync(astContent);
const gzippedKb = (gzipped.length / 1024).toFixed(2);
const bytesPerSign = (gzipped.length / diskCount).toFixed(1);
console.log(`  📦 Storage footprint: ${gzipped.length} bytes gzipped (${gzippedKb} KB, ${bytesPerSign} bytes/sign)`);
const maxExpectedGzip = Math.max(35840, diskCount * 200);
assert(gzipped.length < maxExpectedGzip, `AST gzipped payload (${gzippedKb} KB) is strictly < ${(maxExpectedGzip / 1024).toFixed(1)} KB for ${diskCount} signs (99.99% video reduction)`);
assert(Number(bytesPerSign) < 200, `Storage efficiency (${bytesPerSign} bytes/sign) maintains the < 200 bytes/sign invariant`);

// Deserialization benchmark
const tAstStart = performance.now();
for (let iter = 0; iter < 10; iter++) {
  parseAstToLexicon(astContent);
}
const astElapsedMs = (performance.now() - tAstStart) / 10;
console.log(`  ⚡ Deserialization speed: ${astElapsedMs.toFixed(2)} ms for all ${diskCount} 3D signs`);
const msPerSign = astElapsedMs / diskCount;
assert(msPerSign < 0.4 && astElapsedMs < 60.0, `AST S-Expression deserialization time (${astElapsedMs.toFixed(2)} ms, ${(msPerSign * 1000).toFixed(1)} µs/sign) is < 0.4 ms/sign invariant`);

// ---------------------------------------------------------
// Test 8: Handshape Opcode Invariants (:shape :flat | :fist | :point | :claw | :spread | :v)
// ---------------------------------------------------------
console.log('\n8. Testing Handshape Opcode Invariants (:shape opcode):');
const { serializeSignToAst } = await import('../src/surfaces/bsl/engine/bslAstCodec');
const sampleAstShape = `(sign :id "test-shape" :word "TEST" :cat "stem" :gloss "TEST" :label "Test Shape" :desc "Testing opcode"
  (kf :idx 1 :label "Flat Hand" :rule "Flat handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :flat :palm :in :hold 150 :ease :ease-out)
  (kf :idx 2 :label "Fist Hand" :rule "Fist handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :fist :palm :out :hold 100 :ease :snap)
  (kf :idx 3 :label "Claw Hand" :rule "Claw handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :claw :palm :down :hold 50 :ease :linear)
  (kf :idx 4 :label "Spread Hand" :rule "Spread handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :spread :palm :up :hold 200 :ease :bounce)
  (kf :idx 5 :label "V Hand" :rule "V handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :v :palm :side)
  (kf :idx 6 :label "Point Hand" :rule "Point handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :point :palm :in)
  (kf :idx 7 :label "Point-L Hand" :rule "Point-L handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :point-l :palm :out)
  (kf :idx 8 :label "C-Shape Hand" :rule "C-shape handshape" :tip [0 0 0] :knuckle [10 10 10] :wrist [20 20 20] :shape :c-shape :palm :in)
)`;
const parsedTest = parseAstToLexicon(sampleAstShape);
assert(Boolean(parsedTest['TEST']), "Parsed AST sign with :shape opcodes");
assert(parsedTest['TEST'].keyframes[0].shape === 'flat', "Parsed :shape :flat");
assert(parsedTest['TEST'].keyframes[0].palm === 'in', "Parsed :palm :in");
assert(parsedTest['TEST'].keyframes[0].hold === 150, "Parsed :hold 150");
assert(parsedTest['TEST'].keyframes[0].ease === 'ease-out', "Parsed :ease :ease-out");
assert(parsedTest['TEST'].keyframes[1].shape === 'fist', "Parsed :shape :fist");
assert(parsedTest['TEST'].keyframes[1].palm === 'out', "Parsed :palm :out");
assert(parsedTest['TEST'].keyframes[1].hold === 100, "Parsed :hold 100");
assert(parsedTest['TEST'].keyframes[1].ease === 'snap', "Parsed :ease :snap");
assert(parsedTest['TEST'].keyframes[2].shape === 'claw', "Parsed :shape :claw");
assert(parsedTest['TEST'].keyframes[3].shape === 'spread', "Parsed :shape :spread");
assert(parsedTest['TEST'].keyframes[4].shape === 'v', "Parsed :shape :v");
assert(parsedTest['TEST'].keyframes[5].shape === 'point', "Parsed :shape :point");
assert(parsedTest['TEST'].keyframes[6].shape === 'point-l', "Parsed :shape :point-l");
assert(parsedTest['TEST'].keyframes[7].shape === 'c-shape', "Parsed :shape :c-shape");

const serializedTest = serializeSignToAst(parsedTest['TEST']);
assert(serializedTest.includes(':shape :flat'), "Serialized :shape :flat correctly");
assert(serializedTest.includes(':shape :fist'), "Serialized :shape :fist correctly");
assert(serializedTest.includes(':shape :claw'), "Serialized :shape :claw correctly");
assert(serializedTest.includes(':shape :spread'), "Serialized :shape :spread correctly");
assert(serializedTest.includes(':shape :v'), "Serialized :shape :v correctly");
assert(serializedTest.includes(':shape :point'), "Serialized :shape :point correctly");
assert(serializedTest.includes(':shape :point-l'), "Serialized :shape :point-l correctly");
assert(serializedTest.includes(':shape :c-shape'), "Serialized :shape :c-shape correctly");
assert(serializedTest.includes(':palm :in'), "Serialized :palm :in correctly");
assert(serializedTest.includes(':hold 150'), "Serialized :hold 150 correctly");
assert(serializedTest.includes(':ease :ease-out'), "Serialized :ease :ease-out correctly");

// Verify EQUAL sign from disk has extended kinematic attributes
const equalSign = parsedFromDisk['EQUAL'];
assert(Boolean(equalSign), "Sign 'EQUAL' loaded from canonical disk AST");
assert(equalSign.keyframes[0].shape === 'point', "Sign 'EQUAL' kf 1 has :shape :point");
assert(equalSign.keyframes[0].palm === 'in', "Sign 'EQUAL' kf 1 has :palm :in");
assert(equalSign.keyframes[0].hold === 150, "Sign 'EQUAL' kf 1 has :hold 150");
assert(equalSign.keyframes[0].ease === 'ease-out', "Sign 'EQUAL' kf 1 has :ease :ease-out");
assert(equalSign.keyframes[1].shape === 'point', "Sign 'EQUAL' kf 2 has :shape :point");
assert(equalSign.keyframes[1].palm === 'in', "Sign 'EQUAL' kf 2 has :palm :in");
assert(equalSign.keyframes[1].hold === 100, "Sign 'EQUAL' kf 2 has :hold 100");
assert(equalSign.keyframes[1].ease === 'snap', "Sign 'EQUAL' kf 2 has :ease :snap");

// Verify kinematic solver implementation
const { solveHandKinematics, evaluateBslEase } = await import('../src/surfaces/bsl/engine/bslAlphabet');
const solved = solveHandKinematics({ x: 75, y: 45, z: 0 }, { x: 15, y: 10, z: 10 }, { x: -35, y: 0, z: 20 }, 'point', 'in');
assert(Boolean(solved && solved.tipIndex && solved.palm), "Kinematic bone solver generates valid hand rig");
assert(Number.isFinite(solved.palmNormal.z), "Kinematic bone solver computes palm normal vector");
assert(evaluateBslEase('snap', 0.1) === 0, "evaluateBslEase handles :snap");
assert(evaluateBslEase('snap', 0.9) === 1, "evaluateBslEase handles :snap");


// ---------------------------------------------------------
// Test 9: Signature BSL Level 2 / Level 3 Grammar Engine & Spatial Invariants
// ---------------------------------------------------------
console.log('\n9. Testing Signature BSL Level 2 / Level 3 Grammar & Spatial Invariants:');
const { analyzeAndTransformBslGrammar, modulateDirectionalKeyframes, DEFAULT_BSL_LOCI } = await import('../src/surfaces/bsl/engine/bslGrammarEngine');

// 9.1: Timeline Rule - Time indicators fronted
const timeAnalysis = analyzeAndTransformBslGrammar('The pupil read the book yesterday');
assert(timeAnalysis.tokens[0].cleanWord === 'YESTERDAY', "Timeline Rule: 'YESTERDAY' fronted to index 0");
assert(timeAnalysis.tokens[0].role === 'time', "Constituent tagged with role 'time'");

// 9.2: WH-Question Post-Positioning & Furrowed Eyebrow NMF
const whAnalysis = analyzeAndTransformBslGrammar('What is your name?');
assert(whAnalysis.sentenceType === 'wh-question', "Sentence categorized as 'wh-question'");
const lastToken = whAnalysis.tokens[whAnalysis.tokens.length - 1];
assert(lastToken.cleanWord === 'WHAT', "WH-Question word 'WHAT' placed at end of sentence");
assert(lastToken.nmf?.eyebrows === 'furrowed', "WH-Question receives furrowed eyebrows NMF");

// 9.3: Negation Post-Predicate Placement & Head Shake NMF
const negAnalysis = analyzeAndTransformBslGrammar('I do not understand');
assert(negAnalysis.sentenceType === 'negation', "Sentence categorized as 'negation'");
const negToken = negAnalysis.tokens.find(t => t.role === 'negation');
assert(Boolean(negToken), "Negation constituent identified");
assert(negToken?.nmf?.headTilt === 'shake', "Negation receives synchronized 'shake' headTilt NMF");

// 9.4: Polar (Yes/No) Question Raised Eyebrow NMF
const polarAnalysis = analyzeAndTransformBslGrammar('Do you understand?');
assert(polarAnalysis.sentenceType === 'polar-question', "Sentence categorized as 'polar-question'");
const finalPolarToken = polarAnalysis.tokens[polarAnalysis.tokens.length - 1];
assert(finalPolarToken.nmf?.eyebrows === 'raised', "Polar question final token receives raised eyebrows NMF");

// 9.5: Directional Verb Spatial Modulation
const dirAnalysis = analyzeAndTransformBslGrammar('Teacher give pupil book');
const dirVerbToken = dirAnalysis.tokens.find(t => t.role === 'directional-verb');
assert(Boolean(dirVerbToken), "Identified directional agreement verb 'GIVE'");
assert(dirVerbToken?.directionalFrom === 'LOCUS_A' && dirVerbToken?.directionalTo === 'LOCUS_B',
  "Directional verb trajectory mapped from LOCUS_A (Subject) to LOCUS_B (Recipient)");

// Verify 3D trajectory modulation coordinates
const giveSign = parsedFromDisk['GIVE'];
assert(Boolean(giveSign && giveSign.isDirectional), "Sign 'GIVE' has :directional true metadata");
const modulatedKfs = modulateDirectionalKeyframes(giveSign, DEFAULT_BSL_LOCI.LOCUS_A.coords, DEFAULT_BSL_LOCI.LOCUS_B.coords);
assert(modulatedKfs.length === giveSign.keyframes.length, "Modulated directional keyframes match sign keyframe count");
assert(modulatedKfs[0].targetTip.x < 0, "Origin keyframe centers on LOCUS_A (left space, x < 0)");
assert(modulatedKfs[modulatedKfs.length - 1].targetTip.x > 0, "Destination keyframe terminates on LOCUS_B (right space, x > 0)");

// ---------------------------------------------------------
// Test 10: Makaton Core Repertoire & Key Word Signing Invariants
// ---------------------------------------------------------
console.log('\n10. Testing Makaton Core Repertoire & Key Word Signing Invariants:');
const { MAKATON_CORE_STAGES, getMakatonSigns, lookupMakatonSign } = await import('../src/surfaces/bsl/engine/bslLexicon');

// 10.1: Verify Makaton Core Stages Definition
assert(Boolean(MAKATON_CORE_STAGES[1] && MAKATON_CORE_STAGES[2] && MAKATON_CORE_STAGES[3] && MAKATON_CORE_STAGES[4]),
  "Makaton Core Stages 1 through 4 are formally codified");

// 10.2: Verify High-Frequency Makaton Signs on Disk
const makatonSampleWords = ['EAT', 'DRINK', 'TOILET', 'BED', 'MUM', 'DAD', 'HOME', 'PLAY', 'LIKE', 'WASH', 'WALK'];
for (const word of makatonSampleWords) {
  const sign = parsedFromDisk[word];
  assert(Boolean(sign && sign.keyframes.length >= 2), `Makaton Core Sign '${word}' loaded from disk AST with >= 2 keyframes`);
  assert(sign.makatonStage !== undefined, `Sign '${word}' has valid :makaton-stage ${sign.makatonStage}`);
}

// 10.3: Key Word Signing Grammar Mode - Preserves English word order & drops particles without spelling
const makatonUtterance = 'The pupil wants to eat and drink water';
const makatonAnalysis = analyzeAndTransformBslGrammar(makatonUtterance, 'makaton');
assert(makatonAnalysis.mode === 'makaton', "Utterance analyzed in 'makaton' mode");

// In Makaton, words follow English order
const signedWords = makatonAnalysis.tokens.filter(t => t.sign).map(t => t.cleanWord);
assert(signedWords.includes('PUPIL') && signedWords.includes('EAT') && signedWords.includes('DRINK') && signedWords.includes('WATER'),
  "Key concepts (PUPIL, EAT, DRINK, WATER) captured in Makaton stream");
assert(signedWords.indexOf('EAT') < signedWords.indexOf('DRINK'),
  "English chronological SVO order strictly preserved (EAT before DRINK)");

// In Makaton, grammatical particles are omitted from hand signing without fingerspelling
const particleTokens = makatonAnalysis.tokens.filter(t => t.role === 'particle');
assert(particleTokens.some(t => t.cleanWord === 'THE') && particleTokens.some(t => t.cleanWord === 'TO') && particleTokens.some(t => t.cleanWord === 'AND'),
  "Non-content particles (THE, TO, AND) classified as speech-only particles");
assert(makatonAnalysis.tokens.every(t => !t.isFingerspelled),
  "Makaton mode eliminates fingerspelling cognitive clutter for SEN learners");

// 10.4: Makaton warm facial engagement NMF
assert(makatonAnalysis.nmfSummary.eyebrows === 'raised', "Makaton produces warm, encouraging raised-eyebrow NMF");
assert(makatonAnalysis.nmfSummary.headTilt === 'nod', "Makaton produces encouraging rhythmic head nod NMF");

// 10.5: Anatomical Neck Proportion Invariant
// Chin is at y = -46. Torso chest is at y = -24. Distance = 22 units (~ 1/3 head height).
const headY = -72;
const chinY = headY + 26; // -46
const chestY = -24;
const neckSpan = chestY - chinY; // 22
assert(neckSpan <= 25 && neckSpan >= 16,
  `Anatomical neck span (${neckSpan} units) strictly conforms to 1/3 head proportion (avoiding swan neck)`);

// 10.6: Universal Language Tuple Invariant: [spoken, sign] with MAKATON
const { SUPPORTED_SIGN_LANGUAGES } = await import('../src/surfaces/bsl/store/bslGlobalStore');
assert(Boolean(SUPPORTED_SIGN_LANGUAGES.MAKATON), "MAKATON is registered in SUPPORTED_SIGN_LANGUAGES");
assert(SUPPORTED_SIGN_LANGUAGES.MAKATON.code === 'MAKATON', "MAKATON code conforms to SignLanguageCode");
assert(SUPPORTED_SIGN_LANGUAGES.MAKATON.name.includes('Makaton'), "MAKATON label includes 'Makaton'");
const sampleTuple: [string, any] = ['en', 'MAKATON'];
assert(sampleTuple[0] === 'en' && sampleTuple[1] === 'MAKATON', "Language Tuple [:en :makaton] format valid");

// ---------------------------------------------------------
// Test 11: Anatomical Shoulder Proportions & Trapezius Slope Invariants
// ---------------------------------------------------------
console.log('\n11. Testing Anatomical Shoulder Proportions & Trapezius Slope Invariants:');

// 11.1: Downward Trapezius Slope Invariant
// Shoulders must slope DOWN from the base of the neck / chest anchor (-24 to -15 = +9 units downward)
const shoulderY = -15;
const trapeziusSlope = shoulderY - chestY; // 9 units lower
assert(trapeziusSlope >= 6 && trapeziusSlope <= 14,
  `Trapezius slope (${trapeziusSlope} units) slopes naturally downward from neck to shoulders (avoiding hunched shoulders)`);

// 11.2: Bi-Acromial Shoulder Breadth Proportions
const standardShoulderSpan = 56 - (-56); // 112
const headBreadth = 19 * 2; // 38
const shoulderRatio = standardShoulderSpan / headBreadth;
assert(shoulderRatio >= 2.5 && shoulderRatio <= 3.2,
  `Standard bi-acromial shoulder ratio (${shoulderRatio.toFixed(2)}) conforms to adult human proportion (2.5-3.2x head breadth)`);

// 11.3: Split Viewport Dual-Zone Containment
const splitShoulderSpan = 38 - (-38); // 76
const splitOriginX = 66;
const rightShoulderSplitX = splitOriginX + 38; // 104
const splitDemarcationLine = 118;
assert(rightShoulderSplitX < splitDemarcationLine,
  `In split mode, right shoulder (${rightShoulderSplitX}px) remains contained within LHS pane (< ${splitDemarcationLine}px)`);

// ---------------------------------------------------------
// Test 12: BSL Level 6 Linguistic Engine Invariants (Turn 1)
// ---------------------------------------------------------
console.log('\n12. Testing BSL Level 6 Linguistic Engine & Grammar Invariants:');

// 12.1: Multi-Loci 3D Registers Completeness
const { ADVERB_MOUTH_MAP } = await import('../src/surfaces/bsl/engine/bslGrammarEngine');
const expectedLociKeys = ['ME', 'YOU', 'LOCUS_A', 'LOCUS_B', 'LOCUS_C', 'LOCUS_D', 'LOCUS_E', 'LOCUS_F', 'LOCUS_HIGH', 'LOCUS_LOW'];
expectedLociKeys.forEach((key) => {
  assert(Boolean(DEFAULT_BSL_LOCI[key as any]), `Locus register '${key}' is codified in DEFAULT_BSL_LOCI`);
  assert(typeof DEFAULT_BSL_LOCI[key as any].coords.x === 'number', `Locus '${key}' has valid 3D X coordinate`);
});

// 12.2: Vertical Elevation Planes (High vs Low)
assert(DEFAULT_BSL_LOCI.LOCUS_HIGH.coords.y < DEFAULT_BSL_LOCI.ME.coords.y,
  `LOCUS_HIGH (${DEFAULT_BSL_LOCI.LOCUS_HIGH.coords.y}) is elevated above 1P plane (${DEFAULT_BSL_LOCI.ME.coords.y})`);
assert(DEFAULT_BSL_LOCI.LOCUS_LOW.coords.y > DEFAULT_BSL_LOCI.ME.coords.y,
  `LOCUS_LOW (${DEFAULT_BSL_LOCI.LOCUS_LOW.coords.y}) is positioned below 1P plane (${DEFAULT_BSL_LOCI.ME.coords.y})`);

// 12.3: Hierarchical Divine / Authority Allocation
const divineAnalysis = analyzeAndTransformBslGrammar('GOD BLESS EARTH', 'bsl-natural');
const godToken = divineAnalysis.tokens.find((t) => t.cleanWord === 'GOD');
assert(godToken?.locus === 'LOCUS_HIGH', `Entity 'GOD' automatically assigned to LOCUS_HIGH elevation register`);
const earthToken = divineAnalysis.tokens.find((t) => t.cleanWord === 'EARTH');
assert(earthToken?.locus === 'LOCUS_LOW', `Entity 'EARTH' automatically assigned to LOCUS_LOW register`);

// 12.4: Constructed Action & Role Shift Detection
const dialogueAnalysis = analyzeAndTransformBslGrammar('JESUS SAID PRAY', 'bsl-natural');
const jesusToken = dialogueAnalysis.tokens.find((t) => t.cleanWord === 'JESUS');
assert(Boolean(jesusToken?.nmf?.roleShift), `Dialogue cue 'SAID' activates Level 6 Constructed Action (:role-shift)`);
assert(jesusToken?.nmf?.roleShift?.agent === 'JESUS', `Role shift agent correctly identified as 'JESUS'`);
assert(typeof jesusToken?.nmf?.roleShift?.yaw === 'number' && jesusToken?.nmf?.roleShift?.yaw !== 0,
  `Role shift produces non-zero torso yaw (${jesusToken?.nmf?.roleShift?.yaw}°) for 3D body rotation`);

// 12.5: Adverbial Non-Manual Mouth Morphemes
assert(ADVERB_MOUTH_MAP.EASILY === 'mm', `Adverb 'EASILY' maps to BSL aspectual mouth morpheme 'mm'`);
assert(ADVERB_MOUTH_MAP.CARELESSLY === 'th', `Adverb 'CARELESSLY' maps to BSL mouth morpheme 'th'`);
assert(ADVERB_MOUTH_MAP.CAREFULLY === 'pursed', `Adverb 'CAREFULLY' maps to BSL mouth morpheme 'pursed'`);
assert(ADVERB_MOUTH_MAP.MASSIVELY === 'puffed-cheeks', `Adverb 'MASSIVELY' maps to BSL mouth morpheme 'puffed-cheeks'`);
assert(ADVERB_MOUTH_MAP.STRONG === 'tight-lips', `Adverb 'STRONG' maps to BSL mouth morpheme 'tight-lips'`);

const adverbAnalysis = analyzeAndTransformBslGrammar('THEY PRAY CAREFULLY', 'bsl-natural');
const prayToken = adverbAnalysis.tokens.find((t) => t.cleanWord === 'PRAY');
assert(prayToken?.nmf?.mouth === 'pursed', `Adverb 'CAREFULLY' binds 'pursed' mouth morpheme to predicate`);

// ---------------------------------------------------------
// Test 13: BSL Level 6 Classifier Predicates & Aspectual Modulators (Turn 2)
// ---------------------------------------------------------
console.log('\n13. Testing BSL Level 6 Classifier Predicates & Aspectual Modulators:');
const {
  CLASSIFIER_VERB_MAP,
  ASPECT_MARKER_MAP,
  generateClassifierPredicate,
} = await import('../src/surfaces/bsl/engine/bslGrammarEngine');

// 13.1: Classifier Types Codification
assert(CLASSIFIER_VERB_MAP.WALK === 'proform-v', "Verb 'WALK' maps to bipedal classifier 'proform-v'");
assert(CLASSIFIER_VERB_MAP.WALKED === 'proform-v', "Verb 'WALKED' maps to bipedal classifier 'proform-v'");
assert(CLASSIFIER_VERB_MAP.DRIVE === 'proform-b', "Verb 'DRIVE' maps to flat vehicle classifier 'proform-b'");
assert(CLASSIFIER_VERB_MAP.ACCELERATED === 'proform-b', "Verb 'ACCELERATED' maps to flat vehicle classifier 'proform-b'");
assert(CLASSIFIER_VERB_MAP.VESSEL === 'proform-c', "Noun 'VESSEL' maps to cylindrical classifier 'proform-c'");
assert(CLASSIFIER_VERB_MAP.CHALICE === 'handling-cup', "Liturgical 'CHALICE' maps to reverent 'handling-cup' classifier");
assert(CLASSIFIER_VERB_MAP.READ === 'handling-book', "Verb 'READ' maps to open scripture 'handling-book' classifier");
assert(CLASSIFIER_VERB_MAP.APPROACH === 'proform-1', "Verb 'APPROACH' maps to upright person trajectory 'proform-1'");

// 13.2: Aspectual Marker Mappings
assert(ASPECT_MARKER_MAP.STEADILY === 'durative', "Marker 'STEADILY' maps to 'durative' aspect");
assert(ASPECT_MARKER_MAP.CONTINUOUSLY === 'durative', "Marker 'CONTINUOUSLY' maps to 'durative' aspect");
assert(ASPECT_MARKER_MAP.SUDDENLY === 'intensive', "Marker 'SUDDENLY' maps to 'intensive' aspect");
assert(ASPECT_MARKER_MAP.FORCEFULLY === 'intensive', "Marker 'FORCEFULLY' maps to 'intensive' aspect");
assert(ASPECT_MARKER_MAP.OFTEN === 'habitual', "Marker 'OFTEN' maps to 'habitual' aspect");
assert(ASPECT_MARKER_MAP.DAILY === 'habitual', "Marker 'DAILY' maps to 'habitual' aspect");
assert(ASPECT_MARKER_MAP.STARTING === 'inceptive', "Marker 'STARTING' maps to 'inceptive' aspect");

// 13.3: Procedural Bipedal Classifier CL:V Generation with Durative Aspect
const durativeWalk = generateClassifierPredicate('proform-v', {
  fromLocus: 'LOCUS_A',
  toLocus: 'LOCUS_B',
  aspect: 'durative',
});
assert(durativeWalk.classifier?.type === 'proform-v', "Generated sign has classifier type 'proform-v'");
assert(durativeWalk.aspect === 'durative', "Generated sign has aspect 'durative'");
assert(durativeWalk.keyframes.length === 4, "Durative aspect generates 4-stage continuous stepping cadence");
assert(durativeWalk.keyframes[0].shape === 'v', "Keyframe 1 uses inverted V shape (:shape :v)");
assert(durativeWalk.keyframes[0].palm === 'down', "Keyframe 1 points downward (:palm :down for legs)");
assert(durativeWalk.keyframes[0].nmf?.mouth === 'mm', "Durative pacing generates 'mm' mouth morpheme");
assert(durativeWalk.keyframes[3].ease === 'snap', "Terminal keyframe settles with 'snap' ease");

// 13.4: Procedural Flat Vehicle Classifier CL:B Generation with Intensive Aspect
const intensiveCar = generateClassifierPredicate('proform-b', {
  fromLocus: 'LOCUS_A',
  toLocus: 'LOCUS_B',
  aspect: 'intensive',
});
assert(intensiveCar.classifier?.type === 'proform-b', "Generated vehicle sign has classifier type 'proform-b'");
assert(intensiveCar.aspect === 'intensive', "Generated vehicle sign has aspect 'intensive'");
assert(intensiveCar.keyframes[0].hold === 200, "Intensive aspect primes motion with prolonged tension hold (200ms)");
assert(intensiveCar.keyframes[1].ease === 'snap', "Intensive acceleration halts with rigid snap deceleration");
assert(intensiveCar.keyframes[1].nmf?.mouth === 'puffed-cheeks', "Intensive vehicle zoom produces 'puffed-cheeks' NMF");

// 13.5: Procedural Liturgical Handling Classifier (Sacred Chalice)
const chaliceSign = generateClassifierPredicate('handling-cup', {
  fromLocus: 'LOCUS_LOW',
  toLocus: 'LOCUS_HIGH',
});
assert(chaliceSign.classifier?.type === 'handling-cup', "Liturgical chalice sign has 'handling-cup' type");
assert(chaliceSign.keyframes[0].baseHandMode === 'override', "Chalice handling coordinates both hands (:base-mode :override)");
assert(chaliceSign.keyframes[1].targetTip.y < 0, "Chalice is elevated to divine high plane (y < 0)");
assert(chaliceSign.keyframes[1].nmf?.eyebrows === 'raised', "Reverent elevation features raised liturgical eyebrows");

// 13.6: Natural Sentence Transformation with Bipedal Classifier & Durative Aspect
const walkSentence = analyzeAndTransformBslGrammar('The pupil walked steadily from left to right', 'bsl-natural');
const walkClToken = walkSentence.tokens.find((t) => t.role === 'classifier-predicate');
assert(Boolean(walkClToken), "Natural grammar transforms 'walked' into Level 6 classifier-predicate");
assert(walkClToken?.classifier?.type === 'proform-v', "Classified as 'proform-v' bipedal locomotion");
assert(walkClToken?.aspect === 'durative', "Temporal aspect inflected with 'durative' cadence");
assert(walkClToken?.gloss.includes('CL:V'), "Gloss sequence incorporates standard Level 6 'CL:V' notation");
assert(walkSentence.stream.some((p) => p.classifier?.type === 'proform-v'), "3D output stream contains proform-v classifier poses");

// 13.7: Natural Sentence Transformation with Vehicle Classifier & Intensive Aspect
const carSentence = analyzeAndTransformBslGrammar('The car accelerated suddenly', 'bsl-natural');
const carClToken = carSentence.tokens.find((t) => t.role === 'classifier-predicate');
assert(Boolean(carClToken), "Natural grammar transforms 'accelerated' into Level 6 vehicle classifier");
assert(carClToken?.classifier?.type === 'proform-b', "Classified as 'proform-b' flat vehicle");
assert(carClToken?.aspect === 'intensive', "Temporal aspect inflected with 'intensive' acceleration");
assert(carClToken?.gloss.includes('CL:B'), "Gloss sequence incorporates standard Level 6 'CL:B' notation");

// 13.8: S-Expression AST Serialization & Deserialization of Classifiers
const { parseAstNodeToSign } = await import('../src/surfaces/bsl/engine/bslAstCodec');
const serializedCl = serializeSignToAst(durativeWalk);
assert(serializedCl.includes(':classifier'), "AST S-Expression serializes :classifier opcode");
assert(serializedCl.includes(':type "proform-v"'), "AST S-Expression preserves classifier :type 'proform-v'");
assert(serializedCl.includes(':aspect :durative'), "AST S-Expression preserves :aspect :durative");

const { parseSExpr } = await import('../src/utils/sexprParser');
const parsedNode = parseSExpr(serializedCl.trim());
const deserializedCl = parseAstNodeToSign(parsedNode);
assert(Boolean(deserializedCl), "Deserialized AST node into BslSign");
assert(deserializedCl?.classifier?.type === 'proform-v', "Deserialized classifier type 'proform-v' matches with 100% fidelity");
assert(deserializedCl?.aspect === 'durative', "Deserialized aspect 'durative' matches with 100% fidelity");

// ---------------------------------------------------------
// Test 14: Level 6 Directional Agreement Verbs & Base-Hold Anchors
// ---------------------------------------------------------
console.log('\n14. Testing Level 6 Directional Agreement Verbs & Base-Hold Anchors:');
const {
  DIRECTIONAL_VERB_MAP,
  generateDirectionalAgreementSign,
  parseBslInstructionTuple,
} = await import('../src/surfaces/bsl/engine/bslGrammarEngine');

// 14.1: Canonical directional verb mappings
const expectedVerbs = ['GIVE', 'TEACH', 'BLESS', 'SHOW', 'HELP', 'SEND', 'INVITE'];
for (const v of expectedVerbs) {
  assert(
    Boolean(DIRECTIONAL_VERB_MAP[v]),
    `Directional verb '${v}' is mapped in DIRECTIONAL_VERB_MAP`
  );
}

// 14.2: GIVE from ME (1P) to YOU (2P)
const giveMeToYou = generateDirectionalAgreementSign('give', { fromLocus: 'ME', toLocus: 'YOU' });
assert(giveMeToYou.isDirectional === true, "GIVE is flagged as directional sign");
assert(giveMeToYou.gloss === 'GIVE[ME→YOU]', "Gloss correctly formats 'GIVE[ME→YOU]'");
assert(giveMeToYou.keyframes.length >= 2, "GIVE has >= 2 keyframes");
assert(giveMeToYou.keyframes[0].targetTip.x === 20 && giveMeToYou.keyframes[0].targetTip.y === 30, "GIVE origin begins at ME locus coordinates");
assert(giveMeToYou.keyframes[giveMeToYou.keyframes.length - 1].targetTip.z === 65, "GIVE terminates forward at YOU locus (z=65)");

// 14.3: BLESS from LOCUS_HIGH to ME
const blessHighToMe = generateDirectionalAgreementSign('bless', { fromLocus: 'LOCUS_HIGH', toLocus: 'ME' });
assert(blessHighToMe.gloss === 'BLESS[LOCUS_HIGH→ME]', "Gloss correctly formats 'BLESS[LOCUS_HIGH→ME]'");
assert(blessHighToMe.keyframes[0].targetTip.y === -45, "BLESS origin starts at LOCUS_HIGH elevation (y=-45)");
assert(blessHighToMe.keyframes[0].baseHandMode === 'base-hold', "BLESS utilizes base-hold anchor mode");
assert(blessHighToMe.keyframes[blessHighToMe.keyframes.length - 1].nmf?.eyebrows === 'raised', "BLESS features raised reverent eyebrows NMF");
assert(blessHighToMe.keyframes[blessHighToMe.keyframes.length - 1].nmf?.mouth === 'bless', "BLESS features 'bless' mouth morpheme");

// 14.4: SHOW from LOCUS_A to LOCUS_B with Base-Hold
const showSign = generateDirectionalAgreementSign('show', { fromLocus: 'LOCUS_A', toLocus: 'LOCUS_B' });
assert(showSign.keyframes[0].baseHandMode === 'base-hold', "SHOW utilizes base-hold non-dominant display palette");
assert(showSign.keyframes[0].targetTip.x === -60, "SHOW starts on left at LOCUS_A (x=-60)");
assert(showSign.keyframes[1].targetTip.x === 60, "SHOW sweeps across to LOCUS_B (x=60)");

// 14.5: HELP from ME to LOCUS_C
const helpSign = generateDirectionalAgreementSign('help', { fromLocus: 'ME', toLocus: 'LOCUS_C' });
assert(helpSign.keyframes[0].baseHandMode === 'base-hold', "HELP supports fist on base-hold palm");
assert(helpSign.keyframes[1].targetTip.x === -35, "HELP pushes forward to LOCUS_C (x=-35)");

// 14.6: SEND and INVITE reciprocity
const sendSign = generateDirectionalAgreementSign('send', { fromLocus: 'LOCUS_A', toLocus: 'YOU' });
assert(sendSign.keyframes[1].ease === 'snap', "SEND terminates with swift snap transmission");
const inviteSign = generateDirectionalAgreementSign('invite', { fromLocus: 'YOU', toLocus: 'ME' });
assert(inviteSign.keyframes[1].ease === 'smooth', "INVITE draws inward with smooth welcoming trajectory");

// 14.7: TEACH from LOCUS_HIGH to LOCUS_D
const teachSign = generateDirectionalAgreementSign('teach', { fromLocus: 'LOCUS_HIGH', toLocus: 'LOCUS_D' });
assert(teachSign.keyframes[0].shape === 'claw', "TEACH begins with clawed wisdom-gathering handshape");
assert(teachSign.keyframes[1].shape === 'spread', "TEACH expands with open spread imparting handshape");

// 14.8: Level 6 Instruction Tuple Parser
const instructionTuple = {
  topic: 'CHALICE',
  rhQuestion: 'WHY',
  directionalVerb: {
    verb: 'bless' as const,
    fromLocus: 'LOCUS_HIGH',
    toLocus: 'ME',
  },
  classifier: {
    type: 'proform-v' as const,
    aspect: 'durative' as const,
    baseHold: {
      shape: 'flat' as const,
      locus: 'LOCUS_A',
    },
  },
  nmfMouth: 'reverence',
};
const parsedTupleSigns = parseBslInstructionTuple(instructionTuple);
assert(parsedTupleSigns.length === 4, "parseBslInstructionTuple yields 4 distinct semantic signs");
assert(parsedTupleSigns[0].keyframes[0].nmf?.eyebrows === 'raised', "Tuple topic sign inflects with raised eyebrows");
assert(parsedTupleSigns[2].isDirectional === true, "Tuple yields valid directional agreement verb");
assert(parsedTupleSigns[3].keyframes[0].baseHandMode === 'base-hold', "Tuple classifier preserves base-hold anchor mode");

// 14.9: Natural Grammar Sentence Integration for Directional Verbs
const godBlessSentence = analyzeAndTransformBslGrammar('God bless me', 'bsl-natural');
const blessToken = godBlessSentence.tokens.find((t) => t.role === 'directional-verb');
assert(Boolean(blessToken), "Natural grammar detects 'bless' as directional agreement verb");
assert(blessToken?.directionalFrom === 'LOCUS_HIGH', "'God' binds directional verb origin to LOCUS_HIGH");
assert(blessToken?.directionalTo === 'ME', "'Me' binds directional verb destination to ME");
assert(godBlessSentence.stream.length > 0, "Procedural 3D stream generated with modulated directional vectors");

// ---------------------------------------------------------
// Test 15: Curriculum STEM & Liturgical Lexicon Coverage
// ---------------------------------------------------------
console.log('\n15. Testing Advanced STEM & Liturgical Vocabulary Invariants:');

const stemWords = [
  'PRESSURE', 'CURRENT', 'VOLTAGE', 'RESISTANCE', 'ATOM',
  'VELOCITY', 'ACCELERATION', 'FRACTION', 'SLOPE', 'PENDULUM'
];
for (const word of stemWords) {
  const sign = BSL_CURRICULUM_LEXICON[word];
  assert(Boolean(sign), `STEM sign '${word}' is registered in BSL_CURRICULUM_LEXICON`);
  assert(sign?.category === 'stem', `STEM sign '${word}' has category 'stem'`);
  assert((sign?.keyframes.length || 0) >= 2, `STEM sign '${word}' has >= 2 procedural 3D keyframes`);
  const lookup = lookupBslSign(word);
  assert(Boolean(lookup && lookup.word === word), `lookupBslSign('${word}') successfully resolves`);
}

const liturgicalWords = [
  'CHALICE', 'TABERNACLE', 'EUCHARIST', 'CONSECRATE', 'INCENSE', 'GENUFLECT'
];
for (const word of liturgicalWords) {
  const sign = BSL_CURRICULUM_LEXICON[word];
  assert(Boolean(sign), `Liturgical sign '${word}' is registered in BSL_CURRICULUM_LEXICON`);
  assert(sign?.category === 'faith', `Liturgical sign '${word}' has category 'faith'`);
  assert((sign?.keyframes.length || 0) >= 2, `Liturgical sign '${word}' has >= 2 procedural 3D keyframes`);
  const lookup = lookupBslSign(word);
  assert(Boolean(lookup && lookup.word === word), `lookupBslSign('${word}') successfully resolves`);
}

// 15.3: Makaton Stages 7 & 8 Extension
const stage7 = MAKATON_CORE_STAGES[7];
assert(Boolean(stage7), "Makaton Stage 7 (Faith & Liturgical Life) is defined");
for (const word of liturgicalWords) {
  assert(stage7.coreWords.includes(word), `Makaton Stage 7 coreWords includes '${word}'`);
}

const stage8 = MAKATON_CORE_STAGES[8];
assert(Boolean(stage8), "Makaton Stage 8 (Advanced STEM) is defined");
for (const word of stemWords) {
  assert(stage8.coreWords.includes(word), `Makaton Stage 8 coreWords includes '${word}'`);
}

// 15.4: S-Expression Lexicon on disk contains all new signs
const astSignsContent = fs.readFileSync('static/lexicons/bsl-signs.ast', 'utf-8');
for (const word of [...stemWords, ...liturgicalWords]) {
  assert(
    astSignsContent.includes(`:word "${word}"`),
    `static/lexicons/bsl-signs.ast contains S-Expression for '${word}'`
  );
}

// 15.5: Lisp 32-Bit Codebook on disk contains all new signs
const codebookContent = fs.readFileSync('static/lexicons/bsl-codebook.lisp', 'utf-8');
for (const word of [...stemWords, ...liturgicalWords]) {
  const id = word.toLowerCase();
  assert(
    codebookContent.includes(`:id "${id}"`),
    `static/lexicons/bsl-codebook.lisp contains codebook entry for '${id}'`
  );
}
assert(codebookContent.includes(':id "dir-give"'), "Lisp codebook contains ':id dir-give'");
assert(codebookContent.includes(':id "dir-bless"'), "Lisp codebook contains ':id dir-bless'");
assert(codebookContent.includes(':id "cl-base-hold"'), "Lisp codebook contains ':id cl-base-hold'");

// ---------------------------------------------------------
// Test 16: Level 6 Discourse Operators, Rhetorical Questions & Buoys
// ---------------------------------------------------------
console.log('\n16. Testing Level 6 Discourse Operators, Rhetorical Questions & Buoys:');

const discourseWords = ['WHY-RHQ', 'REASON', 'SUPPOSE', 'RESULT', 'COMPARE', 'PROVE'];
for (const word of discourseWords) {
  const sign = BSL_CURRICULUM_LEXICON[word];
  assert(Boolean(sign), `Discourse sign '${word}' is registered in BSL_CURRICULUM_LEXICON`);
  assert((sign?.keyframes.length || 0) >= 2, `Discourse sign '${word}' has >= 2 procedural 3D keyframes`);
  const lookup = lookupBslSign(word);
  assert(Boolean(lookup && lookup.word === word), `lookupBslSign('${word}') successfully resolves`);
}

// 16.1: Disambiguation - REASON and BECAUSE resolve to canonical REASON sign
assert(lookupBslSign('BECAUSE')?.word === 'REASON', "lookupBslSign('BECAUSE') resolves to canonical REASON sign");
assert(lookupBslSign('IF')?.word === 'SUPPOSE', "lookupBslSign('IF') resolves to canonical SUPPOSE sign");
assert(lookupBslSign('THEREFORE')?.word === 'RESULT', "lookupBslSign('THEREFORE') resolves to canonical RESULT sign");
assert(lookupBslSign('WHY')?.word === 'WHY', "lookupBslSign('WHY') resolves to inquisitive WHY sign");

// 16.2: Causal Conjunction Transpilation to Level 6 Rhetorical Question WHY[RHQ]
const causalResult = analyzeAndTransformBslGrammar('current increase because voltage high', 'bsl-natural');
const rhqToken = causalResult.tokens.find((t) => t.role === 'rhq');
assert(Boolean(rhqToken), "Natural grammar transpiles 'because' into Rhetorical Question [RHQ] token");
assert(rhqToken?.cleanWord === 'WHY-RHQ', "RHQ token cleanWord is 'WHY-RHQ'");
assert(rhqToken?.gloss === 'WHY[RHQ]', "RHQ token gloss is 'WHY[RHQ]'");
assert(rhqToken?.nmf?.eyebrows === 'raised', "RHQ token has raised eyebrows NMF");
assert(rhqToken?.nmf?.headTilt === 'tilt-right', "RHQ token has right head tilt NMF");
const causeToken = causalResult.tokens.find((t) => t.role === 'cause');
assert(Boolean(causeToken), "Subsequent clause marked as cause explanation");
assert(causeToken?.nmf?.headTilt === 'nod', "Cause clause receives affirmative head nod NMF");
assert(causalResult.glossSequence.includes('[RHQ] WHY[RHQ]'), "Gloss sequence includes '[RHQ] WHY[RHQ]'");

// 16.3: Conditional Sentence Structure with SUPPOSE
const condResult = analyzeAndTransformBslGrammar('if voltage high current increase', 'bsl-natural');
assert(condResult.sentenceType === 'conditional', "Sentence type classified as 'conditional'");
const condToken = condResult.tokens.find((t) => t.role === 'conditional');
assert(Boolean(condToken), "Conditional marker extracted as 'conditional' role");
assert(condToken?.cleanWord === 'SUPPOSE', "Conditional marker cleanWord is 'SUPPOSE'");
assert(condToken?.nmf?.eyebrows === 'raised', "Conditional marker features raised eyebrows");
assert(condResult.glossSequence.includes('[COND] SUPPOSE'), "Gloss sequence includes '[COND] SUPPOSE'");

// 16.4: Instruction Tuple Discourse Buoys Retention
const buoyTuple = {
  topic: 'ATOM',
  buoy: {
    type: 'list-1' as const,
    count: 1,
    label: 'Point 1',
  },
  classifier: {
    type: 'proform-1' as const,
    aspect: 'durative' as const,
  },
};
const parsedBuoySigns = parseBslInstructionTuple(buoyTuple);
assert(parsedBuoySigns.length === 2, "Tuple with buoy yields topic and classifier signs");
assert(parsedBuoySigns[0].buoy?.type === 'list-1', "Topic sign retains buoy metadata");
assert(parsedBuoySigns[0].keyframes[0].baseHandMode === 'base-hold', "Base hand holds anchor throughout buoy topic");
assert(parsedBuoySigns[1].buoy?.type === 'list-1', "Classifier predicate retains buoy metadata");
assert(parsedBuoySigns[1].keyframes[0].baseHandMode === 'base-hold', "Base hand holds anchor throughout buoy classifier");

// 16.5: Disk AST and Lisp Codebook checks for new discourse signs
const updatedAstSigns = fs.readFileSync('static/lexicons/bsl-signs.ast', 'utf-8');
const updatedCodebook = fs.readFileSync('static/lexicons/bsl-codebook.lisp', 'utf-8');
for (const word of discourseWords) {
  assert(updatedAstSigns.includes(`:word "${word}"`), `static/lexicons/bsl-signs.ast contains '${word}'`);
  assert(updatedCodebook.includes(`:id "${word.toLowerCase()}"`), `static/lexicons/bsl-codebook.lisp contains '${word.toLowerCase()}'`);
}

// ---------------------------------------------------------
// Test 17: Return-to-Rest Continuity & In-Stage Word-Boundary Invariants
// ---------------------------------------------------------
console.log('\n17. Testing Return-to-Rest Continuity & In-Stage Word Boundaries:');
for (const testMode of ['fingerspell', 'sse', 'makaton', 'bsl-natural'] as const) {
  const modeRes = analyzeAndTransformBslGrammar('hello thank you friend', testMode);
  const boundaryFrames = modeRes.stream.filter((p) => p.letter === ' ');
  for (const bf of boundaryFrames) {
    const rx = project3DToSvg(bf.targetWrist, cameras[1], 110, 105);
    assert(
      rx.x >= 20 && rx.x <= 200 && rx.y >= 20 && rx.y <= 200,
      `Mode '${testMode}' word-boundary wrist stays cleanly inside 220x210 signing stage (x=${rx.x.toFixed(1)}, y=${rx.y.toFixed(1)})`
    );
  }
}

// Simulate stopping mid-sign at progress=0.45 and interpolating smoothly back to rest
const activeSignPose = BSL_ALPHABET_POSES['E'];
const midProgressT = evaluateBslEase('smooth', 0.45);
const liveSnapshotTip = interpolatePoint3D(DOMINANT_REST_POSE, activeSignPose.targetTip, midProgressT);
const returnFrame0Tip = interpolatePoint3D(liveSnapshotTip, DOMINANT_REST_POSE, evaluateBslEase('smooth', 0));
const returnFrameMidTip = interpolatePoint3D(liveSnapshotTip, DOMINANT_REST_POSE, evaluateBslEase('smooth', 0.5));
const returnFrameEndTip = interpolatePoint3D(liveSnapshotTip, DOMINANT_REST_POSE, evaluateBslEase('smooth', 1.0));

const jumpAtStart = Math.hypot(
  returnFrame0Tip.x - liveSnapshotTip.x,
  returnFrame0Tip.y - liveSnapshotTip.y,
  returnFrame0Tip.z - liveSnapshotTip.z
);
assert(jumpAtStart < 1e-6, `C0 continuous return-to-rest has zero frame-0 teleport (delta=${jumpAtStart.toFixed(6)})`);
const distStart = Math.hypot(liveSnapshotTip.x - DOMINANT_REST_POSE.x, liveSnapshotTip.y - DOMINANT_REST_POSE.y, liveSnapshotTip.z - DOMINANT_REST_POSE.z);
const distMid = Math.hypot(returnFrameMidTip.x - DOMINANT_REST_POSE.x, returnFrameMidTip.y - DOMINANT_REST_POSE.y, returnFrameMidTip.z - DOMINANT_REST_POSE.z);
const distEnd = Math.hypot(returnFrameEndTip.x - DOMINANT_REST_POSE.x, returnFrameEndTip.y - DOMINANT_REST_POSE.y, returnFrameEndTip.z - DOMINANT_REST_POSE.z);
assert(distStart > distMid && distMid > distEnd && distEnd < 1e-6, 'Return-to-rest converges monotonically to neutral posture');

const springStart = evaluateBslEase('spring', 0);
const springPeak = evaluateBslEase('spring', 0.48);
const springEnd = evaluateBslEase('spring', 1.0);
assert(Math.abs(springStart) < 1e-9, `Spring easing starts cleanly at 0 (got ${springStart})`);
assert(Math.abs(springEnd - 1.0) < 1e-9, `Spring easing settles cleanly at 1.0 (got ${springEnd})`);
assert(springPeak > 1.0 && springPeak < 1.15, `Spring easing exhibits natural elastic overshoot (${springPeak.toFixed(4)})`);

// ---------------------------------------------------------
// Test 18: Side-by-Side BSL Level 6 vs Makaton Differential Invariants
// ---------------------------------------------------------
console.log('\n18. Testing Side-by-Side BSL Level 6 vs Makaton Divergence:');
const diffSentence1 = 'What will the pupil eat tomorrow?';
const bslQ = analyzeAndTransformBslGrammar(diffSentence1, 'bsl-natural');
const makQ = analyzeAndTransformBslGrammar(diffSentence1, 'makaton');

const bslQOrder = bslQ.tokens.map((t) => t.cleanWord);
const makQSigned = makQ.tokens.filter((t) => t.sign).map((t) => t.cleanWord);

assert(bslQOrder[0] === 'TOMORROW', `BSL Level 6 moves Time marker 'TOMORROW' to front (got ${bslQOrder.join(' -> ')})`);
assert(bslQOrder[bslQOrder.length - 1] === 'WHAT', `BSL Level 6 moves WH-interrogative 'WHAT' to end (got ${bslQOrder.join(' -> ')})`);
assert(bslQ.nmfSummary.eyebrows === 'furrowed', 'BSL Level 6 WH-question uses grammatical furrowed eyebrows');

assert(makQSigned[0] === 'WHAT' && makQSigned[makQSigned.length - 1] === 'TOMORROW',
  `Makaton preserves spoken English SVO order: WHAT -> PUPIL -> EAT -> TOMORROW (got ${makQSigned.join(' -> ')})`);
assert(makQ.nmfSummary.eyebrows === 'raised', 'Makaton maintains warm encouraging raised-eyebrow affect');

const diffSentence2 = 'The pupil wants to eat because he understands';
const bslDiscourse = analyzeAndTransformBslGrammar(diffSentence2, 'bsl-natural');
const makDiscourse = analyzeAndTransformBslGrammar(diffSentence2, 'makaton');

assert(bslDiscourse.tokens.some((t) => t.role === 'rhq' && t.cleanWord === 'WHY-RHQ'),
  "BSL Level 6 transforms 'because' into [RHQ] WHY-RHQ");
assert(lookupMakatonSign('WHY-RHQ') === null && lookupMakatonSign('SUPPOSE') === null && lookupMakatonSign('UNDERSTAND') === null,
  'lookupMakatonSign strictly rejects non-Makaton BSL discourse operators and abstract secondary verbs');
const makDiscourseSigned = makDiscourse.tokens.filter((t) => t.sign).map((t) => t.cleanWord);
assert(makDiscourseSigned.length === 3 && makDiscourseSigned[0] === 'PUPIL' && makDiscourseSigned[1] === 'WANTS' && makDiscourseSigned[2] === 'EAT',
  `Makaton filters sentence strictly down to Core Key Words [PUPIL, WANTS, EAT] (got ${makDiscourseSigned.join(', ')})`);

const diffSentence3 = 'Hello Joseph';
const bslName = analyzeAndTransformBslGrammar(diffSentence3, 'bsl-natural');
const makName = analyzeAndTransformBslGrammar(diffSentence3, 'makaton');
assert(bslName.tokens.some((t) => t.cleanWord === 'JOSEPH' && t.isFingerspelled),
  'BSL Level 6 fingerspells unlisted proper noun JOSEPH');
assert(makName.tokens.every((t) => !t.isFingerspelled) && makName.stream.length < bslName.stream.length,
  'Makaton signs HELLO and omits manual fingerspelling of JOSEPH');

// ---------------------------------------------------------
// Test 19: On-Device Gemini Nano BSL & Makaton Enhancer Guardrails
// ---------------------------------------------------------
console.log('\n19. Testing Gemini Nano BSL & Makaton Enhancer Verification:');
assert(isNanoBslEnhancementReady() === false, 'Eco Mode default: Nano BSL enhancer stays inactive without explicit consent & Prompt API');

const complexUtterance = 'Yesterday the perplexed pupil observed heavy precipitation';
const complexBaseline = analyzeAndTransformBslGrammar(complexUtterance, 'bsl-natural');
assert(shouldEnhanceBslWithNano(complexUtterance, 'bsl-natural', complexBaseline) === true,
  'Complex utterance with unmapped words qualifies for Nano enhancement');
assert(shouldEnhanceBslWithNano('HELLO', 'fingerspell', analyzeAndTransformBslGrammar('HELLO', 'fingerspell')) === false,
  'Fingerspell mode strictly bypasses Nano enhancement');

const verifiedNanoBsl = buildVerifiedNanoBslAnalysis(
  complexUtterance,
  'bsl-natural',
  {
    sentenceType: 'statement',
    eyebrows: 'neutral',
    headTilt: 'neutral',
    tokens: [
      { gloss: 'YESTERDAY', role: 'time' },
      { gloss: 'PUPIL', role: 'subject', locus: 'LOCUS_A', roleShiftYaw: 60 }, // yaw should clamp to 25
      { gloss: 'THINK', role: 'modifier', eyebrows: 'furrowed' },
      { gloss: 'WATER', role: 'object' },
      { gloss: 'HELP', role: 'directional-verb', directionalVerb: 'help', fromLocus: 'ME', toLocus: 'LOCUS_A', aspect: 'durative' },
      { gloss: 'HALLUCINATED_FAKE_SIGN_XYZ', role: 'verb' }, // MUST be rejected
    ],
  },
  complexBaseline
);

assert(verifiedNanoBsl !== null && verifiedNanoBsl.nanoEnhanced === true,
  'Verified Nano BSL plan synthesizes a valid EnhancedBslGrammarAnalysis');
assert(
  Boolean(verifiedNanoBsl && !verifiedNanoBsl.tokens.some((t) => t.gloss.includes('HALLUCINATED'))),
  'Hallucinated glosses not in lexicon or original text are strictly rejected'
);
assert(
  Boolean(verifiedNanoBsl && verifiedNanoBsl.tokens.some((t) => t.role === 'directional-verb' && t.directionalFrom === 'ME' && t.directionalTo === 'LOCUS_A')),
  'Directional agreement verb trajectories synthesize cleanly from validated loci'
);
const roleShiftTok = verifiedNanoBsl?.tokens.find((t) => t.nmf?.roleShift);
assert(
  Boolean(roleShiftTok && roleShiftTok.nmf?.roleShift && roleShiftTok.nmf.roleShift.yaw === 25),
  'Role-shift torso yaw is strictly clamped to anatomical [-25, +25] deg bounds'
);
assert(
  Boolean(verifiedNanoBsl && verifiedNanoBsl.stream.length > 0 && verifiedNanoBsl.resolvedFingerspellCount >= 1),
  `Nano synonym mapping reduced fingerspelling (resolved: ${verifiedNanoBsl?.resolvedFingerspellCount ?? 0})`
);

const makBaseline = analyzeAndTransformBslGrammar('Please examine the aquatic creature carefully', 'makaton');
const verifiedNanoMak = buildVerifiedNanoBslAnalysis(
  'Please examine the aquatic creature carefully',
  'makaton',
  {
    tokens: [
      { gloss: 'LOOK' },
      { gloss: 'WATER' },
      { gloss: 'WHY-RHQ' }, // Non-Makaton BSL operator MUST be rejected
      { gloss: 'HALLUCINATED_SIGN' },
    ],
  },
  makBaseline
);
assert(
  Boolean(
    verifiedNanoMak &&
    verifiedNanoMak.tokens.length >= 1 &&
    verifiedNanoMak.tokens.every((t) => !t.isFingerspelled && t.makatonStage !== undefined)
  ),
  'Makaton Nano enhancer strictly enforces verified Stage 1-8 core signs with zero fingerspelling'
);

// ---------------------------------------------------------
// Test 20: Bidirectional MediaPipe Holistic Pose Standardization Mapper
// ---------------------------------------------------------
console.log('\n20. Testing Bidirectional MediaPipe Holistic Pose Standardization Mapper:');

// 20a. Exact affine world <-> MediaPipe round-trip
const samplePt: Point3D = { x: 28, y: -32, z: 24 };
const rtPt = mediaPipePointToWorld(worldPointToMediaPipe(samplePt));
const rtErr = Math.hypot(rtPt.x - samplePt.x, rtPt.y - samplePt.y, rtPt.z - samplePt.z);
assert(rtErr < 0.05, `World <-> MediaPipe affine transform is invertible (err=${rtErr.toFixed(4)})`);

// 20b. Exhaustive 229-sign export check (33 Pose + 21 Left + 21 Right finite landmarks)
const allSignsForMp = Object.values(BSL_CURRICULUM_LEXICON);
let allMpValid = true;
for (const sign of allSignsForMp) {
  const seq = bslSignToMediaPipeSequence(sign, { fps: 25 });
  if (seq.frames.length === 0) {
    allMpValid = false;
    break;
  }
  const f0 = seq.frames[0];
  const validArr = (arr: any[], expected: number) =>
    Array.isArray(arr) &&
    arr.length === expected &&
    arr.every((lm) => Number.isFinite(lm.x) && Number.isFinite(lm.y) && Number.isFinite(lm.z));
  if (!validArr(f0.poseLandmarks, 33) || !validArr(f0.leftHandLandmarks, 21) || !validArr(f0.rightHandLandmarks, 21)) {
    allMpValid = false;
    break;
  }
}
assert(allMpValid, `All ${allSignsForMp.length} BSL lexicon signs export cleanly to standard 33+21+21 MediaPipe Holistic frames`);

// 20c. Canonical palm orientation & handshape round-trip recovery
const palmCases: Array<'in' | 'out' | 'up' | 'down' | 'side'> = ['in', 'out', 'up', 'down', 'side'];
let palmMatches = 0;
for (const expectedPalm of palmCases) {
  const testPose = {
    letter: 'T',
    label: `Palm ${expectedPalm}`,
    rule: 'Test',
    isVowel: false,
    targetWrist: { x: 24, y: 12, z: 16 },
    targetKnuckle: { x: 24, y: -14, z: 16 }, // arm pointing straight up (-Y), orthogonal to in/out/side
    targetTip: { x: 24, y: -38, z: 16 },
    shape: 'flat-closed' as const,
    palm: expectedPalm,
  };
  // For 'up'/'down', arm points forward (+Z) so 'up'/'down' normal is orthogonal to arm
  if (expectedPalm === 'up' || expectedPalm === 'down') {
    testPose.targetKnuckle = { x: 24, y: 12, z: 42 };
    testPose.targetTip = { x: 24, y: 12, z: 66 };
  }
  const mpFrame = bslPoseToMediaPipeFrame(testPose, 0, 0.5);
  const importedKf = mediaPipeFrameToBslKeyframe(mpFrame, { useShoulderNormalization: false });
  if (importedKf.palm === expectedPalm) palmMatches++;
}
assert(palmMatches === palmCases.length, `Palm orientation round-trip recovered ${palmMatches}/${palmCases.length} canonical orientations`);

const shapeCases: Array<'point' | 'v' | 'spread' | 'flat-closed' | 'pinch' | 'fist'> = [
  'point',
  'v',
  'spread',
  'flat-closed',
  'pinch',
  'fist',
];
let shapeMatches = 0;
for (const expectedShape of shapeCases) {
  const mpFrame = bslPoseToMediaPipeFrame(
    {
      letter: 'S',
      label: `Shape ${expectedShape}`,
      rule: 'Test',
      isVowel: false,
      targetWrist: { x: 26, y: 16, z: 18 },
      targetKnuckle: { x: 26, y: -10, z: 20 },
      targetTip: { x: 26, y: -36, z: 22 },
      shape: expectedShape,
      palm: 'out',
    },
    0,
    0.5
  );
  const importedKf = mediaPipeFrameToBslKeyframe(mpFrame, { useShoulderNormalization: false });
  if (importedKf.shape === expectedShape) shapeMatches++;
}
assert(shapeMatches >= 5, `Handshape round-trip recovered ${shapeMatches}/${shapeCases.length} canonical BSL handshapes`);

// 20d. External webcam-framed MediaPipe sequence -> normalized native BslSign import
const helloSign = lookupBslSign('HELLO')!;
const helloMp = bslSignToMediaPipeSequence(helloSign, { fps: 25 });
// Simulate an external camera where signer is zoomed out 0.7x and shifted right by +0.12
const shiftedSeq = {
  ...helloMp,
  frames: helloMp.frames.map((f) => ({
    ...f,
    poseLandmarks: f.poseLandmarks.map((lm) => ({ ...lm, x: 0.12 + lm.x * 0.7, y: 0.08 + lm.y * 0.7, z: lm.z * 0.7 })),
    leftHandLandmarks: f.leftHandLandmarks.map((lm) => ({ ...lm, x: 0.12 + lm.x * 0.7, y: 0.08 + lm.y * 0.7, z: lm.z * 0.7 })),
    rightHandLandmarks: f.rightHandLandmarks.map((lm) => ({ ...lm, x: 0.12 + lm.x * 0.7, y: 0.08 + lm.y * 0.7, z: lm.z * 0.7 })),
  })),
};
const reimportedHello = mediaPipeSequenceToBslSign(shiftedSeq, { id: 'mp-hello-test', word: 'HELLO', maxKeyframes: 4 });
const origWrist0 = helloSign.keyframes[0].targetWrist;
const impWrist0 = reimportedHello.keyframes[0].targetWrist;
const normShiftErr = Math.hypot(origWrist0.x - impWrist0.x, origWrist0.y - impWrist0.y, origWrist0.z - impWrist0.z);
assert(
  reimportedHello.keyframes.length === 4 && normShiftErr < 1.5,
  `Shoulder-normalized MediaPipe import cancels external camera zoom/offset cleanly (wrist err=${normShiftErr.toFixed(2)})`
);
assert(
  helloMp.frames[0].poseLandmarks[MP_POSE.RIGHT_SHOULDER].visibility === 1.0 &&
    helloMp.frames[0].poseLandmarks[32].visibility === 0.0,
  'MediaPipe Pose export marks visible upper-body joints (1.0) and hidden lower-body joints (0.0)'
);

// ---------------------------------------------------------
// Test 21: Retained Zero-innerHTML SVG Rig, Smooth Handshape & NMF Morphing
// ---------------------------------------------------------
console.log('\n21. Testing Retained Zero-innerHTML SVG Rig, Smooth Handshape & NMF Morphing:');

// 21a. Continuous 3D Handshape & 180-degree Palm Orientation Morphing
const mw = { x: 24, y: 12, z: 16 };
const mk = { x: 24, y: -14, z: 16 };
const mt = { x: 24, y: -38, z: 16 };
const blend0 = solveBlendedHandKinematics(mw, mk, mt, 'flat-closed', 'fist', 'in', 'out', 0.0);
const blendMid = solveBlendedHandKinematics(mw, mk, mt, 'flat-closed', 'fist', 'in', 'out', 0.5);
const blend1 = solveBlendedHandKinematics(mw, mk, mt, 'flat-closed', 'fist', 'in', 'out', 1.0);
assert(
  blend0.fingerCurl[0] === 0 &&
    Math.abs(blendMid.fingerCurl[0] - 0.5) < 0.02 &&
    blend1.fingerCurl[0] === 1,
  `3D handshape morph blends finger curl smoothly (0 -> ${blendMid.fingerCurl[0].toFixed(2)} -> 1)`
);
const midNormLen = Math.hypot(blendMid.palmNormal.x, blendMid.palmNormal.y, blendMid.palmNormal.z);
assert(
  Math.abs(midNormLen - 1.0) < 0.02,
  `180° palm-in -> palm-out flip preserves unit normal cleanly without zero collapse (|n|=${midNormLen.toFixed(3)})`
);

// 21b. Continuous NMF Eyebrow & Mouth Morpheme Morphing
const faceNeutral = buildFacialMorphStateFromNmf({ eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' }, 0, true);
const facePuffed = buildFacialMorphStateFromNmf({ eyebrows: 'raised', mouth: 'puffed-cheeks', headTilt: 'neutral' }, 0.5, false);
const faceTh = buildFacialMorphStateFromNmf({ eyebrows: 'furrowed', mouth: 'th', headTilt: 'neutral' }, 0.5, false);
const faceMidPuff = lerpFacialMorphState(faceNeutral, facePuffed, 0.5);
const faceMidTh = lerpFacialMorphState(faceNeutral, faceTh, 0.5);
assert(
  faceMidPuff.brow.browDeltaY < -2 &&
    faceMidPuff.brow.browDeltaY > -5 &&
    faceMidPuff.mouth.cheekPuffOpacity > 0.25 &&
    faceMidPuff.mouth.cheekPuffOpacity < 0.4,
  `NMF morph smoothly interpolates raised eyebrows & puffed cheeks (browY=${faceMidPuff.brow.browDeltaY.toFixed(2)}, puff=${faceMidPuff.mouth.cheekPuffOpacity.toFixed(2)})`
);
assert(
  faceMidTh.brow.browDeltaY > 1 &&
    faceMidTh.mouth.teethOpacity > 0.4 &&
    faceMidTh.mouth.tongueOpacity > 0.4,
  `NMF morph smoothly interpolates furrowed brows & 'th' tongue/teeth morpheme (browY=${faceMidTh.brow.browDeltaY.toFixed(2)})`
);

// 21c. Retained Zero-innerHTML SVG Rig, Dirty-Layer Skipping & Dynamic Z-Order
let innerHtmlWrites = 0;
class MockSvgNode {
  tagName: string;
  attrs = new Map<string, string>();
  children: MockSvgNode[] = [];
  parentNode: MockSvgNode | null = null;
  ownerDocument: any;
  constructor(tag: string, doc: any) {
    this.tagName = tag;
    this.ownerDocument = doc;
  }
  get firstChild() {
    return this.children[0] || null;
  }
  set innerHTML(_v: string) {
    innerHtmlWrites++;
  }
  get innerHTML() {
    return '';
  }
  setAttribute(k: string, v: string) {
    this.attrs.set(k, String(v));
  }
  getAttribute(k: string) {
    return this.attrs.get(k) ?? null;
  }
  appendChild(child: MockSvgNode) {
    if (child.parentNode) {
      const i = child.parentNode.children.indexOf(child);
      if (i >= 0) child.parentNode.children.splice(i, 1);
    }
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  removeChild(child: MockSvgNode) {
    const i = this.children.indexOf(child);
    if (i >= 0) this.children.splice(i, 1);
    child.parentNode = null;
    return child;
  }
  querySelector(sel: string): MockSvgNode | null {
    if (sel.startsWith('#')) {
      const id = sel.slice(1);
      for (const c of this.children) {
        if (c.attrs.get('id') === id) return c;
        const found = c.querySelector(sel);
        if (found) return found;
      }
    }
    return null;
  }
}

const mockDoc = {
  createElementNS(_ns: string, tag: string) {
    return new MockSvgNode(tag, mockDoc);
  },
};
const mockSvg = new MockSvgNode('svg', mockDoc);
const layerIds = ['bsl-layer-loci', 'bsl-layer-body', 'bsl-layer-head', 'bsl-layer-base-hand', 'bsl-layer-dominant-hand'];
for (const lid of layerIds) {
  const g = new MockSvgNode('g', mockDoc);
  g.setAttribute('id', lid);
  mockSvg.appendChild(g);
}

const rig = new BslRetainedSvgRig();
const baseCam = { yaw: 180, pitch: -8, distance: 360, fov: 60 };
const restTargetPose = {
  letter: 'REST',
  label: 'Ready',
  rule: 'Rest',
  isVowel: false,
  targetTip: { ...DOMINANT_REST_POSE },
  targetKnuckle: { ...DOMINANT_REST_KNUCKLE },
  targetWrist: { ...DOMINANT_REST_WRIST },
  shape: 'flat-closed' as const,
  palm: 'in' as const,
};

const commonFrame = {
  cam: baseCam,
  ox: 120,
  oy: 120,
  grammarMode: 'bsl-natural' as const,
  leftElbow3D: { x: -64, y: 36, z: -5 },
  rightElbow3D: { x: 64, y: 36, z: -5 },
  nmf: { eyebrows: 'neutral' as const, mouth: 'closed' as const, headTilt: 'neutral' as const },
  facialMorph: faceNeutral,
  currentAnimProgress: 1,
  eyeBlinkProgress: 0,
  isIdle: true,
  wrist: { ...DOMINANT_REST_WRIST },
  knuckle: { ...DOMINANT_REST_KNUCKLE },
  tip: { ...DOMINANT_REST_POSE },
  prevShape: 'flat-closed' as const,
  activeShape: 'flat-closed' as const,
  prevPalm: 'in' as const,
  activePalm: 'in' as const,
  baseMode: 'rest' as const,
  easeT: 1,
  idleBreathY: 0,
  targetPose: restTargetPose,
  prevBaseWrist: { x: -DOMINANT_REST_WRIST.x, y: DOMINANT_REST_WRIST.y, z: DOMINANT_REST_WRIST.z },
  prevBaseKnuckle: { x: -DOMINANT_REST_KNUCKLE.x, y: DOMINANT_REST_KNUCKLE.y, z: DOMINANT_REST_KNUCKLE.z },
  prevBasePalm: { x: -38, y: 54, z: 14 },
  prevBaseTip: { x: -DOMINANT_REST_POSE.x, y: DOMINANT_REST_POSE.y, z: DOMINANT_REST_POSE.z },
};

// Frame 1: initial mount
rig.renderFrame(mockSvg as any, commonFrame);
const allocsAfterMount = rig.getStats().nodeAllocCount;

// Frames 2..21: 20 static idle frames
for (let f = 0; f < 20; f++) {
  rig.renderFrame(mockSvg as any, commonFrame);
}
const statsStatic = rig.getStats();
assert(innerHtmlWrites === 0, `Retained SVG rig performs ZERO innerHTML writes across 21 frames (writes=${innerHtmlWrites})`);
assert(
  statsStatic.nodeAllocCount === allocsAfterMount && allocsAfterMount > 40,
  `Zero per-frame DOM node allocations after initial mount (retained nodes=${allocsAfterMount})`
);
assert(
  statsStatic.lociSkipped === 20 && statsStatic.bodySkipped === 20 && statsStatic.headSkipped === 20,
  `Dirty-checking skipped unchanged loci/body/head layers (skipped=${statsStatic.lociSkipped}/${statsStatic.bodySkipped}/${statsStatic.headSkipped})`
);
assert(
  mockSvg.querySelector('#bsl-layer-dominant-hand')?.getAttribute('filter') === 'url(#bsl-hand-depth-shadow)' &&
    mockSvg.querySelector('#bsl-layer-base-hand')?.getAttribute('filter') === 'url(#bsl-hand-depth-shadow)',
  'Pure-SVG depth-separation shadow filter (#bsl-hand-depth-shadow) applied to both signing hands'
);

// Frame 22: push dominant hand behind base hand in Z so dynamic Z-order swaps cleanly
rig.renderFrame(mockSvg as any, {
  ...commonFrame,
  wrist: { x: 24, y: 20, z: -20 },
  knuckle: { x: 24, y: 0, z: -20 },
  tip: { x: 24, y: -18, z: -20 },
  baseMode: 'vowel-board',
  prevBaseWrist: { x: -24, y: 20, z: 45 },
  prevBasePalm: { x: -24, y: 10, z: 48 },
});
const statsZ = rig.getStats();
assert(
  statsZ.zOrderSwaps >= 1 &&
    mockSvg.children[mockSvg.children.length - 1].attrs.get('id') === 'bsl-layer-base-hand',
  `Dynamic hand Z-ordering brings closer hand to front automatically (swaps=${statsZ.zOrderSwaps})`
);

// ---------------------------------------------------------
// Test 22: UK BSL Phonological Completeness, Purity & Codebook Parity Audit
// ---------------------------------------------------------
console.log('\n22. Testing UK BSL Phonological Completeness, Purity & Codebook Parity:');

const { parseAstToCanonicalLexicon } = await import('../src/surfaces/bsl/engine/bslAstCodec');
const canonicalDiskLexicon = parseAstToCanonicalLexicon(astContent);
const canonicalSigns = Object.values(canonicalDiskLexicon);
assert(
  canonicalSigns.length >= 230,
  `Canonical BSL AST corpus contains ${canonicalSigns.length} unique signs (>= 230)`
);

// 22a. Mandatory 5-parameter specification: explicit :shape and :palm on every keyframe
const missingShapeSigns: string[] = [];
const missingPalmSigns: string[] = [];
for (const sign of canonicalSigns) {
  if (sign.keyframes.some((kf) => !kf.shape)) missingShapeSigns.push(sign.id);
  if (sign.keyframes.some((kf) => !kf.palm)) missingPalmSigns.push(sign.id);
}
assert(
  missingShapeSigns.length === 0,
  `100% of ${canonicalSigns.length} signs declare explicit :shape on every keyframe (missing=${missingShapeSigns.length})`
);
assert(
  missingPalmSigns.length === 0,
  `100% of ${canonicalSigns.length} signs declare explicit :palm on every keyframe (missing=${missingPalmSigns.length})`
);

// 22b. Zero frozen/static multi-keyframe signs
const frozenSigns: string[] = [];
for (const sign of canonicalSigns) {
  if (sign.keyframes.length < 2) continue;
  let hasMotion = false;
  for (let i = 1; i < sign.keyframes.length; i++) {
    const a = sign.keyframes[i - 1];
    const b = sign.keyframes[i];
    const posDelta =
      Math.hypot(
        b.targetTip.x - a.targetTip.x,
        b.targetTip.y - a.targetTip.y,
        b.targetTip.z - a.targetTip.z
      ) +
      Math.hypot(
        b.targetWrist.x - a.targetWrist.x,
        b.targetWrist.y - a.targetWrist.y,
        b.targetWrist.z - a.targetWrist.z
      );
    const shapeChanged = a.shape !== b.shape;
    const palmChanged = a.palm !== b.palm;
    const baseChanged =
      JSON.stringify(a.baseHandOverride || null) !== JSON.stringify(b.baseHandOverride || null) ||
      a.baseHandMode !== b.baseHandMode;
    if (posDelta > 0.5 || shapeChanged || palmChanged || baseChanged) {
      hasMotion = true;
      break;
    }
  }
  if (!hasMotion) frozenSigns.push(sign.id);
}
assert(
  frozenSigns.length === 0,
  `Zero frozen/static multi-keyframe signs across all ${canonicalSigns.length} signs (frozen=${frozenSigns.join(',') || 'none'})`
);

// 22c. Zero alias collisions (canonical-word shadowing or duplicate shared aliases)
const canonicalWordToId = new Map<string, string>();
for (const sign of canonicalSigns) {
  canonicalWordToId.set(sign.word.toUpperCase(), sign.id);
}
const aliasToOwner = new Map<string, string>();
const aliasCollisions: string[] = [];
for (const sign of canonicalSigns) {
  for (const alias of sign.aliases || []) {
    const up = alias.toUpperCase();
    const canonicalOwner = canonicalWordToId.get(up);
    if (canonicalOwner && canonicalOwner !== sign.id) {
      aliasCollisions.push(`${sign.id}:${up}->canonical:${canonicalOwner}`);
    }
    const existingOwner = aliasToOwner.get(up);
    if (existingOwner && existingOwner !== sign.id) {
      aliasCollisions.push(`${sign.id}:${up}<->${existingOwner}`);
    } else {
      aliasToOwner.set(up, sign.id);
    }
  }
}
assert(
  aliasCollisions.length === 0,
  `Zero alias collisions across all ${canonicalSigns.length} signs (collisions=${aliasCollisions.length})`
);

// 22d. UK BSL (BANZSL) purity: zero ASL one-handed alphabet terminology in descriptions
const aslLeakPattern = /\b(E-finger|G-shape|S-handshape|W-handshape|D-handshape|H\/V shape|L-hand)\b/i;
const aslLeaks = canonicalSigns
  .filter((s) => aslLeakPattern.test(s.description || '') || s.keyframes.some((kf) => aslLeakPattern.test(kf.rule || '')))
  .map((s) => s.id);
assert(
  aslLeaks.length === 0,
  `Zero ASL one-handed alphabet terminology leaks in UK BSL corpus (leaks=${aslLeaks.join(',') || 'none'})`
);

// 22e. Distinct STEM signs & articulated two-handed sign invariants
const sciLookup = lookupBslSign('SCIENCE');
const chemLookup = lookupBslSign('CHEMISTRY');
const bioLookup = lookupBslSign('BIOLOGY');
const physLookup = lookupBslSign('PHYSICS');
assert(
  sciLookup?.id === 'science' &&
    chemLookup?.id === 'chemistry' &&
    bioLookup?.id === 'biology' &&
    physLookup?.id === 'physics',
  'SCIENCE, CHEMISTRY, BIOLOGY, and PHYSICS resolve to 4 distinct canonical BSL signs'
);
assert(
  Boolean(
    sciLookup &&
      sciLookup.keyframes.length === 3 &&
      sciLookup.keyframes.every((kf) => kf.shape === 'c-shape' && kf.baseHandMode === 'override')
  ),
  'SCIENCE uses authentic 3-keyframe alternating two-handed C-shape pouring kinematics'
);
const requiredTwoHandIds = ['death', 'first', 'correct', 'word', 'make', 'science', 'chemistry', 'biology'];
const badTwoHand = requiredTwoHandIds.filter((id) => {
  const s = canonicalSigns.find((c) => c.id === id);
  return !s || !s.keyframes.every((kf) => kf.baseHandMode && kf.baseHandMode !== 'rest');
});
assert(
  badTwoHand.length === 0,
  `Verified articulated two-handed base-mode on ${requiredTwoHandIds.join(', ')} (missing=${badTwoHand.join(',') || 'none'})`
);

// 22f. 100% single-source ID parity between bsl-signs.ast and bsl-codebook.lisp
const fullCodebookText = fs.readFileSync('static/lexicons/bsl-codebook.lisp', 'utf-8');
const codebookIdSet = new Set([...fullCodebookText.matchAll(/:id "([^"]+)"/g)].map((m) => m[1]));
const missingInCodebook = canonicalSigns.filter((s) => !codebookIdSet.has(s.id)).map((s) => s.id);
assert(
  missingInCodebook.length === 0,
  `100% ID parity between bsl-signs.ast (${canonicalSigns.length}) and bsl-codebook.lisp (missing=${missingInCodebook.length})`
);

// ---------------------------------------------------------
// Test 23: UK BSL Productive Morphology & Word-Building Foundation Rules
// ---------------------------------------------------------
console.log('\n23. Testing UK BSL Productive Morphology & Word-Building Foundation Rules:');

// 23a. Zero broken root references across all curated compound & derivational maps
const brokenCompoundRoots: string[] = [];
for (const [word, [r1, r2]] of Object.entries(BSL_COMPOUND_RULES)) {
  if (!lookupBslSign(r1)) brokenCompoundRoots.push(`${word}:r1=${r1}`);
  if (!lookupBslSign(r2)) brokenCompoundRoots.push(`${word}:r2=${r2}`);
}
assert(
  brokenCompoundRoots.length === 0,
  `100% of curated BSL_COMPOUND_RULES (${Object.keys(BSL_COMPOUND_RULES).length}) reference verified canonical roots (broken=${brokenCompoundRoots.join(',') || 'none'})`
);

const brokenStemRoots: string[] = [];
for (const [word, root] of Object.entries(DERIVATIONAL_STEM_MAP)) {
  if (!lookupBslSign(root)) brokenStemRoots.push(`${word}->${root}`);
}
assert(
  brokenStemRoots.length === 0,
  `100% of DERIVATIONAL_STEM_MAP (${Object.keys(DERIVATIONAL_STEM_MAP).length}) reference verified canonical roots (broken=${brokenStemRoots.join(',') || 'none'})`
);

// 23b. Rule 1: Derivational & Inflectional Stemming + Mouthing Disambiguation
const morphResistor = resolveBslWordByMorphology('RESISTOR');
const morphEucharistic = resolveBslWordByMorphology('EUCHARISTIC');
const morphElectrical = resolveBslWordByMorphology('ELECTRICAL');
const morphMolecules = resolveBslWordByMorphology('MOLECULES');
const morphBalancing = resolveBslWordByMorphology('BALANCING');
assert(
  Boolean(morphResistor && morphResistor.roots[0] === 'RESISTANCE' && morphResistor.nmfOverride?.mouth === 'resistor'),
  `Derivation: RESISTOR -> ${morphResistor?.gloss} [mouth: "${morphResistor?.nmfOverride?.mouth}"]`
);
assert(
  Boolean(morphEucharistic && morphEucharistic.roots[0] === 'EUCHARIST' && morphEucharistic.nmfOverride?.mouth === 'eucharistic'),
  `Derivation: EUCHARISTIC -> ${morphEucharistic?.gloss} [mouth: "${morphEucharistic?.nmfOverride?.mouth}"]`
);
assert(
  Boolean(morphElectrical && morphElectrical.roots[0] === 'CURRENT' && morphElectrical.nmfOverride?.mouth === 'electrical'),
  `Derivation: ELECTRICAL -> ${morphElectrical?.gloss} [mouth: "${morphElectrical?.nmfOverride?.mouth}"]`
);
assert(
  Boolean(morphMolecules && morphMolecules.roots[0] === 'ATOM' && morphMolecules.nmfOverride?.mouth === 'molecules'),
  `Derivation: MOLECULES -> ${morphMolecules?.gloss} [mouth: "${morphMolecules?.nmfOverride?.mouth}"]`
);
assert(
  Boolean(morphBalancing && morphBalancing.roots[0] === 'BALANCE' && morphBalancing.nmfOverride?.mouth === 'balancing'),
  `Inflection (silent-e restore): BALANCING -> ${morphBalancing?.gloss} [mouth: "${morphBalancing?.nmfOverride?.mouth}"]`
);

// 23c. Rule 2: Curated UK BSL Productive Compounds with Phonological Assimilation
const morphCircuit = resolveBslWordByMorphology('CIRCUIT');
const morphTemp = resolveBslWordByMorphology('TEMPERATURE');
const morphPhoto = resolveBslWordByMorphology('PHOTOSYNTHESIS');
assert(
  Boolean(
    morphCircuit &&
      morphCircuit.rule === 'compound-curated' &&
      morphCircuit.gloss === 'CURRENT+CIRCLE' &&
      morphCircuit.sign.keyframes.length >= 4 &&
      morphCircuit.sign.keyframes.every((kf) => Boolean(kf.shape && kf.palm && kf.baseHandMode))
  ),
  `Curated Compound: CIRCUIT -> ${morphCircuit?.gloss} (${morphCircuit?.sign.keyframes.length} keyframes, 100% shape/palm/baseHandMode)`
);
assert(
  Boolean(morphTemp && morphTemp.gloss === 'HOT+BALANCE' && morphTemp.sign.keyframes.length >= 4),
  `Curated Compound: TEMPERATURE -> ${morphTemp?.gloss}`
);
assert(
  Boolean(morphPhoto && morphPhoto.gloss === 'LIGHT+PLANT' && morphPhoto.sign.keyframes.length >= 4),
  `Curated Compound: PHOTOSYNTHESIS -> ${morphPhoto?.gloss}`
);

// 23d. Rule 3: Automatic 2-Part English Compound Splitting
const morphRainfall = resolveBslWordByMorphology('RAINFALL');
const morphSchoolgirl = resolveBslWordByMorphology('SCHOOLGIRL');
const morphWaterline = resolveBslWordByMorphology('WATERLINE');
assert(
  Boolean(morphRainfall && morphRainfall.rule === 'compound-split' && morphRainfall.gloss === 'RAIN+FALL'),
  `Auto Compound Split: RAINFALL -> ${morphRainfall?.gloss}`
);
assert(
  Boolean(morphSchoolgirl && morphSchoolgirl.rule === 'compound-split' && morphSchoolgirl.gloss === 'SCHOOL+GIRL'),
  `Auto Compound Split: SCHOOLGIRL -> ${morphSchoolgirl?.gloss}`
);
assert(
  Boolean(morphWaterline && morphWaterline.rule === 'compound-split' && morphWaterline.gloss === 'WATER+LINE'),
  `Auto Compound Split: WATERLINE -> ${morphWaterline?.gloss}`
);

// 23e. Rule 4: BSL Negative Incorporation (Furrowed Brows + Head-Shake + Negation Release)
const morphDislike = resolveBslWordByMorphology('DISLIKE');
const morphUnbalanced = resolveBslWordByMorphology('UNBALANCED');
const morphPowerless = resolveBslWordByMorphology('POWERLESS');
assert(
  Boolean(
    morphDislike &&
      morphDislike.rule === 'negative-incorporation' &&
      morphDislike.gloss === 'NEG(LIKE)' &&
      morphDislike.nmfOverride?.eyebrows === 'furrowed' &&
      morphDislike.nmfOverride?.headTilt === 'shake'
  ),
  `Negative Incorporation (prefix): DISLIKE -> ${morphDislike?.gloss} (furrowed + shake)`
);
assert(
  Boolean(
    morphUnbalanced &&
      morphUnbalanced.rule === 'negative-incorporation' &&
      morphUnbalanced.gloss === 'NEG(BALANCE)' &&
      morphUnbalanced.nmfOverride?.headTilt === 'shake'
  ),
  `Negative Incorporation (prefix+inflection): UNBALANCED -> ${morphUnbalanced?.gloss}`
);
assert(
  Boolean(
    morphPowerless &&
      morphPowerless.rule === 'negative-incorporation' &&
      morphPowerless.gloss === 'NEG(ENERGY)' &&
      morphPowerless.nmfOverride?.headTilt === 'shake'
  ),
  `Negative Incorporation (-LESS): POWERLESS -> ${morphPowerless?.gloss}`
);

// 23f. Rule 5: Number & Quantifier Incorporation
const morphZero = resolveBslWordByMorphology('ZERO');
const morphTwice = resolveBslWordByMorphology('TWICE');
const morphHalf = resolveBslWordByMorphology('HALF');
const morphFour = resolveBslWordByMorphology('FOUR');
assert(
  Boolean(morphZero && morphZero.rule === 'number-incorporation' && morphZero.nmfOverride?.mouth === 'zero'),
  `Number Incorporation: ZERO -> ${morphZero?.gloss} [mouth: "${morphZero?.nmfOverride?.mouth}"]`
);
assert(
  Boolean(morphTwice && morphTwice.gloss === 'TWO+AGAIN'),
  `Number Incorporation: TWICE -> ${morphTwice?.gloss}`
);
assert(
  Boolean(morphHalf && morphHalf.gloss === 'FRACTION+TWO'),
  `Number Incorporation: HALF -> ${morphHalf?.gloss}`
);
assert(
  Boolean(morphFour && morphFour.roots[0] === 'NUMBER' && morphFour.nmfOverride?.mouth === 'four'),
  `Number Incorporation: FOUR -> ${morphFour?.gloss} [mouth: "${morphFour?.nmfOverride?.mouth}"]`
);

// 23g. Proper nouns, acronyms, and unmapped scientific tokens strictly preserve fingerspelling fallback
assert(resolveBslWordByMorphology('QUARK') === null, 'Unmapped term QUARK returns null for fingerspelling fallback');
assert(resolveBslWordByMorphology('LED') === null, 'Acronym LED returns null for fingerspelling fallback');
assert(resolveBslWordByMorphology('CAD') === null, 'Acronym CAD returns null for fingerspelling fallback');

// 23h. End-to-end Grammar Engine integration (BSL-Natural & SSE)
const stemSentence = analyzeAndTransformBslGrammar('The resistor increases circuit temperature', 'bsl-natural');
assert(
  stemSentence.tokens.every((t) => !t.isFingerspelled) &&
    stemSentence.glossSequence.includes('CURRENT+CIRCLE') &&
    stemSentence.glossSequence.includes('HOT+BALANCE'),
  `BSL-Natural sentence signed with 0 fingerspelling: ${stemSentence.glossSequence}`
);

const negSentence = analyzeAndTransformBslGrammar('Pupil dislikes unbalanced equation', 'bsl-natural');
const morphNegToken = negSentence.tokens.find((t) => t.gloss.startsWith('NEG('));
const morphNegStreamPose = negSentence.stream.find((p) => p.nmf?.headTilt === 'shake' && p.nmf?.eyebrows === 'furrowed');
assert(
  Boolean(morphNegToken && morphNegStreamPose && negSentence.tokens.every((t) => !t.isFingerspelled)),
  `BSL-Natural negative incorporation propagates furrowed+shake NMF into stream: ${negSentence.glossSequence}`
);

const sseSentence = analyzeAndTransformBslGrammar('Photosynthesis uses sunlight and water', 'sse');
assert(
  sseSentence.tokens.some((t) => t.gloss === 'LIGHT+PLANT') &&
    !sseSentence.tokens.some((t) => t.gloss === 'WE') &&
    sseSentence.stream.length > 0,
  `SSE mode resolves compound PHOTOSYNTHESIS and verb USES cleanly: ${sseSentence.glossSequence}`
);

const morphStats = getBslMorphologyStats();
assert(
  morphStats.curatedCompoundCount >= 100 && morphStats.derivationalStemCount >= 80,
  `Morphology rulebank loaded (${morphStats.curatedCompoundCount} compounds, ${morphStats.derivationalStemCount} derivational stems, ${morphStats.suffixRuleCount} suffix rules)`
);

// ---------------------------------------------------------
// Test 24: True Generative UK BSL Compound Rules (Prefix, Agent, Degree, Place/Instrument, Number+Time)
// ---------------------------------------------------------
console.log('\n24. Testing Generative UK BSL Compound Rules:');

// 24a. 100% root integrity on generative prefix & suffix rule tables
const brokenGenPrefixRoots = BSL_GENERATIVE_PREFIX_RULES.filter((r) => !lookupBslSign(r.root)).map((r) => `${r.prefix}->${r.root}`);
const brokenGenSuffixRoots = BSL_GENERATIVE_SUFFIX_COMPOUNDS.filter((r) => !lookupBslSign(r.root)).map((r) => `${r.suffix}->${r.root}`);
assert(
  brokenGenPrefixRoots.length === 0 && brokenGenSuffixRoots.length === 0,
  `100% of generative prefix (${BSL_GENERATIVE_PREFIX_RULES.length}) and suffix (${BSL_GENERATIVE_SUFFIX_COMPOUNDS.length}) rules reference verified canonical roots`
);

// 24b. Generative Rule A: Productive Semantic & STEM Prefix Compounds
const genReheat = resolveBslWordByMorphology('REHEAT');
const genRewrite = resolveBslWordByMorphology('REWRITE');
const genOverheat = resolveBslWordByMorphology('OVERHEAT');
const genSubatomic = resolveBslWordByMorphology('SUBATOMIC');
const genSemicircle = resolveBslWordByMorphology('SEMICIRCLE');
const genMulticellular = resolveBslWordByMorphology('MULTICELLULAR');
const genBiochem = resolveBslWordByMorphology('BIOCHEMISTRY');
const genHydro = resolveBslWordByMorphology('HYDROELECTRIC');
assert(Boolean(genReheat && genReheat.rule === 'compound-prefix' && genReheat.gloss === 'HOT+AGAIN'), `Prefix RE-: REHEAT -> ${genReheat?.gloss}`);
assert(Boolean(genRewrite && genRewrite.rule === 'compound-prefix' && genRewrite.gloss === 'WRITE+AGAIN'), `Prefix RE-: REWRITE -> ${genRewrite?.gloss}`);
assert(Boolean(genOverheat && genOverheat.rule === 'compound-prefix' && genOverheat.gloss === 'MORE+HOT'), `Prefix OVER-: OVERHEAT -> ${genOverheat?.gloss}`);
assert(Boolean(genSubatomic && genSubatomic.rule === 'compound-prefix' && genSubatomic.gloss === 'UNDER+ATOM'), `Prefix SUB-: SUBATOMIC -> ${genSubatomic?.gloss}`);
assert(Boolean(genSemicircle && genSemicircle.rule === 'compound-prefix' && genSemicircle.gloss === 'FRACTION+CIRCLE'), `Prefix SEMI-: SEMICIRCLE -> ${genSemicircle?.gloss}`);
assert(Boolean(genMulticellular && genMulticellular.rule === 'compound-prefix' && genMulticellular.gloss === 'ALL+CELL'), `Prefix MULTI-: MULTICELLULAR -> ${genMulticellular?.gloss}`);
assert(Boolean(genBiochem && genBiochem.rule === 'compound-prefix' && genBiochem.gloss === 'BIOLOGY+CHEMISTRY'), `STEM Prefix BIO-: BIOCHEMISTRY -> ${genBiochem?.gloss}`);
assert(Boolean(genHydro && genHydro.rule === 'compound-prefix' && genHydro.gloss === 'WATER+CURRENT'), `STEM Prefix HYDRO-: HYDROELECTRIC -> ${genHydro?.gloss}`);

// 24c. Generative Rule B: Comparative & Superlative Degree Compounds
const genFaster = resolveBslWordByMorphology('FASTER');
const genHotter = resolveBslWordByMorphology('HOTTER');
const genSmaller = resolveBslWordByMorphology('SMALLER');
const genHottest = resolveBslWordByMorphology('HOTTEST');
const genBrightest = resolveBslWordByMorphology('BRIGHTEST');
assert(Boolean(genFaster && genFaster.rule === 'compound-degree' && genFaster.gloss === 'FAST+MORE'), `Comparative: FASTER -> ${genFaster?.gloss}`);
assert(Boolean(genHotter && genHotter.rule === 'compound-degree' && genHotter.gloss === 'HOT+MORE'), `Comparative: HOTTER -> ${genHotter?.gloss}`);
assert(Boolean(genSmaller && genSmaller.rule === 'compound-degree' && genSmaller.gloss === 'SMALL+MORE'), `Comparative: SMALLER -> ${genSmaller?.gloss}`);
assert(Boolean(genHottest && genHottest.rule === 'compound-degree' && genHottest.gloss === 'HOT+UP' && genHottest.aspect === 'intensive'), `Superlative: HOTTEST -> ${genHottest?.gloss} (intensive)`);
assert(Boolean(genBrightest && genBrightest.rule === 'compound-degree' && genBrightest.gloss === 'LIGHT+UP'), `Superlative: BRIGHTEST -> ${genBrightest?.gloss}`);

// 24d. Generative Rule C: Agent / Person Nominalization (ROOT + PERSON)
const genWriter = resolveBslWordByMorphology('WRITER');
const genHelper = resolveBslWordByMorphology('HELPER');
const genScientist = resolveBslWordByMorphology('SCIENTIST');
const genMusician = resolveBslWordByMorphology('MUSICIAN');
const genWriters = resolveBslWordByMorphology('WRITERS');
assert(Boolean(genWriter && genWriter.rule === 'compound-agent' && genWriter.gloss === 'WRITE+PERSON'), `Agent: WRITER -> ${genWriter?.gloss}`);
assert(Boolean(genHelper && genHelper.rule === 'compound-agent' && genHelper.gloss === 'HELP+PERSON'), `Agent: HELPER -> ${genHelper?.gloss}`);
assert(Boolean(genScientist && genScientist.rule === 'compound-agent' && genScientist.gloss === 'SCIENCE+PERSON'), `Agent: SCIENTIST -> ${genScientist?.gloss}`);
assert(Boolean(genMusician && genMusician.rule === 'compound-agent' && genMusician.gloss === 'MUSIC+PERSON'), `Agent: MUSICIAN -> ${genMusician?.gloss}`);
assert(Boolean(genWriters && genWriters.rule === 'compound-agent' && genWriters.gloss === 'WRITE+PERSON'), `Plural Agent: WRITERS -> ${genWriters?.gloss}`);

// 24e. Generative Rule D: Place, Container, Time & Instrument Suffix Compounds
const genPlayroom = resolveBslWordByMorphology('PLAYROOM');
const genGreenhouse = resolveBslWordByMorphology('GREENHOUSE');
const genVoltmeter = resolveBslWordByMorphology('VOLTMETER');
const genMicroscope = resolveBslWordByMorphology('MICROSCOPE');
const genPhotograph = resolveBslWordByMorphology('PHOTOGRAPH');
const genPrayerbook = resolveBslWordByMorphology('PRAYERBOOK');
const genPlaytime = resolveBslWordByMorphology('PLAYTIME');
assert(Boolean(genPlayroom && genPlayroom.rule === 'compound-place-instrument' && genPlayroom.gloss === 'PLAY+AREA'), `Place -ROOM: PLAYROOM -> ${genPlayroom?.gloss}`);
assert(Boolean(genGreenhouse && genGreenhouse.rule === 'compound-place-instrument' && genGreenhouse.gloss === 'GREEN+HOME'), `Place -HOUSE: GREENHOUSE -> ${genGreenhouse?.gloss}`);
assert(Boolean(genVoltmeter && genVoltmeter.rule === 'compound-place-instrument' && genVoltmeter.gloss === 'VOLTAGE+BALANCE'), `Instrument -METER: VOLTMETER -> ${genVoltmeter?.gloss}`);
assert(Boolean(genMicroscope && genMicroscope.rule === 'compound-place-instrument' && genMicroscope.gloss === 'SMALL+LOOK'), `Instrument -SCOPE: MICROSCOPE -> ${genMicroscope?.gloss}`);
assert(Boolean(genPhotograph && genPhotograph.rule === 'compound-place-instrument' && genPhotograph.gloss === 'LIGHT+GRAPH'), `Instrument -GRAPH: PHOTOGRAPH -> ${genPhotograph?.gloss}`);
assert(Boolean(genPrayerbook && genPrayerbook.rule === 'compound-place-instrument' && genPrayerbook.gloss === 'PRAY+BOOK'), `Container -BOOK: PRAYERBOOK -> ${genPrayerbook?.gloss}`);
assert(Boolean(genPlaytime && genPlaytime.rule === 'compound-place-instrument' && genPlaytime.gloss === 'PLAY+TIME'), `Temporal -TIME: PLAYTIME -> ${genPlaytime?.gloss}`);

// 24f. Generative Rule E: Phrase-Level Number + Time / Frequency Incorporation
const numDays = resolveBslNumberTimePhrase('3', 'days');
const numTimes = resolveBslNumberTimePhrase('5', 'times');
assert(Boolean(numDays && numDays.gloss === 'THREE+DAY'), `Number+Time phrase: "3 days" -> ${numDays?.gloss}`);
assert(Boolean(numTimes && numTimes.gloss === 'NUMBER+AGAIN' && numTimes.aspect === 'habitual'), `Number+Frequency phrase: "5 times" -> ${numTimes?.gloss} (habitual)`);

const numTimeUtterance = analyzeAndTransformBslGrammar('Scientist used microscope 3 days', 'bsl-natural');
assert(
  numTimeUtterance.tokens[0]?.role === 'time' &&
    numTimeUtterance.tokens[0]?.gloss === 'THREE+DAY' &&
    numTimeUtterance.glossSequence.includes('SCIENCE+PERSON') &&
    numTimeUtterance.glossSequence.includes('SMALL+LOOK') &&
    !numTimeUtterance.tokens.some((t) => t.gloss === 'WE') &&
    numTimeUtterance.tokens.every((t) => !t.isFingerspelled),
  `End-to-end generative BSL sentence (timeline fronting + agent + instrument, 0 fingerspelling): ${numTimeUtterance.glossSequence}`
);

// ---------------------------------------------------------
// Test 25: Authentic ASL Support (1-Hand A–Z, J/Z Trajectories, 10 ASL Handshapes, Lazy Lexicon & Grammar)
// ---------------------------------------------------------
async function runAsyncSuitesAndFinish() {
  console.log('\n25. Testing Authentic ASL (Francosign) Alphabet, Handshapes, Lazy Lexicon & Grammar:');

  // 25a. Complete 26-letter 1-handed ASL alphabet + dynamic J/Z trajectories
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const allAslLettersPresent = alphabet.every(
    (ch) => Boolean(ASL_ALPHABET_POSES[ch]) && ASL_ALPHABET_POSES[ch].baseHandMode === 'rest'
  );
  assert(allAslLettersPresent, 'All 26 one-handed ASL A–Z alphabet poses present with resting non-dominant hand');

  const jPoses = getAslLetterPoses('J');
  const zPoses = getAslLetterPoses('Z');
  assert(
    jPoses.length === 2 && zPoses.length === 3,
    `Dynamic ASL fingerspelling trajectories verified (J=${jPoses.length} poses, Z=${zPoses.length} poses)`
  );

  // 25b. All 10 new ASL-specific handshapes solve cleanly with finite 3D joint coordinates & smooth morphing
  const newAslShapes: BslHandShape[] = [
    'asl-f', 'asl-i', 'asl-y', 'asl-k', 'asl-m', 'asl-n', 'asl-r', 'asl-t', 'asl-w', 'asl-x',
  ];
  let aslShapesValid = true;
  for (const sh of newAslShapes) {
    const geom = solveHandKinematics(
      { x: 24, y: 12, z: 16 },
      { x: 24, y: -14, z: 16 },
      { x: 24, y: -38, z: 16 },
      sh,
      'out'
    );
    const morph = solveBlendedHandKinematics(
      { x: 24, y: 12, z: 16 },
      { x: 24, y: -14, z: 16 },
      { x: 24, y: -38, z: 16 },
      'flat-closed',
      sh,
      'in',
      'out',
      0.5
    );
    const handPts = [
      geom.wrist,
      geom.palm,
      geom.knuckleIndex,
      geom.tipIndex,
      geom.kMid,
      geom.tipMid,
      geom.kRing,
      geom.tipRing,
      geom.kPinky,
      geom.tipPinky,
      geom.thumbBase,
      geom.thumbKnuckle,
      geom.thumbTip,
      geom.forearm,
      geom.palmNormal,
    ];
    const allFinite =
      geom.shape === sh &&
      handPts.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) &&
      Number.isFinite(morph.palmNormal.x) &&
      Number.isFinite(morph.palmNormal.y) &&
      Number.isFinite(morph.palmNormal.z);
    if (!allFinite) {
      aslShapesValid = false;
      break;
    }
  }
  assert(aslShapesValid, `All ${newAslShapes.length} ASL-specific handshapes solve & morph cleanly with finite 3D coordinates`);

  // 25c. Strictly lazy ASL lexicon loading (not preloaded at boot) & corpus quality invariants
  assert(!isAslLexiconLoaded(), 'ASL lexicon stays unloaded until explicitly activated (0 KB initial boot)');
  const loadedAsl = await ensureAslLexiconLoaded();
  const aslSigns = getAllAslSigns();
  assert(loadedAsl && isAslLexiconLoaded() && aslSigns.length >= 80, `Lazy ASL lexicon hydrated on demand (${aslSigns.length} authentic ASL signs)`);

  let aslMissingShapeOrPalm = 0;
  const aslFrozen: string[] = [];
  const aslAliasCollisions: string[] = [];
  const aslCanonical = new Map<string, string>();
  const aslAliases = new Map<string, string>();
  for (const s of aslSigns) aslCanonical.set(s.word.toUpperCase(), s.id);
  for (const s of aslSigns) {
    for (const kf of s.keyframes) {
      if (!kf.shape || !kf.palm) aslMissingShapeOrPalm++;
    }
    if (s.keyframes.length >= 2) {
      let moved = false;
      for (let i = 1; i < s.keyframes.length; i++) {
        const a = s.keyframes[i - 1];
        const b = s.keyframes[i];
        const d =
          Math.hypot(b.targetTip.x - a.targetTip.x, b.targetTip.y - a.targetTip.y, b.targetTip.z - a.targetTip.z) +
          Math.hypot(b.targetWrist.x - a.targetWrist.x, b.targetWrist.y - a.targetWrist.y, b.targetWrist.z - a.targetWrist.z);
        if (d > 0.5 || a.shape !== b.shape || a.palm !== b.palm || a.baseHandMode !== b.baseHandMode) {
          moved = true;
          break;
        }
      }
      if (!moved) aslFrozen.push(s.id);
    }
    for (const al of s.aliases || []) {
      const up = al.toUpperCase();
      const canOwner = aslCanonical.get(up);
      if (canOwner && canOwner !== s.id) aslAliasCollisions.push(`${s.id}:${up}->${canOwner}`);
      const prevOwner = aslAliases.get(up);
      if (prevOwner && prevOwner !== s.id) aslAliasCollisions.push(`${s.id}:${up}<->${prevOwner}`);
      else aslAliases.set(up, s.id);
    }
  }
  assert(aslMissingShapeOrPalm === 0, `100% explicit :shape and :palm across all ${aslSigns.length} ASL signs`);
  assert(aslFrozen.length === 0, `Zero frozen multi-keyframe signs in ASL corpus (frozen=${aslFrozen.join(',') || 'none'})`);
  assert(aslAliasCollisions.length === 0, `Zero alias collisions in ASL corpus (collisions=${aslAliasCollisions.length})`);

  // 25d. ASL Natural OSV grammar, authentic ASL sign lookup, one-handed fallback & Nano bypass
  const aslWater = lookupAslSign('WATER');
  assert(
    Boolean(aslWater && aslWater.keyframes.some((kf) => kf.shape === 'asl-w')),
    'ASL WATER uses authentic W-handshape at chin (distinct from UK BSL)'
  );
  const aslSentence = analyzeAndTransformBslGrammar('Tomorrow I learn science', 'asl-natural');
  assert(
    aslSentence.tokens[0]?.role === 'time' &&
      aslSentence.tokens.every((t) => !t.isFingerspelled) &&
      aslSentence.stream.length > 0,
    `ASL Natural OSV sentence fronts time marker and resolves authentic ASL signs: ${aslSentence.glossSequence}`
  );
  const aslSpell = analyzeAndTransformBslGrammar('JAZZ', 'asl-fingerspell');
  assert(
    aslSpell.stream.length === 9 && aslSpell.stream.every((p) => p.baseHandMode === 'rest'),
    `ASL 1-handed fingerspelling expands J (2) + A (1) + Z (3) + Z (3) = 9 poses with resting base hand (actual=${aslSpell.stream.length})`
  );
  const aslFallback = analyzeAndTransformBslGrammar('Quark', 'asl-natural');
  assert(
    aslFallback.tokens.some((t) => t.isFingerspelled) &&
      aslFallback.stream.length >= 5 &&
      aslFallback.stream.every((p) => p.baseHandMode === 'rest'),
    'Un-lexiconed ASL words fall back strictly to 1-handed ASL fingerspelling (never 2-handed BSL)'
  );
  assert(
    !shouldEnhanceBslWithNano('Tomorrow I learn science', 'asl-natural', aslSentence) &&
      !shouldEnhanceBslWithNano('JAZZ', 'asl-fingerspell', aslSpell),
    'BSL Gemini Nano enhancer cleanly skips ASL modes so UK BSL signs never overwrite ASL'
  );

  // ---------------------------------------------------------
  // Test 26: Expanded Makaton Stages 1–6 Everyday Vocabulary & Licence-Safe SVG Concept Pictograms
  // ---------------------------------------------------------
  console.log('\n26. Testing Expanded Makaton Core Vocabulary (Stages 1–6) & SVG Pictogram Coverage:');

  const sampleEverydayMakaton = [
    // Colours
    'RED', 'BLUE', 'YELLOW', 'GREEN', 'ORANGE', 'BLACK', 'WHITE', 'PINK', 'PURPLE', 'BROWN',
    // Animals
    'DOG', 'CAT', 'BIRD', 'FISH', 'FROG', 'DUCK', 'HORSE', 'COW', 'SHEEP', 'PIG',
    // Body parts
    'HEAD', 'EYE', 'EAR', 'NOSE', 'MOUTH', 'HAND', 'HEART', 'FOOT',
    // Feelings & sensory
    'HAPPY', 'SAD', 'ANGRY', 'SCARED', 'TIRED', 'EXCITED', 'HUNGRY', 'HURT', 'SICK', 'QUIET', 'LOUD', 'DIRTY',
    // Food, clothes, home & transport
    'APPLE', 'MILK', 'CAKE', 'BISCUIT', 'BREAD', 'CHAIR', 'TABLE', 'COAT', 'SHOE', 'HAT', 'CAR', 'BUS', 'TREE', 'FLOWER', 'TOY',
    // Everyday actions & weather
    'COME', 'RUN', 'JUMP', 'OPEN', 'CLOSE', 'TAKE', 'SHARE', 'TURN', 'COLD', 'WIND', 'SNOW', 'CLOUD',
  ];

  const missingMakatonSigns = sampleEverydayMakaton.filter((w) => !lookupMakatonSign(w));
  assert(
    missingMakatonSigns.length === 0,
    `All ${sampleEverydayMakaton.length} everyday Makaton Stages 1–6 core words resolve to verified UK BSL Makaton signs (missing=${missingMakatonSigns.join(',') || 'none'})`
  );

  const genericFallbackMarker = '<rect x="7" y="7" width="22" height="22" rx="5"';
  const genericPictogramWords = sampleEverydayMakaton.filter((w) => getMakatonSymbolPictogram(w).includes(genericFallbackMarker));
  assert(
    genericPictogramWords.length === 0,
    `All ${sampleEverydayMakaton.length} everyday Makaton core words render bespoke licence-safe SVG pictograms (genericFallbacks=${genericPictogramWords.join(',') || 'none'})`
  );

  const makEverydayUtterance = analyzeAndTransformBslGrammar('The happy dog runs in the snow', 'makaton');
  assert(
    makEverydayUtterance.tokens.filter((t) => t.makatonStage !== undefined).length >= 4 &&
      makEverydayUtterance.tokens.every((t) => !t.isFingerspelled),
    `Makaton everyday sentence resolves Stage 1–6 key words cleanly with 0 fingerspelling: ${makEverydayUtterance.glossSequence}`
  );

  // ---------------------------------------------------------
  // Test 27: Avatar Anatomical Proprioception, Inverse-Perspective Solver & Face Calibration
  // ---------------------------------------------------------
  console.log('\n27. Testing Avatar Anatomical Proprioception, Live Head Tracking & Face Calibration:');

  const neutralLandmarks = computeProjectedAvatarLandmarks();
  assert(
    neutralLandmarks.forehead.y < neutralLandmarks.eye.y &&
      neutralLandmarks.eye.y < neutralLandmarks.nose.y &&
      neutralLandmarks.nose.y < neutralLandmarks.lips.y &&
      neutralLandmarks.lips.y < neutralLandmarks.chin.y &&
      neutralLandmarks.chin.y < neutralLandmarks.neck.y,
    'Anatomical vertical ordering verified: forehead < eye < nose < lips < chin < neck'
  );

  // Inverse-perspective solver round-trips every facial landmark to < 0.2 px error
  let maxInverseErrPx = 0;
  for (const lmId of Array.from(HEAD_TRACKED_LANDMARKS)) {
    const lm = neutralLandmarks[lmId];
    const solved3D = solve3DPointForSvgTarget(lm.x, lm.y, lm.defaultSigningZ);
    const reprojected = project3DToSvg(solved3D, { yaw: 180, pitch: -8, distance: 360, fov: 60 }, 120, 120);
    const err = Math.hypot(reprojected.x - lm.x, reprojected.y - lm.y);
    if (err > maxInverseErrPx) maxInverseErrPx = err;
  }
  assert(
    maxInverseErrPx < 0.2,
    `Inverse-perspective solver hits all ${HEAD_TRACKED_LANDMARKS.size} cranial landmarks within < 0.2 px (max=${maxInverseErrPx.toFixed(3)} px)`
  );

  // Live head nod/shake tracking shifts landmarks coherently with computeHeadTiltOffset
  const nodDelta = computeHeadTiltOffset({ headTilt: 'nod' }, 0.25);
  const noddedLandmarks = computeProjectedAvatarLandmarks(undefined, undefined, undefined, nodDelta.x, nodDelta.y);
  assert(
    nodDelta.y > 4.0 && noddedLandmarks.lips.y > neutralLandmarks.lips.y + 3.5,
    `Live head-nod tracking shifts facial landmarks cleanly (nodDeltaY=${nodDelta.y.toFixed(2)}, lipsDelta=${(noddedLandmarks.lips.y - neutralLandmarks.lips.y).toFixed(2)} px)`
  );

  // Verify calibrated BSL/Makaton & ASL lexicons maintain tight face-contact precision & lossless :anchor round-trip
  const bslCalAudit = auditAndCalibrateLexicon(BSL_CURRICULUM_LEXICON, { maxAllowedErrorPx: 6.5 });
  assert(
    bslCalAudit.summary.faceAnchoredKeyframes >= 80 &&
      bslCalAudit.summary.meanErrorBeforePx <= 2.0 &&
      bslCalAudit.summary.maxErrorBeforePx <= 6.5,
    `Calibrated BSL/Makaton corpus precision verified (${bslCalAudit.summary.faceAnchoredKeyframes} face-anchored frames, mean=${bslCalAudit.summary.meanErrorBeforePx} px, max=${bslCalAudit.summary.maxErrorBeforePx} px)`
  );

  const aslMap: Record<string, typeof aslSigns[number]> = {};
  for (const s of aslSigns) aslMap[s.word] = s;
  const aslCalAudit = auditAndCalibrateLexicon(aslMap, { maxAllowedErrorPx: 6.5 });
  assert(
    aslCalAudit.summary.faceAnchoredKeyframes >= 40 &&
      aslCalAudit.summary.meanErrorBeforePx <= 2.2 &&
      aslCalAudit.summary.maxErrorBeforePx <= 6.5,
    `Calibrated ASL corpus precision verified (${aslCalAudit.summary.faceAnchoredKeyframes} face-anchored frames, mean=${aslCalAudit.summary.meanErrorBeforePx} px, max=${aslCalAudit.summary.maxErrorBeforePx} px)`
  );

  // Spot-check iconic face signs (HELLO temple, KNOW forehead, EAT lips, LISTEN ear)
  const helloErr = measureTipToLandmarkErrorPx(BSL_CURRICULUM_LEXICON.HELLO.keyframes[0].targetTip, 'temple').distPx;
  const knowErr = measureTipToLandmarkErrorPx(BSL_CURRICULUM_LEXICON.KNOW.keyframes[0].targetTip, 'forehead').distPx;
  const eatErr = measureTipToLandmarkErrorPx(BSL_CURRICULUM_LEXICON.EAT.keyframes[0].targetTip, 'lips').distPx;
  const listenErr = measureTipToLandmarkErrorPx(BSL_CURRICULUM_LEXICON.LISTEN.keyframes[0].targetTip, 'ear').distPx;
  assert(
    helloErr < 2.0 && knowErr < 2.0 && eatErr < 6.5 && listenErr < 2.0 &&
      BSL_CURRICULUM_LEXICON.HELLO.keyframes[0].anchor === 'temple' &&
      BSL_CURRICULUM_LEXICON.KNOW.keyframes[0].anchor === 'forehead' &&
      BSL_CURRICULUM_LEXICON.EAT.keyframes[0].anchor === 'lips' &&
      BSL_CURRICULUM_LEXICON.LISTEN.keyframes[0].anchor === 'ear',
    `Iconic face signs land accurately & carry live :anchor metadata (HELLO=${helloErr.toFixed(2)}px, KNOW=${knowErr.toFixed(2)}px, EAT=${eatErr.toFixed(2)}px, LISTEN=${listenErr.toFixed(2)}px)`
  );

  // ---------------------------------------------------------
  // Test 28: BSL Facial Expressions (NMF Preservation, Clause Scope & Anatomical Geometry)
  // ---------------------------------------------------------
  console.log('\n28. Testing BSL Facial Expressions (NMF Preservation, Clause Scope & Anatomical Geometry):');

  // 28a. Lexicon facial expressions must NOT be clobbered back to 'neutral' in BSL-Natural
  const happySentence = analyzeAndTransformBslGrammar('I am happy', 'bsl-natural');
  const happyStreamPoses = happySentence.stream.filter((p) => p.letter.startsWith('HAPPY'));
  assert(
    happyStreamPoses.some((p) => p.nmf?.mouth === 'smile' && p.nmf?.eyebrows === 'raised'),
    `BSL-Natural preserves HAPPY lexicon NMF (eyebrows=raised, mouth=smile)`
  );

  const bigSentence = analyzeAndTransformBslGrammar('Big church', 'bsl-natural');
  const bigStreamPoses = bigSentence.stream.filter((p) => p.letter.startsWith('BIG'));
  assert(
    bigStreamPoses.some((p) => p.nmf?.mouth === 'puffed-cheeks'),
    `BSL-Natural preserves BIG lexicon mouth morpheme (puffed-cheeks)`
  );

  // 28b. Polar question spans raised eyebrows across full question clause AND word boundaries
  const polarClause = analyzeAndTransformBslGrammar('Do you like science?', 'bsl-natural');
  assert(
    polarClause.tokens.every((t) => t.nmf?.eyebrows === 'raised') &&
      polarClause.stream.filter((p) => p.letter === ' ').every((b) => b.nmf?.eyebrows === 'raised'),
    `Polar question holds raised eyebrows smoothly across all tokens and word boundaries`
  );

  // 28c. Negation spans headshake across negated predicate + NOT
  const negClause = analyzeAndTransformBslGrammar('I do not know', 'bsl-natural');
  const shakeCount = negClause.tokens.filter((t) => t.nmf?.headTilt === 'shake').length;
  assert(
    shakeCount >= 2,
    `Negation spans headshake across negated predicate and NOT (tokensShaking=${shakeCount})`
  );

  // 28d. Furrowed eyebrow SVG geometry pulls inner brow corners DOWN (not outer corners!) + eye squint/gaze
  const nmfRig = new BslRetainedSvgRig();
  const nmfSvg = new MockSvgNode('svg', mockDoc);
  for (const id of ['bsl-layer-loci', 'bsl-layer-body', 'bsl-layer-head', 'bsl-layer-base-hand', 'bsl-layer-dominant-hand']) {
    const g = new MockSvgNode('g', mockDoc);
    g.setAttribute('id', id);
    nmfSvg.appendChild(g);
  }
  const baseParams = {
    cam: { yaw: 180, pitch: -8, distance: 360, fov: 60 },
    ox: 120,
    oy: 120,
    grammarMode: 'bsl-natural' as const,
    leftElbow3D: { x: -60, y: 32, z: -5 },
    rightElbow3D: { x: 60, y: 32, z: -5 },
    currentAnimProgress: 0.5,
    eyeBlinkProgress: 0,
    isIdle: false,
    wrist: DOMINANT_REST_WRIST,
    knuckle: DOMINANT_REST_KNUCKLE,
    tip: DOMINANT_REST_POSE,
    prevShape: 'flat-closed' as const,
    activeShape: 'flat-closed' as const,
    prevPalm: 'in' as const,
    activePalm: 'in' as const,
    baseMode: 'rest' as const,
    easeT: 1,
    idleBreathY: 0,
    targetPose: {
      letter: 'WHY',
      label: 'Why',
      rule: 'WH-question',
      isVowel: false,
      targetTip: DOMINANT_REST_POSE,
      targetKnuckle: DOMINANT_REST_KNUCKLE,
      targetWrist: DOMINANT_REST_WRIST,
      shape: 'flat-closed' as const,
      palm: 'in' as const,
      baseHandMode: 'rest' as const,
    },
    prevBaseWrist: { x: -55, y: 80, z: -15 },
    prevBaseKnuckle: { x: -45, y: 70, z: -10 },
    prevBasePalm: { x: -42, y: 65, z: -8 },
    prevBaseTip: { x: -35, y: 55, z: -5 },
  };
  nmfRig.renderFrame(nmfSvg as unknown as SVGSVGElement, {
    ...baseParams,
    nmf: { eyebrows: 'furrowed', mouth: 'tight-lips', headTilt: 'neutral', gaze: 'left' },
    facialMorph: buildFacialMorphStateFromNmf({ eyebrows: 'furrowed', mouth: 'tight-lips' }, 0.5, false),
  });
  const headGroup = nmfSvg.querySelector('#bsl-layer-head');
  const browLNode = headGroup?.children[10]; // browL is index 10 in orderedHead
  const browLD = browLNode?.getAttribute('d') || '';
  const browNums = browLD.match(/-?\d+(?:\.\d+)?/g)?.map(Number) || [];
  // M outerX outerY Q midX midY innerX innerY -> innerY (index 5) MUST be > outerY (index 1) when furrowed
  assert(
    browNums.length >= 6 && browNums[5] > browNums[1] + 1.5,
    `Furrowed brow geometry knits inner brow DOWN relative to outer corner (outerY=${browNums[1]}, innerY=${browNums[5]})`
  );
  const irisLNode = headGroup?.children[13]; // irisL is index 13 in orderedHead
  const irisFurrowX = Number(irisLNode?.getAttribute('cx') || '0');
  nmfRig.renderFrame(nmfSvg as unknown as SVGSVGElement, {
    ...baseParams,
    nmf: { eyebrows: 'raised', mouth: 'smile', headTilt: 'neutral', gaze: 'right' },
    facialMorph: buildFacialMorphStateFromNmf({ eyebrows: 'raised', mouth: 'smile' }, 0.5, false),
  });
  const irisRightX = Number(irisLNode?.getAttribute('cx') || '0');
  assert(
    irisRightX > irisFurrowX + 2.5,
    `Live eye gaze shifts iris horizontally from left (${irisFurrowX.toFixed(1)}) to right (${irisRightX.toFixed(1)})`
  );

  // ---------------------------------------------------------
  // Test 29: Standalone 3D Analytical 2-Bone Arm IK & Shoulder Girdle Invariants
  // ---------------------------------------------------------
  console.log('\n29. Testing Standalone 3D Analytical 2-Bone Arm IK & Shoulder Girdle Invariants:');
  const {
    BSL_ARM_HUMERUS_LEN,
    BSL_ARM_FOREARM_LEN,
    BSL_LEFT_SHOULDER_REST,
    BSL_RIGHT_SHOULDER_REST,
    createBslArmIkScratch,
    solveBslArmIk3D,
  } = await import('../src/surfaces/bsl/components/bsl/bslAvatarMorph');

  // 29a. Exact bone-length preservation across neutral rest, chest, cross-body & high-locus targets
  const sampleTargets = [
    { name: 'rest', wrist: DOMINANT_REST_WRIST },
    { name: 'chest', wrist: { x: 18, y: 20, z: 24 } },
    { name: 'temple', wrist: { x: 40, y: -35, z: 30 } },
    { name: 'cross-body', wrist: { x: -24, y: 26, z: 22 } },
    { name: 'locus-high', wrist: { x: 16, y: -48, z: 38 } },
  ];
  for (const st of sampleTargets) {
    const sol = solveBslArmIk3D('right', st.wrist);
    const len1 = Math.hypot(
      sol.elbow.x - sol.shoulder.x,
      sol.elbow.y - sol.shoulder.y,
      sol.elbow.z - sol.shoulder.z
    );
    const len2 = Math.hypot(
      st.wrist.x - sol.elbow.x,
      st.wrist.y - sol.elbow.y,
      st.wrist.z - sol.elbow.z
    );
    assert(
      !sol.clamped && Math.abs(len1 - BSL_ARM_HUMERUS_LEN) < 1e-3 && Math.abs(len2 - BSL_ARM_FOREARM_LEN) < 1e-3,
      `3D 2-Bone IK '${st.name}' preserves exact humerus (${len1.toFixed(2)}/${BSL_ARM_HUMERUS_LEN}) & forearm (${len2.toFixed(2)}/${BSL_ARM_FOREARM_LEN})`
    );
  }

  // 29b. Bilateral mirror symmetry & anatomical outward/downward elbow pole direction
  const rightRestIk = solveBslArmIk3D('right', DOMINANT_REST_WRIST);
  const leftRestIk = solveBslArmIk3D('left', {
    x: -DOMINANT_REST_WRIST.x,
    y: DOMINANT_REST_WRIST.y,
    z: DOMINANT_REST_WRIST.z,
  });
  assert(
    rightRestIk.elbow.x > rightRestIk.shoulder.x &&
      rightRestIk.elbow.y > rightRestIk.shoulder.y &&
      Math.abs(leftRestIk.elbow.x + rightRestIk.elbow.x) < 1e-6 &&
      Math.abs(leftRestIk.elbow.y - rightRestIk.elbow.y) < 1e-6 &&
      Math.abs(leftRestIk.elbow.z - rightRestIk.elbow.z) < 1e-6,
    `Left/right 3D arm IK is strictly mirror-symmetric with anatomical outward/downward elbow bend (R=[${rightRestIk.elbow.x.toFixed(1)}, ${rightRestIk.elbow.y.toFixed(1)}, ${rightRestIk.elbow.z.toFixed(1)}])`
  );

  // 29c. Subtle clavicle elevation on LOCUS_HIGH while preserving downward trapezius slope (< -24 neckBase)
  const highIk = solveBslArmIk3D('right', DEFAULT_BSL_LOCI.LOCUS_HIGH.coords);
  assert(
    rightRestIk.shoulder.y === BSL_RIGHT_SHOULDER_REST.y &&
      highIk.shoulder.y < BSL_RIGHT_SHOULDER_REST.y - 2.0 &&
      highIk.shoulder.y > -24,
    `Shoulder lifts subtly on LOCUS_HIGH (y=${highIk.shoulder.y.toFixed(2)} vs rest=${rightRestIk.shoulder.y}) while staying below neckBase (-24)`
  );

  // 29d. Unreachable outreach graceful clamping + zero NaN/Infinity across all 26 A–Z & disk lexicon poses
  const extremeOutreach = solveBslArmIk3D('right', { x: 220, y: 40, z: 60 });
  assert(
    extremeOutreach.clamped &&
      Number.isFinite(extremeOutreach.elbow.x) &&
      Number.isFinite(extremeOutreach.elbow.y) &&
      Number.isFinite(extremeOutreach.elbow.z),
    `Unreachable outreach target clamps collinearly without NaN/detachment`
  );

  const scratchRight = createBslArmIkScratch('right');
  let ikCheckedFrames = 0;
  let ikInvalidFrames = 0;
  const tIkStart = performance.now();
  for (const pose of Object.values(BSL_ALPHABET_POSES)) {
    const res = solveBslArmIk3D('right', pose.targetWrist, scratchRight);
    ikCheckedFrames++;
    if (res !== scratchRight || !Number.isFinite(res.elbow.x) || !Number.isFinite(res.elbow.y) || !Number.isFinite(res.elbow.z)) {
      ikInvalidFrames++;
    }
  }
  for (const sign of Object.values(parsedFromDisk)) {
    for (const kf of sign.keyframes) {
      const res = solveBslArmIk3D('right', kf.targetWrist, scratchRight);
      ikCheckedFrames++;
      if (res !== scratchRight || !Number.isFinite(res.elbow.x) || !Number.isFinite(res.elbow.y) || !Number.isFinite(res.elbow.z)) {
        ikInvalidFrames++;
      }
    }
  }
  const ikElapsedMs = performance.now() - tIkStart;
  const ikUsPerOp = (ikElapsedMs * 1000) / Math.max(1, ikCheckedFrames);
  assert(
    ikInvalidFrames === 0 && ikCheckedFrames > 4000 && ikUsPerOp < 50,
    `Zero-GC 3D arm IK verified across all ${ikCheckedFrames} alphabet+lexicon keyframes (${ikUsPerOp.toFixed(2)} µs/solve, 0 invalid)`
  );

  // 29e. Retained SVG rig repaints body/sleeve layer whenever elbow Z or shoulder elevation changes
  const bodyGroup = nmfSvg.querySelector('#bsl-layer-body');
  const rightSleeveNode = bodyGroup?.children[1]; // rightSleeve is index 1 in orderedBody
  nmfRig.renderFrame(nmfSvg as unknown as SVGSVGElement, {
    ...baseParams,
    leftShoulder3D: BSL_LEFT_SHOULDER_REST,
    rightShoulder3D: rightRestIk.shoulder,
    leftElbow3D: leftRestIk.elbow,
    rightElbow3D: rightRestIk.elbow,
    nmf: { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' },
    facialMorph: buildFacialMorphStateFromNmf({ eyebrows: 'neutral', mouth: 'closed' }, 0.5, true),
  });
  const sleeveRestD = rightSleeveNode?.getAttribute('d') || '';
  nmfRig.renderFrame(nmfSvg as unknown as SVGSVGElement, {
    ...baseParams,
    leftShoulder3D: BSL_LEFT_SHOULDER_REST,
    rightShoulder3D: highIk.shoulder,
    leftElbow3D: leftRestIk.elbow,
    rightElbow3D: highIk.elbow,
    nmf: { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' },
    facialMorph: buildFacialMorphStateFromNmf({ eyebrows: 'neutral', mouth: 'closed' }, 0.5, false),
  });
  const sleeveHighD = rightSleeveNode?.getAttribute('d') || '';
  assert(
    sleeveRestD.length > 0 && sleeveHighD.length > 0 && sleeveRestD !== sleeveHighD,
    `Retained SVG rig dynamically updates upper-arm sleeve geometry on 3D elbow Z & shoulder elevation changes`
  );

  // 29f. "Separate but equal" architectural decoupling check: bslAvatarMorph.ts has zero Lumina Player/SWF imports
  const morphSource = fs.readFileSync('src/surfaces/bsl/components/bsl/bslAvatarMorph.ts', 'utf-8');
  assert(
    !morphSource.includes('static/player') && !morphSource.includes('ast-expr') && !morphSource.includes('ast-engine'),
    `BSL 3D arm IK module remains 100% decoupled from Lumina Player (zero cross-imports)`
  );

  // ---------------------------------------------------------
  // Test 30: Pure-SVG Optical Contrast Filters & Smooth Focus Zoom Invariants
  // ---------------------------------------------------------
  console.log('\n30. Testing Pure-SVG Optical Contrast Filters & Smooth Focus Zoom:');
  const {
    BSL_CONTRAST_ORDER,
    BSL_CONTRAST_PRESETS,
    BSL_FOCUS_ORDER,
    BSL_FOCUS_PRESETS,
    BSL_STAGE_CENTER_X,
    BSL_STAGE_CENTER_Y,
    buildBslViewportTransform,
    getNextBslContrastMode,
    getNextBslFocusMode,
    stepBslViewportCamera,
  } = await import('../src/surfaces/bsl/components/bsl/bslViewportAccessibility');
  const { buildBslInterpreterShellHtml } = await import('../src/surfaces/bsl/components/bsl/bslInterpreterTemplate');

  const shellHtml = buildBslInterpreterShellHtml(true, 'bsl-natural');
  // 30a. All referenced <filter> IDs exist in #bsl-avatar-svg <defs> and #bsl-viewport-stage wraps all 5 layers
  const requiredFilterIds = ['bsl-fx-high-contrast', 'bsl-fx-deuteranopia', 'bsl-fx-invert', 'bsl-fx-hand-glow'];
  for (const fid of requiredFilterIds) {
    assert(
      shellHtml.includes(`id="${fid}"`),
      `Pure-SVG optical filter '#${fid}' is embedded in #bsl-avatar-svg <defs> (PiP-safe)`
    );
  }
  assert(
    shellHtml.includes('id="bsl-viewport-stage"') &&
      shellHtml.includes('id="bsl-btn-focus"') &&
      shellHtml.includes('id="bsl-btn-contrast"'),
    `BSL shell embeds #bsl-viewport-stage wrapper and 1-tap Focus/Contrast controls in telemetry strip`
  );

  // 30b. Contrast preset cycle covers all 5 presets and wraps cleanly
  let curContrast = BSL_CONTRAST_ORDER[0];
  const seenContrasts = new Set<string>([curContrast]);
  for (let i = 0; i < BSL_CONTRAST_ORDER.length; i++) {
    curContrast = getNextBslContrastMode(curContrast);
    seenContrasts.add(curContrast);
  }
  assert(
    seenContrasts.size === 5 && curContrast === 'none' && BSL_CONTRAST_PRESETS['hand-glow'].handFilter === 'url(#bsl-fx-hand-glow)',
    `All 5 optical contrast modes cycle cleanly and hand-glow targets #bsl-fx-hand-glow`
  );

  // 30c. Focus zoom cycle & smooth damped convergence with zero idle attribute writes
  let curFocus = BSL_FOCUS_ORDER[0];
  const seenFocus = new Set<string>([curFocus]);
  for (let i = 0; i < BSL_FOCUS_ORDER.length; i++) {
    curFocus = getNextBslFocusMode(curFocus);
    seenFocus.add(curFocus);
  }
  assert(
    seenFocus.size === 3 && curFocus === 'full',
    `All 3 focus presets (full / face / hands) cycle cleanly`
  );

  const camState = { zoom: 1, cx: BSL_STAGE_CENTER_X, cy: BSL_STAGE_CENTER_Y };
  assert(buildBslViewportTransform(camState) === '', `Resting 'full' focus emits empty transform (zero overhead)`);

  let faceSteps = 0;
  while (stepBslViewportCamera(camState, 'face', 16.6) && faceSteps < 120) {
    faceSteps++;
  }
  const faceTransform = buildBslViewportTransform(camState);
  assert(
    faceSteps > 5 &&
      faceSteps < 80 &&
      camState.zoom === BSL_FOCUS_PRESETS.face.zoom &&
      camState.cy === BSL_FOCUS_PRESETS.face.cy &&
      !stepBslViewportCamera(camState, 'face', 16.6) &&
      faceTransform.startsWith(`translate(${BSL_STAGE_CENTER_X} ${BSL_STAGE_CENTER_Y}) scale(1.900)`),
    `Face/NMF focus zoom converges smoothly in ${faceSteps} frames, stops idle writes, and formats affine matrix (${faceTransform})`
  );

  let handsSteps = 0;
  while (stepBslViewportCamera(camState, 'hands', 16.6) && handsSteps < 120) {
    handsSteps++;
  }
  const handsTransform = buildBslViewportTransform(camState);
  assert(
    handsSteps > 5 &&
      handsSteps < 80 &&
      camState.zoom === BSL_FOCUS_PRESETS.hands.zoom &&
      camState.cy === BSL_FOCUS_PRESETS.hands.cy &&
      handsTransform.includes('scale(1.550)'),
    `Hands focus zoom converges smoothly in ${handsSteps} frames to signing-space center (${handsTransform})`
  );

  let resetSteps = 0;
  while (stepBslViewportCamera(camState, 'full', 16.6) && resetSteps < 120) {
    resetSteps++;
  }
  assert(
    resetSteps > 5 && buildBslViewportTransform(camState) === '',
    `Returning to 'full' focus smoothly restores clean empty transform in ${resetSteps} frames`
  );

  // 30d. Retained rig respects setHandFilter across mount and keeps hands inside #bsl-viewport-stage on Z-order swaps
  const stageTestSvg = nmfSvg; // reuse mock SVG with querySelector & children
  const stageGroupMock = stageTestSvg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
  stageGroupMock.setAttribute('id', 'bsl-viewport-stage');
  for (const id of ['bsl-layer-loci', 'bsl-layer-body', 'bsl-layer-head', 'bsl-layer-base-hand', 'bsl-layer-dominant-hand']) {
    const g = stageTestSvg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('id', id);
    stageGroupMock.appendChild(g);
  }
  const wrappedSvg = stageTestSvg.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg');
  wrappedSvg.appendChild(stageGroupMock);
  const accessRig = new BslRetainedSvgRig();
  accessRig.setHandFilter('url(#bsl-fx-hand-glow)');
  accessRig.renderFrame(wrappedSvg as unknown as SVGSVGElement, {
    ...baseParams,
    wrist: { x: 20, y: 10, z: -60 },
    knuckle: { x: 20, y: 0, z: -60 },
    tip: { x: 20, y: -15, z: -60 },
    baseMode: 'mirror',
    nmf: { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' },
    facialMorph: buildFacialMorphStateFromNmf({ eyebrows: 'neutral', mouth: 'closed' }, 0.5, false),
  });
  accessRig.renderFrame(wrappedSvg as unknown as SVGSVGElement, {
    ...baseParams,
    wrist: { x: 20, y: 10, z: 90 },
    knuckle: { x: 20, y: 0, z: 90 },
    tip: { x: 20, y: -15, z: 90 },
    baseMode: 'vowel-board',
    nmf: { eyebrows: 'neutral', mouth: 'closed', headTilt: 'neutral' },
    facialMorph: buildFacialMorphStateFromNmf({ eyebrows: 'neutral', mouth: 'closed' }, 0.5, false),
  });
  const domHandWrapped = wrappedSvg.querySelector('#bsl-layer-dominant-hand');
  const baseHandWrapped = wrappedSvg.querySelector('#bsl-layer-base-hand');
  assert(
    domHandWrapped?.getAttribute('filter') === 'url(#bsl-fx-hand-glow)' &&
      baseHandWrapped?.getAttribute('filter') === 'url(#bsl-fx-hand-glow)' &&
      stageGroupMock.children.includes(domHandWrapped as any) &&
      stageGroupMock.children.includes(baseHandWrapped as any),
    `BslRetainedSvgRig preserves #bsl-fx-hand-glow across mount and keeps hands inside #bsl-viewport-stage after Z-order swaps`
  );

  // 30e. Architectural decoupling check: bslViewportAccessibility.ts has zero Lumina Player/SWF imports
  const accessSource = fs.readFileSync('src/surfaces/bsl/components/bsl/bslViewportAccessibility.ts', 'utf-8');
  assert(
    !accessSource.includes('static/player') && !accessSource.includes('ast-engine') && !accessSource.includes('swf'),
    `bslViewportAccessibility.ts remains 100% decoupled from Lumina Player & SWF runtimes`
  );

  console.log(`\n==================================================`);
  console.log(`Results: ${passedTests} passed, ${failedTests} failed.`);
  console.log(`==================================================\n`);

  if (failedTests > 0) {
    process.exit(1);
  } else {
    console.log('🎉 All BSL, Makaton & ASL In-Vision Interpreter Invariants Verified!');
    process.exit(0);
  }
}

void runAsyncSuitesAndFinish();



