// src/services/playerLauncher.ts
/**
 * Global Media Player Call Service
 * Enables any component, script, or page across the portal to programmatically
 * launch or embed the AST Vector Media Player.
 *
 * Topic-to-preset routing rules are hydrated declaratively from
 * static/manifests/cartridge-catalog.json (`topicRoutes` & `defaultPreset`).
 */

import { getCartridgeCatalogManifest } from '../../../services/siteConfigStore';

export type VectorPresetId =
  | 'fractions'
  | 'bodmas'
  | 'times-tables'
  | 'solar-system'
  | 'church-tour'
  | 'photosynthesis'
  | 'pythagoras'
  | 'atom'
  | 'cell-mitosis'
  | 'velocity'
  | 'dna-helix'
  | 'mountain-elevation'
  | 'shakespeare'
  | 'languages'
  | 'phonics-lab'
  | 'spelling-bee'
  | 'kinetic-gas'
  | 'electric-circuits'
  | 'power-grid'
  | 'chocolate-lifecycle'
  | 'math-fishing'
  | 'calculus-curves'
  | 'algebra-balance'
  | (string & {});

export interface PlayerCheckpointOption {
  prompt: string;
  options: string[];
  answer: number;
  explanation?: string;
  title?: string;
  t?: number;
}

export interface PlayerCallOptions {
  preset?: VectorPresetId;
  title?: string;
  autoPlay?: boolean;
  lang?: string;
  checkpoint?: PlayerCheckpointOption;
}

type PlayerListener = (options: PlayerCallOptions | null) => void;

const listeners = new Set<PlayerListener>();
let currentOptions: PlayerCallOptions | null = null;

/**
 * Declarative topic-to-preset resolver backed by static/manifests/cartridge-catalog.json.
 */
export function resolvePresetForTopic(subject?: string, unit?: string, topic?: string): VectorPresetId {
  const combined = `${(subject || '').toLowerCase()} ${(unit || '').toLowerCase()} ${(topic || '').toLowerCase()}`;
  const manifest = getCartridgeCatalogManifest();
  const routes = manifest.topicRoutes || [];

  for (let i = 0; i < routes.length; i++) {
    const rule = routes[i];
    if (!rule || !Array.isArray(rule.keywords)) continue;
    for (let j = 0; j < rule.keywords.length; j++) {
      if (combined.includes(rule.keywords[j])) {
        return rule.preset as VectorPresetId;
      }
    }
  }

  return (manifest.defaultPreset || 'fractions') as VectorPresetId;
}

/**
 * Calls the player modal across the application
 */
export function openPlayerModal(options: PlayerCallOptions = {}): void {
  const defaultPreset = (getCartridgeCatalogManifest().defaultPreset || 'fractions') as VectorPresetId;
  currentOptions = {
    preset: options.preset || defaultPreset,
    title: options.title || 'Lumina Vector Player',
    autoPlay: options.autoPlay ?? true,
    lang: options.lang || 'en',
    checkpoint: options.checkpoint,
  };
  listeners.forEach((listener) => listener(currentOptions));
}

/**
 * Closes the player modal
 */
export function closePlayerModal(): void {
  currentOptions = null;
  listeners.forEach((listener) => listener(null));
}

/**
 * Subscribes to player launch/close events
 */
export function subscribeToPlayerCalls(listener: PlayerListener): () => void {
  listeners.add(listener);
  if (currentOptions) {
    listener(currentOptions);
  }
  return () => {
    listeners.delete(listener);
  };
}

// Global browser window invocation hook
if (typeof window !== 'undefined') {
  (window as any).callMediaPlayer = (presetOrOptions?: string | PlayerCallOptions) => {
    if (typeof presetOrOptions === 'string') {
      openPlayerModal({ preset: presetOrOptions as VectorPresetId });
    } else if (presetOrOptions && typeof presetOrOptions === 'object') {
      openPlayerModal(presetOrOptions);
    } else {
      openPlayerModal({ preset: (getCartridgeCatalogManifest().defaultPreset || 'fractions') as VectorPresetId });
    }
  };
}
