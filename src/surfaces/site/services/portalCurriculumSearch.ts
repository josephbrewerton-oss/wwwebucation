// src/services/portalCurriculumSearch.ts
/**
 * St Joseph's Curriculum Portal — Unified Offline Curriculum Search Engine
 *
 * Strictly lazy-loaded on demand (0 bytes added to initial SPA boot bundle).
 * Grounds on-device Gemini Nano & WebMCP tools across all 83+ AST cartridges,
 * 587+ Practice Arena diagnostic questions, GCSE 6-mark exam questions & flashcards,
 * MFL phrases/phonics/verbs/etymology, and Catholic Life / Latin Mass prayers.
 */

import { getAllCartridges } from '../../../services/cartridgeStore';
import { validateStudentInput } from '../../../services/childSafetyFilter';
import { BUILTIN_DATA_CARTRIDGES } from '../../player/data/dataCartridges';
import { ALL_CURRICULUM_ROUTES } from '../curriculum/curriculumMesh';
import {
  GCSE_EXAM_QUESTIONS,
  CURATED_FLASHCARDS,
  UK_COMMAND_WORDS,
} from '../data/examRevisionData';
import {
  LANGUAGE_PHONEMES,
  VERB_CONJUGATIONS,
  IRREGULAR_VERBS,
  ETYMOLOGY_COGNATES,
  LANGUAGE_PHRASES,
} from '../data/languagesCurriculumData';
import { LATIN_PRAYERS_DATA } from '../data/catholic/latinPrayers';
import { CANONICAL_HOURS, MARIAN_ANTIPHONS } from '../data/catholic/liturgyOfTheHoursData';
import {
  EUCHARISTIC_RECEPTION_METHODS,
  OUR_FATHER_POSTURES,
  LITURGICAL_MYTHS,
} from '../data/catholic/liturgicalPosturesData';
import { CST_PRINCIPLES, SCHOOL_VIRTUES } from '../data/catholic/cstAndVirtues';
import { LITURGICAL_SEASONS } from '../data/catholic/liturgicalCalendar';

export type CurriculumSearchScope =
  | 'all'
  | 'cartridges'
  | 'practice'
  | 'revision'
  | 'languages'
  | 'catholic';

export interface CurriculumSearchHit {
  domain: 'cartridge' | 'practice' | 'revision' | 'language' | 'catholic';
  id: string;
  title: string;
  subtitle?: string;
  snippet: string;
  route: string;
  presetId?: string;
  score: number;
}

export interface CurriculumSearchResult {
  ok: boolean;
  query: string;
  scope: CurriculumSearchScope;
  totalMatched: number;
  hits: CurriculumSearchHit[];
  blockedBySafety?: boolean;
  safeMessage?: string;
}

