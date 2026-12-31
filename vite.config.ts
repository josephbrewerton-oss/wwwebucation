import { defineConfig, minifySync } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import zlib from 'zlib';
import { serializeAstData } from './src/utils/astDataCodec';

function astSceneAutoFinder(): import('vite').Plugin {
  const getControlledInputDirs = () => {
    const envDirs = process.env.CARTRIDGE_DIRS || process.env.INPUT_DIRS;
    if (envDirs) {
      return envDirs
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => (path.isAbsolute(d) ? d : path.resolve(import.meta.dirname, d)));
    }
    return [
      path.resolve(import.meta.dirname, 'static/cartridges')
    ].filter((d) => fs.existsSync(d));
  };

  const inferType = (rawType: string | null, content: string) => {
    const stripped = content.replace(/;[^\n]*/g, '').trim();
    if (/^\(:cartridge\b/i.test(stripped) || /:type\s+:data\b/i.test(content)) return 'Data';
    if (rawType) {
      const clean = rawType.replace(/^"|"$/g, '').trim().toLowerCase();
      if (clean === 'sim' || clean === 'simulation' || clean === 'interactive') return 'Sim';
      if (clean === 'slide' || clean === 'slides' || clean === 'presentation') return 'Slide';
      if (clean === 'app' || clean === 'application' || clean === 'tool' || clean === 'lab') return 'App';
      if (clean === 'film' || clean === 'video' || clean === 'movie') return 'Film';
      if (clean === 'data' || clean === 'question' || clean === 'deck' || clean === 'quiz' || clean === 'dataset') return 'Data';
    }
    if (/:video\s+|:film\s+/i.test(content)) return 'Film';
    const hasSubtitles = /:subtitles\s*\(/i.test(content);
    const hasGestures = /:gestures\s*\(/i.test(content) || /:draggable\s+/i.test(content);
    const hasCheckpoints = /:interactive\s*\(/i.test(content) || /:checkpoint\s+/i.test(content);
    const hasPhysics = /:physics\s*\(/i.test(content) || /:emitter\s+/i.test(content);
    if (hasSubtitles && !hasGestures && !hasPhysics) return 'Slide';
    if (hasGestures || hasPhysics || hasCheckpoints) return 'Sim';
    return 'App';
  };

  const getScenes = () => {
    const inputDirs = getControlledInputDirs();
    const seen = new Set<string>();
    const scenes: any[] = [];

    for (const dir of inputDirs) {
      if (!fs.existsSync(dir)) continue;
      const files = fs.readdirSync(dir);
      const astFiles = files.filter(f => f.endsWith('.ast')).sort();

      for (const file of astFiles) {
        const base = file.replace(/\.ast$/, '');
        const svgPath = path.join(dir, `${base}.svg`);
        if (!fs.existsSync(svgPath)) continue;

        const fullPath = path.join(dir, file);
        const content = fs.readFileSync(fullPath, 'utf8');
        const idMatch = content.match(/:id\s+(?:"([^"]+)"|([^\s\)]+))/i);
        const id = (idMatch && (idMatch[1] || idMatch[2])) || base;
        if (seen.has(id)) continue;
        seen.add(id);

        const rawTypeMatch = content.match(/:type\s+("Sim"|"Slide"|"App"|"Film"|"Data"|"[^"]+"|[^\s\)]+)/i);
        const rawType = rawTypeMatch ? rawTypeMatch[1] : null;
        const type = inferType(rawType, content);
        const isDataPack = type === 'Data';
        const titleMatch = content.match(/:title\s+"([^"]+)"/i);
        const stageMatch = content.match(/:stage\s+"([^"]+)"/i);
        const durationMatch = content.match(/:duration\s+([\d\.]+)/i);
        const oakIdMatch = content.match(/:oak-?id\s+"([^"]+)"/i) || content.match(/:oak\s+"([^"]+)"/i);
        const oakUnitMatch = content.match(/:oak-?unit\s+"([^"]+)"/i) || content.match(/:unit\s+"([^"]+)"/i);
        const videoMatch = content.match(/:video\s+"([^"]+)"/i) || content.match(/:film\s+"([^"]+)"/i);
        const videoFitMatch = content.match(/:video-?fit\s+"([^"]+)"/i) || content.match(/:videoFit\s+"([^"]+)"/i);
        const stage = stageMatch ? stageMatch[1] : 'CURRICULUM';
        const keyframeCount = (content.match(/\(:t\s+[\d\.]+/gi) || []).length;
        const subtitleCount = (content.match(/\(:start\s+[\d\.]+/gi) || []).length;
        const bindingsCount = (content.match(/\(:target\s+/gi) || []).length;
        const has3D = content.includes(':3d-') || content.includes(':camera');
        const kind = isDataPack
          ? 'data'
          : (/BENCHMARK|STRESS/i.test(stage) ? 'benchmark' : (/ARCHITECTURE|SYSTEM DOC/i.test(stage) ? 'doc' : 'lab'));

        scenes.push({
          id,
          base,
          type,
          kind,
          isPlayableScene: !isDataPack,
          title: titleMatch ? titleMatch[1] : id,
          stage,
          duration: durationMatch ? parseFloat(durationMatch[1]) : 14.0,
          oakId: oakIdMatch ? oakIdMatch[1] : null,
          oakUnit: oakUnitMatch ? oakUnitMatch[1] : null,
          has3D,
          nodes3DCount: has3D ? 1 : 0,
          svgFile: `cartridges/${base}.svg`,
          astFile: `cartridges/${base}.ast`,
          astbFile: `bytecode/${base}.astb`,
          video: videoMatch ? videoMatch[1] : null,
          videoFit: videoFitMatch ? videoFitMatch[1] : 'contain',
          keyframeCount,
          subtitleCount,
          bindingsCount
        });
      }
    }
    return scenes;
  };

  const toPlayerRelativePayload = (scenes: any[]) => ({
    version: '2.6.0',
    generatedAt: new Date().toISOString(),
    totalScenes: scenes.length,
    scenes: scenes.map((s) => ({
      ...s,
      svgFile: `../${s.svgFile}`,
      astFile: `../${s.astFile}`,
      astbFile: `../${s.astbFile}`,
      video: s.video && s.video.startsWith('/') ? `..${s.video}` : s.video
    }))
  });

  let isBuildCommand = false;

  return {
    name: 'ast-scene-auto-finder',
    configResolved(config) {
      isBuildCommand = config.command === 'build';
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url ? req.url.split('?')[0] : '';
        if (
          url === '/scenes.manifest.ast' ||
          url === '/player/scenes.manifest.ast'
        ) {
          const scenes = getScenes();
          const isPlayerSub = url.startsWith('/player/');
          const payload = isPlayerSub
            ? toPlayerRelativePayload(scenes)
            : {
                version: '2.6.0',
                generatedAt: new Date().toISOString(),
                totalScenes: scenes.length,
                scenes
              };
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(serializeAstData(payload));
          return;
        }
        if (
          url === '/api/scenes' ||
          url === '/player/api/scenes'
        ) {
          const scenes = getScenes();
          const isPlayerSub = url.startsWith('/player/');
          const payload = isPlayerSub
            ? toPlayerRelativePayload(scenes)
            : {
                version: '2.6.0',
                generatedAt: new Date().toISOString(),
                totalScenes: scenes.length,
                scenes
              };
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-cache');
          res.end(JSON.stringify(payload));
          return;
        }
        next();
      });
    },
    buildStart() {
      // Canonical static/player/scenes.manifest.ast & manifest.oak.ast are emitted by scripts/generate-scenes-manifest.js
      if (!isBuildCommand) return;
    }
  };
}

function compactSexpSafe(src: string): string {
  let out = '';
  let inQuote = false;
  let escape = false;
  let prevSpace = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuote) {
      out += ch;
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inQuote = false;
      prevSpace = false;
      continue;
    }
    if (ch === '"') {
      inQuote = true;
      out += ch;
      prevSpace = false;
      continue;
    }
    if (ch === ';') {
      while (i < src.length && src[i] !== '\n') i++;
      if (!prevSpace && out.length > 0 && !out.endsWith('(') && !out.endsWith('[')) {
        out += ' ';
        prevSpace = true;
      }
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') {
      if (!prevSpace && out.length > 0 && !out.endsWith('(') && !out.endsWith('[')) {
        out += ' ';
        prevSpace = true;
      }
      continue;
    }
    if ((ch === ')' || ch === ']') && out.endsWith(' ')) {
      out = out.slice(0, -1);
    }
    out += ch;
    prevSpace = false;
  }
  return out.trim();
}

function rawAstPlugin(): import('vite').Plugin {
  const bslSignsAstPath = path.resolve(import.meta.dirname, 'static/lexicons/bsl-signs.ast');
  const astParserGesturesPath = path.resolve(import.meta.dirname, 'static/player/ast-parser-gestures.js');
  const astParserExtPath = path.resolve(import.meta.dirname, 'static/player/ast-parser-ext.js');
  const astParserPath = path.resolve(import.meta.dirname, 'static/player/ast-parser.js');
  return {
    name: 'vite-raw-ast',
    load(id) {
      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (cleanId.endsWith('/src/surfaces/bsl/engine/bslSignsSource.ts')) {
        this.addWatchFile(bslSignsAstPath);
        const content = fs.existsSync(bslSignsAstPath)
          ? compactSexpSafe(fs.readFileSync(bslSignsAstPath, 'utf8'))
          : '';
        return `export const BSL_SIGNS_AST_SOURCE = ${JSON.stringify(content)};`;
      }
      if (cleanId.endsWith('/src/utils/bytecode/astParserBridge.ts')) {
        this.addWatchFile(astParserGesturesPath);
        this.addWatchFile(astParserExtPath);
        this.addWatchFile(astParserPath);
        const gesturesCode = fs.existsSync(astParserGesturesPath)
          ? fs.readFileSync(astParserGesturesPath, 'utf8')
          : '';
        const extCode = fs.existsSync(astParserExtPath)
          ? fs.readFileSync(astParserExtPath, 'utf8')
          : '';
        const parserCode = fs.existsSync(astParserPath)
          ? fs.readFileSync(astParserPath, 'utf8')
          : '';
        return [
          'const __astParserHost = {};',
          'const module = { exports: {} };',
          'const exports = module.exports;',
          '(function (globalThis, window, self) {',
          gesturesCode,
          extCode,
          parserCode,
          '})(__astParserHost, __astParserHost, __astParserHost);',
          'export const parseAstSource = module.exports.parseAst || __astParserHost.parseAst;',
        ].join('\n');
      }
    },
    transform(code, id) {
      const [cleanId, query = ''] = id.split('?');
      if (/(?:^|&)(?:raw|url|inline)(?:=|&|$)/.test(query)) return;
      if (cleanId.endsWith('.ast') || cleanId.endsWith('.lisp')) {
        return {
          code: `export default ${JSON.stringify(code)};`,
          map: { mappings: '' }
        };
      }
    }
  };
}

function nonBlockingCssPlugin(): import('vite').Plugin {
  return {
    name: 'non-blocking-css',
    transformIndexHtml(html) {
      return html.replace(
        /<link rel="stylesheet" crossorigin href="([^"]+)">/g,
        '<link rel="preload" as="style" href="$1" crossorigin onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link rel="stylesheet" href="$1" crossorigin></noscript>'
      );
    }
  };
}

