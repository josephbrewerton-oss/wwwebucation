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
  slugifyCartridgeId,
  type SkillCartridgeKind,
  type AnySkillCartridgeSpec,
  type CrosswordCartridgeSpec,
  type DragMatchCartridgeSpec,
  type StorybookCartridgeSpec,
  type CompiledSkillCartridge,
  type CrosswordWordInput,
  type DragMatchZoneInput,
  type DragMatchItemInput,
  type StorybookPageInput,
} from '../services/skillCartridgeCompilers';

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
  if (kind === 'crossword') {
    return {
      schema: CROSSWORD_JSON_SCHEMA,
      prompt:
        `Create a classroom crossword JSON for topic "${topic}" at level "${stage}". ` +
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
  return {
    schema: STORYBOOK_JSON_SCHEMA,
    prompt:
      `Create a 5-page children's decodable phonics storybook JSON about "${topic}" for "${stage}". ` +
      `Each page must have a short heading, one simple decodable sentence (7 to 13 words, age-appropriate), and one relevant emoji. Output ONLY valid JSON.`,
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
        if (req.kind === 'crossword') spec = normalizeCrosswordFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'drag-bucket') spec = normalizeDragBucketFromJson(parsed, safeTopic, safeStage);
        else if (req.kind === 'drag-order') spec = normalizeDragOrderFromJson(parsed, safeTopic, safeStage);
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
