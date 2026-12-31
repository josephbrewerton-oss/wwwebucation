// src/components/studio/standardEditors.ts
/**
 * Lightweight synchronous text-based Studio template editors:
 * Slide Deck, Scenario Quiz, and Decodable Storybook.
 * Bundled statically with Studio so the default landing view renders with zero async hop.
 */
import type {
  ScenarioQuizCartridgeSpec,
  SlideDeckCartridgeSpec,
  StorybookCartridgeSpec,
} from '../../services/skillCartridgeCompilers';
import {
  bindCommonMetadata,
  esc,
  renderCommonMetadataHtml,
  type StudioEditorContext,
} from './studioEditorContext';

export function renderSlideDeckForm(
  spec: SlideDeckCartridgeSpec,
  ctx: StudioEditorContext
): void {
  const { formHostEl, renderForm, compileNow, scheduleCompile } = ctx;
  formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(spec)}
      <div class="studio-section-head">
        <span>Slides (${spec.slides.length} / 10)</span>
        <button type="button" id="studio-add-slide" class="studio-btn studio-btn-ghost" ${spec.slides.length >= 10 ? 'disabled' : ''}>
          + Add Slide
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.slides
          .map(
            (sl, idx) => `
          <div class="studio-item-block" data-slide-idx="${idx}">
            <div class="studio-item-bar">
              <span class="studio-item-index">Slide ${idx + 1}</span>
              <div class="studio-item-actions">
                <button type="button" class="studio-mini-btn" data-move-slide="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move slide up">↑</button>
                <button type="button" class="studio-mini-btn" data-move-slide="${idx}" data-dir="1" ${idx === spec.slides.length - 1 ? 'disabled' : ''} aria-label="Move slide down">↓</button>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-slide="${idx}" ${spec.slides.length <= 1 ? 'disabled' : ''}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Heading</label>
                <input class="studio-input" type="text" data-slide-field="heading" data-idx="${idx}" value="${esc(sl.heading)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Section Label</label>
                <input class="studio-input" type="text" data-slide-field="badge" data-idx="${idx}" value="${esc(sl.badge || '')}" placeholder="e.g. STEP 1" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Subtitle</label>
              <input class="studio-input" type="text" data-slide-field="subtitle" data-idx="${idx}" value="${esc(sl.subtitle || '')}" />
            </div>
            <div class="studio-field">
              <label class="studio-label">Key Points (one bullet per line, max 5)</label>
              <textarea class="studio-textarea" rows="3" data-slide-field="bullets" data-idx="${idx}">${esc((sl.bullets || []).join('\n'))}</textarea>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Key Takeaway Callout</label>
                <input class="studio-input" type="text" data-slide-field="callout" data-idx="${idx}" value="${esc(sl.callout || '')}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Spoken / BSL Narration Note</label>
                <input class="studio-input" type="text" data-slide-field="notes" data-idx="${idx}" value="${esc(sl.notes || '')}" />
              </div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  bindCommonMetadata(ctx, spec);

  formHostEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-slide-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.slideField!;
      const sl = spec.slides[idx];
      if (!sl) return;
      if (field === 'bullets') {
        sl.bullets = el.value.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 5);
      } else {
        (sl as any)[field] = el.value;
      }
      scheduleCompile();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-slide')?.addEventListener('click', () => {
    if (spec.slides.length >= 10) return;
    spec.slides.push({
      badge: `SLIDE ${spec.slides.length + 1}`,
      heading: 'New Slide Heading',
      subtitle: 'Supporting summary line',
      bullets: ['First clear takeaway point', 'Second actionable step'],
      callout: 'Remember to verify before continuing.',
      notes: 'New slide narration for speech and BSL signing.',
    });
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-move-slide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.moveSlide);
      const dir = Number(btn.dataset.dir);
      const target = idx + dir;
      if (target < 0 || target >= spec.slides.length) return;
      const [item] = spec.slides.splice(idx, 1);
      spec.slides.splice(target, 0, item);
      renderForm();
      compileNow(true);
    });
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-slide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.slides.length <= 1) return;
      spec.slides.splice(Number(btn.dataset.delSlide), 1);
      renderForm();
      compileNow(true);
    });
  });
}

export function renderScenarioForm(
  spec: ScenarioQuizCartridgeSpec,
  ctx: StudioEditorContext
): void {
  const { formHostEl, renderForm, compileNow, scheduleCompile } = ctx;
  const extraMeta = `
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-scen-sub">Quiz Instruction Subtitle</label>
        <input id="studio-scen-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" />
      </div>
    `;
  formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(spec, extraMeta)}
      <div class="studio-section-head">
        <span>Decision Scenarios (${spec.questions.length} / 10)</span>
        <button type="button" id="studio-add-q" class="studio-btn studio-btn-ghost" ${spec.questions.length >= 10 ? 'disabled' : ''}>
          + Add Scenario
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.questions
          .map(
            (q, qIdx) => `
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Scenario ${qIdx + 1}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-q="${qIdx}" ${spec.questions.length <= 1 ? 'disabled' : ''}>Remove</button>
            </div>
            <div class="studio-field">
              <label class="studio-label">Situation Prompt</label>
              <textarea class="studio-textarea" rows="2" data-q-situation="${qIdx}">${esc(q.situation)}</textarea>
            </div>
            <div class="studio-option-list">
              ${q.options
                .map(
                  (opt, oIdx) => `
                <div class="studio-option-row">
                  <label class="studio-radio-label">
                    <input type="radio" name="correct-q-${qIdx}" data-q-correct="${qIdx}" data-opt-idx="${oIdx}" ${opt.correct ? 'checked' : ''} />
                    <span>Correct</span>
                  </label>
                  <div class="studio-option-inputs">
                    <input class="studio-input" type="text" data-opt-field="label" data-q="${qIdx}" data-o="${oIdx}" value="${esc(opt.label)}" placeholder="Choice label" />
                    <input class="studio-input studio-input-subtle" type="text" data-opt-field="feedback" data-q="${qIdx}" data-o="${oIdx}" value="${esc(opt.feedback)}" placeholder="Immediate feedback shown when selected" />
                  </div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  bindCommonMetadata(ctx, spec);

  formHostEl.querySelector<HTMLInputElement>('#studio-scen-sub')?.addEventListener('input', (e) => {
    spec.subtitle = (e.target as HTMLInputElement).value;
    scheduleCompile();
  });

  formHostEl.querySelectorAll<HTMLTextAreaElement>('[data-q-situation]').forEach((el) => {
    el.addEventListener('input', () => {
      const q = spec.questions[Number(el.dataset.qSituation)];
      if (q) {
        q.situation = el.value;
        scheduleCompile();
      }
    });
  });

  formHostEl.querySelectorAll<HTMLInputElement>('[data-q-correct]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const qIdx = Number(radio.dataset.qCorrect);
      const oIdx = Number(radio.dataset.optIdx);
      spec.questions[qIdx]?.options.forEach((o, i) => {
        o.correct = i === oIdx;
      });
      compileNow(true);
    });
  });

  formHostEl.querySelectorAll<HTMLInputElement>('[data-opt-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const q = spec.questions[Number(el.dataset.q)];
      const opt = q?.options[Number(el.dataset.o)];
      if (!opt) return;
      if (el.dataset.optField === 'label') opt.label = el.value;
      else opt.feedback = el.value;
      scheduleCompile();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-q')?.addEventListener('click', () => {
    if (spec.questions.length >= 10) return;
    spec.questions.push({
      situation: 'Describe a realistic decision or dilemma learners must solve.',
      options: [
        { label: 'Recommended safe action', correct: true, feedback: 'Correct. This follows approved guidance.' },
        { label: 'Common shortcut / misconception', correct: false, feedback: 'Not safe — explain why this fails.' },
        { label: 'Alternative incorrect choice', correct: false, feedback: 'Incorrect — review the core rule.' },
      ],
    });
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-q]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.questions.length <= 1) return;
      spec.questions.splice(Number(btn.dataset.delQ), 1);
      renderForm();
      compileNow(true);
    });
  });
}

export function renderStorybookForm(
  spec: StorybookCartridgeSpec,
  ctx: StudioEditorContext
): void {
  const { formHostEl, renderForm, compileNow, scheduleCompile } = ctx;
  const extraMeta = `
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-book-sound">Focus Phonics Sound (optional)</label>
        <input id="studio-book-sound" class="studio-input" type="text" maxlength="16" value="${esc(spec.focusSound || '')}" placeholder="e.g. oa, sh, igh" />
      </div>
    `;
  formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(spec, extraMeta)}
      <div class="studio-section-head">
        <span>Story Pages (${spec.pages.length} / 10)</span>
        <button type="button" id="studio-add-page" class="studio-btn studio-btn-ghost" ${spec.pages.length >= 10 ? 'disabled' : ''}>
          + Add Page
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.pages
          .map(
            (pg, idx) => `
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Page ${idx + 1}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-page="${idx}" ${spec.pages.length <= 1 ? 'disabled' : ''}>Remove</button>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Page Heading</label>
                <input class="studio-input" type="text" data-pg-field="heading" data-idx="${idx}" value="${esc(pg.heading || `Page ${idx + 1}`)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Illustration Icon</label>
                <input class="studio-input" type="text" maxlength="8" data-pg-field="emoji" data-idx="${idx}" value="${esc(pg.emoji || '📖')}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Decodable Sentence (each word becomes a clickable sound-button tile)</label>
              <textarea class="studio-textarea" rows="2" data-pg-field="text" data-idx="${idx}">${esc(pg.text)}</textarea>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  bindCommonMetadata(ctx, spec);

  formHostEl.querySelector<HTMLInputElement>('#studio-book-sound')?.addEventListener('input', (e) => {
    spec.focusSound = (e.target as HTMLInputElement).value;
    scheduleCompile();
  });

  formHostEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-pg-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const pg = spec.pages[Number(el.dataset.idx)];
      if (!pg) return;
      (pg as any)[el.dataset.pgField!] = el.value;
      scheduleCompile();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-page')?.addEventListener('click', () => {
    if (spec.pages.length >= 10) return;
    spec.pages.push({
      heading: `Page ${spec.pages.length + 1}`,
      emoji: '🌟',
      text: 'Write a clear short sentence for learners to tap and read aloud.',
    });
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.pages.length <= 1) return;
      spec.pages.splice(Number(btn.dataset.delPage), 1);
      renderForm();
      compileNow(true);
    });
  });
}
