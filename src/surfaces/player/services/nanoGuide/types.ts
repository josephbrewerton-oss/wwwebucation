// src/services/nanoGuide/types.ts
/**
 * Shared types, batch-size constants, anonymous SVG ID regexes, and per-template
 * UI hints for "Guide Me, Nano" (on-device Gemini Nano authoring assistant).
 */

import type { AnySkillCartridgeSpec, SkillCartridgeKind } from '../skillCartridgeCompilers';

export type NanoGuideMode = 'enrich' | 'draft';

export interface NanoHardwareStatus {
  available: boolean;
  state: 'available' | 'downloadable' | 'downloading' | 'unavailable';
  message: string;
}

export interface NanoFieldDiff {
  field: string;
  label: string;
  before: string;
  after: string;
}

export interface NanoProposalItem {
  id: string;
  kind: SkillCartridgeKind;
  action: 'update' | 'add' | 'meta';
  /** Index in the spec's primary item array (for action === 'update') */
  targetIndex?: number;
  badge: string;
  title: string;
  reason?: string;
  diffs: NanoFieldDiff[];
  payload: Record<string, any>;
  defaultApproved: boolean;
}

export interface NanoGuideResult {
  mode: NanoGuideMode;
  kind: SkillCartridgeKind;
  proposals: NanoProposalItem[];
  skippedAnonymousCount: number;
  batchesRun: number;
  aborted: boolean;
  summary: string;
  warnings: string[];
}

export interface NanoLanguageModelSessionLike {
  prompt: (input: string, options?: { responseConstraint?: Record<string, any>; signal?: AbortSignal }) => Promise<string>;
  destroy?: () => void;
}

export interface NanoLanguageModelLike {
  availability?: (options?: Record<string, any>) => Promise<string>;
  capabilities?: () => Promise<{ available?: string }>;
  create: (options?: {
    systemPrompt?: string;
    initialPrompts?: Array<{ role: string; content: string }>;
    temperature?: number;
    topK?: number;
    signal?: AbortSignal;
  }) => Promise<NanoLanguageModelSessionLike>;
}

export interface RunStudioNanoGuideOptions {
  spec: AnySkillCartridgeSpec;
  mode: NanoGuideMode;
  userPrompt?: string;
  batchSize?: number;
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number, statusText: string) => void;
  /** Streams each staged proposal as soon as its item finishes so the UI updates live */
  onProposal?: (proposal: NanoProposalItem) => void;
  /** Optional dependency injection for headless unit tests */
  lmOverride?: NanoLanguageModelLike | null;
}

export interface ApplyNanoProposalsOptions {
  /** When applying 'draft' proposals, replace existing sample items with approved drafted items (default true) */
  replaceExistingOnDraft?: boolean;
}

export interface NanoTemplateHint {
  enrichLabel: string;
  draftLabel: string;
  enrichPlaceholder: string;
  draftPlaceholder: string;
}

export const DEFAULT_MAP_BATCH_SIZE = 1;
export const DEFAULT_SLIDE_BATCH_SIZE = 1;
export const DEFAULT_HOTSPOT_BATCH_SIZE = 1;
export const DEFAULT_QUIZ_BATCH_SIZE = 1;
export const DEFAULT_SORT_BATCH_SIZE = 1;
export const DEFAULT_CROSSWORD_BATCH_SIZE = 1;
export const DEFAULT_STORYBOOK_BATCH_SIZE = 1;

export const BUCKET_COLORS = ['#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#f43f5e', '#14b8a6'];

export const ANONYMOUS_ID_RE =
  /^(?:path|polygon|poly|polyline|rect|circle|ellipse|line|shape|layer|group|g|svg|obj|object|item|el|elem|element|node|clip|mask|use|id|region|area|zone|part|feature|vector|country|state|map)[\s_.:-]*\d+[a-z0-9_-]*$/i;
export const PURE_NUMBER_RE = /^#?\d+(?:[._-]\d+)*$/;
export const GENERIC_PLACEHOLDER_NAME_RE =
  /^(?:unnamed|untitled|new\s+(?:region|pin|item|slide|step)|region|shape|path|area)\s*\d*$/i;

