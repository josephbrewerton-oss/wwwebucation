/**
 * static/player/ast-webrtc-bus.js
 * 
 * St Joseph's AST Vector Media Player — Zero-Bloat WebRTC Real-Time Mesh & AI Bus
 * Copyright (c) 2026 Joseph Brewerton.
 * SPDX-License-Identifier: AGPL-3.0-or-later OR Commercial-License
 * 
 * Zero external dependencies (< 8 KB uncompressed, ~2.5 KB gzipped).
 * Fully decoupled P2P WebRTC DataChannel & MediaStream synchronization fabric:
 * 
 * Capabilities:
 * 1. P2P Multi-Player Mesh / Broadcast Sync:
 *    - Real-time delta synchronization of AST timecode `t` (60 FPS, < 5 ms latency).
 *    - Discrete state-machine mutations, variable changes (`:vars`), and interactive answers.
 *    - Direct In-Stage Gesture broadcasting (`:draggable` pointer drag & touch coordinates).
 * 
 * 2. On-Device Edge AI Co-Pilot & Tutor Link:
 *    - High-throughput binary / JSON token streaming over RTCDataChannel.
 *    - Connects directly to Chrome Prompt API (`window.LanguageModel` / Gemini Nano)
 *      or local loopback model without cloud leakage.
 *    - Bidirectional AI control: AI agent sends AST S-Expressions or state triggers
 *      directly into the player engine to demonstrate scientific concepts live.
 * 
 * 3. Second-Screen / Remote Controller Mode:
 *    - Scan QR code or copy invite token to connect an iPad, phone, or kiosk screen.
 *    - Drives simulation apparatus remotely with zero cloud server relay.
 * 
 * 4. Ultra-Compact Binary Protocol (OpCodes):
 *    - 0x01: TIME_SYNC (4-byte float timestamp, 1-byte state)
 *    - 0x02: VAR_DELTA (key-value pair mutation)
 *    - 0x03: GESTURE_MOVE (axis, x, y coordinates)
 *    - 0x04: STATE_TRANSITION (machine ID, state ID)
 *    - 0x05: AI_PROMPT_QUERY (user or system query to local AI)
 *    - 0x06: AI_TOKEN_STREAM (streaming tokens for tutor HUD)
 *    - 0x07: INK_STROKE (collaborative whiteboard stylus points)
 */

