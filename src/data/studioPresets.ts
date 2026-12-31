// src/data/studioPresets.ts
/**
 * Curated pitch-ready starter presets & deterministic offline plain-notes parser
 * for Lumina Cartridge Studio v1 (covers all 7 deterministic skill compilers).
 */
import {
  parseInteractiveMapCsv,
  type AnySkillCartridgeSpec,
  type BasicLabCartridgeSpec,
  type SkillCartridgeKind,
  type SlideDeckCartridgeSpec,
  type HotspotDiagramCartridgeSpec,
  type InteractiveMapCartridgeSpec,
  type ScenarioQuizCartridgeSpec,
  type CrosswordCartridgeSpec,
  type DragMatchCartridgeSpec,
  type StorybookCartridgeSpec,
} from '../services/skillCartridgeCompilers';
import { getSkillTemplateByKind } from '../services/skillTemplateRegistry';

export interface StudioTemplateMeta {
  kind: SkillCartridgeKind;
  label: string;
  shortLabel: string;
  summary: string;
  useCase: string;
}

export const STUDIO_TEMPLATES: StudioTemplateMeta[] = [
  {
    kind: 'slide-deck',
    label: 'Slide Briefing',
    shortLabel: 'Slides',
    summary: 'Structured teaching decks, SOPs, and induction briefings with callouts and speaker notes.',
    useCase: 'NHS protocols, lectures, onboarding',
  },
  {
    kind: 'hotspot-diagram',
    label: 'Hotspot Diagram',
    shortLabel: 'Hotspots',
    summary: 'Interactive visual diagrams with clickable numbered inspection pins placed directly on canvas.',
    useCase: 'Equipment safety, anatomy, site tours',
  },
  {
    kind: 'scenario-quiz',
    label: 'Scenario Quiz',
    shortLabel: 'Scenarios',
    summary: 'Real-world decision drills with instant misconception feedback and score tracking.',
    useCase: 'GDPR, safeguarding, clinical triage',
  },
  {
    kind: 'drag-bucket',
    label: 'Category Sort',
    shortLabel: 'Sort Bins',
    summary: 'Drag-and-drop classification board for sorting concepts, hazards, or items into labelled bins.',
    useCase: 'Waste triage, grammar, science sorting',
  },
  {
    kind: 'drag-order',
    label: 'Step Sequencer',
    shortLabel: 'Sequence',
    summary: 'Interactive ordered procedure builder where learners arrange critical workflow steps.',
    useCase: 'Lock-out/tag-out, lab methods, timelines',
  },
  {
    kind: 'crossword',
    label: 'Crossword Lab',
    shortLabel: 'Crossword',
    summary: 'Auto-layout vocabulary crossword with instant clue highlighting and cell checking.',
    useCase: 'GCSE key terms, technical glossaries',
  },
  {
    kind: 'storybook',
    label: 'Decodable Reader',
    shortLabel: 'Storybook',
    summary: '5-page illustrated vector storybook with tap-to-sound-out phonics tiles and speech.',
    useCase: 'Early literacy, EAL, accessible reading',
  },
  {
    kind: 'interactive-map',
    label: 'Interactive Atlas & BYO-SVG',
    shortLabel: 'Atlas / Map',
    summary: 'Interactive choropleth map or Bring-Your-Own-SVG diagram with 4 thematic layers, zoom, TTS/BSL facts, and quiz mode.',
    useCase: 'Geography atlases, anatomy, floorplans',
  },
  {
    kind: 'basic-lab',
    label: 'BBC / Classic BASIC Lab',
    shortLabel: 'BBC BASIC',
    summary: 'Write runnable BBC BASIC II or Classic BASIC programs on a zero-ROM Pure-SVG Microvite CRT & Acorn keyboard.',
    useCase: 'Computing lessons, loops, turtle plots, maths drills',
  },
];

