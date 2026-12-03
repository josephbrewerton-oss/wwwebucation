/**
 * src/utils/html5LiveCapture.ts
 *
 * Opt-in, zero-network Sandboxed HTML5 Live-Capture & Intent Distiller.
 * Strictly lazy-loaded on demand (0 KB added to initial SPA boot shell).
 *
 * Security Model:
 *  - Executes ONLY after explicit user opt-in consent (never silently on file drop).
 *  - Mounts uploaded HTML inside a hidden `<iframe sandbox="allow-scripts">`
 *    (opaque null origin; NO allow-same-origin, NO forms, NO popups, NO top-navigation).
 *  - Strips `<base>` and competing CSP tags and injects a strict zero-egress CSP:
 *    `default-src 'none'; connect-src 'none'; ...`
 *  - Validates `event.source === iframe.contentWindow` and a per-session 128-bit cryptographic nonce.
 *  - Enforces a hard wall-clock timeout and removes the iframe immediately on completion/error.
 *  - Re-sanitizes every captured `<svg>` through an allowlist XML/SVG tokenizer before export.
 */

import {
  decodeHtmlEntitiesOnce,
  escapeAstString,
  escapeSvgText,
  extractPhetMetadata,
  isPhetBundle,
  normalizePhetText,
  type PhetTranspileResult,
} from './phetBridge';

export interface Html5LiveCaptureOptions {
  /** Max total wall-clock capture time before killing the sandboxed iframe (ms). */
  timeoutMs?: number;
  /** Max time to wait for initial Scenery/DOM boot before taking snapshot (ms). */
  bootWaitMs?: number;
  /** Max controls to actively sweep for behavioral diffing. */
  maxControlsToSweep?: number;
  /** Optional progress callback for drawer status updates. */
  onProgress?: (stage: string) => void;
}

export interface Html5CapturedSvgLayer {
  layerIndex: number;
  viewBox: string;
  width: number;
  height: number;
  primitiveCount: number;
  rawSvg: string;
}

export interface Html5CapturedControl {
  id: string;
  varName: string;
  label: string;
  kind: 'range' | 'toggle';
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
  description?: string;
}

export interface Html5ElementDiffSample {
  capId: string;
  layerIndex: number;
  tag: string;
  attr: string;
  valMin: string;
  valMid: string;
  valMax: string;
}

export interface Html5ControlSweepDiff {
  controlId: string;
  varName: string;
  diffs: Html5ElementDiffSample[];
}

export interface Html5LiveCapturePayload {
  title: string;
  layers: Html5CapturedSvgLayer[];
  controls: Html5CapturedControl[];
  sweeps: Html5ControlSweepDiff[];
  semanticNotes: string[];
  canvasLayersDetected: number;
  webglDetected: boolean;
  totalSvgPrimitives: number;
  captureDurationMs: number;
}

export interface Html5FidelityReport {
  tier: 'high' | 'partial' | 'approximate';
  capturedLayerCount: number;
  capturedElementCount: number;
  capturedControlCount: number;
  fittedBindingCount: number;
  canvasLayersDetected: number;
  webglDetected: boolean;
  warnings: string[];
  licenseAttribution: string;
  attributionRequired: boolean;
}

export interface Html5LiveDistillResult extends PhetTranspileResult {
  fidelity: Html5FidelityReport;
  semanticNotes: string[];
}

const STRICT_SANDBOX_CSP =
  "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none';";

const NONCE_HEX_RE = /^[a-f0-9]{16,64}$/;

/**
 * Generates a cryptographically strong 128-bit hex session nonce.
 */
