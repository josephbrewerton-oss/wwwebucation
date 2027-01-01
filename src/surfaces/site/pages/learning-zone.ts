import { getBaseUrl } from '../../../utils/url';
// src/pages/learning-zone.ts
// St Joseph's Curriculum Portal - National Curriculum Learning Zone
// Pure Native TypeScript Single-Page View (Zero React, Zero Bloat)

import { ALL_CURRICULUM_ROUTES, CurriculumRouteNode, refreshCustomPacksInMesh } from '../curriculum/curriculumMesh';
import { resolveTopicSimulator, SimPresetBadge, hasDataCartridge } from '../curriculum/curriculumSimMapping';
import { broadcastBslSpeech } from '../../bsl/store/bslGlobalStore';
import { initCurriculumPackStore, getInstalledCurriculumPacks } from '../services/curriculumPackStore';
import { PRESET_OPTIONS } from '../../player/data/generatedScenes';
import { getSiteConfig, getExternalCatalogScenes, getCartridgeCatalogManifest } from '../../../services/siteConfigStore';

function escapeHtml(str: string): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderLearningZonePage(): HTMLElement {
  const base = getBaseUrl();
  const container = document.createElement('div');
  container.className = 'learning-zone-stage';
  container.style.cssText = 'max-width: 1200px; margin: 0 auto; padding: 2rem 1.25rem 4rem; color: var(--stj-text, #0f172a);';

  // Read URL query params for initial filters (preserve custom/overseas stage names)
  const params = new URLSearchParams(window.location.search);
  const rawStage = (params.get('stage') || 'All').replace(/[<>"']/g, '');
  const rawSubject = (params.get('subject') || 'All').replace(/[<>"']/g, '');
  let selectedStage = rawStage || 'All';
  let selectedSubject = rawSubject || 'All';
  let searchQuery = (params.get('q') || '').slice(0, 100);
  let filterSimOnly = params.get('simOnly') === '1';
  let activeTab: 'curriculum' | 'constellation' | 'simulators' = 
    params.get('tab') === 'constellation' ? 'constellation' : 
    params.get('tab') === 'simulators' ? 'simulators' : 'curriculum';
  let expandedLessonUrns = new Set<string>();

  function getDynamicStagesAndSubjects(): { stages: string[]; subjects: string[] } {
    const baseStages = ['Key Stage 1', 'Key Stage 2', 'Key Stage 3', 'Key Stage 4'];
    const customStagesSet = new Set<string>();
    const subjectsSet = new Set<string>();

    ALL_CURRICULUM_ROUTES.forEach((r) => {
      if (r.stageTitle && !baseStages.includes(r.stageTitle)) {
        customStagesSet.add(r.stageTitle);
      }
      if (r.subjectTitle) {
        subjectsSet.add(r.subjectTitle);
      }
    });

    const stages = ['All', ...baseStages, ...Array.from(customStagesSet)];
    const subjects = ['All', ...Array.from(subjectsSet).sort()];
    if (selectedStage !== 'All' && !stages.includes(selectedStage)) {
      // Keep rawStage if packs are still hydrating, otherwise fallback gracefully if empty
      if (customStagesSet.size > 0) selectedStage = 'All';
    }
    return { stages, subjects };
  }

  function getFilteredRoutes(): CurriculumRouteNode[] {
    const q = searchQuery.toLowerCase().trim();
    return ALL_CURRICULUM_ROUTES.filter((r) => {
      // Stage match
      if (selectedStage !== 'All' && r.stageTitle !== selectedStage) {
        return false;
      }
      // Subject match
      if (selectedSubject !== 'All' && r.subjectTitle !== selectedSubject) {
        return false;
      }
      // Sim only match
      if (filterSimOnly) {
        const sim = resolveTopicSimulator(r.topicId, r.topicTitle, r.subjectTitle);
        if (!sim) return false;
      }
      // Query match
      if (q) {
        const matchTitle = r.topicTitle.toLowerCase().includes(q);
        const matchSubject = r.subjectTitle.toLowerCase().includes(q);
        const matchAxiom = r.axiom.toLowerCase().includes(q);
        const matchTrap = r.cognitiveTrap.toLowerCase().includes(q);
        const matchCsn = r.csn.toLowerCase().includes(q);
        const matchCountry = (r.countryOrRegion || '').toLowerCase().includes(q) || (r.packTitle || '').toLowerCase().includes(q);
        const matchLessons = r.lessons.some((l) => l.title.toLowerCase().includes(q));
        if (!matchTitle && !matchSubject && !matchAxiom && !matchTrap && !matchCsn && !matchCountry && !matchLessons) {
          return false;
        }
      }
      return true;
    });
  }

  function countSimulatorsAvailable(): number {
    return PRESET_OPTIONS.filter((p) => p.isPlayableScene && p.isCore).length + getExternalCatalogScenes().length;
  }

  function countTotalLessons(): number {
    return ALL_CURRICULUM_ROUTES.reduce((acc, r) => acc + (r.lessons?.length || 0), 0);
  }

  function speakAxiom(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    broadcastBslSpeech({ subtitle: text, isSpeaking: true });
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.9;
    utter.pitch = 1.0;
    utter.lang = 'en-GB';
    utter.onend = () => broadcastBslSpeech({ isSpeaking: false });
    utter.onerror = () => broadcastBslSpeech({ isSpeaking: false });
    window.speechSynthesis.speak(utter);
  }

  function renderHeader(): string {
    const totalTopics = ALL_CURRICULUM_ROUTES.length;
    const totalSims = countSimulatorsAvailable();
    const totalLessons = countTotalLessons();

    return `
      <section style="margin-bottom: 2rem;">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:0.75rem;">
          <a href="${base}" style="font-size:0.82rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
          <span style="color:#cbd5e1;">/</span>
          <span style="font-size:0.82rem; color:#0369a1; font-weight:700;">📖 Learning Zone</span>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:16px;">
          <div style="max-width:var(--stj-measure, 68ch);">
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
              <span style="font-size:0.75rem; font-weight:800; color:var(--stj-primary, #0369a1); text-transform:uppercase; letter-spacing:0.06em;">
                Expandable Curriculum Library &bull; UK National Curriculum + Your Custom Packs
              </span>
            </div>
            <h1 style="font-size:clamp(1.85rem, 3.2vw, 2.35rem); font-weight:800; color:var(--stj-text, #0f172a); margin:0 0 8px 0; letter-spacing:-0.025em; text-wrap:balance;">
              Curriculum Learning Zone
            </h1>
            <p class="stj-prose" style="font-size:1rem; color:var(--stj-text-muted, #475569); margin:0 0 14px 0;">
              Browse pre-loaded Key Stage 1–4 units—or expand this library without limits by importing your own school CSV/JSON syllabus, overseas Ministry packs, or AI-authored lessons.
            </p>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <a href="${base}curriculum-studio?tab=overseas" style="padding:7px 14px; border-radius:8px; background:var(--stj-primary-solid, #0369a1); color:#ffffff; font-weight:800; font-size:0.82rem; text-decoration:none;">
                + Add School / National Syllabus &rarr;
              </a>
              <a href="${base}curriculum-studio" style="padding:7px 14px; border-radius:8px; background:var(--stj-primary-surface, #f0f9ff); border:1px solid var(--stj-primary-border, #bae6fd); color:var(--stj-primary, #0369a1); font-weight:700; font-size:0.82rem; text-decoration:none;">
                ⚡ Draft New Lesson with AI
              </a>
            </div>
          </div>

          <!-- Stats Counter Card -->
          <div style="background:var(--stj-surface, #ffffff); border:1px solid var(--stj-border, #e2e8f0); border-radius:12px; padding:12px 18px; display:flex; gap:20px; align-items:center; font-variant-numeric:tabular-nums;">
            <div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--stj-primary, #0369a1); line-height:1;">${totalTopics}</div>
              <div style="font-size:0.7rem; font-weight:700; color:var(--stj-text-muted, #64748b); text-transform:uppercase;">Curriculum Topics</div>
            </div>
            <div style="width:1px; height:28px; background:var(--stj-border, #e2e8f0);"></div>
            <div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--stj-success, #047857); line-height:1;">${totalLessons}</div>
              <div style="font-size:0.7rem; font-weight:700; color:var(--stj-text-muted, #64748b); text-transform:uppercase;">Oak Lessons</div>
            </div>
            <div style="width:1px; height:28px; background:var(--stj-border, #e2e8f0);"></div>
            <div>
              <div style="font-size:1.35rem; font-weight:800; color:var(--stj-warning, #b45309); line-height:1;">${totalSims}</div>
              <div style="font-size:0.7rem; font-weight:700; color:var(--stj-text-muted, #64748b); text-transform:uppercase;">Interactive Labs</div>
            </div>
          </div>
        </div>

        <!-- Navigation Tabs Bar -->
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:1.5rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px; flex-wrap:wrap;">
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" id="tab-btn-curriculum" style="padding:8px 18px; border-radius:8px; font-weight:700; font-size:0.86rem; cursor:pointer; border:1px solid ${activeTab === 'curriculum' ? '#0369a1' : '#cbd5e1'}; background:${activeTab === 'curriculum' ? '#0369a1' : '#ffffff'}; color:${activeTab === 'curriculum' ? '#ffffff' : '#334155'};">
              📖 Units &amp; Lessons (${totalTopics})
            </button>
            <button type="button" id="tab-btn-simulators" style="padding:8px 18px; border-radius:8px; font-weight:700; font-size:0.86rem; cursor:pointer; border:1px solid ${activeTab === 'simulators' ? '#0369a1' : '#cbd5e1'}; background:${activeTab === 'simulators' ? '#0369a1' : '#ffffff'}; color:${activeTab === 'simulators' ? '#ffffff' : '#334155'};">
              🎮 Interactive Labs (${totalSims})
            </button>
            <button type="button" id="tab-btn-constellation" style="padding:8px 18px; border-radius:8px; font-weight:700; font-size:0.86rem; cursor:pointer; border:1px solid ${activeTab === 'constellation' ? '#0369a1' : '#cbd5e1'}; background:${activeTab === 'constellation' ? '#0369a1' : '#ffffff'}; color:${activeTab === 'constellation' ? '#ffffff' : '#334155'};">
              ✨ Topic Map
            </button>
          </div>
          <a href="${base}curriculum-studio?tab=overseas" style="padding:8px 14px; border-radius:8px; font-weight:700; font-size:0.82rem; text-decoration:none; border:1px solid #a7f3d0; background:#ecfdf5; color:#065f46; display:inline-flex; align-items:center; gap:6px;">
            <span>🌍 Overseas &amp; Custom Curriculums${getInstalledCurriculumPacks().length > 0 ? ` (${getInstalledCurriculumPacks().length} Installed)` : ''}</span> &rarr;
          </a>
        </div>
      </section>
    `;
  }

  function renderFilterControls(routesCount: number): string {
    const { stages, subjects } = getDynamicStagesAndSubjects();
    return `
      <!-- Filters and Search Toolbar -->
      <section style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.25rem 1.5rem; margin-bottom:1.75rem; box-shadow:0 1px 4px rgba(0,0,0,0.03);">
        <div style="display:flex; flex-wrap:wrap; gap:14px; align-items:center; justify-content:space-between;">
          <!-- Left Controls: Stage & Subject dropdowns -->
          <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center;">
            <div style="display:flex; align-items:center; gap:6px;">
              <label for="filter-stage-select" style="font-size:0.82rem; font-weight:700; color:#475569;">Stage / Grade:</label>
              <select id="filter-stage-select" style="padding:6px 12px; font-size:0.84rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;">
                ${stages.map(st => `<option value="${escapeHtml(st)}" ${st === selectedStage ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
              </select>
            </div>

            <div style="display:flex; align-items:center; gap:6px;">
              <label for="filter-subject-select" style="font-size:0.82rem; font-weight:700; color:#475569;">Subject:</label>
              <select id="filter-subject-select" style="padding:6px 12px; font-size:0.84rem; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:600; cursor:pointer;">
                ${subjects.map(sub => `<option value="${escapeHtml(sub)}" ${sub === selectedSubject ? 'selected' : ''}>${escapeHtml(sub)}</option>`).join('')}
              </select>
            </div>

            <!-- Sim only checkbox -->
            <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.82rem; font-weight:700; color:#0369a1; cursor:pointer; margin-left:6px;">
              <input type="checkbox" id="filter-sim-only" ${filterSimOnly ? 'checked' : ''} style="cursor:pointer;" />
              <span>🎮 Has Interactive Lab</span>
            </label>
          </div>

          <!-- Right Controls: Live Search -->
          <div style="flex:1; min-width:240px; max-width:380px; position:relative;">
            <input 
              type="text" 
              id="filter-search-input" 
              value="${escapeHtml(searchQuery)}" 
              placeholder="Search topics, key ideas, or misconceptions..." 
              style="width:100%; box-sizing:border-box; padding:8px 36px 8px 12px; font-size:0.84rem; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a;"
            />
            ${searchQuery ? `
              <button type="button" id="clear-search-btn" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:none; color:#94a3b8; font-size:0.9rem; cursor:pointer;">✕</button>
            ` : ''}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; font-size:0.78rem; color:#64748b;">
          <span>Showing <strong>${routesCount}</strong> curriculum units matching current filter</span>
          ${(selectedStage !== 'All' || selectedSubject !== 'All' || searchQuery || filterSimOnly) ? `
            <button type="button" id="reset-filters-btn" style="background:none; border:none; color:#0369a1; font-weight:700; cursor:pointer; text-decoration:underline;">
              Reset all filters
            </button>
          ` : ''}
        </div>
      </section>
    `;
  }

  function renderUnitCard(node: CurriculumRouteNode): string {
    const sim = resolveTopicSimulator(node.topicId, node.topicTitle, node.subjectTitle);
    const hasCart = hasDataCartridge(node.topicId);
    const isExpanded = expandedLessonUrns.has(node.urn);
    const hasLessons = node.lessons && node.lessons.length > 0;
    const hasQuestions = node.questions && node.questions.length > 0;

    const isGcse = node.stageId === 'ks4' || node.stageTitle.includes('Key Stage 4');

    return `
      <article class="curriculum-unit-card" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; padding:1.5rem; box-shadow:0 2px 6px rgba(0,0,0,0.03); margin-bottom:1.25rem;">
        <!-- Header row -->
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:10px; margin-bottom:0.75rem;">
          <div>
            <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
              <span style="font-size:0.72rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">
                ${node.stageTitle}
              </span>
              <span style="color:#cbd5e1;">&bull;</span>
              <span style="font-size:0.72rem; font-weight:700; color:#475569;">
                ${node.subjectTitle}
              </span>
              ${isGcse ? `
                <span style="font-size:0.68rem; font-weight:800; color:#6d28d9; background:#f3e8ff; border:1px solid #ddd6fe; padding:1px 7px; border-radius:999px;">
                  AQA &bull; Edexcel &bull; OCR
                </span>
              ` : ''}
              ${node.countryOrRegion ? `
                <span style="font-size:0.68rem; font-weight:800; color:#065f46; background:#ecfdf5; border:1px solid #a7f3d0; padding:1px 8px; border-radius:999px;">
                  🌍 ${escapeHtml(node.countryOrRegion)}${node.authorOrMinistry ? ` &bull; ${escapeHtml(node.authorOrMinistry.split('/')[0].trim())}` : ''}
                </span>
              ` : ''}
              <span style="color:#cbd5e1;">&bull;</span>
              <span style="font-size:0.68rem; font-family:monospace; color:#475569; font-weight:600;">
                ${escapeHtml(node.csn)}
              </span>
            </div>
            <h2 style="font-size:1.35rem; font-weight:800; color:#0f172a; margin:0;">
              ${node.topicTitle}
            </h2>
          </div>

          <!-- Actions -->
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <button type="button" class="speak-axiom-btn" data-axiom="${encodeURIComponent(node.axiom)}" title="Read key idea aloud" style="padding:6px 10px; border-radius:6px; background:#f1f5f9; border:1px solid #e2e8f0; font-size:0.8rem; cursor:pointer; color:#475569;">
              🔊 Listen
            </button>
            <a href="${base}revision?tab=flashcards&amp;deck=curriculum-mesh&amp;stage=${encodeURIComponent(node.stageTitle)}" title="Practise key ideas with active-recall flashcards" style="padding:6px 11px; border-radius:6px; background:#f5f3ff; border:1px solid #ddd6fe; color:#5b21b6; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:5px;">
              <span>🃏 Flashcards</span>
            </a>
            ${isGcse ? `
              <a href="${base}revision?tab=exam&amp;subject=${encodeURIComponent(node.subjectTitle.replace(/\s*\(.*\)/, ''))}" title="Practise GCSE 6-mark exam questions &amp; mark schemes" style="padding:6px 11px; border-radius:6px; background:#7c3aed; color:#ffffff; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:5px;">
                <span>📝 Exam Prep</span>
              </a>
            ` : ''}
            <a href="${base}practice-lab?stage=${encodeURIComponent(node.stageTitle)}&subject=${encodeURIComponent(node.subjectTitle)}&q=${encodeURIComponent(node.topicTitle)}" title="${hasCart ? 'Open Interactive Lab Activity' : 'Open Practice Lab'}" style="padding:6px 12px; border-radius:6px; background:${hasCart ? '#f0fdf4' : '#f8fafc'}; border:1px solid ${hasCart ? '#bbf7d0' : '#cbd5e1'}; color:${hasCart ? '#166534' : '#0f172a'}; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:5px;">
              <span>${hasCart ? '📊 Interactive Drill' : '🎯 Practice Lab'}</span>
            </a>
            ${sim ? `
              <a href="${base}player?preset=${sim.presetId}" title="${escapeHtml(sim.label)}" style="padding:6px 14px; border-radius:6px; background:#0369a1; color:#ffffff; text-decoration:none; font-weight:700; font-size:0.78rem; display:inline-flex; align-items:center; gap:6px;">
                <span>${sim.icon} ${escapeHtml(sim.label)}</span> &rarr;
              </a>
            ` : ''}
          </div>
        </div>

        <!-- 1. The Core Big Idea -->
        <div style="margin-bottom:12px;">
          <div style="font-size:0.78rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:3px;">
            💡 1. The Core Big Idea
          </div>
          <p style="font-size:0.92rem; color:#1e293b; line-height:1.55; margin:0; font-weight:500;">
            ${node.axiom}
          </p>
        </div>

        <!-- 2. Step-by-Step Method / Reasoning Scaffold -->
        <div style="margin-bottom:12px; background:#f8fafc; border-left:3px solid #0369a1; padding:10px 14px; border-radius:0 8px 8px 0;">
          <div style="font-size:0.76rem; font-weight:800; color:#0f172a; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:3px;">
            📋 2. Step-by-Step Method &amp; Reasoning
          </div>
          <p style="font-size:0.88rem; color:#334155; line-height:1.5; margin:0;">
            ${node.guidedStep}
          </p>
        </div>

        <!-- 3. Cognitive Trap & Misconception Guard -->
        <div style="margin-bottom:12px; background:#fffbeb; border-left:3px solid #f59e0b; padding:10px 14px; border-radius:0 8px 8px 0;">
          <div style="font-size:0.76rem; font-weight:800; color:#92400e; text-transform:uppercase; letter-spacing:0.04em; margin-bottom:3px;">
            ⚠️ 3. Watch Out For This Common Misconception
          </div>
          <p style="font-size:0.88rem; color:#78350f; line-height:1.5; margin:0;">
            ${node.cognitiveTrap}
          </p>
        </div>

        <!-- 4. Everyday Hook / Real World Context -->
        ${node.hook ? `
          <div style="font-size:0.82rem; color:#64748b; margin-bottom:12px; display:flex; align-items:flex-start; gap:6px;">
            <span style="font-size:0.9rem;">🌍</span>
            <span><strong>Real-World Application:</strong> ${node.hook}</span>
          </div>
        ` : ''}

        <!-- Lessons Accordion -->
        ${hasLessons ? `
          <div style="border-top:1px solid #f1f5f9; padding-top:10px; margin-top:8px;">
            <button type="button" class="toggle-lessons-btn" data-urn="${node.urn}" style="background:none; border:none; font-size:0.8rem; font-weight:700; color:#0369a1; cursor:pointer; padding:0; display:inline-flex; align-items:center; gap:4px;">
              <span>${isExpanded ? '▼' : '▶'} View ${node.lessons.length} Constituent Oak Lessons</span>
            </button>

            ${isExpanded ? `
              <div style="margin-top:10px; padding:10px 14px; background:#f8fafc; border-radius:8px; border:1px solid #e2e8f0;">
                <div style="font-size:0.74rem; font-weight:800; color:#64748b; text-transform:uppercase; margin-bottom:8px;">
                  Oak National Curriculum Lesson Sequence:
                </div>
                <div style="display:flex; flex-direction:column; gap:6px;">
                  ${node.lessons.map(l => `
                    <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.82rem; color:#1e293b; padding:4px 0; border-bottom:1px dashed #e2e8f0;">
                      <span style="font-weight:600;">${l.title}</span>
                      <span style="font-size:0.72rem; color:#64748b;">Lesson ${l.lessonNumber || '-'}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        ` : ''}
      </article>
    `;
  }

  function renderSimulatorsShowcase(): string {
    const featuredIds = getSiteConfig().home?.stage?.featuredIds || [];
    const featuredRank = new Map<string, number>(featuredIds.map((id, i) => [id, i]));
    const catalogMeta = new Map(
      (getCartridgeCatalogManifest().cartridges || []).map((c) => [c.id, c])
    );

    const seen = new Set<string>();
    const allPlayable = [
      ...getExternalCatalogScenes(),
      ...PRESET_OPTIONS.filter((p) => p.isPlayableScene && p.isCore),
    ].filter((p) => {
      if (!p || !p.id || seen.has(p.id)) return false;
      seen.add(p.id);
      return true;
    }).sort((a, b) => {
      const ra = featuredRank.has(a.id) ? featuredRank.get(a.id)! : 9999;
      const rb = featuredRank.has(b.id) ? featuredRank.get(b.id)! : 9999;
      if (ra !== rb) return ra - rb;
      return (a.label || a.id).localeCompare(b.label || b.id);
    });

    return `
      <section style="margin-bottom:3rem;">
        <div style="background:linear-gradient(135deg, #0f172a 0%, #1e293b 100%); border-radius:16px; padding:2rem; color:#ffffff; margin-bottom:2rem; border:1px solid #334155;">
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:6px;">
            <span style="font-size:1.6rem;">🎮</span>
            <span style="font-size:0.76rem; font-weight:800; color:#38bdf8; text-transform:uppercase; letter-spacing:0.05em;">
              Hands-On Classroom Models &bull; ${allPlayable.length} Live Cartridges &bull; 100% Offline
            </span>
          </div>
          <h2 style="font-size:1.85rem; font-weight:800; color:#ffffff; margin:0 0 8px 0;">
            Interactive Curriculum Labs &amp; Simulators
          </h2>
          <p style="font-size:0.96rem; color:#cbd5e1; max-width:800px; margin:0 0 1.5rem 0; line-height:1.6;">
            Every playable cartridge from the live manifest appears here automatically—science benches, power grids, maths manipulatives, decodable books, languages, and faith walkthroughs.
          </p>

          <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:1.25rem;">
            ${allPlayable.map((preset) => {
              const meta = catalogMeta.get(preset.id);
              const icon = meta?.icon || (preset.type === 'App' ? '💻' : preset.type === 'Slide' ? '📖' : '⚡');
              const desc = meta?.desc || `${preset.subject || 'Curriculum'} interactive cartridge (${preset.stage || 'All Stages'}).`;
              return `
              <div style="background:#090d16; border:1px solid #1e293b; border-radius:12px; padding:1.25rem; display:flex; flex-direction:column; justify-content:space-between;">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <span style="font-size:1.4rem;">${escapeHtml(icon)}</span>
                    <span style="font-size:0.68rem; background:#1e293b; color:#38bdf8; padding:2px 8px; border-radius:4px; font-weight:700;">
                      ${escapeHtml(preset.type || 'Sim')} &bull; Interactive
                    </span>
                  </div>
                  <h3 style="font-size:1.05rem; font-weight:800; color:#f8fafc; margin:0 0 6px 0;">
                    ${escapeHtml(preset.label)}
                  </h3>
                  <div style="font-size:0.75rem; color:#94a3b8; margin-bottom:8px;">
                    ${escapeHtml(preset.stage || 'CURRICULUM')} &bull; ${escapeHtml(preset.subject || 'General')}
                  </div>
                  <p style="font-size:0.8rem; color:#94a3b8; line-height:1.4; margin:0 0 12px 0;">
                    ${escapeHtml(desc.slice(0, 120))}${desc.length > 120 ? '...' : ''}
                  </p>
                </div>
                <a href="${base}player?preset=${encodeURIComponent(preset.id)}" style="display:block; text-align:center; padding:8px 12px; border-radius:6px; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.82rem; text-decoration:none;">
                  Open Interactive Lab &rarr;
                </a>
              </div>
            `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderConstellation(): string {
    return `
      <!-- Topic Prerequisite Map View -->
      <section style="background:#090d16; border:1px solid #1e293b; border-radius:16px; padding:2rem; color:#ffffff; margin-bottom:2rem; box-shadow:0 8px 30px rgba(0,0,0,0.3);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:8px;">
          <div>
            <span style="font-size:0.75rem; font-weight:800; color:#38bdf8; text-transform:uppercase; letter-spacing:0.05em;">How Subjects Connect Across Key Stages</span>
            <h2 style="font-size:1.6rem; font-weight:800; margin:2px 0 0;">Curriculum Topic Map</h2>
          </div>
          <span style="font-size:0.75rem; background:#1e293b; color:#34d399; padding:4px 10px; border-radius:999px; font-weight:700;">
            Available 100% Offline
          </span>
        </div>
        <p style="font-size:0.92rem; color:#94a3b8; line-height:1.6; margin:0 0 1.75rem 0; max-width:820px;">
          School topics build on one another across years. See how primary foundations in fractions, forces, and faith lead into GCSE physics, chemistry, and theology.
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:1.25rem;">
          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#38bdf8; font-weight:800; margin-bottom:4px;">MATHEMATICS FOUNDATION</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Fractions &amp; Proportions</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Primary unit fractions $\rightarrow$ Decimal equivalents $\rightarrow$ Ratios &amp; Rates $\rightarrow$ Linear equations &amp; Probability.
            </p>
            <a href="${base}player?preset=fractions" style="font-size:0.8rem; color:#38bdf8; font-weight:700; text-decoration:none;">
              Open Fraction Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#34d399; font-weight:800; margin-bottom:4px;">PHYSICAL SCIENCES</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Kinetic Gas &amp; Thermodynamics</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              States of matter (solid/liquid/gas) $\rightarrow$ Particle collision pressure $\rightarrow$ Boyle's &amp; Charles' Laws $\rightarrow$ Thermal equilibrium.
            </p>
            <a href="${base}player?preset=kinetic-gas" style="font-size:0.8rem; color:#34d399; font-weight:700; text-decoration:none;">
              Open Gas Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#fbbf24; font-weight:800; margin-bottom:4px;">GEOMETRIC REASONING</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Pythagoras' Theorem</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Right-angle triangles $\rightarrow$ Square area equivalence ($a^2+b^2=c^2$) $\rightarrow$ Trigonometry $\rightarrow$ 3D Vector displacement.
            </p>
            <a href="${base}player?preset=pythagoras" style="font-size:0.8rem; color:#fbbf24; font-weight:700; text-decoration:none;">
              Open Pythagoras Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#f472b6; font-weight:800; margin-bottom:4px;">ELECTRICAL PHYSICS</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">Circuits &amp; Ohm's Law</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Electron drift charge $\rightarrow$ Series/Parallel current $\rightarrow$ Voltage potential $\rightarrow$ Ohm's resistance ($V = I \times R$).
            </p>
            <a href="${base}player?preset=electric-circuits" style="font-size:0.8rem; color:#f472b6; font-weight:700; text-decoration:none;">
              Open Circuit Sim &rarr;
            </a>
          </div>

          <div style="background:#0f172a; border:1px solid #334155; border-radius:12px; padding:1.25rem;">
            <div style="font-size:0.72rem; color:#a78bfa; font-weight:800; margin-bottom:4px;">SACRED THEOLOGY &amp; WORSHIP</div>
            <h3 style="font-size:1.1rem; color:#f8fafc; margin:0 0 8px 0;">The Liturgy &amp; Eucharist</h3>
            <p style="font-size:0.82rem; color:#94a3b8; margin:0 0 12px 0; line-height:1.4;">
              Sacred Architecture $\rightarrow$ Table of the Word &amp; Table of Eucharist $\rightarrow$ 7 Sacraments $\rightarrow$ Catholic Social Teaching.
            </p>
            <a href="${base}player?preset=church-tour" style="font-size:0.8rem; color:#a78bfa; font-weight:700; text-decoration:none;">
              Open Church Tour &rarr;
            </a>
          </div>
        </div>
      </section>
    `;
  }

  function renderView() {
    const filteredRoutes = getFilteredRoutes();

    container.innerHTML = `
      ${renderHeader()}
      ${activeTab === 'constellation' ? renderConstellation() :
        activeTab === 'simulators' ? renderSimulatorsShowcase() : `
          ${renderFilterControls(filteredRoutes.length)}
          <div id="learning-zone-units-list">
            ${filteredRoutes.length > 0 ? 
              filteredRoutes.map(renderUnitCard).join('') : `
              <div style="text-align:center; padding:3rem 1rem; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px;">
                <div style="font-size:2rem; margin-bottom:0.5rem;">🔍</div>
                <h3 style="font-size:1.1rem; font-weight:700; color:#0f172a; margin:0 0 6px 0;">No curriculum units found</h3>
                <p style="font-size:0.86rem; color:#64748b; margin:0 0 1rem 0;">
                  No topics match your current filter selection. Try clearing your search or picking 'All' Key Stages.
                </p>
                <button type="button" id="empty-reset-btn" style="padding:6px 14px; border-radius:6px; background:#0369a1; color:#fff; border:none; font-weight:700; font-size:0.82rem; cursor:pointer;">
                  Clear All Filters
                </button>
              </div>
            `}
          </div>
        `}
    `;

    // Bind Tab buttons
    container.querySelector('#tab-btn-curriculum')?.addEventListener('click', () => {
      activeTab = 'curriculum';
      renderView();
    });
    container.querySelector('#tab-btn-simulators')?.addEventListener('click', () => {
      activeTab = 'simulators';
      renderView();
    });
    container.querySelector('#tab-btn-constellation')?.addEventListener('click', () => {
      activeTab = 'constellation';
      renderView();
    });

    // Bind Filter Controls
    const stageSelect = container.querySelector('#filter-stage-select') as HTMLSelectElement | null;
    stageSelect?.addEventListener('change', () => {
      selectedStage = stageSelect.value;
      renderView();
    });

    const subjectSelect = container.querySelector('#filter-subject-select') as HTMLSelectElement | null;
    subjectSelect?.addEventListener('change', () => {
      selectedSubject = subjectSelect.value;
      renderView();
    });

    const simOnlyCheckbox = container.querySelector('#filter-sim-only') as HTMLInputElement | null;
    simOnlyCheckbox?.addEventListener('change', () => {
      filterSimOnly = simOnlyCheckbox.checked;
      renderView();
    });

    const searchInput = container.querySelector('#filter-search-input') as HTMLInputElement | null;
    searchInput?.addEventListener('input', () => {
      searchQuery = searchInput.value;
      // Debounce or immediate re-render
      renderView();
      // Keep cursor focus
      const newInput = container.querySelector('#filter-search-input') as HTMLInputElement | null;
      if (newInput) {
        newInput.focus();
        newInput.setSelectionRange(searchQuery.length, searchQuery.length);
      }
    });

    container.querySelector('#clear-search-btn')?.addEventListener('click', () => {
      searchQuery = '';
      renderView();
    });

    const resetFilters = () => {
      selectedStage = 'All';
      selectedSubject = 'All';
      searchQuery = '';
      filterSimOnly = false;
      renderView();
    };
    container.querySelector('#reset-filters-btn')?.addEventListener('click', resetFilters);
    container.querySelector('#empty-reset-btn')?.addEventListener('click', resetFilters);

    // Bind Listen buttons
    container.querySelectorAll('.speak-axiom-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const axiom = decodeURIComponent(btn.getAttribute('data-axiom') || '');
        speakAxiom(axiom);
      });
    });

    // Bind Lesson accordion toggles
    container.querySelectorAll('.toggle-lessons-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const urn = btn.getAttribute('data-urn');
        if (!urn) return;
        if (expandedLessonUrns.has(urn)) {
          expandedLessonUrns.delete(urn);
        } else {
          expandedLessonUrns.add(urn);
        }
        renderView();
      });
    });
  }

  const onMeshUpdated = () => {
    if (!container.isConnected) {
      window.removeEventListener('curriculum_mesh_updated', onMeshUpdated);
      return;
    }
    if (rawStage && rawStage !== 'All') {
      const hasMatch = ALL_CURRICULUM_ROUTES.some((r) => r.stageTitle === rawStage);
      if (hasMatch) selectedStage = rawStage;
    }
    renderView();
  };
  window.addEventListener('curriculum_mesh_updated', onMeshUpdated);

  void initCurriculumPackStore().then(() => {
    refreshCustomPacksInMesh();
  });

  renderView();
  return container;
}

export default renderLearningZonePage;
