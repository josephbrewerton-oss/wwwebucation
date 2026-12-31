// src/services/siteConfigStore.ts
/**
 * Declarative Portal Configuration, Cartridge Catalog & External Repository Hydrator
 *
 * Decouples the entire portal shell, branding, navigation, homepage packs,
 * cartridge metadata, aliases, and topic-routing rules from TypeScript into
 * swappable static JSON manifests:
 *   - static/manifests/site-config.json
 *   - static/manifests/cartridge-catalog.json
 *   - Optional external HTTPS cartridge repo manifests (via site-config.json
 *     `externalCatalogs` or URL query `?siteConfig=<https-url>` / `?catalog=<https-url>`)
 *
 * Zero heavy dependencies: keeps the initial SPA boot bundle strictly < 20 KB gzipped.
 */

import { getBaseUrl } from '../utils/url';
import { getLocalState, setLocalState } from './localStateStore';
import { parseAstOrJson } from '../utils/astDataCodec';
import type { ScenePresetOption } from '../surfaces/player/data/generatedScenes';
import { getContentPackBySkin, setActiveContentPack } from '../packs/registry';

export interface SiteNavItem {
  id: string;
  path: string;
  label: string;
  icon: string;
  description?: string;
  badge?: string;
}

export interface SiteNavGroup {
  id: string;
  label: string;
  icon: string;
  color?: string;
  items: SiteNavItem[];
}

export interface SiteBrandConfig {
  shortName: string;
  poweredByLabel?: string;
  fullName: string;
  legalName: string;
  authorityName: string;
  accessBarLabel: string;
  homeAriaLabel: string;
  logoSrc: string;
  logoFallbackSrc: string;
  logoAlt: string;
  footerDescription: string;
  footerBadges: string[];
  licenseLabel: string;
  licenseUrl: string;
  repoLabel: string;
  repoUrl: string;
  architecturePreset: string;
  architectureFile: string;
  footerTagline: string;
}

export interface SiteHomeLessonCard {
  stage: string;
  subject: string;
  title: string;
  description: string;
  preset: string;
}

export interface SiteSubjectSection {
  key: string;
  filterId?: string;
  icon: string;
  title: string;
  subtitle: string;
  accent: string;
  bg: string;
  border: string;
}

export interface SiteDesktopMenu {
  id: string;
  label: string;
  path?: string;
  title?: string;
  groupIds?: string[];
  columnHeadings?: Record<string, string>;
  items?: SiteNavItem[];
  align?: 'left' | 'center' | 'right';
  showDescriptions?: boolean;
  width?: number;
}

export interface SiteSecurityPolicy {
  /** When true, only built-in SHA-256 authority-sealed cartridges may load; external URLs and unsigned file drops are blocked. */
  signedOnly?: boolean;
  /** When true (default), external/unsigned cartridge text is screened offline via childSafetyFilter before mount. */
  scanExternalText?: boolean;
}

export interface SiteConfig {
  version: string;
  brand: SiteBrandConfig;
  security?: SiteSecurityPolicy;
  externalCatalogs: string[];
  navigation: {
    primaryLink?: { label: string; path: string; title: string };
    desktopMenus?: SiteDesktopMenu[];
    dropdownLabels?: {
      engine?: string;
      learning?: string;
      learningPrimaryHeading?: string;
      learningSecondaryHeading?: string;
      admin?: string;
    };
    groups: SiteNavGroup[];
  };
  home: {
    kickerItems: string[];
    heroHeadline: string;
    heroLeadTemplate: string;
    heroCtas: Array<{ label: string; path: string; variant: 'primary' | 'dark' | 'outline' }>;
    heroSecondaryLinks: Array<{ label: string; href?: string; path?: string; isAnchor?: boolean }>;
    studentPathways?: {
      eyebrow: string;
      heading: string;
      profileLabel: string;
      profilePath: string;
      stages: Array<{
        id: string;
        label: string;
        ageRange: string;
        summary: string;
        actions: Array<{ label: string; path: string; primary?: boolean }>;
      }>;
    };
    stage: {
      subtitleTemplate: string;
      title: string;
      featuredIds: string[];
      packTabs: Array<{ id: string; labelTemplate: string }>;
    };
    howItWorks: {
      heading: string;
      subheading: string;
      cards: Array<{ index: string; title: string; body: string; linkLabel: string; linkPath: string }>;
      proofStrip: Array<{ value: string; label: string }>;
    };
    installedPacks: {
      heading: string;
      subheading: string;
      actionLabel: string;
      actionPath: string;
      cards: Array<{
        metaTemplate: string;
        title: string;
        body: string;
        primaryLabel: string;
        primaryPath: string;
        sublinks: Array<{ label: string; path: string }>;
      }>;
    };
    comparison?: {
      heading: string;
      subheading: string;
      otherColumnLabel: string;
      thisColumnLabel: string;
      rows: Array<{ aspect: string; other: string; ours: string }>;
    };
    trustBand: Array<{ heading: string; body: string }>;
    featuredLessons: SiteHomeLessonCard[];
  };
  playerCatalog: {
    extraDocPresets: ScenePresetOption[];
    subjectSections: SiteSubjectSection[];
  };
}