export function generateCaptureNonce(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Strips `<base>` tags and competing CSP `<meta>` tags so uploaded HTML cannot bypass
 * our zero-network Content Security Policy inside the capture sandbox.
 */
function stripCompetingMetaAndBase(rawHtml: string): string {
  return rawHtml
    .replace(/<base\b[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?\s*content-security-policy\s*["']?[^>]*>/gi, '');
}

/**
 * Builds the self-contained probe script injected into the isolated capture iframe.
 * Uses strictly validated scalar parameters (nonce, bootWaitMs, maxControls) so no untrusted
 * input is ever interpolated into executable JS.
 */
function buildProbeScriptSource(nonce: string, bootWaitMs: number, maxControls: number): string {
  const safeBootMs = Math.max(800, Math.min(8000, Math.floor(bootWaitMs)));
  const safeMaxControls = Math.max(1, Math.min(6, Math.floor(maxControls)));
  return `(function(){
  'use strict';
  var NONCE = "${nonce}";
  var BOOT_WAIT_MS = ${safeBootMs};
  var MAX_CONTROLS = ${safeMaxControls};
  var START_TS = Date.now();
  var sent = false;

  // Silence modal/popup APIs inside sandbox
  try {
    window.alert = function(){};
    window.confirm = function(){ return false; };
    window.prompt = function(){ return null; };
    window.open = function(){ return null; };
    window.print = function(){};
  } catch (_) {}

  function postStatus(msg) {
    try {
      window.parent.postMessage({ type: 'AST_HTML5_LIVE_CAPTURE_PROGRESS', nonce: NONCE, message: String(msg || '') }, '*');
    } catch (_) {}
  }

  function postResult(payload) {
    if (sent) return;
    sent = true;
    try {
      window.parent.postMessage({ type: 'AST_HTML5_LIVE_CAPTURE_RESULT', nonce: NONCE, payload: payload }, '*');
    } catch (_) {}
  }

  function postError(errMsg) {
    if (sent) return;
    sent = true;
    try {
      window.parent.postMessage({ type: 'AST_HTML5_LIVE_CAPTURE_ERROR', nonce: NONCE, error: String(errMsg || 'Capture failed') }, '*');
    } catch (_) {}
  }

  function isSplashSvg(svg) {
    try {
      var id = (svg.getAttribute('id') || '').toLowerCase();
      if (id.indexOf('splash') !== -1 || id.indexOf('logo') !== -1) return true;
      var html = (svg.outerHTML || '').slice(0, 2000);
      if (/PHET_SPLASH|phet[-_]?logo|colorado\\.edu|Loading\\.\\.\\./i.test(html)) return true;
      if (/#6ACEF5/i.test(html) && /#FAD61D|#FFDD00|#F2E916|#FFCF06/i.test(html)) return true;
    } catch (_) {}
    return false;
  }

  function countSvgPrimitives(svg) {
    try {
      return svg.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line,text').length;
    } catch (_) {
      return 0;
    }
  }

  function getAccessibleLabel(el) {
    try {
      var al = el.getAttribute('aria-label');
      if (al && al.trim()) return al.trim();
      var labelledBy = el.getAttribute('aria-labelledby');
      if (labelledBy) {
        var parts = labelledBy.trim().split(/\\s+/);
        var texts = [];
        for (var i = 0; i < parts.length; i++) {
          var ref = document.getElementById(parts[i]);
          if (ref && ref.textContent && ref.textContent.trim()) texts.push(ref.textContent.trim());
        }
        if (texts.length) return texts.join(' ');
      }
      if (el.id) {
        var lbl = document.querySelector('label[for="' + el.id.replace(/"/g, '') + '"]');
        if (lbl && lbl.textContent && lbl.textContent.trim()) return lbl.textContent.trim();
      }
      var parentLbl = el.closest ? el.closest('label') : null;
      if (parentLbl && parentLbl.textContent && parentLbl.textContent.trim()) return parentLbl.textContent.trim();
      var title = el.getAttribute('title') || el.getAttribute('name') || el.textContent || '';
      return title.replace(/\\s+/g, ' ').trim();
    } catch (_) {
      return '';
    }
  }

  function isChromeControlLabel(lbl) {
    return /^(?:reset all|home|preferences|phet menu|keyboard shortcuts|mute|unmute|sound|audio|full screen|fullscreen|pause|play|step forward|step)$/i.test((lbl || '').trim());
  }

  function toVarName(label, idx) {
    var words = (label || 'param' + idx)
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\\s+/)
      .filter(Boolean)
      .slice(0, 3);
    if (!words.length) return 'param' + idx;
    var out = words[0].toLowerCase();
    for (var i = 1; i < words.length; i++) {
      out += words[i].charAt(0).toUpperCase() + words[i].slice(1).toLowerCase();
    }
    if (/^[0-9]/.test(out)) out = 'v_' + out;
    return out;
  }

  function nextFrames(n, cb) {
    if (n <= 0) { cb(); return; }
    var done = false;
    var timer = setTimeout(function() { if (!done) { done = true; cb(); } }, 90);
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(function() {
        if (!done) {
          done = true;
          clearTimeout(timer);
          nextFrames(n - 1, cb);
        }
      });
    }
  }

  function discoverControls() {
    var found = [];
    var seenNames = {};
    var nodes = document.querySelectorAll('input[type="range"], input[type="checkbox"], [role="slider"]');
    for (var i = 0; i < nodes.length && found.length < MAX_CONTROLS; i++) {
      var el = nodes[i];
      if (el.disabled) continue;
      var label = getAccessibleLabel(el);
      if (!label || label.length > 80 || isChromeControlLabel(label)) continue;
      var isRange = (el.tagName === 'INPUT' && el.type === 'range') || el.getAttribute('role') === 'slider';
      var kind = isRange ? 'range' : 'toggle';
      var min = isRange ? parseFloat(el.min || el.getAttribute('aria-valuemin') || '0') : 0;
      var max = isRange ? parseFloat(el.max || el.getAttribute('aria-valuemax') || '100') : 1;
      var step = isRange ? parseFloat(el.step || '0') : 1;
      var defVal = isRange
        ? parseFloat(el.value || el.getAttribute('aria-valuenow') || String((min + max) / 2))
        : (el.checked ? 1 : 0);
      if (!isFinite(min)) min = 0;
      if (!isFinite(max) || max <= min) max = min + 100;
      if (!isFinite(defVal) || defVal < min || defVal > max) defVal = isRange ? (min + max) / 2 : 0;
      if (!isFinite(step) || step <= 0) step = isRange ? Number(((max - min) / 25).toPrecision(2)) || 1 : 1;

      var baseVar = toVarName(label, found.length);
      var varName = baseVar;
      var suffix = 2;
      while (seenNames[varName]) { varName = baseVar + (suffix++); }
      seenNames[varName] = true;

      var valueText = el.getAttribute('aria-valuetext') || '';
      var unitMatch = valueText.match(/\\b(nm|mV|eV|Hz|kHz|MHz|mol\\/L|M|m\\/s|kg|cm|mm|m|s|V|A|Ω|°C|K|N|J|W|%)\\b/);

      found.push({
        el: el,
        spec: {
          id: 'ctrl-' + found.length,
          varName: varName,
          label: label,
          kind: kind,
          min: min,
          max: max,
          step: step,
          defaultValue: defVal,
          unit: unitMatch ? unitMatch[1] : undefined
        }
      });
    }
    return found;
  }

  function applyControlValue(ctrl, val) {
    var el = ctrl.el;
    try {
      if (ctrl.spec.kind === 'toggle') {
        var want = val >= 0.5;
        if (el.checked !== want) {
          el.click();
          if (el.checked !== want) {
            el.checked = want;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        return;
      }
      if (el.tagName === 'INPUT') {
        var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        if (setter && setter.set) {
          setter.set.call(el, String(val));
        } else {
          el.value = String(val);
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        el.setAttribute('aria-valuenow', String(val));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } catch (_) {}
  }

  var TRACKED_ATTRS = ['transform', 'fill', 'stroke', 'opacity', 'display', 'visibility', 'x', 'y', 'cx', 'cy', 'r', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'stroke-dashoffset'];

  function snapshotTracked(trackedList) {
    var snap = {};
    for (var i = 0; i < trackedList.length; i++) {
      var item = trackedList[i];
      var el = item.el;
      var rec = {};
      for (var a = 0; a < TRACKED_ATTRS.length; a++) {
        var an = TRACKED_ATTRS[a];
        var av = el.getAttribute(an);
        if (av !== null) rec[an] = av;
      }
      // Capture inline style display/visibility/opacity when Scenery uses style mutations
      if (el.style) {
        if (el.style.display && !rec.display) rec.display = el.style.display;
        if (el.style.visibility && !rec.visibility) rec.visibility = el.style.visibility;
        if (el.style.opacity && !rec.opacity) rec.opacity = el.style.opacity;
      }
      if (item.tag === 'text' || item.tag === 'tspan') {
        var txt = (el.textContent || '').trim();
        if (txt.length <= 64) rec.textContent = txt;
      }
      snap[item.capId] = rec;
    }
    return snap;
  }

  function extractSemanticNotes() {
    var notes = [];
    var seen = {};
    try {
      var nodes = document.querySelectorAll('h1, h2, h3, [aria-live], p');
      for (var i = 0; i < nodes.length && notes.length < 6; i++) {
        var txt = (nodes[i].textContent || '').replace(/\\s+/g, ' ').trim();
        if (txt.length >= 12 && txt.length <= 140 && !seen[txt] && !/loading|phet|university of colorado|copyright/i.test(txt)) {
          seen[txt] = true;
          notes.push(txt);
        }
      }
    } catch (_) {}
    return notes;
  }

  function tryEnterFirstScreenIfHome() {
    try {
      // PhET home screen typically shows screen buttons before entering the interactive lab
      var svgs = document.querySelectorAll('svg');
      var hasControls = document.querySelectorAll('input[type="range"], [role="slider"]').length > 0;
      if (hasControls) return false;
      var btns = document.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var lbl = getAccessibleLabel(b);
        if (!lbl || isChromeControlLabel(lbl)) continue;
        if (/screen|intro|lab|explore|basics|play|start/i.test(lbl) || (svgs.length > 0 && btns.length <= 8)) {
          b.click();
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function runCapture() {
    postStatus('Inspecting rendered SVG scene graph and semantic controls...');
    var allSvgs = Array.prototype.slice.call(document.querySelectorAll('svg'));
    var scored = [];
    for (var i = 0; i < allSvgs.length; i++) {
      var svg = allSvgs[i];
      if (isSplashSvg(svg)) continue;
      var rect = svg.getBoundingClientRect ? svg.getBoundingClientRect() : { width: 0, height: 0 };
      var prims = countSvgPrimitives(svg);
      if (prims < 2) continue;
      var w = rect.width || parseFloat(svg.getAttribute('width') || '0') || 0;
      var h = rect.height || parseFloat(svg.getAttribute('height') || '0') || 0;
      if (w < 40 && h < 40 && !svg.getAttribute('viewBox')) continue;
      scored.push({ svg: svg, prims: prims, area: w * h, w: w || 800, h: h || 480 });
    }
    scored.sort(function(a, b) { return (b.prims * 10 + b.area * 0.001) - (a.prims * 10 + a.area * 0.001); });
    var chosen = scored.slice(0, 4);

    // Detect Canvas / WebGL layers honestly
    var canvases = document.querySelectorAll('canvas');
    var canvasCount = 0;
    var webglDetected = false;
    for (var c = 0; c < canvases.length; c++) {
      var cv = canvases[c];
      if ((cv.width || 0) >= 24 && (cv.height || 0) >= 24) {
        canvasCount++;
        try {
          if (cv.getContext && (cv.getContext('webgl2') || cv.getContext('webgl'))) webglDetected = true;
        } catch (_) {}
      }
    }

    var trackedList = [];
    var layers = [];
    var totalPrims = 0;
    var totalBytes = 0;

    for (var li = 0; li < chosen.length; li++) {
      var item = chosen[li];
      var svgEl = item.svg;
      var candidates = svgEl.querySelectorAll('g,path,rect,circle,ellipse,line,polygon,polyline,text,tspan');
      var maxEls = Math.min(candidates.length, 320);
      for (var ei = 0; ei < maxEls; ei++) {
        var node = candidates[ei];
        var capId = 'cap-' + li + '-' + ei;
        // Preserve existing internal defs/gradient/clip IDs untouched; only tag drawable nodes without defs parent
        if (node.closest && node.closest('defs,clipPath,mask,pattern,linearGradient,radialGradient')) continue;
        if (!node.getAttribute('id')) {
          node.setAttribute('id', capId);
        } else {
          capId = node.getAttribute('id');
        }
        trackedList.push({ el: node, capId: capId, layerIndex: li, tag: node.tagName.toLowerCase() });
      }

      var vb = svgEl.getAttribute('viewBox');
      var vw = item.w;
      var vh = item.h;
      if (vb) {
        var vbParts = vb.trim().split(/[\\s,]+/).map(Number);
        if (vbParts.length === 4 && vbParts[2] > 0 && vbParts[3] > 0) {
          vw = vbParts[2];
          vh = vbParts[3];
        }
      } else {
        // Compute effective bounding box from viewBox-less Scenery SVG layers
        try {
          var bbox = svgEl.getBBox();
          if (bbox && bbox.width > 10 && bbox.height > 10) {
            vb = Math.floor(bbox.x) + ' ' + Math.floor(bbox.y) + ' ' + Math.ceil(bbox.width) + ' ' + Math.ceil(bbox.height);
            vw = Math.ceil(bbox.width);
            vh = Math.ceil(bbox.height);
          } else {
            vb = '0 0 ' + Math.round(vw) + ' ' + Math.round(vh);
          }
        } catch (_) {
          vb = '0 0 ' + Math.round(vw) + ' ' + Math.round(vh);
        }
      }

      var rawSvg = '';
      try {
        rawSvg = new XMLSerializer().serializeToString(svgEl);
      } catch (_) {
        rawSvg = svgEl.outerHTML || '';
      }
      if (totalBytes + rawSvg.length > 260000) {
        if (layers.length > 0) break;
        rawSvg = rawSvg.slice(0, 260000);
      }
      totalBytes += rawSvg.length;
      totalPrims += item.prims;
      layers.push({
        layerIndex: li,
        viewBox: vb,
        width: vw,
        height: vh,
        primitiveCount: item.prims,
        rawSvg: rawSvg
      });
    }

    var controls = discoverControls();
    var semanticNotes = extractSemanticNotes();
    var sweeps = [];
    var ctrlIndex = 0;

    function sweepNextControl() {
      if (ctrlIndex >= controls.length || (Date.now() - START_TS) > (BOOT_WAIT_MS + 4200)) {
        postResult({
          title: (document.title || '').trim(),
          layers: layers,
          controls: controls.map(function(c) { return c.spec; }),
          sweeps: sweeps,
          semanticNotes: semanticNotes,
          canvasLayersDetected: canvasCount,
          webglDetected: webglDetected,
          totalSvgPrimitives: totalPrims,
          captureDurationMs: Date.now() - START_TS
        });
        return;
      }

      var ctrl = controls[ctrlIndex++];
      postStatus('Probing control "' + ctrl.spec.label + '" (' + ctrlIndex + '/' + controls.length + ')...');

      var minV = ctrl.spec.min;
      var maxV = ctrl.spec.max;
      var midV = ctrl.spec.kind === 'toggle' ? 1 : Number(((minV + maxV) / 2).toFixed(4));
      var origV = ctrl.spec.defaultValue;

      applyControlValue(ctrl, minV);
      nextFrames(2, function() {
        var snapMin = snapshotTracked(trackedList);
        applyControlValue(ctrl, midV);
        nextFrames(2, function() {
          var snapMid = snapshotTracked(trackedList);
          applyControlValue(ctrl, maxV);
          nextFrames(2, function() {
            var snapMax = snapshotTracked(trackedList);
            // Restore original value before moving to next control
            applyControlValue(ctrl, origV);

            var diffs = [];
            for (var t = 0; t < trackedList.length && diffs.length < 28; t++) {
              var tr = trackedList[t];
              var sMin = snapMin[tr.capId] || {};
              var sMid = snapMid[tr.capId] || {};
              var sMax = snapMax[tr.capId] || {};
              var keys = {};
              var k;
              for (k in sMin) keys[k] = true;
              for (k in sMid) keys[k] = true;
              for (k in sMax) keys[k] = true;
              for (k in keys) {
                var v0 = sMin[k] !== undefined ? sMin[k] : '';
                var v1 = sMid[k] !== undefined ? sMid[k] : '';
                var v2 = sMax[k] !== undefined ? sMax[k] : '';
                if (v0 !== v2 || v0 !== v1) {
                  diffs.push({
                    capId: tr.capId,
                    layerIndex: tr.layerIndex,
                    tag: tr.tag,
                    attr: k,
                    valMin: v0,
                    valMid: v1,
                    valMax: v2
                  });
                  if (diffs.length >= 28) break;
                }
              }
            }
            sweeps.push({
              controlId: ctrl.spec.id,
              varName: ctrl.spec.varName,
              diffs: diffs
            });
            nextFrames(1, sweepNextControl);
          });
        });
      });
    }

    sweepNextControl();
  }

  var triedHomeClick = false;
  var stableCount = 0;
  var lastPrimSig = -1;

  function pollBoot() {
    if (sent) return;
    var elapsed = Date.now() - START_TS;
    var svgs = document.querySelectorAll('svg');
    var primSum = 0;
    for (var i = 0; i < svgs.length; i++) {
      if (!isSplashSvg(svgs[i])) primSum += countSvgPrimitives(svgs[i]);
    }
    var ctrlCount = document.querySelectorAll('input[type="range"], input[type="checkbox"], [role="slider"]').length;

    if (!triedHomeClick && elapsed > 900 && ctrlCount === 0 && primSum >= 4) {
      triedHomeClick = true;
      if (tryEnterFirstScreenIfHome()) {
        postStatus('Entering first simulation screen...');
        setTimeout(pollBoot, 500);
        return;
      }
    }

    if (primSum >= 4 && primSum === lastPrimSig) {
      stableCount++;
    } else {
      stableCount = 0;
      lastPrimSig = primSum;
    }

    if ((primSum >= 4 && ctrlCount > 0 && stableCount >= 2) || elapsed >= BOOT_WAIT_MS) {
      try {
        runCapture();
      } catch (err) {
        postError(err && err.message ? err.message : 'Unexpected capture error');
      }
      return;
    }
    setTimeout(pollBoot, 180);
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') {
    setTimeout(pollBoot, 250);
  } else {
    document.addEventListener('DOMContentLoaded', function() { setTimeout(pollBoot, 250); });
  }
})();`;
}

/**
 * Safely injects the zero-network CSP meta tag and live-capture probe script into uploaded HTML.
 * Pure string transform (safe for unit testing in Node as well as browser execution).
 */
export function injectCaptureProbeIntoHtml(
  rawHtml: string,
  nonce: string,
  options?: { bootWaitMs?: number; maxControlsToSweep?: number }
): string {
  if (!NONCE_HEX_RE.test(nonce)) {
    throw new Error('Invalid capture session nonce.');
  }
  const stripped = stripCompetingMetaAndBase(String(rawHtml || ''));
  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${STRICT_SANDBOX_CSP}">`;
  const probeScript = `<script>${buildProbeScriptSource(
    nonce,
    options?.bootWaitMs ?? 3400,
    options?.maxControlsToSweep ?? 5
  )}</script>`;
  const injection = `${cspMeta}\n${probeScript}\n`;

  const headMatch = stripped.match(/<head\b[^>]*>/i);
  if (headMatch && headMatch.index !== undefined) {
    const insertAt = headMatch.index + headMatch[0].length;
    return stripped.slice(0, insertAt) + '\n' + injection + stripped.slice(insertAt);
  }
  return `<!DOCTYPE html><html><head>${injection}</head><body>${stripped}</body></html>`;
}

/**
 * Runs the uploaded HTML5 simulation briefly inside a hidden, network-blocked
 * `<iframe sandbox="allow-scripts">` to capture live rendered SVG apparatus,
 * semantic PDOM controls, and observed behavioral diffs.
 */
export async function runSandboxedHtml5Capture(
  rawHtml: string,
  _fileName: string,
  options?: Html5LiveCaptureOptions
): Promise<Html5LiveCapturePayload> {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    throw new Error('Isolated live capture requires a browser DOM environment.');
  }

  const timeoutMs = Math.max(3000, Math.min(18000, options?.timeoutMs ?? 10000));
  const bootWaitMs = Math.max(800, Math.min(7000, options?.bootWaitMs ?? 3400));
  const maxControlsToSweep = Math.max(1, Math.min(6, options?.maxControlsToSweep ?? 5));
  const nonce = generateCaptureNonce();

  options?.onProgress?.('Preparing strict zero-network capture sandbox...');
  const instrumentedHtml = injectCaptureProbeIntoHtml(rawHtml, nonce, {
    bootWaitMs,
    maxControlsToSweep,
  });

  return new Promise<Html5LiveCapturePayload>((resolve, reject) => {
    const iframe = document.createElement('iframe');
    // Strictly allow-scripts ONLY (opaque null origin, zero access to parent DOM/storage/cookies/network)
    iframe.setAttribute('sandbox', 'allow-scripts');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('tabindex', '-1');
    iframe.style.cssText =
      'position:fixed; left:-9999px; top:-9999px; width:1024px; height:640px; border:0; opacity:0; pointer-events:none; visibility:hidden;';

    let settled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      window.removeEventListener('message', onMessage);
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    };

    const onMessage = (ev: MessageEvent) => {
      if (settled) return;
      // Strict trust-boundary check: verify message came from THIS sandboxed iframe AND carries our 128-bit nonce
      if (ev.source !== iframe.contentWindow) return;
      const data = ev.data;
      if (!data || typeof data !== 'object' || data.nonce !== nonce) return;

      if (data.type === 'AST_HTML5_LIVE_CAPTURE_PROGRESS') {
        if (typeof data.message === 'string') {
          options?.onProgress?.(data.message);
        }
        return;
      }

      if (data.type === 'AST_HTML5_LIVE_CAPTURE_ERROR') {
        settled = true;
        cleanup();
        reject(new Error(typeof data.error === 'string' ? data.error : 'Isolated capture failed.'));
        return;
      }

      if (data.type === 'AST_HTML5_LIVE_CAPTURE_RESULT') {
        settled = true;
        cleanup();
        const p = data.payload;
        if (!p || typeof p !== 'object' || !Array.isArray(p.layers)) {
          reject(new Error('Sandbox returned an invalid capture payload.'));
          return;
        }
        resolve({
          title: typeof p.title === 'string' ? p.title : '',
          layers: p.layers.slice(0, 4),
          controls: Array.isArray(p.controls) ? p.controls.slice(0, 6) : [],
          sweeps: Array.isArray(p.sweeps) ? p.sweeps.slice(0, 6) : [],
          semanticNotes: Array.isArray(p.semanticNotes) ? p.semanticNotes.slice(0, 6) : [],
          canvasLayersDetected: Number(p.canvasLayersDetected) || 0,
          webglDetected: Boolean(p.webglDetected),
          totalSvgPrimitives: Number(p.totalSvgPrimitives) || 0,
          captureDurationMs: Number(p.captureDurationMs) || 0,
        });
      }
    };

    window.addEventListener('message', onMessage);

    timerId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error(
          `Isolated live capture timed out after ${(timeoutMs / 1000).toFixed(0)}s (the simulation may require unsupported external assets or heavy WebGL boot).`
        )
      );
    }, timeoutMs);

    iframe.srcdoc = instrumentedHtml;
    document.body.appendChild(iframe);
  });
}

