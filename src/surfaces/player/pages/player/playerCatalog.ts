// src/pages/player/playerCatalog.ts
/**
 * Catalog metadata, subject/stage classification, recent-labs persistence,
 * dropdown HTML, cryptographic provenance readout, and launcher grid rendering
 * for the Interactive Media Player page.
 */

import { getSavedLanguage } from '../../../../engine/operational-language';
import { getLocalState, setLocalState } from '../../../../services/localStateStore';
import { PRESET_OPTIONS, type ScenePresetOption } from '../../data/generatedScenes';
import {
  getCustomCartridges,
  type CartridgeDefinition,
} from '../../../../services/cartridgeStore';
import {
  getRegisteredRecord,
  formatShortHash,
  getTotalCertifiedCartridges,
  CURRICULUM_AUTHORITY_NAME,
} from '../../../../utils/cartridgeIntegrity';
import {
  getSiteConfig,
  getCartridgeCatalogManifest,
  getExternalCatalogScenes,
  findExternalSceneById,
  isSignedOnlyPolicyActive,
} from '../../../../services/siteConfigStore';

export const DEFAULT_PRESET_ID =
  PRESET_OPTIONS.find((p) => p.kind === 'lab' && p.isPlayableScene !== false)?.id || 'welcome';

export const EXTRA_DOC_PRESETS: ScenePresetOption[] = [
  {
    id: 'lumina-architecture',
    label: 'Lumina: Sovereign Architectural Manifesto (4-Chapter Show & Tell)',
    type: 'Slide',
    kind: 'doc',
    isPlayableScene: true,
    stage: 'FOUNDATIONAL SYSTEM ARCHITECTURE',
    subject: 'System Architecture',
    section: 'System Architecture & Docs',
  },
];

export const ALL_BUILTIN_PRESETS: ScenePresetOption[] = [...PRESET_OPTIONS, ...EXTRA_DOC_PRESETS];
export const VALID_PRESET_IDS = new Set(ALL_BUILTIN_PRESETS.map((p) => p.id));

export type SubjectFilterId =
  | 'All'
  | 'Games'
  | 'Science'
  | 'Maths'
  | 'Catholic'
  | 'English'
  | 'Computing'
  | 'Languages'
  | 'Geography';
export type FormatFilterId = 'All' | 'Sim' | 'Slide' | 'App' | 'Film' | '3D';
export type StageFilterId = 'All' | 'KS1' | 'KS2' | 'KS3' | 'KS4';

export const EDUCATIONAL_GAME_IDS = new Set([
  'times-tables-football',
  'math-fishing',
  'spelling-bee',
  'cribbage',
  'chess',
  'draughts',
  'backgammon',
  'vector-racing',
]);

export function isEducationalGame(p: ScenePresetOption): boolean {
  const cat = (p.category || '').toLowerCase();
  if (cat === 'games' || cat === 'game' || cat === 'educational games') return true;
  if (Array.isArray(p.tags) && p.tags.some((t) => /^(?:game|games|educational-game)$/i.test(t))) {
    return true;
  }
  const sec = (p.section || '').toLowerCase();
  if (sec.includes('educational game') || sec === 'games') return true;
  return EDUCATIONAL_GAME_IDS.has(p.id);
}

const RECENT_PRESETS_STORAGE_KEY = 'stj_player_recent_presets_v1';

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizePresetId(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_PRESET_ID;
  if (raw === 'lumina-architecture-manifesto') return 'lumina-architecture';
  if (raw === 'lego-blocks') return 'modular-bricks';
  if (VALID_PRESET_IDS.has(raw)) return raw;
  if (findExternalSceneById(raw)) return raw;
  try {
    const custom = getCustomCartridges();
    if (custom.some((c) => c.id === raw)) return raw;
  } catch (_) {}
  return DEFAULT_PRESET_ID;
}

export function buildPlayerSrc(
  base: string,
  presetId: string,
  bslActive: boolean,
  externalSrc?: string | null,
  isLocalVaultCustom?: boolean
): string {
  const perfHud = getLocalState('app_perf_hud_enabled') === 'true';
  const verbosity = getLocalState('app_hud_verbosity') || 'minimal';
  const budgetAlert = getLocalState('app_frame_budget_alert') === 'true';

  const params = new URLSearchParams({
    bsl: bslActive ? '1' : '0',
    mode: 'suite',
    tools: '1',
    all: '1',
    hostControls: '1',
  });
  const signedOnly = isSignedOnlyPolicyActive();
  if (signedOnly) {
    params.set('signedOnly', '1');
    params.set('sandbox', '1');
  }
  const extScene = !externalSrc && !signedOnly ? findExternalSceneById(presetId) : undefined;
  if (externalSrc && !signedOnly) {
    params.set('src', externalSrc);
  } else if (extScene?.externalUrl && !signedOnly) {
    params.set('url', extScene.externalUrl);
  } else {
    params.set('preset', presetId);
    const isCustomVault =
      !signedOnly &&
      (Boolean(isLocalVaultCustom) ||
        (!VALID_PRESET_IDS.has(presetId) &&
          getCustomCartridges().some((c) => c.id === presetId && c.source !== 'builtin')));
    if (isCustomVault) {
      params.set('vault', '1');
    }
  }

  if (perfHud) {
    params.set('hud', '1');
    params.set('hud_verbosity', verbosity);
    if (budgetAlert) params.set('budget_alert', '1');
  }

  const activeLang = getSavedLanguage();
  if (activeLang && activeLang !== 'en') {
    params.set('lang', activeLang);
  }

  return `${base}player.html?${params.toString()}`;
}

