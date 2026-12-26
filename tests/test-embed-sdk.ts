// scripts/test-embed-sdk.ts
// Automated verification harness for Phase 1 Lumina Drop-In Embed SDK (<lumina-player> / <ast-player>)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';

class FakeEvent {
  type: string;
  detail: any;
  bubbles: boolean;
  composed: boolean;
  constructor(type: string, init: any = {}) {
    this.type = type;
    this.detail = init.detail;
    this.bubbles = Boolean(init.bubbles);
    this.composed = Boolean(init.composed);
  }
  stopPropagation() {}
}

class FakeElement {
  tagName: string;
  attrs = new Map<string, string>();
  style: Record<string, string> = {};
  children: FakeElement[] = [];
  listeners = new Map<string, Array<(ev: any) => void>>();
  textContent = '';
  src = '';
  alt = '';
  decoding = '';
  loading = '';
  type = '';
  isConnected = false;
  contentWindow: any = null;

  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase();
  }
  setAttribute(k: string, v: string) {
    const old = this.attrs.get(k) ?? null;
    this.attrs.set(k, String(v));
    if (typeof (this as any).attributeChangedCallback === 'function') {
      (this as any).attributeChangedCallback(k, old, String(v));
    }
  }
  getAttribute(k: string) {
    return this.attrs.has(k) ? this.attrs.get(k)! : null;
  }
  appendChild(child: FakeElement) {
    this.children.push(child);
    return child;
  }
  replaceChildren(...nodes: FakeElement[]) {
    this.children = [...nodes];
  }
  addEventListener(type: string, fn: (ev: any) => void) {
    const list = this.listeners.get(type) || [];
    list.push(fn);
    this.listeners.set(type, list);
  }
  removeEventListener(type: string, fn: (ev: any) => void) {
    const list = this.listeners.get(type) || [];
    this.listeners.set(type, list.filter((f) => f !== fn));
  }
  dispatchEvent(ev: any) {
    const list = this.listeners.get(ev.type) || [];
    for (const fn of list) fn(ev);
    return true;
  }
  click() {
    this.dispatchEvent(new FakeEvent('click'));
  }
}

