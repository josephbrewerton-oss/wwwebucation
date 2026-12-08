/**
 * src/utils/aslAlphabet.ts
 *
 * Authentic One-Handed American Sign Language (ASL / Francosign) Manual Alphabet A–Z.
 * Every letter uses `baseHandMode: 'rest'` (strictly one-handed dominant neutral signing space)
 * with dynamic multi-keyframe trajectories for `J` (pinky scoop) and `Z` (index zig-zag).
 *
 * Strictly isolated from `bslAlphabet.ts` (BANZSL two-handed manual alphabet) so UK BSL
 * phonological purity is 100% preserved.
 */

import type { BslHandPose, BslHandShape, BslPalmOrientation, Point3D } from './bslAlphabet';

const ASL_NEUTRAL_WRIST: Point3D = { x: 46, y: 42, z: 22 };
const ASL_NEUTRAL_KNUCKLE: Point3D = { x: 38, y: 12, z: 28 };
const ASL_NEUTRAL_TIP: Point3D = { x: 34, y: -16, z: 32 };

function makeAslLetter(
  letter: string,
  shape: BslHandShape,
  palm: BslPalmOrientation,
  rule: string,
  opts?: {
    tip?: Point3D;
    knuckle?: Point3D;
    wrist?: Point3D;
    hold?: number;
  }
): BslHandPose {
  return {
    letter,
    label: `ASL • ${letter}`,
    rule,
    isVowel: ['A', 'E', 'I', 'O', 'U'].includes(letter),
    targetTip: opts?.tip ? { ...opts.tip } : { ...ASL_NEUTRAL_TIP },
    targetKnuckle: opts?.knuckle ? { ...opts.knuckle } : { ...ASL_NEUTRAL_KNUCKLE },
    targetWrist: opts?.wrist ? { ...opts.wrist } : { ...ASL_NEUTRAL_WRIST },
    shape,
    palm,
    baseHandMode: 'rest',
    hold: opts?.hold ?? 160,
    ease: 'smooth',
    nmf: { eyebrows: 'neutral', mouth: letter.toLowerCase(), headTilt: 'neutral' },
  };
}

/**
 * Canonical 26-letter ASL one-handed manual alphabet (A–Z).
 */