export function isNonMediaOrUtility(p: ScenePresetOption): boolean {
  if (p.kind === 'data' || p.kind === 'benchmark' || p.kind === 'doc') return true;
  if (p.isPlayableScene === false) return true;
  return p.subject === 'System Architecture';
}

export const CORE_PLAYABLE_LABS: ScenePresetOption[] = ALL_BUILTIN_PRESETS.filter(
  (p) => !isNonMediaOrUtility(p)
);
export const HIDDEN_EXTRAS_COUNT = ALL_BUILTIN_PRESETS.length - CORE_PLAYABLE_LABS.length;

export function isCatholicPreset(p: ScenePresetOption): boolean {
  const subj = (p.subject || '').toLowerCase();
  return (
    subj.includes('religious') ||
    subj === 'catholic life' ||
    p.stage === 'CATHOLIC LIFE' ||
    Boolean(p.section && p.section.includes('Catholic'))
  );
}

export function getNormalizedSubject(p: ScenePresetOption): SubjectFilterId {
  if (isCatholicPreset(p)) return 'Catholic';
  const subj = (p.subject || '').toLowerCase();
  if (subj.includes('science') || subj.includes('physics') || subj.includes('chem') || subj.includes('bio')) return 'Science';
  if (subj.includes('math')) return 'Maths';
  if (subj.includes('english') || subj.includes('phonics')) return 'English';
  if (subj.includes('comput') || subj.includes('design')) return 'Computing';
  if (subj.includes('language') || subj.includes('spanish') || subj.includes('french') || subj.includes('latin') || subj.includes('bsl') || subj.includes('sign')) return 'Languages';
  if (subj.includes('geograph')) return 'Geography';
  return 'All';
}

export function matchesKeyStage(p: ScenePresetOption, stageFilter: StageFilterId): boolean {
  if (stageFilter === 'All') return true;
  const raw = `${p.stage || ''} ${p.oakId || ''}`.toUpperCase();
  if (stageFilter === 'KS1') return raw.includes('EYFS') || raw.includes('KS1') || raw.includes('KEY STAGE 1') || raw.includes('EARLY YEARS');
  if (stageFilter === 'KS2') return raw.includes('KS2') || raw.includes('KEY STAGE 2') || raw.includes('WHOLE SCHOOL');
  if (stageFilter === 'KS3') return raw.includes('KS3') || raw.includes('KEY STAGE 3');
  if (stageFilter === 'KS4') return raw.includes('KS4') || raw.includes('GCSE') || raw.includes('A-LEVEL') || raw.includes('KEY STAGE 4');
  return true;
}