export interface TopicRouteRule {
  preset: string;
  keywords: string[];
}

export interface CartridgeCatalogEntry {
  id: string;
  title: string;
  stage: string;
  oakId?: string;
  oakUnit?: string;
  subject?: string;
  category?: string;
  duration?: number;
  type?: 'Sim' | 'Slide' | 'App' | 'Film' | 'Data';
  video?: string;
  videoFit?: 'contain' | 'cover' | 'fill';
  desc: string;
  icon: string;
  source: 'builtin' | 'user' | 'imported';
  tier?: 'core' | 'user' | 'imported';
  isCore?: boolean;
  mount?: string;
  section?: string;
  order?: number;
  svgFile?: string;
  astFile?: string;
  author?: string;
  version?: string;
  seal?: string;
  invariants?: string[];
}

export interface CartridgeCatalogManifest {
  version: string;
  defaultPreset: string;
  aliases: Record<string, string>;
  topicRoutes: TopicRouteRule[];
  cartridges: CartridgeCatalogEntry[];
}

export interface ExternalScenePreset extends ScenePresetOption {
  externalUrl: string;
  catalogOrigin?: string;
}

const CACHE_KEY_SITE_CONFIG = 'portal_site_config_cache_v2';
const CACHE_KEY_CARTRIDGE_CATALOG = 'portal_cartridge_catalog_cache_v1';

// Minimal generic shell fallback (used only if static JSON is unreachable before SW cache warms)
const MINIMAL_FALLBACK_SITE_CONFIG: SiteConfig = {
  version: '1.0.0-fallback',
  brand: {
    shortName: 'Lumina Player',
    poweredByLabel: 'Bring your media to life, your way.',
    fullName: 'Lumina Player',
    legalName: 'WWWebucation · Lumina Player',
    authorityName: 'Local Curriculum Registry',
    accessBarLabel: 'Lumina Universal Access',
    homeAriaLabel: 'Lumina Player Showcase Homepage',
    logoSrc: 'img/logo.svg',
    logoFallbackSrc: 'img/favicon-32x32.png',
    logoAlt: 'Lumina Player Logo',
    footerDescription: 'Lumina Player — Bring your media to life, your way. Zero-bloat offline pure-SVG interactive media engine hosting an educational sample set.',
    footerBadges: ['Lumina Player', '100% Offline', 'Educational Sample Set'],
    licenseLabel: 'OGL v3.0',
    licenseUrl: 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
    repoLabel: 'AGPLv3 Source',
    repoUrl: 'https://github.com/josephbrewerton-oss/wwwebucation',
    architecturePreset: 'lumina-architecture',
    architectureFile: 'docs/lumina-architecture.ast',
    footerTagline: 'Lumina Player — Bring your media to life, your way. · Engineered by WWWebucation.',
  },
  externalCatalogs: [],
  navigation: {
    primaryLink: { label: 'Lumina', path: 'media-player', title: 'Launch Lumina Interactive Vector Player' },
    dropdownLabels: {
      engine: 'Build & Lift',
      learning: 'Curriculum Packs',
      learningPrimaryHeading: 'Curriculum',
      learningSecondaryHeading: 'Additional Pack',
      admin: 'Governance',
    },
    groups: [
      {
        id: 'engine',
        label: 'Lumina & Authoring',
        icon: '⚡',
        color: '#0284c7',
        items: [
          { id: 'simulators', path: 'media-player', label: 'Lumina Vector Player', icon: '▶' },
          { id: 'lumina-studio', path: 'studio', label: 'Lumina Cartridge Studio', icon: '✦' },
          { id: 'create-lesson', path: 'media-player?tool=create', label: 'Author & Remix (.ast)', icon: '✎' },
          { id: 'curriculum-studio', path: 'curriculum-studio', label: 'Curriculum & Pack Studio', icon: '⧉' },
        ],
      },
      {
        id: 'curriculum',
        label: 'Curriculum Packs',
        icon: '📚',
        color: '#0f766e',
        items: [{ id: 'lessons', path: 'learning-zone', label: 'Lessons & Units', icon: '📖' }],
      },
      {
        id: 'catholic',
        label: 'Additional Pack',
        icon: '✦',
        color: '#b45309',
        items: [],
      },
      {
        id: 'school',
        label: 'Governance',
        icon: '🛡',
        color: '#475569',
        items: [{ id: 'settings', path: 'settings', label: 'Accessibility & Settings', icon: '⚙' }],
      },
    ],
  },
  home: {
    kickerItems: ['Lumina Vector Engine', '100% Offline Pure SVG'],
    heroHeadline: 'Lumina Open Cartridge Portal',
    heroLeadTemplate: 'Pre-loaded with {totalPlayable} interactive offline cartridges.',
    heroCtas: [{ label: 'Launch Lumina Player', path: 'media-player', variant: 'primary' }],
    heroSecondaryLinks: [],
    stage: {
      subtitleTemplate: 'Live Lumina Stage · {totalPlayable} Cartridges',
      title: 'Interactive Pure-SVG Stage',
      featuredIds: ['welcome'],
      packTabs: [{ id: 'featured', labelTemplate: 'Featured' }],
    },
    howItWorks: { heading: 'How It Works', subheading: '', cards: [], proofStrip: [] },
    installedPacks: {
      heading: 'Installed Packs',
      subheading: '',
      actionLabel: 'Import syllabus →',
      actionPath: 'curriculum-studio?tab=overseas',
      cards: [],
    },
    trustBand: [],
    featuredLessons: [],
  },
  playerCatalog: {
    extraDocPresets: [],
    subjectSections: [
      { key: 'Custom', icon: '💾', title: 'Local Vault & Imported Files', subtitle: 'Locally loaded cartridges', accent: '#334155', bg: '#f8fafc', border: '#cbd5e1' },
      { key: 'Other', icon: '📎', title: 'Cartridges', subtitle: 'Available scenes', accent: '#475569', bg: '#f8fafc', border: '#cbd5e1' },
    ],
  },
};

