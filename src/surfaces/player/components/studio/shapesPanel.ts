// src/components/studio/shapesPanel.ts
/**
 * Lazy-loaded Shared Empty Vector Primitives (19 Shapes & Theme Kits) panel
 * for Cartridge Studio. Keeps `primitiveCatalogue.ts` off the initial Studio bundle
 * until the author opens "Shared Shapes".
 */
import {
  PRIMITIVE_CATALOG,
  PRIMITIVE_KITS,
  getPrimitiveDescriptor,
  type PrimitiveKind,
  type StagePrimitiveSpec,
} from '../../data/primitiveCatalogue';
import type { AnySkillCartridgeSpec } from '../../services/skillCartridgeCompilers';
import { esc, specSupportsShapes } from './studioEditorContext';

export interface ShapesPanelContext {
  shapesBodyEl: HTMLDivElement;
  getCurrentSpec: () => AnySkillCartridgeSpec;
  updateShapesButtonLabel: () => void;
  compileNow: (pushToPlayer?: boolean, preserveStageOverride?: boolean) => void;
  scheduleCompile: () => void;
  setStatus: (msg: string, isError?: boolean) => void;
}

export function renderShapesPanelBody(ctx: ShapesPanelContext): void {
  const { shapesBodyEl, getCurrentSpec, updateShapesButtonLabel, compileNow, scheduleCompile, setStatus } = ctx;
  updateShapesButtonLabel();
  const currentSpec = getCurrentSpec();
  if (!specSupportsShapes(currentSpec)) return;

  const getCurrentShapes = (): StagePrimitiveSpec[] => {
    const spec = getCurrentSpec();
    if (!specSupportsShapes(spec)) return [];
    if (!Array.isArray(spec.shapes)) spec.shapes = [];
    return spec.shapes;
  };

  const shapes = getCurrentShapes();

  const kitsHtml = PRIMITIVE_KITS.map(
    (k) => `
        <button type="button" class="studio-mini-btn" data-apply-kit="${esc(k.id)}" title="${esc(k.desc)}">
          + ${esc(k.label)}
        </button>`
  ).join('');

  const paletteHtml = PRIMITIVE_CATALOG.map(
    (p) => `
        <button type="button" class="studio-mini-btn" data-stamp-prim="${esc(p.kind)}" title="${esc(p.description)}" style="text-align:left;">
          ${esc(p.icon)} ${esc(p.label)}
        </button>`
  ).join('');

  const activeRowsHtml =
    shapes.length === 0
      ? `<p class="studio-pane-hint" style="margin:6px 0 0;">No custom shapes stamped yet. Click any kit or primitive above to add live vector components to this cartridge.</p>`
      : shapes
          .map((s, idx) => {
            const desc = getPrimitiveDescriptor(s.kind);
            const usesRadius = desc.origin === 'center' && s.kind !== 'arrow';
            const extraFieldHtml =
              s.kind === 'playing-card'
                ? `<label class="studio-label" style="margin:0;">Rank<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="rank" data-sidx="${idx}" value="${esc(s.rank || 'A')}" /></label>
                     <label class="studio-label" style="margin:0;">Suit<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="2" data-shape-field="suit" data-sidx="${idx}" value="${esc(s.suit || '♥')}" /></label>`
                : s.kind === 'coin' || s.kind === 'banknote'
                  ? `<label class="studio-label" style="margin:0;">Cur<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="3" data-shape-field="currency" data-sidx="${idx}" value="${esc(s.currency || '')}" placeholder="£" /></label>
                       <label class="studio-label" style="margin:0;">Value<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="8" data-shape-field="value" data-sidx="${idx}" value="${esc(s.value || '')}" placeholder="10" /></label>`
                  : `<label class="studio-label" style="margin:0; grid-column:span 2;">Label<input class="studio-input" style="padding:4px 6px;" type="text" maxlength="32" data-shape-field="label" data-sidx="${idx}" value="${esc(s.label || '')}" placeholder="Optional label" /></label>`;
            return `
                <div class="studio-item-block" style="padding:8px 10px; margin-top:6px;">
                  <div class="studio-item-bar" style="margin-bottom:6px;">
                    <span class="studio-item-index">${esc(desc.icon)} ${esc(desc.label)} <code>#${esc(s.id || `prim-${idx + 1}`)}</code></span>
                    <button type="button" class="studio-mini-btn studio-mini-danger" data-del-shape="${idx}">Remove</button>
                  </div>
                  <div style="display:grid; grid-template-columns:repeat(6, minmax(0, 1fr)); gap:6px; align-items:end;">
                    <label class="studio-label" style="margin:0;">X<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="780" data-shape-num="x" data-sidx="${idx}" value="${esc(s.x ?? 180)}" /></label>
                    <label class="studio-label" style="margin:0;">Y<input class="studio-input" style="padding:4px 6px;" type="number" min="0" max="460" data-shape-num="y" data-sidx="${idx}" value="${esc(s.y ?? 180)}" /></label>
                    ${
                      usesRadius
                        ? `<label class="studio-label" style="margin:0;">R<input class="studio-input" style="padding:4px 6px;" type="number" min="8" max="160" data-shape-num="r" data-sidx="${idx}" value="${esc(s.r ?? desc.defaults.r ?? 42)}" /></label>`
                        : `<label class="studio-label" style="margin:0;">W<input class="studio-input" style="padding:4px 6px;" type="number" min="20" max="720" data-shape-num="w" data-sidx="${idx}" value="${esc(s.w ?? desc.defaults.w ?? 120)}" /></label>
                           <label class="studio-label" style="margin:0;">H<input class="studio-input" style="padding:4px 6px;" type="number" min="16" max="380" data-shape-num="h" data-sidx="${idx}" value="${esc(s.h ?? desc.defaults.h ?? 80)}" /></label>`
                    }
                    <label class="studio-label" style="margin:0;">Stroke<input class="studio-input" style="padding:4px 6px;" type="text" data-shape-field="stroke" data-sidx="${idx}" value="${esc(s.stroke || '#38bdf8')}" /></label>
                    ${extraFieldHtml}
                  </div>
                </div>
              `;
          })
          .join('');

  shapesBodyEl.innerHTML = `
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">1-Click Scientific &amp; Theme Kits</div>
        <div style="display:flex; flex-wrap:wrap; gap:5px;">${kitsHtml}</div>
      </div>
      <div style="margin-bottom:8px;">
        <div class="studio-label" style="margin-bottom:4px;">Stamp Individual Primitive (${PRIMITIVE_CATALOG.length})</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(126px, 1fr)); gap:5px;">${paletteHtml}</div>
      </div>
      <div>
        <div class="studio-label" style="margin-bottom:2px;">Stamped on Stage (${shapes.length} / 12)</div>
        ${activeRowsHtml}
      </div>
    `;

  shapesBodyEl.querySelectorAll<HTMLButtonElement>('[data-apply-kit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kit = PRIMITIVE_KITS.find((k) => k.id === btn.dataset.applyKit);
      const spec = getCurrentSpec();
      if (!kit || !specSupportsShapes(spec)) return;
      spec.shapes = kit.shapes.map((s) => ({ ...s }));
      renderShapesPanelBody(ctx);
      compileNow(true);
      setStatus(`Stamped "${kit.label}" kit (${kit.shapes.length} shared primitives).`);
    });
  });

  shapesBodyEl.querySelectorAll<HTMLButtonElement>('[data-stamp-prim]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.stampPrim as PrimitiveKind;
      const list = getCurrentShapes();
      if (list.length >= 12) {
        setStatus('Stage supports up to 12 custom stamped primitives.', true);
        return;
      }
      const desc = getPrimitiveDescriptor(kind);
      const offset = (list.length % 5) * 18;
      list.push({
        ...desc.defaults,
        kind,
        id: `prim-${kind}-${list.length + 1}`,
        x: Math.min(700, (desc.defaults.x ?? 180) + offset),
        y: Math.min(390, (desc.defaults.y ?? 180) + offset),
      });
      renderShapesPanelBody(ctx);
      compileNow(true);
      setStatus(`Stamped "${desc.label}" primitive onto stage.`);
    });
  });

  shapesBodyEl.querySelectorAll<HTMLButtonElement>('[data-del-shape]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const list = getCurrentShapes();
      list.splice(Number(btn.dataset.delShape), 1);
      renderShapesPanelBody(ctx);
      compileNow(true);
    });
  });

  shapesBodyEl.querySelectorAll<HTMLInputElement>('[data-shape-num]').forEach((el) => {
    el.addEventListener('input', () => {
      const s = getCurrentShapes()[Number(el.dataset.sidx)];
      const field = el.dataset.shapeNum!;
      const v = Number(el.value);
      if (!s || !Number.isFinite(v)) return;
      (s as any)[field] = v;
      scheduleCompile();
    });
  });

  shapesBodyEl.querySelectorAll<HTMLInputElement>('[data-shape-field]').forEach((el) => {
    el.addEventListener('input', () => {
      const s = getCurrentShapes()[Number(el.dataset.sidx)];
      const field = el.dataset.shapeField!;
      if (!s) return;
      (s as any)[field] = el.value;
      scheduleCompile();
    });
  });
}
