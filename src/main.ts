import './css/custom.css';
import './components/PersistentAppShell'; // Defines <app-shell>
import { initLocalStateStore } from './services/localStateStore';
import { initCurriculumPackStore } from './services/curriculumPackStore';
import { initSiteConfigStore } from './services/siteConfigStore';
import { registerServiceWorker } from './registerServiceWorker';
import { isDataSaverActive, applyDataSaverToDOM } from './services/dataSaverStore';
import { initRouter } from './router';

async function bootstrapOfflinePortal(): Promise<void> {
  // 1. Hydrate all persisted state, custom packs & declarative JSON site config
  await Promise.allSettled([
    initLocalStateStore(),
    initCurriculumPackStore(),
  ]);
  await initSiteConfigStore().catch(() => {});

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