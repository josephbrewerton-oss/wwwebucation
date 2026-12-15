#!/usr/bin/env node
/**
 * scripts/sync-gesture-profile.mjs
 *
 * Single-Source-of-Truth compiler for static/player/player-gestures.ast -> static/player/site-gestures-profile.js.
 * Strips S-expression comments and redundant whitespace while preserving quoted strings verbatim,
 * then injects the compacted offline/file:// fallback string between generated markers so
 * site-gestures-profile.js never drifts from player-gestures.ast.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const AST_PATH = path.join(ROOT, 'static', 'player', 'player-gestures.ast');
const PROFILE_PATH = path.join(ROOT, 'static', 'player', 'site-gestures-profile.js');

const START_MARKER = '// <GENERATED_PLAYER_GESTURES_AST_START>';
const END_MARKER = '// <GENERATED_PLAYER_GESTURES_AST_END>';

function compactSexp(source) {
  let out = '';
  let inQuote = false;
  let escape = false;
  let prevSpace = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inQuote) {
      out += ch;
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inQuote = false;
      prevSpace = false;
      continue;
    }
    if (ch === ';') {
      while (i < source.length && source[i] !== '\n') i++;
      if (!prevSpace && out.length > 0 && out[out.length - 1] !== '(') {
        out += ' ';
        prevSpace = true;
      }
      continue;
    }
    if (ch === '"') {
      inQuote = true;
      out += ch;
      prevSpace = false;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      if (!prevSpace && out.length > 0 && out[out.length - 1] !== '(') {
        out += ' ';
        prevSpace = true;
      }
      continue;
    }
    if (ch === ')' && prevSpace && out.endsWith(' ')) {
      out = out.slice(0, -1);
    }
    out += ch;
    prevSpace = false;
  }
  return out.trim();
}

const rawAst = fs.readFileSync(AST_PATH, 'utf8');
const compacted = compactSexp(rawAst);
const serialized = JSON.stringify(compacted);

const profileSrc = fs.readFileSync(PROFILE_PATH, 'utf8');
const startIdx = profileSrc.indexOf(START_MARKER);
const endIdx = profileSrc.indexOf(END_MARKER);

if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) {
  console.error('[sync-gesture-profile] Missing generated markers in static/player/site-gestures-profile.js');
  process.exit(1);
}

const replacement =
  `${START_MARKER}\n` +
  `  // Auto-synced from static/player/player-gestures.ast by scripts/sync-gesture-profile.mjs — DO NOT EDIT MANUALLY.\n` +
  `  const DEFAULT_PLAYER_GESTURES_AST = ${serialized};\n` +
  `  ${END_MARKER}`;

const nextSrc =
  profileSrc.slice(0, startIdx) +
  replacement +
  profileSrc.slice(endIdx + END_MARKER.length);

if (nextSrc !== profileSrc) {
  fs.writeFileSync(PROFILE_PATH, nextSrc, 'utf8');
  console.log(`[sync-gesture-profile] Synced player-gestures.ast (${rawAst.length} B -> ${compacted.length} B compact) into site-gestures-profile.js`);
} else {
  console.log(`[sync-gesture-profile] site-gestures-profile.js is already in sync (${compacted.length} B compact)`);
}
