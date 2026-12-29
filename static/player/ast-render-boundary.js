/**
 * static/player/ast-render-boundary.js
 *
 * St Joseph's Curriculum Portal & Lumina AST Engine — Standalone Shared Rendering Boundary
 *
 * Zero-dependency, framework-free shared rendering subsystem separating DOM/Canvas pixel
 * commits from compute VMs (static/player/ast-engine.js & src/engine/everymanBios.ts).
 *
 * Designed as a single shared resource inspectable & steerable by Gemini Nano / WebMCP:
 *   1. Unified Surface Registry ('svg' | 'canvas' | 'hybrid') with compact <1 KB snapshots
 *   2. Flat 32-byte WASM Display-List Canvas Blitter (0x068000 -> CanvasRenderingContext2D)
 *   3. Safe SVG Stage Sanitizer, Master <defs>, viewBox Sync & Mount Pipeline
 *   4. Zero-GC Attribute & 6-Float Affine Matrix Commit Primitives
 *   5. Cross-Surface Spotlight Highlight & Pointer Coordinate Normalizer
 */
(function (global) {
  'use strict';

  const BOUNDARY_VERSION = '1.0.0';

  const DisplayOp = Object.freeze({
    END_FRAME: 0,
    CLEAR_RECT: 1,
    FILL_RECT: 2,
    STROKE_RECT: 3,
    CIRCLE: 4,
    TEXT: 5,
    LINE: 6,
    PROGRESS_BAR: 7,
  });

  const DEFAULT_VIEWBOX = '0 0 800 480';
  const STAGE_WIDTH = 800;
  const STAGE_HEIGHT = 480;

  const ENTITY_MAP = [
    [/&times;/g, '×'],
    [/&bull;/g, '•'],
    [/&Omega;/g, 'Ω'],
    [/&nbsp;/g, '&#160;'],
    [/&divide;/g, '÷'],
    [/&diams;/g, '♦'],
    [/&mdash;/g, '—'],
    [/&ne;/g, '≠'],
    [/&deg;/g, '°'],
    [/&sigma;/g, 'σ'],
    [/&pi;/g, 'π'],
    [/&minus;/g, '−'],
    [/&ge;/g, '≥'],
    [/&le;/g, '≤'],
    [/&Delta;/g, 'Δ'],
    [/&theta;/g, 'θ'],
    [/&alpha;/g, 'α'],
    [/&beta;/g, 'β'],
  ];

  const DANGEROUS_TAGS = ['script', 'foreignobject', 'iframe', 'embed', 'object', 'link', 'meta', 'style'];
  const SMIL_TAGS = new Set(['animate', 'animatemotion', 'animatetransform', 'set']);
  const SAFE_SMIL_ATTR_NAMES = new Set([
    'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
    'width', 'height', 'd', 'points', 'transform', 'opacity', 'fill',
    'fill-opacity', 'stroke', 'stroke-opacity', 'stroke-width',
    'stroke-dasharray', 'stroke-dashoffset', 'visibility', 'display',
    'offset', 'stop-color', 'stop-opacity', 'stddeviation', 'dx', 'dy',
    'viewbox', 'flood-opacity', 'flood-color',
  ]);
  const SAFE_INLINE_STYLE_PROPS = new Set([
    'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity',
    'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset',
    'stroke-miterlimit', 'opacity', 'visibility', 'display', 'cursor', 'pointer-events',
    'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor',
    'letter-spacing', 'word-spacing', 'dominant-baseline', 'text-transform',
    'color', 'transform', 'transform-origin', 'transform-box', 'will-change', 'contain',
    'mix-blend-mode', 'isolation', 'paint-order',
    'vector-effect', 'shape-rendering', 'text-rendering', 'image-rendering',
    'stop-color', 'stop-opacity', 'clip-path', 'mask', 'filter',
    'user-select', '-webkit-user-select',
  ]);
  const SAFE_LOCAL_URL_RX = /^url\(\s*#[A-Za-z_][A-Za-z0-9_-]{0,63}\s*\)$/;
  const SAFE_ID_SELECTOR_RX = /^#[A-Za-z_][A-Za-z0-9_-]{0,63}$/;
  const MAX_SVG_TOKENS = 50000;
  const MAX_SVG_DEPTH = 64;

  function sanitizeUntrustedSvgHrefGlobal(tagName, hrefValue) {
    const tagLower = String(tagName || '').toLowerCase();
    if (tagLower !== 'use' && tagLower !== 'image') return null;
    const trimmed = String(hrefValue || '').trim();
    if (!trimmed) return null;
    if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null;
    if (/\s/.test(trimmed)) return null;
    if (/^#[A-Za-z_][A-Za-z0-9_.-]{0,63}$/.test(trimmed)) return trimmed;
    if (/^data:image\/(?:png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) return trimmed;
    return null;
  }

  function sanitizeInlineStyle(rawStyle) {
    if (!rawStyle || typeof rawStyle !== 'string') return '';
    if (rawStyle.length > 4096) return '';
    const cleaned = rawStyle.replace(/[\u0000-\u001F\u007F]/g, '');
    const decls = cleaned.split(';');
    const safeDecls = [];
    for (let i = 0; i < decls.length; i++) {
      const part = decls[i].trim();
      if (!part) continue;
      const colonIdx = part.indexOf(':');
      if (colonIdx <= 0) continue;
      const prop = part.slice(0, colonIdx).trim().toLowerCase();
      const val = part.slice(colonIdx + 1).trim();
      if (!val || !SAFE_INLINE_STYLE_PROPS.has(prop)) continue;
      const valLower = val.toLowerCase();
      if (
        valLower.includes('expression(') ||
        valLower.includes('javascript:') ||
        valLower.includes('vbscript:') ||
        valLower.includes('data:') ||
        valLower.includes('@import') ||
        valLower.includes('-moz-binding') ||
        valLower.includes('behavior:') ||
        valLower.includes('/*')
      ) {
        continue;
      }
      if (valLower.includes('url(') && !SAFE_LOCAL_URL_RX.test(val)) {
        continue;
      }
      safeDecls.push(prop + ':' + val);
    }
    return safeDecls.join(';');
  }

  const surfaces = new Map();
  const listeners = new Set();
  const sharedUtf8 = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;

  let activeSurfaceId = null;
  let globalFrameCount = 0;
  let lastHighlightState = null;

  function emitBoundaryEvent(type, detail) {
    for (const cb of listeners) {
      try {
        cb({ type, detail, timestamp: Date.now() });
      } catch (_) {}
    }
    if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
      try {
        global.dispatchEvent(new global.CustomEvent('ast_render_boundary_event', {
          detail: { type, ...detail },
        }));
      } catch (_) {}
    }
  }

  function decodeUtf8Slice(u8, ptr, len, decoder) {
    if (!u8 || !ptr || !len || ptr < 0 || ptr + len > u8.length) return '';
    const dec = decoder || sharedUtf8;
    if (dec) return dec.decode(u8.subarray(ptr, ptr + len));
    let out = '';
    for (let i = 0; i < len; i++) {
      out += String.fromCharCode(u8[ptr + i]);
    }
    return out;
  }

  function normalizeMode(mode) {
    if (mode === 'canvas' || mode === 'svg' || mode === 'hybrid') return mode;
    return 'svg';
  }

  function applySurfaceVisibility(entry) {
    if (!entry) return;
    const mode = entry.renderMode;
    if (entry.svgContainer && entry.svgContainer.style) {
      entry.svgContainer.style.display = mode === 'canvas' ? 'none' : '';
      entry.svgContainer.style.opacity = '1';
    }
    if (entry.stageSvg && entry.stageSvg !== entry.svgContainer && entry.stageSvg.style) {
      entry.stageSvg.style.display = mode === 'canvas' ? 'none' : '';
    }
    if (entry.canvas && entry.canvas.style) {
      if (mode === 'svg') {
        entry.canvas.style.display = 'none';
      } else if (mode === 'hybrid') {
        entry.canvas.style.display = 'block';
        entry.canvas.style.pointerEvents = 'none';
      } else {
        entry.canvas.style.display = 'block';
        entry.canvas.style.pointerEvents = 'auto';
      }
    }
  }

  function registerSurface(opts) {
    if (!opts || !opts.id) return null;
    const id = String(opts.id);
    const existing = surfaces.get(id) || {};
    const entry = {
      id,
      label: opts.label || existing.label || id,
      renderMode: normalizeMode(opts.renderMode || existing.renderMode || (opts.canvas && !opts.svgContainer ? 'canvas' : 'svg')),
      sceneId: opts.sceneId || existing.sceneId || '',
      viewBox: opts.viewBox || existing.viewBox || DEFAULT_VIEWBOX,
      svgContainer: opts.svgContainer !== undefined ? opts.svgContainer : (existing.svgContainer || null),
      stageSvg: opts.stageSvg !== undefined ? opts.stageSvg : (existing.stageSvg || null),
      canvas: opts.canvas !== undefined ? opts.canvas : (existing.canvas || null),
      bios: opts.bios !== undefined ? opts.bios : (existing.bios || null),
      metadata: Object.assign({}, existing.metadata || {}, opts.metadata || {}),
      frameCount: existing.frameCount || 0,
      lastBlitOps: existing.lastBlitOps || 0,
      svgMounted: Boolean(opts.svgMounted !== undefined ? opts.svgMounted : existing.svgMounted),
      updatedAt: Date.now(),
    };
    surfaces.set(id, entry);
    activeSurfaceId = id;
    applySurfaceVisibility(entry);
    emitBoundaryEvent('surface_registered', { id, renderMode: entry.renderMode, sceneId: entry.sceneId });
    return entry;
  }

  function unregisterSurface(id) {
    const key = String(id || '');
    const deleted = surfaces.delete(key);
    if (activeSurfaceId === key) {
      const next = surfaces.keys().next();
      activeSurfaceId = next.done ? null : next.value;
    }
    if (deleted) {
      emitBoundaryEvent('surface_unregistered', { id: key });
    }
    return deleted;
  }

  function getSurface(id) {
    if (id && surfaces.has(String(id))) return surfaces.get(String(id));
    if (activeSurfaceId && surfaces.has(activeSurfaceId)) return surfaces.get(activeSurfaceId);
    const first = surfaces.values().next();
    return first.done ? null : first.value;
  }

  function listSurfaces() {
    return Array.from(surfaces.values()).map((s) => ({
      id: s.id,
      label: s.label,
      renderMode: s.renderMode,
      sceneId: s.sceneId,
      viewBox: s.viewBox,
      hasSvg: Boolean(s.svgContainer || s.stageSvg),
      hasCanvas: Boolean(s.canvas),
      hasBios: Boolean(s.bios),
      svgMounted: Boolean(s.svgMounted),
      frameCount: s.frameCount,
      lastBlitOps: s.lastBlitOps,
    }));
  }

  function setRenderMode(surfaceId, mode) {
    const target = surfaceId ? surfaces.get(String(surfaceId)) : getSurface();
    const nextMode = normalizeMode(mode);
    if (!target) return { ok: false, renderMode: nextMode };
    target.renderMode = nextMode;
    target.updatedAt = Date.now();
    applySurfaceVisibility(target);
    emitBoundaryEvent('render_mode_changed', { id: target.id, renderMode: nextMode });
    return { ok: true, id: target.id, renderMode: nextMode };
  }

  function setSurfaceScene(surfaceId, sceneId, metadata) {
    const target = surfaceId ? surfaces.get(String(surfaceId)) : getSurface();
    if (!target) return null;
    target.sceneId = String(sceneId || '');
    if (metadata && typeof metadata === 'object') {
      target.metadata = Object.assign({}, target.metadata, metadata);
    }
    target.updatedAt = Date.now();
    emitBoundaryEvent('surface_scene_changed', { id: target.id, sceneId: target.sceneId });
    return target;
  }

  function sanitizeSvg(rawSvg) {
    if (!rawSvg || typeof rawSvg !== 'string') return '';
    let clean = rawSvg.trim();
    if (/<!DOCTYPE|<!ENTITY/i.test(clean)) {
      clean = clean
        .replace(/<!DOCTYPE(?:\s+[^[>]*(?:\[[\s\S]*?\])?\s*)?>/gi, '<!-- DOCTYPE disabled -->')
        .replace(/<!ENTITY[\s\S]*?>/gi, '<!-- ENTITY disabled -->');
    }
    return clean;
  }

  function sanitizeSvgElement(rootSvg) {
    if (!rootSvg) return null;
    if (rootSvg.tagName && DANGEROUS_TAGS.includes(rootSvg.tagName.toLowerCase())) return null;

    if (typeof rootSvg.querySelectorAll === 'function') {
      for (let i = 0; i < DANGEROUS_TAGS.length; i++) {
        rootSvg.querySelectorAll(DANGEROUS_TAGS[i]).forEach((el) => el.remove());
      }
    }

    const descendants = typeof rootSvg.querySelectorAll === 'function'
      ? Array.from(rootSvg.querySelectorAll('*'))
      : [];
    const allElements = [rootSvg].concat(descendants);

    for (let j = 0; j < allElements.length; j++) {
      const el = allElements[j];
      if (!el || !el.attributes) continue;
      const tagLower = (el.tagName || '').toLowerCase();

      // Remove SMIL nodes attempting to animate unsafe attributes (e.g. href, xlink:href, style, on*)
      if (SMIL_TAGS.has(tagLower) && typeof el.getAttribute === 'function') {
        const targetAttr = (el.getAttribute('attributeName') || el.getAttribute('attributename') || '').trim().toLowerCase();
        if (targetAttr && !SAFE_SMIL_ATTR_NAMES.has(targetAttr)) {
          if (typeof el.remove === 'function') el.remove();
          continue;
        }
      }

      const toRemove = [];
      const styleReplacements = [];
      for (let i = 0; i < el.attributes.length; i++) {
        const attr = el.attributes[i];
        const name = attr.name.toLowerCase();
        const rawVal = String(attr.value || '');
        if (name.startsWith('on')) {
          toRemove.push(attr.name);
        } else if (name === 'xlink:href') {
          toRemove.push(attr.name);
        } else if (name === 'href' || name.endsWith(':href') || name === 'src') {
          if (!sanitizeUntrustedSvgHrefGlobal(tagLower, rawVal)) {
            toRemove.push(attr.name);
          }
        } else if (name === 'style') {
          const safeStyle = sanitizeInlineStyle(rawVal);
          if (!safeStyle) {
            toRemove.push(attr.name);
          } else if (safeStyle !== rawVal) {
            styleReplacements.push(safeStyle);
          }
        } else if (SMIL_TAGS.has(tagLower) && (name === 'from' || name === 'to' || name === 'by' || name === 'values')) {
          const vLower = rawVal.replace(/[\u0000-\u001F\u007F\s]/g, '').toLowerCase();
          if (vLower.includes('javascript:') || vLower.includes('vbscript:') || vLower.includes('data:')) {
            toRemove.push(attr.name);
          }
        }
      }
      for (let k = 0; k < toRemove.length; k++) {
        el.removeAttribute(toRemove[k]);
      }
      if (styleReplacements.length > 0 && typeof el.setAttribute === 'function') {
        el.setAttribute('style', styleReplacements[0]);
      }
    }
    return rootSvg;
  }

  function createSvgNode(tag, attrs, children) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) {
        if (children[i]) el.appendChild(children[i]);
      }
    }
    return el;
  }

  function ensureMasterDefs(container) {
    if (typeof document === 'undefined' || !container) return null;
    const rootSvg = (container.tagName && container.tagName.toLowerCase() === 'svg')
      ? container
      : (container.ownerSVGElement ||
        (typeof container.closest === 'function' ? container.closest('svg') : null) ||
        document.getElementById('stage-svg') ||
        (typeof container.querySelector === 'function' ? container.querySelector('svg') : null));
    if (!rootSvg) return null;

    const existingDefs = (typeof rootSvg.querySelector === 'function' && rootSvg.querySelector('#ast-master-defs')) ||
      document.getElementById('ast-master-defs');
    if (existingDefs) return existingDefs;

    const defsEl = createSvgNode('defs', { id: 'ast-master-defs' }, [
      createSvgNode('filter', { id: 'pyth-shadow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, [
        createSvgNode('feDropShadow', { dx: '0', dy: '4', stdDeviation: '6', 'flood-color': '#000000', 'flood-opacity': '0.65' })
      ]),
      createSvgNode('filter', { id: 'pyth-glow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, [
        createSvgNode('feGaussianBlur', { stdDeviation: '3.5', result: 'blur' }),
        createSvgNode('feMerge', null, [
          createSvgNode('feMergeNode', { in: 'blur' }),
          createSvgNode('feMergeNode', { in: 'SourceGraphic' })
        ])
      ]),
      createSvgNode('filter', { id: 'ast-glow-cyan', x: '-30%', y: '-30%', width: '160%', height: '160%' }, [
        createSvgNode('feGaussianBlur', { stdDeviation: '3.5', result: 'blur' }),
        createSvgNode('feMerge', null, [
          createSvgNode('feMergeNode', { in: 'blur' }),
          createSvgNode('feMergeNode', { in: 'SourceGraphic' })
        ])
      ]),
      createSvgNode('filter', { id: 'ast-glow-gold', x: '-30%', y: '-30%', width: '160%', height: '160%' }, [
        createSvgNode('feGaussianBlur', { stdDeviation: '3.5', result: 'blur' }),
        createSvgNode('feComponentTransfer', { in: 'blur', result: 'cb' }, [
          createSvgNode('feFuncR', { type: 'linear', slope: '1.2' }),
          createSvgNode('feFuncG', { type: 'linear', slope: '0.9' }),
          createSvgNode('feFuncB', { type: 'linear', slope: '0.2' })
        ]),
        createSvgNode('feMerge', null, [
          createSvgNode('feMergeNode', { in: 'cb' }),
          createSvgNode('feMergeNode', { in: 'SourceGraphic' })
        ])
      ]),
      createSvgNode('filter', { id: 'ast-drop-shadow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, [
        createSvgNode('feDropShadow', { dx: '0', dy: '6', stdDeviation: '8', 'flood-color': '#000000', 'flood-opacity': '0.55' })
      ]),
      createSvgNode('filter', { id: 'ast-blur-soft', x: '-20%', y: '-20%', width: '140%', height: '140%' }, [
        createSvgNode('feGaussianBlur', { stdDeviation: '5' })
      ])
    ]);

    rootSvg.insertBefore(defsEl, rootSvg.firstChild || null);
    return defsEl;
  }

  /**
   * Shared SVG Stage Mount Boundary.
   * Normalizes entities, strips XSS vectors, syncs root viewBox, and mounts cleanly.
   */
  function mountSvgStage(options) {
    const opts = options || {};
    const container = opts.container || null;
    const stageSvg = opts.stageSvg || null;
    const surfaceId = opts.surfaceId || null;
    const rawSvg = opts.svgText || opts.svgMarkup || '';

    if (stageSvg && typeof stageSvg.setAttribute === 'function') {
      stageSvg.setAttribute('viewBox', DEFAULT_VIEWBOX);
    }
    if (container && opts.skipDefs !== true) {
      ensureMasterDefs(container);
    }

    let safeSvg = sanitizeSvg(rawSvg);
    for (let i = 0; i < ENTITY_MAP.length; i++) {
      safeSvg = safeSvg.replace(ENTITY_MAP[i][0], ENTITY_MAP[i][1]);
    }

    let mounted = false;
    let viewBox = DEFAULT_VIEWBOX;

    if (container && safeSvg && typeof document !== 'undefined') {
      const buildSafeSvgTree = (svgMarkup) => {
        const SVG_NS = 'http://www.w3.org/2000/svg';
        const XLINK_NS = 'http://www.w3.org/1999/xlink';
        const VOID_TAGS = new Set([
          'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
          'stop', 'use', 'image', 'feblend', 'fecolormatrix', 'fecomposite',
          'feconvolvematrix', 'fedisplacementmap', 'fedistantlight', 'fedropshadow',
          'feflood', 'fefunca', 'fefuncb', 'fefuncg', 'fefuncr', 'fegaussianblur',
          'feimage', 'femergenode', 'femorphology', 'feoffset', 'fepointlight',
          'fespotlight', 'fetile', 'feturbulence', 'animate', 'animatemotion',
          'animatetransform', 'mpath', 'set'
        ]);
        const ALLOWED_TAGS = new Set([
          'svg', 'g', 'defs', 'symbol', 'use', 'path', 'rect', 'circle',
          'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'textpath',
          'image', 'lineargradient', 'radialgradient', 'stop', 'clippath',
          'mask', 'pattern', 'marker', 'filter', 'feblend', 'fecolormatrix',
          'fecomponenttransfer', 'fecomposite', 'feconvolvematrix',
          'fediffuselighting', 'fedisplacementmap', 'fedistantlight', 'fedropshadow',
          'feflood', 'fefunca', 'fefuncb', 'fefuncg', 'fefuncr', 'fegaussianblur',
          'feimage', 'femerge', 'femergenode', 'femorphology', 'feoffset',
          'fepointlight', 'fespecularlighting', 'fespotlight', 'fetile',
          'feturbulence', 'animate', 'animatemotion', 'animatetransform',
          'mpath', 'set', 'title', 'desc', 'switch'
        ]);
        const TAG_CANONICAL = {
          lineargradient: 'linearGradient',
          radialgradient: 'radialGradient',
          clippath: 'clipPath',
          textpath: 'textPath',
          feblend: 'feBlend',
          fecolormatrix: 'feColorMatrix',
          fecomponenttransfer: 'feComponentTransfer',
          fecomposite: 'feComposite',
          feconvolvematrix: 'feConvolveMatrix',
          fediffuselighting: 'feDiffuseLighting',
          fedisplacementmap: 'feDisplacementMap',
          fedistantlight: 'feDistantLight',
          fedropshadow: 'feDropShadow',
          feflood: 'feFlood',
          fefunca: 'feFuncA',
          fefuncb: 'feFuncB',
          fefuncg: 'feFuncG',
          fefuncr: 'feFuncR',
          fegaussianblur: 'feGaussianBlur',
          feimage: 'feImage',
          femerge: 'feMerge',
          femergenode: 'feMergeNode',
          femorphology: 'feMorphology',
          feoffset: 'feOffset',
          fepointlight: 'fePointLight',
          fespecularlighting: 'feSpecularLighting',
          fespotlight: 'feSpotLight',
          fetile: 'feTile',
          feturbulence: 'feTurbulence',
          animatemotion: 'animateMotion',
          animatetransform: 'animateTransform'
        };
        const ATTR_CANONICAL = {
          viewbox: 'viewBox',
          preserveaspectratio: 'preserveAspectRatio',
          pathlength: 'pathLength',
          stddeviation: 'stdDeviation',
          gradientunits: 'gradientUnits',
          gradienttransform: 'gradientTransform',
          spreadmethod: 'spreadMethod',
          patternunits: 'patternUnits',
          patterncontentunits: 'patternContentUnits',
          patterntransform: 'patternTransform',
          maskunits: 'maskUnits',
          maskcontentunits: 'maskContentUnits',
          clippathunits: 'clipPathUnits',
          filterunits: 'filterUnits',
          primitiveunits: 'primitiveUnits',
          basefrequency: 'baseFrequency',
          numoctaves: 'numOctaves',
          stitchtiles: 'stitchTiles',
          xchannelselector: 'xChannelSelector',
          ychannelselector: 'yChannelSelector',
          edgemode: 'edgeMode',
          kernelmatrix: 'kernelMatrix',
          targetx: 'targetX',
          targety: 'targetY',
          preservealpha: 'preserveAlpha',
          surfacescale: 'surfaceScale',
          diffuseconstant: 'diffuseConstant',
          specularconstant: 'specularConstant',
          specularexponent: 'specularExponent',
          pointsatx: 'pointsAtX',
          pointsaty: 'pointsAtY',
          pointsatz: 'pointsAtZ',
          limitingconeangle: 'limitingConeAngle',
          tablevalues: 'tableValues',
          markerwidth: 'markerWidth',
          markerheight: 'markerHeight',
          refx: 'refX',
          refy: 'refY',
          markerunits: 'markerUnits',
          attributename: 'attributeName',
          attributetype: 'attributeType',
          repeatcount: 'repeatCount',
          repeatdur: 'repeatDur',
          calcmode: 'calcMode',
          keysplines: 'keySplines',
          keytimes: 'keyTimes',
          textlength: 'textLength',
          lengthadjust: 'lengthAdjust',
          startoffset: 'startOffset',
          fillopacity: 'fill-opacity',
          fontfamily: 'font-family',
          fontsize: 'font-size',
          fontweight: 'font-weight',
          letterspacing: 'letter-spacing',
          pointerevents: 'pointer-events',
          stopcolor: 'stop-color',
          stopopacity: 'stop-opacity',
          strokelinecap: 'stroke-linecap',
          strokewidth: 'stroke-width',
          textanchor: 'text-anchor'
        };
        const ALLOWED_ATTRS = new Set([
          'id', 'class', 'style', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy',
          'fx', 'fy', 'fr', 'r', 'rx', 'ry', 'd', 'points', 'pathlength',
          'dx', 'dy', 'rotate', 'width', 'height', 'viewbox', 'preserveaspectratio',
          'transform', 'fill', 'fill-opacity', 'fillopacity', 'fill-rule',
          'stroke', 'stroke-width', 'strokewidth', 'stroke-opacity',
          'stroke-linecap', 'strokelinecap', 'stroke-linejoin',
          'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit',
          'opacity', 'font-family', 'fontfamily', 'font-size', 'fontsize',
          'font-weight', 'fontweight', 'font-style', 'text-anchor', 'textanchor',
          'dominant-baseline', 'letter-spacing', 'letterspacing', 'word-spacing',
          'text-transform', 'textlength', 'lengthadjust', 'startoffset', 'offset',
          'stop-color', 'stopcolor', 'stop-opacity', 'stopopacity',
          'gradientunits', 'gradienttransform', 'spreadmethod', 'patternunits',
          'patterncontentunits', 'patterntransform', 'maskunits',
          'maskcontentunits', 'clip-path', 'clip-rule', 'clippathunits',
          'mask', 'filter', 'filterunits', 'primitiveunits',
          'color-interpolation-filters', 'stddeviation', 'in', 'in2', 'result',
          'k1', 'k2', 'k3', 'k4', 'type', 'values', 'mode', 'operator',
          'flood-color', 'flood-opacity', 'basefrequency', 'numoctaves', 'seed',
          'stitchtiles', 'scale', 'xchannelselector', 'ychannelselector',
          'edgemode', 'kernelmatrix', 'order', 'divisor', 'bias', 'targetx',
          'targety', 'preservealpha', 'surfacescale', 'diffuseconstant',
          'specularconstant', 'specularexponent', 'azimuth', 'elevation',
          'pointsatx', 'pointsaty', 'pointsatz', 'limitingconeangle', 'radius',
          'tablevalues', 'slope', 'intercept', 'amplitude', 'exponent',
          'markerwidth', 'markerheight', 'refx', 'refy', 'orient',
          'markerunits', 'marker-start', 'marker-mid', 'marker-end',
          'attributename', 'attributetype', 'begin', 'dur', 'end', 'min',
          'max', 'restart', 'repeatcount', 'repeatdur', 'from', 'to', 'by',
          'calcmode', 'keysplines', 'keytimes', 'additive', 'accumulate',
          'xmlns', 'xmlns:xlink', 'href', 'xlink:href', 'visibility', 'display',
          'overflow', 'pointer-events', 'pointerevents', 'cursor', 'color',
          'vector-effect', 'shape-rendering', 'text-rendering', 'image-rendering', 'paint-order'
        ]);
        const decodeEntities = (str) => String(str)
          .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
          .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'")
          .replace(/&amp;/g, '&');
        const sanitizeUntrustedSvgHref = sanitizeUntrustedSvgHrefGlobal;

        // Linear O(n) character-scanner for SVG attributes (zero regex backtracking)
        const scanSvgAttributes = (str, start, end) => {
          const attrs = [];
          let p = start;
          while (p < end) {
            while (p < end && (str.charCodeAt(p) <= 32)) p++;
            if (p >= end || str[p] === '/') break;
            const nameStart = p;
            while (p < end) {
              const ch = str[p];
              if (
                (ch >= 'a' && ch <= 'z') ||
                (ch >= 'A' && ch <= 'Z') ||
                (ch >= '0' && ch <= '9') ||
                ch === '-' || ch === ':' || ch === '_'
              ) {
                p++;
              } else {
                break;
              }
            }
            if (p === nameStart) {
              p++;
              continue;
            }
            const rawName = str.slice(nameStart, p);
            while (p < end && str.charCodeAt(p) <= 32) p++;
            let rawVal = '';
            if (p < end && str[p] === '=') {
              p++;
              while (p < end && str.charCodeAt(p) <= 32) p++;
              if (p < end && (str[p] === '"' || str[p] === "'")) {
                const quote = str[p++];
                const valStart = p;
                const closeQ = str.indexOf(quote, p);
                if (closeQ !== -1 && closeQ < end) {
                  rawVal = str.slice(valStart, closeQ);
                  p = closeQ + 1;
                } else {
                  rawVal = str.slice(valStart, end);
                  p = end;
                }
              } else {
                const valStart = p;
                while (p < end && str.charCodeAt(p) > 32 && str[p] !== '/' && str[p] !== '>') {
                  p++;
                }
                rawVal = str.slice(valStart, p);
              }
            }
            attrs.push([rawName, rawVal]);
          }
          return attrs;
        };

        let rootSvg = null;
        const stack = [];
        const skipStack = [];
        const len = svgMarkup.length;
        let pos = 0;
        let tokenCount = 0;

        // Strictly linear O(n) SVG tag/text scanner — immune to ReDoS on malformed unclosed tags
        while (pos < len && tokenCount < MAX_SVG_TOKENS) {
          tokenCount++;
          const lt = svgMarkup.indexOf('<', pos);
          if (lt === -1) {
            if (skipStack.length === 0 && stack.length > 0 && pos < len) {
              stack[stack.length - 1].appendChild(document.createTextNode(decodeEntities(svgMarkup.slice(pos))));
            }
            break;
          }
          if (lt > pos) {
            if (skipStack.length === 0 && stack.length > 0) {
              stack[stack.length - 1].appendChild(document.createTextNode(decodeEntities(svgMarkup.slice(pos, lt))));
            }
            pos = lt;
          }

          // Comment <!-- ... -->
          if (svgMarkup.startsWith('<!--', pos)) {
            const endComment = svgMarkup.indexOf('-->', pos + 4);
            pos = endComment === -1 ? len : endComment + 3;
            continue;
          }
          // Processing instruction <? ... ?> or declaration <! ... >
          if (svgMarkup[pos + 1] === '?' || svgMarkup[pos + 1] === '!') {
            const endDecl = svgMarkup.indexOf('>', pos + 2);
            pos = endDecl === -1 ? len : endDecl + 1;
            continue;
          }

          // Closing tag </tag>
          if (svgMarkup[pos + 1] === '/') {
            const gt = svgMarkup.indexOf('>', pos + 2);
            if (gt === -1) break;
            const closeLower = svgMarkup.slice(pos + 2, gt).trim().toLowerCase();
            pos = gt + 1;
            if (skipStack.length > 0) {
              if (skipStack[skipStack.length - 1] === closeLower) {
                skipStack.pop();
              }
              continue;
            }
            if (stack.length > 0 && stack[stack.length - 1].tagName.toLowerCase() === closeLower) {
              stack.pop();
            }
            continue;
          }

          // Opening tag <tag ...> — scan linearly respecting quoted attribute values
          let nameEnd = pos + 1;
          while (nameEnd < len) {
            const ch = svgMarkup[nameEnd];
            if (
              (ch >= 'a' && ch <= 'z') ||
              (ch >= 'A' && ch <= 'Z') ||
              (ch >= '0' && ch <= '9') ||
              ch === '-' || ch === ':'
            ) {
              nameEnd++;
            } else {
              break;
            }
          }
          if (nameEnd === pos + 1) {
            pos++;
            continue;
          }
          const openTag = svgMarkup.slice(pos + 1, nameEnd);
          let scan = nameEnd;
          let inQuote = '';
          let tagClose = -1;
          while (scan < len) {
            const ch = svgMarkup[scan];
            if (inQuote) {
              if (ch === inQuote) inQuote = '';
            } else if (ch === '"' || ch === "'") {
              inQuote = ch;
            } else if (ch === '>') {
              tagClose = scan;
              break;
            }
            scan++;
          }
          if (tagClose === -1) {
            // Unclosed malformed tag at tail: bail cleanly in O(n)
            break;
          }

          let attrEnd = tagClose;
          while (attrEnd > nameEnd && svgMarkup.charCodeAt(attrEnd - 1) <= 32) attrEnd--;
          const selfClose = attrEnd > nameEnd && svgMarkup[attrEnd - 1] === '/';
          if (selfClose) attrEnd--;
          pos = tagClose + 1;

          const tagLower = openTag.toLowerCase();
          if (skipStack.length > 0 || !ALLOWED_TAGS.has(tagLower) || stack.length >= MAX_SVG_DEPTH) {
            if (!selfClose && !VOID_TAGS.has(tagLower)) {
              skipStack.push(tagLower);
            }
            continue;
          }

          const parsedAttrs = nameEnd < attrEnd ? scanSvgAttributes(svgMarkup, nameEnd, attrEnd) : [];

          // Block SMIL nodes targeting unsafe attributeName (e.g. href, xlink:href, style, on*)
          if (SMIL_TAGS.has(tagLower)) {
            let unsafeSmil = false;
            for (let a = 0; a < parsedAttrs.length; a++) {
              const aName = parsedAttrs[a][0].toLowerCase();
              if (aName === 'attributename') {
                const targetAttr = decodeEntities(parsedAttrs[a][1]).trim().toLowerCase();
                if (!targetAttr || !SAFE_SMIL_ATTR_NAMES.has(targetAttr)) {
                  unsafeSmil = true;
                  break;
                }
              }
            }
            if (unsafeSmil) {
              if (!selfClose && !VOID_TAGS.has(tagLower)) {
                skipStack.push(tagLower);
              }
              continue;
            }
          }

          const canonicalTag = TAG_CANONICAL[tagLower] || openTag;
          const el = document.createElementNS(SVG_NS, canonicalTag);
          for (let a = 0; a < parsedAttrs.length; a++) {
            const rawName = parsedAttrs[a][0];
            const nameLower = rawName.toLowerCase();
            if (nameLower.startsWith('on')) continue;
            if (!ALLOWED_ATTRS.has(nameLower) && !nameLower.startsWith('data-') && !nameLower.startsWith('aria-')) {
              continue;
            }
            const canonicalAttr = ATTR_CANONICAL[nameLower] || rawName;
            const val = decodeEntities(parsedAttrs[a][1]);
            if (nameLower === 'xlink:href') {
              // Reject legacy xlink URL attributes from untrusted SVG input.
              continue;
            } else if (nameLower === 'href') {
              const safeHref = sanitizeUntrustedSvgHref(el.tagName, val);
              if (!safeHref) continue;
              el.setAttribute('href', safeHref);
            } else if (nameLower === 'style') {
              const safeStyle = sanitizeInlineStyle(val);
              if (!safeStyle) continue;
              el.setAttribute('style', safeStyle);
            } else if (SMIL_TAGS.has(tagLower) && (nameLower === 'from' || nameLower === 'to' || nameLower === 'by' || nameLower === 'values')) {
              const vLower = val.replace(/[\u0000-\u001F\u007F\s]/g, '').toLowerCase();
              if (vLower.includes('javascript:') || vLower.includes('vbscript:') || vLower.includes('data:')) {
                continue;
              }
              el.setAttribute(canonicalAttr, val);
            } else {
              el.setAttribute(canonicalAttr, val);
            }
          }

          if (stack.length > 0) {
            stack[stack.length - 1].appendChild(el);
          } else if (tagLower === 'svg') {
            rootSvg = el;
          }
          if (!selfClose && !VOID_TAGS.has(tagLower) && (stack.length > 0 || tagLower === 'svg')) {
            stack.push(el);
          }
        }
        return rootSvg;
      };
      try {
        const rootSvg = buildSafeSvgTree(safeSvg);
        if (rootSvg) {
          const vb = rootSvg.getAttribute('viewBox') || rootSvg.getAttribute('viewbox');
          if (vb) {
            viewBox = vb;
            if (stageSvg && typeof stageSvg.setAttribute === 'function') {
              stageSvg.setAttribute('viewBox', vb);
            } else if (container.tagName && container.tagName.toLowerCase() === 'svg') {
              container.setAttribute('viewBox', vb);
            }
          }
          const sanitized = sanitizeSvgElement(rootSvg);
          if (sanitized) {
            if (typeof container.replaceChildren === 'function') {
              container.replaceChildren(...sanitized.childNodes);
            } else {
              while (container.firstChild) {
                container.removeChild(container.firstChild);
              }
              while (sanitized.firstChild) {
                container.appendChild(sanitized.firstChild);
              }
            }
            mounted = true;
          }
        }
      } catch (err) {
        if (typeof console !== 'undefined') {
          console.warn('[ASTSharedRenderBoundary] SVG mount fallback:', err);
        }
      }
    }

    if (surfaceId || surfaces.size > 0) {
      const target = getSurface(surfaceId);
      if (target) {
        target.svgMounted = mounted;
        target.viewBox = viewBox;
        target.updatedAt = Date.now();
        applySurfaceVisibility(target);
      }
    }

    return { mounted, viewBox };
  }
  const BLEND_MODE_CSS_MAP = Object.freeze({
    normal: '',
    none: '',
    layer: '',
    '0': '',
    '1': '',
    '2': '',
    multiply: 'multiply',
    '3': 'multiply',
    screen: 'screen',
    '4': 'screen',
    lighten: 'lighten',
    '5': 'lighten',
    darken: 'darken',
    '6': 'darken',
    difference: 'difference',
    '7': 'difference',
    add: 'plus-lighter',
    'plus-lighter': 'plus-lighter',
    '8': 'plus-lighter',
    subtract: 'difference',
    '9': 'difference',
    invert: 'exclusion',
    exclusion: 'exclusion',
    '10': 'exclusion',
    overlay: 'overlay',
    '13': 'overlay',
    hardlight: 'hard-light',
    'hard-light': 'hard-light',
    '14': 'hard-light',
    'soft-light': 'soft-light',
    softlight: 'soft-light',
    'color-dodge': 'color-dodge',
    'color-burn': 'color-burn',
    hue: 'hue',
    saturation: 'saturation',
    color: 'color',
    luminosity: 'luminosity',
  });

  function normalizeBlendModeCss(val) {
    if (val === null || val === undefined || val === '') return '';
    const key = String(val).trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(BLEND_MODE_CSS_MAP, key)
      ? BLEND_MODE_CSS_MAP[key]
      : '';
  }

  function applyNodeBlendMode(node, val) {
    if (!node) return;
    const cssVal = normalizeBlendModeCss(val);
    if (node._lastBlendCss === cssVal) return;
    node._lastBlendCss = cssVal;
    if (node.style) {
      node.style.mixBlendMode = cssVal;
    } else if (typeof node.setAttribute === 'function') {
      const prevStyle = typeof node.getAttribute === 'function' ? String(node.getAttribute('style') || '') : '';
      const stripped = prevStyle.replace(/mix-blend-mode\s*:[^;]+;?/gi, '').trim();
      const nextStyle = cssVal
        ? (stripped ? stripped.replace(/;?$/, ';') + 'mix-blend-mode:' + cssVal + ';' : 'mix-blend-mode:' + cssVal + ';')
        : stripped;
      if (nextStyle) node.setAttribute('style', nextStyle);
      else if (typeof node.removeAttribute === 'function') node.removeAttribute('style');
    }
  }

  // ---------------------------------------------------------------------------
  // Shared Pure-SVG Filters & Color FX Engine (Lumina Player + AVM2 BitmapFilter)
  // ---------------------------------------------------------------------------
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const _defsFilterCaches = new WeakMap();

  function _fmtFxN(n) {
    return Number.isFinite(n) ? String(Math.round(n * 1000) / 1000) : '0';
  }

  function _hexFromRgbInt(v) {
    return '#' + ((Number(v) >>> 0) & 0xffffff).toString(16).padStart(6, '0');
  }

  function _sanitizeFxColor(c, fallback) {
    if (typeof c === 'number' && Number.isFinite(c)) return _hexFromRgbInt(c);
    if (typeof c === 'string') {
      const s = c.trim();
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return s;
      if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/.test(s)) return s;
    }
    return fallback || '#000000';
  }

  const COLOR_FX_PRESETS = Object.freeze({
    fluorescence: {
      filters: [
        { t: 'cm', m: [0.25, 0.35, 0.1, 0, -18, 0.15, 1.45, 0.55, 0, 12, 0.1, 0.55, 1.35, 0, 18, 0, 0, 0, 1, 0] },
        { t: 'gl', c: '#22d3ee', bx: 3.5, by: 3.5, alpha: 0.5 }
      ]
    },
    'high-contrast': {
      filters: [
        { t: 'cm', m: [1.65, 0, 0, 0, -68, 0, 1.65, 0, 0, -68, 0, 0, 1.65, 0, -68, 0, 0, 0, 1, 0] }
      ]
    },
    grayscale: {
      filters: [
        { t: 'cm', m: [0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0.2126, 0.7152, 0.0722, 0, 0, 0, 0, 0, 1, 0] }
      ]
    },
    sepia: {
      filters: [
        { t: 'cm', m: [0.393, 0.769, 0.189, 0, 0, 0.349, 0.686, 0.168, 0, 0, 0.272, 0.534, 0.131, 0, 0, 0, 0, 0, 1, 0] }
      ]
    },
    invert: {
      filters: [
        { t: 'cm', m: [-1, 0, 0, 0, 255, 0, -1, 0, 0, 255, 0, 0, -1, 0, 255, 0, 0, 0, 1, 0] }
      ]
    },
    xray: {
      filters: [
        { t: 'cm', m: [-0.85, -0.15, 0, 0, 225, 0, -0.75, -0.2, 0, 240, 0.1, -0.1, -0.65, 0, 255, 0, 0, 0, 1, 0] }
      ]
    },
    infrared: {
      filters: [
        { t: 'cm', m: [1.35, 0.65, 0.2, 0, 18, 0.45, 0.35, 0.1, 0, -12, 0.1, 0.15, 0.55, 0, -20, 0, 0, 0, 1, 0] },
        { t: 'gl', c: '#f97316', bx: 3, by: 3, alpha: 0.45 }
      ]
    },
    ultraviolet: {
      filters: [
        { t: 'cm', m: [0.45, 0.1, 0.85, 0, 10, 0.15, 0.55, 0.95, 0, 8, 0.55, 0.85, 1.45, 0, 35, 0, 0, 0, 1, 0] },
        { t: 'gl', c: '#a855f7', bx: 3.5, by: 3.5, alpha: 0.5 }
      ]
    },
    uv: {
      filters: [
        { t: 'cm', m: [0.45, 0.1, 0.85, 0, 10, 0.15, 0.55, 0.95, 0, 8, 0.55, 0.85, 1.45, 0, 35, 0, 0, 0, 1, 0] },
        { t: 'gl', c: '#a855f7', bx: 3.5, by: 3.5, alpha: 0.5 }
      ]
    },
    deuteranopia: {
      filters: [
        { t: 'cm', m: [0.95, 0.05, 0, 0, 0, 0, 0.45, 0.55, 0, 0, 0.15, 0.1, 0.95, 0, 0, 0, 0, 0, 1, 0] }
      ]
    },
    protanopia: {
      filters: [
        { t: 'cm', m: [0.567, 0.433, 0, 0, 0, 0.558, 0.442, 0, 0, 0, 0, 0.242, 0.758, 0, 0, 0, 0, 0, 1, 0] }
      ]
    },
    tritanopia: {
      filters: [
        { t: 'cm', m: [0.95, 0.05, 0, 0, 0, 0, 0.433, 0.567, 0, 0, 0, 0.475, 0.525, 0, 0, 0, 0, 0, 1, 0] }
      ]
    },
    glow: {
      filters: [{ t: 'gl', c: '#38bdf8', bx: 5, by: 5, alpha: 0.75 }]
    },
    shadow: {
      filters: [{ t: 'ds', c: '#000000', d: 4, ang: 45, bx: 5, by: 5, alpha: 0.55 }]
    },
    'drop-shadow': {
      filters: [{ t: 'ds', c: '#000000', d: 4, ang: 45, bx: 5, by: 5, alpha: 0.55 }]
    },
    blur: {
      filters: [{ t: 'bl', bx: 4, by: 4 }]
    },
    bright: {
      colorTransform: { redMultiplier: 1.25, greenMultiplier: 1.25, blueMultiplier: 1.25, alphaMultiplier: 1, redOffset: 15, greenOffset: 15, blueOffset: 15, alphaOffset: 0 }
    },
    dim: {
      colorTransform: { redMultiplier: 0.65, greenMultiplier: 0.65, blueMultiplier: 0.65, alphaMultiplier: 1, redOffset: 0, greenOffset: 0, blueOffset: 0, alphaOffset: 0 }
    },
    warm: {
      colorTransform: { redMultiplier: 1.12, greenMultiplier: 1.03, blueMultiplier: 0.88, alphaMultiplier: 1, redOffset: 8, greenOffset: 2, blueOffset: -8, alphaOffset: 0 }
    },
    cool: {
      colorTransform: { redMultiplier: 0.88, greenMultiplier: 1.02, blueMultiplier: 1.15, alphaMultiplier: 1, redOffset: -8, greenOffset: 0, blueOffset: 12, alphaOffset: 0 }
    }
  });

  function parseFilterSpec(spec) {
    if (spec === null || spec === undefined || spec === false) return null;
    if (Array.isArray(spec)) return spec.length > 0 ? { filters: spec, colorTransform: null } : null;
    if (typeof spec === 'object') {
      const f = Array.isArray(spec.filters) ? spec.filters : null;
      const cx = spec.colorTransform || null;
      return (f && f.length > 0) || cx ? { filters: f, colorTransform: cx } : null;
    }
    const raw = String(spec).trim();
    if (!raw) return null;
    const lower = raw.toLowerCase();
    if (lower === 'none' || lower === 'normal' || lower === 'off' || lower === '0') return null;
    if (Object.prototype.hasOwnProperty.call(COLOR_FX_PRESETS, lower)) {
      const p = COLOR_FX_PRESETS[lower];
      return { filters: p.filters || null, colorTransform: p.colorTransform || null };
    }
    const parts = raw.split(':');
    const head = parts[0].trim().toLowerCase();
    if (head === 'blur') {
      const bx = Math.max(0.5, Number(parts[1]) || 4);
      const by = parts[2] !== undefined ? Math.max(0.5, Number(parts[2]) || bx) : bx;
      return { filters: [{ t: 'bl', bx, by }], colorTransform: null };
    }
    if (head === 'glow') {
      const c = _sanitizeFxColor(parts[1] || '#38bdf8', '#38bdf8');
      const b = Math.max(1, Number(parts[2]) || 5);
      const alpha = parts[3] !== undefined && Number.isFinite(Number(parts[3])) ? Math.max(0, Math.min(1, Number(parts[3]))) : 0.75;
      return { filters: [{ t: 'gl', c, bx: b, by: b, alpha }], colorTransform: null };
    }
    if (head === 'shadow' || head === 'drop-shadow') {
      const c = _sanitizeFxColor(parts[1] || '#000000', '#000000');
      const d = Number.isFinite(Number(parts[2])) ? Number(parts[2]) : 4;
      const b = Number.isFinite(Number(parts[3])) ? Math.max(0.5, Number(parts[3])) : 5;
      const alpha = parts[4] !== undefined && Number.isFinite(Number(parts[4])) ? Math.max(0, Math.min(1, Number(parts[4]))) : 0.55;
      return { filters: [{ t: 'ds', c, d, ang: 45, bx: b, by: b, alpha }], colorTransform: null };
    }
    return null;
  }

  function resolveSvgFilterUrl(doc, defsEl, specOrFilters, colorTransform, opts) {
    if (!doc || !defsEl || typeof doc.createElementNS !== 'function') return null;
    const options = opts || {};
    let filters = null;
    let cx = colorTransform || null;

    if (Array.isArray(specOrFilters)) {
      filters = specOrFilters;
    } else if (typeof specOrFilters === 'string' || (specOrFilters && typeof specOrFilters === 'object')) {
      const parsed = parseFilterSpec(specOrFilters);
      if (parsed) {
        filters = parsed.filters || null;
        if (!cx && parsed.colorTransform) cx = parsed.colorTransform;
      }
    }

    const hasFilters = options.quality !== 'LOW' && Array.isArray(filters) && filters.length > 0;
    const hasCx = Boolean(
      cx &&
      (cx.redMultiplier !== 1 || cx.greenMultiplier !== 1 || cx.blueMultiplier !== 1 || cx.alphaMultiplier !== 1 ||
       cx.redOffset !== 0 || cx.greenOffset !== 0 || cx.blueOffset !== 0 || cx.alphaOffset !== 0)
    );
    if (!hasFilters && !hasCx) return null;

    const prefix = typeof options.prefix === 'string' && options.prefix ? options.prefix : 'ast-fx-';
    let cacheEntry = _defsFilterCaches.get(defsEl);
    if (!cacheEntry) {
      cacheEntry = { map: new Map(), seq: 0 };
      _defsFilterCaches.set(defsEl, cacheEntry);
    }

    const key = prefix + JSON.stringify({ f: hasFilters ? filters : null, c: hasCx ? cx : null });
    if (cacheEntry.map.has(key)) {
      return 'url(#' + cacheEntry.map.get(key) + ')';
    }

    const fid = prefix + (++cacheEntry.seq);
    const flEl = doc.createElementNS(SVG_NS, 'filter');
    flEl.setAttribute('id', fid);
    flEl.setAttribute('x', '-35%');
    flEl.setAttribute('y', '-35%');
    flEl.setAttribute('width', '170%');
    flEl.setAttribute('height', '170%');
    if (options.extraAttrs && typeof options.extraAttrs === 'object') {
      const attrKeys = Object.keys(options.extraAttrs);
      for (let i = 0; i < attrKeys.length; i++) {
        flEl.setAttribute(attrKeys[i], String(options.extraAttrs[attrKeys[i]]));
      }
    }

    let prevRes = 'SourceGraphic';
    const stepState = { i: 0 };

    if (hasFilters) {
      for (let i = 0; i < filters.length; i++) {
        const f = filters[i];
        if (!f) continue;
        if (f.t === 'bl') {
          const bx = Number(f.blurX !== undefined ? f.blurX : f.bx) || 4;
          const by = Number(f.blurY !== undefined ? f.blurY : f.by) || 4;
          const fe = doc.createElementNS(SVG_NS, 'feGaussianBlur');
          fe.setAttribute('in', prevRes);
          fe.setAttribute('stdDeviation', _fmtFxN(bx / 2) + ' ' + _fmtFxN(by / 2));
          prevRes = 'fx_' + (++stepState.i);
          fe.setAttribute('result', prevRes);
          flEl.appendChild(fe);
        } else if (f.t === 'gl' || f.t === 'ds') {
          const rad = ((Number(f.angle !== undefined ? f.angle : f.ang) || 45) * Math.PI) / 180;
          const dist = f.t === 'ds' ? (Number(f.distance !== undefined ? f.distance : f.d) || 4) : 0;
          const bx = Number(f.blurX !== undefined ? f.blurX : f.bx) || 6;
          const by = Number(f.blurY !== undefined ? f.blurY : f.by) || 6;
          const floodCol = typeof f.c === 'string' && f.c
            ? _sanitizeFxColor(f.c, '#000000')
            : _hexFromRgbInt(f.color || 0);
          const floodAlpha = _fmtFxN(f.alpha === undefined ? 1 : Number(f.alpha));
          if (f.knockout || f.hideObject) {
            const off = doc.createElementNS(SVG_NS, 'feOffset');
            off.setAttribute('in', prevRes);
            off.setAttribute('dx', _fmtFxN(Math.cos(rad) * dist));
            off.setAttribute('dy', _fmtFxN(Math.sin(rad) * dist));
            const offRes = 'fx_' + (++stepState.i);
            off.setAttribute('result', offRes);
            flEl.appendChild(off);

            const bl = doc.createElementNS(SVG_NS, 'feGaussianBlur');
            bl.setAttribute('in', offRes);
            bl.setAttribute('stdDeviation', _fmtFxN(Math.max(0.5, bx / 2)) + ' ' + _fmtFxN(Math.max(0.5, by / 2)));
            const blRes = 'fx_' + (++stepState.i);
            bl.setAttribute('result', blRes);
            flEl.appendChild(bl);

            const fl = doc.createElementNS(SVG_NS, 'feFlood');
            fl.setAttribute('flood-color', floodCol);
            fl.setAttribute('flood-opacity', floodAlpha);
            const flRes = 'fx_' + (++stepState.i);
            fl.setAttribute('result', flRes);
            flEl.appendChild(fl);

            const tint = doc.createElementNS(SVG_NS, 'feComposite');
            tint.setAttribute('in', flRes);
            tint.setAttribute('in2', blRes);
            tint.setAttribute('operator', 'in');
            const tintRes = 'fx_' + (++stepState.i);
            tint.setAttribute('result', tintRes);
            flEl.appendChild(tint);

            if (f.knockout) {
              const ko = doc.createElementNS(SVG_NS, 'feComposite');
              ko.setAttribute('in', tintRes);
              ko.setAttribute('in2', prevRes);
              ko.setAttribute('operator', 'out');
              prevRes = 'fx_' + (++stepState.i);
              ko.setAttribute('result', prevRes);
              flEl.appendChild(ko);
            } else {
              prevRes = tintRes;
            }
          } else {
            const fe = doc.createElementNS(SVG_NS, 'feDropShadow');
            fe.setAttribute('in', prevRes);
            fe.setAttribute('dx', _fmtFxN(Math.cos(rad) * dist));
            fe.setAttribute('dy', _fmtFxN(Math.sin(rad) * dist));
            fe.setAttribute('stdDeviation', _fmtFxN(Math.max(1, (bx + by) / 4)));
            fe.setAttribute('flood-color', floodCol);
            fe.setAttribute('flood-opacity', floodAlpha);
            prevRes = 'fx_' + (++stepState.i);
            fe.setAttribute('result', prevRes);
            flEl.appendChild(fe);
          }
        } else if (f.t === 'bv') {
          const rad = ((Number(f.angle) || 45) * Math.PI) / 180;
          const dist = Number(f.distance) || 4;
          const bx = Number(f.blurX) || 4;
          const by = Number(f.blurY) || 4;
          const hiCol = _hexFromRgbInt(f.highlightColor === undefined ? 0xffffff : f.highlightColor);
          const shCol = _hexFromRgbInt(f.shadowColor === undefined ? 0x000000 : f.shadowColor);
          const dx = Math.cos(rad) * dist;
          const dy = Math.sin(rad) * dist;

          const feHi = doc.createElementNS(SVG_NS, 'feDropShadow');
          feHi.setAttribute('in', prevRes);
          feHi.setAttribute('dx', _fmtFxN(-dx));
          feHi.setAttribute('dy', _fmtFxN(-dy));
          feHi.setAttribute('stdDeviation', _fmtFxN(Math.max(0.5, (bx + by) / 4)));
          feHi.setAttribute('flood-color', hiCol);
          feHi.setAttribute('flood-opacity', _fmtFxN(f.highlightAlpha === undefined ? 0.8 : f.highlightAlpha));
          const hiRes = 'fx_' + (++stepState.i);
          feHi.setAttribute('result', hiRes);
          flEl.appendChild(feHi);

          const feSh = doc.createElementNS(SVG_NS, 'feDropShadow');
          feSh.setAttribute('in', hiRes);
          feSh.setAttribute('dx', _fmtFxN(dx));
          feSh.setAttribute('dy', _fmtFxN(dy));
          feSh.setAttribute('stdDeviation', _fmtFxN(Math.max(0.5, (bx + by) / 4)));
          feSh.setAttribute('flood-color', shCol);
          feSh.setAttribute('flood-opacity', _fmtFxN(f.shadowAlpha === undefined ? 0.8 : f.shadowAlpha));
          prevRes = 'fx_' + (++stepState.i);
          feSh.setAttribute('result', prevRes);
          flEl.appendChild(feSh);
        } else if (f.t === 'cm') {
          const rawM = Array.isArray(f.matrix) ? f.matrix : (Array.isArray(f.m) ? f.m : null);
          if (rawM && rawM.length >= 20) {
            const m = rawM.slice(0, 20);
            m[4] /= 255; m[9] /= 255; m[14] /= 255; m[19] /= 255;
            const fe = doc.createElementNS(SVG_NS, 'feColorMatrix');
            fe.setAttribute('in', prevRes);
            fe.setAttribute('type', 'matrix');
            fe.setAttribute('values', m.map(_fmtFxN).join(' '));
            prevRes = 'fx_' + (++stepState.i);
            fe.setAttribute('result', prevRes);
            flEl.appendChild(fe);
          }
        } else if ((f.t === 'cv' || f.t === 'dm' || f.t === 'tb' || f.t === 'gg' || f.t === 'gb') && typeof options.appendSurfaceFilter === 'function') {
          prevRes = options.appendSurfaceFilter(doc, flEl, f, prevRes, stepState, _fmtFxN);
        }
      }
    }

    if (hasCx) {
      const fe = doc.createElementNS(SVG_NS, 'feColorMatrix');
      fe.setAttribute('in', prevRes);
      fe.setAttribute('type', 'matrix');
      const vals = [
        cx.redMultiplier, 0, 0, 0, cx.redOffset / 255,
        0, cx.greenMultiplier, 0, 0, cx.greenOffset / 255,
        0, 0, cx.blueMultiplier, 0, cx.blueOffset / 255,
        0, 0, 0, cx.alphaMultiplier, cx.alphaOffset / 255
      ];
      fe.setAttribute('values', vals.map(_fmtFxN).join(' '));
      prevRes = 'fx_' + (++stepState.i);
      fe.setAttribute('result', prevRes);
      flEl.appendChild(fe);
    }

    defsEl.appendChild(flEl);
    cacheEntry.map.set(key, fid);
    return 'url(#' + fid + ')';
  }

  function applyNodeColorFx(node, spec, opts) {
    if (!node || typeof node.setAttribute !== 'function') return null;
    const rawStr = spec === null || spec === undefined ? '' : (typeof spec === 'string' ? spec.trim() : '');
    const cacheKey = typeof spec === 'string' ? rawStr : JSON.stringify(spec);
    if (node._lastFxSpec === cacheKey) {
      return typeof node.getAttribute === 'function' ? node.getAttribute('filter') : null;
    }
    node._lastFxSpec = cacheKey;

    if (!spec || rawStr === '' || rawStr === 'none' || rawStr === 'normal' || rawStr === 'off') {
      if (typeof node.removeAttribute === 'function') node.removeAttribute('filter');
      return null;
    }
    if (/^url\(#[A-Za-z_][\w-]*\)$/.test(rawStr)) {
      node.setAttribute('filter', rawStr);
      return rawStr;
    }

    const doc = (opts && opts.doc) || node.ownerDocument || (typeof document !== 'undefined' ? document : null);
    const defsEl = (opts && opts.defsEl) || ensureMasterDefs(node);
    const url = resolveSvgFilterUrl(doc, defsEl, spec, null, opts);
    if (url) {
      node.setAttribute('filter', url);
      return url;
    }
    if (typeof node.removeAttribute === 'function') node.removeAttribute('filter');
    return null;
  }

  function cyclePreset(cur, presets, delta) {
    const list = String(presets || 'none,fluorescence,high-contrast,grayscale,invert')
      .split(',').map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) list.push('none');
    const idx = list.indexOf(String(cur || list[0]).trim());
    return list[(idx < 0 ? 0 : idx + (Number(delta) < 0 ? -1 : 1) + list.length) % list.length];
  }

  const ASTFilterHelper = {
    PRESETS: COLOR_FX_PRESETS,
    parseFilterSpec,
    resolveSvgFilterUrl,
    applyNodeColorFx,
    cyclePreset,
  };

  // ---------------------------------------------------------------------------
  // Shared Pure-SVG Zero-Reflow Word-Wrapping & RTL/BiDi Text Helper
  // (Shared between Lumina Player text bindings & AVM2 TextField)
  // ---------------------------------------------------------------------------
  const _RTL_CHAR_RE = /[\u0590-\u05FF\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

  function hasRtlChars(str) {
    return typeof str === 'string' && _RTL_CHAR_RE.test(str);
  }

  function wrapTextLines(text, maxCharsPerLine, maxLines) {
    const str = text === null || text === undefined ? '' : String(text);
    const limit = Math.max(1, Math.floor(Number(maxCharsPerLine) || 40));
    const maxL = Number(maxLines) > 0 ? Math.floor(Number(maxLines)) : 0;
    const rawParas = str.split(/\r\n|\r|\n/);
    const lines = [];

    for (let p = 0; p < rawParas.length; p++) {
      const para = rawParas[p];
      if (!para) {
        lines.push('');
        continue;
      }
      const words = para.split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        lines.push('');
        continue;
      }
      let cur = '';
      for (let w = 0; w < words.length; w++) {
        let word = words[w];
        if (!cur) {
          while (word.length > limit) {
            lines.push(word.slice(0, limit));
            word = word.slice(limit);
          }
          cur = word;
        } else if (cur.length + 1 + word.length <= limit) {
          cur += ' ' + word;
        } else {
          lines.push(cur);
          while (word.length > limit) {
            lines.push(word.slice(0, limit));
            word = word.slice(limit);
          }
          cur = word;
        }
      }
      lines.push(cur);
    }

    if (maxL > 0 && lines.length > maxL) {
      const clipped = lines.slice(0, maxL);
      const last = clipped[maxL - 1] || '';
      clipped[maxL - 1] = last.length >= limit
        ? last.slice(0, Math.max(1, limit - 1)).replace(/\s+$/, '') + '…'
        : last.replace(/\s+$/, '') + '…';
      return clipped;
    }
    return lines;
  }

  function syncTextRtlAttrs(textEl, str) {
    if (!textEl || typeof textEl.setAttribute !== 'function') return false;
    const forceRtl = typeof textEl.getAttribute === 'function' && textEl.getAttribute('data-rtl') === '1';
    const isRtl = forceRtl || hasRtlChars(str);
    if (isRtl) {
      textEl.setAttribute('direction', 'rtl');
      textEl.setAttribute('unicode-bidi', 'plaintext');
      textEl._astRtlSet = true;
    } else if (textEl._astRtlSet && typeof textEl.removeAttribute === 'function') {
      textEl.removeAttribute('direction');
      textEl.removeAttribute('unicode-bidi');
      textEl._astRtlSet = false;
    }
    return isRtl;
  }

  function renderWrappedSvgText(doc, textEl, text, opts) {
    if (!textEl) return { lines: [], lineCount: 0, isRtl: false, truncated: false };
    const options = opts || {};
    const str = text === null || text === undefined ? '' : String(text);
    const getAttr = typeof textEl.getAttribute === 'function' ? (k) => textEl.getAttribute(k) : () => null;

    const fontSize = Number(options.fontSize) || parseFloat(getAttr('font-size')) || 14;
    const wrapWidth = Number(options.wrapWidth) || parseFloat(getAttr('data-wrap-width')) || 0;
    const lineHeight = Number(options.lineHeight) || parseFloat(getAttr('data-line-height')) || Math.round(fontSize * 1.28);
    const maxLines = Number(options.maxLines) || parseInt(getAttr('data-max-lines'), 10) || 0;
    const charFactor = Number(options.charFactor) || 0.56;
    const xAttr = options.x !== undefined ? String(options.x) : (getAttr('x') || '0');

    const maxCharsPerLine = Number(options.maxCharsPerLine) ||
      (wrapWidth > 0 ? Math.max(4, Math.floor(wrapWidth / Math.max(5, fontSize * charFactor))) : 10000);

    const isRtl = syncTextRtlAttrs(textEl, str);
    const fullLines = wrapTextLines(str, maxCharsPerLine, 0);
    const lines = maxLines > 0 && fullLines.length > maxLines
      ? wrapTextLines(str, maxCharsPerLine, maxLines)
      : fullLines;
    const truncated = maxLines > 0 && fullLines.length > maxLines;

    const useDoc = doc || textEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
    const canCreateTspan = Boolean(useDoc && typeof useDoc.createElementNS === 'function' && typeof textEl.appendChild === 'function');

    if (lines.length <= 1 && !options.forceTspan) {
      if (typeof textEl.removeChild === 'function') {
        while (textEl.firstChild) textEl.removeChild(textEl.firstChild);
      }
      textEl.textContent = lines[0] || '';
      return { lines, lineCount: lines.length, isRtl, truncated };
    }

    if (!canCreateTspan) {
      textEl.textContent = lines.join(' ');
      return { lines, lineCount: lines.length, isRtl, truncated };
    }

    if (typeof textEl.removeChild === 'function') {
      while (textEl.firstChild) textEl.removeChild(textEl.firstChild);
    } else {
      textEl.textContent = '';
    }

    for (let i = 0; i < lines.length; i++) {
      const tsp = useDoc.createElementNS(SVG_NS, 'tspan');
      tsp.setAttribute('x', xAttr);
      tsp.setAttribute('dy', i === 0 ? '0' : String(lineHeight));
      tsp.textContent = lines[i];
      textEl.appendChild(tsp);
    }
    return { lines, lineCount: lines.length, isRtl, truncated };
  }

  function applyKeyInput(tb, key, cur) {
    if (!tb || typeof key !== 'string') return null;
    const str = String(cur || '');
    if (key === 'Backspace') return str.slice(0, -1);
    if (key.length === 1 && str.length < (tb.maxChars || 64)) {
      const ch = tb.upper ? key.toUpperCase() : key;
      if (!tb.restrict || new RegExp('^[' + tb.restrict + ']$').test(ch)) return str + ch;
    }
    return null;
  }

  const ASTTextBoxHelper = {
    hasRtlChars,
    wrapTextLines,
    syncTextRtlAttrs,
    renderWrappedSvgText,
    applyKeyInput,
  };

  // ---------------------------------------------------------------------------
  // Per-Element Dirty-Check Cache & GPU Compositor Transform Promotion
  // ---------------------------------------------------------------------------
  let _domPropCache = new WeakMap();
  const _HAS_BROWSER_SVG = typeof SVGElement !== 'undefined' && typeof window !== 'undefined';

  function _getNodeCache(node) {
    let rec = _domPropCache.get(node);
    if (!rec) {
      rec = Object.create(null);
      _domPropCache.set(node, rec);
    }
    return rec;
  }

  function clearDomCache(node) {
    if (node && typeof node === 'object') {
      _domPropCache.delete(node);
      if (node._astTransformStr !== undefined) node._astTransformStr = undefined;
      if (node._astGpuPromoted !== undefined) node._astGpuPromoted = false;
    }
  }

  function invalidateDomCache() {
    _domPropCache = new WeakMap();
  }

  function setCachedStyle(node, prop, val) {
    if (!node || !node.style) return false;
    const strVal = val === null || val === undefined ? '' : String(val);
    const cache = _getNodeCache(node);
    const key = 's:' + prop;
    if (cache[key] === strVal) return false;
    cache[key] = strVal;
    node.style[prop] = strVal;
    return true;
  }

  function _setCachedAttr(node, attr, strVal) {
    const cache = _getNodeCache(node);
    const key = 'a:' + attr;
    if (cache[key] === strVal) return false;
    cache[key] = strVal;
    if (typeof node.setAttribute === 'function') {
      node.setAttribute(attr, strVal);
    }
    return true;
  }

  // Converts canonical SVG transform expressions into GPU-compositable CSS transforms
  // (using translate3d for 2D translations and exact translate3d+rotate+translate3d for 3-arg SVG rotate).
  // Returns null if the expression contains unsupported syntax so caller can fall back to setAttribute.
  const _SVG_TF_TOKEN_RX = /([a-zA-Z]+)\s*\(([^)]*)\)/g;
  const _SVG_TF_NUM_RX = /[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi;

  function svgTransformToCss(svgStr) {
    if (typeof svgStr !== 'string') return null;
    const trimmed = svgStr.trim();
    if (!trimmed || trimmed === 'none') return '';
    _SVG_TF_TOKEN_RX.lastIndex = 0;
    const parts = [];
    let matchedLen = 0;
    let m;
    while ((m = _SVG_TF_TOKEN_RX.exec(trimmed)) !== null) {
      // Ensure nothing non-whitespace/comma exists between tokens
      const gap = trimmed.slice(matchedLen, m.index).trim();
      if (gap && gap !== ',') return null;
      matchedLen = m.index + m[0].length;
      const fn = m[1].toLowerCase();
      const nums = m[2].match(_SVG_TF_NUM_RX);
      if (!nums || nums.length === 0) return null;

      if (fn === 'translate') {
        const tx = nums[0];
        const ty = nums.length >= 2 ? nums[1] : '0';
        parts.push('translate3d(' + tx + 'px,' + ty + 'px,0px)');
      } else if (fn === 'translatex') {
        parts.push('translate3d(' + nums[0] + 'px,0px,0px)');
      } else if (fn === 'translatey') {
        parts.push('translate3d(0px,' + nums[0] + 'px,0px)');
      } else if (fn === 'rotate') {
        if (nums.length === 1) {
          parts.push('rotate(' + nums[0] + 'deg)');
        } else if (nums.length >= 3) {
          const deg = nums[0];
          const cx = Number(nums[1]);
          const cy = Number(nums[2]);
          if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
          parts.push('translate3d(' + cx + 'px,' + cy + 'px,0px) rotate(' + deg + 'deg) translate3d(' + (-cx) + 'px,' + (-cy) + 'px,0px)');
        } else {
          return null;
        }
      } else if (fn === 'scale') {
        if (nums.length === 1) parts.push('scale(' + nums[0] + ')');
        else parts.push('scale(' + nums[0] + ',' + nums[1] + ')');
      } else if (fn === 'matrix') {
        if (nums.length !== 6) return null;
        parts.push('matrix(' + nums[0] + ',' + nums[1] + ',' + nums[2] + ',' + nums[3] + ',' + nums[4] + ',' + nums[5] + ')');
      } else {
        return null;
      }
    }
    if (matchedLen === 0 || trimmed.slice(matchedLen).trim() !== '') return null;
    return parts.join(' ');
  }

  function _canPromoteSvgNode(node, allowUse, allowText) {
    if (!_HAS_BROWSER_SVG || !node || !node.style) return false;
    if (!(node instanceof SVGElement)) return false;
    const tag = node.tagName ? node.tagName.toLowerCase() : '';
    if (tag === 'g') return true;
    if (allowUse && tag === 'use') return true;
    if (allowText && tag === 'text') return true;
    return false;
  }

  /**
   * Commits an SVG transform string with dirty-checking.
   * On real browser SVG dynamic groups (<g>, and opted-in <use>/<text>), promotes to
   * GPU compositor layer via style.transform (translate3d) + will-change: transform
   * with view-box (0, 0) origin so SVG user-space rotation pivots remain 100% identical.
   */
  function commitSvgTransform(node, svgTransformStr, opts) {
    if (!node) return false;
    const strVal = svgTransformStr === null || svgTransformStr === undefined ? '' : String(svgTransformStr);
    const cache = _getNodeCache(node);
    if (cache.xf === strVal) return false;

    const allowUse = Boolean(opts && opts.allowUse);
    const allowText = Boolean(opts && opts.allowText);
    if (_canPromoteSvgNode(node, allowUse, allowText)) {
      const cssVal = svgTransformToCss(strVal);
      if (cssVal !== null) {
        cache.xf = strVal;
        node._astTransformStr = strVal;
        if (!node._astGpuPromoted) {
          node._astGpuPromoted = true;
          // Preserve exact SVG coordinate-space pivot (0, 0) in viewBox coordinates
          // unless caller explicitly requests fill-box pivot semantics.
          const originBox = (opts && opts.transformBox) || 'view-box';
          const originVal = (opts && opts.transformOrigin) || '0px 0px';
          setCachedStyle(node, 'transformBox', originBox);
          setCachedStyle(node, 'transformOrigin', originVal);
          setCachedStyle(node, 'willChange', 'transform');
          // Clear any initial XML transform attribute once so CSS + XML never double-apply.
          if (typeof node.hasAttribute === 'function' && node.hasAttribute('transform') && typeof node.removeAttribute === 'function') {
            node.removeAttribute('transform');
            cache['a:transform'] = '';
          }
        }
        setCachedStyle(node, 'transform', cssVal || 'none');
        return true;
      }
    }

    cache.xf = strVal;
    node._astTransformStr = strVal;
    if (node._astGpuPromoted && node.style) {
      node._astGpuPromoted = false;
      setCachedStyle(node, 'transform', '');
      setCachedStyle(node, 'willChange', '');
    }
    return _setCachedAttr(node, 'transform', strVal);
  }

  function _ensureDynamicRenderHint(node, attr) {
    if (!node || typeof node.setAttribute !== 'function') return;
    const cache = _getNodeCache(node);
    if (cache._hinted) return;
    const tag = node.tagName ? node.tagName.toLowerCase() : '';
    if (attr === 'textContent' || attr === 'text' || attr === 'wrapped-text') {
      if (tag === 'text' || tag === 'tspan') {
        cache._hinted = true;
        const existing = typeof node.getAttribute === 'function' ? node.getAttribute('text-rendering') : null;
        if (!existing || existing === 'geometricPrecision') {
          node.setAttribute('text-rendering', 'optimizeSpeed');
          cache['a:text-rendering'] = 'optimizeSpeed';
        }
      }
    } else if (attr === 'd' || attr === 'points') {
      if (tag === 'path' || tag === 'polyline' || tag === 'polygon') {
        cache._hinted = true;
        const existing = typeof node.getAttribute === 'function' ? node.getAttribute('shape-rendering') : null;
        if (!existing) {
          node.setAttribute('shape-rendering', 'optimizeSpeed');
          cache['a:shape-rendering'] = 'optimizeSpeed';
        }
      }
    }
  }

  /**
   * Zero-GC DOM Attribute / Affine Transform Commit Boundary with Per-Element Dirty-Check Cache.
   */
  function commitBindingValue(node, attr, val) {
    if (!node) return;
    if (attr === 'textContent' || attr === 'text' || attr === 'wrapped-text') {
      const strVal = val === null || val === undefined ? '' : String(val);
      const cache = _getNodeCache(node);
      if (cache.t === strVal) return;
      cache.t = strVal;
      _ensureDynamicRenderHint(node, attr);
      const wantsWrap = attr === 'wrapped-text' ||
        (typeof node.getAttribute === 'function' && Boolean(node.getAttribute('data-wrap-width')));
      if (wantsWrap) {
        renderWrappedSvgText(node.ownerDocument || (typeof document !== 'undefined' ? document : null), node, strVal);
      } else {
        node.textContent = strVal;
        syncTextRtlAttrs(node, strVal);
      }
      return;
    }
    if (attr === 'fx' || attr === 'color-fx') {
      applyNodeColorFx(node, val);
      return;
    }
    if (attr === 'mix-blend-mode' || attr === 'blend-mode' || attr === 'blend') {
      applyNodeBlendMode(node, val);
      return;
    }
    const safeVal = typeof val === 'number' && !Number.isFinite(val) ? 0 : val;
    const strVal = String(safeVal);
    if (attr === 'transform') {
      commitSvgTransform(node, strVal);
      return;
    }
    _ensureDynamicRenderHint(node, attr);
    _setCachedAttr(node, attr, strVal);
    if (node.style) {
      if (attr === 'visibility') {
        setCachedStyle(node, 'visibility', strVal);
      } else if (attr === 'pointer-events') {
        setCachedStyle(node, 'pointerEvents', strVal);
      } else if (attr === 'display' && (node.style.display || _getNodeCache(node)['s:display'])) {
        setCachedStyle(node, 'display', strVal);
      }
    }
  }

  function commitAffineMatrix(node, matrixBuf) {
    if (!node || !matrixBuf) return;
    const matStr =
      'matrix(' +
      matrixBuf[0] + ',' +
      matrixBuf[1] + ',' +
      matrixBuf[2] + ',' +
      matrixBuf[3] + ',' +
      matrixBuf[4] + ',' +
      matrixBuf[5] + ')';
    commitSvgTransform(node, matStr);
  }

  /**
   * Dumb VGA / Vector Display-List Canvas Blitter (reads 32-byte records at 0x068000).
   * Zero domain logic: executes draw opcodes emitted by the 448 KiB WASM kernel.
   */
  function blitDisplayList(ctx, dv, u8, dlPtr, maxCmds, decoder, surfaceId) {
    if (!ctx || !dv || !u8 || !dlPtr) return 0;
    const limit = typeof maxCmds === 'number' && maxCmds > 0 ? maxCmds : 768;
    let count = 0;

    for (let i = 0; i < limit; i++) {
      const p = dlPtr + i * 32;
      const op = dv.getUint32(p + 0, true);
      if (op === DisplayOp.END_FRAME) break;
      count++;

      const slotAndLen = dv.getUint32(p + 4, true);
      const x = dv.getFloat32(p + 8, true);
      const y = dv.getFloat32(p + 12, true);
      const w = dv.getFloat32(p + 16, true);
      const h = dv.getFloat32(p + 20, true);
      const rgba = dv.getUint32(p + 24, true);
      const strPtr = dv.getUint32(p + 28, true);

      const r = (rgba >>> 24) & 0xff;
      const g = (rgba >>> 16) & 0xff;
      const b = (rgba >>> 8) & 0xff;
      const a = (rgba & 0xff) / 255;
      const color = 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';

      if (op === DisplayOp.CLEAR_RECT || op === DisplayOp.FILL_RECT) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
      } else if (op === DisplayOp.STROKE_RECT) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
      } else if (op === DisplayOp.CIRCLE) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1, w), 0, Math.PI * 2);
        ctx.fill();
      } else if (op === DisplayOp.TEXT && strPtr > 0) {
        const strLen = (slotAndLen >>> 16) & 0xffff;
        const txt = decodeUtf8Slice(u8, strPtr, strLen, decoder);
        ctx.fillStyle = color;
        ctx.font = '700 ' + Math.max(10, Math.round(w || 13)) + 'px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(txt, x, y);
      } else if (op === DisplayOp.LINE) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(w, h);
        ctx.stroke();
      } else if (op === DisplayOp.PROGRESS_BAR) {
        const clampedW = Math.max(0, w);
        const clampedH = Math.max(2, h);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, clampedW, clampedH);
      }
    }

    globalFrameCount++;
    const surf = surfaceId ? surfaces.get(String(surfaceId)) : getSurface();
    if (surf) {
      surf.frameCount++;
      surf.lastBlitOps = count;
    }
    return count;
  }

  /**
   * Shared 60 FPS Canvas BIOS Loop & Stage Pointer Coordinate Normalizer.
   */
  function bindCanvasLoop(opts) {
    const canvas = opts && opts.canvas;
    if (!canvas) return () => {};
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};

    const stageW = opts.stageWidth || STAGE_WIDTH;
    const stageH = opts.stageHeight || STAGE_HEIGHT;
    const surfaceId = opts.surfaceId || 'everyman-bios';

    registerSurface({
      id: surfaceId,
      canvas,
      renderMode: opts.renderMode || 'canvas',
      bios: opts.bios || null,
      sceneId: opts.sceneId || '',
    });

    const onPointer = (phase) => (ev) => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const sx = ((ev.clientX - rect.left) / rect.width) * stageW;
      const sy = ((ev.clientY - rect.top) / rect.height) * stageH;
      if (typeof opts.onPointer === 'function') {
        opts.onPointer(phase, sx, sy, ev.buttons || (phase === 1 ? 1 : 0));
      }
    };

    const handleDown = onPointer(1);
    const handleMove = onPointer(0);
    const handleUp = onPointer(2);
    canvas.addEventListener('pointerdown', handleDown);
    canvas.addEventListener('pointermove', handleMove);
    canvas.addEventListener('pointerup', handleUp);

    let rafId = null;
    let lastTickMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    let disposed = false;

    const step = (now) => {
      if (disposed) return;
      const dt = Math.min(50, Math.max(1, now - lastTickMs));
      lastTickMs = now;
      if (typeof opts.onStep === 'function') {
        opts.onStep(dt, ctx, surfaceId);
      }
      if (!disposed) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);

    return () => {
      disposed = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      canvas.removeEventListener('pointerdown', handleDown);
      canvas.removeEventListener('pointermove', handleMove);
      canvas.removeEventListener('pointerup', handleUp);
    };
  }

  function highlightTarget(selector, durationMs, surfaceId) {
    if (!selector || typeof selector !== 'string') return { ok: false, reason: 'invalid_selector' };
    const cleanSel = selector.trim();
    if (!SAFE_ID_SELECTOR_RX.test(cleanSel)) {
      return { ok: false, reason: 'unsafe_selector', selector: cleanSel };
    }
    const rawId = cleanSel.slice(1);
    const surf = getSurface(surfaceId);
    const roots = [];
    if (surf && surf.svgContainer) roots.push(surf.svgContainer);
    if (surf && surf.stageSvg && surf.stageSvg !== surf.svgContainer) roots.push(surf.stageSvg);
    if (typeof document !== 'undefined') roots.push(document);

    let targetEl = null;
    for (let i = 0; i < roots.length; i++) {
      const root = roots[i];
      if (!root) continue;
      if (typeof root.getElementById === 'function') {
        targetEl = root.getElementById(rawId);
        if (targetEl) break;
      } else if (typeof root.querySelector === 'function') {
        targetEl = root.querySelector(cleanSel);
        if (targetEl) break;
      }
    }

    lastHighlightState = {
      selector: cleanSel,
      surfaceId: surf ? surf.id : null,
      matchedDom: Boolean(targetEl),
      at: Date.now(),
    };

    if (targetEl && targetEl.classList) {
      targetEl.classList.add('ai-spotlight-pulse');
      const ttl = typeof durationMs === 'number' && durationMs > 0 ? durationMs : 2200;
      setTimeout(() => {
        try {
          targetEl.classList.remove('ai-spotlight-pulse');
        } catch (_) {}
      }, ttl);
    }

    emitBoundaryEvent('target_highlighted', lastHighlightState);
    return { ok: true, selector: cleanSel, matchedDom: Boolean(targetEl) };
  }

  function getSnapshot(surfaceId) {
    const active = getSurface(surfaceId);
    return {
      boundaryVersion: BOUNDARY_VERSION,
      activeSurfaceId: active ? active.id : activeSurfaceId,
      renderMode: active ? active.renderMode : 'svg',
      stageDimensions: { width: STAGE_WIDTH, height: STAGE_HEIGHT, viewBox: active ? active.viewBox : DEFAULT_VIEWBOX },
      globalFrameCount,
      lastHighlight: lastHighlightState,
      surfaces: listSurfaces(),
    };
  }

  function subscribe(cb) {
    if (typeof cb !== 'function') return () => {};
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  const api = {
    version: BOUNDARY_VERSION,
    DisplayOp,
    registerSurface,
    unregisterSurface,
    getSurface,
    listSurfaces,
    setRenderMode,
    setSurfaceScene,
    sanitizeSvg,
    sanitizeSvgElement,
    ensureMasterDefs,
    mountSvgStage,
    commitBindingValue,
    commitAffineMatrix,
    commitSvgTransform,
    svgTransformToCss,
    setCachedStyle,
    clearDomCache,
    invalidateDomCache,
    blitDisplayList,
    bindCanvasLoop,
    highlightTarget,
    getSnapshot,
    subscribe,
    filterHelper: ASTFilterHelper,
    textBoxHelper: ASTTextBoxHelper,
  };

  global.ASTSharedRenderBoundary = api;
  global.__AST_SHARED_RENDERER__ = api;
  global.ASTFilterHelper = ASTFilterHelper;
  global.ASTTextBoxHelper = ASTTextBoxHelper;
  if (typeof window !== 'undefined') {
    window.ASTSharedRenderBoundary = api;
    window.__AST_SHARED_RENDERER__ = api;
    window.ASTFilterHelper = ASTFilterHelper;
    window.ASTTextBoxHelper = ASTTextBoxHelper;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
