// scripts/generate-sitemap.mjs
/**
 * Google Search Console-Compatible Sitemap & Static Route Shell Generator
 *
 * 1. Emits strict Sitemap Protocol 0.90 XML to static/sitemap.xml (and dist/sitemap.xml when built)
 *    with absolute HTTPS URLs under https://josephbrewerton-oss.github.io/wwwebucation/
 *    (overrideable via SITE_URL env var).
 * 2. Auto-discovers all canonical curriculum cartridges from static/cartridges/*.ast
 *    and emits clean /c/<id>/ URLs backed by HTTP-200 static route shells at dist/c/<id>/index.html
 *    with self-referencing <link rel="canonical"> (preventing GSC "Alternate page with proper
 *    canonical tag" rejections on GitHub Pages).
 * 3. Only emits <lastmod> when verified via git commit history (omits <lastmod> if git is
 *    unavailable so container/build clocks never stamp invalid future dates).
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseAstOrJson } from './lib/ast-data-codec.mjs';

const ROOT_DIR = process.cwd();
const CARTRIDGES_DIR = path.join(ROOT_DIR, 'static', 'cartridges');
const SCENES_MANIFEST_PATH = path.join(ROOT_DIR, 'static', 'player', 'scenes.manifest.ast');
const STATIC_DIR = path.join(ROOT_DIR, 'static');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const DEFAULT_SITE_URL = 'https://josephbrewerton-oss.github.io/wwwebucation';
const SITE_URL = (process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');

// Canonical indexable portal pages (excludes aliases, /404, /settings, /profile, /worker.html)
const PORTAL_PAGES = [
  {
    slug: '',
    source: 'src/shared/pages/index.ts',
    title: "St Joseph's Curriculum Portal — Education Should Be Free",
    description:
      "Interactive UK National Curriculum portal and offline-first edge AI engine, perpetually free for schools, Catholic organisations, and emerging nations.",
  },
  {
    slug: 'media-player',
    source: 'src/surfaces/player/pages/media-player.ts',
    title: "Interactive Vector Lab & AST Player — St Joseph's Portal",
    description:
      'Run {CARTRIDGE_COUNT} zero-bloat interactive STEM, phonics, strategy, humanities, and Catholic Life vector simulations with BSL signing and offline support.',
  },
  {
    slug: 'learning-zone',
    source: 'src/surfaces/site/pages/learning-zone.ts',
    title: "Learning Zone & National Curriculum Library — St Joseph's Portal",
    description:
      'Browse EYFS, KS1, KS2, KS3, KS4, and GCSE interactive lessons, decodable readers, and science simulations aligned to the UK curriculum.',
  },
  {
    slug: 'practice-lab',
    source: 'src/surfaces/site/pages/practice-lab.ts',
    title: "Practice Lab & Diagnostic Quizzes — St Joseph's Portal",
    description:
      'Adaptive offline practice across Maths, English, Science, and RE with step-by-step hints, mistake checks, and Arbor-ready CSV export.',
  },
  {
    slug: 'phonics',
    source: 'src/surfaces/site/pages/phonics-suite.ts',
    title: "UK DfE Phonics Suite & Decodable Storybooks — St Joseph's Portal",
    description:
      'Interactive Phase 2–5 grapheme blending, sound buttons, phonics screening practice, and illustrated offline decodable storybooks.',
  },
  {
    slug: 'revision',
    source: 'src/surfaces/site/pages/revision-suite.ts',
    title: "GCSE & KS3 Revision Suite — St Joseph's Portal",
    description:
      'Structured spaced-repetition flashcards, topic drills, and exam preparation tools running 100% offline with zero accounts.',
  },
  {
    slug: 'languages',
    source: 'src/surfaces/site/pages/languages-suite.ts',
    title: "Modern Foreign Languages & BSL Suite — St Joseph's Portal",
    description:
      'Interactive British Sign Language (BSL) vector interpreter, Latin prayers, French, Spanish, and multilingual pronunciation practice.',
  },
  {
    slug: 'shakespeare',
    source: 'src/surfaces/site/pages/shakespeare-theatre.ts',
    title: "Shakespeare Globe Theatre Studio — St Joseph's Portal",
    description:
      'Explore Macbeth and Shakespearean stagecraft in an interactive 3D Globe Theatre simulation with scene annotations and checkpoints.',
  },
  {
    slug: 'catholic-life',
    source: 'src/surfaces/site/pages/catholic-life.ts',
    title: "Catholic Sanctuary & RE Formation — St Joseph's Portal",
    description:
      'Interactive 3D church tour, Order of the Mass, Seven Sacraments, Rosary Mysteries, Stations of the Cross, and First Holy Communion lessons.',
  },
  {
    slug: 'curriculum-studio',
    source: 'src/surfaces/site/pages/curriculum-studio.ts',
    title: "Curriculum & Cartridge Studio — St Joseph's Portal",
    description:
      'Import international syllabi, transpile legacy SWF resources, and package offline .astb classroom cartridges with zero cloud uploads.',
  },
  {
    slug: 'teacher-beacon',
    source: 'src/shared/pages/teacher-beacon.ts',
    title: "Teacher Beacon & Offline Classroom Sync — St Joseph's Portal",
    description:
      'Coordinate local classroom devices over WebRTC or QR sneakernet without internet access, and export class results to CSV or Arbor.',
  },
  {
    slug: 'news',
    source: 'src/surfaces/site/pages/blog.ts',
    title: "Portal Updates & Engineering Notes — St Joseph's Portal",
    description:
      'Release notes, zero-bloat EdTech architecture updates, and curriculum additions from St Joseph’s Curriculum Portal.',
  },
  {
    slug: 'child-safety',
    source: 'src/shared/pages/child-safety.ts',
    title: "Child Safety & KCSIE Compliance — St Joseph's Portal",
    description:
      'Zero-cloud safeguarding architecture compliant with UK GDPR Article 25, KCSIE, and on-device privacy for schools and pupils.',
  },
  {
    slug: 'privacy',
    source: 'src/shared/pages/privacy.ts',
    title: "Privacy Notice — St Joseph's Portal",
    description:
      'Zero-tracking, zero-cookie, 100% on-device privacy policy for students, teachers, and families.',
  },
  {
    slug: 'licensing',
    source: 'src/shared/pages/licensing.ts',
    title: "Open Education Licensing — St Joseph's Portal",
    description:
      'Perpetually free open humanitarian education license for schools, Catholic institutions, charities, and developing regions.',
  },
];

function xmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function htmlEscape(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function humanizeSlug(id) {
  return String(id)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function loadSceneMetadataMap() {
  const map = new Map();
  try {
    if (!fs.existsSync(SCENES_MANIFEST_PATH)) return map;
    const raw = parseAstOrJson(fs.readFileSync(SCENES_MANIFEST_PATH, 'utf8'));
    const scenes = Array.isArray(raw?.scenes) ? raw.scenes : [];
    for (const scene of scenes) {
      if (scene && typeof scene.id === 'string') {
        map.set(scene.id, {
          title: typeof scene.title === 'string' && scene.title.trim() ? scene.title.trim() : humanizeSlug(scene.id),
          stage: typeof scene.stage === 'string' && scene.stage.trim() ? scene.stage.trim() : 'UK National Curriculum',
          type: typeof scene.type === 'string' && scene.type.trim() ? scene.type.trim() : 'Sim',
        });
      }
    }
  } catch {
    // Graceful fallback if manifest is not yet generated
  }
  return map;
}

const HAS_GIT = fs.existsSync(path.join(ROOT_DIR, '.git'));

function getLastModDate(relPath) {
  if (!HAS_GIT) return null;
  try {
    const gitDate = execFileSync('git', ['log', '-1', '--format=%cs', '--', relPath], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(gitDate)) {
      return gitDate;
    }
  } catch {
    // Omit <lastmod> cleanly when git history is unavailable
  }
  return null;
}

function discoverCartridgeIds() {
  if (!fs.existsSync(CARTRIDGES_DIR)) return [];
  return fs
    .readdirSync(CARTRIDGES_DIR)
    .filter((f) => f.endsWith('.ast'))
    .map((f) => f.replace(/\.ast$/, ''))
    .filter((id) => fs.existsSync(path.join(CARTRIDGES_DIR, `${id}.svg`)))
    .sort((a, b) => a.localeCompare(b));
}

function buildSitemapXml(cartridgeIds) {
  const entries = [];
  const seenLocs = new Set();

  const addUrl = (loc, lastmod) => {
    if (seenLocs.has(loc)) return;
    seenLocs.add(loc);
    const lastmodTag = lastmod ? `    <lastmod>${xmlEscape(lastmod)}</lastmod>\n` : '';
    entries.push(`  <url>\n    <loc>${xmlEscape(loc)}</loc>\n${lastmodTag}  </url>`);
  };

  for (const page of PORTAL_PAGES) {
    const loc = page.slug ? `${SITE_URL}/${page.slug}/` : `${SITE_URL}/`;
    const lastmod = getLastModDate(page.source);
    addUrl(loc, lastmod);
  }

  for (const id of cartridgeIds) {
    const loc = `${SITE_URL}/c/${encodeURIComponent(id)}/`;
    const lastmod = getLastModDate(path.join('static', 'cartridges', `${id}.ast`));
    addUrl(loc, lastmod);
  }

  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    `${entries.join('\n')}\n` +
    `</urlset>\n`;

  return { xml, totalUrls: entries.length };
}

function renderShellHtml(baseHtml, { title, description, canonicalUrl, depth }) {
  const safeTitle = htmlEscape(title);
  const safeDesc = htmlEscape(description);

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:description" content="${safeDesc}" />`
    )
    .replace(
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${canonicalUrl}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${safeTitle}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:description" content="${safeDesc}" />`
    );

  if (/<link\s+rel="canonical"/i.test(html)) {
    html = html.replace(
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${canonicalUrl}" />`
    );
  } else {
    html = html.replace('</head>', `    <link rel="canonical" href="${canonicalUrl}" />\n  </head>`);
  }

  // If built with relative base './' (local build without BASE_URL=/wwwebucation/), adjust relative asset paths
  const upPrefix = '../'.repeat(depth);
  if (upPrefix) {
    html = html.replace(/(href|src)="\.\/([^"]+)"/g, `$1="${upPrefix}$2"`);
  }

  return html;
}

function emitStaticRouteShells(cartridgeIds) {
  const distIndexPath = path.join(DIST_DIR, 'index.html');
  if (!fs.existsSync(distIndexPath)) return { pageShells: 0, cartridgeShells: 0 };

  const baseHtml = fs.readFileSync(distIndexPath, 'utf8');
  const sceneMetaMap = loadSceneMetadataMap();
  let pageShells = 0;
  let cartridgeShells = 0;

  for (const page of PORTAL_PAGES) {
    if (!page.slug) continue;
    const targetDir = path.join(DIST_DIR, page.slug);
    const targetFile = path.join(targetDir, 'index.html');
    // Never overwrite an existing standalone app directory (e.g. static/player/index.html)
    if (fs.existsSync(path.join(STATIC_DIR, page.slug, 'index.html'))) {
      continue;
    }

    const canonicalUrl = `${SITE_URL}/${page.slug}/`;
    const html = renderShellHtml(baseHtml, {
      title: page.title,
      description: page.description.replace('{CARTRIDGE_COUNT}', String(cartridgeIds.length)),
      canonicalUrl,
      depth: 1,
    });

    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(targetFile, html, 'utf8');
    pageShells++;
  }

  for (const id of cartridgeIds) {
    const meta = sceneMetaMap.get(id) || {
      title: humanizeSlug(id),
      stage: 'UK National Curriculum',
      type: 'Sim',
    };
    const canonicalUrl = `${SITE_URL}/c/${encodeURIComponent(id)}/`;
    const html = renderShellHtml(baseHtml, {
      title: `${meta.title} — St Joseph's Interactive Vector Lab`,
      description: `Interactive offline ${meta.stage} vector ${meta.type === 'Slide' ? 'lesson' : 'simulation'}: ${meta.title}. Runs 100% client-side in pure SVG with BSL signing and zero ads.`,
      canonicalUrl,
      depth: 2,
    });

    const targetDir = path.join(DIST_DIR, 'c', id);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
    cartridgeShells++;
  }

  return { pageShells, cartridgeShells };
}

function escapeAstStr(value) {
  return String(value ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function buildSitemapAst(cartridgeIds, sceneMetaMap) {
  const routes = [
    ['home', '/', 'Home Portal', 'Core'],
    ['media-player', '/media-player', 'Lumina Vector Player', 'Interactive'],
    ['player', '/player', 'Lumina Vector Player (Alias)', 'Interactive'],
    ['practice-lab', '/practice-lab', 'Curriculum Practice Lab', 'Assessment'],
    ['revision', '/revision', 'GCSE & KS3 Revision Suite', 'Assessment'],
    ['learning-zone', '/learning-zone', 'Subject Learning Zone', 'Curriculum'],
    ['catholic-life', '/catholic-life', 'Catholic Sanctuary & Liturgy', 'Faith'],
    ['first-communion', '/first-communion', 'Sacraments: First Holy Communion', 'Faith'],
    ['cartridges', '/cartridges', 'Decentralized Cartridge Vault', 'Vault'],
    ['phonics', '/phonics', 'Phonics Sounds & Screening Suite', 'Curriculum'],
    ['languages', '/languages', 'Polyglot Languages Studio', 'Curriculum'],
    ['bsl', '/bsl', 'BSL & Makaton Interactive Interpreter', 'Accessibility'],
    ['shakespeare', '/shakespeare', 'Shakespeare Globe Theatre', 'Curriculum'],
    ['overseas-curriculums', '/overseas-curriculums', 'International & Overseas Curriculum Packs', 'Curriculum'],
    ['curriculum-studio', '/curriculum-studio', 'AST Curriculum Studio', 'Tools'],
    ['teacher-beacon', '/teacher-beacon', 'Teacher Whiteboard Beacon & P2P Sync', 'Classroom'],
    ['profile', '/profile', 'Pupil Knowledge Vault', 'User'],
    ['settings', '/settings', 'Portal Accessibility Settings', 'Preferences'],
    ['news', '/news', 'Parish & School Bulletins', 'Community'],
    ['blog', '/blog', 'Technical & Pedagogical Blog', 'Community'],
    ['licensing', '/licensing', 'Dual-Licensing Charter & Covenant', 'Legal'],
    ['privacy', '/privacy', 'Sovereign Zero-Cloud Privacy Policy', 'Legal'],
    ['child-safety', '/child-safety', 'Child Safety & Safeguarding', 'Legal'],
  ];

  const routeLines = routes.map(
    ([id, p, title, cat]) =>
      `    (:route :id "${escapeAstStr(id)}" :path "${escapeAstStr(p)}" :title "${escapeAstStr(title)}" :category "${escapeAstStr(cat)}")`
  );

  const cartridgeLines = cartridgeIds.map((id) => {
    const meta = sceneMetaMap.get(id) || {
      title: humanizeSlug(id),
      stage: 'UK NATIONAL CURRICULUM',
      type: 'Sim',
    };
    const astbExists = fs.existsSync(path.join(STATIC_DIR, 'bytecode', `${id}.astb`));
    const astbPart = astbExists ? ` :bytecode "/bytecode/${id}.astb"` : '';
    return (
      `    (:cartridge :id "${escapeAstStr(id)}" :type "${escapeAstStr(meta.type)}" :stage "${escapeAstStr(meta.stage)}"\n` +
      `      :ast "/cartridges/${id}.ast" :svg "/cartridges/${id}.svg"${astbPart})`
    );
  });

  let playerVersion = '2.7.0';
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(STATIC_DIR, 'player', 'package.json'), 'utf8'));
    if (pkg && typeof pkg.version === 'string' && pkg.version.trim()) playerVersion = pkg.version.trim();
  } catch {}

  return (
    `;; ==============================================================================\n` +
    `;; St Joseph's Curriculum Portal — Canonical AST Site Map (Single Point of Truth)\n` +
    `;; ==============================================================================\n` +
    `;; Auto-generated by scripts/generate-sitemap.mjs (${cartridgeIds.length} cartridges).\n` +
    `;; ==============================================================================\n\n` +
    `(:sitemap :version "${escapeAstStr(playerVersion)}" :base "/" :cartridge-count ${cartridgeIds.length}\n` +
    `  (:routes\n${routeLines.join('\n')})\n\n` +
    `  (:player\n` +
    `    (:engine :path "/player/ast-engine.js" :runtime "vanilla-js" :budget "<35KB")\n` +
    `    (:shell  :path "/player/index.html"    :css "/player/player.css")\n` +
    `    (:manifest :path "/player/scenes.manifest.ast")\n` +
    `    (:lexicon :id "bsl-signs" :path "/lexicons/bsl-signs.ast" :signs 68 :budget "<12KB"))\n\n` +
    `  (:cartridges :directory "/cartridges/"\n${cartridgeLines.join('\n')}))\n`
  );
}

function main() {
  const cartridgeIds = discoverCartridgeIds();
  const sceneMetaMap = loadSceneMetadataMap();
  const { xml, totalUrls } = buildSitemapXml(cartridgeIds);
  const sitemapAst = buildSitemapAst(cartridgeIds, sceneMetaMap);

  fs.mkdirSync(STATIC_DIR, { recursive: true });
  fs.writeFileSync(path.join(STATIC_DIR, 'sitemap.xml'), xml, 'utf8');
  fs.writeFileSync(path.join(STATIC_DIR, 'sitemap.ast'), sitemapAst, 'utf8');

  let pageShells = 0;
  let cartridgeShells = 0;
  if (fs.existsSync(DIST_DIR)) {
    fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), xml, 'utf8');
    fs.writeFileSync(path.join(DIST_DIR, 'sitemap.ast'), sitemapAst, 'utf8');
    ({ pageShells, cartridgeShells } = emitStaticRouteShells(cartridgeIds));
  }

  console.log(
    `[Sitemap] Generated Google Search Console sitemap.xml & sitemap.ast: ${totalUrls} URLs (${PORTAL_PAGES.length} pages + ${cartridgeIds.length} /c/<id>/ cartridges)` +
      (pageShells + cartridgeShells > 0
        ? ` + ${pageShells} page shells & ${cartridgeShells} cartridge shells in dist/`
        : '')
  );
}

main();
