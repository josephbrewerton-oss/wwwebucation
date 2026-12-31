// src/engine/nanoCartridgeGenerator.ts
/**
 * On-Device Gemini Nano + Offline Eco Mode Lesson Cartridge Generator
 *
 * Architectural Strategy ("Structured JSON from Nano -> Deterministic Skill Compiler"):
 *  - On-device small LLMs (Gemini Nano ~3B / WebLLM) are asked ONLY for tiny,
 *    JSON-Schema-constrained pedagogical data (words+clues, buckets+items,
 *    ordered steps, or 5 decodable pages).
 *  - Deterministic compilers in `skillCartridgeCompilers.ts` transform that JSON
 *    into guaranteed-valid, 100% pure-SVG, 100% zero-JS `.ast` + `.svg` Duos
 *    powered by the engine's reusable skills (`crossword-puzzle`, `drag-match`,
 *    `storybook-reader`).
 *  - Works 100% offline with zero cloud egress (Chrome Prompt API -> WebLLM ->
 *    instant Eco Mode curriculum banks & custom-list parser).
 */

import {
  aiCaller,
  hasUserGrantedAiConsent,
  getNanoStateSnapshot,
  probeNanoAvailability,
} from './aicaller';
import {
  validateStudentInput,
  sanitizeAiOutput,
  CHILD_SAFEGUARDING_SYSTEM_PROMPT,
} from '../services/childSafetyFilter';
import {
  compileAnySkillCartridge,
  parseInteractiveMapCsv,
  slugifyCartridgeId,
  type SkillCartridgeKind,
  type AnySkillCartridgeSpec,
  type SlideDeckCartridgeSpec,
  type HotspotDiagramCartridgeSpec,
  type ScenarioQuizCartridgeSpec,
  type CrosswordCartridgeSpec,
  type DragMatchCartridgeSpec,
  type StorybookCartridgeSpec,
  type InteractiveMapCartridgeSpec,
  type InteractiveMapRegionInput,
  type CompiledSkillCartridge,
  type CrosswordWordInput,
  type DragMatchZoneInput,
  type DragMatchItemInput,
  type StorybookPageInput,
  type SlideDeckSlideInput,
  type HotspotPinInput,
  type HotspotDiagramMotif,
  type ScenarioQuestionInput,
} from '../surfaces/player/services/skillCartridgeCompilers';
import { getSkillTemplateByKind } from '../surfaces/player/services/skillTemplateRegistry';
import { PRIMITIVE_KINDS, normalizeStagePrimitives } from '../surfaces/player/data/primitiveCatalogue';

export type GeneratorEngineTier =
  | 'chrome-builtin-nano'
  | 'webgpu-webllm'
  | 'teacher-custom-list'
  | 'eco-offline-bank';

export interface GenerateCartridgeRequest {
  kind: SkillCartridgeKind;
  topic: string;
  stage: string;
  /** Optional raw lines pasted by the teacher (WORD: clue | Category: a, b | 1. Step | Page text) */
  customLines?: string;
  /** Force 0-watt Eco Mode even if Gemini Nano is available */
  preferEco?: boolean;
}

export interface GeneratedCartridgeResult {
  spec: AnySkillCartridgeSpec;
  compiled: CompiledSkillCartridge;
  engineUsed: GeneratorEngineTier;
  elapsedMs: number;
  note: string;
}

// ============================================================================
// 1. JSON SCHEMAS FOR W3C PROMPT API `responseConstraint`
// ============================================================================

const CROSSWORD_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    words: {
      type: 'array',
      minItems: 5,
      maxItems: 8,
      items: {
        type: 'object',
        properties: {
          word: { type: 'string' },
          clue: { type: 'string' },
        },
        required: ['word', 'clue'],
      },
    },
  },
  required: ['title', 'words'],
};

const DRAG_BUCKET_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    buckets: {
      type: 'array',
      minItems: 2,
      maxItems: 3,
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          items: {
            type: 'array',
            minItems: 2,
            maxItems: 4,
            items: { type: 'string' },
          },
        },
        required: ['label', 'items'],
      },
    },
  },
  required: ['title', 'buckets'],
};

const DRAG_ORDER_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    steps: {
      type: 'array',
      minItems: 4,
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          hint: { type: 'string' },
        },
        required: ['label'],
      },
    },
  },
  required: ['title', 'steps'],
};

const STORYBOOK_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    focusSound: { type: 'string' },
    pages: {
      type: 'array',
      minItems: 4,
      maxItems: 5,
      items: {
        type: 'object',
        properties: {
          heading: { type: 'string' },
          text: { type: 'string' },
          emoji: { type: 'string' },
        },
        required: ['text'],
      },
    },
  },
  required: ['title', 'pages'],
};

const STAGE_SHAPES_JSON_SCHEMA = {
  type: 'array',
  maxItems: 6,
  items: {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: [...PRIMITIVE_KINDS] },
      x: { type: 'number' },
      y: { type: 'number' },
      w: { type: 'number' },
      h: { type: 'number' },
      r: { type: 'number' },
      label: { type: 'string' },
      stroke: { type: 'string' },
      fill: { type: 'string' },
      ring: { type: 'boolean' },
      shells: { type: 'number' },
      rank: { type: 'string' },
      suit: { type: 'string' },
      value: { type: 'string' },
      currency: { type: 'string' },
    },
    required: ['kind'],
  },
};

const SLIDE_DECK_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    slides: {
      type: 'array',
      minItems: 3,
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          badge: { type: 'string' },
          heading: { type: 'string' },
          subtitle: { type: 'string' },
          bullets: { type: 'array', minItems: 2, maxItems: 4, items: { type: 'string' } },
          callout: { type: 'string' },
          notes: { type: 'string' },
        },
        required: ['heading', 'bullets'],
      },
    },
    shapes: STAGE_SHAPES_JSON_SCHEMA,
  },
  required: ['title', 'slides'],
};

const HOTSPOT_DIAGRAM_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    motif: {
      type: 'string',
      enum: ['safety', 'architecture', 'machinery', 'chemistry', 'astronomy', 'finance', 'card-game', 'generic'],
    },
    shapes: STAGE_SHAPES_JSON_SCHEMA,
    pins: {
      type: 'array',
      minItems: 4,
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          tag: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['label', 'detail'],
      },
    },
  },
  required: ['title', 'pins'],
};

const SCENARIO_QUIZ_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    questions: {
      type: 'array',
      minItems: 3,
      maxItems: 5,
      items: {
        type: 'object',
        properties: {
          situation: { type: 'string' },
          options: {
            type: 'array',
            minItems: 3,
            maxItems: 3,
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
  required: ['title', 'questions'],
};

const INTERACTIVE_MAP_JSON_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    capitalLabel: { type: 'string' },
    regions: {
      type: 'array',
      minItems: 4,
      maxItems: 12,
      items: {
        type: 'object',
        properties: {
          code: { type: 'string' },
          name: { type: 'string' },
          capital: { type: 'string' },
          group: { type: 'string' },
          fact: { type: 'string' },
          population: { type: 'string' },
          area: { type: 'string' },
        },
        required: ['code', 'name', 'capital', 'group', 'fact'],
      },
    },
  },
  required: ['title', 'regions'],
};

// ============================================================================
// 2. DEFENSIVE JSON EXTRACTION & NORMALIZATION
// ============================================================================

function extractJsonObject(raw: string): any | null {
  const cleaned = String(raw || '')
    .replace(/^```(?:json)?\s*/im, '')
    .replace(/\s*```\s*$/im, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Locate outermost balanced {...} block
    const start = cleaned.indexOf('{');
    if (start < 0) return null;
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (esc) {
        esc = false;
        continue;
      }
      if (ch === '\\' && inStr) {
        esc = true;
        continue;
      }
      if (ch === '"') {
        inStr = !inStr;
        continue;
      }
      if (!inStr) {
        if (ch === '{') depth++;
        else if (ch === '}') {
          depth--;
          if (depth === 0) {
            try {
              return JSON.parse(cleaned.slice(start, i + 1));
            } catch {
              return null;
            }
          }
        }
      }
    }
    return null;
  }
}

function cleanShortLabel(raw: string, maxLen = 40): string {
  return sanitizeAiOutput(String(raw || ''))
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function normalizeCrosswordFromJson(
  obj: any,
  topic: string,
  stage: string
): CrosswordCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.words)) return null;
  const seen = new Set<string>();
  const words: CrosswordWordInput[] = [];
  for (const w of obj.words) {
    const cleanWord = String(w?.word || '')
      .toUpperCase()
      .replace(/[^A-Z]/g, '');
    const cleanClue = cleanShortLabel(w?.clue || '', 90);
    if (cleanWord.length < 3 || cleanWord.length > 12 || !cleanClue || seen.has(cleanWord)) {
      continue;
    }
    seen.add(cleanWord);
    words.push({ word: cleanWord, clue: cleanClue });
    if (words.length >= 8) break;
  }
  if (words.length < 3) return null;
  const title = cleanShortLabel(obj.title || `${topic} Crossword`, 52);
  return {
    kind: 'crossword',
    id: slugifyCartridgeId(title, 'xword'),
    title,
    stage,
    words,
  };
}

function normalizeDragBucketFromJson(
  obj: any,
  topic: string,
  stage: string
): DragMatchCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.buckets)) return null;
  const zones: DragMatchZoneInput[] = [];
  const items: DragMatchItemInput[] = [];
  const bucketPalette = ['#38bdf8', '#10b981', '#a78bfa'];

  obj.buckets.slice(0, 3).forEach((b: any, bIdx: number) => {
    const label = cleanShortLabel(b?.label || `Group ${bIdx + 1}`, 26);
    const groupKey = `g${bIdx + 1}`;
    const rawItems = Array.isArray(b?.items) ? b.items : [];
    const added: string[] = [];
    for (const rawIt of rawItems) {
      const itemLabel = cleanShortLabel(typeof rawIt === 'string' ? rawIt : rawIt?.label || '', 24);
      if (!itemLabel || added.includes(itemLabel.toLowerCase())) continue;
      added.push(itemLabel.toLowerCase());
      items.push({
        label: itemLabel,
        group: groupKey,
        color: bucketPalette[bIdx % bucketPalette.length],
      });
      if (added.length >= 4) break;
    }
    if (added.length > 0) {
      zones.push({
        id: `zone-${groupKey}`,
        label,
        accept: groupKey,
        color: bucketPalette[bIdx % bucketPalette.length],
      });
    }
  });

  if (zones.length < 2 || items.length < 4) return null;
  const title = cleanShortLabel(obj.title || `${topic} Sorting Lab`, 52);
  const subtitle = cleanShortLabel(
    obj.subtitle || 'Drag each tile into the matching category bucket',
    76
  );
  return {
    kind: 'drag-bucket',
    id: slugifyCartridgeId(title, 'sort'),
    title,
    stage,
    subtitle,
    zones,
    items: items.slice(0, 10),
  };
}

