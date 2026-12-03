import{decodeHtmlEntitiesOnce as e,escapeAstString as t,escapeSvgText as n,extractPhetMetadata as r,isPhetBundle as i,normalizePhetText as a}from"./phetBridge-GbW2DWVJ.js";var o=`default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none';`,s=/^[a-f0-9]{16,64}$/;function c(){let e=new Uint8Array(16);if(typeof crypto<`u`&&typeof crypto.getRandomValues==`function`)crypto.getRandomValues(e);else for(let t=0;t<e.length;t++)e[t]=Math.floor(Math.random()*256);return Array.from(e,e=>e.toString(16).padStart(2,`0`)).join(``)}function l(e){return e.replace(/<base\b[^>]*>/gi,``).replace(/<meta\b[^>]*http-equiv\s*=\s*["']?\s*content-security-policy\s*["']?[^>]*>/gi,``)}function u(e,t,n){return`(function(){
  'use strict';
  var NONCE = "${e}";
  var BOOT_WAIT_MS = ${Math.max(800,Math.min(8e3,Math.floor(t)))};
  var MAX_CONTROLS = ${Math.max(1,Math.min(6,Math.floor(n)))};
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
})();`}function d(e,t,n){if(!s.test(t))throw Error(`Invalid capture session nonce.`);let r=l(String(e||``)),i=`<meta http-equiv="Content-Security-Policy" content="${o}">\n<script>${u(t,n?.bootWaitMs??3400,n?.maxControlsToSweep??5)}<\/script>\n`,a=r.match(/<head\b[^>]*>/i);if(a&&a.index!==void 0){let e=a.index+a[0].length;return r.slice(0,e)+`
`+i+r.slice(e)}return`<!DOCTYPE html><html><head>${i}</head><body>${r}</body></html>`}async function f(e,t,n){if(typeof document>`u`||typeof window>`u`)throw Error(`Isolated live capture requires a browser DOM environment.`);let r=Math.max(3e3,Math.min(18e3,n?.timeoutMs??1e4)),i=Math.max(800,Math.min(7e3,n?.bootWaitMs??3400)),a=Math.max(1,Math.min(6,n?.maxControlsToSweep??5)),o=c();n?.onProgress?.(`Preparing strict zero-network capture sandbox...`);let s=d(e,o,{bootWaitMs:i,maxControlsToSweep:a});return new Promise((e,t)=>{let i=document.createElement(`iframe`);i.setAttribute(`sandbox`,`allow-scripts`),i.setAttribute(`aria-hidden`,`true`),i.setAttribute(`tabindex`,`-1`),i.style.cssText=`position:fixed; left:-9999px; top:-9999px; width:1024px; height:640px; border:0; opacity:0; pointer-events:none; visibility:hidden;`;let a=!1,c=null,l=()=>{c!==null&&(clearTimeout(c),c=null),window.removeEventListener(`message`,u),i.parentNode&&i.parentNode.removeChild(i)},u=r=>{if(a||r.source!==i.contentWindow)return;let s=r.data;if(s&&typeof s==`object`&&s.nonce===o){if(s.type===`AST_HTML5_LIVE_CAPTURE_PROGRESS`)typeof s.message==`string`&&n?.onProgress?.(s.message);else if(s.type===`AST_HTML5_LIVE_CAPTURE_ERROR`)a=!0,l(),t(Error(typeof s.error==`string`?s.error:`Isolated capture failed.`));else if(s.type===`AST_HTML5_LIVE_CAPTURE_RESULT`){a=!0,l();let n=s.payload;if(!n||typeof n!=`object`||!Array.isArray(n.layers)){t(Error(`Sandbox returned an invalid capture payload.`));return}e({title:typeof n.title==`string`?n.title:``,layers:n.layers.slice(0,4),controls:Array.isArray(n.controls)?n.controls.slice(0,6):[],sweeps:Array.isArray(n.sweeps)?n.sweeps.slice(0,6):[],semanticNotes:Array.isArray(n.semanticNotes)?n.semanticNotes.slice(0,6):[],canvasLayersDetected:Number(n.canvasLayersDetected)||0,webglDetected:!!n.webglDetected,totalSvgPrimitives:Number(n.totalSvgPrimitives)||0,captureDurationMs:Number(n.captureDurationMs)||0})}}};window.addEventListener(`message`,u),c=setTimeout(()=>{a||(a=!0,l(),t(Error(`Isolated live capture timed out after ${(r/1e3).toFixed(0)}s (the simulation may require unsupported external assets or heavy WebGL boot).`)))},r),i.srcdoc=s,document.body.appendChild(i)})}var p=new Map([[`g`,`g`],[`defs`,`defs`],[`title`,`title`],[`desc`,`desc`],[`path`,`path`],[`rect`,`rect`],[`circle`,`circle`],[`ellipse`,`ellipse`],[`polygon`,`polygon`],[`polyline`,`polyline`],[`line`,`line`],[`text`,`text`],[`tspan`,`tspan`],[`lineargradient`,`linearGradient`],[`radialgradient`,`radialGradient`],[`stop`,`stop`],[`clippath`,`clipPath`],[`mask`,`mask`],[`pattern`,`pattern`],[`use`,`use`],[`symbol`,`symbol`],[`filter`,`filter`],[`fegaussianblur`,`feGaussianBlur`],[`feoffset`,`feOffset`],[`femerge`,`feMerge`],[`femergenode`,`feMergeNode`],[`fecolormatrix`,`feColorMatrix`],[`fecomposite`,`feComposite`],[`feblend`,`feBlend`],[`fedropshadow`,`feDropShadow`],[`feflood`,`feFlood`],[`femorphology`,`feMorphology`]]),m=new Set([`script`,`style`,`foreignobject`,`iframe`,`object`,`embed`,`noscript`,`template`,`audio`,`video`,`canvas`,`textarea`,`xmp`,`image`]),h=new Set(`fill.fill-opacity.fill-rule.stroke.stroke-width.stroke-opacity.stroke-linecap.stroke-linejoin.stroke-miterlimit.stroke-dasharray.stroke-dashoffset.opacity.stop-color.stop-opacity.display.visibility.font-family.font-size.font-weight.font-style.text-anchor.dominant-baseline.clip-path.clip-rule.filter.mask.transform.color.vector-effect.paint-order`.split(`.`)),g=new Set([`path`,`rect`,`circle`,`ellipse`,`polygon`,`polyline`,`line`,`text`]);function _(e){return/^[a-zA-Z_][a-zA-Z0-9_.:-]{0,120}$/.test(e)}function v(e){let t=e.replace(/[\u0000-\u0020\u007f]+/g,``).toLowerCase();return t.includes(`javascript:`)||t.includes(`vbscript:`)||t.includes(`data:`)||t.includes(`expression(`)||t.includes(`@import`)||t.includes(`http:`)||t.includes(`https:`)||t.includes(`//`)}function y(e,t,n){let r=e.toLowerCase(),i=0,a=``;for(;i<e.length;){let o=r.indexOf(`url(`,i);if(o===-1){a+=e.slice(i);break}let s=e.indexOf(`)`,o+4);if(s===-1)return null;a+=e.slice(i,o);let c=e.slice(o+4,s).trim();if((c.startsWith(`"`)&&c.endsWith(`"`)||c.startsWith(`'`)&&c.endsWith(`'`))&&(c=c.slice(1,-1).trim()),!c.startsWith(`#`))return null;let l=c.slice(1);if(!_(l))return null;a+=`url(#${n.has(l)?`${t}-${l}`:l})`,i=s+1}return a}function b(e,t,n){let r=[];for(let i of e.split(`;`)){let e=i.indexOf(`:`);if(e<=0)continue;let a=i.slice(0,e).trim().toLowerCase();if(!h.has(a))continue;let o=i.slice(e+1).trim();if(!o||o.length>220||/[<>{};\\]|\/\*/.test(o)||v(o))continue;let s=o;if(o.toLowerCase().includes(`url(`)){let e=y(o,t,n);if(!e)continue;s=e}r.push(`${a}:${s}`)}return r.join(`;`)}function x(e){let t=[],n=0;for(;n<e.length&&t.length<64;){for(;n<e.length&&(e.charCodeAt(n)<=32||e[n]===`/`);)n++;if(n>=e.length)break;let r=n;for(;n<e.length&&e[n]!==`=`&&e[n]!==`/`&&e[n]!==`>`&&e.charCodeAt(n)>32;)n++;let i=e.slice(r,n);if(!i){n++;continue}for(;n<e.length&&e.charCodeAt(n)<=32;)n++;let a=``;if(n<e.length&&e[n]===`=`){for(n++;n<e.length&&e.charCodeAt(n)<=32;)n++;if(n<e.length&&(e[n]===`"`||e[n]===`'`)){let t=e[n++],r=n;for(;n<e.length&&e[n]!==t;)n++;a=e.slice(r,n),n<e.length&&e[n]===t&&n++}else{let t=n;for(;n<e.length&&e.charCodeAt(n)>32&&e[n]!==`/`&&e[n]!==`>`;)n++;a=e.slice(t,n)}}t.push({name:i,value:a})}return t}function S(e){let t=[],n=0;for(;n<e.length&&t.length<2e4;){let r=e.indexOf(`<`,n);if(r===-1){n<e.length&&t.push({type:`text`,text:e.slice(n)});break}if(r>n&&t.push({type:`text`,text:e.slice(n,r)}),e.startsWith(`<!--`,r)){let t=e.indexOf(`-->`,r+4);if(t===-1)break;n=t+3;continue}if(e.startsWith(`<![CDATA[`,r)){let t=e.indexOf(`]]>`,r+9);if(t===-1)break;n=t+3;continue}if(e.startsWith(`<?`,r)||e.startsWith(`<!`,r)){let t=e.indexOf(`>`,r+2);if(t===-1)break;n=t+1;continue}if(e.startsWith(`</`,r)){let i=e.indexOf(`>`,r+2);if(i===-1)break;let a=e.slice(r+2,i).trim().split(/\s/)[0].toLowerCase();a&&t.push({type:`close`,name:a}),n=i+1;continue}let i=r+1,a=``;for(;i<e.length;){let t=e[i];if(a)t===a&&(a=``);else if(t===`"`||t===`'`)a=t;else if(t===`<`||t===`>`)break;i++}if(i>=e.length)break;if(e[i]===`<`){n=i;continue}let o=e.slice(r+1,i).trim();if(n=i+1,!o)continue;let s=o.endsWith(`/`),c=s?o.slice(0,-1).trim():o,l=0;for(;l<c.length&&c.charCodeAt(l)>32;)l++;let u=c.slice(0,l).toLowerCase();/^[a-z][a-z0-9:-]*$/.test(u)&&t.push({type:`open`,name:u,attrs:l<c.length?x(c.slice(l)):[],selfClosing:s})}return t}function C(t,r){let i=String(t||``).trim(),a=i.toLowerCase(),o=a.indexOf(`<svg`);if(o===-1)return null;let s=o+4,c=``;for(;s<i.length;){let e=i[s];if(c)e===c&&(c=``);else if(e===`"`||e===`'`)c=e;else if(e===`>`)break;s++}let l=a.lastIndexOf(`</svg>`);if(s>=i.length||l<=s)return null;let u=x(i.slice(o+4,s)),d=i.slice(s+1,l),f=`0 0 800 480`,h=800,C=480;for(let e of u)if(e.name.toLowerCase()===`viewbox`){let t=e.value.trim().split(/[\s,]+/).map(Number);t.length===4&&t.every(Number.isFinite)&&t[2]>0&&t[3]>0&&(f=t.join(` `),h=t[2],C=t[3])}let w=S(d),T=new Set,E=[];for(let e of w)if(e.type===`open`){if(E.length>0||m.has(e.name)){!e.selfClosing&&(E.length===0||m.has(e.name))&&E.push(e.name);continue}if(!p.has(e.name))continue;for(let t of e.attrs)t.name.toLowerCase()===`id`&&_(t.value.trim())&&T.add(t.value.trim())}else e.type===`close`&&E.length>0&&E[E.length-1]===e.name&&E.pop();let D=[],O=[],k=[],A=new Set,j=0;for(let t of w)if(t.type===`open`){if(k.length>0||m.has(t.name)){!t.selfClosing&&(k.length===0||m.has(t.name))&&k.push(t.name);continue}let i=p.get(t.name);if(!i)continue;g.has(t.name)&&j++;let a=[];for(let n of t.attrs){if(!/^[a-zA-Z_][a-zA-Z0-9_:-]{0,64}$/.test(n.name))continue;let t=n.name.toLowerCase();if(t.startsWith(`on`)||t.startsWith(`xmlns`)||t===`srcdoc`||t===`formaction`)continue;let i=e(n.value).trim();if(t===`id`){if(!_(i))continue;let e=`${r}-${i}`;A.add(e),a.push({name:`id`,value:e});continue}if(t===`href`||t===`xlink:href`){if(!i.startsWith(`#`))continue;let e=i.slice(1);if(!_(e))continue;a.push({name:`href`,value:`#${T.has(e)?`${r}-${e}`:e}`});continue}if(t===`style`){let e=b(i,r,T);e&&a.push({name:`style`,value:e});continue}if(v(i))continue;let o=i;if(i.toLowerCase().includes(`url(`)){let e=y(i,r,T);if(!e)continue;o=e}a.push({name:n.name,value:o})}let o=a.map(e=>` ${e.name}="${n(e.value)}"`).join(``);D.push(t.selfClosing?`<${i}${o}/>`:`<${i}${o}>`),t.selfClosing||O.push(i)}else if(t.type===`close`){if(k.length>0){k[k.length-1]===t.name&&k.pop();continue}let e=p.get(t.name);if(!e)continue;let n=O.lastIndexOf(e);if(n!==-1)for(;O.length>n;)D.push(`</${O.pop()}>`)}else if(t.type===`text`){if(k.length>0)continue;t.text.trim()&&D.push(n(e(t.text)))}for(;O.length>0;)D.push(`</${O.pop()}>`);return j<2?null:{innerSvg:D.join(``),viewBox:f,width:h,height:C,primitiveCount:j,sanitizedIds:A}}function w(e){let t=e.trim().match(/^matrix\(\s*([^)]+)\s*\)$/i);if(!t)return null;let n=t[1].split(/[\s,]+/).map(Number);return n.length===6&&n.every(Number.isFinite)?n:null}function T(e){let t=e.trim().match(/^translate\(\s*(-?[\d.eE+-]+)(?:[\s,]+(-?[\d.eE+-]+))?\s*\)$/i);if(!t)return null;let n=Number(t[1]),r=t[2]===void 0?0:Number(t[2]);return Number.isFinite(n)&&Number.isFinite(r)?[n,r]:null}function E(e){let t=e.trim().match(/^rotate\(\s*([^)]+)\s*\)$/i);if(!t)return null;let n=t[1].split(/[\s,]+/).map(Number);return(n.length===1||n.length===3)&&n.every(Number.isFinite)?n:null}function D(e){let t=Math.abs(e)<1e-6?0:Number(e.toFixed(3));return String(t)}function O(e,t,n,r=2){let i=t-e;return Math.abs(i)<1e-6?D(e):`(${D(e)} + (${D(i)}) * ${n}).toFixed(${r})`}var k=new Set([`transform`,`fill`,`stroke`,`opacity`,`display`,`visibility`,`x`,`y`,`cx`,`cy`,`r`,`width`,`height`,`x1`,`y1`,`x2`,`y2`,`stroke-dashoffset`,`textContent`]),A=/^[a-zA-Z_][a-zA-Z0-9_]{0,36}$/;function j(e,t){let n=String(e||``).replace(/[^a-zA-Z0-9_]+/g,``).replace(/^[0-9]+/,``);return A.test(n)&&![`__proto__`,`constructor`,`prototype`,`eval`,`window`,`document`].includes(n)?n:`param_${t}`}function M(e){return t(String(e||``).slice(0,120)).replace(/'/g,`\\'`)}function N(e,n,r){if(!k.has(e.attr)||!A.test(n.varName)||!Number.isFinite(n.min)||!Number.isFinite(n.max))return null;let i=Math.max(1e-6,n.max-n.min),o=`Math.max(0, Math.min(1, (vars.${n.varName} - ${D(n.min)}) / ${D(i)}))`,s=String(e.valMin??``).slice(0,120),c=String(e.valMid??``).slice(0,120),l=String(e.valMax??``).slice(0,120);if(n.kind===`toggle`){if(v(s)||v(c)||v(l))return null;let t=M(s),i=M(l||c);if(t===i)return null;let a=`vars.${n.varName} >= 0.5 ? '${i}' : '${t}'`;return{target:r,attr:e.attr,expr:a,score:8}}if(e.attr===`transform`){let e=w(s),t=w(l);if(e&&t){let n=0,i=e.map((e,r)=>{let i=t[r]-e;return n=Math.max(n,Math.abs(i)),Math.abs(i)<1e-5?`'${D(e)}'`:`(${D(e)} + (${D(i)}) * ${o}).toFixed(3)`});return n<1e-4?null:{target:r,attr:`transform`,expr:`'matrix(' + ${i.join(` + ',' + `)} + ')'`,score:10+Math.min(10,n*.05)}}let n=T(s),i=T(l);if(n&&i){let e=i[0]-n[0],t=i[1]-n[1];return Math.hypot(e,t)<.05?null:{target:r,attr:`transform`,expr:`'translate(' + ${Math.abs(e)<.01?`'${D(n[0])}'`:O(n[0],i[0],o,2)} + ', ' + ${Math.abs(t)<.01?`'${D(n[1])}'`:O(n[1],i[1],o,2)} + ')'`,score:10+Math.min(10,Math.hypot(e,t)*.05)}}let a=E(s),c=E(l);if(a&&c&&a.length===c.length){let e=c[0]-a[0];if(Math.abs(e)<.05)return null;let t=a.length===3?` + ' ${D(a[1])} ${D(a[2])}'`:``;return{target:r,attr:`transform`,expr:`'rotate(' + ${O(a[0],c[0],o,2)}${t} + ')'`,score:10}}return null}if(e.attr===`textContent`){let e=a(s),n=a(c),i=a(l);if(e===i&&e===n)return null;let u=/^(.*?)(-?\d+(?:\.\d+)?)(.*)$/,d=e.match(u),f=i.match(u);if(d&&f&&d[1]===f[1]&&d[3]===f[3]){let e=Number(d[2]),n=Number(f[2]);if(Number.isFinite(e)&&Number.isFinite(n)&&Math.abs(n-e)>1e-6){let i=Math.min(3,Math.max((d[2].split(`.`)[1]||``).length,(f[2].split(`.`)[1]||``).length)),a=t(d[1]).replace(/'/g,`\\'`),s=t(d[3]).replace(/'/g,`\\'`);return{target:r,attr:`textContent`,expr:`'${a}' + ${O(e,n,o,i)} + '${s}'`,score:9}}}return{target:r,attr:`textContent`,expr:`${o} < 0.34 ? '${t(e).replace(/'/g,`\\'`)}' : (${o} < 0.67 ? '${t(n||e).replace(/'/g,`\\'`)}' : '${t(i||n).replace(/'/g,`\\'`)}')`,score:7}}let u=Number(s),d=Number(l);if(s!==``&&l!==``&&Number.isFinite(u)&&Number.isFinite(d)&&Math.abs(d-u)>1e-5){let t=e.attr===`opacity`?3:2;return{target:r,attr:e.attr,expr:O(u,d,o,t),score:8}}if(e.attr===`display`||e.attr===`visibility`||e.attr===`fill`||e.attr===`stroke`){if(v(s)||v(c)||v(l))return null;let n=t(s||(e.attr===`display`?`inline`:`visible`)).replace(/'/g,`\\'`),i=t(c||s||`inline`).replace(/'/g,`\\'`),a=t(l||c||`inline`).replace(/'/g,`\\'`);if(n===a&&n===i)return null;let u=n===i?`${o} >= 0.67 ? '${a}' : '${n}'`:i===a?`${o} < 0.34 ? '${n}' : '${a}'`:`${o} < 0.34 ? '${n}' : (${o} < 0.67 ? '${i}' : '${a}')`;return{target:r,attr:e.attr,expr:u,score:6}}return null}function P(e,o,s){let c=new Blob([o]).size,l=r(o,s),u=i(o)||l.brand?.toLowerCase()===`phet`,d=a(e.title||l.title||``).replace(/\s*[-–—|]\s*PhET\b.*$/i,``).replace(/\bPhET\s+Interactive\s+Simulations?\b/gi,``).trim()||l.simName.split(/[-_]+/).filter(Boolean).map(e=>e.charAt(0).toUpperCase()+e.slice(1)).join(` `)||`Captured HTML5 Simulation`,f=l.simName.toLowerCase().replace(/[^a-z0-9_-]+/g,`-`).replace(/^-+|-+$/g,``).slice(0,64)||`html5-live-capture`,p=[];for(let t of e.layers){let e=`lc-l${t.layerIndex}`,n=C(t.rawSvg,e);n&&p.push({layerIndex:t.layerIndex,prefix:e,...n})}let m=new Set,h=0;for(let e of p){h+=e.primitiveCount;for(let t of e.sanitizedIds)m.add(t)}let g=new Set,v=(e.controls||[]).slice(0,6).map((e,t)=>{let n=j(e?.varName,t),r=n,i=2;for(;g.has(r);)r=`${n}_${i++}`;g.add(r);let o=e?.kind===`toggle`?`toggle`:`range`,s=o===`toggle`?0:Number.isFinite(Number(e?.min))?Number(e.min):0,c=o===`toggle`?1:Number.isFinite(Number(e?.max))?Number(e.max):100,l=c>s?c:s+1,u=Number(e?.defaultValue),d=Number.isFinite(u)&&u>=s&&u<=l?u:o===`toggle`?0:(s+l)/2,f=Number(e?.step),p=o===`toggle`?1:Number.isFinite(f)&&f>0?f:Number(((l-s)/25).toPrecision(2))||1;return{id:String(e?.id||`ctrl-${t}`).slice(0,32),varName:r,label:a(String(e?.label||r)).slice(0,64)||r,kind:o,min:s,max:l,step:p,defaultValue:d,unit:e?.unit?a(String(e.unit)).slice(0,12):void 0,description:e?.description?a(String(e.description)).slice(0,140):void 0}}),y=new Map(v.map(e=>[e.id,e])),b=new Map;for(let t of e.sweeps||[]){let e=y.get(t.controlId);if(e)for(let n of(t.diffs||[]).slice(0,32)){if(!_(String(n.capId||``)))continue;let t=`lc-l${Number(n.layerIndex)||0}-${n.capId}`;if(!m.has(t))continue;let r=N(n,e,`#${t}`);if(!r)continue;let i=`${r.target}::${r.attr}`,a=b.get(i);(!a||r.score>a.score)&&b.set(i,r)}}let x=Array.from(b.values()).slice(0,48),S=[];e.canvasLayersDetected>0&&S.push(`${e.canvasLayersDetected} <canvas>${e.webglDetected?` / WebGL`:``} layer${e.canvasLayersDetected>1?`s`:``} detected — raster-drawn visuals (such as particle clouds or fluid grids) cannot be vectorized directly and may be simplified or omitted.`),p.length===0&&S.push(`No vector SVG apparatus layers were found in the live DOM (the simulation likely renders exclusively on <canvas> or WebGL).`),v.length===0?S.push(`No accessible sliders or toggles were discovered in the live DOM (interaction may rely on direct canvas dragging).`):x.length===0&&S.push(`Found ${v.length} control(s), but sweeping them did not mutate static SVG attributes (state changes may be drawn on <canvas> or require clicking a Play/Start action).`);let w=p.length>0&&h>=6&&x.length>=1&&e.canvasLayersDetected===0?`high`:p.length>0&&(h>=3||x.length>=1)?`partial`:`approximate`,T=u?`Adapted locally from PhET Interactive Simulations, University of Colorado Boulder (CC-BY 4.0). Preserve attribution and check license terms before redistributing.`:`Captured locally from user-supplied HTML5 simulation. Verify upstream license terms before redistributing.`,E={tier:w,capturedLayerCount:p.length,capturedElementCount:h,capturedControlCount:v.length,fittedBindingCount:x.length,canvasLayersDetected:e.canvasLayersDetected,webglDetected:e.webglDetected,warnings:S,licenseAttribution:T,attributionRequired:u},O=p.length>0?p.map(e=>`<svg id="lc-stage-layer-${e.layerIndex}" x="24" y="52" width="752" height="384" viewBox="${n(e.viewBox)}" preserveAspectRatio="xMidYMid meet">${e.innerSvg}</svg>`).join(`
    `):`<g id="lc-empty-notice">
      <rect x="96" y="136" width="608" height="208" rx="14" fill="#0f172a" stroke="#f59e0b" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="400" y="212" fill="#fde68a" font-size="18" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">Canvas / WebGL-Only HTML5 Simulation</text>
      <text x="400" y="246" fill="#cbd5e1" font-size="13" text-anchor="middle" font-family="system-ui, sans-serif">No rendered SVG layers were found in the live DOM during sandbox capture.</text>
      <text x="400" y="274" fill="#94a3b8" font-size="12" text-anchor="middle" font-family="system-ui, sans-serif">Controls discovered: ${v.length} • Canvas layers: ${e.canvasLayersDetected}</text>
    </g>`,k=v.length>0?v.slice(0,3).map(e=>`${e.label}`).join(` • `):`Captured Vector Apparatus`,A=n(d),M=n(u?`CC-BY 4.0 Attribution: Adapted locally from PhET Interactive Simulations (CU Boulder)`:`User-imported local HTML5 capture • Pure W3C SVG`),P=w===`high`?`#16a34a`:w===`partial`?`#d97706`:`#dc2626`,F=w===`high`?`LIVE CAPTURE • ${x.length} BINDINGS`:w===`partial`?`PARTIAL CAPTURE • ${p.length} SVG LAYER${p.length===1?``:`S`}`:`CANVAS / APPROXIMATE`,I=`<svg id="stage-svg" viewBox="0 0 800 480" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
  <rect width="800" height="480" fill="#0b1120"/>
  <g id="lc-header-chrome">
    <rect x="0" y="0" width="800" height="44" fill="#0f172a"/>
    <line x1="0" y1="44" x2="800" y2="44" stroke="#1e293b" stroke-width="1"/>
    <text x="24" y="28" fill="#f8fafc" font-size="16" font-weight="800" font-family="system-ui, sans-serif">${A}</text>
    <rect x="576" y="10" width="204" height="24" rx="12" fill="${P}"/>
    <text x="678" y="26" fill="#ffffff" font-size="10" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${n(F)}</text>
  </g>
  <rect x="20" y="50" width="760" height="390" rx="10" fill="#f8fafc" fill-opacity="0.96" stroke="#334155" stroke-width="1.5"/>
  <g id="lc-captured-apparatus">
    ${O}
  </g>
  <g id="lc-footer-chrome">
    <rect x="0" y="446" width="800" height="34" fill="#0f172a"/>
    <text id="lc-status-readout" x="24" y="467" fill="#38bdf8" font-size="11" font-weight="700" font-family="monospace">${n(k.slice(0,56))}</text>
    <text x="776" y="467" fill="#94a3b8" font-size="10" text-anchor="end" font-family="system-ui, sans-serif">${M}</text>
  </g>
</svg>`.trim(),L=t(f),R=t(d),z=v.length>0?v.map(e=>`    (:var :name "${t(e.varName)}" :val ${D(e.defaultValue)} :min ${D(e.min)} :max ${D(e.max)} :step ${D(e.step)} :label "${t(e.label)}")`):[`    (:var :name "inspectPhase" :val 0 :min 0 :max 100 :step 1 :label "Inspect Phase")`],B=v.length>0?v.map(e=>e.kind===`toggle`?`    (:slider :var "${t(e.varName)}" :label "${t(e.label)} (0=Off, 1=On)" :min 0 :max 1 :step 1)`:`    (:slider :var "${t(e.varName)}" :label "${t(e.label)}" :min ${D(e.min)} :max ${D(e.max)} :step ${D(e.step)})`):[`    (:slider :var "inspectPhase" :label "Inspect Phase" :min 0 :max 100 :step 1)`],V=[`    (:actor :target "#lc-status-readout" :kinematic true)`,...Array.from(new Set(x.map(e=>e.target))).map(e=>`    (:actor :target "${t(e)}" :kinematic true)`)],H=v.length>0?v.slice(0,3).map(e=>{let n=t(e.label.slice(0,18)).replace(/'/g,`\\'`),r=e.unit?` ${t(e.unit).replace(/'/g,`\\'`)}`:``;return`'${n}: ' + Number(vars.${e.varName}).toFixed(${e.step<1?2:0}) + '${r}'`}).join(` + '  |  ' + `):`'Captured Vector Apparatus (' + Math.round(vars.inspectPhase) + '%)'`,U=[`    (:target "#lc-status-readout" :attr "textContent" :expr "${t(H)}")`,...x.map(e=>`    (:target "${t(e.target)}" :attr "${t(e.attr)}" :expr "${t(e.expr)}")`)],W=e.semanticNotes[0]?a(e.semanticNotes[0]):`Captured live vector apparatus for ${d} (${h} SVG primitives, ${v.length} controls, ${x.length} live bindings).`,G=e.semanticNotes[1]?a(e.semanticNotes[1]):T,K=`; License / Attribution: ${t(T)}
(:scene :id "${L}" :title "${R}" :stage "HTML5 LIVE CAPTURE" :duration 12.0
  (:static (
    (:element :target "#lc-header-chrome" :cache true)
    (:element :target "#lc-footer-chrome" :cache true)
  ))

  (:actors (
${V.join(`
`)}
  ))

  (:vars (
${z.join(`
`)}
  ))

  (:inputs (
${B.join(`
`)}
  ))

  (:subtitles (
    (:start 0.00 :end 6.00 :en "${t(W)}" :es "Aparato vectorial capturado localmente para ${R}.")
    (:start 6.00 :end 12.00 :en "${t(G)}" :es "Ajusta los controles para observar las transformaciones SVG en tiempo real.")
  ))

  (:keyframes (
    (:t 0.00 :title "Captured Apparatus" :rule "${h} sanitized SVG primitives (${p.length} layers)")
    (:t 0.50 :title "Live Control Bindings" :rule "${x.length} fitted DOM bindings across ${v.length} controls")
    (:t 1.00 :title "Attribution & Fidelity" :rule "${t(F)}")
  ))

  (:interactive false)

  (:bindings (
${U.join(`
`)}
  ))
)`.trim(),q=new Blob([I+K]).size,J=((c-q)/Math.max(1,c)*100).toFixed(1),Y=[`Live DOM Capture (${h} SVG primitives)`,`${v.length} Semantic Controls → ${x.length} Fitted Bindings`,...e.canvasLayersDetected>0?[`${e.canvasLayersDetected} Canvas Layer(s) Flagged`]:[`100% Pure Vector SVG`]];return{success:!0,metadata:{simName:f,title:d,version:l.version,originalSizeBytes:c,distilledSizeBytes:q,compressionRatio:`${J}% reduction`,detectedInvariants:Y,localesFound:l.locales,locale:l.locale,brand:l.brand,sampleStrings:l.sampleStrings?.length?l.sampleStrings:void 0,screenNames:l.screenNames?.length?l.screenNames:void 0,synthesisMode:`live-captured`,extractedPropertyCount:v.length,extractedSvgCount:p.length,capturedBindingCount:x.length,capturedElementCount:h,canvasLayersDetected:e.canvasLayersDetected,fidelityTier:w,fidelityWarnings:S,licenseAttribution:T,attributionRequired:u},svgMarkup:I,astSource:K,fidelity:E,semanticNotes:e.semanticNotes}}async function F(e,t,n){let r=await f(e,t,n);return n?.onProgress?.(`Sanitizing SVG scene graph and fitting declarative AST bindings...`),P(r,e,t)}export{F as liveCaptureHtml5Simulation};