function tokenize(input: string): string[] {
  return (input || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function scoreText(tokens: string[], fullQuery: string, primary: string, secondary = ''): number {
  const p = (primary || '').toLowerCase();
  const s = (secondary || '').toLowerCase();
  let score = 0;

  if (fullQuery.length >= 2) {
    if (p === fullQuery) score += 20;
    else if (p.includes(fullQuery)) score += 10;
    if (s.includes(fullQuery)) score += 5;
  }

  let matchedTokens = 0;
  for (const tok of tokens) {
    if (p.includes(tok)) {
      score += 4;
      matchedTokens++;
    } else if (s.includes(tok)) {
      score += 2;
      matchedTokens++;
    }
  }

  if (tokens.length > 1 && matchedTokens === tokens.length) {
    score += 6;
  }

  return score;
}

function trimSnippet(text: string, maxLen = 220): string {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

/**
 * Searches all major portal knowledge banks 100% offline with fail-closed child safeguarding.
 */
export function searchPortalCurriculum(
  rawQuery: string,
  scope: CurriculumSearchScope = 'all',
  limit = 10
): CurriculumSearchResult {
  const query = (rawQuery || '').trim().slice(0, 200);
  const clampedLimit = Math.max(1, Math.min(25, Number(limit) || 10));

  const safety = validateStudentInput(query);
  if (!safety.isSafe) {
    return {
      ok: false,
      query: '',
      scope,
      totalMatched: 0,
      hits: [],
      blockedBySafety: true,
      safeMessage: safety.safeReplacementText || 'Please ask a curriculum or learning question.',
    };
  }

  const fullQuery = query.toLowerCase();
  const tokens = tokenize(query);
  const hits: CurriculumSearchHit[] = [];

  const allow = (target: CurriculumSearchScope) => scope === 'all' || scope === target;

  // 1. All 83+ AST Cartridges
  if (allow('cartridges')) {
    for (const c of getAllCartridges()) {
      const primary = `${c.id} ${c.title}`;
      const secondary = `${c.stage || ''} ${c.category || ''} ${c.type || ''} ${(c.invariants || []).join(' ')}`;
      const score = fullQuery === 'all' ? 3 : scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'cartridge',
          id: c.id,
          title: c.title,
          subtitle: `${c.stage || 'Curriculum'} • ${c.category || 'Interactive'} (${c.type || 'Sim'})`,
          snippet: trimSnippet((c.invariants || []).slice(0, 2).join(' · ') || `Interactive AST cartridge (${c.id})`),
          route: `/player?preset=${encodeURIComponent(c.id)}`,
          presetId: c.id,
          score: score + 2, // Slight boost for interactive playable cartridges
        });
      }
    }
  }

  // 2. Practice Arena Diagnostic Questions (Data Cartridges + Curriculum Mesh)
  if (allow('practice')) {
    const seen = new Set<string>();
    for (const deck of BUILTIN_DATA_CARTRIDGES) {
      const questions = deck.dataPayload?.questions || [];
      for (const q of questions) {
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        const primary = `${deck.title} ${deck.subject} ${q.prompt}`;
        const secondary = `${deck.stage} ${q.explanation || ''} ${q.hint || ''} ${(q.options || []).join(' ')}`;
        const score = scoreText(tokens, fullQuery, primary, secondary);
        if (score > 0) {
          const correctOpt = q.options?.[q.answer] ?? '';
          hits.push({
            domain: 'practice',
            id: q.id,
            title: trimSnippet(q.prompt, 110),
            subtitle: `${deck.stage} • ${deck.subject} (${deck.title})`,
            snippet: trimSnippet(`Answer: ${correctOpt}. ${q.explanation || q.hint || ''}`),
            route: '/practice-lab',
            presetId: 'practice-arena',
            score,
          });
        }
      }
    }

    for (const route of ALL_CURRICULUM_ROUTES) {
      for (const q of route.questions || []) {
        if (seen.has(q.id)) continue;
        seen.add(q.id);
        const primary = `${route.topicTitle} ${route.subjectTitle} ${q.prompt}`;
        const secondary = `${route.stageTitle} ${q.explanation || ''} ${q.hint || ''}`;
        const score = scoreText(tokens, fullQuery, primary, secondary);
        if (score > 0) {
          const correctOpt = q.options?.[q.answerKey] ?? '';
          hits.push({
            domain: 'practice',
            id: q.id,
            title: trimSnippet(q.prompt, 110),
            subtitle: `${route.stageTitle} • ${route.subjectTitle} • ${route.topicTitle}`,
            snippet: trimSnippet(`Answer: ${correctOpt}. ${q.explanation || q.hint || ''}`),
            route: '/practice-lab',
            presetId: 'practice-arena',
            score,
          });
        }
      }
    }
  }

  // 3. GCSE Revision (6-Mark Questions, Flashcards, Command Words)
  if (allow('revision')) {
    for (const eq of GCSE_EXAM_QUESTIONS) {
      const primary = `${eq.subject} ${eq.topicTitle} ${eq.commandWord} ${eq.prompt}`;
      const secondary = `${eq.boards.join(' ')} ${eq.modelAnswer} ${eq.examinerTip}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'revision',
          id: eq.id,
          title: `${eq.subject}: ${eq.topicTitle} (${eq.marks} marks)`,
          subtitle: `${eq.boards.join('/')} • ${eq.commandWord}`,
          snippet: trimSnippet(`${eq.prompt} — Model: ${eq.modelAnswer}`),
          route: '/revision',
          presetId: eq.simPresetId,
          score: score + 1,
        });
      }
    }

    for (const fc of CURATED_FLASHCARDS) {
      const primary = `${fc.subject} ${fc.front}`;
      const secondary = `${fc.stage} ${fc.back} ${fc.clue || ''}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'revision',
          id: fc.id,
          title: trimSnippet(fc.front, 100),
          subtitle: `Flashcard • ${fc.stage} ${fc.subject}`,
          snippet: trimSnippet(fc.back),
          route: '/revision',
          score,
        });
      }
    }

    for (const cw of UK_COMMAND_WORDS) {
      const primary = `command word ${cw.word}`;
      const secondary = `${cw.meaning} ${cw.howToScoreFullMarks}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'revision',
          id: `cmd-${cw.word.toLowerCase()}`,
          title: `GCSE Command Word: ${cw.word}`,
          subtitle: 'AQA / Edexcel / OCR Exam Technique',
          snippet: trimSnippet(`${cw.meaning} Tip: ${cw.howToScoreFullMarks}`),
          route: '/revision',
          score,
        });
      }
    }
  }

  // 4. Modern Foreign Languages & Latin (Phrases, Phonics, Verbs, Etymology)
  if (allow('languages')) {
    for (const p of LANGUAGE_PHRASES) {
      const primary = `${p.theme} ${p.english} ${p.es} ${p.fr} ${p.la}`;
      const secondary = `${p.esPhonetic} ${p.frPhonetic} ${p.laPhonetic} ${p.grammarNote} spanish french latin phrase`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'language',
          id: p.id,
          title: `MFL Phrase (${p.theme}): "${p.english}"`,
          subtitle: `ES: ${p.es} | FR: ${p.fr}`,
          snippet: trimSnippet(`LA: ${p.la} — ${p.grammarNote}`),
          route: '/languages',
          presetId: 'languages',
          score: score + 1,
        });
      }
    }

    for (const ph of LANGUAGE_PHONEMES) {
      const primary = `${ph.langName} phoneme ${ph.grapheme} ${ph.soundExample}`;
      const secondary = `${ph.ipa} ${ph.mouthTip} ${ph.englishContrast} phonics`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'language',
          id: ph.id,
          title: `${ph.langName} Phonics: "${ph.grapheme}" (${ph.ipa})`,
          subtitle: `Example: ${ph.soundExample}`,
          snippet: trimSnippet(`${ph.mouthTip} ${ph.englishContrast}`),
          route: '/languages',
          presetId: 'languages',
          score,
        });
      }
    }

    for (const v of [...VERB_CONJUGATIONS, ...IRREGULAR_VERBS]) {
      const formSummary = v.forms.map((f) => `${f.pronoun} ${f.fullWord}`).join(', ');
      const primary = `${v.langName} verb ${v.infinitive} ${v.meaning}`;
      const secondary = `${v.conjugationGroup} ${v.proDropRule} ${formSummary}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'language',
          id: `verb-${v.lang}-${v.infinitive}`,
          title: `${v.langName} Verb: ${v.infinitive} (${v.meaning})`,
          subtitle: v.conjugationGroup,
          snippet: trimSnippet(`${formSummary}. ${v.proDropRule}`),
          route: '/languages',
          presetId: 'languages',
          score: score + 1,
        });
      }
    }

    for (const cog of ETYMOLOGY_COGNATES) {
      const primary = `etymology latin ${cog.latinRoot} ${cog.latinWord} ${cog.spanishWord} ${cog.frenchWord}`;
      const secondary = `${cog.rootMeaning} ${cog.englishAcademicWords.join(' ')} ${cog.historicalNote}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'language',
          id: `cog-${cog.latinWord}`,
          title: `Etymology: ${cog.latinRoot} (${cog.rootMeaning})`,
          subtitle: `LA ${cog.latinWord} → ES ${cog.spanishWord} / FR ${cog.frenchWord}`,
          snippet: trimSnippet(`English cognates: ${cog.englishAcademicWords.join(', ')}. ${cog.historicalNote}`),
          route: '/languages',
          presetId: 'languages',
          score,
        });
      }
    }
  }

  // 5. Catholic Life: Latin Prayers, Hours, Postures, CST & Liturgical Calendar
  if (allow('catholic')) {
    for (const pr of LATIN_PRAYERS_DATA) {
      const verseText = pr.verses.map((v) => `${v.latin} (${v.english})`).join(' ');
      const primary = `latin prayer ${pr.titleLatin} ${pr.titleEnglish} ${pr.category}`;
      const secondary = `${pr.liturgicalMoment} ${pr.sacredContext} ${verseText}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `prayer-${pr.id}`,
          title: `${pr.titleLatin} — ${pr.titleEnglish}`,
          subtitle: `${pr.category} • ${pr.liturgicalMoment}`,
          snippet: trimSnippet(`${pr.verses[0]?.latin || ''} — "${pr.verses[0]?.english || ''}" (${pr.sacredContext})`),
          route: '/catholic-life?tab=latin-prayers',
          presetId: 'latin-mass-prayers',
          score: score + 1,
        });
      }
    }

    for (const hr of CANONICAL_HOURS) {
      const primary = `liturgy hours breviary ${hr.latinName} ${hr.name}`;
      const secondary = `${hr.traditionalTime} ${hr.theologicalTheme} ${hr.gospelCanticle?.title || ''} ${hr.scripturalBiblicalEcho}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `hour-${hr.id}`,
          title: `Liturgy of the Hours: ${hr.name} (${hr.latinName})`,
          subtitle: hr.traditionalTime,
          snippet: trimSnippet(`${hr.theologicalTheme}`),
          route: '/catholic-life?tab=hours',
          presetId: 'liturgy-of-the-hours',
          score,
        });
      }
    }

    for (const ant of MARIAN_ANTIPHONS) {
      const primary = `marian antiphon ${ant.name} ${ant.season}`;
      const secondary = `${ant.latinText} ${ant.englishText} ${ant.spiritualMeaning}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `antiphon-${ant.id}`,
          title: `Marian Antiphon: ${ant.name}`,
          subtitle: ant.season,
          snippet: trimSnippet(`${ant.latinText} — ${ant.englishText}`),
          route: '/catholic-life?tab=hours',
          presetId: 'liturgy-of-the-hours',
          score,
        });
      }
    }

    for (const rm of EUCHARISTIC_RECEPTION_METHODS) {
      const primary = `liturgical posture mass communion ${rm.name} ${rm.latinOrGreekTerm}`;
      const secondary = `${rm.theologicalSignificance} ${rm.rubricalCitations.join(' ')} ${rm.ritesPracticed.join(' ')}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `posture-${rm.id}`,
          title: `Sacred Posture: ${rm.name}`,
          subtitle: rm.latinOrGreekTerm,
          snippet: trimSnippet(rm.theologicalSignificance),
          route: '/catholic-life?tab=postures',
          presetId: 'liturgical-postures',
          score,
        });
      }
    }

    for (const op of OUR_FATHER_POSTURES) {
      const primary = `liturgical posture our father ${op.name} ${op.term}`;
      const secondary = `${op.description} ${op.theologicalRationale} ${op.officialChurchGuidance}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `posture-${op.id}`,
          title: `Our Father Posture: ${op.name}`,
          subtitle: op.term,
          snippet: trimSnippet(op.officialChurchGuidance || op.description),
          route: '/catholic-life?tab=postures',
          presetId: 'liturgical-postures',
          score,
        });
      }
    }

    for (const myth of LITURGICAL_MYTHS) {
      const primary = `liturgical myth rubric ${myth.myth}`;
      const secondary = `${myth.explanation} ${myth.officialDoc} ${myth.verdict}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `myth-${myth.id}`,
          title: `Liturgical Fact Check: ${trimSnippet(myth.myth, 80)}`,
          subtitle: `${myth.verdict} • ${myth.officialDoc}`,
          snippet: trimSnippet(myth.explanation),
          route: '/catholic-life?tab=postures',
          presetId: 'liturgical-postures',
          score,
        });
      }
    }

    for (const c of CST_PRINCIPLES) {
      const primary = `catholic social teaching cst ${c.title} ${c.childTitle}`;
      const secondary = `${c.summary} ${c.scripture} ${c.schoolAction}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `cst-${c.id}`,
          title: `CST Principle: ${c.title}`,
          subtitle: c.childTitle,
          snippet: trimSnippet(`${c.summary} (${c.scripture})`),
          route: '/catholic-life?tab=cst',
          presetId: 'cst-virtues',
          score,
        });
      }
    }

    for (let vi = 0; vi < SCHOOL_VIRTUES.length; vi++) {
      const v = SCHOOL_VIRTUES[vi];
      const primary = `virtue ${v.name}`;
      const secondary = `${v.definition} ${v.patronExample} ${v.reflectionQuestion}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `virtue-${vi}`,
          title: `Catholic Virtue: ${v.name}`,
          subtitle: 'School Patron & Gospel Virtues',
          snippet: trimSnippet(`${v.definition} ${v.patronExample}`),
          route: '/catholic-life?tab=cst',
          presetId: 'cst-virtues',
          score,
        });
      }
    }

    for (const s of LITURGICAL_SEASONS) {
      const primary = `liturgical calendar season ${s.name} ${s.latinName} ${s.colorName}`;
      const secondary = `${s.theme} ${s.spiritualMeaning} ${s.duration} ${s.keyEvents.join(' ')}`;
      const score = scoreText(tokens, fullQuery, primary, secondary);
      if (score > 0) {
        hits.push({
          domain: 'catholic',
          id: `season-${s.id}`,
          title: `Liturgical Season: ${s.name} (${s.colorName})`,
          subtitle: `${s.duration} • ${s.theme}`,
          snippet: trimSnippet(s.spiritualMeaning),
          route: '/catholic-life?tab=calendar',
          presetId: 'liturgical-calendar',
          score,
        });
      }
    }
  }

  hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

  return {
    ok: true,
    query,
    scope,
    totalMatched: hits.length,
    hits: hits.slice(0, clampedLimit),
  };
}