function normalizeDragOrderFromJson(
  obj: any,
  topic: string,
  stage: string
): DragMatchCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.steps)) return null;
  const zones: DragMatchZoneInput[] = [];
  const items: DragMatchItemInput[] = [];
  const stepColors = ['#38bdf8', '#22d3ee', '#10b981', '#a78bfa', '#fb923c', '#f472b6'];

  obj.steps.slice(0, 6).forEach((st: any, idx: number) => {
    const label = cleanShortLabel(typeof st === 'string' ? st : st?.label || '', 26);
    if (!label) return;
    const hint = cleanShortLabel(typeof st === 'object' ? st?.hint || '' : '', 60);
    const slotKey = `step-${idx + 1}`;
    const color = stepColors[idx % stepColors.length];
    zones.push({
      id: `slot-${idx + 1}`,
      label: `Step ${idx + 1}`,
      accept: slotKey,
      hint: hint || `Place step ${idx + 1} in sequence`,
      color,
    });
    items.push({
      label,
      group: slotKey,
      hint: hint || `${label} belongs at step ${idx + 1}`,
      color,
    });
  });

  if (zones.length < 3) return null;
  const title = cleanShortLabel(obj.title || `${topic} Sequence Lab`, 52);
  const subtitle = cleanShortLabel(
    obj.subtitle || 'Drag the tiles into the exact chronological or logical order',
    76
  );
  return {
    kind: 'drag-order',
    id: slugifyCartridgeId(title, 'order'),
    title,
    stage,
    subtitle,
    zones,
    items,
  };
}

function normalizeStorybookFromJson(
  obj: any,
  topic: string,
  stage: string
): StorybookCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.pages)) return null;
  const pages: StorybookPageInput[] = [];
  const defaultEmojis = ['📖', '🌟', '🔎', '🌿', '🎉'];
  obj.pages.slice(0, 5).forEach((p: any, idx: number) => {
    const text = cleanShortLabel(typeof p === 'string' ? p : p?.text || '', 120);
    if (!text) return;
    pages.push({
      heading: cleanShortLabel(p?.heading || `Page ${idx + 1}`, 26),
      text,
      emoji: cleanShortLabel(p?.emoji || defaultEmojis[idx % defaultEmojis.length], 4),
    });
  });
  if (pages.length < 2) return null;
  const title = cleanShortLabel(obj.title || `${topic} Reader`, 48);
  return {
    kind: 'storybook',
    id: slugifyCartridgeId(title, 'reader'),
    title,
    stage,
    focusSound: cleanShortLabel(obj.focusSound || 'Phonics Focus', 28),
    pages,
  };
}

function normalizeSlideDeckFromJson(
  obj: any,
  topic: string,
  stage: string
): SlideDeckCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.slides)) return null;
  const slides: SlideDeckSlideInput[] = [];
  obj.slides.slice(0, 6).forEach((s: any, idx: number) => {
    const heading = cleanShortLabel(s?.heading || `Slide ${idx + 1}`, 54);
    const bullets = (Array.isArray(s?.bullets) ? s.bullets : [])
      .map((b: any) => cleanShortLabel(typeof b === 'string' ? b : b?.text || '', 96))
      .filter(Boolean)
      .slice(0, 4);
    if (!heading || bullets.length === 0) return;
    slides.push({
      badge: cleanShortLabel(s?.badge || `SLIDE ${idx + 1}`, 18),
      heading,
      subtitle: cleanShortLabel(s?.subtitle || '', 84) || undefined,
      bullets,
      callout: cleanShortLabel(s?.callout || '', 84) || undefined,
      notes: cleanShortLabel(s?.notes || '', 140) || undefined,
    });
  });
  if (slides.length < 2) return null;
  const title = cleanShortLabel(obj.title || `${topic} Deck`, 56);
  const shapes = normalizeStagePrimitives(obj.shapes, 6);
  return {
    kind: 'slide-deck',
    id: slugifyCartridgeId(title, 'deck'),
    title,
    stage,
    slides,
    ...(shapes.length > 0 ? { shapes } : {}),
  };
}

function normalizeHotspotDiagramFromJson(
  obj: any,
  topic: string,
  stage: string
): HotspotDiagramCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.pins)) return null;
  const pins: HotspotPinInput[] = [];
  obj.pins.slice(0, 6).forEach((p: any, idx: number) => {
    const label = cleanShortLabel(p?.label || `Point ${idx + 1}`, 28);
    const detail = cleanShortLabel(p?.detail || '', 150);
    if (!label || !detail) return;
    pins.push({
      label,
      detail,
      tag: cleanShortLabel(p?.tag || `POINT ${idx + 1}`, 18),
    });
  });
  if (pins.length < 3) return null;
  const title = cleanShortLabel(obj.title || `${topic} Diagram`, 56);
  const validMotifs: HotspotDiagramMotif[] = [
    'safety',
    'architecture',
    'machinery',
    'chemistry',
    'astronomy',
    'finance',
    'card-game',
    'generic',
  ];
  const motif: HotspotDiagramMotif = validMotifs.includes(obj.motif) ? obj.motif : 'generic';
  const shapes = normalizeStagePrimitives(obj.shapes, 8);
  return {
    kind: 'hotspot-diagram',
    id: slugifyCartridgeId(title, 'hot'),
    title,
    stage,
    subtitle: cleanShortLabel(obj.subtitle || 'Inspect every numbered checkpoint on stage', 76),
    motif,
    ...(shapes.length > 0 ? { shapes } : {}),
    pins,
  };
}

function normalizeScenarioQuizFromJson(
  obj: any,
  topic: string,
  stage: string
): ScenarioQuizCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.questions)) return null;
  const questions: ScenarioQuestionInput[] = [];
  obj.questions.slice(0, 5).forEach((q: any) => {
    const situation = cleanShortLabel(q?.situation || '', 160);
    const rawOpts = Array.isArray(q?.options) ? q.options : [];
    const options = rawOpts
      .slice(0, 3)
      .map((o: any) => ({
        label: cleanShortLabel(o?.label || '', 96),
        correct: Boolean(o?.correct),
        feedback: cleanShortLabel(o?.feedback || (o?.correct ? 'Correct decision.' : 'Review policy and try the safer action.'), 120),
      }))
      .filter((o: any) => o.label.length > 0);
    if (!situation || options.length < 2) return;
    if (!options.some((o: any) => o.correct)) options[0].correct = true;
    questions.push({ situation, options });
  });
  if (questions.length < 2) return null;
  const title = cleanShortLabel(obj.title || `${topic} Drill`, 56);
  return {
    kind: 'scenario-quiz',
    id: slugifyCartridgeId(title, 'drill'),
    title,
    stage,
    subtitle: cleanShortLabel(obj.subtitle || 'Select the best compliant action for each scenario', 76),
    questions,
  };
}

function normalizeInteractiveMapFromJson(
  obj: any,
  topic: string,
  stage: string
): InteractiveMapCartridgeSpec | null {
  if (!obj || !Array.isArray(obj.regions)) return null;
  const regions: InteractiveMapRegionInput[] = [];
  obj.regions.slice(0, 24).forEach((r: any, idx: number) => {
    const name = cleanShortLabel(r?.name || '', 56);
    if (!name) return;
    const code = String(r?.code || `R${idx + 1}`)
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 8) || `R${idx + 1}`;
    regions.push({
      code,
      name,
      capital: cleanShortLabel(r?.capital || '', 48) || undefined,
      group: cleanShortLabel(r?.group || 'Region', 32) || undefined,
      fact: cleanShortLabel(r?.fact || `Inspect ${name}.`, 160),
      pop: cleanShortLabel(r?.pop || r?.population || '', 28) || undefined,
      area: cleanShortLabel(r?.area || '', 28) || undefined,
    });
  });
  if (regions.length < 3) return null;
  const title = cleanShortLabel(obj.title || `${topic} Atlas`, 56);
  return {
    kind: 'interactive-map',
    id: slugifyCartridgeId(title, 'map'),
    title,
    stage,
    subtitle: cleanShortLabel(obj.subtitle || 'Tap any region to inspect · Switch layers · Zoom & Quiz', 84),
    capitalLabel: cleanShortLabel(obj.capitalLabel || 'Capital', 24) || 'Capital',
    regions,
    quizCount: Math.min(10, regions.length),
  };
}

// ============================================================================
// 3. TEACHER CUSTOM-LIST PARSER (0-MS DETERMINISTIC)
// ============================================================================