function swBuildDigestPlugin(): import('vite').Plugin {
  return {
    name: 'sw-build-digest',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const swDistPath = path.join(distDir, 'sw.js');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(swDistPath) || !fs.existsSync(assetsDir)) return;

      const swContent = fs.readFileSync(swDistPath, 'utf8');
      const baseHashMatch = swContent.match(/const MANIFEST_HASH = '([^']+)';/);
      const baseHash = baseHashMatch ? baseHashMatch[1] : '000000000000';

      const assetFiles = fs
        .readdirSync(assetsDir)
        .filter((f) => f.endsWith('.js') || f.endsWith('.css'))
        .sort();
      const buildDigest = crypto
        .createHash('sha256')
        .update(baseHash)
        .update('|')
        .update(assetFiles.join(','))
        .digest('hex')
        .substring(0, 12);

      const knowledgeChunks = assetFiles
        .filter((f) => /^curriculum-ks[1-4]-[^.]+\.js$/.test(f))
        .map((f) => `./assets/${f}`);

      let updated = swContent.replace(
        /const MANIFEST_HASH = '[^']+';/,
        `const MANIFEST_HASH = '${buildDigest}';`
      );
      updated = updated.replace(
        /const LAZY_KNOWLEDGE_CHUNKS = \[[^\]]*\];/,
        `const LAZY_KNOWLEDGE_CHUNKS = ${JSON.stringify(knowledgeChunks)};`
      );
      if (updated !== swContent) {
        fs.writeFileSync(swDistPath, updated, 'utf8');
      }
    }
  };
}

