/**
 * scripts/generate-scenes-manifest.js
 * 
 * Scans controlled input directories for *.ast cartridges, verifies matching [id].svg,
 * parses root slots (:id, :type ["Sim"|"Slide"|"App"|"Film"], :title, :stage, :duration), and emits:
 * 1. static/player/scenes.manifest.json & static/scenes.manifest.json
 * 2. static/player/manifest.oak.json & static/manifest.oak.json
 * 3. src/data/player/generatedScenes.ts (Single source of truth for Native Web UI)
 * 4. Synchronizes assets into static/player/cartridges/ for zero-404 iframe execution
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serializeAstData } from './lib/ast-data-codec.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const manifestPath = path.join(rootDir, 'static', 'player', 'scenes.manifest.ast');
const tsExportPath = path.join(rootDir, 'src', 'surfaces', 'player', 'data', 'generatedScenes.ts');

function extractSlot(content, regex) {
  const match = content.match(regex);
  if (!match) return null;
  for (let i = match.length - 1; i >= 1; i--) {
    if (match[i] !== undefined && match[i] !== '') {
      return match[i].trim().replace(/^"|"$/g, '');
    }
  }
  return match[0].trim().replace(/^"|"$/g, '');
}

/**
 * Infers cartridge type purely from AST header or AST structural nodes.
 * Zero hard-coded lists of IDs.
 */
