// tests/test-studio-nano-guide.ts
/**
 * Verification Harness for "Guide Me, Nano" (Studio Co-Authoring & Human Approval)
 *
 * Verifies:
 *  1. Eco Fallback when window.LanguageModel is absent (graceful unavailable, zero throws).
 *  2. Anonymous SVG ID protection (`path412`, `polygon_7`, `Region 3` skipped unless human named them).
 *  3. 54-region Africa BYO-SVG map import:
 *       - 50 ISO-coded shapes + 4 unnamed `path101..104` shapes
 *       - Chunked into ceil(50/6) = 9 batches (never overflows Nano context window)
 *       - Expands raw IDs (`EG` -> `Egypt`), fills missing capitals/groups/facts, fixes `Lagos -> Abuja`
 *       - Human partial approval: applying 2 of 50 proposals mutates ONLY those 2 rows
 *       - Compiles cleanly to `.ast` + `.svg` + `.astb` bytecode!
 *  4. Malformed JSON & markdown-fence resilience (Chromium Issue 576432037 retry path).
 *  5. AbortController mid-batch cancellation preserves partial staged proposals.
 *  6. All 8 Cartridge Studio templates (`interactive-map`, `slide-deck`, `hotspot-diagram`,
 *     `scenario-quiz`, `drag-bucket`, `drag-order`, `crossword`, `storybook`) in BOTH
 *     `'enrich'` and `'draft'` modes, compiling every applied spec via `compileAnySkillCartridge`.
 */

import assert from 'node:assert/strict';
import {
  applyStudioNanoProposals,
  checkStudioNanoAvailability,
  getNanoGuideTemplateHint,
  isAnonymousSvgId,
  runStudioNanoGuide,
  type NanoLanguageModelLike,
} from '../src/services/studioNanoGuide';
import {
  compileAnySkillCartridge,
  type AnySkillCartridgeSpec,
  type InteractiveMapCartridgeSpec,
  type SkillCartridgeKind,
} from '../src/services/skillCartridgeCompilers';
import { createDefaultPreset } from '../src/data/studioPresets';
import { compileAstTextToBytecode } from '../src/utils/astBytecode';

function createMockLm(handler: (prompt: string, attempt: number) => string): {
  lm: NanoLanguageModelLike;
  calls: { created: number; destroyed: number; prompts: number };
} {
  const calls = { created: 0, destroyed: 0, prompts: 0 };
  const lm: NanoLanguageModelLike = {
    availability: async () => 'available',
    create: async () => {
      calls.created += 1;
      let sessionAttempt = 0;
      return {
        prompt: async (input: string) => {
          calls.prompts += 1;
          sessionAttempt += 1;
          return handler(input, sessionAttempt);
        },
        destroy: () => {
          calls.destroyed += 1;
        },
      };
    },
  };
  return { lm, calls };
}