// ---------------------------------------------------------------------------
// Allowlist SVG Sanitizer (preserves tracked element IDs as `<prefix>-<id>`)
// ---------------------------------------------------------------------------

const ALLOWED_SVG_TAGS = new Map<string, string>([
  ['g', 'g'],
  ['defs', 'defs'],
  ['title', 'title'],
  ['desc', 'desc'],
  ['path', 'path'],
  ['rect', 'rect'],
  ['circle', 'circle'],
  ['ellipse', 'ellipse'],
  ['polygon', 'polygon'],
  ['polyline', 'polyline'],
  ['line', 'line'],
  ['text', 'text'],
  ['tspan', 'tspan'],
  ['lineargradient', 'linearGradient'],
  ['radialgradient', 'radialGradient'],
  ['stop', 'stop'],
  ['clippath', 'clipPath'],
  ['mask', 'mask'],
  ['pattern', 'pattern'],
  ['use', 'use'],
  ['symbol', 'symbol'],
  ['filter', 'filter'],
  ['fegaussianblur', 'feGaussianBlur'],
  ['feoffset', 'feOffset'],
  ['femerge', 'feMerge'],
  ['femergenode', 'feMergeNode'],
  ['fecolormatrix', 'feColorMatrix'],
  ['fecomposite', 'feComposite'],
  ['feblend', 'feBlend'],
  ['fedropshadow', 'feDropShadow'],
  ['feflood', 'feFlood'],
  ['femorphology', 'feMorphology'],
]);

