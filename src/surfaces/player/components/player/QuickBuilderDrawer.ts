// src/components/player/QuickBuilderDrawer.ts
/**
 * Zero-Code Cartridge Quick-Builder Drawer
 *
 * Strictly lazy-loaded on demand (0 KB added to initial SPA boot shell).
 * Lets teachers paste plain-text vocabulary, quiz lines, or matching pairs and
 * immediately compile, play, or export ultra-light zero-JS `.astb` / `.ast` / `.svg`
 * cartridges powered by the algebraic any-size Crossword, Quiz, and Drag-Match compilers.
 */

import {
  compileCrosswordCartridge,
  compileDragMatchCartridge,
  compileScenarioQuizCartridge,
  layoutCrosswordGrid,
  parseQuickCrosswordLines,
  parseQuickMatchLines,
  parseQuickQuizLines,
  type CompiledSkillCartridge,
} from '../../services/skillCartridgeCompilers';
import { scanExternalCartridgeSafety } from '../../services/cartridgeSafeguard';
import { compileAstTextToBytecode } from '../../../../utils/astBytecode';
import { downloadAstbBinary } from '../../services/localCartridgeBuilder';
import { navigate } from '../../../../router';

export type QuickBuilderMode = 'crossword' | 'quiz' | 'match';

export interface QuickBuilderDrawerProps {
  onLaunchBuiltCartridge: (compiled: CompiledSkillCartridge) => void;
  onClose: () => void;
}

const SAMPLE_CROSSWORD_MINI = [
  'ATOM: Smallest unit of an element',
  'CELL: Basic building block of life',
  'MASS: Amount of matter in an object',
  'WAVE: Transfers energy without transferring matter',
  'ACID: Substance with a pH below 7',
].join('\n');

const SAMPLE_CROSSWORD_STANDARD = [
  'GRAVITY: Force pulling masses together',
  'ENERGY: Capacity to do work (in Joules)',
  'OSMOSIS: Diffusion of water across a membrane',
  'NEUTRON: Neutral particle in an atomic nucleus',
  'VOLTAGE: Electrical potential difference',
  'ENZYME: Biological catalyst that speeds reactions',
  'MAGNET: Object producing a magnetic field',
  'CARBON: Element forming the backbone of organic life',
  'FRICTION: Force opposing motion between surfaces',
  'PLASMA: Liquid part of blood carrying cells',
].join('\n');

const SAMPLE_CROSSWORD_GIANT = [
  'PHOTOSYNTHESIS: Process plants use to turn sunlight into glucose',
  'ELECTROMAGNET: Temporary magnet powered by an electric current',
  'MITOCHONDRIA: Organelles where aerobic respiration releases energy',
  'CHLOROPHYLL: Green pigment that absorbs light in leaves',
  'CHROMOSOME: Coiled DNA strand carrying genetic instructions',
  'EVAPORATION: Change of state from liquid to gas at the surface',
  'CONDUCTION: Heat transfer through vibrating solid particles',
  'REFRACTION: Bending of light when entering a denser medium',
  'CATALYST: Substance that speeds a reaction without being used up',
  'ELECTRON: Negatively charged particle orbiting a nucleus',
  'ISOTOPE: Atoms of the same element with different neutron counts',
  'VELOCITY: Speed in a given direction',
  'MOMENTUM: Product of mass and velocity',
  'DIFFUSION: Net movement of particles from high to low concentration',
  'NEURONE: Specialised nerve cell transmitting electrical impulses',
  'ANTIBODY: Protein made by white blood cells to target pathogens',
  'POLYMER: Long chain molecule made of repeating monomers',
  'ALLOY: Mixture of a metal with other elements for strength',
].join('\n');

