/**
 * src/components/bsl/bslModePresentation.ts
 *
 * Single source of truth for BSL / Makaton / ASL / Fingerspelling visual badges,
 * colors, borders, and standby HUD labels shared across the shell template,
 * live interpreter HUD, and Document Picture-in-Picture header.
 */

import type { BslGrammarMode } from '../../engine/bslSpatialMaps';

export interface BslModePresentation {
  isMakaton: boolean;
  isAsl: boolean;
  isAslSpell: boolean;
  isAnyAsl: boolean;
  isSpell: boolean;
  headerBadgeCompact: string;
  headerBadgeFull: string;
  modeBadge: string;
  accentColor: string;
  accentBorder: string;
  glossBg: string;
  classifierColor: string;
  standbyGloss: string;
  standbyNmf: string;
  standbyClassifier: string;
}

export function getBslModePresentation(mode: BslGrammarMode): BslModePresentation {
  const isMakaton = mode === 'makaton';
  const isAsl = mode === 'asl-natural';
  const isAslSpell = mode === 'asl-fingerspell';
  const isAnyAsl = isAsl || isAslSpell;
  const isSpell = mode === 'fingerspell';

  const accentColor = isMakaton
    ? '#34d399'
    : isAnyAsl
      ? '#818cf8'
      : isSpell
        ? '#fbbf24'
        : '#38bdf8';

  const accentBorder = isMakaton
    ? 'rgba(52,211,153,0.45)'
    : isAnyAsl
      ? 'rgba(129,140,248,0.5)'
      : isSpell
        ? 'rgba(251,191,36,0.45)'
        : 'rgba(56,189,248,0.45)';

  const glossBg = isMakaton
    ? 'rgba(5,150,105,0.9)'
    : isAnyAsl
      ? 'rgba(79,70,229,0.9)'
      : 'rgba(2,132,199,0.85)';

  const classifierColor = isMakaton ? '#34d399' : isAnyAsl ? '#818cf8' : '#a855f7';

  const headerBadgeCompact = isMakaton
    ? '🤝 MAKATON'
    : isAsl
      ? '🇺🇸 ASL'
      : isAslSpell
        ? '🇺🇸 A–Z'
        : isSpell
          ? '🔤 A–Z'
          : '🇬🇧 BSL L6';

  const headerBadgeFull = isMakaton
    ? '🤝 MAKATON (KEY WORD)'
    : isAsl
      ? '🇺🇸 ASL (AMERICAN OSV)'
      : isAslSpell
        ? '🇺🇸 ASL FINGERSPELL'
        : isSpell
          ? '🔤 FINGERSPELLING'
          : '🇬🇧 BSL LEVEL 6 (OSV)';

  const modeBadge = isMakaton
    ? 'MAKATON'
    : isAsl
      ? 'ASL'
      : isAslSpell
        ? 'ASL A–Z'
        : isSpell
          ? 'SPELLING'
          : 'BSL L6';

  const standbyGloss = isMakaton
    ? 'KEY WORD: READY'
    : isAnyAsl
      ? 'ASL GLOSS: READY'
      : 'GLOSS: READY';

  const standbyNmf = isMakaton
    ? 'Speech + Sign + Symbol (SVO)'
    : isAnyAsl
      ? 'ASL Topic-Comment • 1-Hand A–Z'
      : 'NMF: Neutral';

  const standbyClassifier = isMakaton ? 'SEN SVO' : isAnyAsl ? 'ASL OSV' : 'CL: NONE';

  return {
    isMakaton,
    isAsl,
    isAslSpell,
    isAnyAsl,
    isSpell,
    headerBadgeCompact,
    headerBadgeFull,
    modeBadge,
    accentColor,
    accentBorder,
    glossBg,
    classifierColor,
    standbyGloss,
    standbyNmf,
    standbyClassifier,
  };
}