export function inferCartridgeType(rawType, astContent) {
  if (rawType) {
    const clean = rawType.replace(/^"|"$/g, '').trim().toLowerCase();
    if (clean === 'sim' || clean === 'simulation' || clean === 'interactive') return 'Sim';
    if (clean === 'slide' || clean === 'slides' || clean === 'presentation') return 'Slide';
    if (clean === 'app' || clean === 'application' || clean === 'tool' || clean === 'lab') return 'App';
    if (clean === 'film' || clean === 'video' || clean === 'movie') return 'Film';
  }

  if (/:video\s+|:film\s+/i.test(astContent)) {
    return 'Film';
  }

  const hasSubtitles = /:subtitles\s*\(/i.test(astContent);
  const hasGestures = /:gestures\s*\(/i.test(astContent) || /:draggable\s+/i.test(astContent);
  const hasCheckpoints = /:interactive\s*\(/i.test(astContent) || /:checkpoint\s+/i.test(astContent);
  const hasPhysics = /:physics\s*\(/i.test(astContent) || /:emitter\s+/i.test(astContent);

  if (hasSubtitles && !hasGestures && !hasPhysics) {
    return 'Slide';
  }

  if (hasGestures || hasPhysics || hasCheckpoints) {
    return 'Sim';
  }

  return 'App';
}

/**
 * Resolves controlled input directories from options, CLI flags, env vars, or defaults.
 */
export function getControlledInputDirs(options = {}) {
  if (options.inputDirs && Array.isArray(options.inputDirs) && options.inputDirs.length > 0) {
    return options.inputDirs.map((d) => (path.isAbsolute(d) ? d : path.join(rootDir, d)));
  }

  const cliDirsArg = process.argv.find(
    (arg) => arg.startsWith('--input-dirs=') || arg.startsWith('--dirs=') || arg.startsWith('--input-dir=')
  );
  if (cliDirsArg) {
    const raw = cliDirsArg.split('=')[1];
    return raw
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => (path.isAbsolute(d) ? d : path.join(rootDir, d)));
  }

  const envDirs = process.env.CARTRIDGE_DIRS || process.env.INPUT_DIRS;
  if (envDirs) {
    return envDirs
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => (path.isAbsolute(d) ? d : path.join(rootDir, d)));
  }

  const defaultCandidates = [
    path.join(rootDir, 'static', 'cartridges')
  ];

  return defaultCandidates.filter((d) => fs.existsSync(d));
}

export const normalizeCartridgeType = inferCartridgeType;

export const OAK_CURRICULUM_REGISTRY = {};

/**
 * Dynamically resolves Oak Curriculum Number, Unit, Subject, Section and Mount.
 */
export function resolveCartridgeCurriculumMetadata(id, astContent, stage) {
  const declaredOakId = extractSlot(astContent, /:oak-?id\s+"([^"]+)"/i) || extractSlot(astContent, /:oak\s+"([^"]+)"/i);
  const declaredOakUnit = extractSlot(astContent, /:oak-?unit\s+"([^"]+)"/i) || extractSlot(astContent, /:unit\s+"([^"]+)"/i);
  const declaredSubject = extractSlot(astContent, /:subject\s+"([^"]+)"/i);
  const declaredMount = extractSlot(astContent, /:mount\s+"([^"]+)"/i);
  const declaredSection = extractSlot(astContent, /:section\s+"([^"]+)"/i);

  const normStage = (stage || '').toUpperCase();
  const oakSubjCodeMatch = declaredOakId ? declaredOakId.match(/OAK-[A-Z0-9]+-([A-Z]+)-/i) : null;
  const oakSubjCode = oakSubjCodeMatch ? oakSubjCodeMatch[1].toUpperCase() : '';

  let inferSubject = 'General Curriculum';
  let inferSection = 'Curriculum Cartridges';
  let inferPrefix = 'GEN';

  if (
    oakSubjCode === 'RE' ||
    /\b(CATHOLIC|RE|FAITH|RELIGIOUS|LITURGY|SACRAMENT)\b/.test(normStage) ||
    /\b(church|altar|holy-oils|holy-water|thurifer|rosary|stations-of-the-cross|triduum|easter|liturgy|liturgical|sacraments?|communion|catholic|creed|commandments|order-of-the-mass|latin-mass|sacred-objects|eucharistic|cst-virtues)\b/i.test(id)
  ) {
    inferSubject = 'Religious Education';
    inferSection = 'Catholic Life & Faith Formation';
    inferPrefix = 'RE';
  } else if (
    oakSubjCode === 'MAT' ||
    /\b(MATH|MATHS|MATHEMATICS|GEOMETRY|ALGEBRA|CALCULUS|ARITHMETIC)\b/.test(normStage) ||
    /\b(math|pythagoras|algebra|calculus|fractions|bodmas|times-tables|domino-multiplication)\b/i.test(id)
  ) {
    inferSubject = 'Mathematics';
    inferSection = 'Mathematics & Geometry';
    inferPrefix = 'MAT';
  } else if (
    oakSubjCode === 'SCI' || oakSubjCode === 'BIO' || oakSubjCode === 'CHM' || oakSubjCode === 'PHY' ||
    /\b(SCIENCE|SCIENCES|PHYSICS|CHEMISTRY|BIOLOGY|STEM)\b/.test(normStage) ||
    /\b(kinetic-gas|electric-circuits|atom|photosynthesis|dna-helix|solar-system|velocity|pendulum|enzyme|reaction|titration|osmosis|acid-base|balancing-chemical|faraday|ohms-law|vector-racing)\b/i.test(id)
  ) {
    inferSubject = 'Science';
    inferSection = 'Natural Sciences & Physics';
    inferPrefix = 'SCI';
  } else if (
    oakSubjCode === 'ENG' ||
    /\b(ENGLISH|PHONICS|LITERATURE|SPELLING|LITERACY)\b/.test(normStage) ||
    /\b(phonics|spelling|shakespeare|alphabet-basics)\b/i.test(id)
  ) {
    inferSubject = 'English';
    inferSection = 'English Literature & Phonics';
    inferPrefix = 'ENG';
  } else if (
    oakSubjCode === 'GEO' ||
    /\bGEOGRAPHY\b/.test(normStage) ||
    /\b(water-cycle|mountain-elevation|river-landforms)\b/i.test(id)
  ) {
    inferSubject = 'Geography';
    inferSection = 'Geography & Earth Sciences';
    inferPrefix = 'GEO';
  } else if (
    oakSubjCode === 'HIS' ||
    /\bHISTORY\b/.test(normStage) ||
    /\b(tudor|medieval|roman|victorian|timeline)\b/i.test(id)
  ) {
    inferSubject = 'History';
    inferSection = 'History & Humanities';
    inferPrefix = 'HIS';
  } else if (
    oakSubjCode === 'MFL' || oakSubjCode === 'LAN' || oakSubjCode === 'INC' ||
    /\b(LANGUAGES|MFL|INCLUSION|BSL|SPANISH|FRENCH|LATIN)\b/.test(normStage) ||
    /\b(languages|bsl|spanish)\b/i.test(id)
  ) {
    inferSubject = 'Languages';
    inferSection = 'Languages & Inclusion';
    inferPrefix = 'LAN';
  } else if (
    oakSubjCode === 'COM' || oakSubjCode === 'DT' ||
    /\b(COMPUTING|BENCHMARK|STRESS|TECH|TECHNOLOGY|DESIGN)\b/.test(normStage) ||
    /\b(fish-tank|bbc-model-b|modular-bricks|algorithms)\b/i.test(id)
  ) {
    inferSubject = 'Computing';
    inferSection = 'Computing & Design Technology';
    inferPrefix = 'COM';
  }

  const stageCode = normStage.includes('KS1') || normStage.includes('EYFS') ? 'KS1'
    : normStage.includes('KS2') ? 'KS2'
    : normStage.includes('KS4') || normStage.includes('GCSE') || normStage.includes('A-LEVEL') ? 'KS4'
    : 'KS3';

  const oakId = declaredOakId || `OAK-${stageCode}-${inferPrefix}-${id.slice(0, 10).toUpperCase().replace(/[^A-Z0-9]/g, '')}`;
  const oakUnit = declaredOakUnit || `${stageCode.toLowerCase()}-${inferSubject.toLowerCase().replace(/[^a-z]/g, '')}-${id}`;
  const subject = declaredSubject || inferSubject;
  const section = declaredSection || inferSection;
  const mount = declaredMount || `/curriculum/${inferSubject.toLowerCase().split(' ')[0]}/${id}`;

  return { oakId, oakUnit, subject, section, mount };
}

