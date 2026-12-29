// scripts/generate-manifest-digests.ts
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const STATIC_DIR = path.resolve(process.cwd(), 'static');
const MANIFESTS_DIR = path.join(STATIC_DIR, 'manifests');
const PATTERNS_DIR = path.join(STATIC_DIR, 'patterns');
const OUT_FILE = path.join(STATIC_DIR, 'manifest-digests.json');

function computeFileHash(filePath: string): string {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(content).digest('hex').substring(0, 16);
}

function scanAndDigest() {
  const fileDigests: Record<string, string> = {};
  const hashCollector = crypto.createHash('sha256');

  // Root substrates & core + lazy player runtime peers
  const rootSubstrates = [
    'nano-map.ast',
    'manifest.json',
    'cartridge-checksums.json',
    'player.html',
    'player/manifest.ast',
    'player/manifest.oak.ast',
    'player/scenes.manifest.ast',
    'player/prompt-specs.json',
    'player/ast-lazy-loader.js',
    'player/ast-embed.js',
    'player/ast-render-boundary.js',
    'player/ast-local-store.js',
    'player/ast-lab-telemetry.js',
    'player/ast-scene-mount.js',
    'player/ast-binding-runtime.js',
    'player/player-ui-studio-matcher.js',
    'player/player-ui-studio-remix.js',
    'player/player-ui-studio-stage.js',
    'player/player-ui-studio.js',
    'player/player-ui-checkpoints.js',
    'player/player-ui-voice.js',
    'player/player-ui-broadcast.js',
    'player/player-ui-display.js',
    'player/player-ui-controls.js',
    'player/player-ui-events.js',
    'player/player-ui.js',
    'player/ast-registry.js',
    'player/ast-registry-fallbacks.js',
    'player/ast-profiler.js',
    'player/ast-audio-speech.js',
    'player/ast-audio-synth.js',
    'player/ast-audio-tracker.js',
    'player/ast-raster-layer.js',
    'player/ast-physics.js',
    'player/ast-chips.js',
    'player/ast-primitives.js',
    'player/ast-math-primitives.js',
    'player/ast-maths-batch.js',
    'player/ast-maths-grid.js',
    'player/ast-maths-engine.js',
    'player/ast-expr.js',
    'player/ast-bytecode-decoder.js',
    'player/ast-parser-gestures.js',
    'player/ast-parser-ext.js',
    'player/ast-parser.js',
    'player/ast-3d.js',
    'player/ast-bridge-playback.js',
    'player/ast-bridge-cartridge.js',
    'player/ast-bridge-telemetry.js',
    'player/ast-bridge.js',
    'player/ast-exporter.js',
    'player/ast-hud-controls.js',
    'player/ast-ai-director.js',
    'player/ast-file-ingest.js',
    'player/ast-svg-integrity.js',
    'player/ast-loader.js',
    'player/ast-state-scorm.js',
    'player/ast-state-hex.js',
    'player/ast-event-bus.js',
    'player/ast-arcade-runtime.js',
    'player/ast-arcade-crossword.js',
    'player/ast-arcade-match.js',
    'player/ast-arcade-circuit-topology.js',
    'player/ast-arcade-circuit-solver.js',
    'player/ast-arcade-circuit.js',
    'player/ast-arcade-brick.js',
    'player/ast-script-vm.js',
    'player/ast-swf-shared.js',
    'player/ast-swf-shape-decoder.js',
    'player/ast-avm1-core.js',
    'player/ast-avm1-widgets.js',
    'player/ast-avm1-movieclip.js',
    'player/ast-avm1-globals.js',
    'player/ast-avm1-stage.js',
    'player/ast-avm1-exec.js',
    'player/ast-avm1-vm.js',
    'player/ast-avm2-core.js',
    'player/ast-avm2-types.js',
    'player/ast-avm2-data.js',
    'player/ast-avm2-display.js',
    'player/ast-avm2-bitmapdata.js',
    'player/ast-avm2-builtins.js',
    'player/ast-avm2-exec.js',
    'player/ast-avm2-vm.js',
    'player/ast-pico8-lua.js',
    'player/ast-pico8-vm.js',
    'player/ast-engine.js',
    'player/ast-compiler.js',
    'player/ast-webrtc-bus.js',
    'player/obs-controller.js',
    'player/site-gestures-profile.js',
    'player/site-gestures-whiteboard.js',
    'player/site-gestures-hud.js',
    'player/site-gestures-actions.js',
    'player/site-gestures-map.js',
    'player/site-gestures-compound.js',
    'player/site-gestures-drag.js',
    'player/site-gestures-keyboard.js',
    'player/site-gestures-input.js',
    'player/site-gestures.js',
    'player/player-gestures.ast',
    'player/player.css',
    'player/player-studio-drawers.css'
  ];
  for (const f of rootSubstrates) {
    const fullPath = path.join(STATIC_DIR, f);
    if (fs.existsSync(fullPath)) {
      const h = computeFileHash(fullPath);
      fileDigests[f] = h;
      hashCollector.update(`${f}:${h}`);
    }
  }

  // Patterns directory
  if (fs.existsSync(PATTERNS_DIR)) {
    const patternFiles = fs.readdirSync(PATTERNS_DIR).filter(f => f.endsWith('.ast') || f.endsWith('.json'));
    for (const f of patternFiles) {
      const fullPath = path.join(PATTERNS_DIR, f);
      const h = computeFileHash(fullPath);
      fileDigests[`patterns/${f}`] = h;
      hashCollector.update(`patterns/${f}:${h}`);
    }
  }

  // Manifests directory
  if (fs.existsSync(MANIFESTS_DIR)) {
    const manifestFiles = fs.readdirSync(MANIFESTS_DIR).filter(f => f.endsWith('.json') || f.endsWith('.ast'));
    for (const f of manifestFiles) {
      const fullPath = path.join(MANIFESTS_DIR, f);
      const h = computeFileHash(fullPath);
      fileDigests[`manifests/${f}`] = h;
      hashCollector.update(`manifests/${f}:${h}`);
    }
  }

  const compositeHash = hashCollector.digest('hex').substring(0, 12);
  const result = {
    version: '1.0.0',
    compositeHash,
    generatedAt: new Date().toISOString(),
    files: fileDigests
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(result, null, 2), 'utf-8');
  console.log(`[Manifest Digest] Generated compositeHash: ${compositeHash} across ${Object.keys(fileDigests).length} substrates.`);

  // Synchronize compositeHash into static/sw.js so Service Worker recognizes changes on every build
  const swPath = path.join(STATIC_DIR, 'sw.js');
  if (fs.existsSync(swPath)) {
    let swContent = fs.readFileSync(swPath, 'utf-8');
    const updatedSw = swContent.replace(
      /const MANIFEST_HASH = '[^']+';/,
      `const MANIFEST_HASH = '${compositeHash}';`
    );
    if (updatedSw !== swContent) {
      fs.writeFileSync(swPath, updatedSw, 'utf-8');
      console.log(`[Manifest Digest] Updated static/sw.js MANIFEST_HASH to: ${compositeHash}`);
    }
  }

  return compositeHash;
}

scanAndDigest();