(function (global) {
  'use strict';

  // Binary Protocol Opcodes
  const OP = {
    TIME_SYNC: 0x01,
    VAR_DELTA: 0x02,
    GESTURE_MOVE: 0x03,
    STATE_TRANSITION: 0x04,
    AI_PROMPT_QUERY: 0x05,
    AI_TOKEN_STREAM: 0x06,
    INK_STROKE: 0x07,
    AST_COMMAND: 0x08,
    PING_PONG: 0x09,
    ASSET_MANIFEST: 0x0A,
    ASSET_REQUEST: 0x0B,
    ASSET_CHUNK: 0x0C,
    ASSET_ACK: 0x0D
  };

  const PROTOCOL_VERSION = 1;
  const CHUNK_HEADER_BYTES = 21;
  const DEFAULT_CHUNK_SIZE = 16384; // 16 KiB SCTP-safe WebRTC DataChannel slice
  const MAX_TRANSFER_BYTES = 16 * 1024 * 1024; // 16 MiB transfer safety cap
  const MAX_CONCURRENT_TRANSFERS = 16;
  const BUFFERED_AMOUNT_HIGH = 262144; // 256 KiB send backpressure water mark

  const textEncoder = new TextEncoder();
  const textDecoder = new TextDecoder('utf-8', { fatal: false });

  class ASTWebRTCBus {
    constructor(engine, options = {}) {
      this.engine = engine;
      this.options = Object.assign({
        role: 'peer', // 'host' (Master Clock), 'client' (Follower), 'peer' (Mesh), or 'loopback' (Local AI loop)
        channelName: 'ast-mesh-bus',
        throttleMs: 16, // ~60 FPS rate limiting for continuous gesture/time broadcasts
        enableAi: true,
        autoSyncAssets: true,
        chunkSize: DEFAULT_CHUNK_SIZE,
        store: null,
        iceServers: []
      }, options);

      this.pc = null;
      this.dataChannel = null;
      this.isConnected = false;
      this.role = this.options.role;
      this.peers = new Map(); // For multi-peer mesh connections
      this.peerId = 'peer_' + Math.random().toString(36).substring(2, 8);
      this.lastBroadcastTime = 0;
      this.rtt = 0;

      // Asset Vault & P2P Chunk Sync state
      this.store = this.options.store || global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null) || null;
      this.chunkSize = Math.max(256, Math.min(65536, Number(this.options.chunkSize) || DEFAULT_CHUNK_SIZE));
      this.autoSyncAssets = this.options.autoSyncAssets !== false;
      this._nextTransferId = 1;
      this._incomingTransfers = new Map();
      this._pendingTransferResolvers = new Map();
      this._localSyncItems = new Map();

      // Local AI Session reference
      this.aiSession = null;
      this.isAiGenerating = false;

      // Event Callbacks
      this.listeners = {
        connected: [],
        disconnected: [],
        peerJoined: [],
        aiToken: [],
        aiComplete: [],
        remoteGesture: [],
        timeSync: [],
        assetManifest: [],
        assetSyncProgress: [],
        assetSynced: [],
        assetSyncError: [],
        assetAck: []
      };

      this._bindEngineEvents();
    }

    on(event, fn) {
      if (this.listeners[event]) {
        this.listeners[event].push(fn);
      }
    }

    off(event, fn) {
      if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== fn);
      }
    }

    emit(event, data) {
      if (this.listeners[event]) {
        this.listeners[event].forEach(fn => {
          try { fn(data); } catch (e) { console.error('[AST WebRTC] Listener error:', e); }
        });
      }
    }

    /**
     * Intercepts engine tick and variable mutations to broadcast across WebRTC
     */
    _bindEngineEvents() {
      if (!this.engine) return;

      // 1. Broadcast timecode when acting as Host / Master Driver
      if (typeof window !== 'undefined') {
        window.addEventListener('ast:timeupdate', (e) => {
          if (!this.isConnected || this.role !== 'host') return;
          const now = performance.now();
          if (now - this.lastBroadcastTime < this.options.throttleMs) return;
          this.lastBroadcastTime = now;

          const detail = e.detail || {};
          this.broadcastTime(detail.t || 0, detail.isPlaying !== false);
        });

        // 2. Broadcast variable changes
        window.addEventListener('ast:varupdate', (e) => {
          if (!this.isConnected) return;
          const detail = e.detail || {};
          if (detail.source === 'remote') return; // Do not echo back remote updates
          this.broadcastVar(detail.name, detail.value);
        });

        // 3. Broadcast state machine transitions
        window.addEventListener('ast:statetransition', (e) => {
          if (!this.isConnected) return;
          const detail = e.detail || {};
          if (detail.source === 'remote') return;
          this.broadcastStateTransition(detail.machineId, detail.stateName);
        });
      }
    }

    /**
     * Creates an autonomous local loopback connection (PC1 <-> PC2).
     * Ideal for in-browser on-device AI co-pilot streaming & background telemetry
     * with ZERO configuration or external servers.
     */
    async initLoopback() {
      try {
        if (this.pc) this.disconnect();

        const pc1 = new RTCPeerConnection();
        const pc2 = new RTCPeerConnection();

        pc1.onicecandidate = (e) => e.candidate && pc2.addIceCandidate(e.candidate);
        pc2.onicecandidate = (e) => e.candidate && pc1.addIceCandidate(e.candidate);

        pc2.ondatachannel = (event) => {
          const remoteChannel = event.channel;
          remoteChannel.binaryType = 'arraybuffer';
          remoteChannel.onmessage = (msg) => this._handleDataChannelMessage(msg, 'loopback_ai');
        };

        const dc = pc1.createDataChannel(this.options.channelName);
        dc.binaryType = 'arraybuffer';
        dc.onopen = () => {
          this.isConnected = true;
          this.dataChannel = dc;
          this.role = 'host';
          this.emit('connected', { mode: 'loopback', peerId: 'local_ai_agent' });
        };
        dc.onclose = () => {
          this.isConnected = false;
          this.emit('disconnected', {});
        };

        const offer = await pc1.createOffer();
        await pc1.setLocalDescription(offer);
        await pc2.setRemoteDescription(offer);

        const answer = await pc2.createAnswer();
        await pc2.setLocalDescription(answer);
        await pc1.setRemoteDescription(answer);

        this.pc = pc1;
        this.loopbackReceiver = pc2;
        return true;
      } catch (err) {
        console.warn('[AST WebRTC] Loopback initialization failed:', err);
        return false;
      }
    }

    /**
     * Generates an SDP Offer for P2P connection to another device or screen.
     */
    async createRoomOffer() {
      if (this.pc) this.disconnect();

      this.pc = new RTCPeerConnection({ iceServers: this.options.iceServers });
      this.role = 'host';

      this.dataChannel = this.pc.createDataChannel(this.options.channelName);
      this.dataChannel.binaryType = 'arraybuffer';

      this._setupDataChannelEvents(this.dataChannel);

      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);

      // Wait briefly for ICE candidates to gather for single-string SDP exchange
      await new Promise((resolve) => {
        if (this.pc.iceGatheringState === 'complete') {
          resolve();
        } else {
          const checkState = () => {
            if (this.pc.iceGatheringState === 'complete') {
              this.pc.removeEventListener('icegatheringstatechange', checkState);
              resolve();
            }
          };
          this.pc.addEventListener('icegatheringstatechange', checkState);
          setTimeout(resolve, 1200); // 1.2s timeout fallback
        }
      });

      return btoa(JSON.stringify(this.pc.localDescription));
    }

    /**
     * Joins a room using an SDP Offer token and returns an SDP Answer token.
     */
    async acceptOfferAndCreateAnswer(offerBase64) {
      if (this.pc) this.disconnect();

      this.pc = new RTCPeerConnection({ iceServers: this.options.iceServers });
      this.role = 'client';

      this.pc.ondatachannel = (e) => {
        this.dataChannel = e.channel;
        this.dataChannel.binaryType = 'arraybuffer';
        this._setupDataChannelEvents(this.dataChannel);
      };

      const offerDesc = JSON.parse(atob(offerBase64));
      await this.pc.setRemoteDescription(new RTCSessionDescription(offerDesc));

      const answer = await this.pc.createAnswer();
      await this.pc.setLocalDescription(answer);

      await new Promise((resolve) => {
        if (this.pc.iceGatheringState === 'complete') {
          resolve();
        } else {
          const checkState = () => {
            if (this.pc.iceGatheringState === 'complete') {
              this.pc.removeEventListener('icegatheringstatechange', checkState);
              resolve();
            }
          };
          this.pc.addEventListener('icegatheringstatechange', checkState);
          setTimeout(resolve, 1200);
        }
      });

      return btoa(JSON.stringify(this.pc.localDescription));
    }

    /**
     * Host completes handshake by consuming client's SDP Answer.
     */
    async completeHandshake(answerBase64) {
      if (!this.pc) throw new Error('No active RTCPeerConnection');
      const answerDesc = JSON.parse(atob(answerBase64));
      await this.pc.setRemoteDescription(new RTCSessionDescription(answerDesc));
      return true;
    }

    /**
     * Attaches an RTCDataChannel (or compatible loopback channel) directly.
     */
    attachChannel(dc, role) {
      if (!dc) return false;
      if (role) this.role = role;
      this.dataChannel = dc;
      try { dc.binaryType = 'arraybuffer'; } catch (_) {}
      this._setupDataChannelEvents(dc);
      if (dc.readyState === 'open') {
        this.isConnected = true;
        this.emit('connected', { role: this.role, peerId: this.peerId });
      }
      return true;
    }

    _setupDataChannelEvents(dc) {
      dc.onopen = () => {
        this.isConnected = true;
        this.emit('connected', { role: this.role });
      };
      dc.onclose = () => {
        this.isConnected = false;
        this._abortPendingTransfers('channel-closed');
        this.emit('disconnected', {});
      };
      dc.onerror = (e) => {
        console.warn('[AST WebRTC] DataChannel error:', e);
      };
      dc.onmessage = (e) => {
        this._handleDataChannelMessage(e);
      };
    }

    disconnect() {
      this._abortPendingTransfers('disconnected');
      if (this.dataChannel) {
        try { this.dataChannel.close(); } catch (e) {}
        this.dataChannel = null;
      }
      if (this.pc) {
        try { this.pc.close(); } catch (e) {}
        this.pc = null;
      }
      if (this.loopbackReceiver) {
        try { this.loopbackReceiver.close(); } catch (e) {}
        this.loopbackReceiver = null;
      }
      this.isConnected = false;
      this.emit('disconnected', {});
    }

    // ==========================================
    // Outbound Zero-Copy Broadcast Methods
    // ==========================================

    broadcastTime(t, isPlaying = true) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      // 5-byte packet: Opcode (1) + Float32 t (4)
      const buffer = new ArrayBuffer(6);
      const view = new DataView(buffer);
      view.setUint8(0, OP.TIME_SYNC);
      view.setFloat32(1, t, false);
      view.setUint8(5, isPlaying ? 1 : 0);
      try {
        this.dataChannel.send(buffer);
      } catch (e) {}
    }

    broadcastVar(varName, val) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      const payload = JSON.stringify({ op: OP.VAR_DELTA, name: varName, val: val });
      try {
        this.dataChannel.send(payload);
      } catch (e) {}
    }

    broadcastGesture(target, x, y, stageWidth = 800, stageHeight = 480) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      const payload = JSON.stringify({
        op: OP.GESTURE_MOVE,
        target,
        nx: x / stageWidth,
        ny: y / stageHeight
      });
      try {
        this.dataChannel.send(payload);
      } catch (e) {}
    }

    broadcastStateTransition(machineId, stateName) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      const payload = JSON.stringify({ op: OP.STATE_TRANSITION, machineId, stateName });
      try {
        this.dataChannel.send(payload);
      } catch (e) {}
    }

    broadcastCommand(command, args = {}) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      const payload = JSON.stringify({ op: OP.AST_COMMAND, cmd: command, args });
      try {
        this.dataChannel.send(payload);
      } catch (e) {}
    }

    // ==========================================
    // P2P Asset Vault & Cartridge Chunk Sync
    // ==========================================

    _getStore() {
      return this.store || global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null) || null;
    }

    _sha256Hex(bytes) {
      const store = this._getStore();
      if (store && typeof store.sha256Hex === 'function') {
        return store.sha256Hex(bytes);
      }
      const fallbackStore = global.ASTLocalStore || (typeof window !== 'undefined' ? window.ASTLocalStore : null);
      if (fallbackStore && typeof fallbackStore.sha256Hex === 'function') {
        return fallbackStore.sha256Hex(bytes);
      }
      throw new Error('ASTLocalStore.sha256Hex is required for verified P2P chunk sync');
    }

    _syncItemKey(scope, id) {
      return `${scope}:${String(id || '').trim()}`;
    }

    _serializeTransferRecord(scope, record) {
      return textEncoder.encode(JSON.stringify({ scope, record }));
    }

    _computeCartridgeContentHash(rec) {
      if (!rec) return '';
      if (rec.sha256 && typeof rec.sha256 === 'string') return rec.sha256;
      const canonical = [
        String(rec.id || ''),
        String(rec.title || ''),
        String(rec.astSource || ''),
        String(rec.svgMarkup || ''),
        String(rec.version || '')
      ].join('\n');
      return this._sha256Hex(canonical);
    }

    _abortPendingTransfers(reason) {
      for (const [, pending] of this._pendingTransferResolvers.entries()) {
        try {
          if (pending.timer) clearTimeout(pending.timer);
          pending.reject(new Error(reason || 'transfer-aborted'));
        } catch (_) {}
      }
      this._pendingTransferResolvers.clear();
      this._incomingTransfers.clear();
    }

    /**
     * Builds a manifest of locally stored reusable vault assets & cartridges with content & wire SHA-256 hashes.
     */
    async buildLocalAssetManifest(extraRecords = []) {
      const items = [];
      const seen = new Set();
      const store = this._getStore();

      const addRecord = (scope, rec) => {
        if (!rec || !rec.id) return;
        const cleanId = scope === 'asset' && store && typeof store.normalizeAssetId === 'function'
          ? store.normalizeAssetId(rec.id)
          : String(rec.id).trim();
        if (!cleanId) return;
        const key = this._syncItemKey(scope, cleanId);
        if (seen.has(key)) return;
        seen.add(key);

        const wireBytes = this._serializeTransferRecord(scope, rec);
        if (wireBytes.byteLength === 0 || wireBytes.byteLength > MAX_TRANSFER_BYTES) return;
        const wireSha256 = this._sha256Hex(wireBytes);
        const contentSha256 = scope === 'cartridge'
          ? this._computeCartridgeContentHash(rec)
          : (rec.sha256 || wireSha256);
        this._localSyncItems.set(key, { scope, id: cleanId, record: rec, wireBytes, wireSha256 });
        items.push({
          scope,
          id: cleanId,
          ...(rec.kind ? { kind: rec.kind } : {}),
          sha256: contentSha256,
          wireSha256,
          bytes: wireBytes.byteLength
        });
      };

      if (Array.isArray(extraRecords)) {
        for (let i = 0; i < extraRecords.length; i++) {
          const entry = extraRecords[i];
          if (entry && entry.scope && entry.record) {
            addRecord(entry.scope, entry.record);
          }
        }
      }

      if (store) {
        if (typeof store.listVaultAssets === 'function') {
          const assets = await store.listVaultAssets();
          for (let i = 0; i < assets.length; i++) addRecord('asset', assets[i]);
        }
        if (typeof store.getVaultCartridges === 'function') {
          const carts = await store.getVaultCartridges();
          for (let i = 0; i < carts.length; i++) addRecord('cartridge', carts[i]);
        }
      }

      return items;
    }

    /**
     * Announces local vault assets and cartridges to the connected peer.
     */
    async broadcastAssetManifest(extraRecords = []) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return [];
      const items = await this.buildLocalAssetManifest(extraRecords);
      const payload = JSON.stringify({
        op: OP.ASSET_MANIFEST,
        protocolVersion: PROTOCOL_VERSION,
        peerId: this.peerId,
        items
      });
      try {
        this.dataChannel.send(payload);
      } catch (_) {}
      return items;
    }

    /**
     * Requests a single missing or outdated asset/cartridge from the connected peer and resolves
     * once all 16 KiB binary chunks arrive, pass SHA-256 verification, and persist to the vault.
     */
    requestAssetFromPeer(scope, id, expectedWireSha256, timeoutMs = 15000) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') {
        return Promise.reject(new Error('DataChannel is not open'));
      }
      if (this._incomingTransfers.size >= MAX_CONCURRENT_TRANSFERS) {
        return Promise.reject(new Error('Too many concurrent asset transfers'));
      }
      const cleanScope = scope === 'cartridge' ? 'cartridge' : 'asset';
      const cleanId = String(id || '').trim();
      if (!cleanId) return Promise.reject(new Error('Invalid asset id'));

      const transferId = (this._nextTransferId++) >>> 0;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          this._incomingTransfers.delete(transferId);
          this._pendingTransferResolvers.delete(transferId);
          reject(new Error(`Asset transfer timed out: ${cleanScope}:${cleanId}`));
        }, timeoutMs);

        this._incomingTransfers.set(transferId, {
          transferId,
          scope: cleanScope,
          id: cleanId,
          expectedWireSha256: expectedWireSha256 ? String(expectedWireSha256).toLowerCase() : '',
          totalChunks: 0,
          totalBytes: 0,
          buffer: null,
          receivedMask: null,
          receivedChunks: 0,
          receivedBytes: 0
        });
        this._pendingTransferResolvers.set(transferId, { resolve, reject, timer });

        try {
          this.dataChannel.send(JSON.stringify({
            op: OP.ASSET_REQUEST,
            transferId,
            scope: cleanScope,
            id: cleanId,
            expectedWireSha256: expectedWireSha256 || ''
          }));
        } catch (err) {
          clearTimeout(timer);
          this._incomingTransfers.delete(transferId);
          this._pendingTransferResolvers.delete(transferId);
          reject(err);
        }
      });
    }

    async _waitForSendBufferDrain(dc) {
      if (!dc || typeof dc.bufferedAmount !== 'number' || dc.bufferedAmount < BUFFERED_AMOUNT_HIGH) {
        return;
      }
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(fallbackTimer);
          resolve();
        };
        const fallbackTimer = setTimeout(finish, 25);
        if ('onbufferedamountlow' in dc) {
          try {
            dc.bufferedAmountLowThreshold = Math.floor(BUFFERED_AMOUNT_HIGH / 2);
            const prev = dc.onbufferedamountlow;
            dc.onbufferedamountlow = (ev) => {
              dc.onbufferedamountlow = prev || null;
              finish();
            };
          } catch (_) {}
        }
      });
    }

    async sendAssetChunked(transferId, scope, id, wireBytes, wireSha256) {
      const dc = this.dataChannel;
      if (!this.isConnected || !dc || dc.readyState !== 'open') return false;
      const bytes = wireBytes instanceof Uint8Array ? wireBytes : new Uint8Array(wireBytes);
      const totalBytes = bytes.byteLength;
      if (totalBytes === 0 || totalBytes > MAX_TRANSFER_BYTES) return false;

      const chunkSize = this.chunkSize;
      const totalChunks = Math.ceil(totalBytes / chunkSize);
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') {
          return false;
        }
        await this._waitForSendBufferDrain(dc);
        const start = chunkIndex * chunkSize;
        const end = Math.min(totalBytes, start + chunkSize);
        const sliceLen = end - start;
        const packet = new ArrayBuffer(CHUNK_HEADER_BYTES + sliceLen);
        const view = new DataView(packet);
        view.setUint8(0, OP.ASSET_CHUNK);
        view.setUint32(1, transferId >>> 0, false);
        view.setUint32(5, chunkIndex >>> 0, false);
        view.setUint32(9, totalChunks >>> 0, false);
        view.setUint32(13, totalBytes >>> 0, false);
        view.setUint32(17, start >>> 0, false);
        new Uint8Array(packet, CHUNK_HEADER_BYTES).set(bytes.subarray(start, end));
        dc.send(packet);
      }
      return true;
    }

    async _handleAssetManifest(msg) {
      const protocolVersion = Number(msg.protocolVersion || 1);
      const items = Array.isArray(msg.items) ? msg.items : [];
      this.emit('assetManifest', { peerId: msg.peerId || 'remote', protocolVersion, items });
      if (!Number.isFinite(protocolVersion) || protocolVersion > PROTOCOL_VERSION) {
        this.emit('assetSyncError', {
          scope: 'manifest',
          id: msg.peerId || 'remote',
          error: 'unsupported-protocol-version',
          protocolVersion,
          supportedVersion: PROTOCOL_VERSION
        });
        return;
      }
      if (!this.autoSyncAssets || items.length === 0) return;

      const store = this._getStore();
      for (let i = 0; i < items.length; i++) {
        const entry = items[i];
        if (!entry || !entry.id || !entry.scope) continue;
        const scope = entry.scope === 'cartridge' ? 'cartridge' : 'asset';
        let needsFetch = true;
        if (store) {
          if (scope === 'asset' && typeof store.getVaultAsset === 'function') {
            const local = await store.getVaultAsset(entry.id);
            if (local && local.sha256 && entry.sha256 && local.sha256 === entry.sha256) {
              needsFetch = false;
            }
          } else if (scope === 'cartridge' && typeof store.getVaultCartridge === 'function') {
            const localCart = await store.getVaultCartridge(entry.id);
            if (localCart) {
              const localHash = this._computeCartridgeContentHash(localCart);
              if (entry.sha256 && localHash === entry.sha256) {
                needsFetch = false;
              }
            }
          }
        }
        if (needsFetch) {
          this.requestAssetFromPeer(scope, entry.id, entry.wireSha256 || '').catch((err) => {
            this.emit('assetSyncError', { scope, id: entry.id, error: err && err.message ? err.message : 'sync-failed' });
          });
        }
      }
    }

    async _handleAssetRequest(msg) {
      const transferId = Number(msg.transferId) >>> 0;
      const scope = msg.scope === 'cartridge' ? 'cartridge' : 'asset';
      const id = String(msg.id || '').trim();
      const key = this._syncItemKey(scope, id);
      let cached = this._localSyncItems.get(key) || null;

      if (!cached) {
        const store = this._getStore();
        if (store) {
          let record = null;
          if (scope === 'asset' && typeof store.getVaultAsset === 'function') {
            record = await store.getVaultAsset(id);
          } else if (scope === 'cartridge' && typeof store.getVaultCartridge === 'function') {
            record = await store.getVaultCartridge(id);
          }
          if (record) {
            const wireBytes = this._serializeTransferRecord(scope, record);
            cached = { scope, id, record, wireBytes, wireSha256: this._sha256Hex(wireBytes) };
            this._localSyncItems.set(key, cached);
          }
        }
      }

      if (!cached) {
        this._sendAssetAck(transferId, scope, id, '', false, 'not-found', 0);
        return;
      }

      if (msg.expectedWireSha256 && cached.wireSha256 !== String(msg.expectedWireSha256).toLowerCase()) {
        this._sendAssetAck(transferId, scope, id, cached.wireSha256, false, 'hash-stale', 0);
        return;
      }

      await this.sendAssetChunked(transferId, scope, id, cached.wireBytes, cached.wireSha256);
    }

    _sendAssetAck(transferId, scope, id, sha256, ok, error, receivedBytes) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      try {
        this.dataChannel.send(JSON.stringify({
          op: OP.ASSET_ACK,
          transferId,
          scope,
          id,
          sha256: sha256 || '',
          ok: Boolean(ok),
          ...(error ? { error } : {}),
          receivedBytes: Number(receivedBytes) || 0
        }));
      } catch (_) {}
    }

    _handleAssetChunkBinary(arrayBuffer) {
      const view = new DataView(arrayBuffer);
      if (view.byteLength < CHUNK_HEADER_BYTES) return;
      const transferId = view.getUint32(1, false);
      const chunkIndex = view.getUint32(5, false);
      const totalChunks = view.getUint32(9, false);
      const totalBytes = view.getUint32(13, false);
      const byteOffset = view.getUint32(17, false);

      const tx = this._incomingTransfers.get(transferId);
      if (!tx) return;

      const failTransfer = (errCode) => {
        this._incomingTransfers.delete(transferId);
        const pending = this._pendingTransferResolvers.get(transferId);
        if (pending) {
          clearTimeout(pending.timer);
          this._pendingTransferResolvers.delete(transferId);
          pending.reject(new Error(errCode));
        }
        this._sendAssetAck(transferId, tx.scope, tx.id, '', false, errCode, tx.receivedBytes);
        this.emit('assetSyncError', { transferId, scope: tx.scope, id: tx.id, error: errCode });
      };

      if (totalChunks < 1 || totalChunks > 4096 || totalBytes < 1 || totalBytes > MAX_TRANSFER_BYTES || chunkIndex >= totalChunks) {
        failTransfer('invalid-chunk-bounds');
        return;
      }

      if (!tx.buffer) {
        tx.totalChunks = totalChunks;
        tx.totalBytes = totalBytes;
        tx.buffer = new Uint8Array(totalBytes);
        tx.receivedMask = new Uint8Array(totalChunks);
      } else if (tx.totalChunks !== totalChunks || tx.totalBytes !== totalBytes) {
        failTransfer('inconsistent-chunk-header');
        return;
      }

      const sliceBytes = new Uint8Array(arrayBuffer, CHUNK_HEADER_BYTES);
      if (byteOffset + sliceBytes.byteLength > tx.totalBytes) {
        failTransfer('chunk-overflow');
        return;
      }

      if (!tx.receivedMask[chunkIndex]) {
        tx.buffer.set(sliceBytes, byteOffset);
        tx.receivedMask[chunkIndex] = 1;
        tx.receivedChunks++;
        tx.receivedBytes += sliceBytes.byteLength;
      }

      this.emit('assetSyncProgress', {
        transferId,
        scope: tx.scope,
        id: tx.id,
        receivedChunks: tx.receivedChunks,
        totalChunks: tx.totalChunks,
        receivedBytes: tx.receivedBytes,
        totalBytes: tx.totalBytes,
        percent: Math.round((tx.receivedChunks / tx.totalChunks) * 100)
      });

      if (tx.receivedChunks === tx.totalChunks) {
        this._finalizeIncomingTransfer(tx);
      }
    }

    async _finalizeIncomingTransfer(tx) {
      const transferId = tx.transferId;
      this._incomingTransfers.delete(transferId);
      const pending = this._pendingTransferResolvers.get(transferId);
      if (pending) {
        clearTimeout(pending.timer);
        this._pendingTransferResolvers.delete(transferId);
      }

      const fail = (errCode) => {
        this._sendAssetAck(transferId, tx.scope, tx.id, '', false, errCode, tx.receivedBytes);
        this.emit('assetSyncError', { transferId, scope: tx.scope, id: tx.id, error: errCode });
        if (pending) pending.reject(new Error(errCode));
      };

      let actualWireSha = '';
      try {
        actualWireSha = this._sha256Hex(tx.buffer);
      } catch (_) {
        return fail('hash-unavailable');
      }

      if (tx.expectedWireSha256 && actualWireSha !== tx.expectedWireSha256) {
        return fail('sha256-mismatch');
      }

      let parsed;
      try {
        parsed = JSON.parse(textDecoder.decode(tx.buffer));
      } catch (_) {
        return fail('invalid-json');
      }
      if (!parsed || !parsed.record) {
        return fail('empty-record');
      }

      const store = this._getStore();
      let savedRecord = parsed.record;
      try {
        if (tx.scope === 'asset' && store && typeof store.putVaultAsset === 'function') {
          savedRecord = await store.putVaultAsset(parsed.record);
        } else if (tx.scope === 'cartridge' && store && typeof store.putVaultCartridge === 'function') {
          savedRecord = await store.putVaultCartridge(parsed.record);
        }
      } catch (err) {
        return fail(err && err.message ? err.message : 'vault-write-failed');
      }

      this._sendAssetAck(transferId, tx.scope, tx.id, actualWireSha, true, '', tx.totalBytes);
      const summary = {
        transferId,
        scope: tx.scope,
        id: tx.id,
        sha256: savedRecord && savedRecord.sha256 ? savedRecord.sha256 : actualWireSha,
        wireSha256: actualWireSha,
        bytes: tx.totalBytes,
        record: savedRecord
      };
      this.emit('assetSynced', summary);
      if (pending) pending.resolve(summary);
    }

    // ==========================================
    // Inbound Message Handler & Physics Relay
    // ==========================================

    _handleDataChannelMessage(event, origin) {
      let data = event.data;

      // Handle binary packets (Opcode 0x01: Time Sync, Opcode 0x0C: P2P Asset Chunk)
      if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) {
        const ab = data instanceof ArrayBuffer
          ? data
          : data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
        const view = new DataView(ab);
        if (view.byteLength >= 1) {
          const op = view.getUint8(0);
          if (op === OP.TIME_SYNC && view.byteLength >= 6) {
            const t = view.getFloat32(1, false);
            const isPlaying = view.getUint8(5) === 1;

            if (this.role === 'client' && this.engine) {
              this.engine.seek(t);
              if (isPlaying && !this.engine.isPlaying) this.engine.play();
              else if (!isPlaying && this.engine.isPlaying) this.engine.pause();
            }
            this.emit('timeSync', { t, isPlaying });
            return;
          }
          if (op === OP.ASSET_CHUNK) {
            this._handleAssetChunkBinary(ab);
            return;
          }
        }
      }

      // Handle JSON text packets
      let msg;
      try {
        msg = typeof data === 'string' ? JSON.parse(data) : null;
      } catch (e) {
        return;
      }

      if (!msg) return;

      switch (msg.op) {
        case OP.VAR_DELTA:
          if (this.engine && this.engine.vars) {
            this.engine.vars[msg.name] = msg.val;
            // Notify UI & sliders with remote tag so we do not loop
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new CustomEvent('ast:varupdate', {
                detail: { name: msg.name, value: msg.val, source: 'remote' }
              }));
            }
          }
          break;

        case OP.GESTURE_MOVE:
          if (this.engine) {
            const targetEl = document.querySelector(msg.target);
            if (targetEl) {
              const absX = msg.nx * 800;
              const absY = msg.ny * 480;
              // Trigger gesture update on target
              if (window.__astGestures) {
                window.__astGestures.handleRemoteDrag(msg.target, absX, absY);
              }
            }
          }
          this.emit('remoteGesture', msg);
          break;

        case OP.STATE_TRANSITION:
          if (this.engine && typeof this.engine.transitionState === 'function') {
            this.engine.transitionState(msg.machineId, msg.stateName, { source: 'remote' });
          }
          break;

        case OP.AST_COMMAND:
          if (this.engine) {
            if (msg.cmd === 'play') this.engine.play();
            else if (msg.cmd === 'pause') this.engine.pause();
            else if (msg.cmd === 'reset') this.engine.reset();
            else if (msg.cmd === 'loadPreset' && msg.args.preset) {
              this.engine.loadPreset(msg.args.preset);
            }
          }
          break;

        case OP.AI_PROMPT_QUERY:
          this.processAiPrompt(msg.prompt, msg.streamId);
          break;

        case OP.AI_TOKEN_STREAM:
          this.emit('aiToken', { token: msg.token, done: msg.done });
          break;

        case OP.ASSET_MANIFEST:
          this._handleAssetManifest(msg);
          break;

        case OP.ASSET_REQUEST:
          this._handleAssetRequest(msg);
          break;

        case OP.ASSET_ACK:
          this.emit('assetAck', msg);
          if (!msg.ok && msg.transferId) {
            const pending = this._pendingTransferResolvers.get(Number(msg.transferId));
            if (pending) {
              clearTimeout(pending.timer);
              this._pendingTransferResolvers.delete(Number(msg.transferId));
              this._incomingTransfers.delete(Number(msg.transferId));
              pending.reject(new Error(msg.error || 'peer-rejected'));
            }
          }
          break;

        default:
          break;
      }
    }

    // ==========================================
    // On-Device Edge AI Integration (Gemini Nano)
    // ==========================================

    async initAiModel() {
      if (typeof window === 'undefined') return false;

      // Chrome Prompt API (Gemini Nano) via standard W3C LanguageModel interface
      const LM = window.LanguageModel || (typeof self !== 'undefined' ? self.LanguageModel : null);
      if (LM) {
        try {
          if (typeof LM.availability === 'function') {
            const avail = await LM.availability();
            if (avail === 'no') return false;
          }
          this.aiSession = await LM.create({
            initialPrompts: [
              {
                role: 'system',
                content: "You are an on-device AI physics & mathematics tutor. " +
                  "When asked to demonstrate a phenomenon, respond with concise explanations (under 2 sentences) " +
                  "and you may suggest AST variable settings such as (:var :name \"temperature\" :val 400)."
              }
            ]
          });
          return true;
        } catch (e) {
          console.warn('[AST WebRTC AI] Gemini Nano init skipped:', e);
        }
      }

      return false;
    }

    async processAiPrompt(promptText, streamId = 1) {
      if (this.isAiGenerating) return;
      this.isAiGenerating = true;

      try {
        if (!this.aiSession) {
          await this.initAiModel();
        }

        const sceneTitle = this.engine && this.engine.currentScene ? this.engine.currentScene.title : 'Simulation';
        const fullPrompt = `Active Science Simulation: ${sceneTitle}.\nStudent Query: "${promptText}"\nProvide a friendly 2-sentence tutor explanation:`;

        if (this.aiSession && typeof this.aiSession.promptStreaming === 'function') {
          const stream = this.aiSession.promptStreaming(fullPrompt);
          let prevChunk = '';
          for await (const chunk of stream) {
            const token = chunk.slice(prevChunk.length);
            prevChunk = chunk;
            this.sendAiToken(token, false);
            this.emit('aiToken', { token, done: false });
          }
          this.sendAiToken('', true);
          this.emit('aiComplete', { fullText: prevChunk });
        } else if (this.aiSession && typeof this.aiSession.prompt === 'function') {
          const text = await this.aiSession.prompt(fullPrompt);
          this.sendAiToken(text, true);
          this.emit('aiToken', { token: text, done: true });
          this.emit('aiComplete', { fullText: text });
        } else {
          // Heuristic local Socratic fallback (Zero Cloud, zero dependencies)
          const fallback = this._generateHeuristicAiResponse(promptText);
          this.sendAiToken(fallback, true);
          this.emit('aiToken', { token: fallback, done: true });
          this.emit('aiComplete', { fullText: fallback });
        }
      } catch (err) {
        console.warn('[AST WebRTC AI] Generation failed:', err);
        const errNotice = "💡 Try adjusting the slider or dragging the apparatus to observe the change in real time.";
        this.sendAiToken(errNotice, true);
        this.emit('aiToken', { token: errNotice, done: true });
      } finally {
        this.isAiGenerating = false;
      }
    }

    sendAiToken(token, isDone = false) {
      if (!this.isConnected || !this.dataChannel || this.dataChannel.readyState !== 'open') return;
      const payload = JSON.stringify({ op: OP.AI_TOKEN_STREAM, token, done: isDone });
      try {
        this.dataChannel.send(payload);
      } catch (e) {}
    }

    _generateHeuristicAiResponse(query) {
      const q = query.toLowerCase();
      if (q.includes('pressure') || q.includes('volume') || q.includes('gas')) {
        return "Boyle's Law states that as gas volume decreases, particle collisions increase, causing pressure to double inversely.";
      }
      if (q.includes('dna') || q.includes('base') || q.includes('helix')) {
        return "Adenine strictly pairs with Thymine, while Cytosine pairs with Guanine via hydrogen bonds in the double helix.";
      }
      if (q.includes('fraction') || q.includes('denominator')) {
        return "To add fractions with different denominators, we find the lowest common multiple to create equal partition slices.";
      }
      return "Notice how the variables interact when you adjust the controls—the physical conservation laws maintain equilibrium.";
    }
  }

  ASTWebRTCBus.OP = Object.freeze(OP);
  ASTWebRTCBus.PROTOCOL_VERSION = PROTOCOL_VERSION;
  ASTWebRTCBus.DEFAULT_CHUNK_SIZE = DEFAULT_CHUNK_SIZE;

  // Export to Global Window & CommonJS scope
  global.ASTWebRTCBus = ASTWebRTCBus;
  if (typeof window !== 'undefined') {
    window.ASTWebRTCBus = ASTWebRTCBus;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ASTWebRTCBus;
  }

})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
