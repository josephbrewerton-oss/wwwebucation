// src/data/knowledge/types.ts
/**
 * Shared types for the modular Key Stage curriculum knowledge packs (KS1–KS4).
 */
export type KeyStagePackId = 'ks1' | 'ks2' | 'ks3' | 'ks4';

export interface CurriculumQuestion {
  id: string;
  prompt: string;
  options: string[];
  answerKey: number; // 0-indexed correct option in `options`
  hint: string;
  explanation: string;
}

export interface CurriculumTopicKnowledge {
  topicId: string;
  title: string;
  keyStage: string;
  subject: string;
  coreAxiom: string;
  cognitiveTrap: string;
  socraticPivot: string;
  hook: string;
  guidedStep: string;
  scaffoldHints: {
    level1: string; // Gentle real-world analogy
    level2: string; // Core curriculum rule
    level3: string; // Step-by-step demonstration
  };
  questions: CurriculumQuestion[];
}

export type CurriculumTopicEntry = CurriculumTopicKnowledge;

export interface CurriculumTopicIndexEntry {
  key: string;
  stageId: KeyStagePackId;
  subjectKey: string;
  topicKey: string;
  topicId: string;
  title: string;
}
