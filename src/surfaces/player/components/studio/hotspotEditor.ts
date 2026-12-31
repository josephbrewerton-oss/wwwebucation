// src/components/studio/hotspotEditor.ts
/**
 * Lazy-loaded Hotspot Diagram & BYO-SVG Pin Placer editor for Cartridge Studio.
 */
import {
  sanitizeAndFrameCustomSvg,
  type HotspotDiagramCartridgeSpec,
} from '../../services/skillCartridgeCompilers';
import {
  bindCommonMetadata,
  esc,
  renderCommonMetadataHtml,
  type StudioEditorContext,
} from './studioEditorContext';

export interface HotspotEditorState {
  activeHotspotIndex: number;
}

export function renderHotspotForm(
  spec: HotspotDiagramCartridgeSpec,
  ctx: StudioEditorContext,
  state: HotspotEditorState
): void {
  const { formHostEl, renderForm, compileNow, scheduleCompile, setStatus } = ctx;
  if (state.activeHotspotIndex >= spec.pins.length) {
    state.activeHotspotIndex = Math.max(0, spec.pins.length - 1);
  }
  const motifOptions: Array<{ value: NonNullable<HotspotDiagramCartridgeSpec['motif']>; label: string }> = [
    { value: 'machinery', label: 'Industrial Machinery / Control Panel (Primitives)' },
    { value: 'chemistry', label: 'Chemistry Lab Bench (Beaker + Flask + Dial)' },
    { value: 'astronomy', label: 'Astronomy & Atomic Physics (Planet + Atom + Star)' },
    { value: 'finance', label: 'UK Money & Finance (Banknote + Coins + Card)' },
    { value: 'card-game', label: 'Playing Cards & Probability Table' },
    { value: 'safety', label: 'Safety & Hazard Inspection Zone' },
    { value: 'architecture', label: 'System Architecture / Floorplan' },
    { value: 'generic', label: 'Clean Neutral Schematic Grid (Primitives)' },
  ];
  const palette = ['#38bdf8', '#10b981', '#a78bfa', '#fb923c', '#f472b6', '#facc15'];

  const framedSvg =
    spec.customSvg && /<svg[\s>]/i.test(spec.customSvg)
      ? sanitizeAndFrameCustomSvg(spec.customSvg, {
          x: 26,
          y: 72,
          width: 430,
          height: 340,
          pad: 12,
          clipId: 'studio-hot-preview-clip',
          rx: 8,
        })
      : null;
  const hasCustomSvg = Boolean(framedSvg && framedSvg.hasContent);
  const svgStatusText =
    hasCustomSvg && framedSvg
      ? `Custom SVG loaded · viewBox ${framedSvg.viewBox.x} ${framedSvg.viewBox.y} ${framedSvg.viewBox.width} ${framedSvg.viewBox.height}${framedSvg.strippedUnsafeCount > 0 ? ` · ${framedSvg.strippedUnsafeCount} unsafe construct(s) stripped` : ''} — click anywhere below to position pins directly on your diagram.`
      : 'Optional: upload or paste any SVG diagram (science diagram, floorplan, circuit, anatomy). Scripts are automatically stripped.';

  // Map SVG diagram box (x: 26..456, y: 72..412) to 0..100% on the interactive placer canvas for 1:1 alignment
  const pinMarkersHtml = spec.pins
    .map((p, idx) => {
      const px = typeof p.x === 'number' && Number.isFinite(p.x) ? p.x : 132 + (idx % 3) * 105;
      const py = typeof p.y === 'number' && Number.isFinite(p.y) ? p.y : 146 + Math.floor(idx / 3) * 140;
      const leftPct = Math.max(4, Math.min(96, ((px - 26) / 430) * 100));
      const topPct = Math.max(6, Math.min(94, ((py - 72) / 340) * 100));
      const active = idx === state.activeHotspotIndex;
      return `
          <button
            type="button"
            class="studio-pin-marker${active ? ' is-active' : ''}"
            data-select-pin="${idx}"
            style="left:${leftPct.toFixed(1)}%; top:${topPct.toFixed(1)}%; background:${palette[idx % palette.length]}; z-index:2;"
            title="Pin ${idx + 1}: ${esc(p.label)} (${esc(px)}, ${esc(py)})"
          >${idx + 1}</button>
        `;
    })
    .join('');

  const canvasBackdropSvg =
    hasCustomSvg && framedSvg
      ? `<svg viewBox="26 72 430 340" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${framedSvg.clipDefSvg}</defs>${framedSvg.framedGroupSvg}</svg>`
      : '';

  const extraMeta = `
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-motif">Visual Motif ${hasCustomSvg ? '(Overridden by Custom SVG)' : ''}</label>
        <select id="studio-hotspot-motif" class="studio-select" ${hasCustomSvg ? 'disabled' : ''}>
          ${motifOptions
            .map((m) => `<option value="${esc(m.value)}" ${spec.motif === m.value ? 'selected' : ''}>${esc(m.label)}</option>`)
            .join('')}
        </select>
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-hotspot-sub">Instruction Subtitle</label>
        <input id="studio-hotspot-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" />
      </div>
    `;

  formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(spec, extraMeta)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-hotspot-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${
              spec.customSvg
                ? '<button type="button" id="studio-hotspot-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>'
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.78rem; color:${hasCustomSvg ? '#0f766e' : '#64748b'}; margin:0.25rem 0 0.5rem;">
          ${esc(svgStatusText)}
        </p>
        <textarea id="studio-hotspot-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here to place pins directly over your diagram.">${esc(spec.customSvg || '')}</textarea>
      </div>

      <div class="studio-pin-placer-section">
        <div class="studio-section-head">
          <span>Click Canvas to Position Pin #${state.activeHotspotIndex + 1} (${esc(spec.pins[state.activeHotspotIndex]?.label || '')})</span>
          <button type="button" id="studio-add-pin" class="studio-btn studio-btn-ghost" ${spec.pins.length >= 6 ? 'disabled' : ''}>
            + Add Pin (${spec.pins.length}/6)
          </button>
        </div>
        <div id="studio-pin-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:430/340; min-height:200px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram map to move the selected hotspot pin">
          ${canvasBackdropSvg}
          ${hasCustomSvg ? '' : `<div class="studio-pin-grid-hint">Diagram Zone (50..430 × 94..390) · Select a numbered pin or click anywhere to move Pin ${state.activeHotspotIndex + 1}</div>`}
          ${pinMarkersHtml}
        </div>
      </div>

      <div class="studio-item-list">
        ${spec.pins
          .map(
            (p, idx) => `
          <div class="studio-item-block${idx === state.activeHotspotIndex ? ' is-selected' : ''}" data-pin-card="${idx}">
            <div class="studio-item-bar">
              <button type="button" class="studio-item-index-btn" data-select-pin="${idx}">
                Pin ${idx + 1} ${idx === state.activeHotspotIndex ? '· Selected on Canvas' : '· Select to Move'}
              </button>
              <div class="studio-item-actions">
                <span class="studio-coord-readout">x:${esc(p.x ?? 200)} y:${esc(p.y ?? 200)}</span>
                <button type="button" class="studio-mini-btn studio-mini-danger" data-del-pin="${idx}" ${spec.pins.length <= 1 ? 'disabled' : ''}>Remove</button>
              </div>
            </div>
            <div class="studio-row-2">
              <div class="studio-field">
                <label class="studio-label">Pin Label</label>
                <input class="studio-input" type="text" data-pin-field="label" data-idx="${idx}" value="${esc(p.label)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Category Tag</label>
                <input class="studio-input" type="text" data-pin-field="tag" data-idx="${idx}" value="${esc(p.tag || '')}" placeholder="e.g. SAFETY" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Inspection Detail (spoken &amp; signed in BSL)</label>
              <textarea class="studio-textarea" rows="2" data-pin-field="detail" data-idx="${idx}">${esc(p.detail)}</textarea>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  bindCommonMetadata(ctx, spec);

  formHostEl.querySelector<HTMLSelectElement>('#studio-hotspot-motif')?.addEventListener('change', (e) => {
    spec.motif = (e.target as HTMLSelectElement).value as HotspotDiagramCartridgeSpec['motif'];
    compileNow(true);
  });
  formHostEl.querySelector<HTMLInputElement>('#studio-hotspot-sub')?.addEventListener('input', (e) => {
    spec.subtitle = (e.target as HTMLInputElement).value;
    scheduleCompile();
  });

  formHostEl.querySelector<HTMLInputElement>('#studio-hotspot-svg-file')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!/<svg[\s>]/i.test(text)) {
        setStatus('Selected file does not contain valid <svg> markup.', true);
        return;
      }
      spec.customSvg = text;
      renderForm();
      compileNow(true);
      setStatus(`Loaded SVG diagram "${file.name}" — click on the preview canvas to position each pin.`);
    };
    reader.readAsText(file);
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-hotspot-svg-clear')?.addEventListener('click', () => {
    spec.customSvg = undefined;
    renderForm();
    compileNow(true);
    setStatus('Cleared custom SVG — reverted to schematic motif.');
  });

  formHostEl.querySelector<HTMLTextAreaElement>('#studio-hotspot-svg-raw')?.addEventListener('change', (e) => {
    const raw = (e.target as HTMLTextAreaElement).value.trim();
    spec.customSvg = raw && /<svg[\s>]/i.test(raw) ? raw : undefined;
    renderForm();
    compileNow(true);
  });

  const canvasEl = formHostEl.querySelector<HTMLDivElement>('#studio-pin-canvas');
  canvasEl?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-select-pin]')) return;
    const rect = canvasEl.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const pin = spec.pins[state.activeHotspotIndex];
    if (!pin) return;
    pin.x = Math.round(Math.max(50, Math.min(430, 26 + relX * 430)));
    pin.y = Math.round(Math.max(94, Math.min(390, 72 + relY * 340)));
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-select-pin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeHotspotIndex = Number(btn.dataset.selectPin);
      renderForm();
    });
  });

  formHostEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-pin-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.pinField!;
      const pin = spec.pins[idx];
      if (!pin) return;
      (pin as any)[field] = el.value;
      scheduleCompile();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-pin')?.addEventListener('click', () => {
    if (spec.pins.length >= 6) return;
    spec.pins.push({
      label: `Hotspot ${spec.pins.length + 1}`,
      tag: 'CHECK',
      detail: 'Describe what the learner or inspector should check at this point.',
      x: 240,
      y: 240,
    });
    state.activeHotspotIndex = spec.pins.length - 1;
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-pin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.pins.length <= 1) return;
      spec.pins.splice(Number(btn.dataset.delPin), 1);
      state.activeHotspotIndex = Math.min(state.activeHotspotIndex, spec.pins.length - 1);
      renderForm();
      compileNow(true);
    });
  });
}
