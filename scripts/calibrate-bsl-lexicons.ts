/**
 * scripts/calibrate-bsl-lexicons.ts
 *
 * Closed-Loop Proprioceptive Self-Calibration Utility for BSL/Makaton & ASL Lexicons.
 * Measures every face-contact keyframe against the avatar's live rendered 2D/3D facial
 * landmarks (forehead, temple, brow, eye, nose, ear, cheek, lips, chin, neck), stamps
 * explicit `:anchor` metadata for live head-tracking, and solves exact inverse-perspective
 * 3D hand coordinates so fingers land accurately on the avatar's face.
 *
 * Usage:
 *   npx tsx scripts/calibrate-bsl-lexicons.ts --dry-run
 *   npx tsx scripts/calibrate-bsl-lexicons.ts --write
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseAstToCanonicalLexicon, serializeLexiconToAst } from '../src/surfaces/bsl/engine/bslAstCodec';
import { auditAndCalibrateLexicon, computeProjectedAvatarLandmarks } from '../src/surfaces/bsl/engine/bslAnatomy';

const shouldWrite = process.argv.includes('--write');

interface LexiconTarget {
  filePath: string;
  version: string;
  standard: string;
  title: string;
}

const TARGETS: LexiconTarget[] = [
  {
    filePath: path.resolve(process.cwd(), 'static/lexicons/bsl-signs.ast'),
    version: '1.1.0-PROPRIOCEPTIVE',
    standard: 'BANZSL',
    title: "St Joseph's BSL & Makaton Curriculum Lexicon",
  },
  {
    filePath: path.resolve(process.cwd(), 'static/lexicons/asl-signs.ast'),
    version: '1.1.0-PROPRIOCEPTIVE',
    standard: 'ASL-FRANCOSIGN',
    title: "St Joseph's ASL Curriculum Lexicon",
  },
];

const landmarks = computeProjectedAvatarLandmarks();
console.log('====================================================================');
console.log(' AVATAR ANATOMICAL PROPRIOCEPTION — LIVE RECEIVER POV LANDMARKS');
console.log('====================================================================');
for (const key of ['face-center', 'forehead', 'temple', 'brow', 'eye', 'nose', 'ear', 'cheek', 'lips', 'chin', 'neck'] as const) {
  const lm = landmarks[key];
  console.log(`  ${key.padEnd(12)} -> SVG (${lm.x.toFixed(1)}, ${lm.y.toFixed(1)})  [default z=${lm.defaultSigningZ}]`);
}

for (const target of TARGETS) {
  const raw = fs.readFileSync(target.filePath, 'utf8');
  const parsed = parseAstToCanonicalLexicon(raw);
  const { calibratedLexicon, summary } = auditAndCalibrateLexicon(parsed, { maxAllowedErrorPx: 6.5 });

  console.log('\n--------------------------------------------------------------------');
  console.log(` ${path.basename(target.filePath)} (${summary.totalSigns} signs)`);
  console.log('--------------------------------------------------------------------');
  console.log(`  Face-anchored keyframes detected : ${summary.faceAnchoredKeyframes}`);
  console.log(`  Keyframes calibrated (> 6.5 px)  : ${summary.adjustedKeyframes}`);
  console.log(`  Mean fingertip-to-face error     : ${summary.meanErrorBeforePx} px -> ${summary.meanErrorAfterPx} px`);
  console.log(`  Max  fingertip-to-face error     : ${summary.maxErrorBeforePx} px -> ${summary.maxErrorAfterPx} px`);

  const topChanges = summary.reports
    .filter((r) => r.adjusted)
    .sort((a, b) => b.beforeErrorPx - a.beforeErrorPx)
    .slice(0, 20);
  if (topChanges.length > 0) {
    console.log('  Top calibrated face-contact keyframes:');
    for (const r of topChanges) {
      console.log(
        `    - ${r.signWord.padEnd(16)} kf#${r.keyframeIndex + 1} [:${r.anchor.padEnd(8)}] ${String(r.beforeErrorPx).padStart(5)} px -> ${String(r.afterErrorPx).padStart(4)} px  (${r.label})`
      );
    }
  }

  if (shouldWrite) {
    const serialized = serializeLexiconToAst(calibratedLexicon, {
      version: target.version,
      standard: target.standard,
      title: target.title,
    });
    fs.writeFileSync(target.filePath, serialized, 'utf8');
    console.log(`  ✓ Wrote calibrated lexicon -> ${path.relative(process.cwd(), target.filePath)}`);
  }
}
