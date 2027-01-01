// src/packs/st-josephs/pack.ts
/**
 * St Joseph's Educational Sample Pack (Reference Sample Pack #1)
 *
 * Demonstrates how a complete school curriculum portal — UK National Curriculum (EYFS–KS4),
 * Oak National Academy lessons, Phonics, MFL, Shakespeare, GCSE Revision, Overseas Ministry
 * Studio, and Catholic Life Sanctuary — plugs cleanly into the generic WWWebucation shell
 * without modifying Lumina Player (`static/player/`) or the BSL Avatar (`src/components/bsl/`).
 *
 * To white-label or swap this sample pack for another school, ministry, or training portal:
 *   1. Clone `src/packs/st-josephs/` and provide your own `siteConfigManifest` (.ast/.json)
 *   2. Swap the pack registered in `src/packs/index.ts`
 */

import { resolvePackRouteView } from '../../packs/registry';
import type { ContentPack } from '../../packs/types';

const renderCatholicLife = () =>
  import('./pages/catholic-life').then((m) => resolvePackRouteView(m, 'renderCatholicLifePage'));
const renderRevisionSuite = () =>
  import('./pages/revision-suite').then((m) => resolvePackRouteView(m, 'renderRevisionSuitePage'));
const renderCurriculumStudio = () =>
  import('./pages/curriculum-studio').then((m) =>
    resolvePackRouteView(m, 'renderCurriculumStudioPage')
  );
const renderBlog = () =>
  import('./pages/blog').then((m) => resolvePackRouteView(m, 'renderBlogPage'));

export const ST_JOSEPHS_CONTENT_PACK: ContentPack = {
  id: 'st-josephs',
  name: "St Joseph's Curriculum Portal (Educational Sample Pack)",
  tagline: 'UK National Curriculum (EYFS–KS4) & Catholic Life Sanctuary reference sample set on Lumina Player.',
  version: '2.7.0',
  role: 'sample-pack',
  license: 'CC-BY-SA-4.0 / OGL v3.0',
  siteConfigManifest: 'manifests/site-config.ast',
  cartridgeCatalogManifest: 'manifests/cartridge-catalog.ast',
  defaultPreset: 'fractions',
  skinAliases: ['stjosephs', 'school', 'st-josephs'],
  quickSignWords: ['HELLO', 'SCIENCE', 'PRAY', 'CHURCH', 'WHAT', 'EQUAL'],
  capabilities: {
    curriculumSuites: true,
    faithSanctuary: true,
    overseasStudio: true,
  },
  routes: {
    // Catholic Life & Faith Sanctuary routes
    '/catholic-life': renderCatholicLife,
    '/church-tour': renderCatholicLife,
    '/altar': renderCatholicLife,
    '/altar-anatomy': renderCatholicLife,
    '/sanctuary': renderCatholicLife,
    '/latin-prayers': renderCatholicLife,
    '/latin-mass': renderCatholicLife,
    '/first-communion': renderCatholicLife,

    // UK National Curriculum & Subject Suites
    '/learning-zone': () =>
      import('./pages/learning-zone').then((m) => resolvePackRouteView(m, 'renderLearningZonePage')),
    '/practice-lab': () =>
      import('./pages/practice-lab').then((m) => resolvePackRouteView(m, 'renderPracticePage')),
    '/revision': renderRevisionSuite,
    '/exam-prep': renderRevisionSuite,
    '/flashcards': renderRevisionSuite,
    '/phonics': () =>
      import('./pages/phonics-suite').then((m) => resolvePackRouteView(m, 'renderPhonicsPage')),
    '/languages': () =>
      import('./pages/languages-suite').then((m) => resolvePackRouteView(m, 'renderLanguagesPage')),
    '/shakespeare': () =>
      import('./pages/shakespeare-theatre').then((m) =>
        resolvePackRouteView(m, 'renderShakespearePage')
      ),

    // Overseas Ministry Packs & Curriculum Authoring Studio
    '/curriculum-studio': renderCurriculumStudio,
    '/overseas-curriculums': renderCurriculumStudio,
    '/overseas-curriculum': renderCurriculumStudio,
    '/curriculum-import': renderCurriculumStudio,
    '/international': renderCurriculumStudio,

    // School News & Dispatches
    '/news': renderBlog,
    '/blog': renderBlog,
  },
};