export function getNanoGuideTemplateHint(kind: SkillCartridgeKind): NanoTemplateHint {
  switch (kind) {
    case 'interactive-map':
      return {
        enrichLabel: 'Fill & Correct Regions',
        draftLabel: 'Draft Atlas from Topic',
        enrichPlaceholder:
          'Optional guidance (e.g., "Africa sovereign nations, UN sub-regions, short KS3 geography facts")',
        draftPlaceholder:
          'Topic or notes (e.g., "10 countries in East & Southern Africa with capitals, sub-regions and geography facts")',
      };
    case 'slide-deck':
      return {
        enrichLabel: 'Polish Current Slides',
        draftLabel: 'Draft Deck from Topic',
        enrichPlaceholder:
          'Optional guidance (e.g., "Keep bullets under 12 words for Year 6 pupils; add teacher speaker notes")',
        draftPlaceholder:
          'Topic or rough notes (e.g., "5-slide briefing on the Water Cycle for KS2 with a classroom check question")',
      };
    case 'hotspot-diagram':
      return {
        enrichLabel: 'Expand & Check Pins',
        draftLabel: 'Draft Pins from Topic',
        enrichPlaceholder:
          'Optional guidance (e.g., "Add safety checks and clear 1-sentence inspection notes for each pin")',
        draftPlaceholder:
          'Topic or rough notes (e.g., "6 labeled parts of a flowering plant with clear KS2 explanations")',
      };
    case 'scenario-quiz':
      return {
        enrichLabel: 'Refine Scenarios & Feedback',
        draftLabel: 'Draft Scenarios from Topic',
        enrichPlaceholder:
          'Optional guidance (e.g., "Make wrong options realistic misconceptions and explain why each fails")',
        draftPlaceholder:
          'Topic or rough notes (e.g., "4 online safety decision scenarios for Year 5 pupils")',
      };
    case 'drag-bucket':
      return {
        enrichLabel: 'Check Bins & Fill Hints',
        draftLabel: 'Draft Categories & Cards',
        enrichPlaceholder:
          'Optional guidance (e.g., "Double-check each card belongs to the right bin and write gentle hints")',
        draftPlaceholder:
          'Topic or rough notes (e.g., "Sort 8 energy sources into Renewable vs Non-Renewable with hints")',
      };
    case 'drag-order':
      return {
        enrichLabel: 'Polish Steps & Hints',
        draftLabel: 'Draft Sequence from Topic',
        enrichPlaceholder:
          'Optional guidance (e.g., "Make each step start with an action verb and add a clue for why it comes next")',
        draftPlaceholder:
          'Topic or rough notes (e.g., "5 ordered steps for safely lighting a Bunsen burner in a science lab")',
      };
    case 'crossword':
      return {
        enrichLabel: 'Fill & Tighten Clues',
        draftLabel: 'Draft Words & Clues',
        enrichPlaceholder:
          'Optional guidance (e.g., "Write concise KS2 clues without using the answer word")',
        draftPlaceholder:
          'Topic or word list (e.g., "8 Roman Britain vocabulary words with short clues for Year 4")',
      };
    case 'storybook':
      return {
        enrichLabel: 'Polish Decodable Pages',
        draftLabel: 'Draft 5-Page Reader',
        enrichPlaceholder:
          'Optional guidance (e.g., "Keep sentences short and decodable with plenty of focus-sound words")',
        draftPlaceholder:
          'Focus sound & story idea (e.g., "5-page phonics reader focusing on the /sh/ sound about a ship in a bay")',
      };
    case 'basic-lab':
      return {
        enrichLabel: 'Review BASIC Listing',
        draftLabel: 'Use Starter BASIC Programs',
        enrichPlaceholder:
          'Edit BBC BASIC II or Classic BASIC lines directly in the editor or pick a starter program.',
        draftPlaceholder:
          'Load a starter program (Vector Spirograph, MODE 7 Teletext, INPUT Quiz, or Sine Plot) in the editor.',
      };
  }
}
