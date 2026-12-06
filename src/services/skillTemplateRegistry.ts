// src/services/skillTemplateRegistry.ts
/**
 * Canonical Cartridge Skill & Template Library Registry
 *
 * Single source of truth consumed lazily by:
 *  1. Deck & Curriculum Studio (`AiLessonGeneratorPane.ts`) — visual template picker + guidance
 *  2. Player Dev Studio (`DevStudioDrawer.ts`) — 1-click skill templates + copyable `:use-skill` snippets
 *  3. WebMCP & Gemini Nano (`nanoSiteManager.ts`) — `site_list_skill_templates` discovery tool
 *
 * Strictly lazy-imported so 0 bytes are added to the initial SPA boot shell.
 */

import {
  compileAnySkillCartridge,
  type SkillCartridgeKind,
  type AnySkillCartridgeSpec,
  type CompiledSkillCartridge,
} from './skillCartridgeCompilers';

export interface SkillTemplateDescriptor {
  kind: SkillCartridgeKind;
  skill: string;
  icon: string;
  label: string;
  category: 'Presentation' | 'Training' | 'Assessment' | 'Reading';
  tokenSavings: string;
  desc: string;
  bestFor: string;
  useSkillSnippet: string;
  requiredDomIds: string[];
  placeholderTopic: string;
  customPlaceholder: string;
  examples: Array<{ label: string; topic: string; stage: string }>;
  starterSpec: AnySkillCartridgeSpec;
}

export interface LowLevelSkillReference {
  id: string;
  snippet: string;
  purpose: string;
}

