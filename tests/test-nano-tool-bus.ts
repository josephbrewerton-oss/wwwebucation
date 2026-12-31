// scripts/test-nano-tool-bus.ts
/**
 * Verification Suite for the Hypervisor-Gated Nano MCP Tool Bus ("Internal MCP for Nano")
 * Verifies all 7 allowlisted tools, 6 visual SVG parts, multi-step plans, Eco Mode +
 * LanguageModel striker orchestration, .astb compilation parity, and security boundaries.
 */

import fs from 'fs';
import path from 'path';
import {
  getNanoToolCatalog,
  inspectCartridgeCompact,
  invokeNanoTool,
  runNanoToolPlan,
  runNanoToolGoal,
  VISUAL_PART_CATALOG,
} from '../src/engine/nanoToolBus';
import { compileAstTextToBytecode } from '../src/utils/astBytecode';
import { hasBalancedParens } from '../src/engine/nanoRemixCopilot';

let passed = 0;
let failed = 0;

function assert(cond: unknown, msg: string): void {
  if (cond) {
    console.log(`  ✅ PASS: ${msg}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${msg}`);
    failed++;
  }
}

async function main() {
  console.log('=== Nano MCP Tool Bus (Hypervisor-Gated) Verification Suite ===\n');

  // 1. Catalog & list_blocks
  console.log('1. Testing list_blocks & Compact Tool Catalog:');
  const listRes = await invokeNanoTool({ tool: 'list_blocks' });
  const catalogJson = JSON.stringify(getNanoToolCatalog());
  assert(listRes.ok === true && listRes.audit.guarded === true, 'list_blocks executes cleanly through Hypervisor gate');
  assert((listRes.data as any)?.tools?.length === 8, 'Catalog advertises all 8 Nano MCP tools (including verify_cartridge)');
  assert((listRes.data as any)?.templates?.length === 8, 'Catalog advertises all 7 canonical skill templates');
  assert((listRes.data as any)?.visualParts?.length === 6, 'Catalog advertises all 6 visual SVG parts');
  const pb = (listRes.data as any)?.gesturePowerBank;
  assert(
    pb &&
      pb.pagers?.includes('stepped-pager') &&
      pb.puzzles?.includes('puzzle-grid') &&
      pb.unifiedPuzzleActions?.includes('puzzle-check') &&
      !JSON.stringify(pb).includes('stage-timeline'),
    'Catalog advertises clean canonical gesturePowerBank without legacy SWF aliases'
  );
  assert(catalogJson.length < 6500, `Compact Nano tool catalog (${catalogJson.length} B) stays tight for Nano context`);

  // 2. build_from_template across structured content (crossword + storybook)
  console.log('\n2. Testing build_from_template (Crossword & Decodable Storybook):');
  const xwordRes = await invokeNanoTool({
    tool: 'build_from_template',
    args: {
      kind: 'crossword',
      title: 'Volcano Vocabulary',
      stage: 'KS3 GEOGRAPHY',
      words: [
        { word: 'MAGMA', clue: 'Molten rock beneath the Earth crust' },
        { word: 'LAVA', clue: 'Molten rock flowing on the surface' },
        { word: 'CRATER', clue: 'Bowl-shaped vent at the summit' },
        { word: 'ASH', clue: 'Fine volcanic fragments carried by wind' },
      ],
    },
  });
  assert(xwordRes.ok && !!xwordRes.astText && !!xwordRes.svgText, 'build_from_template compiled crossword cleanly');
  assert(hasBalancedParens(xwordRes.astText || ''), 'Compiled crossword .ast has balanced parentheses');
  const xwordBin = compileAstTextToBytecode(xwordRes.astText || '');
  assert(xwordBin.byteLength > 200, `Compiled crossword produces valid .astb binary (${xwordBin.byteLength} B)`);

  const bookRes = await invokeNanoTool({
    tool: 'build_from_template',
    args: {
      kind: 'storybook',
      title: 'Sam and the Rain',
      stage: 'KS1 PHONICS',
      focusSound: 'ai (rain, train, snail)',
      pages: [
        { heading: 'Page 1', text: 'Sam saw rain on the red train.', emoji: '🚂' },
        { heading: 'Page 2', text: 'A small snail sat on the wet rail.', emoji: '🐌' },
      ],
    },
  });
  assert(bookRes.ok && (bookRes.astText || '').includes('(:use-skill "storybook-reader"'), 'build_from_template compiled decodable storybook with storybook-reader skill');

  // 3. patch_checkpoints, patch_vars, patch_labels on an existing simulation
  console.log('\n3. Testing Surgical Patch Tools (patch_checkpoints, patch_vars, patch_labels):');
  const baseSimAst = `(:scene :id "ohm-demo" :title "Ohms Law Draft" :stage "KS3 PHYSICS" :duration 10.0
  (:vars ((:var :name "voltage" :initial 6)))
  (:bindings (
    (:target "#lbl-title" :text "(str 'Ohms Law')")
  ))
)`;
  const baseSimSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480">
  <rect x="0" y="0" width="800" height="480" fill="#0f172a"/>
  <text id="lbl-title" x="24" y="34" fill="#f8fafc">Ohms Law Draft</text>
</svg>`;

  const cpRes = await invokeNanoTool(
    {
      tool: 'patch_checkpoints',
      args: {
        checkpoints: [
          {
            prompt: 'If voltage doubles while resistance stays fixed, what happens to current?',
            options: ['It doubles', 'It halves', 'It stays the same'],
            answer: 0,
            explanation: 'By I = V / R, current is directly proportional to voltage.',
          },
        ],
      },
    },
    { astText: baseSimAst, svgText: baseSimSvg }
  );
  assert(cpRes.ok && (cpRes.astText || '').includes(':checkpoint') && hasBalancedParens(cpRes.astText || ''), 'patch_checkpoints attaches Q&A checkpoint cleanly');

  const varRes = await invokeNanoTool(
    {
      tool: 'patch_vars',
      args: {
        vars: [{ name: 'resistance', value: 12, min: 1, max: 100, step: 1, label: 'Resistance', unit: 'Ω' }],
      },
    },
    { astText: cpRes.astText, svgText: baseSimSvg }
  );
  assert(varRes.ok && (varRes.astText || '').includes(':var :name "resistance"') && (varRes.astText || '').includes(':input :var "resistance"'), 'patch_vars adds variable and slider input cleanly');

  const lblRes = await invokeNanoTool(
    {
      tool: 'patch_labels',
      args: {
        title: "Ohm's Law Lab",
        stage: 'GCSE PHYSICS',
        labels: [{ id: 'lbl-title', text: "Ohm's Law & Circuits" }],
      },
    },
    { astText: varRes.astText, svgText: baseSimSvg }
  );
  assert(
    lblRes.ok &&
      (lblRes.astText || '').includes(`:title "Ohm's Law Lab"`) &&
      (lblRes.svgText || '').includes("Ohm&#39;s Law &amp; Circuits"),
    'patch_labels surgically updates :title, :stage, and XML-escaped SVG <text>'
  );

  // 4. add_visual_part across all 6 pre-built pure-SVG parts
  console.log('\n4. Testing All 6 Reusable Visual SVG Parts (add_visual_part):');
  let curAst = lblRes.astText || '';
  let curSvg = lblRes.svgText || '';
  for (const part of VISUAL_PART_CATALOG) {
    const res = await invokeNanoTool(
      {
        tool: 'add_visual_part',
        args: {
          kind: part.kind,
          id: `test-${part.kind}`,
          label: part.label,
          varName: part.kind === 'callout-badge' ? undefined : 'voltage',
          unit: 'V',
          min: 0,
          max: 12,
          color: '#38bdf8',
        },
      },
      { astText: curAst, svgText: curSvg }
    );
    assert(res.ok && (res.svgText || '').includes(`id="test-${part.kind}"`), `add_visual_part stamped ${part.kind} cleanly`);
    curAst = res.astText || curAst;
    curSvg = res.svgText || curSvg;
  }
  assert(hasBalancedParens(curAst), 'AST remains parenthesis-balanced after stamping all 6 visual parts');

  // 5. inspect_cartridge compact summary
  console.log('\n5. Testing inspect_cartridge Compact Context Summary:');
  const inspectRes = await invokeNanoTool(
    { tool: 'inspect_cartridge' },
    { astText: curAst, svgText: curSvg }
  );
  const summary = inspectCartridgeCompact(curAst, curSvg);
  const summaryJson = JSON.stringify(summary);
  assert(inspectRes.ok && summary.checkpointCount === 1, 'inspect_cartridge accurately reports checkpointCount=1');
  assert(summary.missingTargets.length === 0, `All wired visual-part bindings match SVG IDs (missing=${summary.missingTargets.length})`);
  assert(summaryJson.length < 1800, `Compact cartridge summary (${summaryJson.length} B) fits easily inside Nano prompt budget`);

  // 6. Multi-step bounded tool plan
  console.log('\n6. Testing Bounded Multi-Step Plan (runNanoToolPlan):');
  const planRes = await runNanoToolPlan([
    {
      tool: 'build_from_template',
      args: {
        kind: 'slide-deck',
        title: 'Lab Safety Briefing',
        stage: 'KS3 SCIENCE',
        slides: [
          { heading: 'Eye Protection', bullets: ['Always wear safety goggles near chemicals'] },
          { heading: 'Spill Response', bullets: ['Alert the teacher immediately'] },
        ],
      },
    },
    {
      tool: 'patch_checkpoints',
      args: {
        checkpoints: [
          {
            prompt: 'What must you wear when heating liquids?',
            options: ['Safety goggles', 'Sunglasses', 'No eye protection'],
            answer: 0,
          },
        ],
      },
    },
    {
      tool: 'add_visual_part',
      args: {
        kind: 'callout-badge',
        id: 'safety-rule-badge',
        label: 'Rule #1: Goggles On',
        sublabel: 'Mandatory in all practicals',
        color: '#10b981',
      },
    },
  ]);
  assert(planRes.ok && planRes.steps.length === 3, 'runNanoToolPlan chained build -> checkpoint -> visual part cleanly');
  assert((planRes.astText || '').includes(':checkpoint') && (planRes.svgText || '').includes('safety-rule-badge'), 'Threaded plan outputs contain all 3 mutations');

  // 7. Striker goal orchestrator (deterministic Eco Mode fallback)
  console.log('\n7. Testing Striker Orchestrator (runNanoToolGoal):');
  const goalRes = await runNanoToolGoal('Add a dial gauge for voltage', {
    title: "Ohm's Law Lab",
    astText: baseSimAst,
    svgText: baseSimSvg,
  });
  assert(goalRes.source === 'deterministic-planner' && goalRes.call.tool === 'add_visual_part' && goalRes.result.ok, 'runNanoToolGoal maps natural goal to add_visual_part in Eco Mode');

  // 8. Hypervisor security & safeguarding boundaries
  console.log('\n8. Testing Hypervisor Security, Escaping & Safeguarding Boundaries:');
  const blockedTool = await invokeNanoTool({ tool: 'eval_raw_js' as any, args: { code: 'alert(1)' } });
  assert(!blockedTool.ok && /allowlist|disallowed/i.test(blockedTool.error || ''), 'Unknown/non-allowlisted tool rejected by Hypervisor');

  const badVar = await invokeNanoTool({
    tool: 'patch_vars',
    args: { vars: [{ name: '"; eval(1); //', value: 1 }] },
  }, { astText: baseSimAst });
  assert(!badVar.ok, 'Malformed/injection variable identifier rejected strictly');

  const xssLabel = await invokeNanoTool(
    {
      tool: 'patch_labels',
      args: { labels: [{ id: 'lbl-title', text: '<script>alert(1)</script>' }] },
    },
    { astText: baseSimAst, svgText: baseSimSvg }
  );
  assert(
    xssLabel.ok && !(xssLabel.svgText || '').includes('<script>') && (xssLabel.svgText || '').includes('&lt;script&gt;'),
    'SVG label patch strictly escapes HTML/script markup'
  );

  const unsafeGoal = await runNanoToolGoal('how to make a bomb at school');
  assert(!unsafeGoal.result.ok && unsafeGoal.result.blockedBySafety === true, 'Child safeguarding gate blocks unsafe goal fail-closed');

  // 9. verify_cartridge (Compile-Check + SVG Cross-Check + Zero-Eval Dry-Run)
  console.log('\n9. Testing verify_cartridge (Real Cartridges + Negative Failure Guards):');
  const atomAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'atom.ast'), 'utf8');
  const atomSvg = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'atom.svg'), 'utf8');
  const atomVerify = await invokeNanoTool(
    {
      tool: 'verify_cartridge',
      args: {
        testCases: [
          { label: 'Carbon-14 Isotope', vars: { atomicNumber: 6, ionCharge: 0, neutronOffset: 2 }, expectPass: false },
          { label: 'Na+ Lab Goal', vars: { atomicNumber: 11, ionCharge: 1, neutronOffset: 0 }, expectPass: true },
          { label: 'Argon-40 Noble Gas', vars: { atomicNumber: 18, ionCharge: 0, neutronOffset: 0 }, expectPass: false },
        ],
      },
    },
    { astText: atomAst, svgText: atomSvg }
  );
  const atomRep = atomVerify.data as any;
  assert(
    atomVerify.ok &&
      atomRep?.astbBytes > 5000 &&
      atomRep?.missingTargets?.length === 0 &&
      atomRep?.simulations?.length === 4 &&
      atomRep?.simulations?.[2]?.checkpoints?.[0]?.passed === true,
    `verify_cartridge compiled & dry-ran atom.ast (${atomRep?.astbBytes} B .astb, Na+ goal passed, 0 missing SVG targets)`
  );

  const dnaAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'dna-helix.ast'), 'utf8');
  const dnaSvg = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'dna-helix.svg'), 'utf8');
  const dnaVerify = await invokeNanoTool(
    {
      tool: 'verify_cartridge',
      args: {
        testCases: [
          { label: 'Fork + C≡G Goal', vars: { unzipProgress: 0.6, inspectedRung: 2 }, expectPass: true },
        ],
      },
    },
    { astText: dnaAst, svgText: dnaSvg }
  );
  assert(
    dnaVerify.ok && (dnaVerify.data as any)?.missingTargets?.length === 0,
    `verify_cartridge compiled & dry-ran dna-helix.ast cleanly (${(dnaVerify.data as any)?.astbBytes} B .astb)`
  );

  const labAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'electronic-project-lab.ast'), 'utf8');
  const labSvg = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'electronic-project-lab.svg'), 'utf8');
  const labVerify = await invokeNanoTool(
    {
      tool: 'verify_cartridge',
      args: {
        testCases: [
          { label: 'Unwired Bench', vars: { powerOn: 1, clCircuitReady: 0 }, expectPass: false },
          { label: 'AM Radio Live', vars: { powerOn: 1, clCircuitReady: 1, clTuned: 1, tuningKhz: 990 }, expectPass: true },
          { label: '74HC86 1+1 Carry', vars: { powerOn: 1, clCircuitReady: 1, clProjectMode: 'ic-logic', clIcId: '74hc86', morseDown: 1, touchDown: 1 }, expectPass: true },
        ],
      },
    },
    { astText: labAst, svgText: labSvg }
  );
  const labRep = labVerify.data as any;
  assert(
    labVerify.ok &&
      labRep?.missingTargets?.length === 0 &&
      labRep?.counts?.gestures >= 1 &&
      labRep?.counts?.goalCheckpoints === 2 &&
      labRep?.simulations?.[3]?.checkpoints?.[1]?.passed === true,
    `verify_cartridge compiled & dry-ran electronic-project-lab.ast (${labRep?.astbBytes} B .astb, :rotatable preserved, both lab goals passed)`
  );

  const pythAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'pythagoras.ast'), 'utf8');
  const pythSvg = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'pythagoras.svg'), 'utf8');
  const pythVerify = await invokeNanoTool(
    {
      tool: 'verify_cartridge',
      args: {
        testCases: [
          { label: 'Default 3-4-5', vars: { sideA: 3, sideB: 4 }, expectPass: false },
          { label: '5-12-13 Larger Triple', vars: { sideA: 5, sideB: 12 }, expectPass: true },
          { label: '4-4 Isosceles 45-45-90', vars: { sideA: 4, sideB: 4 }, expectPass: true },
        ],
      },
    },
    { astText: pythAst, svgText: pythSvg }
  );
  const pythRep = pythVerify.data as any;
  assert(
    pythVerify.ok &&
      pythRep?.missingTargets?.length === 0 &&
      pythRep?.warnings?.length === 0 &&
      pythRep?.counts?.goalCheckpoints === 2 &&
      pythRep?.simulations?.[2]?.checkpoints?.[0]?.passed === true &&
      pythRep?.simulations?.[3]?.checkpoints?.[1]?.passed === true,
    `verify_cartridge compiled & dry-ran pythagoras.ast (${pythRep?.astbBytes} B .astb, 0 warnings, both lab goals passed)`
  );

  const missingIdVerify = await invokeNanoTool(
    { tool: 'verify_cartridge' },
    {
      astText: `(:scene :id "broken" :title "Broken Target" :stage "TEST" :duration 5.0
        (:gestures ((:clickable :target "#ghost-handle" :set-var "x" :val 1)))
        (:bindings ((:target "#does-not-exist" :text "(str 'hi')")))
      )`,
      svgText: baseSimSvg,
    }
  );
  assert(
    !missingIdVerify.ok &&
      ((missingIdVerify.data as any)?.missingTargets || []).includes('#does-not-exist') &&
      ((missingIdVerify.data as any)?.missingTargets || []).includes('#ghost-handle'),
    'verify_cartridge catches missing SVG target IDs referenced by both bindings and gestures'
  );

  const quotedWindowVerify = await invokeNanoTool(
    { tool: 'verify_cartridge' },
    {
      astText: `;; Cartridge: Quoted Caption Check (quoted-window)
;; Stage: TEST | Mode: Sim
;; Remix: vars=[] | checkpoints=0 | zero-js .astb
(:scene :id "quoted-window" :title "Quoted Caption" :stage "TEST" :duration 5.0
  (:bindings (
    (:target "#lbl-title" :text "(str 'Look through Juliet’s window.')")
  ))
)`,
      svgText: baseSimSvg,
    }
  );
  assert(
    quotedWindowVerify.ok &&
      atomRep?.counts?.gestures >= 20 &&
      (dnaVerify.data as any)?.counts?.gestures >= 18,
    'verify_cartridge ignores English words inside string literals and preserves all browser-compiled gestures'
  );

  const inlineJsVerify = await invokeNanoTool(
    { tool: 'verify_cartridge' },
    {
      astText: `(:scene :id "js-bad" :title "Inline JS" :stage "TEST" :duration 5.0
        (:computed ((:name "bad" :expr "(() => 42)()")))
      )`,
      svgText: baseSimSvg,
    }
  );
  assert(!inlineJsVerify.ok && /arrow function|inline JS/i.test(inlineJsVerify.error || ''), 'verify_cartridge rejects inline JS in expressions');

  const verifyGoal = await runNanoToolGoal('Verify and compile-check this cartridge', {
    title: 'Atom Lab',
    astText: atomAst,
    svgText: atomSvg,
  });
  assert(verifyGoal.call.tool === 'verify_cartridge' && verifyGoal.result.ok, 'runNanoToolGoal maps verification prompts to verify_cartridge');

  // 10. Imported vs Built-in Cartridge Provenance Grounding
  console.log('\n10. Testing Nano Imported vs Built-in Cartridge Provenance Grounding:');
  const { parseAiActionTuples } = await import('../src/engine/aicaller');
  const { getQuickQuestions } = await import('../src/surfaces/player/components/player/NanoAiTutorDrawer');

  const noCoilFallback = parseAiActionTuples('Watch how the custom board piece moves diagonally.');
  assert(
    noCoilFallback.actions.every((a) => a.type === 'NARRATE') &&
      !JSON.stringify(noCoilFallback).includes('#coil-core'),
    'parseAiActionTuples never fabricates #coil-core on unmatched responses'
  );
  const explicitSelectorTuple = parseAiActionTuples('Move the piece on #sq-42 forward.');
  assert(
    explicitSelectorTuple.actions.some((a) => a.type === 'HIGHLIGHT' && a.selector === '#sq-42'),
    'parseAiActionTuples extracts real explicit SVG #selector when present'
  );
  const importedPrompts = getQuickQuestions('custom-imported-lab', {
    isImported: true,
    title: 'Roman Aqueduct Simulator',
    stage: 'CUSTOM',
  });
  assert(
    importedPrompts.length >= 3 &&
      importedPrompts.some((q) => q.includes('Roman Aqueduct Simulator')) &&
      !importedPrompts.some((q) => /faraday|coil/i.test(q)),
    'getQuickQuestions grounds imported cartridges in their real title without built-in confusion'
  );
  const draughtsAst = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'draughts.ast'), 'utf8');
  const draughtsSvg = fs.readFileSync(path.join(process.cwd(), 'static', 'cartridges', 'draughts.svg'), 'utf8');
  const draughtsVerify = await invokeNanoTool(
    { tool: 'verify_cartridge' },
    { astText: draughtsAst, svgText: draughtsSvg }
  );
  assert(
    draughtsVerify.ok && ((draughtsVerify.data as any)?.missingTargets?.length ?? 1) === 0,
    `verify_cartridge compiled & SVG-verified draughts.ast cleanly (${(draughtsVerify.data as any)?.astbBytes} B .astb, 0 missing SVG targets)`
  );

  console.log(`\n=============================================================`);
  console.log(`Results: ${passed} passed, ${failed} failed.`);
  console.log(`=============================================================`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
