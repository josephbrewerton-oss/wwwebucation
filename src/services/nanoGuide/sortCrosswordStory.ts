// src/services/nanoGuide/sortCrosswordStory.ts
/**
 * On-device Gemini Nano authoring guides for Drag-Match Sort/Order, Crossword, and Storybook cartridges.
 */

import type {
  CrosswordCartridgeSpec,
  DragMatchCartridgeSpec,
  StorybookCartridgeSpec,
} from "../skillCartridgeCompilers";
import {
  BUCKET_COLORS,
  DEFAULT_CROSSWORD_BATCH_SIZE,
  DEFAULT_SORT_BATCH_SIZE,
  DEFAULT_STORYBOOK_BATCH_SIZE,
  type NanoFieldDiff,
  type NanoGuideMode,
  type NanoGuideResult,
  type NanoLanguageModelLike,
  type NanoProposalItem,
  type RunStudioNanoGuideOptions,
} from "./types";
import {
  checkAborted,
  chunkArray,
  cleanCrosswordWord,
  cleanStr,
  normalizeCompare,
  orderGapFirst,
  promptNanoStructured,
  unwrapSingleItem,
} from "./helpers";

// ============================================================================
// 5 & 6. DRAG-BUCKET (Category Sort) & DRAG-ORDER (Step Sequencer)
// ============================================================================

const DRAG_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    label: { type: 'string' },
    group: { type: 'string' },
    hint: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['label', 'group', 'hint'],
};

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

function scoreDragGap(item: DragMatchCartridgeSpec['items'][number], validAccepts: Set<string>): number {
  let gaps = 0;
  if (!cleanStr(item.label)) gaps += 1;
  if (!cleanStr(item.hint)) gaps += 1;
  if (!validAccepts.has(item.group)) gaps += 1;
  return gaps;
}

function buildDragProposal(
  kind: DragMatchCartridgeSpec['kind'],
  isOrder: boolean,
  idx: number,
  orig: DragMatchCartridgeSpec['items'][number],
  row: any,
  validAccepts: Set<string>,
  zoneLabelByAccept: Map<string, string>
): NanoProposalItem | null {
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
  if (diffs.length === 0) return null;
  return {
    id: `drag-upd-${idx}`,
    kind,
    action: 'update',
    targetIndex: idx,
    badge: isOrder ? `STEP ${idx + 1}` : `CARD ${idx + 1}`,
    title: label,
    reason: cleanStr(row?.reason || '', 110) || undefined,
    diffs,
    payload: patch,
    defaultApproved: true,
  };
}

