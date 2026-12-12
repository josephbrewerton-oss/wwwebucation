/**
 * static/player/ast-registry.js
 *
 * Lumina Player (@wwwebucation/lumina-player) — Zero-Bloat AST Scene Registry
 * Copyright (c) 2026 Joseph Brewerton / WWWebucation.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * 100% manifest-driven declarative catalog loader for .ast/.astb/.svg scenes.
 * Zero hardcoded domain/school scenes — all discovery is hydrated dynamically
 * from scenes.manifest.ast (precached in sw.js for air-gapped offline operation)
 * and the browser's IndexedDB Local Vault.
 */

(function (global) {
  'use strict';

  const scenes = Object.create(null);

  // Lazy Zero-Network Neutral Starter Fallbacks (full inline payloads live in static/player/ast-registry-fallbacks.js)
  const FALLBACK_IDS = new Set(['welcome', 'pythagoras']);
  const EMBEDDED_FALLBACKS = Object.create(null);

  const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

  function cleanSceneKey(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const cleaned = raw
      .toLowerCase()
      .trim()
      .replace(/^(demo-|scene-|preset-)/, '')
      .replace(/\.(ast|astb|svg|json)$/, '');
    if (!cleaned || UNSAFE_KEYS.has(cleaned)) return '';
    return cleaned;
  }

  function inferScenePaths(s) {
    const fileBase = s.base || s.id;
    return {
      svgFile: s.svgFile || `cartridges/${fileBase}.svg`,
      astFile: s.astFile || `cartridges/${fileBase}.ast`,
      astbFile: s.astbFile !== undefined ? s.astbFile : `bytecode/${fileBase}.astb`
    };
  }

  const SceneRegistry = {
    _hasDiscovered: false,
    _discoverPromise: null,

    isUnsafeKey(key) {
      return typeof key === 'string' && UNSAFE_KEYS.has(key);
    },

    register(id, scene) {
      if (!id || !scene || typeof scene !== 'object') return null;
      const norm = this.normalizeId(id);
      if (!norm || this.isUnsafeKey(norm) || this.isUnsafeKey(id)) return null;

      const existing = scenes[norm] || null;
      const merged = Object.assign({}, existing || {}, scene, { id: (existing && existing.id) || norm });
      // Never let a sparse partial update overwrite richer manifest metadata with undefined
      if (existing) {
        const preservedKeys = [
          'base', 'type', 'kind', 'isPlayableScene', 'title', 'stage', 'duration',
          'oakId', 'oakUnit', 'subject', 'section', 'has3D', 'svgFile', 'astFile',
          'astbFile', 'video', 'videoFit', 'keyframeCount', 'subtitleCount',
          'bindingsCount', 'hasCheckpoints', 'checkpointCount', 'aliases',
          'svgMarkup', 'svgText', 'astSource', 'astText'
        ];
        for (let i = 0; i < preservedKeys.length; i++) {
          const k = preservedKeys[i];
          if (scene[k] === undefined && existing[k] !== undefined) {
            merged[k] = existing[k];
          }
        }
      }

      scenes[norm] = merged;
      if (norm !== id && !this.isUnsafeKey(id)) {
        scenes[id] = merged;
      }

      // Dynamically index disk stem, Oak codes, unit slugs, and declared aliases (zero hardcoding)
      const aliasKeys = [
        merged.base,
        merged.oakId,
        merged.oakUnit,
        ...(Array.isArray(merged.aliases) ? merged.aliases : [])
      ];
      for (let i = 0; i < aliasKeys.length; i++) {
        const rawKey = aliasKeys[i];
        if (!rawKey || typeof rawKey !== 'string') continue;
        const lower = rawKey.toLowerCase().trim();
        if (lower && lower !== norm && !this.isUnsafeKey(lower)) {
          scenes[lower] = merged;
        }
        const cleaned = cleanSceneKey(rawKey);
        if (cleaned && cleaned !== norm && cleaned !== lower && !this.isUnsafeKey(cleaned)) {
          scenes[cleaned] = merged;
        }
      }

      return merged;
    },

    get(id) {
      if (!id || this.isUnsafeKey(id)) return null;
      const norm = this.normalizeId(id);
      if (!norm || this.isUnsafeKey(norm)) return null;

      // If found in registry but missing embedded markup, attach lazy fallback payload if loaded
      if (scenes[norm] && !scenes[norm].svgMarkup && !scenes[norm].svgText && EMBEDDED_FALLBACKS[norm]) {
        Object.assign(scenes[norm], EMBEDDED_FALLBACKS[norm]);
      }
      if (scenes[norm]) return scenes[norm];
      if (!this.isUnsafeKey(id) && scenes[id]) return scenes[id];

      // Check IndexedDB-backed local store for custom or imported cartridges
      if (global.ASTLocalStore && typeof global.ASTLocalStore.getItem === 'function') {
        try {
          const raw =
            global.ASTLocalStore.getItem('lumina_custom_cartridges_v1') ||
            global.ASTLocalStore.getItem('stj_custom_cartridges_v1');
          if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
              const found = list.find(c => c && (c.id === norm || c.id === id));
              if (found) {
                return this.register(found.id, {
                  id: found.id,
                  type: found.type || 'Sim',
                  title: found.title || found.id,
                  stage: found.stage || 'CUSTOM CARTRIDGE',
                  duration: found.duration || 12.0,
                  svgMarkup: found.svgMarkup || found.svgText,
                  svgText: found.svgMarkup || found.svgText,
                  astSource: found.astSource || found.astText,
                  astText: found.astSource || found.astText
                });
              }
            }
          }
        } catch (_) {}
      }

      // Check hydrated emergency offline fallbacks
      if (EMBEDDED_FALLBACKS[norm]) {
        return this.register(norm, EMBEDDED_FALLBACKS[norm]);
      }

      return null;
    },

    getScene(id) {
      return this.get(id);
    },

    registerFallbacks(map) {
      if (!map || typeof map !== 'object') return;
      const keys = Object.keys(map);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const norm = this.normalizeId(k);
        if (!norm || this.isUnsafeKey(norm)) continue;
        EMBEDDED_FALLBACKS[norm] = map[k];
        FALLBACK_IDS.add(norm);
        if (scenes[norm] && !scenes[norm].svgMarkup && !scenes[norm].svgText) {
          Object.assign(scenes[norm], map[k]);
        }
      }
    },

    hasEmbeddedFallback(id) {
      if (!id || this.isUnsafeKey(id)) return false;
      const norm = this.normalizeId(id);
      if (!norm || this.isUnsafeKey(norm)) return false;
      return Boolean(EMBEDDED_FALLBACKS[norm] || FALLBACK_IDS.has(norm));
    },

    has(id) {
      if (!id || this.isUnsafeKey(id)) return false;
      const norm = this.normalizeId(id);
      if (!norm || this.isUnsafeKey(norm)) return false;
      return Boolean(scenes[norm] || (!this.isUnsafeKey(id) && scenes[id]) || EMBEDDED_FALLBACKS[norm] || FALLBACK_IDS.has(norm));
    },

    list() {
      const seen = new Set();
      const result = [];
      const keys = Object.keys(scenes);
      for (let i = 0; i < keys.length; i++) {
        const s = scenes[keys[i]];
        if (s && s.id && !seen.has(s.id)) {
          seen.add(s.id);
          const paths = inferScenePaths(s);
          const type = s.type || 'Sim';
          const isData = String(type).toLowerCase() === 'data' || s.kind === 'data' || s.isPlayableScene === false;
          result.push({
            id: s.id,
            base: s.base || s.id,
            type,
            kind: s.kind || (isData ? 'data' : 'lab'),
            isPlayableScene: !isData,
            title: s.title || s.id,
            stage: s.stage || 'CURRICULUM',
            duration: s.duration || 14.0,
            oakId: s.oakId || null,
            oakUnit: s.oakUnit || null,
            subject: s.subject || null,
            section: s.section || null,
            has3D: Boolean(s.has3D),
            svgFile: paths.svgFile,
            astFile: paths.astFile,
            astbFile: paths.astbFile,
            video: s.video || null,
            videoFit: s.videoFit || 'contain',
            keyframeCount: s.keyframeCount || (s.keyframes ? s.keyframes.length : 0),
            subtitleCount: s.subtitleCount || (s.subtitles ? s.subtitles.length : 0),
            bindingsCount: s.bindingsCount || 0,
            hasCheckpoints: Boolean(s.hasCheckpoints),
            checkpointCount: s.checkpointCount || 0
          });
        }
      }
      return result;
    },

    normalizeId(id) {
      const clean = cleanSceneKey(id);
      if (!clean) return '';

      // O(1) resolution via dynamically registered scenes & alias keys (id, base, oakId, oakUnit, aliases)
      if (scenes[clean] && scenes[clean].id) {
        return scenes[clean].id;
      }

      // Linear scan fallback for any scene registered directly on global.ASTScenes
      for (const k in scenes) {
        const sc = scenes[k];
        if (!sc || !sc.id) continue;
        if (sc.base && sc.base.toLowerCase() === clean) return sc.id;
        if (sc.oakId && sc.oakId.toLowerCase() === clean) return sc.id;
        if (sc.oakUnit && sc.oakUnit.toLowerCase() === clean) return sc.id;
        if (Array.isArray(sc.aliases) && sc.aliases.some(a => typeof a === 'string' && a.toLowerCase() === clean)) {
          return sc.id;
        }
      }

      return clean;
    },

    parseAstMetadata(content, id) {
      if (!content || typeof content !== 'string') return null;
      const stripped = content.replace(/;[^\n]*/g, '').trim();
      const isDataPack = /^\(:cartridge\b/i.test(stripped) || /:type\s+:data\b/i.test(content);
      const typeMatch = content.match(/:type\s+("Sim"|"Slide"|"App"|"Film"|"Data"|"[^"]+"|[^\s\)]+)/i);
      let type = 'Sim';
      if (isDataPack) {
        type = 'Data';
      } else if (typeMatch) {
        const norm = typeMatch[1].replace(/^"|"$/g, '').toLowerCase();
        if (norm === 'slide' || norm === 'slides' || norm === 'presentation') type = 'Slide';
        else if (norm === 'app' || norm === 'application' || norm === 'tool' || norm === 'lab') type = 'App';
        else if (norm === 'film' || norm === 'video' || norm === 'movie') type = 'Film';
        else if (norm === 'data') type = 'Data';
        else type = 'Sim';
      } else if (/:video\s+|:film\s+/i.test(content)) {
        type = 'Film';
      } else {
        const hasSubtitles = /:subtitles\s*\(/i.test(content);
        const hasGestures = /:gestures\s*\(/i.test(content) || /:draggable\s+/i.test(content);
        const hasCheckpoints = /:interactive\s*\(/i.test(content) || /:checkpoint\s+/i.test(content);
        const hasPhysics = /:physics\s*\(/i.test(content) || /:emitter\s+/i.test(content);
        if (hasSubtitles && !hasGestures && !hasPhysics) {
          type = 'Slide';
        } else if (hasGestures || hasPhysics || hasCheckpoints) {
          type = 'Sim';
        } else {
          type = 'App';
        }
      }
      const titleMatch = content.match(/:title\s+"([^"]+)"/i);
      const stageMatch = content.match(/:stage\s+"([^"]+)"/i);
      const durationMatch = content.match(/:duration\s+([\d\.]+)/i);
      const oakIdMatch = content.match(/:oak-?id\s+"([^"]+)"/i);
      const oakUnitMatch = content.match(/:oak-?unit\s+"([^"]+)"/i);
      const keyframeCount = (content.match(/\(:t\s+[\d\.]+/gi) || []).length;
      const subtitleCount = (content.match(/\(:start\s+[\d\.]+/gi) || []).length;
      const has3D = content.includes(':3d-') || content.includes(':camera');
      const sceneId = id || 'custom-scene';

      return {
        id: sceneId,
        base: sceneId,
        type,
        kind: type === 'Data' ? 'data' : 'lab',
        isPlayableScene: type !== 'Data',
        title: titleMatch ? titleMatch[1] : sceneId,
        stage: stageMatch ? stageMatch[1] : 'CURRICULUM',
        duration: durationMatch ? parseFloat(durationMatch[1]) : 14.0,
        oakId: oakIdMatch ? oakIdMatch[1] : null,
        oakUnit: oakUnitMatch ? oakUnitMatch[1] : null,
        has3D: Boolean(has3D),
        keyframeCount,
        subtitleCount,
        svgFile: `cartridges/${sceneId}.svg`,
        astFile: `cartridges/${sceneId}.ast`,
        astbFile: `bytecode/${sceneId}.astb`
      };
    },

    registerFromAstText(id, content) {
      const meta = this.parseAstMetadata(content, id);
      if (meta) {
        return this.register(id, meta);
      }
      return null;
    },

    /**
     * Dynamically hydrates the scene catalog from scenes.manifest.json and the local IndexedDB Vault.
     * Deduplicates concurrent calls so boot-time callers share a single manifest fetch.
     */
    async autoDiscover(basePath = './') {
      if (this._hasDiscovered) {
        const current = SceneRegistry.list();
        return { totalScenes: current.length, scenes: current };
      }
      if (this._discoverPromise) {
        return this._discoverPromise;
      }

      this._discoverPromise = (async () => {
        const loc = (typeof window !== 'undefined' && window.location) ? window.location : null;
        const pathname = (loc && loc.pathname) ? loc.pathname : '/';
        const currentDir = pathname.substring(0, pathname.lastIndexOf('/') + 1) || './';
        const base = (basePath || currentDir || './').replace(/\/?$/, '/');

        let repoBase = '';
        if (typeof window !== 'undefined' && (window.__AST_BASE_URL__ || window.__AST_ASSET_BASE__)) {
          repoBase = String(window.__AST_BASE_URL__ || window.__AST_ASSET_BASE__).replace(/\/?$/, '/');
        } else if (typeof document !== 'undefined' && document.querySelector('base')?.getAttribute('href')) {
          repoBase = document.querySelector('base').getAttribute('href').replace(/\/?$/, '/');
        } else {
          const playerIdx = pathname.indexOf('/player/');
          if (playerIdx >= 0) {
            repoBase = pathname.slice(0, playerIdx + 1);
          } else if (loc && (loc.hostname === 'github.io' || (loc.hostname || '').endsWith('.github.io'))) {
            const seg = pathname.split('/').filter(Boolean)[0];
            repoBase = seg ? `/${seg}/` : '/';
          } else {
            repoBase = currentDir === '/' ? '/' : currentDir;
          }
        }

        const isInPlayerSubdir = currentDir.endsWith('/player/');
        const hasExplicitCustomBase = Boolean(
          basePath &&
          basePath !== './' &&
          basePath !== '/' &&
          base !== repoBase &&
          base !== currentDir
        );
        const playerManifestAst = isInPlayerSubdir
          ? './scenes.manifest.ast'
          : `${repoBase}player/scenes.manifest.ast`;
        const playerManifestJson = isInPlayerSubdir
          ? './scenes.manifest.json'
          : `${repoBase}player/scenes.manifest.json`;

        const candidateUrls = Array.from(new Set([
          ...(hasExplicitCustomBase ? [`${base}scenes.manifest.ast`] : []),
          playerManifestAst,
          isInPlayerSubdir ? './scenes.manifest.ast' : './player/scenes.manifest.ast',
          `${repoBase}player/scenes.manifest.ast`,
          ...(hasExplicitCustomBase ? [`${base}scenes.manifest.json`] : []),
          playerManifestJson,
          isInPlayerSubdir ? './scenes.manifest.json' : './player/scenes.manifest.json',
          `${repoBase}player/scenes.manifest.json`
        ].filter(Boolean)));

        let loadedManifest = null;
        for (const url of candidateUrls) {
          const manifestRes = await this.loadConfig(url);
          if (manifestRes) {
            loadedManifest = manifestRes;
            break;
          }
        }

        // Hydrate custom/offline cartridges from native IndexedDB Vault
        if (global.ASTLocalStore && typeof global.ASTLocalStore.getVaultCartridges === 'function') {
          try {
            const vaultList = await global.ASTLocalStore.getVaultCartridges();
            if (Array.isArray(vaultList)) {
              vaultList.forEach(c => {
                if (c && c.id && c.svgMarkup && c.astSource) {
                  SceneRegistry.register(c.id, {
                    id: c.id,
                    type: c.type || 'Sim',
                    title: c.title || c.id,
                    stage: c.stage || 'LOCAL VAULT',
                    duration: c.duration || 12.0,
                    svgMarkup: c.svgMarkup,
                    svgText: c.svgMarkup,
                    astSource: c.astSource,
                    astText: c.astSource
                  });
                }
              });
            }
          } catch (_) {}
        }

        const list = SceneRegistry.list();
        if (loadedManifest || list.length > 0) {
          this._hasDiscovered = true;
        }
        return { totalScenes: list.length, scenes: list };
      })();

      try {
        return await this._discoverPromise;
      } finally {
        this._discoverPromise = null;
      }
    },

    parseAstData(input) {
      const len = input.length;
      let i = 0;
      const skip = () => {
        while (i < len) {
          const c = input.charCodeAt(i);
          if (c === 32 || c === 9 || c === 10 || c === 13 || c === 44) i++;
          else if (c === 59) { while (i < len && input.charCodeAt(i) !== 10) i++; }
          else break;
        }
      };
      const readStr = () => {
        const s = i++;
        while (i < len) {
          const c = input.charCodeAt(i);
          if (c === 92) i += 2;
          else if (c === 34) { i++; return JSON.parse(input.slice(s, i)); }
          else i++;
        }
        return '';
      };
      const readAtom = () => {
        const s = i;
        while (i < len) {
          const c = input.charCodeAt(i);
          if (c === 32 || c === 9 || c === 10 || c === 13 || c === 40 || c === 41 || c === 91 || c === 93 || c === 59 || c === 34) break;
          i++;
        }
        return input.slice(s, i);
      };
      const val = () => {
        skip();
        if (i >= len) return null;
        const c = input.charCodeAt(i);
        if (c === 40) {
          i++;
          const o = Object.create(null);
          while (true) {
            skip();
            if (i >= len || input.charCodeAt(i) === 41) { i++; return Object.assign({}, o); }
            const kRaw = input.charCodeAt(i) === 34 ? readStr() : readAtom();
            const k = kRaw.startsWith(':') ? kRaw.slice(1) : kRaw;
            const v = val();
            if (k && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') o[k] = v;
          }
        }
        if (c === 91) {
          i++;
          const a = [];
          while (true) {
            skip();
            if (i >= len || input.charCodeAt(i) === 93) { i++; return a; }
            a.push(val());
          }
        }
        if (c === 34) return readStr();
        const a = readAtom();
        if (a === 'true') return true;
        if (a === 'false') return false;
        if (a === 'nil' || a === 'null') return null;
        const n = Number(a);
        if (a.length > 0 && !Number.isNaN(n)) return n;
        return a.startsWith(':') ? a.slice(1) : a;
      };
      return val();
    },

    async loadConfig(url) {
      if (!url) {
        const loc = (typeof window !== 'undefined' && window.location) ? window.location : null;
        const pathname = (loc && loc.pathname) ? loc.pathname : '/';
        const currentDir = pathname.substring(0, pathname.lastIndexOf('/') + 1) || './';
        url = currentDir.endsWith('/player/') ? './scenes.manifest.ast' : './player/scenes.manifest.ast';
      }
      try {
        const res = await fetch(url).catch(() => null);
        if (!res || !res.ok) return null;

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html')) return null;

        const text = await res.text();
        const trimmed = (text || '').trim();
        if (!trimmed || trimmed.startsWith('<') || trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
          return null; // Reject SPA HTML fallbacks
        }

        const config = trimmed.startsWith('{') ? JSON.parse(trimmed) : this.parseAstData(trimmed);
        if (config && Array.isArray(config.scenes) && config.scenes.length > 0) {
          const curPath = (typeof window !== 'undefined' && window.location && window.location.pathname) ? window.location.pathname : '/';
          const inPlayerDir = curPath.substring(0, curPath.lastIndexOf('/') + 1).endsWith('/player/');
          const fromPlayerSubdir = /(?:^|\/)player\/scenes\.manifest\.(?:ast|json)(?:\?|$)/.test(url);
          const stripParent = !inPlayerDir && fromPlayerSubdir;
          config.scenes.forEach(sc => {
            if (sc && sc.id) {
              if (stripParent) {
                const norm = Object.assign({}, sc);
                if (typeof norm.svgFile === 'string' && norm.svgFile.startsWith('../')) norm.svgFile = norm.svgFile.slice(3);
                if (typeof norm.astFile === 'string' && norm.astFile.startsWith('../')) norm.astFile = norm.astFile.slice(3);
                if (typeof norm.astbFile === 'string' && norm.astbFile.startsWith('../')) norm.astbFile = norm.astbFile.slice(3);
                if (typeof norm.video === 'string' && norm.video.startsWith('../')) norm.video = '/' + norm.video.slice(3);
                SceneRegistry.register(norm.id, norm);
              } else {
                SceneRegistry.register(sc.id, sc);
              }
            }
          });
          return config;
        }
        return null;
      } catch (err) {
        return null;
      }
    }
  };

  global.ASTScenes = scenes;
  global.ASTSceneRegistry = SceneRegistry;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { scenes, SceneRegistry };
  }
})(typeof window !== 'undefined' ? window : globalThis);
