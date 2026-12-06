// src/components/player/DevStudioDrawer.ts
/**
 * Developer Code Studio Drawer
 * Pure Vanilla TypeScript / DOM component.
 * Houses the live DOM Inspector, Raw SVG Editor, AST S-Expression Editor,
 * Curriculum Starter Templates, and the SWF Transcompiler Lathe.
 */

import { renderSvgInspectorDrawer, type InspectedElementData } from './SvgInspectorDrawer';
import { type SwfTranspileResult } from '../../utils/swfAstParser';
import { compileAstTextToBytecode, decompileBytecodeToScene } from '../../utils/astBytecode';
import { downloadAstbBinary } from '../../services/localCartridgeBuilder';

export type StudioTabType = 'inspector' | 'svg' | 'ast' | 'templates' | 'swf' | 'phet';

export interface DevStudioDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  studioTab: StudioTabType;
  setStudioTab: (tab: StudioTabType) => void;
  inspectedElement: InspectedElementData | null;
  setInspectedElement: (elem: InspectedElementData | null | ((prev: InspectedElementData | null) => InspectedElementData | null)) => void;
  customSvgCode: string;
  setCustomSvgCode: (code: string) => void;
  customAstCode: string;
  setCustomAstCode: (code: string) => void;
  hotReloadFlash: boolean;
  setHotReloadFlash: (val: boolean) => void;
  postToPlayer: (payload: Record<string, any>) => void;
  // SWF state
  swfResult: SwfTranspileResult | null;
  setSwfResult: (res: SwfTranspileResult | null) => void;
  isParsingSwf: boolean;
  setIsParsingSwf: (val: boolean) => void;
  swfError: string | null;
  setSwfError: (err: string | null) => void;
  swfDragActive: boolean;
  setSwfDragActive: (val: boolean) => void;
}

