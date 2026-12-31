// src/components/studio/dragMatchEditor.ts
/**
 * Lazy-loaded Drag-Match (Sort Buckets & Order Sequence) + BYO-SVG Drag-to-Label editor.
 */
import {
  sanitizeAndFrameCustomSvg,
  type DragMatchCartridgeSpec,
} from '../../services/skillCartridgeCompilers';
import {
  bindCommonMetadata,
  esc,
  renderCommonMetadataHtml,
  type StudioEditorContext,
} from './studioEditorContext';

export interface DragMatchEditorState {
  activeZoneIndex: number;
}

export function renderDragMatchForm(
  spec: DragMatchCartridgeSpec,
  ctx: StudioEditorContext,
  state: DragMatchEditorState
): void {
  const { formHostEl, renderForm, compileNow, scheduleCompile, setStatus } = ctx;
  const isOrder = spec.kind === 'drag-order';
  if (state.activeZoneIndex >= spec.zones.length) {
    state.activeZoneIndex = Math.max(0, spec.zones.length - 1);
  }
  const palette = ['#38bdf8', '#10b981', '#a78bfa', '#fb923c', '#f472b6', '#facc15'];
  const defaultDiagramCoords = [
    { x: 146, y: 118 },
    { x: 400, y: 118 },
    { x: 654, y: 118 },
    { x: 146, y: 232 },
    { x: 400, y: 232 },
    { x: 654, y: 232 },
  ];

  const framedSvg =
    spec.customSvg && /<svg[\s>]/i.test(spec.customSvg)
      ? sanitizeAndFrameCustomSvg(spec.customSvg, {
          x: 18,
          y: 58,
          width: 764,
          height: 240,
          pad: 10,
          clipId: 'studio-drag-preview-clip',
          rx: 8,
        })
      : null;
  const hasCustomSvg = Boolean(framedSvg && framedSvg.hasContent);
  const maxZones = hasCustomSvg ? 6 : 5;
  const svgStatusText =
    hasCustomSvg && framedSvg
      ? `Custom SVG loaded · viewBox ${framedSvg.viewBox.x} ${framedSvg.viewBox.y} ${framedSvg.viewBox.width} ${framedSvg.viewBox.height}${framedSvg.strippedUnsafeCount > 0 ? ` · ${framedSvg.strippedUnsafeCount} unsafe construct(s) stripped` : ''} — select a target zone and click on the diagram to position its drop box.`
      : 'Optional: upload or paste any SVG diagram to turn this activity into a drag-to-label diagram exercise (e.g., cell parts, circuits, anatomy).';

  const zoneMarkersHtml = hasCustomSvg
    ? spec.zones
        .map((z, idx) => {
          const def = defaultDiagramCoords[idx % defaultDiagramCoords.length];
          const zx = typeof z.x === 'number' && Number.isFinite(z.x) ? z.x : def.x;
          const zy = typeof z.y === 'number' && Number.isFinite(z.y) ? z.y : def.y;
          const leftPct = Math.max(6, Math.min(94, ((zx - 18) / 764) * 100));
          const topPct = Math.max(10, Math.min(90, ((zy - 58) / 240) * 100));
          const active = idx === state.activeZoneIndex;
          const fallbackColor = palette[idx % palette.length];
          const rawColor = (z.color || '').trim();
          const isSafeCssColor =
            /^#[0-9a-f]{3,8}$/i.test(rawColor) ||
            /^rgba?\(\s*(?:\d{1,3}\s*,\s*){2}\d{1,3}(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(rawColor) ||
            /^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/i.test(rawColor) ||
            /^[a-z]{3,20}$/i.test(rawColor);
          const color = isSafeCssColor ? rawColor : fallbackColor;
          return `
              <button
                type="button"
                class="studio-pin-marker${active ? ' is-active' : ''}"
                data-select-zone="${idx}"
                style="left:${leftPct.toFixed(1)}%; top:${topPct.toFixed(1)}%; background:${color}; width:auto; min-width:26px; padding:0 7px; border-radius:999px; font-size:0.7rem; z-index:2;"
                title="Zone ${idx + 1}: ${esc(z.label)} (${esc(zx)}, ${esc(zy)})"
              >${idx + 1}: ${esc(z.label.slice(0, 12))}</button>
            `;
        })
        .join('')
    : '';

  const zonePlacerHtml =
    hasCustomSvg && framedSvg
      ? `
      <div class="studio-pin-placer-section" style="margin-bottom:0.85rem;">
        <div class="studio-section-head">
          <span>Click Diagram to Place Target #${state.activeZoneIndex + 1} (${esc(spec.zones[state.activeZoneIndex]?.label || '')})</span>
          <button type="button" id="studio-reset-zones" class="studio-mini-btn">Reset Positions</button>
        </div>
        <div id="studio-zone-canvas" class="studio-pin-canvas" style="position:relative; aspect-ratio:764/240; min-height:132px; overflow:hidden;" role="application" aria-label="Click anywhere on diagram to move the selected drop zone">
          <svg viewBox="18 58 764 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;" aria-hidden="true"><defs>${framedSvg.clipDefSvg}</defs>${framedSvg.framedGroupSvg}</svg>
          ${zoneMarkersHtml}
        </div>
      </div>
    `
      : '';

  const extraMeta = `
      <div class="studio-field">
        <label class="studio-label" for="studio-drag-sub">Activity Prompt</label>
        <input id="studio-drag-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" />
      </div>
      <div class="studio-field studio-checkbox-field">
        <label class="studio-checkbox-label">
          <input id="studio-drag-instant" type="checkbox" ${spec.instantCheck !== false ? 'checked' : ''} />
          <span>Instant check on drop</span>
        </label>
      </div>
    `;

  formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(spec, extraMeta)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG Diagram (Drag-to-Label)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-drag-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${
              spec.customSvg
                ? '<button type="button" id="studio-drag-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>'
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.78rem; color:${hasCustomSvg ? '#0f766e' : '#64748b'}; margin:0.25rem 0 0.5rem;">
          ${esc(svgStatusText)}
        </p>
        <textarea id="studio-drag-svg-raw" class="studio-textarea" rows="2" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup to drop labels directly onto your diagram.">${esc(spec.customSvg || '')}</textarea>
      </div>

      ${zonePlacerHtml}

      <div class="studio-section-head">
        <span>${hasCustomSvg ? 'Diagram Drop Targets' : isOrder ? 'Ordered Target Slots' : 'Category Bins'} (${spec.zones.length} / ${maxZones})</span>
        <button type="button" id="studio-add-zone" class="studio-btn studio-btn-ghost" ${spec.zones.length >= maxZones ? 'disabled' : ''}>
          + Add ${hasCustomSvg ? 'Target' : isOrder ? 'Slot' : 'Bin'}
        </button>
      </div>
      <div class="studio-compact-table">
        ${spec.zones
          .map(
            (z, idx) => `
          <div class="studio-table-row">
            ${
              hasCustomSvg
                ? `<button type="button" class="studio-mini-btn${idx === state.activeZoneIndex ? ' is-active' : ''}" data-select-zone="${idx}" title="Select target #${idx + 1} to place on canvas">${idx + 1}</button>`
                : ''
            }
            <input class="studio-input" type="text" data-zone-field="label" data-idx="${idx}" value="${esc(z.label)}" placeholder="Zone label" />
            <input class="studio-input" type="text" data-zone-field="hint" data-idx="${idx}" value="${esc(z.hint || '')}" placeholder="Optional hint" />
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-zone="${idx}" ${spec.zones.length <= 2 ? 'disabled' : ''}>Remove</button>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="studio-section-head">
        <span>Draggable Cards (${spec.items.length} / 8)</span>
        <button type="button" id="studio-add-item" class="studio-btn studio-btn-ghost" ${spec.items.length >= 8 ? 'disabled' : ''}>
          + Add Card
        </button>
      </div>
      <div class="studio-compact-table">
        ${spec.items
          .map(
            (it, idx) => `
          <div class="studio-table-row">
            <input class="studio-input" type="text" data-item-field="label" data-idx="${idx}" value="${esc(it.label)}" placeholder="Card text" />
            <select class="studio-select" data-item-field="group" data-idx="${idx}" aria-label="Target zone">
              ${spec.zones
                .map(
                  (z) => `<option value="${esc(z.accept)}" ${it.group === z.accept ? 'selected' : ''}>→ ${esc(z.label)}</option>`
                )
                .join('')}
            </select>
            <button type="button" class="studio-mini-btn studio-mini-danger" data-del-item="${idx}" ${spec.items.length <= 2 ? 'disabled' : ''}>Remove</button>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  bindCommonMetadata(ctx, spec);

  formHostEl.querySelector<HTMLInputElement>('#studio-drag-sub')?.addEventListener('input', (e) => {
    spec.subtitle = (e.target as HTMLInputElement).value;
    scheduleCompile();
  });
  formHostEl.querySelector<HTMLInputElement>('#studio-drag-instant')?.addEventListener('change', (e) => {
    spec.instantCheck = (e.target as HTMLInputElement).checked;
    compileNow(true);
  });

  formHostEl.querySelector<HTMLInputElement>('#studio-drag-svg-file')?.addEventListener('change', (e) => {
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
      setStatus(`Loaded SVG diagram "${file.name}" — click on the preview canvas to position each drop zone.`);
    };
    reader.readAsText(file);
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-drag-svg-clear')?.addEventListener('click', () => {
    spec.customSvg = undefined;
    renderForm();
    compileNow(true);
    setStatus('Cleared custom SVG — reverted to standard buckets/slots.');
  });

  formHostEl.querySelector<HTMLTextAreaElement>('#studio-drag-svg-raw')?.addEventListener('change', (e) => {
    const raw = (e.target as HTMLTextAreaElement).value.trim();
    spec.customSvg = raw && /<svg[\s>]/i.test(raw) ? raw : undefined;
    renderForm();
    compileNow(true);
  });

  const zoneCanvasEl = formHostEl.querySelector<HTMLDivElement>('#studio-zone-canvas');
  zoneCanvasEl?.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('[data-select-zone]')) return;
    const rect = zoneCanvasEl.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const zone = spec.zones[state.activeZoneIndex];
    if (!zone) return;
    zone.x = Math.round(Math.max(104, Math.min(692, 18 + relX * 764)));
    zone.y = Math.round(Math.max(92, Math.min(264, 58 + relY * 240)));
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-select-zone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeZoneIndex = Number(btn.dataset.selectZone);
      renderForm();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-reset-zones')?.addEventListener('click', () => {
    spec.zones.forEach((z) => {
      z.x = undefined;
      z.y = undefined;
    });
    renderForm();
    compileNow(true);
    setStatus('Reset drop zone positions to default diagram grid.');
  });

  formHostEl.querySelectorAll<HTMLInputElement>('[data-zone-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const z = spec.zones[Number(el.dataset.idx)];
      if (!z) return;
      if (el.dataset.zoneField === 'label') {
        z.label = el.value;
        formHostEl.querySelectorAll<HTMLSelectElement>('select[data-item-field="group"]').forEach((sel) => {
          Array.from(sel.options).forEach((opt) => {
            if (opt.value === z.accept) {
              opt.textContent = `→ ${z.label}`;
            }
          });
        });
      } else {
        z.hint = el.value;
      }
      scheduleCompile();
    });
  });

  formHostEl.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-item-field]').forEach((el) => {
    const evt = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(evt, () => {
      const it = spec.items[Number(el.dataset.idx)];
      if (!it) return;
      if (el.dataset.itemField === 'label') it.label = el.value;
      else it.group = el.value;
      scheduleCompile();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-zone')?.addEventListener('click', () => {
    if (spec.zones.length >= maxZones) return;
    const n = spec.zones.length + 1;
    spec.zones.push({
      id: `zone-${n}`,
      label: hasCustomSvg ? `Target ${n}` : isOrder ? `Step ${n}` : `Category ${n}`,
      accept: `g${n}`,
      color: palette[(n - 1) % palette.length],
    });
    state.activeZoneIndex = spec.zones.length - 1;
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-zone]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.zones.length <= 2) return;
      const removed = spec.zones.splice(Number(btn.dataset.delZone), 1)[0];
      const fallbackGroup = spec.zones[0]?.accept || 'g1';
      spec.items.forEach((it) => {
        if (it.group === removed.accept) it.group = fallbackGroup;
      });
      state.activeZoneIndex = Math.min(state.activeZoneIndex, spec.zones.length - 1);
      renderForm();
      compileNow(true);
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-item')?.addEventListener('click', () => {
    if (spec.items.length >= 8) return;
    const targetZone = spec.zones[spec.items.length % spec.zones.length];
    spec.items.push({
      label: `New Card ${spec.items.length + 1}`,
      group: targetZone?.accept || 'g1',
    });
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.items.length <= 2) return;
      spec.items.splice(Number(btn.dataset.delItem), 1);
      renderForm();
      compileNow(true);
    });
  });
}
