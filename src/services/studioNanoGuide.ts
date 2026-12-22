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
 */

import type {
  AnySkillCartridgeSpec,
  CrosswordCartridgeSpec,
  DragMatchCartridgeSpec,
  HotspotDiagramCartridgeSpec,
  InteractiveMapCartridgeSpec,
  InteractiveMapRegionInput,
  ScenarioQuizCartridgeSpec,
  SkillCartridgeKind,
  SlideDeckCartridgeSpec,
  StorybookCartridgeSpec,
} from './skillCartridgeCompilers';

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

const DEFAULT_MAP_BATCH_SIZE = 6;
const DEFAULT_SLIDE_BATCH_SIZE = 4;
const DEFAULT_HOTSPOT_BATCH_SIZE = 6;
const DEFAULT_QUIZ_BATCH_SIZE = 3;
const DEFAULT_SORT_BATCH_SIZE = 8;
const DEFAULT_CROSSWORD_BATCH_SIZE = 8;

const BUCKET_COLORS = ['#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#f43f5e', '#14b8a6'];

const ANONYMOUS_ID_RE =
  /^(?:path|polygon|poly|polyline|rect|circle|ellipse|line|shape|layer|group|g|svg|obj|object|item|el|elem|element|node|clip|mask|use|id|region|area|zone|part|feature|vector|country|state|map)[\s_.:-]*\d+[a-z0-9_-]*$/i;
const PURE_NUMBER_RE = /^#?\d+(?:[._-]\d+)*$/;
const GENERIC_PLACEHOLDER_NAME_RE = /^(?:unnamed|untitled|new\s+(?:region|pin|item|slide|step)|region|shape|path|area)\s*\d*$/i;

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
  }
}

export function getNativeLanguageModelApi(override?: NanoLanguageModelLike | null): NanoLanguageModelLike | null {
  if (override !== undefined) return override;
  if (typeof self !== 'undefined' && (self as any).LanguageModel) {
    return (self as any).LanguageModel as NanoLanguageModelLike;
  }
  if (typeof window !== 'undefined' && (window as any).LanguageModel) {
    return (window as any).LanguageModel as NanoLanguageModelLike;
  }
  return null;
}

export async function checkStudioNanoAvailability(
  lmOverride?: NanoLanguageModelLike | null
): Promise<NanoHardwareStatus> {
  const lm = getNativeLanguageModelApi(lmOverride);
  if (!lm) {
    return {
      available: false,
      state: 'unavailable',
      message:
        'Eco Mode / No on-device Gemini Nano detected. Enable Chrome Built-in AI in Settings (or chrome://on-device-internals) to unlock Guide Me, Nano. Studio remains 100% functional offline without AI.',
    };
  }
  try {
    let raw = 'unavailable';
    if (typeof lm.availability === 'function') {
      raw = String(await lm.availability()).toLowerCase();
    } else if (typeof lm.capabilities === 'function') {
      const cap = await lm.capabilities();
      raw = String(cap?.available || 'unavailable').toLowerCase();
    }
    if (raw === 'available' || raw === 'readily') {
      return {
        available: true,
        state: 'available',
        message: 'On-device Gemini Nano ready (100% local · 0 cloud calls · human approves every change).',
      };
    }
    if (raw === 'downloading') {
      return {
        available: false,
        state: 'downloading',
        message:
          'Gemini Nano model weights are currently downloading in Chrome. Check chrome://on-device-internals and retry once ready.',
      };
    }
    if (raw === 'downloadable' || raw === 'after-download') {
      return {
        available: true,
        state: 'downloadable',
        message:
          'Gemini Nano is downloadable on this device. Clicking "Ask Nano" will trigger Chrome’s local model download (0 cloud inference).',
      };
    }
    return {
      available: false,
      state: 'unavailable',
      message:
        'On-device Gemini Nano is currently unavailable on this browser/hardware (Eco fallback active). Check Settings -> Browser AI Hardware for setup steps.',
    };
  } catch (err: any) {
    return {
      available: false,
      state: 'unavailable',
      message: `Could not query Chrome LanguageModel (${cleanStr(err?.message || 'unavailable', 80)}). Studio remains fully usable in Eco Mode.`,
    };
  }
}

/**
 * Detects generic/uninformative auto-generated SVG shape IDs (like `path412`, `polygon_7`,
 * `rect-12`, `region 3`) so Nano never hallucinates a country or organ name for an unnamed shape.
 * If the human HAS typed a meaningful name (e.g. `name = "Lesotho"` on `svgId = "path412"`),
 * this returns `false` so Nano can help fill in its capital/group/fact.
 */
export function isAnonymousSvgId(svgId?: string, name?: string, code?: string): boolean {
  const cleanName = cleanStr(name || '', 80);
  const cleanId = cleanStr(svgId || '', 80);
  const cleanCode = cleanStr(code || '', 24);

  const looksGeneric = (val: string): boolean => {
    if (!val) return true;
    const trimmed = val.trim();
    if (!trimmed) return true;
    if (PURE_NUMBER_RE.test(trimmed)) return true;
    if (ANONYMOUS_ID_RE.test(trimmed)) return true;
    if (GENERIC_PLACEHOLDER_NAME_RE.test(trimmed)) return true;
    // Also detect "Path 412" / "Polygon 8" / "Shape 12" generated by humanizeSvgId
    const compact = trimmed.replace(/\s+/g, '');
    if (ANONYMOUS_ID_RE.test(compact)) return true;
    return false;
  };

  // If the human already entered a meaningful non-generic name, never treat as anonymous
  if (cleanName && !looksGeneric(cleanName)) {
    return false;
  }
  // If svgId is informative (e.g. "EG", "ZA", "south_africa", "madagascar"), not anonymous
  if (cleanId && !looksGeneric(cleanId)) {
    return false;
  }
  // If code is informative (e.g. "EG", "NG", "KE", not "R1"/"P4"), not anonymous
  if (cleanCode && !looksGeneric(cleanCode) && !/^[RP]\d+$/i.test(cleanCode)) {
    return false;
  }
  return true;
}

function cleanStr(raw: unknown, maxLen = 160): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function cleanCrosswordWord(raw: unknown): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 14);
}

function normalizeCompare(v: string | undefined): string {
  return cleanStr(v || '', 240).toLowerCase();
}

function extractJsonObject(rawText: string): any {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('Empty response from Gemini Nano.');

  // Strip optional markdown code fences (```json ... ```)
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(unfenced);
  } catch {
    // Attempt balanced outer object extraction
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(unfenced.slice(start, end + 1));
    }
    throw new Error('Malformed JSON returned by on-device model.');
  }
}

function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const err = new Error('Cancelled by user.');
    err.name = 'AbortError';
    throw err;
  }
}

