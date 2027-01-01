import './css/tokens.css';
import './css/custom.css';
import './css/accessibility-and-print.css';
import './css/mobile-ergonomics.css';
import './components/PersistentAppShell'; // Defines <app-shell>
import { initLocalStateStore, getLocalState } from './services/localStateStore';
import { initSiteConfigStore } from './services/siteConfigStore';
import { registerServiceWorker } from './registerServiceWorker';
import { isDataSaverActive, applyDataSaverToDOM } from './services/dataSaverStore';
import { registerDefaultContentPacks } from './packs';
import { initRouter } from './router';

async function bootstrapOfflinePortal(): Promise<void> {
  // 0. Register decoupled ContentPacks (Lumina Core + St Joseph's Educational Sample Pack)
  registerDefaultContentPacks();

  // 1. Hydrate core persisted state & declarative site config
  await initLocalStateStore().catch(() => {});
  await initSiteConfigStore().catch(() => {});
  if (getLocalState('stj_active_custom_curriculum_pack') || getLocalState('stj_custom_curriculum_packs_v1')) {
    void import('./surfaces/site/services/curriculumPackStore').then((m) => m.initCurriculumPackStore()).catch(() => {});
  }

  // 2. Initialize PWA Offline Engine & Low-Bandwidth Data Saver
  registerServiceWorker();
  applyDataSaverToDOM(isDataSaverActive());

  // 3. Mount native app-shell directly into #root
  const rootElement = document.getElementById('root');
  if (rootElement) {
    (window as any).__STJ_BOOT_OK?.();
    rootElement.innerHTML = `<app-shell></app-shell>`;
    // 4. Start native router to load the current page into #page-outlet
    initRouter();
  }
}

void bootstrapOfflinePortal();