/**
 * static/player/ast-local-store.js
 *
 * Zero-Dependency Native IndexedDB Local Store & Unified Reusable Asset Vault
 * for AST Vector Player & Standalone VM.
 * Shares EdgeLearningEngineDB (version 9) object stores (`app_state`, `cartridges_vault`,
 * `assets_vault`, `swf_headers`) with zero localStorage / sessionStorage or external deps.
 */
(function (global) {
  'use strict';

  const DB_NAME = 'EdgeLearningEngineDB';
  const DB_VERSION = 9;
  const STORE_APP_STATE = 'app_state';
  const STORE_CARTRIDGES_VAULT = 'cartridges_vault';
  const STORE_ASSETS_VAULT = 'assets_vault';
  const STORE_SWF_HEADERS = 'swf_headers';
  const BROADCAST_CHANNEL_NAME = 'stj_local_state_channel';

  const VALID_ASSET_KINDS = Object.freeze({ shape: 1, sound: 1, skill: 1, clip: 1 });
  const MAX_ASSET_BYTES = 2 * 1024 * 1024; // 2 MiB safety cap per reusable asset
  const SAFE_SVG_TAGS = Object.freeze({
    g: 1, path: 1, circle: 1, ellipse: 1, rect: 1, line: 1, polyline: 1, polygon: 1,
    text: 1, tspan: 1, use: 1, symbol: 1, defs: 1,
    lineargradient: 1, radialgradient: 1, stop: 1, pattern: 1, clippath: 1, mask: 1,
    filter: 1, fegaussianblur: 1, fedropshadow: 1, feoffset: 1, fecolormatrix: 1,
    feblend: 1, fecomposite: 1, femerge: 1, femergenode: 1, feflood: 1
  });
  const ALLOWED_SVG_TAG_CASE = Object.freeze({
    lineargradient: 'linearGradient',
    radialgradient: 'radialGradient',
    clippath: 'clipPath',
    fegaussianblur: 'feGaussianBlur',
    fedropshadow: 'feDropShadow',
    feoffset: 'feOffset',
    fecolormatrix: 'feColorMatrix',
    feblend: 'feBlend',
    fecomposite: 'feComposite',
    femerge: 'feMerge',
    femergenode: 'feMergeNode',
    feflood: 'feFlood'
  });

  const memoryCache = new Map();
  const assetMemoryCache = new Map();
  const cartridgeMemoryCache = new Map();
  let dbPromise = null;
  let broadcastChannel = null;
  let readyResolved = false;

  // Compact pure-JS SHA-256 (FIPS 180-4) so content hashing is 100% deterministic
  // across Node, offline HTTP contexts, and browsers with zero external dependencies.
  const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str || ''));
    }
    const s = unescape(encodeURIComponent(String(str || '')));
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  function sha256BytesSync(inputBytes) {
    const bytes = inputBytes instanceof Uint8Array ? inputBytes : utf8ToBytes(inputBytes);
    const bitLen = bytes.length * 8;
    const padLen = ((bytes.length + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(padLen);
    buf.set(bytes, 0);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(padLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
        const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const hs = [h0, h1, h2, h3, h4, h5, h6, h7];
    let hex = '';
    for (let i = 0; i < 8; i++) hex += hs[i].toString(16).padStart(8, '0');
    return hex;
  }

  function normalizeAssetId(rawId) {
    if (!rawId) return '';
    let s = String(rawId).trim();
    if (s.toLowerCase().startsWith('vault:')) s = s.slice(6);
    s = s.toLowerCase().replace(/[^a-z0-9._:-]+/g, '-').replace(/^-+|-+$/g, '');
    return s.slice(0, 96);
  }

  function sanitizeSvgMarkup(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';

    if (typeof DOMParser !== 'undefined' && typeof XMLSerializer !== 'undefined') {
      try {
        const doc = new DOMParser().parseFromString(s, 'image/svg+xml');
        const root = doc.documentElement;
        if (!root || String(root.nodeName || '').toLowerCase() === 'parsererror') return '';

        const blocked = root.querySelectorAll('script, foreignObject, iframe');
        blocked.forEach((n) => n.parentNode && n.parentNode.removeChild(n));

        const all = root.querySelectorAll('*');
        all.forEach((el) => {
          const attrs = Array.from(el.attributes || []);
          attrs.forEach((attr) => {
            const name = String(attr.name || '');
            const lower = name.toLowerCase();
            const value = String(attr.value || '').trim();
            const valueLower = value.toLowerCase();

            if (lower.startsWith('on')) {
              el.removeAttribute(name);
              return;
            }

            if (lower === 'href' || lower === 'xlink:href') {
              if (
                valueLower.startsWith('javascript:') ||
                valueLower.startsWith('data:') ||
                valueLower.startsWith('vbscript:')
              ) {
                el.removeAttribute(name);
              }
            }
          });
        });

        return new XMLSerializer().serializeToString(root).trim();
      } catch (_) {
        // Fallback to conservative regex-based stripping below.
      }
    }

    let prev = '';
    let guard = 0;
    while (s !== prev && guard++ < 10) {
      prev = s;
      s = s.replace(/<script\b[\s\S]*?<\/script(?:\s+[^>]*)?>/gi, '');
      s = s.replace(/<foreignObject\b[\s\S]*?<\/foreignObject(?:\s+[^>]*)?>/gi, '');
      s = s.replace(/<iframe\b[\s\S]*?<\/iframe(?:\s+[^>]*)?>/gi, '');
      s = s.replace(/\bon/gi, 'x-on');
      s = s.replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '');
      s = s.replace(/(?:href|xlink:href)\s*=\s*(?:"\s*data:\s*text\/html[^"]*"|'\s*data:\s*text\/html[^']*')/gi, '');
    }
    s = s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return s.trim();
  }

  function unescapeXmlEntities(str) {
    return String(str || '')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&amp;/g, '&');
  }

  /**
   * Parses sanitized SVG markup into safe ASTShapePrimitives descriptor trees
   * ({ tag, attrs, text, children }) without using innerHTML.
   */
  function parseSafeSvgToNodes(markup) {
    const clean = sanitizeSvgMarkup(markup);
    if (!clean) return [];
    const rootChildren = [];
    const stack = [{ children: rootChildren }];
    const tokenRe = /<!--[\s\S]*?-->|<\/([a-zA-Z][a-zA-Z0-9:-]*)\s*>|<([a-zA-Z][a-zA-Z0-9:-]*)(\s*\/?)>|([^<]+)/g;
    const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let m;
    while ((m = tokenRe.exec(clean)) !== null) {
      if (m[0].startsWith('<!--')) continue;
      if (m[1]) {
        const closeLower = m[1].toLowerCase();
        for (let i = stack.length - 1; i >= 1; i--) {
          if (stack[i].lower === closeLower) {
            stack.length = i;
            break;
          }
        }
        continue;
      }
      if (m[2]) {
        const lower = m[2].toLowerCase();
        const selfClosing = m[3] && m[3].indexOf('/') !== -1;
        if (!SAFE_SVG_TAGS[lower]) {
          if (!selfClosing) stack.push({ lower, skip: true, children: [] });
          continue;
        }
        const parent = stack[stack.length - 1];
        if (parent.skip) {
          if (!selfClosing) stack.push({ lower, skip: true, children: [] });
          continue;
        }
        const tag = ALLOWED_SVG_TAG_CASE[lower] || lower;
        const attrs = {};
        const openTagText = m[0];
        const attrSource = openTagText
          .replace(/^<[a-zA-Z][a-zA-Z0-9:-]*/, '')
          .replace(/\/?>$/, '');
        if (attrSource) {
          let am;
          attrRe.lastIndex = 0;
          while ((am = attrRe.exec(attrSource)) !== null) {
            const k = am[1];
            const kl = k.toLowerCase();
            if (kl.startsWith('on')) continue;
            const rawVal = am[2] !== undefined ? am[2] : (am[3] !== undefined ? am[3] : (am[4] !== undefined ? am[4] : ''));
            const val = unescapeXmlEntities(rawVal);
            if ((kl === 'href' || kl === 'xlink:href') && /^\s*(javascript:|data:\s*text\/html)/i.test(val)) {
              continue;
            }
            attrs[k] = val;
          }
        }
        const node = { tag, attrs, children: [] };
        parent.children.push(node);
        if (!selfClosing) {
          stack.push({ lower, skip: false, node, children: node.children });
        }
        continue;
      }
      if (m[4]) {
        const parent = stack[stack.length - 1];
        if (!parent.skip && parent.node) {
          const txt = unescapeXmlEntities(m[4]);
          if (txt.trim()) {
            parent.node.text = (parent.node.text || '') + txt;
          }
        }
      }
    }
    return rootChildren;
  }

  function computeAssetHash(kind, payload, defsMarkup) {
    return sha256BytesSync(String(kind || '') + '\n' + String(payload || '') + '\n' + String(defsMarkup || ''));
  }

  function initBroadcast() {
    if (broadcastChannel || typeof BroadcastChannel === 'undefined') return;
    try {
      broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      broadcastChannel.onmessage = function (ev) {
        const data = ev && ev.data;
        if (!data) return;
        if (data.type === 'vault_asset' && typeof data.id === 'string') {
          if (!data.record) {
            assetMemoryCache.delete(data.id);
          } else {
            assetMemoryCache.set(data.id, data.record);
          }
          if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            global.dispatchEvent(new CustomEvent('ast_vault_asset_changed', {
              detail: { id: data.id, record: data.record || null }
            }));
          }
          return;
        }
        if (typeof data.key !== 'string') return;
        if (data.value === null || data.value === undefined) {
          memoryCache.delete(data.key);
        } else {
          memoryCache.set(data.key, String(data.value));
        }
        if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
          global.dispatchEvent(new CustomEvent('stj_local_state_changed', {
            detail: { key: data.key, value: data.value === undefined ? null : data.value }
          }));
        }
      };
    } catch (_) {
      broadcastChannel = null;
    }
  }

  function ensureSchemaStores(db) {
    if (!db.objectStoreNames.contains('manifests')) {
      db.createObjectStore('manifests', { keyPath: 'meta.domainId' });
    }
    if (!db.objectStoreNames.contains('student_progress')) {
      const progStore = db.createObjectStore('student_progress', { autoIncrement: true });
      progStore.createIndex('cohortCode', 'cohortCode', { unique: false });
      progStore.createIndex('topicId', 'topicId', { unique: false });
    }
    if (!db.objectStoreNames.contains('vfs_views')) {
      db.createObjectStore('vfs_views', { keyPath: 'path' });
    }
    if (!db.objectStoreNames.contains('dynamic_adapters')) {
      db.createObjectStore('dynamic_adapters', { keyPath: 'topicKey' });
    }
    if (!db.objectStoreNames.contains('ast_bank')) {
      const astStore = db.createObjectStore('ast_bank', { autoIncrement: true, keyPath: 'id' });
      astStore.createIndex('topicKey', 'topicKey', { unique: false });
    }
    if (!db.objectStoreNames.contains('lessons')) {
      db.createObjectStore('lessons', { keyPath: 'key' });
    }
    if (!db.objectStoreNames.contains(STORE_CARTRIDGES_VAULT)) {
      const cartStore = db.createObjectStore(STORE_CARTRIDGES_VAULT, { keyPath: 'id' });
      cartStore.createIndex('category', 'category', { unique: false });
      cartStore.createIndex('stage', 'stage', { unique: false });
      cartStore.createIndex('source', 'source', { unique: false });
      cartStore.createIndex('updatedAt', 'updatedAt', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_APP_STATE)) {
      db.createObjectStore(STORE_APP_STATE, { keyPath: 'key' });
    }
    if (!db.objectStoreNames.contains('curriculum_packs')) {
      db.createObjectStore('curriculum_packs', { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains('fs_handles')) {
      db.createObjectStore('fs_handles', { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains(STORE_SWF_HEADERS)) {
      const swfStore = db.createObjectStore(STORE_SWF_HEADERS, { keyPath: 'id' });
      swfStore.createIndex('verdict', 'verdict', { unique: false });
      swfStore.createIndex('swfVersion', 'swfVersion', { unique: false });
      swfStore.createIndex('upgradeStatus', 'upgradeStatus', { unique: false });
      swfStore.createIndex('updatedAt', 'updatedAt', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
      const assetStore = db.createObjectStore(STORE_ASSETS_VAULT, { keyPath: 'id' });
      assetStore.createIndex('kind', 'kind', { unique: false });
      assetStore.createIndex('sha256', 'sha256', { unique: false });
      assetStore.createIndex('sourceId', 'sourceId', { unique: false });
      assetStore.createIndex('updatedAt', 'updatedAt', { unique: false });
    }
  }

  function openDatabase() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === 'undefined') {
      return Promise.resolve(null);
    }

    dbPromise = new Promise(function (resolve) {
      let settled = false;
      const done = function (val) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (!val) dbPromise = null;
        resolve(val);
      };
      const timer = setTimeout(function () { done(null); }, 1500);
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function () {
          ensureSchemaStores(req.result);
        };
        req.onblocked = function () { done(null); };
        req.onsuccess = function () {
          const db = req.result;
          db.onversionchange = function () {
            try { db.close(); } catch (_) {}
            dbPromise = null;
          };
          done(db);
        };
        req.onerror = function () { done(null); };
      } catch (_) {
        done(null);
      }
    });

    return dbPromise;
  }

  async function hydrateFromIndexedDB() {
    initBroadcast();
    const db = await openDatabase();
    if (!db) {
      readyResolved = true;
      return;
    }

    try {
      if (db.objectStoreNames.contains(STORE_APP_STATE)) {
        await new Promise(function (resolve) {
          const tx = db.transaction(STORE_APP_STATE, 'readonly');
          const req = tx.objectStore(STORE_APP_STATE).getAll();
          req.onsuccess = function () {
            const rows = Array.isArray(req.result) ? req.result : [];
            for (let i = 0; i < rows.length; i++) {
              const r = rows[i];
              if (r && typeof r.key === 'string' && typeof r.value === 'string') {
                if (!memoryCache.has(r.key)) {
                  memoryCache.set(r.key, r.value);
                }
              }
            }
            resolve();
          };
          req.onerror = function () { resolve(); };
        });
      }
      if (db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
        await new Promise(function (resolve) {
          const tx = db.transaction(STORE_ASSETS_VAULT, 'readonly');
          const req = tx.objectStore(STORE_ASSETS_VAULT).getAll();
          req.onsuccess = function () {
            const rows = Array.isArray(req.result) ? req.result : [];
            for (let i = 0; i < rows.length; i++) {
              const a = rows[i];
              if (a && typeof a.id === 'string' && !assetMemoryCache.has(a.id)) {
                assetMemoryCache.set(a.id, a);
              }
            }
            resolve();
          };
          req.onerror = function () { resolve(); };
        });
      }
    } catch (_) {}

    readyResolved = true;
    if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      global.dispatchEvent(new CustomEvent('ast_local_store_ready'));
    }
  }

  function registerVaultShapePrimitive(asset, primitivesApi) {
    const api = primitivesApi || global.ASTShapePrimitives || (typeof window !== 'undefined' ? window.ASTShapePrimitives : null);
    if (!api || typeof api.register !== 'function' || !asset || asset.kind !== 'shape') return false;
    const cleanId = normalizeAssetId(asset.id);
    if (!cleanId) return false;
    const parsedNodes = parseSafeSvgToNodes(asset.payload);
    if (parsedNodes.length === 0) return false;

    const cloneNodes = (list) => list.map((n) => ({
      tag: n.tag,
      attrs: n.attrs ? Object.assign({}, n.attrs) : {},
      ...(n.text !== undefined ? { text: n.text } : {}),
      ...(Array.isArray(n.children) && n.children.length ? { children: cloneNodes(n.children) } : {})
    }));

    return api.register('vault:' + cleanId, {
      category: 'vault',
      origin: 'top-left',
      description: asset.label || ('Vault symbol: ' + cleanId),
      defaults: { fill: '', stroke: '' },
      build(spec, pid) {
        const nodes = cloneNodes(parsedNodes);
        if (pid || (spec && (spec.fill || spec.stroke))) {
          const wrapAttrs = {};
          if (pid) wrapAttrs.id = pid + '-body';
          if (spec && spec.fill) wrapAttrs.fill = String(spec.fill);
          if (spec && spec.stroke) wrapAttrs.stroke = String(spec.stroke);
          return [{ tag: 'g', attrs: wrapAttrs, children: nodes }];
        }
        return nodes;
      }
    });
  }

  function registerVaultSkill(asset, gesturesApi) {
    if (!asset || asset.kind !== 'skill' || !asset.payload) return false;
    const cleanId = normalizeAssetId(asset.id);
    if (!cleanId) return false;
    const target = gesturesApi || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null);
    if (!target || typeof target.registerSkillsAst !== 'function') return false;

    const raw = String(asset.payload).trim();
    if (!raw) return false;
    // Wrap single (:skill ...) form in (:skills ...) and also register a vault:<id> alias
    const baseWrapped = /^\(\s*:skills\b/i.test(raw) ? raw : '(:skills ' + raw + ')';
    target.registerSkillsAst(baseWrapped);
    const aliasRaw = raw.replace(/(:id\s+")([^"]+)(")/, '$1vault:' + cleanId + '$3');
    if (aliasRaw !== raw) {
      const aliasWrapped = /^\(\s*:skills\b/i.test(aliasRaw) ? aliasRaw : '(:skills ' + aliasRaw + ')';
      target.registerSkillsAst(aliasWrapped);
    }
    return true;
  }

  function collectVaultRefsFromScene(scene) {
    const shapes = new Set();
    const sounds = new Set();
    const skills = new Set();
    const all = new Set();
    const addRef = (bucket, raw) => {
      if (typeof raw !== 'string') return;
      const trimmed = raw.trim();
      if (!trimmed.toLowerCase().startsWith('vault:')) return;
      const id = normalizeAssetId(trimmed);
      if (!id) return;
      bucket.add(id);
      all.add(id);
    };

    if (!scene || typeof scene !== 'object') {
      return { shapes: [], sounds: [], skills: [], all: [] };
    }

    if (Array.isArray(scene.shapes)) {
      for (let i = 0; i < scene.shapes.length; i++) {
        const s = scene.shapes[i];
        if (s && s.kind) addRef(shapes, s.kind);
      }
    }
    if (typeof scene.svgText === 'string' && scene.svgText.includes('vault:')) {
      const rePrim = /data-primitive\s*=\s*["'](vault:[^"']+)["']/gi;
      let m;
      while ((m = rePrim.exec(scene.svgText)) !== null) addRef(shapes, m[1]);
    }
    if (Array.isArray(scene.skills)) {
      for (let i = 0; i < scene.skills.length; i++) {
        const sk = scene.skills[i];
        if (sk && (sk.id || sk.name)) addRef(skills, sk.id || sk.name);
      }
    }
    if (Array.isArray(scene.gestures)) {
      for (let i = 0; i < scene.gestures.length; i++) {
        const g = scene.gestures[i];
        if (!g) continue;
        if (g.tone) addRef(sounds, g.tone);
        if (g.hoverTone) addRef(sounds, g.hoverTone);
        if (g.dropTone) addRef(sounds, g.dropTone);
        if (g.missTone) addRef(sounds, g.missTone);
      }
    }
    if (Array.isArray(scene.scripts)) {
      const reVaultCall = /['"](vault:[a-zA-Z0-9._:-]+)['"]/g;
      for (let i = 0; i < scene.scripts.length; i++) {
        const code = typeof scene.scripts[i] === 'string' ? scene.scripts[i] : (scene.scripts[i] && scene.scripts[i].code) || '';
        if (!code.includes('vault:')) continue;
        let m;
        reVaultCall.lastIndex = 0;
        while ((m = reVaultCall.exec(code)) !== null) addRef(sounds, m[1]);
      }
    }
    if (Array.isArray(scene.vaultDeps)) {
      for (let i = 0; i < scene.vaultDeps.length; i++) {
        const id = normalizeAssetId(scene.vaultDeps[i]);
        if (id) all.add(id);
      }
    }

    return {
      shapes: Array.from(shapes),
      sounds: Array.from(sounds),
      skills: Array.from(skills),
      all: Array.from(all)
    };
  }

  const readyPromise = hydrateFromIndexedDB();

  const ASTLocalStore = {
    DB_NAME,
    DB_VERSION,
    STORE_APP_STATE,
    STORE_CARTRIDGES_VAULT,
    STORE_ASSETS_VAULT,
    ready: readyPromise,

    isReady: function () {
      return readyResolved;
    },

    normalizeAssetId,
    sanitizeSvgMarkup,
    parseSafeSvgToNodes,
    sha256Hex: sha256BytesSync,
    computeAssetHash,
    collectVaultRefsFromScene,
    registerVaultShapePrimitive,
    registerVaultSkill,

    getItem: function (key) {
      if (!key) return null;
      return memoryCache.has(key) ? memoryCache.get(key) : null;
    },

    setItem: function (key, value) {
      if (!key) return;
      const str = String(value);
      memoryCache.set(key, str);

      openDatabase().then(function (db) {
        if (!db || !db.objectStoreNames.contains(STORE_APP_STATE)) return;
        try {
          const tx = db.transaction(STORE_APP_STATE, 'readwrite');
          tx.objectStore(STORE_APP_STATE).put({
            key: key,
            value: str,
            updatedAt: Date.now()
          });
        } catch (_) {}
      });

      initBroadcast();
      if (broadcastChannel) {
        try {
          broadcastChannel.postMessage({ key: key, value: str });
        } catch (_) {}
      }
    },

    removeItem: function (key) {
      if (!key) return;
      memoryCache.delete(key);

      openDatabase().then(function (db) {
        if (!db || !db.objectStoreNames.contains(STORE_APP_STATE)) return;
        try {
          const tx = db.transaction(STORE_APP_STATE, 'readwrite');
          tx.objectStore(STORE_APP_STATE).delete(key);
        } catch (_) {}
      });

      initBroadcast();
      if (broadcastChannel) {
        try {
          broadcastChannel.postMessage({ key: key, value: null });
        } catch (_) {}
      }
    },

    // --- Cartridge Vault ---

    getVaultCartridge: async function (id) {
      if (!id) return null;
      const key = String(id).trim();
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_CARTRIDGES_VAULT)) {
        const hit = await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readonly');
            const req = tx.objectStore(STORE_CARTRIDGES_VAULT).get(key);
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { resolve(null); };
          } catch (_) {
            resolve(null);
          }
        });
        if (hit) {
          cartridgeMemoryCache.set(key, hit);
          return hit;
        }
      }
      return cartridgeMemoryCache.has(key) ? cartridgeMemoryCache.get(key) : null;
    },

    getVaultCartridgeSync: function (id) {
      if (!id) return null;
      const key = String(id).trim();
      return cartridgeMemoryCache.has(key) ? cartridgeMemoryCache.get(key) : null;
    },

    getVaultCartridges: async function () {
      const merged = new Map(cartridgeMemoryCache);
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_CARTRIDGES_VAULT)) {
        const rows = await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readonly');
            const req = tx.objectStore(STORE_CARTRIDGES_VAULT).getAll();
            req.onsuccess = function () { resolve(Array.isArray(req.result) ? req.result : []); };
            req.onerror = function () { resolve([]); };
          } catch (_) {
            resolve([]);
          }
        });
        for (let i = 0; i < rows.length; i++) {
          if (rows[i] && rows[i].id) {
            merged.set(rows[i].id, rows[i]);
            cartridgeMemoryCache.set(rows[i].id, rows[i]);
          }
        }
      }
      return Array.from(merged.values());
    },

    putVaultCartridge: async function (item) {
      if (!item || !item.id) return null;
      const key = String(item.id).trim();
      const record = Object.assign({}, item, { id: key, updatedAt: item.updatedAt || Date.now() });
      cartridgeMemoryCache.set(key, record);
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_CARTRIDGES_VAULT)) {
        await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readwrite');
            const req = tx.objectStore(STORE_CARTRIDGES_VAULT).put(record);
            req.onsuccess = function () { resolve(); };
            req.onerror = function () { resolve(); };
          } catch (_) {
            resolve();
          }
        });
      }
      return record;
    },

    // --- Unified Reusable Asset Vault (Shapes, Sounds, Skills, Clips) ---

    putVaultAsset: async function (input) {
      if (!input || !input.id) throw new Error('Asset requires an id');
      const id = normalizeAssetId(input.id);
      if (!id) throw new Error('Invalid asset id');
      const kind = String(input.kind || 'shape').trim().toLowerCase();
      if (!VALID_ASSET_KINDS[kind]) throw new Error('Unsupported asset kind: ' + kind);

      const rawPayload = String(input.payload || '');
      const payload = kind === 'shape' ? sanitizeSvgMarkup(rawPayload) : rawPayload.trim();
      const defsMarkup = input.defsMarkup ? sanitizeSvgMarkup(input.defsMarkup) : '';
      const bytes = utf8ToBytes(payload).length + utf8ToBytes(defsMarkup).length;
      if (bytes === 0) throw new Error('Asset payload cannot be empty');
      if (bytes > MAX_ASSET_BYTES) throw new Error('Asset exceeds 2 MiB size limit');

      const sha256 = computeAssetHash(kind, payload, defsMarkup);
      const now = Date.now();
      const existing = assetMemoryCache.get(id);
      const record = {
        id,
        kind,
        label: input.label ? String(input.label).slice(0, 120) : id,
        sha256,
        payload,
        ...(defsMarkup ? { defsMarkup } : {}),
        ...(input.viewBox ? { viewBox: String(input.viewBox).slice(0, 64) } : {}),
        ...(Array.isArray(input.deps) && input.deps.length
          ? { deps: input.deps.map(normalizeAssetId).filter(Boolean) }
          : {}),
        bytes,
        ...(input.sourceId ? { sourceId: String(input.sourceId).slice(0, 96) } : {}),
        ...(Array.isArray(input.tags) && input.tags.length
          ? { tags: input.tags.map((t) => String(t).trim().slice(0, 32)).filter(Boolean) }
          : {}),
        createdAt: (existing && existing.createdAt) || input.createdAt || now,
        updatedAt: now
      };

      assetMemoryCache.set(id, record);
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
        await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_ASSETS_VAULT, 'readwrite');
            const req = tx.objectStore(STORE_ASSETS_VAULT).put(record);
            req.onsuccess = function () { resolve(); };
            req.onerror = function () { resolve(); };
          } catch (_) {
            resolve();
          }
        });
      }

      initBroadcast();
      if (broadcastChannel) {
        try {
          broadcastChannel.postMessage({ type: 'vault_asset', id, record });
        } catch (_) {}
      }
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('ast_vault_asset_changed', { detail: { id, record } }));
      }
      return record;
    },

    getVaultAssetSync: function (id) {
      const cleanId = normalizeAssetId(id);
      if (!cleanId) return null;
      return assetMemoryCache.has(cleanId) ? assetMemoryCache.get(cleanId) : null;
    },

    getVaultAsset: async function (id) {
      const cleanId = normalizeAssetId(id);
      if (!cleanId) return null;
      if (assetMemoryCache.has(cleanId)) return assetMemoryCache.get(cleanId);
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
        const hit = await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_ASSETS_VAULT, 'readonly');
            const req = tx.objectStore(STORE_ASSETS_VAULT).get(cleanId);
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { resolve(null); };
          } catch (_) {
            resolve(null);
          }
        });
        if (hit) {
          assetMemoryCache.set(cleanId, hit);
          return hit;
        }
      }
      return null;
    },

    listVaultAssets: async function (kind) {
      const filterKind = kind ? String(kind).trim().toLowerCase() : '';
      const merged = new Map();
      for (const [k, v] of assetMemoryCache.entries()) {
        if (!filterKind || v.kind === filterKind) merged.set(k, v);
      }
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
        const rows = await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_ASSETS_VAULT, 'readonly');
            const store = tx.objectStore(STORE_ASSETS_VAULT);
            const req = filterKind && store.indexNames.contains('kind')
              ? store.index('kind').getAll(filterKind)
              : store.getAll();
            req.onsuccess = function () { resolve(Array.isArray(req.result) ? req.result : []); };
            req.onerror = function () { resolve([]); };
          } catch (_) {
            resolve([]);
          }
        });
        for (let i = 0; i < rows.length; i++) {
          const a = rows[i];
          if (a && a.id) {
            assetMemoryCache.set(a.id, a);
            if (!filterKind || a.kind === filterKind) merged.set(a.id, a);
          }
        }
      }
      return Array.from(merged.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    },

    deleteVaultAsset: async function (id) {
      const cleanId = normalizeAssetId(id);
      if (!cleanId) return;
      assetMemoryCache.delete(cleanId);
      const db = await openDatabase();
      if (db && db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
        await new Promise(function (resolve) {
          try {
            const tx = db.transaction(STORE_ASSETS_VAULT, 'readwrite');
            const req = tx.objectStore(STORE_ASSETS_VAULT).delete(cleanId);
            req.onsuccess = function () { resolve(); };
            req.onerror = function () { resolve(); };
          } catch (_) {
            resolve();
          }
        });
      }
      initBroadcast();
      if (broadcastChannel) {
        try {
          broadcastChannel.postMessage({ type: 'vault_asset', id: cleanId, record: null });
        } catch (_) {}
      }
    },

    clearMemoryCaches: function () {
      assetMemoryCache.clear();
      cartridgeMemoryCache.clear();
    },

    hydrateVaultAssetsSync: function (scene, opts) {
      const refs = collectVaultRefsFromScene(scene);
      const hydrated = [];
      const missing = [];
      const defsChunks = [];
      const seenDefs = new Set();
      const primApi = opts && opts.primitivesApi;
      const gestApi = opts && opts.gesturesApi;

      for (let i = 0; i < refs.all.length; i++) {
        const id = refs.all[i];
        const asset = ASTLocalStore.getVaultAssetSync(id);
        if (!asset) {
          missing.push(id);
          continue;
        }
        if (asset.kind === 'shape') {
          registerVaultShapePrimitive(asset, primApi);
          if (asset.defsMarkup && !seenDefs.has(id)) {
            seenDefs.add(id);
            defsChunks.push({ id, markup: asset.defsMarkup });
          }
        } else if (asset.kind === 'skill') {
          registerVaultSkill(asset, gestApi);
        }
        hydrated.push(asset);
      }
      return { hydrated, missing, defsChunks };
    },

    hydrateVaultAssetsForScene: async function (scene, opts) {
      const refs = collectVaultRefsFromScene(scene);
      const hydrated = [];
      const missing = [];
      const defsChunks = [];
      const seenDefs = new Set();
      const primApi = opts && opts.primitivesApi;
      const gestApi = opts && opts.gesturesApi;

      for (let i = 0; i < refs.all.length; i++) {
        const id = refs.all[i];
        const asset = await ASTLocalStore.getVaultAsset(id);
        if (!asset) {
          missing.push(id);
          continue;
        }
        if (asset.kind === 'shape') {
          registerVaultShapePrimitive(asset, primApi);
          if (asset.defsMarkup && !seenDefs.has(id)) {
            seenDefs.add(id);
            defsChunks.push({ id, markup: asset.defsMarkup });
          }
        } else if (asset.kind === 'skill') {
          registerVaultSkill(asset, gestApi);
        }
        hydrated.push(asset);
      }
      return { hydrated, missing, defsChunks };
    },

    exportVaultBundleForScene: async function (scene) {
      const refs = collectVaultRefsFromScene(scene);
      const queue = refs.all.slice();
      const visited = new Set();
      const assets = [];
      const missing = [];

      while (queue.length > 0) {
        const id = queue.shift();
        if (!id || visited.has(id)) continue;
        visited.add(id);
        const asset = await ASTLocalStore.getVaultAsset(id);
        if (!asset) {
          missing.push(id);
          continue;
        }
        assets.push(asset);
        if (Array.isArray(asset.deps)) {
          for (let i = 0; i < asset.deps.length; i++) {
            const depId = normalizeAssetId(asset.deps[i]);
            if (depId && !visited.has(depId)) queue.push(depId);
          }
        }
      }

      return {
        format: 'lumina-vault-bundle-v1',
        exportedAt: Date.now(),
        assets,
        missing
      };
    },

    importVaultBundle: async function (bundle) {
      if (!bundle || !Array.isArray(bundle.assets)) {
        return { imported: 0, rejected: 0 };
      }
      let imported = 0;
      let rejected = 0;
      for (let i = 0; i < bundle.assets.length; i++) {
        const a = bundle.assets[i];
        if (!a || !a.id || !a.kind || !a.payload) {
          rejected++;
          continue;
        }
        const expected = a.sha256 ? String(a.sha256).toLowerCase() : '';
        const cleanPayload = a.kind === 'shape' ? sanitizeSvgMarkup(a.payload) : String(a.payload).trim();
        const cleanDefs = a.defsMarkup ? sanitizeSvgMarkup(a.defsMarkup) : '';
        const actual = computeAssetHash(a.kind, cleanPayload, cleanDefs);
        if (expected && expected !== actual) {
          rejected++;
          continue;
        }
        try {
          await ASTLocalStore.putVaultAsset(a);
          imported++;
        } catch (_) {
          rejected++;
        }
      }
      return { imported, rejected };
    }
  };

  global.ASTLocalStore = ASTLocalStore;
  if (typeof window !== 'undefined') {
    window.ASTLocalStore = ASTLocalStore;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASTLocalStore;
  }
})(typeof window !== 'undefined' ? window : globalThis);