export const SKILL_TEMPLATE_CATALOG: SkillTemplateDescriptor[] = [
  {
    kind: 'slide-deck',
    skill: 'slide-deck',
    icon: '📽️',
    label: 'Interactive Slide Deck',
    category: 'Presentation',
    tokenSavings: '~80% fewer tokens',
    desc: 'PowerPoint-style briefing deck with keyboard arrows, dot nav, presenter notes (N), and Read Aloud (R).',
    bestFor: 'Executive briefings, Health & Safety inductions, PLC SOPs, coding walkthroughs, and structured lessons.',
    useSkillSnippet: '(:use-skill "slide-deck" :slides 5)',
    requiredDomIds: ['#slide-0..N', '#btn-prev-slide', '#btn-next-slide', '.slide-dot', '#btn-toggle-notes', '#btn-read-slide'],
    placeholderTopic: 'e.g. Fire Safety Induction, Git & CI/CD Workflow, GDPR Essentials, Solar System...',
    customPlaceholder:
      'One slide per line: Heading | Bullet 1 ; Bullet 2 ; Bullet 3 | Optional callout\nFire Prevention | Keep exits clear ; Store flammables safely ; Inspect cables | Zero blocked exits\nAlarm Response | Stop work immediately ; Use nearest safe exit ; Report to muster point | Never use lifts',
    examples: [
      { label: '🧯 Fire Safety Induction', topic: 'Workplace Fire Safety Induction', stage: 'HEALTH & SAFETY' },
      { label: '💻 Git & CI/CD Pipeline', topic: 'Git Branching and CI/CD Workflow', stage: 'ENGINEERING' },
      { label: '🔒 Data Protection & GDPR', topic: 'GDPR & Cyber Security Essentials', stage: 'COMPLIANCE' },
      { label: '☀️ Solar System Briefing', topic: 'Solar System & Planetary Orbits', stage: 'KS3 SCIENCE' },
    ],
    starterSpec: {
      kind: 'slide-deck',
      id: 'deck-fire-safety',
      title: 'Workplace Fire Safety Induction',
      stage: 'HEALTH & SAFETY',
      slides: [
        {
          badge: 'PREVENTION',
          heading: 'Preventing Workplace Fires',
          subtitle: 'Every colleague shares responsibility for eliminating ignition hazards',
          bullets: [
            'Keep all fire exits, corridors, and extinguishers completely unobstructed at all times',
            'Never overload electrical sockets or use damaged, frayed, or untested leads',
            'Store flammable solvents and aerosols inside locked COSHH-rated metal cabinets',
          ],
          callout: 'Rule #1: Report blocked exits or faulty equipment before starting a shift',
          notes: 'Emphasise daily housekeeping and show where the local COSHH cabinet is located.',
        },
        {
          badge: 'DISCOVERY',
          heading: 'If You Discover a Fire',
          subtitle: 'Follow the 3-step Raise, Alert, Evacuate protocol immediately',
          bullets: [
            'Break the nearest red manual call point glass to raise the building-wide alarm',
            'Alert nearby colleagues and close doors behind you to slow smoke spread',
            'Only tackle a small waste-bin fire if trained and your exit route stays behind you',
          ],
          callout: 'Never put yourself between a fire and your escape door',
          notes: 'Point out the closest red call point outside the training room.',
        },
        {
          badge: 'EVACUATION',
          heading: 'Safe Evacuation & Muster Point',
          subtitle: 'Move briskly and calmly to your designated assembly area',
          bullets: [
            'Leave work immediately—do not pause to pack bags, laptops, or coats',
            'Follow illuminated green running-man signs; never use lifts during an alarm',
            'Register with your Floor Fire Warden and never re-enter until cleared',
          ],
          callout: 'Assembly Point A: North Courtyard Car Park (stay clear of fire engines)',
          notes: 'Confirm who the current Fire Wardens are for this shift.',
        },
      ],
    },
  },
  {
    kind: 'hotspot-diagram',
    skill: 'hotspot-diagram',
    icon: '📍',
    label: 'Hotspot Inspector',
    category: 'Training',
    tokenSavings: '~78% fewer tokens',
    desc: 'Interactive schematic with clickable numbered pins, live detail panel, keyboard step, and Read Aloud.',
    bestFor: 'Safety station tours, machine control panels, software architecture maps, and labelled diagrams.',
    useSkillSnippet: '(:use-skill "hotspot-diagram" :pins 5)',
    requiredDomIds: ['.hotspot-pin', '#btn-prev-pin', '#btn-next-pin', '#btn-read-pin', '#btn-reset-pins'],
    placeholderTopic: 'e.g. Workshop Safety Station, Web App Architecture, CNC Control Panel, Plant Cell...',
    customPlaceholder:
      'One hotspot per line: Label | Inspection detail | Optional tag\nEmergency Stop | Immediately cuts 3-phase power to all motors | SAFETY\nLockout Isolator | Padlock in OFF position before servicing | LOTO\nFirst Aid Kit | Restock green box after every logged incident | MEDICAL',
    examples: [
      { label: '🦺 Workshop Safety Floor', topic: 'Workshop Safety & Emergency Station', stage: 'HEALTH & SAFETY' },
      { label: '🏗️ Offline Web Architecture', topic: 'Modern Offline-First Web Architecture', stage: 'ENGINEERING' },
      { label: '⚙️ Machinery LOTO Panel', topic: 'Machinery Lockout & Control Panel', stage: 'OPERATIONS' },
      { label: '🔬 Lab Apparatus Tour', topic: 'Chemistry Lab Safety & Apparatus', stage: 'KS3 SCIENCE' },
    ],
    starterSpec: {
      kind: 'hotspot-diagram',
      id: 'hot-workshop-safety',
      title: 'Workshop Safety & Emergency Station',
      stage: 'HEALTH & SAFETY',
      motif: 'safety',
      subtitle: 'Inspect every mandatory safety checkpoint around the floor',
      pins: [
        { label: 'Emergency Stop Button', tag: 'ISOLATION', detail: 'Red mushroom switch kills power to all bay machinery within 200 ms. Reset only after supervisor clearance.' },
        { label: 'CO2 & Foam Extinguishers', tag: 'FIRE', detail: 'Black-band CO2 for electrical panels; cream-band foam for flammable liquids. Check green pressure gauge weekly.' },
        { label: 'Clear Escape Corridor', tag: 'EGRESS', detail: 'Maintain 1.2 m unobstructed width at all times. Illuminated signs remain active for 3 hours on battery backup.' },
        { label: 'Eye Wash & First Aid', tag: 'MEDICAL', detail: 'Flush chemical splashes for 15 minutes continuously. Record every dressing used in the HSE accident book.' },
        { label: 'PPE Locker & Signage', tag: 'PPE', detail: 'Safety glasses, hearing defenders, and steel-toe boots are mandatory before crossing the yellow bay line.' },
      ],
    },
  },
  {
    kind: 'scenario-quiz',
    skill: 'scenario-quiz',
    icon: '🎯',
    label: 'Decision Scenario Drill',
    category: 'Assessment',
    tokenSavings: '~82% fewer tokens',
    desc: 'Multi-scenario decision trainer with locked single-attempt scoring, instant corrective feedback, and TTS.',
    bestFor: 'Hazard response checks, GDPR/phishing compliance, incident triage, code review drills, and quizzes.',
    useSkillSnippet: '(:use-skill "scenario-quiz" :questions 4)',
    requiredDomIds: ['#q-card-0..N', '.choice-btn', '.choice-correct', '.choice-wrong', '#btn-prev-q', '#btn-next-q', '#btn-reset-quiz'],
    placeholderTopic: 'e.g. Health & Safety Hazard Response, Phishing & Cyber Security, Code Review Security...',
    customPlaceholder:
      'One scenario per line: Situation | *Correct option | Wrong option 1 | Wrong option 2\nFrayed mains cable on a drill | *Isolate power and tag Out of Service | Wrap with tape and continue | Leave it for the next shift\nSuspicious urgent wire-transfer email | *Verify via known phone number and report | Reply asking if it is real | Click the link to check',
    examples: [
      { label: '⚠️ Hazard Response Drill', topic: 'Workplace Health & Safety Hazard Response', stage: 'HEALTH & SAFETY' },
      { label: '🛡️ Cyber & Phishing Check', topic: 'Phishing & Data Security Compliance', stage: 'COMPLIANCE' },
      { label: '💻 Secure Coding Review', topic: 'Secure Programming & Code Review', stage: 'ENGINEERING' },
      { label: '🧪 Science Lab Safety', topic: 'School Science Lab Safety Scenarios', stage: 'KS3 SCIENCE' },
    ],
    starterSpec: {
      kind: 'scenario-quiz',
      id: 'drill-hazard-response',
      title: 'Workplace Hazard Response Drill',
      stage: 'HEALTH & SAFETY',
      subtitle: 'Choose the safest compliant action for each real-world scenario',
      questions: [
        {
          situation: 'You spot a frayed mains cable on a corded workshop drill with exposed copper. What should you do first?',
          options: [
            { label: 'Unplug safely, attach an Out-of-Service tag, and report it', correct: true, feedback: 'Correct! Isolating and tagging stops anyone else from plugging in a live shock hazard.' },
            { label: 'Wrap insulating tape over the nick and finish the task', correct: false, feedback: 'Unsafe: temporary tape repairs on damaged mains leads fail PAT and HSE rules.' },
            { label: 'Set it back on the bench and mention it next week', correct: false, feedback: 'Unsafe: leaving defective electrical gear unmarked endangers the next operator.' },
          ],
        },
        {
          situation: 'A delivery pallet has been parked across the inward-opening fire exit corridor. What is the right action?',
          options: [
            { label: 'Move the pallet immediately to a marked storage bay and log a near-miss', correct: true, feedback: 'Correct! Fire exits must stay 100% clear at all times—never defer clearance.' },
            { label: 'Leave it there since the driver is returning in 20 minutes', correct: false, feedback: 'Non-compliant: an emergency can happen at any second; 20 minutes is far too long.' },
            { label: 'Put a traffic cone beside it so people walk carefully around it', correct: false, feedback: 'Non-compliant: cones do not restore legal fire egress width.' },
          ],
        },
        {
          situation: 'You receive an unlabelled bottle of clear solvent on a workbench. How should you handle it?',
          options: [
            { label: 'Do not sniff or use it; quarantine it and notify the COSHH supervisor', correct: true, feedback: 'Correct! Unlabelled chemicals must be quarantined until positively identified or safely disposed.' },
            { label: 'Smell the open cap briefly to tell if it is alcohol or water', correct: false, feedback: 'Hazardous: inhaling unknown vapour can cause severe respiratory injury.' },
            { label: 'Pour it down the nearest sink with plenty of cold water', correct: false, feedback: 'Hazardous: unknown solvents can react violently or contaminate drainage.' },
          ],
        },
      ],
    },
  },
  {
    kind: 'crossword',
    skill: 'crossword-puzzle',
    icon: '🧩',
    label: 'Crossword Puzzle',
    category: 'Assessment',
    tokenSavings: '~85% fewer tokens',
    desc: 'Auto-interlocking grid, Across & Down clues, keyboard/touch input, Hints, Check & Reset.',
    bestFor: 'Glossary drills, safety acronyms, technical terminology, and revision.',
    useSkillSnippet: '(:use-skill "crossword-puzzle" :cw "grid-id" :prefix "cw")',
    requiredDomIds: ['#cw-grid-root', '#cw-clues-root', '#cw-btn-check', '#cw-btn-hint', '#cw-btn-reveal', '#cw-btn-reset'],
    placeholderTopic: 'e.g. Health & Safety Terms, Web Programming, The Tudors, Solar System...',
    customPlaceholder:
      'One WORD: clue per line (optional)\nHAZARD: Anything with the potential to cause harm\nMUSTER: Designated safe assembly point during evacuation\nAUDIT: Systematic inspection of compliance records',
    examples: [
      { label: '🦺 Safety & Compliance Terms', topic: 'Workplace Health & Safety Glossary', stage: 'HEALTH & SAFETY' },
      { label: '💻 Programming Vocabulary', topic: 'Software Engineering & Coding Terms', stage: 'ENGINEERING' },
      { label: '👑 The Tudors (KS2)', topic: 'The Tudors', stage: 'KS2 HISTORY' },
      { label: '🪐 Solar System (KS2)', topic: 'Solar System & Planets', stage: 'KS2 SCIENCE' },
    ],
    starterSpec: {
      kind: 'crossword',
      id: 'cw-safety-terms',
      title: 'Health & Safety Glossary Crossword',
      stage: 'HEALTH & SAFETY',
      words: [
        { word: 'HAZARD', clue: 'Anything with the potential to cause injury or harm' },
        { word: 'MUSTER', clue: 'Designated assembly point during an evacuation' },
        { word: 'AUDIT', clue: 'Structured check of safety procedures and logs' },
        { word: 'GUARD', clue: 'Physical barrier preventing contact with moving parts' },
        { word: 'RISK', clue: 'Likelihood and severity of harm from a hazard' },
        { word: 'EXIT', clue: 'Illuminated route leading directly to safety' },
      ],
    },
  },
  {
    kind: 'drag-bucket',
    skill: 'drag-match',
    icon: '🗂️',
    label: 'Category Sorting',
    category: 'Training',
    tokenSavings: '~82% fewer tokens',
    desc: 'Drag-and-drop tiles into 2–3 category buckets with tap-to-place & instant feedback.',
    bestFor: 'Hazard classification, compliance vs breach, frontend vs backend, and curriculum sorting.',
    useSkillSnippet: '(:use-skill "drag-match" :board "board-id" :prefix "mb")',
    requiredDomIds: ['#mb-zones-root', '#mb-tray-root', '#mb-btn-check', '#mb-btn-hint', '#mb-btn-reveal', '#mb-btn-reset'],
    placeholderTopic: 'e.g. Fire Extinguisher Classes, Safe vs Unsafe Data, States of Matter...',
    customPlaceholder:
      'One Category: item 1, item 2, item 3 per line (optional)\nElectrical Fire: CO2 Extinguisher, Isolate Mains, Dry Powder\nPaper & Wood: Water Jet, Foam Spray, Fire Blanket',
    examples: [
      { label: '⚠️ Hazard Categories', topic: 'Physical, Chemical & Ergonomic Hazards', stage: 'HEALTH & SAFETY' },
      { label: '🧊 States of Matter', topic: 'States of Matter (Solid, Liquid, Gas)', stage: 'KS2 SCIENCE' },
      { label: '⚡ Renewable vs Fossil', topic: 'Renewable vs Non-Renewable Energy', stage: 'KS3 PHYSICS' },
      { label: '💻 Frontend vs Backend', topic: 'Frontend vs Backend Web Engineering', stage: 'ENGINEERING' },
    ],
    starterSpec: {
      kind: 'drag-bucket',
      id: 'sort-hazards',
      title: 'Workplace Hazard Classification',
      stage: 'HEALTH & SAFETY',
      subtitle: 'Sort each hazard into Physical, Chemical, or Ergonomic',
      zones: [
        { id: 'z-phys', label: 'Physical', accept: 'phys', color: '#38bdf8' },
        { id: 'z-chem', label: 'Chemical', accept: 'chem', color: '#10b981' },
        { id: 'z-ergo', label: 'Ergonomic', accept: 'ergo', color: '#a78bfa' },
      ],
      items: [
        { label: 'Wet Corridor Floor', group: 'phys', color: '#38bdf8' },
        { label: 'Exposed Cable', group: 'phys', color: '#38bdf8' },
        { label: 'Unguarded Saw', group: 'phys', color: '#38bdf8' },
        { label: 'Solvent Vapour', group: 'chem', color: '#10b981' },
        { label: 'Acid Splash', group: 'chem', color: '#10b981' },
        { label: 'Silica Dust', group: 'chem', color: '#10b981' },
        { label: 'Heavy Twisting Lift', group: 'ergo', color: '#a78bfa' },
        { label: 'Glare on Monitor', group: 'ergo', color: '#a78bfa' },
        { label: 'Repetitive Strain', group: 'ergo', color: '#a78bfa' },
      ],
    },
  },
  {
    kind: 'drag-order',
    skill: 'drag-match',
    icon: '🔢',
    label: 'Step Sequencing',
    category: 'Training',
    tokenSavings: '~82% fewer tokens',
    desc: 'Scrambled steps users drag into exact procedural, chronological, or operational order.',
    bestFor: 'Lock-out/tag-out SOPs, software deployment pipelines, emergency steps, and timelines.',
    useSkillSnippet: '(:use-skill "drag-match" :board "board-id" :prefix "mb")',
    requiredDomIds: ['#mb-zones-root', '#mb-tray-root', '#mb-btn-check', '#mb-btn-hint', '#mb-btn-reveal', '#mb-btn-reset'],
    placeholderTopic: 'e.g. Lockout-Tagout SOP, Software Release Pipeline, Water Cycle, Tudor Timeline...',
    customPlaceholder:
      'One step per line in the correct order (optional)\n1. Notify Operators: Inform affected staff before shutdown\n2. Shut Down: Stop machine using normal controls\n3. Isolate & Lock: Apply personal padlock and danger tag\n4. Verify Zero Energy: Test start button to confirm dead state',
    examples: [
      { label: '🔒 Lockout-Tagout SOP', topic: 'Lockout Tagout Machine Isolation SOP', stage: 'HEALTH & SAFETY' },
      { label: '🚀 CI/CD Release Steps', topic: 'Software CI/CD Release Pipeline', stage: 'ENGINEERING' },
      { label: '🌧️ Order the Water Cycle', topic: 'The Water Cycle Stages', stage: 'KS2 GEOGRAPHY' },
      { label: '🔬 Scientific Method', topic: 'The Scientific Method', stage: 'KS3 SCIENCE' },
    ],
    starterSpec: {
      kind: 'drag-order',
      id: 'order-loto-sop',
      title: 'Lockout-Tagout (LOTO) Procedure',
      stage: 'HEALTH & SAFETY',
      subtitle: 'Place the five safe machine-isolation steps in strict order',
      zones: [
        { id: 'slot-1', label: 'Step 1', accept: 's1', color: '#38bdf8' },
        { id: 'slot-2', label: 'Step 2', accept: 's2', color: '#22d3ee' },
        { id: 'slot-3', label: 'Step 3', accept: 's3', color: '#10b981' },
        { id: 'slot-4', label: 'Step 4', accept: 's4', color: '#a78bfa' },
        { id: 'slot-5', label: 'Step 5', accept: 's5', color: '#fb923c' },
      ],
      items: [
        { label: 'Notify Team', group: 's1', hint: 'Alert all operators before shutting equipment down', color: '#38bdf8' },
        { label: 'Normal Shutdown', group: 's2', hint: 'Stop the machine cleanly using standard controls', color: '#22d3ee' },
        { label: 'Isolate Energy', group: 's3', hint: 'Switch off mains breaker, air valve, or hydraulic supply', color: '#10b981' },
        { label: 'Apply Lock & Tag', group: 's4', hint: 'Fit your personal padlock and signed danger tag', color: '#a78bfa' },
        { label: 'Verify Zero State', group: 's5', hint: 'Press Start to confirm zero residual energy before work', color: '#fb923c' },
      ],
    },
  },
  {
    kind: 'storybook',
    skill: 'storybook-reader',
    icon: '📖',
    label: 'Guided Reader',
    category: 'Reading',
    tokenSavings: '~75% fewer tokens',
    desc: 'Multi-page clickable word-by-word reader with sound buttons, page dots, and TTS read-aloud.',
    bestFor: 'Phonics decodable storybooks, accessible easy-read guides, and ESL / early literacy.',
    useSkillSnippet: '(:use-skill "storybook-reader" :pages 5)',
    requiredDomIds: ['#book-page-0..N', '.book-word', '.page-dot', '#btn-prev-page', '#btn-next-page', '#btn-read-page', '#btn-toggle-sb'],
    placeholderTopic: 'e.g. Moon Rocket Adventure, Green Seed in the Rain, Easy-Read Safety Guide...',
    customPlaceholder:
      'One short sentence per page (up to 5 lines, optional)\nSam got in the big red ship to zoom to the moon.\nThe ship went far up into the dark night sky.\nSam stepped out onto the soft grey moon dust.',
    examples: [
      { label: '🚀 Moon Trip (oo / ar)', topic: 'Space Moon Rocket Adventure', stage: 'KS1 PHONICS' },
      { label: '🌱 Green Seed (ee / ai)', topic: 'Garden Seed in the Spring Rain', stage: 'KS1 PHONICS' },
      { label: '🤝 Kind Friend (sh / ch)', topic: 'Sharing and Kindness at School', stage: 'EYFS / KS1' },
      { label: '🐕 Pup at the Beach', topic: 'Chip the Pup at the Beach', stage: 'KS1 PHONICS' },
    ],
    starterSpec: {
      kind: 'storybook',
      id: 'book-moon-trip',
      title: 'Moon Trip in a Zoom Ship',
      stage: 'KS1 PHONICS',
      focusSound: 'oo / ar Digraphs',
      pages: [
        { heading: 'Ready to Zoom', emoji: '🚀', text: 'Sam got in the big red ship to zoom up to the moon.' },
        { heading: 'Up Past the Stars', emoji: '✨', text: 'The ship went far up into the dark night sky.' },
        { heading: 'Soft Moon Dust', emoji: '🌕', text: 'Sam put on his moon boots and stepped on soft grey dust.' },
        { heading: 'A Bright Star', emoji: '🔭', text: 'He saw a sharp bright star spark in the deep dark sky.' },
      ],
    },
  },
];