const EMPTY_CARTRIDGE_CATALOG: CartridgeCatalogManifest = {
  version: '1.0.0-empty',
  defaultPreset: 'fractions',
  aliases: {},
  topicRoutes: [],
  cartridges: [],
};

export type SiteSkinId = 'stjosephs' | 'lumina' | 'custom';

let activeSiteConfig: SiteConfig = MINIMAL_FALLBACK_SITE_CONFIG;
let activeCartridgeCatalog: CartridgeCatalogManifest = EMPTY_CARTRIDGE_CATALOG;
let activeExternalScenes: ExternalScenePreset[] = [];
let activeSkinId: SiteSkinId = 'lumina';
let hydrated = false;
let initPromise: Promise<void> | null = null;
const configListeners = new Set<() => void>();

function notifyConfigListeners(): void {
  configListeners.forEach((fn) => {
    try {
      fn();
    } catch {}
  });
}

function isAllowedRemoteUrl(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const u = new URL(raw, typeof window !== 'undefined' ? window.location.href : 'https://localhost/');
    if (u.protocol === 'https:') return true;
    if (typeof window !== 'undefined' && u.origin === window.location.origin && u.protocol === 'http:') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function fetchManifestWithTimeout<T>(url: string, timeoutMs = 2500): Promise<T | null> {
  if (typeof fetch !== 'function') return null;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      signal: controller?.signal,
      cache: 'no-cache',
    });
    if (!res.ok) return null;
    const text = await res.text();
    const trimmed = text.trim();
    if (!trimmed || trimmed.startsWith('<')) return null;
    return parseAstOrJson<T>(trimmed);
  } catch {
    return null;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function mergeSiteConfig(incoming: Partial<SiteConfig> | null | undefined): SiteConfig {
  if (!incoming || typeof incoming !== 'object') return activeSiteConfig;
  return {
    version: incoming.version || MINIMAL_FALLBACK_SITE_CONFIG.version,
    brand: { ...MINIMAL_FALLBACK_SITE_CONFIG.brand, ...(incoming.brand || {}) },
    externalCatalogs: Array.isArray(incoming.externalCatalogs) ? incoming.externalCatalogs : [],
    navigation: {
      primaryLink: incoming.navigation?.primaryLink ?? MINIMAL_FALLBACK_SITE_CONFIG.navigation.primaryLink,
      desktopMenus: Array.isArray(incoming.navigation?.desktopMenus) && incoming.navigation.desktopMenus.length > 0
        ? incoming.navigation.desktopMenus
        : undefined,
      dropdownLabels: {
        ...(MINIMAL_FALLBACK_SITE_CONFIG.navigation.dropdownLabels || {}),
        ...(incoming.navigation?.dropdownLabels || {}),
      },
      groups: Array.isArray(incoming.navigation?.groups) && incoming.navigation.groups.length > 0
        ? incoming.navigation.groups
        : MINIMAL_FALLBACK_SITE_CONFIG.navigation.groups,
    },
    home: {
      ...MINIMAL_FALLBACK_SITE_CONFIG.home,
      ...(incoming.home || {}),
      stage: { ...MINIMAL_FALLBACK_SITE_CONFIG.home.stage, ...(incoming.home?.stage || {}) },
      howItWorks: { ...MINIMAL_FALLBACK_SITE_CONFIG.home.howItWorks, ...(incoming.home?.howItWorks || {}) },
      installedPacks: {
        ...MINIMAL_FALLBACK_SITE_CONFIG.home.installedPacks,
        ...(incoming.home?.installedPacks || {}),
      },
    },
    playerCatalog: {
      extraDocPresets: Array.isArray(incoming.playerCatalog?.extraDocPresets)
        ? incoming.playerCatalog.extraDocPresets
        : MINIMAL_FALLBACK_SITE_CONFIG.playerCatalog.extraDocPresets,
      subjectSections: Array.isArray(incoming.playerCatalog?.subjectSections) && incoming.playerCatalog.subjectSections.length > 0
        ? incoming.playerCatalog.subjectSections
        : MINIMAL_FALLBACK_SITE_CONFIG.playerCatalog.subjectSections,
    },
  };
}

function resolveRelativeCatalogAsset(catalogUrl: string, relPath: string): string {
  try {
    return new URL(relPath, catalogUrl).href;
  } catch {
    return relPath;
  }
}

async function loadExternalCatalogs(urls: string[]): Promise<ExternalScenePreset[]> {
  const validUrls = Array.from(new Set(urls.filter(isAllowedRemoteUrl)));
  if (validUrls.length === 0) return [];

  const results = await Promise.all(
    validUrls.map(async (catalogUrl) => {
      const data = await fetchManifestWithTimeout<{ scenes?: any[]; cartridges?: any[] }>(catalogUrl, 3500);
      if (!data) return [];
      const list = Array.isArray(data.scenes)
        ? data.scenes
        : Array.isArray(data.cartridges)
          ? data.cartridges
          : [];
      const origin = (() => {
        try {
          return new URL(catalogUrl).hostname;
        } catch {
          return 'external';
        }
      })();

      return list
        .map((item): ExternalScenePreset | null => {
          const id = String(item?.id || '').trim();
          if (!id) return null;
          const fileRef = item.astFile || item.astbFile || item.url || `${id}.ast`;
          const externalUrl = resolveRelativeCatalogAsset(catalogUrl, String(fileRef));
          if (!isAllowedRemoteUrl(externalUrl)) return null;
          return {
            id,
            base: item.base || id,
            type: (item.type || 'Sim') as ScenePresetOption['type'],
            kind: (item.kind || 'lab') as ScenePresetOption['kind'],
            isPlayableScene: item.isPlayableScene !== false,
            has3D: Boolean(item.has3D),
            label: String(item.title || item.label || id),
            stage: String(item.stage || 'EXTERNAL REPO'),
            subject: String(item.subject || 'External Pack'),
            section: String(item.section || 'External Catalog'),
            isCore: true,
            tier: 'imported',
            externalUrl,
            catalogOrigin: origin,
          };
        })
        .filter((x): x is ExternalScenePreset => Boolean(x));
    })
  );

  return results.flat();
}

/**
 * Hydrates site-config.json, cartridge-catalog.json, and any configured/query-linked
 * external HTTPS cartridge repositories before the app shell mounts.
 */
export async function initSiteConfigStore(): Promise<void> {
  if (hydrated) return;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const base = getBaseUrl();

    // 1. Restore cached copies from IndexedDB localStateStore first for instant offline boot
    try {
      const cachedCfg = getLocalState(CACHE_KEY_SITE_CONFIG);
      if (cachedCfg) {
        activeSiteConfig = mergeSiteConfig(JSON.parse(cachedCfg));
      }
    } catch {}
    try {
      const cachedCat = getLocalState(CACHE_KEY_CARTRIDGE_CATALOG);
      if (cachedCat) {
        const parsed = JSON.parse(cachedCat) as CartridgeCatalogManifest;
        if (parsed && typeof parsed === 'object') {
          activeCartridgeCatalog = { ...EMPTY_CARTRIDGE_CATALOG, ...parsed };
        }
      }
    } catch {}

    // 2. Check optional URL query overrides (?skin=lumina|school|stjosephs, ?siteConfig=https://..., ?catalog=https://...)
    // Default root landing view is the WWWebucation / Lumina Core Pack; St Joseph's is Reference Sample Pack #1 (?skin=school).
    const defaultCorePack = getContentPackBySkin('lumina');
    const defaultSamplePack = getContentPackBySkin('stjosephs');
    const luminaManifestPath = defaultCorePack?.siteConfigManifest || 'manifests/lumina-showcase.ast';
    const sampleManifestPath = defaultSamplePack?.siteConfigManifest || 'manifests/site-config.ast';
    let siteConfigUrl = `${base}${luminaManifestPath}`;
    let detectedSkin: SiteSkinId = 'lumina';
    let resolvedPackId: string = defaultCorePack?.id || 'lumina-core';
    const extraCatalogUrls: string[] = [];
    let querySignedOnly = false;
    if (typeof window !== 'undefined') {
      try {
        const params = new URLSearchParams(window.location.search);
        querySignedOnly =
          params.get('signedOnly') === '1' ||
          params.get('signedOnly') === 'true' ||
          params.get('signed-only') === '1';
        const skinParam = (params.get('skin') || params.get('demo') || '').trim().toLowerCase();
        const matchedPack = skinParam ? getContentPackBySkin(skinParam) : undefined;
        if (matchedPack) {
          siteConfigUrl = `${base}${matchedPack.siteConfigManifest}`;
          resolvedPackId = matchedPack.id;
          detectedSkin = matchedPack.id === 'lumina-core' ? 'lumina' : (matchedPack.id === 'st-josephs' ? 'stjosephs' : 'custom');
        } else if (skinParam === 'stjosephs' || skinParam === 'school') {
          siteConfigUrl = `${base}${sampleManifestPath}`;
          resolvedPackId = 'st-josephs';
          detectedSkin = 'stjosephs';
        } else if (skinParam === 'lumina' || skinParam === 'showcase' || skinParam === 'pitch' || skinParam === 'wwwebucation') {
          siteConfigUrl = `${base}${luminaManifestPath}`;
          resolvedPackId = 'lumina-core';
          detectedSkin = 'lumina';
        }
        const overrideCfg = params.get('siteConfig');
        if (!querySignedOnly && overrideCfg && isAllowedRemoteUrl(overrideCfg)) {
          siteConfigUrl = overrideCfg;
          detectedSkin = /lumina-showcase\.ast/i.test(overrideCfg) ? 'lumina' : 'custom';
        }
        const queryCatalog = params.get('catalog');
        if (!querySignedOnly && queryCatalog && isAllowedRemoteUrl(queryCatalog)) {
          extraCatalogUrls.push(queryCatalog);
        }
      } catch {}
    }

    // 3. Fetch local AST/JSON (or external override) manifests concurrently
    const isDefaultLumina = siteConfigUrl === `${base}${luminaManifestPath}`;
    const isCustomCfg = !isDefaultLumina;
    const catalogManifestPath =
      getContentPackBySkin(resolvedPackId)?.cartridgeCatalogManifest || 'manifests/cartridge-catalog.ast';
    const [fetchedCfgAst, fetchedCat] = await Promise.all([
      fetchManifestWithTimeout<Partial<SiteConfig>>(siteConfigUrl),
      fetchManifestWithTimeout<Partial<CartridgeCatalogManifest>>(`${base}${catalogManifestPath}`),
    ]);
    const fetchedCfg = fetchedCfgAst
      || (isDefaultLumina
        ? (await fetchManifestWithTimeout<Partial<SiteConfig>>(`${base}${sampleManifestPath}`))
          || (await fetchManifestWithTimeout<Partial<SiteConfig>>(`${base}manifests/site-config.json`))
        : null);

    if (fetchedCfg) {
      activeSiteConfig = mergeSiteConfig(fetchedCfg);
      activeSkinId = detectedSkin;
      setActiveContentPack(resolvedPackId);
      if (!isCustomCfg) {
        try {
          setLocalState(CACHE_KEY_SITE_CONFIG, JSON.stringify(activeSiteConfig));
        } catch {}
      }
    }

    if (fetchedCat) {
      activeCartridgeCatalog = {
        version: fetchedCat.version || '1.0.0',
        defaultPreset: fetchedCat.defaultPreset || 'fractions',
        aliases: fetchedCat.aliases || {},
        topicRoutes: Array.isArray(fetchedCat.topicRoutes) ? fetchedCat.topicRoutes : [],
        cartridges: Array.isArray(fetchedCat.cartridges) ? fetchedCat.cartridges : [],
      };
      try {
        setLocalState(CACHE_KEY_CARTRIDGE_CATALOG, JSON.stringify(activeCartridgeCatalog));
      } catch {}
    }

    // 4. Hydrate any external HTTPS cartridge catalogs in background (never when signedOnly is enforced)
    const enforceSignedOnly = querySignedOnly || Boolean(activeSiteConfig.security?.signedOnly);
    const allExternalUrls = enforceSignedOnly
      ? []
      : [...(activeSiteConfig.externalCatalogs || []), ...extraCatalogUrls];
    if (allExternalUrls.length > 0) {
      activeExternalScenes = await loadExternalCatalogs(allExternalUrls);
    }

    hydrated = true;
    notifyConfigListeners();
  })();

  return initPromise;
}