export function createDefaultPreset(kind: SkillCartridgeKind): AnySkillCartridgeSpec {
  switch (kind) {
    case 'basic-lab':
      return {
        kind: 'basic-lab',
        title: 'BBC BASIC Rainbow & Loops Lab',
        stage: 'KS2–KS3 COMPUTING',
        dialect: 'bbc-basic',
        author: 'Lumina Studio',
        basicSource: [
          '10 MODE 1',
          '20 GCOL 0,3 : CLG',
          '30 PRINT "=== BBC BASIC COMPUTING LAB ==="',
          '40 PRINT "MODE 1 VECTOR GRAPHICS & LOOPS"',
          '50 FOR I = 0 TO 360 STEP 15',
          '60   R = I * 3.14159 / 180',
          '70   X = 640 + INT(COS(R) * 320)',
          '80   Y = 460 + INT(SIN(R) * 260)',
          '90   GCOL 0, (I MOD 3) + 1',
          '100  MOVE 640, 460 : DRAW X, Y',
          '110 NEXT I',
          '120 SOUND 1, -15, 53, 8',
          '130 PRINT "READY! EDIT LINES & RUN."',
          '140 END',
        ].join('\n'),
      } as BasicLabCartridgeSpec;
    case 'interactive-map': {
      const starter = getSkillTemplateByKind('interactive-map').starterSpec as InteractiveMapCartridgeSpec;
      return JSON.parse(JSON.stringify(starter)) as InteractiveMapCartridgeSpec;
    }
    case 'slide-deck':
      return {
        kind: 'slide-deck',
        title: 'NHS Clinical Hand Hygiene (5 Moments)',
        stage: 'CLINICAL INDUCTION',
        slides: [
          {
            badge: 'MODULE 1',
            heading: 'Why 20 Seconds Prevents Cross-Infection',
            subtitle: 'WHO 5 Moments for Hand Hygiene — Ward Standard',
            bullets: [
              'Healthcare-associated infections spread most commonly via clinician hands.',
              'Alcohol hand rub eliminates >99.9% of transient flora when hands are visibly clean.',
              'Soap and water is mandatory whenever hands are visibly soiled or after C. difficile care.',
            ],
            callout: 'Bare below the elbows: remove watches, rings with stones, and long sleeves.',
            notes: 'Welcome to the clinical hand hygiene briefing. Follow all five moments before and after every patient contact.',
          },
          {
            badge: 'MOMENTS 1–2',
            heading: 'Before Touching a Patient or Clean Procedure',
            subtitle: 'Protecting the patient from external pathogens',
            bullets: [
              'Moment 1: Clean hands immediately before touching any patient or their immediate surroundings.',
              'Moment 2: Decontaminate directly before aseptic tasks (cannulation, wound dressing, IV prep).',
              'Never assume clean gloves replace hand hygiene before putting them on.',
            ],
            callout: 'Clean immediately before the task—not five minutes earlier at the nurses station.',
            notes: 'Moments one and two protect the patient before physical contact or any clean or aseptic procedure.',
          },
          {
            badge: 'MOMENTS 3–5',
            heading: 'After Exposure, Patient Contact & Surroundings',
            subtitle: 'Protecting yourself and the wider ward environment',
            bullets: [
              'Moment 3: Wash immediately after any body fluid exposure risk, even if gloves were worn.',
              'Moment 4: Clean hands on leaving the patient side after physical examination.',
              'Moment 5: Clean hands after touching bed rails, monitors, or notes—even without touching the patient.',
            ],
            callout: 'Remove gloves carefully, dispose in clinical waste, then perform full hand hygiene.',
            notes: 'Moments three, four, and five protect clinicians and prevent pathogens moving between bays.',
          },
          {
            badge: 'VERIFICATION',
            heading: '6-Step Friction Technique Checklist',
            subtitle: 'Cover commonly missed thumbs, fingertips, and wrists',
            bullets: [
              'Palm to palm, then right palm over left dorsum with interlaced fingers (and vice versa).',
              'Rotational rubbing of both thumbs clasped in the opposite palm.',
              'Rub fingertips circularly in the opposite palm until hands are completely dry.',
            ],
            callout: 'Total rub time: 20 to 30 seconds until alcohol gel has fully evaporated.',
            notes: 'Always rub thumbs, backs of fingers, and fingertips for at least twenty seconds until completely dry.',
          },
        ],
      } satisfies SlideDeckCartridgeSpec;

    case 'hotspot-diagram':
      return {
        kind: 'hotspot-diagram',
        title: 'Workshop Control Panel Safety Inspection',
        stage: 'HEALTH & SAFETY',
        subtitle: 'Select each numbered pin to inspect pre-shift machine safety checks',
        motif: 'machinery',
        pins: [
          {
            label: 'Emergency Stop Button',
            tag: 'CRITICAL',
            detail: 'Red mushroom latch immediately cuts 415V three-phase power to all motors. Twist clockwise to reset only after clearing faults.',
            x: 128,
            y: 146,
          },
          {
            label: 'Rotary Lock-Out Isolator',
            tag: 'LOTO',
            detail: 'Switch to OFF and apply your personal padlock and warning tag before opening any electrical cabinet or drive guard.',
            x: 344,
            y: 146,
          },
          {
            label: 'Line Pressure Gauge',
            tag: 'MONITOR',
            detail: 'Confirm pneumatic supply needle holds steady inside the green 4.5–6.0 bar safe operating zone before starting cycle.',
            x: 238,
            y: 240,
          },
          {
            label: 'Thermal Intake Louvre',
            tag: 'COOLING',
            detail: 'Keep at least 500 mm clear of cartons or swarf bags so cabinet fans prevent VFD inverter overheating.',
            x: 132,
            y: 334,
          },
          {
            label: 'Interlock Guard Sensor',
            tag: 'SAFETY',
            detail: 'Magnetic safety reed switch stops spindle rotation within 0.4 s whenever the polycarbonate access door opens.',
            x: 342,
            y: 334,
          },
        ],
      } satisfies HotspotDiagramCartridgeSpec;

    case 'scenario-quiz':
      return {
        kind: 'scenario-quiz',
        title: 'UK GDPR & Safeguarding Decision Drill',
        stage: 'ANNUAL COMPLIANCE',
        subtitle: 'Choose the safest statutory response for each real-world scenario',
        questions: [
          {
            situation: 'A visiting contractor asks you to email a spreadsheet containing pupil medical notes and home addresses to their personal Gmail account so they can print it tonight.',
            options: [
              {
                label: 'Refuse and route only minimised data via the school-approved secure channel',
                correct: true,
                feedback: 'Correct. Special-category pupil health data must never be sent to unverified personal email accounts (UK GDPR Art. 5 & 9).',
              },
              {
                label: 'Send it if they promise to delete the file in the morning',
                correct: false,
                feedback: 'Verbal promises do not satisfy UK GDPR security duties and create an immediate reportable data breach risk.',
              },
              {
                label: 'Remove the postcode column and email the rest to their personal address',
                correct: false,
                feedback: 'Full names paired with medical notes remain high-risk identifiable special-category data.',
              },
            ],
          },
          {
            situation: 'A Year 6 pupil tells you quietly after class that they are frightened to go home today, and asks you to promise not to tell anyone else.',
            options: [
              {
                label: 'Promise confidentiality so the pupil trusts you',
                correct: false,
                feedback: 'Under KCSIE statutory guidance, staff must never promise total confidentiality when a safeguarding concern is disclosed.',
              },
              {
                label: 'Listen calmly, explain you must share with the Designated Safeguarding Lead, and log immediately',
                correct: true,
                feedback: 'Correct. Stay calm, avoid leading questions, explain honestly who can help, and report immediately to the DSL.',
              },
              {
                label: 'Phone the parents straight away to ask what happened',
                correct: false,
                feedback: 'Never contact parents before consulting the DSL when a disclosure indicates a pupil feels unsafe at home.',
              },
            ],
          },
          {
            situation: 'You need to run interactive digital lessons in a rural school or secure classroom with zero cloud accounts and strict data sovereignty.',
            options: [
              {
                label: 'Run 100% client-side offline cartridges with zero cloud telemetry or student accounts',
                correct: true,
                feedback: 'Correct. Data Protection by Design (UK GDPR Art. 25) eliminates third-party processor risk and external data egress.',
              },
              {
                label: 'Ask pupils to register personal accounts on an overseas cloud SaaS platform',
                correct: false,
                feedback: 'Creates DPO procurement delays, international data transfers, and unnecessary children data collection.',
              },
              {
                label: 'Share one teacher admin login across all 30 student tablets',
                correct: false,
                feedback: 'Shared privileged credentials violate basic cybersecurity and audit standards.',
              },
            ],
          },
        ],
      } satisfies ScenarioQuizCartridgeSpec;

    case 'drag-bucket':
      return {
        kind: 'drag-bucket',
        title: 'Clinical & Workshop Waste Segregation',
        stage: 'SAFE DISPOSAL',
        subtitle: 'Drag each item into the correct UK disposal stream',
        instantCheck: true,
        zones: [
          { id: 'zone-1', label: 'Infectious (Orange)', accept: 'infectious', hint: 'Contaminated PPE & dressings', color: '#fb923c' },
          { id: 'zone-2', label: 'Sharps Box (Yellow)', accept: 'sharps', hint: 'Needles, blades & glass vials', color: '#facc15' },
          { id: 'zone-3', label: 'Domestic / Recycling', accept: 'domestic', hint: 'Clean packaging & paper towels', color: '#10b981' },
        ],
        items: [
          { label: 'Used sterile gauze', group: 'infectious', hint: 'Soft clinical waste' },
          { label: 'Soiled nitrile gloves', group: 'infectious', hint: 'Contaminated PPE' },
          { label: 'Single-use scalpel', group: 'sharps', hint: 'Rigid puncture-proof bin' },
          { label: 'Used syringe needle', group: 'sharps', hint: 'Never re-sheath' },
          { label: 'Clean cardboard outer box', group: 'domestic', hint: 'Uncontaminated dry paper' },
          { label: 'Clean hand-drying towel', group: 'domestic', hint: 'Non-infectious waste' },
        ],
      } satisfies DragMatchCartridgeSpec;

    case 'drag-order':
      return {
        kind: 'drag-order',
        title: 'Safe Lock-Out / Tag-Out (LOTO) Procedure',
        stage: 'ENGINEERING SAFETY',
        subtitle: 'Place the four mandatory isolation steps into the exact safe order',
        instantCheck: true,
        zones: [
          { id: 'step-1', label: 'Step 1', accept: 's1', color: '#38bdf8' },
          { id: 'step-2', label: 'Step 2', accept: 's2', color: '#10b981' },
          { id: 'step-3', label: 'Step 3', accept: 's3', color: '#a78bfa' },
          { id: 'step-4', label: 'Step 4', accept: 's4', color: '#fb923c' },
        ],
        items: [
          { label: 'Notify team & shut down machine', group: 's1', hint: 'Stop normal operating cycle first' },
          { label: 'Switch main isolator to OFF', group: 's2', hint: 'Disconnect energy source' },
          { label: 'Fit personal padlock & ID tag', group: 's3', hint: 'Prevent accidental re-energising' },
          { label: 'Test try-start to prove dead', group: 's4', hint: 'Verify zero stored energy before work' },
        ],
      } satisfies DragMatchCartridgeSpec;

    case 'crossword':
      return {
        kind: 'crossword',
        title: 'GCSE Forces & Motion Key Terms',
        stage: 'KS4 PHYSICS',
        words: [
          { word: 'VELOCITY', clue: 'Speed in a given direction (a vector quantity)' },
          { word: 'NEWTON', clue: 'SI unit of force (symbol N)' },
          { word: 'INERTIA', clue: 'Tendency of an object to remain at rest or uniform motion' },
          { word: 'FRICTION', clue: 'Contact force opposing relative motion between surfaces' },
          { word: 'MOMENTUM', clue: 'Mass multiplied by velocity (kg m/s)' },
          { word: 'GRAVITY', clue: 'Non-contact attractive force acting between masses' },
        ],
      } satisfies CrosswordCartridgeSpec;

    case 'storybook':
      return {
        kind: 'storybook',
        title: 'The Boat on the Coast',
        stage: 'PHASE 3 PHONICS',
        focusSound: 'oa',
        pages: [
          { heading: 'Page 1', emoji: '⛵', text: 'Sam has a red boat by the oak tree.' },
          { heading: 'Page 2', emoji: '🧥', text: 'He puts on his warm coat and walks down the road.' },
          { heading: 'Page 3', emoji: '🐐', text: 'A small brown goat trots past a load of hay.' },
          { heading: 'Page 4', emoji: '🌊', text: 'The red boat can float on the foaming coast.' },
          { heading: 'Page 5', emoji: '🍞', text: 'Back home, Sam eats hot toast by the glow of the lamp.' },
        ],
      } satisfies StorybookCartridgeSpec;
  }
}