async function runTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  };

  console.log('\n=== Guide Me, Nano (Cartridge Studio Co-Author) Test Suite ===');

  // 1. Eco Fallback
  await check('Eco fallback reports unavailable cleanly when LanguageModel is absent', async () => {
    const hw = await checkStudioNanoAvailability(null);
    assert.equal(hw.available, false);
    assert.equal(hw.state, 'unavailable');
    const res = await runStudioNanoGuide({
      spec: createDefaultPreset('slide-deck'),
      mode: 'enrich',
      lmOverride: null,
    });
    assert.equal(res.proposals.length, 0);
    assert.equal(res.batchesRun, 0);
    assert.ok(res.warnings.length > 0);
  });

  // 2. Anonymous SVG ID Guard
  await check('Anonymous SVG ID guard skips generic path IDs unless human named them', () => {
    assert.equal(isAnonymousSvgId('path412', 'Path 412', 'P1'), true);
    assert.equal(isAnonymousSvgId('polygon_7', 'Region 7', 'R7'), true);
    assert.equal(isAnonymousSvgId('rect-12', '', '12'), true);
    // Named by human -> allowed!
    assert.equal(isAnonymousSvgId('path412', 'Lesotho', 'R1'), false);
    // Informative ISO SVG ID -> allowed!
    assert.equal(isAnonymousSvgId('EG', 'EG', 'EG'), false);
    assert.equal(isAnonymousSvgId('south_africa', 'South Africa', 'ZA'), false);
  });

  // 3. 54-Region Africa BYO-SVG Map (Batching + Anonymous Skip + Outdated Capital Fix + Partial Approval)
  await check('54-region Africa BYO-SVG map batches into 9 chunks, skips 4 anonymous paths, and honors partial approval', async () => {
    const isoList: Array<[string, string, string, string]> = [
      ['EG', 'Egypt', 'Cairo', 'North Africa'],
      ['NG', 'Nigeria', 'Abuja', 'West Africa'],
      ['ZA', 'South Africa', 'Pretoria', 'Southern Africa'],
      ['KE', 'Kenya', 'Nairobi', 'East Africa'],
      ['MA', 'Morocco', 'Rabat', 'North Africa'],
      ['ET', 'Ethiopia', 'Addis Ababa', 'East Africa'],
    ];
    const africaRegions = [];
    for (let i = 0; i < 50; i++) {
      const sample = isoList[i % isoList.length];
      const code = i < isoList.length ? sample[0] : `AF${i + 1}`;
      africaRegions.push({
        code,
        svgId: code,
        name: i === 1 ? 'Nigeria' : code,
        capital: i === 1 ? 'Lagos' : '', // Intentionally outdated capital on Nigeria!
        group: '',
        fact: '',
      });
    }
    // Add 4 unnamed decorative SVG shapes
    for (let j = 1; j <= 4; j++) {
      africaRegions.push({
        code: `P${j}`,
        svgId: `path10${j}`,
        name: `Path 10${j}`,
        capital: '',
        group: '',
        fact: '',
      });
    }

    const africaSpec: InteractiveMapCartridgeSpec = {
      kind: 'interactive-map',
      title: 'Map of Africa',
      stage: 'KS3 Geography',
      capitalLabel: 'Capital',
      regions: africaRegions,
    };

    const { lm, calls } = createMockLm((prompt) => {
      const jsonStart = prompt.lastIndexOf('[');
      const batch = JSON.parse(prompt.slice(jsonStart)) as Array<{ idx: number; svgId: string; code: string }>;
      const updates = batch.map((row) => {
        if (row.idx === 0) {
          return {
            idx: 0,
            name: 'Egypt',
            capital: 'Cairo',
            group: 'North Africa',
            fact: 'Home to the Nile River delta and ancient pyramids.',
            reason: 'Expanded ISO code EG and filled capital & fact',
          };
        }
        if (row.idx === 1) {
          return {
            idx: 1,
            name: 'Nigeria',
            capital: 'Abuja',
            group: 'West Africa',
            fact: 'Most populous country in Africa; capital moved to Abuja in 1991.',
            reason: 'Corrected outdated capital (Lagos -> Abuja)',
          };
        }
        return {
          idx: row.idx,
          name: `Country ${row.svgId}`,
          capital: `Capital ${row.svgId}`,
          group: 'Africa',
          fact: `Geographic region ${row.svgId}.`,
        };
      });
      return JSON.stringify({ updates });
    });

    const progressEvents: number[] = [];
    const res = await runStudioNanoGuide({
      spec: africaSpec,
      mode: 'enrich',
      batchSize: 6,
      lmOverride: lm,
      onProgress: (done) => progressEvents.push(done),
    });

    assert.equal(res.skippedAnonymousCount, 4, 'Must skip all 4 anonymous path101..104 shapes');
    assert.equal(res.batchesRun, 9, '50 named regions / batchSize 6 = 9 batches');
    assert.equal(calls.created, 9, 'Each batch uses a fresh session');
    assert.equal(calls.destroyed, 9, 'Every session is destroyed cleanly');
    assert.equal(res.proposals.length, 50, 'One proposal per updated named region');
    assert.ok(progressEvents.length >= 9);

    // Verify Nigeria correction diff shows Lagos -> Abuja
    const ngProp = res.proposals.find((p) => p.targetIndex === 1)!;
    assert.ok(ngProp);
    const capDiff = ngProp.diffs.find((d) => d.field === 'capital')!;
    assert.equal(capDiff.before, 'Lagos');
    assert.equal(capDiff.after, 'Abuja');

    // Human approves ONLY Egypt (idx 0) and Nigeria (idx 1)
    const approved = new Set<string>(['map-upd-0', 'map-upd-1']);
    const { nextSpec, appliedCount } = applyStudioNanoProposals(africaSpec, res.proposals, approved);
    assert.equal(appliedCount, 2);
    const nextMap = nextSpec as InteractiveMapCartridgeSpec;
    // Original spec must remain completely unmutated!
    assert.equal(africaSpec.regions[1].capital, 'Lagos');
    // Approved rows updated:
    assert.equal(nextMap.regions[0].name, 'Egypt');
    assert.equal(nextMap.regions[0].capital, 'Cairo');
    assert.equal(nextMap.regions[1].capital, 'Abuja');
    // Unapproved row (idx 2) untouched:
    assert.equal(nextMap.regions[2].name, 'ZA');
    assert.equal(nextMap.regions[2].capital, '');
    // Anonymous path untouched:
    assert.equal(nextMap.regions[50].name, 'Path 101');

    // Compiles to AST + SVG + .astb cleanly
    const compiled = compileAnySkillCartridge(nextMap);
    const bytes = compileAstTextToBytecode(compiled.astText);
    assert.ok(bytes.byteLength > 200);
  });

  // 4. Chromium Issue 576432037 Malformed JSON Retry & Fence Recovery
  await check('Recovers cleanly from malformed first JSON attempt and markdown code fences', async () => {
    const spec = createDefaultPreset('crossword');
    const { lm, calls } = createMockLm((_prompt, attempt) => {
      if (attempt === 1) return 'Sure! Here is the json: { broken_json';
      return '```json\n{"words":[{"idx":0,"word":"MAGNET","clue":"Attracts iron and steel with invisible poles"}]}\n```';
    });
    const res = await runStudioNanoGuide({ spec, mode: 'enrich', lmOverride: lm });
    assert.equal(calls.prompts, 2, 'Should retry once on malformed JSON');
    assert.equal(res.proposals.length, 1);
    assert.equal(res.proposals[0].payload.clue, 'Attracts iron and steel with invisible poles');
  });

  // 5. AbortController Mid-Batch Cancellation
  await check('AbortController stops cleanly mid-batch and keeps collected proposals', async () => {
    const mapSpec: InteractiveMapCartridgeSpec = {
      kind: 'interactive-map',
      title: 'Test Abort Map',
      stage: 'KS3',
      regions: Array.from({ length: 18 }, (_, i) => ({
        code: `C${i + 1}`,
        svgId: `country_${i + 1}`,
        name: `country_${i + 1}`,
        capital: '',
        group: '',
        fact: '',
      })),
    };
    const ac = new AbortController();
    const { lm } = createMockLm((prompt) => {
      const batch = JSON.parse(prompt.slice(prompt.lastIndexOf('['))) as Array<{ idx: number }>;
      // Abort right after batch 1 completes
      ac.abort();
      return JSON.stringify({
        updates: batch.map((b) => ({
          idx: b.idx,
          name: `Nation ${b.idx + 1}`,
          capital: `Cap ${b.idx + 1}`,
          group: 'Test',
          fact: 'Fact.',
        })),
      });
    });
    const res = await runStudioNanoGuide({
      spec: mapSpec,
      mode: 'enrich',
      batchSize: 6,
      signal: ac.signal,
      lmOverride: lm,
    });
    assert.equal(res.aborted, true);
    assert.equal(res.batchesRun, 1);
    assert.equal(res.proposals.length, 6);
  });

  // 6. All 8 Templates in BOTH 'enrich' and 'draft' modes + Full Compilation Verification
  const allKinds: SkillCartridgeKind[] = [
    'interactive-map',
    'slide-deck',
    'hotspot-diagram',
    'scenario-quiz',
    'drag-bucket',
    'drag-order',
    'crossword',
    'storybook',
  ];

  for (const kind of allKinds) {
    await check(`Template "${kind}" supports hints, enrich + draft modes, approval, and compiles cleanly`, async () => {
      const hint = getNanoGuideTemplateHint(kind);
      assert.ok(hint.enrichLabel.length > 3 && hint.draftLabel.length > 3);

      const baseSpec = createDefaultPreset(kind);

      // Enrich mock response per template
      const enrichMock = createMockLm((): string => {
        switch (kind) {
          case 'interactive-map':
            return JSON.stringify({
              updates: [{ idx: 0, name: 'Updated Region', capital: 'Updated Capital', group: 'North', fact: 'Refined map fact.' }],
            });
          case 'slide-deck':
            return JSON.stringify({
              slides: [{ idx: 0, heading: 'Refined Slide Heading', bullets: ['Clear point A', 'Clear point B'], callout: 'Key takeaway', notes: 'Teacher speaker note.' }],
            });
          case 'hotspot-diagram':
            return JSON.stringify({
              pins: [{ idx: 0, label: 'Refined Pin', tag: 'Core', detail: 'Verified inspection note for this component.' }],
            });
          case 'scenario-quiz':
            return JSON.stringify({
              questions: [{
                idx: 0,
                situation: 'Refined classroom safety scenario.',
                options: [
                  { label: 'Follow safety rule', correct: true, feedback: 'Spot on — keeps everyone safe.' },
                  { label: 'Ignore warning', correct: false, feedback: 'Ignoring warnings creates risk.' },
                  { label: 'Guess without checking', correct: false, feedback: 'Always verify first.' },
                ],
              }],
            });
          case 'drag-bucket': {
            const accept = (baseSpec as any).zones[1]?.accept || (baseSpec as any).zones[0].accept;
            return JSON.stringify({
              items: [{ idx: 0, label: 'Refined Card', group: accept, hint: 'Think about its key property.' }],
            });
          }
          case 'drag-order':
            return JSON.stringify({
              items: [{ idx: 0, label: 'Step One Polished', group: 'step-1', hint: 'Always start with preparation.' }],
            });
          case 'crossword':
            return JSON.stringify({
              words: [{ idx: 0, word: 'PHOTON', clue: 'Tiny packet of electromagnetic light energy' }],
            });
          case 'storybook':
            return JSON.stringify({
              pages: [{ idx: 0, heading: 'At the Bay', text: 'The red ship glides past the fish in the bay.', emoji: '⛵' }],
            });
        }
      });

      const enrichRes = await runStudioNanoGuide({ spec: baseSpec, mode: 'enrich', lmOverride: enrichMock.lm });
      assert.ok(enrichRes.proposals.length >= 1, `${kind} enrich should produce >=1 proposal`);
      const enrichApproved = new Set(enrichRes.proposals.map((p) => p.id));
      const { nextSpec: enrichedSpec, appliedCount: enrichApplied } = applyStudioNanoProposals(
        baseSpec,
        enrichRes.proposals,
        enrichApproved
      );
      assert.ok(enrichApplied >= 1);
      const compiledEnriched = compileAnySkillCartridge(enrichedSpec);
      assert.ok(compiledEnriched.astText.includes('(:scene') && compiledEnriched.svgText.includes('<svg'));

      // Draft mock response per template
      const draftMock = createMockLm((): string => {
        switch (kind) {
          case 'interactive-map':
            return JSON.stringify({
              title: 'East Africa Atlas',
              capitalLabel: 'Capital',
              regions: [
                { code: 'KE', name: 'Kenya', capital: 'Nairobi', group: 'East Africa', fact: 'Famous for the Great Rift Valley.' },
                { code: 'TZ', name: 'Tanzania', capital: 'Dodoma', group: 'East Africa', fact: 'Home to Mount Kilimanjaro.' },
                { code: 'UG', name: 'Uganda', capital: 'Kampala', group: 'East Africa', fact: 'Borders Lake Victoria.' },
              ],
            });
          case 'slide-deck':
            return JSON.stringify({
              title: 'The Water Cycle',
              slides: [
                { heading: 'Evaporation', bullets: ['Sun warms water', 'Liquid turns to vapour'], callout: 'Heat drives evaporation', notes: 'Ask class for puddle examples.' },
                { heading: 'Condensation', bullets: ['Vapour cools high up', 'Forms tiny droplets in clouds'], callout: 'Clouds are liquid droplets', notes: 'Link to mirror steam.' },
              ],
            });
          case 'hotspot-diagram':
            return JSON.stringify({
              title: 'Flowering Plant Parts',
              pins: [
                { label: 'Petal', tag: 'Pollination', detail: 'Brightly coloured to attract pollinating insects.' },
                { label: 'Stem', tag: 'Transport', detail: 'Supports the plant and carries water upward.' },
                { label: 'Roots', tag: 'Anchor', detail: 'Absorb water and minerals from the soil.' },
              ],
            });
          case 'scenario-quiz':
            return JSON.stringify({
              title: 'Online Safety Quiz',
              questions: [
                {
                  situation: 'A stranger in a game asks for your school name.',
                  options: [
                    { label: 'Refuse and tell a trusted adult', correct: true, feedback: 'Great choice — protect personal info.' },
                    { label: 'Share only the town', correct: false, feedback: 'Still reveals personal location.' },
                    { label: 'Send a photo of your uniform', correct: false, feedback: 'Uniform badges identify your school.' },
                  ],
                },
              ],
            });
          case 'drag-bucket':
            return JSON.stringify({
              title: 'Energy Sources Sort',
              zones: [
                { id: 'z-ren', label: 'Renewable', accept: 'renewable', hint: 'Replenishes naturally' },
                { id: 'z-non', label: 'Non-Renewable', accept: 'non-renewable', hint: 'Finite fossil or mineral reserves' },
              ],
              items: [
                { label: 'Solar Panels', group: 'renewable', hint: 'Uses sunlight' },
                { label: 'Wind Turbine', group: 'renewable', hint: 'Uses moving air' },
                { label: 'Coal', group: 'non-renewable', hint: 'Fossil fuel formed over millions of years' },
                { label: 'Natural Gas', group: 'non-renewable', hint: 'Finite hydrocarbon fuel' },
              ],
            });
          case 'drag-order':
            return JSON.stringify({
              title: 'Lighting a Bunsen Burner',
              items: [
                { label: 'Put on safety goggles', group: 'step-1', hint: 'Protect eyes before touching apparatus' },
                { label: 'Close the air hole', group: 'step-2', hint: 'Starts with a visible yellow safety flame' },
                { label: 'Light the splint then turn on gas', group: 'step-3', hint: 'Avoid unburned gas buildup' },
                { label: 'Open air hole for blue flame', group: 'step-4', hint: 'Use blue flame only when heating' },
              ],
            });
          case 'crossword':
            return JSON.stringify({
              title: 'Roman Britain',
              words: [
                { word: 'LEGION', clue: 'Large Roman army unit of about 5000 soldiers' },
                { word: 'FORUM', clue: 'Busy central marketplace in a Roman town' },
                { word: 'VILLA', clue: 'Large Roman countryside farmhouse' },
                { word: 'ROAD', clue: 'Straight paved route built by Roman engineers' },
              ],
            });
          case 'storybook':
            return JSON.stringify({
              title: 'The Ship in the Bay',
              focusSound: 'sh',
              pages: [
                { heading: 'On the Shore', text: 'Sam sees a big red ship by the shop.', emoji: '🚢' },
                { heading: 'Fresh Fish', text: 'A flash of silver fish splashes in the shallows.', emoji: '🐟' },
                { heading: 'Shells', text: 'She finds a shiny shell on the wet sand.', emoji: '🐚' },
                { heading: 'Rush Home', text: 'Clouds rush in and the wind pushes the ship.', emoji: '🌬️' },
                { heading: 'Warm Dish', text: 'At home Sam shares a hot dish with Dad.', emoji: '🍲' },
              ],
            });
        }
      });

      const draftRes = await runStudioNanoGuide({
        spec: baseSpec,
        mode: 'draft',
        userPrompt: `Draft ${kind} lesson`,
        lmOverride: draftMock.lm,
      });
      assert.ok(draftRes.proposals.length >= 2, `${kind} draft should produce >=2 proposals`);
      const draftApproved = new Set(draftRes.proposals.map((p) => p.id));
      const { nextSpec: draftedSpec, appliedCount: draftApplied } = applyStudioNanoProposals(
        baseSpec,
        draftRes.proposals,
        draftApproved,
        { replaceExistingOnDraft: true }
      );
      assert.ok(draftApplied >= 2);
      const compiledDraft: { astText: string; svgText: string } = compileAnySkillCartridge(
        draftedSpec as AnySkillCartridgeSpec
      );
      const draftBytes = compileAstTextToBytecode(compiledDraft.astText);
      assert.ok(draftBytes.byteLength > 100, `${kind} drafted cartridge must compile to valid .astb bytecode`);
    });
  }

  console.log(`\nALL ${passed} GUIDE ME NANO TESTS PASSED!\n`);
}

runTests().catch((err) => {
  console.error('Guide Me Nano test failed:', err);
  process.exit(1);
});
