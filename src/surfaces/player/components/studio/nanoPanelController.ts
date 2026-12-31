// src/components/studio/nanoPanelController.ts
/**
 * Lazy-loaded "Guide Me, Nano" on-device co-authoring panel controller
 * for Cartridge Studio. Encapsulates hardware checks, batch execution,
 * human-in-the-loop diff checklist review, and clean abort/unmount handling.
 */
import { navigate } from '../../../../router';
import type {
  AnySkillCartridgeSpec,
  SkillCartridgeKind,
} from '../../services/skillCartridgeCompilers';
import type {
  NanoGuideMode,
  NanoGuideResult,
  NanoHardwareStatus,
  NanoProposalItem,
} from '../../services/studioNanoGuide';
import { esc } from './studioEditorContext';

export interface StudioNanoPanelOptions {
  panelEl: HTMLDivElement;
  getActiveKind: () => SkillCartridgeKind;
  getCurrentSpec: () => AnySkillCartridgeSpec;
  onApplySpec: (nextSpec: AnySkillCartridgeSpec, appliedCount: number) => void;
  setStatus: (msg: string, isError?: boolean) => void;
}

export interface StudioNanoPanelController {
  ensureLoaded: (forceRecheck?: boolean) => Promise<void>;
  syncTemplateHints: () => void;
  clearStagedProposals: () => void;
  destroy: () => void;
}