const SKIP_SUBTREE_TAGS = new Set([
  'script',
  'style',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'noscript',
  'template',
  'audio',
  'video',
  'canvas',
  'textarea',
  'xmp',
  'image',
]);

const SAFE_CSS_PROPS = new Set([
  'fill',
  'fill-opacity',
  'fill-rule',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'stroke-dasharray',
  'stroke-dashoffset',
  'opacity',
  'stop-color',
  'stop-opacity',
  'display',
  'visibility',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-anchor',
  'dominant-baseline',
  'clip-path',
  'clip-rule',
  'filter',
  'mask',
  'transform',
  'color',
  'vector-effect',
  'paint-order',
]);

const PRIMITIVE_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text']);

function isSafeSvgId(id: string): boolean {
  return /^[a-zA-Z_][a-zA-Z0-9_.:-]{0,120}$/.test(id);
}

function hasUnsafeScheme(val: string): boolean {
  const compact = val.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase();
  return (
    compact.includes('javascript:') ||
    compact.includes('vbscript:') ||
    compact.includes('data:') ||
    compact.includes('expression(') ||
    compact.includes('@import') ||
    compact.includes('http:') ||
    compact.includes('https:') ||
    compact.includes('//')
  );
}

function rewriteSafeUrlRefs(val: string, prefix: string, knownIds: Set<string>): string | null {
  const lower = val.toLowerCase();
  let pos = 0;
  let out = '';
  while (pos < val.length) {
    const idx = lower.indexOf('url(', pos);
    if (idx === -1) {
      out += val.slice(pos);
      break;
    }
    const close = val.indexOf(')', idx + 4);
    if (close === -1) return null;
    out += val.slice(pos, idx);
    let inner = val.slice(idx + 4, close).trim();
    if ((inner.startsWith('"') && inner.endsWith('"')) || (inner.startsWith("'") && inner.endsWith("'"))) {
      inner = inner.slice(1, -1).trim();
    }
    if (!inner.startsWith('#')) return null;
    const refId = inner.slice(1);
    if (!isSafeSvgId(refId)) return null;
    out += `url(#${knownIds.has(refId) ? `${prefix}-${refId}` : refId})`;
    pos = close + 1;
  }
  return out;
}

function sanitizeInlineStyle(raw: string, prefix: string, knownIds: Set<string>): string {
  const out: string[] = [];
  for (const part of raw.split(';')) {
    const colon = part.indexOf(':');
    if (colon <= 0) continue;
    const prop = part.slice(0, colon).trim().toLowerCase();
    if (!SAFE_CSS_PROPS.has(prop)) continue;
    const val = part.slice(colon + 1).trim();
    if (!val || val.length > 220 || /[<>{};\\]|\/\*/.test(val) || hasUnsafeScheme(val)) continue;
    let finalVal = val;
    if (val.toLowerCase().includes('url(')) {
      const rw = rewriteSafeUrlRefs(val, prefix, knownIds);
      if (!rw) continue;
      finalVal = rw;
    }
    out.push(`${prop}:${finalVal}`);
  }
  return out.join(';');
}

interface SvgAttr {
  name: string;
  value: string;
}

type SvgTok =
  | { type: 'open'; name: string; attrs: SvgAttr[]; selfClosing: boolean }
  | { type: 'close'; name: string }
  | { type: 'text'; text: string };

function parseAttrs(raw: string): SvgAttr[] {
  const attrs: SvgAttr[] = [];
  let i = 0;
  while (i < raw.length && attrs.length < 64) {
    while (i < raw.length && (raw.charCodeAt(i) <= 32 || raw[i] === '/')) i++;
    if (i >= raw.length) break;
    const ns = i;
    while (i < raw.length && raw[i] !== '=' && raw[i] !== '/' && raw[i] !== '>' && raw.charCodeAt(i) > 32) i++;
    const name = raw.slice(ns, i);
    if (!name) {
      i++;
      continue;
    }
    while (i < raw.length && raw.charCodeAt(i) <= 32) i++;
    let value = '';
    if (i < raw.length && raw[i] === '=') {
      i++;
      while (i < raw.length && raw.charCodeAt(i) <= 32) i++;
      if (i < raw.length && (raw[i] === '"' || raw[i] === "'")) {
        const q = raw[i++];
        const vs = i;
        while (i < raw.length && raw[i] !== q) i++;
        value = raw.slice(vs, i);
        if (i < raw.length && raw[i] === q) i++;
      } else {
        const vs = i;
        while (i < raw.length && raw.charCodeAt(i) > 32 && raw[i] !== '/' && raw[i] !== '>') i++;
        value = raw.slice(vs, i);
      }
    }
    attrs.push({ name, value });
  }
  return attrs;
}

function tokenizeInnerSvg(inner: string): SvgTok[] {
  const tokens: SvgTok[] = [];
  let i = 0;
  while (i < inner.length && tokens.length < 20000) {
    const lt = inner.indexOf('<', i);
    if (lt === -1) {
      if (i < inner.length) tokens.push({ type: 'text', text: inner.slice(i) });
      break;
    }
    if (lt > i) tokens.push({ type: 'text', text: inner.slice(i, lt) });
    if (inner.startsWith('<!--', lt)) {
      const end = inner.indexOf('-->', lt + 4);
      if (end === -1) break;
      i = end + 3;
      continue;
    }
    if (inner.startsWith('<![CDATA[', lt)) {
      const end = inner.indexOf(']]>', lt + 9);
      if (end === -1) break;
      i = end + 3;
      continue;
    }
    if (inner.startsWith('<?', lt) || inner.startsWith('<!', lt)) {
      const end = inner.indexOf('>', lt + 2);
      if (end === -1) break;
      i = end + 1;
      continue;
    }
    if (inner.startsWith('</', lt)) {
      const end = inner.indexOf('>', lt + 2);
      if (end === -1) break;
      const closeName = inner.slice(lt + 2, end).trim().split(/\s/)[0].toLowerCase();
      if (closeName) tokens.push({ type: 'close', name: closeName });
      i = end + 1;
      continue;
    }
    let p = lt + 1;
    let inQ = '';
    while (p < inner.length) {
      const ch = inner[p];
      if (inQ) {
        if (ch === inQ) inQ = '';
      } else if (ch === '"' || ch === "'") {
        inQ = ch;
      } else if (ch === '<' || ch === '>') {
        break;
      }
      p++;
    }
    if (p >= inner.length) break;
    if (inner[p] === '<') {
      i = p;
      continue;
    }
    const rawBody = inner.slice(lt + 1, p).trim();
    i = p + 1;
    if (!rawBody) continue;
    const selfClosing = rawBody.endsWith('/');
    const body = selfClosing ? rawBody.slice(0, -1).trim() : rawBody;
    let ne = 0;
    while (ne < body.length && body.charCodeAt(ne) > 32) ne++;
    const tagName = body.slice(0, ne).toLowerCase();
    if (!/^[a-z][a-z0-9:-]*$/.test(tagName)) continue;
    tokens.push({
      type: 'open',
      name: tagName,
      attrs: ne < body.length ? parseAttrs(body.slice(ne)) : [],
      selfClosing,
    });
  }
  return tokens;
}

