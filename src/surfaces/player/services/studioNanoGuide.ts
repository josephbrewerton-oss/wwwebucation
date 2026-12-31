// src/services/studioNanoGuide.ts
/**
 * "Guide Me, Nano" — Lazy-Loaded Human-in-the-Loop On-Device Authoring Assistant
 *
 * Strictly lazy-imported on demand from Build & Lift Cartridge Studio (0 bytes on initial boot,
 * 0 external dependencies, 0 cloud calls). Powered solely by Chrome's built-in on-device
 * Gemini Nano (`window.LanguageModel`) with JSON Schema `responseConstraint` + defensive
 * JSON extraction/retry (mitigating Chromium Issue 576432037).
 *
 * Core Safety Invariant:
 *  - NEVER silently mutates the user's cartridge. Always returns staged `NanoProposalItem[]`
 *    diffs so the human author reviews, toggles checkboxes, and explicitly clicks Apply.
 *  - NEVER guesses names/facts for anonymous SVG IDs (e.g. `path412`, `rect_3`, `Region 5`)
 *    unless the human has already typed a meaningful label for that row.
 *
 * Modular Architecture (`src/services/nanoGuide/*`):
 *  - `types.ts`: Public types, batch defaults, and per-template UI hints
 *  - `helpers.ts`: LanguageModel detection, anonymous SVG guard, JSON repair & gap ordering
 *  - `mapAndSlides.ts`: Interactive Map & Slide Deck guides
 *  - `hotspotsAndQuiz.ts`: Hotspot Diagram & Scenario Quiz guides
 *  - `sortCrosswordStory.ts`: Drag-Match, Crossword & Storybook guides
 */

import type { AnySkillCartridgeSpec } from './skillCartridgeCompilers';
import {
  BUCKET_COLORS,
  getNanoGuideTemplateHint,
  type ApplyNanoProposalsOptions,
  type NanoFieldDiff,
  type NanoGuideMode,
  type NanoGuideResult,
  type NanoHardwareStatus,
  type NanoLanguageModelLike,
  type NanoLanguageModelSessionLike,
  type NanoProposalItem,
  type NanoTemplateHint,
  type RunStudioNanoGuideOptions,
} from './nanoGuide/types';
import {
  checkStudioNanoAvailability,
  cleanCrosswordWord,
  getNativeLanguageModelApi,
  isAnonymousSvgId,
} from './nanoGuide/helpers';
import { guideInteractiveMap, guideSlideDeck } from './nanoGuide/mapAndSlides';
import { guideHotspotDiagram, guideScenarioQuiz } from './nanoGuide/hotspotsAndQuiz';
import { guideCrossword, guideDragMatch, guideStorybook } from './nanoGuide/sortCrosswordStory';

export {
  getNanoGuideTemplateHint,
  getNativeLanguageModelApi,
  checkStudioNanoAvailability,
  isAnonymousSvgId,
  type NanoGuideMode,
  type NanoHardwareStatus,
  type NanoFieldDiff,
  type NanoProposalItem,
  type NanoGuideResult,
  type NanoLanguageModelSessionLike,
  type NanoLanguageModelLike,
  type RunStudioNanoGuideOptions,
  type ApplyNanoProposalsOptions,
  type NanoTemplateHint,
};

// ============================================================================
// PUBLIC ORCHESTRATOR & PURE HUMAN-APPROVAL APPLIER
// ============================================================================