export function createStudioNanoPanelController(
  opts: StudioNanoPanelOptions
): StudioNanoPanelController {
  const { panelEl, getActiveKind, getCurrentSpec, onApplySpec, setStatus } = opts;

  const nanoHwStatusEl = panelEl.querySelector<HTMLDivElement>('#studio-nano-hw-status')!;
  const nanoModeEnrichBtn = panelEl.querySelector<HTMLButtonElement>('#studio-nano-mode-enrich')!;
  const nanoModeDraftBtn = panelEl.querySelector<HTMLButtonElement>('#studio-nano-mode-draft')!;
  const nanoPromptLabelEl = panelEl.querySelector<HTMLLabelElement>('#studio-nano-prompt-label')!;
  const nanoPromptEl = panelEl.querySelector<HTMLTextAreaElement>('#studio-nano-prompt')!;
  const nanoRunBtn = panelEl.querySelector<HTMLButtonElement>('#studio-nano-run')!;
  const nanoStopBtn = panelEl.querySelector<HTMLButtonElement>('#studio-nano-stop')!;
  const nanoRecheckBtn = panelEl.querySelector<HTMLButtonElement>('#studio-nano-recheck')!;
  const nanoProgressEl = panelEl.querySelector<HTMLSpanElement>('#studio-nano-progress')!;
  const nanoReviewEl = panelEl.querySelector<HTMLDivElement>('#studio-nano-review')!;

  let nanoGuideMod: typeof import('../../services/studioNanoGuide') | null = null;
  let nanoHwStatus: NanoHardwareStatus | null = null;
  let nanoMode: NanoGuideMode = 'enrich';
  let nanoRunning = false;
  let nanoAbortController: AbortController | null = null;
  let nanoProposals: NanoProposalItem[] = [];
  let nanoLastResult: NanoGuideResult | null = null;
  const nanoApprovedIds = new Set<string>();

  function clearStagedProposals() {
    if (nanoAbortController) {
      nanoAbortController.abort();
      nanoAbortController = null;
    }
    nanoRunning = false;
    nanoProposals = [];
    nanoLastResult = null;
    nanoApprovedIds.clear();
    nanoStopBtn.hidden = true;
    nanoRunBtn.disabled = Boolean(nanoHwStatus && !nanoHwStatus.available);
    nanoRunBtn.textContent = 'Ask Nano for Suggestions';
    nanoProgressEl.textContent = '';
    nanoReviewEl.hidden = true;
    nanoReviewEl.innerHTML = '';
  }

  function syncTemplateHints() {
    if (!nanoGuideMod) return;
    const hint = nanoGuideMod.getNanoGuideTemplateHint(getActiveKind());
    nanoModeEnrichBtn.textContent = hint.enrichLabel;
    nanoModeDraftBtn.textContent = hint.draftLabel;
    const isDraft = nanoMode === 'draft';
    nanoModeEnrichBtn.classList.toggle('is-active', !isDraft);
    nanoModeDraftBtn.classList.toggle('is-active', isDraft);
    nanoModeEnrichBtn.setAttribute('aria-pressed', String(!isDraft));
    nanoModeDraftBtn.setAttribute('aria-pressed', String(isDraft));
    nanoPromptLabelEl.textContent = isDraft
      ? 'Topic or rough notes to draft from (you approve every item before applying)'
      : 'Optional instructions for Nano (leave blank to fill missing data gaps 1-by-1 & fix errors)';
    nanoPromptEl.placeholder = isDraft ? hint.draftPlaceholder : hint.enrichPlaceholder;
  }

  function renderHwStatus() {
    if (!nanoHwStatus) return;
    nanoHwStatusEl.className = `studio-nano-status ${nanoHwStatus.available ? 'is-ready' : 'is-eco'}`;
    if (nanoHwStatus.available) {
      nanoHwStatusEl.innerHTML = `<span>${esc(nanoHwStatus.message)}</span>`;
      nanoRecheckBtn.hidden = true;
      nanoRunBtn.disabled = nanoRunning;
    } else {
      nanoHwStatusEl.innerHTML = `
        <span>${esc(nanoHwStatus.message)}</span>
        <button type="button" class="studio-mini-btn" id="studio-nano-open-settings">Open AI Settings</button>
      `;
      nanoHwStatusEl.querySelector<HTMLButtonElement>('#studio-nano-open-settings')?.addEventListener('click', () => {
        void navigate('settings');
      });
      nanoRecheckBtn.hidden = false;
      nanoRunBtn.disabled = true;
    }
  }

  function renderReviewList() {
    if (!nanoLastResult && nanoProposals.length === 0) {
      nanoReviewEl.hidden = true;
      nanoReviewEl.innerHTML = '';
      return;
    }
    const total = nanoProposals.length;
    const approvedCount = nanoProposals.filter((p) => nanoApprovedIds.has(p.id)).length;
    const warnings = nanoLastResult?.warnings || [];
    const warningsHtml = warnings.length
      ? `<div class="studio-nano-warnings">${warnings.map((w) => `<div>${esc(w)}</div>`).join('')}</div>`
      : '';

    if (total === 0 && nanoLastResult) {
      nanoReviewEl.hidden = false;
      nanoReviewEl.innerHTML = `
        ${warningsHtml}
        <div class="studio-nano-review-head">
          <span>${esc(nanoLastResult.summary)}</span>
          <button type="button" class="studio-mini-btn" id="studio-nano-discard">Dismiss</button>
        </div>
      `;
      nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-discard')?.addEventListener('click', clearStagedProposals);
      return;
    }

    const cardsHtml = nanoProposals
      .map((p) => {
        const checked = nanoApprovedIds.has(p.id);
        const diffsHtml = p.diffs
          .map(
            (d) => `
              <div class="studio-nano-diff-row">
                <span class="studio-nano-diff-label">${esc(d.label)}</span>
                <span class="studio-nano-diff-before">${esc(d.before)}</span>
                <span aria-hidden="true">→</span>
                <span class="studio-nano-diff-after">${esc(d.after)}</span>
              </div>`
          )
          .join('');
        return `
          <label class="studio-nano-card ${checked ? 'is-checked' : ''}">
            <input type="checkbox" class="studio-nano-check" data-prop-id="${esc(p.id)}" ${checked ? 'checked' : ''} />
            <div class="studio-nano-card-body">
              <div class="studio-nano-card-top">
                <span class="studio-nano-badge">${esc(p.badge)}</span>
                <strong>${esc(p.title)}</strong>
                ${p.reason ? `<span class="studio-pane-hint">· ${esc(p.reason)}</span>` : ''}
              </div>
              <div class="studio-nano-diffs">${diffsHtml}</div>
            </div>
          </label>
        `;
      })
      .join('');

    const headingTitle = nanoRunning
      ? `Live Suggestions (${approvedCount}/${total} ready so far…)`
      : `Staged Suggestions (${approvedCount}/${total} selected)`;
    const headingSub = nanoRunning
      ? 'Working 1 item at a time on-device. Click Stop anytime to apply what is ready.'
      : nanoLastResult?.summary || '';

    nanoReviewEl.hidden = false;
    nanoReviewEl.innerHTML = `
      ${warningsHtml}
      <div class="studio-nano-review-head">
        <div>
          <strong>${esc(headingTitle)}</strong>
          <span class="studio-pane-hint" style="display:block;">${esc(headingSub)}</span>
        </div>
        <div class="studio-nano-review-actions">
          <button type="button" class="studio-mini-btn" id="studio-nano-select-all">Select All</button>
          <button type="button" class="studio-mini-btn" id="studio-nano-clear-all">Clear</button>
          <button type="button" class="studio-btn studio-btn-primary" id="studio-nano-apply" ${nanoRunning || approvedCount === 0 ? 'disabled' : ''}>
            Apply Approved (${approvedCount})
          </button>
          <button type="button" class="studio-mini-btn studio-mini-danger" id="studio-nano-discard" ${nanoRunning ? 'disabled' : ''}>Discard</button>
        </div>
      </div>
      <div class="studio-nano-list">${cardsHtml}</div>
    `;

    nanoReviewEl.querySelectorAll<HTMLInputElement>('.studio-nano-check').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.dataset.propId || '';
        if (!id) return;
        if (chk.checked) nanoApprovedIds.add(id);
        else nanoApprovedIds.delete(id);
        renderReviewList();
      });
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-select-all')?.addEventListener('click', () => {
      nanoProposals.forEach((p) => nanoApprovedIds.add(p.id));
      renderReviewList();
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-clear-all')?.addEventListener('click', () => {
      nanoApprovedIds.clear();
      renderReviewList();
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-discard')?.addEventListener('click', () => {
      clearStagedProposals();
      setStatus('Discarded staged Nano suggestions — cartridge unchanged.');
    });

    nanoReviewEl.querySelector<HTMLButtonElement>('#studio-nano-apply')?.addEventListener('click', () => {
      if (!nanoGuideMod || nanoApprovedIds.size === 0) return;
      const { nextSpec, appliedCount } = nanoGuideMod.applyStudioNanoProposals(
        getCurrentSpec(),
        nanoProposals,
        nanoApprovedIds,
        { replaceExistingOnDraft: nanoLastResult?.mode === 'draft' }
      );
      if (appliedCount === 0) return;
      clearStagedProposals();
      onApplySpec(nextSpec, appliedCount);
    });
  }

  async function ensureLoaded(forceRecheck = false) {
    if (!nanoGuideMod) {
      nanoHwStatusEl.textContent = 'Loading Guide Me, Nano module…';
      nanoGuideMod = await import('../../services/studioNanoGuide');
    }
    syncTemplateHints();
    if (!nanoHwStatus || forceRecheck) {
      nanoHwStatusEl.textContent = 'Checking on-device Gemini Nano availability…';
      nanoHwStatus = await nanoGuideMod.checkStudioNanoAvailability();
    }
    renderHwStatus();
  }

  nanoModeEnrichBtn.addEventListener('click', () => {
    nanoMode = 'enrich';
    syncTemplateHints();
  });

  nanoModeDraftBtn.addEventListener('click', () => {
    nanoMode = 'draft';
    syncTemplateHints();
  });

  nanoRecheckBtn.addEventListener('click', () => {
    void ensureLoaded(true);
  });

  nanoStopBtn.addEventListener('click', () => {
    if (nanoAbortController) {
      nanoAbortController.abort();
      nanoProgressEl.textContent = 'Stopping after current item…';
    }
  });

  nanoRunBtn.addEventListener('click', async () => {
    if (nanoRunning) return;
    await ensureLoaded(false);
    if (!nanoGuideMod || !nanoHwStatus?.available) return;

    const promptText = nanoPromptEl.value.trim();
    if (nanoMode === 'draft' && !promptText) {
      nanoProgressEl.textContent = 'Enter a short topic or rough notes first so Nano knows what to draft.';
      nanoPromptEl.focus();
      return;
    }

    nanoRunning = true;
    nanoProposals = [];
    nanoLastResult = null;
    nanoApprovedIds.clear();
    const seenProposalIds = new Set<string>();
    nanoReviewEl.hidden = true;
    nanoAbortController = new AbortController();
    nanoRunBtn.disabled = true;
    nanoRunBtn.textContent = 'Thinking locally…';
    nanoStopBtn.hidden = false;
    nanoProgressEl.textContent = 'Starting on-device Gemini Nano session…';

    try {
      const result = await nanoGuideMod.runStudioNanoGuide({
        spec: getCurrentSpec(),
        mode: nanoMode,
        userPrompt: promptText,
        signal: nanoAbortController.signal,
        onProgress: (done, total, msg) => {
          nanoProgressEl.textContent = total > 1 ? `[${done}/${total}] ${msg}` : msg;
        },
        onProposal: (proposal) => {
          if (seenProposalIds.has(proposal.id)) return;
          seenProposalIds.add(proposal.id);
          nanoProposals.push(proposal);
          if (proposal.defaultApproved) nanoApprovedIds.add(proposal.id);
          renderReviewList();
        },
      });
      nanoRunning = false;
      nanoLastResult = result;
      nanoProposals = result.proposals;
      result.proposals.forEach((p) => {
        if (!seenProposalIds.has(p.id) && p.defaultApproved) {
          nanoApprovedIds.add(p.id);
        }
      });
      nanoProgressEl.textContent = result.aborted
        ? `Stopped early · ${result.proposals.length} suggestion(s) ready to review.`
        : `Done · ${result.proposals.length} suggestion(s) staged for your review.`;
      renderReviewList();
    } catch (err: any) {
      nanoRunning = false;
      nanoProgressEl.textContent = `Nano run failed: ${String(err?.message || 'unexpected error')}`;
      if (nanoProposals.length > 0) renderReviewList();
    } finally {
      nanoRunning = false;
      nanoAbortController = null;
      nanoStopBtn.hidden = true;
      nanoRunBtn.disabled = Boolean(nanoHwStatus && !nanoHwStatus.available);
      nanoRunBtn.textContent = 'Ask Nano for Suggestions';
    }
  });

  function destroy() {
    if (nanoAbortController) {
      nanoAbortController.abort();
      nanoAbortController = null;
    }
  }

  return {
    ensureLoaded,
    syncTemplateHints,
    clearStagedProposals,
    destroy,
  };
}
