/**
 * static/player/ast-scene-mount.js
 *
 * St Joseph's AST Vector Media Player — Scene Asset Mounting, Compilation, Video Backdrop & Hot-Reload
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted peer module for ASTVectorPlayerEngine.
 * Zero external dependencies; loaded before ast-engine.js.
 * All methods execute with `this` bound to the ASTVectorPlayerEngine instance.
 */

(function (global) {
  'use strict';

  const _getAST3D = () => global.AST3DEngine || (typeof window !== 'undefined' ? window.AST3DEngine : undefined);

  class ASTSceneMountMethods {
  setupBackdropVideo(scene) {
    if (typeof document === 'undefined') return;

    const stageSvg = this.getStageSvg();
    const parentContainer = (stageSvg && stageSvg.parentElement) || this.container || document.getElementById('player-stage');

    let videoEl = document.getElementById('ast-backdrop-video');
    if (!videoEl && parentContainer) {
      videoEl = document.createElement('video');
      videoEl.id = 'ast-backdrop-video';
      videoEl.setAttribute('playsinline', '');
      videoEl.setAttribute('webkit-playsinline', '');
      videoEl.setAttribute('preload', 'auto');
      videoEl.controls = false;
      videoEl.muted = false;
      videoEl.style.position = 'absolute';
      videoEl.style.top = '0';
      videoEl.style.left = '0';
      videoEl.style.width = '100%';
      videoEl.style.height = '100%';
      videoEl.style.zIndex = '1';
      videoEl.style.pointerEvents = 'none';
      videoEl.style.background = '#000000';
      videoEl.style.display = 'none';

      if (stageSvg && stageSvg.parentNode === parentContainer) {
        parentContainer.insertBefore(videoEl, stageSvg);
      } else {
        parentContainer.appendChild(videoEl);
      }
    }

    this.backdropVideo = videoEl;

    if (stageSvg) {
      stageSvg.style.position = 'relative';
      stageSvg.style.zIndex = '2';
      stageSvg.style.background = 'transparent';
    }

    if (scene && (scene.video || scene.hasVideo)) {
      const videoSrc = scene.video;
      if (videoEl && videoSrc) {
        const playWithAutoplayFallback = (el) => {
          try {
            const p = el.play();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {
                try {
                  el.muted = true;
                  const retry = el.play();
                  if (retry && typeof retry.catch === 'function') retry.catch(() => {});
                } catch (_) {}
              });
            }
          } catch (_) {}
        };

        const currentSrc = videoEl.getAttribute('src');
        const isNewSource = currentSrc !== videoSrc;
        if (isNewSource) {
          this.progress = 0;
          try { videoEl.currentTime = 0; } catch (_) {}
          videoEl.src = videoSrc;
          videoEl.load();
        }
        videoEl.style.objectFit = scene.videoFit || 'contain';
        videoEl.style.display = 'block';

        const onLoadedMeta = () => {
          if (videoEl.duration && Number.isFinite(videoEl.duration) && (!scene.duration || scene.duration === 10.0)) {
            if (scene && typeof scene === 'object' && scene !== Object.prototype && scene !== Function.prototype) {
              Object.defineProperty(scene, 'duration', {
                value: videoEl.duration,
                writable: true,
                configurable: true,
                enumerable: true
              });
            }
            this.durationSec = videoEl.duration;
          }
          if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
            const targetSec = (this.progress || 0) * videoEl.duration;
            if (Math.abs((videoEl.currentTime || 0) - targetSec) > 0.05) {
              try { videoEl.currentTime = targetSec; } catch (_) {}
            }
          }
          if (this.isPlaying) {
            playWithAutoplayFallback(videoEl);
          }
        };
        videoEl.onloadedmetadata = onLoadedMeta;
        videoEl.onerror = (e) => {
          console.warn('[AST Engine] Backdrop video source unavailable or failed to load:', videoSrc, e);
          videoEl.style.display = 'none';
        };

        if (!isNewSource && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
          try { videoEl.currentTime = (this.progress || 0) * videoEl.duration; } catch (_) {}
          if (this.isPlaying && videoEl.paused) {
            playWithAutoplayFallback(videoEl);
          }
        }

        videoEl.onended = () => {
          if (this.loop) {
            this.progress = 0;
            this.lastSpokenIndex = -1;
            try { videoEl.currentTime = 0; } catch (_) {}
            playWithAutoplayFallback(videoEl);
          } else {
            this.progress = 1.0;
            this.pause();
            this.emit('ended', { duration: this.durationSec });
          }
        };
      }
    } else if (videoEl) {
      videoEl.pause();
      videoEl.removeAttribute('src');
      videoEl.style.display = 'none';
      videoEl.onloadedmetadata = null;
      videoEl.onended = null;
    }
  }

  _applyScenePhysics(scene) {
    if (!this.physics || !scene || !scene.physics) return;
    this.physics.clear();
    if (scene.physics.gravity !== undefined) this.physics.setGravity(scene.physics.gravity);
    if (scene.physics.restitution !== undefined) this.physics.setRestitution(scene.physics.restitution);
    if (scene.physics.friction !== undefined) this.physics.setFriction(scene.physics.friction);
    if (scene.physics.substeps !== undefined) this.physics.setSubsteps(scene.physics.substeps);
    if (scene.physics.stiffness !== undefined) this.physics.stiffness = scene.physics.stiffness;
    if (scene.physics.damping !== undefined) this.physics.damping = scene.physics.damping;
    if (scene.physics.drag !== undefined) this.physics.drag = scene.physics.drag;
    if (scene.physics.groundY !== undefined) this.physics.groundY = scene.physics.groundY;
    if (Array.isArray(scene.physics.bodies)) {
      for (let i = 0; i < scene.physics.bodies.length; i++) {
        const b = scene.physics.bodies[i];
        if (b && typeof b === 'object') {
          this.physics.addBody(b);
        }
      }
    }
    if (Array.isArray(scene.physics.springs)) {
      for (let i = 0; i < scene.physics.springs.length; i++) {
        const sp = scene.physics.springs[i];
        if (sp && typeof sp === 'object') {
          this.physics.addSpring(sp);
        }
      }
    }
  }

  mountSceneAsset(scene, container) {
    if (!scene || this._isMounting) return;
    this._isMounting = true;
    try {
      if (this._avm1Vm) {
        try { this._avm1Vm.destroy(); } catch (_) {}
        this._avm1Vm = null;
      }
      if (this._pico8Vm) {
        try { this._pico8Vm.destroy(); } catch (_) {}
        this._pico8Vm = null;
      }
      if (this._bbcVm) {
        try { this._bbcVm.destroy(); } catch (_) {}
        this._bbcVm = null;
      }
      if (this.arcade && typeof this.arcade.destroy === 'function') {
        try { this.arcade.destroy(); } catch (_) {}
      }
      this._avm1VmPending = false;
      this._pico8VmPending = false;
      this._bbcVmPending = false;
      const mountGen = (this._mountGeneration = (this._mountGeneration || 0) + 1);
      this._mountedContainer = container || null;
      this._mountedSceneId = this.activePresetId || scene.id;
      this._versionWarning = null;
      if (scene.minEngine && this.constructor && typeof this.constructor.isCompatible === 'function') {
        const compat = this.constructor.isCompatible(scene.minEngine);
        if (!compat.compatible) {
          this._versionWarning = {
            sceneId: this._mountedSceneId,
            requiredVersion: compat.requiredVersion,
            engineVersion: compat.engineVersion
          };
          console.warn(
            `[AST Engine] Cartridge "${this._mountedSceneId}" requires Lumina Player >= ${compat.requiredVersion} (current: ${compat.engineVersion}).`
          );
          if (typeof this.emit === 'function') {
            try { this.emit('versionWarning', this._versionWarning); } catch (_) {}
          }
          if (typeof window !== 'undefined' && window.parent && window.parent !== window) {
            try {
              window.parent.postMessage({
                type: 'ENGINE_VERSION_WARNING',
                sceneId: this._mountedSceneId,
                requiredVersion: compat.requiredVersion,
                engineVersion: compat.engineVersion
              }, '*');
            } catch (_) {}
          }
        }
      }
      this.setupBackdropVideo(scene);
      if (container && container.style) {
        container.style.isolation = 'isolate';
      }
      const stage = this.getStageSvg();
      if (stage) {
        stage.setAttribute('viewBox', '0 0 800 480');
        this._defaultViewBox = '0 0 800 480';
      }
      if (typeof this.setRenderQuality === 'function') {
        this.setRenderQuality(this._renderQuality || this._swfQuality || 'HIGH');
      }
      if (typeof this._syncMotionPrefClass === 'function') {
        this._syncMotionPrefClass();
      }
      if (typeof this.snapMotionBriefly === 'function') {
        this.snapMotionBriefly();
      }
      if (container) {
        this.ensureMasterDefs(container);
      }
      if (typeof this.initKeyBindings === 'function') {
        this.initKeyBindings(scene);
      }
      if (typeof this.invalidateBindingDomCache === 'function') {
        this.invalidateBindingDomCache();
      } else if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.invalidateDomCache === 'function') {
        global.ASTSharedRenderBoundary.invalidateDomCache();
      }
      this.activeBindings = [];
      this.activeVarBindings = [];
      this._mathsAccelerator = null;
      this._camYawFn = null;
      this._camPitchFn = null;
      this._camYawSrc = null;
      this._camPitchSrc = null;
      this._hasLast3DCam = false;
      this._last3DVarsVer = -1;
      this._all3DTimeIndependent = false;
      this.active3DNodes = [];
      this.active3DLines = [];
      this.active3DRings = [];
      this.active3DPolygons = [];
      this.active3DItems = [];
      if (this._splineChains) this._splineChains.clear();
      this.activeScopes = [];
      this.activeLedgers = [];
      if (this._cpHoldTimers) this._cpHoldTimers.fill(0);
      if (this._cpPassedMask) this._cpPassedMask.fill(0);
      this._cachedElements = null;

      if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.registerSurface === 'function') {
        global.ASTSharedRenderBoundary.registerSurface({
          id: 'player-stage',
          label: scene.title || scene.id || 'AST Player Stage',
          renderMode: 'svg',
          sceneId: scene.id || '',
          svgContainer: container || null,
          stageSvg: stage || null,
        });
      }

      const hasSwfVm = Boolean(scene && (scene._swfProgram || scene.swfVm || scene.swfVmPayload));

      if (hasSwfVm && container) {
        // AVM1 Micro-VM owns the stage DOM directly — skip expensive throwaway mountSvgStage/DOMParser parse!
        if (scene.svgText && stage) {
          const head = String(scene.svgText).slice(0, 512);
          const vbMatch = head.match(/\bviewBox=["']([^"']+)["']/i);
          if (vbMatch && vbMatch[1]) {
            stage.setAttribute('viewBox', vbMatch[1]);
            this._defaultViewBox = vbMatch[1];
          }
        }
        if (typeof container.replaceChildren === 'function') {
          container.replaceChildren();
        } else {
          while (container.firstChild) container.removeChild(container.firstChild);
        }
      } else if (container && scene.svgText) {
        try {
          if (global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.mountSvgStage === 'function') {
            const mountRes = global.ASTSharedRenderBoundary.mountSvgStage({
              container,
              stageSvg: stage,
              surfaceId: 'player-stage',
              svgText: scene.svgText,
            });
            if (mountRes && mountRes.viewBox) {
              this._defaultViewBox = mountRes.viewBox;
            }
            if (!mountRes || !mountRes.mounted) {
              console.warn('[AST Engine] SVG template mounting bypassed due to parse failure.');
            }
          } else {
            let safeSvg = this.sanitizeSvg(scene.svgText);
            safeSvg = safeSvg
              .replace(/&times;/g, '×')
              .replace(/&bull;/g, '•')
              .replace(/&Omega;/g, 'Ω')
              .replace(/&nbsp;/g, '&#160;')
              .replace(/&divide;/g, '÷')
              .replace(/&diams;/g, '♦')
              .replace(/&mdash;/g, '—')
              .replace(/&ne;/g, '≠')
              .replace(/&deg;/g, '°');

            let mounted = false;
            if (safeSvg && typeof document !== 'undefined') {
              const rootSvg = this._buildSafeSvgTree(safeSvg);
              if (rootSvg) {
                const vb = rootSvg.getAttribute('viewBox') || rootSvg.getAttribute('viewbox');
                if (vb && stage) {
                  stage.setAttribute('viewBox', vb);
                  this._defaultViewBox = vb;
                }
                this.sanitizeSvgElement(rootSvg);
                if (typeof container.replaceChildren === 'function') {
                  container.replaceChildren(...rootSvg.childNodes);
                } else {
                  while (container.firstChild) {
                    container.removeChild(container.firstChild);
                  }
                  while (rootSvg.firstChild) {
                    container.appendChild(rootSvg.firstChild);
                  }
                }
                mounted = true;
              }
            }

            if (!mounted && container) {
              console.warn('[AST Engine] SVG template mounting bypassed due to parse failure.');
            }
          }
        } catch (err) {
          console.warn('SVG mount bypassed due to parse failure:', err);
        }
      } else if (container && typeof scene.render === 'function' && typeof scene.mount !== 'function') {
        const rendered = scene.render(this.progress);
        if (typeof Node !== 'undefined' && rendered instanceof Node) {
          container.replaceChildren(rendered);
        } else if (typeof rendered === 'string') {
          try {
            const safeRendered = this.sanitizeSvg(rendered);
            const wrapped = safeRendered.trim().startsWith('<svg')
              ? safeRendered
              : `<svg xmlns="http://www.w3.org/2000/svg">${safeRendered}</svg>`;
            const svgEl = this._buildSafeSvgTree(wrapped);
            if (svgEl) {
              this.sanitizeSvgElement(svgEl);
              if (typeof container.replaceChildren === 'function') {
                container.replaceChildren(...svgEl.childNodes);
              } else {
                container.textContent = '';
                while (svgEl.firstChild) container.appendChild(svgEl.firstChild);
              }
            }
          } catch (e) {
            console.warn('[AST Engine] Rendered SVG string failed to parse safely:', e);
          }
        }
      } else if (container && Array.isArray(scene.shapes) && scene.shapes.length > 0) {
        if (typeof container.replaceChildren === 'function') {
          container.replaceChildren();
        } else {
          while (container.firstChild) container.removeChild(container.firstChild);
        }
      }

      if (container && !hasSwfVm) {
        const _vaultStore = global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null);
        const _prim = global.ASTShapePrimitives || (typeof window !== 'undefined' ? window.ASTShapePrimitives : null);
        let vaultDefsChunks = Array.isArray(scene._vaultDefsChunks) ? scene._vaultDefsChunks : [];
        if (_vaultStore && typeof _vaultStore.hydrateVaultAssetsSync === 'function') {
          try {
            const syncRes = _vaultStore.hydrateVaultAssetsSync(scene, {
              primitivesApi: _prim,
              gesturesApi: this.gestures || global.ASTDirectGestureSubsystem || (typeof window !== 'undefined' ? window.ASTDirectGestureSubsystem : null)
            });
            if (syncRes && Array.isArray(syncRes.defsChunks) && syncRes.defsChunks.length > 0 && vaultDefsChunks.length === 0) {
              vaultDefsChunks = syncRes.defsChunks;
            }
          } catch (_) {}
        }

        if (vaultDefsChunks.length > 0 && container.ownerDocument && _vaultStore && typeof _vaultStore.parseSafeSvgToNodes === 'function') {
          try {
            const svgDoc = container.ownerDocument;
            const SVG_NS = 'http://www.w3.org/2000/svg';
            let defsEl = typeof container.querySelector === 'function' ? container.querySelector('defs') : null;
            if (!defsEl && typeof svgDoc.createElementNS === 'function') {
              defsEl = svgDoc.createElementNS(SVG_NS, 'defs');
              if (container.firstChild) container.insertBefore(defsEl, container.firstChild);
              else container.appendChild(defsEl);
            }
            const buildDefDom = (desc) => {
              const el = svgDoc.createElementNS(SVG_NS, desc.tag);
              if (desc.attrs) {
                for (const k of Object.keys(desc.attrs)) {
                  const v = desc.attrs[k];
                  if (v !== undefined && v !== null && v !== '') el.setAttribute(k, String(v));
                }
              }
              if (desc.text !== undefined) el.textContent = String(desc.text);
              if (Array.isArray(desc.children)) {
                for (let ci = 0; ci < desc.children.length; ci++) el.appendChild(buildDefDom(desc.children[ci]));
              }
              return el;
            };
            if (defsEl) {
              for (let di = 0; di < vaultDefsChunks.length; di++) {
                const chunk = vaultDefsChunks[di];
                if (!chunk || !chunk.id || !chunk.markup) continue;
                const tagKey = String(chunk.id);
                if (typeof defsEl.querySelector === 'function' && defsEl.querySelector(`[data-vault-def="${tagKey}"]`)) continue;
                const parsedDefs = _vaultStore.parseSafeSvgToNodes(chunk.markup);
                for (let ni = 0; ni < parsedDefs.length; ni++) {
                  const defNode = buildDefDom(parsedDefs[ni]);
                  defNode.setAttribute('data-vault-def', tagKey);
                  defsEl.appendChild(defNode);
                }
              }
            }
          } catch (defErr) {
            console.warn('[AST Engine] Vault defs hydration warning:', defErr);
          }
        }

        const hasShapes = Array.isArray(scene.shapes) && scene.shapes.length > 0;
        const hasPlaceholders = typeof container.querySelector === 'function' && Boolean(container.querySelector('[data-primitive]:not([data-primitive-hydrated="1"])'));
        if (hasShapes || hasPlaceholders) {
          if (_prim && typeof _prim.hydrateContainer === 'function') {
            try {
              _prim.hydrateContainer(container, hasShapes ? scene.shapes : null);
            } catch (primErr) {
              console.warn('[AST Engine] Shape primitive hydration warning:', primErr);
            }
          } else {
            const _llPrim = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
            if (_llPrim && typeof _llPrim.ensurePrimitives === 'function') {
              _llPrim.ensurePrimitives().then((loadedPrim) => {
                if (!loadedPrim || this._mountGeneration !== mountGen) return;
                this.mountSceneAsset(scene, container);
                if (typeof this.applyBindings === 'function') this.applyBindings(this.progress);
              }).catch(() => {});
            }
          }
        }
      }

      if (container && typeof scene.mount === 'function') {
        this._cachedElements = scene.mount(container);
      }

      if (
        scene &&
        ((Array.isArray(scene.skills) && scene.skills.length > 0) || scene.definedSkills) &&
        global.ASTGesturesProfile &&
        typeof global.ASTGesturesProfile.expandSceneSkills === 'function'
      ) {
        try {
          const activeSkillsMap = (this.gestures && this.gestures.playerProfile && this.gestures.playerProfile.skills) || null;
          global.ASTGesturesProfile.expandSceneSkills(scene, activeSkillsMap);
        } catch (err) {
          console.warn('[AST Engine] Failed expanding scene skills:', err);
        }
      }

      const hasDomQuery = Boolean(container && typeof container.querySelector === 'function');
      const bindingsList = !hasSwfVm
        ? ((scene.rawBindings && scene.rawBindings.length) ? scene.rawBindings : (scene.bindings || []))
        : [];
      const whenGroupMap = new Map();
      this._whenEvalCache = null;
      if (bindingsList && bindingsList.length) {
        bindingsList.forEach(b => {
          if (b.type === '3d-node' || b.type === '3d-line' || b.type === '3d-ring' || b.type === '3d-polygon') {
            const _3d = _getAST3D();
            if (_3d && typeof _3d.mount3DBinding === 'function') {
              _3d.mount3DBinding.call(this, b, container, hasDomQuery);
            }
          } else if (b.type === 'var-update' && b.varName) {
            let varEvalFn = () => (this.vars ? this.vars[b.varName] : 0);
            try {
              varEvalFn = this.compileAstFn(b.expr || '0');
            } catch (e) {
              console.warn('[AST Engine] Failed compiling var binding:', b.varName, b.expr, e);
            }
            let varWhenFn = null;
            let edgeMode = null;
            let rawGuard = b.onEnter ? String(b.onEnter).trim() : (b.when ? String(b.when).trim() : '');
            if (b.onEnter || rawGuard.startsWith('@enter:')) {
              edgeMode = 'enter';
              if (rawGuard.startsWith('@enter:')) rawGuard = rawGuard.slice(7).trim();
            }
            if (rawGuard) {
              try {
                varWhenFn = this.compileAstFn(rawGuard);
              } catch (e) {
                console.warn('[AST Engine] Failed compiling var when-guard:', b.varName, rawGuard, e);
              }
            }
            this.activeVarBindings.push({
              varName: b.varName,
              evalFn: varEvalFn,
              whenFn: varWhenFn,
              edge: edgeMode,
              lastEdge: false
            });
          } else {
            const node = hasDomQuery ? container.querySelector(b.target) : null;
            if (node) {
              let rawBindFn = null;
              let rawExpr = String(b.expr || '0').trim();
              let affine = b.affine || null;

              if (!affine && rawExpr) {
                const transX = rawExpr.match(/^translate\(\s*([^,]+?)\s*(?:,\s*0\s*)?\)$/);
                const rot = rawExpr.match(/^rotate\(\s*([^,)]+?)(?:\s*,\s*([0-9.-]+)\s*,\s*([0-9.-]+)\s*)?\)$/);
                const coreMath = transX ? transX[1].trim() : (rot ? rot[1].trim() : rawExpr);

                const lin1 = coreMath.match(/^([0-9.-]+)\s*([+-])\s*([0-9.-]+)\s*\*\s*t$/);
                const lin2 = coreMath.match(/^([0-9.-]+)\s*\*\s*t\s*([+-])\s*([0-9.-]+)$/);
                if (lin1) {
                  const c = parseFloat(lin1[1]);
                  const m = (lin1[2] === '-' ? -1 : 1) * parseFloat(lin1[3]);
                  affine = { m, c, transform: transX ? 'translateX' : (rot ? 'rotate' : 'none'), originX: rot && rot[2] ? parseFloat(rot[2]) : null, originY: rot && rot[3] ? parseFloat(rot[3]) : null };
                } else if (lin2) {
                  const m = parseFloat(lin2[1]);
                  const c = (lin2[2] === '-' ? -1 : 1) * parseFloat(lin2[3]);
                  affine = { m, c, transform: transX ? 'translateX' : (rot ? 'rotate' : 'none'), originX: rot && rot[2] ? parseFloat(rot[2]) : null, originY: rot && rot[3] ? parseFloat(rot[3]) : null };
                }
              }

              const isTransformAttr = b.attr === 'transform';
              try {
                rawBindFn = this.compileAstFn(rawExpr.replace(/\\\\'/g, "\\'"));
              } catch (e) {
                console.warn('[AST Engine] Failed compiling expr:', b.expr, e);
                rawBindFn = isTransformAttr ? () => '' : () => 0;
              }

              const boundEval = isTransformAttr
                ? (t, vars, MathObj, comp) => {
                    let val;
                    try {
                      val = typeof rawBindFn === 'function' ? rawBindFn(t, vars, comp, MathObj) : '';
                    } catch {
                      return '';
                    }
                    if (val === 0 || val === '0' || !val) return '';
                    if (typeof val === 'number') return `translate(${val}, 0)`;
                    if (typeof val === 'string' && !val.includes('(')) return `translate(${val}, 0)`;
                    return val;
                  }
                : (t, vars, MathObj, comp) => {
                    try {
                      return typeof rawBindFn === 'function' ? rawBindFn(t, vars, comp, MathObj) : 0;
                    } catch {
                      return 0;
                    }
                  };

              let whenFn = null;
              let whenGroupId = -1;
              if (b.when) {
                const normalizedWhen = String(b.when).replace(/\\\\'/g, "\\'").trim();
                let groupEntry = whenGroupMap.get(normalizedWhen);
                if (!groupEntry) {
                  let compiledWhen = null;
                  try {
                    compiledWhen = this.compileAstFn(normalizedWhen);
                  } catch (_) {
                    compiledWhen = null;
                  }
                  groupEntry = { id: whenGroupMap.size, fn: compiledWhen };
                  whenGroupMap.set(normalizedWhen, groupEntry);
                }
                whenFn = groupEntry.fn;
                whenGroupId = whenFn ? groupEntry.id : -1;
              }

              this.activeBindings.push({
                target: b.target,
                attr: b.attr,
                rawExpr,
                rawWhen: b.when ? String(b.when) : '',
                node,
                affine,
                matrixBuf: affine && (affine.transform === 'translateX' || affine.transform === 'translateY' || affine.transform === 'rotate') ? new Float32Array(6) : null,
                whenFn,
                whenGroupId,
                evalFn: boundEval
              });
            }
          }
        });
      }
      if (whenGroupMap.size > 0) {
        this._whenEvalCache = new Int8Array(whenGroupMap.size);
      }

      // Auto-bind SWF MovieClip <instance>_visible variables to visibility & pointer-events on mount (skipped when AVM1 VM owns stage)
      if (!hasSwfVm && hasDomQuery && scene.vars && typeof scene.vars === 'object') {
        const varKeys = Array.isArray(scene.vars)
          ? scene.vars.map((v) => v && v.name).filter(Boolean)
          : Object.keys(scene.vars);
        for (let i = 0; i < varKeys.length; i++) {
          const vk = varKeys[i];
          if (typeof vk !== 'string' || !vk.endsWith('_visible') || vk.length <= 8) continue;
          const instName = vk.slice(0, -8);
          const targetSel = '#swf-inst-' + instName;
          let node = container.querySelector(targetSel);
          if (!node) {
            node = container.querySelector('[data-swf-name="' + instName + '"]');
          }
          if (!node) continue;
          const hasVis = this.activeBindings.some((ab) => ab.node === node && ab.attr === 'visibility');
          const hasPe = this.activeBindings.some((ab) => ab.node === node && ab.attr === 'pointer-events');
          if (!hasVis) {
            this.activeBindings.push({
              target: targetSel,
              attr: 'visibility',
              rawExpr: `vars.${vk}`,
              rawWhen: '',
              node,
              affine: null,
              matrixBuf: null,
              whenFn: null,
              whenGroupId: -1,
              evalFn: (t, vars) => {
                const raw = vars ? vars[vk] : 0;
                return (raw && raw !== false && Number(raw) > 0) ? 'visible' : 'hidden';
              }
            });
          }
          if (!hasPe) {
            this.activeBindings.push({
              target: targetSel,
              attr: 'pointer-events',
              rawExpr: `vars.${vk}`,
              rawWhen: '',
              node,
              affine: null,
              matrixBuf: null,
              whenFn: null,
              whenGroupId: -1,
              evalFn: (t, vars) => {
                const raw = vars ? vars[vk] : 0;
                return (raw && raw !== false && Number(raw) > 0) ? 'auto' : 'none';
              }
            });
          }
        }
      }

      const _maths = global.ASTMathsEngine || (typeof window !== 'undefined' ? window.ASTMathsEngine : undefined);
      if (!hasSwfVm && _maths && typeof _maths.createSceneAccelerator === 'function') {
        const extraExprs = [];
        const declaredVarNames = [];
        if (scene.vars) {
          if (Array.isArray(scene.vars)) {
            for (let vi = 0; vi < scene.vars.length; vi++) {
              const vd = scene.vars[vi];
              if (vd && vd.name) declaredVarNames.push(String(vd.name));
            }
          } else if (typeof scene.vars === 'object') {
            for (const vk in scene.vars) {
              if (Object.prototype.hasOwnProperty.call(scene.vars, vk)) declaredVarNames.push(vk);
            }
          }
        }
        if (Array.isArray(scene.scopes)) {
          for (let s = 0; s < scene.scopes.length; s++) {
            const sc = scene.scopes[s];
            if (sc && sc.xExpr) extraExprs.push(sc.xExpr);
            if (sc && sc.yExpr) extraExprs.push(sc.yExpr);
          }
        }
        if (Array.isArray(scene.ledgers)) {
          for (let l = 0; l < scene.ledgers.length; l++) {
            const ld = scene.ledgers[l];
            if (!ld) continue;
            if (ld.maxExpr) extraExprs.push(ld.maxExpr);
            if (Array.isArray(ld.terms)) {
              for (let ti = 0; ti < ld.terms.length; ti++) {
                if (ld.terms[ti] && ld.terms[ti].expr) extraExprs.push(ld.terms[ti].expr);
              }
            }
          }
        }
        if (scene.interactive && Array.isArray(scene.interactive.checkpoints)) {
          for (let ci = 0; ci < scene.interactive.checkpoints.length; ci++) {
            const cp = scene.interactive.checkpoints[ci];
            if (cp && cp.passExpr) extraExprs.push(cp.passExpr);
          }
        }
        if (Array.isArray(this.active3DItems)) {
          for (let i = 0; i < this.active3DItems.length; i++) {
            const it = this.active3DItems[i];
            if (!it) continue;
            if (Array.isArray(it._rawCoordExprs)) {
              for (let j = 0; j < it._rawCoordExprs.length; j++) {
                if (typeof it._rawCoordExprs[j] === 'string') extraExprs.push(it._rawCoordExprs[j]);
              }
            }
            if (typeof it._rawSplitExpr === 'string') extraExprs.push(it._rawSplitExpr);
          }
        }
        this._mathsAccelerator = _maths.createSceneAccelerator(
          this.activeBindings,
          scene.computed,
          extraExprs,
          declaredVarNames
        );

        // Classify 3D primitives using transitive isExprTimeDependent so static/var-only geometry
        // skips redundant world-coordinate closure evaluation every frame.
        const isTdFn = this._mathsAccelerator.isExprTimeDependent;
        let all3DStatic = true;
        for (let i = 0; i < this.active3DItems.length; i++) {
          const it = this.active3DItems[i];
          if (!it) continue;
          let coordsTd = false;
          if (Array.isArray(it._rawCoordExprs)) {
            for (let j = 0; j < it._rawCoordExprs.length; j++) {
              const ex = it._rawCoordExprs[j];
              if (ex !== undefined && ex !== null && typeof ex === 'string' && isTdFn(ex, '')) {
                coordsTd = true;
                break;
              }
            }
          }
          it._coordsTimeDependent = coordsTd;
          let splitTd = false;
          if (it._rawSplitExpr && typeof it._rawSplitExpr === 'string') {
            splitTd = isTdFn(it._rawSplitExpr, '');
          }
          it._splitTimeDependent = splitTd;
          if (coordsTd || splitTd) all3DStatic = false;
        }
        this._all3DTimeIndependent = all3DStatic;
      } else {
        this._mathsAccelerator = null;
        this._all3DTimeIndependent = false;
      }

      this._applyScenePhysics(scene);

      this.resetVars();
      this.updateComputedVars();

      try {
        if (container && !hasSwfVm) {
          const dynamicTargets = new Set();

          if (Array.isArray(this.activeBindings)) {
            this.activeBindings.forEach(b => {
              if (b && b.node && b.node.isConnected) {
                dynamicTargets.add(b.node);
              } else if (b && b.target) {
                const freshEl = container.querySelector(b.target);
                if (freshEl) {
                  b.node = freshEl;
                  dynamicTargets.add(freshEl);
                }
              }
            });
          }

          if (Array.isArray(this.active3DItems)) {
            this.active3DItems.forEach(item => {
              if (item && item.domNode && item.domNode.isConnected) {
                dynamicTargets.add(item.domNode);
              }
            });
          }

          if (scene.actors && Array.isArray(scene.actors)) {
            scene.actors.forEach(a => {
              if (a && a.target) {
                const el = container.querySelector(a.target);
                if (el) dynamicTargets.add(el);
              }
            });
          }

          const allowLayerHint = dynamicTargets.size <= 32;
          if (allowLayerHint) {
            dynamicTargets.forEach(el => {
              if (el && el.style && typeof el.style.setProperty === 'function') {
                el.style.setProperty('will-change', 'transform, opacity');
              }
            });
          }

          if (scene.gestures && Array.isArray(scene.gestures)) {
            scene.gestures.forEach(g => {
              if (!g || !g.target) return;
              const el = container.querySelector(g.target);
              if (el) dynamicTargets.add(el);
            });
          }

          dynamicTargets.forEach(node => {
            if (node && node.style) {
              if (allowLayerHint) {
                node.style.willChange = 'transform';
              }
              node.setAttribute('data-kinematic', 'true');
              const isExplicitlyNoPointer =
                (typeof node.getAttribute === 'function' && node.getAttribute('pointer-events') === 'none') ||
                node.style.pointerEvents === 'none';
              if (isExplicitlyNoPointer) {
                node.style.pointerEvents = 'none';
              } else {
                const isInitiallyHidden =
                  (typeof node.getAttribute === 'function' && (
                    node.getAttribute('visibility') === 'hidden' ||
                    node.getAttribute('display') === 'none'
                  )) ||
                  node.style.visibility === 'hidden' ||
                  node.style.display === 'none';
                if (!isInitiallyHidden && node.style.pointerEvents !== 'all') {
                  node.style.pointerEvents = 'auto';
                }
              }
            }
          });

          if (scene.staticElements && Array.isArray(scene.staticElements)) {
            scene.staticElements.forEach(s => {
              const el = container.querySelector(s.target);
              if (el && el.style) {
                el.style.pointerEvents = 'none';
                el.style.contain = 'paint layout';
                el.setAttribute('data-static', 'true');
              }
            });
          } else {
            const directChildren = Array.from(container.children || []);
            const nonRenderTags = new Set(['defs', 'style', 'title', 'desc', 'metadata', 'script']);
            directChildren.forEach(child => {
              if (child.id === 'annotation-ink-root' || child.id === 'dev-overlay-root') return;
              const tag = (child.tagName || '').toLowerCase();
              if (nonRenderTags.has(tag)) return;
              const containsDynamic = Array.from(dynamicTargets).some(dt => child.contains(dt));
              if (!containsDynamic && child.style) {
                child.style.contain = 'paint layout';
                child.setAttribute('data-static', 'true');
              }
            });
          }
        }
      } catch (domOptErr) {
        console.warn('[AST Engine] DOM optimization notice:', domOptErr);
      }

      this.emitters.clear();
      if (scene.emitters && Array.isArray(scene.emitters)) {
        scene.emitters.forEach(emConfig => {
          const em = this.addEmitter(emConfig);
          if (em.phaseExpr) {
            try {
              const rawPhFn = this.compileAstFn(em.phaseExpr);
              if (typeof rawPhFn === 'function') {
                em._phaseEval = (t, vars, MathObj, computed, clamp, lerp, map) =>
                  (typeof rawPhFn === 'function' ? rawPhFn(t, vars, computed, MathObj, clamp, lerp, map) : 0);
              }
            } catch (_) {}
          }
          if (em.clampXExpr) {
            try {
              const rawCxFn = this.compileAstFn(em.clampXExpr);
              if (typeof rawCxFn === 'function') {
                em._clampXEval = (t, vars, MathObj, computed, clamp, lerp, map) =>
                  (typeof rawCxFn === 'function' ? rawCxFn(t, vars, computed, MathObj, clamp, lerp, map) : 0);
              }
            } catch (_) {}
          }
          if (em.speedExpr) {
            try {
              const rawSpdFn = this.compileAstFn(em.speedExpr);
              if (typeof rawSpdFn === 'function') {
                em._speedEval = (t, vars, MathObj, computed, clamp, lerp, map) =>
                  (typeof rawSpdFn === 'function' ? rawSpdFn(t, vars, computed, MathObj, clamp, lerp, map) : 0);
              }
            } catch (_) {}
          }
          if (em.countExpr) {
            try {
              const rawCntFn = this.compileAstFn(em.countExpr);
              if (typeof rawCntFn === 'function') {
                em._countEval = (t, vars, MathObj, computed, clamp, lerp, map) =>
                  (typeof rawCntFn === 'function' ? rawCntFn(t, vars, computed, MathObj, clamp, lerp, map) : 0);
              }
            } catch (_) {}
          }
        });
      }
      if (this.emitters && this.emitters.size > 0) {
        for (const em of this.emitters.values()) {
          em.mount(container);
        }
      }

      // Mount Live Vector Oscilloscopes (:scope) backed by pre-allocated Float32Array ring buffers
      if (scene.scopes && Array.isArray(scene.scopes)) {
        for (let s = 0; s < scene.scopes.length; s++) {
          const scCfg = scene.scopes[s];
          if (!scCfg || !scCfg.target) continue;
          const node = container && typeof container.querySelector === 'function' ? container.querySelector(scCfg.target) : null;
          let plotX = 480;
          let plotY = 100;
          let plotW = 280;
          let plotH = 140;
          if (Array.isArray(scCfg.plot) && scCfg.plot.length >= 4) {
            plotX = scCfg.plot[0];
            plotY = scCfg.plot[1];
            plotW = scCfg.plot[2];
            plotH = scCfg.plot[3];
          } else if (node && typeof node.getAttribute === 'function') {
            const dpx = parseFloat(node.getAttribute('data-plot-x'));
            const dpy = parseFloat(node.getAttribute('data-plot-y'));
            const dpw = parseFloat(node.getAttribute('data-plot-w'));
            const dph = parseFloat(node.getAttribute('data-plot-h'));
            if (Number.isFinite(dpx) && Number.isFinite(dpy) && dpw > 0 && dph > 0) {
              plotX = dpx; plotY = dpy; plotW = dpw; plotH = dph;
            }
          }
          let evalX = () => 0;
          let evalY = () => 0;
          try {
            const rawX = this.compileAstFn(scCfg.xExpr || 't');
            if (typeof rawX === 'function') {
              evalX = (t, vars, MathObj, computed, clamp, lerp, map) =>
                (typeof rawX === 'function' ? rawX(t, vars, computed, MathObj, clamp, lerp, map) : 0);
            }
          } catch (_) {}
          try {
            const rawY = this.compileAstFn(scCfg.yExpr || '0');
            if (typeof rawY === 'function') {
              evalY = (t, vars, MathObj, computed, clamp, lerp, map) =>
                (typeof rawY === 'function' ? rawY(t, vars, computed, MathObj, clamp, lerp, map) : 0);
            }
          } catch (_) {}
          const cap = Math.max(8, Math.min(2048, scCfg.samples || 96));
          const _tdCheck = (this._mathsAccelerator && this._mathsAccelerator.isExprTimeDependent)
            || (_maths && typeof _maths.isTimeDependentExpr === 'function' ? _maths.isTimeDependentExpr : null);
          const _scopeTimeDep = _tdCheck
            ? _tdCheck(scCfg.xExpr || '0', scCfg.yExpr || '0')
            : true;
          this.activeScopes.push({
            target: scCfg.target,
            node,
            capacity: cap,
            rawX: new Float32Array(cap),
            rawY: new Float32Array(cap),
            slotTokens: new Array(cap),
            ptStrings: new Array(cap),
            head: 0,
            count: 0,
            hasLast: false,
            lastSampleX: 0,
            lastSampleY: 0,
            xMin: Array.isArray(scCfg.xRange) ? scCfg.xRange[0] : 0,
            xMax: Array.isArray(scCfg.xRange) ? scCfg.xRange[1] : 30,
            yMin: Array.isArray(scCfg.yRange) ? scCfg.yRange[0] : 0,
            yMax: Array.isArray(scCfg.yRange) ? scCfg.yRange[1] : 100,
            plotX,
            plotY,
            plotW,
            plotH,
            evalX,
            evalY,
            _isTimeDependent: _scopeTimeDep,
            _lastVarsVersion: -1
          });
        }
      }

      // Mount Conservation-Law & Energy-Ledger Meters (:ledger) with pre-allocated Float32Array term buffers
      if (scene.ledgers && Array.isArray(scene.ledgers)) {
        for (let l = 0; l < scene.ledgers.length; l++) {
          const ldCfg = scene.ledgers[l];
          if (!ldCfg || !Array.isArray(ldCfg.terms) || ldCfg.terms.length === 0) continue;
          const terms = ldCfg.terms;
          const evalFns = [];
          for (let ti = 0; ti < terms.length; ti++) {
            let fn = () => 0;
            try {
              const rawFn = this.compileAstFn(terms[ti].expr || '0');
              if (typeof rawFn === 'function') {
                fn = (t, vars, MathObj, computed, clamp, lerp, map) =>
                  (typeof rawFn === 'function' ? rawFn(t, vars, computed, MathObj, clamp, lerp, map) : 0);
              }
            } catch (_) {}
            evalFns.push(fn);
          }
          let maxEvalFn = null;
          if (ldCfg.maxExpr) {
            try {
              const rawMaxFn = this.compileAstFn(ldCfg.maxExpr);
              if (typeof rawMaxFn === 'function') {
                maxEvalFn = (t, vars, MathObj, computed, clamp, lerp, map) =>
                  (typeof rawMaxFn === 'function' ? rawMaxFn(t, vars, computed, MathObj, clamp, lerp, map) : 0);
              }
            } catch (_) {}
          }

          let groupNode = container && typeof container.querySelector === 'function'
            ? (container.querySelector(ldCfg.target || `#${ldCfg.id}`) || container.querySelector(`#${ldCfg.id}`))
            : null;
          const rectNodes = [];
          const valueLabelNodes = [];
          let totalNode = null;
          const lx = typeof ldCfg.x === 'number' ? ldCfg.x : 40;
          const ly = typeof ldCfg.y === 'number' ? ldCfg.y : 400;
          const lw = typeof ldCfg.width === 'number' ? ldCfg.width : 320;
          const lh = typeof ldCfg.height === 'number' ? ldCfg.height : 20;

          if (typeof document !== 'undefined' && container) {
            if (!groupNode) {
              groupNode = document.createElementNS('http://www.w3.org/2000/svg', 'g');
              groupNode.setAttribute('id', ldCfg.id);
              groupNode.setAttribute('class', 'ast-conservation-ledger');
              container.appendChild(groupNode);
            } else {
              groupNode.replaceChildren();
            }
            const track = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            track.setAttribute('x', String(lx));
            track.setAttribute('y', String(ly));
            track.setAttribute('width', String(lw));
            track.setAttribute('height', String(lh));
            track.setAttribute('rx', '4');
            track.setAttribute('fill', '#0f172a');
            track.setAttribute('stroke', '#334155');
            track.setAttribute('stroke-width', '1.2');
            groupNode.appendChild(track);

            for (let ti = 0; ti < terms.length; ti++) {
              const segRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
              segRect.setAttribute('x', String(lx));
              segRect.setAttribute('y', String(ly + 1));
              segRect.setAttribute('width', '0');
              segRect.setAttribute('height', String(Math.max(4, lh - 2)));
              segRect.setAttribute('fill', terms[ti].color || '#38bdf8');
              groupNode.appendChild(segRect);
              rectNodes.push(segRect);

              const swatch = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
              const legX = lx + ti * Math.floor(lw / Math.min(3, terms.length));
              const legY = ly + lh + 7;
              swatch.setAttribute('x', String(legX));
              swatch.setAttribute('y', String(legY));
              swatch.setAttribute('width', '8');
              swatch.setAttribute('height', '8');
              swatch.setAttribute('rx', '2');
              swatch.setAttribute('fill', terms[ti].color || '#38bdf8');
              groupNode.appendChild(swatch);

              const legTxt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
              legTxt.setAttribute('x', String(legX + 12));
              legTxt.setAttribute('y', String(legY + 8));
              legTxt.setAttribute('fill', '#cbd5e1');
              legTxt.setAttribute('font-size', '9.5');
              legTxt.setAttribute('font-family', 'monospace');
              legTxt.textContent = `${terms[ti].label}: 0`;
              groupNode.appendChild(legTxt);
              valueLabelNodes.push(legTxt);
            }

            totalNode = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            totalNode.setAttribute('x', String(lx + lw));
            totalNode.setAttribute('y', String(ly - 5));
            totalNode.setAttribute('fill', '#94a3b8');
            totalNode.setAttribute('font-size', '9.5');
            totalNode.setAttribute('font-weight', '700');
            totalNode.setAttribute('text-anchor', 'end');
            totalNode.setAttribute('font-family', 'monospace');
            totalNode.textContent = '';
            groupNode.appendChild(totalNode);
          }

          let _ledgerTimeDep = true;
          const _tdCheckL = (this._mathsAccelerator && this._mathsAccelerator.isExprTimeDependent)
            || (_maths && typeof _maths.isTimeDependentExpr === 'function' ? _maths.isTimeDependentExpr : null);
          if (_tdCheckL) {
            _ledgerTimeDep = Boolean(ldCfg.maxExpr && _tdCheckL(ldCfg.maxExpr, ''));
            if (!_ledgerTimeDep) {
              for (let ti = 0; ti < terms.length; ti++) {
                if (_tdCheckL(terms[ti] && terms[ti].expr, '')) {
                  _ledgerTimeDep = true;
                  break;
                }
              }
            }
          }

          this.activeLedgers.push({
            id: ldCfg.id,
            unit: ldCfg.unit || '',
            x: lx,
            y: ly,
            width: lw,
            height: lh,
            terms,
            evalFns,
            maxEvalFn,
            values: new Float32Array(terms.length),
            lastValues: new Float32Array(terms.length),
            hasLast: false,
            rectNodes,
            valueLabelNodes,
            totalNode,
            _isTimeDependent: _ledgerTimeDep,
            _lastVarsVersion: -1
          });
        }
      }

      // Pre-compile manipulation checkpoint :pass-expr evaluators
      if (scene.interactive && Array.isArray(scene.interactive.checkpoints)) {
        for (let ci = 0; ci < scene.interactive.checkpoints.length; ci++) {
          const cp = scene.interactive.checkpoints[ci];
          if (cp && cp.passExpr) {
            const _tdCheckC = (this._mathsAccelerator && this._mathsAccelerator.isExprTimeDependent)
              || (_maths && typeof _maths.isTimeDependentExpr === 'function' ? _maths.isTimeDependentExpr : null);
            cp._isTimeDependent = _tdCheckC
              ? _tdCheckC(cp.passExpr, '')
              : true;
            cp._lastVarsVersion = -1;
            cp._lastCondMet = false;
          }
          if (cp && cp.passExpr && !cp._passEvalFn) {
            let evalFn = () => false;
            try {
              const rawPassFn = this.compileAstFn(cp.passExpr);
              evalFn = typeof rawPassFn === 'function'
                ? (t, vars, MathObj, computed, clamp, lerp, map) =>
                    Boolean(typeof rawPassFn === 'function' ? rawPassFn(t, vars, computed, MathObj, clamp, lerp, map) : false)
                : () => false;
            } catch (_) {
              evalFn = () => false;
            }
            Object.defineProperty(cp, '_passEvalFn', {
              value: evalFn,
              writable: true,
              configurable: true,
              enumerable: false
            });
          }
        }
      }

      // Initialize zero-GC Lab CSV log columnar buffers
      this._initLabLogBuffers();

      if (!hasSwfVm && scene.bindInputs && Array.isArray(scene.bindInputs)) {
        scene.bindInputs.forEach(bi => this.registerBindInput(bi));
      }

      this.stateMachines.clear();
      if (!hasSwfVm && scene.stateMachines && Array.isArray(scene.stateMachines)) {
        scene.stateMachines.forEach(smConfig => {
          this.addStateMachine(smConfig);
        });
      }
      if (!hasSwfVm && typeof this.initPalettes === 'function') {
        this.initPalettes(scene);
      }
      if (!hasSwfVm && typeof this.initCoroutines === 'function') {
        this.initCoroutines(scene);
      }

      // Pre-classify scene execution mode once per mount (eliminates per-frame Object.keys allocation in tick)
      const swfVm = (scene && (scene._swfProgram || scene.swfVm || scene.swfVmPayload)) || null;
      const hasArcadePrimitives = Boolean(
        !swfVm && scene && (
          (Array.isArray(scene.entityPools) && scene.entityPools.length > 0) ||
          (Array.isArray(scene.collisions) && scene.collisions.length > 0) ||
          (Array.isArray(scene.grids) && scene.grids.length > 0) ||
          (Array.isArray(scene.clipTimelines) && scene.clipTimelines.length > 0) ||
          (Array.isArray(scene.crosswords) && scene.crosswords.length > 0) ||
          (Array.isArray(scene.matchBoards) && scene.matchBoards.length > 0) ||
          (Array.isArray(scene.circuitLabs) && scene.circuitLabs.length > 0) ||
          (Array.isArray(scene.brickBuilders) && scene.brickBuilders.length > 0) ||
          (Array.isArray(scene.chips) && scene.chips.length > 0)
        )
      );
      const hasMathMotions = Boolean(!swfVm && scene && Array.isArray(scene.motions) && scene.motions.length > 0);
      const hasTrackers = Boolean(!swfVm && scene && Array.isArray(scene.trackers) && scene.trackers.length > 0);
      const hasRasterLayers = Boolean(!swfVm && scene && Array.isArray(scene.rasterLayers) && scene.rasterLayers.length > 0);
      this._isSlideScene = Boolean(scene && (scene.type === 'Slide' || scene.cartridgeType === 'Slide'));
      this._isFilmScene = Boolean(scene && (scene.type === 'Film' || scene.cartridgeType === 'Film' || scene.video || scene.hasVideo));
      this._isDynamicScene = !this._isSlideScene && !this._isFilmScene && Boolean(
        this.isContinuousSim || this.isDynamicSim || swfVm || hasArcadePrimitives || hasMathMotions || hasRasterLayers || (scene && (
          scene.continuous || scene.isContinuous || scene.type === 'Sim' || scene.cartridgeType === 'Sim' ||
          (scene.vars && (Array.isArray(scene.vars) ? scene.vars.length > 0 : Object.keys(scene.vars).length > 0)) ||
          typeof scene.mount === 'function'
        ))
      );
      this._lastOrbitTransform = '';
      this._lastOrbitTransition = '';
      this._last3DSortKeys = null;

      if (hasArcadePrimitives) {
        const stageSvgEl = this.getStageSvg();
        const mountArcadeNow = (ArcadeCtor, isAsync = false) => {
          if (this._mountGeneration !== mountGen) return;
          if (!ArcadeCtor) return;
          if (typeof ArcadeCtor.registerWithGestures === 'function') {
            ArcadeCtor.registerWithGestures();
          }
          if (!this.arcade) {
            this.arcade = new ArcadeCtor(this);
          }
          this.arcade.mount(scene, stageSvgEl || this.getStageSvg());
          if (isAsync) {
            const gVm = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
            if (gVm && typeof gVm.expandSceneSkills === 'function') {
              gVm.invalidateGestureCache && gVm.invalidateGestureCache();
              const expanded = gVm.expandSceneSkills(scene, gVm.playerProfile && gVm.playerProfile.skills);
              if (expanded && scene && scene.vars && this.vars) {
                for (const [vk, vm] of Object.entries(scene.vars)) {
                  if (!(vk in this.vars)) {
                    this.vars[vk] = (vm && typeof vm === 'object' && vm.defaultValue !== undefined) ? vm.defaultValue : vm;
                  }
                }
                if (this.arcade && typeof this.arcade.syncVars === 'function') {
                  this.arcade.syncVars();
                }
              }
              if (typeof gVm._syncCartridgeControls === 'function') gVm._syncCartridgeControls();
            }
            if (typeof this.applyBindings === 'function') {
              this.applyBindings(this.progress || 0);
            }
            if (gVm && typeof gVm.enhanceSceneInteractivity === 'function') {
              gVm.enhanceSceneInteractivity();
            }
          }
        };
        const _Arcade = global.ASTArcadeRuntime || (typeof window !== 'undefined' ? window.ASTArcadeRuntime : null);
        const _ll = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
        const _arcadePeersReady = Boolean(
          _Arcade && (
            !_ll || typeof _ll.hasArcadeForScene !== 'function'
              ? (
                  (!(Array.isArray(scene.crosswords) && scene.crosswords.length > 0) || Boolean(global.ASTCrosswordGrid)) &&
                  (!(Array.isArray(scene.matchBoards) && scene.matchBoards.length > 0) || Boolean(global.ASTMatchBoard)) &&
                  (!(Array.isArray(scene.circuitLabs) && scene.circuitLabs.length > 0) || Boolean(global.ASTCircuitLab)) &&
                  (!(Array.isArray(scene.brickBuilders) && scene.brickBuilders.length > 0) || Boolean(global.ASTBrickBuilder)) &&
                  (!(Array.isArray(scene.chips) && scene.chips.length > 0) || Boolean(global.ASTChipBus))
                )
              : _ll.hasArcadeForScene(scene)
          )
        );
        if (_arcadePeersReady) {
          mountArcadeNow(_Arcade, false);
        } else if (_ll && typeof _ll.ensureArcade === 'function') {
          _ll.ensureArcade(this, scene).then((LoadedCtor) => {
            mountArcadeNow(LoadedCtor, true);
          }).catch(() => {});
        } else if (_Arcade) {
          mountArcadeNow(_Arcade, false);
        }
      }

      const needsMapSkill = Boolean(
        scene && (
          (Array.isArray(scene.skills) && scene.skills.some(s => s && (s.id === 'interactive-map' || s.name === 'interactive-map'))) ||
          (Array.isArray(scene.gestures) && scene.gestures.some(g => g && typeof g.action === 'string' && g.action.startsWith('map-')))
        )
      );
      if (needsMapSkill && !global.ASTGesturesMap && !(typeof window !== 'undefined' && window.ASTGesturesMap)) {
        const _llMap = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
        if (_llMap && typeof _llMap.ensureMapSkill === 'function') {
          _llMap.ensureMapSkill().catch(() => {});
        }
      }

      const hasSceneScripts = Boolean(scene && Array.isArray(scene.scripts) && scene.scripts.length > 0);
      if (hasSceneScripts) {
        const mountScriptVmNow = (ScriptVmCtor, isAsync = false) => {
          if (this._mountGeneration !== mountGen) return;
          if (!ScriptVmCtor) return;
          if (typeof ScriptVmCtor.registerWithGestures === 'function') {
            ScriptVmCtor.registerWithGestures();
          }
          if (!this.scriptVm) {
            this.scriptVm = new ScriptVmCtor(this);
          }
          this.scriptVm.mount(scene);
          if (isAsync) {
            if (typeof this.updateComputedVars === 'function') {
              this.updateComputedVars(this.progress || 0);
            }
            if (typeof this.applyBindings === 'function') {
              this.applyBindings(this.progress || 0);
            }
          }
        };
        const _ScriptVm = global.ASTScriptVM || (typeof window !== 'undefined' ? window.ASTScriptVM : null);
        if (_ScriptVm) {
          mountScriptVmNow(_ScriptVm, false);
        } else {
          const _llScript = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
          if (_llScript && typeof _llScript.ensureScriptVm === 'function') {
            _llScript.ensureScriptVm(this).then((LoadedVm) => {
              mountScriptVmNow(LoadedVm, true);
            }).catch(() => {});
          }
        }
      } else if (this.scriptVm && typeof this.scriptVm.mount === 'function') {
        this.scriptVm.mount(null);
      }

      if (hasMathMotions) {
        const stageSvgForMotion = this.getStageSvg();
        const mountMathMotionNow = (MathMod, isAsync = false) => {
          if (this._mountGeneration !== mountGen) return;
          if (!MathMod || !MathMod.MotionRuntime) return;
          if (!this.mathMotion) {
            this.mathMotion = new MathMod.MotionRuntime(this);
          }
          this.mathMotion.mount(scene, stageSvgForMotion || this.getStageSvg());
          if (isAsync) {
            if (typeof this.updateComputedVars === 'function') this.updateComputedVars(this.progress || 0);
            if (typeof this.applyBindings === 'function') this.applyBindings(this.progress || 0);
          }
        };
        const _MathMod = global.ASTMathPrimitives || (typeof window !== 'undefined' ? window.ASTMathPrimitives : null);
        if (_MathMod) {
          mountMathMotionNow(_MathMod, false);
        } else {
          const _llMath = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
          if (_llMath && typeof _llMath.ensureMathPrimitives === 'function') {
            _llMath.ensureMathPrimitives(this).then((LoadedMath) => {
              mountMathMotionNow(LoadedMath, true);
            }).catch(() => {});
          }
        }
      } else if (this.mathMotion && typeof this.mathMotion.mount === 'function') {
        this.mathMotion.mount(null, null);
      }

      if (hasTrackers) {
        const mountTrackerNow = (TrackerMod) => {
          if (this._mountGeneration !== mountGen) return;
          if (!TrackerMod || !TrackerMod.TrackerRuntime) return;
          if (typeof TrackerMod.registerWithGestures === 'function') {
            TrackerMod.registerWithGestures();
          }
          if (!this.audioTracker) {
            this.audioTracker = new TrackerMod.TrackerRuntime(this);
          }
          this.audioTracker.mount(scene);
        };
        const _TrackerMod = global.ASTAudioTracker || (typeof window !== 'undefined' ? window.ASTAudioTracker : null);
        if (_TrackerMod) {
          mountTrackerNow(_TrackerMod);
        } else {
          const _llTrk = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
          if (_llTrk && typeof _llTrk.ensureAudioTracker === 'function') {
            _llTrk.ensureAudioTracker(this).then((LoadedTrk) => {
              mountTrackerNow(LoadedTrk);
            }).catch(() => {});
          }
        }
      } else if (this.audioTracker && typeof this.audioTracker.mount === 'function') {
        this.audioTracker.mount(null);
      }

      if (hasRasterLayers) {
        const stageSvgForRaster = this.getStageSvg();
        const mountRasterNow = (RasterMod) => {
          if (this._mountGeneration !== mountGen) return;
          if (!RasterMod || !RasterMod.RasterLayerRuntime) return;
          if (!this.rasterLayer) {
            this.rasterLayer = new RasterMod.RasterLayerRuntime(this);
          }
          this.rasterLayer.mount(scene, container, stageSvgForRaster || this.getStageSvg());
        };
        const _RasterMod = global.ASTRasterLayer || (typeof window !== 'undefined' ? window.ASTRasterLayer : null);
        if (_RasterMod) {
          mountRasterNow(_RasterMod);
        } else {
          const _llRst = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
          if (_llRst && typeof _llRst.ensureRasterLayer === 'function') {
            _llRst.ensureRasterLayer(this).then((LoadedRst) => {
              mountRasterNow(LoadedRst);
            }).catch(() => {});
          }
        }
      } else if (this.rasterLayer && typeof this.rasterLayer.unmount === 'function') {
        this.rasterLayer.unmount();
      }

      if (!swfVm) {
        this.applyBindings(this.progress);
        this.translateInStageLabels();
      }

      // Register native AST scene skills/vars into shared trait registry when loaded
      const evtBus = global.ASTEventBus || (typeof window !== 'undefined' ? window.ASTEventBus : null);
      if (evtBus) {
        if (!this.events && evtBus.ASTEventDispatcher) this.events = new evtBus.ASTEventDispatcher(this);
        if (!this.traits && evtBus.ASTTraitRegistry) this.traits = new evtBus.ASTTraitRegistry();
        if (this.traits && scene) {
          this.traits.clear('ast-skill');
          const skillList = Array.isArray(scene.skills) ? scene.skills : [];
          for (let si = 0; si < skillList.length; si++) {
            const sk = skillList[si];
            if (sk && sk.id) {
              this.traits.register({
                name: String(sk.id),
                superName: 'ASTSkill',
                source: 'ast-skill',
                slots: Object.keys(scene.vars || {}).map((vn) => ({ name: vn, type: typeof scene.vars[vn], kind: 'var' })),
                methods: [],
                events: [],
              });
            }
          }
        }
      }

      // Lazy-mount pure-SVG AVM1 or AVM2 Micro-VM when the scene carries an embedded (:swf-vm "...") program
      if (swfVm && container) {
        const stageSvgEl = this.getStageSvg();
        const docRef = typeof document !== 'undefined' ? document : null;

        const mountDecodedSwfProgram = (swfProgramObj) => {
          if (this._mountGeneration !== mountGen || this._mountedContainer !== container) return;
          const isAs3Executable = Boolean(
            swfProgramObj &&
            swfProgramObj.as3 === 1 &&
            Array.isArray(swfProgramObj.abc) &&
            swfProgramObj.abc.length > 0
          );

          const bootSwfVm = (RuntimeCtor) => {
            if (this._mountGeneration !== mountGen || this._mountedContainer !== container) return;
            this._avm1VmPending = false;
            if (!RuntimeCtor) return;
            if (this._avm1Vm) {
              try { this._avm1Vm.destroy(); } catch (_) {}
              this._avm1Vm = null;
              this._swfVm = null;
            }
            try {
              const vm = new RuntimeCtor(swfProgramObj || swfVm, {
                engine: this,
                doc: docRef,
                stageSvg: stageSvgEl,
                container
              });
              if (scene && vm.program) {
                scene._swfProgram = vm.program;
              }
              vm.mount(container, stageSvgEl);
              const activeQ = this._renderQuality || this._swfQuality || 'HIGH';
              if (typeof vm.setQuality === 'function') {
                vm.setQuality(activeQ);
              }
              this._avm1Vm = vm;
              this._swfVm = vm;
              this.emit('avm1mounted', {
                id: scene.id,
                swfVer: vm.swfVer,
                frameCount: vm.rootClip ? vm.rootClip._totalframes : 1,
                entryFrame: (vm.program && vm.program.ef) || 1,
                isAs3: Boolean(vm.program && vm.program.as3),
                runtime: isAs3Executable ? 'avm2' : 'avm1'
              });
              if (typeof this.notifyParent === 'function') {
                this.notifyParent({
                  type: 'MEDIA_INPUT_STATE',
                  active: true,
                  preset: scene.id,
                  runtime: isAs3Executable ? 'avm2' : 'avm1'
                });
              }
            } catch (avmErr) {
              console.warn(`[AST Engine] ${isAs3Executable ? 'AVM2' : 'AVM1'} Micro-VM boot fallback to declarative AST:`, avmErr);
            }
          };

          const needsAvm2BitmapData = (() => {
            if (!isAs3Executable) return false;
            if (swfProgramObj.bm && Object.keys(swfProgramObj.bm).length > 0) return true;
            if (Array.isArray(swfProgramObj.abc)) {
              const shared = global.__AST_SWF_SHARED__ || (typeof window !== 'undefined' ? window.__AST_SWF_SHARED__ : null);
              for (let ai = 0; ai < swfProgramObj.abc.length; ai++) {
                const rawAbc = swfProgramObj.abc[ai];
                const b64 = typeof rawAbc === 'string' ? rawAbc : (rawAbc && rawAbc.b64);
                if (!b64) continue;
                try {
                  const bytes = shared && typeof shared.decodeBase64ToBytes === 'function'
                    ? shared.decodeBase64ToBytes(b64)
                    : null;
                  if (!bytes) return true;
                  let text = '';
                  for (let bi = 0; bi < bytes.length; bi++) {
                    const ch = bytes[bi];
                    text += ch >= 32 && ch <= 126 ? String.fromCharCode(ch) : ' ';
                  }
                  if (/\b(?:BitmapData|Bitmap|BitmapAsset|Loader)\b/.test(text)) return true;
                } catch (_) {
                  return true;
                }
              }
            }
            return false;
          })();

          const existingCtor = isAs3Executable
            ? (global.ASTAVM2Runtime || (typeof window !== 'undefined' ? window.ASTAVM2Runtime : null))
            : (global.ASTAVM1Runtime || (typeof window !== 'undefined' ? window.ASTAVM1Runtime : null));
          const lazy = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);

          if (existingCtor) {
            const hasAvm2Bmd = Boolean(global.__AST_AVM2__ && global.__AST_AVM2__.AS3BitmapData);
            if (needsAvm2BitmapData && !hasAvm2Bmd && lazy && typeof lazy.ensureAvm2BitmapData === 'function') {
              this._avm1VmPending = true;
              lazy.ensureAvm2BitmapData().then(() => bootSwfVm(existingCtor)).catch((loadErr) => {
                if (this._mountGeneration === mountGen) this._avm1VmPending = false;
                console.warn('[AST Engine] Failed lazy-loading ast-avm2-bitmapdata.js:', loadErr);
              });
            } else {
              bootSwfVm(existingCtor);
            }
          } else {
            const loaderFn = isAs3Executable ? (lazy && lazy.ensureAvm2Vm) : (lazy && lazy.ensureAvm1Vm);
            if (typeof loaderFn === 'function') {
              this._avm1VmPending = true;
              const loadPromise = isAs3Executable
                ? loaderFn({ skipBitmapData: !needsAvm2BitmapData })
                : loaderFn();
              loadPromise.then(bootSwfVm).catch((loadErr) => {
                if (this._mountGeneration === mountGen) {
                  this._avm1VmPending = false;
                }
                console.warn(`[AST Engine] Failed lazy-loading ${isAs3Executable ? 'ast-avm2-vm.js' : 'ast-avm1-vm.js'}:`, loadErr);
              });
            }
          }
        };

        if (typeof swfVm === 'string' && swfVm.startsWith('gz:')) {
          this._avm1VmPending = true;
          const decodeGzipSwfPayload = async (rawGz) => {
            const shared = global.__AST_SWF_SHARED__ || (typeof window !== 'undefined' ? window.__AST_SWF_SHARED__ : null);
            if (shared && typeof shared.decodeSwfVmProgramAsync === 'function') {
              return shared.decodeSwfVmProgramAsync(rawGz);
            }
            const b64 = rawGz.slice(3);
            let gzBytes;
            if (typeof Buffer !== 'undefined' && typeof Buffer.from === 'function') {
              const buf = Buffer.from(b64, 'base64');
              gzBytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
            } else {
              const bin = atob(b64);
              gzBytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i++) gzBytes[i] = bin.charCodeAt(i);
            }
            if (typeof require === 'function') {
              try {
                const zlib = require('node:zlib');
                const out = zlib.gunzipSync(Buffer.from(gzBytes.buffer, gzBytes.byteOffset, gzBytes.byteLength));
                return JSON.parse(new TextDecoder('utf-8', { fatal: false }).decode(out));
              } catch (_) {}
            }
            if (typeof DecompressionStream !== 'undefined') {
              const ds = new DecompressionStream('gzip');
              const writer = ds.writable.getWriter();
              const reader = ds.readable.getReader();
              const chunks = [];
              let totalLen = 0;
              const writePromise = writer.write(gzBytes).then(() => writer.close()).catch(() => {});
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value && value.byteLength > 0) {
                  chunks.push(value);
                  totalLen += value.byteLength;
                }
              }
              await writePromise;
              const merged = new Uint8Array(totalLen);
              let off = 0;
              for (let i = 0; i < chunks.length; i++) {
                merged.set(chunks[i], off);
                off += chunks[i].byteLength;
              }
              return JSON.parse(new TextDecoder('utf-8', { fatal: false }).decode(merged));
            }
            throw new Error('Gzip decompression unavailable.');
          };

          decodeGzipSwfPayload(swfVm)
            .then((decodedObj) => {
              if (this._mountGeneration !== mountGen || this._mountedContainer !== container) return;
              mountDecodedSwfProgram(decodedObj);
            })
            .catch((gzErr) => {
              if (this._mountGeneration === mountGen) this._avm1VmPending = false;
              console.warn('[AST Engine] Failed decompressing gzip (:swf-vm) payload:', gzErr);
            });
        } else {
          let swfProgramObj = null;
          try {
            if (typeof swfVm === 'string') {
              const binStr = typeof atob === 'function' ? atob(swfVm) : '';
              if (binStr) {
                const bytes = new Uint8Array(binStr.length);
                for (let bi = 0; bi < binStr.length; bi++) bytes[bi] = binStr.charCodeAt(bi);
                const jsonStr = typeof TextDecoder !== 'undefined'
                  ? new TextDecoder('utf-8', { fatal: false }).decode(bytes)
                  : binStr;
                swfProgramObj = JSON.parse(jsonStr);
              }
            } else if (typeof swfVm === 'object') {
              swfProgramObj = swfVm;
            }
          } catch (_) {}
          mountDecodedSwfProgram(swfProgramObj);
        }
      }

      // Lazy-mount pure-SVG PICO-8 Fantasy Console VM when the scene carries an embedded (:pico8-vm "...") payload
      const pico8Vm = scene.pico8Vm || scene.pico8VmPayload || null;
      if (pico8Vm && container) {
        const stageSvgEl = this.getStageSvg();
        const docRef = typeof document !== 'undefined' ? document : null;
        const bootPico8Vm = (RuntimeCtor) => {
          if (this._mountGeneration !== mountGen || this._mountedContainer !== container) return;
          this._pico8VmPending = false;
          if (!RuntimeCtor) return;
          if (this._pico8Vm) {
            try { this._pico8Vm.destroy(); } catch (_) {}
            this._pico8Vm = null;
          }
          try {
            const vm = new RuntimeCtor(pico8Vm, {
              engine: this,
              doc: docRef,
              stageSvg: stageSvgEl,
              container
            });
            vm.mount(container, stageSvgEl);
            this._pico8Vm = vm;
            const p8Gestures = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
            if (p8Gestures && typeof p8Gestures._syncCartridgeControls === 'function') {
              p8Gestures._syncCartridgeControls();
            }
            if (!this.isPlaying && typeof this.play === 'function') {
              this.play();
            }
            this.emit('pico8mounted', { id: scene.id, fps: vm._targetFps || 30 });
            if (typeof this.notifyParent === 'function') {
              this.notifyParent({
                type: 'MEDIA_INPUT_STATE',
                active: true,
                preset: scene.id,
                runtime: 'pico8'
              });
            }
          } catch (p8Err) {
            console.warn('[AST Engine] PICO-8 VM boot error:', p8Err);
          }
        };

        const existingPico8Ctor = global.ASTPico8Runtime || (typeof window !== 'undefined' ? window.ASTPico8Runtime : null);
        if (existingPico8Ctor) {
          bootPico8Vm(existingPico8Ctor);
        } else {
          const lazy = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
          if (lazy && typeof lazy.ensurePico8Vm === 'function') {
            this._pico8VmPending = true;
            lazy.ensurePico8Vm().then(bootPico8Vm).catch((loadErr) => {
              if (this._mountGeneration === mountGen) this._pico8VmPending = false;
              console.warn('[AST Engine] Failed lazy-loading ast-pico8-vm.js:', loadErr);
            });
          }
        }
      }

      // Lazy-mount clean-room Pure-SVG BBC Micro / BASIC II VM when the scene carries (:bbc-vm "...")
      const bbcVm = scene.bbcVm || scene.bbcVmPayload || null;
      if (bbcVm && container) {
        const stageSvgEl = this.getStageSvg();
        const docRef = typeof document !== 'undefined' ? document : null;
        const bootBbcVm = (RuntimeCtor) => {
          if (this._mountGeneration !== mountGen || this._mountedContainer !== container) return;
          this._bbcVmPending = false;
          if (!RuntimeCtor) return;
          if (this._bbcVm) {
            try { this._bbcVm.destroy(); } catch (_) {}
            this._bbcVm = null;
          }
          try {
            const vm = new RuntimeCtor(bbcVm, {
              engine: this,
              doc: docRef,
              stageSvg: stageSvgEl,
              container
            });
            vm.mount(container, stageSvgEl);
            this._bbcVm = vm;
            const bbcGestures = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
            if (bbcGestures && typeof bbcGestures._syncCartridgeControls === 'function') {
              bbcGestures._syncCartridgeControls();
            }
            if (!this.isPlaying && typeof this.play === 'function') {
              this.play();
            }
            this.emit('bbcmounted', { id: scene.id, mode: vm.modeNum });
            if (typeof this.notifyParent === 'function') {
              this.notifyParent({
                type: 'MEDIA_INPUT_STATE',
                active: true,
                preset: scene.id,
                runtime: 'bbc'
              });
            }
          } catch (bbcErr) {
            console.warn('[AST Engine] BBC Micro VM boot error:', bbcErr);
          }
        };

        const existingBbcCtor = global.ASTBbcRuntime || (typeof window !== 'undefined' ? window.ASTBbcRuntime : null);
        if (existingBbcCtor) {
          bootBbcVm(existingBbcCtor);
        } else {
          const lazy = global.ASTLazyLoader || (typeof window !== 'undefined' ? window.ASTLazyLoader : null);
          if (lazy && typeof lazy.ensureBbcVm === 'function') {
            this._bbcVmPending = true;
            lazy.ensureBbcVm().then(bootBbcVm).catch((loadErr) => {
              if (this._mountGeneration === mountGen) this._bbcVmPending = false;
              console.warn('[AST Engine] Failed lazy-loading ast-bbc-vm.js:', loadErr);
            });
          }
        }
      }

      if (this.profiler) {
        this.profiler.mount(this.getStageSvg());
      }
      const activeGestures = this.gestures || (typeof window !== 'undefined' ? window.__astGestures : null);
      if (activeGestures) {
        if (typeof activeGestures._syncCartridgeControls === 'function') {
          activeGestures._syncCartridgeControls();
        }
        if (typeof activeGestures.enhanceSceneInteractivity === 'function') {
          activeGestures.enhanceSceneInteractivity();
        }
      }
      if (!swfVm && !pico8Vm && !bbcVm && typeof this.notifyParent === 'function') {
        const gestureCache = (activeGestures && typeof activeGestures._getSceneGestureCache === 'function')
          ? activeGestures._getSceneGestureCache(scene)
          : null;
        const hasKeyGestures = Boolean(
          scene && (
            (Array.isArray(scene.keyBindings) && scene.keyBindings.length > 0) ||
            (Array.isArray(scene.gestures) && scene.gestures.some((g) => g && g.type === 'key')) ||
            (gestureCache && Array.isArray(gestureCache.keys) && gestureCache.keys.length > 0) ||
            (Array.isArray(scene.crosswords) && scene.crosswords.length > 0)
          )
        );
        this.notifyParent({
          type: 'MEDIA_INPUT_STATE',
          active: hasKeyGestures,
          preset: scene && scene.id
        });
      }
    } finally {
      this._isMounting = false;
    }
  }

  hotReloadSvg(svgMarkup) {
    if (!svgMarkup || typeof svgMarkup !== 'string') return false;
    try {
      if (!this.scene) {
        this.scene = { id: 'custom-scene', title: 'Custom SVG Scene', stage: 'DEVELOPER', duration: 10.0 };
      }
      this.scene.svgText = this.sanitizeSvg(svgMarkup);
      this.scene._rawAstbBuffer = null;
      this.scene._svgEditedManually = true;
      this._svgDirtyFromInspector = false;

      const targetContainer = this._container || this.container;
      if (targetContainer) {
        this.mountSceneAsset(this.scene, targetContainer);
        this.applyBindings(this.progress);
      }

      this.emit('svghotreloaded', { svg: this.scene.svgText, progress: this.progress });
      this.notifyParent({ type: 'DEV_HOT_RELOAD_SUCCESS', target: 'svg' });
      this.verifyLoadedCartridge(this.scene).catch(() => {});
      return true;
    } catch (err) {
      console.error('[AST Engine] Failed to hot-reload SVG:', err);
      return false;
    }
  }

  hotReloadAst(astInput) {
    if (!astInput) return false;
    try {
      let parsed = typeof astInput === 'string' ? this.parseAst(astInput) : astInput;
      if (!parsed) return false;

      if (!this.scene) this.scene = {};
      this.scene.id = parsed.id || this.scene.id || 'custom-ast';
      this.scene.title = parsed.title || this.scene.title || 'Custom AST Scene';
      this.scene.stage = parsed.stage || this.scene.stage || 'DEVELOPER';
      this.scene.duration = parsed.duration || this.scene.duration || 10.0;
      if (parsed.type) {
        this.scene.type = parsed.type;
        this.scene.cartridgeType = parsed.type;
      }
      this.scene.video = parsed.video || null;
      this.scene.videoFit = parsed.videoFit || 'contain';
      this.scene.hasVideo = Boolean(parsed.hasVideo || parsed.video);
      if (parsed.vars) this.scene.vars = parsed.vars;
      if (parsed.uiControls) this.scene.uiControls = parsed.uiControls;
      if (parsed.inputs) this.scene.inputs = parsed.inputs;
      if (parsed.computed) this.scene.computed = parsed.computed;
      if (parsed.gestures) this.scene.gestures = parsed.gestures;
      this.scene.keyBindings = Array.isArray(parsed.keyBindings) ? parsed.keyBindings : [];
      this.scene.shapes = Array.isArray(parsed.shapes) ? parsed.shapes : [];
      this.scene.motions = Array.isArray(parsed.motions) ? parsed.motions : [];
      this.scene.trackers = Array.isArray(parsed.trackers) ? parsed.trackers : [];
      this.scene.rasterLayers = Array.isArray(parsed.rasterLayers) ? parsed.rasterLayers : [];
      this.scene.palettes = (parsed.palettes && typeof parsed.palettes === 'object') ? parsed.palettes : null;
      this.scene.coroutines = Array.isArray(parsed.coroutines) ? parsed.coroutines : [];
      if (parsed.controls) this.scene.controls = parsed.controls;
      this.scene.swfVm = parsed.swfVm || parsed.swfVmPayload || null;
      this.scene.swfVmPayload = this.scene.swfVm;
      this.scene._swfProgram = null;
      this.scene.keyframes = parsed.keyframes || [];
      this.scene.subtitles = parsed.subtitles || [];
      this.scene.rawBindings = parsed.bindings || parsed.rawBindings || [];
      if (parsed.interactive) {
        this.scene.interactive = parsed.interactive;
      } else if (parsed.checkpoints && parsed.checkpoints.length > 0) {
        this.scene.interactive = { checkpoints: parsed.checkpoints, hotspots: [] };
      } else {
        this.scene.interactive = null;
      }
      if (parsed.camera) this.scene.camera = parsed.camera;
      if (parsed.physics) this.scene.physics = parsed.physics;
      this.scene.scopes = parsed.scopes || [];
      this.scene.ledgers = parsed.ledgers || [];
      if (typeof parsed.has3D === 'boolean') this.scene.has3D = parsed.has3D;
      this.scene.astSource = typeof astInput === 'string' ? astInput : null;
      this.scene._rawAstbBuffer = null;
      this.scene._astEditedManually = true;

      this.activePresetId = this.scene.id || this.activePresetId;
      this.durationSec = this.scene.duration;
      const isSlideHot = Boolean(this.scene.type === 'Slide' || this.scene.cartridgeType === 'Slide');
      const isFilmHot = Boolean(
        this.scene.type === 'Film' ||
        this.scene.cartridgeType === 'Film' ||
        this.scene.video ||
        this.scene.hasVideo
      );
      this.isContinuousSim = !isSlideHot && !isFilmHot && Boolean(
        this.scene.swfVm ||
        this.scene.swfVmPayload ||
        this.scene.type === 'Sim' ||
        this.scene.cartridgeType === 'Sim' ||
        (this.scene.vars && (Array.isArray(this.scene.vars) ? this.scene.vars.length > 0 : Object.keys(this.scene.vars).length > 0))
      );
      this.resetVars();
      this.updateComputedVars();

      const targetContainer = this._container || this.container;
      if (targetContainer) {
        this.mountSceneAsset(this.scene, targetContainer);
        this.applyBindings(this.progress);
      }
      if (typeof this.mountDeclarativeHud === 'function') {
        this.mountDeclarativeHud(this.scene);
      }

      this.emit('asthotreloaded', { ast: parsed, progress: this.progress });
      this.notifyParent({ type: 'DEV_HOT_RELOAD_SUCCESS', target: 'ast' });
      this.verifyLoadedCartridge(this.scene).catch(() => {});
      return true;
    } catch (err) {
      console.error('[AST Engine] Failed to hot-reload AST:', err);
      return false;
    }
  }
  }

  const ASTSceneMount = {};
  const _proto = ASTSceneMountMethods.prototype;
  for (const _name of Object.getOwnPropertyNames(_proto)) {
    if (_name !== 'constructor' && typeof _proto[_name] === 'function') {
      ASTSceneMount[_name] = _proto[_name];
    }
  }

  global.ASTSceneMount = ASTSceneMount;
  if (typeof window !== 'undefined') {
    window.ASTSceneMount = ASTSceneMount;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ASTSceneMount };
  }
})(typeof window !== 'undefined' ? window : globalThis);
