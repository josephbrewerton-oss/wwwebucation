// src/components/studio/v270EnhancementsPanel.ts
/**
 * Lazy-loaded Lumina v2.7.0 Mastery, Procedural Audio & Cross-Links Panel
 *
 * Loaded strictly on demand when the author opens "v2.7.0 Mastery & Audio" in Studio.
 * Lets non-programmers author:
 *  1. Remediation Checkpoints + Assessment Pass Mark (with 1-click Offline Auto-Draft)
 *  2. Procedural Web Audio synth theme with live in-browser audio preview
 *  3. Cross-cartridge Next-Step Links (pick from the 99 curriculum cartridges or custom ID)
 *  4. Overview & management of persisted Visual Stage motions and click interactions
 */
import type { AnySkillCartridgeSpec } from '../../services/skillCartridgeCompilers';
import {
  STUDIO_AUDIO_PRESETS,
  autoGenerateCheckpointsFromSpec,
  previewStudioAudioTheme,
  type StudioAudioTheme,
  type StudioCheckpointSpec,
} from '../../services/studioV270Enhancer';
import { PRESET_OPTIONS } from '../../data/player/generatedScenes';
import { esc } from './studioEditorContext';

export interface V270PanelContext {
  bodyEl: HTMLDivElement;
  getCurrentSpec: () => AnySkillCartridgeSpec;
  updateBadgeLabel: () => void;
  compileNow: (pushToPlayer?: boolean) => void;
  scheduleCompile: () => void;
  setStatus: (msg: string, isError?: boolean) => void;
}