export async function runStudioNanoGuide(options: RunStudioNanoGuideOptions): Promise<NanoGuideResult> {
  const { spec, mode, userPrompt = '', batchSize = 0, signal, onProgress, onProposal, lmOverride } = options;
  const hw = await checkStudioNanoAvailability(lmOverride);
  const lm = getNativeLanguageModelApi(lmOverride);
  if (!hw.available || !lm) {
    return {
      mode,
      kind: spec.kind,
      proposals: [],
      skippedAnonymousCount: 0,
      batchesRun: 0,
      aborted: false,
      summary: hw.message,
      warnings: [hw.message],
    };
  }

  try {
    switch (spec.kind) {
      case 'interactive-map':
        return await guideInteractiveMap(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'slide-deck':
        return await guideSlideDeck(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'hotspot-diagram':
        return await guideHotspotDiagram(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'scenario-quiz':
        return await guideScenarioQuiz(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'drag-bucket':
      case 'drag-order':
        return await guideDragMatch(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'crossword':
        return await guideCrossword(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'storybook':
        return await guideStorybook(lm, spec, mode, userPrompt, batchSize, signal, onProgress, onProposal);
      case 'basic-lab':
        return {
          mode,
          kind: spec.kind,
          proposals: [],
          skippedAnonymousCount: 0,
          batchesRun: 0,
          aborted: false,
          summary:
            'BBC / Classic BASIC programs can be authored directly in the editor or seeded from the built-in Starter Programs.',
          warnings: [],
        };
    }
  } catch (err: any) {
    if (err?.name === 'AbortError' || signal?.aborted) {
      return {
        mode,
        kind: spec.kind,
        proposals: [],
        skippedAnonymousCount: 0,
        batchesRun: 0,
        aborted: true,
        summary: 'Cancelled before completing.',
        warnings: [],
      };
    }
    throw err;
  }
}

/**
 * Pure, immutable-safe applier that merges ONLY human-approved proposals into a deep copy
 * of `spec`, leaving unchecked proposals completely untouched.
 */
export function applyStudioNanoProposals(
  spec: AnySkillCartridgeSpec,
  proposals: NanoProposalItem[],
  approvedIds: Set<string>,
  options: ApplyNanoProposalsOptions = {}
): { nextSpec: AnySkillCartridgeSpec; appliedCount: number } {
  const replaceExistingOnDraft = options.replaceExistingOnDraft !== false;
  const next: AnySkillCartridgeSpec = JSON.parse(JSON.stringify(spec));
  const selected = proposals.filter((p) => p.kind === next.kind && approvedIds.has(p.id));
  if (selected.length === 0) {
    return { nextSpec: next, appliedCount: 0 };
  }

  let appliedCount = 0;

  // 1. Apply metadata proposals
  for (const p of selected) {
    if (p.action !== 'meta') continue;
    if (typeof p.payload.title === 'string' && p.payload.title) {
      next.title = p.payload.title;
    }
    if (next.kind === 'interactive-map' && typeof p.payload.capitalLabel === 'string' && p.payload.capitalLabel) {
      next.capitalLabel = p.payload.capitalLabel;
    }
    if (next.kind === 'storybook' && typeof p.payload.focusSound === 'string' && p.payload.focusSound) {
      next.focusSound = p.payload.focusSound;
    }
    if (next.kind === 'drag-bucket' && Array.isArray(p.payload.zones) && p.payload.zones.length >= 2) {
      next.zones = p.payload.zones.map((z: any) => ({ ...z }));
    }
    appliedCount += 1;
  }

  // 2. Apply targeted 'update' proposals (enrich mode)
  for (const p of selected) {
    if (p.action !== 'update' || typeof p.targetIndex !== 'number') continue;
    const idx = p.targetIndex;
    switch (next.kind) {
      case 'interactive-map':
        if (next.regions[idx]) {
          next.regions[idx] = { ...next.regions[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
      case 'slide-deck':
        if (next.slides[idx]) {
          next.slides[idx] = { ...next.slides[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
      case 'hotspot-diagram':
        if (next.pins[idx]) {
          next.pins[idx] = { ...next.pins[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
      case 'scenario-quiz':
        if (next.questions[idx]) {
          next.questions[idx] = { ...next.questions[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
      case 'drag-bucket':
      case 'drag-order':
        if (next.items[idx]) {
          next.items[idx] = { ...next.items[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
      case 'crossword':
        if (next.words[idx]) {
          next.words[idx] = { ...next.words[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
      case 'storybook':
        if (next.pages[idx]) {
          next.pages[idx] = { ...next.pages[idx], ...p.payload };
          appliedCount += 1;
        }
        break;
    }
  }

  // 3. Apply 'add' proposals (draft mode)
  const adds = selected.filter((p) => p.action === 'add');
  if (adds.length > 0) {
    switch (next.kind) {
      case 'interactive-map': {
        const mapped = adds.map((p) => ({
          code: String(p.payload.code || 'R1'),
          name: String(p.payload.name || 'Region'),
          capital: String(p.payload.capital || ''),
          group: String(p.payload.group || 'Region'),
          fact: String(p.payload.fact || ''),
        }));
        next.regions = replaceExistingOnDraft ? mapped : [...next.regions, ...mapped];
        // When drafting a brand-new topic atlas without customSvg, clear stale csvData
        if (replaceExistingOnDraft && !next.customSvg) {
          next.csvData = '';
        }
        appliedCount += mapped.length;
        break;
      }
      case 'slide-deck': {
        const mapped = adds.map((p) => ({
          heading: String(p.payload.heading || 'Slide'),
          subtitle: String(p.payload.subtitle || ''),
          bullets: Array.isArray(p.payload.bullets) ? p.payload.bullets.map(String) : [],
          callout: String(p.payload.callout || ''),
          notes: String(p.payload.notes || ''),
          badge: String(p.payload.badge || ''),
        }));
        next.slides = replaceExistingOnDraft ? mapped : [...next.slides, ...mapped];
        appliedCount += mapped.length;
        break;
      }
      case 'hotspot-diagram': {
        const mapped = adds.map((p) => ({
          label: String(p.payload.label || 'Pin'),
          tag: String(p.payload.tag || ''),
          detail: String(p.payload.detail || ''),
          x: typeof p.payload.x === 'number' ? p.payload.x : undefined,
          y: typeof p.payload.y === 'number' ? p.payload.y : undefined,
        }));
        next.pins = replaceExistingOnDraft ? mapped : [...next.pins, ...mapped];
        appliedCount += mapped.length;
        break;
      }
      case 'scenario-quiz': {
        const mapped = adds.map((p) => ({
          situation: String(p.payload.situation || 'Scenario'),
          options: Array.isArray(p.payload.options) ? p.payload.options : [],
        }));
        next.questions = replaceExistingOnDraft ? mapped : [...next.questions, ...mapped];
        appliedCount += mapped.length;
        break;
      }
      case 'drag-bucket': {
        const validAccepts = new Set(next.zones.map((z) => z.accept));
        const fallbackAccept = next.zones[0]?.accept || 'group-1';
        const mapped = adds.map((p) => ({
          label: String(p.payload.label || 'Item'),
          group: validAccepts.has(String(p.payload.group || '')) ? String(p.payload.group) : fallbackAccept,
          hint: String(p.payload.hint || ''),
        }));
        next.items = replaceExistingOnDraft ? mapped : [...next.items, ...mapped];
        appliedCount += mapped.length;
        break;
      }
      case 'drag-order': {
        const baseItems = replaceExistingOnDraft ? [] : [...next.items];
        const combined = [
          ...baseItems,
          ...adds.map((p) => ({
            label: String(p.payload.label || 'Step'),
            group: 'step-1',
            hint: String(p.payload.hint || ''),
          })),
        ].slice(0, 6);
        next.items = combined.map((it, i) => ({ ...it, group: `step-${i + 1}` }));
        next.zones = next.items.map((_, i) => ({
          id: `slot-${i + 1}`,
          label: `Step ${i + 1}`,
          accept: `step-${i + 1}`,
          color: BUCKET_COLORS[i % BUCKET_COLORS.length],
        }));
        appliedCount += adds.length;
        break;
      }
      case 'crossword': {
        const mapped = adds
          .map((p) => ({
            word: cleanCrosswordWord(p.payload.word),
            clue: String(p.payload.clue || ''),
          }))
          .filter((w) => w.word.length >= 2);
        next.words = replaceExistingOnDraft ? mapped : [...next.words, ...mapped];
        appliedCount += mapped.length;
        break;
      }
      case 'storybook': {
        const mapped = adds.map((p) => ({
          heading: String(p.payload.heading || ''),
          text: String(p.payload.text || ''),
          emoji: String(p.payload.emoji || '📖'),
        }));
        next.pages = (replaceExistingOnDraft ? mapped : [...next.pages, ...mapped]).slice(0, 5);
        appliedCount += mapped.length;
        break;
      }
    }
  }

  return { nextSpec: next, appliedCount };
}