function minifyCssSafe(css: string): string {
  // Preserve quoted strings & data URLs while stripping comments and redundant whitespace
  const tokens: string[] = [];
  const placeholder = (s: string) => {
    const idx = tokens.push(s) - 1;
    return `__CSS_TOK_${idx}__`;
  };
  let out = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/url\(\s*(['"]?data:[^)]+)\)/gi, (m) => placeholder(m))
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, (m) => placeholder(m))
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
  if (tokens.length > 0) {
    out = out.replace(/__CSS_TOK_(\d+)__/g, (_m, i) => tokens[Number(i)]);
  }
  return out;
}

function minifyDistPlayerPlugin(): import('vite').Plugin {
  return {
    name: 'minify-dist-player',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const playerDir = path.join(distDir, 'player');
      if (!fs.existsSync(playerDir)) return;

      for (const file of fs.readdirSync(playerDir)) {
        const fullPath = path.join(playerDir, file);
        try {
          if (!fs.statSync(fullPath).isFile()) continue;
          if (file.endsWith('.js') && !file.endsWith('.min.js')) {
            const src = fs.readFileSync(fullPath, 'utf8');
            const res = minifySync(file, src, { compress: true, mangle: true });
            if (res.code && (!res.errors || res.errors.length === 0) && res.code.length < src.length) {
              fs.writeFileSync(fullPath, res.code, 'utf8');
            }
          } else if (file.endsWith('.css') && !file.endsWith('.min.css')) {
            const src = fs.readFileSync(fullPath, 'utf8');
            const minCss = minifyCssSafe(src);
            if (minCss.length > 0 && minCss.length < src.length) {
              fs.writeFileSync(fullPath, minCss, 'utf8');
            }
          } else if (file.endsWith('.ast')) {
            const src = fs.readFileSync(fullPath, 'utf8');
            const compacted = compactSexpSafe(src);
            if (compacted.length > 0 && compacted.length < src.length) {
              fs.writeFileSync(fullPath, compacted, 'utf8');
            }
          }
        } catch (err) {
          console.warn(`[minify-dist-player] Skipped ${file}:`, err);
        }
      }

      // Compact shipped lexicon ASTs (bsl-signs.ast, asl-signs.ast) and minify dist/js/*.js
      const lexDir = path.join(distDir, 'lexicons');
      if (fs.existsSync(lexDir)) {
        for (const file of fs.readdirSync(lexDir)) {
          if (!file.endsWith('.ast')) continue;
          const fullPath = path.join(lexDir, file);
          try {
            if (!fs.statSync(fullPath).isFile()) continue;
            const src = fs.readFileSync(fullPath, 'utf8');
            const compacted = compactSexpSafe(src);
            if (compacted.length > 0 && compacted.length < src.length) {
              fs.writeFileSync(fullPath, compacted, 'utf8');
            }
          } catch (err) {
            console.warn(`[minify-dist-player] Skipped lexicons/${file}:`, err);
          }
        }
      }

      const jsDir = path.join(distDir, 'js');
      if (fs.existsSync(jsDir)) {
        for (const file of fs.readdirSync(jsDir)) {
          if (!file.endsWith('.js') || file.endsWith('.min.js')) continue;
          const fullPath = path.join(jsDir, file);
          try {
            if (!fs.statSync(fullPath).isFile()) continue;
            const src = fs.readFileSync(fullPath, 'utf8');
            const res = minifySync(file, src, { compress: true, mangle: true });
            if (res.code && (!res.errors || res.errors.length === 0) && res.code.length < src.length) {
              fs.writeFileSync(fullPath, res.code, 'utf8');
            }
          } catch (err) {
            console.warn(`[minify-dist-player] Skipped js/${file}:`, err);
          }
        }
      }

      for (const htmlRel of ['player/index.html', 'player.html']) {
        const htmlPath = path.join(distDir, htmlRel);
        if (!fs.existsSync(htmlPath)) continue;
        try {
          const html = fs.readFileSync(htmlPath, 'utf8');
          const minified = html
            .replace(/<style([^>]*)>([\s\S]*?)<\/style>/gi, (_m, attrs, css) => {
              return `<style${attrs}>${minifyCssSafe(css)}</style>`;
            })
            .replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, js) => {
              if (/type\s*=\s*["']application\/(ld\+json|json)["']/i.test(attrs)) return full;
              try {
                const res = minifySync(`${htmlRel}.inline.js`, js, { compress: true, mangle: true });
                if (res.code && (!res.errors || res.errors.length === 0) && res.code.length < js.length) {
                  return `<script${attrs}>${res.code}</script>`;
                }
              } catch {}
              return full;
            });
          if (minified !== html) {
            fs.writeFileSync(htmlPath, minified, 'utf8');
          }
        } catch (err) {
          console.warn(`[minify-dist-player] Skipped inline assets in ${htmlRel}:`, err);
        }
      }
    }
  };
}

function budgetGuardPlugin(): import('vite').Plugin {
  const MAX_SPA_ENTRY_JS_GZ = 20 * 1024; // 20.0 KiB strict initial SPA JS budget
  const MAX_SPA_ENTRY_CSS_GZ = 12 * 1024; // 12.0 KiB strict initial SPA CSS budget
  const MAX_EMBED_SDK_GZ = 5 * 1024; // 5.0 KiB strict commercial embed SDK budget
  const MAX_AVG_PROMPT_SPEC_TOKENS = 160; // Compact LLM prompt spec ceiling

  return {
    name: 'lumina-budget-guard',
    closeBundle() {
      const distDir = path.resolve(import.meta.dirname, 'dist');
      const staticDir = path.resolve(import.meta.dirname, 'static');
      const assetsDir = path.join(distDir, 'assets');
      if (!fs.existsSync(assetsDir)) return;

      const gzipSize = (filePath: string) => zlib.gzipSync(fs.readFileSync(filePath), { level: 9 }).length;
      const assetFiles = fs.readdirSync(assetsDir);
      const violations: string[] = [];

      const entryJs = assetFiles.find((f) => /^index-[^.]+\.js$/.test(f));
      const entryCss = assetFiles.find((f) => /^index-[^.]+\.css$/.test(f));

      let entryJsGz = 0;
      let entryCssGz = 0;
      if (entryJs) {
        entryJsGz = gzipSize(path.join(assetsDir, entryJs));
        if (entryJsGz > MAX_SPA_ENTRY_JS_GZ) {
          violations.push(`Initial SPA JS ${entryJs} is ${(entryJsGz / 1024).toFixed(2)} KiB gzipped (limit 20.00 KiB)`);
        }
      }
      if (entryCss) {
        entryCssGz = gzipSize(path.join(assetsDir, entryCss));
        if (entryCssGz > MAX_SPA_ENTRY_CSS_GZ) {
          violations.push(`Initial SPA CSS ${entryCss} is ${(entryCssGz / 1024).toFixed(2)} KiB gzipped (limit 12.00 KiB)`);
        }
      }

      const embedDist = path.join(distDir, 'player', 'ast-embed.js');
      let embedGz = 0;
      if (fs.existsSync(embedDist)) {
        embedGz = gzipSize(embedDist);
        if (embedGz > MAX_EMBED_SDK_GZ) {
          violations.push(`Embed SDK dist/player/ast-embed.js is ${(embedGz / 1024).toFixed(2)} KiB gzipped (limit 5.00 KiB)`);
        }
      }

      for (const rel of ['player/ast-engine.js', 'player/ast-maths-engine.js', 'player/player.css']) {
        const dPath = path.join(distDir, rel);
        const sPath = path.join(staticDir, rel);
        if (fs.existsSync(dPath) && fs.existsSync(sPath)) {
          const dLen = fs.statSync(dPath).size;
          const sLen = fs.statSync(sPath).size;
          if (dLen >= sLen) {
            violations.push(`dist/${rel} was not minified (${dLen} B >= source ${sLen} B)`);
          }
        }
      }

      const promptSpecsDist = path.join(distDir, 'player', 'prompt-specs.json');
      let avgTokens = 0;
      let specCount = 0;
      if (fs.existsSync(promptSpecsDist)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(promptSpecsDist, 'utf8'));
          avgTokens = Number(parsed.avgTokens) || 0;
          specCount = Number(parsed.count) || 0;
          if (avgTokens > MAX_AVG_PROMPT_SPEC_TOKENS) {
            violations.push(`Compact prompt specs avg ${avgTokens} tokens exceeds limit (${MAX_AVG_PROMPT_SPEC_TOKENS})`);
          }
        } catch (err) {
          violations.push(`dist/player/prompt-specs.json is invalid JSON: ${String(err)}`);
        }
      }

      console.log(
        `[Lumina Budget Guard] SPA JS: ${(entryJsGz / 1024).toFixed(2)} KiB gz | SPA CSS: ${(entryCssGz / 1024).toFixed(2)} KiB gz | Embed SDK: ${(embedGz / 1024).toFixed(2)} KiB gz | Prompt Specs: ${specCount} (~${avgTokens} tok avg)`
      );

      if (violations.length > 0) {
        throw new Error(`[Lumina Budget Guard] Build budget regression:\n - ${violations.join('\n - ')}`);
      }
    }
  };
}

