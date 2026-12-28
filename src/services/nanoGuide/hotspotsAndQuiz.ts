// src/services/nanoGuide/hotspotsAndQuiz.ts
/**
 * On-device Gemini Nano authoring guides for Hotspot Diagram and Scenario Quiz cartridges.
 */

import type {
  HotspotDiagramCartridgeSpec,
  ScenarioQuizCartridgeSpec,
} from "../skillCartridgeCompilers";
import {
  DEFAULT_HOTSPOT_BATCH_SIZE,
  DEFAULT_QUIZ_BATCH_SIZE,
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
  cleanStr,
  normalizeCompare,
  orderGapFirst,
  promptNanoStructured,
  unwrapSingleItem,
} from "./helpers";

// ============================================================================
// 3. HOTSPOT DIAGRAM
// ============================================================================

const HOTSPOT_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    label: { type: 'string' },
    tag: { type: 'string' },
    detail: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['label', 'detail'],
};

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

function scoreHotspotGap(p: HotspotDiagramCartridgeSpec['pins'][number]): number {
  let gaps = 0;
  if (!cleanStr(p.label)) gaps += 1;
  if (!cleanStr(p.tag)) gaps += 1;
  if (!cleanStr(p.detail) || cleanStr(p.detail).length < 18) gaps += 1;
  return gaps;
}

function buildHotspotProposal(
  idx: number,
  orig: HotspotDiagramCartridgeSpec['pins'][number],
  item: any
): NanoProposalItem | null {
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
  if (diffs.length === 0) return null;
  return {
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
  };
}

export async function guideHotspotDiagram(
  lm: NanoLanguageModelLike,
  spec: HotspotDiagramCartridgeSpec,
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
    const indexed = spec.pins.map((p, idx) => ({ idx, pin: p }));
    const { ordered } = orderGapFirst(indexed, (x) => scoreHotspotGap(x.pin));
    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_HOTSPOT_BATCH_SIZE;
    const batches = chunkArray(ordered, effectiveBatchSize);

    const singleSystemPrompt =
      'You enrich ONE interactive hotspot diagram pin on-device for Lumina Cartridge Studio. Improve the label, short category tag, and accurate 1-2 sentence inspection detail. Return ONE flat JSON object only.';
    const batchSystemPrompt =
      'You enrich interactive hotspot diagram pins on-device for Lumina Cartridge Studio. Improve labels, short category tags, and accurate 1-2 sentence inspection details. Return strict JSON only.';

    const enrichSinglePin = async (entry: { idx: number; pin: HotspotDiagramCartridgeSpec['pins'][number] }) => {
      const { idx, pin } = entry;
      const prompt = [
        `Diagram: "${cleanStr(spec.title, 72)}" | Pin ${idx + 1} of ${spec.pins.length} | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Enrich this ONE pin and fill any gaps. Return ONE flat JSON object { "label", "tag", "detail", "reason" }:',
        JSON.stringify({ label: pin.label, tag: pin.tag || '', detail: pin.detail }),
      ]
        .filter(Boolean)
        .join('\n');
      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, HOTSPOT_ITEM_SCHEMA, signal);
      const item = unwrapSingleItem(parsed, 'pins');
      if (!item) return;
      const prop = buildHotspotProposal(idx, pin, item);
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
        const label = cleanStr(entry.pin.label || `Pin ${entry.idx + 1}`, 32);
        onProgress?.(b, batches.length, `Checking pin "${label}" (${b + 1} of ${batches.length})…`);
        try {
          await enrichSinglePin(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`Pin "${label}" skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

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
        const parsed = await promptNanoStructured<{ pins?: any[] }>(lm, batchSystemPrompt, prompt, HOTSPOT_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.pin]));
        for (const item of Array.isArray(parsed?.pins) ? parsed.pins : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const prop = buildHotspotProposal(idx, orig, item);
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
            await enrichSinglePin(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`Pin ${entry.idx + 1} skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Pin batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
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
    emitProposal({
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
    emitProposal({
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

const QUIZ_ITEM_SCHEMA = {
  type: 'object',
  properties: {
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
};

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

function scoreQuizGap(q: ScenarioQuizCartridgeSpec['questions'][number]): number {
  let gaps = 0;
  if (!cleanStr(q.situation)) gaps += 1;
  if (!Array.isArray(q.options) || q.options.length < 3) gaps += 1;
  if (Array.isArray(q.options) && q.options.some((o) => !cleanStr(o.feedback))) gaps += 1;
  return gaps;
}

function buildQuizProposal(
  idx: number,
  orig: ScenarioQuizCartridgeSpec['questions'][number],
  item: any
): NanoProposalItem | null {
  const situation = cleanStr(item?.situation || orig.situation, 180) || orig.situation;
  const options = sanitizeQuizOptions(item?.options);
  if (options.length < 2) return null;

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
  if (diffs.length === 0) return null;
  return {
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
  };
}

export async function guideScenarioQuiz(
  lm: NanoLanguageModelLike,
  spec: ScenarioQuizCartridgeSpec,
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
    const indexed = spec.questions.map((q, idx) => ({ idx, q }));
    const { ordered } = orderGapFirst(indexed, (x) => scoreQuizGap(x.q));
    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_QUIZ_BATCH_SIZE;
    const batches = chunkArray(ordered, effectiveBatchSize);

    const singleSystemPrompt =
      'You improve ONE scenario-based multiple-choice question on-device for Lumina Cartridge Studio. Ensure the scenario is realistic, has 3 clear options with exactly ONE correct:true, and misconception-specific feedback. Return ONE flat JSON object only.';
    const batchSystemPrompt =
      'You improve scenario-based multiple-choice questions on-device for Lumina Cartridge Studio. Ensure each scenario is realistic, has 3 clear options with exactly ONE correct:true, and misconception-specific feedback. Return strict JSON only.';

    const enrichSingleQuiz = async (entry: { idx: number; q: ScenarioQuizCartridgeSpec['questions'][number] }) => {
      const { idx, q } = entry;
      const prompt = [
        `Quiz: "${cleanStr(spec.title, 72)}" | Question ${idx + 1} of ${spec.questions.length} | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Refine this ONE scenario and fill any missing feedback. Return ONE flat JSON object { "situation", "options": [ { "label", "correct", "feedback" } ], "reason" }:',
        JSON.stringify(q),
      ]
        .filter(Boolean)
        .join('\n');
      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, QUIZ_ITEM_SCHEMA, signal);
      const item = unwrapSingleItem(parsed, 'questions');
      if (!item) return;
      const prop = buildQuizProposal(idx, q, item);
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
        onProgress?.(b, batches.length, `Refining scenario Q${entry.idx + 1} (${b + 1} of ${batches.length})…`);
        try {
          await enrichSingleQuiz(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`Scenario Q${entry.idx + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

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
        const parsed = await promptNanoStructured<{ questions?: any[] }>(lm, batchSystemPrompt, prompt, QUIZ_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.q]));
        for (const item of Array.isArray(parsed?.questions) ? parsed.questions : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const prop = buildQuizProposal(idx, orig, item);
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
            await enrichSingleQuiz(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`Scenario Q${entry.idx + 1} skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Quiz batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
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
    emitProposal({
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
    emitProposal({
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