async function run() {
  const sdkPath = path.resolve(process.cwd(), 'static/player/ast-embed.js');
  const code = fs.readFileSync(sdkPath, 'utf8');
  const gzBytes = zlib.gzipSync(Buffer.from(code, 'utf8'), { level: 9 }).length;

  const registry = new Map<string, any>();
  const windowListeners = new Map<string, Array<(ev: any) => void>>();
  const postedMessages: Array<{ payload: any; targetOrigin: string }> = [];

  const mockWindow: any = {
    location: {
      href: 'https://school.example.org/lesson/1',
      origin: 'https://school.example.org',
    },
    addEventListener(type: string, fn: (ev: any) => void) {
      const list = windowListeners.get(type) || [];
      list.push(fn);
      windowListeners.set(type, list);
    },
    removeEventListener(type: string, fn: (ev: any) => void) {
      const list = windowListeners.get(type) || [];
      windowListeners.set(type, list.filter((f) => f !== fn));
    },
    dispatchMessage(ev: any) {
      const list = windowListeners.get('message') || [];
      for (const fn of list) fn(ev);
    },
  };

  const mockDocument: any = {
    currentScript: { src: 'https://cdn.wwwebucation.org/player/ast-embed.js' },
    createElement(tag: string) {
      const el = new FakeElement(tag);
      if (tag.toLowerCase() === 'iframe') {
        el.contentWindow = {
          postMessage(payload: any, targetOrigin: string) {
            postedMessages.push({ payload, targetOrigin });
          },
        };
      }
      return el;
    },
  };

  const sandbox: any = {
    window: mockWindow,
    globalThis: mockWindow,
    document: mockDocument,
    HTMLElement: FakeElement,
    CustomEvent: FakeEvent,
    URL,
    setTimeout,
    clearTimeout,
    customElements: {
      define(name: string, ctor: any) {
        registry.set(name, ctor);
      },
      get(name: string) {
        return registry.get(name);
      },
    },
  };
  mockWindow.document = mockDocument;
  mockWindow.customElements = sandbox.customElements;
  mockWindow.HTMLElement = FakeElement;
  mockWindow.CustomEvent = FakeEvent;
  mockWindow.URL = URL;

  vm.runInNewContext(code, sandbox);

  // 1. Both <ast-player> and <lumina-player> registered
  assert.ok(registry.has('ast-player'), 'ast-player must be registered');
  assert.ok(registry.has('lumina-player'), 'lumina-player must be registered');
  const LuminaPlayerCtor = registry.get('lumina-player');

  // 2. Poster facade renders 0 iframes on initial mount
  const el = new LuminaPlayerCtor();
  el.setAttribute('src', 'https://cdn.wwwebucation.org/cartridges/electric-circuits.astb');
  el.setAttribute('poster', 'https://cdn.wwwebucation.org/cartridges/electric-circuits.svg');
  el.setAttribute('poster-label', 'Start Circuit Lab');
  el.setAttribute('sandbox', 'allow-scripts allow-top-navigation allow-same-origin');
  el.isConnected = true;
  el.connectedCallback();

  assert.equal(el.isHydrated, false, 'Poster facade must not hydrate iframe on initial mount');
  assert.equal(el.children.length, 1);
  assert.equal(el.children[0].getAttribute('data-lumina-facade'), '1');
  const img = el.children[0].children.find((c: FakeElement) => c.tagName === 'IMG');
  const btn = el.children[0].children.find((c: FakeElement) => c.tagName === 'BUTTON');
  assert.ok(img && img.src.endsWith('electric-circuits.svg'), 'Poster img must render SVG preview');
  assert.ok(btn && btn.textContent.includes('Start Circuit Lab'), 'Poster button must show custom label');

  // 3. Reject javascript: URLs in poster attribute
  const xssEl = new LuminaPlayerCtor();
  xssEl.setAttribute('poster', 'javascript:alert(1)');
  xssEl.setAttribute('lazy', 'click');
  xssEl.connectedCallback();
  const xssImg = xssEl.children[0].children.find((c: FakeElement) => c.tagName === 'IMG');
  assert.equal(xssImg, undefined, 'javascript: poster URL must be rejected');

  // 4. Click hydrates iframe, sanitizes sandbox, emits dual hydrated events
  const events: string[] = [];
  el.addEventListener('lumina-hydrated', () => events.push('lumina-hydrated'));
  el.addEventListener('ast-hydrated', () => events.push('ast-hydrated'));
  el.addEventListener('lumina-ready', () => events.push('lumina-ready'));
  el.addEventListener('ast-ready', () => events.push('ast-ready'));
  el.addEventListener('lumina-checkpoint', () => events.push('lumina-checkpoint'));

  btn.click();
  assert.equal(el.isHydrated, true, 'Click on poster button must hydrate iframe');
  assert.equal(el.children[0].tagName, 'IFRAME');
  assert.equal(
    el.children[0].getAttribute('sandbox'),
    'allow-scripts allow-same-origin',
    'allow-top-navigation must be stripped from iframe sandbox'
  );
  assert.ok(events.includes('lumina-hydrated') && events.includes('ast-hydrated'));

  // 5. Action Tuple v2 builder sanitization
  const built = LuminaPlayerCtor.buildActionTuple({
    seek: 1.5,
    vars: { voltage: 12, __proto__: 999 } as any,
    highlight: 'resistor',
    action: 'play',
    say: 'Voltage set (12V)',
  });
  assert.equal(
    built,
    '(:act :seek 1 :highlight "#resistor" :var "voltage" 12 :action "play" :say "Voltage set (12V)")'
  );

  // 6. Queued dispatchTuple + strict origin check + correlated RPC reply
  const tuplePromise = el.dispatchTuple({ varName: 'voltage', varValue: 9, highlight: '#ammeter' });
  const statePromise = el.getCompactState();
  assert.equal(postedMessages.length, 0, 'Messages before PLAYER_READY must stay queued');

  // Forged origin message must be ignored
  mockWindow.dispatchMessage({
    source: el.children[0].contentWindow,
    origin: 'https://evil.example.net',
    data: { type: 'PLAYER_READY' },
  });
  assert.equal(el.isReady, false, 'Forged origin PLAYER_READY must be rejected');

  // Legitimate origin PLAYER_READY flushes queue with exact targetOrigin
  mockWindow.dispatchMessage({
    source: el.children[0].contentWindow,
    origin: 'https://cdn.wwwebucation.org',
    data: { type: 'PLAYER_READY', version: '2.6.0' },
  });
  assert.equal(el.isReady, true, 'Legitimate PLAYER_READY must mark ready');
  assert.equal(postedMessages.length, 2, 'Queued tuple and state requests must flush on ready');
  assert.equal(postedMessages[0].targetOrigin, 'https://cdn.wwwebucation.org');
  assert.equal(postedMessages[0].payload.type, 'EXEC_ACTION_TUPLE');
  assert.equal(postedMessages[1].payload.type, 'GET_ENGINE_STATE');

  // Reply to both RPC requests
  mockWindow.dispatchMessage({
    source: el.children[0].contentWindow,
    origin: 'https://cdn.wwwebucation.org',
    data: {
      type: 'EXEC_ACTION_RESULT',
      requestId: postedMessages[0].payload.requestId,
      ok: true,
      executedActions: ['var', 'highlight'],
      rejectedSelectors: [],
      rejectedActions: [],
      state: { id: 'electric-circuits', vars: { voltage: 9 } },
    },
  });
  mockWindow.dispatchMessage({
    source: el.children[0].contentWindow,
    origin: 'https://cdn.wwwebucation.org',
    data: {
      type: 'ENGINE_STATE_RESPONSE',
      requestId: postedMessages[1].payload.requestId,
      state: { id: 'electric-circuits', progress: 0.25, vars: { voltage: 9 } },
    },
  });
  mockWindow.dispatchMessage({
    source: el.children[0].contentWindow,
    origin: 'https://cdn.wwwebucation.org',
    data: { type: 'CHECKPOINT_ANSWERED', index: 0, isCorrect: true },
  });

  const tupleRes = await tuplePromise;
  const stateRes = await statePromise;
  assert.equal(tupleRes.ok, true);
  assert.deepEqual(tupleRes.executedActions, ['var', 'highlight']);
  assert.equal(stateRes.id, 'electric-circuits');
  assert.equal(stateRes.vars.voltage, 9);
  assert.ok(events.includes('lumina-ready') && events.includes('ast-ready'));
  assert.ok(events.includes('lumina-checkpoint'));

  // 7. Standalone budget check
  assert.ok(gzBytes < 6500, `Unminified Embed SDK gzipped size (${gzBytes} B) exceeded 6.5 KiB ceiling`);
  const distPath = path.resolve(process.cwd(), 'dist/player/ast-embed.js');
  let distGzLabel = '';
  if (fs.existsSync(distPath)) {
    const distGz = zlib.gzipSync(fs.readFileSync(distPath), { level: 9 }).length;
    assert.ok(distGz < 4608, `Minified dist Embed SDK gzipped size (${distGz} B) exceeded 4.5 KiB ceiling`);
    distGzLabel = `, dist minified ${(distGz / 1024).toFixed(2)} KiB gz`;
  }

  el.disconnectedCallback();
  xssEl.disconnectedCallback();

  console.log(`✅ ALL LUMINA EMBED SDK PHASE 1 TESTS PASSED (static ${(gzBytes / 1024).toFixed(2)} KiB gz${distGzLabel})`);
  process.exit(0);
}

run().catch((err) => {
  console.error('❌ Embed SDK test failed:', err);
  process.exit(1);
});
