/**
 * static/player/ast-file-ingest.js
 *
 * St Joseph's AST Vector Media Player — Local File, Companion Pair, Payload & URL Ingestion Module
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted peer module for ASTSceneLoader (loaded before ast-loader.js).
 * Zero external dependencies; all methods execute with `this` bound to the ASTVectorPlayerEngine instance.
 * - File/Blob ingestion (.astb, .ast, .ast.svg, .svg, .json, SlideScript, PhET HTML)
 * - Dual companion pair merging (.ast + .svg)
 * - Zero-server URL & Base64 payload decoding
 * - SVG error fallback rendering
 */

(function (global) {
  'use strict';

  class ASTFileIngestMethods {
    /**
     * Ingests local files (.json, .ast, .svg) via File/Blob APIs (e.g. file picker or drag-and-drop).
     * @param {File|Blob} file
     * @param {boolean} shouldPlay
     * @returns {Promise<Object>} Loaded scene
     */
    async loadFromFile(file, shouldPlay = false) {
      if (!file) {
        const err = new Error('[AST Engine] loadFromFile requires a valid File or Blob');
        this.emit('error', { type: 'FILE_LOAD_ERROR', message: err.message });
        throw err;
      }
      const filename = file.name || 'custom-asset';
      const ext = filename.split('.').pop().toLowerCase();
      const isVideoFile = ext === 'mp4' || ext === 'webm' || (typeof file.type === 'string' && file.type.startsWith('video/'));

      if (isVideoFile && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        const rawMime = typeof file.type === 'string' ? file.type.split(';')[0].trim().toLowerCase() : '';
        const safeMime = (rawMime === 'video/mp4' || rawMime === 'video/webm' || rawMime === 'video/ogg')
          ? rawMime
          : (ext === 'webm' ? 'video/webm' : 'video/mp4');
        const safeBlob = typeof file.slice === 'function'
          ? file.slice(0, file.size, safeMime)
          : new Blob([file], { type: safeMime });
        const rawVideoUrl = URL.createObjectURL(safeBlob);
        const blobOrigin = (typeof window !== 'undefined' && window.location && window.location.origin && window.location.origin !== 'null')
          ? `blob:${window.location.origin}/`
          : 'blob:null/';
        const allowedBlobChars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
        let videoUrl = '';
        if (rawVideoUrl && (rawVideoUrl.startsWith(blobOrigin) || rawVideoUrl.startsWith('blob:null/'))) {
          const prefix = rawVideoUrl.startsWith(blobOrigin) ? blobOrigin : 'blob:null/';
          const rawToken = rawVideoUrl.slice(prefix.length);
          let cleanToken = '';
          let valid = rawToken.length >= 8 && rawToken.length <= 128;
          for (let i = 0; valid && i < rawToken.length; i++) {
            const idx = allowedBlobChars.indexOf(rawToken.charAt(i));
            if (idx === -1) valid = false;
            else cleanToken += allowedBlobChars.charAt(idx);
          }
          if (valid) videoUrl = `${prefix}${cleanToken}`;
        }
        const safeVideoUrl = videoUrl;
        const id = filename.replace(/\.[^/.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]/g, '-') || `film-${Date.now()}`;
        const title = filename.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Interactive Film';
        const probed = await new Promise((res) => {
          const fallback = { durationSec: 30.0, width: 800, height: 450 };
          if (typeof document === 'undefined' || !safeVideoUrl) { res(fallback); return; }
          let done = false;
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.muted = true;
          const finish = (info) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            v.onloadedmetadata = null;
            v.onerror = null;
            try { v.removeAttribute('src'); v.load(); } catch (_) {}
            res(info);
          };
          const timer = setTimeout(() => finish(fallback), 3000);
          v.onloadedmetadata = () => {
            const dur = Number.isFinite(v.duration) && v.duration > 0 ? Number(v.duration.toFixed(2)) : 30.0;
            const vw = v.videoWidth > 0 ? v.videoWidth : 800;
            const vh = v.videoHeight > 0 ? v.videoHeight : 450;
            const normW = 800;
            const normH = Math.max(240, Math.min(720, Math.round((vh / vw) * normW)));
            finish({ durationSec: dur, width: normW, height: normH });
          };
          v.onerror = () => finish(fallback);
          v.src = safeVideoUrl;
        });
        const w = probed.width;
        const h = probed.height;
        const trackX = 64;
        const trackW = Math.max(160, w - 128);
        const trackY = h - 18;
        const svgText = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><rect id="film-transparent-backdrop" width="${w}" height="${h}" fill="#000000" fill-opacity="0" pointer-events="none" /><g id="film-hud-group" pointer-events="none"><g id="film-overlays"></g><line x1="${trackX}" y1="${trackY}" x2="${trackX + trackW}" y2="${trackY}" stroke="rgba(248,250,252,0.28)" stroke-width="3" stroke-linecap="round" /><circle id="film-progress-cursor" cx="${trackX}" cy="${trackY}" r="5" fill="#38bdf8" stroke="#ffffff" stroke-width="1.5" /></g></svg>`;
        const safeTitle = title.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        const astSource = `(:scene :id "${id}" :type "Film" :video "${videoUrl}" :video-fit "contain" :title "${safeTitle}" :stage "INTERACTIVE FILM" :duration ${probed.durationSec}\n  (:vars ((:var :name "showOverlays" :val 1 :min 0 :max 1 :step 1 :label "Show Vector Overlays")))\n  (:inputs ((:switch :var "showOverlays" :label "Show Vector Overlays")))\n  (:keyframes ((:t 0.0 :title "${safeTitle}" :rule "Interactive video loaded with pure-SVG overlay stage.")))\n  (:bindings (\n    (:target "#film-hud-group" :attr "opacity" :expr "vars.showOverlays === 0 ? 0 : 1")\n    (:target "#film-progress-cursor" :attr "cx" :expr "${trackX} + t * ${trackW}")\n  ))\n)`;
        const scene = {
          id,
          type: 'Film',
          cartridgeType: 'Film',
          title,
          stage: 'INTERACTIVE FILM',
          duration: probed.durationSec,
          video: videoUrl,
          videoFit: 'contain',
          hasVideo: true,
          svgText,
          astSource,
        };
        const loaded = await this.loadSceneData(scene, shouldPlay);
        this.emit('fileloaded', { filename, type: 'film-video', id: scene.id });
        return loaded;
      }

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => {
          const err = new Error(`Failed to read file "${filename}": ${reader.error?.message}`);
          this.emit('error', { type: 'FILE_READ_ERROR', filename, message: err.message });
          if (this.container) {
            this.renderErrorPlaceholder(filename, err.message);
          }
          reject(err);
        };
        reader.onload = async () => {
          try {
            const id = filename.replace(/\.[^/.]+$/, '').toLowerCase().replace(/[^a-z0-9_-]/g, '-');

            if (ext === 'astb') {
              const bytes = new Uint8Array(reader.result);
              const parsed = this.decompileBytecode(bytes);
              if (!parsed) {
                throw new Error(`Invalid .astb binary cartridge: "${filename}"`);
              }
              const scene = Object.assign({}, parsed, {
                id: parsed.id || id,
                title: parsed.title || filename,
                stage: parsed.stage || 'COMPILED .ASTB CARTRIDGE',
                rawBindings: parsed.bindings || [],
                inputs: parsed.uiControls || parsed.inputs || [],
                svgText: parsed.svgMarkup || '',
              });
              const loaded = this.loadSceneData(scene, shouldPlay);
              this.emit('fileloaded', { filename, type: 'astb', id: scene.id });
              resolve(loaded);
              return;
            }

            const content = String(reader.result || '').trim();

            if (ext === 'json') {
              const json = JSON.parse(content);
              json.id = json.id || id;
              const loaded = this.loadSceneData(json, shouldPlay);
              this.emit('fileloaded', { filename, type: 'json', id: json.id });
              resolve(loaded);
            } else if (ext === 'svg' || (ext !== 'ast' && content.includes('<svg'))) {
              let embeddedAst = '';
              const metaMatch = content.match(/<metadata[^>]*type=["']application\/ast-sexpr["'][^>]*>([\s\S]*?)<\/metadata>/i)
                || content.match(/<script[^>]*type=["'](?:application\/ast-sexpr|text\/ast)["'][^>]*>([\s\S]*?)<\/script>/i)
                || content.match(/<ast-scene[^>]*>([\s\S]*?)<\/ast-scene>/i);

              if (metaMatch && metaMatch[1]) {
                embeddedAst = metaMatch[1].trim();
              } else if (content.includes('(:scene') || content.includes('(:cartridge')) {
                embeddedAst = content;
              }

              let parsed = null;
              if (embeddedAst) {
                try {
                  parsed = this.parseAst(embeddedAst);
                } catch (e) {
                  console.warn('[AST Engine] Notice: Could not parse embedded AST inside SVG:', e);
                }
              }

              const scene = {
                id: (parsed && parsed.id) || id,
                type: (parsed && parsed.type) || undefined,
                cartridgeType: (parsed && (parsed.cartridgeType || parsed.type)) || undefined,
                title: (parsed && parsed.title) || filename,
                stage: (parsed && parsed.stage) || (embeddedAst ? 'HYBRID AST.SVG CAPSULE' : 'CUSTOM SVG'),
                duration: (parsed && parsed.duration) || 10.0,
                camera: (parsed && parsed.camera) || null,
                has3D: Boolean(parsed && parsed.has3D),
                keyframes: (parsed && parsed.keyframes) || [],
                subtitles: (parsed && parsed.subtitles) || [],
                rawBindings: (parsed && parsed.bindings) || [],
                interactive: (parsed && parsed.interactive) || null,
                gestures: (parsed && parsed.gestures) || null,
                stateMachines: (parsed && parsed.stateMachines) || null,
                emitters: (parsed && parsed.emitters) || null,
                bindInputs: (parsed && parsed.bindInputs) || null,
                vars: (parsed && parsed.vars) || {},
                inputs: (parsed && (parsed.uiControls || parsed.inputs)) || [],
                uiControls: (parsed && parsed.uiControls) || null,
                computed: (parsed && parsed.computed) || [],
                physics: (parsed && parsed.physics) || null,
                actors: (parsed && parsed.actors) || [],
                staticElements: (parsed && parsed.staticElements) || [],
                astSource: embeddedAst || '',
                svgText: content
              };

              const loaded = this.loadSceneData(scene, shouldPlay);
              this.emit('fileloaded', { filename, type: embeddedAst ? 'ast.svg' : 'svg', id: scene.id });
              resolve(loaded);
            } else if (ext === 'ast') {
              const parsed = this.parseAst(content);
              const scene = {
                id: (parsed && parsed.id) || id,
                type: (parsed && parsed.type) || undefined,
                cartridgeType: (parsed && (parsed.cartridgeType || parsed.type)) || undefined,
                title: (parsed && parsed.title) || filename,
                stage: (parsed && parsed.stage) || 'CUSTOM AST',
                duration: (parsed && parsed.duration) || 10.0,
                camera: (parsed && parsed.camera) || null,
                has3D: Boolean(parsed && parsed.has3D),
                keyframes: (parsed && parsed.keyframes) || [],
                subtitles: (parsed && parsed.subtitles) || [],
                rawBindings: (parsed && parsed.bindings) || [],
                interactive: (parsed && parsed.interactive) || null,
                gestures: (parsed && parsed.gestures) || null,
                stateMachines: (parsed && parsed.stateMachines) || null,
                emitters: (parsed && parsed.emitters) || null,
                bindInputs: (parsed && parsed.bindInputs) || null,
                vars: (parsed && parsed.vars) || {},
                inputs: (parsed && (parsed.uiControls || parsed.inputs)) || [],
                uiControls: (parsed && parsed.uiControls) || null,
                computed: (parsed && parsed.computed) || [],
                physics: (parsed && parsed.physics) || null,
                actors: (parsed && parsed.actors) || [],
                staticElements: (parsed && parsed.staticElements) || [],
                astSource: content,
                svgText: content.includes('<svg') ? content : ''
              };
              const loaded = this.loadSceneData(scene, shouldPlay);
              this.emit('fileloaded', { filename, type: 'ast', id: scene.id });
              resolve(loaded);
            } else {
              if (content.startsWith('{')) {
                const json = JSON.parse(content);
                resolve(this.loadSceneData(json, shouldPlay));
              } else if (content.startsWith('(')) {
                const parsed = this.parseAst(content);
                resolve(this.loadSceneData({ id, ...parsed }, shouldPlay));
              } else if (content.includes('<svg')) {
                resolve(this.loadSceneData({ id, title: filename, svgText: content }, shouldPlay));
              } else if (content.startsWith('#') || content.includes('Stage:') || content.includes('Shape:')) {
                if (!global.ASTSlideScriptCompiler && global.ASTLazyLoader && typeof global.ASTLazyLoader.ensureCompiler === 'function') {
                  await global.ASTLazyLoader.ensureCompiler();
                }
                if (global.ASTSlideScriptCompiler) {
                  const compiled = global.ASTSlideScriptCompiler.compile(content);
                  resolve(this.loadSceneData(compiled.scene, shouldPlay));
                } else {
                  throw new Error(`SlideScript detected but compiler is not loaded.`);
                }
              } else if (ext === 'html' || ext === 'htm' || ext === 'phet' || (global.ASTPhetBridge && global.ASTPhetBridge.isPhetBundle(content))) {
                if (!global.ASTPhetBridge && global.ASTLazyLoader && typeof global.ASTLazyLoader.ensurePhetBridge === 'function') {
                  await global.ASTLazyLoader.ensurePhetBridge();
                }
                if (global.ASTPhetBridge) {
                  const result = global.ASTPhetBridge.transpilePhet(content, filename);
                  const parsed = this.parseAst(result.astSource);
                  const scene = {
                    id: result.id || id,
                    title: result.title || filename,
                    stage: result.stage || 'HTML5 SIMULATION',
                    duration: result.duration || 12.0,
                    svgText: result.svgText,
                    keyframes: (parsed && parsed.keyframes) || [],
                    subtitles: (parsed && parsed.subtitles) || [],
                    rawBindings: (parsed && parsed.bindings) || []
                  };
                  const loaded = this.loadSceneData(scene, shouldPlay);
                  this.emit('fileloaded', {
                    filename,
                    type: 'phet-transpiled',
                    id: scene.id,
                    title: scene.title,
                    stage: scene.stage,
                    metadata: result.metadata,
                    svgMarkup: result.svgText,
                    astSource: result.astSource
                  });
                  resolve(loaded);
                } else {
                  throw new Error(`HTML5 simulation bundle detected but bridge module is not loaded.`);
                }
              } else {
                throw new Error(`Unsupported file extension: .${ext}. Expected .json, .ast, .svg, .html, or SlideScript.`);
              }
            }
          } catch (parseErr) {
            console.error('[AST Engine] Error parsing file:', filename, parseErr);
            this.emit('error', { type: 'FILE_PARSE_ERROR', filename, message: parseErr.message });
            if (this.container) {
              this.renderErrorPlaceholder(filename, `File parse failed: ${parseErr.message}`);
            }
            reject(parseErr);
          }
        };
        if (ext === 'astb') {
          reader.readAsArrayBuffer(file);
        } else {
          reader.readAsText(file);
        }
      });
    }

    /**
     * Reads a File or Blob as UTF-8 text using a Promise.
     * @param {File|Blob} file
     * @returns {Promise<string>}
     */
    readFileAsText(file) {
      if (!file) return Promise.resolve('');
      if (typeof file.text === 'function') {
        return file.text();
      }
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || '').trim());
        reader.onerror = () => reject(new Error(`Failed to read file "${file.name}": ${reader.error?.message}`));
        reader.readAsText(file);
      });
    }

    /**
     * Loads one or multiple simulation files.
     * @param {FileList|File[]} fileList
     * @param {boolean} shouldPlay
     */
    async loadFiles(fileList, shouldPlay = false) {
      if (!fileList) {
        throw new Error('[AST Engine] loadFiles requires a valid file list');
      }
      const files = Array.from(fileList);
      if (files.length === 0) return null;
      if (files.length === 1) {
        return this.loadFromFile(files[0], shouldPlay);
      }

      const svgFile = files.find(f => {
        const name = (f.name || '').toLowerCase();
        return name.endsWith('.svg') && !name.endsWith('.ast.svg');
      }) || files.find(f => (f.name || '').toLowerCase().endsWith('.svg'));

      const astFile = files.find(f => {
        const name = (f.name || '').toLowerCase();
        return name.endsWith('.ast') || name.endsWith('.json') || name.endsWith('.slidescript');
      });

      if (svgFile && astFile) {
        const [svgContent, astContent] = await Promise.all([
          this.readFileAsText(svgFile),
          this.readFileAsText(astFile)
        ]);

        const astExt = (astFile.name || '').split('.').pop().toLowerCase();
        let parsed = null;
        let interactive = null;
        let gestures = null;
        let stateMachines = null;
        let emitters = null;
        let bindInputs = null;
        let keyframes = [];
        let subtitles = [];
        let rawBindings = [];
        let duration = 10.0;
        let title = astFile.name.replace(/\.[^/.]+$/, '');
        let id = title.toLowerCase().replace(/[^a-z0-9_-]/g, '-');

        if (astExt === 'json') {
          const json = JSON.parse(astContent);
          id = json.id || id;
          title = json.title || title;
          duration = json.duration || duration;
          keyframes = json.keyframes || [];
          subtitles = json.subtitles || [];
          rawBindings = json.bindings || json.rawBindings || [];
          interactive = json.interactive || null;
          gestures = json.gestures || null;
          stateMachines = json.stateMachines || null;
          emitters = json.emitters || null;
          bindInputs = json.bindInputs || null;
        } else if (astExt === 'slidescript') {
          if (!global.ASTSlideScriptCompiler && global.ASTLazyLoader && typeof global.ASTLazyLoader.ensureCompiler === 'function') {
            await global.ASTLazyLoader.ensureCompiler();
          }
          if (global.ASTSlideScriptCompiler) {
            const compiled = global.ASTSlideScriptCompiler.compile(astContent);
            parsed = compiled.scene;
            id = parsed.id || id;
            title = parsed.title || title;
            duration = parsed.duration || duration;
            keyframes = parsed.keyframes || [];
            subtitles = parsed.subtitles || [];
            rawBindings = parsed.rawBindings || [];
          }
        } else {
          parsed = this.parseAst(astContent);
          if (parsed) {
            id = parsed.id || id;
            title = parsed.title || title;
            duration = parsed.duration || duration;
            keyframes = parsed.keyframes || [];
            subtitles = parsed.subtitles || [];
            rawBindings = parsed.bindings || [];
            interactive = parsed.interactive || null;
            gestures = parsed.gestures || null;
            stateMachines = parsed.stateMachines || null;
            emitters = parsed.emitters || null;
            bindInputs = parsed.bindInputs || null;
          }
        }

        const scene = {
          id,
          title,
          stage: `DUAL PAIR (${astFile.name} + ${svgFile.name})`,
          duration,
          bootSound: (parsed && parsed.bootSound) || null,
          camera: (parsed && parsed.camera) || null,
          cameraStops: (parsed && parsed.cameraStops) || null,
          quests: (parsed && parsed.quests) || null,
          has3D: Boolean(parsed && parsed.has3D),
          keyframes,
          subtitles,
          rawBindings,
          interactive,
          gestures,
          stateMachines,
          emitters,
          bindInputs,
          astSource: astContent,
          svgText: svgContent
        };

        const loaded = this.loadSceneData(scene, shouldPlay);
        this.emit('fileloaded', {
          filename: `${astFile.name} + ${svgFile.name}`,
          type: 'companion-pair',
          id: scene.id,
          dualNature: true
        });
        return loaded;
      }

      const primaryFile = files.find(f => /\.(astb|ast|svg|json|html|slidescript)$/i.test(f.name)) || files[0];
      return this.loadFromFile(primaryFile, shouldPlay);
    }

    /**
     * Fast line/column S-expression syntax diagnostic for friendly cartridge authoring errors.
     * Returns null when valid, or { line, col, message } on the first structural typo.
     */
    validateAstSyntax(astText) {
      if (!astText || typeof astText !== 'string') return { line: 1, col: 1, message: 'Empty AST input.' };
      const src = astText.trim();
      if (!src) return { line: 1, col: 1, message: 'Empty AST input.' };
      let line = 1;
      let col = 0;
      let depth = 0;
      let inStr = false;
      let strStartLine = 1;
      let strStartCol = 1;
      let openStack = [];
      for (let i = 0; i < astText.length; i++) {
        const ch = astText[i];
        if (ch === '\n') {
          line++;
          col = 0;
          continue;
        }
        col++;
        if (inStr) {
          if (ch === '\\') {
            i++;
            col++;
            continue;
          }
          if (ch === '"') inStr = false;
          continue;
        }
        if (ch === ';') {
          const nl = astText.indexOf('\n', i);
          if (nl === -1) break;
          i = nl - 1;
          continue;
        }
        if (ch === '"') {
          inStr = true;
          strStartLine = line;
          strStartCol = col;
          continue;
        }
        if (ch === '(') {
          depth++;
          openStack.push({ line, col });
        } else if (ch === ')') {
          depth--;
          if (depth < 0) {
            return { line, col, message: `Unexpected closing ')' at line ${line}, col ${col} (no matching '(').` };
          }
          openStack.pop();
        }
      }
      if (inStr) {
        return { line: strStartLine, col: strStartCol, message: `Unterminated string literal starting at line ${strStartLine}, col ${strStartCol}.` };
      }
      if (depth > 0) {
        const unclosed = openStack[openStack.length - 1] || { line: 1, col: 1 };
        return { line: unclosed.line, col: unclosed.col, message: `Unclosed '(' opened at line ${unclosed.line}, col ${unclosed.col} (${depth} closing ')' missing).` };
      }
      if (!/\(\s*:(?:scene|cartridge)\b/i.test(src)) {
        return { line: 1, col: 1, message: `Missing root (:scene ...) or (:cartridge ...) declaration.` };
      }
      return null;
    }

    /**
     * Loads a simulation directly from a zero-server URL payload string or base64 payload.
     */
    loadFromPayload(payload, shouldPlay = false) {
      if (!payload || typeof payload !== 'string') {
        const err = new Error('[AST Engine] loadFromPayload requires a valid string');
        this.emit('error', { type: 'INVALID_PAYLOAD', message: err.message });
        throw err;
      }

      // Untrusted external URL/hash payloads always execute in strict zero-eval sandbox mode
      this.strictSandbox = true;

      let content = payload.trim();
      if (content.startsWith('base64:')) {
        try {
          content = decodeURIComponent(escape(atob(content.slice(7))));
        } catch (e) {
          try { content = atob(content.slice(7)); } catch {}
        }
      } else if (!content.startsWith('(') && !content.startsWith('{') && !content.startsWith('<') && !content.startsWith('#') && /^[A-Za-z0-9+/=_-]+$/.test(content)) {
        try {
          const rawB64 = content.replace(/-/g, '+').replace(/_/g, '/');
          const decoded = decodeURIComponent(escape(atob(rawB64)));
          if (decoded.startsWith('(') || decoded.startsWith('{') || decoded.startsWith('<') || decoded.startsWith('#')) {
            content = decoded;
          }
        } catch {}
      }

      const id = `payload-${Date.now()}`;

      if (content.startsWith('(')) {
        const syntaxErr = this.validateAstSyntax(content);
        if (syntaxErr) {
          const err = new Error(`AST Syntax Error (line ${syntaxErr.line}, col ${syntaxErr.col}): ${syntaxErr.message}`);
          this.emit('error', { type: 'AST_SYNTAX_ERROR', line: syntaxErr.line, col: syntaxErr.col, message: err.message });
          if (this.container) this.renderErrorPlaceholder('AST Payload', err.message);
          throw err;
        }
        const parsed = this.parseAst(content);
        const scene = {
          id: (parsed && parsed.id) || id,
          type: (parsed && parsed.type) || undefined,
          cartridgeType: (parsed && (parsed.cartridgeType || parsed.type)) || undefined,
          title: (parsed && parsed.title) || 'Decentralized Vector Simulation',
          stage: (parsed && parsed.stage) || 'DECENTRALIZED WEB',
          duration: (parsed && parsed.duration) || 10.0,
          camera: (parsed && parsed.camera) || null,
          has3D: Boolean(parsed && parsed.has3D),
          keyframes: (parsed && parsed.keyframes) || [],
          subtitles: (parsed && parsed.subtitles) || [],
          rawBindings: (parsed && parsed.bindings) || [],
          interactive: (parsed && parsed.interactive) || null,
          gestures: (parsed && parsed.gestures) || null,
          stateMachines: (parsed && parsed.stateMachines) || null,
          emitters: (parsed && parsed.emitters) || null,
          bindInputs: (parsed && parsed.bindInputs) || null,
          vars: (parsed && parsed.vars) || {},
          inputs: (parsed && (parsed.uiControls || parsed.inputs)) || [],
          uiControls: (parsed && parsed.uiControls) || null,
          computed: (parsed && parsed.computed) || [],
          physics: (parsed && parsed.physics) || null,
          entityPools: (parsed && parsed.entityPools) || [],
          collisions: (parsed && parsed.collisions) || [],
          grids: (parsed && parsed.grids) || [],
          clipTimelines: (parsed && parsed.clipTimelines) || [],
          crosswords: (parsed && parsed.crosswords) || [],
          matchBoards: (parsed && parsed.matchBoards) || [],
          circuitLabs: (parsed && parsed.circuitLabs) || [],
          brickBuilders: (parsed && parsed.brickBuilders) || [],
          controls: (parsed && parsed.controls) || null,
          skills: (parsed && parsed.skills) || [],
          actors: (parsed && parsed.actors) || [],
          staticElements: (parsed && parsed.staticElements) || [],
          astSource: content,
          svgText: content.includes('<svg') ? content : ''
        };
        const loaded = this.loadSceneData(scene, shouldPlay);
        this.emit('fileloaded', { filename: `${scene.id}.ast`, type: 'ast-payload', id: scene.id });
        return loaded;
      }

      if (content.startsWith('#') || content.includes('Stage:') || content.includes('Shape:')) {
        if (global.ASTSlideScriptCompiler) {
          const compiled = global.ASTSlideScriptCompiler.compile(content);
          const loaded = this.loadSceneData(compiled.scene, shouldPlay);
          this.emit('fileloaded', { filename: `${compiled.scene.id || id}.slidescript`, type: 'slidescript-payload', id: compiled.scene.id || id });
          return loaded;
        }
        if (global.ASTLazyLoader && typeof global.ASTLazyLoader.ensureCompiler === 'function') {
          return global.ASTLazyLoader.ensureCompiler().then(() => this.loadFromPayload(content, shouldPlay));
        }
      }

      if (content.startsWith('{')) {
        const json = JSON.parse(content);
        const loaded = this.loadSceneData(json, shouldPlay);
        this.emit('fileloaded', { filename: `${json.id || id}.json`, type: 'json-payload', id: json.id || id });
        return loaded;
      }

      if (content.includes('<svg')) {
        return this.loadFromFile(new Blob([content], { type: 'image/svg+xml' }), shouldPlay);
      }

      throw new Error('[AST Engine] Unrecognized payload format: expected AST S-expression, SlideScript, or JSON');
    }

    /**
     * Loads an external standalone cartridge (.astb, .ast, .svg, .ast.svg, or .json) from a same-origin
     * or CORS-enabled HTTPS federated repository (enforcing strictSandbox for cross-origin sources).
     */
    async loadFromUrl(url, shouldPlay = false) {
      if (!url || typeof url !== 'string') {
        const err = new Error('[AST Engine] loadFromUrl requires a valid URL');
        this.emit('error', { type: 'INVALID_URL', message: err.message });
        throw err;
      }
      try {
        let resolvedUrl = url;
        if (url.startsWith('/') && !url.startsWith('//') && typeof window !== 'undefined' && window.location) {
          const path = window.location.pathname || '/';
          const host = window.location.hostname || '';
          let dynamicBase = (window.__AST_BASE_URL__ || window.__AST_ASSET_BASE__ || '').replace(/\/+$/, '') + '/';
          if (dynamicBase === '/') {
            const playerIdx = path.indexOf('/player/');
            if (playerIdx >= 0) {
              dynamicBase = path.slice(0, playerIdx + 1);
            } else if (host === 'github.io' || host.endsWith('.github.io')) {
              const seg = path.split('/').filter(Boolean)[0];
              dynamicBase = seg ? `/${seg}/` : '/';
            }
          }
          if (dynamicBase && dynamicBase !== '/' && !url.startsWith(dynamicBase)) {
            resolvedUrl = dynamicBase.replace(/\/$/, '') + url;
          }
        }
        let isCrossOrigin = false;
        if (typeof window !== 'undefined' && window.location) {
          const parsedUrl = new URL(resolvedUrl, window.location.href);
          const isHttps = parsedUrl.protocol === 'https:';
          const isLocalDev = parsedUrl.protocol === 'http:' && (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1');
          const sameOrigin = parsedUrl.protocol === 'file:'
            ? window.location.protocol === 'file:'
            : parsedUrl.origin === window.location.origin;
          if (!sameOrigin && !isHttps && !isLocalDev) {
            throw new Error(`Blocked unsafe URL protocol "${parsedUrl.protocol}": external cartridges require HTTPS.`);
          }
          isCrossOrigin = !sameOrigin;
          resolvedUrl = parsedUrl.href;
        }
        if (isCrossOrigin) {
          this.strictSandbox = true;
        }
        const res = await fetch(resolvedUrl);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        const cleanUrl = resolvedUrl.split('?')[0].split('#')[0];
        const filename = cleanUrl.split('/').pop() || 'remote-asset';
        const lowerFile = filename.toLowerCase();

        // Companion SVG helper for federated .ast / .astb pairs (e.g. GitHub Pages repo)
        const fetchSiblingSvg = async () => {
          const svgUrl = cleanUrl.replace(/\.(astb|ast)$/i, '.svg');
          if (svgUrl === cleanUrl) return '';
          try {
            const svgRes = await fetch(svgUrl);
            if (svgRes.ok) {
              const svgTxt = await svgRes.text();
              if (svgTxt && svgTxt.includes('<svg')) return svgTxt;
            }
          } catch (_) {}
          return '';
        };

        if (lowerFile.endsWith('.astb')) {
          const buf = await res.arrayBuffer();
          const u8 = new Uint8Array(buf);
          const decompileFn = global.decompileBytecode || (typeof window !== 'undefined' ? window.decompileBytecode : null);
          if (typeof decompileFn !== 'function') {
            throw new Error('ASTB bytecode decoder not loaded.');
          }
          const decoded = decompileFn(u8);
          if (!decoded || !decoded.id) {
            throw new Error('Invalid or corrupted .astb bytecode header.');
          }
          const siblingSvg = await fetchSiblingSvg();
          if (siblingSvg) {
            decoded.svgText = siblingSvg;
          }
          decoded.rawBindings = decoded.bindings || decoded.rawBindings || [];
          const loaded = this.loadSceneData(decoded, shouldPlay);
          this.emit('fileloaded', { filename, type: 'astb-url', id: decoded.id });
          return loaded;
        }

        const text = await res.text();
        if (lowerFile.endsWith('.ast') && !text.includes('<svg')) {
          const syntaxErr = this.validateAstSyntax(text);
          if (syntaxErr) {
            throw new Error(`AST Syntax Error in ${filename} (line ${syntaxErr.line}, col ${syntaxErr.col}): ${syntaxErr.message}`);
          }
          if (typeof global.parseAst !== 'function' && !(typeof window !== 'undefined' && typeof window.parseAst === 'function')) {
            if (global.ASTLazyLoader && typeof global.ASTLazyLoader.ensureParser === 'function') {
              await global.ASTLazyLoader.ensureParser();
            }
          }
          const parsed = this.parseAst(text);
          const siblingSvg = await fetchSiblingSvg();
          const scene = Object.assign({}, parsed, {
            id: (parsed && parsed.id) || filename.replace(/\.ast$/i, ''),
            rawBindings: (parsed && parsed.bindings) || [],
            astSource: text,
            svgText: siblingSvg || ''
          });
          const loaded = this.loadSceneData(scene, shouldPlay);
          this.emit('fileloaded', { filename, type: 'ast-url', id: scene.id });
          return loaded;
        }

        const contentType = (res.headers && typeof res.headers.get === 'function' && res.headers.get('content-type')) || 'text/plain';
        const blob = new Blob([text], { type: contentType });
        try {
          Object.defineProperty(blob, 'name', { value: filename, writable: false });
        } catch {}
        return await this.loadFromFile(blob, shouldPlay);
      } catch (err) {
        console.error('[AST Engine] Failed to load from URL:', url, err);
        this.emit('error', { type: 'URL_LOAD_ERROR', url, message: err.message });
        if (this.container) {
          this.renderErrorPlaceholder(url, err.message);
        }
        throw err;
      }
    }

    renderErrorPlaceholder(identifier, message) {
      if (!this.container || typeof document === 'undefined') return;
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const mk = (tag, attrs = {}, text = null) => {
        const node = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
        if (text !== null) node.textContent = String(text);
        return node;
      };
      const svg = mk('svg', { viewBox: '0 0 800 480', width: '100%', height: '100%' });
      svg.style.background = '#090d16';
      svg.style.borderRadius = '12px';
      svg.appendChild(mk('rect', { x: 20, y: 20, width: 760, height: 440, rx: 16, fill: '#0f172a', stroke: '#ef4444', 'stroke-width': 2, 'stroke-dasharray': '6 6' }));
      svg.appendChild(mk('circle', { cx: 400, cy: 180, r: 42, fill: '#ef4444', 'fill-opacity': '0.12', stroke: '#ef4444', 'stroke-width': '2.5' }));
      svg.appendChild(mk('text', { x: 400, y: 192, fill: '#ef4444', 'font-size': 34, 'font-weight': 'bold', 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' }, '⚠️'));
      svg.appendChild(mk('text', { x: 400, y: 260, fill: '#f8fafc', 'font-size': 20, 'font-weight': '700', 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' }, 'Scene Load Error'));
      svg.appendChild(mk('text', { x: 400, y: 295, fill: '#94a3b8', 'font-size': 14, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' }, message || 'Failed to load vector asset'));
      svg.appendChild(mk('text', { x: 400, y: 325, fill: '#64748b', 'font-size': 12, 'text-anchor': 'middle', 'font-family': 'monospace' }, `Target: ${identifier || 'Unknown'}`));
      const btnGroup = mk('g', { cursor: 'pointer', id: 'error-fallback-action', transform: 'translate(325, 360)' });
      btnGroup.appendChild(mk('rect', { width: 150, height: 38, rx: 19, fill: '#2563eb' }));
      btnGroup.appendChild(mk('text', { x: 75, y: 24, fill: '#ffffff', 'font-size': 13, 'font-weight': 'bold', 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif' }, 'Load Default Scene'));
      btnGroup.onclick = () => {
        this.loadScene('welcome', true);
      };
      svg.appendChild(btnGroup);
      if (typeof this.container.replaceChildren === 'function') this.container.replaceChildren(svg);
      else { this.container.textContent = ''; this.container.appendChild(svg); }
    }
  }

  const ASTFileIngest = {};
  const _proto = ASTFileIngestMethods.prototype;
  const _names = Object.getOwnPropertyNames(_proto);
  for (let i = 0; i < _names.length; i++) {
    const _name = _names[i];
    if (_name !== 'constructor') {
      ASTFileIngest[_name] = _proto[_name];
    }
  }

  global.ASTFileIngest = ASTFileIngest;
  if (typeof window !== 'undefined') {
    window.ASTFileIngest = ASTFileIngest;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