export function parseCustomTeacherLines(
  kind: SkillCartridgeKind,
  topic: string,
  stage: string,
  customLines: string
): AnySkillCartridgeSpec | null {
  const lines = String(customLines || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return null;

  const baseTitle = cleanShortLabel(topic || 'Custom Classroom Lesson', 50);

  if (kind === 'crossword') {
    const words: CrosswordWordInput[] = [];
    const seen = new Set<string>();
    for (const line of lines) {
      const m = line.match(/^([A-Za-z][A-Za-z\s-]{1,16})\s*[:\-–|]\s*(.+)$/);
      const rawWord = m ? m[1] : line.split(/\s+/)[0];
      const rawClue = m ? m[2] : `Key term from ${baseTitle}`;
      const word = rawWord.toUpperCase().replace(/[^A-Z]/g, '');
      if (word.length >= 2 && word.length <= 12 && !seen.has(word)) {
        seen.add(word);
        words.push({ word, clue: cleanShortLabel(rawClue, 90) });
      }
      if (words.length >= 8) break;
    }
    if (words.length >= 2) {
      return {
        kind: 'crossword',
        id: slugifyCartridgeId(baseTitle, 'xword'),
        title: `${baseTitle} Crossword`,
        stage,
        words,
      };
    }
    return null;
  }

  if (kind === 'drag-bucket') {
    const buckets: Array<{ label: string; items: string[] }> = [];
    for (const line of lines) {
      const sep = line.indexOf(':');
      if (sep <= 0) continue;
      const label = cleanShortLabel(line.slice(0, sep), 26);
      const itemList = line
        .slice(sep + 1)
        .split(/[,;|]/)
        .map((s) => cleanShortLabel(s, 24))
        .filter(Boolean);
      if (label && itemList.length > 0) {
        buckets.push({ label, items: itemList });
      }
      if (buckets.length >= 3) break;
    }
    if (buckets.length >= 2) {
      return normalizeDragBucketFromJson(
        { title: `${baseTitle} Sort`, buckets },
        baseTitle,
        stage
      );
    }
    return null;
  }

  if (kind === 'drag-order') {
    const steps = lines
      .slice(0, 6)
      .map((line) => {
        const stripped = line.replace(/^\d+[\).\s-]+/, '').trim();
        const [labelPart, hintPart] = stripped.split(/\s*[:\-–|]\s*/);
        return {
          label: cleanShortLabel(labelPart || stripped, 26),
          hint: cleanShortLabel(hintPart || '', 60),
        };
      })
      .filter((s) => s.label.length > 0);
    if (steps.length >= 2) {
      return normalizeDragOrderFromJson(
        { title: `${baseTitle} Sequence`, steps },
        baseTitle,
        stage
      );
    }
    return null;
  }

  if (kind === 'slide-deck') {
    const slides: SlideDeckSlideInput[] = lines.slice(0, 8).map((line, idx) => {
      const parts = line.split('|').map((p) => p.trim());
      const heading = cleanShortLabel(parts[0] || `Slide ${idx + 1}`, 54);
      const bullets = (parts[1] || parts[0] || '')
        .split(';')
        .map((b) => cleanShortLabel(b, 96))
        .filter(Boolean)
        .slice(0, 4);
      const callout = parts[2] ? cleanShortLabel(parts[2], 84) : undefined;
      return {
        badge: `SLIDE ${idx + 1}`,
        heading,
        bullets: bullets.length > 0 ? bullets : [heading],
        callout,
        notes: callout || `Presenter summary for ${heading}.`,
      };
    });
    if (slides.length >= 1) {
      return { kind: 'slide-deck', id: slugifyCartridgeId(baseTitle, 'deck'), title: baseTitle, stage, slides };
    }
    return null;
  }

  if (kind === 'hotspot-diagram') {
    const pins: HotspotPinInput[] = lines.slice(0, 6).map((line, idx) => {
      const parts = line.split('|').map((p) => p.trim());
      const label = cleanShortLabel(parts[0] || `Hotspot ${idx + 1}`, 28);
      const detail = cleanShortLabel(parts[1] || `Inspect ${label} before operating.`, 150);
      const tag = cleanShortLabel(parts[2] || `POINT ${idx + 1}`, 18);
      return { label, detail, tag };
    });
    if (pins.length >= 2) {
      return {
        kind: 'hotspot-diagram',
        id: slugifyCartridgeId(baseTitle, 'hot'),
        title: baseTitle,
        stage,
        motif: /safety|fire|hazard|workshop/i.test(baseTitle) ? 'safety' : /arch|web|server|cloud|code/i.test(baseTitle) ? 'architecture' : 'generic',
        pins,
      };
    }
    return null;
  }

  if (kind === 'scenario-quiz') {
    const questions: ScenarioQuestionInput[] = [];
    for (const line of lines.slice(0, 6)) {
      const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
      if (parts.length < 3) continue;
      const situation = cleanShortLabel(parts[0], 160);
      const options = parts.slice(1, 4).map((raw, oIdx) => {
        const isCorrect = raw.startsWith('*') || (oIdx === 0 && !parts.slice(1).some((p) => p.startsWith('*')));
        const label = cleanShortLabel(raw.replace(/^\*\s*/, ''), 96);
        return {
          label,
          correct: isCorrect,
          feedback: isCorrect
            ? `Correct: ${label} follows standard procedure.`
            : `Review protocol: "${label}" is not the safest or compliant choice.`,
        };
      });
      questions.push({ situation, options });
    }
    if (questions.length >= 1) {
      return { kind: 'scenario-quiz', id: slugifyCartridgeId(baseTitle, 'drill'), title: baseTitle, stage, questions };
    }
    return null;
  }

  if (kind === 'interactive-map') {
    const rawText = String(customLines || '').trim();
    const svgMatch = rawText.match(/<svg[\s\S]*?<\/svg>/i);
    const customSvg = svgMatch ? svgMatch[0] : undefined;
    const textWithoutSvg = customSvg ? rawText.replace(customSvg, '').trim() : rawText;
    const parsedRegions = textWithoutSvg ? parseInteractiveMapCsv(textWithoutSvg) : [];
    if (customSvg || parsedRegions.length >= 2) {
      return {
        kind: 'interactive-map',
        id: slugifyCartridgeId(baseTitle, 'map'),
        title: `${baseTitle} Atlas`,
        stage,
        subtitle: customSvg
          ? 'Custom SVG Atlas — click regions to inspect, zoom & quiz'
          : 'Tap any region to inspect · Switch layers · Zoom & Quiz',
        customSvg,
        regions: parsedRegions,
        quizCount: Math.min(10, Math.max(3, parsedRegions.length || 5)),
      };
    }
    return null;
  }

  // Storybook: one sentence/page per line
  const emojis = ['📖', '✨', '🌱', '🔎', '🎉'];
  const pages: StorybookPageInput[] = lines.slice(0, 5).map((line, idx) => {
    const cleaned = line.replace(/^(?:page\s*\d+[:.\s-]*|\d+[\).\s-]+)/i, '').trim();
    return {
      heading: `Page ${idx + 1}`,
      text: cleanShortLabel(cleaned, 120),
      emoji: emojis[idx % emojis.length],
    };
  });
  if (pages.length >= 1) {
    return {
      kind: 'storybook',
      id: slugifyCartridgeId(baseTitle, 'reader'),
      title: baseTitle,
      stage,
      focusSound: 'Teacher Reader',
      pages,
    };
  }
  return null;
}

// ============================================================================
// 4. OFFLINE ECO MODE MULTI-SUBJECT CURRICULUM TOPIC BANKS (0 WATTS / 0 BYTES)
// ============================================================================

interface EcoBankEntry<T> {
  keywords: string[];
  spec: T;
}

const ECO_CROSSWORDS: EcoBankEntry<Omit<CrosswordCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['tudor', 'henry', 'elizabeth', 'history', 'monarch', 'king', 'queen', 'armada'],
    spec: {
      title: 'The Tudors Crossword',
      words: [
        { word: 'TUDOR', clue: 'Royal dynasty that ruled England from 1485 to 1603' },
        { word: 'ARMADA', clue: 'Spanish fleet defeated by England in 1588' },
        { word: 'CROWN', clue: 'Golden symbol worn by a king or queen' },
        { word: 'TOWER', clue: 'London fortress where royal prisoners were held' },
        { word: 'ROSE', clue: 'Red and white flower emblem of the Tudor family' },
        { word: 'HENRY', clue: 'Tudor king famous for having six wives' },
      ],
    },
  },
  {
    keywords: ['space', 'planet', 'solar', 'orbit', 'moon', 'star', 'gravity', 'astronomy'],
    spec: {
      title: 'Solar System Crossword',
      words: [
        { word: 'PLANET', clue: 'Large body that orbits a star such as the Sun' },
        { word: 'ORBIT', clue: 'Curved path a moon or planet follows in space' },
        { word: 'SATURN', clue: 'Gas giant famous for its bright icy rings' },
        { word: 'COMET', clue: 'Icy space traveller that grows a glowing tail near the Sun' },
        { word: 'STAR', clue: 'Giant burning ball of gas like our Sun' },
        { word: 'MARS', clue: 'Dusty red planet fourth from the Sun' },
      ],
    },
  },
  {
    keywords: ['water', 'river', 'rain', 'weather', 'geography', 'climate', 'ocean', 'cloud'],
    spec: {
      title: 'Water Cycle & Rivers Crossword',
      words: [
        { word: 'RIVER', clue: 'Flowing channel of fresh water heading to the sea' },
        { word: 'VAPOUR', clue: 'Invisible water gas rising into the warm air' },
        { word: 'CLOUD', clue: 'Cluster of tiny cooled water droplets in the sky' },
        { word: 'DELTA', clue: 'Fan-shaped landform where a river meets the ocean' },
        { word: 'RAIN', clue: 'Liquid water falling back to Earth from clouds' },
        { word: 'EROSION', clue: 'Gradual wearing away of rock and soil by water' },
      ],
    },
  },
  {
    keywords: ['math', 'maths', 'fraction', 'geometry', 'angle', 'shape', 'algebra', 'number'],
    spec: {
      title: 'Maths & Geometry Crossword',
      words: [
        { word: 'ANGLE', clue: 'Amount of turn measured in degrees between two lines' },
        { word: 'PRIME', clue: 'Whole number greater than 1 with exactly two factors' },
        { word: 'RATIO', clue: 'Comparison showing how much of one quantity to another' },
        { word: 'AREA', clue: 'Amount of flat surface enclosed inside a 2D shape' },
        { word: 'MEDIAN', clue: 'Middle value when data is arranged in order' },
        { word: 'CHORD', clue: 'Straight line segment joining two points on a circle' },
      ],
    },
  },
  {
    keywords: ['re', 'religion', 'catholic', 'mass', 'sacrament', 'bible', 'faith', 'church', 'gospel'],
    spec: {
      title: 'Catholic Faith & Liturgy Crossword',
      words: [
        { word: 'GOSPEL', clue: 'Good News of Jesus Christ proclaimed at Mass' },
        { word: 'ALTAR', clue: 'Sacred table at the heart of the sanctuary' },
        { word: 'GRACE', clue: 'Free gift of God’s life and love in our souls' },
        { word: 'PSALM', clue: 'Sacred song of praise from the Old Testament' },
        { word: 'ADVENT', clue: 'Four-week season preparing for the birth of Christ' },
        { word: 'AMEN', clue: 'Hebrew word meaning truly or so be it' },
      ],
    },
  },
  {
    keywords: ['grammar', 'english', 'verb', 'noun', 'poetry', 'shakespeare', 'writing', 'literacy'],
    spec: {
      title: 'English Grammar & Poetry Crossword',
      words: [
        { word: 'SIMILE', clue: 'Comparison using the words like or as' },
        { word: 'VERB', clue: 'Action or state-of-being word in a sentence' },
        { word: 'STANZA', clue: 'Grouped block of lines forming a verse in a poem' },
        { word: 'NOUN', clue: 'Naming word for a person, place, thing, or idea' },
        { word: 'SONNET', clue: 'Classic fourteen-line poem used by Shakespeare' },
        { word: 'ADVERB', clue: 'Word that describes how, when, or where a verb happens' },
      ],
    },
  },
  {
    keywords: ['french', 'spanish', 'language', 'mfl', 'vocab', 'hola', 'bonjour'],
    spec: {
      title: 'French Vocabulary Crossword',
      words: [
        { word: 'MERCI', clue: 'Polite French word meaning thank you' },
        { word: 'ECOLE', clue: 'French word for school' },
        { word: 'LIVRE', clue: 'French word for a book you read' },
        { word: 'SOLEIL', clue: 'Bright yellow star in the sky — the sun in French' },
        { word: 'CHAT', clue: 'Purring household pet — cat in French' },
        { word: 'PAIN', clue: 'Freshly baked bread in French' },
      ],
    },
  },
  {
    keywords: ['science', 'biology', 'chemistry', 'physics', 'cell', 'atom', 'plant', 'force', 'energy'],
    spec: {
      title: 'Core Science Vocabulary Crossword',
      words: [
        { word: 'ENERGY', clue: 'Capacity to do work or cause physical change' },
        { word: 'PROTON', clue: 'Positively charged particle inside an atomic nucleus' },
        { word: 'OSMOSIS', clue: 'Movement of water across a partially permeable membrane' },
        { word: 'FORCE', clue: 'Push or pull measured in newtons' },
        { word: 'ATOM', clue: 'Smallest unit of an element that keeps its properties' },
        { word: 'CELL', clue: 'Basic living building block of all organisms' },
      ],
    },
  },
];

