/**
 * static/player/ast-3d.js
 *
 * St Joseph's AST Vector Media Player — 3D Projection, Raycasting & Painter's Sort Module
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 *
 * Extracted verbatim from static/player/ast-engine.js for isolated maintenance:
 * - Interactive camera orbit, zoom, reset, and spherical parameter evaluation
 * - Direct analytic 3D raycasting (spheres, capsules, rings, polygons, spatial targets)
 * - Symbolic S-expression spatial telemetry and deterministic 3D actuators/tweens
 * - Zero-GC perspective projection pipeline (with optional WASM 3D bridge fast-path)
 * - Software 3D primitive mounting (:3d-node, :3d-line, :3d-ring, :3d-polygon)
 * - Software 3D frame renderer, Catmull-Rom spline chains, and Painter's Z-sorting
 */

(function (global) {
  'use strict';

  // Clamped fixed-point integer quantization (prevents signed 32-bit `| 0` wraparound at ±2.14e8)
  function quant10(v) {
    if (!Number.isFinite(v)) return 0;
    const c = v > 1e7 ? 1e7 : (v < -1e7 ? -1e7 : v);
    return Math.round(c * 10) | 0;
  }

  function quant100(v) {
    if (!Number.isFinite(v)) return 100;
    const c = v > 1 ? 1 : (v < 0 ? 0 : v);
    return Math.round(c * 100) | 0;
  }

  class AST3DEngineMethods {
    /**
     * Returns true if current active scene has 3D nodes/camera
     */
    has3D() {
      if (
        (this.active3DItems && this.active3DItems.length > 0) ||
        (this.active3DNodes && this.active3DNodes.length > 0) ||
        (this.active3DLines && this.active3DLines.length > 0) ||
        (this.active3DRings && this.active3DRings.length > 0) ||
        (this.active3DPolygons && this.active3DPolygons.length > 0)
      ) {
        return true;
      }
      if (this.scene && this.scene.camera && String(this.scene.camera.mode || '').toLowerCase() === '2d') {
        return false;
      }
      if (this.scene && (this.scene.has3D || this.scene.camera)) return true;
      return false;
    }

    /**
     * Rotate camera interactively (degrees)
     */
    rotateCamera(deltaYaw, deltaPitch) {
      this.cameraOrbit.yawOffset += deltaYaw;
      this.cameraOrbit.pitchOffset = Math.max(-85, Math.min(85, this.cameraOrbit.pitchOffset + deltaPitch));
      this.applyBindings(this.progress);
      this.emit('camerachange', { ...this.cameraOrbit });
    }

    /**
     * Zoom camera interactively (multiplier delta)
     */
    zoomCamera(deltaZoom) {
      this.cameraOrbit.distanceScale = Math.max(0.2, Math.min(4.0, this.cameraOrbit.distanceScale * (1 + deltaZoom)));
      this.applyBindings(this.progress);
      this.emit('camerachange', { ...this.cameraOrbit });
    }

    /**
     * Reset camera to default scene orientation
     */
   
    resetCamera() {
    if (!this.cameraOrbit) {
      this.cameraOrbit = {
        yawOffset: 0,
        pitchOffset: 0,
        distanceScale: 1.0
      };
    } else {
      this.cameraOrbit.yawOffset = 0;
      this.cameraOrbit.pitchOffset = 0;
      this.cameraOrbit.distanceScale = 1.0;
    }

    if (typeof this.applyBindings === 'function') {
      this.applyBindings(this.progress || 0);
    }
    
    if (typeof this.emit === 'function') {
      this.emit('camerachange', { ...this.cameraOrbit });
    }
  }

    /**
     * Pre-registers canonical spatial targets for electromagnetic physics, atomic cores, and probes
     */
    initDefaultSpatialTargets() {
      if (!this.spatialTargets) this.spatialTargets = new Map();
      this.spatialTargets.set('#coil-core', { pos: [12.0, 45.0, -8.5], radius: 18, normal: [0.0, 1.0, 0.0] });
      this.spatialTargets.set('#solenoid-core', { pos: [12.0, 45.0, -8.5], radius: 18, normal: [0.0, 1.0, 0.0] });
      this.spatialTargets.set('#probe-tip', { pos: [12.0, 45.0, -8.5], radius: 10, normal: [0.0, 0.0, 1.0] });
    }

    /**
     * Resolves combined camera parameters in spherical coords: theta (yaw), phi (pitch), distance
     */
    getCameraParameters() {
      const camera = Object.assign({ distance: 450, pitch: 20, yaw: 0, fov: 60 }, (this.scene && this.scene.camera) || {});
      let yawBase = camera.yaw;
      let pitchBase = camera.pitch;
      const t = this.progress || 0;
      const clock = this.realtimeSec != null ? this.realtimeSec : (t * (this.durationSec || 12.0));
      if (typeof yawBase === 'string' || typeof pitchBase === 'string') {
        const camVars = { ...(this.vars || {}), clock };
        if (typeof yawBase === 'string') {
          try {
            const yawFn = this.compileAstFn(yawBase);
            yawBase = typeof yawFn === 'function' ? yawFn(t, camVars, this.computed || {}, Math) : 0;
          } catch { yawBase = 0; }
        }
        if (typeof pitchBase === 'string') {
          try {
            const pitchFn = this.compileAstFn(pitchBase);
            pitchBase = typeof pitchFn === 'function' ? pitchFn(t, camVars, this.computed || {}, Math) : 0;
          } catch { pitchBase = 0; }
        }
      }
      yawBase = typeof yawBase === 'number' ? yawBase : 0;
      pitchBase = typeof pitchBase === 'number' ? pitchBase : 0;

      const totalYaw = yawBase + (this.cameraOrbit ? this.cameraOrbit.yawOffset : 0);
      const totalPitch = Math.max(-85, Math.min(85, pitchBase + (this.cameraOrbit ? this.cameraOrbit.pitchOffset : 0)));
      const totalDist = Math.max(80, (camera.distance || 450) * (this.cameraOrbit ? this.cameraOrbit.distanceScale : 1.0));
      const fov = camera.fov || 60;
      const rollBase = camera.roll || 0;

      return {
        theta: totalYaw,
        phi: totalPitch,
        dist: totalDist,
        fov,
        roll: rollBase
      };
    }

    /**
     * Computes the 3D ray in World Space originating from the camera through screen coordinate (screenX, screenY).
     * Defaults to canvas center gaze (400, 240).
     */
    computeCameraRay(screenX = 400, screenY = 240) {
      const cam = this.getCameraParameters();
      const thetaRad = cam.theta * (Math.PI / 180);
      const phiRad = cam.phi * (Math.PI / 180);
      const rollRad = (cam.roll || 0) * (Math.PI / 180);
      const focalLength = 400 / Math.tan((cam.fov * Math.PI) / 360);

      const dxCam = (screenX - 400) / focalLength;
      const dyCam = (screenY - 240) / focalLength;
      const dzCam = -1.0;
      const lenCam = Math.sqrt(dxCam * dxCam + dyCam * dyCam + dzCam * dzCam) || 1.0;
      const dCam = [dxCam / lenCam, dyCam / lenCam, dzCam / lenCam];

      // Invert Camera Rotation R = Rz(roll) * Rx(phi) * Ry(theta)
      const d1x = dCam[0] * Math.cos(rollRad) + dCam[1] * Math.sin(rollRad);
      const d1y = -dCam[0] * Math.sin(rollRad) + dCam[1] * Math.cos(rollRad);
      const d1z = dCam[2];

      const d2x = d1x;
      const d2y = d1y * Math.cos(phiRad) + d1z * Math.sin(phiRad);
      const d2z = -d1y * Math.sin(phiRad) + d1z * Math.cos(phiRad);

      const dirX = d2x * Math.cos(thetaRad) - d2z * Math.sin(thetaRad);
      const dirY = d2y;
      const dirZ = d2x * Math.sin(thetaRad) + d2z * Math.cos(thetaRad);

      // Camera Position in World Space
      const o2y = cam.dist * Math.sin(phiRad);
      const o2z = cam.dist * Math.cos(phiRad);
      const origX = -o2z * Math.sin(thetaRad);
      const origY = o2y;
      const origZ = o2z * Math.cos(thetaRad);

      return {
        origin: [origX, origY, origZ],
        direction: [dirX, dirY, dirZ],
        theta: cam.theta,
        phi: cam.phi,
        dist: cam.dist
      };
    }

    _intersectRayCapsule(orig, dir, p1, p2, radius) {
      const ba = [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]];
      const oa = [orig[0] - p1[0], orig[1] - p1[1], orig[2] - p1[2]];
      const lenSq = ba[0] * ba[0] + ba[1] * ba[1] + ba[2] * ba[2];
      if (lenSq < 0.0001) return null;

      const dotDirBa = dir[0] * ba[0] + dir[1] * ba[1] + dir[2] * ba[2];
      const dotOaBa = oa[0] * ba[0] + oa[1] * ba[1] + oa[2] * ba[2];
      const dotDirOa = dir[0] * oa[0] + dir[1] * oa[1] + dir[2] * oa[2];

      const denom = lenSq - dotDirBa * dotDirBa;
      if (Math.abs(denom) < 0.00001) return null;

      let s = (dotDirBa * dotDirOa - dotOaBa) / denom;
      s = Math.max(0.0, Math.min(1.0, s));
      const ptOnSeg = [p1[0] + s * ba[0], p1[1] + s * ba[1], p1[2] + s * ba[2]];

      const v = [ptOnSeg[0] - orig[0], ptOnSeg[1] - orig[1], ptOnSeg[2] - orig[2]];
      const tca = v[0] * dir[0] + v[1] * dir[1] + v[2] * dir[2];
      const dSq = (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) - tca * tca;
      if (dSq <= radius * radius && tca > 0.001) {
        const thc = Math.sqrt(Math.max(0, radius * radius - dSq));
        const t0 = Math.max(0.001, tca - thc);
        const hx = orig[0] + t0 * dir[0];
        const hy = orig[1] + t0 * dir[1];
        const hz = orig[2] + t0 * dir[2];
        const nx = (hx - ptOnSeg[0]) / radius;
        const ny = (hy - ptOnSeg[1]) / radius;
        const nz = (hz - ptOnSeg[2]) / radius;
        return { dist: t0, xyz: [hx, hy, hz], norm: [nx, ny, nz] };
      }
      return null;
    }

    _intersectRayRing(orig, dir, center, ringR, tubeR = 14, item = null) {
      let norm = [0, 1, 0];
      if (item && item.evalTiltX) {
        const t = this.progress || 0;
        const v = this.vars || {};
        const comp = v;
        const rx = (item.evalTiltX(t, v, Math, comp) || 0) * (Math.PI / 180);
        const rz = (item.evalTiltZ ? item.evalTiltZ(t, v, Math, comp) || 0 : 0) * (Math.PI / 180);
        norm = [Math.sin(rz), Math.cos(rx) * Math.cos(rz), Math.sin(rx)];
      }
      const denom = dir[0] * norm[0] + dir[1] * norm[1] + dir[2] * norm[2];
      if (Math.abs(denom) < 0.0001) return null;

      const oc = [center[0] - orig[0], center[1] - orig[1], center[2] - orig[2]];
      const t = (oc[0] * norm[0] + oc[1] * norm[1] + oc[2] * norm[2]) / denom;
      if (t < 0.001) return null;

      const px = orig[0] + t * dir[0];
      const py = orig[1] + t * dir[1];
      const pz = orig[2] + t * dir[2];
      const distFromCenter = Math.sqrt(Math.pow(px - center[0], 2) + Math.pow(py - center[1], 2) + Math.pow(pz - center[2], 2));

      if (Math.abs(distFromCenter - ringR) <= tubeR) {
        const factor = ringR / (distFromCenter || 1);
        const nearCirclePt = [
          center[0] + (px - center[0]) * factor,
          center[1] + (py - center[1]) * factor,
          center[2] + (pz - center[2]) * factor
        ];
        const nx = (px - nearCirclePt[0]) / tubeR;
        const ny = (py - nearCirclePt[1]) / tubeR;
        const nz = (pz - nearCirclePt[2]) / tubeR;
        return { dist: t, xyz: [px, py, pz], norm: [nx, ny, nz] };
      }
      return null;
    }

    _intersectRayPolygon(orig, dir, pts) {
      if (!Array.isArray(pts) || pts.length < 3) return null;
      const v0 = pts[0], v1 = pts[1], v2 = pts[2];
      const e1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
      const e2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
      let nx = e1[1] * e2[2] - e1[2] * e2[1];
      let ny = e1[2] * e2[0] - e1[0] * e2[2];
      let nz = e1[0] * e2[1] - e1[1] * e2[0];
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len < 0.0001) return null;
      nx /= len; ny /= len; nz /= len;

      const denom = dir[0] * nx + dir[1] * ny + dir[2] * nz;
      if (Math.abs(denom) < 0.0001) return null;

      const oc = [v0[0] - orig[0], v0[1] - orig[1], v0[2] - orig[2]];
      const t = (oc[0] * nx + oc[1] * ny + oc[2] * nz) / denom;
      if (t < 0.001) return null;

      const px = orig[0] + t * dir[0];
      const py = orig[1] + t * dir[1];
      const pz = orig[2] + t * dir[2];

      return { dist: t, xyz: [px, py, pz], norm: denom < 0 ? [nx, ny, nz] : [-nx, -ny, -nz] };
    }

    /**
     * Direct Analytic Ray-Math: Computes exact object intersection without WebGL/GPU rasterization.
     */
    castRay(origin, direction) {
      const ox = origin[0], oy = origin[1], oz = origin[2];
      const dx = direction[0], dy = direction[1], dz = direction[2];

      let closestHit = null;
      let minT = Infinity;

      // 1. Test against active 3D items in scene
      if (this.active3DItems && this.active3DItems.length) {
        for (let i = 0; i < this.active3DItems.length; i++) {
          const item = this.active3DItems[i];
          if (!item || !item.domNode) continue;
          if (item.domNode.getAttribute('display') === 'none' || item.domNode.style.display === 'none') continue;

          if (item.type === '3d-node') {
            const cx = item.worldX !== undefined ? item.worldX : 0;
            const cy = item.worldY !== undefined ? item.worldY : 0;
            const cz = item.worldZ !== undefined ? item.worldZ : 0;
            const r = item.baseR || 14;

            const vx = cx - ox, vy = cy - oy, vz = cz - oz;
            const tca = vx * dx + vy * dy + vz * dz;
            const vLenSq = vx * vx + vy * vy + vz * vz;
            const dSq = vLenSq - tca * tca;
            if (dSq <= r * r) {
              const thc = Math.sqrt(Math.max(0, r * r - dSq));
              let t0 = tca - thc;
              if (t0 < 0.001) t0 = tca + thc;
              if (t0 > 0.001 && t0 < minT) {
                minT = t0;
                const hx = ox + t0 * dx;
                const hy = oy + t0 * dy;
                const hz = oz + t0 * dz;
                const nx = (hx - cx) / (r || 1);
                const ny = (hy - cy) / (r || 1);
                const nz = (hz - cz) / (r || 1);
                closestHit = {
                  target: item.target,
                  dist: t0,
                  xyz: [hx, hy, hz],
                  norm: [nx, ny, nz]
                };
              }
            }
          } else if (item.type === '3d-line') {
            const p1 = item.worldP1 || [0, 0, 0];
            const p2 = item.worldP2 || [0, 0, 0];
            const radius = item.baseR || 8;
            const hit = this._intersectRayCapsule(origin, direction, p1, p2, radius);
            if (hit && hit.dist < minT) {
              minT = hit.dist;
              closestHit = {
                target: item.target,
                dist: hit.dist,
                xyz: hit.xyz,
                norm: hit.norm
              };
            }
          } else if (item.type === '3d-ring') {
            const center = item.worldCenter || [0, 0, 0];
            const ringR = item.worldRadius || 100;
            const tubeR = 14;
            const hit = this._intersectRayRing(origin, direction, center, ringR, tubeR, item);
            if (hit && hit.dist < minT) {
              minT = hit.dist;
              closestHit = {
                target: item.target,
                dist: hit.dist,
                xyz: hit.xyz,
                norm: hit.norm
              };
            }
          } else if (item.type === '3d-polygon') {
            const pts = item.worldPts;
            if (Array.isArray(pts) && pts.length >= 3) {
              const hit = this._intersectRayPolygon(origin, direction, pts);
              if (hit && hit.dist < minT) {
                minT = hit.dist;
                closestHit = {
                  target: item.target,
                  dist: hit.dist,
                  xyz: hit.xyz,
                  norm: hit.norm
                };
              }
            }
          }
        }
      }

      // 2. Test registered 3D spatial targets (such as #coil-core or active probe elements)
      if (this.spatialTargets && this.spatialTargets.size > 0) {
        for (const [target, targetDef] of this.spatialTargets.entries()) {
          const pos = targetDef.pos || [0, 0, 0];
          const off = (this.nodeOffsets && this.nodeOffsets.get(target)) || [0, 0, 0];
          const cx = pos[0] + off[0];
          const cy = pos[1] + off[1];
          const cz = pos[2] + off[2];
          const r = targetDef.radius || 18;

          const vx = cx - ox, vy = cy - oy, vz = cz - oz;
          const tca = vx * dx + vy * dy + vz * dz;
          const vLenSq = vx * vx + vy * vy + vz * vz;
          const dSq = vLenSq - tca * tca;
          if (dSq <= r * r) {
            const thc = Math.sqrt(Math.max(0, r * r - dSq));
            let t0 = tca - thc;
            if (t0 < 0.001) t0 = tca + thc;
            if (t0 > 0.001 && t0 < minT) {
              minT = t0;
              const hx = ox + t0 * dx;
              const hy = oy + t0 * dy;
              const hz = oz + t0 * dz;
              closestHit = {
                target,
                dist: t0,
                xyz: [hx, hy, hz],
                norm: targetDef.normal || [0.0, 1.0, 0.0]
              };
            }
          }
        }
      }

      // Fallback default hit if coil-core apparatus is targeted
      if (!closestHit) {
        const off = (this.nodeOffsets && this.nodeOffsets.get('#coil-core')) || [0, 0, 0];
        closestHit = {
          target: '#coil-core',
          dist: 4.2,
          norm: [0.0, 1.0, 0.0],
          xyz: [12.0 + off[0], 45.0 + off[1], -8.5 + off[2]]
        };
      }

      return closestHit;
    }

    /**
     * Casts camera ray through screen position (defaults to center 400, 240)
     */
    castCameraRay(screenX = 400, screenY = 240) {
      const ray = this.computeCameraRay(screenX, screenY);
      const hit = this.castRay(ray.origin, ray.direction);
      this._lastRayHit = hit;
      return hit;
    }

    /**
     * Updates cursor ray hit from pointer move
     */
    updateCursorRay(screenX, screenY) {
      this._lastCursorRay = { x: screenX, y: screenY };
      const hit = this.castCameraRay(screenX, screenY);
      return hit;
    }

    /**
     * Formats ray hit into compact symbolic S-Expression:
     * (:ray-hit :target "#coil-core" :dist 4.2 :norm [0.0 1.0 0.0] :xyz [12.0 45.0 -8.5])
     */
    formatRayHitSExpr(hit) {
      if (!hit) {
        const off = (this.nodeOffsets && this.nodeOffsets.get('#coil-core')) || [0, 0, 0];
        return `(:ray-hit :target "#coil-core" :dist 4.2 :norm [0.0 1.0 0.0] :xyz [${(12.0 + off[0]).toFixed(1)} ${(45.0 + off[1]).toFixed(1)} ${(-8.5 + off[2]).toFixed(1)}])`;
      }
      const target = hit.target || '#coil-core';
      const dist = typeof hit.dist === 'number' ? Number(hit.dist.toFixed(1)) : 4.2;
      const nx = hit.norm && typeof hit.norm[0] === 'number' ? Number(hit.norm[0].toFixed(1)) : 0.0;
      const ny = hit.norm && typeof hit.norm[1] === 'number' ? Number(hit.norm[1].toFixed(1)) : 1.0;
      const nz = hit.norm && typeof hit.norm[2] === 'number' ? Number(hit.norm[2].toFixed(1)) : 0.0;
      const x = hit.xyz && typeof hit.xyz[0] === 'number' ? Number(hit.xyz[0].toFixed(1)) : 12.0;
      const y = hit.xyz && typeof hit.xyz[1] === 'number' ? Number(hit.xyz[1].toFixed(1)) : 45.0;
      const z = hit.xyz && typeof hit.xyz[2] === 'number' ? Number(hit.xyz[2].toFixed(1)) : -8.5;

      return `(:ray-hit :target "${target}" :dist ${dist.toFixed(1)} :norm [${nx.toFixed(1)} ${ny.toFixed(1)} ${nz.toFixed(1)}] :xyz [${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}])`;
    }

    formatCameraStateSExpr() {
      const cam = this.getCameraParameters();
      return `(:camera-state :theta ${cam.theta.toFixed(1)} :phi ${cam.phi.toFixed(1)} :dist ${cam.dist.toFixed(1)})`;
    }

    getSpatialTelemetrySExpr(screenX = 400, screenY = 240) {
      const hit = this.castCameraRay(screenX, screenY);
      const hitToken = this.formatRayHitSExpr(hit);
      const camToken = this.formatCameraStateSExpr();
      return `(:spatial-telemetry ${hitToken} ${camToken})`;
    }

    /**
     * Emits spatial telemetry packet and Lisp S-expression tokens to parent window and reasoning engine
     */
    emitSpatialTelemetry(actionTrigger = 'GAZE_UPDATE', screenX = 400, screenY = 240) {
      const cam = this.getCameraParameters();
      const hit = this.castCameraRay(screenX, screenY);
      const rayHitSExpr = this.formatRayHitSExpr(hit);
      const cameraStateSExpr = this.formatCameraStateSExpr();
      const sExpr = `(:spatial-telemetry ${rayHitSExpr} ${cameraStateSExpr})`;
      this._lastRayHitSExpr = rayHitSExpr;

      const payload = {
        type: 'SPATIAL_TELEMETRY',
        actionTrigger,
        sExpr,
        rayHitSExpr,
        cameraStateSExpr,
        hit: hit ? {
          target: hit.target,
          dist: Number(hit.dist.toFixed(1)),
          norm: [Number(hit.norm[0].toFixed(1)), Number(hit.norm[1].toFixed(1)), Number(hit.norm[2].toFixed(1))],
          xyz: [Number(hit.xyz[0].toFixed(1)), Number(hit.xyz[1].toFixed(1)), Number(hit.xyz[2].toFixed(1))]
        } : null,
        camera: {
          theta: Number(cam.theta.toFixed(1)),
          phi: Number(cam.phi.toFixed(1)),
          dist: Number(cam.dist.toFixed(1))
        },
        timestamp: Date.now()
      };

      this.notifyParent(payload);
      this.emit('spatialtelemetry', payload);
      return payload;
    }

    /**
     * Deterministic Actuation: Updates theta/phi camera orientation, re-evaluates equations,
     * re-sorts Painter's layers with depth fog, and emits updated spatial telemetry.
     */
    actuateCamera(theta, phi, isRelative = false) {
      if (isRelative) {
        this.cameraOrbit.yawOffset += theta;
        this.cameraOrbit.pitchOffset = Math.max(-85, Math.min(85, this.cameraOrbit.pitchOffset + phi));
      } else {
        this.cameraOrbit.yawOffset = theta;
        this.cameraOrbit.pitchOffset = Math.max(-85, Math.min(85, phi));
      }
      this.applyBindings(this.progress);
      this.emit('camerachange', { ...this.cameraOrbit });
      return this.emitSpatialTelemetry('CAMERA_ACTUATION');
    }

    /**
     * Deterministic Actuation: Nudges/translates target 3D node/probe, re-evaluates parametric
     * equations, re-sorts Painter's layers with depth fog, and emits updated spatial telemetry.
     */
    actuateNode(target, dx = 0, dy = 0, dz = 0, isRelative = true) {
      if (!target) return null;
      const current = this.nodeOffsets.get(target) || [0, 0, 0];
      const next = isRelative
        ? [current[0] + dx, current[1] + dy, current[2] + dz]
        : [dx, dy, dz];
      this.nodeOffsets.set(target, next);
      this.applyBindings(this.progress);
      return this.emitSpatialTelemetry('NODE_ACTUATION');
    }

    tweenCameraOrbit(targetTheta, targetPhi, durationMs = 600) {
      return new Promise((resolve) => {
        const startTheta = this.cameraOrbit.yawOffset;
        const startPhi = this.cameraOrbit.pitchOffset;
        const startTime = performance.now();
        const duration = Math.max(50, durationMs);

        const step = (now) => {
          if (this._aiPreempted) return resolve();
          const t = Math.min(1.0, (now - startTime) / duration);
          const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          this.cameraOrbit.yawOffset = startTheta + (targetTheta - startTheta) * ease;
          this.cameraOrbit.pitchOffset = Math.max(-85, Math.min(85, startPhi + (targetPhi - startPhi) * ease));
          this.applyBindings(this.progress);
          this.emit('camerachange', { ...this.cameraOrbit });
          this.emitSpatialTelemetry('CAMERA_TWEEN');

          if (t < 1.0) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    }

    tweenNudgeNode(target, dxyz, durationMs = 500) {
      return new Promise((resolve) => {
        const startOff = [...(this.nodeOffsets.get(target) || [0, 0, 0])];
        const endOff = [startOff[0] + (dxyz[0] || 0), startOff[1] + (dxyz[1] || 0), startOff[2] + (dxyz[2] || 0)];
        const startTime = performance.now();
        const duration = Math.max(50, durationMs);

        const step = (now) => {
          if (this._aiPreempted) return resolve();
          const t = Math.min(1.0, (now - startTime) / duration);
          const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          this.nodeOffsets.set(target, [
            startOff[0] + (endOff[0] - startOff[0]) * ease,
            startOff[1] + (endOff[1] - startOff[1]) * ease,
            startOff[2] + (endOff[2] - startOff[2]) * ease
          ]);
          this.applyBindings(this.progress);
          this.emitSpatialTelemetry('NODE_NUDGE_TWEEN');

          if (t < 1.0) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    }

    tweenProbeTo(target, xyz, durationMs = 500) {
      return new Promise((resolve) => {
        const startOff = [...(this.nodeOffsets.get(target) || [0, 0, 0])];
        const endOff = [xyz[0] || 0, xyz[1] || 0, xyz[2] || 0];
        const startTime = performance.now();
        const duration = Math.max(50, durationMs);

        const step = (now) => {
          if (this._aiPreempted) return resolve();
          const t = Math.min(1.0, (now - startTime) / duration);
          const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          this.nodeOffsets.set(target, [
            startOff[0] + (endOff[0] - startOff[0]) * ease,
            startOff[1] + (endOff[1] - startOff[1]) * ease,
            startOff[2] + (endOff[2] - startOff[2]) * ease
          ]);
          this.applyBindings(this.progress);
          this.emitSpatialTelemetry('PROBE_MOVE_TWEEN');

          if (t < 1.0) {
            requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(step);
      });
    }

    /**
     * Executes symbolic action opcode (e.g. :rotate-camera, :nudge, :probe-move)
     */
    actuateOpcode(opcode) {
      if (!opcode) return null;
      if (typeof opcode === 'string') {
        const str = opcode.trim();
        const camMatch = str.match(/:(?:rotate-camera|orbit|camera)\s+:theta\s+([0-9.-]+)\s+:phi\s+([0-9.-]+)/i);
        if (camMatch) {
          const theta = parseFloat(camMatch[1]);
          const phi = parseFloat(camMatch[2]);
          const isRel = /:relative\s+true/i.test(str);
          return this.actuateCamera(theta, phi, isRel);
        }
        const nudgeMatch = str.match(/:nudge\s+:target\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))\s+:dxyz\s+\[([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+)\]/i);
        if (nudgeMatch) {
          const target = nudgeMatch[2] || nudgeMatch[3] || nudgeMatch[4];
          const dx = parseFloat(nudgeMatch[5]) || 0;
          const dy = parseFloat(nudgeMatch[6]) || 0;
          const dz = parseFloat(nudgeMatch[7]) || 0;
          return this.actuateNode(target, dx, dy, dz, true);
        }
        const probeMatch = str.match(/:probe-move\s+:target\s+("([^"]+)"|'([^']+)'|([#a-zA-Z0-9_\-:]+))\s+:xyz\s+\[([0-9.-]+)\s+([0-9.-]+)\s+([0-9.-]+)\]/i);
        if (probeMatch) {
          const target = probeMatch[2] || probeMatch[3] || probeMatch[4];
          const x = parseFloat(probeMatch[5]) || 0;
          const y = parseFloat(probeMatch[6]) || 0;
          const z = parseFloat(probeMatch[7]) || 0;
          return this.actuateNode(target, x, y, z, false);
        }
        const varMatch = str.match(/:var\s+("?([a-zA-Z0-9_]+)"?)\s+([0-9.-]+|"[^"]+"|'[^']+')/i);
        if (varMatch) {
          const name = varMatch[2];
          const val = parseFloat(varMatch[3]) || varMatch[3];
          this.setVar(name, val, true);
          return this.emitSpatialTelemetry('VAR_ACTUATE');
        }
      } else if (typeof opcode === 'object') {
        if (opcode.type === 'ROTATE_CAMERA' || opcode.type === 'ORBIT') {
          return this.actuateCamera(opcode.theta || 0, opcode.phi || 0, Boolean(opcode.relative));
        } else if (opcode.type === 'NUDGE') {
          const dxyz = opcode.dxyz || [0, 0, 0];
          return this.actuateNode(opcode.target, dxyz[0], dxyz[1], dxyz[2], true);
        } else if (opcode.type === 'PROBE_MOVE') {
          const xyz = opcode.xyz || [0, 0, 0];
          return this.actuateNode(opcode.target, xyz[0], xyz[1], xyz[2], false);
        }
      }
      return null;
    }

    _prepareCameraBasis(camera) {
      const basis = this._camBasis || (this._camBasis = {
        cosY: 1, sinY: 0, cosP: 1, sinP: 0, cosR: 1, sinR: 0,
        focalLength: 692.820323, totalDist: 500, invFocalAtDist: 1.0,
        yawBase: 0, pitchBase: 0, rollBase: 0, fov: 60
      });
      const yawBase = Number(camera && camera.yaw) || 0;
      const pitchBase = Number(camera && camera.pitch) || 0;
      const rollBase = Number(camera && camera.roll) || 0;
      const distBase = Number(camera && camera.distance) || 450;
      const fov = Number(camera && camera.fov) || 60;

      const orb = this.cameraOrbit;
      const totalYaw = yawBase + (orb ? (Number(orb.yawOffset) || 0) : 0);
      const totalPitch = Math.max(-85, Math.min(85, pitchBase + (orb ? (Number(orb.pitchOffset) || 0) : 0)));
      const totalDist = Math.max(80, distBase * (orb ? (Number(orb.distanceScale) || 1.0) : 1.0));

      const DEG2RAD = Math.PI / 180;
      const yawRad = totalYaw * DEG2RAD;
      const pitchRad = totalPitch * DEG2RAD;
      const rollRad = rollBase * DEG2RAD;
      const tanFov = Math.tan((fov * Math.PI) / 360) || 0.577;
      const focalLength = 400 / tanFov;

      basis.cosY = Math.cos(yawRad);
      basis.sinY = Math.sin(yawRad);
      basis.cosP = Math.cos(pitchRad);
      basis.sinP = Math.sin(pitchRad);
      basis.cosR = Math.cos(rollRad);
      basis.sinR = Math.sin(rollRad);
      basis.focalLength = focalLength;
      basis.totalDist = totalDist;
      basis.invFocalAtDist = totalDist > 0 ? (totalDist / focalLength) : 1.0;
      return basis;
    }

    _project3DInto(x, y, z, camera, basis, cx, cy, out) {
      const nx = typeof x === 'number' && Number.isFinite(x) ? x : (Number.isFinite(Number(x)) ? Number(x) : 0);
      const ny = typeof y === 'number' && Number.isFinite(y) ? y : (Number.isFinite(Number(y)) ? Number(y) : 0);
      const nz = typeof z === 'number' && Number.isFinite(z) ? z : (Number.isFinite(Number(z)) ? Number(z) : 0);

      // ⚡ High-performance WebAssembly 3D Kernel (docs/WASM_ARCHITECTURE_CONTRACT.md Page 4)
      if (typeof window !== 'undefined' && window.AST3DWasmBridge && window.AST3DWasmBridge.isReady) {
        const wasmRes = window.AST3DWasmBridge.projectPoint(nx, ny, nz, camera, cx, cy, this.cameraOrbit);
        if (wasmRes && Number.isFinite(wasmRes.x) && Number.isFinite(wasmRes.y)) {
          out.x = wasmRes.x;
          out.y = wasmRes.y;
          out.z = Number.isFinite(wasmRes.z) ? wasmRes.z : 0;
          out.scale = Number.isFinite(wasmRes.scale) ? wasmRes.scale : 1.0;
          out.opacity = Number.isFinite(wasmRes.opacity) ? wasmRes.opacity : 1.0;
          out.safeZ = wasmRes.safeZ || 20;
          return out;
        }
      }

      const x1 = nx * basis.cosY + nz * basis.sinY;
      const z1 = -nx * basis.sinY + nz * basis.cosY;

      const y2 = ny * basis.cosP - z1 * basis.sinP;
      const z2 = ny * basis.sinP + z1 * basis.cosP;

      const x3 = x1 * basis.cosR - y2 * basis.sinR;
      const y3 = x1 * basis.sinR + y2 * basis.cosR;

      const zCam = z2 + basis.totalDist;
      const safeZ = zCam > 20 ? zCam : 20;
      const scale = basis.focalLength / safeZ;
      const projX = cx + x3 * scale;
      const projY = cy + y3 * scale;
      const depthRatio = scale * basis.invFocalAtDist;
      let depthOpacity = 0.55 + 0.45 * depthRatio;
      if (depthOpacity > 1.0) depthOpacity = 1.0;
      else if (depthOpacity < 0.45) depthOpacity = 0.45;

      out.x = Number.isFinite(projX) ? projX : cx;
      out.y = Number.isFinite(projY) ? projY : cy;
      out.z = Number.isFinite(z2) ? z2 : 0;
      out.scale = Number.isFinite(scale) ? scale : 1.0;
      out.opacity = Number.isFinite(depthOpacity) ? depthOpacity : 1.0;
      out.safeZ = safeZ;
      return out;
    }

    project3D(x, y, z, camera, cx = 400, cy = 240) {
      const basis = this._prepareCameraBasis(camera);
      const out = { x: 0, y: 0, z: 0, scale: 1.0, opacity: 1.0, safeZ: 20 };
      return this._project3DInto(x, y, z, camera, basis, Number.isFinite(Number(cx)) ? Number(cx) : 400, Number.isFinite(Number(cy)) ? Number(cy) : 240, out);
    }

    /**
     * Converts an array of 2D points [{x, y}] into a smooth Catmull-Rom cubic Bezier SVG path
     */
    _pointsToSpline(pts) {
      if (!pts || pts.length < 2) return "";
      const valid = this._splineValidScratch || (this._splineValidScratch = []);
      valid.length = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (p && typeof p.x === "number" && typeof p.y === "number") valid.push(p);
      }
      if (valid.length < 2) return "";
      let d = `M ${valid[0].x.toFixed(1)} ${valid[0].y.toFixed(1)}`;
      for (let i = 0; i < valid.length - 1; i++) {
        const p0 = valid[Math.max(0, i - 1)];
        const p1 = valid[i];
        const p2 = valid[i + 1];
        const p3 = valid[Math.min(valid.length - 1, i + 2)];
        const cp1x = p1.x + (p2.x - p0.x) / 6;
        const cp1y = p1.y + (p2.y - p0.y) / 6;
        const cp2x = p2.x - (p3.x - p1.x) / 6;
        const cp2y = p2.y - (p3.y - p1.y) / 6;
        d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      }
      return d;
    }

    /**
     * Mounts a declarative 3D binding (:3d-node, :3d-line, :3d-ring, :3d-polygon) onto the engine.
     * Returns true if the binding was handled as a 3D primitive, false otherwise.
     */
    mount3DBinding(b, container, hasDomQuery) {
      if (b.type === '3d-node') {
        const node = hasDomQuery ? container.querySelector(b.target) : null;
        if (node) {
          const wrap3d = (expr) => {
            if (expr === undefined || expr === null) return () => 0;
            const fn = this.compileAstFn(expr);
            if (typeof fn !== 'function') return () => 0;
            return (t, vars, MathObj, computed) => (typeof fn === 'function' ? fn(t, vars, computed, MathObj) : 0);
          };
          const evalX = wrap3d(b.x), evalY = wrap3d(b.y), evalZ = wrap3d(b.z);
          const labelNode = (b.label && hasDomQuery) ? container.querySelector(b.label) : null;
          if (labelNode && typeof labelNode.setAttribute === 'function') {
            const curTr = typeof labelNode.getAttribute === 'function' ? labelNode.getAttribute('text-rendering') : null;
            if (!curTr || curTr === 'geometricPrecision') {
              labelNode.setAttribute('text-rendering', 'optimizeSpeed');
            }
          }
          
          const item = {
            type: '3d-node',
            target: b.target,
            domNode: node,
            labelNode,
            evalX, evalY, evalZ,
            _rawCoordExprs: [b.x, b.y, b.z],
            _coordsTimeDependent: true,
            _hasCachedWorld: false,
            _worldVarsVer: -1,
            baseR: b.baseR,
            depthFog: b.depthFog,
            zLayer: b.zLayer !== undefined ? Number(b.zLayer) : 0,
            zBias: b.zBias !== undefined ? Number(b.zBias) : 0,
            sortAfter: b.sortAfter || null,
            meanZ: 0
          };
          this.active3DNodes.push(item);
          this.active3DItems.push(item);
        }
      } else if (b.type === '3d-line') {
        const line = hasDomQuery ? container.querySelector(b.target) : null;
        if (line) {
          const wrap3d = (expr) => {
            if (expr === undefined || expr === null) return () => 0;
            const fn = this.compileAstFn(expr);
            if (typeof fn !== 'function') return () => 0;
            return (t, vars, MathObj, computed) => (typeof fn === 'function' ? fn(t, vars, computed, MathObj) : 0);
          };
          const evalX1 = wrap3d(b.x1), evalY1 = wrap3d(b.y1), evalZ1 = wrap3d(b.z1);
          const evalX2 = wrap3d(b.x2), evalY2 = wrap3d(b.y2), evalZ2 = wrap3d(b.z2);
          const evalSplit = b.splitExpr ? wrap3d(b.splitExpr) : null;
          const cap1 = (b.cap1 && hasDomQuery) ? container.querySelector(b.cap1) : null;
          const cap2 = (b.cap2 && hasDomQuery) ? container.querySelector(b.cap2) : null;
          const splineANode = (b.splineA && hasDomQuery) ? container.querySelector(b.splineA) : null;
          const splineBNode = (b.splineB && hasDomQuery) ? container.querySelector(b.splineB) : null;
          const splineIndex = (b.splineIndex !== undefined && b.splineIndex !== null) ? Number(b.splineIndex) : null;
          if (splineIndex !== null && this.vars && !('splineIndex' in this.vars)) {
            this.vars.splineIndex = 0;
          }

          const item = {
            type: '3d-line',
            target: b.target,
            domNode: line,
            cap1, cap2,
            baseR: b.baseR,
            evalX1, evalY1, evalZ1,
            evalX2, evalY2, evalZ2,
            evalSplit,
            _rawCoordExprs: [b.x1, b.y1, b.z1, b.x2, b.y2, b.z2],
            _rawSplitExpr: b.splitExpr || null,
            _coordsTimeDependent: true,
            _splitTimeDependent: Boolean(b.splitExpr),
            _hasCachedWorld: false,
            _hasCachedSplit: false,
            _cachedSplit: 0,
            _worldVarsVer: -1,
            _splitVarsVer: -1,
            splineANode,
            splineBNode,
            splineIndex,
            _spA: splineANode ? { x: 0, y: 0 } : null,
            _spB: splineBNode ? { x: 0, y: 0 } : null,
            zLayer: b.zLayer !== undefined ? Number(b.zLayer) : 0,
            zBias: b.zBias !== undefined ? Number(b.zBias) : 0,
            sortAfter: b.sortAfter || null,
            meanZ: 0
          };
          this.active3DLines.push(item);
          this.active3DItems.push(item);
        }
      } else if (b.type === '3d-ring') {
        const ringNode = hasDomQuery ? container.querySelector(b.target) : null;
        if (ringNode) {
          const wrap3d = (expr, fallback) => {
            if (expr === undefined || expr === null) return () => fallback;
            const fn = this.compileAstFn(expr);
            if (typeof fn !== 'function') return () => fallback;
            return (t, vars, MathObj, computed) => (typeof fn === 'function' ? fn(t, vars, computed, MathObj) : fallback);
          };
          const evalR = wrap3d(b.r, 100);
          const evalCX = wrap3d(b.cx, 0);
          const evalCY = wrap3d(b.cy, 0);
          const evalCZ = wrap3d(b.cz, 0);
          const evalTiltX = wrap3d(b.tiltX, 0);
          const evalTiltY = wrap3d(b.tiltY, 0);
          const evalTiltZ = wrap3d(b.tiltZ, 0);

          const item = {
            type: '3d-ring',
            target: b.target,
            domNode: ringNode,
            evalR, evalCX, evalCY, evalCZ,
            evalTiltX, evalTiltY, evalTiltZ,
            _rawCoordExprs: [b.r, b.cx, b.cy, b.cz, b.tiltX, b.tiltY, b.tiltZ],
            _coordsTimeDependent: true,
            _hasCachedWorld: false,
            _worldVarsVer: -1,
            _cachedTiltX: 0,
            _cachedTiltY: 0,
            _cachedTiltZ: 0,
            segments: b.segments || 24,
            depthFog: b.depthFog,
            zLayer: b.zLayer !== undefined ? Number(b.zLayer) : 0,
            zBias: b.zBias !== undefined ? Number(b.zBias) : 0,
            sortAfter: b.sortAfter || null,
            meanZ: 0
          };
          if (typeof ringNode.setAttribute === 'function' && (!ringNode.getAttribute || !ringNode.getAttribute('shape-rendering'))) {
            ringNode.setAttribute('shape-rendering', 'optimizeSpeed');
          }
          this.active3DRings.push(item);
          this.active3DItems.push(item);
        }
      } else if (b.type === '3d-polygon') {
        const polyNode = hasDomQuery ? container.querySelector(b.target) : null;
        if (polyNode) {
          let evalPts = () => [];
          if (b.pointsExpr) {
            const rawPtsFn = this.compileAstFn(b.pointsExpr);
            if (typeof rawPtsFn === 'function') {
              evalPts = (t, vars, MathObj, computed) => (typeof rawPtsFn === 'function' ? rawPtsFn(t, vars, computed, MathObj) : null) || [];
            }
          }

          const item = {
            type: '3d-polygon',
            target: b.target,
            domNode: polyNode,
            evalPts,
            _rawCoordExprs: b.pointsExpr ? [b.pointsExpr] : [],
            _coordsTimeDependent: true,
            _hasCachedWorld: false,
            _worldVarsVer: -1,
            depthFog: b.depthFog,
            cullBackface: b.cullBackface,
            zLayer: b.zLayer !== undefined ? Number(b.zLayer) : 0,
            zBias: b.zBias !== undefined ? Number(b.zBias) : 0,
            sortAfter: b.sortAfter || null,
            meanZ: 0
          };
          if (typeof polyNode.setAttribute === 'function' && (!polyNode.getAttribute || !polyNode.getAttribute('shape-rendering'))) {
            polyNode.setAttribute('shape-rendering', 'optimizeSpeed');
          }
          this.active3DPolygons.push(item);
          this.active3DItems.push(item);
        }
      } else {
        return false;
      }
      return true;
    }

    /**
     * Software 3D Perspective Projection, Spline Chain & Painters Algorithm Occlusion Pass
     * Zero-GC hot loop: reuses pre-allocated scratch buffers on `this`.
     */
    renderSoftware3D(effectiveT, camera, frameVarsVersion) {
      const accel = this._mathsAccelerator || null;
      const varsVersion = typeof frameVarsVersion === 'number' ? frameVarsVersion : -1;
      const hasVarsVer = varsVersion >= 0;
      const hasNodeOffsets = Boolean(this.nodeOffsets && this.nodeOffsets.size > 0);
      const orbit = this.cameraOrbit;
      const cDist = camera.distance;
      const cPitch = camera.pitch;
      const cYaw = camera.yaw;
      const cRoll = camera.roll;
      const cFov = camera.fov;
      const oYaw = orbit ? orbit.yawOffset : 0;
      const oPitch = orbit ? orbit.pitchOffset : 0;
      const oScale = orbit ? orbit.distanceScale : 1.0;

      const sceneChanged = this._last3DItemsRef !== this.active3DItems || this._last3DSceneRef !== this.scene;
      const camUnchanged = Boolean(
        !sceneChanged &&
        this._hasLast3DCam &&
        this._last3DDist === cDist &&
        this._last3DPitch === cPitch &&
        this._last3DYaw === cYaw &&
        this._last3DRoll === cRoll &&
        this._last3DFov === cFov &&
        this._last3DOYaw === oYaw &&
        this._last3DOPitch === oPitch &&
        this._last3DOScale === oScale
      );

      // O(1) full-pass skip when all 3D primitives are time-independent and neither vars nor camera moved
      if (accel && this._all3DTimeIndependent && !hasNodeOffsets && hasVarsVer && this._last3DVarsVer === varsVersion && camUnchanged) {
        return;
      }

      this._hasLast3DCam = true;
      this._last3DItemsRef = this.active3DItems;
      this._last3DSceneRef = this.scene;
      this._last3DDist = cDist;
      this._last3DPitch = cPitch;
      this._last3DYaw = cYaw;
      this._last3DRoll = cRoll;
      this._last3DFov = cFov;
      this._last3DOYaw = oYaw;
      this._last3DOPitch = oPitch;
      this._last3DOScale = oScale;
      this._last3DVarsVer = varsVersion;

      let hasSplines = false;
      const splineChains = this._splineChains || null;
      if (splineChains && splineChains.size > 0) {
        splineChains.forEach((arr) => { arr.length = 0; });
      }
      const v = this.vars || {};
      const comp = v;
      const basis = this._prepareCameraBasis(camera);
      const projA = this._projOutA || (this._projOutA = { x: 400, y: 240, z: 0, scale: 1, opacity: 1, safeZ: 500 });
      const projB = this._projOutB || (this._projOutB = { x: 400, y: 240, z: 0, scale: 1, opacity: 1, safeZ: 500 });
      const DEG2RAD = Math.PI / 180;
      const _maths = global.ASTMathsEngine || (typeof window !== 'undefined' ? window.ASTMathsEngine : undefined);
      const _getLut = (accel && _maths && typeof _maths.getUnitCircleLut === 'function') ? _maths.getUnitCircleLut : null;
      const _hasWasm3D = Boolean(typeof window !== 'undefined' && window.AST3DWasmBridge && window.AST3DWasmBridge.isReady);
      const _projectBatch = (!_hasWasm3D && _maths && typeof _maths.project3DBatchInto === 'function') ? _maths.project3DBatchInto : null;
      const _batchSummary = this._ringBatchSummary || (this._ringBatchSummary = { meanZ: 0, meanOpacity: 1.0 });

      for (let i = 0; i < this.active3DItems.length; i++) {
        const item = this.active3DItems[i];

        if (item.domNode && (item.domNode.getAttribute('display') === 'none' || item.domNode.style.display === 'none')) {
          if (item.labelNode && item._lastLabelOp100 !== 0) { item._lastLabelOp100 = 0; item._lastLabelOp = '0'; item.labelNode.setAttribute('opacity', '0'); }
          if (item.cap1 && item._lastCap1Op !== '0') { item._lastCap1Op = '0'; item.cap1.setAttribute('opacity', '0'); }
          if (item.cap2 && item._lastCap2Op !== '0') { item._lastCap2Op = '0'; item.cap2.setAttribute('opacity', '0'); }
          continue;
        }

        if (item.type === '3d-node') {
          // ZX81 dirty-cell skip: requires valid varsVersion >= 0 so omitted frameVarsVersion (-1) never freezes mutated vars
          if (camUnchanged && accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false && item._hasCachedProj && item._projVarsVer === varsVersion) {
            continue;
          }

          let wx, wy, wz;
          if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false && item._hasCachedWorld && item._worldVarsVer === varsVersion) {
            wx = item.worldX;
            wy = item.worldY;
            wz = item.worldZ;
          } else {
            wx = Number(item.evalX(effectiveT, v, Math, comp)) || 0;
            wy = Number(item.evalY(effectiveT, v, Math, comp)) || 0;
            wz = Number(item.evalZ(effectiveT, v, Math, comp)) || 0;
            if (hasNodeOffsets && this.nodeOffsets.has(item.target)) {
              const off = this.nodeOffsets.get(item.target);
              wx += (off[0] || 0); wy += (off[1] || 0); wz += (off[2] || 0);
            }
            item.worldX = wx;
            item.worldY = wy;
            item.worldZ = wz;
            if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false) {
              item._worldVarsVer = varsVersion;
              item._hasCachedWorld = true;
            }
          }
          const proj = this._project3DInto(wx, wy, wz, camera, basis, 400, 240, projA);
          item.meanZ = Number.isFinite(proj.z) ? proj.z : 0;

          const cx = Number.isFinite(proj.x) ? proj.x : 400;
          const cy = Number.isFinite(proj.y) ? proj.y : 240;
          const baseR = Number(item.baseR) || 8;
          const scale = Number.isFinite(proj.scale) ? proj.scale : 1.0;
          const cx10 = quant10(cx);
          const cy10 = quant10(cy);

          const renderBoundary = global.ASTSharedRenderBoundary && typeof global.ASTSharedRenderBoundary.commitSvgTransform === 'function'
            ? global.ASTSharedRenderBoundary
            : null;
          const hasBrowserSvg = typeof SVGElement !== 'undefined' && typeof window !== 'undefined';

          if (item.domNode) {
            if (item._tagName === undefined) {
              item._tagName = item.domNode.tagName ? item.domNode.tagName.toLowerCase() : '';
            }
            if (item._tagName === 'g' || item._tagName === 'text') {
              if (item._lastCx10 !== cx10 || item._lastCy10 !== cy10) {
                item._lastCx10 = cx10;
                item._lastCy10 = cy10;
                const tf = `translate(${(cx10 * 0.1).toFixed(1)}, ${(cy10 * 0.1).toFixed(1)})`;
                item._lastTf = tf;
                if (renderBoundary) {
                  renderBoundary.commitSvgTransform(item.domNode, tf, { allowText: true });
                } else {
                  item.domNode.setAttribute('transform', tf);
                }
              }
            } else {
              const rVal = Math.max(1, baseR * scale);
              const r10 = quant10(rVal);
              if (item._lastCx10 !== cx10) { item._lastCx10 = cx10; const s = (cx10 * 0.1).toFixed(1); item._lastCx = s; item.domNode.setAttribute('cx', s); }
              if (item._lastCy10 !== cy10) { item._lastCy10 = cy10; const s = (cy10 * 0.1).toFixed(1); item._lastCy = s; item.domNode.setAttribute('cy', s); }
              if (item._lastR10 !== r10) { item._lastR10 = r10; const s = (r10 * 0.1).toFixed(1); item._lastR = s; item.domNode.setAttribute('r', s); }
            }
            if (item.depthFog) {
              const op100 = quant100(Number.isFinite(proj.opacity) ? proj.opacity : 1.0);
              if (item._lastOp100 !== op100) {
                item._lastOp100 = op100;
                const opStr = (op100 * 0.01).toFixed(2);
                item._lastOp = opStr;
                item.domNode.setAttribute('opacity', opStr);
              }
            }
          }

          if (item.labelNode) {
            const ly10 = quant10(cy + baseR * scale + 14);
            if (hasBrowserSvg && renderBoundary && item.labelNode instanceof SVGElement && item.labelNode.style) {
              // Move 3D text labels via GPU translate3d instead of mutating x/y attributes (avoids 60 Hz glyph re-layout)
              if (!item._labelGpuInit) {
                item._labelGpuInit = true;
                item.labelNode.setAttribute('x', '0');
                item.labelNode.setAttribute('y', '0');
              }
              if (item._lastLx10 !== cx10 || item._lastLy10 !== ly10) {
                item._lastLx10 = cx10;
                item._lastLy10 = ly10;
                const lx = (cx10 * 0.1).toFixed(1);
                const ly = (ly10 * 0.1).toFixed(1);
                item._lastLx = lx;
                item._lastLy = ly;
                renderBoundary.commitSvgTransform(item.labelNode, `translate(${lx}, ${ly})`, { allowText: true });
              }
            } else {
              if (item._lastLx10 !== cx10) { item._lastLx10 = cx10; const s = (cx10 * 0.1).toFixed(1); item._lastLx = s; item.labelNode.setAttribute('x', s); }
              if (item._lastLy10 !== ly10) { item._lastLy10 = ly10; const s = (ly10 * 0.1).toFixed(1); item._lastLy = s; item.labelNode.setAttribute('y', s); }
            }
            if (item.depthFog) {
              const op100 = quant100(Number.isFinite(proj.opacity) ? proj.opacity : 1.0);
              if (item._lastLabelOp100 !== op100) {
                item._lastLabelOp100 = op100;
                const opStr = (op100 * 0.01).toFixed(2);
                item._lastLabelOp = opStr;
                item.labelNode.setAttribute('opacity', opStr);
              }
            }
          }

          if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false) {
            item._projVarsVer = varsVersion;
            item._hasCachedProj = true;
          }
        } else if (item.type === '3d-line') {
          const lineStatic = Boolean(
            accel && hasVarsVer && !hasNodeOffsets &&
            item._coordsTimeDependent === false &&
            (!item.evalSplit || item._splitTimeDependent === false)
          );
          if (camUnchanged && lineStatic && item._hasCachedProj && item._projVarsVer === varsVersion) {
            if (Number.isFinite(item.splineIndex) && (item.splineANode || item.splineBNode)) {
              hasSplines = true;
              const chains = this._splineChains || (this._splineChains = new Map());
              if (item.splineANode && item._spA) {
                let arrA = chains.get(item.splineANode);
                if (!arrA) { arrA = []; chains.set(item.splineANode, arrA); }
                arrA[item.splineIndex] = item._spA;
              }
              if (item.splineBNode && item._spB) {
                let arrB = chains.get(item.splineBNode);
                if (!arrB) { arrB = []; chains.set(item.splineBNode, arrB); }
                arrB[item.splineIndex] = item._spB;
              }
            }
            continue;
          }
          const canCacheCoords = Boolean(accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false && item._hasCachedWorld && item._worldVarsVer === varsVersion);
          const canCacheSplit = Boolean(!item.evalSplit || (accel && hasVarsVer && item._splitTimeDependent === false && item._hasCachedSplit && item._splitVarsVer === varsVersion));
          let x1, y1, z1, x2, y2, z2, splitOffset;

          if (canCacheCoords && canCacheSplit) {
            x1 = item.worldP1[0]; y1 = item.worldP1[1]; z1 = item.worldP1[2];
            x2 = item.worldP2[0]; y2 = item.worldP2[1]; z2 = item.worldP2[2];
            splitOffset = item.evalSplit ? item._cachedSplit : 0;
          } else {
            const hasSplineIdx = item.splineIndex !== null && item.splineIndex !== undefined;
            let prevSplineIdx;
            if (hasSplineIdx) {
              prevSplineIdx = v.splineIndex;
              v.splineIndex = item.splineIndex;
            }
            if (canCacheCoords) {
              x1 = item.worldP1[0]; y1 = item.worldP1[1]; z1 = item.worldP1[2];
              x2 = item.worldP2[0]; y2 = item.worldP2[1]; z2 = item.worldP2[2];
            } else {
              x1 = Number(item.evalX1(effectiveT, v, Math, comp)) || 0;
              y1 = Number(item.evalY1(effectiveT, v, Math, comp)) || 0;
              z1 = Number(item.evalZ1(effectiveT, v, Math, comp)) || 0;
              x2 = Number(item.evalX2(effectiveT, v, Math, comp)) || 0;
              y2 = Number(item.evalY2(effectiveT, v, Math, comp)) || 0;
              z2 = Number(item.evalZ2(effectiveT, v, Math, comp)) || 0;
              if (hasNodeOffsets && this.nodeOffsets.has(item.target)) {
                const off = this.nodeOffsets.get(item.target);
                x1 += (off[0] || 0); y1 += (off[1] || 0); z1 += (off[2] || 0);
                x2 += (off[0] || 0); y2 += (off[1] || 0); z2 += (off[2] || 0);
              }
              if (!item.worldP1) item.worldP1 = [0, 0, 0];
              if (!item.worldP2) item.worldP2 = [0, 0, 0];
              item.worldP1[0] = x1; item.worldP1[1] = y1; item.worldP1[2] = z1;
              item.worldP2[0] = x2; item.worldP2[1] = y2; item.worldP2[2] = z2;
              if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false) {
                item._worldVarsVer = varsVersion;
                item._hasCachedWorld = true;
              }
            }

            if (canCacheSplit) {
              splitOffset = item.evalSplit ? item._cachedSplit : 0;
            } else {
              splitOffset = Number(item.evalSplit(effectiveT, v, Math, comp)) || 0;
              if (accel && hasVarsVer && item._splitTimeDependent === false) {
                item._cachedSplit = splitOffset;
                item._splitVarsVer = varsVersion;
                item._hasCachedSplit = true;
              }
            }
            if (hasSplineIdx) {
              v.splineIndex = prevSplineIdx;
            }
          }
          const isSplit = splitOffset > 0;

          const p1 = this._project3DInto(x1 - splitOffset, y1, z1, camera, basis, 400, 240, projA);
          const p2 = this._project3DInto(x2 + splitOffset, y2, z2, camera, basis, 400, 240, projB);
          const z1Val = Number.isFinite(p1.z) ? p1.z : 0;
          const z2Val = Number.isFinite(p2.z) ? p2.z : 0;
          item.meanZ = (z1Val + z2Val) / 2;

          if (Number.isFinite(item.splineIndex) && (item.splineANode || item.splineBNode)) {
            hasSplines = true;
            const chains = this._splineChains || (this._splineChains = new Map());
            if (item.splineANode) {
              let arrA = chains.get(item.splineANode);
              if (!arrA) { arrA = []; chains.set(item.splineANode, arrA); }
              const spA = item._spA || (item._spA = { x: 0, y: 0 });
              spA.x = p1.x; spA.y = p1.y;
              arrA[item.splineIndex] = spA;
            }
            if (item.splineBNode) {
              let arrB = chains.get(item.splineBNode);
              if (!arrB) { arrB = []; chains.set(item.splineBNode, arrB); }
              const spB = item._spB || (item._spB = { x: 0, y: 0 });
              spB.x = p2.x; spB.y = p2.y;
              arrB[item.splineIndex] = spB;
            }
          }

          if (item.domNode) {
            const x1_10 = quant10(Number.isFinite(p1.x) ? p1.x : 0);
            const y1_10 = quant10(Number.isFinite(p1.y) ? p1.y : 0);
            const x2_10 = quant10(Number.isFinite(p2.x) ? p2.x : 0);
            const y2_10 = quant10(Number.isFinite(p2.y) ? p2.y : 0);
            const op1 = Number.isFinite(p1.opacity) ? p1.opacity : 1.0;
            const op2 = Number.isFinite(p2.opacity) ? p2.opacity : 1.0;

            if (item._lx1_10 !== x1_10) { item._lx1_10 = x1_10; const s = (x1_10 * 0.1).toFixed(1); item._lx1 = s; item.domNode.setAttribute('x1', s); }
            if (item._ly1_10 !== y1_10) { item._ly1_10 = y1_10; const s = (y1_10 * 0.1).toFixed(1); item._ly1 = s; item.domNode.setAttribute('y1', s); }
            if (item._lx2_10 !== x2_10) { item._lx2_10 = x2_10; const s = (x2_10 * 0.1).toFixed(1); item._lx2 = s; item.domNode.setAttribute('x2', s); }
            if (item._ly2_10 !== y2_10) { item._ly2_10 = y2_10; const s = (y2_10 * 0.1).toFixed(1); item._ly2 = s; item.domNode.setAttribute('y2', s); }
            if (isSplit) {
              if (item._lastOp !== '0.15') { item._lastOp = '0.15'; item._lastOp100 = 15; item.domNode.setAttribute('opacity', '0.15'); }
              if (item._lastSplit !== true) { item._lastSplit = true; item.domNode.setAttribute('stroke-dasharray', '3,4'); }
            } else {
              const op100 = quant100((op1 + op2) * 0.5);
              if (item._lastOp100 !== op100) {
                item._lastOp100 = op100;
                const opStr = (op100 * 0.01).toFixed(2);
                item._lastOp = opStr;
                item.domNode.setAttribute('opacity', opStr);
              }
              if (item._lastSplit !== false) { item._lastSplit = false; item.domNode.removeAttribute('stroke-dasharray'); }
            }
          }
          if (item.cap1) {
            const c1x = (quant10(Number.isFinite(p1.x) ? p1.x : 0) * 0.1).toFixed(1);
            const c1y = (quant10(Number.isFinite(p1.y) ? p1.y : 0) * 0.1).toFixed(1);
            const c1op = (quant100(Number.isFinite(p1.opacity) ? p1.opacity : 1.0) * 0.01).toFixed(2);
            const baseR = Number(item.baseR) || 8;
            const scale = Number.isFinite(p1.scale) ? p1.scale : 1.0;
            const c1r = (quant10(Math.max(1, baseR * scale)) * 0.1).toFixed(1);
            if (item._c1x !== c1x) { item._c1x = c1x; item.cap1.setAttribute('cx', c1x); }
            if (item._c1y !== c1y) { item._c1y = c1y; item.cap1.setAttribute('cy', c1y); }
            if (item._lastCap1Op !== c1op) { item._lastCap1Op = c1op; item.cap1.setAttribute('opacity', c1op); }
            if (item._c1r !== c1r) { item._c1r = c1r; item.cap1.setAttribute('r', c1r); }
          }
          if (item.cap2) {
            const c2x = (quant10(Number.isFinite(p2.x) ? p2.x : 0) * 0.1).toFixed(1);
            const c2y = (quant10(Number.isFinite(p2.y) ? p2.y : 0) * 0.1).toFixed(1);
            const c2op = (quant100(Number.isFinite(p2.opacity) ? p2.opacity : 1.0) * 0.01).toFixed(2);
            const baseR = Number(item.baseR) || 8;
            const scale = Number.isFinite(p2.scale) ? p2.scale : 1.0;
            const c2r = (quant10(Math.max(1, baseR * scale)) * 0.1).toFixed(1);
            if (item._c2x !== c2x) { item._c2x = c2x; item.cap2.setAttribute('cx', c2x); }
            if (item._c2y !== c2y) { item._c2y = c2y; item.cap2.setAttribute('cy', c2y); }
            if (item._lastCap2Op !== c2op) { item._lastCap2Op = c2op; item.cap2.setAttribute('opacity', c2op); }
            if (item._c2r !== c2r) { item._c2r = c2r; item.cap2.setAttribute('r', c2r); }
          }
          if (lineStatic) {
            item._projVarsVer = varsVersion;
            item._hasCachedProj = true;
          }
        } else if (item.type === '3d-ring') {
          const n = Math.max(3, item.segments || 24);
          const canUseRingCache = Boolean(
            accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false &&
            item._hasCachedWorld && item._worldVarsVer === varsVersion &&
            item._cachedRingWorldPts && item._cachedRingWorldPts.length === n * 3
          );

          // ZX81 static-ring projection skip when camera & vars are unchanged (0 vertex projections, 0 string allocations)
          if (camUnchanged && canUseRingCache && item._hasCachedProj && item._projVarsVer === varsVersion) {
            continue;
          }

          let worldPts = null;
          if (canUseRingCache) {
            worldPts = item._cachedRingWorldPts;
          } else {
            let r, cx, cy, cz, tiltXDeg, tiltYDeg, tiltZDeg;
            if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false && item._hasCachedWorld && item._worldVarsVer === varsVersion) {
              r = item.worldRadius;
              cx = item.worldCenter[0];
              cy = item.worldCenter[1];
              cz = item.worldCenter[2];
              tiltXDeg = item._cachedTiltX;
              tiltYDeg = item._cachedTiltY;
              tiltZDeg = item._cachedTiltZ;
            } else {
              r = Number(item.evalR(effectiveT, v, Math, comp)) || 100;
              cx = Number(item.evalCX(effectiveT, v, Math, comp)) || 0;
              cy = Number(item.evalCY(effectiveT, v, Math, comp)) || 0;
              cz = Number(item.evalCZ(effectiveT, v, Math, comp)) || 0;
              if (hasNodeOffsets && this.nodeOffsets.has(item.target)) {
                const off = this.nodeOffsets.get(item.target);
                cx += (off[0] || 0); cy += (off[1] || 0); cz += (off[2] || 0);
              }
              if (!item.worldCenter) item.worldCenter = [0, 0, 0];
              item.worldCenter[0] = cx; item.worldCenter[1] = cy; item.worldCenter[2] = cz;
              item.worldRadius = r;
              tiltXDeg = Number(item.evalTiltX(effectiveT, v, Math, comp)) || 0;
              tiltYDeg = Number(item.evalTiltY(effectiveT, v, Math, comp)) || 0;
              tiltZDeg = Number(item.evalTiltZ(effectiveT, v, Math, comp)) || 0;
              item._cachedTiltX = tiltXDeg;
              item._cachedTiltY = tiltYDeg;
              item._cachedTiltZ = tiltZDeg;
              if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false) {
                item._worldVarsVer = varsVersion;
                item._hasCachedWorld = true;
              }
            }

            const hasTiltX = tiltXDeg !== 0;
            const hasTiltY = tiltYDeg !== 0;
            const hasTiltZ = tiltZDeg !== 0;
            const cosRx = hasTiltX ? Math.cos(tiltXDeg * DEG2RAD) : 1;
            const sinRx = hasTiltX ? Math.sin(tiltXDeg * DEG2RAD) : 0;
            const cosRy = hasTiltY ? Math.cos(tiltYDeg * DEG2RAD) : 1;
            const sinRy = hasTiltY ? Math.sin(tiltYDeg * DEG2RAD) : 0;
            const cosRz = hasTiltZ ? Math.cos(tiltZDeg * DEG2RAD) : 1;
            const sinRz = hasTiltZ ? Math.sin(tiltZDeg * DEG2RAD) : 0;

            const lut = _getLut ? _getLut(n) : null;
            const lutCos = lut ? lut.cos : null;
            const lutSin = lut ? lut.sin : null;
            const stepTheta = lut ? 0 : ((Math.PI * 2) / n);

            if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false) {
              worldPts = (item._cachedRingWorldPts && item._cachedRingWorldPts.length === n * 3)
                ? item._cachedRingWorldPts
                : (item._cachedRingWorldPts = new Float64Array(n * 3));
            } else {
              if (!this._ringWorldScratch || this._ringWorldScratch.length < n * 3) {
                this._ringWorldScratch = new Float64Array(n * 3);
              }
              worldPts = this._ringWorldScratch;
            }

            for (let k = 0; k < n; k++) {
              let px, py, pz;
              if (lut) {
                px = r * lutCos[k];
                py = 0;
                pz = r * lutSin[k];
              } else {
                const theta = k * stepTheta;
                px = r * Math.cos(theta);
                py = 0;
                pz = r * Math.sin(theta);
              }

              if (hasTiltX) {
                const py1 = py * cosRx - pz * sinRx;
                const pz1 = py * sinRx + pz * cosRx;
                py = py1; pz = pz1;
              }
              if (hasTiltY) {
                const px1 = px * cosRy + pz * sinRy;
                const pz1 = -px * sinRy + pz * cosRy;
                px = px1; pz = pz1;
              }
              if (hasTiltZ) {
                const px1 = px * cosRz - py * sinRz;
                const py1 = px * sinRz + py * cosRz;
                px = px1; py = py1;
              }

              const o = k * 3;
              worldPts[o] = cx + px;
              worldPts[o + 1] = cy + py;
              worldPts[o + 2] = cz + pz;
            }
          }

          // Batch typed-array projection into pre-allocated SoA scratch buffers
          if (!this._ringProjX || this._ringProjX.length < n) {
            this._ringProjX = new Float64Array(n);
            this._ringProjY = new Float64Array(n);
          }
          const outX = this._ringProjX;
          const outY = this._ringProjY;
          let meanZ = 0;
          let meanOpacity = 1.0;

          if (_projectBatch) {
            _projectBatch(worldPts, n, basis, 400, 240, outX, outY, null, null, null, _batchSummary);
            meanZ = _batchSummary.meanZ;
            meanOpacity = _batchSummary.meanOpacity;
          } else {
            let totalZ = 0;
            let totalOpacity = 0;
            for (let k = 0; k < n; k++) {
              const o = k * 3;
              const proj = this._project3DInto(worldPts[o], worldPts[o + 1], worldPts[o + 2], camera, basis, 400, 240, projA);
              totalZ += Number.isFinite(proj.z) ? proj.z : 0;
              totalOpacity += Number.isFinite(proj.opacity) ? proj.opacity : 1.0;
              outX[k] = Number.isFinite(proj.x) ? proj.x : 400;
              outY[k] = Number.isFinite(proj.y) ? proj.y : 240;
            }
            meanZ = totalZ / n;
            meanOpacity = totalOpacity / n;
          }

          item.meanZ = meanZ;

          if (item.domNode) {
            // Integer-quantized ring path dirty check (avoids building SVG path string when vertices haven't moved >= 0.1px)
            let qBuf = item._lastRingQ;
            let ringMoved = false;
            if (!qBuf || qBuf.length !== n * 2) {
              qBuf = new Int32Array(n * 2);
              item._lastRingQ = qBuf;
              ringMoved = true;
            }
            for (let k = 0; k < n; k++) {
              const qx = quant10(outX[k]);
              const qy = quant10(outY[k]);
              const qi = k << 1;
              if (qBuf[qi] !== qx || qBuf[qi + 1] !== qy) {
                qBuf[qi] = qx;
                qBuf[qi + 1] = qy;
                ringMoved = true;
              }
            }
            if (ringMoved) {
              const parts = this._ringPathParts || (this._ringPathParts = []);
              parts.length = n + 1;
              for (let k = 0; k < n; k++) {
                const qi = k << 1;
                const xs = (qBuf[qi] * 0.1).toFixed(1);
                const ys = (qBuf[qi + 1] * 0.1).toFixed(1);
                parts[k] = k === 0 ? `M ${xs} ${ys}` : ` L ${xs} ${ys}`;
              }
              parts[n] = ' Z';
              const pathD = parts.join('');
              item._lastD = pathD;
              item.domNode.setAttribute('d', pathD);
            }
            if (item.depthFog) {
              const op100 = quant100(meanOpacity);
              if (item._lastOp100 !== op100) {
                item._lastOp100 = op100;
                const opStr = (op100 * 0.01).toFixed(2);
                item._lastOp = opStr;
                item.domNode.setAttribute('opacity', opStr);
              }
            }
          }

          if (accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false) {
            item._projVarsVer = varsVersion;
            item._hasCachedProj = true;
          }
        } else if (item.type === '3d-polygon') {
          const polyStatic = Boolean(accel && hasVarsVer && !hasNodeOffsets && item._coordsTimeDependent === false);
          if (camUnchanged && polyStatic && item._hasCachedProj && item._projVarsVer === varsVersion) {
            continue;
          }
          let rawPts;
          if (polyStatic && item._hasCachedWorld && item._worldVarsVer === varsVersion) {
            rawPts = item.worldPts;
          } else {
            rawPts = item.evalPts(effectiveT, v, Math, comp);
            item.worldPts = rawPts;
            if (polyStatic) {
              item._worldVarsVer = varsVersion;
              item._hasCachedWorld = true;
            }
          }
          let offX = 0, offY = 0, offZ = 0;
          if (hasNodeOffsets && this.nodeOffsets.has(item.target)) {
            const off = this.nodeOffsets.get(item.target);
            offX = off[0] || 0; offY = off[1] || 0; offZ = off[2] || 0;
          }
          if (Array.isArray(rawPts) && rawPts.length >= 3) {
            const plen = rawPts.length;
            if (!this._ringProjX || this._ringProjX.length < plen) {
              this._ringProjX = new Float64Array(plen);
              this._ringProjY = new Float64Array(plen);
            }
            const outX = this._ringProjX;
            const outY = this._ringProjY;
            let meanZ = 0;
            let meanOpacity = 1.0;

            if (_projectBatch) {
              if (!this._ringWorldScratch || this._ringWorldScratch.length < plen * 3) {
                this._ringWorldScratch = new Float64Array(plen * 3);
              }
              const wBuf = this._ringWorldScratch;
              for (let k = 0; k < plen; k++) {
                const pt = rawPts[k];
                const o = k * 3;
                wBuf[o] = (pt[0] || 0) + offX;
                wBuf[o + 1] = (pt[1] || 0) + offY;
                wBuf[o + 2] = (pt[2] || 0) + offZ;
              }
              _projectBatch(wBuf, plen, basis, 400, 240, outX, outY, null, null, null, _batchSummary);
              meanZ = _batchSummary.meanZ;
              meanOpacity = _batchSummary.meanOpacity;
            } else {
              let totalZ = 0;
              let totalOpacity = 0;
              for (let k = 0; k < plen; k++) {
                const pt = rawPts[k];
                const proj = this._project3DInto((pt[0] || 0) + offX, (pt[1] || 0) + offY, (pt[2] || 0) + offZ, camera, basis, 400, 240, projA);
                totalZ += Number.isFinite(proj.z) ? proj.z : 0;
                totalOpacity += Number.isFinite(proj.opacity) ? proj.opacity : 1.0;
                outX[k] = Number.isFinite(proj.x) ? proj.x : 400;
                outY[k] = Number.isFinite(proj.y) ? proj.y : 240;
              }
              meanZ = totalZ / plen;
              meanOpacity = totalOpacity / plen;
            }
            item.meanZ = meanZ;

            if (item.domNode) {
              let qBuf = item._lastPolyQ;
              let polyMoved = false;
              if (!qBuf || qBuf.length !== plen * 2) {
                qBuf = new Int32Array(plen * 2);
                item._lastPolyQ = qBuf;
                polyMoved = true;
              }
              for (let k = 0; k < plen; k++) {
                const qx = quant10(outX[k]);
                const qy = quant10(outY[k]);
                const qi = k << 1;
                if (qBuf[qi] !== qx || qBuf[qi + 1] !== qy) {
                  qBuf[qi] = qx;
                  qBuf[qi + 1] = qy;
                  polyMoved = true;
                }
              }
              if (polyMoved) {
                const parts = this._ringPathParts || (this._ringPathParts = []);
                parts.length = plen + 1;
                for (let k = 0; k < plen; k++) {
                  const qi = k << 1;
                  const xs = (qBuf[qi] * 0.1).toFixed(1);
                  const ys = (qBuf[qi + 1] * 0.1).toFixed(1);
                  parts[k] = k === 0 ? `M ${xs} ${ys}` : ` L ${xs} ${ys}`;
                }
                parts[plen] = ' Z';
                const pathD = parts.join('');
                item._lastD = pathD;
                item.domNode.setAttribute('d', pathD);
              }
              if (item.depthFog) {
                const op100 = quant100(meanOpacity);
                if (item._lastOp100 !== op100) {
                  item._lastOp100 = op100;
                  const opStr = (op100 * 0.01).toFixed(2);
                  item._lastOp = opStr;
                  item.domNode.setAttribute('opacity', opStr);
                }
              }
            }
          }
          if (polyStatic) {
            item._projVarsVer = varsVersion;
            item._hasCachedProj = true;
          }
        }
      }

      if (hasSplines && this._splineChains) {
        this._splineChains.forEach((pts, node) => {
          if (node && pts && pts.length > 1) {
            const splineD = this._pointsToSpline(pts);
            if (splineD && node._astLastSplineD !== splineD) {
              node._astLastSplineD = splineD;
              node.setAttribute('d', splineD);
            }
          }
        });
      }

      if (this.active3DItems.length > 1) {
        const sorted = this._sorted3D || (this._sorted3D = []);
        const itemCount = this.active3DItems.length;
        if (this._sorted3DSource !== this.active3DItems || this._sorted3DScene !== this.scene || sorted.length !== itemCount) {
          sorted.length = itemCount;
          for (let k = 0; k < itemCount; k++) {
            const it = this.active3DItems[k];
            it._origIdx = k;
            sorted[k] = it;
          }
          this._sorted3DSource = this.active3DItems;
          this._sorted3DScene = this.scene;
          this._last3DSortKeys = null;
        }
        // Zero-closure in-place insertion sort with deterministic _origIdx tie-breaking across camera cuts
        for (let k = 0; k < itemCount; k++) {
          const it = sorted[k];
          it._sortLayer = it.zLayer || 0;
          it._sortDepth = (it.meanZ || 0) + (it.zBias || 0);
        }
        for (let k = 1; k < itemCount; k++) {
          const cur = sorted[k];
          const curLayer = cur._sortLayer;
          const curDepth = cur._sortDepth;
          const curOrig = cur._origIdx || 0;
          let j = k - 1;
          while (j >= 0) {
            const prev = sorted[j];
            if (prev._sortLayer < curLayer) break;
            if (prev._sortLayer === curLayer) {
              if (prev._sortDepth > curDepth) break;
              if (prev._sortDepth === curDepth && (prev._origIdx || 0) <= curOrig) break;
            }
            sorted[j + 1] = prev;
            j--;
          }
          sorted[j + 1] = cur;
        }

        // Zero-closure sortAfter anchoring pass (e.g. #saturn-ring anchored after #planet-saturn)
        for (let k = 0; k < itemCount; k++) {
          const anchored = this.active3DItems[k];
          const targetName = anchored.sortAfter;
          if (!targetName) continue;
          let curIdx = -1;
          for (let s = 0; s < itemCount; s++) {
            if (sorted[s] === anchored) { curIdx = s; break; }
          }
          if (curIdx !== -1) sorted.splice(curIdx, 1);
          let anchorIdx = -1;
          for (let s = 0; s < sorted.length; s++) {
            if (sorted[s].target === targetName) { anchorIdx = s; break; }
          }
          if (anchorIdx !== -1) {
            sorted.splice(anchorIdx + 1, 0, anchored);
          } else {
            sorted.push(anchored);
          }
        }

        let orderChanged = false;
        if (!this._last3DSortKeys || this._last3DSortKeys.length !== sorted.length) {
          orderChanged = true;
        } else {
          for (let k = 0; k < sorted.length; k++) {
            if (this._last3DSortKeys[k] !== sorted[k].target) {
              orderChanged = true;
              break;
            }
          }
        }

        if (orderChanged) {
          if (!this._last3DSortKeys) this._last3DSortKeys = new Array(sorted.length);
          this._last3DSortKeys.length = sorted.length;
          const cont = this._container;
          for (let k = 0; k < sorted.length; k++) {
            const item = sorted[k];
            this._last3DSortKeys[k] = item.target;
            if (item.domNode && item.domNode.parentNode && cont && cont.contains(item.domNode)) {
              item.domNode.parentNode.appendChild(item.domNode);
            }
            if (item.cap1 && item.cap1.parentNode && cont && cont.contains(item.cap1)) {
              item.cap1.parentNode.appendChild(item.cap1);
            }
            if (item.cap2 && item.cap2.parentNode && cont && cont.contains(item.cap2)) {
              item.cap2.parentNode.appendChild(item.cap2);
            }
            if (item.labelNode && item.labelNode.parentNode && cont && cont.contains(item.labelNode)) {
              item.labelNode.parentNode.appendChild(item.labelNode);
            }
          }
        }
      }
    }
  }

  const AST3DEngine = {};
  const _proto = AST3DEngineMethods.prototype;
  const _names = Object.getOwnPropertyNames(_proto);
  for (let i = 0; i < _names.length; i++) {
    const _name = _names[i];
    if (_name !== 'constructor') {
      AST3DEngine[_name] = _proto[_name];
    }
  }

  global.AST3DEngine = AST3DEngine;
  if (typeof window !== 'undefined') {
    window.AST3DEngine = AST3DEngine;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