/**
 * Deterministic 100% offline Plain-Notes-to-Cartridge Parser.
 * Converts pasted bullet notes, SOP paragraphs, or `Term: Definition` lines
 * into valid structured data for whichever template is currently selected.
 */
export function parsePlainNotesIntoSpec(
  rawNotes: string,
  kind: SkillCartridgeKind,
  fallbackTitle: string,
  fallbackStage: string
): AnySkillCartridgeSpec {
  const cleaned = (rawNotes || '').replace(/\r\n/g, '\n').trim();
  const lines = cleaned
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return createDefaultPreset(kind);
  }

  // Extract optional first heading line as title if it looks like a title
  let derivedTitle = fallbackTitle || 'Custom Cartridge';
  const firstHeadingMatch = lines[0].match(/^#+\s*(.+)$/);
  if (firstHeadingMatch) {
    derivedTitle = firstHeadingMatch[1].trim().slice(0, 72);
    lines.shift();
  }

  const contentLines = lines.map((l) => l.replace(/^[-*•\d.)]+\s*/, '').trim()).filter(Boolean);
  const stage = (fallbackStage || 'CUSTOM MODULE').trim().toUpperCase().slice(0, 32);

  if (kind === 'crossword') {
    const words = contentLines
      .map((line) => {
        const sepIdx = line.search(/[:—–-]\s+/);
        if (sepIdx > 1) {
          const rawWord = line.slice(0, sepIdx).replace(/[^a-zA-Z]/g, '').toUpperCase();
          const clue = line.slice(sepIdx + 1).replace(/^[:—–-\s]+/, '').trim();
          if (rawWord.length >= 3 && clue) return { word: rawWord.slice(0, 12), clue };
        }
        const firstToken = line.split(/\s+/)[0].replace(/[^a-zA-Z]/g, '').toUpperCase();
        if (firstToken.length >= 3) {
          return { word: firstToken.slice(0, 12), clue: line };
        }
        return null;
      })
      .filter((w): w is { word: string; clue: string } => Boolean(w))
      .slice(0, 8);

    return {
      kind: 'crossword',
      title: derivedTitle,
      stage,
      words: words.length >= 2 ? words : (createDefaultPreset('crossword') as CrosswordCartridgeSpec).words,
    };
  }

  if (kind === 'hotspot-diagram') {
    const svgMatch = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
    const customSvg = svgMatch ? svgMatch[0] : undefined;
    const noteLines = customSvg
      ? cleaned.replace(customSvg, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      : contentLines;
    const defaultCoords = [
      { x: 130, y: 146 },
      { x: 342, y: 146 },
      { x: 238, y: 240 },
      { x: 132, y: 334 },
      { x: 342, y: 334 },
      { x: 238, y: 112 },
    ];
    const effectiveLines = noteLines.length > 0 ? noteLines : ['Point 1: Key diagram feature', 'Point 2: Secondary feature'];
    const pins = effectiveLines.slice(0, 6).map((line, i) => {
      const sepIdx = line.search(/[:—–-]\s+/);
      const label = sepIdx > 1 ? line.slice(0, sepIdx).trim() : `Inspection Point ${i + 1}`;
      const detail = sepIdx > 1 ? line.slice(sepIdx + 1).replace(/^[:—–-\s]+/, '').trim() : line;
      return {
        label: label.slice(0, 32),
        detail: detail || label,
        tag: `POINT ${i + 1}`,
        x: defaultCoords[i % defaultCoords.length].x,
        y: defaultCoords[i % defaultCoords.length].y,
      };
    });
    return {
      kind: 'hotspot-diagram',
      title: derivedTitle,
      stage,
      subtitle: 'Select any numbered pin to inspect each detail',
      motif: 'architecture',
      customSvg,
      pins,
    };
  }

  if (kind === 'scenario-quiz') {
    const questions = contentLines.slice(0, 5).map((line) => {
      const sepIdx = line.search(/[:?]\s+/);
      const situation = sepIdx > 6 ? line.slice(0, sepIdx + 1).trim() : `How should you handle: ${line}?`;
      const answer = sepIdx > 6 ? line.slice(sepIdx + 1).trim() : line;
      return {
        situation,
        options: [
          {
            label: answer.slice(0, 72) || 'Follow the documented standard procedure',
            correct: true,
            feedback: `Correct. ${answer}`,
          },
          {
            label: 'Skip this verification step to save time',
            correct: false,
            feedback: 'Skipping required checks introduces avoidable safety or compliance risk.',
          },
          {
            label: 'Guess informally without checking the guidance',
            correct: false,
            feedback: 'Always verify against the approved procedure before acting.',
          },
        ],
      };
    });
    return {
      kind: 'scenario-quiz',
      title: derivedTitle,
      stage,
      subtitle: 'Evaluate each scenario and select the best response',
      questions,
    };
  }

  if (kind === 'drag-order') {
    const svgMatch = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
    const customSvg = svgMatch ? svgMatch[0] : undefined;
    const noteLines = customSvg
      ? cleaned.replace(customSvg, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      : contentLines;
    const steps = (noteLines.length >= 2 ? noteLines : ['Step 1', 'Step 2', 'Step 3']).slice(0, 6);
    const palette = ['#38bdf8', '#10b981', '#a78bfa', '#fb923c', '#f472b6', '#facc15'];
    return {
      kind: 'drag-order',
      title: derivedTitle,
      stage,
      subtitle: 'Drag each step into the correct order',
      instantCheck: true,
      customSvg,
      zones: steps.map((_, i) => ({
        id: `step-${i + 1}`,
        label: `Step ${i + 1}`,
        accept: `s${i + 1}`,
        color: palette[i % palette.length],
      })),
      items: steps.map((txt, i) => ({
        label: txt.slice(0, 42),
        group: `s${i + 1}`,
        hint: `Position ${i + 1} in the workflow`,
      })),
    };
  }

  if (kind === 'drag-bucket') {
    const svgMatch = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
    const customSvg = svgMatch ? svgMatch[0] : undefined;
    const noteLines = customSvg
      ? cleaned.replace(customSvg, '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      : contentLines;
    const effectiveLines = noteLines.length >= 2 ? noteLines : ['Group A: Label 1', 'Group B: Label 2'];
    const groupMap = new Map<string, string[]>();
    effectiveLines.forEach((line, idx) => {
      const sepIdx = line.search(/[:—–-]\s+/);
      if (sepIdx > 1) {
        const g = line.slice(0, sepIdx).trim();
        const item = line.slice(sepIdx + 1).replace(/^[:—–-\s]+/, '').trim();
        if (g && item) {
          const arr = groupMap.get(g) || [];
          arr.push(item);
          groupMap.set(g, arr);
          return;
        }
      }
      const g = idx % 2 === 0 ? 'Group A' : 'Group B';
      const arr = groupMap.get(g) || [];
      arr.push(line);
      groupMap.set(g, arr);
    });
    const palette = ['#38bdf8', '#10b981', '#fb923c', '#a78bfa', '#f472b6', '#facc15'];
    const entries = Array.from(groupMap.entries()).slice(0, customSvg ? 6 : 4);
    const zones = entries.map(([label], i) => ({
      id: `zone-${i + 1}`,
      label: label.slice(0, 26),
      accept: `g${i + 1}`,
      color: palette[i % palette.length],
    }));
    const items = entries.flatMap(([, list], i) =>
      list.slice(0, 4).map((txt) => ({
        label: txt.slice(0, 38),
        group: `g${i + 1}`,
      }))
    );
    return {
      kind: 'drag-bucket',
      title: derivedTitle,
      stage,
      subtitle: customSvg ? 'Drag each label onto the matching part of the diagram' : 'Sort each card into its matching category',
      instantCheck: true,
      customSvg,
      zones,
      items: items.slice(0, 8),
    };
  }

  if (kind === 'storybook') {
    const emojis = ['📖', '🌟', '🌿', '⛵', '🏡', '☀️'];
    const pages = contentLines.slice(0, 6).map((txt, i) => ({
      heading: `Page ${i + 1}`,
      emoji: emojis[i % emojis.length],
      text: txt,
    }));
    return {
      kind: 'storybook',
      title: derivedTitle,
      stage,
      focusSound: '',
      pages,
    };
  }

  if (kind === 'interactive-map') {
    // Allow pasting raw SVG markup directly OR pipe/CSV region rows
    if (cleaned.includes('<svg') || cleaned.includes('<path') || cleaned.includes('<polygon')) {
      return {
        kind: 'interactive-map',
        title: derivedTitle,
        stage,
        subtitle: 'Compiled directly from your pasted Bring-Your-Own SVG.',
        customSvg: cleaned,
        regions: [],
      };
    }
    const parsedRegions = parseInteractiveMapCsv(cleaned);
    if (parsedRegions.length >= 2) {
      return {
        kind: 'interactive-map',
        title: derivedTitle,
        stage,
        subtitle: `Explore ${parsedRegions.length} interactive regions, switch layers, or start Quiz Mode.`,
        regions: parsedRegions,
        quizCount: Math.min(10, parsedRegions.length),
      };
    }
    return createDefaultPreset('interactive-map');
  }

  if (kind === 'basic-lab') {
    // If the user pasted numbered BASIC lines directly, preserve them verbatim
    const rawLines = cleaned.split('\n').map((l) => l.trim()).filter(Boolean);
    const looksLikeBasic = rawLines.filter((l) => /^\d+\s+[A-Za-z*]/.test(l)).length >= 2;
    if (looksLikeBasic) {
      const isBbc = /\b(?:MODE|GCOL|VDU|PROC|DEF\s+PROC|SOUND|ENVELOPE|COLOUR|PLOT|REPEAT|UNTIL)\b/i.test(cleaned);
      return {
        kind: 'basic-lab',
        title: derivedTitle,
        stage,
        dialect: isBbc ? 'bbc-basic' : 'classic-basic',
        author: 'Lumina Studio',
        basicSource: rawLines.join('\n'),
      };
    }
    // Otherwise wrap plain notes into a clean runnable BBC BASIC Mode 7 lesson printer
    const escBas = (s: string) => s.replace(/"/g, "'").slice(0, 36);
    const outLines = [
      '10 MODE 7',
      `20 PRINT CHR$(134); "${escBas(derivedTitle.toUpperCase())}"`,
      '30 PRINT STRING$(36, "-")',
      ...contentLines.slice(0, 12).map((line, i) => `${40 + i * 10} PRINT "${escBas(line)}"`),
      `${40 + Math.min(12, contentLines.length) * 10} SOUND 1, -15, 53, 8`,
      `${50 + Math.min(12, contentLines.length) * 10} END`,
    ];
    return {
      kind: 'basic-lab',
      title: derivedTitle,
      stage,
      dialect: 'bbc-basic',
      author: 'Lumina Studio',
      basicSource: outLines.join('\n'),
    };
  }

  // Default: slide-deck (chunk notes cleanly into 2–6 slides)
  const slides: SlideDeckCartridgeSpec['slides'] = [];
  const paragraphs = cleaned.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length >= 2) {
    paragraphs.slice(0, 6).forEach((para, idx) => {
      const pLines = para.split('\n').map((l) => l.replace(/^#+\s*|^[-*•]\s*/, '').trim()).filter(Boolean);
      const heading = pLines[0] || `Section ${idx + 1}`;
      const bullets = pLines.length > 1 ? pLines.slice(1, 5) : [heading];
      slides.push({
        badge: `SLIDE ${idx + 1}`,
        heading: heading.slice(0, 64),
        bullets,
        notes: `${heading}. ${bullets.join(' ')}`,
      });
    });
  } else {
    const perSlide = Math.max(2, Math.ceil(contentLines.length / 4));
    for (let i = 0; i < contentLines.length && slides.length < 6; i += perSlide) {
      const chunk = contentLines.slice(i, i + perSlide);
      slides.push({
        badge: `SLIDE ${slides.length + 1}`,
        heading: chunk[0].slice(0, 56),
        bullets: chunk,
        notes: chunk.join(' '),
      });
    }
  }

  return {
    kind: 'slide-deck',
    title: derivedTitle,
    stage,
    slides: slides.length > 0 ? slides : (createDefaultPreset('slide-deck') as SlideDeckCartridgeSpec).slides,
  };
}