/**
 * Strictly sanitizes a live-captured `<svg>` layer using an allowlist XML/SVG tokenizer,
 * namespacing all safe IDs to `${prefix}-${id}` while keeping tracked binding targets intact.
 */
export function sanitizeCapturedSvgLayer(
  rawSvg: string,
  prefix: string
): {
  innerSvg: string;
  viewBox: string;
  width: number;
  height: number;
  primitiveCount: number;
  sanitizedIds: Set<string>;
} | null {
  const trimmed = String(rawSvg || '').trim();
  const lower = trimmed.toLowerCase();
  const openStart = lower.indexOf('<svg');
  if (openStart === -1) return null;
  let openEnd = openStart + 4;
  let inQ = '';
  while (openEnd < trimmed.length) {
    const ch = trimmed[openEnd];
    if (inQ) {
      if (ch === inQ) inQ = '';
    } else if (ch === '"' || ch === "'") {
      inQ = ch;
    } else if (ch === '>') {
      break;
    }
    openEnd++;
  }
  const closeIdx = lower.lastIndexOf('</svg>');
  if (openEnd >= trimmed.length || closeIdx <= openEnd) return null;

  const rootAttrs = parseAttrs(trimmed.slice(openStart + 4, openEnd));
  const inner = trimmed.slice(openEnd + 1, closeIdx);
  let viewBox = '0 0 800 480';
  let width = 800;
  let height = 480;
  for (const a of rootAttrs) {
    const ln = a.name.toLowerCase();
    if (ln === 'viewbox') {
      const pts = a.value.trim().split(/[\s,]+/).map(Number);
      if (pts.length === 4 && pts.every(Number.isFinite) && pts[2] > 0 && pts[3] > 0) {
        viewBox = pts.join(' ');
        width = pts[2];
        height = pts[3];
      }
    }
  }

  const tokens = tokenizeInnerSvg(inner);

  // Pass 1: collect valid IDs
  const knownIds = new Set<string>();
  const skip1: string[] = [];
  for (const tok of tokens) {
    if (tok.type === 'open') {
      if (skip1.length > 0 || SKIP_SUBTREE_TAGS.has(tok.name)) {
        if (!tok.selfClosing && (skip1.length === 0 || SKIP_SUBTREE_TAGS.has(tok.name))) {
          skip1.push(tok.name);
        }
        continue;
      }
      if (!ALLOWED_SVG_TAGS.has(tok.name)) continue;
      for (const a of tok.attrs) {
        if (a.name.toLowerCase() === 'id' && isSafeSvgId(a.value.trim())) {
          knownIds.add(a.value.trim());
        }
      }
    } else if (tok.type === 'close' && skip1.length > 0 && skip1[skip1.length - 1] === tok.name) {
      skip1.pop();
    }
  }

  // Pass 2: allowlist serialize
  const out: string[] = [];
  const openStack: string[] = [];
  const skipStack: string[] = [];
  const sanitizedIds = new Set<string>();
  let primitiveCount = 0;

  for (const tok of tokens) {
    if (tok.type === 'open') {
      if (skipStack.length > 0 || SKIP_SUBTREE_TAGS.has(tok.name)) {
        if (!tok.selfClosing && (skipStack.length === 0 || SKIP_SUBTREE_TAGS.has(tok.name))) {
          skipStack.push(tok.name);
        }
        continue;
      }
      const canonical = ALLOWED_SVG_TAGS.get(tok.name);
      if (!canonical) continue;
      if (PRIMITIVE_TAGS.has(tok.name)) primitiveCount++;

      const safeAttrs: SvgAttr[] = [];
      for (const a of tok.attrs) {
        if (!/^[a-zA-Z_][a-zA-Z0-9_:-]{0,64}$/.test(a.name)) continue;
        const ln = a.name.toLowerCase();
        if (ln.startsWith('on') || ln.startsWith('xmlns') || ln === 'srcdoc' || ln === 'formaction') continue;
        const decoded = decodeHtmlEntitiesOnce(a.value).trim();

        if (ln === 'id') {
          if (!isSafeSvgId(decoded)) continue;
          const mapped = `${prefix}-${decoded}`;
          sanitizedIds.add(mapped);
          safeAttrs.push({ name: 'id', value: mapped });
          continue;
        }
        if (ln === 'href' || ln === 'xlink:href') {
          if (!decoded.startsWith('#')) continue;
          const refId = decoded.slice(1);
          if (!isSafeSvgId(refId)) continue;
          safeAttrs.push({ name: 'href', value: `#${knownIds.has(refId) ? `${prefix}-${refId}` : refId}` });
          continue;
        }
        if (ln === 'style') {
          const cleanCss = sanitizeInlineStyle(decoded, prefix, knownIds);
          if (cleanCss) safeAttrs.push({ name: 'style', value: cleanCss });
          continue;
        }
        if (hasUnsafeScheme(decoded)) continue;
        let finalVal = decoded;
        if (decoded.toLowerCase().includes('url(')) {
          const rw = rewriteSafeUrlRefs(decoded, prefix, knownIds);
          if (!rw) continue;
          finalVal = rw;
        }
        safeAttrs.push({ name: a.name, value: finalVal });
      }

      const attrStr = safeAttrs.map((a) => ` ${a.name}="${escapeSvgText(a.value)}"`).join('');
      out.push(tok.selfClosing ? `<${canonical}${attrStr}/>` : `<${canonical}${attrStr}>`);
      if (!tok.selfClosing) openStack.push(canonical);
    } else if (tok.type === 'close') {
      if (skipStack.length > 0) {
        if (skipStack[skipStack.length - 1] === tok.name) skipStack.pop();
        continue;
      }
      const canonicalClose = ALLOWED_SVG_TAGS.get(tok.name);
      if (!canonicalClose) continue;
      const idx = openStack.lastIndexOf(canonicalClose);
      if (idx !== -1) {
        while (openStack.length > idx) {
          out.push(`</${openStack.pop()!}>`);
        }
      }
    } else if (tok.type === 'text') {
      if (skipStack.length > 0) continue;
      if (tok.text.trim()) {
        out.push(escapeSvgText(decodeHtmlEntitiesOnce(tok.text)));
      }
    }
  }

  while (openStack.length > 0) {
    out.push(`</${openStack.pop()!}>`);
  }

  if (primitiveCount < 2) return null;
  return {
    innerSvg: out.join(''),
    viewBox,
    width,
    height,
    primitiveCount,
    sanitizedIds,
  };
}

// ---------------------------------------------------------------------------
// Behavioral Diff Fitter -> Declarative AST Bindings
// ---------------------------------------------------------------------------

function parseMatrix6(str: string): number[] | null {
  const m = str.trim().match(/^matrix\(\s*([^)]+)\s*\)$/i);
  if (!m) return null;
  const nums = m[1].split(/[\s,]+/).map(Number);
  return nums.length === 6 && nums.every(Number.isFinite) ? nums : null;
}

function parseTranslate2(str: string): [number, number] | null {
  const m = str.trim().match(/^translate\(\s*(-?[\d.eE+-]+)(?:[\s,]+(-?[\d.eE+-]+))?\s*\)$/i);
  if (!m) return null;
  const x = Number(m[1]);
  const y = m[2] !== undefined ? Number(m[2]) : 0;
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
}

function parseRotate(str: string): number[] | null {
  const m = str.trim().match(/^rotate\(\s*([^)]+)\s*\)$/i);
  if (!m) return null;
  const nums = m[1].split(/[\s,]+/).map(Number);
  return (nums.length === 1 || nums.length === 3) && nums.every(Number.isFinite) ? nums : null;
}

function fmtNum(n: number): string {
  const rounded = Math.abs(n) < 1e-6 ? 0 : Number(n.toFixed(3));
  return String(rounded);
}