export function renderV270EnhancementsBody(ctx: V270PanelContext): void {
  const spec = ctx.getCurrentSpec();
  const checkpoints = Array.isArray(spec.checkpoints) ? spec.checkpoints : [];
  const passMark = spec.assessment?.passMark ?? 80;
  const showSummary = spec.assessment?.summary !== false;
  const audioTheme: StudioAudioTheme = spec.audio?.theme || 'classroom';
  const links = Array.isArray(spec.links) ? spec.links : [];
  const motions = Array.isArray(spec.motions) ? spec.motions : [];
  const interactions = Array.isArray(spec.interactions) ? spec.interactions : [];

  const catalogOptions = PRESET_OPTIONS.slice(0, 120)
    .map((p) => `<option value="${esc(p.id)}">${esc(p.label)} (${esc(p.id)})</option>`)
    .join('');

  ctx.bodyEl.innerHTML = `
    <div style="display:grid; gap:12px;">
      <!-- 1. Procedural Web Audio Theme -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Procedural Web Audio (0 KB files)</span>
          <button type="button" id="studio-v27-test-audio" class="studio-mini-btn">Test Sound</button>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label class="studio-label" for="studio-v27-audio-theme">Audio Theme</label>
            <select id="studio-v27-audio-theme" class="studio-input">
              ${STUDIO_AUDIO_PRESETS.map(
                (p) => `<option value="${esc(p.id)}" ${p.id === audioTheme ? 'selected' : ''}>${esc(p.label)} — ${esc(p.desc)}</option>`
              ).join('')}
            </select>
          </div>
          <div class="studio-field">
            <label class="studio-label">Assessment Mastery Target</label>
            <div style="display:flex; gap:8px; align-items:center;">
              <input id="studio-v27-passmark" class="studio-input" type="number" min="40" max="100" step="5" value="${passMark}" style="width:88px;" />
              <span class="studio-pane-hint">% pass mark</span>
              <label style="display:inline-flex; align-items:center; gap:5px; font-size:0.78rem; margin-left:auto; cursor:pointer;">
                <input id="studio-v27-summary" type="checkbox" ${showSummary ? 'checked' : ''} />
                <span>Summary Card</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Remediation Checkpoints -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Remediation Checkpoints (${checkpoints.length} / 6)</span>
          <div class="studio-item-actions">
            <button type="button" id="studio-v27-autogen-cp" class="studio-mini-btn">Auto-Draft from Content</button>
            <button type="button" id="studio-v27-add-cp" class="studio-mini-btn" ${checkpoints.length >= 6 ? 'disabled' : ''}>+ Add Checkpoint</button>
          </div>
        </div>
        ${
          checkpoints.length === 0
            ? `<p class="studio-pane-hint" style="margin:4px 0 0;">No checkpoints yet. Click <strong>Auto-Draft from Content</strong> to generate instant recall gates with automatic rewind remediation.</p>`
            : `<div style="display:grid; gap:8px; margin-top:6px;">
                ${checkpoints
                  .map(
                    (cp, idx) => `
                  <div style="padding:8px; border-radius:6px; border:1px solid var(--stj-border, rgba(148,163,184,0.28)); display:grid; gap:6px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                      <strong style="font-size:0.78rem;">Checkpoint ${idx + 1} · t=${Number(cp.t ?? 0.5).toFixed(2)}</strong>
                      <div style="display:flex; gap:6px; align-items:center;">
                        <label class="studio-pane-hint">Trigger t
                          <input type="number" step="0.05" min="0.08" max="0.95" value="${Number(cp.t ?? 0.5).toFixed(2)}" data-cp-field="t" data-cp-idx="${idx}" class="studio-input" style="width:68px; padding:2px 5px; display:inline-block; margin-left:3px;" />
                        </label>
                        <label class="studio-pane-hint">Rewind t
                          <input type="number" step="0.05" min="0" max="0.90" value="${Number(cp.rewindTo ?? 0).toFixed(2)}" data-cp-field="rewindTo" data-cp-idx="${idx}" class="studio-input" style="width:68px; padding:2px 5px; display:inline-block; margin-left:3px;" />
                        </label>
                        <button type="button" class="studio-mini-btn studio-mini-danger" data-cp-del="${idx}">Remove</button>
                      </div>
                    </div>
                    <div class="studio-row-2">
                      <input class="studio-input" type="text" data-cp-field="title" data-cp-idx="${idx}" value="${esc(cp.title)}" placeholder="Checkpoint title" />
                      <input class="studio-input" type="text" data-cp-field="topic" data-cp-idx="${idx}" value="${esc(cp.topic || '')}" placeholder="Topic badge (for summary card)" />
                    </div>
                    <input class="studio-input" type="text" data-cp-field="prompt" data-cp-idx="${idx}" value="${esc(cp.prompt)}" placeholder="Question prompt shown to learner" />
                    <div style="display:grid; gap:4px;">
                      ${[0, 1, 2]
                        .map(
                          (oi) => `
                        <div style="display:flex; align-items:center; gap:6px;">
                          <label style="display:inline-flex; align-items:center; gap:3px; font-size:0.74rem; white-space:nowrap;">
                            <input type="radio" name="studio-cp-ans-${idx}" data-cp-ans="${idx}" data-cp-opt="${oi}" ${cp.answer === oi ? 'checked' : ''} />
                            <span>Correct</span>
                          </label>
                          <input class="studio-input" type="text" data-cp-opt-text="${idx}" data-opt="${oi}" value="${esc(cp.options[oi] || '')}" placeholder="Choice ${oi + 1}" />
                        </div>
                      `
                        )
                        .join('')}
                    </div>
                    <input class="studio-input studio-input-subtle" type="text" data-cp-field="explanation" data-cp-idx="${idx}" value="${esc(cp.explanation)}" placeholder="Explanation spoken & shown after answering" />
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>

      <!-- 3. Cross-Cartridge Next-Step Links -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Cross-Cartridge Next-Step Links (${links.length} / 3)</span>
          <button type="button" id="studio-v27-add-link" class="studio-mini-btn" ${links.length >= 3 ? 'disabled' : ''}>+ Add Link Chip</button>
        </div>
        <datalist id="studio-v27-cartridge-list">${catalogOptions}</datalist>
        ${
          links.length === 0
            ? `<p class="studio-pane-hint" style="margin:4px 0 0;">Optional: add clickable jump chips on stage that launch a companion cartridge directly via <code>load-cartridge</code>.</p>`
            : `<div style="display:grid; gap:6px; margin-top:6px;">
                ${links
                  .map(
                    (lnk, idx) => `
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                    <input class="studio-input" style="flex:1; min-width:130px;" type="text" data-lnk-field="label" data-lnk-idx="${idx}" value="${esc(lnk.label)}" placeholder="Chip label (e.g. Next: Altar)" />
                    <input class="studio-input" style="flex:1; min-width:150px;" list="studio-v27-cartridge-list" type="text" data-lnk-field="cartridgeId" data-lnk-idx="${idx}" value="${esc(lnk.cartridgeId)}" placeholder="Cartridge ID (e.g. altar-anatomy)" />
                    <button type="button" class="studio-mini-btn studio-mini-danger" data-lnk-del="${idx}">Remove</button>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>

      <!-- 4. Persisted Visual Stage Motions & Click Interactions -->
      <div class="studio-item-block" style="margin:0;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Visual Stage Persisted Behaviours (${motions.length} motions · ${interactions.length} click actions)</span>
          ${
            motions.length + interactions.length > 0
              ? `<button type="button" id="studio-v27-clear-stage-fx" class="studio-mini-btn studio-mini-danger">Clear Behaviours</button>`
              : ''
          }
        </div>
        <p class="studio-pane-hint" style="margin:4px 0 0;">
          ${
            motions.length + interactions.length === 0
              ? 'Motions and click actions added in Visual Stage automatically save here so editing forms never wipes them.'
              : [
                  ...motions.map((m) => `Motion: <code>${esc(m.kind)}</code> → <code>${esc(m.target)}</code>`),
                  ...interactions.map((it) => `Click: <code>${esc(it.target)}</code> → <code>${esc(it.action)}</code>`),
                ].join(' · ')
          }
        </p>
      </div>
    </div>
  `;

  // Bind audio & mastery settings
  const audioSel = ctx.bodyEl.querySelector<HTMLSelectElement>('#studio-v27-audio-theme');
  audioSel?.addEventListener('change', () => {
    spec.audio = { ...(spec.audio || {}), theme: audioSel.value as StudioAudioTheme };
    ctx.updateBadgeLabel();
    ctx.compileNow(true);
    previewStudioAudioTheme(audioSel.value as StudioAudioTheme);
  });

  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-v27-test-audio')?.addEventListener('click', () => {
    previewStudioAudioTheme((spec.audio?.theme || 'classroom') as StudioAudioTheme);
  });

  ctx.bodyEl.querySelector<HTMLInputElement>('#studio-v27-passmark')?.addEventListener('input', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    if (!Number.isFinite(val)) return;
    spec.assessment = { ...(spec.assessment || {}), passMark: Math.max(40, Math.min(100, Math.round(val))) };
    ctx.scheduleCompile();
  });

  ctx.bodyEl.querySelector<HTMLInputElement>('#studio-v27-summary')?.addEventListener('change', (e) => {
    spec.assessment = { ...(spec.assessment || {}), summary: (e.target as HTMLInputElement).checked };
    ctx.compileNow(true);
  });

  // Bind Checkpoints
  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-v27-autogen-cp')?.addEventListener('click', () => {
    const generated = autoGenerateCheckpointsFromSpec(spec);
    if (!generated.length) {
      ctx.setStatus('Add content to your cartridge first so checkpoints can be drafted.', true);
      return;
    }
    spec.checkpoints = generated;
    spec.assessment = { passMark: spec.assessment?.passMark ?? 80, summary: true };
    ctx.updateBadgeLabel();
    renderV270EnhancementsBody(ctx);
    ctx.compileNow(true);
    ctx.setStatus(`Drafted ${generated.length} remediation checkpoint${generated.length === 1 ? '' : 's'} offline.`);
  });

  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-v27-add-cp')?.addEventListener('click', () => {
    if (!Array.isArray(spec.checkpoints)) spec.checkpoints = [];
    if (spec.checkpoints.length >= 6) return;
    const nextIdx = spec.checkpoints.length;
    const nextT = Math.min(0.9, Number((0.25 + nextIdx * 0.2).toFixed(2)));
    const newCp: StudioCheckpointSpec = {
      title: `Check ${nextIdx + 1}`,
      topic: `Concept ${nextIdx + 1}`,
      t: nextT,
      rewindTo: Math.max(0, Number((nextT - 0.2).toFixed(2))),
      prompt: 'Which statement best summarises this key concept?',
      options: ['Accurate key concept', 'Common misconception', 'Unrelated idea'],
      answer: 0,
      explanation: 'Review the visual cue on stage to reinforce this concept.',
    };
    spec.checkpoints.push(newCp);
    spec.assessment = { passMark: spec.assessment?.passMark ?? 80, summary: true };
    ctx.updateBadgeLabel();
    renderV270EnhancementsBody(ctx);
    ctx.compileNow(true);
  });

  ctx.bodyEl.querySelectorAll<HTMLButtonElement>('[data-cp-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.cpDel);
      if (!Array.isArray(spec.checkpoints)) return;
      spec.checkpoints.splice(idx, 1);
      ctx.updateBadgeLabel();
      renderV270EnhancementsBody(ctx);
      ctx.compileNow(true);
    });
  });

  ctx.bodyEl.querySelectorAll<HTMLInputElement>('[data-cp-field]').forEach((input) => {
    input.addEventListener('input', () => {
      const idx = Number(input.dataset.cpIdx);
      const field = input.dataset.cpField!;
      const cp = spec.checkpoints?.[idx];
      if (!cp) return;
      if (field === 't' || field === 'rewindTo') {
        const n = Number(input.value);
        if (Number.isFinite(n)) cp[field] = n;
      } else {
        (cp as unknown as Record<string, unknown>)[field] = input.value;
      }
      ctx.scheduleCompile();
    });
  });

  ctx.bodyEl.querySelectorAll<HTMLInputElement>('[data-cp-ans]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const idx = Number(radio.dataset.cpAns);
      const opt = Number(radio.dataset.cpOpt) as 0 | 1 | 2;
      const cp = spec.checkpoints?.[idx];
      if (!cp) return;
      cp.answer = opt;
      ctx.compileNow(true);
    });
  });

  ctx.bodyEl.querySelectorAll<HTMLInputElement>('[data-cp-opt-text]').forEach((input) => {
    input.addEventListener('input', () => {
      const idx = Number(input.dataset.cpOptText);
      const opt = Number(input.dataset.opt);
      const cp = spec.checkpoints?.[idx];
      if (!cp || !cp.options) return;
      cp.options[opt] = input.value;
      ctx.scheduleCompile();
    });
  });

  // Bind Cross-Cartridge Links
  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-v27-add-link')?.addEventListener('click', () => {
    if (!Array.isArray(spec.links)) spec.links = [];
    if (spec.links.length >= 3) return;
    spec.links.push({ label: 'Next Lesson', cartridgeId: 'altar-anatomy' });
    ctx.updateBadgeLabel();
    renderV270EnhancementsBody(ctx);
    ctx.compileNow(true);
  });

  ctx.bodyEl.querySelectorAll<HTMLButtonElement>('[data-lnk-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.lnkDel);
      if (!Array.isArray(spec.links)) return;
      spec.links.splice(idx, 1);
      ctx.updateBadgeLabel();
      renderV270EnhancementsBody(ctx);
      ctx.compileNow(true);
    });
  });

  ctx.bodyEl.querySelectorAll<HTMLInputElement>('[data-lnk-field]').forEach((input) => {
    input.addEventListener('input', () => {
      const idx = Number(input.dataset.lnkIdx);
      const field = input.dataset.lnkField as 'label' | 'cartridgeId';
      const lnk = spec.links?.[idx];
      if (!lnk) return;
      lnk[field] = input.value;
      ctx.scheduleCompile();
    });
  });

  // Clear Visual Stage persisted motions & interactions
  ctx.bodyEl.querySelector<HTMLButtonElement>('#studio-v27-clear-stage-fx')?.addEventListener('click', () => {
    spec.motions = [];
    spec.interactions = [];
    ctx.updateBadgeLabel();
    renderV270EnhancementsBody(ctx);
    ctx.compileNow(true);
    ctx.setStatus('Cleared persisted Visual Stage motions and click interactions.');
  });
}
