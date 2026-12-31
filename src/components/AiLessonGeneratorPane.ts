// src/components/AiLessonGeneratorPane.ts
/**
 * Interactive "AI Lesson Cartridge Generator" Pane (Gemini Nano / WebLLM / 0-Watt Eco Mode)
 *
 * Mounted inside `/curriculum-studio` (lazy route chunk -> 0 KB added to initial SPA boot).
 * Lets teachers and students generate guaranteed-valid, zero-JS `.ast` + `.svg` + `.astb`
 * cartridges from a natural-language prompt or pasted word/item list, edit the structured
 * content inline, preview the pure-SVG stage, compile to `.astb` binary in-browser, and
 * launch straight into the Interactive Player offline.
 */

import { getBaseUrl } from '../utils/url';
import { navigate } from '../router';
import {
  generateSkillCartridge,
  parseCustomTeacherLines,
  type GeneratedCartridgeResult,
} from '../engine/nanoCartridgeGenerator';
import {
  compileAnySkillCartridge,
  type SkillCartridgeKind,
  type AnySkillCartridgeSpec,
} from '../surfaces/player/services/skillCartridgeCompilers';
import {
  compileDuoToArtifact,
  mountBuiltArtifactToVault,
  downloadAstbBinary,
  type BuiltCartridgeArtifact,
} from '../surfaces/player/services/localCartridgeBuilder';
import {
  activateAndDownloadNano,
  enableEcoMode,
  getNanoStateSnapshot,
  probeNanoAvailability,
  NANO_STATE_EVENT,
  type NanoStateSnapshot,
} from '../engine/nanoAvailability';