function buildLinearExpr(v0: number, v1: number, uExpr: string, digits = 2): string {
  const delta = v1 - v0;
  if (Math.abs(delta) < 1e-6) return fmtNum(v0);
  return `(${fmtNum(v0)} + (${fmtNum(delta)}) * ${uExpr}).toFixed(${digits})`;
}

const SAFE_FITTABLE_ATTRS = new Set([
  'transform',
  'fill',
  'stroke',
  'opacity',
  'display',
  'visibility',
  'x',
  'y',
  'cx',
  'cy',
  'r',
  'width',
  'height',
  'x1',
  'y1',
  'x2',
  'y2',
  'stroke-dashoffset',
  'textContent',
]);

const SAFE_VAR_NAME_RE = /^[a-zA-Z_][a-zA-Z0-9_]{0,36}$/;

function sanitizeVarName(raw: string, fallbackIdx: number): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_]+/g, '')
    .replace(/^[0-9]+/, '');
  if (SAFE_VAR_NAME_RE.test(cleaned) && !['__proto__', 'constructor', 'prototype', 'eval', 'window', 'document'].includes(cleaned)) {
    return cleaned;
  }
  return `param_${fallbackIdx}`;
}

function escapeSingleQuotedExprString(raw: string): string {
  return String(raw ?? '')
    .slice(0, 120)
    .replace(/[\\'"\r\n\u2028\u2029]/g, (ch) => {
      switch (ch) {
        case '\\':
          return '';
        case "'":
          return '\u2019';
        case '"':
          return '\u201D';
        default:
          return ' ';
      }
    });
}

/**
 * Fits an observed control sweep diff into a pure AST binding expression.
 */
function fitDiffToAstBinding(
  diff: Html5ElementDiffSample,
  ctrl: Html5CapturedControl,
  targetSelector: string
): { target: string; attr: string; expr: string; score: number } | null {
  if (!SAFE_FITTABLE_ATTRS.has(diff.attr)) return null;
  if (!SAFE_VAR_NAME_RE.test(ctrl.varName)) return null;
  if (!Number.isFinite(ctrl.min) || !Number.isFinite(ctrl.max)) return null;

  const span = Math.max(1e-6, ctrl.max - ctrl.min);
  const uExpr = `Math.max(0, Math.min(1, (vars.${ctrl.varName} - ${fmtNum(ctrl.min)}) / ${fmtNum(span)}))`;
  const v0 = String(diff.valMin ?? '').slice(0, 120);
  const v1 = String(diff.valMid ?? '').slice(0, 120);
  const v2 = String(diff.valMax ?? '').slice(0, 120);

  if (ctrl.kind === 'toggle') {
    if (hasUnsafeScheme(v0) || hasUnsafeScheme(v1) || hasUnsafeScheme(v2)) return null;
    const safeOff = escapeSingleQuotedExprString(v0);
    const safeOn = escapeSingleQuotedExprString(v2 || v1);
    if (safeOff === safeOn) return null;
    const expr = `vars.${ctrl.varName} >= 0.5 ? '${safeOn}' : '${safeOff}'`;
    return { target: targetSelector, attr: diff.attr, expr, score: 8 };
  }

  // 1. Transform diffs (Scenery matrix(a,b,c,d,e,f), translate(x,y), or rotate(a,...))
  if (diff.attr === 'transform') {
    const m0 = parseMatrix6(v0);
    const m2 = parseMatrix6(v2);
    if (m0 && m2) {
      let maxDelta = 0;
      const parts = m0.map((a0, i) => {
        const d = m2[i] - a0;
        maxDelta = Math.max(maxDelta, Math.abs(d));
        if (Math.abs(d) < 1e-5) return `'${fmtNum(a0)}'`;
        return `(${fmtNum(a0)} + (${fmtNum(d)}) * ${uExpr}).toFixed(3)`;
      });
      if (maxDelta < 1e-4) return null;
      const expr = `'matrix(' + ${parts.join(" + ',' + ")} + ')'`;
      return { target: targetSelector, attr: 'transform', expr, score: 10 + Math.min(10, maxDelta * 0.05) };
    }

    const t0 = parseTranslate2(v0);
    const t2 = parseTranslate2(v2);
    if (t0 && t2) {
      const dx = t2[0] - t0[0];
      const dy = t2[1] - t0[1];
      if (Math.hypot(dx, dy) < 0.05) return null;
      const xPart = Math.abs(dx) < 0.01 ? `'${fmtNum(t0[0])}'` : buildLinearExpr(t0[0], t2[0], uExpr, 2);
      const yPart = Math.abs(dy) < 0.01 ? `'${fmtNum(t0[1])}'` : buildLinearExpr(t0[1], t2[1], uExpr, 2);
      return {
        target: targetSelector,
        attr: 'transform',
        expr: `'translate(' + ${xPart} + ', ' + ${yPart} + ')'`,
        score: 10 + Math.min(10, Math.hypot(dx, dy) * 0.05),
      };
    }

    const r0 = parseRotate(v0);
    const r2 = parseRotate(v2);
    if (r0 && r2 && r0.length === r2.length) {
      const da = r2[0] - r0[0];
      if (Math.abs(da) < 0.05) return null;
      const tail = r0.length === 3 ? ` + ' ${fmtNum(r0[1])} ${fmtNum(r0[2])}'` : '';
      return {
        target: targetSelector,
        attr: 'transform',
        expr: `'rotate(' + ${buildLinearExpr(r0[0], r2[0], uExpr, 2)}${tail} + ')'`,
        score: 10,
      };
    }
    return null;
  }

  // 2. Text readout diffs (numeric interpolation when prefix/suffix match, else 3-band piecewise)
  if (diff.attr === 'textContent') {
    const clean0 = normalizePhetText(v0);
    const clean1 = normalizePhetText(v1);
    const clean2 = normalizePhetText(v2);
    if (clean0 === clean2 && clean0 === clean1) return null;
    const numRx = /^(.*?)(-?\d+(?:\.\d+)?)(.*)$/;
    const m0 = clean0.match(numRx);
    const m2 = clean2.match(numRx);
    if (m0 && m2 && m0[1] === m2[1] && m0[3] === m2[3]) {
      const n0 = Number(m0[2]);
      const n2 = Number(m2[2]);
      if (Number.isFinite(n0) && Number.isFinite(n2) && Math.abs(n2 - n0) > 1e-6) {
        const decimals = Math.min(3, Math.max((m0[2].split('.')[1] || '').length, (m2[2].split('.')[1] || '').length));
        const pre = escapeSingleQuotedExprString(m0[1]);
        const suf = escapeSingleQuotedExprString(m0[3]);
        return {
          target: targetSelector,
          attr: 'textContent',
          expr: `'${pre}' + ${buildLinearExpr(n0, n2, uExpr, decimals)} + '${suf}'`,
          score: 9,
        };
      }
    }
    const s0 = escapeSingleQuotedExprString(clean0);
    const s1 = escapeSingleQuotedExprString(clean1 || clean0);
    const s2 = escapeSingleQuotedExprString(clean2 || clean1);
    return {
      target: targetSelector,
      attr: 'textContent',
      expr: `${uExpr} < 0.34 ? '${s0}' : (${uExpr} < 0.67 ? '${s1}' : '${s2}')`,
      score: 7,
    };
  }

  // 3. Pure numeric attributes (opacity, x, y, cx, cy, r, width, height, x1, y1, x2, y2, stroke-dashoffset)
  const n0 = Number(v0);
  const n2 = Number(v2);
  if (
    v0 !== '' &&
    v2 !== '' &&
    Number.isFinite(n0) &&
    Number.isFinite(n2) &&
    Math.abs(n2 - n0) > 1e-5
  ) {
    const digits = diff.attr === 'opacity' ? 3 : 2;
    return {
      target: targetSelector,
      attr: diff.attr,
      expr: buildLinearExpr(n0, n2, uExpr, digits),
      score: 8,
    };
  }

  // 4. Discrete attributes (display, visibility, fill, stroke)
  if (diff.attr === 'display' || diff.attr === 'visibility' || diff.attr === 'fill' || diff.attr === 'stroke') {
    if (hasUnsafeScheme(v0) || hasUnsafeScheme(v1) || hasUnsafeScheme(v2)) return null;
    const s0 = escapeSingleQuotedExprString(v0 || (diff.attr === 'display' ? 'inline' : 'visible'));
    const s1 = escapeSingleQuotedExprString(v1 || v0 || 'inline');
    const s2 = escapeSingleQuotedExprString(v2 || v1 || 'inline');
    if (s0 === s2 && s0 === s1) return null;
    const expr =
      s0 === s1
        ? `${uExpr} >= 0.67 ? '${s2}' : '${s0}'`
        : s1 === s2
          ? `${uExpr} < 0.34 ? '${s0}' : '${s2}'`
          : `${uExpr} < 0.34 ? '${s0}' : (${uExpr} < 0.67 ? '${s1}' : '${s2}')`;
    return { target: targetSelector, attr: diff.attr, expr, score: 6 };
  }

  return null;
}