const ECO_DRAG_BUCKETS: EcoBankEntry<Omit<DragMatchCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['matter', 'solid', 'liquid', 'gas', 'state', 'chemistry', 'particle'],
    spec: {
      title: 'States of Matter Sort',
      subtitle: 'Sort each material into Solid, Liquid, or Gas',
      zones: [
        { id: 'z-solid', label: 'Solid', accept: 'solid', color: '#38bdf8' },
        { id: 'z-liquid', label: 'Liquid', accept: 'liquid', color: '#10b981' },
        { id: 'z-gas', label: 'Gas', accept: 'gas', color: '#a78bfa' },
      ],
      items: [
        { label: 'Ice Cube', group: 'solid', color: '#38bdf8' },
        { label: 'Iron Nail', group: 'solid', color: '#38bdf8' },
        { label: 'Granite Rock', group: 'solid', color: '#38bdf8' },
        { label: 'Rainwater', group: 'liquid', color: '#10b981' },
        { label: 'Olive Oil', group: 'liquid', color: '#10b981' },
        { label: 'Milk', group: 'liquid', color: '#10b981' },
        { label: 'Oxygen', group: 'gas', color: '#a78bfa' },
        { label: 'Steam', group: 'gas', color: '#a78bfa' },
        { label: 'Helium', group: 'gas', color: '#a78bfa' },
      ],
    },
  },
  {
    keywords: ['energy', 'renewable', 'fossil', 'solar', 'wind', 'climate', 'physics', 'geography'],
    spec: {
      title: 'Renewable vs Non-Renewable Energy',
      subtitle: 'Sort each energy source into the correct sustainability bucket',
      zones: [
        { id: 'z-ren', label: 'Renewable', accept: 'ren', color: '#10b981' },
        { id: 'z-non', label: 'Non-Renewable', accept: 'non', color: '#fb923c' },
      ],
      items: [
        { label: 'Solar Panels', group: 'ren', color: '#10b981' },
        { label: 'Wind Turbine', group: 'ren', color: '#10b981' },
        { label: 'Hydroelectric', group: 'ren', color: '#10b981' },
        { label: 'Geothermal', group: 'ren', color: '#10b981' },
        { label: 'Coal Seam', group: 'non', color: '#fb923c' },
        { label: 'Crude Oil', group: 'non', color: '#fb923c' },
        { label: 'Natural Gas', group: 'non', color: '#fb923c' },
        { label: 'Uranium Ore', group: 'non', color: '#fb923c' },
      ],
    },
  },
  {
    keywords: ['grammar', 'noun', 'verb', 'adjective', 'english', 'word', 'class', 'literacy'],
    spec: {
      title: 'Word Classes Sorting Lab',
      subtitle: 'Sort each word into Noun, Verb, or Adjective',
      zones: [
        { id: 'z-noun', label: 'Noun', accept: 'noun', color: '#38bdf8' },
        { id: 'z-verb', label: 'Verb', accept: 'verb', color: '#10b981' },
        { id: 'z-adj', label: 'Adjective', accept: 'adj', color: '#a78bfa' },
      ],
      items: [
        { label: 'Cathedral', group: 'noun', color: '#38bdf8' },
        { label: 'Compass', group: 'noun', color: '#38bdf8' },
        { label: 'Volcano', group: 'noun', color: '#38bdf8' },
        { label: 'Sprint', group: 'verb', color: '#10b981' },
        { label: 'Discover', group: 'verb', color: '#10b981' },
        { label: 'Whisper', group: 'verb', color: '#10b981' },
        { label: 'Brilliant', group: 'adj', color: '#a78bfa' },
        { label: 'Ancient', group: 'adj', color: '#a78bfa' },
        { label: 'Gentle', group: 'adj', color: '#a78bfa' },
      ],
    },
  },
  {
    keywords: ['conductor', 'insulator', 'circuit', 'electric', 'metal', 'wire'],
    spec: {
      title: 'Electrical Conductors & Insulators',
      subtitle: 'Sort each everyday material by whether it conducts electricity',
      zones: [
        { id: 'z-cond', label: 'Conductors', accept: 'cond', color: '#38bdf8' },
        { id: 'z-ins', label: 'Insulators', accept: 'ins', color: '#f472b6' },
      ],
      items: [
        { label: 'Copper Wire', group: 'cond', color: '#38bdf8' },
        { label: 'Silver Coin', group: 'cond', color: '#38bdf8' },
        { label: 'Aluminium Foil', group: 'cond', color: '#38bdf8' },
        { label: 'Graphite Rod', group: 'cond', color: '#38bdf8' },
        { label: 'Rubber Glove', group: 'ins', color: '#f472b6' },
        { label: 'Glass Jar', group: 'ins', color: '#f472b6' },
        { label: 'Dry Wood', group: 'ins', color: '#f472b6' },
        { label: 'Plastic Ruler', group: 'ins', color: '#f472b6' },
      ],
    },
  },
  {
    keywords: ['sacrament', 're', 'catholic', 'church', 'initiation', 'healing', 'service'],
    spec: {
      title: 'The Seven Sacraments Sort',
      subtitle: 'Group the Sacraments into Initiation, Healing, or Service',
      zones: [
        { id: 'z-init', label: 'Initiation', accept: 'init', color: '#38bdf8' },
        { id: 'z-heal', label: 'Healing', accept: 'heal', color: '#10b981' },
        { id: 'z-serv', label: 'Service', accept: 'serv', color: '#a78bfa' },
      ],
      items: [
        { label: 'Baptism', group: 'init', color: '#38bdf8' },
        { label: 'Confirmation', group: 'init', color: '#38bdf8' },
        { label: 'Eucharist', group: 'init', color: '#38bdf8' },
        { label: 'Reconciliation', group: 'heal', color: '#10b981' },
        { label: 'Anointing Sick', group: 'heal', color: '#10b981' },
        { label: 'Holy Orders', group: 'serv', color: '#a78bfa' },
        { label: 'Matrimony', group: 'serv', color: '#a78bfa' },
      ],
    },
  },
  {
    keywords: ['animal', 'vertebrate', 'mammal', 'reptile', 'bird', 'biology', 'living', 'cell'],
    spec: {
      title: 'Vertebrate Classes Sort',
      subtitle: 'Sort each animal into Mammal, Bird, or Reptile',
      zones: [
        { id: 'z-mam', label: 'Mammals', accept: 'mam', color: '#38bdf8' },
        { id: 'z-bird', label: 'Birds', accept: 'bird', color: '#10b981' },
        { id: 'z-rep', label: 'Reptiles', accept: 'rep', color: '#fb923c' },
      ],
      items: [
        { label: 'Dolphin', group: 'mam', color: '#38bdf8' },
        { label: 'Hedgehog', group: 'mam', color: '#38bdf8' },
        { label: 'Bat', group: 'mam', color: '#38bdf8' },
        { label: 'Kingfisher', group: 'bird', color: '#10b981' },
        { label: 'Penguin', group: 'bird', color: '#10b981' },
        { label: 'Barn Owl', group: 'bird', color: '#10b981' },
        { label: 'Chameleon', group: 'rep', color: '#fb923c' },
        { label: 'Sea Turtle', group: 'rep', color: '#fb923c' },
        { label: 'Adder Snake', group: 'rep', color: '#fb923c' },
      ],
    },
  },
];

