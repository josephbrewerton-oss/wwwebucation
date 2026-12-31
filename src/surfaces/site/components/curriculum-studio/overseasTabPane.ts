// src/components/curriculum-studio/overseasTabPane.ts
/**
 * Lazy-loaded Tab 1 for Curriculum Studio:
 * Overseas Ministry Packs, CSV/JSON Importer & Quick Teacher Topic Anchor Builder.
 * Split into its own chunk so `/curriculum-studio` doesn't load 38 KB of presets
 * until the user opens the Overseas & Custom Curriculums tab.
 */

import {
  initCurriculumPackStore,
  getInstalledCurriculumPacks,
  saveCurriculumPack,
  removeCurriculumPack,
  type CustomCurriculumPack,
} from '../../services/curriculumPackStore';
import {
  saveAxiomAnchorTopic,
  deleteAxiomAnchorTopic,
  generateSampleCsvTemplate,
  generateSampleJsonTemplate,
  parseCsvToCurriculumPack,
  PRESET_OVERSEAS_PACKS,
} from '../../services/overseasCurriculumPresets';
import { refreshCustomPacksInMesh } from '../../curriculum/curriculumMesh';

const COUNTRY_FLAG_MAP: Record<string, string> = {
  Kenya: '🇰🇪',
  India: '🇮🇳',
  Ghana: '🇬🇭',
  Philippines: '🇵🇭',
};

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 500);
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function mountOverseasTabPane(host: HTMLElement, base: string): void {
  const defaultMsg =
    'Install 1-click overseas Ministry packs (Kenya, India, Ghana, Philippines) or import your own school CSV / JSON syllabus — 100% offline in IndexedDB.';

  host.innerHTML = `
      <div id="overseas-status-banner" role="status" aria-live="polite" style="background:#f0f9ff; border:1px solid #bae6fd; color:#075985; border-radius:10px; padding:10px 14px; font-size:0.84rem; font-weight:600; margin-bottom:1.5rem; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
        <span id="overseas-status-text">${escapeHtml(defaultMsg)}</span>
        <span style="font-size:0.74rem; font-weight:800; color:#065f46; background:#ecfdf5; border:1px solid #a7f3d0; padding:2px 8px; border-radius:999px;">
          Zero Cloud &bull; IndexedDB Persistent
        </span>
      </div>

      <!-- 1. One-Click Overseas Ministry Preset Packs -->
      <section style="margin-bottom:1.75rem;">
        <div style="display:flex; justify-content:space-between; align-items:baseline; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <div>
            <span style="font-size:0.72rem; font-weight:800; letter-spacing:0.06em; color:#0369a1; text-transform:uppercase;">
              One-Click International Syllabi
            </span>
            <h2 style="font-size:1.25rem; font-weight:800; color:#0f172a; margin:2px 0 0 0;">
              🌍 Overseas Ministry Curriculum Packs
            </h2>
          </div>
          <button type="button" id="btn-install-all-overseas" style="padding:7px 14px; border-radius:8px; border:1px solid #0369a1; background:#f0f9ff; color:#0369a1; font-weight:700; font-size:0.8rem; cursor:pointer;">
            ⬇️ Install All 4 Ministry Packs
          </button>
        </div>

        <div id="overseas-presets-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(265px, 1fr)); gap:14px;"></div>
      </section>

      <!-- 2. CSV / JSON Pack Importer + Teacher Axiom Anchor Author -->
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:16px; margin-bottom:1.75rem;">
        <!-- Left Card: CSV & JSON Importer -->
        <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#065f46; text-transform:uppercase;">
            Spreadsheet &amp; Schema Importer
          </span>
          <h2 style="font-size:1.15rem; font-weight:800; margin:2px 0 6px 0; color:#0f172a;">
            📄 Import School / Ministry CSV or JSON Pack
          </h2>
          <p style="font-size:0.84rem; color:#475569; margin:0 0 12px 0; line-height:1.45;">
            Upload a spreadsheet (<code>.csv</code>) or structured curriculum pack (<code>.json</code>) to add local grades, regional subjects, lessons, and misconception drills into the Learning Zone and Practice Lab.
          </p>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:10px;">
            <div>
              <label for="inp-pack-title" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:3px;">Pack Title (for CSV)</label>
              <input id="inp-pack-title" type="text" placeholder="e.g. Diocese Grade 7 Science" style="width:100%; box-sizing:border-box; padding:7px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; background:#ffffff;" />
            </div>
            <div>
              <label for="inp-pack-country" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:3px;">Country / Region</label>
              <input id="inp-pack-country" type="text" placeholder="e.g. Uganda / Nigeria / Parish" style="width:100%; box-sizing:border-box; padding:7px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; background:#ffffff;" />
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <label for="inp-pack-ministry" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:3px;">Ministry / Curriculum Board / Author</label>
            <input id="inp-pack-ministry" type="text" placeholder="e.g. NCDC / WAEC / Science Department" style="width:100%; box-sizing:border-box; padding:7px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; background:#ffffff;" />
          </div>

          <div id="overseas-file-dropzone" role="button" tabindex="0" aria-label="Drop or browse a CSV or JSON curriculum file" style="border:2px dashed #64748b; border-radius:10px; padding:18px 14px; text-align:center; background:#f8fafc; cursor:pointer;">
            <div style="font-size:1.35rem; margin-bottom:3px;" aria-hidden="true">📥</div>
            <div style="font-weight:700; font-size:0.86rem; color:#0f172a;">Drop a .csv or .json curriculum file here</div>
            <div style="font-size:0.76rem; color:#475569; margin-top:3px;">or press Enter / click to browse local device files</div>
            <input type="file" id="input-overseas-pack-file" accept=".csv,.json,text/csv,application/json" style="display:none;" />
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
            <button type="button" id="btn-dl-sample-csv" style="padding:6px 11px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.76rem; cursor:pointer;">
              ⬇ Sample CSV Template
            </button>
            <button type="button" id="btn-dl-sample-json" style="padding:6px 11px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.76rem; cursor:pointer;">
              ⬇ Sample JSON Template
            </button>
          </div>
        </section>

        <!-- Right Card: Quick Teacher Axiom + Misconception Trap Author -->
        <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
          <span style="font-size:0.7rem; font-weight:800; letter-spacing:0.06em; color:#7c3aed; text-transform:uppercase;">
            Backward-Design Topic Builder
          </span>
          <h2 style="font-size:1.15rem; font-weight:800; margin:2px 0 6px 0; color:#0f172a;">
            ✍️ Quick Teacher Topic Anchor
          </h2>
          <p style="font-size:0.84rem; color:#475569; margin:0 0 10px 0; line-height:1.45;">
            Enter a Grade/Stage, Subject, Core Rule, and Common Misconception to auto-generate offline diagnostic practice questions immediately.
          </p>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <div>
              <label for="inp-anchor-stage" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Stage / Grade *</label>
              <input id="inp-anchor-stage" type="text" value="Grade 7 (JSS)" style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
            </div>
            <div>
              <label for="inp-anchor-subject" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Subject *</label>
              <input id="inp-anchor-subject" type="text" placeholder="e.g. Integrated Science" style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
            </div>
          </div>
          <div style="margin-bottom:8px;">
            <label for="inp-anchor-topic" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Topic / Lesson Title *</label>
            <input id="inp-anchor-topic" type="text" placeholder="e.g. Rainwater Harvesting & Filtration" style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
          </div>
          <div style="margin-bottom:8px;">
            <label for="inp-anchor-axiom" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Core Curriculum Rule (Axiom) *</label>
            <textarea id="inp-anchor-axiom" rows="2" placeholder="e.g. First-flush diverters discard contaminated initial roof runoff before storing clean rainwater." style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a; font-family:inherit;"></textarea>
          </div>
          <div style="margin-bottom:10px;">
            <label for="inp-anchor-trap" style="display:block; font-size:0.75rem; font-weight:700; color:#334155; margin-bottom:2px;">Common Pupil Misconception (Trap) *</label>
            <input id="inp-anchor-trap" type="text" placeholder="e.g. Assuming clear roof runoff is automatically free of dissolved bird or dust pathogens." style="width:100%; box-sizing:border-box; padding:6px 10px; font-size:0.82rem; border-radius:7px; border:1px solid #cbd5e1; color:#0f172a;" />
          </div>
          <button type="button" id="btn-save-anchor-topic" style="width:100%; padding:9px 14px; border-radius:8px; border:none; background:#0f172a; color:#ffffff; font-weight:700; font-size:0.82rem; cursor:pointer;">
            ➕ Save Topic &amp; Generate Diagnostic Questions
          </button>
        </section>
      </div>

      <!-- 3. Installed Overseas & Custom Packs Manager -->
      <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.35rem; margin-bottom:2rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
          <div>
            <h2 style="font-size:1.15rem; font-weight:800; color:#0f172a; margin:0;">
              📦 Installed Overseas &amp; Custom Curriculum Packs
            </h2>
            <p style="font-size:0.82rem; color:#475569; margin:3px 0 0 0;">
              Installed packs appear automatically in the <strong>Learning Zone</strong>, <strong>Practice Lab</strong>, and <strong>Revision Flashcards</strong>.
            </p>
          </div>
        </div>
        <div id="installed-packs-container"></div>
      </section>
  `;

  const overseasBanner = host.querySelector('#overseas-status-banner') as HTMLElement;
  const overseasStatusText = host.querySelector('#overseas-status-text') as HTMLElement;
  const presetsGrid = host.querySelector('#overseas-presets-grid') as HTMLElement;
  const installedPacksEl = host.querySelector('#installed-packs-container') as HTMLElement;
  const btnInstallAllOverseas = host.querySelector('#btn-install-all-overseas') as HTMLButtonElement;

  const inpPackTitle = host.querySelector('#inp-pack-title') as HTMLInputElement;
  const inpPackCountry = host.querySelector('#inp-pack-country') as HTMLInputElement;
  const inpPackMinistry = host.querySelector('#inp-pack-ministry') as HTMLInputElement;
  const overseasDropzone = host.querySelector('#overseas-file-dropzone') as HTMLElement;
  const inputOverseasFile = host.querySelector('#input-overseas-pack-file') as HTMLInputElement;
  const btnDlSampleCsv = host.querySelector('#btn-dl-sample-csv') as HTMLButtonElement;
  const btnDlSampleJson = host.querySelector('#btn-dl-sample-json') as HTMLButtonElement;

  const inpAnchorStage = host.querySelector('#inp-anchor-stage') as HTMLInputElement;
  const inpAnchorSubject = host.querySelector('#inp-anchor-subject') as HTMLInputElement;
  const inpAnchorTopic = host.querySelector('#inp-anchor-topic') as HTMLInputElement;
  const inpAnchorAxiom = host.querySelector('#inp-anchor-axiom') as HTMLTextAreaElement;
  const inpAnchorTrap = host.querySelector('#inp-anchor-trap') as HTMLInputElement;
  const btnSaveAnchor = host.querySelector('#btn-save-anchor-topic') as HTMLButtonElement;

  const setOverseasStatus = (msg: string, isErr = false) => {
    overseasStatusText.textContent = msg;
    if (isErr) {
      overseasBanner.style.background = '#fef2f2';
      overseasBanner.style.borderColor = '#fecaca';
      overseasBanner.style.color = '#991b1b';
    } else {
      overseasBanner.style.background = '#f0f9ff';
      overseasBanner.style.borderColor = '#bae6fd';
      overseasBanner.style.color = '#075985';
    }
  };

  const getFirstStageTitle = (pack: CustomCurriculumPack): string => {
    const firstStage = Object.values(pack.stages || {})[0];
    if (firstStage?.title) return firstStage.title;
    if (pack.lessons?.[0]?.stageTitle) return pack.lessons[0].stageTitle;
    return 'All';
  };

  const renderOverseasUI = () => {
    const installed = getInstalledCurriculumPacks();
    const installedIds = new Set(installed.map((p) => p.id));

    presetsGrid.innerHTML = PRESET_OVERSEAS_PACKS.map((preset) => {
      const isInstalled = installedIds.has(preset.id);
      const flag = COUNTRY_FLAG_MAP[preset.countryOrRegion] || '🌍';
      const stageList = Object.values(preset.stages || {}).map((s) => s.title);
      const topicCount = Object.values(preset.stages || {}).reduce(
        (acc, st) => acc + (st.subjects || []).reduce((sAcc, sub) => sAcc + (sub.topics?.length || 0), 0),
        0
      );
      const firstStage = getFirstStageTitle(preset);

      return `
        <article style="background:#ffffff; border:1px solid ${isInstalled ? '#86efac' : '#cbd5e1'}; border-radius:12px; padding:1.15rem; display:flex; flex-direction:column; justify-content:space-between; box-shadow:0 2px 6px rgba(15,23,42,0.03);">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:8px;">
              <span style="font-size:0.74rem; font-weight:800; color:#0369a1; background:#e0f2fe; padding:2px 8px; border-radius:999px;">
                ${flag} ${escapeHtml(preset.countryOrRegion)} &bull; v${escapeHtml(preset.version)}
              </span>
              ${
                isInstalled
                  ? `<span style="font-size:0.7rem; font-weight:800; color:#166534; background:#dcfce7; padding:2px 8px; border-radius:999px;">✓ Installed</span>`
                  : `<span style="font-size:0.7rem; font-weight:700; color:#475569;">${topicCount} Units</span>`
              }
            </div>
            <h3 style="font-size:1rem; font-weight:800; color:#0f172a; margin:0 0 4px 0; line-height:1.35;">
              ${escapeHtml(preset.title)}
            </h3>
            <div style="font-size:0.74rem; font-weight:700; color:#475569; margin-bottom:6px;">
              ${escapeHtml(preset.authorOrMinistry)}
            </div>
            <p style="font-size:0.8rem; color:#475569; line-height:1.45; margin:0 0 10px 0;">
              ${escapeHtml(preset.description)}
            </p>
            <div style="display:flex; flex-wrap:wrap; gap:4px; margin-bottom:12px;">
              ${stageList
                .map(
                  (st) =>
                    `<span style="font-size:0.68rem; font-weight:700; background:#f1f5f9; color:#334155; padding:2px 7px; border-radius:5px;">${escapeHtml(st)}</span>`
                )
                .join('')}
            </div>
          </div>

          <div style="display:flex; flex-wrap:wrap; gap:6px; padding-top:8px; border-top:1px solid #f1f5f9;">
            ${
              isInstalled
                ? `
                  <a href="${base}learning-zone?stage=${encodeURIComponent(firstStage)}" style="flex:1; text-align:center; padding:7px 10px; border-radius:7px; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.76rem; text-decoration:none;">
                    📖 Lessons
                  </a>
                  <a href="${base}practice-lab?stage=${encodeURIComponent(firstStage)}" style="flex:1; text-align:center; padding:7px 10px; border-radius:7px; background:#ecfdf5; border:1px solid #a7f3d0; color:#065f46; font-weight:700; font-size:0.76rem; text-decoration:none;">
                    🎯 Drills
                  </a>
                  <button type="button" data-remove-pack="${escapeHtml(preset.id)}" style="padding:7px 10px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#991b1b; font-weight:700; font-size:0.75rem; cursor:pointer;">
                    Remove
                  </button>
                `
                : `
                  <button type="button" data-install-preset="${escapeHtml(preset.id)}" style="width:100%; padding:8px 12px; border-radius:7px; border:none; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.8rem; cursor:pointer;">
                    ⬇️ Install Offline Ministry Pack
                  </button>
                `
            }
          </div>
        </article>
      `;
    }).join('');

    if (installed.length === 0) {
      installedPacksEl.innerHTML = `
        <div style="background:#f8fafc; border:1px dashed #cbd5e1; border-radius:10px; padding:1.5rem; text-align:center; color:#475569; font-size:0.85rem;">
          No overseas or custom packs installed yet. Click <strong>Install Offline Ministry Pack</strong> above or upload a <code>.csv</code> / <code>.json</code> syllabus file.
        </div>
      `;
    } else {
      installedPacksEl.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${installed
            .map((pack) => {
              const flag = COUNTRY_FLAG_MAP[pack.countryOrRegion] || '🌍';
              const firstStage = getFirstStageTitle(pack);
              const qCount = (pack.lessons || []).reduce((acc, l) => acc + (l.questions?.length || 0), 0);
              const isTeacherBank = pack.id === 'teacher-custom-anchors';
              return `
                <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:12px 14px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div>
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="font-size:0.95rem; color:#0f172a;">${flag} ${escapeHtml(pack.title)}</strong>
                        <span style="font-size:0.7rem; font-weight:800; color:#065f46; background:#ecfdf5; border:1px solid #a7f3d0; padding:1px 7px; border-radius:999px;">
                          ${escapeHtml(pack.countryOrRegion)}
                        </span>
                      </div>
                      <div style="font-size:0.78rem; color:#475569; margin-top:2px;">
                        ${escapeHtml(pack.authorOrMinistry)} &bull; <strong>${(pack.lessons || []).length}</strong> lesson(s) &bull; <strong>${qCount}</strong> diagnostic question(s)
                      </div>
                    </div>
                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                      <a href="${base}learning-zone?stage=${encodeURIComponent(firstStage)}" style="padding:6px 11px; border-radius:7px; background:#0369a1; color:#ffffff; font-weight:700; font-size:0.76rem; text-decoration:none;">
                        📖 Learning Zone
                      </a>
                      <a href="${base}practice-lab?stage=${encodeURIComponent(firstStage)}" style="padding:6px 11px; border-radius:7px; border:1px solid #a7f3d0; background:#ecfdf5; color:#065f46; font-weight:700; font-size:0.76rem; text-decoration:none;">
                        🎯 Practice Lab
                      </a>
                      <button type="button" data-export-pack="${escapeHtml(pack.id)}" style="padding:6px 10px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-weight:700; font-size:0.75rem; cursor:pointer;">
                        ⬇ Export .json
                      </button>
                      <button type="button" data-remove-pack="${escapeHtml(pack.id)}" style="padding:6px 10px; border-radius:7px; border:1px solid #fecaca; background:#fef2f2; color:#991b1b; font-weight:700; font-size:0.75rem; cursor:pointer;">
                        🗑 Remove
                      </button>
                    </div>
                  </div>
                  ${
                    isTeacherBank && pack.lessons.length > 0
                      ? `
                        <div style="margin-top:8px; padding-top:8px; border-top:1px dashed #cbd5e1; display:flex; flex-wrap:wrap; gap:6px;">
                          ${pack.lessons
                            .map(
                              (l) => `
                                <span style="display:inline-flex; align-items:center; gap:6px; background:#ffffff; border:1px solid #cbd5e1; border-radius:6px; padding:3px 8px; font-size:0.74rem; color:#0f172a; font-weight:600;">
                                  ${escapeHtml(l.stageTitle)}: ${escapeHtml(l.topicTitle)}
                                  <button type="button" data-del-anchor="${escapeHtml(l.id)}" aria-label="Delete topic ${escapeHtml(l.topicTitle)}" title="Delete topic" style="border:none; background:none; color:#991b1b; font-weight:800; cursor:pointer; padding:0 2px;">✕</button>
                                </span>
                              `
                            )
                            .join('')}
                        </div>
                      `
                      : ''
                  }
                </div>
              `;
            })
            .join('')}
        </div>
      `;
    }

    host.querySelectorAll<HTMLButtonElement>('[data-install-preset]').forEach((btn) => {
      btn.onclick = () => {
        const presetId = btn.dataset.installPreset;
        const preset = PRESET_OVERSEAS_PACKS.find((p) => p.id === presetId);
        if (!preset) return;
        saveCurriculumPack({ ...preset, installedAt: Date.now() });
        refreshCustomPacksInMesh();
        renderOverseasUI();
        setOverseasStatus(`Installed "${preset.title}" (${preset.countryOrRegion}). Ready in Learning Zone & Practice Lab.`);
      };
    });

    host.querySelectorAll<HTMLButtonElement>('[data-remove-pack]').forEach((btn) => {
      btn.onclick = () => {
        const packId = btn.dataset.removePack;
        if (!packId) return;
        removeCurriculumPack(packId);
        refreshCustomPacksInMesh();
        renderOverseasUI();
        setOverseasStatus(`Removed curriculum pack "${packId}" from local IndexedDB.`);
      };
    });

    host.querySelectorAll<HTMLButtonElement>('[data-export-pack]').forEach((btn) => {
      btn.onclick = () => {
        const packId = btn.dataset.exportPack;
        const pack = getInstalledCurriculumPacks().find((p) => p.id === packId);
        if (!pack) return;
        downloadTextFile(`${pack.id}.json`, JSON.stringify(pack, null, 2), 'application/json');
        setOverseasStatus(`Exported "${pack.title}" as ${pack.id}.json.`);
      };
    });

    host.querySelectorAll<HTMLButtonElement>('[data-del-anchor]').forEach((btn) => {
      btn.onclick = () => {
        const lessonId = btn.dataset.delAnchor;
        if (!lessonId) return;
        deleteAxiomAnchorTopic(lessonId);
        refreshCustomPacksInMesh();
        renderOverseasUI();
        setOverseasStatus(`Removed custom topic "${lessonId}" from Teacher Custom Anchor Bank.`);
      };
    });
  };

  btnInstallAllOverseas.onclick = () => {
    for (const preset of PRESET_OVERSEAS_PACKS) {
      saveCurriculumPack({ ...preset, installedAt: Date.now() });
    }
    refreshCustomPacksInMesh();
    renderOverseasUI();
    setOverseasStatus('Installed all 4 Overseas Ministry Packs (Kenya, India, Ghana, Philippines) into offline storage.');
  };

  btnDlSampleCsv.onclick = () => {
    downloadTextFile('sample-overseas-curriculum.csv', generateSampleCsvTemplate(), 'text/csv;charset=utf-8');
    setOverseasStatus('Downloaded starter CSV template (sample-overseas-curriculum.csv).');
  };

  btnDlSampleJson.onclick = () => {
    downloadTextFile('sample-overseas-curriculum.json', generateSampleJsonTemplate(), 'application/json');
    setOverseasStatus('Downloaded starter JSON template (sample-overseas-curriculum.json).');
  };

  const handleOverseasPackFile = async (file: File) => {
    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      let importedPack: CustomCurriculumPack;

      if (lower.endsWith('.json')) {
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object' || (!parsed.stages && !Array.isArray(parsed.lessons))) {
          throw new Error('JSON file must contain "stages" and/or "lessons" fields matching CustomCurriculumPack.');
        }
        const fallbackTitle = inpPackTitle.value.trim() || parsed.title || file.name.replace(/\.json$/i, '');
        importedPack = {
          id: parsed.id || `json-pack-${Date.now()}`,
          title: fallbackTitle,
          countryOrRegion: inpPackCountry.value.trim() || parsed.countryOrRegion || 'International / Custom',
          authorOrMinistry: inpPackMinistry.value.trim() || parsed.authorOrMinistry || 'Imported JSON Pack',
          description: parsed.description || 'Imported custom curriculum JSON pack.',
          version: parsed.version || '1.0.0',
          installedAt: Date.now(),
          stages: parsed.stages || {},
          lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
        };
      } else {
        const cleanName = file.name.replace(/\.csv$/i, '');
        importedPack = parseCsvToCurriculumPack(text, {
          packId: `csv-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
          packTitle: inpPackTitle.value.trim() || `${cleanName} Curriculum Pack`,
          countryOrRegion: inpPackCountry.value.trim() || 'International / Regional',
          authorOrMinistry: inpPackMinistry.value.trim() || 'Ministry / School CSV Import',
        });
      }

      saveCurriculumPack(importedPack);
      refreshCustomPacksInMesh();
      renderOverseasUI();
      setOverseasStatus(
        `Imported "${importedPack.title}" (${importedPack.lessons.length} lesson(s)) — now live in Learning Zone & Practice Lab.`
      );
    } catch (err: any) {
      setOverseasStatus(`Import error: ${err?.message || err}`, true);
    }
  };

  overseasDropzone.onclick = () => inputOverseasFile.click();
  overseasDropzone.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Select' || e.key === 'DPadCenter') {
      e.preventDefault();
      inputOverseasFile.click();
    }
  };
  overseasDropzone.ondragover = (e) => {
    e.preventDefault();
    overseasDropzone.style.borderColor = '#0369a1';
    overseasDropzone.style.background = '#eff6ff';
  };
  overseasDropzone.ondragleave = () => {
    overseasDropzone.style.borderColor = '#64748b';
    overseasDropzone.style.background = '#f8fafc';
  };
  overseasDropzone.ondrop = async (e) => {
    e.preventDefault();
    overseasDropzone.style.borderColor = '#64748b';
    overseasDropzone.style.background = '#f8fafc';
    const file = e.dataTransfer?.files?.[0];
    if (file) await handleOverseasPackFile(file);
  };
  inputOverseasFile.onchange = async () => {
    const file = inputOverseasFile.files?.[0];
    if (file) {
      await handleOverseasPackFile(file);
      inputOverseasFile.value = '';
    }
  };

  btnSaveAnchor.onclick = () => {
    const keyStage = inpAnchorStage.value.trim();
    const subject = inpAnchorSubject.value.trim();
    const topic = inpAnchorTopic.value.trim();
    const axiom = inpAnchorAxiom.value.trim();
    const trap = inpAnchorTrap.value.trim();

    if (!keyStage || !subject || !topic || !axiom || !trap) {
      setOverseasStatus('Please complete Stage/Grade, Subject, Topic Title, Core Rule, and Common Misconception.', true);
      return;
    }

    saveAxiomAnchorTopic({ keyStage, subject, topic, axiom, trap });
    refreshCustomPacksInMesh();
    renderOverseasUI();
    inpAnchorTopic.value = '';
    inpAnchorAxiom.value = '';
    inpAnchorTrap.value = '';
    setOverseasStatus(`Saved custom topic "${topic}" (${keyStage} • ${subject}) with auto-generated diagnostic questions.`);
  };

  renderOverseasUI();
  void initCurriculumPackStore().then(() => {
    if (host.isConnected) {
      refreshCustomPacksInMesh();
      renderOverseasUI();
    }
  });
}
