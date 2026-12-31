// src/data/oakCurriculumKnowledge.ts
// Lightweight Offline-First Curriculum Knowledge Coordinator (~2.5 KB gz)
// Lazily loads individual Key Stage packs (KS1–KS4) on demand and caches them in memory
// for instant synchronous lookups across the Tutor, Hypervisor, Lesson Sequencer, and Mesh.

import { findCustomTopicKnowledge } from '../services/curriculumPackStore';
import { CURRICULUM_TOPIC_INDEX } from './knowledge/topicIndex';
import type {
  CurriculumQuestion,
  CurriculumTopicEntry,
  CurriculumTopicIndexEntry,
  CurriculumTopicKnowledge,
  KeyStagePackId,
} from './knowledge/types';

export type {
  CurriculumQuestion,
  CurriculumTopicEntry,
  CurriculumTopicIndexEntry,
  CurriculumTopicKnowledge,
  KeyStagePackId,
};

const LOADED_STAGE_PACKS = new Map<KeyStagePackId, Record<string, CurriculumTopicKnowledge>>();
const INFLIGHT_STAGE_LOADS = new Map<KeyStagePackId, Promise<Record<string, CurriculumTopicKnowledge>>>();

const STOP_WORDS = new Set([
  'and',
  'within',
  'the',
  'of',
  'to',
  'in',
  'for',
  'with',
  'a',
  'an',
  'at',
  'by',
]);

