import { getBaseUrl } from '../../../utils/url';
// src/pages/practice-lab.ts
// St Joseph's Curriculum Portal - Player-First Interactive Practice Arena
// Embeds the declarative AST Practice Arena cartridge so all 587+ curriculum questions
// inherit Smartboard Ink, 1-4/A-D quiz keys, BSL/Makaton speech sync, X-Ray, Fullscreen & PDF export.

import { ALL_CURRICULUM_ROUTES, refreshCustomPacksInMesh } from '../curriculum/curriculumMesh';
import { resolveTopicSimulator } from '../curriculum/curriculumSimMapping';
import { BUILTIN_DATA_CARTRIDGES } from '../../player/data/dataCartridges';
import { getLearnerProfile, recordAssessmentAttempt } from '../../../services/studentProfileStore';
import { initCurriculumPackStore, getInstalledCurriculumPacks } from '../services/curriculumPackStore';
import { broadcastBslSpeech } from '../../bsl/store/bslGlobalStore';
import { bindEmbeddedPlayerAdapter } from '../../../engine/nanoSiteManager';

export interface PracticeQuestion {
  id: string;
  stage: string;
  subject: string;
  unit: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
  simPreset?: string;
  tier?: string;
  sourceDeck?: string;
}

function assembleAllPracticeQuestions(): PracticeQuestion[] {
  const list: PracticeQuestion[] = [];
  const seenIds = new Set<string>();

  // 1. Ingest decentralized diagnostic question decks from data cartridges
  for (const cart of BUILTIN_DATA_CARTRIDGES) {
    if (cart.dataPayload && cart.dataPayload.questions) {
      const sim = resolveTopicSimulator(cart.id, cart.title, cart.subject);
      const cartSimPreset = sim ? sim.presetId : undefined;
      for (const q of cart.dataPayload.questions) {
        if (!seenIds.has(q.id)) {
          seenIds.add(q.id);
          list.push({
            id: q.id,
            stage: cart.stage,
            subject: cart.subject,
            unit: cart.oakUnit || cart.title,
            question: q.prompt,
            options: q.options,
            correctIndex: q.answer,
            hint: q.hint || 'Carefully review the fundamental axioms.',
            explanation: q.explanation || 'Verified diagnostic response.',
            simPreset: cartSimPreset,
            sourceDeck: cart.title,
          });
        }
      }
    }
  }

  // 2. Assemble practice items from the national & installed overseas curriculum routes
  for (const route of ALL_CURRICULUM_ROUTES) {
    const sim = resolveTopicSimulator(route.topicId, route.topicTitle, route.subjectTitle);
    const simPreset = sim ? sim.presetId : undefined;
    const packDeckLabel = route.countryOrRegion
      ? `${route.countryOrRegion}${route.packTitle ? ` • ${route.packTitle}` : ''}`
      : undefined;

    if (route.questions && route.questions.length > 0) {
      for (const q of route.questions) {
        if (seenIds.has(q.id)) continue;
        seenIds.add(q.id);
        list.push({
          id: q.id,
          stage: route.stageTitle,
          subject: route.subjectTitle,
          unit: route.topicTitle,
          question: q.prompt,
          options: q.options,
          correctIndex: q.answerKey,
          hint: q.hint,
          explanation: q.explanation,
          simPreset,
          sourceDeck: packDeckLabel,
        });
      }
    } else {
      const fallbackId = `q_axiom_${route.packId || 'oak'}_${route.stageId}_${route.topicId}`;
      if (!seenIds.has(fallbackId)) {
        seenIds.add(fallbackId);
        list.push({
          id: fallbackId,
          stage: route.stageTitle,
          subject: route.subjectTitle,
          unit: route.topicTitle,
          question: `Which fundamental principle governs ${route.topicTitle}?`,
          options: [
            route.axiom,
            route.cognitiveTrap || 'It operates in reverse without regard for foundational invariants.',
            'It only applies under hypothetical lab conditions with arbitrary constants.',
            `It has no observable relationship with ${route.subjectTitle}.`,
          ],
          correctIndex: 0,
          hint: route.guidedStep || 'Focus on the defining conceptual axiom.',
          explanation: `Correct! ${route.axiom}`,
          simPreset,
          sourceDeck: packDeckLabel,
        });
      }
    }
  }

  return list;
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapSvgLines(raw: string, maxChars: number, maxLines: number): string[] {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  const out: string[] = [];
  if (!clean) {
    while (out.length < maxLines) out.push('');
    return out;
  }

  const words = clean.split(' ');
  let current = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (out.length === maxLines - 1) {
        const rest = [current, ...words.slice(i)].filter(Boolean).join(' ');
        out.push(rest.length > maxChars ? `${rest.slice(0, Math.max(4, maxChars - 1)).trimEnd()}…` : rest);
        current = '';
        break;
      }
      if (current) {
        out.push(current);
        current = word;
      } else {
        out.push(word.slice(0, maxChars));
        current = word.slice(maxChars);
      }
    }
  }

  if (current && out.length < maxLines) {
    out.push(current.length > maxChars ? `${current.slice(0, Math.max(4, maxChars - 1)).trimEnd()}…` : current);
  }

  while (out.length < maxLines) out.push('');
  return out.slice(0, maxLines);
}