export function getActiveSiteSkin(): SiteSkinId {
  return activeSkinId;
}

/**
 * Live 1-touch white-label skin switcher (no page reload required).
 * Fetches either the WWWebucation/Lumina Showcase manifest or Reference Deployment #1 (St Joseph's),
 * updates URL query state cleanly, and notifies all subscribed shell/page listeners.
 */
export async function switchSiteConfigSkin(skin: 'stjosephs' | 'lumina'): Promise<boolean> {
  const base = getBaseUrl();
  const pack = getContentPackBySkin(skin);
  const targetUrl = pack
    ? `${base}${pack.siteConfigManifest}`
    : skin === 'lumina'
      ? `${base}manifests/lumina-showcase.ast`
      : `${base}manifests/site-config.ast`;

  const fetched = await fetchManifestWithTimeout<Partial<SiteConfig>>(targetUrl, 3000);
  if (!fetched) return false;

  activeSiteConfig = mergeSiteConfig(fetched);
  activeSkinId = skin;
  setActiveContentPack(pack?.id || (skin === 'lumina' ? 'lumina-core' : 'st-josephs'));

  if (typeof window !== 'undefined' && window.history?.replaceState) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('siteConfig');
      url.searchParams.delete('demo');
      if (skin === 'stjosephs') {
        url.searchParams.set('skin', 'school');
      } else {
        url.searchParams.delete('skin');
      }
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch {}
  }

  notifyConfigListeners();
  return true;
}