const ECO_DRAG_ORDERS: EcoBankEntry<Omit<DragMatchCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['water', 'cycle', 'rain', 'evaporation', 'geography', 'cloud'],
    spec: {
      title: 'Order the Water Cycle',
      subtitle: 'Place the four stages of the water cycle in exact order',
      zones: [
        { id: 'slot-1', label: 'Step 1', accept: 's1', color: '#38bdf8' },
        { id: 'slot-2', label: 'Step 2', accept: 's2', color: '#22d3ee' },
        { id: 'slot-3', label: 'Step 3', accept: 's3', color: '#10b981' },
        { id: 'slot-4', label: 'Step 4', accept: 's4', color: '#a78bfa' },
      ],
      items: [
        { label: 'Evaporation', group: 's1', hint: 'Sun warms ocean water into rising vapour', color: '#38bdf8' },
        { label: 'Condensation', group: 's2', hint: 'Cooling vapour forms clouds high in the sky', color: '#22d3ee' },
        { label: 'Precipitation', group: 's3', hint: 'Heavy droplets fall as rain, hail, or snow', color: '#10b981' },
        { label: 'Collection', group: 's4', hint: 'Rivers return water back to lakes and seas', color: '#a78bfa' },
      ],
    },
  },
  {
    keywords: ['tudor', 'monarch', 'history', 'king', 'queen', 'henry', 'timeline'],
    spec: {
      title: 'Tudor Monarchs Timeline',
      subtitle: 'Arrange the five Tudor monarchs from 1485 to 1603',
      zones: [
        { id: 'slot-1', label: '1485', accept: 's1', color: '#38bdf8' },
        { id: 'slot-2', label: '1509', accept: 's2', color: '#22d3ee' },
        { id: 'slot-3', label: '1547', accept: 's3', color: '#10b981' },
        { id: 'slot-4', label: '1553', accept: 's4', color: '#a78bfa' },
        { id: 'slot-5', label: '1558', accept: 's5', color: '#fb923c' },
      ],
      items: [
        { label: 'Henry VII', group: 's1', hint: 'Won the Battle of Bosworth in 1485', color: '#38bdf8' },
        { label: 'Henry VIII', group: 's2', hint: 'Crowned in 1509; famous for six wives', color: '#22d3ee' },
        { label: 'Edward VI', group: 's3', hint: 'Became boy king at age nine in 1547', color: '#10b981' },
        { label: 'Mary I', group: 's4', hint: 'First crowned queen regnant in 1553', color: '#a78bfa' },
        { label: 'Elizabeth I', group: 's5', hint: 'Ruled during the Golden Age from 1558', color: '#fb923c' },
      ],
    },
  },
  {
    keywords: ['digest', 'digestion', 'food', 'stomach', 'biology', 'body', 'human'],
    spec: {
      title: 'Journey Through Digestion',
      subtitle: 'Order the organs food travels through during digestion',
      zones: [
        { id: 'slot-1', label: 'Start', accept: 's1', color: '#38bdf8' },
        { id: 'slot-2', label: 'Step 2', accept: 's2', color: '#22d3ee' },
        { id: 'slot-3', label: 'Step 3', accept: 's3', color: '#10b981' },
        { id: 'slot-4', label: 'Step 4', accept: 's4', color: '#a78bfa' },
        { id: 'slot-5', label: 'Finish', accept: 's5', color: '#fb923c' },
      ],
      items: [
        { label: 'Mouth', group: 's1', hint: 'Teeth chew food and saliva begins starch digestion', color: '#38bdf8' },
        { label: 'Oesophagus', group: 's2', hint: 'Muscular tube pushes food down by peristalsis', color: '#22d3ee' },
        { label: 'Stomach', group: 's3', hint: 'Acid and enzymes churn food into liquid chyme', color: '#10b981' },
        { label: 'Small Intestine', group: 's4', hint: 'Villi absorb nutrients into the bloodstream', color: '#a78bfa' },
        { label: 'Large Intestine', group: 's5', hint: 'Absorbs remaining water before waste leaves', color: '#fb923c' },
      ],
    },
  },
  {
    keywords: ['mass', 'liturgy', 're', 'catholic', 'eucharist', 'church'],
    spec: {
      title: 'Order of the Mass',
      subtitle: 'Arrange the four main parts of the Catholic Mass in order',
      zones: [
        { id: 'slot-1', label: 'Part 1', accept: 's1', color: '#38bdf8' },
        { id: 'slot-2', label: 'Part 2', accept: 's2', color: '#10b981' },
        { id: 'slot-3', label: 'Part 3', accept: 's3', color: '#a78bfa' },
        { id: 'slot-4', label: 'Part 4', accept: 's4', color: '#fb923c' },
      ],
      items: [
        { label: 'Introductory Rites', group: 's1', hint: 'Gathering, Sign of the Cross, and Gloria', color: '#38bdf8' },
        { label: 'Liturgy of the Word', group: 's2', hint: 'Scripture readings, Psalm, Gospel, and Creed', color: '#10b981' },
        { label: 'Liturgy of Eucharist', group: 's3', hint: 'Offertory, Consecration, and Holy Communion', color: '#a78bfa' },
        { label: 'Concluding Rites', group: 's4', hint: 'Final Blessing and dismissal to serve in peace', color: '#fb923c' },
      ],
    },
  },
  {
    keywords: ['scientific', 'method', 'experiment', 'science', 'hypothesis', 'plant', 'life'],
    spec: {
      title: 'The Scientific Method',
      subtitle: 'Place the five steps of a fair scientific investigation in order',
      zones: [
        { id: 'slot-1', label: 'Step 1', accept: 's1', color: '#38bdf8' },
        { id: 'slot-2', label: 'Step 2', accept: 's2', color: '#22d3ee' },
        { id: 'slot-3', label: 'Step 3', accept: 's3', color: '#10b981' },
        { id: 'slot-4', label: 'Step 4', accept: 's4', color: '#a78bfa' },
        { id: 'slot-5', label: 'Step 5', accept: 's5', color: '#fb923c' },
      ],
      items: [
        { label: 'Ask a Question', group: 's1', hint: 'Observe the world and define what to test', color: '#38bdf8' },
        { label: 'Form Hypothesis', group: 's2', hint: 'Make a testable scientific prediction', color: '#22d3ee' },
        { label: 'Run Fair Test', group: 's3', hint: 'Change one variable and control all others', color: '#10b981' },
        { label: 'Analyse Results', group: 's4', hint: 'Check measurements, averages, and graphs', color: '#a78bfa' },
        { label: 'Draw Conclusion', group: 's5', hint: 'Explain whether evidence supports your prediction', color: '#fb923c' },
      ],
    },
  },
];

const ECO_STORYBOOKS: EcoBankEntry<Omit<StorybookCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['space', 'moon', 'star', 'rocket', 'planet', 'night'],
    spec: {
      title: 'Moon Trip in a Zoom Ship',
      focusSound: 'oo / ar Digraphs',
      pages: [
        { heading: 'Ready to Zoom', emoji: '🚀', text: 'Sam got in the big red ship to zoom up to the moon.' },
        { heading: 'Up Past the Stars', emoji: '✨', text: 'The ship went far up into the dark night sky.' },
        { heading: 'Soft Moon Dust', emoji: '🌕', text: 'Sam put on his moon boots and stepped on soft grey dust.' },
        { heading: 'A Bright Star', emoji: '🔭', text: 'He saw a sharp bright star spark in the deep dark sky.' },
        { heading: 'Back Home Soon', emoji: '🏡', text: 'Soon Sam zoomed back home to tell his mum all he saw.' },
      ],
    },
  },
  {
    keywords: ['garden', 'seed', 'plant', 'rain', 'sun', 'tree', 'bee', 'nature', 'spring'],
    spec: {
      title: 'The Green Seed in the Rain',
      focusSound: 'ee / ai Digraphs',
      pages: [
        { heading: 'A Tiny Seed', emoji: '🌱', text: 'Pip dug a deep spot in the damp soil for a tiny seed.' },
        { heading: 'Soft Spring Rain', emoji: '🌧️', text: 'Cool rain fell from a grey cloud and gave the seed a drink.' },
        { heading: 'Warm Sunbeams', emoji: '☀️', text: 'Bright sunbeams warmed the soil and a green shoot popped up.' },
        { heading: 'A Busy Bee', emoji: '🐝', text: 'Soon a sweet yellow bloom opened and a bee came to feed.' },
        { heading: 'Tall and Strong', emoji: '🌻', text: 'Pip smiled to see the tall green plant sway in the breeze.' },
      ],
    },
  },
  {
    keywords: ['kind', 'friend', 'help', 'faith', 'share', 'virtue', 'school', 're'],
    spec: {
      title: 'Ben Shares His Red Coat',
      focusSound: 'sh / ch / oa Digraphs',
      pages: [
        { heading: 'A Chilly Walk', emoji: '🌬️', text: 'Ben walked down the chill lane in his thick red coat.' },
        { heading: 'A Sad Friend', emoji: '🧒', text: 'He saw Max shiver on a bench by the oak tree.' },
        { heading: 'Kind Hands', emoji: '🤝', text: 'Ben ran up and gave Max his warm wool scarf to share.' },
        { heading: 'Warm Tea Together', emoji: '☕', text: 'They walked back to school and sat by the bright hall.' },
        { heading: 'A Happy Heart', emoji: '💛', text: 'Small acts of kindness make each day shine bright.' },
      ],
    },
  },
  {
    keywords: ['cat', 'dog', 'fox', 'fish', 'ship', 'phonics', 'cvc', 'pet', 'animal'],
    spec: {
      title: 'Chip the Pup at the Beach',
      focusSound: 'ch / sh / ea Digraphs',
      pages: [
        { heading: 'Off to the Sea', emoji: '🐕', text: 'Chip the pup ran fast down the soft sand to the sea.' },
        { heading: 'A Big Shell', emoji: '🐚', text: 'He dug by a rock and found a pink shell with a shine.' },
        { heading: 'Splash in Waves', emoji: '🌊', text: 'A cool wave came in with a loud splash on his paws.' },
        { heading: 'Lunch on a Rug', emoji: '🧺', text: 'Chip sat on a clean rug and munched a crisp dog treat.' },
        { heading: 'Nap Time', emoji: '🌅', text: 'At dusk Chip curled up and had a sweet dream of the beach.' },
      ],
    },
  },
];