function playFeedbackTone(type: 'success' | 'error') {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'success') {
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.11);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.24);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(185, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(125, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.11, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
  } catch {
    // AudioContext unavailable
  }
}

const DIRECTORY_PAGE_SIZE = 24;

export function renderPracticePage(): HTMLElement {
  const base = getBaseUrl();
  const container = document.createElement('div');
  container.className = 'practice-arena-stage';
  container.style.cssText = 'max-width: 1120px; margin: 0 auto; padding: 1.75rem 1rem 4rem; color: #0f172a;';

  let allQuestions = assembleAllPracticeQuestions();

  const params = new URLSearchParams(window.location.search);
  const rawStage = (params.get('stage') || params.get('ks') || 'All').replace(/[<>"']/g, '');
  const rawSubject = (params.get('subject') || params.get('sub') || 'All').replace(/[<>"']/g, '');
  let selectedStage = rawStage || 'All';
  let selectedSubject = rawSubject || 'All';
  let searchQuery = (params.get('q') || params.get('unit') || '').slice(0, 100);

  const initialProfile = getLearnerProfile();
  let score = initialProfile.starsEarned || 0;
  let streak = initialProfile.currentStreak || 0;

  let activeIdx = 0;
  let visibleCount = DIRECTORY_PAGE_SIZE;
  let playerReady = false;
  let lastHandledAnswerTick = 0;
  let lastHandledNavTick = 0;
  let lastHandledSimTick = 0;

  const answeredMap = new Map<string, { chosen: number; isCorrect: boolean }>();
  const iframeId = 'practice-arena-player-iframe';

  function getIframe(): HTMLIFrameElement | null {
    return container.querySelector<HTMLIFrameElement>(`#${iframeId}`);
  }

  function getDynamicStagesAndSubjects(): { stages: string[]; subjects: string[] } {
    const baseStages = ['Key Stage 1', 'Key Stage 2', 'Key Stage 3', 'Key Stage 4'];
    const customStages = new Set<string>();
    const subjectsSet = new Set<string>();
    allQuestions.forEach((q) => {
      if (q.stage && !baseStages.includes(q.stage)) customStages.add(q.stage);
      if (q.subject) subjectsSet.add(q.subject);
    });
    const stages = ['All', ...baseStages, ...Array.from(customStages)];
    const subjects = ['All', ...Array.from(subjectsSet).sort()];
    if (selectedStage !== 'All' && !stages.includes(selectedStage) && customStages.size > 0) {
      selectedStage = 'All';
    }
    return { stages, subjects };
  }

  function getFilteredDrills(): PracticeQuestion[] {
    const q = searchQuery.toLowerCase().trim();
    return allQuestions.filter((d) => {
      const matchStage = selectedStage === 'All' || d.stage === selectedStage;
      const matchSubject = selectedSubject === 'All' || d.subject === selectedSubject;
      if (!matchStage || !matchSubject) return false;
      if (q) {
        const inQ = d.question.toLowerCase().includes(q);
        const inUnit = d.unit.toLowerCase().includes(q);
        const inExp = d.explanation.toLowerCase().includes(q);
        const inDeck = (d.sourceDeck || '').toLowerCase().includes(q);
        if (!inQ && !inUnit && !inExp && !inDeck) return false;
      }
      return true;
    });
  }

  function buildQuestionVars(drills: PracticeQuestion[], idx: number): Record<string, string | number> {
    if (drills.length === 0) {
      return {
        hostMode: 1,
        qIndex: 0,
        qTotal: 1,
        selectedOpt: -1,
        showHint: 0,
        qScore: score,
        qStreak: streak,
        hCorrect: 0,
        hHasSim: 0,
        hMeta: 'NO MATCHING QUESTIONS',
        hDeck: 'ADJUST FILTERS BELOW',
        hSimLabel: 'Open Linked Sim \u2192',
        hPrompt1: 'No questions match your current Stage, Subject, or Search filter.',
        hPrompt2: 'Choose "All" or clear the search box below to restore the question bank.',
        hPrompt3: '',
        hOpt0a: 'Try selecting All Stages',
        hOpt0b: '',
        hOpt1a: 'Try selecting All Subjects',
        hOpt1b: '',
        hOpt2a: 'Clear the search box',
        hOpt2b: '',
        hOpt3a: 'Click Reset filters below',
        hOpt3b: '',
        hHint1: 'Use the Stage, Subject, or Search controls directly underneath the player.',
        hHint2: '',
        hExp1: 'All 587+ curriculum questions remain available offline.',
        hExp2: '',
        hSpeakQ: 'No questions match your current filter. Try resetting the filters below.',
        hSpeakExp: '',
      };
    }

    const safeIdx = Math.max(0, Math.min(drills.length - 1, idx));
    const drill = drills[safeIdx];
    const prior = answeredMap.get(drill.id);

    const pLines = wrapSvgLines(drill.question, 66, 3);
    const o0 = wrapSvgLines(drill.options[0] || '', 41, 2);
    const o1 = wrapSvgLines(drill.options[1] || '', 41, 2);
    const o2 = wrapSvgLines(drill.options[2] || '', 41, 2);
    const o3 = wrapSvgLines(drill.options[3] || '', 41, 2);
    const hLines = wrapSvgLines(drill.hint || 'Review the core topic concept.', 88, 2);
    const eLines = wrapSvgLines(drill.explanation || 'Verified curriculum explanation.', 88, 2);

    const meta = `${(drill.stage || 'CURRICULUM').toUpperCase()}  \u2022  ${(drill.subject || 'GENERAL').toUpperCase()}  \u2022  ${(drill.unit || '').toUpperCase()}`.slice(0, 66);
    const deck = (drill.sourceDeck || drill.unit || 'NATIONAL CURRICULUM DECK').toUpperCase().slice(0, 56);
    const speakQ = `${drill.question} Option A: ${drill.options[0] || ''}. Option B: ${drill.options[1] || ''}. Option C: ${drill.options[2] || ''}. Option D: ${drill.options[3] || ''}.`;

    return {
      hostMode: 1,
      qIndex: safeIdx,
      qTotal: drills.length,
      selectedOpt: prior ? prior.chosen : -1,
      showHint: 0,
      qScore: score,
      qStreak: streak,
      hCorrect: drill.correctIndex,
      hHasSim: drill.simPreset ? 1 : 0,
      hMeta: meta,
      hDeck: deck,
      hSimLabel: drill.simPreset ? 'Open Linked Sim \u2192' : '',
      hPrompt1: pLines[0],
      hPrompt2: pLines[1],
      hPrompt3: pLines[2],
      hOpt0a: o0[0],
      hOpt0b: o0[1],
      hOpt1a: o1[0],
      hOpt1b: o1[1],
      hOpt2a: o2[0],
      hOpt2b: o2[1],
      hOpt3a: o3[0],
      hOpt3b: o3[1],
      hHint1: hLines[0],
      hHint2: hLines[1],
      hExp1: eLines[0],
      hExp2: eLines[1],
      hSpeakQ: speakQ,
      hSpeakExp: drill.explanation || '',
    };
  }

  function postVarsToPlayer(vars: Record<string, string | number>) {
    const iframe = getIframe();
    if (!iframe || !iframe.contentWindow) return;
    iframe.contentWindow.postMessage({ type: 'SET_VARS', vars }, window.location.origin);
  }

  function syncActiveQuestionToPlayer() {
    if (!playerReady) return;
    const drills = getFilteredDrills();
    if (drills.length === 0) {
      activeIdx = 0;
    } else if (activeIdx >= drills.length) {
      activeIdx = 0;
    }
    postVarsToPlayer(buildQuestionVars(drills, activeIdx));
  }

  function updateScoreBadges() {
    const scoreEl = container.querySelector('#score-val');
    const streakEl = container.querySelector('#streak-val');
    if (scoreEl) scoreEl.textContent = String(score);
    if (streakEl) streakEl.textContent = String(streak);
  }

  function navigateSpa(targetUrl: string) {
    try {
      window.history.pushState(null, '', targetUrl);
      window.dispatchEvent(new PopStateEvent('popstate'));
    } catch {
      window.location.href = targetUrl;
    }
  }

  // Mount static shell + embedded iframe ONCE so filtering/searching never reloads the player
  container.innerHTML = `
    <!-- Header -->
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:14px; margin-bottom:1.15rem;">
      <div>
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
          <a href="${escapeHtml(base)}" style="font-size:0.82rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <a href="${escapeHtml(base)}learning-zone" style="font-size:0.82rem; color:#475569; text-decoration:none; font-weight:600;">Learning Zone</a>
          <span style="color:#cbd5e1;">/</span>
          <span style="font-size:0.82rem; color:#0369a1; font-weight:700;">Practice Lab Arena</span>
        </div>
        <h1 style="font-size:2rem; font-weight:800; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em; text-wrap:balance;">
          Interactive Practice Arena
        </h1>
        <p style="font-size:0.93rem; color:#475569; margin:0; max-width:740px; line-height:1.5;">
          Master National Curriculum topics inside the interactive player with smartboard ink scratchpad, keyboard answering (1&ndash;4 / A&ndash;D), BSL signing, clues, and linked 60 FPS simulations.
        </p>
      </div>

      <!-- Score, Streak & Fullscreen Studio -->
      <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:7px 14px; border-radius:10px; font-size:0.85rem; font-weight:700; color:#166534; display:flex; align-items:center; gap:6px;">
          <span>&#9733;</span> Score: <span id="score-val" style="font-size:1.02rem; font-weight:800;">${escapeHtml(String(score))}</span>
        </div>
        <div style="background:#fffbeb; border:1px solid #fde68a; padding:7px 14px; border-radius:10px; font-size:0.85rem; font-weight:700; color:#92400e; display:flex; align-items:center; gap:6px;">
          <span>Streak:</span> <span id="streak-val" style="font-size:1.02rem; font-weight:800;">${escapeHtml(String(streak))}</span>
        </div>
        <a
          href="${escapeHtml(base)}player?preset=practice-arena"
          style="display:inline-flex; align-items:center; gap:6px; padding:8px 14px; border-radius:8px; background:#0f172a; color:#f8fafc; text-decoration:none; font-weight:700; font-size:0.82rem; white-space:nowrap; border:1px solid #334155;">
          Fullscreen Studio &rarr;
        </a>
      </div>
    </div>

    <!-- Mode Switch Banner -->
    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:9px 14px; margin-bottom:1.1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <span style="font-size:0.84rem; color:#334155; font-weight:600;">
        GCSE &amp; active recall tools: <strong>AQA / Edexcel / OCR</strong> 6-mark walkthroughs, flashcards, audio spelling, and overseas packs.
      </span>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <a href="${escapeHtml(base)}revision?tab=exam" style="padding:5px 12px; border-radius:8px; background:#6d28d9; color:#ffffff; text-decoration:none; font-size:0.78rem; font-weight:700;">6-Mark Exam Prep</a>
        <a href="${escapeHtml(base)}revision?tab=flashcards" style="padding:5px 12px; border-radius:8px; background:#ffffff; border:1px solid #cbd5e1; color:#334155; text-decoration:none; font-size:0.78rem; font-weight:700;">Flashcards</a>
        <a href="${escapeHtml(base)}revision?tab=dictation" style="padding:5px 12px; border-radius:8px; background:#ffffff; border:1px solid #cbd5e1; color:#334155; text-decoration:none; font-size:0.78rem; font-weight:700;">Listen &amp; Spell</a>
        <a id="overseas-pack-link" href="${escapeHtml(base)}curriculum-studio?tab=overseas" style="padding:5px 12px; border-radius:8px; background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; text-decoration:none; font-size:0.78rem; font-weight:700;">Overseas Curriculums</a>
      </div>
    </div>

    <!-- Primary Focal Anchor: Embedded AST Practice Arena Player -->
    <div id="practice-player-frame" style="background:#0b1222; border-radius:14px; border:1px solid #1e293b; overflow:hidden; box-shadow:0 12px 32px rgba(15,23,42,0.16); margin-bottom:1.5rem;">
      <iframe
        id="${iframeId}"
        src="${escapeHtml(base)}player.html?preset=practice-arena"
        style="width:100%; height:560px; border:none; display:block;"
        title="Interactive Practice Arena Vector Player">
      </iframe>
    </div>

    <!-- Filter Toolbar & Searchable Question Directory -->
    <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem 1.35rem; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; padding-bottom:0.95rem; margin-bottom:0.95rem; border-bottom:1px solid #e2e8f0;">
        <div>
          <h2 style="font-size:1.08rem; font-weight:800; color:#0f172a; margin:0;">
            Curriculum Question Bank &amp; Quick Jump
          </h2>
          <div id="practice-count-summary" style="font-size:0.8rem; color:#475569; margin-top:2px;">
            Filter by Key Stage, Subject, or search terms to drive the player deck above.
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
          <div style="display:flex; align-items:center; gap:6px;">
            <label for="practice-stage-select" style="font-size:0.8rem; font-weight:700; color:#334155;">Stage:</label>
            <select id="practice-stage-select" style="padding:6px 10px; font-size:0.82rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;"></select>
          </div>

          <div style="display:flex; align-items:center; gap:6px;">
            <label for="practice-subject-select" style="font-size:0.8rem; font-weight:700; color:#334155;">Subject:</label>
            <select id="practice-subject-select" style="padding:6px 10px; font-size:0.82rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;"></select>
          </div>

          <div style="position:relative;">
            <input
              type="search"
              id="practice-search-input"
              value="${escapeHtml(searchQuery)}"
              placeholder="Search questions or topics..."
              aria-label="Search practice questions"
              style="width:220px; box-sizing:border-box; padding:6px 12px; font-size:0.82rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a;"
            />
          </div>

          <button
            type="button"
            id="practice-shuffle-btn"
            style="padding:6px 12px; border-radius:8px; background:#0369a1; color:#ffffff; border:none; font-size:0.8rem; font-weight:700; cursor:pointer;">
            Random Question
          </button>

          <button
            type="button"
            id="reset-practice-filters-btn"
            style="display:none; background:none; border:none; color:#0369a1; font-size:0.8rem; font-weight:700; cursor:pointer; text-decoration:underline;">
            Reset
          </button>
        </div>
      </div>

      <div id="practice-directory-grid" style="display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:0.7rem;"></div>

      <div id="practice-load-more-wrap" style="display:none; justify-content:center; margin-top:1.1rem;">
        <button
          type="button"
          id="practice-load-more-btn"
          style="padding:8px 18px; border-radius:8px; background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1; font-size:0.82rem; font-weight:700; cursor:pointer;">
          Show more questions
        </button>
      </div>
    </section>
  `;

  function populateSelects() {
    const { stages, subjects } = getDynamicStagesAndSubjects();
    const stageSelect = container.querySelector<HTMLSelectElement>('#practice-stage-select');
    const subjectSelect = container.querySelector<HTMLSelectElement>('#practice-subject-select');
    if (stageSelect) {
      stageSelect.innerHTML = stages
        .map((st) => `<option value="${escapeHtml(st)}" ${st === selectedStage ? 'selected' : ''}>${escapeHtml(st)}</option>`)
        .join('');
    }
    if (subjectSelect) {
      subjectSelect.innerHTML = subjects
        .map((sub) => `<option value="${escapeHtml(sub)}" ${sub === selectedSubject ? 'selected' : ''}>${escapeHtml(sub)}</option>`)
        .join('');
    }
    const overseasLink = container.querySelector<HTMLAnchorElement>('#overseas-pack-link');
    if (overseasLink) {
      const packCount = getInstalledCurriculumPacks().length;
      overseasLink.textContent = packCount > 0 ? `Overseas Curriculums (${packCount})` : 'Overseas Curriculums';
    }
  }

  function renderDirectory() {
    const drills = getFilteredDrills();
    if (drills.length === 0) {
      activeIdx = 0;
    } else if (activeIdx >= drills.length) {
      activeIdx = 0;
    }

    const summaryEl = container.querySelector<HTMLElement>('#practice-count-summary');
    const resetBtn = container.querySelector<HTMLButtonElement>('#reset-practice-filters-btn');
    const grid = container.querySelector<HTMLElement>('#practice-directory-grid');
    const moreWrap = container.querySelector<HTMLElement>('#practice-load-more-wrap');
    const moreBtn = container.querySelector<HTMLButtonElement>('#practice-load-more-btn');

    const answeredInFilter = drills.reduce((acc, d) => acc + (answeredMap.has(d.id) ? 1 : 0), 0);
    if (summaryEl) {
      summaryEl.innerHTML = `Showing <strong>${drills.length}</strong> active questions${answeredInFilter > 0 ? ` &middot; <strong>${answeredInFilter}</strong> answered this session` : ''} &middot; Click any card to load it in the player above.`;
    }
    if (resetBtn) {
      const hasFilter = selectedStage !== 'All' || selectedSubject !== 'All' || Boolean(searchQuery.trim());
      resetBtn.style.display = hasFilter ? 'inline-block' : 'none';
    }

    if (!grid) return;

    if (drills.length === 0) {
      grid.innerHTML = `
        <div style="grid-column:1 / -1; text-align:center; padding:2.25rem 1rem; color:#475569; font-size:0.88rem;">
          No questions match this filter. Try choosing <strong>All</strong> stages or clearing the search box.
        </div>
      `;
      if (moreWrap) moreWrap.style.display = 'none';
      return;
    }

    const slice = drills.slice(0, visibleCount);
    grid.innerHTML = slice
      .map((drill, idx) => {
        const isCurrent = idx === activeIdx;
        const ans = answeredMap.get(drill.id);
        const statusBadge = ans
          ? ans.isCorrect
            ? '<span style="font-size:0.7rem; font-weight:800; color:#166534; background:#dcfce7; border:1px solid #86efac; padding:2px 7px; border-radius:6px;">&#10003; Correct</span>'
            : '<span style="font-size:0.7rem; font-weight:800; color:#991b1b; background:#fee2e2; border:1px solid #fca5a5; padding:2px 7px; border-radius:6px;">Review</span>'
          : isCurrent
            ? '<span style="font-size:0.7rem; font-weight:800; color:#0369a1; background:#e0f2fe; border:1px solid #7dd3fc; padding:2px 7px; border-radius:6px;">Active</span>'
            : '';

        return `
          <div
            class="practice-dir-card"
            data-q-idx="${idx}"
            role="button"
            tabindex="0"
            style="display:flex; flex-direction:column; justify-content:space-between; gap:8px; padding:0.85rem 0.95rem; border-radius:10px; border:1.5px solid ${isCurrent ? '#0369a1' : '#e2e8f0'}; background:${isCurrent ? '#f0f9ff' : '#ffffff'}; cursor:pointer; transition:border-color 0.15s ease, background 0.15s ease;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; flex-wrap:wrap;">
                <span style="font-size:0.7rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.03em;">
                  #${idx + 1} &middot; ${escapeHtml(drill.stage)} &middot; ${escapeHtml(drill.subject)}
                </span>
                ${statusBadge}
              </div>
              <div style="font-size:0.86rem; font-weight:700; color:#0f172a; line-height:1.4;">
                ${escapeHtml(drill.question)}
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:0.74rem; color:#475569;">
              <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(drill.sourceDeck || drill.unit)}</span>
              ${drill.simPreset ? `
                <a
                  href="${escapeHtml(base)}player?preset=${encodeURIComponent(drill.simPreset)}"
                  class="practice-dir-sim-link"
                  style="color:#0369a1; font-weight:700; text-decoration:none; white-space:nowrap; flex-shrink:0;">
                  Sim &rarr;
                </a>
              ` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    if (moreWrap && moreBtn) {
      const remaining = drills.length - slice.length;
      if (remaining > 0) {
        moreWrap.style.display = 'flex';
        moreBtn.textContent = `Show ${Math.min(DIRECTORY_PAGE_SIZE, remaining)} more (${remaining} remaining)`;
      } else {
        moreWrap.style.display = 'none';
      }
    }

    grid.querySelectorAll<HTMLElement>('.practice-dir-card').forEach((card) => {
      const activate = () => {
        const idx = parseInt(card.getAttribute('data-q-idx') || '0', 10);
        if (!Number.isFinite(idx)) return;
        activeIdx = idx;
        syncActiveQuestionToPlayer();
        renderDirectory();
        const playerFrame = container.querySelector<HTMLElement>('#practice-player-frame');
        if (playerFrame) {
          requestAnimationFrame(() => {
            playerFrame.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          });
        }
      };
      card.addEventListener('click', (ev) => {
        if ((ev.target as HTMLElement)?.closest('.practice-dir-sim-link')) return;
        activate();
      });
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          activate();
        }
      });
    });
  }

  function handlePlayerAnswer(optIdx: number) {
    const drills = getFilteredDrills();
    const drill = drills[activeIdx];
    if (!drill || optIdx < 0 || optIdx > 3) return;

    const isFirstAnswer = !answeredMap.has(drill.id);
    const isCorrect = optIdx === drill.correctIndex;
    playFeedbackTone(isCorrect ? 'success' : 'error');

    if (isFirstAnswer) {
      answeredMap.set(drill.id, { chosen: optIdx, isCorrect });
      const slugStage = (drill.stage || 'ks2').toLowerCase().replace(/key stage\s+/i, 'ks').replace(/[^a-z0-9]+/g, '');
      const slugSubject = (drill.subject || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '_');
      const slugUnit = (drill.unit || drill.id).toLowerCase().replace(/[^a-z0-9]+/g, '_');
      void recordAssessmentAttempt({
        challengeId: drill.id,
        topicId: `${slugStage}:${slugSubject}:${slugUnit}`,
        isCorrect,
        userAnswer: drill.options[optIdx] || String(optIdx),
      });

      if (isCorrect) {
        score += 10;
        streak += 1;
      } else {
        streak = 0;
      }
      updateScoreBadges();
      postVarsToPlayer({ qScore: score, qStreak: streak });
      renderDirectory();
    }
  }

  function handlePlayerNav(dir: number) {
    const drills = getFilteredDrills();
    if (drills.length === 0) return;
    if (dir === -1) {
      activeIdx = (activeIdx - 1 + drills.length) % drills.length;
    } else if (dir === 2 && drills.length > 1) {
      let next = activeIdx;
      for (let attempt = 0; attempt < 5 && next === activeIdx; attempt++) {
        next = Math.floor(Math.random() * drills.length);
      }
      activeIdx = next;
    } else {
      activeIdx = (activeIdx + 1) % drills.length;
    }
    if (activeIdx >= visibleCount) {
      visibleCount = Math.min(drills.length, activeIdx + DIRECTORY_PAGE_SIZE);
    }
    syncActiveQuestionToPlayer();
    renderDirectory();
  }

  // Bi-directional bridge with the embedded Practice Arena player
  const onPlayerMessage = (ev: MessageEvent) => {
    const iframe = getIframe();
    if (!iframe || ev.source !== iframe.contentWindow) return;
    const data = ev.data;
    if (!data || typeof data !== 'object') return;

    if (data.type === 'PLAYER_READY' || data.type === 'SCENE_LOADED') {
      playerReady = true;
      syncActiveQuestionToPlayer();
      return;
    }

    if (data.type === 'SPEECH_START' && typeof data.text === 'string') {
      broadcastBslSpeech({ subtitle: data.text, isSpeaking: true });
      return;
    }
    if (data.type === 'SUBTITLE_UPDATE' && typeof data.text === 'string') {
      broadcastBslSpeech({ subtitle: data.text });
      return;
    }
    if (data.type === 'SPEECH_END') {
      broadcastBslSpeech({ isSpeaking: false });
      return;
    }

    if (data.type === 'VARCHANGE') {
      if (data.name === 'answerTick') {
        const tick = Math.round(Number(data.value || 0));
        if (tick > lastHandledAnswerTick) {
          lastHandledAnswerTick = tick;
          const chosen = Math.round(Number(data.vars?.selectedOpt ?? -1));
          if (chosen >= 0) handlePlayerAnswer(chosen);
        }
      } else if (data.name === 'navTick') {
        const tick = Math.round(Number(data.value || 0));
        if (tick > lastHandledNavTick) {
          lastHandledNavTick = tick;
          const dir = Math.round(Number(data.vars?.navDir ?? 1));
          handlePlayerNav(dir);
        }
      } else if (data.name === 'simTick') {
        const tick = Math.round(Number(data.value || 0));
        if (tick > lastHandledSimTick) {
          lastHandledSimTick = tick;
          const drill = getFilteredDrills()[activeIdx];
          if (drill?.simPreset) {
            navigateSpa(`${base}player?preset=${encodeURIComponent(drill.simPreset)}`);
          }
        }
      }
    }
  };

  window.addEventListener('message', onPlayerMessage);

  // Bind Filter & Directory Controls (never reloads the embedded iframe!)
  const stageSelect = container.querySelector<HTMLSelectElement>('#practice-stage-select');
  stageSelect?.addEventListener('change', () => {
    selectedStage = stageSelect.value;
    activeIdx = 0;
    visibleCount = DIRECTORY_PAGE_SIZE;
    syncActiveQuestionToPlayer();
    renderDirectory();
  });

  const subjectSelect = container.querySelector<HTMLSelectElement>('#practice-subject-select');
  subjectSelect?.addEventListener('change', () => {
    selectedSubject = subjectSelect.value;
    activeIdx = 0;
    visibleCount = DIRECTORY_PAGE_SIZE;
    syncActiveQuestionToPlayer();
    renderDirectory();
  });

  const searchInput = container.querySelector<HTMLInputElement>('#practice-search-input');
  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value;
    activeIdx = 0;
    visibleCount = DIRECTORY_PAGE_SIZE;
    syncActiveQuestionToPlayer();
    renderDirectory();
  });

  container.querySelector('#practice-shuffle-btn')?.addEventListener('click', () => {
    handlePlayerNav(2);
  });

  container.querySelector('#reset-practice-filters-btn')?.addEventListener('click', () => {
    selectedStage = 'All';
    selectedSubject = 'All';
    searchQuery = '';
    activeIdx = 0;
    visibleCount = DIRECTORY_PAGE_SIZE;
    if (searchInput) searchInput.value = '';
    populateSelects();
    syncActiveQuestionToPlayer();
    renderDirectory();
  });

  container.querySelector('#practice-load-more-btn')?.addEventListener('click', () => {
    visibleCount += DIRECTORY_PAGE_SIZE;
    renderDirectory();
  });

  const onMeshUpdated = () => {
    if (!container.isConnected) {
      window.removeEventListener('curriculum_mesh_updated', onMeshUpdated);
      return;
    }
    allQuestions = assembleAllPracticeQuestions();
    if (rawStage && rawStage !== 'All' && allQuestions.some((q) => q.stage === rawStage)) {
      selectedStage = rawStage;
    }
    populateSelects();
    syncActiveQuestionToPlayer();
    renderDirectory();
  };
  window.addEventListener('curriculum_mesh_updated', onMeshUpdated);

  const unbindNano = bindEmbeddedPlayerAdapter({
    getIframe: () => getIframe(),
    getActivePreset: () => 'practice-arena',
  });

  // Clean up window listeners and Nano adapter automatically when route unmounts
  const cleanupObserver = new MutationObserver(() => {
    if (!document.body.contains(container)) {
      window.removeEventListener('message', onPlayerMessage);
      window.removeEventListener('curriculum_mesh_updated', onMeshUpdated);
      unbindNano();
      cleanupObserver.disconnect();
    }
  });
  cleanupObserver.observe(document.body, { childList: true, subtree: true });

  void initCurriculumPackStore().then(() => {
    refreshCustomPacksInMesh();
  });

  populateSelects();
  renderDirectory();
  return container;
}

export default renderPracticePage;