export default defineConfig(({ mode }) => ({
  base: process.env.BASE_URL || (mode === 'production' ? './' : '/'),
  plugins: [astSceneAutoFinder(), rawAstPlugin(), nonBlockingCssPlugin(), minifyDistPlayerPlugin(), budgetGuardPlugin(), swBuildDigestPlugin()],
  publicDir: 'static',
  define: {
    'process.env': {},
    'process.browser': true,
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    modulePreload: {
      resolveDependencies(_filename, deps) {
        // Exclude heavy lazy chunks from initial HTML head modulepreload to prevent critical chain bloat
        return deps.filter((dep) => {
          return !dep.includes('bsl-engine') &&
                 !dep.includes('cartridge-vault') &&
                 !dep.includes('embeddedCoreCartridges') &&
                 !dep.includes('cartridgeImporter') &&
                 !dep.includes('hypervisor') &&
                 !dep.includes('ai-core') &&
                 !dep.includes('curriculum-ks');
        });
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('vite/preload-helper') ||
            id.includes('/src/packs/') ||
            id.includes('/src/surfaces/player/pack') ||
            id.includes('/src/surfaces/site/pack') ||
            id.includes('/src/services/dbStore') ||
            id.includes('/src/services/localStateStore') ||
            id.includes('/src/services/siteConfigStore') ||
            id.includes('/src/surfaces/bsl/store/bslGlobalStore') ||
            id.includes('/src/surfaces/bsl/contract') ||
            id.includes('/src/services/soundHaptics') ||
            id.includes('/src/utils/astDataCodec') ||
            id.includes('/src/utils/url')
          ) {
            return 'boot-core';
          }
          if (
            id.includes('/src/utils/sexprParser') ||
            id.includes('/src/engine/aicaller') ||
            id.includes('/src/engine/EdgeCognitiveEngine') ||
            id.includes('/src/engine/nanoAvailability') ||
            id.includes('/src/engine/actionTupleCodec') ||
            id.includes('/src/services/childSafetyFilter')
          ) {
            return 'ai-core';
          }
          if (
            id.includes('bslLexicon') ||
            id.includes('bslSignsSource') ||
            id.includes('bslAstCodec') ||
            id.includes('NativeBslInterpreter')
          ) {
            return 'bsl-engine';
          }
          if (id.includes('cartridgeStore')) {
            return 'cartridge-vault';
          }
          if (id.includes('/src/surfaces/site/data/knowledge/ks1')) {
            return 'curriculum-ks1';
          }
          if (id.includes('/src/surfaces/site/data/knowledge/ks2')) {
            return 'curriculum-ks2';
          }
          if (
            id.includes('/src/surfaces/site/data/knowledge/ks3') ||
            id.includes('/src/surfaces/site/data/catholic/reKs3CurriculumKnowledge')
          ) {
            return 'curriculum-ks3';
          }
          if (id.includes('/src/surfaces/site/data/knowledge/ks4')) {
            return 'curriculum-ks4';
          }
        },
      },
    },
  },
}));