const ECO_SLIDE_DECKS: EcoBankEntry<Omit<SlideDeckCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['fire', 'safety', 'hse', 'health', 'ppe', 'evacuation', 'induction', 'hazard'],
    spec: {
      title: 'Workplace Fire Safety Induction',
      slides: [
        {
          badge: 'PREVENTION',
          heading: 'Preventing Workplace Fires',
          subtitle: 'Daily habits that stop ignition before it starts',
          bullets: [
            'Keep fire doors closed and escape corridors 100% unobstructed at all times',
            'Inspect power cables before use—never overload extension leads or sockets',
            'Store solvents and aerosols in locked, ventilated COSHH cabinets',
          ],
          callout: 'Report damaged leads or wedged fire doors immediately',
          notes: 'Confirm every attendee knows the nearest fire exit from their workstation.',
        },
        {
          badge: 'RESPONSE',
          heading: 'Raise Alarm & Evacuate',
          subtitle: 'Act within seconds when smoke or flames appear',
          bullets: [
            'Activate the nearest red manual call point and warn nearby colleagues',
            'Close doors behind you to contain smoke; never stop to collect belongings',
            'Use stairs only—lifts automatically isolate during an alarm',
          ],
          callout: 'Only tackle a small bin fire if trained and your exit stays behind you',
          notes: 'Remind staff that personal safety always overrides equipment recovery.',
        },
        {
          badge: 'MUSTER',
          heading: 'Assembly Point & Roll Call',
          subtitle: 'Account for every colleague and visitor',
          bullets: [
            'Walk briskly to Assembly Point A and stay clear of emergency vehicle lanes',
            'Check in with your Floor Fire Warden and report anyone missing',
            'Never re-enter the building until the Incident Commander gives all-clear',
          ],
          callout: 'Zero unrecorded departures—sign in/out whenever entering site',
          notes: 'Review who the appointed Fire Wardens are for this shift.',
        },
      ],
    },
  },
  {
    keywords: ['git', 'code', 'ci', 'cd', 'software', 'program', 'engineering', 'dev', 'deploy'],
    spec: {
      title: 'Git Branching & CI/CD Workflow',
      slides: [
        {
          badge: 'BRANCHING',
          heading: 'Clean Feature Branches',
          subtitle: 'Keep main deployable at every commit',
          bullets: [
            'Branch from an up-to-date main using clear names (feat/, fix/, chore/)',
            'Keep commits atomic so code review and git bisect stay effortless',
            'Never commit API keys, secrets, or unreviewed binary blobs',
          ],
          callout: 'Small PRs (< 300 lines) get reviewed 3× faster with fewer bugs',
          notes: 'Show how protected branches enforce status checks before merge.',
        },
        {
          badge: 'AUTOMATION',
          heading: 'Continuous Integration Gates',
          subtitle: 'Automated checks catch regressions before humans do',
          bullets: [
            'TypeScript strict type-checking and linter run on every push',
            'Unit and invariant tests verify critical runtime guarantees',
            'Production bundle budget check blocks accidental dependency bloat',
          ],
          callout: 'Treat broken CI as top priority before starting new features',
          notes: 'Walk through the local build & test commands developers run pre-push.',
        },
        {
          badge: 'DELIVERY',
          heading: 'Safe Staging & Rollback',
          subtitle: 'Ship incrementally with deterministic rollback',
          bullets: [
            'Deploy immutable build artifacts to staging and smoke-test live paths',
            'Tag releases semantically and keep rollback steps one command away',
            'Monitor error rates and latency for 15 minutes after promotion',
          ],
          callout: 'If a release degrades health metrics, roll back first and debug second',
          notes: 'Highlight where release logs and rollback runbooks live.',
        },
      ],
    },
  },
  {
    keywords: ['gdpr', 'cyber', 'security', 'privacy', 'compliance', 'data', 'phishing'],
    spec: {
      title: 'GDPR & Data Security Essentials',
      slides: [
        {
          badge: 'PRINCIPLES',
          heading: 'Handling Personal Data Lawfully',
          subtitle: 'Collect only what is needed and protect it end to end',
          bullets: [
            'Apply data minimisation—never store sensitive fields without clear purpose',
            'Lock workstations whenever stepping away and encrypt portable drives',
            'Share personal records strictly over approved, access-controlled channels',
          ],
          callout: 'When in doubt, ask the Data Protection Officer before exporting data',
          notes: 'Give concrete examples of personal vs special-category data.',
        },
        {
          badge: 'DEFENCE',
          heading: 'Spotting Phishing & Social Engineering',
          subtitle: 'Pause before clicking urgent requests',
          bullets: [
            'Inspect sender domains closely for look-alike spelling or external tags',
            'Verify bank, password, or data requests via a known phone number',
            'Use strong unique passphrases with hardware or app-based MFA',
          ],
          callout: 'Report suspicious emails in 1 click—even if you accidentally clicked',
          notes: 'Emphasise a blame-free reporting culture so incidents are caught fast.',
        },
        {
          badge: 'BREACHES',
          heading: '72-Hour Breach Escalation',
          subtitle: 'Fast internal reporting protects individuals and the organisation',
          bullets: [
            'Misdirected emails, lost laptops, or unauthorised access count as incidents',
            'Notify IT Security & DPO immediately—do not try to quietly cover up',
            'Preserve logs and timestamps so containment starts within minutes',
          ],
          callout: 'Regulatory clock starts at discovery: escalate within 1 hour internally',
          notes: 'Share the internal security hotline and incident form URL.',
        },
      ],
    },
  },
  {
    keywords: ['solar', 'planet', 'space', 'science', 'orbit', 'school', 'lesson'],
    spec: {
      title: 'Solar System & Planetary Orbits',
      slides: [
        {
          badge: 'INNER PLANETS',
          heading: 'Rocky Terrestrial Worlds',
          subtitle: 'Mercury, Venus, Earth, and Mars orbit close to the Sun',
          bullets: [
            'Dense silicate crusts and metallic cores formed in the warm inner disc',
            'Earth sits inside the habitable zone where liquid water remains stable',
            'Shorter orbital radii mean much faster orbital speeds and shorter years',
          ],
          callout: 'Earth completes one orbit in 365.25 days at ~29.8 km/s',
          notes: 'Compare orbital speed of Mercury (~47 km/s) vs Mars (~24 km/s).',
        },
        {
          badge: 'OUTER GIANTS',
          heading: 'Gas & Ice Giants Beyond the Frost Line',
          subtitle: 'Jupiter, Saturn, Uranus, and Neptune dominate outer mass',
          bullets: [
            'Jupiter holds more than twice the mass of all other planets combined',
            'Saturn’s bright rings consist of billions of water-ice and rock particles',
            'Uranus and Neptune are ice giants rich in water, ammonia, and methane',
          ],
          callout: 'Gravity from Jupiter helps deflect many long-period comets',
          notes: 'Highlight Galileo’s discovery of Jupiter’s four largest moons.',
        },
        {
          badge: 'GRAVITY',
          heading: 'Why Planets Stay in Orbit',
          subtitle: 'Forward velocity balanced by solar gravitational pull',
          bullets: [
            'Every planet constantly falls toward the Sun while moving sideways fast enough to miss',
            'Kepler’s laws describe elliptical paths that sweep equal areas in equal times',
            'Doubling orbital distance reduces gravitational pull by a factor of four',
          ],
          callout: 'Inverse-square law: F = G · m1 · m2 / r²',
          notes: 'Launch the Solar System 3D simulation next for hands-on orbital trials.',
        },
      ],
    },
  },
];

const ECO_HOTSPOT_DIAGRAMS: EcoBankEntry<Omit<HotspotDiagramCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['safety', 'workshop', 'fire', 'hse', 'ppe', 'emergency', 'floor'],
    spec: {
      title: 'Workshop Safety & Emergency Station',
      motif: 'safety',
      subtitle: 'Inspect every mandatory safety checkpoint around the floor',
      pins: [
        { label: 'Emergency Stop Switch', tag: 'ISOLATION', detail: 'Red mushroom button isolates 3-phase power across the operations bay within 200 ms.' },
        { label: 'Fire Extinguisher Point', tag: 'FIRE', detail: 'CO2 for live electrical panels; Foam for flammable liquids. Verify green pressure gauge weekly.' },
        { label: 'Clear Escape Corridor', tag: 'EGRESS', detail: 'Maintain 1.2 m clear width to the North Muster Point. Never park pallets or trolleys here.' },
        { label: 'Eye Wash & First Aid', tag: 'MEDICAL', detail: 'Flush chemical splashes for 15 minutes continuously and log every kit item used.' },
        { label: 'Mandatory PPE Locker', tag: 'PPE', detail: 'Safety spectacles, hearing protection, and steel-toe boots required beyond the yellow line.' },
      ],
    },
  },
  {
    keywords: ['arch', 'web', 'software', 'system', 'server', 'offline', 'code', 'engineering'],
    spec: {
      title: 'Offline-First Web Architecture',
      motif: 'architecture',
      subtitle: 'Inspect how decoupled layers achieve sub-20 KB boot and 100% offline execution',
      pins: [
        { label: 'Zero-Bloat SPA Shell', tag: 'FRONTEND', detail: 'Native TypeScript shell (< 20 KB gzipped) renders routes in-memory with zero framework overhead.' },
        { label: 'Declarative AST VM', tag: 'ENGINE', detail: 'Generic 60 FPS vector & physics runtime loads compact .astb bytecode with zero GC churn.' },
        { label: 'Hypervisor & Policy Gate', tag: 'SECURITY', detail: 'Allowlisted directive bridge validates every route, variable, and WebMCP tool invocation.' },
        { label: 'Service Worker Cache', tag: 'OFFLINE', detail: 'Precaches shell, player, and lexicons so classrooms and air-gapped sites run at 0 bytes/session.' },
        { label: 'Local IndexedDB Vault', tag: 'STORAGE', detail: 'Persists user-authored cartridges, notes, and custom packs privately on-device.' },
      ],
    },
  },
  {
    keywords: ['machine', 'panel', 'loto', 'plc', 'control', 'lab', 'science', 'apparatus'],
    spec: {
      title: 'Machinery Lockout & Control Panel',
      motif: 'machinery',
      subtitle: 'Verify every isolation and monitoring point prior to servicing',
      pins: [
        { label: 'Main Rotary Isolator', tag: 'LOTO', detail: 'Turn to OFF and apply your personal padlock and signed danger tag before opening guards.' },
        { label: 'Pressure Relief Valve', tag: 'PNEUMATIC', detail: 'Bleed stored compressed air lines until the manifold gauge reads 0.0 bar.' },
        { label: 'PLC Status Display', tag: 'TELEMETRY', detail: 'Confirm RUN indicator drops to SAFE-STOP and zero active interlock faults remain.' },
        { label: 'Guard Interlock Switch', tag: 'SAFETY', detail: 'Magnetic door switch halts drive motors immediately if inspection panels open.' },
        { label: 'Zero-Energy Test Button', tag: 'VERIFY', detail: 'Press Start after locking out to prove zero residual electrical or mechanical energy.' },
      ],
    },
  },
];