function norm(s: string): string {
  return (s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function getTokens(str: string): string[] {
  return (str || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

export function resolveKeyStagePackId(stage: string): KeyStagePackId | null {
  const n = norm(stage);
  if (!n) return null;
  if (n.includes('ks1') || n === '1' || n.includes('stage-1') || n.includes('key-stage-1')) return 'ks1';
  if (n.includes('ks2') || n === '2' || n.includes('stage-2') || n.includes('key-stage-2')) return 'ks2';
  if (n.includes('ks3') || n === '3' || n.includes('stage-3') || n.includes('key-stage-3')) return 'ks3';
  if (
    n.includes('ks4') ||
    n === '4' ||
    n.includes('stage-4') ||
    n.includes('key-stage-4') ||
    n.includes('gcse')
  ) {
    return 'ks4';
  }
  return null;
}

export function isKeyStageKnowledgeLoaded(stageId: KeyStagePackId): boolean {
  return LOADED_STAGE_PACKS.has(stageId);
}

/**
 * Lazily loads a single Key Stage knowledge pack (KS1, KS2, KS3, or KS4)
 * with in-flight promise deduplication and in-memory caching.
 */
export async function loadKeyStageKnowledge(
  stageId: KeyStagePackId
): Promise<Record<string, CurriculumTopicKnowledge>> {
  const cached = LOADED_STAGE_PACKS.get(stageId);
  if (cached) return cached;

  const inflight = INFLIGHT_STAGE_LOADS.get(stageId);
  if (inflight) return inflight;

  const loader = (async () => {
    let pack: Record<string, CurriculumTopicKnowledge>;
    switch (stageId) {
      case 'ks1':
        pack = (await import('./knowledge/ks1')).KS1_CURRICULUM_KNOWLEDGE;
        break;
      case 'ks2':
        pack = (await import('./knowledge/ks2')).KS2_CURRICULUM_KNOWLEDGE;
        break;
      case 'ks3':
        pack = (await import('./knowledge/ks3')).KS3_CURRICULUM_KNOWLEDGE;
        break;
      case 'ks4':
        pack = (await import('./knowledge/ks4')).KS4_CURRICULUM_KNOWLEDGE;
        break;
    }
    LOADED_STAGE_PACKS.set(stageId, pack);
    INFLIGHT_STAGE_LOADS.delete(stageId);
    return pack;
  })();

  INFLIGHT_STAGE_LOADS.set(stageId, loader);
  return loader;
}

/**
 * Loads all 4 Key Stage packs in parallel (used by CLI exporters or explicit offline prefetch).
 */
export async function loadAllCurriculumKnowledge(): Promise<Record<string, CurriculumTopicKnowledge>> {
  const [ks1, ks2, ks3, ks4] = await Promise.all([
    loadKeyStageKnowledge('ks1'),
    loadKeyStageKnowledge('ks2'),
    loadKeyStageKnowledge('ks3'),
    loadKeyStageKnowledge('ks4'),
  ]);
  return { ...ks1, ...ks2, ...ks3, ...ks4 };
}

/**
 * Matches a (stage, subject, topic) query against the tiny static 90-topic metadata index
 * without importing any full Key Stage question bank.
 */
function matchCurriculumTopicIndex(
  stage: string,
  subject: string,
  topic: string
): CurriculumTopicIndexEntry | null {
  const normStage = norm(stage);
  const normSubject = norm(subject);
  const normTopic = norm(topic);
  const queryTopicTokens = getTokens(topic);

  // 1. Direct (stage + subject + topic) match
  for (const entry of CURRICULUM_TOPIC_INDEX) {
    const kStage = entry.stageId;
    const kSub = entry.subjectKey;
    const kTop = entry.topicKey;

    const stageMatch =
      normStage.includes(kStage) ||
      (kStage === 'ks1' && normStage.includes('1')) ||
      (kStage === 'ks2' && normStage.includes('2')) ||
      (kStage === 'ks3' && normStage.includes('3')) ||
      (kStage === 'ks4' && (normStage.includes('4') || normStage.includes('gcse')));

    const subjectMatch =
      normSubject.includes(kSub) ||
      kSub.includes(normSubject) ||
      (kSub === 'maths' &&
        (normSubject.includes('mat') || normSubject.includes('arith') || normSubject.includes('num'))) ||
      (kSub === 'science' &&
        (normSubject.includes('sci') ||
          normSubject.includes('phys') ||
          normSubject.includes('chem') ||
          normSubject.includes('bio'))) ||
      (kSub === 'history' && normSubject.includes('hist')) ||
      (kSub === 'geography' && normSubject.includes('geo')) ||
      (kSub === 'english' &&
        (normSubject.includes('eng') ||
          normSubject.includes('phon') ||
          normSubject.includes('read') ||
          normSubject.includes('writ'))) ||
      (kSub === 'computing' && (normSubject.includes('comp') || normSubject.includes('algo'))) ||
      (kSub.includes('relig') &&
        (normSubject.includes('relig') || normSubject.includes('cath') || normSubject.includes('faith'))) ||
      (kSub === 'mfl' &&
        (normSubject.includes('mfl') ||
          normSubject.includes('lang') ||
          normSubject.includes('french') ||
          normSubject.includes('spanish') ||
          normSubject.includes('latin')));

    const valNormTitle = norm(entry.title);
    const keyTopTokens = getTokens(kTop);
    const valTitleTokens = getTokens(entry.title);
    const combinedTokens = new Set([...keyTopTokens, ...valTitleTokens]);

    const directTokenOverlap =
      queryTopicTokens.length > 0 &&
      queryTopicTokens.every((t) => combinedTokens.has(t) || kTop.includes(t) || valNormTitle.includes(t));

    const majorTokenOverlap =
      queryTopicTokens.length >= 2 &&
      queryTopicTokens.filter((t) => combinedTokens.has(t) || kTop.includes(t) || valNormTitle.includes(t))
        .length >= 2;

    const topicMatch =
      normTopic.includes(kTop) ||
      kTop.includes(normTopic) ||
      valNormTitle.includes(normTopic) ||
      normTopic.includes(valNormTitle) ||
      entry.topicId === normTopic ||
      directTokenOverlap ||
      majorTokenOverlap;

    if (stageMatch && subjectMatch && topicMatch) {
      return entry;
    }
  }

  // 2. Fuzzy topic match across index if stage/subject omitted or slightly different
  for (const entry of CURRICULUM_TOPIC_INDEX) {
    const valTitleNorm = norm(entry.title);
    const valTitleTokens = getTokens(entry.title);
    const hasSignificantOverlap =
      queryTopicTokens.length >= 2 &&
      queryTopicTokens.filter((t) => valTitleTokens.includes(t) || valTitleNorm.includes(t)).length >= 2;

    if (
      valTitleNorm.includes(normTopic) ||
      normTopic.includes(valTitleNorm) ||
      entry.topicId === normTopic ||
      hasSignificantOverlap
    ) {
      return entry;
    }
  }

  return null;
}

/**
 * Primary async lookup: checks custom local packs first, resolves the exact Key Stage via
 * the lightweight static index, lazily loads ONLY that Key Stage pack, and returns the topic.
 */
export async function loadCurriculumKnowledge(
  stage: string,
  subject: string,
  topic: string
): Promise<CurriculumTopicKnowledge | null> {
  const customKnowledge = findCustomTopicKnowledge(stage, subject, topic);
  if (customKnowledge) {
    return customKnowledge;
  }

  const matched = matchCurriculumTopicIndex(stage, subject, topic);
  if (!matched) {
    return null;
  }

  const pack = await loadKeyStageKnowledge(matched.stageId);
  return pack[matched.key] || null;
}

/**
 * Synchronous cache-backed lookup for downstream helpers (LessonSequencer, MindSpaceEngine,
 * PromptASTPreParser) after the active Key Stage pack has been hydrated via `loadCurriculumKnowledge`
 * or `loadKeyStageKnowledge`.
 */
export function findCurriculumKnowledge(
  stage: string,
  subject: string,
  topic: string
): CurriculumTopicKnowledge | null {
  // 0. Check locally installed custom curriculum packs (overseas/school syllabi)
  const customKnowledge = findCustomTopicKnowledge(stage, subject, topic);
  if (customKnowledge) {
    return customKnowledge;
  }

  const matched = matchCurriculumTopicIndex(stage, subject, topic);
  if (!matched) {
    return null;
  }

  const pack = LOADED_STAGE_PACKS.get(matched.stageId);
  return pack?.[matched.key] || null;
}
