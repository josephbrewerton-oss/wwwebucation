/**
 * static/player/ast-loader.js
 *
 * St Joseph's AST Vector Media Player — Cartridge Loader & Offline Vault Module
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted verbatim from static/player/ast-engine.js for isolated I/O & security maintenance:
 * - IndexedDB offline cartridge vault (getFromVaultIndexedDb, putIntoVaultIndexedDb)
 * - Scene/preset orchestration & cartridge mounting (loadScene, setPreset, loadSceneData, mountCartridge)
 * - Composes peer modules ASTFileIngest (ast-file-ingest.js) & ASTSvgIntegrity (ast-svg-integrity.js)
 *   onto ASTSceneLoader when loaded so ast-engine.js preserves its full loader contract.
 */

(function (global) {
  'use strict';

  class ASTSceneLoaderMethods {
    async getFromVaultIndexedDb(presetId) {
      if (typeof indexedDB === 'undefined' && (!global.ASTLocalStore || typeof global.ASTLocalStore.getVaultCartridges !== 'function')) {
        return null;
      }
      if (global.ASTLocalStore) {
        try {
          if (typeof global.ASTLocalStore.getVaultCartridge === 'function') {
            const direct = await global.ASTLocalStore.getVaultCartridge(presetId);
            if (direct) return direct;
          } else if (typeof global.ASTLocalStore.getVaultCartridges === 'function') {
            const all = await global.ASTLocalStore.getVaultCartridges();
            const hit = Array.isArray(all) ? all.find(item => item && item.id === presetId) : null;
            if (hit) return hit;
          }
        } catch (_) {}
      }
      if (typeof indexedDB === 'undefined') return null;
      return new Promise((resolve) => {
        let settled = false;
        const done = (val) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(val);
        };
        const timer = setTimeout(() => done(null), 1500);
        try {
          const req = indexedDB.open('EdgeLearningEngineDB', 9);
          req.onerror = () => done(null);
          req.onblocked = () => done(null);
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('cartridges_vault')) {
              db.createObjectStore('cartridges_vault', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('app_state')) {
              db.createObjectStore('app_state', { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains('curriculum_packs')) {
              db.createObjectStore('curriculum_packs', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('fs_handles')) {
              db.createObjectStore('fs_handles', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('swf_headers')) {
              db.createObjectStore('swf_headers', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('assets_vault')) {
              const assetStore = db.createObjectStore('assets_vault', { keyPath: 'id' });
              assetStore.createIndex('kind', 'kind', { unique: false });
              assetStore.createIndex('sha256', 'sha256', { unique: false });
              assetStore.createIndex('sourceId', 'sourceId', { unique: false });
              assetStore.createIndex('updatedAt', 'updatedAt', { unique: false });
            }
          };
          req.onsuccess = () => {
            const db = req.result;
            db.onversionchange = () => { try { db.close(); } catch (_) {} };
            if (!db.objectStoreNames.contains('cartridges_vault')) {
              db.close();
              return done(null);
            }
            const tx = db.transaction('cartridges_vault', 'readonly');
            const store = tx.objectStore('cartridges_vault');
            const getReq = store.get(presetId);
            getReq.onsuccess = () => {
              const res = getReq.result;
              db.close();
              done(res || null);
            };
            getReq.onerror = () => {
              db.close();
              done(null);
            };
          };
        } catch {
          done(null);
        }
      });
    }

    async putIntoVaultIndexedDb(record) {
      if (!record || !record.id) return;
      const payload = { ...record, updatedAt: Date.now() };
      if (global.ASTLocalStore && typeof global.ASTLocalStore.putVaultCartridge === 'function') {
        try {
          await global.ASTLocalStore.putVaultCartridge(payload);
          return;
        } catch (_) {}
      }
      if (typeof indexedDB === 'undefined') return;
      return new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve();
        };
        const timer = setTimeout(done, 1500);
        try {
          const req = indexedDB.open('EdgeLearningEngineDB', 9);
          req.onerror = done;
          req.onblocked = done;
          req.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('cartridges_vault')) {
              db.createObjectStore('cartridges_vault', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('app_state')) {
              db.createObjectStore('app_state', { keyPath: 'key' });
            }
            if (!db.objectStoreNames.contains('curriculum_packs')) {
              db.createObjectStore('curriculum_packs', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('fs_handles')) {
              db.createObjectStore('fs_handles', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('swf_headers')) {
              db.createObjectStore('swf_headers', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('assets_vault')) {
              const assetStore = db.createObjectStore('assets_vault', { keyPath: 'id' });
              assetStore.createIndex('kind', 'kind', { unique: false });
              assetStore.createIndex('sha256', 'sha256', { unique: false });
              assetStore.createIndex('sourceId', 'sourceId', { unique: false });
              assetStore.createIndex('updatedAt', 'updatedAt', { unique: false });
            }
          };
          req.onsuccess = () => {
            const db = req.result;
            db.onversionchange = () => { try { db.close(); } catch (_) {} };
            if (!db.objectStoreNames.contains('cartridges_vault')) {
              db.close();
              return done();
            }
            const tx = db.transaction('cartridges_vault', 'readwrite');
            const store = tx.objectStore('cartridges_vault');
            store.put(payload);
            tx.oncomplete = () => {
              db.close();
              done();
            };
            tx.onerror = () => {
              db.close();
              done();
            };
          };
        } catch {
          done();
        }
      });
    }

    getFromHostOrLocalIndex(presetId) {
      if (!presetId) return null;
      const target = String(presetId).trim();
      const targetLower = target.toLowerCase();
      // 1. Check same-origin host cartridgeStore RAM cache (zero latency, zero IDB race)
      try {
        const lookup =
          (typeof window !== 'undefined' && window.parent && window.parent !== window && typeof window.parent.__AST_CARTRIDGE_VAULT_LOOKUP__ === 'function'
            ? window.parent.__AST_CARTRIDGE_VAULT_LOOKUP__
            : null) ||
          (typeof window !== 'undefined' && typeof window.__AST_CARTRIDGE_VAULT_LOOKUP__ === 'function'
            ? window.__AST_CARTRIDGE_VAULT_LOOKUP__
            : null);
        if (lookup) {
          const hit = lookup(target);
          if (hit && (hit.svgMarkup || hit.svgText || hit.astSource || hit.astText)) {
            return hit;
          }
        }
      } catch (_) {}
      // 2. Check ASTLocalStore compact custom cartridge index (app_state)
      try {
        const store = global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null);
        if (store && typeof store.getItem === 'function') {
          const raw = store.getItem('stj_custom_cartridges_v1');
          if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
              const hit = list.find((c) => c && (c.id === target || String(c.id || '').toLowerCase() === targetLower));
              if (hit && (hit.svgMarkup || hit.svgText || hit.astSource || hit.astText)) {
                return hit;
              }
            }
          }
        }
      } catch (_) {}
      return null;
    }

    _isVaultUrlHint(presetId) {
      try {
        if (typeof window === 'undefined' || !window.location || !window.location.search) return false;
        const p = new URLSearchParams(window.location.search);
        const isVaultFlag = p.get('vault') === '1' || p.get('custom') === '1';
        if (!isVaultFlag) return false;
        const urlPreset = p.get('preset') || p.get('app');
        return !urlPreset || urlPreset === presetId;
      } catch (_) {
        return false;
      }
    }

    async loadScene(presetId, shouldPlay = false, forceReload = false) {
      this.cancelSpeech();
      const normalizedId = (global.ASTSceneRegistry && typeof global.ASTSceneRegistry.normalizeId === 'function')
        ? global.ASTSceneRegistry.normalizeId(presetId)
        : presetId;
      presetId = normalizedId;

      // Custom Cartridge Protection Guard: do not allow a stale boot fallback ('welcome') or duplicate preset lookup
      // to overwrite a custom SWF / Local Vault cartridge just mounted directly via postMessage (LOAD_CUSTOM_CARTRIDGE)
      const hasRenderableContent = this.scene && (this.scene.svgText || (Array.isArray(this.scene.shapes) && this.scene.shapes.length > 0) || this.scene.swfVm || this.scene.swfVmPayload || this.scene.pico8Vm || this.scene.pico8VmPayload || this.scene.bbcVm || this.scene.bbcVmPayload || this.scene.render || this.scene.mount || (this.scene.keyframes && this.scene.keyframes.length));
      if (!forceReload && this._customMountedPresetId && this._mountedSceneId === this._customMountedPresetId && hasRenderableContent) {
        if (presetId === this._customMountedPresetId) {
          if ((shouldPlay || this.isContinuousSim) && !this.isPlaying) {
            this.play();
          }
          return this.scene;
        }
        if (presetId === 'welcome' && (Date.now() - (this._customMountedAt || 0)) < 5000) {
          return this.scene;
        }
      }

      // Deduplication Guard: If this exact preset is already mounted and ready, avoid re-fetching or wiping container
      if (!forceReload && this.activePresetId === presetId && this._mountedSceneId === presetId && hasRenderableContent) {
        if ((shouldPlay || this.isContinuousSim) && !this.isPlaying) {
          this.play();
        } else if (shouldPlay === false && !this.isContinuousSim && this.isPlaying) {
          this.pause();
        }
        return this.scene;
      }

      // In-flight Load Guard: If this exact preset is already being fetched, await the existing promise
      if (!forceReload && this._inFlightLoadPresetId === presetId && this._inFlightLoadPromise) {
        const existingScene = await this._inFlightLoadPromise;
        if ((shouldPlay || this.isContinuousSim) && !this.isPlaying) {
          this.play();
        } else if (shouldPlay === false && !this.isContinuousSim && this.isPlaying) {
          this.pause();
        }
        return existingScene;
      }

      const loadSeq = (this._loadSequence = (this._loadSequence || 0) + 1);
      this._inFlightLoadPresetId = presetId;
      const loadPromise = (async () => {
        // Fast-path for built-in Welcome Simulator (Zero Network Overhead)
        if (presetId === 'welcome') {
          if (typeof global.parseAst !== 'function' && !(typeof window !== 'undefined' && typeof window.parseAst === 'function')) {
            const _llWelcome = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
            if (_llWelcome && typeof _llWelcome.ensureParser === 'function') {
              try { await _llWelcome.ensureParser(); } catch (_) {}
            }
            if (this._loadSequence !== loadSeq) {
              return this.scene;
            }
          }
          if (this._cachedWelcomeScene && !this._cachedWelcomeScene._parsedWithAstParser) {
            this._cachedWelcomeScene = null;
          }
          const welcomeScene = this.getBuiltinWelcomeScene();
          this.activePresetId = 'welcome';
          this.scene = welcomeScene;
          this.durationSec = welcomeScene.duration || 16.0;
          this.progress = 0.0;
          this.lastSpokenIndex = -1;
          this.resetCamera();
          if (this.container) {
            if (typeof this.container.replaceChildren === 'function') this.container.replaceChildren();
            else this.container.textContent = '';
            this.mountSceneAsset(welcomeScene, this.container);
          } else {
            this.resetVars();
          }
          try {
            this.applyBindings(0);
            this.render(0);
          } catch (_) {}
          this.emit('presetchange', {
            preset: 'welcome',
            title: welcomeScene.title,
            stage: welcomeScene.stage,
            duration: this.durationSec,
            has3D: false,
            hasInteractive: true,
            interactive: welcomeScene.interactive,
            keyframes: welcomeScene.keyframes || []
          });
          this.notifyParent({
            type: 'PRESETCHANGE',
            preset: 'welcome',
            title: welcomeScene.title,
            stage: welcomeScene.stage,
            duration: this.durationSec,
            has3D: false,
            hasInteractive: true,
            keyframes: welcomeScene.keyframes || []
          });
          if (shouldPlay) this.play();
          return welcomeScene;
        }

        this.activePresetId = presetId;
        this.progress = 0.0;
        this.lastSpokenIndex = -1;
        this.resetCamera();

        // Clear active collections immediately to prevent race conditions during load
        this.active3DItems = [];
        this.active3DNodes = [];
        this.active3DLines = [];
        this.active3DRings = [];
        this.active3DPolygons = [];
        this.activeBindings = [];
        this._cachedElements = null;
        this._mountedSceneId = null;

        // Note: Do not clear container DOM here; preserve current apparatus until new scene is ready

        let scene = this.sceneCache[presetId];

        if (!scene) {
          let registryScene = (global.ASTSceneRegistry && global.ASTSceneRegistry.get(presetId)) || (global.ASTScenes && global.ASTScenes[presetId]) || {};
          let svgText = registryScene.svgMarkup || registryScene.svgText || '';
          let astText = registryScene.astSource || registryScene.astText || '';
          let astbBase64 = registryScene.astbBase64 || '';
          let parsedAst = null;

          // 1. Check host cartridgeStore RAM cache & IndexedDB Cartridge Vault FIRST (Zero Network Overhead & Zero 404s)
          let offlineVaultFallback = null;
          let officialRegistryRecord = null;
          let isLocalVaultCustom = false;
          let resolvedVaultSource = 'builtin';

          const hostVaultHit = (typeof this.getFromHostOrLocalIndex === 'function'
            ? this.getFromHostOrLocalIndex(presetId)
            : ASTSceneLoaderMethods.prototype.getFromHostOrLocalIndex.call(this, presetId));
          if (hostVaultHit && (hostVaultHit.svgMarkup || hostVaultHit.svgText || hostVaultHit.astSource || hostVaultHit.astText || hostVaultHit.astbBase64)) {
            svgText = hostVaultHit.svgMarkup || hostVaultHit.svgText || svgText;
            astText = hostVaultHit.astSource || hostVaultHit.astText || astText;
            astbBase64 = hostVaultHit.astbBase64 || astbBase64;
            if (!astText && svgText && (svgText.includes('(:scene') || svgText.includes('(:cartridge'))) {
              astText = svgText;
            }
            if (hostVaultHit.source && hostVaultHit.source !== 'builtin') {
              isLocalVaultCustom = true;
              resolvedVaultSource = hostVaultHit.source;
            }
            if (!registryScene.title && hostVaultHit.title) {
              registryScene = { ...registryScene, ...hostVaultHit };
            }
          }

          if (!isLocalVaultCustom) {
            try {
              const reg = await this._loadChecksumRegistry();
              if (reg && reg.cartridges) {
                officialRegistryRecord = reg.cartridges[String(presetId).trim().toLowerCase()] || null;
              }
            } catch (_) {}
          }

          if (!svgText || (!astText && !astbBase64)) {
            try {
              const vaultItem = await this.getFromVaultIndexedDb(presetId);
              if (vaultItem && (vaultItem.svgMarkup || vaultItem.svgText || vaultItem.astSource || vaultItem.astText || vaultItem.astbBase64)) {
                const isBuiltinCache = !vaultItem.source || vaultItem.source === 'builtin';
                const isStaleBuiltin = Boolean(
                  isBuiltinCache &&
                  officialRegistryRecord &&
                  officialRegistryRecord.seal &&
                  vaultItem.seal !== officialRegistryRecord.seal
                );
                if (isStaleBuiltin) {
                  // Keep as offline fallback only; allow fresh signed fetch below to refresh stale builtin copy
                  offlineVaultFallback = vaultItem;
                } else {
                  svgText = vaultItem.svgMarkup || vaultItem.svgText || svgText;
                  astText = vaultItem.astSource || vaultItem.astText || astText;
                  astbBase64 = vaultItem.astbBase64 || astbBase64;
                  if (!astText && svgText && (svgText.includes('(:scene') || svgText.includes('(:cartridge'))) {
                    astText = svgText;
                  }
                  if (!isBuiltinCache) {
                    isLocalVaultCustom = true;
                    resolvedVaultSource = vaultItem.source;
                  }
                  if (!registryScene.title && vaultItem.title) {
                    registryScene = { ...registryScene, ...vaultItem };
                  }
                }
              }
            } catch (_) {}
          }

          if (astbBase64 && !parsedAst && typeof this.decompileBytecode === 'function') {
            try {
              const binStr = typeof atob === 'function' ? atob(astbBase64) : '';
              if (binStr.length >= 16) {
                const bytes = new Uint8Array(binStr.length);
                for (let bi = 0; bi < binStr.length; bi++) bytes[bi] = binStr.charCodeAt(bi) & 0xff;
                parsedAst = this.decompileBytecode(bytes);
                if (!svgText && parsedAst && parsedAst.svgMarkup) {
                  svgText = parsedAst.svgMarkup;
                }
              }
            } catch (astbErr) {
              console.warn('[AST Engine] Could not hydrate cached astbBase64 for', presetId, astbErr);
            }
          }

          if (this._loadSequence !== loadSeq) {
            return this.scene;
          }

          const isVaultOnlyPreset = Boolean(
            isLocalVaultCustom ||
            (typeof this._isVaultUrlHint === 'function'
              ? this._isVaultUrlHint(presetId)
              : ASTSceneLoaderMethods.prototype._isVaultUrlHint.call(this, presetId)) ||
            (!officialRegistryRecord && /^(?:swf|flash|custom|local)-/i.test(String(presetId)))
          );

          // 2. If not in registry or Local Vault (and NOT a Local Vault / custom SWF preset), fetch dynamically
          if (!isVaultOnlyPreset && (!svgText || !astText) && typeof fetch !== 'undefined') {
            const currentDir = (typeof window !== 'undefined' && window.location && window.location.pathname)
              ? window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1)
              : './';

            // Resolve base repository prefix dynamically (zero hardcoded repo names)
            let repoBase = '/';
            if (typeof window !== 'undefined') {
              if (window.__AST_BASE_URL__ || window.__AST_ASSET_BASE__) {
                repoBase = String(window.__AST_BASE_URL__ || window.__AST_ASSET_BASE__).replace(/\/+$/, '') + '/';
              } else if (typeof document !== 'undefined' && document.querySelector('base')?.getAttribute('href')) {
                repoBase = document.querySelector('base').getAttribute('href').replace(/\/+$/, '') + '/';
              } else if (window.location) {
                const path = window.location.pathname || '/';
                const host = window.location.hostname || '';
                const playerIdx = path.indexOf('/player/');
                if (playerIdx >= 0) {
                  repoBase = path.slice(0, playerIdx + 1);
                } else if (host === 'github.io' || host.endsWith('.github.io')) {
                  const seg = path.split('/').filter(Boolean)[0];
                  repoBase = seg ? `/${seg}/` : '/';
                } else if (currentDir && currentDir !== '/' && (path.endsWith('/player.html') || path.endsWith('/worker.html'))) {
                  repoBase = currentDir;
                }
              }
            }

            const sceneId = presetId;
            const isInPlayerSubdir = currentDir.endsWith('/player/');
            const resolveManifestUrl = (relPath) => {
              const clean = relPath.replace(/^(?:\.\/|\.\.\/|static\/)/, '');
              if (clean.startsWith('player/')) {
                const sub = clean.slice('player/'.length);
                return [`${repoBase}${clean}`, isInPlayerSubdir ? `./${sub}` : `./${clean}`];
              }
              return [
                `${repoBase}${clean}`,
                `./${clean}`,
                isInPlayerSubdir ? `../${clean}` : null
              ].filter(Boolean);
            };

            const fetchAsset = async (ext, targetScene, targetId) => {
              const isBinary = ext === 'astb';
              const s = targetScene || registryScene || {};
              const sid = targetId || sceneId;
              const baseStem = s.base || sid;
              const candidateUrls = [];

              if (isBinary) {
                if (s.astbFile) {
                  candidateUrls.push(...resolveManifestUrl(s.astbFile));
                }
                candidateUrls.push(
                  `${repoBase}bytecode/${baseStem}.astb`,
                  `./bytecode/${baseStem}.astb`,
                  isInPlayerSubdir ? `../bytecode/${baseStem}.astb` : null
                );
                if (baseStem !== sid) {
                  candidateUrls.push(
                    `${repoBase}bytecode/${sid}.astb`,
                    `./bytecode/${sid}.astb`,
                    isInPlayerSubdir ? `../bytecode/${sid}.astb` : null
                  );
                }
              } else if (ext === 'svg') {
                if (s.svgFile) {
                  candidateUrls.push(...resolveManifestUrl(s.svgFile));
                }
                candidateUrls.push(
                  `${repoBase}cartridges/${baseStem}.svg`,
                  `./cartridges/${baseStem}.svg`,
                  isInPlayerSubdir ? `../cartridges/${baseStem}.svg` : null
                );
                if (baseStem !== sid) {
                  candidateUrls.push(
                    `${repoBase}cartridges/${sid}.svg`,
                    `./cartridges/${sid}.svg`,
                    isInPlayerSubdir ? `../cartridges/${sid}.svg` : null
                  );
                }
              } else if (ext === 'ast') {
                if (s.astFile) {
                  candidateUrls.push(...resolveManifestUrl(s.astFile));
                }
                candidateUrls.push(
                  `${repoBase}cartridges/${baseStem}.ast`,
                  `./cartridges/${baseStem}.ast`,
                  isInPlayerSubdir ? `../cartridges/${baseStem}.ast` : null
                );
                if (baseStem !== sid) {
                  candidateUrls.push(
                    `${repoBase}cartridges/${sid}.ast`,
                    `./cartridges/${sid}.ast`,
                    isInPlayerSubdir ? `../cartridges/${sid}.ast` : null
                  );
                }
                candidateUrls.push(
                  `${repoBase}docs/${sid}.ast`,
                  `./docs/${sid}.ast`,
                  isInPlayerSubdir ? `../docs/${sid}.ast` : null
                );
              }

              for (const url of Array.from(new Set(candidateUrls.filter(Boolean)))) {
                try {
                  const res = await fetch(url);
                  if (!res.ok) continue;

                  if (isBinary) {
                    const buf = await res.arrayBuffer();
                    if (buf && buf.byteLength >= 16) {
                      const u8 = new Uint8Array(buf, 0, 4);
                      if (u8[0] === 0x41 && u8[1] === 0x53 && u8[2] === 0x54 && u8[3] === 0x42) {
                        return buf;
                      }
                    }
                    continue;
                  }

                  const text = await res.text();
                  const trimmed = text.trim();

                  // Guard against fallback HTML 200 responses
                  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
                    continue;
                  }

                  // Validate payload matches requested file extension
                  if (ext === 'svg' && !trimmed.includes('<svg')) {
                    continue;
                  }
                  if (
                    ext === 'ast' &&
                    !trimmed.startsWith('(') &&
                    !trimmed.startsWith(';') &&
                    !trimmed.includes('(:scene') &&
                    !trimmed.includes('(:cartridge') &&
                    !trimmed.includes('<svg')
                  ) {
                    continue;
                  }

                  // Return exact untrimmed text so runtime SHA-256 verification matches signed disk digests byte-for-byte
                  return text;
                } catch (_) {
                  // Fall through to next candidate URL
                }
              }

              return null;
            };

            parsedAst = null;
            var loadedAstbBuffer = null;

            const runFetchPass = async (targetScene, targetId) => {
              const [foundBytecode, foundSvg] = await Promise.all([
                fetchAsset('astb', targetScene, targetId),
                fetchAsset('svg', targetScene, targetId)
              ]);
              if (foundSvg) svgText = foundSvg;
              if (foundBytecode) {
                loadedAstbBuffer = foundBytecode;
                try {
                  parsedAst = this.decompileBytecode(foundBytecode);
                  if (!svgText && parsedAst && parsedAst.svgMarkup) {
                    svgText = parsedAst.svgMarkup;
                  }
                } catch (err) {
                  console.warn('[AST Engine] Bytecode decompression failed, falling back to AST for', targetId || presetId, err);
                }
              }
              if (
                !parsedAst ||
                (!parsedAst.completeBinary && (
                  (!parsedAst.uiControls && (!parsedAst.inputs || parsedAst.inputs.length === 0)) ||
                  (parsedAst.inputs && parsedAst.inputs.some(i => i && ((i.type === 'select' && (!i.options || i.options.length === 0)) || (i.min === 0 && i.max === 0 && !i.options)))) ||
                  (parsedAst.vars && Object.values(parsedAst.vars).some(v => typeof v === 'string')) ||
                  !parsedAst.bindings || parsedAst.bindings.length === 0 ||
                  !parsedAst.computed || parsedAst.computed.length === 0 ||
                  !parsedAst.gestures || parsedAst.gestures.length === 0 ||
                  parsedAst.gestures.some(g => g && g.fromBytecode)
                ))
              ) {
                const foundAst = await fetchAsset('ast', targetScene, targetId);
                if (foundAst) {
                  astText = foundAst;
                  if (!svgText && foundAst.includes('<svg')) {
                    svgText = foundAst;
                  }
                }
              }
            };

            try {
              await runFetchPass(registryScene, sceneId);

              // Cold-boot dynamic manifest resolution: if direct filename lookup missed (e.g. Oak ID
              // like OAK-KS2-RE-001 or declared :id differing from disk stem like inverted-pendulum-dyno),
              // hydrate scenes.manifest.json once and retry using the discovered manifest record.
              if (
                !svgText &&
                !astText &&
                !parsedAst &&
                global.ASTSceneRegistry &&
                typeof global.ASTSceneRegistry.autoDiscover === 'function'
              ) {
                await global.ASTSceneRegistry.autoDiscover();
                if (this._loadSequence !== loadSeq) {
                  return this.scene;
                }
                const resolvedId = typeof global.ASTSceneRegistry.normalizeId === 'function'
                  ? global.ASTSceneRegistry.normalizeId(presetId)
                  : presetId;
                const discoveredScene = global.ASTSceneRegistry.get(resolvedId) || global.ASTSceneRegistry.get(presetId);
                if (discoveredScene) {
                  registryScene = discoveredScene;
                  if (resolvedId && resolvedId !== presetId) {
                    presetId = resolvedId;
                    this.activePresetId = resolvedId;
                  }
                  if (discoveredScene.svgMarkup || discoveredScene.svgText) {
                    svgText = discoveredScene.svgMarkup || discoveredScene.svgText;
                    astText = discoveredScene.astSource || discoveredScene.astText || astText;
                  } else {
                    await runFetchPass(discoveredScene, discoveredScene.id || resolvedId);
                  }
                }
              }
            } catch (e) {
              console.warn('[AST Engine] Asset fetch notice for:', presetId, e);
            }
          }

        // Offline air-gap fallback to cached builtin vault entry if network fetch was unavailable
        if (!svgText && offlineVaultFallback) {
          svgText = offlineVaultFallback.svgMarkup || offlineVaultFallback.svgText || '';
          astText = offlineVaultFallback.astSource || offlineVaultFallback.astText || '';
          if (!registryScene.title && offlineVaultFallback.title) {
            registryScene = { ...registryScene, ...offlineVaultFallback };
          }
        }

        // Secondary fallback for core cartridges if network fetch failed on GitHub Pages
        if (!svgText && global.ASTSceneRegistry) {
          let fb = global.ASTSceneRegistry.get(presetId);
          if (
            (!fb || (!fb.svgMarkup && !fb.svgText)) &&
            typeof global.ASTSceneRegistry.hasEmbeddedFallback === 'function' &&
            global.ASTSceneRegistry.hasEmbeddedFallback(presetId)
          ) {
            const _llFb = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
            if (_llFb && typeof _llFb.ensureRegistryFallbacks === 'function') {
              try { await _llFb.ensureRegistryFallbacks(); } catch (_) {}
              fb = global.ASTSceneRegistry.get(presetId);
            }
          }
          if (fb && (fb.svgMarkup || fb.svgText)) {
            svgText = fb.svgMarkup || fb.svgText || '';
            astText = fb.astSource || fb.astText || '';
          }
        }

        if (this._loadSequence !== loadSeq) {
          return this.scene;
        }
        const isNotFound = !svgText && !astText && !parsedAst && !registryScene.mount && !registryScene.render && (!registryScene.keyframes || !registryScene.keyframes.length);
        if (isNotFound) {
          // If the host signaled this preset is arriving from Local Vault via LOAD_CUSTOM_CARTRIDGE,
          // wait cleanly without overwriting the stage with Welcome Simulator.
          if (isVaultOnlyPreset) {
            if (typeof document !== 'undefined') {
              const subEl = document.getElementById('subtitle-overlay');
              if (subEl && /loading ast vector scene/i.test(subEl.textContent || '')) {
                subEl.textContent = `⏳ Receiving cartridge "${presetId}" from host vault...`;
              }
            }
            return this.scene;
          }
          console.warn(`[AST Engine] Scene "${presetId}" could not be located in registry or fetched from asset path. Gracefully falling back to built-in Welcome Simulator.`);
          return this.loadScene('welcome', shouldPlay);
        }

        if (astText) {
          if (typeof global.parseAst !== 'function' && !(typeof window !== 'undefined' && typeof window.parseAst === 'function')) {
            const _llParser = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
            if (_llParser && typeof _llParser.ensureParser === 'function') {
              try { await _llParser.ensureParser(); } catch (_) {}
            }
          }
          if (this._loadSequence !== loadSeq) {
            return this.scene;
          }
          try {
            const textParsed = this.parseAst(astText);
            if (textParsed) {
              if (!parsedAst) {
                parsedAst = textParsed;
              } else {
                // Seamlessly merge rich interactive elements that compact bytecode may lack
                const needsRichControls = !parsedAst.uiControls || parsedAst.uiControls.length === 0 ||
                  (Array.isArray(textParsed.uiControls) && textParsed.uiControls.length > parsedAst.uiControls.length) ||
                  (Array.isArray(textParsed.uiControls) && textParsed.uiControls.some(c => c && c.type === 'select' && c.options && c.options.length > 0) && !parsedAst.uiControls.some(c => c && c.type === 'select' && c.options && c.options.length > 0));
                if (needsRichControls && textParsed.uiControls) {
                  parsedAst.uiControls = textParsed.uiControls;
                }
                if (((!parsedAst.inputs || parsedAst.inputs.length === 0) || needsRichControls) && textParsed.inputs && textParsed.inputs.length > 0) {
                  parsedAst.inputs = textParsed.inputs;
                }
                if (textParsed.vars && typeof textParsed.vars === 'object') {
                  parsedAst.vars = Object.assign({}, parsedAst.vars || {}, textParsed.vars);
                }
                if ((!parsedAst.computed || parsedAst.computed.length === 0) && textParsed.computed) {
                  parsedAst.computed = textParsed.computed;
                }
                if ((!parsedAst.bindInputs || parsedAst.bindInputs.length === 0) && textParsed.bindInputs) {
                  parsedAst.bindInputs = textParsed.bindInputs;
                }
                if (textParsed.emitters && textParsed.emitters.length > 0) {
                  parsedAst.emitters = textParsed.emitters;
                }
                if ((!parsedAst.stateMachines || parsedAst.stateMachines.length === 0) && textParsed.stateMachines) {
                  parsedAst.stateMachines = textParsed.stateMachines;
                }
                if (!parsedAst.physics && textParsed.physics) {
                  parsedAst.physics = textParsed.physics;
                }
                if (
                  textParsed.gestures &&
                  textParsed.gestures.length > 0 &&
                  (
                    !parsedAst.gestures ||
                    parsedAst.gestures.some(g => g && g.fromBytecode) ||
                    textParsed.gestures.length >= parsedAst.gestures.length
                  )
                ) {
                  parsedAst.gestures = textParsed.gestures;
                }
                if (textParsed.keyBindings && textParsed.keyBindings.length > 0 && (!parsedAst.keyBindings || textParsed.keyBindings.length >= parsedAst.keyBindings.length)) {
                  parsedAst.keyBindings = textParsed.keyBindings;
                }
                if (textParsed.bindings && textParsed.bindings.length > 0 && (!parsedAst.bindings || parsedAst.bindings.length === 0 || textParsed.bindings.length >= parsedAst.bindings.length || textParsed.bindings.some(b => b.type === 'var-update'))) {
                  parsedAst.bindings = textParsed.bindings;
                }
                if (textParsed.scopes && textParsed.scopes.length > 0 && (!parsedAst.scopes || parsedAst.scopes.length === 0)) {
                  parsedAst.scopes = textParsed.scopes;
                }
                if (textParsed.ledgers && textParsed.ledgers.length > 0 && (!parsedAst.ledgers || parsedAst.ledgers.length === 0)) {
                  parsedAst.ledgers = textParsed.ledgers;
                }
                if (textParsed.skills && textParsed.skills.length > 0) {
                  parsedAst.skills = textParsed.skills;
                }
                if (textParsed.definedSkills && !parsedAst.definedSkills) {
                  parsedAst.definedSkills = textParsed.definedSkills;
                }
                if (textParsed.controls && !parsedAst.controls) {
                  parsedAst.controls = textParsed.controls;
                }
                if (textParsed.bootSound && !parsedAst.bootSound) {
                  parsedAst.bootSound = textParsed.bootSound;
                }
                if (textParsed.minEngine && !parsedAst.minEngine) {
                  parsedAst.minEngine = textParsed.minEngine;
                }
                if (textParsed.cameraStops && (!parsedAst.cameraStops || parsedAst.cameraStops.length === 0)) {
                  parsedAst.cameraStops = textParsed.cameraStops;
                }
                if (textParsed.quests && !parsedAst.quests) {
                  parsedAst.quests = textParsed.quests;
                }
                if (textParsed.entityPools && textParsed.entityPools.length > 0 && (!parsedAst.entityPools || parsedAst.entityPools.length === 0)) {
                  parsedAst.entityPools = textParsed.entityPools;
                }
                if (textParsed.collisions && textParsed.collisions.length > 0 && (!parsedAst.collisions || parsedAst.collisions.length === 0)) {
                  parsedAst.collisions = textParsed.collisions;
                }
                if (textParsed.grids && textParsed.grids.length > 0 && (!parsedAst.grids || parsedAst.grids.length === 0)) {
                  parsedAst.grids = textParsed.grids;
                }
                if (textParsed.clipTimelines && textParsed.clipTimelines.length > 0 && (!parsedAst.clipTimelines || parsedAst.clipTimelines.length === 0)) {
                  parsedAst.clipTimelines = textParsed.clipTimelines;
                }
                if (textParsed.crosswords && textParsed.crosswords.length > 0 && (!parsedAst.crosswords || parsedAst.crosswords.length === 0)) {
                  parsedAst.crosswords = textParsed.crosswords;
                }
                if (textParsed.matchBoards && textParsed.matchBoards.length > 0 && (!parsedAst.matchBoards || parsedAst.matchBoards.length === 0)) {
                  parsedAst.matchBoards = textParsed.matchBoards;
                }
                if (textParsed.circuitLabs && textParsed.circuitLabs.length > 0 && (!parsedAst.circuitLabs || parsedAst.circuitLabs.length === 0)) {
                  parsedAst.circuitLabs = textParsed.circuitLabs;
                }
                if (textParsed.brickBuilders && textParsed.brickBuilders.length > 0 && (!parsedAst.brickBuilders || parsedAst.brickBuilders.length === 0)) {
                  parsedAst.brickBuilders = textParsed.brickBuilders;
                }
                if (textParsed.scripts && textParsed.scripts.length > 0 && (!parsedAst.scripts || parsedAst.scripts.length === 0)) {
                  parsedAst.scripts = textParsed.scripts;
                }
                if (textParsed.trackers && textParsed.trackers.length > 0 && (!parsedAst.trackers || parsedAst.trackers.length === 0)) {
                  parsedAst.trackers = textParsed.trackers;
                }
                if (textParsed.rasterLayers && textParsed.rasterLayers.length > 0 && (!parsedAst.rasterLayers || parsedAst.rasterLayers.length === 0)) {
                  parsedAst.rasterLayers = textParsed.rasterLayers;
                }
                if (textParsed.palettes && !parsedAst.palettes) {
                  parsedAst.palettes = textParsed.palettes;
                }
                if (textParsed.coroutines && textParsed.coroutines.length > 0 && (!parsedAst.coroutines || parsedAst.coroutines.length === 0)) {
                  parsedAst.coroutines = textParsed.coroutines;
                }
              }
            }
          } catch (err) {
            console.warn('[AST Engine] Error parsing AST for', presetId, err);
            this.emit('error', { type: 'AST_PARSE_ERROR', presetId, message: err.message });
          }
        }
        const has3D = Boolean(
          (parsedAst && parsedAst.has3D) ||
          (parsedAst && parsedAst.camera) ||
          (registryScene && registryScene.has3D)
        );
        const isInteractiveExplicitlyDisabled = Boolean(parsedAst && parsedAst.interactiveDisabled) || (astText ? (
          /:interactive\s+(false|nil|none)\b/i.test(astText) ||
          /:questions\s+(false|nil|none)\b/i.test(astText) ||
          /:type\s+"App"/i.test(astText) ||
          (/:enabled\s+(false|nil)\b/i.test(astText) && /:interactive/i.test(astText))
        ) : false);

       const resolvedType = (parsedAst && (parsedAst.type || parsedAst.cartridgeType)) || registryScene.type || 'Sim';
        const hasAstCheckpoints = Boolean(
          (parsedAst && parsedAst.checkpoints && parsedAst.checkpoints.length > 0) ||
          (parsedAst && parsedAst.interactive && parsedAst.interactive.checkpoints && parsedAst.interactive.checkpoints.length > 0)
        );
        const shouldHaveQuestions = !isInteractiveExplicitlyDisabled && resolvedType !== 'App' && hasAstCheckpoints;

        const resolvedSceneSource = isLocalVaultCustom ? (resolvedVaultSource || 'imported') : 'builtin';
        scene = {
          id: presetId,
          type: resolvedType,
          cartridgeType: resolvedType,
          source: resolvedSceneSource,
          isImported: resolvedSceneSource !== 'builtin',
          title: (parsedAst && parsedAst.title) || registryScene.title || presetId,
          stage: (parsedAst && parsedAst.stage) || registryScene.stage || 'CURRICULUM',
          desc: (parsedAst && parsedAst.desc) || registryScene.desc || '',
          duration: (parsedAst && parsedAst.duration) || registryScene.duration || 10.0,
          bootSound: (parsedAst && parsedAst.bootSound) || registryScene.bootSound || null,
          minEngine: (parsedAst && parsedAst.minEngine) || registryScene.minEngine || null,
          video: (parsedAst && parsedAst.video) || registryScene.video || null,
          videoFit: (parsedAst && parsedAst.videoFit) || registryScene.videoFit || 'contain',
          hasVideo: Boolean((parsedAst && parsedAst.video) || registryScene.video),
          camera: has3D ? ((parsedAst && parsedAst.camera) || registryScene.camera || { distance: 500, pitch: 20, yaw: 0, fov: 60 }) : null,
          cameraStops: (parsedAst && parsedAst.cameraStops) || registryScene.cameraStops || null,
          quests: (parsedAst && parsedAst.quests) || registryScene.quests || null,
          has3D: has3D,
          interactive: shouldHaveQuestions ? ((parsedAst && parsedAst.interactive) || (parsedAst && parsedAst.checkpoints && parsedAst.checkpoints.length ? { checkpoints: parsedAst.checkpoints, hotspots: [] } : null)) : null,
          keyframes: (parsedAst && parsedAst.keyframes && parsedAst.keyframes.length) ? parsedAst.keyframes : (registryScene.keyframes || []),
          subtitles: (parsedAst && parsedAst.subtitles && parsedAst.subtitles.length) ? parsedAst.subtitles : (registryScene.subtitles || []),
          rawBindings: (parsedAst && parsedAst.bindings) || [],
          svgText: svgText,
          astSource: astText || '',
          _rawAstbBuffer: typeof loadedAstbBuffer !== 'undefined' ? loadedAstbBuffer : null,
          mount: registryScene.mount,
          update: registryScene.update,
          render: registryScene.render,
          vars: (parsedAst && parsedAst.vars) || registryScene.vars || {},
          inputs: (parsedAst && parsedAst.inputs) || registryScene.inputs || [],
          uiControls: (parsedAst && parsedAst.uiControls) || registryScene.uiControls || (parsedAst && parsedAst.inputs) || registryScene.inputs || [],
          computed: (parsedAst && parsedAst.computed) || registryScene.computed || [],
          gestures: (parsedAst && parsedAst.gestures) || registryScene.gestures || [],
          keyBindings: (parsedAst && parsedAst.keyBindings) || registryScene.keyBindings || [],
          skills: (parsedAst && parsedAst.skills) || registryScene.skills || [],
          definedSkills: (parsedAst && parsedAst.definedSkills) || registryScene.definedSkills || null,
          controls: (parsedAst && parsedAst.controls) || registryScene.controls || null,
          swfVm: (parsedAst && (parsedAst.swfVm || parsedAst.swfVmPayload)) || registryScene.swfVm || registryScene.swfVmPayload || null,
          swfVmPayload: (parsedAst && (parsedAst.swfVm || parsedAst.swfVmPayload)) || registryScene.swfVm || registryScene.swfVmPayload || null,
          pico8Vm: (parsedAst && (parsedAst.pico8Vm || parsedAst.pico8VmPayload)) || registryScene.pico8Vm || registryScene.pico8VmPayload || null,
          pico8VmPayload: (parsedAst && (parsedAst.pico8Vm || parsedAst.pico8VmPayload)) || registryScene.pico8Vm || registryScene.pico8VmPayload || null,
          bbcVm: (parsedAst && (parsedAst.bbcVm || parsedAst.bbcVmPayload)) || registryScene.bbcVm || registryScene.bbcVmPayload || null,
          bbcVmPayload: (parsedAst && (parsedAst.bbcVm || parsedAst.bbcVmPayload)) || registryScene.bbcVm || registryScene.bbcVmPayload || null,
          physics: (parsedAst && parsedAst.physics) || registryScene.physics || null,
          scopes: (parsedAst && parsedAst.scopes) || registryScene.scopes || [],
          ledgers: (parsedAst && parsedAst.ledgers) || registryScene.ledgers || [],
          actors: (parsedAst && parsedAst.actors) || registryScene.actors || [],
          staticElements: (parsedAst && parsedAst.staticElements) || registryScene.staticElements || [],
          emitters: (parsedAst && parsedAst.emitters) || registryScene.emitters || [],
          bindInputs: (parsedAst && parsedAst.bindInputs) || registryScene.bindInputs || [],
          stateMachines: (parsedAst && parsedAst.stateMachines) || registryScene.stateMachines || [],
          entityPools: (parsedAst && parsedAst.entityPools) || registryScene.entityPools || [],
          collisions: (parsedAst && parsedAst.collisions) || registryScene.collisions || [],
          grids: (parsedAst && parsedAst.grids) || registryScene.grids || [],
          clipTimelines: (parsedAst && parsedAst.clipTimelines) || registryScene.clipTimelines || [],
          crosswords: (parsedAst && parsedAst.crosswords) || registryScene.crosswords || [],
          matchBoards: (parsedAst && parsedAst.matchBoards) || registryScene.matchBoards || [],
          circuitLabs: (parsedAst && parsedAst.circuitLabs) || registryScene.circuitLabs || [],
          brickBuilders: (parsedAst && parsedAst.brickBuilders) || registryScene.brickBuilders || [],
          scripts: (parsedAst && parsedAst.scripts) || registryScene.scripts || [],
          shapes: (parsedAst && parsedAst.shapes) || registryScene.shapes || [],
          motions: (parsedAst && parsedAst.motions) || registryScene.motions || [],
          trackers: (parsedAst && parsedAst.trackers) || registryScene.trackers || [],
          rasterLayers: (parsedAst && parsedAst.rasterLayers) || registryScene.rasterLayers || [],
          palettes: (parsedAst && parsedAst.palettes) || registryScene.palettes || null,
          coroutines: (parsedAst && parsedAst.coroutines) || registryScene.coroutines || []
        };

        this.sceneCache[presetId] = scene;

        // Auto-inflate scene into IndexedDB Cartridge Vault so subsequent loads require 0 network
        this.putIntoVaultIndexedDb({
          id: presetId,
          title: scene.title,
          stage: scene.stage,
          type: scene.type || 'Sim',
          svgMarkup: svgText,
          astSource: astText || '',
          source: isLocalVaultCustom ? resolvedVaultSource : 'builtin',
          seal: isLocalVaultCustom ? '' : ((officialRegistryRecord && officialRegistryRecord.seal) || ''),
          updatedAt: Date.now()
        });

        // Auto-register dynamically found built-in scene while preserving manifest metadata
        if (!isLocalVaultCustom && global.ASTSceneRegistry && typeof global.ASTSceneRegistry.register === 'function') {
          const fileBase = registryScene.base || presetId;
          global.ASTSceneRegistry.register(presetId, {
            id: presetId,
            base: fileBase,
            type: scene.type || registryScene.type || 'Sim',
            kind: registryScene.kind,
            isPlayableScene: registryScene.isPlayableScene,
            title: scene.title,
            stage: scene.stage,
            duration: scene.duration,
            oakId: registryScene.oakId,
            oakUnit: registryScene.oakUnit,
            has3D: scene.has3D,
            svgFile: registryScene.svgFile || `cartridges/${fileBase}.svg`,
            astFile: registryScene.astFile || `cartridges/${fileBase}.ast`,
            astbFile: registryScene.astbFile !== undefined ? registryScene.astbFile : `bytecode/${fileBase}.astb`
          });
        }
        this.emit('scene_registered', { id: presetId, scene });
      } // Closes outer cache-miss fetch block

      this.scene = scene;
      this.durationSec = this.scene.duration || 10.0;
      const isSlide = scene.type === 'Slide' || scene.cartridgeType === 'Slide';
      const isFilmOrVideo = Boolean(
        scene.type === 'Film' ||
        scene.cartridgeType === 'Film' ||
        scene.video ||
        scene.hasVideo
      );
      const isContinuousSim = !isSlide && !isFilmOrVideo && Boolean(
        scene.type === 'Sim' ||
        scene.cartridgeType === 'Sim' ||
        (scene.vars && (Array.isArray(scene.vars) ? scene.vars.length > 0 : Object.keys(scene.vars).length > 0)) ||
        (scene.bindings && scene.bindings.some(b => b.type === '3d-node')) ||
        (scene.rawBindings && scene.rawBindings.some(b => b.type === '3d-node')) ||
        Boolean(scene.swfVm || scene.swfVmPayload || scene.pico8Vm || scene.pico8VmPayload || scene.bbcVm || scene.bbcVmPayload) ||
        scene.continuous ||
        scene.isContinuous ||
        typeof scene.mount === 'function'
      );
      this.isContinuousSim = isContinuousSim;

      // Lazily load optional engine subsystems required by this scene BEFORE mounting (zero race conditions)
      const _llSubs = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_llSubs) {
        const subTasks = [];
        const needsPhysics = Boolean(
          scene.physics ||
          (Array.isArray(scene.emitters) && scene.emitters.length > 0) ||
          (Array.isArray(scene.particlePools) && scene.particlePools.length > 0) ||
          (scene.astSource && /:(?:physics|emitter|particle-pool|verlet)\b/i.test(scene.astSource))
        );
        if (needsPhysics && (!this.physics || !global.VectorEmitterCollection) && typeof _llSubs.ensurePhysics === 'function') {
          subTasks.push(_llSubs.ensurePhysics(this).catch(() => null));
        }

        const needs3D = Boolean(
          scene.has3D ||
          scene.camera ||
          (Array.isArray(scene.rawBindings) && scene.rawBindings.some(b => b && typeof b.type === 'string' && b.type.startsWith('3d-'))) ||
          (Array.isArray(scene.bindings) && scene.bindings.some(b => b && typeof b.type === 'string' && b.type.startsWith('3d-')))
        );
        if (needs3D && !global.AST3DEngine && !(typeof window !== 'undefined' && window.AST3DEngine) && typeof _llSubs.ensure3D === 'function') {
          subTasks.push(_llSubs.ensure3D().catch(() => null));
        }

        const needsStateMachine = Boolean(Array.isArray(scene.stateMachines) && scene.stateMachines.length > 0);
        if (needsStateMachine && !global.ASTStateMachine && !(typeof window !== 'undefined' && window.ASTStateMachine) && typeof _llSubs.ensureStateScorm === 'function') {
          subTasks.push(_llSubs.ensureStateScorm(this).catch(() => null));
        }

        const needsArcade = Boolean(
          (Array.isArray(scene.entityPools) && scene.entityPools.length > 0) ||
          (Array.isArray(scene.collisions) && scene.collisions.length > 0) ||
          (Array.isArray(scene.grids) && scene.grids.length > 0) ||
          (Array.isArray(scene.clipTimelines) && scene.clipTimelines.length > 0) ||
          (Array.isArray(scene.crosswords) && scene.crosswords.length > 0) ||
          (Array.isArray(scene.matchBoards) && scene.matchBoards.length > 0) ||
          (Array.isArray(scene.circuitLabs) && scene.circuitLabs.length > 0) ||
          (Array.isArray(scene.brickBuilders) && scene.brickBuilders.length > 0) ||
          (Array.isArray(scene.chips) && scene.chips.length > 0)
        );
        const arcadeReadyForScene = typeof _llSubs.hasArcadeForScene === 'function'
          ? _llSubs.hasArcadeForScene(scene)
          : Boolean(global.ASTArcadeRuntime || (typeof window !== 'undefined' && window.ASTArcadeRuntime));
        if (needsArcade && !arcadeReadyForScene && typeof _llSubs.ensureArcade === 'function') {
          subTasks.push(_llSubs.ensureArcade(this, scene).catch(() => null));
        }

        const needsMapSkill = Boolean(
          (Array.isArray(scene.skills) && scene.skills.some(s => s && (s.id === 'interactive-map' || s.name === 'interactive-map'))) ||
          (Array.isArray(scene.gestures) && scene.gestures.some(g => g && typeof g.action === 'string' && g.action.startsWith('map-')))
        );
        if (needsMapSkill && !global.ASTGesturesMap && !(typeof window !== 'undefined' && window.ASTGesturesMap) && typeof _llSubs.ensureMapSkill === 'function') {
          subTasks.push(_llSubs.ensureMapSkill().catch(() => null));
        }

        const _vaultStore = global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null);
        const vaultRefs = (_vaultStore && typeof _vaultStore.collectVaultRefsFromScene === 'function')
          ? _vaultStore.collectVaultRefsFromScene(scene)
          : { shapes: [], sounds: [], skills: [], all: [] };

        const needsPrimitives = Boolean(
          (Array.isArray(scene.shapes) && scene.shapes.length > 0) ||
          (typeof scene.svgText === 'string' && scene.svgText.includes('data-primitive')) ||
          vaultRefs.shapes.length > 0
        );
        let primReadyPromise = null;
        if (needsPrimitives && !global.ASTShapePrimitives && !(typeof window !== 'undefined' && window.ASTShapePrimitives) && typeof _llSubs.ensurePrimitives === 'function') {
          primReadyPromise = _llSubs.ensurePrimitives().catch(() => null);
          subTasks.push(primReadyPromise);
        }

        const needsMathPrimitives = Boolean(Array.isArray(scene.motions) && scene.motions.length > 0);
        if (needsMathPrimitives && !global.ASTMathPrimitives && !(typeof window !== 'undefined' && window.ASTMathPrimitives) && typeof _llSubs.ensureMathPrimitives === 'function') {
          subTasks.push(_llSubs.ensureMathPrimitives(this).catch(() => null));
        }

        const needsScriptVm = Boolean(Array.isArray(scene.scripts) && scene.scripts.length > 0);
        if (needsScriptVm && !global.ASTScriptVM && !(typeof window !== 'undefined' && window.ASTScriptVM) && typeof _llSubs.ensureScriptVm === 'function') {
          subTasks.push(_llSubs.ensureScriptVm(this).catch(() => null));
        }

        const needsAudioTracker = Boolean(Array.isArray(scene.trackers) && scene.trackers.length > 0);
        if (needsAudioTracker && !global.ASTAudioTracker && !(typeof window !== 'undefined' && window.ASTAudioTracker) && typeof _llSubs.ensureAudioTracker === 'function') {
          subTasks.push(_llSubs.ensureAudioTracker(this).catch(() => null));
        }

        const needsRasterLayer = Boolean(Array.isArray(scene.rasterLayers) && scene.rasterLayers.length > 0);
        if (needsRasterLayer && !global.ASTRasterLayer && !(typeof window !== 'undefined' && window.ASTRasterLayer) && typeof _llSubs.ensureRasterLayer === 'function') {
          subTasks.push(_llSubs.ensureRasterLayer(this).catch(() => null));
        }

        if (vaultRefs.all.length > 0 && _vaultStore && typeof _vaultStore.hydrateVaultAssetsForScene === 'function') {
          subTasks.push(
            Promise.resolve(primReadyPromise)
              .then(() => _vaultStore.hydrateVaultAssetsForScene(scene, {
                primitivesApi: global.ASTShapePrimitives || (typeof window !== 'undefined' ? window.ASTShapePrimitives : null),
                gesturesApi: this.gestures || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null)
              }))
              .then((res) => {
                if (res && Array.isArray(res.defsChunks) && res.defsChunks.length > 0) {
                  scene._vaultDefsChunks = res.defsChunks;
                }
              })
              .catch(() => null)
          );
        }

        if (subTasks.length > 0) {
          await Promise.all(subTasks);
          if (this._loadSequence !== loadSeq) {
            return this.scene;
          }
        }
      }

      this._applyScenePhysics(scene);

      // Mount into container (or initialize headless buffers if container is null)
      if (this.container) {
        if (typeof this.container.replaceChildren === 'function') this.container.replaceChildren();
        else this.container.textContent = '';
      }
      this.mountSceneAsset(scene, this.container || null);
      this.updateComputedVars(); // Pre-paint computed state evaluation before initial frame

      // Mount the declarative parameter dock directly inside the stage
      this.mountDeclarativeHud(scene);
      
        const activeSvg = this.container && this.container.querySelector('svg');
          if (activeSvg && this.gestureController) {
            this.gestureController.stageSvg = activeSvg;
            this.gestureController.setupEventListeners();
        }

        
      // 1. Hide the "Loading AST Vector Scene..." overlay immediately
      const loaderEl = typeof document !== 'undefined' ? (
                       document.getElementById('loading-indicator') || 
                       document.getElementById('loading') ||
                       document.querySelector('.loading-badge') ||
                       (this.container && this.container.parentElement && this.container.parentElement.querySelector('[id*="load"]'))
                       ) : null;
      if (loaderEl && loaderEl.style) {
        loaderEl.style.display = 'none';
      }
      // 2. Pulse Frame 0 so vector attributes, coordinates, and physics bind immediately
      try {
        if (typeof this.applyBindings === 'function') {
          this.applyBindings(0);
        }
        if (typeof this.render === 'function') {
          this.render(0);
        }
      } catch (bindErr) {
        console.warn('[AST Engine] Initial frame bind notice:', bindErr);
      }
      this._playSceneBootSound(scene);
        
      this.emit('presetchange', {
        preset: this.activePresetId,
        title: this.scene.title,
        stage: this.scene.stage,
        duration: this.durationSec,
        has3D: this.has3D(),
        hasInteractive: Boolean(this.scene && this.scene.interactive && this.scene.interactive.checkpoints && this.scene.interactive.checkpoints.length),
        interactive: this.scene.interactive,
        camera: this.scene.camera,
        keyframes: this.scene.keyframes || []
      });

      this._speechStartedOnDevice = false;
      this._pendingAutoSpeech = null;
      this.lastSpokenIndex = -1;

      this.seek(0, true, true);
      if (shouldPlay || isContinuousSim) {
        this.play();
      } else if ((isSlide || !shouldPlay) && this.isPlaying) {
        this.pause();
      }
      this._mountedSceneId = presetId;

      // 3. Notify parent host that cartridge DOM is mounted and ready (with true isPlaying state)
      const activeGestures = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
      const gestureCache = (activeGestures && typeof activeGestures._getSceneGestureCache === 'function')
        ? activeGestures._getSceneGestureCache(this.scene)
        : null;
      this.notifyParent({
        type: 'PLAYER_READY',
        preset: this.activePresetId,
        title: this.scene.title,
        stage: this.scene.stage,
        duration: this.durationSec,
        has3D: this.has3D(),
        hasInteractive: Boolean(this.scene && this.scene.interactive && this.scene.interactive.checkpoints && this.scene.interactive.checkpoints.length),
        keyframes: this.scene.keyframes || [],
        isPlaying: Boolean(this.isPlaying),
        hasMediaInput: Boolean(this._avm1Vm || this._avm1VmPending || this._pico8Vm || this._pico8VmPending || this._bbcVm || this._bbcVmPending || (this.scene && (this.scene.swfVm || this.scene.swfVmPayload || this.scene.pico8Vm || this.scene.pico8VmPayload || this.scene.bbcVm || this.scene.bbcVmPayload))),
        hasKeyBindings: Boolean(
          this.scene && (
            (Array.isArray(this.scene.keyBindings) && this.scene.keyBindings.length > 0) ||
            (Array.isArray(this.scene.gestures) && this.scene.gestures.some((g) => g && g.type === 'key')) ||
            (gestureCache && Array.isArray(gestureCache.keys) && gestureCache.keys.length > 0) ||
            (Array.isArray(this.scene.crosswords) && this.scene.crosswords.length > 0)
          )
        )
      });

      // Broadcast initial scene subtitle & narration to parent and BSL engine
      const initialSub = this.getCurrentSubtitle() || (this.scene && (this.scene.title + (this.scene.stage ? ` - ${this.scene.stage}` : ''))) || '';
      if (initialSub) {
        this.notifyParent({ type: 'SUBTITLE_UPDATE', text: initialSub });
        if (this.voiceEnabled && !this.muted && this.lastSpokenIndex < 0) {
          this.speakText(initialSub, { isAutoLoad: true });
        }
      }

      // Asynchronously verify cryptographic SHA-256 cartridge authenticity without blocking 60 FPS paint
      this.verifyLoadedCartridge(this.scene).catch(() => {});

      return this.scene;
    })();

    this._inFlightLoadPromise = loadPromise;
    try {
      const res = await loadPromise;
      return res;
    } finally {
      if (this._loadSequence === loadSeq && this._inFlightLoadPresetId === presetId) {
        this._inFlightLoadPromise = null;
        this._inFlightLoadPresetId = null;
      }
    }
  }

  setPreset(presetId, shouldPlay = false) {
    return this.loadScene(presetId, shouldPlay);
  }
  /**
   * Ingests and mounts an in-memory scene object directly without requiring filesystem fetch.
   * Ideal for standalone npm packages and programmatic scene generation.
   * @param {Object} sceneData
   * @param {boolean} shouldPlay
   */
  loadSceneData(sceneData, shouldPlay = false) {
    if (!sceneData || typeof sceneData !== 'object') {
      const err = new Error('[AST Engine] loadSceneData requires a valid scene object');
      this.emit('error', { type: 'INVALID_SCENE_DATA', message: err.message });
      throw err;
    }
    let rawId = String(sceneData.id || `custom-${Date.now()}`);
    if (rawId === '__proto__' || rawId === 'constructor' || rawId === 'prototype') {
      rawId = `custom-${Date.now()}`;
    }
    const id = (global.ASTSceneRegistry && typeof global.ASTSceneRegistry.normalizeId === 'function')
      ? global.ASTSceneRegistry.normalizeId(rawId)
      : rawId;
    const svgText = sceneData.svgText || sceneData.svgMarkup || sceneData.svg || '';
    let astText = sceneData.astSource || sceneData.astText || sceneData.ast || '';
    if (!astText && svgText && (svgText.includes('(:scene') || svgText.includes('(:cartridge'))) {
      astText = svgText;
    }

    const needsAstParse = Boolean(
      astText && typeof astText === 'string' &&
      (astText.trim().startsWith('(') || astText.includes('(:scene') || astText.includes('(:cartridge'))
    );
    const hasParser = typeof global.parseAst === 'function' || (typeof window !== 'undefined' && typeof window.parseAst === 'function');
    if (needsAstParse && !hasParser) {
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureParser === 'function') {
        this._customMountedPresetId = id;
        this._customMountedAt = Date.now();
        return _ll.ensureParser()
          .catch(() => null)
          .then(() => ASTSceneLoaderMethods.prototype._finalizeLoadSceneData.call(this, id, sceneData, svgText, astText, shouldPlay));
      }
    }
    return ASTSceneLoaderMethods.prototype._finalizeLoadSceneData.call(this, id, sceneData, svgText, astText, shouldPlay);
  }

  _finalizeLoadSceneData(id, sceneData, svgText, astText, shouldPlay = false) {
    // If raw AST text or binary .astb payload is provided, parse/decompile to extract rich interactive properties
    let parsedAst = null;
    if (astText && typeof astText === 'string' && (astText.trim().startsWith('(') || astText.includes('(:scene') || astText.includes('(:cartridge'))) {
      try {
        parsedAst = this.parseAst(astText);
      } catch (_) {}
    } else if ((sceneData.astbBase64 || sceneData.astb) && typeof this.decompileBytecode === 'function') {
      try {
        let bytes = null;
        if (sceneData.astb instanceof Uint8Array) {
          bytes = sceneData.astb;
        } else if (sceneData.astb instanceof ArrayBuffer) {
          bytes = new Uint8Array(sceneData.astb);
        } else if (typeof sceneData.astbBase64 === 'string' && typeof atob === 'function') {
          const binStr = atob(sceneData.astbBase64);
          if (binStr.length >= 16) {
            bytes = new Uint8Array(binStr.length);
            for (let bi = 0; bi < binStr.length; bi++) bytes[bi] = binStr.charCodeAt(bi) & 0xff;
          }
        }
        if (bytes) {
          parsedAst = this.decompileBytecode(bytes);
          if (!svgText && parsedAst && parsedAst.svgMarkup) {
            svgText = parsedAst.svgMarkup;
          }
        }
      } catch (_) {}
    }

    const resolvedTitle = sceneData.title || (parsedAst && parsedAst.title) || id;
    const resolvedStage = sceneData.stage || (parsedAst && parsedAst.stage) || 'CUSTOM';
    const resolvedType = sceneData.type || (parsedAst && parsedAst.type) || 'Sim';

    // Deduplicate cold-start race: if the exact same SWF cartridge was just booted from IndexedDB
    // during iframe init and is already mounted or pending lazy-load, avoid wiping #scene-root twice.
    if (
      this.scene &&
      this.activePresetId === id &&
      this._mountedSceneId === id &&
      this.scene.svgText === svgText &&
      this.scene.astSource === (astText || '') &&
      (this._avm1Vm || this._avm1VmPending || this._pico8Vm || this._pico8VmPending || this._bbcVm || this._bbcVmPending)
    ) {
      if (shouldPlay && !this.isPlaying && typeof this.play === 'function') {
        this.play();
      }
      return Promise.resolve(this.scene);
    }

    const resolvedSource = sceneData.source || 'imported';
    this.sceneCache[id] = {
      id,
      title: resolvedTitle,
      stage: resolvedStage,
      desc: sceneData.desc || (parsedAst && parsedAst.desc) || '',
      source: resolvedSource,
      isImported: resolvedSource !== 'builtin',
      type: resolvedType,
      cartridgeType: resolvedType,
      duration: parseFloat(sceneData.duration || (parsedAst && parsedAst.duration)) || 10.0,
      bootSound: sceneData.bootSound || (parsedAst && parsedAst.bootSound) || null,
      minEngine: sceneData.minEngine || (parsedAst && parsedAst.minEngine) || null,
      video: sceneData.video || (parsedAst && parsedAst.video) || null,
      videoFit: sceneData.videoFit || (parsedAst && parsedAst.videoFit) || 'contain',
      hasVideo: Boolean(sceneData.hasVideo || sceneData.video || (parsedAst && (parsedAst.hasVideo || parsedAst.video))),
      camera: sceneData.camera || (parsedAst && parsedAst.camera) || null,
      cameraStops: sceneData.cameraStops || (parsedAst && parsedAst.cameraStops) || null,
      quests: sceneData.quests || (parsedAst && parsedAst.quests) || null,
      has3D: Boolean(sceneData.has3D || sceneData.camera || (parsedAst && parsedAst.has3D)),
      interactive: sceneData.interactive || (parsedAst && parsedAst.interactive) || (parsedAst && parsedAst.checkpoints && parsedAst.checkpoints.length ? { checkpoints: parsedAst.checkpoints } : null),
      keyframes: (sceneData.keyframes && sceneData.keyframes.length) ? sceneData.keyframes : ((parsedAst && parsedAst.keyframes) || []),
      subtitles: (sceneData.subtitles && sceneData.subtitles.length) ? sceneData.subtitles : ((parsedAst && parsedAst.subtitles) || []),
      rawBindings: sceneData.bindings || sceneData.rawBindings || (parsedAst && (parsedAst.rawBindings || parsedAst.bindings)) || [],
      stateMachines: sceneData.stateMachines || (parsedAst && parsedAst.stateMachines) || null,
      emitters: sceneData.emitters || (parsedAst && parsedAst.emitters) || null,
      bindInputs: sceneData.bindInputs || (parsedAst && parsedAst.bindInputs) || null,
      vars: sceneData.vars || (parsedAst && parsedAst.vars) || null,
      inputs: sceneData.uiControls || sceneData.inputs || (parsedAst && (parsedAst.uiControls || parsedAst.inputs)) || null,
      uiControls: sceneData.uiControls || (parsedAst && parsedAst.uiControls) || sceneData.inputs || (parsedAst && parsedAst.inputs) || null,
      computed: sceneData.computed || (parsedAst && parsedAst.computed) || null,
      gestures: sceneData.gestures || (parsedAst && parsedAst.gestures) || null,
      keyBindings: sceneData.keyBindings || (parsedAst && parsedAst.keyBindings) || [],
      skills: sceneData.skills || (parsedAst && parsedAst.skills) || [],
      definedSkills: sceneData.definedSkills || (parsedAst && parsedAst.definedSkills) || null,
      controls: sceneData.controls || (parsedAst && parsedAst.controls) || null,
      swfVm: sceneData.swfVm || sceneData.swfVmPayload || (parsedAst && (parsedAst.swfVm || parsedAst.swfVmPayload)) || null,
      swfVmPayload: sceneData.swfVm || sceneData.swfVmPayload || (parsedAst && (parsedAst.swfVm || parsedAst.swfVmPayload)) || null,
      pico8Vm: sceneData.pico8Vm || sceneData.pico8VmPayload || (parsedAst && (parsedAst.pico8Vm || parsedAst.pico8VmPayload)) || null,
      pico8VmPayload: sceneData.pico8Vm || sceneData.pico8VmPayload || (parsedAst && (parsedAst.pico8Vm || parsedAst.pico8VmPayload)) || null,
      bbcVm: sceneData.bbcVm || sceneData.bbcVmPayload || (parsedAst && (parsedAst.bbcVm || parsedAst.bbcVmPayload)) || null,
      bbcVmPayload: sceneData.bbcVm || sceneData.bbcVmPayload || (parsedAst && (parsedAst.bbcVm || parsedAst.bbcVmPayload)) || null,
      physics: sceneData.physics || (parsedAst && parsedAst.physics) || null,
      scopes: sceneData.scopes || (parsedAst && parsedAst.scopes) || [],
      ledgers: sceneData.ledgers || (parsedAst && parsedAst.ledgers) || [],
      entityPools: sceneData.entityPools || (parsedAst && parsedAst.entityPools) || [],
      collisions: sceneData.collisions || (parsedAst && parsedAst.collisions) || [],
      grids: sceneData.grids || (parsedAst && parsedAst.grids) || [],
      clipTimelines: sceneData.clipTimelines || (parsedAst && parsedAst.clipTimelines) || [],
      crosswords: sceneData.crosswords || (parsedAst && parsedAst.crosswords) || [],
      matchBoards: sceneData.matchBoards || (parsedAst && parsedAst.matchBoards) || [],
      circuitLabs: sceneData.circuitLabs || (parsedAst && parsedAst.circuitLabs) || [],
      brickBuilders: sceneData.brickBuilders || (parsedAst && parsedAst.brickBuilders) || [],
      scripts: sceneData.scripts || (parsedAst && parsedAst.scripts) || [],
      shapes: sceneData.shapes || (parsedAst && parsedAst.shapes) || [],
      motions: sceneData.motions || (parsedAst && parsedAst.motions) || [],
      palettes: sceneData.palettes || (parsedAst && parsedAst.palettes) || null,
      coroutines: sceneData.coroutines || (parsedAst && parsedAst.coroutines) || [],
      svgText: svgText,
      astSource: astText || '',
      astbBase64: sceneData.astbBase64 || '',
      mount: sceneData.mount,
      update: sceneData.update,
      render: sceneData.render
    };

    // Mark this custom cartridge as directly mounted so stale boot/preset lookups cannot overwrite it with welcome
    this._customMountedPresetId = id;
    this._customMountedAt = Date.now();

    // Auto-inflate directly into user's IndexedDB vault
    this.putIntoVaultIndexedDb({
      id,
      title: resolvedTitle,
      stage: resolvedStage,
      type: resolvedType,
      svgMarkup: svgText,
      astSource: astText,
      ...(sceneData.astbBase64 ? { astbBase64: sceneData.astbBase64 } : {}),
      source: sceneData.source || 'custom',
      updatedAt: Date.now()
    });

    return this.loadScene(id, shouldPlay, true);
  }

  /**
   * Mounts a cartridge with pre-paint computed evaluation
   */
  mountCartridge(cartridge) {
    return this.initScene(cartridge);
  }

  async loadFromFile(file, shouldPlay = false) {
    let ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    if (!ingest) {
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureFileIngest === 'function') {
        ingest = await _ll.ensureFileIngest().catch(() => null);
      }
    }
    return ingest && typeof ingest.loadFromFile === 'function' ? ingest.loadFromFile.call(this, file, shouldPlay) : false;
  }

  async readFileAsText(file) {
    let ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    if (!ingest) {
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureFileIngest === 'function') {
        ingest = await _ll.ensureFileIngest().catch(() => null);
      }
    }
    return ingest && typeof ingest.readFileAsText === 'function' ? ingest.readFileAsText.call(this, file) : '';
  }

  async loadFiles(fileList, shouldPlay = false) {
    let ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    if (!ingest) {
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureFileIngest === 'function') {
        ingest = await _ll.ensureFileIngest().catch(() => null);
      }
    }
    return ingest && typeof ingest.loadFiles === 'function' ? ingest.loadFiles.call(this, fileList, shouldPlay) : false;
  }

  async loadFromPayload(payload, shouldPlay = false) {
    let ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    if (!ingest) {
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureFileIngest === 'function') {
        ingest = await _ll.ensureFileIngest().catch(() => null);
      }
    }
    return ingest && typeof ingest.loadFromPayload === 'function' ? ingest.loadFromPayload.call(this, payload, shouldPlay) : false;
  }

  async loadFromUrl(url, shouldPlay = false) {
    let ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    if (!ingest) {
      const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
      if (_ll && typeof _ll.ensureFileIngest === 'function') {
        ingest = await _ll.ensureFileIngest().catch(() => null);
      }
    }
    return ingest && typeof ingest.loadFromUrl === 'function' ? ingest.loadFromUrl.call(this, url, shouldPlay) : false;
  }

  validateAstSyntax(astText) {
    const ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    return ingest && typeof ingest.validateAstSyntax === 'function' ? ingest.validateAstSyntax.call(this, astText) : null;
  }

  renderErrorPlaceholder(identifier, message) {
    const ingest = global.ASTFileIngest || (typeof window !== 'undefined' ? window.ASTFileIngest : null);
    if (ingest && typeof ingest.renderErrorPlaceholder === 'function') {
      ingest.renderErrorPlaceholder.call(this, identifier, message);
      return;
    }
    const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
    if (_ll && typeof _ll.ensureFileIngest === 'function') {
      _ll.ensureFileIngest().then((mod) => {
        if (mod && typeof mod.renderErrorPlaceholder === 'function') {
          mod.renderErrorPlaceholder.call(this, identifier, message);
        }
      }).catch(() => {});
    }
  }
  }

  const ASTSceneLoader = {};
  const _integrity = global.ASTSvgIntegrity || (typeof window !== 'undefined' ? window.ASTSvgIntegrity : null);
  if (_integrity && typeof _integrity === 'object') {
    Object.assign(ASTSceneLoader, _integrity);
  }
  const _proto = ASTSceneLoaderMethods.prototype;
  const _names = Object.getOwnPropertyNames(_proto);
  for (let i = 0; i < _names.length; i++) {
    const _name = _names[i];
    if (_name !== 'constructor') {
      ASTSceneLoader[_name] = _proto[_name];
    }
  }

  global.ASTSceneLoader = ASTSceneLoader;
  if (typeof window !== 'undefined') {
    window.ASTSceneLoader = ASTSceneLoader;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