const SAMPLE_CROSSWORD_TERM40 = [
  SAMPLE_CROSSWORD_GIANT,
  'CONDENSATION: Change of state from gas to liquid on cooling',
  'PRECIPITATION: Water falling from clouds as rain, hail, or snow',
  'TRANSPIRATION: Evaporation of water vapour through leaf stomata',
  'RESPIRATION: Exothermic process releasing energy from glucose',
  'FERMENTATION: Anaerobic respiration in yeast producing ethanol',
  'DISTILLATION: Separating liquids using different boiling points',
  'FILTRATION: Separating an insoluble solid from a liquid',
  'NEUTRALISATION: Reaction between an acid and an alkali forming salt and water',
  'OXIDATION: Chemical reaction involving the gain of oxygen or loss of electrons',
  'REDUCTION: Chemical reaction involving the loss of oxygen or gain of electrons',
  'CONVECTION: Heat transfer in fluids by rising warm currents',
  'RADIATION: Energy transfer by infrared electromagnetic waves',
  'AMPLITUDE: Maximum displacement of a wave from its rest position',
  'FREQUENCY: Number of complete waves passing a point per second',
  'WAVELENGTH: Distance between two matching points on adjacent waves',
  'RESISTANCE: Opposition to electrical current measured in ohms',
  'TRANSFORMER: Device that steps alternating voltage up or down',
  'GENERATOR: Machine converting kinetic energy into electrical energy',
  'ECOSYSTEM: Community of organisms interacting with their environment',
  'BIODIVERSITY: Variety of different living species in a habitat',
  'HOMEOSTASIS: Maintaining a stable internal body environment',
  'MUTATION: Random change in the base sequence of DNA',
].join('\n');

const SAMPLE_QUIZ_SCIENCE = [
  'Which organelle releases energy during aerobic respiration? | Mitochondria | Ribosome | Vacuole',
  'What is the SI unit of electrical resistance? | Ohm | Watt | Newton',
  'A solution has a pH of 2. How is it classified? | Strong acid | Neutral | Strong alkali',
  'Which process moves water across a partially permeable membrane? | Osmosis | Active transport | Transpiration',
].join('\n');

const SAMPLE_QUIZ_SAFETY = [
  'A stranger online asks for your school name and photo. What should you do? | Tell a trusted adult and block them | Share only your school name | Send a blurred photo',
  'You receive a cartridge file from an unknown forum. What is the safest step? | Preview it offline first or use signed school packs | Project it directly to the class | Disable browser security warnings',
  'Someone posts a mean comment in a class chat. What is the best action? | Screenshot it and report it to a teacher | Reply with an insult | Ignore and share their password',
  'Which password is strongest for a teacher portal account? | Three random words with numbers and symbols | Your school postcode | Password123',
].join('\n');

const SAMPLE_MATCH_MATTER = [
  'Solid: Ice cube, Iron nail, Granite rock',
  'Liquid: Tap water, Cooking oil, Mercury',
  'Gas: Oxygen, Steam, Carbon dioxide',
].join('\n');

const SAMPLE_MATCH_FOOD = [
  'Carbohydrates: Bread, Pasta, Potatoes',
  'Proteins: Lentils, Eggs, Chicken',
  'Vitamins & Fibre: Broccoli, Apples, Carrots',
].join('\n');

