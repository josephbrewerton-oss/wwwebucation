// src/services/nanoGuide/mapAndSlides.ts
/**
 * On-device Gemini Nano authoring guides for Interactive Map and Slide Deck cartridges.
 */

import type {
  InteractiveMapCartridgeSpec,
  InteractiveMapRegionInput,
  SlideDeckCartridgeSpec,
} from "../skillCartridgeCompilers";
import {
  DEFAULT_MAP_BATCH_SIZE,
  DEFAULT_SLIDE_BATCH_SIZE,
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
  isAnonymousSvgId,
  normalizeCompare,
  orderGapFirst,
  promptNanoStructured,
  unwrapSingleItem,
} from "./helpers";

function scoreMapRegionGap(reg: InteractiveMapRegionInput): number {
  let gaps = 0;
  const name = cleanStr(reg.name || '', 64);
  const svgId = cleanStr(reg.svgId || '', 64);
  const code = cleanStr(reg.code || '', 24);
  const capital = cleanStr(reg.capital || '', 48);
  const group = cleanStr(reg.group || '', 36);
  const fact = cleanStr(reg.fact || '', 170);

  if (
    !name ||
    (svgId && normalizeCompare(name) === normalizeCompare(svgId)) ||
    (code && normalizeCompare(name) === normalizeCompare(code)) ||
    /^[A-Z]{2,3}$/.test(name)
  ) {
    gaps += 1;
  }
  if (!capital) gaps += 1;
  if (!group || normalizeCompare(group) === 'region' || normalizeCompare(group) === 'general') gaps += 1;
  if (!fact) gaps += 1;
  return gaps;
}

// ============================================================================
// 1. INTERACTIVE MAP (Atlas & BYO-SVG)
// ============================================================================

const MAP_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    capital: { type: 'string' },
    group: { type: 'string' },
    fact: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['name', 'capital', 'group', 'fact'],
};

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

function buildMapRegionProposal(
  idx: number,
  orig: InteractiveMapRegionInput,
  item: any,
  capitalLabel: string
): NanoProposalItem | null {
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

  if (diffs.length === 0) return null;
  const badge = cleanStr(orig.svgId || orig.code || `#${idx + 1}`, 16).toUpperCase();
  return {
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
  };
}