export const ASL_ALPHABET_POSES: Readonly<Record<string, BslHandPose>> = {
  A: makeAslLetter('A', 'thumb-up', 'out', 'Closed fist with thumb resting upright against the index side'),
  B: makeAslLetter('B', 'flat-closed', 'out', 'Four fingers upright and closed together, thumb tucked across palm'),
  C: makeAslLetter('C', 'c-shape', 'side', 'All fingers and thumb curved into an open C arc facing sideways'),
  D: makeAslLetter('D', 'point', 'out', 'Index finger points straight up while thumb touches curled middle fingertips'),
  E: makeAslLetter('E', 'claw', 'out', 'Fingertips curled downward resting neatly above the tucked thumb'),
  F: makeAslLetter('F', 'asl-f', 'out', 'Index and thumb form a crisp circle while middle, ring, and pinky spread upright'),
  G: makeAslLetter('G', 'point', 'in', 'Index finger and thumb point horizontally sideways toward centre', {
    tip: { x: 6, y: 4, z: 32 },
    knuckle: { x: 32, y: 10, z: 28 },
    wrist: { x: 56, y: 24, z: 20 },
  }),
  H: makeAslLetter('H', 'v', 'in', 'Index and middle fingers held together horizontally pointing sideways', {
    tip: { x: 6, y: 6, z: 32 },
    knuckle: { x: 32, y: 12, z: 28 },
    wrist: { x: 56, y: 26, z: 20 },
  }),
  I: makeAslLetter('I', 'asl-i', 'out', 'Pinky finger extended straight up from a closed fist'),
  J: makeAslLetter('J', 'asl-i', 'in', 'Pinky finger scoops downward and arcs inward tracing the letter J', {
    tip: { x: 20, y: 4, z: 34 },
    knuckle: { x: 34, y: 20, z: 26 },
    wrist: { x: 50, y: 46, z: 18 },
  }),
  K: makeAslLetter('K', 'asl-k', 'out', 'Index upright, middle angled forward, thumb tucked between index and middle'),
  L: makeAslLetter('L', 'point-l', 'out', 'Index straight up and thumb extended out forming a right-angle L'),
  M: makeAslLetter('M', 'asl-m', 'out', 'Three fingers draped neatly over the thumb tucked beneath the ring knuckle'),
  N: makeAslLetter('N', 'asl-n', 'out', 'Index and middle fingers draped over the thumb tucked beneath the middle knuckle'),
  O: makeAslLetter('O', 'pinch', 'side', 'All fingertips curved together to meet the thumb forming an O ring'),
  P: makeAslLetter('P', 'asl-k', 'down', 'K-hand rotated downward pointing index and middle forward-down', {
    tip: { x: 30, y: 34, z: 40 },
    knuckle: { x: 38, y: 16, z: 28 },
    wrist: { x: 50, y: 34, z: 14 },
  }),
  Q: makeAslLetter('Q', 'point-l', 'down', 'G-hand angled downward with index and thumb pointing down', {
    tip: { x: 28, y: 36, z: 38 },
    knuckle: { x: 38, y: 18, z: 28 },
    wrist: { x: 50, y: 34, z: 14 },
  }),
  R: makeAslLetter('R', 'asl-r', 'out', 'Index and middle fingers extended upright and crossed cleanly over each other'),
  S: makeAslLetter('S', 'fist', 'out', 'Tight fist with thumb folded across the front of the curled fingers'),
  T: makeAslLetter('T', 'asl-t', 'out', 'Fist with thumb peeking cleanly between the curled index and middle fingers'),
  U: makeAslLetter('U', 'v', 'out', 'Index and middle fingers upright and held neatly together'),
  V: makeAslLetter('V', 'v', 'out', 'Index and middle fingers extended upright and spread apart in a V'),
  W: makeAslLetter('W', 'asl-w', 'out', 'Index, middle, and ring fingers extended and splayed into a three-finger W'),
  X: makeAslLetter('X', 'asl-x', 'side', 'Index finger bent sharply into a hook while other fingers stay curled'),
  Y: makeAslLetter('Y', 'asl-y', 'out', 'Thumb and pinky extended wide while middle three fingers remain curled'),
  Z: makeAslLetter('Z', 'point', 'out', 'Index finger traces a crisp Z zig-zag in neutral space'),
};

/**
 * Returns one or more smooth 3D keyframe poses for an ASL manual letter.
 * Dynamic letters `J` (pinky scoop) and `Z` (index zig-zag) expand into multi-pose trajectories.
 */
export function getAslLetterPoses(rawLetter: string): BslHandPose[] {
  const char = (rawLetter || '').trim().toUpperCase();
  const base = ASL_ALPHABET_POSES[char];
  if (!base) return [];

  if (char === 'J') {
    return [
      makeAslLetter('J', 'asl-i', 'out', 'J start: pinky raised upright in neutral signing space', {
        tip: { x: 38, y: -16, z: 30 },
        knuckle: { x: 42, y: 12, z: 26 },
        wrist: { x: 50, y: 42, z: 20 },
        hold: 90,
      }),
      makeAslLetter('J', 'asl-i', 'in', 'J scoop: pinky arcs downward and twists inward to complete J', {
        tip: { x: 16, y: 8, z: 36 },
        knuckle: { x: 32, y: 22, z: 26 },
        wrist: { x: 48, y: 46, z: 18 },
        hold: 150,
      }),
    ];
  }

  if (char === 'Z') {
    return [
      makeAslLetter('Z', 'point', 'out', 'Z top bar: index sweeps right across top', {
        tip: { x: 18, y: -22, z: 34 },
        knuckle: { x: 30, y: 4, z: 28 },
        wrist: { x: 46, y: 36, z: 20 },
        hold: 70,
      }),
      makeAslLetter('Z', 'point', 'out', 'Z diagonal: index cuts down-left across neutral space', {
        tip: { x: 44, y: -20, z: 34 },
        knuckle: { x: 46, y: 6, z: 28 },
        wrist: { x: 54, y: 38, z: 20 },
        hold: 70,
      }),
      makeAslLetter('Z', 'point', 'out', 'Z bottom bar: index finishes sweeping right at base', {
        tip: { x: 42, y: 8, z: 36 },
        knuckle: { x: 48, y: 24, z: 28 },
        wrist: { x: 56, y: 48, z: 20 },
        hold: 130,
      }),
    ];
  }

  return [{ ...base }];
}
