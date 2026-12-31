// src/components/studio/interactiveMapEditor.ts
/**
 * Lazy-loaded Interactive Map & BYO-SVG Atlas editor for Cartridge Studio.
 * Includes SVG shape inspection, point filtering/renaming, CSV batch merge,
 * and live preview click-to-highlight synchronization.
 */
import {
  buildRegionsFromByoSvg,
  inspectByoSvgRegions,
  mergeCsvIntoSvgRegions,
  parseInteractiveMapCsv,
  type DetectedSvgRegion,
  type InteractiveMapCartridgeSpec,
  type InteractiveMapRegionInput,
} from '../../services/skillCartridgeCompilers';
import {
  bindCommonMetadata,
  esc,
  renderCommonMetadataHtml,
  type StudioEditorContext,
} from './studioEditorContext';

export interface InteractiveMapEditorState {
  savedPreSvgMapRegions: InteractiveMapRegionInput[] | null;
  mapSvgSearch: string;
  mapSvgFilter: 'all' | 'active' | 'excluded' | 'raw';
  mapSelectedRegionIdx: number | null;
  expandedMapPointRows: Set<number>;
}

export function createInteractiveMapEditorState(): InteractiveMapEditorState {
  return {
    savedPreSvgMapRegions: null,
    mapSvgSearch: '',
    mapSvgFilter: 'all',
    mapSelectedRegionIdx: null,
    expandedMapPointRows: new Set<number>(),
  };
}

export function highlightMapRegionRow(
  ctx: StudioEditorContext,
  state: InteractiveMapEditorState,
  foundIdx: number,
  reg: InteractiveMapRegionInput
): void {
  const { formHostEl, setStatus } = ctx;
  state.mapSelectedRegionIdx = foundIdx;
  const matchedRow = formHostEl.querySelector<HTMLElement>(
    `.studio-svg-point-row[data-svg-row-idx="${foundIdx}"]`
  );
  if (matchedRow) {
    if (matchedRow.hidden) {
      state.mapSvgSearch = '';
      state.mapSvgFilter = 'all';
      const searchEl = formHostEl.querySelector<HTMLInputElement>('#studio-map-point-search');
      if (searchEl) searchEl.value = '';
      formHostEl.querySelectorAll<HTMLElement>('.studio-svg-point-row').forEach((r) => {
        r.hidden = false;
      });
    }
    formHostEl.querySelectorAll<HTMLElement>('.studio-svg-point-row').forEach((row) => {
      const isHit = Number(row.dataset.svgRowIdx) === foundIdx;
      const isExcl = row.dataset.excluded === '1';
      row.style.borderColor = isHit ? '#0284c7' : '#e2e8f0';
      row.style.background = isHit ? '#eff6ff' : isExcl ? '#f8fafc' : '#ffffff';
    });
    requestAnimationFrame(() => {
      matchedRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      const nameInput = matchedRow.querySelector<HTMLInputElement>('[data-reg-field="name"]');
      if (nameInput) {
        nameInput.focus();
        nameInput.select();
      }
    });
  }
  setStatus(`Selected SVG point #${reg.svgId || reg.code} — type a new name in the highlighted row.`);
}