export const LOW_LEVEL_SKILLS: LowLevelSkillReference[] = [
  { id: 'state-button', snippet: '(:use-skill "state-button" :btn "door" :label "Open" :toggle-var "door_active")', purpose: 'Accessible Up/Over/Down/Active SVG button with ARIA & Enter/Space.' },
  { id: 'hold-button', snippet: '(:use-skill "hold-button" :btn "thrust" :code "Space" :hold-var "thrust_on")', purpose: 'Press-and-hold / auto-repeat tactile button + keyboard sync.' },
  { id: 'hold-axis', snippet: '(:use-skill "hold-axis" :axis-name "steer" :var "x" :min 0 :max 800 :speed 240)', purpose: 'Dual-direction continuous hold control with SOCD cleaning (60/120Hz).' },
  { id: 'frame-timeline', snippet: '(:use-skill "frame-timeline" :frames 6 :fps 12 :labels "idle=1,run=2,win=6")', purpose: 'Refresh-rate-independent frame clock with named frame labels.' },
  { id: 'mode-screens', snippet: '(:use-skill "mode-screens" :initial-mode 1 :max-mode 4)', purpose: 'Multi-screen modal state machine (#screen-1..4 display gating).' },
  { id: 'actor-2d', snippet: '(:use-skill "actor-2d" :actor "ship" :start-x 400 :start-y 240)', purpose: 'Zero-GC 2D transform, opacity, and visibility actor bindings.' },
  { id: 'entity-pool', snippet: '(:use-skill "entity-pool" :actor "ship" :pool "shot" :enemy "target")', purpose: 'Zero-GC 4-slot pre-allocated projectile/particle pool.' },
];