export function getSiteConfig(): SiteConfig {
  return activeSiteConfig;
}

export function getSecurityPolicy(): Required<SiteSecurityPolicy> {
  let querySignedOnly = false;
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      querySignedOnly =
        params.get('signedOnly') === '1' ||
        params.get('signedOnly') === 'true' ||
        params.get('signed-only') === '1';
    } catch {}
  }
  return {
    signedOnly: querySignedOnly || Boolean(activeSiteConfig.security?.signedOnly),
    scanExternalText: activeSiteConfig.security?.scanExternalText !== false,
  };
}

export function isSignedOnlyPolicyActive(): boolean {
  return getSecurityPolicy().signedOnly;
}

export function getCartridgeCatalogManifest(): CartridgeCatalogManifest {
  return activeCartridgeCatalog;
}

export function getExternalCatalogScenes(): readonly ExternalScenePreset[] {
  return activeExternalScenes;
}

export function findExternalSceneById(id: string): ExternalScenePreset | undefined {
  return activeExternalScenes.find((s) => s.id === id);
}

export function subscribeSiteConfig(listener: () => void): () => void {
  configListeners.add(listener);
  return () => configListeners.delete(listener);
}

/**
 * Simple safe token interpolation for JSON templates (e.g. "{totalPlayable}", "{stemCount}").
 */
export function interpolateTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return String(template || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : ''
  );
}