const ECO_SCENARIO_QUIZZES: EcoBankEntry<Omit<ScenarioQuizCartridgeSpec, 'kind' | 'stage'>>[] = [
  {
    keywords: ['safety', 'hazard', 'hse', 'fire', 'ppe', 'workplace', 'health'],
    spec: {
      title: 'Workplace Hazard Response Drill',
      subtitle: 'Evaluate each real-world hazard and select the compliant response',
      questions: [
        {
          situation: 'You spot a frayed power lead on a corded workshop drill with exposed copper wires. What should you do first?',
          options: [
            { label: 'Unplug safely, attach an Out-of-Service tag, and report it', correct: true, feedback: 'Correct! Isolating and tagging stops anyone else from receiving an electric shock.' },
            { label: 'Wrap insulating tape over the nick and finish the shift', correct: false, feedback: 'Unsafe: temporary tape repairs on damaged mains cables violate electrical safety rules.' },
            { label: 'Place it back on the rack and mention it next week', correct: false, feedback: 'Unsafe: leaving defective electrical equipment unmarked puts colleagues at immediate risk.' },
          ],
        },
        {
          situation: 'A delivery pallet has been left blocking half of the marked fire exit corridor. What is the required action?',
          options: [
            { label: 'Move the pallet immediately to a designated bay and log a near-miss', correct: true, feedback: 'Correct! Fire exits must remain 100% clear at all times—never defer clearance.' },
            { label: 'Leave it because the driver expects to collect it in 20 minutes', correct: false, feedback: 'Non-compliant: emergencies happen without warning; blocked egress is an immediate hazard.' },
            { label: 'Put a cone next to it so colleagues walk carefully past', correct: false, feedback: 'Non-compliant: a cone does not restore required legal escape route width.' },
          ],
        },
        {
          situation: 'You find an unlabelled bottle of clear solvent sitting on a shared bench. How should you handle it?',
          options: [
            { label: 'Quarantine it without sniffing and notify the COSHH supervisor', correct: true, feedback: 'Correct! Unlabelled chemicals must be quarantined until identified or safely disposed of.' },
            { label: 'Sniff the open cap carefully to check if it is water or alcohol', correct: false, feedback: 'Hazardous: inhaling unknown chemical vapour can cause severe respiratory harm.' },
            { label: 'Pour it down the nearest sink with plenty of cold water', correct: false, feedback: 'Hazardous: unknown solvents can react violently or contaminate drainage systems.' },
          ],
        },
      ],
    },
  },
  {
    keywords: ['cyber', 'phishing', 'gdpr', 'security', 'data', 'compliance', 'email'],
    spec: {
      title: 'Phishing & Data Security Compliance',
      subtitle: 'Decide how to handle realistic cyber and data protection incidents',
      questions: [
        {
          situation: 'An email appearing to be from the Finance Director demands an urgent invoice transfer to a new bank account within 30 minutes.',
          options: [
            { label: 'Verify independently using a known internal phone number and report the email', correct: true, feedback: 'Correct! Out-of-band callback verification defeats CEO fraud and BEC phishing.' },
            { label: 'Reply to the email asking the sender to confirm the sort code', correct: false, feedback: 'Risky: replying only reaches the attacker who controls the spoofed thread.' },
            { label: 'Process the transfer immediately so the supplier is not delayed', correct: false, feedback: 'High risk: artificial urgency is the #1 hallmark of payment-diversion fraud.' },
          ],
        },
        {
          situation: 'You accidentally send a spreadsheet containing customer phone numbers to the wrong external recipient. What must you do?',
          options: [
            { label: 'Report immediately to IT Security and the Data Protection Officer', correct: true, feedback: 'Correct! Fast internal escalation lets the DPO assess risk within the 72-hour GDPR window.' },
            { label: 'Delete the sent email from your outbox and say nothing', correct: false, feedback: 'Non-compliant: deleting your local copy does not erase the recipient’s copy or resolve the breach.' },
            { label: 'Wait to see if the recipient replies before escalating', correct: false, feedback: 'Non-compliant: delaying breach notification increases legal and customer harm.' },
          ],
        },
        {
          situation: 'You need to work on a confidential report on a train using a company laptop. What is best practice?',
          options: [
            { label: 'Use a privacy screen filter, mobile hotspot/VPN, and lock the screen whenever stepping away', correct: true, feedback: 'Correct! Combining visual privacy, encrypted network, and screen lock protects data in transit.' },
            { label: 'Connect to open public Wi-Fi without VPN because the page uses HTTP', correct: false, feedback: 'Unsafe: unencrypted public Wi-Fi exposes traffic to interception.' },
            { label: 'Copy the database to an unencrypted USB stick for quick offline edits', correct: false, feedback: 'Non-compliant: unencrypted removable media risks severe breach if misplaced.' },
          ],
        },
      ],
    },
  },
  {
    keywords: ['code', 'programming', 'software', 'review', 'sql', 'dev', 'engineering'],
    spec: {
      title: 'Secure Coding & Review Drill',
      subtitle: 'Spot and remediate common production security pitfalls',
      questions: [
        {
          situation: 'A pull request builds a SQL query by concatenating req.query.email directly into a SELECT string. What review decision should you make?',
          options: [
            { label: 'Request changes: replace string concatenation with parameterized queries', correct: true, feedback: 'Correct! Parameterized queries eliminate SQL injection completely.' },
            { label: 'Approve if the frontend already validates the email format', correct: false, feedback: 'Unsafe: attackers bypass client-side validation trivially with direct HTTP calls.' },
            { label: 'Approve after adding a regex that strips single quotes', correct: false, feedback: 'Fragile: denylist escaping misses edge cases; always use bound parameters.' },
          ],
        },
        {
          situation: 'A developer proposes putting a third-party secret API key into VITE_API_SECRET so browser code can call the vendor directly.',
          options: [
            { label: 'Block merge: keep secrets server-side in process.env behind an /api proxy route', correct: true, feedback: 'Correct! Anything prefixed VITE_ is compiled straight into public browser bundles.' },
            { label: 'Allow it as long as the key is Base64-encoded in the client bundle', correct: false, feedback: 'Unsafe: Base64 is trivially reversible in seconds from DevTools.' },
            { label: 'Allow it for staging builds only and remember to remove it later', correct: false, feedback: 'Unsafe: leaked staging keys often grant real infrastructure or billing access.' },
          ],
        },
        {
          situation: 'An interactive page renders user-submitted notes directly via element.innerHTML. What is the safest fix?',
          options: [
            { label: 'Render untrusted strings with textContent or properly escaped templates', correct: true, feedback: 'Correct! textContent treats input strictly as text and prevents XSS script execution.' },
            { label: 'Keep innerHTML and strip <script> tags with replace()', correct: false, feedback: 'Unsafe: event handlers like <img onerror=...> bypass naive <script> stripping.' },
            { label: 'Leave innerHTML since only logged-in users can submit notes', correct: false, feedback: 'Unsafe: authenticated XSS still compromises other users and admins.' },
          ],
        },
      ],
    },
  },
];

function scoreBankMatch(topicLower: string, keywords: string[]): number {
  let score = 0;
  for (const kw of keywords) {
    if (topicLower.includes(kw)) score += kw.length >= 5 ? 3 : 2;
  }
  return score;
}

function buildEcoFallbackSpec(
  kind: SkillCartridgeKind,
  topic: string,
  stage: string
): { spec: AnySkillCartridgeSpec; matchedBank: boolean } {
  const cleanTopic = cleanShortLabel(topic || 'Classroom Lesson', 46);
  const topicLower = cleanTopic.toLowerCase();

  if (kind === 'slide-deck') {
    let best: EcoBankEntry<Omit<SlideDeckCartridgeSpec, 'kind' | 'stage'>> | null = null;
    let bestScore = 0;
    for (const entry of ECO_SLIDE_DECKS) {
      const s = scoreBankMatch(topicLower, entry.keywords);
      if (s > bestScore) { bestScore = s; best = entry; }
    }
    const chosen = best || ECO_SLIDE_DECKS[0];
    const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Briefing Deck`;
    return {
      matchedBank: bestScore > 0,
      spec: {
        kind: 'slide-deck',
        id: slugifyCartridgeId(title, 'deck'),
        title,
        stage,
        slides: chosen.spec.slides.map((sl) => ({ ...sl, bullets: [...sl.bullets] })),
      },
    };
  }

  if (kind === 'hotspot-diagram') {
    let best: EcoBankEntry<Omit<HotspotDiagramCartridgeSpec, 'kind' | 'stage'>> | null = null;
    let bestScore = 0;
    for (const entry of ECO_HOTSPOT_DIAGRAMS) {
      const s = scoreBankMatch(topicLower, entry.keywords);
      if (s > bestScore) { bestScore = s; best = entry; }
    }
    const chosen = best || ECO_HOTSPOT_DIAGRAMS[0];
    const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Inspector`;
    return {
      matchedBank: bestScore > 0,
      spec: {
        kind: 'hotspot-diagram',
        id: slugifyCartridgeId(title, 'hot'),
        title,
        stage,
        subtitle: chosen.spec.subtitle,
        motif: chosen.spec.motif,
        pins: chosen.spec.pins.map((p) => ({ ...p })),
      },
    };
  }

  if (kind === 'scenario-quiz') {
    let best: EcoBankEntry<Omit<ScenarioQuizCartridgeSpec, 'kind' | 'stage'>> | null = null;
    let bestScore = 0;
    for (const entry of ECO_SCENARIO_QUIZZES) {
      const s = scoreBankMatch(topicLower, entry.keywords);
      if (s > bestScore) { bestScore = s; best = entry; }
    }
    const chosen = best || ECO_SCENARIO_QUIZZES[0];
    const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Scenario Drill`;
    return {
      matchedBank: bestScore > 0,
      spec: {
        kind: 'scenario-quiz',
        id: slugifyCartridgeId(title, 'drill'),
        title,
        stage,
        subtitle: chosen.spec.subtitle,
        questions: chosen.spec.questions.map((q) => ({
          situation: q.situation,
          options: q.options.map((o) => ({ ...o })),
        })),
      },
    };
  }

  if (kind === 'crossword') {
    let best: EcoBankEntry<Omit<CrosswordCartridgeSpec, 'kind' | 'stage'>> | null = null;
    let bestScore = 0;
    for (const entry of ECO_CROSSWORDS) {
      const s = scoreBankMatch(topicLower, entry.keywords);
      if (s > bestScore) {
        bestScore = s;
        best = entry;
      }
    }
    const chosen = best || ECO_CROSSWORDS[ECO_CROSSWORDS.length - 1];
    const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Crossword`;
    return {
      matchedBank: bestScore > 0,
      spec: {
        kind: 'crossword',
        id: slugifyCartridgeId(title, 'xword'),
        title,
        stage,
        words: chosen.spec.words.map((w) => ({ ...w })),
      },
    };
  }

  if (kind === 'drag-bucket') {
    let best: EcoBankEntry<Omit<DragMatchCartridgeSpec, 'kind' | 'stage'>> | null = null;
    let bestScore = 0;
    for (const entry of ECO_DRAG_BUCKETS) {
      const s = scoreBankMatch(topicLower, entry.keywords);
      if (s > bestScore) {
        bestScore = s;
        best = entry;
      }
    }
    const chosen = best || ECO_DRAG_BUCKETS[0];
    const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Sorting Lab`;
    return {
      matchedBank: bestScore > 0,
      spec: {
        kind: 'drag-bucket',
        id: slugifyCartridgeId(title, 'sort'),
        title,
        stage,
        subtitle: chosen.spec.subtitle,
        zones: chosen.spec.zones.map((z) => ({ ...z })),
        items: chosen.spec.items.map((it) => ({ ...it })),
      },
    };
  }

  if (kind === 'drag-order') {
    let best: EcoBankEntry<Omit<DragMatchCartridgeSpec, 'kind' | 'stage'>> | null = null;
    let bestScore = 0;
    for (const entry of ECO_DRAG_ORDERS) {
      const s = scoreBankMatch(topicLower, entry.keywords);
      if (s > bestScore) {
        bestScore = s;
        best = entry;
      }
    }
    const chosen = best || ECO_DRAG_ORDERS[0];
    const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Sequence Lab`;
    return {
      matchedBank: bestScore > 0,
      spec: {
        kind: 'drag-order',
        id: slugifyCartridgeId(title, 'order'),
        title,
        stage,
        subtitle: chosen.spec.subtitle,
        zones: chosen.spec.zones.map((z) => ({ ...z })),
        items: chosen.spec.items.map((it) => ({ ...it })),
      },
    };
  }

  if (kind === 'interactive-map') {
    const starter = getSkillTemplateByKind('interactive-map').starterSpec as InteractiveMapCartridgeSpec;
    const matchedWorld = /world|continent|earth|globe|geography|atlas|ocean/i.test(topicLower);
    const title = matchedWorld ? starter.title : `${cleanTopic} Atlas`;
    return {
      matchedBank: matchedWorld,
      spec: {
        ...JSON.parse(JSON.stringify(starter)),
        id: slugifyCartridgeId(title, 'map'),
        title,
        stage,
      },
    };
  }

  let best: EcoBankEntry<Omit<StorybookCartridgeSpec, 'kind' | 'stage'>> | null = null;
  let bestScore = 0;
  for (const entry of ECO_STORYBOOKS) {
    const s = scoreBankMatch(topicLower, entry.keywords);
    if (s > bestScore) {
      bestScore = s;
      best = entry;
    }
  }
  const chosen = best || ECO_STORYBOOKS[1];
  const title = bestScore > 0 ? chosen.spec.title : `${cleanTopic} Reader`;
  return {
    matchedBank: bestScore > 0,
    spec: {
      kind: 'storybook',
      id: slugifyCartridgeId(title, 'reader'),
      title,
      stage,
      focusSound: chosen.spec.focusSound,
      pages: chosen.spec.pages.map((p) => ({ ...p })),
    },
  };
}