/**
 * Composes a verified pure W3C SVG + declarative AST cartridge from a live sandbox capture,
 * attaching an honest fidelity report and automatic CC-BY / license attribution metadata.
 */
export function buildDistilledCartridgeFromLiveCapture(
  capture: Html5LiveCapturePayload,
  rawHtml: string,
  fileName: string
): Html5LiveDistillResult {
  const originalSizeBytes = new Blob([rawHtml]).size;
  const meta = extractPhetMetadata(rawHtml, fileName);
  const phetOrigin = isPhetBundle(rawHtml) || meta.brand?.toLowerCase() === 'phet';

  const rawTitle =
    normalizePhetText(capture.title || meta.title || '')
      .replace(/\s*[-–—|]\s*PhET\b.*$/i, '')
      .replace(/\bPhET\s+Interactive\s+Simulations?\b/gi, '')
      .trim() ||
    meta.simName
      .split(/[-_]+/)
      .filter(Boolean)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ') ||
    'Captured HTML5 Simulation';

  const cleanId =
    meta.simName
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'html5-live-capture';

  // Sanitize every captured SVG layer via allowlist tokenizer
  const sanitizedLayers: Array<{
    layerIndex: number;
    prefix: string;
    innerSvg: string;
    viewBox: string;
    width: number;
    height: number;
    primitiveCount: number;
    sanitizedIds: Set<string>;
  }> = [];

  for (const layer of capture.layers) {
    const prefix = `lc-l${layer.layerIndex}`;
    const clean = sanitizeCapturedSvgLayer(layer.rawSvg, prefix);
    if (clean) {
      sanitizedLayers.push({ layerIndex: layer.layerIndex, prefix, ...clean });
    }
  }

  const allSanitizedIds = new Set<string>();
  let capturedElementCount = 0;
  for (const sl of sanitizedLayers) {
    capturedElementCount += sl.primitiveCount;
    for (const id of sl.sanitizedIds) allSanitizedIds.add(id);
  }

  // Sanitize & normalize discovered controls (never trust raw iframe varName or numeric bounds)
  const usedVarNames = new Set<string>();
  const controls: Html5CapturedControl[] = (capture.controls || []).slice(0, 6).map((raw, idx) => {
    const baseVar = sanitizeVarName(raw?.varName, idx);
    let varName = baseVar;
    let suffix = 2;
    while (usedVarNames.has(varName)) {
      varName = `${baseVar}_${suffix++}`;
    }
    usedVarNames.add(varName);
    const kind: 'range' | 'toggle' = raw?.kind === 'toggle' ? 'toggle' : 'range';
    const min = kind === 'toggle' ? 0 : Number.isFinite(Number(raw?.min)) ? Number(raw.min) : 0;
    const rawMax = kind === 'toggle' ? 1 : Number.isFinite(Number(raw?.max)) ? Number(raw.max) : 100;
    const max = rawMax > min ? rawMax : min + 1;
    const rawDef = Number(raw?.defaultValue);
    const defaultValue = Number.isFinite(rawDef) && rawDef >= min && rawDef <= max ? rawDef : kind === 'toggle' ? 0 : (min + max) / 2;
    const rawStep = Number(raw?.step);
    const step = kind === 'toggle' ? 1 : Number.isFinite(rawStep) && rawStep > 0 ? rawStep : Number(((max - min) / 25).toPrecision(2)) || 1;
    return {
      id: String(raw?.id || `ctrl-${idx}`).slice(0, 32),
      varName,
      label: normalizePhetText(String(raw?.label || varName)).slice(0, 64) || varName,
      kind,
      min,
      max,
      step,
      defaultValue,
      unit: raw?.unit ? normalizePhetText(String(raw.unit)).slice(0, 12) : undefined,
      description: raw?.description ? normalizePhetText(String(raw.description)).slice(0, 140) : undefined,
    };
  });

  // Fit observed behavioral diffs to declarative AST bindings (deduplicated per target+attr)
  const ctrlById = new Map(controls.map((c) => [c.id, c]));
  const bestBindingMap = new Map<string, { target: string; attr: string; expr: string; score: number }>();

  for (const sweep of capture.sweeps || []) {
    const ctrl = ctrlById.get(sweep.controlId);
    if (!ctrl) continue;
    for (const diff of (sweep.diffs || []).slice(0, 32)) {
      if (!isSafeSvgId(String(diff.capId || ''))) continue;
      const expectedId = `lc-l${Number(diff.layerIndex) || 0}-${diff.capId}`;
      if (!allSanitizedIds.has(expectedId)) continue;
      const fitted = fitDiffToAstBinding(diff, ctrl, `#${expectedId}`);
      if (!fitted) continue;
      const key = `${fitted.target}::${fitted.attr}`;
      const existing = bestBindingMap.get(key);
      if (!existing || fitted.score > existing.score) {
        bestBindingMap.set(key, fitted);
      }
    }
  }

  const fittedBindings = Array.from(bestBindingMap.values()).slice(0, 48);

  // Compute honest fidelity tier & warnings
  const warnings: string[] = [];
  if (capture.canvasLayersDetected > 0) {
    warnings.push(
      `${capture.canvasLayersDetected} <canvas>${capture.webglDetected ? ' / WebGL' : ''} layer${capture.canvasLayersDetected > 1 ? 's' : ''} detected — raster-drawn visuals (such as particle clouds or fluid grids) cannot be vectorized directly and may be simplified or omitted.`
    );
  }
  if (sanitizedLayers.length === 0) {
    warnings.push(
      'No vector SVG apparatus layers were found in the live DOM (the simulation likely renders exclusively on <canvas> or WebGL).'
    );
  }
  if (controls.length === 0) {
    warnings.push(
      'No accessible sliders or toggles were discovered in the live DOM (interaction may rely on direct canvas dragging).'
    );
  } else if (fittedBindings.length === 0) {
    warnings.push(
      `Found ${controls.length} control(s), but sweeping them did not mutate static SVG attributes (state changes may be drawn on <canvas> or require clicking a Play/Start action).`
    );
  }

  const tier: Html5FidelityReport['tier'] =
    sanitizedLayers.length > 0 &&
    capturedElementCount >= 6 &&
    fittedBindings.length >= 1 &&
    capture.canvasLayersDetected === 0
      ? 'high'
      : sanitizedLayers.length > 0 && (capturedElementCount >= 3 || fittedBindings.length >= 1)
        ? 'partial'
        : 'approximate';

  const licenseAttribution = phetOrigin
    ? 'Adapted locally from PhET Interactive Simulations, University of Colorado Boulder (CC-BY 4.0). Preserve attribution and check license terms before redistributing.'
    : 'Captured locally from user-supplied HTML5 simulation. Verify upstream license terms before redistributing.';

  const fidelity: Html5FidelityReport = {
    tier,
    capturedLayerCount: sanitizedLayers.length,
    capturedElementCount,
    capturedControlCount: controls.length,
    fittedBindingCount: fittedBindings.length,
    canvasLayersDetected: capture.canvasLayersDetected,
    webglDetected: capture.webglDetected,
    warnings,
    licenseAttribution,
    attributionRequired: phetOrigin,
  };

  // Compose clean 800x480 pure-SVG stage embedding the real captured layers
  const stageLayersSvg =
    sanitizedLayers.length > 0
      ? sanitizedLayers
          .map(
            (sl) =>
              `<svg id="lc-stage-layer-${sl.layerIndex}" x="24" y="52" width="752" height="384" viewBox="${escapeSvgText(sl.viewBox)}" preserveAspectRatio="xMidYMid meet">${sl.innerSvg}</svg>`
          )
          .join('\n    ')
      : `<g id="lc-empty-notice">
      <rect x="96" y="136" width="608" height="208" rx="14" fill="#0f172a" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="400" y="212" fill="#fde68a" font-size="18" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">Canvas / WebGL-Only HTML5 Simulation</text>
      <text x="400" y="246" fill="#cbd5e1" font-size="13" text-anchor="middle" font-family="system-ui, sans-serif">No rendered SVG layers were found in the live DOM during sandbox capture.</text>
      <text x="400" y="274" fill="#94a3b8" font-size="12" text-anchor="middle" font-family="system-ui, sans-serif">Controls discovered: ${controls.length} • Canvas layers: ${capture.canvasLayersDetected}</text>
    </g>`;

  const footerSummary =
    controls.length > 0
      ? controls
          .slice(0, 3)
          .map((c) => `${c.label}`)
          .join(' • ')
      : 'Captured Vector Apparatus';

  const safeTitleSvg = escapeSvgText(rawTitle);
  const safeAttributionSvg = escapeSvgText(
    phetOrigin
      ? 'CC-BY 4.0 Attribution: Adapted locally from PhET Interactive Simulations (CU Boulder)'
      : 'User-imported local HTML5 capture • Pure W3C SVG'
  );
  const fidelityBadgeColor =
    tier === 'high' ? '#16a34a' : tier === 'partial' ? '#d97706' : '#dc2626';
  const fidelityBadgeText =
    tier === 'high'
      ? `LIVE CAPTURE • ${fittedBindings.length} BINDINGS`
      : tier === 'partial'
        ? `PARTIAL CAPTURE • ${sanitizedLayers.length} SVG LAYER${sanitizedLayers.length === 1 ? '' : 'S'}`
        : 'CANVAS / APPROXIMATE';

  const svgMarkup = `<svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="480" fill="#0b1120"/>
  <g id="lc-header-chrome">
    <rect x="0" y="0" width="800" height="44" fill="#0f172a"/>
    <line x1="0" y1="44" x2="800" y2="44" stroke="#1e293b" stroke-width="1"/>
    <text x="24" y="28" fill="#f8fafc" font-size="16" font-weight="800" font-family="system-ui, sans-serif">${safeTitleSvg}</text>
    <rect x="576" y="10" width="204" height="24" rx="12" fill="${fidelityBadgeColor}"/>
    <text x="678" y="26" fill="#ffffff" font-size="10" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${escapeSvgText(fidelityBadgeText)}</text>
  </g>
  <rect x="20" y="50" width="760" height="390" rx="10" fill="#f8fafc" fill-opacity="0.96" stroke="#334155" stroke-width="1.5"/>
  <g id="lc-captured-apparatus">
    ${stageLayersSvg}
  </g>
  <g id="lc-footer-chrome">
    <rect x="0" y="446" width="800" height="34" fill="#0f172a"/>
    <text id="lc-status-readout" x="24" y="467" fill="#38bdf8" font-size="11" font-weight="700" font-family="monospace">${escapeSvgText(footerSummary.slice(0, 56))}</text>
    <text x="776" y="467" fill="#94a3b8" font-size="10" text-anchor="end" font-family="system-ui, sans-serif">${safeAttributionSvg}</text>
  </g>
</svg>`.trim();

  // Build AST :vars, :inputs, :actors, :bindings
  const astId = escapeAstString(cleanId);
  const astTitle = escapeAstString(rawTitle);

  const varsLines =
    controls.length > 0
      ? controls.map(
          (c) =>
            `    (:var :name "${escapeAstString(c.varName)}" :val ${fmtNum(c.defaultValue)} :min ${fmtNum(c.min)} :max ${fmtNum(c.max)} :step ${fmtNum(c.step)} :label "${escapeAstString(c.label)}")`
        )
      : ['    (:var :name "inspectPhase" :val 0 :min 0 :max 100 :step 1 :label "Inspect Phase")'];

  const inputsLines =
    controls.length > 0
      ? controls.map((c) =>
          c.kind === 'toggle'
            ? `    (:slider :var "${escapeAstString(c.varName)}" :label "${escapeAstString(c.label)} (0=Off, 1=On)" :min 0 :max 1 :step 1)`
            : `    (:slider :var "${escapeAstString(c.varName)}" :label "${escapeAstString(c.label)}" :min ${fmtNum(c.min)} :max ${fmtNum(c.max)} :step ${fmtNum(c.step)})`
        )
      : ['    (:slider :var "inspectPhase" :label "Inspect Phase" :min 0 :max 100 :step 1)'];

  const uniqueActorTargets = Array.from(new Set(fittedBindings.map((b) => b.target)));
  const actorLines = [
    '    (:actor :target "#lc-status-readout" :kinematic true)',
    ...uniqueActorTargets.map((t) => `    (:actor :target "${escapeAstString(t)}" :kinematic true)`),
  ];

  // Live readout summary binding on #lc-status-readout
  const readoutExpr =
    controls.length > 0
      ? controls
          .slice(0, 3)
          .map((c) => {
            const lbl = escapeSingleQuotedExprString(c.label.slice(0, 18));
            const unit = c.unit ? ` ${escapeSingleQuotedExprString(c.unit)}` : '';
            return `'${lbl}: ' + Number(vars.${c.varName}).toFixed(${c.step < 1 ? 2 : 0}) + '${unit}'`;
          })
          .join(" + '  |  ' + ")
      : `'Captured Vector Apparatus (' + Math.round(vars.inspectPhase) + '%)'`;

  const bindingLines = [
    `    (:target "#lc-status-readout" :attr "textContent" :expr "${escapeAstString(readoutExpr)}")`,
    ...fittedBindings.map(
      (b) =>
        `    (:target "${escapeAstString(b.target)}" :attr "${escapeAstString(b.attr)}" :expr "${escapeAstString(b.expr)}")`
    ),
  ];

  const firstNote = capture.semanticNotes[0]
    ? normalizePhetText(capture.semanticNotes[0])
    : `Captured live vector apparatus for ${rawTitle} (${capturedElementCount} SVG primitives, ${controls.length} controls, ${fittedBindings.length} live bindings).`;
  const secondNote = capture.semanticNotes[1]
    ? normalizePhetText(capture.semanticNotes[1])
    : licenseAttribution;

  const astSource = `; License / Attribution: ${escapeAstString(licenseAttribution)}
(:scene :id "${astId}" :title "${astTitle}" :stage "HTML5 LIVE CAPTURE" :duration 12.0
  (:static (
    (:element :target "#lc-header-chrome" :cache true)
    (:element :target "#lc-footer-chrome" :cache true)
  ))

  (:actors (
${actorLines.join('\n')}
  ))

  (:vars (
${varsLines.join('\n')}
  ))

  (:inputs (
${inputsLines.join('\n')}
  ))

  (:subtitles (
    (:start 0.00 :end 6.00 :en "${escapeAstString(firstNote)}" :es "Aparato vectorial capturado localmente para ${astTitle}.")
    (:start 6.00 :end 12.00 :en "${escapeAstString(secondNote)}" :es "Ajusta los controles para observar las transformaciones SVG en tiempo real.")
  ))

  (:keyframes (
    (:t 0.00 :title "Captured Apparatus" :rule "${capturedElementCount} sanitized SVG primitives (${sanitizedLayers.length} layers)")
    (:t 0.50 :title "Live Control Bindings" :rule "${fittedBindings.length} fitted DOM bindings across ${controls.length} controls")
    (:t 1.00 :title "Attribution & Fidelity" :rule "${escapeAstString(fidelityBadgeText)}")
  ))

  (:interactive false)

  (:bindings (
${bindingLines.join('\n')}
  ))
)`.trim();

  const distilledSizeBytes = new Blob([svgMarkup + astSource]).size;
  const reduction = (((originalSizeBytes - distilledSizeBytes) / Math.max(1, originalSizeBytes)) * 100).toFixed(1);

  const detectedInvariants = [
    `Live DOM Capture (${capturedElementCount} SVG primitives)`,
    `${controls.length} Semantic Controls → ${fittedBindings.length} Fitted Bindings`,
    ...(capture.canvasLayersDetected > 0
      ? [`${capture.canvasLayersDetected} Canvas Layer(s) Flagged`]
      : ['100% Pure Vector SVG']),
  ];

  return {
    success: true,
    metadata: {
      simName: cleanId,
      title: rawTitle,
      version: meta.version,
      originalSizeBytes,
      distilledSizeBytes,
      compressionRatio: `${reduction}% reduction`,
      detectedInvariants,
      localesFound: meta.locales,
      locale: meta.locale,
      brand: meta.brand,
      sampleStrings: meta.sampleStrings?.length ? meta.sampleStrings : undefined,
      screenNames: meta.screenNames?.length ? meta.screenNames : undefined,
      synthesisMode: 'live-captured',
      extractedPropertyCount: controls.length,
      extractedSvgCount: sanitizedLayers.length,
      capturedBindingCount: fittedBindings.length,
      capturedElementCount,
      canvasLayersDetected: capture.canvasLayersDetected,
      fidelityTier: tier,
      fidelityWarnings: warnings,
      licenseAttribution,
      attributionRequired: phetOrigin,
    },
    svgMarkup,
    astSource,
    fidelity,
    semanticNotes: capture.semanticNotes,
  };
}

/**
 * High-level entry point: executes opt-in isolated live capture and distills into pure SVG + AST.
 */
export async function liveCaptureHtml5Simulation(
  rawHtml: string,
  fileName: string,
  options?: Html5LiveCaptureOptions
): Promise<Html5LiveDistillResult> {
  const payload = await runSandboxedHtml5Capture(rawHtml, fileName, options);
  options?.onProgress?.('Sanitizing SVG scene graph and fitting declarative AST bindings...');
  return buildDistilledCartridgeFromLiveCapture(payload, rawHtml, fileName);
}