export function renderDevStudioDrawer(props: DevStudioDrawerProps): HTMLElement | null {
  if (!props.isOpen) return null;

  const {
    onClose,
    studioTab,
    setStudioTab,
    inspectedElement,
    setInspectedElement,
    customSvgCode,
    setCustomSvgCode,
    customAstCode,
    setCustomAstCode,
    hotReloadFlash,
    setHotReloadFlash,
    postToPlayer,
    swfResult,
    setSwfResult,
    isParsingSwf,
    setIsParsingSwf,
    swfError,
    setSwfError,
    swfDragActive,
    setSwfDragActive,
  } = props;

  const container = document.createElement('div');
  container.className = 'ast-dev-studio-drawer';
  container.style.cssText = `
    background: var(--stj-surface-raised, #0f172a);
    border-top: 2px solid var(--stj-primary, #38bdf8);
    padding: 14px;
    color: var(--stj-text, #f8fafc);
    font-size: 0.82rem;
  `;

  // 1. Mission Banner
  const banner = document.createElement('div');
  banner.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid var(--stj-border, #334155); flex-wrap: wrap; gap: 8px;';
  banner.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px;">
      <span style="font-size: 1.2rem;">💻</span>
      <div>
        <strong style="font-size: 0.86rem; color: var(--stj-text, #f8fafc);">
          AST Vector Studio
        </strong>
        <span style="font-size: 0.74rem; color: var(--stj-text-muted, #94a3b8); margin-left: 8px;">
          Inspect stage nodes, live-edit SVG markup, and test continuous AST mathematics with zero cloud lag.
        </span>
      </div>
    </div>
  `;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'stj-btn stj-btn-ghost stj-btn-sm';
  closeBtn.style.cssText = 'font-size: 0.74rem; padding: 3px 8px; cursor: pointer;';
  closeBtn.textContent = '✕ Close Studio';
  closeBtn.onclick = onClose;
  banner.appendChild(closeBtn);
  container.appendChild(banner);

  // 2. Header & Tab Bar
  const tabRow = document.createElement('div');
  tabRow.style.cssText = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px;';

  const tabBtns = document.createElement('div');
  tabBtns.style.cssText = 'display: flex; gap: 6px; flex-wrap: wrap;';

  const tabs: Array<{ id: StudioTabType; label: string; title?: string }> = [
    { id: 'svg', label: '🎨 Raw SVG Source' },
    { id: 'ast', label: '⚡ AST Expressions' },
    { id: 'inspector', label: '🎯 Live Inspector' },
    { id: 'templates', label: '🧩 Skill Templates' },
    { id: 'swf', label: '📦 SWF / Flash Importer', title: 'Transpile legacy Adobe Flash (.swf) into modern SVG + AST vectors' },
    { id: 'phet', label: '⚛️ HTML5 Sim Importer', title: 'Transpile standalone HTML5 simulations into lightweight 3.5 KB AST S-Expressions' },
  ];

  tabs.forEach((t) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `stj-btn ${studioTab === t.id ? 'stj-btn-primary' : 'stj-btn-ghost'} stj-btn-sm`;
    btn.style.fontSize = '0.76rem';
    btn.textContent = t.label;
    if (t.title) btn.title = t.title;
    btn.onclick = () => setStudioTab(t.id);
    tabBtns.appendChild(btn);
  });
  tabRow.appendChild(tabBtns);

  const actions = document.createElement('div');
  actions.style.cssText = 'display: flex; align-items: center; gap: 6px;';

  if (hotReloadFlash) {
    const badge = document.createElement('span');
    badge.className = 'stj-badge stj-badge-success';
    badge.style.fontSize = '0.72rem';
    badge.textContent = '✓ Hot-Reloaded!';
    actions.appendChild(badge);
  }

  const runBtn = document.createElement('button');
  runBtn.type = 'button';
  runBtn.className = 'stj-btn stj-btn-primary stj-btn-sm';
  runBtn.style.cssText = 'font-size: 0.76rem; font-weight: 700; cursor: pointer;';
  runBtn.textContent = '⚡ Run / Hot Reload';
  runBtn.onclick = () => {
    if (studioTab === 'svg') {
      postToPlayer({ type: 'HOT_RELOAD_SVG', svg: customSvgCode });
    } else if (studioTab === 'ast') {
      postToPlayer({ type: 'HOT_RELOAD_AST', ast: customAstCode });
    } else {
      postToPlayer({ type: 'HOT_RELOAD_SVG', svg: customSvgCode });
      postToPlayer({ type: 'HOT_RELOAD_AST', ast: customAstCode });
    }
  };
  actions.appendChild(runBtn);

  const pullBtn = document.createElement('button');
  pullBtn.type = 'button';
  pullBtn.className = 'stj-btn stj-btn-secondary stj-btn-sm';
  pullBtn.style.fontSize = '0.76rem';
  pullBtn.title = 'Sync current stage SVG and AST source from player';
  pullBtn.textContent = '↺ Pull from Stage';
  pullBtn.onclick = () => postToPlayer({ type: 'GET_STAGE_SVG' });
  actions.appendChild(pullBtn);

  const exportStatus = document.createElement('span');
  exportStatus.style.cssText = 'font-size: 0.72rem; color: #38bdf8; font-weight: 700;';

  const compileDuoBtn = document.createElement('button');
  compileDuoBtn.type = 'button';
  compileDuoBtn.className = 'stj-btn stj-btn-secondary stj-btn-sm';
  compileDuoBtn.style.cssText = 'font-size: 0.76rem; font-weight: 700; cursor: pointer;';
  compileDuoBtn.title = 'Compile active .ast + .svg Duo into a standalone .astb binary capsule';
  compileDuoBtn.textContent = '📦 Export Duo (.astb)';
  compileDuoBtn.onclick = () => {
    try {
      const astSource = (customAstCode || '').trim() || '(:scene :id "custom-duo" :title "Custom Duo Scene" :stage "STUDIO" :duration 10.0)';
      const svgSource = (customSvgCode || '').trim();
      const bytes = compileAstTextToBytecode(astSource, {
        svgMarkup: svgSource || undefined,
      });
      const dec = decompileBytecodeToScene(bytes);
      downloadAstbBinary(dec.id || 'custom-duo', bytes);
      exportStatus.textContent = `✓ ${dec.id}.astb (${bytes.byteLength} B)`;
      setTimeout(() => { exportStatus.textContent = ''; }, 3500);
    } catch (err: any) {
      exportStatus.textContent = `✕ ${err?.message || 'Compile error'}`;
    }
  };
  actions.appendChild(compileDuoBtn);
  actions.appendChild(exportStatus);

  tabRow.appendChild(actions);
  container.appendChild(tabRow);

  // 3. Active Tab Contents
  const contentArea = document.createElement('div');

  if (studioTab === 'inspector') {
    contentArea.appendChild(
      renderSvgInspectorDrawer({
        inspectedElement,
        setInspectedElement,
        postToPlayer,
      })
    );
  } else if (studioTab === 'svg') {
    const svgWrap = document.createElement('div');
    const textarea = document.createElement('textarea');
    textarea.value = customSvgCode;
    textarea.placeholder = "Click '↺ Pull from Stage' or paste SVG markup here...";
    textarea.style.cssText = `
      width: 100%;
      height: 180px;
      background: var(--stj-canvas, #090d16);
      color: var(--stj-text, #f8fafc);
      border: 1px solid var(--stj-border, #334155);
      border-radius: var(--stj-radius-sm, 6px);
      padding: 10px;
      font-size: 0.76rem;
      font-family: monospace;
      line-height: 1.4;
      resize: vertical;
    `;
    textarea.oninput = (e) => setCustomSvgCode((e.target as HTMLTextAreaElement).value);
    svgWrap.appendChild(textarea);
    contentArea.appendChild(svgWrap);
  } else if (studioTab === 'ast') {
    const astWrap = document.createElement('div');
    const textarea = document.createElement('textarea');
    textarea.value = customAstCode;
    textarea.placeholder = "Enter AST S-Expressions: (:scene :id ... (:keyframes ...) (:bindings ...))";
    textarea.style.cssText = `
      width: 100%;
      height: 180px;
      background: var(--stj-canvas, #090d16);
      color: var(--stj-text, #f8fafc);
      border: 1px solid var(--stj-border, #334155);
      border-radius: var(--stj-radius-sm, 6px);
      padding: 10px;
      font-size: 0.76rem;
      font-family: monospace;
      line-height: 1.4;
      resize: vertical;
    `;
    textarea.oninput = (e) => setCustomAstCode((e.target as HTMLTextAreaElement).value);
    astWrap.appendChild(textarea);
    contentArea.appendChild(astWrap);
  } else if (studioTab === 'templates') {
    const tmplHost = document.createElement('div');
    tmplHost.innerHTML = `<div style="padding: 0.75rem; color: var(--stj-text-muted, #94a3b8); font-size: 0.78rem;">Loading Skill &amp; Template Library…</div>`;
    contentArea.appendChild(tmplHost);

    import('../../services/skillTemplateRegistry')
      .then(({ SKILL_TEMPLATE_CATALOG, LOW_LEVEL_SKILLS, compileStarterTemplate }) => {
        tmplHost.innerHTML = '';

        const headerNote = document.createElement('div');
        headerNote.style.cssText =
          'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; padding:8px 10px; border-radius:6px; background:#090d16; border:1px solid #1e293b; font-size:0.75rem; color:#cbd5e1;';
        headerNote.innerHTML = `
          <span><strong>Reuse-First Library:</strong> Click any pre-written skill template to hot-reload onto stage &amp; populate the SVG/AST editors (saves 75–85% AI tokens).</span>
          <code style="color:#7dd3fc; font-size:0.72rem;">/manifests/skill-templates.ast</code>
        `;
        tmplHost.appendChild(headerNote);

        const tmplGrid = document.createElement('div');
        tmplGrid.style.cssText = 'display: grid; grid-template-columns: repeat(auto-fit, minmax(235px, 1fr)); gap: 10px;';

        SKILL_TEMPLATE_CATALOG.forEach((tmpl) => {
          const card = document.createElement('div');
          card.style.cssText = `
            background: var(--stj-canvas, #090d16);
            border: 1px solid var(--stj-border, #334155);
            padding: 11px;
            border-radius: var(--stj-radius-sm, 6px);
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            gap: 8px;
          `;
          card.innerHTML = `
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
                <h5 style="margin: 0; font-size: 0.84rem; color: var(--stj-text, #f8fafc);">${tmpl.icon} ${tmpl.label}</h5>
                <span style="font-size:0.65rem; font-weight:800; color:#38bdf8; background:#0c2440; padding:2px 6px; border-radius:999px;">${tmpl.category}</span>
              </div>
              <p style="margin: 0 0 6px; font-size: 0.73rem; color: var(--stj-text-muted, #94a3b8); line-height:1.4;">${tmpl.bestFor}</p>
              <code style="display:block; font-size:0.69rem; color:#7dd3fc; background:#020617; padding:4px 6px; border-radius:4px; overflow-x:auto; white-space:nowrap;">${tmpl.useSkillSnippet}</code>
            </div>
          `;

          const btnRow = document.createElement('div');
          btnRow.style.cssText = 'display:flex; gap:6px; align-items:center;';

          const loadBtn = document.createElement('button');
          loadBtn.type = 'button';
          loadBtn.className = 'stj-btn stj-btn-primary stj-btn-sm';
          loadBtn.style.cssText = 'flex:1; font-size: 0.72rem; cursor: pointer;';
          loadBtn.textContent = 'Load Template ➜';
          loadBtn.onclick = () => {
            const compiled = compileStarterTemplate(tmpl.kind);
            setCustomSvgCode(compiled.svgText);
            setCustomAstCode(compiled.astText);
            postToPlayer({ type: 'HOT_RELOAD_SVG', svg: compiled.svgText });
            postToPlayer({ type: 'HOT_RELOAD_AST', ast: compiled.astText });
            setHotReloadFlash(true);
            setTimeout(() => setHotReloadFlash(false), 2000);
          };

          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.className = 'stj-btn stj-btn-ghost stj-btn-sm';
          copyBtn.style.cssText = 'font-size: 0.7rem; cursor: pointer;';
          copyBtn.textContent = '📋 Skill';
          copyBtn.title = 'Copy (:use-skill ...) snippet';
          copyBtn.onclick = () => {
            navigator.clipboard?.writeText(tmpl.useSkillSnippet).catch(() => {});
            copyBtn.textContent = '✓ Copied';
            setTimeout(() => { copyBtn.textContent = '📋 Skill'; }, 1400);
          };

          btnRow.appendChild(loadBtn);
          btnRow.appendChild(copyBtn);
          card.appendChild(btnRow);
          tmplGrid.appendChild(card);
        });

        tmplHost.appendChild(tmplGrid);

        // Low-level composable skills reference strip
        const refDetails = document.createElement('details');
        refDetails.style.cssText = 'margin-top:10px; background:#090d16; border:1px solid #334155; border-radius:6px; padding:8px 10px;';
        refDetails.innerHTML = `
          <summary style="cursor:pointer; font-size:0.75rem; font-weight:700; color:#7dd3fc;">
            ⚙️ Composable Low-Level Engine Skills (${LOW_LEVEL_SKILLS.length} built-in)
          </summary>
          <div style="display:grid; gap:5px; margin-top:8px;">
            ${LOW_LEVEL_SKILLS.map(
              (sk) =>
                `<div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:0.71rem; padding:4px 6px; background:#020617; border-radius:4px;"><code style="color:#38bdf8;">${sk.snippet}</code><span style="color:#94a3b8;">${sk.purpose}</span></div>`
            ).join('')}
          </div>
        `;
        tmplHost.appendChild(refDetails);
      })
      .catch(() => {
        tmplHost.innerHTML = `<div style="padding: 0.75rem; color: #f87171; font-size: 0.78rem;">Failed to load Skill &amp; Template Library.</div>`;
      });
  } else if (studioTab === 'swf') {
    const swfHost = document.createElement('div');
    swfHost.innerHTML = `<div style="padding: 1rem; color: var(--stj-text-muted, #94a3b8); font-size: 0.78rem;">Loading SWF Transpiler…</div>`;
    contentArea.appendChild(swfHost);
    import('./SwfTranspilerDrawer')
      .then(({ renderSwfTranspilerDrawer }) => {
        swfHost.innerHTML = '';
        swfHost.appendChild(
          renderSwfTranspilerDrawer({
            swfResult,
            setSwfResult,
            isParsingSwf,
            setIsParsingSwf,
            swfError,
            setSwfError,
            swfDragActive,
            setSwfDragActive,
            setCustomSvgCode,
            setCustomAstCode,
            postToPlayer,
            setHotReloadFlash,
          })
        );
      })
      .catch(() => {
        swfHost.innerHTML = `<div style="padding: 1rem; color: #f87171; font-size: 0.78rem;">Failed to load SWF Transpiler module.</div>`;
      });
  } else if (studioTab === 'phet') {
    const phetHost = document.createElement('div');
    phetHost.innerHTML = `<div style="padding: 1rem; color: var(--stj-text-muted, #94a3b8); font-size: 0.78rem;">Loading HTML5 Simulation Transpiler…</div>`;
    contentArea.appendChild(phetHost);
    import('./PhetTranspilerDrawer')
      .then(({ renderPhetTranspilerDrawer }) => {
        phetHost.innerHTML = '';
        phetHost.appendChild(
          renderPhetTranspilerDrawer({
            setCustomSvgCode,
            setCustomAstCode,
            postToPlayer,
            setHotReloadFlash,
          })
        );
      })
      .catch(() => {
        phetHost.innerHTML = `<div style="padding: 1rem; color: #f87171; font-size: 0.78rem;">Failed to load HTML5 Simulation Transpiler module.</div>`;
      });
  }

  container.appendChild(contentArea);
  return container;
}

export const DevStudioDrawer = renderDevStudioDrawer;
export default renderDevStudioDrawer;
