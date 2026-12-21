#!/usr/bin/env npx tsx
/**
 * scripts/audit-cartridges.ts
 * Best-Practice & Nano-Readability Audit for all canonical .ast cartridges in static/cartridges/.
 *
 * Checks every cartridge against:
 *   1. Balanced S-expression parentheses
 *   2. Required :id and :title metadata (plus :stage on :scene cartridges)
 *   3. Zero inline JS statements / arrow functions / DOM globals inside :expr
 *   4. Zero legacy SWF skill aliases (stage-timeline, wasd-mover, arrow-mover, hover-button)
 *   5. Zero deprecated direct crossword-* / match-* actions (use canonical skills / puzzle-*)
 *   6. Presence of a Nano-readable structured `;;` header comment block
 *   7. Deterministic .astb binary compilation on every :scene cartridge
 *
 * Usage:
 *   npx tsx scripts/audit-cartridges.ts              # Audit only (exits 1 on violations)
 *   npx tsx scripts/audit-cartridges.ts --fix-headers # Idempotently add structured ;; headers where missing
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  compileAstTextToBytecode,
  decompileBytecodeToScene,
  isAstBytecode,
} from '../src/utils/astBytecode';
import { auditCartridgeTargetsAndScripts } from '../src/engine/cartridgeVerifier';

const CARTRIDGES_DIR = path.resolve(process.cwd(), 'static/cartridges');
const FIX_HEADERS = process.argv.includes('--fix-headers');
const STRICT_TARGETS = process.argv.includes('--strict-targets');

const LEGACY_SKILL_RE = /:use-skill\s+"(stage-timeline|wasd-mover|arrow-mover|hover-button)"/;
const DEPRECATED_PUZZLE_ACT_RE = /:action\s+"(crossword-|match-)(select|move|input|backspace|check|hint|reveal|reset)"/;

function hasBalancedParens(src: string): boolean {
  let depth = 0;
  let inStr = false;
  let inComment = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inComment) {
      if (ch === '\n') inComment = false;
      continue;
    }
    if (inStr) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === '"') inStr = false;
      continue;
    }
    if (ch === ';') {
      inComment = true;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0 && !inStr;
}

/**
 * Strip single-quoted string literals inside an :expr="..." attribute before scanning
 * for banned JS keywords/arrows so prose like "Juliet's window." never false-positives.
 */
function findInlineJsInExpr(src: string): string[] {
  const hits: string[] = [];
  const exprRe = /:expr\s+"((?:\\.|[^"\\])*)"/g;
  const bannedRe = /\bvar\s+|\bfunction\b|=>|\bdocument\.|\bwindow\./;
  let m: RegExpExecArray | null;
  while ((m = exprRe.exec(src)) !== null) {
    const raw = m[1];
    const withoutSingleQuoted = raw.replace(/'(?:\\.|[^'\\])*'/g, "''");
    if (bannedRe.test(withoutSingleQuoted)) {
      hits.push(raw.slice(0, 96));
    }
  }
  return hits;
}

function extractAttr(src: string, key: string): string | null {
  const m = src.match(new RegExp(`:${key}\\s+"([^"]+)"`));
  return m ? m[1] : null;
}

function extractSkills(src: string): string[] {
  return [...src.matchAll(/:use-skill\s+"([^"]+)"/g)].map((m) => m[1]);
}

function extractEditableVars(src: string): string[] {
  const vars: string[] = [];
  const seen = new Set<string>();
  const re = /\(:var\s+:name\s+"([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    const name = m[1];
    if (!seen.has(name)) {
      seen.add(name);
      vars.push(name);
    }
  }
  return vars;
}