function parseAstHeader(astContent, filename, base) {
  const fallbackBase = base || (filename ? filename.replace(/\.ast$/, '') : 'unnamed');

  const parsedId = extractSlot(astContent, /\(:id\s+("([^"]+)"|([^\s\)]+))\)/i)
    || extractSlot(astContent, /:id\s+("([^"]+)"|([^\s\)]+))/i)
    || extractSlot(astContent, /\(id\s+("([^"]+)"|([^\s\)]+))\)/i)
    || extractSlot(astContent, /meta[\s\S]*?\(id\s+("([^"]+)"|([^\s\)]+))\)/i);
  
  const id = parsedId || fallbackBase;

  const rawType = extractSlot(astContent, /\(:type\s+("Sim"|"Slide"|"App"|"Film"|"[^"]+"|[^\s\)]+)\)/i)
    || extractSlot(astContent, /:type\s+("Sim"|"Slide"|"App"|"Film"|"[^"]+"|[^\s\)]+)/i)
    || extractSlot(astContent, /\(type\s+("Sim"|"Slide"|"App"|"Film"|"[^"]+"|[^\s\)]+)\)/i);

  let title = extractSlot(astContent, /\(:title\s+"([^"]+)"\)/i)
    || extractSlot(astContent, /:title\s+"([^"]+)"/i)
    || extractSlot(astContent, /\(title\s+"([^"]+)"\)/i);
  if (!title) {
    title = (id || fallbackBase)
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  let stage = extractSlot(astContent, /\(:stage\s+"([^"]+)"\)/i)
    || extractSlot(astContent, /:stage\s+"([^"]+)"/i)
    || extractSlot(astContent, /\(stage\s+"([^"]+)"\)/i);
  if (!stage) {
    stage = 'CURRICULUM';
  }

  const durationStr = extractSlot(astContent, /\(:duration\s+([\d\.]+)\)/i)
    || extractSlot(astContent, /:duration\s+([\d\.]+)/i)
    || extractSlot(astContent, /\(duration\s+([\d\.]+)\)/i);
  const duration = durationStr ? parseFloat(durationStr) : 14.0;

  const type = inferCartridgeType(rawType, astContent);

  const keyframesMatch = astContent.match(/\(:keyframes\s*\(([\s\S]*?)\)\s*\)/i);
  const keyframeCount = keyframesMatch ? (keyframesMatch[1].match(/\(:t\s+/g) || []).length : 0;

  const subtitlesMatch = astContent.match(/\(:subtitles\s*\(([\s\S]*?)\)\s*\)/i);
  const subtitleCount = subtitlesMatch ? (subtitlesMatch[1].match(/\(:start\s+/g) || []).length : 0;

  const bindingsCount = (astContent.match(/\(:target\s+/g) || []).length;

  const checkpointBlocks = (astContent.match(/\(:checkpoint\s+/gi) || []).length;
  const isInteractiveDisabled = /:interactive\s+(false|nil|none)\b/i.test(astContent) ||
    /:questions\s+(false|nil|none)\b/i.test(astContent) ||
    type === 'App';
  const hasCheckpoints = !isInteractiveDisabled && checkpointBlocks > 0;

  const has3D = /:camera\s+|:type\s+"3d-/i.test(astContent);
  const nodes3DCount = (astContent.match(/:type\s+"3d-/gi) || []).length;

  const strippedHeader = astContent.replace(/;[^\n]*/g, '').trim();
  const isCartridgeData = /^\(:cartridge\b/i.test(strippedHeader) || /:type\s+:data\b/i.test(astContent);
  const isPlayableScene = !isCartridgeData;
  let kind = 'lab';
  if (isCartridgeData) {
    kind = 'data';
  } else if (/BENCHMARK|STRESS/i.test(stage)) {
    kind = 'benchmark';
  } else if (/ARCHITECTURE|SYSTEM DOC/i.test(stage)) {
    kind = 'doc';
  }

  const tierMatch = extractSlot(astContent, /:tier\s+("Core"|"core"|"user"|"[^"]+"|[^\s\)]+)/i);
  const coreExplicit = /:core\s+(true|t)\b/i.test(astContent);
  const featured = /:featured\s+(true|t)\b/i.test(astContent);
  const tier = isCartridgeData ? 'recall' : (tierMatch ? tierMatch.toLowerCase() : 'core');
  const isCore = !isCartridgeData && (coreExplicit || tier === 'core');

  const curriculumMeta = resolveCartridgeCurriculumMetadata(id, astContent, stage);

  const video = extractSlot(astContent, /:video\s+"([^"]+)"/i) || extractSlot(astContent, /:film\s+"([^"]+)"/i);
  const videoFit = extractSlot(astContent, /:video-?fit\s+"([^"]+)"/i) || extractSlot(astContent, /:videoFit\s+"([^"]+)"/i) || 'contain';

  const category = extractSlot(astContent, /:category\s+"([^"]+)"/i) || null;
  const summary = extractSlot(astContent, /:summary\s+"([^"]+)"/i) || null;
  const tagsMatch = astContent.match(/:tags\s*\(([^)]*)\)/i);
  const tags = tagsMatch
    ? Array.from(tagsMatch[1].matchAll(/"([^"]+)"|([^\s()]+)/g))
        .map((m) => (m[1] || m[2] || '').trim())
        .filter(Boolean)
    : [];
  const aliasesMatch = astContent.match(/:aliases\s*\(([^)]*)\)/i);
  const aliases = aliasesMatch
    ? Array.from(aliasesMatch[1].matchAll(/"([^"]+)"|([^\s()]+)/g))
        .map((m) => (m[1] || m[2] || '').trim())
        .filter(Boolean)
    : [];

  return {
    id,
    base: fallbackBase,
    type,
    rawType,
    kind,
    isPlayableScene,
    title: title || id,
    stage,
    duration,
    oakId: curriculumMeta.oakId,
    oakUnit: curriculumMeta.oakUnit,
    subject: curriculumMeta.subject,
    category,
    summary,
    tags,
    aliases,
    has3D,
    nodes3DCount,
    isCore,
    featured,
    tier,
    mount: curriculumMeta.mount,
    section: curriculumMeta.section,
    video,
    videoFit,
    hasVideo: Boolean(video),
    keyframeCount,
    subtitleCount,
    bindingsCount,
    hasCheckpoints,
    checkpointCount: hasCheckpoints ? checkpointBlocks : 0
  };
}

function ensureTypeCalledInAst(astContent, type) {
  if (/:type\s+"(Sim|Slide|App|Film)"/i.test(astContent)) {
    return astContent;
  }

  const headerMatch = astContent.match(/^\s*\(:scene\s+:id\s+("[^"]+"|[^\s\)]+)/i);
  if (headerMatch) {
    return astContent.replace(
      /^(\s*\(:scene\s+:id\s+("[^"]+"|[^\s\)]+))/i,
      `$1 :type "${type}"`
    );
  }

  const altHeaderMatch = astContent.match(/^\s*\(scene\s+:id\s+("[^"]+"|[^\s\)]+)/i);
  if (altHeaderMatch) {
    return astContent.replace(
      /^(\s*\(scene\s+:id\s+("[^"]+"|[^\s\)]+))/i,
      `$1 :type "${type}"`
    );
  }

  return astContent;
}

export function ensureOakCalledInAst(astContent, oakId, oakUnit) {
  if (!oakId) return astContent;
  let updated = astContent;

  const hasOakId = /:oak-?id\s+"[^"]+"/i.test(updated) || /:oak\s+"[^"]+"/i.test(updated);
  const hasOakUnit = /:oak-?unit\s+"[^"]+"/i.test(updated) || /:unit\s+"[^"]+"/i.test(updated);

  if (hasOakId && hasOakUnit) return updated;

  const headerRegex = /^(\s*\(:scene\s+:id\s+(?:"[^"]+"|[^\s\)]+)(?:\s+:type\s+"[^"]+")?)/i;
  const match = updated.match(headerRegex);
  if (match) {
    let additions = '';
    if (!hasOakId) additions += ` :oak-id "${oakId}"`;
    if (!hasOakUnit && oakUnit) additions += ` :oak-unit "${oakUnit}"`;
    return updated.replace(headerRegex, `$1${additions}`);
  }

  const altHeaderRegex = /^(\s*\(scene\s+:id\s+(?:"[^"]+"|[^\s\)]+)(?:\s+:type\s+"[^"]+")?)/i;
  const altMatch = updated.match(altHeaderRegex);
  if (altMatch) {
    let additions = '';
    if (!hasOakId) additions += ` :oak-id "${oakId}"`;
    if (!hasOakUnit && oakUnit) additions += ` :oak-unit "${oakUnit}"`;
    return updated.replace(altHeaderRegex, `$1${additions}`);
  }

  return updated;
}

export function generateScenesManifest(options = {}) {
  const inputDirs = getControlledInputDirs(options);
  if (!inputDirs.length) {
    console.error(`[Manifest Generator] No controlled input directories found.`);
    process.exit(1);
  }

  console.log(`[Manifest Generator] Controlled Input Directories:`, inputDirs);

  const manifest = [];
  const processedIds = new Set();
  const allCartridgeFiles = new Map();

  for (const dir of inputDirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir);

    const astBasenames = new Set(files.filter((f) => f.endsWith('.ast')).map((f) => f.slice(0, -4)));
    const svgBasenames = new Set(files.filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)));

    const matchingBases = Array.from(astBasenames).filter((base) => svgBasenames.has(base));

    for (const base of matchingBases) {
      const astFile = `${base}.ast`;
      const svgFile = `${base}.svg`;
      const fullAstPath = path.join(dir, astFile);
      const fullSvgPath = path.join(dir, svgFile);

      let content = fs.readFileSync(fullAstPath, 'utf8');
      const meta = parseAstHeader(content, astFile, base);

      if (!meta || processedIds.has(meta.id)) continue;

      if (options.writeHeaders || process.argv.includes('--write-headers')) {
        let updatedContent = ensureTypeCalledInAst(content, meta.type);
        updatedContent = ensureOakCalledInAst(updatedContent, meta.oakId, meta.oakUnit);
        if (updatedContent !== content) {
          fs.writeFileSync(fullAstPath, updatedContent, 'utf8');
          content = updatedContent;
        }
      }

      processedIds.add(meta.id);
      allCartridgeFiles.set(meta.id, {
        astPath: fullAstPath,
        svgPath: fullSvgPath,
        meta,
        content,
        base
      });

      manifest.push({
        id: meta.id,
        base: base,
        type: meta.type,
        kind: meta.kind || 'lab',
        isPlayableScene: meta.isPlayableScene !== false,
        title: meta.title,
        stage: meta.stage,
        duration: meta.duration,
        oakId: meta.oakId,
        oakUnit: meta.oakUnit,
        subject: meta.subject,
        ...(meta.category ? { category: meta.category } : {}),
        ...(meta.summary ? { summary: meta.summary } : {}),
        ...(meta.tags && meta.tags.length > 0 ? { tags: meta.tags } : {}),
        ...(meta.aliases && meta.aliases.length > 0 ? { aliases: meta.aliases } : {}),
        has3D: meta.has3D,
        nodes3DCount: meta.nodes3DCount,
        svgFile: `cartridges/${base}.svg`,
        astFile: `cartridges/${base}.ast`,
        astbFile: `bytecode/${base}.astb`,
        video: meta.video || null,
        videoFit: meta.videoFit || 'contain',
        hasVideo: Boolean(meta.video),
        isCore: Boolean(meta.isCore),
        featured: Boolean(meta.featured),
        tier: meta.tier || 'core',
        mount: meta.mount,
        section: meta.section,
        keyframeCount: meta.keyframeCount,
        subtitleCount: meta.subtitleCount,
        bindingsCount: meta.bindingsCount,
        hasCheckpoints: Boolean(meta.hasCheckpoints),
        checkpointCount: meta.checkpointCount || 0
      });
    }
  }

  function getOakSortKey(scene) {
    if (scene.id === 'welcome' || (scene.oakId && scene.oakId.includes('PORTAL'))) {
      return '0-0-000';
    }

    const oakId = scene.oakId || '';
    const match = oakId.match(/OAK-(KS\d|EYFS|DEV|PORTAL)-([A-Z]+)-(\d+)/i);

    const subjectWeights = {
      'RE': 1, 'MAT': 2, 'SCI': 3, 'ENG': 4,
      'GEO': 5, 'MFL': 6, 'LAN': 6, 'INC': 7,
      'COM': 8, 'DEV': 9
    };

    const stageWeights = {
      'EYFS': 1, 'KS1': 2, 'KS2': 3,
      'KS3': 4, 'KS4': 5, 'GCSE': 5, 'A-LEVEL': 6
    };

    if (match) {
      const stage = match[1].toUpperCase();
      const subj = match[2].toUpperCase();
      const num = parseInt(match[3], 10) || 999;
      const stageW = stageWeights[stage] || 8;
      const subjW = subjectWeights[subj] || 8;
      return `1-${subjW}-${stageW}-${String(num).padStart(4, '0')}`;
    }

    return `2-9-9-${scene.id}`;
  }

  manifest.sort((a, b) => {
    const keyA = getOakSortKey(a);
    const keyB = getOakSortKey(b);
    if (keyA !== keyB) return keyA.localeCompare(keyB);
    return a.title.localeCompare(b.title);
  });

  let playerVersion = '2.7.0';
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'static', 'player', 'package.json'), 'utf8'));
    if (pkg && typeof pkg.version === 'string' && pkg.version.trim()) playerVersion = pkg.version.trim();
  } catch {}

  // 1. Output canonical compact AST runtime manifest (replaces 4 redundant ~80KB JSON files)
  const playerOutput = {
    version: playerVersion,
    generatedAt: new Date().toISOString(),
    totalScenes: manifest.length,
    inputDirs: inputDirs.map((d) => path.relative(rootDir, d) || '.'),
    types: ['Sim', 'Slide', 'App', 'Film'],
    scenes: manifest.map((s) => ({
      ...s,
      svgFile: `../${s.svgFile}`,
      astFile: `../${s.astFile}`,
      astbFile: `../${s.astbFile}`,
      video: s.video && s.video.startsWith('/') ? `..${s.video}` : s.video
    }))
  };

  const playerAstStr = serializeAstData(playerOutput, {
    pretty: false,
    headerComment: "St Joseph's AST Vector Player Scene Manifest (Canonical S-Expression AST)"
  });

  fs.writeFileSync(manifestPath, playerAstStr, 'utf8');
  console.log(`[Manifest Generator] Successfully wrote ${manifest.length} scenes to ${manifestPath}`);

  // 2. Output canonical compact Oak standards manifest (replaces 2 redundant ~80KB JSON files)
  const oakUnits = [];
  const seenUnits = new Set();
  manifest.forEach((m) => {
    if (m.oakUnit && !seenUnits.has(m.oakUnit)) {
      seenUnits.add(m.oakUnit);
      oakUnits.push({
        unit: m.oakUnit,
        oakId: m.oakId,
        subject: m.subject,
        section: m.section,
        stage: m.stage,
        title: m.title,
        cartridgeId: m.id
      });
    }
  });

  const oakManifest = {
    version: playerVersion,
    authority: "St Joseph's Curriculum Portal & Oak National Academy Standards Alignment",
    generatedAt: new Date().toISOString(),
    totalCartridges: manifest.length,
    units: oakUnits,
    cartridges: manifest.map((m) => ({
      id: m.id,
      base: m.base,
      type: m.type,
      title: m.title,
      stage: m.stage,
      oakId: m.oakId,
      oakUnit: m.oakUnit,
      subject: m.subject,
      section: m.section,
      mount: m.mount,
      duration: m.duration,
      svgFile: m.svgFile,
      astFile: m.astFile,
      astbFile: m.astbFile,
      isCore: m.isCore,
      tier: m.tier,
      hasCheckpoints: m.hasCheckpoints,
      checkpointCount: m.checkpointCount
    }))
  };

  const oakAstStr = serializeAstData(oakManifest, {
    pretty: false,
    headerComment: "St Joseph's Curriculum Portal & Oak Standards Manifest (AST)"
  });
  const playerOakManifestPath = path.join(rootDir, 'static', 'player', 'manifest.oak.ast');
  fs.writeFileSync(playerOakManifestPath, oakAstStr, 'utf8');
  console.log(`[Manifest Generator] Successfully wrote Oak manifest to ${playerOakManifestPath}`);

  // 3. Ensure any external inputDir cartridges are registered in canonical static/cartridges/
  const rootCartridgesDir = path.join(rootDir, 'static', 'cartridges');
  if (!fs.existsSync(rootCartridgesDir)) fs.mkdirSync(rootCartridgesDir, { recursive: true });

  for (const [, item] of allCartridgeFiles.entries()) {
    const targetRootAst = path.join(rootCartridgesDir, `${item.base}.ast`);
    const targetRootSvg = path.join(rootCartridgesDir, `${item.base}.svg`);
    if (!fs.existsSync(targetRootAst) || fs.readFileSync(targetRootAst, 'utf8') !== item.content) {
      fs.writeFileSync(targetRootAst, item.content, 'utf8');
    }
    if (fs.existsSync(item.svgPath) && item.svgPath !== targetRootSvg) {
      const srcSvg = fs.readFileSync(item.svgPath, 'utf8');
      if (!fs.existsSync(targetRootSvg) || fs.readFileSync(targetRootSvg, 'utf8') !== srcSvg) {
        fs.writeFileSync(targetRootSvg, srcSvg, 'utf8');
      }
    }
  }
  console.log(`[Manifest Generator] Verified ${allCartridgeFiles.size} canonical (.svg + .ast) pairs in static/cartridges/`);

  // 4. Output strongly typed presets for Native Web UI
  const tsDataDir = path.dirname(tsExportPath);
  if (!fs.existsSync(tsDataDir)) {
    fs.mkdirSync(tsDataDir, { recursive: true });
  }

  const presetEntries = manifest.map((m) => ({
    id: m.id,
    base: m.base,
    type: m.type,
    kind: m.kind || 'lab',
    isPlayableScene: m.isPlayableScene !== false,
    has3D: Boolean(m.has3D),
    label: `${m.title}`,
    stage: m.stage,
    oakId: m.oakId,
    oakUnit: m.oakUnit,
    subject: m.subject,
    ...(m.category ? { category: m.category } : {}),
    ...(m.summary ? { summary: m.summary } : {}),
    ...(m.tags && m.tags.length > 0 ? { tags: m.tags } : {}),
    ...(m.aliases && m.aliases.length > 0 ? { aliases: m.aliases } : {}),
    isCore: m.isCore ?? true,
    featured: Boolean(m.featured),
    tier: m.tier || 'core',
    mount: m.mount,
    section: m.section,
    hasCheckpoints: Boolean(m.hasCheckpoints),
    checkpointCount: m.checkpointCount || 0
  }));

  const tsContent = `// AUTO-GENERATED BY scripts/generate-scenes-manifest.js
// DO NOT EDIT MANUALLY - Derived directly from controlled cartridge input directories

export type CartridgeType = 'Sim' | 'Slide' | 'App' | 'Film';
export type CartridgeKind = 'lab' | 'data' | 'benchmark' | 'doc';

export interface ScenePresetOption {
  id: string;
  base?: string;
  type: CartridgeType;
  kind?: CartridgeKind;
  isPlayableScene?: boolean;
  has3D?: boolean;
  label: string;
  stage: string;
  oakId?: string;
  oakUnit?: string;
  subject?: string;
  category?: string;
  summary?: string;
  tags?: string[];
  aliases?: string[];
  isCore?: boolean;
  featured?: boolean;
  tier?: string;
  mount?: string;
  section?: string;
  hasCheckpoints?: boolean;
  checkpointCount?: number;
}

export const PRESET_OPTIONS: ScenePresetOption[] = ${JSON.stringify(presetEntries, null, 2)};
`;

  fs.writeFileSync(tsExportPath, tsContent, 'utf8');
  console.log(`[Manifest Generator] Successfully wrote ${presetEntries.length} typed presets to ${tsExportPath}`);

  // 5. Emit ultra-compact build-time LLM/Nano prompt specs (~80-150 tokens/cartridge, 0 KB initial SPA boot)
  const collapseIndexedNames = (names, maxOut) => {
    const groups = new Map();
    const singles = [];
    for (const raw of names) {
      const m = raw.match(/^([a-zA-Z_-]+?)(\d+)(_[a-zA-Z0-9]+)?$/);
      if (m) {
        const key = `${m[1]}*${m[3] || ''}`;
        if (!groups.has(key)) groups.set(key, { prefix: m[1], suffix: m[3] || '', nums: [] });
        groups.get(key).nums.push(parseInt(m[2], 10));
      } else {
        singles.push(raw);
      }
    }
    const out = [];
    for (const s of singles) {
      if (!out.includes(s)) out.push(s);
    }
    for (const [, g] of groups.entries()) {
      if (g.nums.length >= 3) {
        const minN = Math.min(...g.nums);
        const maxN = Math.max(...g.nums);
        out.push(`${g.prefix}[${minN}..${maxN}]${g.suffix}`);
      } else {
        for (const n of g.nums) out.push(`${g.prefix}${n}${g.suffix}`);
      }
    }
    return out.slice(0, maxOut);
  };

  const extractPromptSpec = (meta, astContent) => {
    const skills = [];
    const skillRe = /\(:use-skill\s+"([^"]+)"/gi;
    let sm;
    while ((sm = skillRe.exec(astContent)) !== null) {
      if (!skills.includes(sm[1])) skills.push(sm[1]);
    }

    const rawVars = [];
    const varMetaMap = new Map();
    const varsBlock = astContent.match(/\(:vars\s*\(([\s\S]*?)\)\s*\)/i);
    if (varsBlock) {
      const varRe = /\(:([a-zA-Z0-9_-]+)\s+([^\)\n]+)/g;
      let vm;
      while ((vm = varRe.exec(varsBlock[1])) !== null) {
        const vName = vm[1];
        if (vName === 'name' || vName === 'min' || vName === 'max' || vName === 'default' || vName === 'step' || vName === 'label') continue;
        rawVars.push(vName);
        const tail = vm[2].trim();
        const minM = tail.match(/:min\s+([-\d.]+)/);
        const maxM = tail.match(/:max\s+([-\d.]+)/);
        if (minM && maxM) varMetaMap.set(vName, `[${minM[1]}..${maxM[1]}]`);
      }
    }
    const compactVars = collapseIndexedNames(rawVars, 10).map((name) => {
      const rng = varMetaMap.get(name);
      return rng ? `${name}${rng}` : name;
    });

    const rawControls = [];
    const ctrlRe = /:(?:target|selector|id)\s+"(#?[a-zA-Z0-9_-]+)"/g;
    const gesturesIdx = astContent.indexOf(':gestures');
    const gestureSlice = gesturesIdx >= 0 ? astContent.slice(gesturesIdx, gesturesIdx + 8000) : '';
    let cm;
    while ((cm = ctrlRe.exec(gestureSlice)) !== null) {
      const tok = cm[1].replace(/^#/, '');
      if (!rawControls.includes(tok)) rawControls.push(tok);
    }
    const compactControls = collapseIndexedNames(rawControls, 8);

    const hasScript = /\(:script\b/i.test(astContent);
    const parts = [
      `[${meta.id}] "${meta.title}" (${meta.type}, ${meta.stage}, ${meta.subject})`,
      skills.length ? `skills:${skills.join(',')}` : '',
      compactVars.length ? `vars:${compactVars.join(',')}` : '',
      compactControls.length ? `controls:${compactControls.join(',')}` : '',
      meta.checkpointCount ? `checkpoints:${meta.checkpointCount}` : '',
      meta.subtitleCount ? `subtitles:${meta.subtitleCount}` : '',
      hasScript ? 'script:vm' : ''
    ].filter(Boolean);

    const prompt = parts.join(' | ');
    return {
      id: meta.id,
      type: meta.type,
      title: meta.title,
      stage: meta.stage,
      subject: meta.subject,
      skills,
      vars: compactVars,
      controls: compactControls,
      checkpoints: meta.checkpointCount || 0,
      hasScript,
      approxTokens: Math.ceil(prompt.length / 4),
      prompt
    };
  };

  const promptSpecsById = {};
  let totalSpecTokens = 0;
  let playableSpecCount = 0;
  for (const m of manifest) {
    if (m.isPlayableScene === false) continue;
    const fileItem = allCartridgeFiles.get(m.id);
    if (!fileItem) continue;
    const spec = extractPromptSpec(m, fileItem.content);
    promptSpecsById[m.id] = spec;
    totalSpecTokens += spec.approxTokens;
    playableSpecCount++;
  }

  const promptSpecsPath = path.join(rootDir, 'static', 'player', 'prompt-specs.json');
  const promptSpecsPayload = {
    version: playerVersion,
    generatedAt: new Date().toISOString(),
    count: playableSpecCount,
    avgTokens: playableSpecCount > 0 ? Math.round(totalSpecTokens / playableSpecCount) : 0,
    specs: promptSpecsById
  };
  fs.writeFileSync(promptSpecsPath, JSON.stringify(promptSpecsPayload), 'utf8');
  console.log(
    `[Manifest Generator] Wrote ${playableSpecCount} compact prompt specs to ${promptSpecsPath} (avg ~${promptSpecsPayload.avgTokens} tokens/cartridge)`
  );

  return playerOutput;
}

if (process.argv[1] && process.argv[1].endsWith('generate-scenes-manifest.js')) {
  generateScenesManifest();
  process.exit(0);
}