function downloadTextBlob(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderQuickBuilderDrawer(props: QuickBuilderDrawerProps): HTMLElement {
  let mode: QuickBuilderMode = 'crossword';
  let titleValue = 'Science Key Terms Crossword';
  let stageValue = 'KS3 / GCSE';
  let rawText = SAMPLE_CROSSWORD_STANDARD;
  let feedbackMsg: { text: string; kind: 'ok' | 'err' } | null = null;

  const root = document.createElement('div');
  root.className = 'quick-builder-drawer';
  root.style.cssText = 'color:#f8fafc; font-family:inherit;';

  const modeBar = document.createElement('div');
  modeBar.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px;';

  const modeButtonsWrap = document.createElement('div');
  modeButtonsWrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:6px;';

  const studioLinkBtn = document.createElement('button');
  studioLinkBtn.type = 'button';
  studioLinkBtn.textContent = '✨ Open Full 7-Template Studio →';
  studioLinkBtn.style.cssText =
    'padding:5px 10px; border-radius:7px; font-size:0.74rem; font-weight:700; cursor:pointer; background:#1e1b4b; color:#c7d2fe; border:1px solid #4f46e5;';
  studioLinkBtn.addEventListener('click', () => {
    props.onClose();
    navigate('/studio');
  });

  modeBar.append(modeButtonsWrap, studioLinkBtn);

  // Meta inputs row
  const metaRow = document.createElement('div');
  metaRow.style.cssText = 'display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 1fr); gap:8px; margin-bottom:8px;';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.maxLength = 72;
  titleInput.placeholder = 'Lesson or puzzle title';
  titleInput.style.cssText =
    'width:100%; box-sizing:border-box; padding:7px 10px; border-radius:7px; background:#0f172a; color:#f8fafc; border:1px solid #334155; font-size:0.82rem; font-weight:700;';

  const stageInput = document.createElement('input');
  stageInput.type = 'text';
  stageInput.maxLength = 32;
  stageInput.placeholder = 'Key Stage (e.g. KS3 SCIENCE)';
  stageInput.style.cssText =
    'width:100%; box-sizing:border-box; padding:7px 10px; border-radius:7px; background:#0f172a; color:#e2e8f0; border:1px solid #334155; font-size:0.8rem; font-weight:600;';

  metaRow.append(titleInput, stageInput);

  // Format hint + sample presets row
  const presetRow = document.createElement('div');
  presetRow.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px;';

  const formatHint = document.createElement('div');
  formatHint.style.cssText = 'font-size:0.74rem; color:#94a3b8;';

  const sampleBtnsWrap = document.createElement('div');
  sampleBtnsWrap.style.cssText = 'display:flex; flex-wrap:wrap; gap:5px;';

  presetRow.append(formatHint, sampleBtnsWrap);

  // Plain-text editor
  const textarea = document.createElement('textarea');
  textarea.rows = 7;
  textarea.spellcheck = true;
  textarea.style.cssText =
    'width:100%; box-sizing:border-box; padding:9px 11px; border-radius:8px; background:#020617; color:#f8fafc; border:1px solid #334155; font-family:ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size:0.78rem; line-height:1.45; resize:vertical;';

  // Live algebraic stats & action bar
  const footerRow = document.createElement('div');
  footerRow.style.cssText =
    'margin-top:10px; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;';

  const statsBadge = document.createElement('div');
  statsBadge.style.cssText =
    'font-size:0.75rem; font-weight:700; color:#7dd3fc; background:rgba(2,132,199,0.14); border:1px solid rgba(56,189,248,0.35); border-radius:7px; padding:5px 10px;';

  const actionsWrap = document.createElement('div');
  actionsWrap.style.cssText = 'display:flex; flex-wrap:wrap; align-items:center; gap:6px;';

  const buildPlayBtn = document.createElement('button');
  buildPlayBtn.type = 'button';
  buildPlayBtn.textContent = '▶ Build & Play Now';
  buildPlayBtn.style.cssText =
    'padding:7px 14px; border-radius:8px; font-size:0.8rem; font-weight:800; cursor:pointer; background:#059669; color:#ffffff; border:1px solid #34d399;';

  const dlAstbBtn = document.createElement('button');
  dlAstbBtn.type = 'button';
  dlAstbBtn.textContent = '⬇ .astb';
  dlAstbBtn.title = 'Download compiled binary bytecode (.astb)';
  dlAstbBtn.style.cssText =
    'padding:7px 11px; border-radius:8px; font-size:0.76rem; font-weight:800; cursor:pointer; background:#0284c7; color:#ffffff; border:1px solid #38bdf8;';

  const dlAstBtn = document.createElement('button');
  dlAstBtn.type = 'button';
  dlAstBtn.textContent = '⬇ .ast';
  dlAstBtn.title = 'Download readable declarative .ast source';
  dlAstBtn.style.cssText =
    'padding:7px 10px; border-radius:8px; font-size:0.74rem; font-weight:700; cursor:pointer; background:#1e293b; color:#cbd5e1; border:1px solid #334155;';

  const dlSvgBtn = document.createElement('button');
  dlSvgBtn.type = 'button';
  dlSvgBtn.textContent = '⬇ .svg';
  dlSvgBtn.title = 'Download pure W3C SVG vector stage';
  dlSvgBtn.style.cssText =
    'padding:7px 10px; border-radius:8px; font-size:0.74rem; font-weight:700; cursor:pointer; background:#1e293b; color:#cbd5e1; border:1px solid #334155;';

  actionsWrap.append(buildPlayBtn, dlAstbBtn, dlAstBtn, dlSvgBtn);
  footerRow.append(statsBadge, actionsWrap);

  const feedbackEl = document.createElement('div');
  feedbackEl.style.cssText = 'display:none; margin-top:8px; padding:7px 10px; border-radius:7px; font-size:0.76rem; font-weight:700;';

  root.append(modeBar, metaRow, presetRow, textarea, footerRow, feedbackEl);

  function setFeedback(text: string | null, kind: 'ok' | 'err' = 'ok') {
    feedbackMsg = text ? { text, kind } : null;
    if (!feedbackMsg) {
      feedbackEl.style.display = 'none';
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.style.display = 'block';
    feedbackEl.textContent = feedbackMsg.text;
    if (feedbackMsg.kind === 'err') {
      feedbackEl.style.background = 'rgba(127,29,29,0.35)';
      feedbackEl.style.border = '1px solid #f87171';
      feedbackEl.style.color = '#fecaca';
    } else {
      feedbackEl.style.background = 'rgba(6,78,59,0.35)';
      feedbackEl.style.border = '1px solid #34d399';
      feedbackEl.style.color = '#a7f3d0';
    }
  }

  function compileCurrent(): { compiled: CompiledSkillCartridge | null; summary: string; valid: boolean } {
    const title = titleValue.trim() || 'Custom Lumina Activity';
    const stage = stageValue.trim() || 'KS3 CURRICULUM';

    if (mode === 'crossword') {
      const words = parseQuickCrosswordLines(rawText);
      if (words.length < 2) {
        return {
          compiled: null,
          summary: `Enter at least 2 valid "WORD: Clue" lines (currently ${words.length})`,
          valid: false,
        };
      }
      const layout = layoutCrosswordGrid(words);
      const fitCellW = Math.floor((324 - (layout.cols - 1) * 2) / Math.max(1, layout.cols));
      const fitCellH = Math.floor((274 - (layout.rows - 1) * 2) / Math.max(1, layout.rows));
      const naturalFit = Math.min(34, fitCellW, fitCellH);
      const needsCamera = naturalFit < 22;
      const cellSize = needsCamera ? 26 : Math.max(22, naturalFit);
      const compiled = compileCrosswordCartridge({ kind: 'crossword', title, stage, words });
      const kb = ((compiled.astText.length + compiled.svgText.length) / 1024).toFixed(1);
      const viewMode = needsCamera
        ? `Auto-Focus Camera (${cellSize}px cells)`
        : `Full View (${cellSize}px cells)`;
      const cluePages = layout.clues.length > 10 ? ` • ${Math.ceil(layout.clues.length / 10)} clue pages` : '';
      return {
        compiled,
        summary: `${layout.clues.length} words • ${layout.cols}×${layout.rows} world • ${viewMode}${cluePages} • ~${kb} KB`,
        valid: true,
      };
    }

    if (mode === 'quiz') {
      const questions = parseQuickQuizLines(rawText);
      if (questions.length < 1) {
        return {
          compiled: null,
          summary: 'Enter at least 1 "Question | Correct Answer | Wrong 1 | Wrong 2" line',
          valid: false,
        };
      }
      const compiled = compileScenarioQuizCartridge({
        kind: 'scenario-quiz',
        title,
        stage,
        questions,
      });
      const kb = ((compiled.astText.length + compiled.svgText.length) / 1024).toFixed(1);
      return {
        compiled,
        summary: `${questions.length} scenario${questions.length === 1 ? '' : 's'} • A/B/C auto-shuffled • ~${kb} KB`,
        valid: true,
      };
    }

    const { zones, items } = parseQuickMatchLines(rawText);
    if (zones.length < 2 || items.length < 2) {
      return {
        compiled: null,
        summary: 'Enter at least 2 categories ("Category: Item 1, Item 2" or "Item -> Category")',
        valid: false,
      };
    }
    const compiled = compileDragMatchCartridge({
      kind: 'drag-bucket',
      title,
      stage,
      zones,
      items,
      instantCheck: true,
    });
    const kb = ((compiled.astText.length + compiled.svgText.length) / 1024).toFixed(1);
    return {
      compiled,
      summary: `${zones.length} buckets • ${items.length} draggable cards • ~${kb} KB`,
      valid: true,
    };
  }

  function refreshStats() {
    const res = compileCurrent();
    statsBadge.textContent = res.valid ? `🧮 ${res.summary}` : `⚠️ ${res.summary}`;
    statsBadge.style.color = res.valid ? '#7dd3fc' : '#fde68a';
    statsBadge.style.borderColor = res.valid ? 'rgba(56,189,248,0.35)' : 'rgba(251,191,36,0.45)';
    statsBadge.style.background = res.valid ? 'rgba(2,132,199,0.14)' : 'rgba(245,158,11,0.14)';
    buildPlayBtn.disabled = !res.valid;
    dlAstbBtn.disabled = !res.valid;
    dlAstBtn.disabled = !res.valid;
    dlSvgBtn.disabled = !res.valid;
    buildPlayBtn.style.opacity = res.valid ? '1' : '0.5';
    dlAstbBtn.style.opacity = res.valid ? '1' : '0.5';
    dlAstBtn.style.opacity = res.valid ? '1' : '0.5';
    dlSvgBtn.style.opacity = res.valid ? '1' : '0.5';
  }

  function renderModeControls() {
    modeButtonsWrap.replaceChildren();
    const modes: Array<{ id: QuickBuilderMode; label: string }> = [
      { id: 'crossword', label: '🧩 Crossword (Any Size)' },
      { id: 'quiz', label: '🎯 Live Quiz' },
      { id: 'match', label: '🧲 Drag & Match' },
    ];
    modes.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = m.label;
      btn.setAttribute('aria-pressed', String(mode === m.id));
      btn.style.cssText =
        mode === m.id
          ? 'padding:5px 11px; border-radius:7px; font-size:0.76rem; font-weight:800; cursor:pointer; background:#059669; color:#ffffff; border:1px solid #34d399;'
          : 'padding:5px 11px; border-radius:7px; font-size:0.76rem; font-weight:700; cursor:pointer; background:#1e293b; color:#cbd5e1; border:1px solid #334155;';
      btn.addEventListener('click', () => {
        if (mode === m.id) return;
        mode = m.id;
        setFeedback(null);
        if (mode === 'crossword') {
          titleValue = 'Science Key Terms Crossword';
          stageValue = 'KS3 / GCSE';
          rawText = SAMPLE_CROSSWORD_STANDARD;
        } else if (mode === 'quiz') {
          titleValue = 'Science Quick Check Quiz';
          stageValue = 'KS3 SCIENCE';
          rawText = SAMPLE_QUIZ_SCIENCE;
        } else {
          titleValue = 'States of Matter Sort';
          stageValue = 'KS2 / KS3 SCIENCE';
          rawText = SAMPLE_MATCH_MATTER;
        }
        syncInputs();
      });
      modeButtonsWrap.appendChild(btn);
    });

    sampleBtnsWrap.replaceChildren();
    const samples: Array<{ label: string; title: string; stage: string; text: string }> =
      mode === 'crossword'
        ? [
            { label: 'Mini (5)', title: 'Starter Science Mini Crossword', stage: 'KS2 SCIENCE', text: SAMPLE_CROSSWORD_MINI },
            { label: 'Standard (10)', title: 'Science Key Terms Crossword', stage: 'KS3 SCIENCE', text: SAMPLE_CROSSWORD_STANDARD },
            { label: 'GCSE (18)', title: 'GCSE Combined Science Crossword', stage: 'KS4 GCSE', text: SAMPLE_CROSSWORD_GIANT },
            { label: 'Term Revision (40)', title: 'Full-Term GCSE Science Mega Crossword', stage: 'KS4 GCSE', text: SAMPLE_CROSSWORD_TERM40 },
          ]
        : mode === 'quiz'
          ? [
              { label: 'Science (4 Qs)', title: 'Science Quick Check Quiz', stage: 'KS3 SCIENCE', text: SAMPLE_QUIZ_SCIENCE },
              { label: 'E-Safety (4 Qs)', title: 'Digital Safeguarding Check', stage: 'PSHE / KCSIE', text: SAMPLE_QUIZ_SAFETY },
            ]
          : [
              { label: 'States of Matter', title: 'States of Matter Sort', stage: 'KS2 / KS3 SCIENCE', text: SAMPLE_MATCH_MATTER },
              { label: 'Food Groups', title: 'Balanced Diet Sort', stage: 'KS2 BIOLOGY', text: SAMPLE_MATCH_FOOD },
            ];

    formatHint.textContent =
      mode === 'crossword'
        ? 'Format: one "WORD: Clue" per line — unlimited scale! Large grids auto-focus at human reading size with paged clues.'
        : mode === 'quiz'
          ? 'Format: "Question | Correct Answer | Wrong 1 | Wrong 2" (one per line, up to 12 questions)'
          : 'Format: "Category: Item 1, Item 2, Item 3" or "Item -> Category" (up to 4 categories, 12 cards)';

    samples.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = s.label;
      btn.style.cssText =
        'padding:3px 8px; border-radius:6px; font-size:0.71rem; font-weight:700; cursor:pointer; background:#1e293b; color:#e2e8f0; border:1px solid #475569;';
      btn.addEventListener('click', () => {
        titleValue = s.title;
        stageValue = s.stage;
        rawText = s.text;
        setFeedback(null);
        syncInputs();
      });
      sampleBtnsWrap.appendChild(btn);
    });
  }

  function syncInputs() {
    titleInput.value = titleValue;
    stageInput.value = stageValue;
    textarea.value = rawText;
    renderModeControls();
    refreshStats();
  }

  titleInput.addEventListener('input', () => {
    titleValue = titleInput.value;
    refreshStats();
  });
  stageInput.addEventListener('input', () => {
    stageValue = stageInput.value;
    refreshStats();
  });
  textarea.addEventListener('input', () => {
    rawText = textarea.value;
    refreshStats();
  });

  function guardCompiled(): CompiledSkillCartridge | null {
    const { compiled } = compileCurrent();
    if (!compiled) {
      setFeedback('Please add enough valid lines before building.', 'err');
      return null;
    }
    const check = scanExternalCartridgeSafety({
      title: compiled.title,
      astSource: compiled.astText,
      svgMarkup: compiled.svgText,
    });
    if (!check.allowed) {
      setFeedback(check.reason || 'Blocked by safeguarding policy.', 'err');
      return null;
    }
    return compiled;
  }

  buildPlayBtn.addEventListener('click', () => {
    const compiled = guardCompiled();
    if (!compiled) return;
    setFeedback(`Built "${compiled.title}" (${compiled.stats}) — launching on stage!`, 'ok');
    props.onLaunchBuiltCartridge(compiled);
  });

  dlAstbBtn.addEventListener('click', () => {
    const compiled = guardCompiled();
    if (!compiled) return;
    try {
      const bytecode = compileAstTextToBytecode(compiled.astText);
      downloadAstbBinary(compiled.id, bytecode);
      setFeedback(`Downloaded ${compiled.id}.astb (${(bytecode.byteLength / 1024).toFixed(1)} KB binary bytecode).`, 'ok');
    } catch (err: any) {
      setFeedback(`Could not compile .astb: ${err?.message || 'unknown error'}`, 'err');
    }
  });

  dlAstBtn.addEventListener('click', () => {
    const compiled = guardCompiled();
    if (!compiled) return;
    downloadTextBlob(`${compiled.id}.ast`, compiled.astText, 'text/plain;charset=utf-8');
    setFeedback(`Downloaded ${compiled.id}.ast.`, 'ok');
  });

  dlSvgBtn.addEventListener('click', () => {
    const compiled = guardCompiled();
    if (!compiled) return;
    downloadTextBlob(`${compiled.id}.svg`, compiled.svgText, 'image/svg+xml;charset=utf-8');
    setFeedback(`Downloaded ${compiled.id}.svg.`, 'ok');
  });

  syncInputs();
  return root;
}