async function promptNanoStructured<T>(
  lm: NanoLanguageModelLike,
  systemPrompt: string,
  userMessage: string,
  responseSchema: Record<string, any>,
  signal?: AbortSignal
): Promise<T> {
  checkAborted(signal);
  let session: NanoLanguageModelSessionLike | null = null;
  try {
    session = await lm.create({
      systemPrompt,
      temperature: 0.2,
      topK: 8,
      signal,
    });

    const invoke = async (promptText: string, useConstraint: boolean): Promise<string> => {
      checkAborted(signal);
      if (useConstraint) {
        try {
          return await session!.prompt(promptText, { responseConstraint: responseSchema, signal });
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) throw err;
          // Some Chromium builds reject complex responseConstraint schemas — retry without constraint
          return await session!.prompt(
            `${promptText}\n\nReturn ONLY a single valid JSON object matching the requested keys. No markdown fences or prose.`,
            { signal }
          );
        }
      }
      return await session!.prompt(promptText, { signal });
    };

    // Attempt 1 with JSON Schema constraint
    const firstRaw = await invoke(userMessage, true);
    try {
      return extractJsonObject(firstRaw) as T;
    } catch {
      // Chromium Issue 576432037 safeguard: 1 strict JSON repair retry
      checkAborted(signal);
      const retryRaw = await invoke(
        `${userMessage}\n\nIMPORTANT: Your previous output was not valid JSON. Output ONLY a single strict JSON object with double-quoted keys and no extra text.`,
        true
      );
      return extractJsonObject(retryRaw) as T;
    }
  } finally {
    try {
      session?.destroy?.();
    } catch {
      // ignore session teardown errors
    }
  }
}

function chunkArray<T>(arr: T[], size: number): T[][] {
  const safeSize = Math.max(1, Math.min(20, Math.floor(size) || 1));
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += safeSize) {
    out.push(arr.slice(i, i + safeSize));
  }
  return out;
}

// ============================================================================
// 1. INTERACTIVE MAP (Atlas & BYO-SVG)
// ============================================================================

const MAP_ENRICH_SCHEMA = {
  type: 'object',
  properties: {
    updates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          name: { type: 'string' },
          capital: { type: 'string' },
          group: { type: 'string' },
          fact: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['idx', 'name', 'capital', 'group', 'fact'],
      },
    },
  },
  required: ['updates'],
};

const MAP_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    capitalLabel: { type: 'string' },
    regions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          name: { type: 'string' },
          capital: { type: 'string' },
          group: { type: 'string' },
          fact: { type: 'string' },
        },
        required: ['code', 'name', 'capital', 'group', 'fact'],
      },
    },
  },
  required: ['regions'],
};