export function getSkillTemplateByKind(kind: SkillCartridgeKind): SkillTemplateDescriptor {
  return SKILL_TEMPLATE_CATALOG.find((t) => t.kind === kind) || SKILL_TEMPLATE_CATALOG[0];
}

export function compileStarterTemplate(kind: SkillCartridgeKind): CompiledSkillCartridge {
  return compileAnySkillCartridge(getSkillTemplateByKind(kind).starterSpec);
}

/**
 * Compact (< 2 KB) machine-readable manifest returned to Gemini Nano / WebMCP agents
 * via `site_list_skill_templates` so AI authors choose pre-written skills first.
 */
export function getSkillTemplateManifestSummary() {
  return {
    version: '1.0',
    authoringRule:
      'Prefer a pre-written template skill first (saves 75-85% tokens and guarantees consistent 800x480 UX). Only write custom raw SVG+AST for bespoke physics, circuit solvers, or custom simulations.',
    templates: SKILL_TEMPLATE_CATALOG.map((t) => ({
      kind: t.kind,
      skill: t.skill,
      label: t.label,
      category: t.category,
      tokenSavings: t.tokenSavings,
      bestFor: t.bestFor,
      useSkillSnippet: t.useSkillSnippet,
      requiredDomIds: t.requiredDomIds,
    })),
    composableSkills: LOW_LEVEL_SKILLS,
  };
}