import {
  SKILL_TEMPLATE_CATALOG,
  LOW_LEVEL_SKILLS,
  getSkillTemplateByKind,
  type SkillTemplateDescriptor,
} from '../surfaces/player/services/skillTemplateRegistry';
import { PRIMITIVE_CATALOG } from '../surfaces/player/data/primitiveCatalogue';

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadText(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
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

function specToEditableLines(spec: AnySkillCartridgeSpec): string {
  if (spec.kind === 'slide-deck') {
    return spec.slides
      .map((s) => `${s.heading} | ${s.bullets.join(' ; ')}${s.callout ? ` | ${s.callout}` : ''}`)
      .join('\n');
  }
  if (spec.kind === 'hotspot-diagram') {
    return spec.pins
      .map((p) => `${p.label} | ${p.detail}${p.tag ? ` | ${p.tag}` : ''}`)
      .join('\n');
  }
  if (spec.kind === 'scenario-quiz') {
    return spec.questions
      .map((q) => {
        const opts = q.options.map((o) => `${o.correct ? '*' : ''}${o.label}`).join(' | ');
        return `${q.situation} | ${opts}`;
      })
      .join('\n');
  }
  if (spec.kind === 'crossword') {
    return spec.words.map((w) => `${w.word}: ${w.clue}`).join('\n');
  }
  if (spec.kind === 'drag-bucket') {
    return spec.zones
      .map((z) => {
        const items = spec.items
          .filter((it) => it.group === z.accept)
          .map((it) => it.label)
          .join(', ');
        return `${z.label}: ${items}`;
      })
      .join('\n');
  }
  if (spec.kind === 'drag-order') {
    return spec.items
      .map((it, idx) => `${idx + 1}. ${it.label}${it.hint ? `: ${it.hint}` : ''}`)
      .join('\n');
  }
  if (spec.kind === 'storybook') {
    return spec.pages.map((p) => p.text).join('\n');
  }
  if (spec.kind === 'interactive-map') {
    return spec.regions
      .map((r) =>
        [
          r.code,
          r.name,
          r.capital || '',
          r.group || '',
          r.fact || '',
          r.pop || '',
          r.area || '',
        ]
          .filter((v, idx) => idx < 5 || Boolean(v))
          .join(' | ')
      )
      .join('\n');
  }
  return '';
}

function formatEngineLabel(engine: GeneratedCartridgeResult['engineUsed']): string {
  if (engine === 'chrome-builtin-nano') return '⚡ Chrome Gemini Nano (On-Device)';
  if (engine === 'webgpu-webllm') return '🧠 Local WebLLM (WebGPU)';
  if (engine === 'teacher-custom-list') return '✍️ Teacher Custom List (0 ms)';
  return '🌿 Offline Eco Mode Bank (0 W)';
}

export function createAiLessonGeneratorPane(): HTMLElement {
  const base = getBaseUrl();
  const root = document.createElement('div');

  let selectedKind: SkillCartridgeKind = 'slide-deck';
  let forceEco = false;
  let currentResult: GeneratedCartridgeResult | null = null;
  let currentArtifact: BuiltCartridgeArtifact | null = null;
  let isGenerating = false;

  const getFormatMeta = (): SkillTemplateDescriptor => getSkillTemplateByKind(selectedKind);

  const lowLevelRowsHtml = LOW_LEVEL_SKILLS.map(
    (sk) => `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:6px 8px; border-radius:6px; background:#0f172a; border:1px solid #1e293b;">
        <code style="font-size:0.74rem; color:#7dd3fc;">${escapeHtml(sk.snippet)}</code>
        <span style="font-size:0.72rem; color:#cbd5e1;">${escapeHtml(sk.purpose)}</span>
      </div>`
  ).join('');

  const primitiveRowsHtml = PRIMITIVE_CATALOG.map(
    (p) => `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:5px 8px; border-radius:6px; background:#0f172a; border:1px solid #1e293b;">
        <code style="font-size:0.72rem; color:#34d399;">${escapeHtml(p.snippet)}</code>
        <span style="font-size:0.71rem; color:#cbd5e1;">${escapeHtml(p.icon)} ${escapeHtml(p.label)}</span>
      </div>`
  ).join('');

  root.innerHTML = `
    <!-- Top On-Device AI / Eco Status Bar -->
    <div id="gen-nano-bar" style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:12px 16px; margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <span id="gen-nano-badge" style="font-size:0.78rem; font-weight:800; padding:4px 10px; border-radius:999px; background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0;">
          🌿 0-Watt Offline Eco Mode
        </span>
        <span id="gen-nano-desc" style="font-size:0.82rem; color:#475569;">
          100% private &amp; local. Pick a pre-written skill template &amp; shared vector primitives for 75–85% token savings.
        </span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; font-weight:700; color:#334155; cursor:pointer;">
          <input type="checkbox" id="gen-force-eco" />
          Force Eco Mode (0 W)
        </label>
        <button type="button" id="gen-enable-nano-btn" style="display:none; padding:6px 12px; border-radius:8px; border:1px solid #0284c7; background:#0284c7; color:#ffffff; font-weight:700; font-size:0.78rem; cursor:pointer;">
          ⚡ Enable On-Device Gemini Nano
        </button>
      </div>
    </div>

    <!-- Step 1: Reusable Skill & Template Library Picker -->
    <section style="margin-bottom:1.25rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
        <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0369a1;">
          1. Pick a Pre-Written Skill Template (Consistent Look &amp; Feel • Zero Boilerplate)
        </div>
        <span style="font-size:0.72rem; color:#475569; font-weight:600;">
          Manifest: <code>/manifests/skill-templates.ast</code>
        </span>
      </div>
      <div id="gen-format-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px;"></div>
      <details style="margin-top:10px; background:#f8fafc; border:1px solid #cbd5e1; border-radius:10px; padding:8px 12px;">
        <summary style="font-size:0.78rem; font-weight:800; color:#0f172a; cursor:pointer;">
          🧭 How do I (or AI) know which skill template &amp; shared primitives to use?
        </summary>
        <div style="margin-top:8px; font-size:0.76rem; color:#334155; line-height:1.5;">
          <p style="margin:0 0 8px;">
            Start with one of the templates above whenever your deck fits a briefing, diagram tour, scenario check, crossword, sorting board, SOP sequence, atlas, or guided reader. Every template expands into the same consistent <strong>800×480</strong> visual shell, shared player skill, and lazy-hydrated vector primitives, cutting AI tokens by <strong>75–85%</strong>.
          </p>
          <div style="font-size:0.72rem; font-weight:800; color:#0369a1; text-transform:uppercase; margin-bottom:4px;">
            Composable Low-Level Skills (for custom cartridges)
          </div>
          <div style="display:grid; gap:5px; margin-bottom:10px;">${lowLevelRowsHtml}</div>
          <div style="font-size:0.72rem; font-weight:800; color:#047857; text-transform:uppercase; margin-bottom:4px;">
            19 Shared Empty Vector Primitives (0 KB initial boot · stamped lazily by Lumina Player)
          </div>
          <div style="display:grid; gap:4px; max-height:220px; overflow:auto;">${primitiveRowsHtml}</div>
        </div>
      </details>
    </section>

    <!-- Step 2: Topic Prompt & Optional Custom Content -->
    <section style="background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.25rem; margin-bottom:1.25rem; box-shadow:0 2px 10px rgba(15,23,42,0.04);">
      <div style="font-size:0.74rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#0369a1; margin-bottom:8px;">
        2. Describe Your Topic or Paste Structured Lines
      </div>
      <div style="display:grid; grid-template-columns:1fr 195px auto; gap:10px; align-items:end; margin-bottom:10px;">
        <div>
          <label for="gen-topic-input" style="display:block; font-size:0.78rem; font-weight:700; color:#334155; margin-bottom:4px;">
            Deck / Module Topic or Prompt
          </label>
          <input id="gen-topic-input" type="text" value="Workplace Fire Safety Induction" style="width:100%; box-sizing:border-box; padding:9px 12px; border-radius:8px; border:1px solid #94a3b8; font-size:0.9rem; color:#0f172a; background:#ffffff;" />
        </div>
        <div>
          <label for="gen-stage-select" style="display:block; font-size:0.78rem; font-weight:700; color:#334155; margin-bottom:4px;">
            Audience / Track
          </label>
          <select id="gen-stage-select" style="width:100%; box-sizing:border-box; padding:9px 10px; border-radius:8px; border:1px solid #94a3b8; font-size:0.86rem; color:#0f172a; background:#ffffff;">
            <option value="HEALTH & SAFETY" selected>Health &amp; Safety</option>
            <option value="WORKPLACE / PLC">Workplace / PLC Training</option>
            <option value="ENGINEERING">Engineering / Dev</option>
            <option value="COMPLIANCE">Compliance / GDPR</option>
            <option value="EYFS / KS1">EYFS / KS1</option>
            <option value="KS1 PHONICS">KS1 Phonics</option>
            <option value="KS2">KS2 (Years 3–6)</option>
            <option value="KS3">KS3 (Years 7–9)</option>
            <option value="KS4 / GCSE">KS4 / GCSE</option>
          </select>
        </div>
        <button type="button" id="gen-submit-btn" style="padding:10px 18px; border-radius:8px; border:none; background:#0284c7; color:#ffffff; font-weight:800; font-size:0.88rem; cursor:pointer; white-space:nowrap;">
          ✨ Generate Cartridge
        </button>
      </div>

      <!-- Quick Example Chips -->
      <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
        <span style="font-size:0.74rem; font-weight:700; color:#64748b;">Quick try:</span>
        <div id="gen-example-chips" style="display:flex; gap:6px; flex-wrap:wrap;"></div>
      </div>

      <!-- Optional Direct Teacher List -->
      <details id="gen-custom-details" style="margin-top:8px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:8px 12px;">
        <summary style="font-size:0.8rem; font-weight:700; color:#334155; cursor:pointer;">
          📝 Or paste your own exact words / buckets / steps / sentences (compiles in 0 ms)
        </summary>
        <div style="margin-top:8px;">
          <textarea id="gen-custom-lines" rows="4" style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.82rem; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; color:#0f172a; background:#ffffff;"></textarea>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; gap:8px; flex-wrap:wrap;">
            <span style="font-size:0.74rem; color:#64748b;">Leave blank to let Gemini Nano / Eco Mode generate the content automatically.</span>
            <button type="button" id="gen-clear-custom-btn" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-size:0.74rem; font-weight:700; cursor:pointer;">
              Clear Pasted List
            </button>
          </div>
        </div>
      </details>
    </section>

    <!-- Status / Result Banner -->
    <div id="gen-status-banner" role="status" style="display:none; background:#f0f9ff; border:1px solid #bae6fd; color:#075985; border-radius:10px; padding:10px 14px; font-size:0.84rem; font-weight:600; margin-bottom:1.25rem;"></div>

    <!-- Step 3: Live Editable Preview + SVG Stage + Launch Controls -->
    <section id="gen-preview-section" style="display:none; background:#ffffff; border:1px solid #cbd5e1; border-radius:14px; padding:1.25rem; box-shadow:0 4px 16px rgba(15,23,42,0.05);">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid #e2e8f0;">
        <div>
          <div style="font-size:0.72rem; font-weight:800; text-transform:uppercase; letter-spacing:0.06em; color:#065f46;">
            3. Compiled Zero-JS Cartridge Ready
          </div>
          <h2 id="gen-preview-title" style="font-size:1.2rem; font-weight:800; color:#0f172a; margin:2px 0 0 0;"></h2>
        </div>
        <div id="gen-telemetry-pills" style="display:flex; gap:6px; flex-wrap:wrap;"></div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:18px; align-items:start;">
        <!-- Left: Live SVG Stage Preview + Launch Buttons -->
        <div>
          <div style="background:#0f172a; border-radius:12px; border:1px solid #334155; overflow:hidden; aspect-ratio:800 / 480; display:flex; align-items:center; justify-content:center; margin-bottom:12px;">
            <img id="gen-svg-preview-img" alt="Generated Pure-SVG Cartridge Preview" style="width:100%; height:100%; object-fit:contain; display:block;" />
          </div>

          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" id="gen-play-now-btn" style="flex:1; min-width:190px; padding:11px 16px; border-radius:9px; border:none; background:#059669; color:#ffffff; font-weight:800; font-size:0.9rem; cursor:pointer;">
              🚀 Save to Vault &amp; Play Now
            </button>
            <button type="button" id="gen-dl-astb-btn" style="padding:11px 14px; border-radius:9px; border:1px solid #0284c7; background:#f0f9ff; color:#0369a1; font-weight:800; font-size:0.84rem; cursor:pointer;">
              ⬇️ Download .astb
            </button>
            <button type="button" id="gen-dl-duo-btn" style="padding:11px 12px; border-radius:9px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-weight:700; font-size:0.82rem; cursor:pointer;">
              ⬇️ .ast + .svg
            </button>
          </div>
        </div>

        <!-- Right: Inline Teacher Spec Editor + Zero-JS AST Inspector -->
        <div>
          <div style="margin-bottom:8px;">
            <label for="gen-edit-title" style="display:block; font-size:0.76rem; font-weight:700; color:#334155; margin-bottom:3px;">
              Cartridge Title (Editable)
            </label>
            <input id="gen-edit-title" type="text" style="width:100%; box-sizing:border-box; padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.86rem; font-weight:700; color:#0f172a; background:#ffffff;" />
          </div>
          <div style="margin-bottom:8px;">
            <label for="gen-edit-lines" id="gen-edit-lines-label" style="display:block; font-size:0.76rem; font-weight:700; color:#334155; margin-bottom:3px;">
              Structured Content (Edit any line &amp; click Recompile)
            </label>
            <textarea id="gen-edit-lines" rows="8" style="width:100%; box-sizing:border-box; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.82rem; font-family:ui-monospace, SFMono-Regular, Menlo, monospace; color:#0f172a; background:#f8fafc; line-height:1.45;"></textarea>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
            <span style="font-size:0.74rem; color:#64748b;">Instant deterministic recompilation (&lt; 2 ms, zero AI drift).</span>
            <button type="button" id="gen-recompile-btn" style="padding:7px 14px; border-radius:8px; border:1px solid #0f172a; background:#0f172a; color:#ffffff; font-weight:700; font-size:0.8rem; cursor:pointer;">
              🔄 Update &amp; Recompile
            </button>
          </div>

          <details style="background:#0f172a; color:#e2e8f0; border-radius:10px; padding:8px 12px;">
            <summary style="font-size:0.78rem; font-weight:700; color:#7dd3fc; cursor:pointer;">
              📄 Inspect Generated Zero-JS .ast Source (<span id="gen-ast-line-count">0</span> lines)
            </summary>
            <pre id="gen-ast-source-pre" style="margin:8px 0 0 0; max-height:220px; overflow:auto; font-size:0.73rem; line-height:1.4; white-space:pre-wrap; word-break:break-word; color:#cbd5e1;"></pre>
          </details>
        </div>
      </div>
    </section>
  `;

  // DOM refs
  const nanoBadge = root.querySelector('#gen-nano-badge') as HTMLElement;
  const nanoDesc = root.querySelector('#gen-nano-desc') as HTMLElement;
  const forceEcoChk = root.querySelector('#gen-force-eco') as HTMLInputElement;
  const enableNanoBtn = root.querySelector('#gen-enable-nano-btn') as HTMLButtonElement;
  const formatGrid = root.querySelector('#gen-format-grid') as HTMLElement;
  const topicInput = root.querySelector('#gen-topic-input') as HTMLInputElement;
  const stageSelect = root.querySelector('#gen-stage-select') as HTMLSelectElement;
  const submitBtn = root.querySelector('#gen-submit-btn') as HTMLButtonElement;
  const chipsWrap = root.querySelector('#gen-example-chips') as HTMLElement;
  const customLinesInput = root.querySelector('#gen-custom-lines') as HTMLTextAreaElement;
  const clearCustomBtn = root.querySelector('#gen-clear-custom-btn') as HTMLButtonElement;
  const statusBanner = root.querySelector('#gen-status-banner') as HTMLElement;

  const previewSection = root.querySelector('#gen-preview-section') as HTMLElement;
  const previewTitle = root.querySelector('#gen-preview-title') as HTMLElement;
  const telemetryPills = root.querySelector('#gen-telemetry-pills') as HTMLElement;
  const previewImg = root.querySelector('#gen-svg-preview-img') as HTMLImageElement;
  const playNowBtn = root.querySelector('#gen-play-now-btn') as HTMLButtonElement;
  const dlAstbBtn = root.querySelector('#gen-dl-astb-btn') as HTMLButtonElement;
  const dlDuoBtn = root.querySelector('#gen-dl-duo-btn') as HTMLButtonElement;
  const editTitleInput = root.querySelector('#gen-edit-title') as HTMLInputElement;
  const editLinesInput = root.querySelector('#gen-edit-lines') as HTMLTextAreaElement;
  const recompileBtn = root.querySelector('#gen-recompile-btn') as HTMLButtonElement;
  const astLineCountEl = root.querySelector('#gen-ast-line-count') as HTMLElement;
  const astSourcePre = root.querySelector('#gen-ast-source-pre') as HTMLElement;

  const setStatus = (msg: string, isErr = false) => {
    statusBanner.style.display = 'block';
    statusBanner.textContent = msg;
    if (isErr) {
      statusBanner.style.background = '#fef2f2';
      statusBanner.style.borderColor = '#fecaca';
      statusBanner.style.color = '#991b1b';
    } else {
      statusBanner.style.background = '#f0f9ff';
      statusBanner.style.borderColor = '#bae6fd';
      statusBanner.style.color = '#075985';
    }
  };

  const renderNanoStatusBar = (snap: NanoStateSnapshot) => {
    if (forceEco || snap.ecoMode) {
      if (snap.nanoStatus === 'available' || snap.nanoStatus === 'downloadable') {
        nanoBadge.textContent = '🌿 Eco Mode Active (Nano Detected)';
        nanoBadge.style.background = '#ecfdf5';
        nanoBadge.style.color = '#065f46';
        nanoBadge.style.borderColor = '#a7f3d0';
        nanoDesc.textContent =
          'Chrome Gemini Nano is available on this device. Stay in 0-watt Eco Mode or enable on-device Nano for unlimited custom topics.';
        enableNanoBtn.style.display = 'inline-block';
        enableNanoBtn.textContent =
          snap.nanoStatus === 'downloadable'
            ? '⚡ Download & Enable Gemini Nano'
            : '⚡ Enable On-Device Gemini Nano';
      } else {
        nanoBadge.textContent = '🌿 0-Watt Offline Eco Mode';
        nanoBadge.style.background = '#ecfdf5';
        nanoBadge.style.color = '#065f46';
        nanoBadge.style.borderColor = '#a7f3d0';
        nanoDesc.textContent =
          'Running offline curriculum synthesis & instant teacher list compilation (0 cloud calls, 0 bytes network).';
        enableNanoBtn.style.display = 'none';
      }
    } else if (snap.nanoStatus === 'downloading') {
      const pct = snap.downloadProgress ?? 0;
      nanoBadge.textContent = `⬇️ Downloading Gemini Nano (${pct}%)`;
      nanoBadge.style.background = '#eff6ff';
      nanoBadge.style.color = '#1d4ed8';
      nanoBadge.style.borderColor = '#93c5fd';
      nanoDesc.textContent = 'Downloading Chrome built-in Gemini Nano weights locally. Eco Mode handles generation until ready.';
      enableNanoBtn.style.display = 'none';
    } else if (snap.nanoStatus === 'available') {
      nanoBadge.textContent = '⚡ Chrome Gemini Nano Ready (On-Device)';
      nanoBadge.style.background = '#eff6ff';
      nanoBadge.style.color = '#1d4ed8';
      nanoBadge.style.borderColor = '#93c5fd';
      nanoDesc.textContent =
        'Private on-device JSON-Schema generation active via window.LanguageModel — zero cloud egress.';
      enableNanoBtn.style.display = 'none';
    } else if (snap.webGpuEligible) {
      nanoBadge.textContent = '🧠 On-Device WebGPU Ready (+ Eco Fallback)';
      nanoBadge.style.background = '#f5f3ff';
      nanoBadge.style.color = '#6d28d9';
      nanoBadge.style.borderColor = '#c4b5fd';
      nanoDesc.textContent =
        'Chrome Gemini Nano not exposed here; using local WebGPU / instant Eco Mode synthesis.';
      enableNanoBtn.style.display = 'none';
    } else {
      nanoBadge.textContent = '🌿 0-Watt Offline Eco Mode';
      nanoBadge.style.background = '#ecfdf5';
      nanoBadge.style.color = '#065f46';
      nanoBadge.style.borderColor = '#a7f3d0';
      nanoDesc.textContent =
        'Deterministic offline generator & custom teacher list compiler active (works on any device without GPU).';
      enableNanoBtn.style.display = 'none';
    }
  };

  const renderFormatCards = () => {
    formatGrid.innerHTML = SKILL_TEMPLATE_CATALOG.map((f) => {
      const active = f.kind === selectedKind;
      return `
        <button type="button" data-gen-format="${f.kind}" style="text-align:left; padding:12px 14px; border-radius:12px; cursor:pointer; border:2px solid ${active ? '#0284c7' : '#cbd5e1'}; background:${active ? '#f0f9ff' : '#ffffff'}; transition:border-color 0.15s; display:flex; flex-direction:column; gap:5px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <span style="font-size:0.92rem; font-weight:800; color:#0f172a;">${f.icon} ${escapeHtml(f.label)}</span>
            <span style="font-size:0.64rem; font-weight:800; color:${active ? '#0369a1' : '#64748b'}; background:${active ? '#e0f2fe' : '#f1f5f9'}; padding:2px 6px; border-radius:999px;">
              ${escapeHtml(f.skill)}
            </span>
          </div>
          <div style="font-size:0.75rem; color:#475569; line-height:1.4;">
            ${escapeHtml(f.desc)}
          </div>
          <div style="font-size:0.69rem; color:#065f46; font-weight:700; margin-top:auto;">
            Best for: ${escapeHtml(f.bestFor.slice(0, 74))}${f.bestFor.length > 74 ? '…' : ''}
          </div>
        </button>
      `;
    }).join('');

    const meta = getFormatMeta();
    topicInput.placeholder = meta.placeholderTopic;
    customLinesInput.placeholder = meta.customPlaceholder;

    chipsWrap.innerHTML = meta.examples
      .map(
        (ex, idx) => `
          <button type="button" data-gen-example="${idx}" style="padding:4px 10px; border-radius:999px; border:1px solid #cbd5e1; background:#f8fafc; color:#0f172a; font-size:0.74rem; font-weight:700; cursor:pointer;">
            ${escapeHtml(ex.label)}
          </button>
        `
      )
      .join('');
  };

  const renderCompiledPreview = async (res: GeneratedCartridgeResult) => {
    currentResult = res;
    const { compiled, spec } = res;
    const art = await compileDuoToArtifact({
      id: compiled.id,
      astText: compiled.astText,
      svgText: compiled.svgText,
    });
    currentArtifact = art;

    previewSection.style.display = 'block';
    previewTitle.textContent = `${compiled.title} (${compiled.stage})`;
    const kb = (art.bytecodeBytes / 1024).toFixed(2);
    telemetryPills.innerHTML = `
      <span style="font-size:0.72rem; font-weight:800; background:#ecfdf5; color:#065f46; border:1px solid #a7f3d0; padding:3px 9px; border-radius:999px;">
        ${kb} KB .astb Binary
      </span>
      <span style="font-size:0.72rem; font-weight:800; background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; padding:3px 9px; border-radius:999px;">
        ${escapeHtml(compiled.stats)}
      </span>
      <span style="font-size:0.72rem; font-weight:800; background:#f8fafc; color:#334155; border:1px solid #cbd5e1; padding:3px 9px; border-radius:999px;">
        ${escapeHtml(formatEngineLabel(res.engineUsed))}
      </span>
      <span style="font-size:0.72rem; font-weight:800; background:#fefce8; color:#854d0e; border:1px solid #fde68a; padding:3px 9px; border-radius:999px;">
        0 JS &bull; Pure SVG
      </span>
    `;

    // Render SVG preview safely via UTF-8 data URI (zero inline HTML injection / zero ID collisions)
    previewImg.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(compiled.svgText)}`;
    editTitleInput.value = compiled.title;
    editLinesInput.value = specToEditableLines(spec);
    astSourcePre.textContent = compiled.astText;
    astLineCountEl.textContent = String(compiled.astText.split('\n').length);

    setStatus(res.note, false);
  };

  const runGeneration = async () => {
    if (isGenerating) return;
    isGenerating = true;
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Generating...';
    setStatus('Generating structured curriculum data & compiling zero-JS .astb cartridge...');
    try {
      const res = await generateSkillCartridge({
        kind: selectedKind,
        topic: topicInput.value.trim() || getFormatMeta().examples[0].topic,
        stage: stageSelect.value || 'KS2',
        customLines: customLinesInput.value.trim() || undefined,
        preferEco: forceEco,
      });
      await renderCompiledPreview(res);
    } catch (err: any) {
      setStatus(`Generation failed: ${err?.message || err}`, true);
    } finally {
      isGenerating = false;
      submitBtn.disabled = false;
      submitBtn.textContent = '✨ Generate Cartridge';
    }
  };

  // Event wiring
  formatGrid.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-gen-format]');
    if (!btn) return;
    const nextKind = btn.getAttribute('data-gen-format') as SkillCartridgeKind;
    if (!nextKind) return;
    selectedKind = nextKind;
    const meta = getFormatMeta();
    topicInput.value = meta.examples[0].topic;
    renderFormatCards();
  });

  chipsWrap.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-gen-example]');
    if (!btn) return;
    const idx = Number(btn.getAttribute('data-gen-example'));
    const ex = getFormatMeta().examples[idx];
    if (!ex) return;
    topicInput.value = ex.topic;
    customLinesInput.value = '';
    runGeneration();
  });

  submitBtn.addEventListener('click', () => {
    runGeneration();
  });

  topicInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      runGeneration();
    }
  });

  clearCustomBtn.addEventListener('click', () => {
    customLinesInput.value = '';
  });

  forceEcoChk.addEventListener('change', () => {
    forceEco = forceEcoChk.checked;
    if (forceEco) {
      enableEcoMode();
    }
    renderNanoStatusBar(getNanoStateSnapshot());
  });

  enableNanoBtn.addEventListener('click', () => {
    forceEco = false;
    forceEcoChk.checked = false;
    enableNanoBtn.disabled = true;
    enableNanoBtn.textContent = '⏳ Initializing Nano...';
    activateAndDownloadNano(() => {
      renderNanoStatusBar(getNanoStateSnapshot());
    }).finally(() => {
      enableNanoBtn.disabled = false;
      renderNanoStatusBar(getNanoStateSnapshot());
    });
  });

  recompileBtn.addEventListener('click', async () => {
    const title = editTitleInput.value.trim() || topicInput.value.trim() || 'Custom Lesson';
    const stage = currentResult?.spec.stage || stageSelect.value || 'KS2';
    const parsed = parseCustomTeacherLines(selectedKind, title, stage, editLinesInput.value);
    if (!parsed) {
      setStatus(
        'Could not parse your edited lines — check the format (e.g. WORD: clue or Category: a, b, c).',
        true
      );
      return;
    }
    parsed.title = title;
    const t0 = performance.now();
    const compiled = compileAnySkillCartridge(parsed);
    const elapsedMs = Math.max(1, Math.round(performance.now() - t0));
    await renderCompiledPreview({
      spec: parsed,
      compiled,
      engineUsed: 'teacher-custom-list',
      elapsedMs,
      note: `Recompiled your custom edits into a fresh zero-JS .astb cartridge in ${elapsedMs} ms.`,
    });
  });

  playNowBtn.addEventListener('click', async () => {
    if (!currentArtifact) return;
    playNowBtn.disabled = true;
    playNowBtn.textContent = '💾 Mounting to Offline Vault...';
    try {
      await mountBuiltArtifactToVault(currentArtifact);
      navigate(`${base}player?preset=${encodeURIComponent(currentArtifact.id)}`);
    } catch (err: any) {
      setStatus(`Failed to mount cartridge to Vault: ${err?.message || err}`, true);
      playNowBtn.disabled = false;
      playNowBtn.textContent = '🚀 Save to Vault & Play Now';
    }
  });

  dlAstbBtn.addEventListener('click', () => {
    if (!currentArtifact) return;
    downloadAstbBinary(currentArtifact.id, currentArtifact.astbData);
    setStatus(`Downloaded ${currentArtifact.id}.astb (${currentArtifact.bytecodeBytes} bytes).`);
  });

  dlDuoBtn.addEventListener('click', () => {
    if (!currentResult) return;
    const { id, astText, svgText } = currentResult.compiled;
    downloadText(`${id}.ast`, astText, 'text/plain;charset=utf-8');
    setTimeout(() => {
      downloadText(`${id}.svg`, svgText, 'image/svg+xml;charset=utf-8');
    }, 150);
    setStatus(`Downloaded ${id}.ast + ${id}.svg source Duo.`);
  });

  // Initial render + passive Nano probe
  renderFormatCards();
  renderNanoStatusBar(getNanoStateSnapshot());
  probeNanoAvailability().then((snap) => renderNanoStatusBar(snap));
  window.addEventListener(NANO_STATE_EVENT, () => {
    renderNanoStatusBar(getNanoStateSnapshot());
  });

  return root;
}