function buildStructuredHeader(fileName: string, src: string): string {
  const id = extractAttr(src, 'id') || fileName.replace(/\.ast$/i, '');
  const title = extractAttr(src, 'title') || id;
  const stage = extractAttr(src, 'stage') || 'GENERAL';
  const isData = /^\s*\(:cartridge\b/i.test(src);

  if (isData) {
    const subject = extractAttr(src, 'subject') || extractAttr(src, 'category') || 'Curriculum';
    const qCount = (src.match(/\(:q\b|\(topic\b/g) || []).length;
    return [
      `;; Cartridge: ${title} (${id})`,
      `;; Stage: ${stage} | Subject: ${subject} | Mode: Data`,
      `;; Remix: items=${qCount} | zero-js offline curriculum substrate`,
    ].join('\n');
  }

  const mode = extractAttr(src, 'type') || 'Sim';
  const skills = extractSkills(src);
  const hasGestures = /:gestures\b/.test(src);
  const skillSummary = skills.length
    ? skills.join(', ')
    : hasGestures
      ? 'declarative-gestures'
      : 'timeline-bindings';
  const vars = extractEditableVars(src);
  const varSummary =
    vars.length === 0
      ? 'none'
      : vars.length <= 6
        ? vars.join(', ')
        : `${vars.slice(0, 6).join(', ')} (+${vars.length - 6} more)`;
  const checkpoints = (src.match(/\(:checkpoint\b/g) || []).length;

  return [
    `;; Cartridge: ${title} (${id})`,
    `;; Stage: ${stage} | Mode: ${mode} | Skills: ${skillSummary}`,
    `;; Remix: vars=[${varSummary}] | checkpoints=${checkpoints} | zero-js .astb compatible`,
  ].join('\n');
}

function main() {
  const files = fs
    .readdirSync(CARTRIDGES_DIR)
    .filter((f) => f.endsWith('.ast'))
    .sort();

  let fixedCount = 0;
  let passed = 0;
  let failed = 0;
  const failures: string[] = [];
  const targetAdvisories: string[] = [];

  console.log(`=== Canonical Cartridge Best-Practice Audit (${files.length} cartridges) ===\n`);

  for (const file of files) {
    const fullPath = path.join(CARTRIDGES_DIR, file);
    let src = fs.readFileSync(fullPath, 'utf8');

    const hasTopHeader = /^\s*;;/.test(src);
    if (!hasTopHeader && FIX_HEADERS) {
      const header = buildStructuredHeader(file, src);
      src = `${header}\n${src}`;
      fs.writeFileSync(fullPath, src, 'utf8');
      fixedCount++;
    }

    const errs: string[] = [];
    const isScene = /^\s*(?:;[^\n]*\n\s*)*\(:scene\b/i.test(src);

    if (!hasBalancedParens(src)) errs.push('unbalanced parentheses');
    if (!extractAttr(src, 'id')) errs.push('missing :id');
    if (!extractAttr(src, 'title')) errs.push('missing :title');
    if (isScene && !extractAttr(src, 'stage')) errs.push('missing :stage');
    if (!/^\s*;;/.test(src)) errs.push('missing top-of-file ;; header comment');

    const jsHits = findInlineJsInExpr(src);
    if (jsHits.length > 0) errs.push(`inline JS in :expr (${jsHits[0]})`);

    const legacyMatch = src.match(LEGACY_SKILL_RE);
    if (legacyMatch) errs.push(`uses legacy skill alias "${legacyMatch[1]}"`);

    const oldPuzzleMatch = src.match(DEPRECATED_PUZZLE_ACT_RE);
    if (oldPuzzleMatch) errs.push(`uses deprecated puzzle action "${oldPuzzleMatch[1]}${oldPuzzleMatch[2]}"`);

    if (isScene) {
      try {
        const bytes = compileAstTextToBytecode(src, { completeBinary: true });
        if (!isAstBytecode(bytes)) {
          errs.push('did not compile to valid .astb');
        } else {
          const decoded = decompileBytecodeToScene(bytes);
          const svgPath = fullPath.replace(/\.ast$/i, '.svg');
          const svgText = fs.existsSync(svgPath) ? fs.readFileSync(svgPath, 'utf8') : '';
          const check = auditCartridgeTargetsAndScripts(decoded, svgText);
          for (const e of check.errors) {
            if (e.startsWith('Missing ') && !STRICT_TARGETS) {
              targetAdvisories.push(`  ⚠ ${file}: ${e}`);
            } else {
              errs.push(e);
            }
          }
        }
      } catch (e: any) {
        errs.push(`.astb compile error: ${e?.message || String(e)}`);
      }
    }

    if (errs.length > 0) {
      failed++;
      failures.push(`  ❌ ${file}: ${errs.join('; ')}`);
    } else {
      passed++;
    }
  }

  if (targetAdvisories.length > 0) {
    console.log(`SVG Target Cross-Check Advisories (${targetAdvisories.length}):`);
    for (const line of targetAdvisories) console.log(line);
  }

  if (FIX_HEADERS) {
    console.log(`Stamped Nano-readable ;; headers onto ${fixedCount} cartridge(s).`);
  }
  if (failures.length > 0) {
    console.error('\nViolations found:');
    for (const line of failures) console.error(line);
  }
  console.log(`\n=============================================================`);
  console.log(`Cartridge Audit: ${passed} / ${files.length} passed, ${failed} failed.`);
  console.log(`=============================================================`);

  if (failed > 0) process.exit(1);
}

main();