export function renderInteractiveMapForm(
  spec: InteractiveMapCartridgeSpec,
  ctx: StudioEditorContext,
  state: InteractiveMapEditorState
): void {
  const { formHostEl, renderForm, compileNow, scheduleCompile, setStatus } = ctx;
  const svgInfo = spec.customSvg ? inspectByoSvgRegions(spec.customSvg) : null;
  const hasByoSvg = Boolean(spec.customSvg && svgInfo && svgInfo.regions.length > 0);
  if (
    hasByoSvg &&
    svgInfo &&
    spec.regions.length !== svgInfo.regions.length &&
    !spec.regions.some((r) => typeof r.shapeIndex === 'number')
  ) {
    spec.regions = buildRegionsFromByoSvg(spec.customSvg!, spec.regions, { preserveMatching: true }).regions;
  }
  const detByShapeIdx = new Map<number, DetectedSvgRegion>();
  if (svgInfo) {
    svgInfo.regions.forEach((d) => detByShapeIdx.set(d.index, d));
  }

  const isRawOrShortName = (r: InteractiveMapRegionInput, det?: DetectedSvgRegion): boolean => {
    const n = (r.name || '').trim();
    if (!n || n.length <= 3) return true;
    if (/^(?:Region|Path|Shape|Poly|Polygon|Rect|Circle|Ellipse)\s+\d+$/i.test(n)) return true;
    if (det && !det.hasSemanticLabel && n.toLowerCase() === det.name.toLowerCase()) return true;
    return false;
  };

  const activeRegions = spec.regions.filter((r) => !r.excluded);
  const excludedCount = spec.regions.length - activeRegions.length;
  const tinyActiveCount = hasByoSvg
    ? spec.regions.filter((r, i) => {
        if (r.excluded) return false;
        const det = detByShapeIdx.get(r.shapeIndex ?? i);
        return Boolean(det && det.areaPct < 0.05);
      }).length
    : 0;
  const unnamedActiveCount = hasByoSvg
    ? spec.regions.filter((r, i) => {
        if (r.excluded) return false;
        const det = detByShapeIdx.get(r.shapeIndex ?? i);
        return Boolean(det && !det.hasSemanticLabel);
      }).length
    : 0;
  const rawNameCount = hasByoSvg
    ? spec.regions.filter((r, i) => !r.excluded && isRawOrShortName(r, detByShapeIdx.get(r.shapeIndex ?? i))).length
    : 0;

  const svgStatusText = svgInfo
    ? svgInfo.regions.length > 0
      ? `Read ${svgInfo.regions.length} SVG shape${svgInfo.regions.length === 1 ? '' : 's'} · ${activeRegions.length} active clickable${excludedCount > 0 ? ` · ${excludedCount} visual-only` : ''} · viewBox ${svgInfo.viewBox.x} ${svgInfo.viewBox.y} ${svgInfo.viewBox.width} ${svgInfo.viewBox.height}${svgInfo.strippedUnsafeCount > 0 ? ` · ${svgInfo.strippedUnsafeCount} unsafe construct(s) stripped` : ''}`
      : 'SVG loaded, but no clickable path/polygon/shape regions were detected yet.'
    : 'Optional: upload or paste any SVG map/diagram. Lumina will read every vector shape and list the detected points below for renaming and filtering.';

  const extraMeta = `
      <div class="studio-field studio-field-span2">
        <label class="studio-label" for="studio-map-sub">Atlas Subtitle</label>
        <input id="studio-map-sub" class="studio-input" type="text" value="${esc(spec.subtitle || '')}" placeholder="Tap any region to inspect · Switch layers · Zoom & Quiz" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-cap-label">Primary Fact Label</label>
        <input id="studio-map-cap-label" class="studio-input" type="text" value="${esc(spec.capitalLabel || 'Capital')}" placeholder="Capital / Key / Function" />
      </div>
      <div class="studio-field">
        <label class="studio-label" for="studio-map-quiz-count">Quiz Questions</label>
        <input id="studio-map-quiz-count" class="studio-input" type="number" min="2" max="15" value="${esc(spec.quizCount ?? Math.min(10, Math.max(2, activeRegions.length)))}" />
      </div>
    `;

  const buildCsvPreview = (rows: InteractiveMapRegionInput[], includeSvgId: boolean): string =>
    rows
      .filter((r) => !r.excluded)
      .map((r) => {
        const leadId = includeSvgId ? r.svgId || r.code : r.code;
        return [leadId, r.name, r.capital || '', r.group || '', r.fact || '', r.pop || '', r.area || '']
          .filter((v, idx) => idx < 5 || Boolean(v))
          .join(' | ');
      })
      .join('\n');

  const csvPreview = buildCsvPreview(spec.regions, hasByoSvg);
  const svgKb = spec.customSvg ? (new TextEncoder().encode(spec.customSvg).length / 1024).toFixed(1) : '0';

  const byoPointsSectionHtml = hasByoSvg
    ? `
      <div class="studio-item-block" style="margin-bottom:0.85rem; border-color:#bae6fd; background:#f8fafc;">
        <div class="studio-item-bar" style="flex-wrap:wrap; gap:6px;">
          <span class="studio-item-index">Detected SVG Points — Rename &amp; Filter (${activeRegions.length} active / ${spec.regions.length} total)</span>
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            ${
              tinyActiveCount > 0
                ? `<button type="button" id="studio-map-hide-tiny" class="studio-mini-btn" title="Make tiny shapes (<0.05% area) visual-only so islands and speckles stay drawn without cluttering quizzes">Hide tiny (${tinyActiveCount})</button>`
                : ''
            }
            ${
              unnamedActiveCount > 0
                ? `<button type="button" id="studio-map-hide-unnamed" class="studio-mini-btn" title="Keep only shapes with SVG IDs or labels clickable">Hide unnamed (${unnamedActiveCount})</button>`
                : ''
            }
            ${
              excludedCount > 0
                ? `<button type="button" id="studio-map-include-all" class="studio-mini-btn">Include all</button>`
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.75rem; color:#475569; margin:0.2rem 0 0.55rem;">
          Click any shape on the Live Preview map to jump straight to its row below and rename it. Uncheck a shape to keep it drawn on the map as visual-only.
        </p>

        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:0.5rem;">
          <input id="studio-map-point-search" class="studio-input" type="search" value="${esc(state.mapSvgSearch)}" placeholder="Search SVG ID, code, or name…" style="flex:1; min-width:160px; padding:5px 9px; font-size:0.8rem;" />
          <div style="display:flex; gap:4px; flex-wrap:wrap;" role="group" aria-label="Filter SVG points">
            <button type="button" class="studio-mini-btn" data-map-filter="all" style="${state.mapSvgFilter === 'all' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">All (${spec.regions.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="active" style="${state.mapSvgFilter === 'active' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">Active (${activeRegions.length})</button>
            <button type="button" class="studio-mini-btn" data-map-filter="raw" style="${state.mapSvgFilter === 'raw' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">Needs Rename (${rawNameCount})</button>
            ${
              excludedCount > 0
                ? `<button type="button" class="studio-mini-btn" data-map-filter="excluded" style="${state.mapSvgFilter === 'excluded' ? 'background:#0284c7;color:#fff;border-color:#0284c7;' : ''}">Visual-only (${excludedCount})</button>`
                : ''
            }
          </div>
        </div>

        <div id="studio-map-points-list" style="max-height:430px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding:4px; border:1px solid #cbd5e1; border-radius:8px; background:#ffffff;">
          ${spec.regions
            .map((r, idx) => {
              const det = detByShapeIdx.get(r.shapeIndex ?? idx);
              const isSelected = state.mapSelectedRegionIdx === idx;
              const isExpanded = state.expandedMapPointRows.has(idx);
              const isRaw = !r.excluded && isRawOrShortName(r, det);
              const swatch = det?.fill || '#38bdf8';
              const idBadge = r.svgId || det?.id || `shape-${idx + 1}`;
              const areaLabel = det
                ? `${det.areaPct < 0.01 ? '<0.01' : det.areaPct.toFixed(det.areaPct >= 1 ? 1 : 2)}%`
                : '';
              return `
              <div class="studio-svg-point-row" data-svg-row-idx="${idx}" data-excluded="${r.excluded ? '1' : '0'}" data-raw="${isRaw ? '1' : '0'}" data-search="${esc(`${idBadge} ${r.code} ${r.name} ${r.capital || ''} ${r.group || ''}`.toLowerCase())}" style="border:1px solid ${isSelected ? '#0284c7' : '#e2e8f0'}; background:${isSelected ? '#eff6ff' : r.excluded ? '#f8fafc' : '#ffffff'}; border-radius:7px; padding:6px 8px; opacity:${r.excluded ? '0.62' : '1'};">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  <input type="checkbox" data-reg-toggle="${idx}" ${r.excluded ? '' : 'checked'} title="${r.excluded ? 'Visual-only (click to make clickable)' : 'Clickable point (uncheck to make visual-only)'}" aria-label="Include ${esc(r.name)} as clickable point" style="cursor:pointer; width:15px; height:15px; accent-color:#0284c7;" />
                  <span style="display:inline-flex; align-items:center; gap:4px; font-family:ui-monospace,monospace; font-size:0.72rem; font-weight:700; color:#334155; background:#f1f5f9; border:1px solid #cbd5e1; border-radius:5px; padding:2px 6px; max-width:118px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="SVG ID: #${esc(idBadge)}${areaLabel ? ` · ${areaLabel} of map` : ''}">
                    <span style="display:inline-block; width:8px; height:8px; border-radius:2px; background:${esc(swatch)}; border:1px solid rgba(15,23,42,0.25); flex-shrink:0;"></span>
                    #${esc(idBadge)}
                  </span>
                  ${areaLabel ? `<span style="font-size:0.68rem; color:#64748b; font-family:ui-monospace,monospace; min-width:38px;">${esc(areaLabel)}</span>` : ''}
                  <input class="studio-input" type="text" data-reg-field="code" data-idx="${idx}" value="${esc(r.code)}" placeholder="Code" aria-label="Code for ${esc(idBadge)}" style="width:58px; padding:4px 6px; font-size:0.76rem; font-family:ui-monospace,monospace; text-transform:uppercase;" />
                  <input class="studio-input" type="text" data-reg-field="name" data-idx="${idx}" value="${esc(r.name)}" placeholder="Display name…" aria-label="Display name for ${esc(idBadge)}" style="flex:1.25; min-width:120px; padding:4px 8px; font-size:0.8rem; font-weight:600;" />
                  <input class="studio-input" type="text" data-reg-field="capital" data-idx="${idx}" value="${esc(r.capital || '')}" placeholder="${esc(spec.capitalLabel || 'Capital / Key')}" aria-label="${esc(spec.capitalLabel || 'Capital')} for ${esc(idBadge)}" style="flex:0.9; min-width:95px; padding:4px 8px; font-size:0.78rem;" />
                  <button type="button" class="studio-mini-btn" data-reg-expand="${idx}" aria-expanded="${isExpanded ? 'true' : 'false'}" title="Edit group, fact & metrics" style="padding:3px 7px; font-size:0.72rem;">${isExpanded ? '▴' : '▾'}</button>
                </div>
                ${
                  isExpanded
                    ? `
                <div style="margin-top:6px; padding-top:6px; border-top:1px dashed #cbd5e1; display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">Group / Layer</label>
                    <input class="studio-input" type="text" data-reg-field="group" data-idx="${idx}" value="${esc(r.group || '')}" placeholder="e.g. North Africa" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                  <div class="studio-field" style="margin:0;">
                    <label class="studio-label" style="font-size:0.7rem;">${esc(spec.popLabel || 'Metric 1')} / ${esc(spec.areaLabel || 'Metric 2')}</label>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:4px;">
                      <input class="studio-input" type="text" data-reg-field="pop" data-idx="${idx}" value="${esc(r.pop || '')}" placeholder="${esc(spec.popLabel || 'Pop')}" style="padding:4px 6px; font-size:0.76rem;" />
                      <input class="studio-input" type="text" data-reg-field="area" data-idx="${idx}" value="${esc(r.area || '')}" placeholder="${esc(spec.areaLabel || 'Area')}" style="padding:4px 6px; font-size:0.76rem;" />
                    </div>
                  </div>
                  <div class="studio-field" style="margin:0; grid-column:span 2;">
                    <label class="studio-label" style="font-size:0.7rem;">Educational Fact</label>
                    <input class="studio-input" type="text" data-reg-field="fact" data-idx="${idx}" value="${esc(r.fact || '')}" placeholder="Concise fact learners discover when tapping this point…" style="padding:4px 7px; font-size:0.78rem;" />
                  </div>
                </div>
                `
                    : ''
                }
              </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <details class="studio-item-block" style="margin-bottom:0.85rem;">
        <summary style="cursor:pointer; font-size:0.82rem; font-weight:700; color:#1e3a8a; display:flex; justify-content:space-between; align-items:center;">
          <span>Batch Rename via CSV / Pipe Table (matches by SVG ID or Code)</span>
        </summary>
        <div style="margin-top:0.55rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:0.4rem;">
            <span style="font-size:0.74rem; color:#64748b;">
              Format: <code>SVG_ID | New Name | Capital | Group | Fact</code> or CSV with headers (<code>id,name,capital,group,fact</code>).
            </span>
            <div style="display:flex; gap:6px;">
              <button type="button" id="studio-map-sync-csv" class="studio-mini-btn">Sync from Points</button>
              <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Batch Renames</button>
            </div>
          </div>
          <textarea id="studio-map-csv-box" class="studio-textarea" rows="5">${esc(csvPreview)}</textarea>
        </div>
      </details>
      `
    : `
      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bulk CSV / Pipe Import</span>
          <button type="button" id="studio-map-apply-csv" class="studio-mini-btn">Apply Rows</button>
        </div>
        <p style="font-size:0.76rem; color:#64748b; margin:0.2rem 0 0.45rem;">
          Format: <code>CODE | Name | Capital | Group | Fact | Metric 1 | Metric 2</code> or standard CSV with headers.
        </p>
        <textarea id="studio-map-csv-box" class="studio-textarea" rows="4">${esc(csvPreview)}</textarea>
      </div>

      <div class="studio-section-head">
        <span>Regions &amp; Data (${spec.regions.length})</span>
        <button type="button" id="studio-add-region" class="studio-btn studio-btn-ghost" ${spec.regions.length >= 60 ? 'disabled' : ''}>
          + Add Region
        </button>
      </div>
      <div class="studio-item-list">
        ${spec.regions
          .map(
            (r, idx) => `
          <div class="studio-item-block">
            <div class="studio-item-bar">
              <span class="studio-item-index">Region ${idx + 1} · ${esc(r.code)}</span>
              <button type="button" class="studio-mini-btn studio-mini-danger" data-del-region="${idx}" ${spec.regions.length <= 2 ? 'disabled' : ''}>Remove</button>
            </div>
            <div style="display:grid; grid-template-columns:1fr 2fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">ID / Code</label>
                <input class="studio-input" type="text" data-reg-field="code" data-idx="${idx}" value="${esc(r.code)}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Name</label>
                <input class="studio-input" type="text" data-reg-field="name" data-idx="${idx}" value="${esc(r.name)}" />
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
              <div class="studio-field">
                <label class="studio-label">${esc(spec.capitalLabel || 'Capital')}</label>
                <input class="studio-input" type="text" data-reg-field="capital" data-idx="${idx}" value="${esc(r.capital || '')}" />
              </div>
              <div class="studio-field">
                <label class="studio-label">Group / Layer</label>
                <input class="studio-input" type="text" data-reg-field="group" data-idx="${idx}" value="${esc(r.group || '')}" />
              </div>
            </div>
            <div class="studio-field">
              <label class="studio-label">Educational Fact</label>
              <input class="studio-input" type="text" data-reg-field="fact" data-idx="${idx}" value="${esc(r.fact || '')}" />
            </div>
          </div>
        `
          )
          .join('')}
      </div>
      `;

  formHostEl.innerHTML = `
      ${renderCommonMetadataHtml(spec, extraMeta)}

      <div class="studio-item-block" style="margin-bottom:0.85rem;">
        <div class="studio-item-bar">
          <span class="studio-item-index">Bring Your Own SVG (BYO-SVG)</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              Upload .svg
              <input id="studio-map-svg-file" type="file" accept=".svg,image/svg+xml" style="display:none;" />
            </label>
            ${
              spec.customSvg
                ? '<button type="button" id="studio-map-svg-rescan" class="studio-mini-btn" title="Re-read shapes from the SVG while preserving your renames">Re-scan Points</button>' +
                  '<button type="button" id="studio-map-svg-clear" class="studio-mini-btn studio-mini-danger">Clear SVG</button>'
                : ''
            }
          </div>
        </div>
        <p style="font-size:0.78rem; color:${svgInfo && svgInfo.regions.length > 0 ? '#0f766e' : '#64748b'}; margin:0.25rem 0 0.5rem;">
          ${esc(svgStatusText)}
        </p>
        ${
          hasByoSvg
            ? `<details style="margin-top:4px;">
                <summary style="cursor:pointer; font-size:0.76rem; color:#475569; font-weight:600;">View / Edit Raw SVG XML (${esc(svgKb)} KB)</summary>
                <textarea id="studio-map-svg-raw" class="studio-textarea" rows="4" style="margin-top:6px;">${esc(spec.customSvg || '')}</textarea>
              </details>`
            : `<textarea id="studio-map-svg-raw" class="studio-textarea" rows="3" placeholder="Or paste raw <svg viewBox=&quot;...&quot;>...</svg> markup here — Lumina will read the SVG and list every detected point for renaming.">${esc(spec.customSvg || '')}</textarea>`
        }
      </div>

      ${byoPointsSectionHtml}
    `;
  bindCommonMetadata(ctx, spec);

  const applyMapSvgMarkup = (svgText: string, preserveMatching: boolean, sourceLabel: string) => {
    if (!spec.customSvg && spec.regions.length > 0 && !state.savedPreSvgMapRegions) {
      state.savedPreSvgMapRegions = spec.regions.map((r) => ({ ...r }));
    }
    spec.customSvg = svgText;
    const built = buildRegionsFromByoSvg(svgText, spec.regions, { preserveMatching });
    if (built.regions.length > 0) {
      spec.regions = built.regions;
      if (!preserveMatching) {
        state.mapSvgSearch = '';
        state.mapSvgFilter = 'all';
        state.mapSelectedRegionIdx = null;
        state.expandedMapPointRows.clear();
        const activeCnt = built.regions.filter((r) => !r.excluded).length;
        spec.quizCount = Math.max(2, Math.min(15, Math.min(10, activeCnt || 2)));
      }
    }
    renderForm();
    compileNow(true);
    setStatus(
      `Read ${built.regions.length} SVG point(s) from ${sourceLabel} — rename any point below or click shapes on the live preview.`
    );
  };

  const applyPointsFilterDom = () => {
    const q = state.mapSvgSearch.trim().toLowerCase();
    formHostEl.querySelectorAll<HTMLElement>('.studio-svg-point-row').forEach((row) => {
      const isExcl = row.dataset.excluded === '1';
      const isRaw = row.dataset.raw === '1';
      const hay = row.dataset.search || '';
      let ok = true;
      if (state.mapSvgFilter === 'active' && isExcl) ok = false;
      else if (state.mapSvgFilter === 'excluded' && !isExcl) ok = false;
      else if (state.mapSvgFilter === 'raw' && !isRaw) ok = false;
      if (ok && q && !hay.includes(q)) ok = false;
      row.hidden = !ok;
    });
  };

  if (hasByoSvg) {
    applyPointsFilterDom();
  }

  formHostEl.querySelector<HTMLInputElement>('#studio-map-sub')?.addEventListener('input', (e) => {
    spec.subtitle = (e.target as HTMLInputElement).value;
    scheduleCompile();
  });

  formHostEl.querySelector<HTMLInputElement>('#studio-map-cap-label')?.addEventListener('input', (e) => {
    spec.capitalLabel = (e.target as HTMLInputElement).value;
    scheduleCompile();
  });

  formHostEl.querySelector<HTMLInputElement>('#studio-map-quiz-count')?.addEventListener('input', (e) => {
    const val = Number((e.target as HTMLInputElement).value);
    if (Number.isFinite(val)) {
      spec.quizCount = Math.max(2, Math.min(15, Math.round(val)));
      scheduleCompile();
    }
  });

  formHostEl.querySelector<HTMLInputElement>('#studio-map-svg-file')?.addEventListener('change', (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!/<svg[\s>]/i.test(text)) {
        setStatus('Selected file does not contain valid <svg> markup.', true);
        return;
      }
      applyMapSvgMarkup(text, false, `"${file.name}"`);
    };
    reader.readAsText(file);
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-svg-rescan')?.addEventListener('click', () => {
    if (!spec.customSvg) return;
    applyMapSvgMarkup(spec.customSvg, true, 'current SVG');
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-svg-clear')?.addEventListener('click', () => {
    spec.customSvg = undefined;
    if (state.savedPreSvgMapRegions && state.savedPreSvgMapRegions.length > 0) {
      spec.regions = state.savedPreSvgMapRegions.map((r) => ({ ...r }));
      state.savedPreSvgMapRegions = null;
    }
    state.mapSelectedRegionIdx = null;
    state.expandedMapPointRows.clear();
    renderForm();
    compileNow(true);
    setStatus('Cleared custom SVG — reverted to built-in vector stage.');
  });

  formHostEl.querySelector<HTMLTextAreaElement>('#studio-map-svg-raw')?.addEventListener('change', (e) => {
    const raw = (e.target as HTMLTextAreaElement).value.trim();
    if (raw && /<svg[\s>]/i.test(raw)) {
      const alreadyBound = Boolean(spec.customSvg && spec.regions.some((r) => typeof r.shapeIndex === 'number'));
      applyMapSvgMarkup(raw, alreadyBound, 'pasted SVG');
    } else {
      spec.customSvg = undefined;
      if (state.savedPreSvgMapRegions && state.savedPreSvgMapRegions.length > 0) {
        spec.regions = state.savedPreSvgMapRegions.map((r) => ({ ...r }));
        state.savedPreSvgMapRegions = null;
      }
      renderForm();
      compileNow(true);
    }
  });

  formHostEl.querySelector<HTMLInputElement>('#studio-map-point-search')?.addEventListener('input', (e) => {
    state.mapSvgSearch = (e.target as HTMLInputElement).value;
    applyPointsFilterDom();
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-map-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.mapSvgFilter = (btn.dataset.mapFilter as InteractiveMapEditorState['mapSvgFilter']) || 'all';
      renderForm();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-hide-tiny')?.addEventListener('click', () => {
    let hiddenCount = 0;
    spec.regions.forEach((r, i) => {
      if (r.excluded) return;
      const det = detByShapeIdx.get(r.shapeIndex ?? i);
      if (det && det.areaPct < 0.05) {
        r.excluded = true;
        hiddenCount++;
      }
    });
    renderForm();
    compileNow(true);
    setStatus(`Set ${hiddenCount} tiny shape(s) (<0.05% area) to visual-only.`);
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-hide-unnamed')?.addEventListener('click', () => {
    let hiddenCount = 0;
    spec.regions.forEach((r, i) => {
      if (r.excluded) return;
      const det = detByShapeIdx.get(r.shapeIndex ?? i);
      if (det && !det.hasSemanticLabel) {
        r.excluded = true;
        hiddenCount++;
      }
    });
    renderForm();
    compileNow(true);
    setStatus(`Set ${hiddenCount} unnamed shape(s) to visual-only.`);
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-include-all')?.addEventListener('click', () => {
    spec.regions.forEach((r) => {
      r.excluded = false;
    });
    renderForm();
    compileNow(true);
    setStatus(`Included all ${spec.regions.length} SVG point(s) as clickable regions.`);
  });

  formHostEl.querySelectorAll<HTMLInputElement>('[data-reg-toggle]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const idx = Number(cb.dataset.regToggle);
      const reg = spec.regions[idx];
      if (!reg) return;
      reg.excluded = !cb.checked;
      renderForm();
      compileNow(true);
    });
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-reg-expand]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.regExpand);
      if (state.expandedMapPointRows.has(idx)) state.expandedMapPointRows.delete(idx);
      else state.expandedMapPointRows.add(idx);
      renderForm();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-sync-csv')?.addEventListener('click', () => {
    const box = formHostEl.querySelector<HTMLTextAreaElement>('#studio-map-csv-box');
    if (box) {
      box.value = buildCsvPreview(spec.regions, hasByoSvg);
      setStatus('Refreshed CSV table from current SVG points.');
    }
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-map-apply-csv')?.addEventListener('click', () => {
    const raw = formHostEl.querySelector<HTMLTextAreaElement>('#studio-map-csv-box')?.value || '';
    const parsed = parseInteractiveMapCsv(raw);
    if (parsed.length === 0) {
      setStatus('Could not parse any rows. Use "ID | Name | Capital | Group | Fact" or CSV with headers.', true);
      return;
    }
    if (hasByoSvg) {
      const merged = mergeCsvIntoSvgRegions(spec.regions, parsed);
      spec.regions = merged.regions;
      renderForm();
      compileNow(true);
      setStatus(
        `Renamed ${merged.matchedCount} detected SVG point(s) from table${merged.unmatchedCount > 0 ? ` (${merged.unmatchedCount} row(s) had no matching SVG ID)` : ''}.`
      );
      return;
    }
    // Preserve existing vector paths when codes match
    const pathByCode = new Map<string, string>();
    spec.regions.forEach((r) => {
      if (r.path) {
        pathByCode.set(r.code.toLowerCase(), r.path);
        if (r.svgId) pathByCode.set(r.svgId.toLowerCase(), r.path);
      }
    });
    spec.regions = parsed.map((row) => ({
      ...row,
      path:
        row.path ||
        pathByCode.get(row.code.toLowerCase()) ||
        (row.svgId ? pathByCode.get(row.svgId.toLowerCase()) : undefined),
    }));
    renderForm();
    compileNow(true);
    setStatus(`Applied ${spec.regions.length} map region(s) from table.`);
  });

  formHostEl.querySelectorAll<HTMLInputElement>('[data-reg-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const idx = Number(el.dataset.idx);
      const reg = spec.regions[idx];
      if (!reg) return;
      const field = el.dataset.regField!;
      if (field === 'code') {
        reg.code = el.value.trim().toUpperCase().slice(0, 12) || reg.code;
      } else {
        (reg as any)[field] = el.value;
      }
      const rowEl = el.closest<HTMLElement>('.studio-svg-point-row');
      if (rowEl) {
        rowEl.dataset.search = `${reg.svgId || ''} ${reg.code} ${reg.name} ${reg.capital || ''} ${reg.group || ''}`.toLowerCase();
      }
      scheduleCompile();
    });
  });

  formHostEl.querySelector<HTMLButtonElement>('#studio-add-region')?.addEventListener('click', () => {
    if (spec.regions.length >= 60) return;
    const n = spec.regions.length + 1;
    spec.regions.push({
      code: `R${n}`,
      name: `Region ${n}`,
      capital: 'Key point',
      group: 'Group A',
      fact: 'Add a concise fact learners discover when clicking this region.',
    });
    renderForm();
    compileNow(true);
  });

  formHostEl.querySelectorAll<HTMLButtonElement>('[data-del-region]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (spec.regions.length <= 2) return;
      spec.regions.splice(Number(btn.dataset.delRegion), 1);
      renderForm();
      compileNow(true);
    });
  });
}
