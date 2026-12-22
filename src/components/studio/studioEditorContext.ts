// src/components/studio/studioEditorContext.ts
/**
 * Shared context contract and lightweight utilities for Cartridge Studio
 * template editors and collapsible authoring panels.
 */
import type {
  AnySkillCartridgeSpec,
  InteractiveMapCartridgeSpec,
  SkillCartridgeKind,
} from '../../services/skillCartridgeCompilers';

const STUDIO_DRAFTS_KEY = 'lumina_studio_drafts_v1';

export interface SavedStudioDraft {
  id: string;
  savedAt: string;
  spec: AnySkillCartridgeSpec;
}

export interface StudioEditorContext {
  formHostEl: HTMLDivElement;
  getCurrentSpec: () => AnySkillCartridgeSpec;
  renderForm: () => void;
  compileNow: (pushToPlayer?: boolean, preserveStageOverride?: boolean) => void;
  scheduleCompile: () => void;
  setStatus: (msg: string, isError?: boolean) => void;
}

export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function loadStudioDrafts(): SavedStudioDraft[] {
  try {
    const raw = localStorage.getItem(STUDIO_DRAFTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStudioDraft(id: string, spec: AnySkillCartridgeSpec): SavedStudioDraft[] {
  const existing = loadStudioDrafts().filter((d) => d.id !== id);
  const next: SavedStudioDraft[] = [
    { id, savedAt: new Date().toISOString(), spec: JSON.parse(JSON.stringify(spec)) },
    ...existing,
  ].slice(0, 24);
  try {
    localStorage.setItem(STUDIO_DRAFTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return next;
}

export function extractBslSampleSpeech(spec: AnySkillCartridgeSpec): string {
  switch (spec.kind) {
    case 'slide-deck': {
      const first = spec.slides[0];
      return first ? `${spec.title}. ${first.heading}. ${first.notes || first.bullets.join(' ')}` : spec.title;
    }
    case 'hotspot-diagram': {
      const first = spec.pins[0];
      return first ? `${spec.title}. ${first.label}. ${first.detail}` : spec.title;
    }
    case 'scenario-quiz': {
      const first = spec.questions[0];
      return first ? `${spec.title}. ${first.situation}` : spec.title;
    }
    case 'drag-bucket':
    case 'drag-order':
      return `${spec.title}. ${spec.subtitle || 'Sort each card into the matching target.'}`;
    case 'crossword': {
      const first = spec.words[0];
      return first ? `${spec.title}. First clue: ${first.clue}` : spec.title;
    }
    case 'storybook': {
      const first = spec.pages[0];
      return first ? `${spec.title}. ${first.text}` : spec.title;
    }
    case 'interactive-map': {
      const first = spec.regions[0];
      return first
        ? `${spec.title}. ${first.name}${first.capital ? `, ${first.capital}` : ''}. ${first.fact || ''}`
        : spec.title;
    }
  }
}

export function cartridgeTypeForKind(kind: SkillCartridgeKind): 'Sim' | 'Slide' | 'App' {
  if (kind === 'slide-deck' || kind === 'storybook') return 'Slide';
  return 'App';
}

export function specSupportsShapes(
  spec: AnySkillCartridgeSpec
): spec is Exclude<AnySkillCartridgeSpec, InteractiveMapCartridgeSpec> {
  return spec.kind !== 'interactive-map';
}

export function renderCommonMetadataHtml(
  spec: AnySkillCartridgeSpec,
  extraFieldsHtml = ''
): string {
  return `
      <div class="studio-meta-grid">
        <div class="studio-field">
          <label class="studio-label" for="studio-field-title">Cartridge Title</label>
          <input id="studio-field-title" class="studio-input" type="text" maxlength="72" value="${esc(spec.title)}" />
        </div>
        <div class="studio-field">
          <label class="studio-label" for="studio-field-stage">Audience / Stage Label</label>
          <input id="studio-field-stage" class="studio-input" type="text" maxlength="32" value="${esc(spec.stage)}" />
        </div>
        ${extraFieldsHtml}
      </div>
    `;
}

export function bindCommonMetadata(
  ctx: StudioEditorContext,
  spec: AnySkillCartridgeSpec
): void {
  const titleEl = ctx.formHostEl.querySelector<HTMLInputElement>('#studio-field-title');
  const stageEl = ctx.formHostEl.querySelector<HTMLInputElement>('#studio-field-stage');
  titleEl?.addEventListener('input', () => {
    spec.title = titleEl.value;
    ctx.scheduleCompile();
  });
  stageEl?.addEventListener('input', () => {
    spec.stage = stageEl.value;
    ctx.scheduleCompile();
  });
}