export function getRecentPresetIds(): string[] {
  try {
    const raw = getLocalState(RECENT_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((id) => typeof id === 'string') : [];
  } catch (_) {
    return [];
  }
}

export function recordRecentPreset(id: string): void {
  if (!id || id.startsWith('__')) return;
  try {
    const prev = getRecentPresetIds().filter((x) => x !== id);
    const next = [id, ...prev].slice(0, 5);
    setLocalState(RECENT_PRESETS_STORAGE_KEY, JSON.stringify(next));
  } catch (_) {}
}

export function getCustomCartridgesList(): CartridgeDefinition[] {
  try {
    const custom = getCustomCartridges();
    return custom.filter((c) => !VALID_PRESET_IDS.has(c.id));
  } catch (_) {
    return [];
  }
}

export function getPresetMeta(id: string): ScenePresetOption {
  const ext = findExternalSceneById(id);
  if (ext) return ext;
  const found = ALL_BUILTIN_PRESETS.find((p) => p.id === id);
  if (found) return found;
  try {
    const custom = getCustomCartridges().find((c) => c.id === id);
    if (custom) {
      return {
        id: custom.id,
        label: custom.title,
        stage: custom.stage || 'LOCAL VAULT',
        type: (custom.type as any) || 'Sim',
        kind: 'lab',
        isPlayableScene: true,
        subject: custom.subject || 'Custom Ingestion',
      };
    }
  } catch (_) {}
  return ALL_BUILTIN_PRESETS[0];
}

export function getRuntimeManifestPresets(): ScenePresetOption[] {
  const seen = new Set(ALL_BUILTIN_PRESETS.map((p) => p.id));
  const manifestEntries = getCartridgeCatalogManifest().cartridges || [];
  const extras: ScenePresetOption[] = [];
  for (const c of manifestEntries) {
    if (!c || !c.id || seen.has(c.id)) continue;
    seen.add(c.id);
    extras.push({
      id: c.id,
      base: c.id,
      type: (c.type as ScenePresetOption['type']) || 'Sim',
      kind: c.type === 'Data' ? 'data' : 'lab',
      isPlayableScene: c.type !== 'Data',
      label: c.title || c.id,
      stage: c.stage || 'CURRICULUM',
      oakId: c.oakId,
      oakUnit: c.oakUnit,
      subject: c.subject || c.category || 'Science',
      section: c.section || 'Curriculum Cartridges',
      mount: c.mount,
      isCore: c.isCore !== false,
      tier: c.tier || 'core',
    });
  }
  return extras;
}

export function getAllAvailablePresets(includeNonMediaExtras: boolean): ScenePresetOption[] {
  const externalList: ScenePresetOption[] = [...getExternalCatalogScenes()];
  const runtimeExtras = getRuntimeManifestPresets().filter((p) => includeNonMediaExtras || !isNonMediaOrUtility(p));
  const customList: ScenePresetOption[] = getCustomCartridgesList().map((c) => ({
    id: c.id,
    label: c.title,
    stage: c.stage || 'LOCAL VAULT',
    type: (c.type as any) || 'Sim',
    kind: 'lab',
    isPlayableScene: true,
    subject: c.subject || 'Custom Ingested',
  }));
  const baseList = includeNonMediaExtras ? ALL_BUILTIN_PRESETS : CORE_PLAYABLE_LABS;
  return [...externalList, ...runtimeExtras, ...customList, ...baseList];
}

export function buildOptionsHtml(selectedId: string): string {
  const customList = getCustomCartridgesList();
  const customGroupHtml = customList.length > 0 ? `
    <optgroup label="💾 Local Ingested Cartridges" style="background:#0f172a; color:#a78bfa;">
      ${customList.map((c) => `<option value="${escapeHtml(c.id)}" ${c.id === selectedId ? 'selected' : ''}>${escapeHtml(c.title)} (${escapeHtml(c.stage || 'LOCAL')})</option>`).join('')}
    </optgroup>
  ` : '';

  const dropdownLabs = [...getRuntimeManifestPresets().filter((p) => !isNonMediaOrUtility(p)), ...CORE_PLAYABLE_LABS];

  const gameOpts = dropdownLabs.filter((p) => isEducationalGame(p));
  const nonGameLabs = dropdownLabs.filter((p) => !isEducationalGame(p));
  const scienceOpts = nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Science');
  const mathOpts = nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Maths');
  const catholicOpts = nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Catholic');
  const englishOpts = nonGameLabs.filter((p) => getNormalizedSubject(p) === 'English');
  const computingOpts = nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Computing');
  const languageOpts = nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Languages');
  const geoOtherOpts = nonGameLabs.filter((p) => {
    const s = getNormalizedSubject(p);
    return s === 'Geography' || s === 'All';
  });

  const renderOpts = (arr: ScenePresetOption[]) =>
    arr.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === selectedId ? 'selected' : ''}>${escapeHtml(p.label)} · ${escapeHtml(p.type)} (${escapeHtml(p.stage)})</option>`).join('');

  // Preserve deep-linked utility/data preset in dropdown if directly selected via URL
  const selectedPreset = ALL_BUILTIN_PRESETS.find((p) => p.id === selectedId);
  const activeExtraHtml = selectedPreset && isNonMediaOrUtility(selectedPreset)
    ? `<optgroup label="📎 Active Reference / Benchmark" style="background:#0f172a; color:#cbd5e1;">
        <option value="${escapeHtml(selectedPreset.id)}" selected>${escapeHtml(selectedPreset.label)} (${escapeHtml(selectedPreset.stage)})</option>
      </optgroup>`
    : '';

  return `
    ${customGroupHtml}
    ${activeExtraHtml}
    <optgroup label="🎮 Educational Games" style="background:#0f172a; color:#4ade80;">
      ${renderOpts(gameOpts)}
    </optgroup>
    <optgroup label="🔬 Sciences (Physics, Chemistry &amp; Biology)" style="background:#0f172a; color:#38bdf8;">
      ${renderOpts(scienceOpts)}
    </optgroup>
    <optgroup label="📐 Mathematics &amp; Geometry" style="background:#0f172a; color:#34d399;">
      ${renderOpts(mathOpts)}
    </optgroup>
    <optgroup label="✝️ Catholic Faith &amp; Liturgy" style="background:#0f172a; color:#fde047;">
      ${renderOpts(catholicOpts)}
    </optgroup>
    <optgroup label="📖 English, Literature &amp; Phonics" style="background:#0f172a; color:#fbbf24;">
      ${renderOpts(englishOpts)}
    </optgroup>
    <optgroup label="💻 Computing &amp; Design Technology" style="background:#0f172a; color:#c084fc;">
      ${renderOpts(computingOpts)}
    </optgroup>
    <optgroup label="🗣️ Languages &amp; BSL" style="background:#0f172a; color:#f472b6;">
      ${renderOpts(languageOpts)}
    </optgroup>
    <optgroup label="🌍 Geography &amp; Portal Showcase" style="background:#0f172a; color:#60a5fa;">
      ${renderOpts(geoOtherOpts)}
    </optgroup>
    <optgroup label="🔍 Discovery &amp; Import" style="background:#0f172a; color:#94a3b8;">
      <option value="__open_local__">📥 Import Local Cartridge (.astb/.ast) or SWF...</option>
      <option value="__custom_find__">🔍 Search &amp; Filter All Labs Below...</option>
    </optgroup>
  `;
}

export function buildOptionsFragment(selectedId: string): DocumentFragment {
  const frag = document.createDocumentFragment();
  const makeGroup = (label: string, color: string): HTMLOptGroupElement => {
    const grp = document.createElement('optgroup');
    grp.label = label;
    grp.style.background = '#0f172a';
    grp.style.color = color;
    return grp;
  };
  const makeOption = (value: string, text: string, selected = false): HTMLOptionElement => {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = text;
    if (selected) opt.selected = true;
    return opt;
  };

  const customList = getCustomCartridgesList();
  if (customList.length > 0) {
    const customGrp = makeGroup('💾 Local Ingested Cartridges', '#a78bfa');
    for (const c of customList) {
      customGrp.appendChild(
        makeOption(c.id, `${c.title} (${c.stage || 'LOCAL'})`, c.id === selectedId)
      );
    }
    frag.appendChild(customGrp);
  }

  const selectedPreset = ALL_BUILTIN_PRESETS.find((p) => p.id === selectedId);
  if (selectedPreset && isNonMediaOrUtility(selectedPreset)) {
    const extraGrp = makeGroup('📎 Active Reference / Benchmark', '#cbd5e1');
    extraGrp.appendChild(
      makeOption(selectedPreset.id, `${selectedPreset.label} (${selectedPreset.stage})`, true)
    );
    frag.appendChild(extraGrp);
  }

  const dropdownLabs = [...getRuntimeManifestPresets().filter((p) => !isNonMediaOrUtility(p)), ...CORE_PLAYABLE_LABS];

  const appendPresetGroup = (label: string, color: string, items: ScenePresetOption[]) => {
    const grp = makeGroup(label, color);
    for (const p of items) {
      grp.appendChild(
        makeOption(p.id, `${p.label} · ${p.type} (${p.stage})`, p.id === selectedId)
      );
    }
    frag.appendChild(grp);
    return grp;
  };

  const nonGameLabs = dropdownLabs.filter((p) => !isEducationalGame(p));

  appendPresetGroup(
    '🎮 Educational Games',
    '#4ade80',
    dropdownLabs.filter((p) => isEducationalGame(p))
  );
  appendPresetGroup(
    '🔬 Sciences (Physics, Chemistry & Biology)',
    '#38bdf8',
    nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Science')
  );
  appendPresetGroup(
    '📐 Mathematics & Geometry',
    '#34d399',
    nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Maths')
  );
  appendPresetGroup(
    '✝️ Catholic Faith & Liturgy',
    '#fde047',
    nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Catholic')
  );
  appendPresetGroup(
    '📖 English, Literature & Phonics',
    '#fbbf24',
    nonGameLabs.filter((p) => getNormalizedSubject(p) === 'English')
  );
  appendPresetGroup(
    '💻 Computing & Design Technology',
    '#c084fc',
    nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Computing')
  );
  appendPresetGroup(
    '🗣️ Languages & BSL',
    '#f472b6',
    nonGameLabs.filter((p) => getNormalizedSubject(p) === 'Languages')
  );
  appendPresetGroup(
    '🌍 Geography & Portal Showcase',
    '#60a5fa',
    nonGameLabs.filter((p) => {
      const s = getNormalizedSubject(p);
      return s === 'Geography' || s === 'All';
    })
  );

  const discoveryGrp = makeGroup('🔍 Discovery & Import', '#94a3b8');
  discoveryGrp.appendChild(makeOption('__open_local__', '📥 Import Local Cartridge (.astb/.ast) or SWF...'));
  discoveryGrp.appendChild(makeOption('__custom_find__', '🔍 Search & Filter All Labs Below...'));
  frag.appendChild(discoveryGrp);

  return frag;
}

export function buildIntegrityReadoutHtml(
  presetId: string,
  liveInfo?: Record<string, any> | null
): string {
  const rec = getRegisteredRecord(presetId);
  const status = liveInfo?.status || (rec ? 'verified-native' : 'unverified-external');
  const astbHash = liveInfo?.computedAstbSha256 || rec?.astbSha256 || '';
  const astHash = liveInfo?.computedAstSha256 || rec?.astSha256 || '';
  const svgHash = liveInfo?.computedSvgSha256 || rec?.svgSha256 || '';
  const sealHash = liveInfo?.seal || rec?.seal || '';

  const authorityName = getSiteConfig().brand.authorityName || CURRICULUM_AUTHORITY_NAME;

  if (status === 'verified-native') {
    return `
      <span style="color:#34d399; font-weight:800;">🛡️ VERIFIED • ${escapeHtml(authorityName.toUpperCase())}</span>
      <span>Authority: <strong style="color:#f8fafc;">${escapeHtml(liveInfo?.authority || authorityName)}</strong></span>
      ${sealHash ? `<span>Seal: <code style="color:#38bdf8;">${escapeHtml(formatShortHash(sealHash))}</code></span>` : ''}
      ${astbHash ? `<span>.astb: <code style="color:#a7f3d0;">${escapeHtml(formatShortHash(astbHash))}</code></span>` : ''}
      ${astHash ? `<span>.ast: <code style="color:#cbd5e1;">${escapeHtml(formatShortHash(astHash))}</code></span>` : ''}
      ${svgHash ? `<span>.svg: <code style="color:#cbd5e1;">${escapeHtml(formatShortHash(svgHash))}</code></span>` : ''}
    `;
  }
  if (status === 'tampered') {
    return `
      <span style="color:#fbbf24; font-weight:800;">✎ ALTERED / REMIXED CARTRIDGE</span>
      <span>Live SHA-256: <code style="color:#fde68a;">${escapeHtml(liveInfo?.shortHash || 'modified')}</code></span>
      ${sealHash ? `<span>Original Seal: <code style="color:#94a3b8;">${escapeHtml(formatShortHash(sealHash))}</code></span>` : ''}
      <span style="color:#94a3b8;">Content differs from signed ${escapeHtml(authorityName)} pair</span>
    `;
  }
  return `
    <span style="color:#cbd5e1; font-weight:800;">◈ CUSTOM / EXTERNAL CARTRIDGE</span>
    <span>ID: <code style="color:#38bdf8;">${escapeHtml(presetId)}</code></span>
    ${liveInfo?.shortHash ? `<span>SHA-256: <code style="color:#cbd5e1;">${escapeHtml(String(liveInfo.shortHash))}</code></span>` : ''}
    <span style="color:#94a3b8;">Not in ${escapeHtml(authorityName)} signed registry (${getTotalCertifiedCartridges()} certified)</span>
  `;
}

function safeCssColor(raw: unknown, fallback: string): string {
  const s = String(raw ?? '').trim();
  return /^(?:#[0-9a-fA-F]{3,8}|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|[a-zA-Z]{3,20})$/.test(s)
    ? s
    : fallback;
}

export function buildIntegrityReadoutFragment(
  presetId: string,
  liveInfo?: Record<string, any> | null
): DocumentFragment {
  const frag = document.createDocumentFragment();
  const rec = getRegisteredRecord(presetId);
  const status = liveInfo?.status || (rec ? 'verified-native' : 'unverified-external');
  const astbHash = liveInfo?.computedAstbSha256 || rec?.astbSha256 || '';
  const astHash = liveInfo?.computedAstSha256 || rec?.astSha256 || '';
  const svgHash = liveInfo?.computedSvgSha256 || rec?.svgSha256 || '';
  const sealHash = liveInfo?.seal || rec?.seal || '';
  const authorityName = getSiteConfig().brand.authorityName || CURRICULUM_AUTHORITY_NAME;

  const appendBadge = (text: string, color: string) => {
    const span = document.createElement('span');
    span.style.color = color;
    span.style.fontWeight = '800';
    span.textContent = text;
    frag.appendChild(span);
  };

  const appendCodeItem = (label: string, codeText: string, codeColor: string) => {
    const span = document.createElement('span');
    span.appendChild(document.createTextNode(`${label} `));
    const code = document.createElement('code');
    code.style.color = codeColor;
    code.textContent = codeText;
    span.appendChild(code);
    frag.appendChild(span);
  };

  if (status === 'verified-native') {
    appendBadge(`🛡️ VERIFIED • ${authorityName.toUpperCase()}`, '#34d399');
    const authSpan = document.createElement('span');
    authSpan.appendChild(document.createTextNode('Authority: '));
    const authStrong = document.createElement('strong');
    authStrong.style.color = '#f8fafc';
    authStrong.textContent = String(liveInfo?.authority || authorityName);
    authSpan.appendChild(authStrong);
    frag.appendChild(authSpan);
    if (sealHash) appendCodeItem('Seal:', formatShortHash(sealHash), '#38bdf8');
    if (astbHash) appendCodeItem('.astb:', formatShortHash(astbHash), '#a7f3d0');
    if (astHash) appendCodeItem('.ast:', formatShortHash(astHash), '#cbd5e1');
    if (svgHash) appendCodeItem('.svg:', formatShortHash(svgHash), '#cbd5e1');
    return frag;
  }

  if (status === 'tampered') {
    appendBadge('✎ ALTERED / REMIXED CARTRIDGE', '#fbbf24');
    appendCodeItem('Live SHA-256:', String(liveInfo?.shortHash || 'modified'), '#fde68a');
    if (sealHash) appendCodeItem('Original Seal:', formatShortHash(sealHash), '#94a3b8');
    const note = document.createElement('span');
    note.style.color = '#94a3b8';
    note.textContent = `Content differs from signed ${authorityName} pair`;
    frag.appendChild(note);
    return frag;
  }

  appendBadge('◈ CUSTOM / EXTERNAL CARTRIDGE', '#cbd5e1');
  appendCodeItem('ID:', presetId, '#38bdf8');
  if (liveInfo?.shortHash) appendCodeItem('SHA-256:', String(liveInfo.shortHash), '#cbd5e1');
  const note = document.createElement('span');
  note.style.color = '#94a3b8';
  note.textContent = `Not in ${authorityName} signed registry (${getTotalCertifiedCartridges()} certified)`;
  frag.appendChild(note);
  return frag;
}

export function buildCatalogGridFragment(params: {
  filtered: ScenePresetOption[];
  isStageOpen: boolean;
  activePreset: string;
  activeSubject: SubjectFilterId;
}): DocumentFragment {
  const { filtered, isStageOpen, activePreset, activeSubject } = params;
  const frag = document.createDocumentFragment();

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText =
      'text-align:center; padding:2.5rem 1rem; color:#64748b; border:1px dashed #cbd5e1; border-radius:12px;';
    empty.textContent = 'No matching labs found for your active filters.';
    frag.appendChild(empty);
    return frag;
  }

  const customIds = new Set(
    getCustomCartridges()
      .filter((c) => c.source !== 'builtin')
      .map((c) => c.id)
  );
  const authorityShort = getSiteConfig().brand.shortName || CURRICULUM_AUTHORITY_NAME;
  const authorityFull = getSiteConfig().brand.authorityName || CURRICULUM_AUTHORITY_NAME;

  const createCardEl = (p: ScenePresetOption): HTMLElement => {
    const isSelected = isStageOpen && p.id === activePreset;
    const subjLabel = p.subject || 'Curriculum';
    const kindSuffix =
      p.kind === 'data'
        ? ' · Recall Data Pack'
        : p.kind === 'benchmark'
          ? ' · Benchmark'
          : p.kind === 'doc'
            ? ' · Architecture Doc'
            : '';
    const formatLabel = p.has3D ? `${p.type || 'Sim'} (3D)` : (p.type || 'Sim');
    const officialRec = getRegisteredRecord(p.id);
    const isModifiedCustom = Boolean(officialRec && customIds.has(p.id));

    const card = document.createElement('div');
    card.className = 'cartridge-card';
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('data-id', p.id);
    card.style.cssText = `padding:13px 15px; border-radius:10px; border:1px solid ${isSelected ? '#0284c7' : '#e2e8f0'}; background:${isSelected ? '#f0f9ff' : '#ffffff'}; cursor:pointer; display:flex; flex-direction:column; justify-content:space-between; gap:10px; transition:border-color 0.15s ease, box-shadow 0.15s ease;`;

    const topWrap = document.createElement('div');
    const metaRow = document.createElement('div');
    metaRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;';

    const metaText = document.createElement('div');
    metaText.style.cssText =
      'font-size:0.72rem; color:#64748b; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;';
    metaText.textContent = `${formatLabel} · ${subjLabel} · ${p.stage}${kindSuffix}`;

    const badge = document.createElement('span');
    if (isModifiedCustom) {
      badge.title = `Altered local remix of ${authorityFull} cartridge (${p.id})`;
      badge.style.cssText =
        'font-family:monospace; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d;';
      badge.textContent = '✎ Remix';
    } else if (officialRec) {
      badge.title = `Verified ${authorityFull} Cartridge • Seal SHA-256: ${officialRec.seal}`;
      badge.style.cssText =
        'font-family:monospace; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0;';
      badge.textContent = `🛡️ ${authorityShort} • ${officialRec.seal.slice(0, 6)}`;
    } else {
      badge.title = 'Custom or Architecture Cartridge';
      badge.style.cssText =
        'font-family:monospace; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;';
      badge.textContent = '◈ Custom';
    }

    metaRow.append(metaText, badge);

    const titleEl = document.createElement('strong');
    titleEl.style.cssText = 'display:block; font-size:0.9rem; color:#0f172a; line-height:1.35;';
    titleEl.textContent = p.label;

    topWrap.append(metaRow, titleEl);

    const bottomRow = document.createElement('div');
    bottomRow.style.cssText = 'display:flex; justify-content:space-between; align-items:center; font-size:0.76rem;';

    const cta = document.createElement('span');
    cta.style.color = isSelected ? '#0369a1' : '#0284c7';
    cta.style.fontWeight = '700';
    cta.textContent = isSelected ? '▶ Currently Loaded' : 'Launch Lab →';
    bottomRow.appendChild(cta);

    if (p.hasCheckpoints && p.checkpointCount) {
      const checks = document.createElement('span');
      checks.style.cssText = 'color:#64748b; font-variant-numeric:tabular-nums;';
      checks.textContent = `${Number(p.checkpointCount)} checks`;
      bottomRow.appendChild(checks);
    }

    card.append(topWrap, bottomRow);
    return card;
  };

  type SubjectBucketKey = Exclude<SubjectFilterId, 'All'> | 'Custom' | 'Other';
  const SUBJECT_SECTIONS = getSiteConfig().playerCatalog.subjectSections as Array<{
    key: SubjectBucketKey;
    filterId?: SubjectFilterId;
    icon: string;
    title: string;
    subtitle: string;
    accent: string;
    bg: string;
    border: string;
  }>;

  const grouped = new Map<SubjectBucketKey, ScenePresetOption[]>();
  for (const p of filtered) {
    let bucket: SubjectBucketKey;
    if (!VALID_PRESET_IDS.has(p.id)) {
      bucket = 'Custom';
    } else if ((activeSubject === 'All' || activeSubject === 'Games') && isEducationalGame(p)) {
      bucket = 'Games';
    } else {
      const norm = getNormalizedSubject(p);
      bucket = norm === 'All' ? 'Other' : norm;
    }
    const list = grouped.get(bucket);
    if (list) list.push(p);
    else grouped.set(bucket, [p]);
  }

  const visibleSections = SUBJECT_SECTIONS.filter((sec) => (grouped.get(sec.key)?.length || 0) > 0);
  const isSingleSubjectFocus = activeSubject !== 'All';

  for (const sec of visibleSections) {
    const items = grouped.get(sec.key) || [];
    const countLabel = `${items.length} ${items.length === 1 ? 'lab' : 'labs'}`;
    const safeBg = safeCssColor(sec.bg, '#f8fafc');
    const safeBorder = safeCssColor(sec.border, '#e2e8f0');
    const safeAccent = safeCssColor(sec.accent, '#0284c7');

    const details = document.createElement('details');
    details.open = true;
    details.className = 'subject-breakdown-group';
    details.setAttribute('data-subject-group', String(sec.key));
    details.style.cssText = 'border:1px solid #e2e8f0; border-radius:12px; background:#ffffff; overflow:hidden;';

    const summary = document.createElement('summary');
    summary.style.cssText = `list-style:none; cursor:pointer; padding:11px 15px; background:${safeBg}; border-bottom:1px solid ${safeBorder}; border-left:4px solid ${safeAccent}; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; user-select:none;`;

    const leftWrap = document.createElement('div');
    leftWrap.style.cssText = 'display:flex; align-items:center; gap:9px; min-width:0;';

    const iconSpan = document.createElement('span');
    iconSpan.style.cssText = 'font-size:1.15rem; line-height:1;';
    iconSpan.setAttribute('aria-hidden', 'true');
    iconSpan.textContent = String(sec.icon || '');

    const textWrap = document.createElement('div');
    const headingRow = document.createElement('div');
    headingRow.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;';

    const titleStrong = document.createElement('strong');
    titleStrong.style.cssText = 'font-size:0.95rem; color:#0f172a;';
    titleStrong.textContent = String(sec.title || '');

    const countBadge = document.createElement('span');
    countBadge.style.cssText = `font-size:0.72rem; font-weight:800; padding:1px 8px; border-radius:9999px; background:#ffffff; color:${safeAccent}; border:1px solid ${safeBorder}; font-variant-numeric:tabular-nums;`;
    countBadge.textContent = countLabel;

    headingRow.append(titleStrong, countBadge);

    const subtitleDiv = document.createElement('div');
    subtitleDiv.style.cssText = 'font-size:0.76rem; color:#64748b; margin-top:1px;';
    subtitleDiv.textContent = String(sec.subtitle || '');

    textWrap.append(headingRow, subtitleDiv);
    leftWrap.append(iconSpan, textWrap);

    const chevron = document.createElement('span');
    chevron.style.cssText = 'font-size:0.72rem; color:#64748b; font-weight:700;';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '▾';

    summary.append(leftWrap, chevron);
    details.appendChild(summary);

    if ((!isSingleSubjectFocus && sec.filterId) || isSingleSubjectFocus) {
      const actionBar = document.createElement('div');
      actionBar.style.cssText =
        'padding:8px 14px; background:#ffffff; border-bottom:1px solid #e2e8f0; display:flex; justify-content:flex-end;';
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'subject-focus-btn';
      if (!isSingleSubjectFocus && sec.filterId) {
        actionBtn.setAttribute('data-focus-subject', String(sec.filterId));
        actionBtn.style.cssText = `padding:4px 10px; border-radius:6px; border:1px solid ${safeBorder}; background:#ffffff; color:${safeAccent}; font-size:0.74rem; font-weight:700; cursor:pointer; white-space:nowrap;`;
        actionBtn.textContent = 'Focus Subject →';
      } else {
        actionBtn.setAttribute('data-focus-subject', 'All');
        actionBtn.style.cssText =
          'padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:0.74rem; font-weight:700; cursor:pointer; white-space:nowrap;';
        actionBtn.textContent = '← All Subjects';
      }
      actionBar.appendChild(actionBtn);
      details.appendChild(actionBar);
    }

    const cardsGrid = document.createElement('div');
    cardsGrid.style.cssText =
      'padding:14px; display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:12px; background:#f8fafc;';
    for (const item of items) {
      cardsGrid.appendChild(createCardEl(item));
    }
    details.appendChild(cardsGrid);
    frag.appendChild(details);
  }

  return frag;
}

