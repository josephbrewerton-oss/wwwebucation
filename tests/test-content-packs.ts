// tests/test-content-packs.ts
/**
 * Verification Suite for WWWebucation 3-Part Decoupled ContentPack Architecture
 * & Single-Vite Version Discipline
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  LUMINA_CORE_PACK,
  ST_JOSEPHS_CONTENT_PACK,
  registerDefaultContentPacks,
  registerContentPack,
  unregisterContentPack,
  getRegisteredContentPacks,
  getContentPackById,
  getContentPackBySkin,
  resolvePackRouteHandler,
  getAllRegisteredPackRoutes,
  setActiveContentPack,
  getActiveContentPack,
  type ContentPack,
} from '../src/packs';

let passed = 0;
async function check(name: string, fn: () => void | Promise<void>) {
  await fn();
  passed += 1;
  console.log(`  ✅ PASS: ${name}`);
}

async function main() {
  console.log('\n🧩 Running 3-Part ContentPack Architecture & Single-Vite Verification...\n');

  // 1. Router decoupling check (static source audit)
  await check('src/router.ts contains zero hardcoded St Joseph\'s / Catholic / UK curriculum routes', () => {
    const routerSrc = fs.readFileSync(path.resolve('src/router.ts'), 'utf8');
    const forbidden = [
      '/catholic-life',
      '/church-tour',
      '/altar-anatomy',
      '/first-communion',
      '/latin-mass',
      '/phonics',
      '/shakespeare',
      '/revision',
      '/learning-zone',
      'catholic-life',
      'shakespeare-theatre',
    ];
    for (const token of forbidden) {
      assert.ok(!routerSrc.includes(token), `src/router.ts must not hardcode sample-pack token "${token}"`);
    }
  });

  // 2. Lumina Core Pack domain-agnostic check
  await check('LUMINA_CORE_PACK is domain-agnostic and owns only platform/player routes', () => {
    assert.equal(LUMINA_CORE_PACK.id, 'lumina-core');
    assert.equal(LUMINA_CORE_PACK.role, 'core');
    assert.equal(LUMINA_CORE_PACK.siteConfigManifest, 'manifests/lumina-showcase.ast');
    const coreRoutes = Object.keys(LUMINA_CORE_PACK.routes);
    assert.ok(coreRoutes.includes('/'));
    assert.ok(coreRoutes.includes('/player'));
    assert.ok(coreRoutes.includes('/media-player'));
    assert.ok(coreRoutes.includes('/studio'));
    assert.ok(coreRoutes.includes('/bsl'));
    assert.ok(coreRoutes.includes('/settings'));
    assert.ok(!coreRoutes.includes('/catholic-life'), 'Core pack must not include Catholic Sanctuary routes');
    assert.ok(!coreRoutes.includes('/phonics'), 'Core pack must not include UK Phonics routes');
    assert.ok(!coreRoutes.includes('/shakespeare'), 'Core pack must not include Shakespeare routes');
  });

  // 3. St Joseph's Sample Pack contract check
  await check('ST_JOSEPHS_CONTENT_PACK registers cleanly as a swappable sample-pack', () => {
    assert.equal(ST_JOSEPHS_CONTENT_PACK.id, 'st-josephs');
    assert.equal(ST_JOSEPHS_CONTENT_PACK.role, 'sample-pack');
    assert.equal(ST_JOSEPHS_CONTENT_PACK.siteConfigManifest, 'manifests/site-config.ast');
    assert.ok(ST_JOSEPHS_CONTENT_PACK.skinAliases.includes('school'));
    assert.ok(ST_JOSEPHS_CONTENT_PACK.skinAliases.includes('stjosephs'));
    const sampleRoutes = Object.keys(ST_JOSEPHS_CONTENT_PACK.routes);
    for (const r of ['/catholic-life', '/church-tour', '/phonics', '/languages', '/shakespeare', '/learning-zone', '/practice-lab', '/revision', '/curriculum-studio']) {
      assert.ok(sampleRoutes.includes(r), `St Joseph's pack should provide route ${r}`);
    }
  });

  // 4. Default pack registration & skin lookup
  await check('registerDefaultContentPacks() mounts both packs and resolves all canonical URLs', () => {
    registerDefaultContentPacks();
    const packs = getRegisteredContentPacks();
    assert.ok(packs.length >= 2);
    assert.equal(getContentPackById('lumina-core')?.id, 'lumina-core');
    assert.equal(getContentPackById('st-josephs')?.id, 'st-josephs');
    assert.equal(getContentPackBySkin('school')?.id, 'st-josephs');
    assert.equal(getContentPackBySkin('lumina')?.id, 'lumina-core');

    const allRoutes = getAllRegisteredPackRoutes();
    assert.ok(allRoutes.length >= 40, `Expected >= 40 registered routes, got ${allRoutes.length}`);
    assert.equal(typeof resolvePackRouteHandler('/player'), 'function');
    assert.equal(typeof resolvePackRouteHandler('/catholic-life'), 'function');
    assert.equal(typeof resolvePackRouteHandler('/phonics'), 'function');
  });

  // 5. Swappable custom pack test (proves white-labelling without touching router.ts or Lumina Player)
  await check('Custom white-label ContentPack mounts and unmounts cleanly without modifying router.ts', async () => {
    const customPack: ContentPack = {
      id: 'acme-safety-demo',
      name: 'Acme Industrial Safety Pack',
      tagline: 'Offline health & safety training on Lumina Player',
      version: '1.0.0',
      role: 'custom',
      license: 'Commercial',
      siteConfigManifest: 'manifests/acme-config.ast',
      defaultPreset: 'welcome',
      skinAliases: ['acme', 'safety'],
      routes: {
        '/safety-induction': async () => '<section>Acme Safety Induction</section>',
      },
    };

    registerContentPack(customPack);
    assert.equal(getContentPackBySkin('acme')?.id, 'acme-safety-demo');
    setActiveContentPack('acme');
    assert.equal(getActiveContentPack()?.id, 'acme-safety-demo');
    const handler = resolvePackRouteHandler('/safety-induction');
    assert.equal(typeof handler, 'function');
    const view = await handler!();
    assert.equal(view, '<section>Acme Safety Induction</section>');

    // Clean up and restore active pack
    assert.equal(unregisterContentPack('acme-safety-demo'), true);
    assert.equal(resolvePackRouteHandler('/safety-induction'), undefined);
    setActiveContentPack('lumina-core');
  });

  // 6. Single Vite version discipline check
  await check('Repository carries strictly ONE Vite version across package.json, lockfile, and sub-packages', () => {
    const rootPkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
    const rootViteSpec = rootPkg.devDependencies?.vite || rootPkg.dependencies?.vite;
    assert.ok(rootViteSpec, 'Root package.json must declare vite');

    for (const subPkgPath of [
      'static/player/package.json',
      'packages/lumina-player/package.json',
      'packages/edge-runtime/package.json',
    ]) {
      if (!fs.existsSync(path.resolve(subPkgPath))) continue;
      const subPkg = JSON.parse(fs.readFileSync(path.resolve(subPkgPath), 'utf8'));
      assert.equal(subPkg.dependencies?.vite, undefined, `${subPkgPath} must not carry a separate vite dependency`);
      assert.equal(subPkg.devDependencies?.vite, undefined, `${subPkgPath} must not carry a separate vite devDependency`);
    }

    const lock = JSON.parse(fs.readFileSync(path.resolve('package-lock.json'), 'utf8'));
    const viteEntries = Object.entries(lock.packages || {})
      .filter(([k]) => k.endsWith('node_modules/vite'))
      .map(([k, v]: [string, any]) => ({ path: k, version: v.version }));
    assert.equal(viteEntries.length, 1, `Expected strictly 1 vite entry in package-lock.json, found ${JSON.stringify(viteEntries)}`);

    const installedVite = JSON.parse(fs.readFileSync(path.resolve('node_modules/vite/package.json'), 'utf8')).version;
    assert.equal(viteEntries[0].version, installedVite, `package-lock.json vite (${viteEntries[0].version}) must match installed node_modules/vite (${installedVite})`);
  });

  console.log(`\n🎉 All ${passed} 3-Part ContentPack & Single-Vite checks passed!\n`);
}

main().catch((err) => {
  console.error('❌ ContentPack verification failed:', err);
  process.exit(1);
});
