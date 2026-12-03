// src/data/player/builtinCartridgeCatalog.ts
/**
 * Declarative Built-in Curriculum Cartridge Catalog & Canonical Alias Map
 * Hydrated dynamically from static/manifests/cartridge-catalog.json via siteConfigStore
 * plus modular Oak Data Cartridges. Zero hardcoded 900-line TS arrays.
 */

import { BUILTIN_DATA_CARTRIDGES } from './dataCartridges';
import type { DataCartridgePayload } from '../../utils/astQuestionExtractor';
import {
  getCartridgeCatalogManifest,
  subscribeSiteConfig,
} from '../../services/siteConfigStore';

export interface CartridgeDefinition {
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
  source: 'builtin' | 'phet' | 'user' | 'imported';
  tier?: 'core' | 'phet' | 'user' | 'imported';
  isCore?: boolean;
  mount?: string;
  section?: string;
  order?: number;
  svgMarkup?: string;
  astSource?: string;
  astbBase64?: string;
  svgFile?: string;
  astFile?: string;
  dataPayload?: DataCartridgePayload;
  author?: string;
  version?: string;
  seal?: string;
  invariants?: string[];
  createdAt?: number;
  updatedAt?: number;
}

export interface CartridgeBundle {
  id: string;
  title: string;
  description: string;
  cartridgeIds: string[];
  createdAt?: number;
}

export const CARTRIDGE_ALIASES: Record<string, string> = {};
export const BUILTIN_CARTRIDGES: CartridgeDefinition[] = [];

function buildDataCartridgeDefs(): CartridgeDefinition[] {
  return BUILTIN_DATA_CARTRIDGES.map((d): CartridgeDefinition => ({
    id: d.id,
    type: 'Data',
    title: d.title,
    stage: d.stage,
    subject: d.subject,
    oakId: d.oakId,
    oakUnit: d.oakUnit,
    category: d.category,
    desc: d.desc,
    icon: d.icon,
    source: 'builtin',
    svgMarkup: d.svgMarkup,
    astSource: d.astSource,
    dataPayload: d.dataPayload,
    isCore: true,
    tier: 'core',
    version: '2.6.0',
    invariants: ['Modular Decentralized Data Cartridge', 'Zero LLM Heap Overhead', 'Sub-1ms Retrieval'],
  }));
}

function syncCartridgeCatalog(): void {
  const manifest = getCartridgeCatalogManifest();

  for (const key of Object.keys(CARTRIDGE_ALIASES)) {
    delete CARTRIDGE_ALIASES[key];
  }
  Object.assign(CARTRIDGE_ALIASES, manifest.aliases || {});

  const hydratedEntries: CartridgeDefinition[] = [
    ...(manifest.cartridges || []).map((c) => ({ ...c })),
    ...buildDataCartridgeDefs(),
  ];
  BUILTIN_CARTRIDGES.splice(0, BUILTIN_CARTRIDGES.length, ...hydratedEntries);
}

syncCartridgeCatalog();
subscribeSiteConfig(syncCartridgeCatalog);
