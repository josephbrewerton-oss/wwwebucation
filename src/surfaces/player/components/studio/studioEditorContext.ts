// src/components/studio/studioEditorContext.ts
/**
 * Shared context contract and lightweight utilities for Cartridge Studio
 * template editors and collapsible authoring panels.
 */
import type {
  AnySkillCartridgeSpec,
  BasicLabCartridgeSpec,
  InteractiveMapCartridgeSpec,
  SkillCartridgeKind,
} from '../../services/skillCartridgeCompilers';

const STUDIO_DRAFTS_KEY = 'lumina_studio_drafts_v1';
const STUDIO_AUTOSAVE_KEY = 'lumina_studio_autosave_v1';

export interface SavedStudioDraft {
  id: string;
  savedAt: string;
  spec: AnySkillCartridgeSpec;
}

export interface StudioAutosaveRecord {
  savedAt: string;
  spec: AnySkillCartridgeSpec;
}

export interface SpecHistoryStack {
  push: (spec: AnySkillCartridgeSpec) => void;
  undo: () => AnySkillCartridgeSpec | null;
  redo: () => AnySkillCartridgeSpec | null;
  canUndo: () => boolean;
  canRedo: () => boolean;
  reset: (spec: AnySkillCartridgeSpec) => void;
}

export function createSpecHistoryStack(limit = 40): SpecHistoryStack {
  const stack: string[] = [];
  let idx = -1;
  return {
    push(spec: AnySkillCartridgeSpec) {
      let json = '';
      try {
        json = JSON.stringify(spec);
      } catch {
        return;
      }
      if (idx >= 0 && stack[idx] === json) return;
      stack.splice(idx + 1);
      stack.push(json);
      if (stack.length > limit) stack.shift();
      idx = stack.length - 1;
    },
    undo() {
      if (idx <= 0) return null;
      idx--;
      try {
        return JSON.parse(stack[idx]) as AnySkillCartridgeSpec;
      } catch {
        return null;
      }
    },
    redo() {
      if (idx < 0 || idx >= stack.length - 1) return null;
      idx++;
      try {
        return JSON.parse(stack[idx]) as AnySkillCartridgeSpec;
      } catch {
        return null;
      }
    },
    canUndo: () => idx > 0,
    canRedo: () => idx >= 0 && idx < stack.length - 1,
    reset(spec: AnySkillCartridgeSpec) {
      stack.length = 0;
      idx = -1;
      this.push(spec);
    },
  };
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

export function deleteStudioDraft(id: string): SavedStudioDraft[] {
  const next = loadStudioDrafts().filter((d) => d.id !== id);
  try {
    localStorage.setItem(STUDIO_DRAFTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function duplicateStudioDraft(id: string): SavedStudioDraft | null {
  const found = loadStudioDrafts().find((d) => d.id === id);
  if (!found) return null;
  const copySpec = JSON.parse(JSON.stringify(found.spec)) as AnySkillCartridgeSpec;
  copySpec.title = `${copySpec.title || 'Untitled'} (Copy)`.slice(0, 72);
  const newId = `${found.id}-copy-${Date.now().toString(36).slice(-4)}`;
  saveStudioDraft(newId, copySpec);
  return { id: newId, savedAt: new Date().toISOString(), spec: copySpec };
}

export function saveStudioAutosave(spec: AnySkillCartridgeSpec): void {
  try {
    const rec: StudioAutosaveRecord = {
      savedAt: new Date().toISOString(),
      spec: JSON.parse(JSON.stringify(spec)),
    };
    localStorage.setItem(STUDIO_AUTOSAVE_KEY, JSON.stringify(rec));
  } catch {
    // Ignore quota errors
  }
}

export function loadStudioAutosave(): StudioAutosaveRecord | null {
  try {
    const raw = localStorage.getItem(STUDIO_AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.spec && typeof parsed.spec.kind === 'string') {
      return parsed as StudioAutosaveRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearStudioAutosave(): void {
  try {
    localStorage.removeItem(STUDIO_AUTOSAVE_KEY);
  } catch {
    // Ignore
  }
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
    case 'basic-lab': {
      const dialectLabel = spec.dialect === 'classic-basic' ? 'Classic BASIC' : 'BBC BASIC';
      return `${spec.title}. Interactive ${dialectLabel} computing program running on the pure SVG Microvite monitor.`;
    }
  }
}

export function cartridgeTypeForKind(
  kind: SkillCartridgeKind,
  hasCheckpoints = false
): 'Sim' | 'Slide' | 'App' {
  if (kind === 'slide-deck' || kind === 'storybook') return 'Slide';
  if (kind === 'basic-lab' || hasCheckpoints) return 'Sim';
  return 'App';
}

export function specSupportsShapes(
  spec: AnySkillCartridgeSpec
): spec is Exclude<AnySkillCartridgeSpec, InteractiveMapCartridgeSpec | BasicLabCartridgeSpec> {
  return spec.kind !== 'interactive-map' && spec.kind !== 'basic-lab';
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