// ============================================================================
// 5. MAIN GENERATOR PIPELINE (CUSTOM LIST -> GEMINI NANO / WEBLLM -> ECO BANK)
// ============================================================================

function buildNanoPrompt(kind: SkillCartridgeKind, topic: string, stage: string): {
  prompt: string;
  schema: any;
} {
  if (kind === 'slide-deck') {
    return {
      schema: SLIDE_DECK_JSON_SCHEMA,
      prompt:
        `Create a concise 4-slide interactive presentation deck JSON about "${topic}" for audience "${stage}". ` +
        `Each slide must have a short badge, clear heading, 3 crisp bullet points, one key callout, and presenter notes. ` +
        `Optionally include 1-2 compact shared visual shapes (e.g. beaker, flask, atom, planet, dial, coin, banknote, playing-card, shield) in "shapes" if helpful. Output ONLY valid JSON.`,
    };
  }
  if (kind === 'hotspot-diagram') {
    return {
      schema: HOTSPOT_DIAGRAM_JSON_SCHEMA,
      prompt:
        `Create an interactive 5-pin hotspot diagram inspector JSON about "${topic}" for "${stage}". ` +
        `Pick the best motif (safety, architecture, machinery, chemistry, astronomy, finance, card-game, or generic), optionally include 2-5 compact shared primitives in "shapes" inside x:50..410 y:95..370 (beaker, flask, atom, planet, dial, panel, arrow, playing-card, coin, banknote, card, pill, shield, star, hexagon), and provide 5 labelled inspection pins with a short tag and 1-2 sentence detail. Output ONLY valid JSON.`,
    };
  }
  if (kind === 'scenario-quiz') {
    return {
      schema: SCENARIO_QUIZ_JSON_SCHEMA,
      prompt:
        `Create a 3-scenario decision and compliance drill JSON about "${topic}" for "${stage}". ` +
        `Each scenario must describe a realistic situation and provide 3 options (exactly 1 correct: true, 2 correct: false) with concise feedback for each choice. Output ONLY valid JSON.`,
    };
  }
  if (kind === 'crossword') {
    return {
      schema: CROSSWORD_JSON_SCHEMA,
      prompt:
        `Create a crossword JSON for topic "${topic}" at level "${stage}". ` +
        `Provide 6 single-word uppercase English answers (4 to 9 letters each, letters A-Z only, sharing common vowels so they interlock) and clear, concise clues under 75 characters. Output ONLY valid JSON.`,
    };
  }
  if (kind === 'drag-bucket') {
    return {
      schema: DRAG_BUCKET_JSON_SCHEMA,
      prompt:
        `Create a drag-and-drop category sorting game JSON for topic "${topic}" at level "${stage}". ` +
        `Provide 2 or 3 clear category buckets, each with 3 short distinct items (1 to 3 words each). Output ONLY valid JSON.`,
    };
  }
  if (kind === 'drag-order') {
    return {
      schema: DRAG_ORDER_JSON_SCHEMA,
      prompt:
        `Create a drag-and-drop sequencing puzzle JSON for topic "${topic}" at level "${stage}". ` +
        `Provide 4 or 5 chronological or logical steps in exact order, each with a short label (2 to 4 words) and a 1-sentence hint. Output ONLY valid JSON.`,
    };
  }
  if (kind === 'interactive-map') {
    return {
      schema: INTERACTIVE_MAP_JSON_SCHEMA,
      prompt:
        `Create an interactive atlas / regional map JSON about "${topic}" for "${stage}". ` +
        `Provide 6 to 10 distinct regions or zones, each with a 2-4 letter code, clear name, key capital/landmark, thematic group (2 to 4 groups total), a crisp 1-sentence educational fact, and short metric strings for population and area. Output ONLY valid JSON.`,
    };
  }
  return {
    schema: STORYBOOK_JSON_SCHEMA,
    prompt:
      `Create a 5-page guided decodable reader JSON about "${topic}" for "${stage}". ` +
      `Each page must have a short heading, one simple sentence (7 to 13 words), and one relevant emoji. Output ONLY valid JSON.`,
  };
}

export async function generateSkillCartridge(
  req: GenerateCartridgeRequest
): Promise<GeneratedCartridgeResult> {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const safeTopic = cleanShortLabel(req.topic || 'Science Vocabulary', 80);
  const safeStage = cleanShortLabel(req.stage || 'KS2 / KS3', 32);

  // Child safety gate before any neural inference
  const topicSafety = validateStudentInput(`${safeTopic} ${req.customLines || ''}`);
  if (!topicSafety.isSafe) {
    const fallback = buildEcoFallbackSpec(req.kind, 'Core Science', safeStage);
    const compiled = compileAnySkillCartridge(fallback.spec);
    return {
      spec: fallback.spec,
      compiled,
      engineUsed: 'eco-offline-bank',
      elapsedMs: Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)),
      note: 'Adjusted topic to a school-safe curriculum preset.',
    };
  }

  // Path A: Teacher pasted explicit words / buckets / steps / pages -> compile directly in 0 ms
  if (req.customLines && req.customLines.trim().length > 0) {
    const parsedSpec = parseCustomTeacherLines(req.kind, safeTopic, safeStage, req.customLines);
    if (parsedSpec) {
      const compiled = compileAnySkillCartridge(parsedSpec);
      return {
        spec: parsedSpec,
        compiled,
        engineUsed: 'teacher-custom-list',
        elapsedMs: Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)),
        note: 'Compiled directly from your pasted teacher list into a zero-JS .ast + .svg Duo.',
      };
    }
  }

  // Path B: On-Device Gemini Nano (Chrome window.LanguageModel) or consented WebLLM
  if (!req.preferEco && hasUserGrantedAiConsent()) {
    try {
      const snap = getNanoStateSnapshot();
      if (snap.lastCheckedAt === null) {
        await probeNanoAvailability();
      }
      const engineType = aiCaller.getActiveEngineType();
      if (engineType === 'chrome-builtin-nano' || engineType === 'webgpu-webllm') {
        const { prompt, schema } = buildNanoPrompt(req.kind, safeTopic, safeStage);
        const raw = await aiCaller.promptText({
          prompt,
          systemPrompt: `${CHILD_SAFEGUARDING_SYSTEM_PROMPT}\nYou are a UK qualified curriculum author. Respond ONLY with strict JSON matching the requested schema.`,
          temperature: 0.3,
          timeoutMs: 14000,
          responseConstraint: schema,
          omitResponseConstraintInput: true,
        });

        const parsed = extractJsonObject(raw);
        let spec: AnySkillCartridgeSpec | null = null;
        if (req.kind === 'slide-deck') spec = normalizeSlideDeckFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'hotspot-diagram') spec = normalizeHotspotDiagramFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'scenario-quiz') spec = normalizeScenarioQuizFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'crossword') spec = normalizeCrosswordFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'drag-bucket') spec = normalizeDragBucketFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'drag-order') spec = normalizeDragOrderFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'interactive-map') spec = normalizeInteractiveMapFromJson(parsed, safeTopic, safeStage);
        else spec = normalizeStorybookFromJson(parsed, safeTopic, safeStage);

        if (spec) {
          const compiled = compileAnySkillCartridge(spec);
          const elapsedMs = Math.max(
            1,
            Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)
          );
          return {
            spec,
            compiled,
            engineUsed: engineType,
            elapsedMs,
            note:
              engineType === 'chrome-builtin-nano'
                ? `Generated privately on-device by Chrome Gemini Nano in ${elapsedMs} ms and compiled into deterministic zero-JS AST.`
                : `Generated privately on-device by WebGPU WebLLM in ${elapsedMs} ms and compiled into deterministic zero-JS AST.`,
          };
        }
      }
    } catch (err) {
      console.warn('[NanoCartridgeGenerator] On-device LLM generation fell back to Eco Mode:', err);
    }
  }

  // Path C: Instant Offline Eco Mode Curriculum Bank (0 watts, 0 bytes network)
  const { spec, matchedBank } = buildEcoFallbackSpec(req.kind, safeTopic, safeStage);
  const compiled = compileAnySkillCartridge(spec);
  const elapsedMs = Math.max(
    1,
    Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0)
  );
  return {
    spec,
    compiled,
    engineUsed: 'eco-offline-bank',
    elapsedMs,
    note: matchedBank
      ? `Compiled instantly in 0-watt Eco Mode (${elapsedMs} ms). Edit any text below or enable Gemini Nano for unlimited custom topics.`
      : `Loaded an editable Eco Mode starter template (${elapsedMs} ms). Customize the items below, paste your own list, or enable on-device Gemini Nano.`,
  };
}