export async function guideInteractiveMap(
  lm: NanoLanguageModelLike,
  spec: InteractiveMapCartridgeSpec,
  mode: NanoGuideMode,
  userPrompt: string,
  batchSize: number,
  signal: AbortSignal | undefined,
  onProgress: RunStudioNanoGuideOptions['onProgress'],
  onProposal: RunStudioNanoGuideOptions['onProposal']
): Promise<NanoGuideResult> {
  const proposals: NanoProposalItem[] = [];
  const warnings: string[] = [];
  let skippedAnonymousCount = 0;
  let batchesRun = 0;
  let aborted = false;

  const emitProposal = (p: NanoProposalItem) => {
    proposals.push(p);
    onProposal?.(p);
  };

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

    // Prioritize regions with data gaps first; when no custom prompt is given and there is a mix
    // of gapped & already-complete regions, focus solely on the gaps so deep SVG gaps finish fast.
    const { ordered, gapCount } = orderGapFirst(eligible, (entry) => scoreMapRegionGap(entry.reg));
    const focusGapsOnly = !userPrompt.trim() && gapCount > 0 && gapCount < eligible.length;
    const targets = focusGapsOnly ? ordered.slice(0, gapCount) : ordered;
    const skippedCompleteCount = eligible.length - targets.length;

    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_MAP_BATCH_SIZE;
    const batches = chunkArray(targets, effectiveBatchSize);

    const singleSystemPrompt =
      'You are a careful geography & educational data assistant running on-device inside Lumina Cartridge Studio. ' +
      'Verify and fill ONE map region row. Expand ISO/abbreviated IDs (like EG -> Egypt, ZA -> South Africa, CD -> Democratic Republic of the Congo) into accurate full names, fill missing capitals/groups/short facts, and fix factual mistakes (e.g. outdated capitals like Lagos -> Abuja). ' +
      'Keep facts concise (under 140 chars), accurate, and classroom-friendly. Never invent facts for unknown codes — if genuinely unsure, keep the existing value unchanged. Return ONE flat JSON object only.';

    const batchSystemPrompt =
      'You are a careful geography & educational data assistant running on-device inside Lumina Cartridge Studio. ' +
      'Verify and enrich map region rows. Expand ISO/abbreviated IDs (like EG -> Egypt, ZA -> South Africa, CD -> Democratic Republic of the Congo) into accurate full names, fill missing capitals/groups/short facts, and fix factual mistakes (e.g. outdated capitals like Lagos -> Abuja). ' +
      'Keep facts concise (under 140 chars), accurate, and classroom-friendly. Never invent facts for unknown codes — if genuinely unsure, keep the existing value unchanged. Return strict JSON only.';

    const enrichSingleRegion = async (entry: { idx: number; reg: InteractiveMapRegionInput }) => {
      const { idx, reg } = entry;
      const singleInput = {
        svgId: reg.svgId || '',
        code: reg.code || '',
        name: reg.name || '',
        capital: reg.capital || '',
        group: reg.group || '',
        fact: reg.fact || '',
      };
      const prompt = [
        `Map title: "${cleanStr(spec.title, 72)}" | Audience: "${cleanStr(spec.stage, 32)}" | Secondary field label: "${capitalLabel}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Fill any blank/abbreviated fields and fix errors for this ONE region. Return ONE flat JSON object { "name", "capital", "group", "fact", "reason" }:',
        JSON.stringify(singleInput),
      ]
        .filter(Boolean)
        .join('\n');

      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, MAP_ITEM_SCHEMA, signal);
      const item = unwrapSingleItem(parsed, 'updates');
      if (!item) return;
      const prop = buildMapRegionProposal(idx, reg, item, capitalLabel);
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
        const displayLabel = cleanStr(entry.reg.name || entry.reg.svgId || entry.reg.code || `#${entry.idx + 1}`, 32);
        onProgress?.(b, batches.length, `Filling ${displayLabel} (${b + 1} of ${batches.length})…`);
        try {
          await enrichSingleRegion(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`Region "${displayLabel}" skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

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
          batchSystemPrompt,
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
          const prop = buildMapRegionProposal(idx, orig, item, capitalLabel);
          if (prop) emitProposal(prop);
        }
      } catch (err: any) {
        if (err?.name === 'AbortError' || signal?.aborted) {
          aborted = true;
          break;
        }
        // Rescue multi-item batch failure by falling back to 1-at-a-time flat JSON
        let rescuedAny = false;
        for (const entry of batch) {
          if (signal?.aborted) {
            aborted = true;
            break;
          }
          const displayLabel = cleanStr(entry.reg.name || entry.reg.svgId || entry.reg.code || `#${entry.idx + 1}`, 32);
          try {
            await enrichSingleRegion(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`Region "${displayLabel}" skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }

    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
    const skippedNote =
      skippedCompleteCount > 0
        ? ` (focused on ${targets.length} gap region${targets.length === 1 ? '' : 's'}; skipped ${skippedCompleteCount} already-complete)`
        : '';
    return {
      mode,
      kind: 'interactive-map',
      proposals,
      skippedAnonymousCount,
      batchesRun,
      aborted,
      summary:
        proposals.length > 0
          ? `Prepared ${proposals.length} region suggestion${proposals.length === 1 ? '' : 's'}${skippedNote}. Review & tick items to apply.`
          : `All inspected regions already look complete${skippedNote} — no edits proposed.`,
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
    emitProposal({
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
    emitProposal({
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

const SLIDE_ITEM_SCHEMA = {
  type: 'object',
  properties: {
    heading: { type: 'string' },
    subtitle: { type: 'string' },
    bullets: { type: 'array', items: { type: 'string' } },
    callout: { type: 'string' },
    notes: { type: 'string' },
    reason: { type: 'string' },
  },
  required: ['heading', 'bullets'],
};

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

function scoreSlideGap(s: SlideDeckCartridgeSpec['slides'][number]): number {
  let gaps = 0;
  if (!cleanStr(s.heading)) gaps += 1;
  if (!cleanStr(s.subtitle)) gaps += 1;
  if (!Array.isArray(s.bullets) || s.bullets.filter((b) => cleanStr(b)).length < 2) gaps += 1;
  if (!cleanStr(s.callout)) gaps += 1;
  if (!cleanStr(s.notes)) gaps += 1;
  return gaps;
}

function buildSlideProposal(
  idx: number,
  orig: SlideDeckCartridgeSpec['slides'][number],
  item: any
): NanoProposalItem | null {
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
  if (diffs.length === 0) return null;
  return {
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
  };
}

export async function guideSlideDeck(
  lm: NanoLanguageModelLike,
  spec: SlideDeckCartridgeSpec,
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
    const indexed = spec.slides.map((s, idx) => ({ idx, slide: s }));
    const { ordered } = orderGapFirst(indexed, (x) => scoreSlideGap(x.slide));
    const effectiveBatchSize = batchSize > 0 ? batchSize : DEFAULT_SLIDE_BATCH_SIZE;
    const batches = chunkArray(ordered, effectiveBatchSize);

    const singleSystemPrompt =
      'You polish ONE educational slide on-device for Lumina Cartridge Studio. Improve clarity, fill any missing subtitle, callout, or speaker notes, keep 2-4 crisp bullets (max 90 chars each), and fix factual errors. Return ONE flat JSON object only.';
    const batchSystemPrompt =
      'You polish educational slide decks on-device for Lumina Cartridge Studio. Improve clarity, fill missing callouts or speaker notes, keep 2-4 crisp bullets per slide (max 90 chars each), and fix factual errors. Return strict JSON only.';

    const enrichSingleSlide = async (entry: { idx: number; slide: SlideDeckCartridgeSpec['slides'][number] }) => {
      const { idx, slide } = entry;
      const prompt = [
        `Deck title: "${cleanStr(spec.title, 72)}" | Slide ${idx + 1} of ${spec.slides.length} | Audience: "${cleanStr(spec.stage, 32)}".`,
        userPrompt ? `Author instructions: ${cleanStr(userPrompt, 300)}` : '',
        'Polish and fill gaps for this ONE slide. Return ONE flat JSON object { "heading", "subtitle", "bullets": [...], "callout", "notes", "reason" }:',
        JSON.stringify(slide),
      ]
        .filter(Boolean)
        .join('\n');
      const parsed = await promptNanoStructured<any>(lm, singleSystemPrompt, prompt, SLIDE_ITEM_SCHEMA, signal);
      const item = unwrapSingleItem(parsed, 'slides');
      if (!item) return;
      const prop = buildSlideProposal(idx, slide, item);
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
        const label = cleanStr(entry.slide.heading || `Slide ${entry.idx + 1}`, 32);
        onProgress?.(b, batches.length, `Polishing "${label}" (${b + 1} of ${batches.length})…`);
        try {
          await enrichSingleSlide(entry);
          batchesRun += 1;
        } catch (err: any) {
          if (err?.name === 'AbortError' || signal?.aborted) {
            aborted = true;
            break;
          }
          warnings.push(`Slide "${label}" skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
        }
        continue;
      }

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
        const parsed = await promptNanoStructured<{ slides?: any[] }>(lm, batchSystemPrompt, prompt, SLIDE_SCHEMA, signal);
        batchesRun += 1;
        const byIdx = new Map(batch.map((x) => [x.idx, x.slide]));
        for (const item of Array.isArray(parsed?.slides) ? parsed.slides : []) {
          const idx = Number(item?.idx);
          const orig = byIdx.get(idx);
          if (!orig) continue;
          const prop = buildSlideProposal(idx, orig, item);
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
            await enrichSingleSlide(entry);
            rescuedAny = true;
          } catch (singleErr: any) {
            if (singleErr?.name === 'AbortError' || signal?.aborted) {
              aborted = true;
              break;
            }
            warnings.push(`Slide ${entry.idx + 1} skipped: ${cleanStr(singleErr?.message || 'parse error', 90)}`);
          }
        }
        if (rescuedAny) batchesRun += 1;
        else if (!aborted) warnings.push(`Slide batch ${b + 1} skipped: ${cleanStr(err?.message || 'parse error', 90)}`);
      }
    }
    onProgress?.(batchesRun, batches.length, aborted ? 'Stopped — review suggestions collected so far.' : 'Review ready.');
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
    emitProposal({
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
    emitProposal({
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
