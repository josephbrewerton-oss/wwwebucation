/**
 * scripts/test-html5-live-capture.ts
 *
 * Automated Verification Suite: Opt-In Sandboxed HTML5 Live-Capture & Intent Distiller
 * Verifies zero-network CSP injection, Scenery matrix/numeric/color/text AST binding fitting,
 * adversarial SVG/iframe payload sanitization, honest Canvas fidelity warnings, and CC-BY attribution.
 */

import fs from 'fs';
import path from 'path';
import vm from 'vm';
import {
  buildDistilledCartridgeFromLiveCapture,
  generateCaptureNonce,
  injectCaptureProbeIntoHtml,
  sanitizeCapturedSvgLayer,
  type Html5LiveCapturePayload,
} from '../src/utils/html5LiveCapture';
import { parseSExpr } from '../src/utils/sexprParser';

let passed = 0;
let failed = 0;

function check(label: string, cond: boolean, detail?: string) {
  if (cond) {
    passed++;
    console.log(`  ✅ ${label}`);
  } else {
    failed++;
    console.error(`  ❌ ${label}${detail ? ` (${detail})` : ''}`);
  }
}

async function main() {
  console.log('='.repeat(74));
  console.log('🔬 HTML5 ISOLATED LIVE-CAPTURE & INTENT DISTILLER TEST SUITE');
  console.log('='.repeat(74));

  // 1. Strict zero-network CSP injection & competing tag stripping
  const nonce = generateCaptureNonce();
  check('128-bit hex nonce generated', /^[a-f0-9]{32}$/.test(nonce), nonce);

  const hostileRawHtml = `<!DOCTYPE html>
  <html>
    <head>
      <base href="https://evil.example/hijack/">
      <meta http-equiv="Content-Security-Policy" content="default-src * 'unsafe-inline'">
      <title>Bending Light - PhET Interactive Simulations</title>
    </head>
    <body><script>window.phet = { chipper: { project: "bending-light", brand: "phet", version: "1.1.30" } };</script></body>
  </html>`;

  const injected = injectCaptureProbeIntoHtml(hostileRawHtml, nonce);
  check(
    'Competing <base> and permissive CSP meta tags stripped before injection',
    !/<base\b/i.test(injected) && !injected.includes("default-src *")
  );
  check(
    'Strict zero-network CSP injected (default-src none, connect-src none, base-uri none)',
    injected.includes("default-src 'none'") &&
      injected.includes("connect-src 'none'") &&
      injected.includes("base-uri 'none'") &&
      injected.includes(`var NONCE = "${nonce}"`)
  );

  let rejectedBadNonce = false;
  try {
    injectCaptureProbeIntoHtml('<html></html>', 'not-hex"; alert(1);//');
  } catch {
    rejectedBadNonce = true;
  }
  check('Malformed nonce rejected cleanly', rejectedBadNonce);

  // 2. Realistic Scenery SVG + PDOM live capture distillation
  const sceneryLayerSvg = `<svg viewBox="0 0 600 400" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="laserGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#ef4444"/>
        <stop offset="100%" stop-color="#f97316"/>
      </linearGradient>
    </defs>
    <rect id="cap-0-0" x="0" y="0" width="600" height="200" fill="#e2e8f0"/>
    <rect id="cap-0-1" x="0" y="200" width="600" height="200" fill="#93c5fd"/>
    <g id="cap-0-2" transform="matrix(1,0,0,1,120,80)">
      <rect width="60" height="28" rx="6" fill="#475569"/>
      <circle cx="58" cy="14" r="6" fill="url(#laserGrad)"/>
    </g>
    <line id="cap-0-3" x1="180" y1="94" x2="300" y2="200" stroke="#ef4444" stroke-width="5" opacity="0.8"/>
    <line id="cap-0-4" x1="300" y1="200" x2="420" y2="340" stroke="#ef4444" stroke-width="5" opacity="0.7"/>
    <text id="cap-0-5" x="450" y="60" fill="#0f172a" font-size="16">n = 1.33</text>
    <g id="cap-0-6" display="none">
      <line x1="300" y1="40" x2="300" y2="360" stroke="#334155" stroke-dasharray="6 4"/>
    </g>
  </svg>`;

  const sampleCapture: Html5LiveCapturePayload = {
    title: 'Bending Light - PhET Interactive Simulations',
    layers: [
      {
        layerIndex: 0,
        viewBox: '0 0 600 400',
        width: 600,
        height: 400,
        primitiveCount: 8,
        rawSvg: sceneryLayerSvg,
      },
    ],
    controls: [
      {
        id: 'ctrl-0',
        varName: 'indexOfRefraction',
        label: 'Index of Refraction',
        kind: 'range',
        min: 1.0,
        max: 1.6,
        step: 0.05,
        defaultValue: 1.3,
      },
      {
        id: 'ctrl-1',
        varName: 'showNormal',
        label: 'Normal Line',
        kind: 'toggle',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 0,
      },
    ],
    sweeps: [
      {
        controlId: 'ctrl-0',
        varName: 'indexOfRefraction',
        diffs: [
          {
            capId: 'cap-0-2',
            layerIndex: 0,
            tag: 'g',
            attr: 'transform',
            valMin: 'matrix(1,0,0,1,100,80)',
            valMid: 'matrix(1,0,0,1,140,80)',
            valMax: 'matrix(1,0,0,1,180,80)',
          },
          {
            capId: 'cap-0-4',
            layerIndex: 0,
            tag: 'line',
            attr: 'x2',
            valMin: '460',
            valMid: '410',
            valMax: '360',
          },
          {
            capId: 'cap-0-5',
            layerIndex: 0,
            tag: 'text',
            attr: 'textContent',
            valMin: 'n = 1.00',
            valMid: 'n = 1.30',
            valMax: 'n = 1.60',
          },
        ],
      },
      {
        controlId: 'ctrl-1',
        varName: 'showNormal',
        diffs: [
          {
            capId: 'cap-0-6',
            layerIndex: 0,
            tag: 'g',
            attr: 'display',
            valMin: 'none',
            valMid: 'inline',
            valMax: 'inline',
          },
        ],
      },
    ],
    semanticNotes: [
      'Explore bending of light between two media with different indices of refraction.',
    ],
    canvasLayersDetected: 0,
    webglDetected: false,
    totalSvgPrimitives: 8,
    captureDurationMs: 1420,
  };

  const distilled = buildDistilledCartridgeFromLiveCapture(
    sampleCapture,
    hostileRawHtml,
    'bending-light_en.html'
  );

  check(
    'Live capture produces high-fidelity cartridge with 4 fitted bindings and CC-BY attribution',
    distilled.success &&
      distilled.fidelity.tier === 'high' &&
      distilled.fidelity.fittedBindingCount === 4 &&
      distilled.fidelity.attributionRequired === true &&
      distilled.metadata?.synthesisMode === 'live-captured' &&
      distilled.astSource.includes('CC-BY 4.0') &&
      distilled.svgMarkup.includes('url(#lc-l0-laserGrad)'),
    `tier=${distilled.fidelity.tier}, bindings=${distilled.fidelity.fittedBindingCount}`
  );

  // Parse and execute AST bindings through the real player runtime parser & expression compiler
  const sexpr = parseSExpr(distilled.astSource);
  check('Distilled AST parses cleanly with sexprParser', Boolean(sexpr));

  const exprCtx: any = { Math, Number, String, Boolean, Array, Object, isNaN, isFinite, parseFloat, parseInt };
  exprCtx.window = exprCtx;
  exprCtx.globalThis = exprCtx;
  vm.createContext(exprCtx);
  vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'static/player/ast-expr.js'), 'utf8'), exprCtx);
  vm.runInContext(fs.readFileSync(path.join(process.cwd(), 'static/player/ast-parser.js'), 'utf8'), exprCtx);

  const parsedScene = exprCtx.parseAst(distilled.astSource);
  const evalBinding = (target: string, attr: string, vars: Record<string, number>) => {
    const b = (parsedScene.bindings || []).find((x: any) => x.target === target && x.attr === attr);
    return b ? exprCtx.compileAstFn(b.expr)(0, vars, 0) : undefined;
  };

  const matrixMid = evalBinding('#lc-l0-cap-0-2', 'transform', { indexOfRefraction: 1.3, showNormal: 0 });
  const x2Mid = evalBinding('#lc-l0-cap-0-4', 'x2', { indexOfRefraction: 1.3, showNormal: 0 });
  const txtMid = evalBinding('#lc-l0-cap-0-5', 'textContent', { indexOfRefraction: 1.3, showNormal: 0 });
  const toggleOff = evalBinding('#lc-l0-cap-0-6', 'display', { indexOfRefraction: 1.3, showNormal: 0 });
  const toggleOn = evalBinding('#lc-l0-cap-0-6', 'display', { indexOfRefraction: 1.3, showNormal: 1 });

  check(
    'Fitted Scenery matrix, numeric attribute, text readout & toggle evaluate to exact expected values',
    matrixMid === 'matrix(1,0,0,1,140.000,80)' &&
      x2Mid === '410.00' &&
      txtMid === 'n = 1.30' &&
      toggleOff === 'none' &&
      toggleOn === 'inline',
    `matrix=${matrixMid}, x2=${x2Mid}, txt=${txtMid}, toggle=${toggleOff}/${toggleOn}`
  );

  // Verify single quotes, double quotes, and backslashes in captured text/labels round-trip safely
  const quoteCapture: Html5LiveCapturePayload = {
    ...sampleCapture,
    controls: [
      {
        id: 'ctrl-q',
        varName: 'angleVal',
        label: "Snell's \\ \"Law\"",
        unit: "deg\\'s",
        kind: 'range',
        min: 0,
        max: 90,
        step: 1,
        defaultValue: 45,
      },
    ],
    sweeps: [
      {
        controlId: 'ctrl-q',
        varName: 'angleVal',
        diffs: [
          {
            capId: 'cap-0-5',
            layerIndex: 0,
            tag: 'text',
            attr: 'textContent',
            valMin: "Low \\'0'",
            valMid: "Mid \\'45'",
            valMax: "High \\'90'",
          },
        ],
      },
    ],
  };
  const quoteDistilled = buildDistilledCartridgeFromLiveCapture(quoteCapture, hostileRawHtml, 'quotes.html');
  const quoteScene = exprCtx.parseAst(quoteDistilled.astSource);
  const evalQuote = (target: string, vars: Record<string, number>) => {
    const b = (quoteScene.bindings || []).find((x: any) => x.target === target && x.attr === 'textContent');
    return b ? exprCtx.compileAstFn(b.expr)(0, vars, 0) : undefined;
  };
  const qTxt = evalQuote('#lc-l0-cap-0-5', { angleVal: 45 });
  const qStatus = evalQuote('#lc-status-readout', { angleVal: 45 });
  check(
    'Quotes and backslashes in captured labels/text are neutralized and evaluate safely without breakout',
    qTxt === 'Mid \u201945\u2019' &&
      typeof qStatus === 'string' &&
      qStatus.includes('Snell\u2019s') &&
      qStatus.includes('45') &&
      !qStatus.includes('\\'),
    `qTxt=${qTxt}, qStatus=${qStatus}`
  );

  // 3. Adversarial captured SVG + forged iframe payload sanitization
  const maliciousCaptureSvg = `<svg viewBox="0 0 400 300">
    <script>alert("xss")</script>
    <foreignObject><body onload="alert(2)">evil</body></foreignObject>
    <rect id="cap-0-0" width="100" height="100" onclick="alert(3)" fill="#38bdf8"/>
    <circle id="cap-0-1" cx="80" cy="80" r="20" style="fill:url(javascript:alert(4));opacity:0.9"/>
    <a href="javascript:alert(5)"><text id="cap-0-2" x="20" y="20">Safe</text></a>
  </svg>`;

  const cleanLayer = sanitizeCapturedSvgLayer(maliciousCaptureSvg, 'sec-l0');
  check(
    'Allowlist SVG sanitizer strips <script>, <foreignObject>, onclick, javascript: and unsafe style URLs',
    Boolean(cleanLayer) &&
      !/<script\b|<foreignObject\b|\son[a-z]+\s*=|javascript:|alert\(/i.test(cleanLayer!.innerSvg) &&
      cleanLayer!.sanitizedIds.has('sec-l0-cap-0-0'),
    cleanLayer?.innerSvg
  );

  const forgedPayload: Html5LiveCapturePayload = {
    title: 'Adversarial Sim',
    layers: [{ layerIndex: 0, viewBox: '0 0 400 300', width: 400, height: 300, primitiveCount: 3, rawSvg: maliciousCaptureSvg }],
    controls: [
      {
        id: 'ctrl-0',
        varName: 'x; alert(1); //',
        label: 'Hostile Control',
        kind: 'range',
        min: 0,
        max: 10,
        step: 1,
        defaultValue: 5,
      },
    ],
    sweeps: [
      {
        controlId: 'ctrl-0',
        varName: 'x; alert(1); //',
        diffs: [
          { capId: 'cap-0-0', layerIndex: 0, tag: 'rect', attr: 'onclick', valMin: 'alert(1)', valMid: 'alert(2)', valMax: 'alert(3)' },
          { capId: 'cap-0-0', layerIndex: 0, tag: 'rect', attr: 'fill', valMin: 'javascript:alert(9)', valMid: '#fff', valMax: '#000' },
        ],
      },
    ],
    semanticNotes: [],
    canvasLayersDetected: 2,
    webglDetected: true,
    totalSvgPrimitives: 3,
    captureDurationMs: 600,
  };

  const forgedDistilled = buildDistilledCartridgeFromLiveCapture(
    forgedPayload,
    '<html><head><title>Custom Lab</title></head><body></body></html>',
    'custom-lab.html'
  );
  check(
    'Adversarial forged iframe diffs (onclick, javascript: fill, hostile varName) rejected & canvas layers flagged honestly',
    forgedDistilled.fidelity.fittedBindingCount === 0 &&
      forgedDistilled.fidelity.canvasLayersDetected === 2 &&
      forgedDistilled.fidelity.webglDetected === true &&
      forgedDistilled.fidelity.warnings.some((w) => w.includes('<canvas>')) &&
      !/onclick|javascript:|alert\(/i.test(forgedDistilled.astSource) &&
      !/<script\b|onclick|javascript:|alert\(/i.test(forgedDistilled.svgMarkup) &&
      forgedDistilled.fidelity.attributionRequired === false,
    `bindings=${forgedDistilled.fidelity.fittedBindingCount}, warnings=${forgedDistilled.fidelity.warnings.length}`
  );

  console.log('-'.repeat(74));
  console.log(`Result: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