export function buildCatalogGridHtml(params: {
  filtered: ScenePresetOption[];
  isStageOpen: boolean;
  activePreset: string;
  activeSubject: SubjectFilterId;
}): string {
  const { filtered, isStageOpen, activePreset, activeSubject } = params;
  if (filtered.length === 0) {
    return `<div style="text-align:center; padding:2.5rem 1rem; color:#64748b; border:1px dashed #cbd5e1; border-radius:12px;">No matching labs found for your active filters.</div>`;
  }

  const customIds = new Set(
    getCustomCartridges()
      .filter((c) => c.source !== 'builtin')
      .map((c) => c.id)
  );

  const renderCardHtml = (p: ScenePresetOption) => {
    const isSelected = isStageOpen && p.id === activePreset;
    const subjLabel = p.subject || 'Curriculum';
    const kindSuffix =
      p.kind === 'data'
        ? ' · Recall Data Pack'
        : p.kind === 'benchmark'
          ? ' · Benchmark'
          : p.kind === 'doc'
            ? ' · Architecture Doc'
            : '';
    const formatLabel = p.has3D ? `${p.type || 'Sim'} (3D)` : (p.type || 'Sim');
    const officialRec = getRegisteredRecord(p.id);
    const isModifiedCustom = Boolean(officialRec && customIds.has(p.id));
    const authorityShort = getSiteConfig().brand.shortName || CURRICULUM_AUTHORITY_NAME;
    const authorityFull = getSiteConfig().brand.authorityName || CURRICULUM_AUTHORITY_NAME;
    const sealBadgeHtml = isModifiedCustom
      ? `<span title="Altered local remix of ${escapeHtml(authorityFull)} cartridge (${escapeHtml(p.id)})" style="font-family:monospace; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:#fef3c7; color:#92400e; border:1px solid #fcd34d;">✎ Remix</span>`
      : officialRec
        ? `<span title="Verified ${escapeHtml(authorityFull)} Cartridge • Seal SHA-256: ${escapeHtml(officialRec.seal)}" style="font-family:monospace; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0;">🛡️ ${escapeHtml(authorityShort)} • ${escapeHtml(officialRec.seal.slice(0, 6))}</span>`
        : `<span title="Custom or Architecture Cartridge" style="font-family:monospace; font-size:0.68rem; font-weight:700; padding:1px 6px; border-radius:4px; background:#f1f5f9; color:#475569; border:1px solid #cbd5e1;">◈ Custom</span>`;
    return `
      <div
        class="cartridge-card"
        role="button"
        tabindex="0"
        data-id="${escapeHtml(p.id)}"
        style="padding:13px 15px; border-radius:10px; border:1px solid ${isSelected ? '#0284c7' : '#e2e8f0'}; background:${isSelected ? '#f0f9ff' : '#ffffff'}; cursor:pointer; display:flex; flex-direction:column; justify-content:space-between; gap:10px; transition:border-color 0.15s ease, box-shadow 0.15s ease;">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
            <div style="font-size:0.72rem; color:#64748b; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
              ${escapeHtml(formatLabel)} &middot; ${escapeHtml(subjLabel)} &middot; ${escapeHtml(p.stage)}${escapeHtml(kindSuffix)}
            </div>
            ${sealBadgeHtml}
          </div>
          <strong style="display:block; font-size:0.9rem; color:#0f172a; line-height:1.35;">${escapeHtml(p.label)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.76rem;">
          <span style="color:${isSelected ? '#0369a1' : '#0284c7'}; font-weight:700;">${isSelected ? '▶ Currently Loaded' : 'Launch Lab &rarr;'}</span>
          ${p.hasCheckpoints && p.checkpointCount ? `<span style="color:#64748b; font-variant-numeric:tabular-nums;">${Number(p.checkpointCount)} checks</span>` : ''}
        </div>
      </div>
    `;
  };

  type SubjectBucketKey = Exclude<SubjectFilterId, 'All'> | 'Custom' | 'Other';
  const SUBJECT_SECTIONS = getSiteConfig().playerCatalog.subjectSections as Array<{
    key: SubjectBucketKey;
    filterId?: SubjectFilterId;
    icon: string;
    title: string;
    subtitle: string;
    accent: string;
    bg: string;
    border: string;
  }>;

  const grouped = new Map<SubjectBucketKey, ScenePresetOption[]>();
  for (const p of filtered) {
    let bucket: SubjectBucketKey;
    if (!VALID_PRESET_IDS.has(p.id)) {
      bucket = 'Custom';
    } else if ((activeSubject === 'All' || activeSubject === 'Games') && isEducationalGame(p)) {
      bucket = 'Games';
    } else {
      const norm = getNormalizedSubject(p);
      bucket = norm === 'All' ? 'Other' : norm;
    }
    const list = grouped.get(bucket);
    if (list) list.push(p);
    else grouped.set(bucket, [p]);
  }

  const visibleSections = SUBJECT_SECTIONS.filter((sec) => (grouped.get(sec.key)?.length || 0) > 0);
  const isSingleSubjectFocus = activeSubject !== 'All';

  return visibleSections.map((sec) => {
    const items = grouped.get(sec.key) || [];
    const countLabel = `${items.length} ${items.length === 1 ? 'lab' : 'labs'}`;
    const safeBg = safeCssColor(sec.bg, '#f8fafc');
    const safeBorder = safeCssColor(sec.border, '#e2e8f0');
    const safeAccent = safeCssColor(sec.accent, '#0284c7');
    const actionBtnHtml = !isSingleSubjectFocus && sec.filterId
      ? `<button type="button" class="subject-focus-btn" data-focus-subject="${escapeHtml(sec.filterId)}" style="padding:4px 10px; border-radius:6px; border:1px solid ${safeBorder}; background:#ffffff; color:${safeAccent}; font-size:0.74rem; font-weight:700; cursor:pointer; white-space:nowrap;">Focus Subject &rarr;</button>`
      : isSingleSubjectFocus
        ? `<button type="button" class="subject-focus-btn" data-focus-subject="All" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-size:0.74rem; font-weight:700; cursor:pointer; white-space:nowrap;">&larr; All Subjects</button>`
        : '';

    return `
      <details open class="subject-breakdown-group" data-subject-group="${escapeHtml(sec.key)}" style="border:1px solid #e2e8f0; border-radius:12px; background:#ffffff; overflow:hidden;">
        <summary style="list-style:none; cursor:pointer; padding:11px 15px; background:${safeBg}; border-bottom:1px solid ${safeBorder}; border-left:4px solid ${safeAccent}; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; user-select:none;">
          <div style="display:flex; align-items:center; gap:9px; min-width:0;">
            <span style="font-size:1.15rem; line-height:1;" aria-hidden="true">${escapeHtml(sec.icon)}</span>
            <div>
              <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <strong style="font-size:0.95rem; color:#0f172a;">${escapeHtml(sec.title)}</strong>
                <span style="font-size:0.72rem; font-weight:800; padding:1px 8px; border-radius:9999px; background:#ffffff; color:${safeAccent}; border:1px solid ${safeBorder}; font-variant-numeric:tabular-nums;">
                  ${countLabel}
                </span>
              </div>
              <div style="font-size:0.76rem; color:#64748b; margin-top:1px;">${escapeHtml(sec.subtitle)}</div>
            </div>
          </div>
          <span style="font-size:0.72rem; color:#64748b; font-weight:700;" aria-hidden="true">▾</span>
        </summary>
        ${actionBtnHtml ? `<div style="padding:8px 14px; background:#ffffff; border-bottom:1px solid #e2e8f0; display:flex; justify-content:flex-end;">${actionBtnHtml}</div>` : ''}
        <div style="padding:14px; display:grid; grid-template-columns:repeat(auto-fill, minmax(260px, 1fr)); gap:12px; background:#f8fafc;">
          ${items.map(renderCardHtml).join('')}
        </div>
      </details>
    `;
  }).join('');
}
