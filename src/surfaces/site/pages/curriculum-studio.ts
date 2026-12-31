// src/pages/curriculum-studio.ts
/**
 * Curriculum & Lesson Author Studio — Slim Coordinator Shell
 *
 * Each of the 3 studio workspaces (`generator`, `overseas`, `packager`) is strictly
 * lazy-loaded on tab activation so heavy dependencies (`AiLessonGeneratorPane` +
 * `skillCartridgeCompilers`, `overseasCurriculumPresets`, and `localCartridgeBuilder`
 * + `astBytecode` + `EverymanBios`) add 0 KB until opened.
 */
import { getBaseUrl } from '../../../utils/url';
import { wireAccessibleTablist, syncTablistRovingTabindex } from '../../../utils/accessibleTablist';

type StudioTabKey = 'generator' | 'overseas' | 'packager';

export function renderCurriculumStudioPage(): HTMLElement {
  const base = getBaseUrl();
  const container = document.createElement('div');
  container.className = 'curriculum-studio-stage';
  container.style.cssText = 'max-width: 1160px; margin: 0 auto; padding: 2rem 1rem 4rem; color: #0f172a;';

  const urlParams = new URLSearchParams(window.location.search);
  const rawTab = (urlParams.get('tab') || '').toLowerCase();
  const pathLower = window.location.pathname.toLowerCase();
  let activeStudioTab: StudioTabKey =
    rawTab === 'packager' || rawTab === 'astb' || rawTab === 'duo'
      ? 'packager'
      : rawTab === 'overseas' ||
          rawTab === 'import' ||
          pathLower.includes('overseas') ||
          pathLower.includes('import') ||
          pathLower.includes('international')
        ? 'overseas'
        : 'generator';

  const mountedTabs = new Set<StudioTabKey>();
  const loadingTabs = new Set<StudioTabKey>();

  container.innerHTML = `
    <!-- Header -->
    <div style="margin-bottom: 1.5rem;">
      <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
        <a href="${base}" style="font-size:0.84rem; color:#475569; text-decoration:none; font-weight:600;">&larr; Home</a>
        <span style="color:#cbd5e1;" aria-hidden="true">/</span>
        <span style="font-size:0.84rem; color:#0369a1; font-weight:700;">🌍 Curriculum &amp; Lesson Author Studio</span>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div>
          <h1 style="font-size:2rem; font-weight:900; color:#0f172a; margin:0 0 6px 0; letter-spacing:-0.02em;">
            Build Your Own Curriculum — No-Limits Studio
          </h1>
          <p style="font-size:0.95rem; color:#475569; margin:0; max-width:780px; line-height:1.55;">
            This site has no fixed ceiling. Draft brand-new lessons with on-device AI, plug in any school or national syllabus (CSV, JSON, or Ministry packs), compile paired <code>.ast + .svg</code> simulations into offline <code>.astb</code> cartridges, or rescue retired Flash <code>.swf</code> modules—everything integrates straight into your Learning Zone, Practice Arena, and Player.
          </p>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <a href="${base}learning-zone" style="padding:10px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.84rem; text-decoration:none;">
            📖 Learning Zone
          </a>
          <a href="${base}player?import=swf" style="padding:10px 14px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-weight:700; font-size:0.84rem; text-decoration:none;">
            ⚡ Lift Flash (.swf)
          </a>
          <a href="${base}player" style="padding:10px 16px; border-radius:8px; background:#0369a1; color:#ffffff; font-weight:800; font-size:0.84rem; text-decoration:none;">
            ▶ Interactive Player &rarr;
          </a>
        </div>
      </div>

      <!-- 4-Way Unlimited Expansion Guide -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-top:1.15rem;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#0369a1; text-transform:uppercase; letter-spacing:0.04em;">1 · Draft Any Lesson</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Generate interactive labs &amp; quizzes offline with Gemini Nano or Eco templates.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#047857; text-transform:uppercase; letter-spacing:0.04em;">2 · Plug In Any Syllabus</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Import your school CSV/JSON or 1-click national syllabi directly into Practice Arena.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#6d28d9; text-transform:uppercase; letter-spacing:0.04em;">3 · Package Custom Labs</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Compile <code>.ast + .svg</code> folders into fast offline <code>.astb</code> cartridges.</div>
        </div>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
          <div style="font-size:0.74rem; font-weight:800; color:#b45309; text-transform:uppercase; letter-spacing:0.04em;">4 · Share With Zero Wi-Fi</div>
          <div style="font-size:0.8rem; color:#334155; margin-top:3px; line-height:1.4;">Push custom packs to pupil devices via <a href="${base}teacher-beacon" style="color:#0369a1; font-weight:700;">Classroom Beacon</a> or external catalogs.</div>
        </div>
      </div>

      <!-- Studio Mode Tabs (WAI-ARIA Tablist + D-Pad Roving Tabindex) -->
      <div id="curriculum-studio-tablist" role="tablist" aria-label="Curriculum Studio workspaces" style="display:flex; gap:8px; flex-wrap:wrap; margin-top:1.15rem; border-bottom:1px solid #e2e8f0; padding-bottom:12px;">
        <button type="button" role="tab" id="studio-tab-generator" aria-controls="studio-pane-generator" aria-selected="false" tabindex="-1" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          ⚡ AI Lesson Generator (Nano / Eco)
        </button>
        <button type="button" role="tab" id="studio-tab-overseas" aria-controls="studio-pane-overseas" aria-selected="false" tabindex="-1" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          🌍 Overseas &amp; Custom Curriculums (CSV / JSON / Ministry Packs)
        </button>
        <button type="button" role="tab" id="studio-tab-packager" aria-controls="studio-pane-packager" aria-selected="false" tabindex="-1" style="padding:9px 18px; border-radius:8px; font-weight:800; font-size:0.86rem; cursor:pointer; border:1px solid #cbd5e1; background:#ffffff; color:#334155;">
          🧩 Interactive Lab Packager (.ast + .svg &rarr; .astb)
        </button>
      </div>
    </div>

    <div id="studio-pane-generator" role="tabpanel" aria-labelledby="studio-tab-generator" hidden></div>
    <div id="studio-pane-overseas" role="tabpanel" aria-labelledby="studio-tab-overseas" hidden></div>
    <div id="studio-pane-packager" role="tabpanel" aria-labelledby="studio-tab-packager" hidden></div>
  `;

  const tablistEl = container.querySelector('#curriculum-studio-tablist') as HTMLElement;
  const tabBtnGenerator = container.querySelector('#studio-tab-generator') as HTMLButtonElement;
  const tabBtnOverseas = container.querySelector('#studio-tab-overseas') as HTMLButtonElement;
  const tabBtnPackager = container.querySelector('#studio-tab-packager') as HTMLButtonElement;
  const paneGenerator = container.querySelector('#studio-pane-generator') as HTMLElement;
  const paneOverseas = container.querySelector('#studio-pane-overseas') as HTMLElement;
  const panePackager = container.querySelector('#studio-pane-packager') as HTMLElement;

  const ensureTabMounted = (tab: StudioTabKey) => {
    if (mountedTabs.has(tab) || loadingTabs.has(tab)) return;
    loadingTabs.add(tab);

    if (tab === 'generator') {
      paneGenerator.innerHTML = `<div role="status" style="padding:1.25rem; color:#475569; font-size:0.88rem;">Loading AI Lesson Generator…</div>`;
      void import('../../../components/AiLessonGeneratorPane')
        .then(({ createAiLessonGeneratorPane }) => {
          paneGenerator.innerHTML = '';
          paneGenerator.appendChild(createAiLessonGeneratorPane());
          mountedTabs.add('generator');
        })
        .catch((err) => {
          paneGenerator.innerHTML = `<div role="alert" style="padding:1rem; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:8px;"><span data-error-text></span></div>`;
          const errorText = err instanceof Error ? err.message : String(err ?? 'Unknown error');
          const errorEl = paneGenerator.querySelector<HTMLElement>('[data-error-text]');
          if (errorEl) errorEl.textContent = `Could not load AI Lesson Generator: ${errorText}`;
        })
        .finally(() => loadingTabs.delete('generator'));
      return;
    }

    if (tab === 'overseas') {
      paneOverseas.innerHTML = `<div role="status" style="padding:1.25rem; color:#475569; font-size:0.88rem;">Loading Overseas &amp; Custom Curriculum tools…</div>`;
      void import('../components/curriculum-studio/overseasTabPane')
        .then(({ mountOverseasTabPane }) => {
          mountOverseasTabPane(paneOverseas, base);
          mountedTabs.add('overseas');
        })
        .catch((err) => {
          paneOverseas.innerHTML = `<div role="alert" style="padding:1rem; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:8px;"><span data-error-text></span></div>`;
          const errorText = err instanceof Error ? err.message : String(err ?? 'Unknown error');
          const errorEl = paneOverseas.querySelector<HTMLElement>('[data-error-text]');
          if (errorEl) errorEl.textContent = `Could not load Overseas Curriculums tab: ${errorText}`;
        })
        .finally(() => loadingTabs.delete('overseas'));
      return;
    }

    panePackager.innerHTML = `<div role="status" style="padding:1.25rem; color:#475569; font-size:0.88rem;">Loading Offline Lab Packager &amp; 448 KiB WASM Inspector…</div>`;
    void import('../components/curriculum-studio/packagerTabPane')
      .then(({ mountPackagerTabPane }) => {
        mountPackagerTabPane(panePackager, base);
        mountedTabs.add('packager');
      })
      .catch((err) => {
        panePackager.innerHTML = `<div role="alert" style="padding:1rem; color:#991b1b; background:#fef2f2; border:1px solid #fecaca; border-radius:8px;"><span data-error-text></span></div>`;
        const errorText = err instanceof Error ? err.message : String(err ?? 'Unknown error');
        const errorEl = panePackager.querySelector<HTMLElement>('[data-error-text]');
        if (errorEl) errorEl.textContent = `Could not load Lab Packager tab: ${errorText}`;
      })
      .finally(() => loadingTabs.delete('packager'));
  };

  const applyStudioTab = (tab: StudioTabKey, pushQuery = false) => {
    activeStudioTab = tab;
    paneGenerator.hidden = tab !== 'generator';
    paneOverseas.hidden = tab !== 'overseas';
    panePackager.hidden = tab !== 'packager';

    const tabs: Array<[HTMLButtonElement, StudioTabKey]> = [
      [tabBtnGenerator, 'generator'],
      [tabBtnOverseas, 'overseas'],
      [tabBtnPackager, 'packager'],
    ];
    for (const [btn, key] of tabs) {
      const isAct = tab === key;
      btn.setAttribute('aria-selected', String(isAct));
      btn.style.background = isAct ? '#0369a1' : '#ffffff';
      btn.style.color = isAct ? '#ffffff' : '#334155';
      btn.style.borderColor = isAct ? '#0369a1' : '#cbd5e1';
    }
    syncTablistRovingTabindex(tablistEl);
    ensureTabMounted(tab);

    if (pushQuery) {
      const nextUrl = `${window.location.pathname}?tab=${tab}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  tabBtnGenerator.onclick = () => applyStudioTab('generator', true);
  tabBtnOverseas.onclick = () => applyStudioTab('overseas', true);
  tabBtnPackager.onclick = () => applyStudioTab('packager', true);

  wireAccessibleTablist(tablistEl, { orientation: 'horizontal' });
  applyStudioTab(activeStudioTab, false);

  return container;
}

export default renderCurriculumStudioPage;