export async function guideDragMatch(
  lm: NanoLanguageModelLike,
  spec: DragMatchCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress'],
  onProposal: RunStudioNanoGuideOptions['onProposal']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;
  const isOrder = spec.kind === 'drag-order';

  const emitProposal = (p: NanoProposalItem) => {
    proposals.push(p);
    onProposal?.(p);
  };

  if (mode === 'enrich') {
    const validAccepts = new Set(spec.zones.map((z) => z.accept));
    const zoneLabelByAccept = new Map(spec.zones.map((z) => [z.accept, z.label]));
    const indexed = spec.items.map((item, idx) => ({ idx, item }));
    const { ordered } = orderGapFirst(indexed, (x) => scoreDragGap(x.item, validAccepts));
    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_SORT_BATCH_SIZE;
    const batches = chunkArray(ordered, effectiveBatchSize);

    const singleSystemPrompt = isOrder
      ? 'You polish ONE ordered step-sequencer item on-device for Lumina Cartridge Studio. Sharpen the step label and write a helpful clue/hint explaining why it belongs at this step. Keep the group value exact. Return ONE flat JSON object only.'
      : 'You verify ONE category-sorting card on-device for Lumina Cartridge Studio. Check that the card is assigned to the factually correct bin (`group` MUST match one of the provided zone `accept` keys), polish the label, and add a concise hint. Return ONE flat JSON object only.';
    const batchSystemPrompt = isOrder
      ? 'You polish ordered step-sequencer activities on-device for Lumina Cartridge Studio. Sharpen each step label and write a helpful clue/hint explaining why it belongs at that step. Keep each group value exact. Return strict JSON only.'
      : 'You verify category-sorting cards on-device for Lumina Cartridge Studio. Check that each card is assigned to the factually correct bin (`group` MUST match one of the provided zone `accept` keys), polish labels, and add concise hints. Return strict JSON only.';

    const zonesJson = JSON.stringify(spec.zones.map((z) => ({ label: z.label, accept: z.accept })));

    const enrichSingleDrag = async (entry: { idx: number; item: DragMatchCartridgeSpec['items'][number] }) => {
      const { idx, item } = entry;
      const prompt = [
        `Activity: "${cleanStr(spec.title, 72)}" | Mode: ${isOrder ? 'Ordered Steps' : 'Category Bins'} | Audience: "${cleanStr(spec.stage, 32)}".`,
        `Available zones: ${zonesJson}`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        `Verify and fill gaps for this ONE ${isOrder ? 'step' : 'card'}. Return ONE flat JSON object { "label", "group", "hint", "reason" }:`,
        JSON.stringify({ label: item.label, group: item.group, hint: item.hint || '' }),
      ]
        .filter(Boolean)
        .join('\n');
      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, DRAG_ITEM_SCHEMA, signal);
      const row = unwrapSingleItem(parsed, 'items');
      if (!row) return;
      const prop = buildDragProposal(spec.kind, isOrder, idx, item, row, validAccepts, zoneLabelByAccept);
      if (prop) emitProposal(prop);
    };

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      if (batch.length === 1) {
        const entry = batch[0];
        const label = cleanStr(entry.item.label || `${isOrder ? 'Step' : 'Card'} ${entry.idx + 1}`, 32);
        onProgress?.(b, batches.length, `Checking "${label}" (${b + 1} of ${batches.length})…`);
        try {
          await enrichSingleDrag(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`${isOrder ? 'Step' : 'Card'} "${label}" skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

      onProgress?.(b, batches.length, `Checking ${isOrder ? 'steps' : 'cards'} batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Activity: "${cleanStr(spec.title, 72)}" | Mode: ${isOrder ? 'Ordered Steps' : 'Category Bins'} | Audience: "${cleanStr(spec.stage, 32)}".`,
        `Available zones: ${zonesJson}`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "items": [ { "idx", "label", "group", "hint", "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, item }) => ({ idx, label: item.label, group: item.group, hint: item.hint || '' }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ items?: any[] }>(lm, batchSystemPrompt, prompt, DRAG_ENRICH_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.item]));
        for (const row of Array.isArray(parsed?.items) ? parsed.items : []) {
          const idx = Number(row?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const prop = buildDragProposal(spec.kind, isOrder, idx, orig, row, validAccepts, zoneLabelByAccept);
          if (prop) emitProposal(prop);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        let rescuedAny = false;
        for (const entry of batch) {
          if (signal?.aborted) {
            aborted = true;
            break;
          }
          try {
            await enrichSingleDrag(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`${isOrder ? 'Step' : 'Card'} ${entry.idx + 1} skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }

    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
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
    emitProposal({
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
    emitProposal({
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
    emitProposal({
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

const CROSSWORD_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    word: { type: 'string' },
    clue: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['word', 'clue'],
};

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

function scoreCrosswordGap(w: CrosswordCartridgeSpec['words'][number]): number {
  let gaps = 0;
  if (cleanCrosswordWord(w.word).length < 2) gaps += 1;
  if (!cleanStr(w.clue) || cleanStr(w.clue).length < 10) gaps += 1;
  return gaps;
}

function buildCrosswordProposal(
  idx: number,
  orig: CrosswordCartridgeSpec['words'][number],
  item: any
): NanoProposalItem | null {
  const word = cleanCrosswordWord(item?.word || orig.word) || cleanCrosswordWord(orig.word);
  const clue = cleanStr(item?.clue || orig.clue, 120);
  if (word.length < 2 || !clue) return null;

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
  if (diffs.length === 0) return null;
  return {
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
  };
}

export async function guideCrossword(
  lm: NanoLanguageModelLike,
  spec: CrosswordCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress'],
  onProposal: RunStudioNanoGuideOptions['onProposal']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;

  const emitProposal = (p: NanoProposalItem) => {
    proposals.push(p);
    onProposal?.(p);
  };

  if (mode === 'enrich') {
    const indexed = spec.words.map((w, idx) => ({ idx, w }));
    const { ordered } = orderGapFirst(indexed, (x) => scoreCrosswordGap(x.w));
    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_CROSSWORD_BATCH_SIZE;
    const batches = chunkArray(ordered, effectiveBatchSize);

    const singleSystemPrompt =
      'You polish ONE educational crossword entry on-device for Lumina Cartridge Studio. Fill a missing clue or sharpen a vague clue (never include the answer word inside its clue) and fix spelling in the UPPERCASE A-Z word. Return ONE flat JSON object only.';
    const batchSystemPrompt =
      'You polish educational crossword puzzles on-device for Lumina Cartridge Studio. Fill missing clues, sharpen vague clues (never include the answer word inside its clue), and fix spelling in UPPERCASE A-Z words. Return strict JSON only.';

    const enrichSingleWord = async (entry: { idx: number; w: CrosswordCartridgeSpec['words'][number] }) => {
      const { idx, w } = entry;
      const prompt = [
        `Crossword: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Fill or tighten this ONE crossword entry. Return ONE flat JSON object { "word", "clue", "reason" }:',
        JSON.stringify({ word: w.word, clue: w.clue }),
      ]
        .filter(Boolean)
        .join('\n');
      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, CROSSWORD_ITEM_SCHEMA, signal);
      const item = unwrapSingleItem(parsed, 'words');
      if (!item) return;
      const prop = buildCrosswordProposal(idx, w, item);
      if (prop) emitProposal(prop);
    };

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      if (batch.length === 1) {
        const entry = batch[0];
        const label = cleanStr(entry.w.word || `Word ${entry.idx + 1}`, 24);
        onProgress?.(b, batches.length, `Checking clue for ${label} (${b + 1} of ${batches.length})…`);
        try {
          await enrichSingleWord(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`Word "${label}" skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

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
        const parsed = await promptNanoStructured<{ words?: any[] }>(lm, batchSystemPrompt, prompt, CROSSWORD_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.w]));
        for (const item of Array.isArray(parsed?.words) ? parsed.words : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const prop = buildCrosswordProposal(idx, orig, item);
          if (prop) emitProposal(prop);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        let rescuedAny = false;
        for (const entry of batch) {
          if (signal?.aborted) {
            aborted = true;
            break;
          }
          try {
            await enrichSingleWord(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`Word ${entry.idx + 1} skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Crossword batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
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
    emitProposal({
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
    emitProposal({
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

const STORYBOOK_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    heading: { type: 'string' },
    text: { type: 'string' },
    emoji: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['text'],
};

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

function scoreStorybookGap(p: StorybookCartridgeSpec['pages'][number]): number {
  let gaps = 0;
  if (!cleanStr(p.heading)) gaps += 1;
  if (!cleanStr(p.text)) gaps += 1;
  if (!cleanStr(p.emoji)) gaps += 1;
  return gaps;
}

function buildStorybookProposal(
  idx: number,
  orig: StorybookCartridgeSpec['pages'][number],
  item: any
): NanoProposalItem | null {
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
  if (diffs.length === 0) return null;
  return {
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
  };
}

export async function guideStorybook(
  lm: NanoLanguageModelLike,
  spec: StorybookCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress'],
  onProposal: RunStudioNanoGuideOptions['onProposal']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let batchesRun = 0;
  let aborted = false;

  const emitProposal = (p: NanoProposalItem) => {
    proposals.push(p);
    onProposal?.(p);
  };

  if (mode === 'enrich') {
    const indexed = spec.pages.map((p, idx) => ({ idx, page: p }));
    const { ordered } = orderGapFirst(indexed, (x) => scoreStorybookGap(x.page));
    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_STORYBOOK_BATCH_SIZE;
    const batches = chunkArray(ordered, effectiveBatchSize);

    const singleSystemPrompt =
      'You polish ONE page of a 5-page decodable phonics storybook on-device for Lumina Cartridge Studio. Keep sentences short, rhythmic, age-appropriate, and aligned with the focus sound, adding a clear page heading and simple emoji icon. Return ONE flat JSON object only.';
    const batchSystemPrompt =
      'You polish 5-page decodable phonics storybooks on-device for Lumina Cartridge Studio. Keep sentences short, rhythmic, age-appropriate, and aligned with the focus sound, adding clear page headings and simple emoji icons. Return strict JSON only.';

    const enrichSinglePage = async (entry: { idx: number; page: StorybookCartridgeSpec['pages'][number] }) => {
      const { idx, page } = entry;
      const prompt = [
        `Book: "${cleanStr(spec.title, 72)}" | Page ${idx + 1} of ${spec.pages.length} | Stage: "${cleanStr(spec.stage, 32)}" | Focus sound: "${cleanStr(spec.focusSound || '', 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Polish and fill gaps for this ONE page. Return ONE flat JSON object { "heading", "text", "emoji", "reason" }:',
        JSON.stringify({ heading: page.heading || '', text: page.text, emoji: page.emoji || '' }),
      ]
        .filter(Boolean)
        .join('\n');
      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, STORYBOOK_ITEM_SCHEMA, signal);
      const item = unwrapSingleItem(parsed, 'pages');
      if (!item) return;
      const prop = buildStorybookProposal(idx, page, item);
      if (prop) emitProposal(prop);
    };

    for (let b = 0; b < batches.length; b++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const batch = batches[b];
      if (batch.length === 1) {
        const entry = batch[0];
        onProgress?.(b, batches.length, `Polishing Page ${entry.idx + 1} (${b + 1} of ${batches.length})…`);
        try {
          await enrichSinglePage(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`Page ${entry.idx + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

      onProgress?.(b, batches.length, `Polishing pages batch ${b + 1} of ${batches.length}…`);
      const prompt = [
        `Book: "${cleanStr(spec.title, 72)}" | Stage: "${cleanStr(spec.stage, 32)}" | Focus sound: "${cleanStr(spec.focusSound || '', 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Return JSON { "pages": [ { "idx", "heading", "text", "emoji", "reason" } ] }:',
        JSON.stringify(batch.map(({ idx, page }) => ({ idx, heading: page.heading || '', text: page.text, emoji: page.emoji || '' }))),
      ]
        .filter(Boolean)
        .join('\n');

      try {
        const parsed = await promptNanoStructured<{ pages?: any[] }>(lm, batchSystemPrompt, prompt, STORYBOOK_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.page]));
        for (const item of Array.isArray(parsed?.pages) ? parsed.pages : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const prop = buildStorybookProposal(idx, orig, item);
          if (prop) emitProposal(prop);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        let rescuedAny = false;
        for (const entry of batch) {
          if (signal?.aborted) {
            aborted = true;
            break;
          }
          try {
            await enrichSinglePage(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`Page ${entry.idx + 1} skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Storybook batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
    return {
      mode,
      kind: 'storybook',
      proposals,
      skippedAnonymousCount: 0,
      batchesRun,
      aborted,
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
    emitProposal({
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
    emitProposal({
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