async function guideInteractiveMap(
  lm: NanoLanguageModelLike,
  spec: InteractiveMapCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let skippedAnonymousCount = 0;
  let batchesRun = 0;
  let aborted = false;

  const capitalLabel = cleanStr(spec.capitalLabel || 'Capital', 28) || 'Capital';

  if (mode === 'enrich') {
    const eligible: Array<{ idx: number; reg: InteractiveMapRegionInput }> = [];
    spec.regions.forEach((reg, idx) => {
      if (reg.excluded) return;
      if (isAnonymousSvgId(reg.svgId, reg.name, reg.code)) {
        skippedAnonymousCount += 1;
        return;
      }
      eligible.push({ idx, reg });
    });

    if (skippedAnonymousCount > 0) {
      warnings.push(
        `Skipped ${skippedAnonymousCount} unnamed generic SVG shape(s) (e.g. path123) so Nano never guesses blindly. Click any skipped shape on the map to name it first.`
      );
    }

    if (eligible.length === 0) {
      return {
        mode,
        kind: 'interactive-map',
        proposals: [],
        skippedAnonymousCount,
        batchesRun: 0,
        aborted: false,
        summary:
          skippedAnonymousCount > 0
            ? `No named regions to enrich (${skippedAnonymousCount} generic SVG shape(s) skipped). Name a few shapes or switch to Draft mode.`
            : 'No active regions found to enrich.',
        warnings,
      };
    }

    const batches = chunkArray(eligible, batchSize || DEFAULT_MAP_BATCH_SIZE);
    const systemPrompt =
      'You are a careful geography & educational data assistant running on-device inside Lumina Cartridge Studio. ' +
      'Verify and enrich map region rows. Expand ISO/abbreviated IDs (like EG -> Egypt, ZA -> South Africa, CD -> Democratic Republic of the Congo) into accurate full names, fill missing capitals/groups/short facts, and fix factual mistakes (e.g. outdated capitals like Lagos -> Abuja). ' +
      'Keep facts concise (under 140 chars), accurate, and classroom-friendly. Never invent facts for unknown codes — if genuinely unsure, keep the existing value unchanged. Return strict JSON only.';

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      onProgress?.(b, batches.length, `Checking regions batch ${b + 1} of ${batches.length} (${batch.length} items)…`);

      const compactInput = batch.map(({ idx, reg }) => ({
        idx,
        svgId: reg.svgId || '',
        code: reg.code || '',
        name: reg.name || '',
        capital: reg.capital || '',
        group: reg.group || '',
        fact: reg.fact || '',
      }));

      const prompt = [
        `Map title: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}" | Secondary field label: "${capitalLabel}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        `Inspect these ${batch.length} regions and return JSON { "updates": [ { "idx", "name", "capital", "group", "fact", "reason" } ] } with corrected/completed values for each idx:`,
        JSON.stringify(compactInput),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ updates?: any[] }>(
          lm,
          systemPrompt,
          prompt,
          MAP_ENRICH_SCHEMA,
          signal
        );
        batchesRun += 1;
        const byIdx = new Map(batch.map((item) => [item.idx, item.reg]));
        const updates = Array.isArray(parsed?.updates) ? parsed.updates : [];

        for (const item of updates) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;

          const nextName = cleanStr(item?.name || orig.name, 64) || orig.name;
          const nextCapital = cleanStr(item?.capital ?? orig.capital ?? '', 48);
          const nextGroup = cleanStr(item?.group ?? orig.group ?? '', 36);
          const nextFact = cleanStr(item?.fact ?? orig.fact ?? '', 170);
          const reason = cleanStr(item?.reason || '', 110);

          const diffs: NanoFieldDiff[] = [];
          const patch: Partial<InteractiveMapRegionInput> = {};

          if (nextName && normalizeCompare(nextName) !== normalizeCompare(orig.name)) {
            diffs.push({ field: 'name', label: 'Name', before: orig.name || '(blank)', after: nextName });
            patch.name = nextName;
          }
          if (nextCapital && normalizeCompare(nextCapital) !== normalizeCompare(orig.capital)) {
            diffs.push({
              field: 'capital',
              label: capitalLabel,
              before: orig.capital || '(blank)',
              after: nextCapital,
            });
            patch.capital = nextCapital;
          }
          if (nextGroup && normalizeCompare(nextGroup) !== normalizeCompare(orig.group)) {
            diffs.push({ field: 'group', label: 'Group', before: orig.group || '(blank)', after: nextGroup });
            patch.group = nextGroup;
          }
          if (nextFact && normalizeCompare(nextFact) !== normalizeCompare(orig.fact)) {
            diffs.push({ field: 'fact', label: 'Fact', before: orig.fact || '(blank)', after: nextFact });
            patch.fact = nextFact;
          }

          if (diffs.length > 0) {
            const badge = cleanStr(orig.svgId || orig.code || `#${idx + 1}`, 16).toUpperCase();
            proposals.push({
              id: `map-upd-${idx}`,
              kind: 'interactive-map',
              action: 'update',
              targetIndex: idx,
              badge,
              title: `${nextName}${orig.name && normalizeCompare(orig.name) !== normalizeCompare(nextName) ? ` (was "${orig.name}")` : ''}`,
              reason: reason || `Suggested ${diffs.length} field update${diffs.length === 1 ? '' : 's'}`,
              diffs,
              payload: patch,
              defaultApproved: true,
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        warnings.push(`Batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }

    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
    return {
      mode,
      kind: 'interactive-map',
      proposals,
      skippedAnonymousCount,
      batchesRun,
      aborted,
      summary:
        proposals.length > 0
          ? `Prepared ${proposals.length} region suggestion${proposals.length === 1 ? '' : 's'} across ${batchesRun} batch${batchesRun === 1 ? '' : 'es'}. Review & tick items to apply.`
          : 'All inspected regions already look complete — no edits proposed.',
      warnings,
    };
  }

  // Draft mode for interactive-map
  onProgress?.(0, 1, 'Drafting atlas regions on-device…');
  const systemPrompt =
    'You draft structured educational atlas datasets on-device for Lumina Cartridge Studio. Return strict JSON with 6 to 10 accurate regions (2-4 char code, name, capital/key item, group/sub-region, concise classroom fact).';
  const prompt = [
    `Current title: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}".`,
    `Topic / Notes: ${cleanStr(userPrompt || spec.title, 600)}`,
    'Return JSON: { "title": "...", "capitalLabel": "Capital", "regions": [ { "code", "name", "capital", "group", "fact" } ] }.',
  ].join('\n');

  const parsed = await promptNanoStructured<{ title?: string; capitalLabel?: string; regions?: any[] }>(
    lm,
    systemPrompt,
    prompt,
    MAP_DRAFT_SCHEMA,
    signal
  );
  batchesRun = 1;

  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    const nextTitle = cleanStr(parsed.title, 72);
    const nextCapLabel = cleanStr(parsed.capitalLabel || capitalLabel, 28);
    const metaDiffs: NanoFieldDiff[] = [
      { field: 'title', label: 'Cartridge Title', before: spec.title, after: nextTitle },
    ];
    if (nextCapLabel && normalizeCompare(nextCapLabel) !== normalizeCompare(capitalLabel)) {
      metaDiffs.push({ field: 'capitalLabel', label: 'Secondary Field Label', before: capitalLabel, after: nextCapLabel });
    }
    proposals.push({
      id: 'map-meta-0',
      kind: 'interactive-map',
      action: 'meta',
      badge: 'META',
      title: `Title: ${nextTitle}`,
      diffs: metaDiffs,
      payload: { title: nextTitle, capitalLabel: nextCapLabel },
      defaultApproved: true,
    });
  }

  const regions = Array.isArray(parsed?.regions) ? parsed.regions.slice(0, 16) : [];
  regions.forEach((r, i) => {
    const name = cleanStr(r?.name, 64);
    if (!name) return;
    const code = cleanStr(r?.code || name.slice(0, 2), 6).toUpperCase().replace(/[^A-Z0-9-]/g, '') || `R${i + 1}`;
    const capital = cleanStr(r?.capital, 48);
    const group = cleanStr(r?.group || 'Region', 36);
    const fact = cleanStr(r?.fact, 170);
    proposals.push({
      id: `map-draft-${i}`,
      kind: 'interactive-map',
      action: 'add',
      badge: code,
      title: name,
      diffs: [
        { field: 'name', label: 'Name', before: '(new)', after: name },
        ...(capital ? [{ field: 'capital', label: capitalLabel, before: '(new)', after: capital }] : []),
        ...(group ? [{ field: 'group', label: 'Group', before: '(new)', after: group }] : []),
        ...(fact ? [{ field: 'fact', label: 'Fact', before: '(new)', after: fact }] : []),
      ],
      payload: { code, name, capital, group, fact },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: 'interactive-map',
    proposals,
    skippedAnonymousCount: 0,
    batchesRun,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable item${proposals.length === 1 ? '' : 's'}. Uncheck any you wish to skip before applying.`,
    warnings,
  };
}

// ============================================================================
// 2. SLIDE DECK
// ============================================================================

const SLIDE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    slides: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          heading: { type: 'string' },
          subtitle: { type: 'string' },
          bullets: { type: 'array', items: { type: 'string' } },
          callout: { type: 'string' },
          notes: { type: 'string' },
          badge: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['heading', 'bullets'],
      },
    },
  },
  required: ['slides'],
};

async function guideSlideDeck(
  lm: NanoLanguageModelLike,
  spec: SlideDeckCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;

  if (mode === 'enrich') {
    const indexed = spec.slides.map((s, idx) => ({ idx, slide: s }));
    const batches = chunkArray(indexed, batchSize || DEFAULT_SLIDE_BATCH_SIZE);
    const systemPrompt =
      'You polish educational slide decks on-device for Lumina Cartridge Studio. Improve clarity, fill missing callouts or speaker notes, keep 2-4 crisp bullets per slide (max 90 chars each), and fix factual errors. Return strict JSON only.';

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      onProgress?.(b, batches.length, `Polishing slides batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Deck title: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "slides": [ { "idx", "heading", "subtitle", "bullets": [...], "callout", "notes", "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, slide }) => ({ idx, ...slide }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ slides?: any[] }>(lm, systemPrompt, prompt, SLIDE_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.slide]));
        for (const item of Array.isArray(parsed?.slides) ? parsed.slides : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const heading = cleanStr(item?.heading || orig.heading, 68) || orig.heading;
          const subtitle = cleanStr(item?.subtitle ?? orig.subtitle ?? '', 84);
          const bullets = (Array.isArray(item?.bullets) ? item.bullets : orig.bullets)
            .map((b: unknown) => cleanStr(b, 110))
            .filter(Boolean)
            .slice(0, 4);
          const callout = cleanStr(item?.callout ?? orig.callout ?? '', 120);
          const notes = cleanStr(item?.notes ?? orig.notes ?? '', 180);

          const diffs: NanoFieldDiff[] = [];
          const patch: Record<string, any> = {};
          if (normalizeCompare(heading) !== normalizeCompare(orig.heading)) {
            diffs.push({ field: 'heading', label: 'Heading', before: orig.heading, after: heading });
            patch.heading = heading;
          }
          if (subtitle && normalizeCompare(subtitle) !== normalizeCompare(orig.subtitle)) {
            diffs.push({ field: 'subtitle', label: 'Subtitle', before: orig.subtitle || '(blank)', after: subtitle });
            patch.subtitle = subtitle;
          }
          const origBulletsStr = (orig.bullets || []).join(' • ');
          const nextBulletsStr = bullets.join(' • ');
          if (bullets.length > 0 && normalizeCompare(nextBulletsStr) !== normalizeCompare(origBulletsStr)) {
            diffs.push({ field: 'bullets', label: 'Bullets', before: origBulletsStr || '(none)', after: nextBulletsStr });
            patch.bullets = bullets;
          }
          if (callout && normalizeCompare(callout) !== normalizeCompare(orig.callout)) {
            diffs.push({ field: 'callout', label: 'Callout', before: orig.callout || '(blank)', after: callout });
            patch.callout = callout;
          }
          if (notes && normalizeCompare(notes) !== normalizeCompare(orig.notes)) {
            diffs.push({ field: 'notes', label: 'Speaker Notes', before: orig.notes || '(blank)', after: notes });
            patch.notes = notes;
          }
          if (diffs.length > 0) {
            proposals.push({
              id: `slide-upd-${idx}`,
              kind: 'slide-deck',
              action: 'update',
              targetIndex: idx,
              badge: `S${idx + 1}`,
              title: heading,
              reason: cleanStr(item?.reason || '', 110) || undefined,
              diffs,
              payload: patch,
              defaultApproved: true,
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        warnings.push(`Slide batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, 'Review ready.');
    return {
      mode,
      kind: 'slide-deck',
      proposals,
      skippedAnonymousCount: 0,
      batchesRun,
      aborted,
      summary: proposals.length
        ? `Prepared updates for ${proposals.length} slide${proposals.length === 1 ? '' : 's'}.`
        : 'Slides already look clear — no edits proposed.',
      warnings,
    };
  }

  onProgress?.(0, 1, 'Drafting slide deck on-device…');
  const systemPrompt =
    'You draft concise 4-to-6-slide educational briefings on-device for Lumina Cartridge Studio. Each slide has a clear heading, 2-4 crisp bullets, a short callout, and speaker notes. Return strict JSON only.';
  const prompt = [
    `Audience: "${cleanStr(spec.stage, 32)}". Topic / Notes: ${cleanStr(userPrompt || spec.title, 700)}`,
    'Return JSON { "title": "...", "slides": [ { "heading", "subtitle", "bullets": [...], "callout", "notes", "badge" } ] }.',
  ].join('\n');
  const parsed = await promptNanoStructured<{ title?: string; slides?: any[] }>(lm, systemPrompt, prompt, SLIDE_SCHEMA, signal);
  batchesRun = 1;

  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    const nextTitle = cleanStr(parsed.title, 72);
    proposals.push({
      id: 'slide-meta-0',
      kind: 'slide-deck',
      action: 'meta',
      badge: 'META',
      title: `Title: ${nextTitle}`,
      diffs: [{ field: 'title', label: 'Cartridge Title', before: spec.title, after: nextTitle }],
      payload: { title: nextTitle },
      defaultApproved: true,
    });
  }

  (Array.isArray(parsed?.slides) ? parsed.slides.slice(0, 8) : []).forEach((s, i) => {
    const heading = cleanStr(s?.heading, 68);
    if (!heading) return;
    const bullets = (Array.isArray(s?.bullets) ? s.bullets : [])
      .map((b: unknown) => cleanStr(b, 110))
      .filter(Boolean)
      .slice(0, 4);
    const subtitle = cleanStr(s?.subtitle, 84);
    const callout = cleanStr(s?.callout, 120);
    const notes = cleanStr(s?.notes, 180);
    const badge = cleanStr(s?.badge || `SLIDE ${i + 1}`, 18);
    proposals.push({
      id: `slide-draft-${i}`,
      kind: 'slide-deck',
      action: 'add',
      badge: `S${i + 1}`,
      title: heading,
      diffs: [
        { field: 'heading', label: 'Heading', before: '(new)', after: heading },
        ...(bullets.length ? [{ field: 'bullets', label: 'Bullets', before: '(new)', after: bullets.join(' • ') }] : []),
        ...(callout ? [{ field: 'callout', label: 'Callout', before: '(new)', after: callout }] : []),
        ...(notes ? [{ field: 'notes', label: 'Speaker Notes', before: '(new)', after: notes }] : []),
      ],
      payload: { heading, subtitle, bullets: bullets.length ? bullets : [heading], callout, notes, badge },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: 'slide-deck',
    proposals,
    skippedAnonymousCount: 0,
    batchesRun,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable slide item${proposals.length === 1 ? '' : 's'}.`,
    warnings,
  };
}

// ============================================================================
// 3. HOTSPOT DIAGRAM
// ============================================================================

const HOTSPOT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    pins: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          label: { type: 'string' },
          tag: { type: 'string' },
          detail: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['label', 'detail'],
      },
    },
  },
  required: ['pins'],
};

async function guideHotspotDiagram(
  lm: NanoLanguageModelLike,
  spec: HotspotDiagramCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;

  if (mode === 'enrich') {
    const indexed = spec.pins.map((p, idx) => ({ idx, pin: p }));
    const batches = chunkArray(indexed, batchSize || DEFAULT_HOTSPOT_BATCH_SIZE);
    const systemPrompt =
      'You enrich interactive hotspot diagram pins on-device for Lumina Cartridge Studio. Improve labels, short category tags, and accurate 1-2 sentence inspection details. Return strict JSON only.';

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      onProgress?.(b, batches.length, `Checking pins batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Diagram: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "pins": [ { "idx", "label", "tag", "detail", "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, pin }) => ({ idx, label: pin.label, tag: pin.tag || '', detail: pin.detail }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ pins?: any[] }>(lm, systemPrompt, prompt, HOTSPOT_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.pin]));
        for (const item of Array.isArray(parsed?.pins) ? parsed.pins : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const label = cleanStr(item?.label || orig.label, 48) || orig.label;
          const tag = cleanStr(item?.tag ?? orig.tag ?? '', 24);
          const detail = cleanStr(item?.detail || orig.detail, 180) || orig.detail;
          const diffs: NanoFieldDiff[] = [];
          const patch: Record<string, any> = {};
          if (normalizeCompare(label) !== normalizeCompare(orig.label)) {
            diffs.push({ field: 'label', label: 'Pin Label', before: orig.label, after: label });
            patch.label = label;
          }
          if (tag && normalizeCompare(tag) !== normalizeCompare(orig.tag)) {
            diffs.push({ field: 'tag', label: 'Tag', before: orig.tag || '(blank)', after: tag });
            patch.tag = tag;
          }
          if (normalizeCompare(detail) !== normalizeCompare(orig.detail)) {
            diffs.push({ field: 'detail', label: 'Inspection Detail', before: orig.detail || '(blank)', after: detail });
            patch.detail = detail;
          }
          if (diffs.length > 0) {
            proposals.push({
              id: `pin-upd-${idx}`,
              kind: 'hotspot-diagram',
              action: 'update',
              targetIndex: idx,
              badge: `PIN ${idx + 1}`,
              title: label,
              reason: cleanStr(item?.reason || '', 110) || undefined,
              diffs,
              payload: patch,
              defaultApproved: true,
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        warnings.push(`Pin batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, 'Review ready.');
    return {
      mode,
      kind: 'hotspot-diagram',
      proposals,
      skippedAnonymousCount: 0,
      batchesRun,
      aborted,
      summary: proposals.length
        ? `Prepared updates for ${proposals.length} hotspot pin${proposals.length === 1 ? '' : 's'}.`
        : 'Hotspot pins already look complete — no edits proposed.',
      warnings,
    };
  }

  onProgress?.(0, 1, 'Drafting hotspot diagram pins on-device…');
  const systemPrompt =
    'You draft 5 to 7 numbered diagram hotspot pins on-device for Lumina Cartridge Studio. Each pin needs a short label, tag, and clear 1-sentence detail. Return strict JSON only.';
  const prompt = [
    `Audience: "${cleanStr(spec.stage, 32)}". Topic / Notes: ${cleanStr(userPrompt || spec.title, 700)}`,
    'Return JSON { "title": "...", "pins": [ { "label", "tag", "detail" } ] }.',
  ].join('\n');
  const parsed = await promptNanoStructured<{ title?: string; pins?: any[] }>(lm, systemPrompt, prompt, HOTSPOT_SCHEMA, signal);
  batchesRun = 1;

  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    const nextTitle = cleanStr(parsed.title, 72);
    proposals.push({
      id: 'pin-meta-0',
      kind: 'hotspot-diagram',
      action: 'meta',
      badge: 'META',
      title: `Title: ${nextTitle}`,
      diffs: [{ field: 'title', label: 'Cartridge Title', before: spec.title, after: nextTitle }],
      payload: { title: nextTitle },
      defaultApproved: true,
    });
  }

  const rawPins = Array.isArray(parsed?.pins) ? parsed.pins.slice(0, 10) : [];
  rawPins.forEach((p, i) => {
    const label = cleanStr(p?.label, 48);
    const detail = cleanStr(p?.detail, 180);
    if (!label) return;
    const tag = cleanStr(p?.tag || `Part ${i + 1}`, 24);
    // Distribute drafted pin coordinates cleanly on the 640x360 stage
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = Math.round(140 + col * 180);
    const y = Math.round(125 + row * 110);
    proposals.push({
      id: `pin-draft-${i}`,
      kind: 'hotspot-diagram',
      action: 'add',
      badge: `PIN ${i + 1}`,
      title: label,
      diffs: [
        { field: 'label', label: 'Pin Label', before: '(new)', after: label },
        { field: 'tag', label: 'Tag', before: '(new)', after: tag },
        { field: 'detail', label: 'Detail', before: '(new)', after: detail || label },
      ],
      payload: { label, tag, detail: detail || label, x, y },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: 'hotspot-diagram',
    proposals,
    skippedAnonymousCount: 0,
    batchesRun,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable hotspot item${proposals.length === 1 ? '' : 's'}.`,
    warnings,
  };
}

// ============================================================================
// 4. SCENARIO QUIZ
// ============================================================================

const QUIZ_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          situation: { type: 'string' },
          reason: { type: 'string' },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                correct: { type: 'boolean' },
                feedback: { type: 'string' },
              },
              required: ['label', 'correct', 'feedback'],
            },
          },
        },
        required: ['situation', 'options'],
      },
    },
  },
  required: ['questions'],
};

function sanitizeQuizOptions(rawOptions: any[]): Array<{ label: string; correct: boolean; feedback: string }> {
  const cleaned = (Array.isArray(rawOptions) ? rawOptions : [])
    .slice(0, 4)
    .map((o) => ({
      label: cleanStr(o?.label, 90),
      correct: Boolean(o?.correct),
      feedback: cleanStr(o?.feedback, 160) || (o?.correct ? 'Correct choice.' : 'Not quite — try again.'),
    }))
    .filter((o) => o.label.length > 0);
  if (cleaned.length < 2) return [];
  // Ensure exactly one correct answer
  const firstCorrect = cleaned.findIndex((o) => o.correct);
  if (firstCorrect < 0) {
    cleaned[0].correct = true;
  } else {
    cleaned.forEach((o, i) => {
      o.correct = i === firstCorrect;
    });
  }
  return cleaned;
}

async function guideScenarioQuiz(
  lm: NanoLanguageModelLike,
  spec: ScenarioQuizCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;

  if (mode === 'enrich') {
    const indexed = spec.questions.map((q, idx) => ({ idx, q }));
    const batches = chunkArray(indexed, batchSize || DEFAULT_QUIZ_BATCH_SIZE);
    const systemPrompt =
      'You improve scenario-based multiple-choice questions on-device for Lumina Cartridge Studio. Ensure each scenario is realistic, has 3 clear options with exactly ONE correct:true, and misconception-specific feedback. Return strict JSON only.';

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      onProgress?.(b, batches.length, `Refining scenarios batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Quiz: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "questions": [ { "idx", "situation", "options": [ { "label", "correct", "feedback" } ], "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, q }) => ({ idx, ...q }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ questions?: any[] }>(lm, systemPrompt, prompt, QUIZ_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.q]));
        for (const item of Array.isArray(parsed?.questions) ? parsed.questions : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const situation = cleanStr(item?.situation || orig.situation, 180) || orig.situation;
          const options = sanitizeQuizOptions(item?.options);
          if (options.length < 2) continue;

          const diffs: NanoFieldDiff[] = [];
          if (normalizeCompare(situation) !== normalizeCompare(orig.situation)) {
            diffs.push({ field: 'situation', label: 'Situation', before: orig.situation, after: situation });
          }
          const origOptSummary = orig.options.map((o) => `${o.correct ? '✓' : '·'} ${o.label}`).join(' | ');
          const nextOptSummary = options.map((o) => `${o.correct ? '✓' : '·'} ${o.label}`).join(' | ');
          const origFbSummary = orig.options.map((o) => o.feedback).join(' | ');
          const nextFbSummary = options.map((o) => o.feedback).join(' | ');
          if (normalizeCompare(origOptSummary) !== normalizeCompare(nextOptSummary)) {
            diffs.push({ field: 'options', label: 'Options', before: origOptSummary, after: nextOptSummary });
          }
          if (normalizeCompare(origFbSummary) !== normalizeCompare(nextFbSummary)) {
            diffs.push({ field: 'feedback', label: 'Feedback', before: origFbSummary, after: nextFbSummary });
          }
          if (diffs.length > 0) {
            proposals.push({
              id: `quiz-upd-${idx}`,
              kind: 'scenario-quiz',
              action: 'update',
              targetIndex: idx,
              badge: `Q${idx + 1}`,
              title: situation.slice(0, 64),
              reason: cleanStr(item?.reason || '', 110) || undefined,
              diffs,
              payload: { situation, options },
              defaultApproved: true,
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        warnings.push(`Quiz batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, 'Review ready.');
    return {
      mode,
      kind: 'scenario-quiz',
      proposals,
      skippedAnonymousCount: 0,
      batchesRun,
      aborted,
      summary: proposals.length
        ? `Prepared refinements for ${proposals.length} scenario${proposals.length === 1 ? '' : 's'}.`
        : 'Scenarios already look strong — no edits proposed.',
      warnings,
    };
  }

  onProgress?.(0, 1, 'Drafting scenario questions on-device…');
  const systemPrompt =
    'You draft 3 to 5 realistic educational decision-making scenarios on-device for Lumina Cartridge Studio. Each scenario has 3 options (exactly one correct:true) with clear feedback explaining why each choice works or fails. Return strict JSON only.';
  const prompt = [
    `Audience: "${cleanStr(spec.stage, 32)}". Topic / Notes: ${cleanStr(userPrompt || spec.title, 700)}`,
    'Return JSON { "title": "...", "questions": [ { "situation", "options": [ { "label", "correct", "feedback" } ] } ] }.',
  ].join('\n');
  const parsed = await promptNanoStructured<{ title?: string; questions?: any[] }>(lm, systemPrompt, prompt, QUIZ_SCHEMA, signal);
  batchesRun = 1;

  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    const nextTitle = cleanStr(parsed.title, 72);
    proposals.push({
      id: 'quiz-meta-0',
      kind: 'scenario-quiz',
      action: 'meta',
      badge: 'META',
      title: `Title: ${nextTitle}`,
      diffs: [{ field: 'title', label: 'Cartridge Title', before: spec.title, after: nextTitle }],
      payload: { title: nextTitle },
      defaultApproved: true,
    });
  }

  (Array.isArray(parsed?.questions) ? parsed.questions.slice(0, 6) : []).forEach((q, i) => {
    const situation = cleanStr(q?.situation, 180);
    const options = sanitizeQuizOptions(q?.options);
    if (!situation || options.length < 2) return;
    proposals.push({
      id: `quiz-draft-${i}`,
      kind: 'scenario-quiz',
      action: 'add',
      badge: `Q${i + 1}`,
      title: situation.slice(0, 64),
      diffs: [
        { field: 'situation', label: 'Situation', before: '(new)', after: situation },
        {
          field: 'options',
          label: 'Options',
          before: '(new)',
          after: options.map((o) => `${o.correct ? '✓' : '·'} ${o.label}`).join(' | '),
        },
      ],
      payload: { situation, options },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: 'scenario-quiz',
    proposals,
    skippedAnonymousCount: 0,
    batchesRun,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable scenario item${proposals.length === 1 ? '' : 's'}.`,
    warnings,
  };
}

// ============================================================================
// 5 & 6. DRAG-BUCKET (Category Sort) & DRAG-ORDER (Step Sequencer)
// ============================================================================

const DRAG_ENRICH_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          label: { type: 'string' },
          group: { type: 'string' },
          hint: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['idx', 'label', 'group', 'hint'],
      },
    },
  },
  required: ['items'],
};

const DRAG_DRAFT_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    zones: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          label: { type: 'string' },
          accept: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['label', 'accept'],
      },
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          group: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['label', 'group', 'hint'],
      },
    },
  },
  required: ['items'],
};

async function guideDragMatch(
  lm: NanoLanguageModelLike,
  spec: DragMatchCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;
  const isOrder = spec.kind === 'drag-order';

  if (mode === 'enrich') {
    const validAccepts = new Set(spec.zones.map((z) => z.accept));
    const zoneLabelByAccept = new Map(spec.zones.map((z) => [z.accept, z.label]));
    const indexed = spec.items.map((item, idx) => ({ idx, item }));
    const batches = chunkArray(indexed, batchSize || DEFAULT_SORT_BATCH_SIZE);
    const systemPrompt = isOrder
      ? 'You polish ordered step-sequencer activities on-device for Lumina Cartridge Studio. Sharpen each step label and write a helpful clue/hint explaining why it belongs at that step. Keep each group value exact. Return strict JSON only.'
      : 'You verify category-sorting cards on-device for Lumina Cartridge Studio. Check that each card is assigned to the factually correct bin (`group` MUST match one of the provided zone `accept` keys), polish labels, and add concise hints. Return strict JSON only.';

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      onProgress?.(b, batches.length, `Checking ${isOrder ? 'steps' : 'cards'} batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Activity: "${cleanStr(spec.title, 72)}" | Mode: ${isOrder ? 'Ordered Steps' : 'Category Bins'} | Audience: "${cleanStr(spec.stage, 32)}".`,
        `Available zones: ${JSON.stringify(spec.zones.map((z) => ({ label: z.label, accept: z.accept })))}`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "items": [ { "idx", "label", "group", "hint", "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, item }) => ({ idx, label: item.label, group: item.group, hint: item.hint || '' }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ items?: any[] }>(lm, systemPrompt, prompt, DRAG_ENRICH_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.item]));
        for (const row of Array.isArray(parsed?.items) ? parsed.items : []) {
          const idx = Number(row?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const label = cleanStr(row?.label || orig.label, 64) || orig.label;
          const rawGroup = cleanStr(row?.group || orig.group, 32);
          const group = validAccepts.has(rawGroup) ? rawGroup : orig.group;
          const hint = cleanStr(row?.hint ?? orig.hint ?? '', 120);

          const diffs: NanoFieldDiff[] = [];
          const patch: Record<string, any> = {};
          if (normalizeCompare(label) !== normalizeCompare(orig.label)) {
            diffs.push({ field: 'label', label: isOrder ? 'Step Text' : 'Card Label', before: orig.label, after: label });
            patch.label = label;
          }
          if (!isOrder && normalizeCompare(group) !== normalizeCompare(orig.group)) {
            diffs.push({
              field: 'group',
              label: 'Category Bin',
              before: zoneLabelByAccept.get(orig.group) || orig.group,
              after: zoneLabelByAccept.get(group) || group,
            });
            patch.group = group;
          }
          if (hint && normalizeCompare(hint) !== normalizeCompare(orig.hint)) {
            diffs.push({ field: 'hint', label: 'Hint', before: orig.hint || '(blank)', after: hint });
            patch.hint = hint;
          }
          if (diffs.length > 0) {
            proposals.push({
              id: `drag-upd-${idx}`,
              kind: spec.kind,
              action: 'update',
              targetIndex: idx,
              badge: isOrder ? `STEP ${idx + 1}` : `CARD ${idx + 1}`,
              title: label,
              reason: cleanStr(row?.reason || '', 110) || undefined,
              diffs,
              payload: patch,
              defaultApproved: true,
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        warnings.push(`Batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }

    onProgress?.(batchesRun, batches.length, 'Review ready.');
    return {
      mode,
      kind: spec.kind,
      proposals,
      skippedAnonymousCount: 0,
      batchesRun,
      aborted,
      summary: proposals.length
        ? `Prepared updates for ${proposals.length} ${isOrder ? 'step' : 'card'}${proposals.length === 1 ? '' : 's'}.`
        : `All ${isOrder ? 'steps' : 'cards'} already look complete — no edits proposed.`,
      warnings,
    };
  }

  onProgress?.(0, 1, `Drafting ${isOrder ? 'ordered steps' : 'categories & sort cards'} on-device…`);
  const systemPrompt = isOrder
    ? 'You draft 4 to 6 clear sequential steps on-device for Lumina Cartridge Studio. Return strict JSON with `items` in the exact correct order, each having a short `label`, `group` ("step-1", "step-2", ...), and a helpful `hint`.'
    : 'You draft category-sorting activities on-device for Lumina Cartridge Studio. Return strict JSON with 2 to 4 `zones` (each having `id`, `label`, `accept` lowercase key) and 6 to 8 `items` (each having `label`, `group` matching one zone `accept`, and `hint`).';
  const prompt = [
    `Audience: "${cleanStr(spec.stage, 32)}". Topic / Notes: ${cleanStr(userPrompt || spec.title, 700)}`,
    isOrder
      ? 'Return JSON { "title": "...", "items": [ { "label", "group": "step-1", "hint" } ] }.'
      : 'Return JSON { "title": "...", "zones": [ { "id", "label", "accept", "hint" } ], "items": [ { "label", "group", "hint" } ] }.',
  ].join('\n');

  const parsed = await promptNanoStructured<{ title?: string; zones?: any[]; items?: any[] }>(
    lm,
    systemPrompt,
    prompt,
    DRAG_DRAFT_SCHEMA,
    signal
  );
  batchesRun = 1;

  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    const nextTitle = cleanStr(parsed.title, 72);
    proposals.push({
      id: 'drag-meta-0',
      kind: spec.kind,
      action: 'meta',
      badge: 'META',
      title: `Title: ${nextTitle}`,
      diffs: [{ field: 'title', label: 'Cartridge Title', before: spec.title, after: nextTitle }],
      payload: { title: nextTitle },
      defaultApproved: true,
    });
  }

  const draftedZones = !isOrder && Array.isArray(parsed?.zones)
    ? parsed.zones
        .slice(0, 4)
        .map((z, i) => {
          const label = cleanStr(z?.label, 36) || `Group ${i + 1}`;
          const accept =
            cleanStr(z?.accept || label, 24)
              .toLowerCase()
              .replace(/[^a-z0-9-]+/g, '-')
              .replace(/^-|-$/g, '') || `bin-${i + 1}`;
          return {
            id: `z-${accept}`,
            label,
            accept,
            hint: cleanStr(z?.hint, 90),
            color: BUCKET_COLORS[i % BUCKET_COLORS.length],
          };
        })
    : [];

  if (!isOrder && draftedZones.length >= 2) {
    proposals.push({
      id: 'drag-zones-0',
      kind: spec.kind,
      action: 'meta',
      badge: 'BINS',
      title: `Categories: ${draftedZones.map((z) => z.label).join(' / ')}`,
      diffs: [
        {
          field: 'zones',
          label: 'Category Bins',
          before: spec.zones.map((z) => z.label).join(' / '),
          after: draftedZones.map((z) => z.label).join(' / '),
        },
      ],
      payload: { zones: draftedZones },
      defaultApproved: true,
    });
  }

  const fallbackZoneAccepts = (draftedZones.length >= 2 ? draftedZones : spec.zones).map((z) => z.accept);
  const rawItems = Array.isArray(parsed?.items) ? parsed.items.slice(0, isOrder ? 6 : 10) : [];
  rawItems.forEach((it, i) => {
    const label = cleanStr(it?.label, 64);
    if (!label) return;
    const rawGroup = cleanStr(it?.group, 28)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '');
    const group = isOrder
      ? `step-${i + 1}`
      : fallbackZoneAccepts.includes(rawGroup)
        ? rawGroup
        : fallbackZoneAccepts[i % Math.max(1, fallbackZoneAccepts.length)] || 'group-1';
    const hint = cleanStr(it?.hint, 120);
    proposals.push({
      id: `drag-draft-${i}`,
      kind: spec.kind,
      action: 'add',
      badge: isOrder ? `STEP ${i + 1}` : group.toUpperCase().slice(0, 10),
      title: label,
      diffs: [
        { field: 'label', label: isOrder ? 'Step' : 'Card', before: '(new)', after: label },
        ...(!isOrder ? [{ field: 'group', label: 'Bin', before: '(new)', after: group }] : []),
        ...(hint ? [{ field: 'hint', label: 'Hint', before: '(new)', after: hint }] : []),
      ],
      payload: { label, group, hint },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: spec.kind,
    proposals,
    skippedAnonymousCount: 0,
    batchesRun,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable ${isOrder ? 'sequence' : 'sorting'} item${proposals.length === 1 ? '' : 's'}.`,
    warnings,
  };
}

// ============================================================================
// 7. CROSSWORD LAB
// ============================================================================

const CROSSWORD_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    words: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          word: { type: 'string' },
          clue: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['word', 'clue'],
      },
    },
  },
  required: ['words'],
};

async function guideCrossword(
  lm: NanoLanguageModelLike,
  spec: CrosswordCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;

  if (mode === 'enrich') {
    const indexed = spec.words.map((w, idx) => ({ idx, w }));
    const batches = chunkArray(indexed, batchSize || DEFAULT_CROSSWORD_BATCH_SIZE);
    const systemPrompt =
      'You polish educational crossword puzzles on-device for Lumina Cartridge Studio. Fill missing clues, sharpen vague clues (never include the answer word inside its clue), and fix spelling in UPPERCASE A-Z words. Return strict JSON only.';

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      onProgress?.(b, batches.length, `Checking clues batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Crossword: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "words": [ { "idx", "word", "clue", "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, w }) => ({ idx, word: w.word, clue: w.clue }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ words?: any[] }>(lm, systemPrompt, prompt, CROSSWORD_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.w]));
        for (const item of Array.isArray(parsed?.words) ? parsed.words : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const word = cleanCrosswordWord(item?.word || orig.word) || cleanCrosswordWord(orig.word);
          const clue = cleanStr(item?.clue || orig.clue, 120);
          if (word.length < 2 || !clue) continue;

          const diffs: NanoFieldDiff[] = [];
          const patch: Record<string, any> = {};
          if (word !== cleanCrosswordWord(orig.word)) {
            diffs.push({ field: 'word', label: 'Word', before: orig.word, after: word });
            patch.word = word;
          }
          if (normalizeCompare(clue) !== normalizeCompare(orig.clue)) {
            diffs.push({ field: 'clue', label: 'Clue', before: orig.clue || '(blank)', after: clue });
            patch.clue = clue;
          }
          if (diffs.length > 0) {
            proposals.push({
              id: `cw-upd-${idx}`,
              kind: 'crossword',
              action: 'update',
              targetIndex: idx,
              badge: word.slice(0, 12),
              title: word,
              reason: cleanStr(item?.reason || '', 110) || undefined,
              diffs,
              payload: patch,
              defaultApproved: true,
            });
          }
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        warnings.push(`Crossword batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, 'Review ready.');
    return {
      mode,
      kind: 'crossword',
      proposals,
      skippedAnonymousCount: 0,
      batchesRun,
      aborted,
      summary: proposals.length
        ? `Prepared updates for ${proposals.length} crossword entry${proposals.length === 1 ? '' : 'ies'}.`
        : 'Crossword words and clues already look crisp — no edits proposed.',
      warnings,
    };
  }

  onProgress?.(0, 1, 'Drafting crossword words & clues on-device…');
  const systemPrompt =
    'You draft 6 to 10 educational crossword words (single UPPERCASE A-Z words, 3-12 letters, sharing common letters so they intersect) and crisp clues on-device for Lumina Cartridge Studio. Return strict JSON only.';
  const prompt = [
    `Audience: "${cleanStr(spec.stage, 32)}". Topic or Word List: ${cleanStr(userPrompt || spec.title, 700)}`,
    'Return JSON { "title": "...", "words": [ { "word", "clue" } ] }.',
  ].join('\n');
  const parsed = await promptNanoStructured<{ title?: string; words?: any[] }>(lm, systemPrompt, prompt, CROSSWORD_SCHEMA, signal);
  batchesRun = 1;

  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    const nextTitle = cleanStr(parsed.title, 72);
    proposals.push({
      id: 'cw-meta-0',
      kind: 'crossword',
      action: 'meta',
      badge: 'META',
      title: `Title: ${nextTitle}`,
      diffs: [{ field: 'title', label: 'Cartridge Title', before: spec.title, after: nextTitle }],
      payload: { title: nextTitle },
      defaultApproved: true,
    });
  }

  const seen = new Set<string>();
  (Array.isArray(parsed?.words) ? parsed.words.slice(0, 12) : []).forEach((w, i) => {
    const word = cleanCrosswordWord(w?.word);
    const clue = cleanStr(w?.clue, 120);
    if (word.length < 3 || !clue || seen.has(word)) return;
    seen.add(word);
    proposals.push({
      id: `cw-draft-${i}`,
      kind: 'crossword',
      action: 'add',
      badge: word.slice(0, 12),
      title: word,
      diffs: [
        { field: 'word', label: 'Word', before: '(new)', after: word },
        { field: 'clue', label: 'Clue', before: '(new)', after: clue },
      ],
      payload: { word, clue },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: 'crossword',
    proposals,
    skippedAnonymousCount: 0,
    batchesRun,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable crossword item${proposals.length === 1 ? '' : 's'}.`,
    warnings,
  };
}

// ============================================================================
// 8. STORYBOOK (5-Page Decodable Reader)
// ============================================================================

const STORYBOOK_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    focusSound: { type: 'string' },
    pages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          idx: { type: 'integer' },
          heading: { type: 'string' },
          text: { type: 'string' },
          emoji: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['text'],
      },
    },
  },
  required: ['pages'],
};

async function guideStorybook(
  lm: NanoLanguageModelLike,
  spec: StorybookCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];

  if (mode === 'enrich') {
    onProgress?.(0, 1, 'Polishing decodable pages on-device…');
    const systemPrompt =
      'You polish 5-page decodable phonics storybooks on-device for Lumina Cartridge Studio. Keep sentences short, rhythmic, age-appropriate, and aligned with the focus sound, adding clear page headings and simple emoji icons. Return strict JSON only.';
    const prompt = [
      `Book: "${cleanStr(spec.title, 72)}" | Stage: "${cleanStr(spec.stage, 32)}" | Focus sound: "${cleanStr(spec.focusSound || '', 32)}".`,
      userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
      'Return JSON { "pages": [ { "idx", "heading", "text", "emoji", "reason" } ] }:',
      JSON.stringify(spec.pages.map((p, idx) => ({ idx, heading: p.heading || '', text: p.text, emoji: p.emoji || '' }))),
    ]
      .filter(Boolean)
      .join('\n');

    const parsed = await promptNanoStructured<{ pages?: any[] }>(lm, systemPrompt, prompt, STORYBOOK_SCHEMA, signal);
    for (const item of Array.isArray(parsed?.pages) ? parsed.pages : []) {
      const idx = Number(item?.idx);
      const orig = spec.pages[idx];
      if (!orig) continue;
      const heading = cleanStr(item?.heading ?? orig.heading ?? '', 48);
      const text = cleanStr(item?.text || orig.text, 190) || orig.text;
      const emoji = cleanStr(item?.emoji ?? orig.emoji ?? '', 8);

      const diffs: NanoFieldDiff[] = [];
      const patch: Record<string, any> = {};
      if (heading && normalizeCompare(heading) !== normalizeCompare(orig.heading)) {
        diffs.push({ field: 'heading', label: 'Page Heading', before: orig.heading || '(blank)', after: heading });
        patch.heading = heading;
      }
      if (normalizeCompare(text) !== normalizeCompare(orig.text)) {
        diffs.push({ field: 'text', label: 'Page Text', before: orig.text, after: text });
        patch.text = text;
      }
      if (emoji && emoji !== (orig.emoji || '')) {
        diffs.push({ field: 'emoji', label: 'Icon', before: orig.emoji || '(none)', after: emoji });
        patch.emoji = emoji;
      }
      if (diffs.length > 0) {
        proposals.push({
          id: `book-upd-${idx}`,
          kind: 'storybook',
          action: 'update',
          targetIndex: idx,
          badge: `P${idx + 1}`,
          title: heading || `Page ${idx + 1}`,
          reason: cleanStr(item?.reason || '', 110) || undefined,
          diffs,
          payload: patch,
          defaultApproved: true,
        });
      }
    }
    onProgress?.(1, 1, 'Review ready.');
    return {
      mode,
      kind: 'storybook',
      proposals,
      skippedAnonymousCount: 0,
      batchesRun: 1,
      aborted: false,
      summary: proposals.length
        ? `Prepared updates for ${proposals.length} storybook page${proposals.length === 1 ? '' : 's'}.`
        : 'Storybook pages already read smoothly — no edits proposed.',
      warnings,
    };
  }

  onProgress?.(0, 1, 'Drafting 5-page decodable reader on-device…');
  const systemPrompt =
    'You draft 5-page decodable phonics readers on-device for Lumina Cartridge Studio. Each page has a short heading, 1-2 short decodable sentences (under 140 chars), and a matching emoji. Return strict JSON only.';
  const prompt = [
    `Audience: "${cleanStr(spec.stage, 32)}". Topic / Focus Sound: ${cleanStr(userPrompt || spec.title, 700)}`,
    'Return JSON { "title": "...", "focusSound": "...", "pages": [ { "heading", "text", "emoji" } ] } (5 pages).',
  ].join('\n');
  const parsed = await promptNanoStructured<{ title?: string; focusSound?: string; pages?: any[] }>(
    lm,
    systemPrompt,
    prompt,
    STORYBOOK_SCHEMA,
    signal
  );

  const metaDiffs: NanoFieldDiff[] = [];
  const metaPatch: Record<string, any> = {};
  if (parsed?.title && normalizeCompare(parsed.title) !== normalizeCompare(spec.title)) {
    metaPatch.title = cleanStr(parsed.title, 72);
    metaDiffs.push({ field: 'title', label: 'Book Title', before: spec.title, after: metaPatch.title });
  }
  if (parsed?.focusSound && normalizeCompare(parsed.focusSound) !== normalizeCompare(spec.focusSound)) {
    metaPatch.focusSound = cleanStr(parsed.focusSound, 32);
    metaDiffs.push({
      field: 'focusSound',
      label: 'Focus Sound',
      before: spec.focusSound || '(blank)',
      after: metaPatch.focusSound,
    });
  }
  if (metaDiffs.length > 0) {
    proposals.push({
      id: 'book-meta-0',
      kind: 'storybook',
      action: 'meta',
      badge: 'META',
      title: metaPatch.title ? `Title: ${metaPatch.title}` : `Focus: ${metaPatch.focusSound}`,
      diffs: metaDiffs,
      payload: metaPatch,
      defaultApproved: true,
    });
  }

  (Array.isArray(parsed?.pages) ? parsed.pages.slice(0, 5) : []).forEach((p, i) => {
    const text = cleanStr(p?.text, 190);
    if (!text) return;
    const heading = cleanStr(p?.heading || `Page ${i + 1}`, 48);
    const emoji = cleanStr(p?.emoji || '📖', 8);
    proposals.push({
      id: `book-draft-${i}`,
      kind: 'storybook',
      action: 'add',
      badge: `P${i + 1}`,
      title: `${emoji} ${heading}`.trim(),
      diffs: [
        { field: 'heading', label: 'Heading', before: '(new)', after: heading },
        { field: 'text', label: 'Story Text', before: '(new)', after: text },
      ],
      payload: { heading, text, emoji },
      defaultApproved: true,
    });
  });

  onProgress?.(1, 1, 'Draft ready for review.');
  return {
    mode,
    kind: 'storybook',
    proposals,
    skippedAnonymousCount: 0,
    batchesRun: 1,
    aborted: false,
    summary: `Drafted ${proposals.length} reviewable storybook item${proposals.length === 1 ? '' : 's'}.`,
    warnings,
  };
}

// ============================================================================
// PUBLIC ORCHESTRATOR & PURE HUMAN-APPROVAL APPLIER
// ============================================================================

export async function runStudioNanoGuide(options: RunStudioNanoGuideOptions): Promise<NanoGuideResult> {
  const { spec, mode, userPrompt = '', batchSize = 0, signal, onProgress, lmOverride } = options;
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
        return await guideInteractiveMap(lm, spec, mode, userPrompt, batchSize, signal, onProgress);
      case 'slide-deck':
        return await guideSlideDeck(lm, spec, mode, userPrompt, batchSize, signal, onProgress);
      case 'hotspot-diagram':
        return await guideHotspotDiagram(lm, spec, mode, userPrompt, batchSize, signal, onProgress);
      case 'scenario-quiz':
        return await guideScenarioQuiz(lm, spec, mode, userPrompt, batchSize, signal, onProgress);
      case 'drag-bucket':
      case 'drag-order':
        return await guideDragMatch(lm, spec, mode, userPrompt, batchSize, signal, onProgress);
      case 'crossword':
        return await guideCrossword(lm, spec, mode, userPrompt, batchSize, signal, onProgress);
      case 'storybook':
        return await guideStorybook(lm, spec, mode, userPrompt, signal, onProgress);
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
        const mapped = adds.map((p) => ({
          word: cleanCrosswordWord(p.payload.word),
          clue: String(p.payload.clue || ''),
        })).filter((w) => w.word.length >= 2);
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
