// src/services/dbStore.ts
import { DomainManifest } from '../types/learning-ast';

const DB_NAME = 'EdgeLearningEngineDB';
const DB_VERSION = 9; // Version 9: Unified Reusable Asset Vault (assets_vault) for harvested shapes, audio patches, skills & clips

const STORE_MANIFESTS = 'manifests';
const STORE_PROGRESS = 'student_progress';
export const STORE_VIEWS = 'vfs_views';
const STORE_ADAPTERS = 'dynamic_adapters';
const STORE_AST_BANK = 'ast_bank';
const STORE_LESSONS = 'lessons';
export const STORE_CARTRIDGES_VAULT = 'cartridges_vault';
export const STORE_APP_STATE = 'app_state';
export const STORE_CURRICULUM_PACKS = 'curriculum_packs';
export const STORE_FS_HANDLES = 'fs_handles';
export const STORE_SWF_HEADERS = 'swf_headers';
export const STORE_ASSETS_VAULT = 'assets_vault';

export interface AppStateRecord {
  key: string;
  value: string;
  updatedAt: number;
}

export interface StudentRecord {
  cohortCode: string;
  challengeId: string;
  topicId: string;
  answeredAt: number;
  isCorrect: boolean;
  userAnswer: string;
  errorTag?: string;
  seedToken?: string;
  selectedCoordinate?: number;
  correctCoordinate?: number;
}

export interface VfsViewRecord {
  path: string;
  content: string;
  updatedAt: number;
}

export interface TopicAdapterRecord {
  topicKey: string;
  exemplarAST: string;
  curriculumGuardrails: string[];
  commonMisconceptions: string[];
  updatedAt: number;
}

export interface CachedASTRecord {
  id?: number;
  topicKey: string;
  rawAST: string;
  createdAt: number;
  lastAccessedAt?: number;
  accessCount?: number;
  isPinned?: boolean;
}

export interface CachedLessonRecord {
  key: string; // `${stage}_${subject}_${topic}`
  title: string;
  stage: string;
  subject: string;
  axiom: string;
  trap: string;
  hook: string;
  guidedStep: string;
  socraticCheck: string;
  fullText?: string;
  updatedAt: number;
  lastAccessedAt?: number;
  accessCount?: number;
  isPinned?: boolean;
}

/**
 * Permanent Core Syllabus Manifests & Question Banks Registry.
 * These are pinned permanently in IndexedDB storage and are 100% exempt from LRU eviction.
 */
export const PINNED_CORE_MANIFESTS = new Set<string>([
  'catalog',
  'catalog.json',
  'master-catalog',
  'school',
  'communion',
  'reconciliation',
  'first-reconciliation',
  'first-holy-communion',
  'order-of-the-mass',
  'sacrament-of-baptism',
  'sacrament-of-confirmation',
  'holy-trinity-creed',
  'paschal-mystery',
  'mary-and-rosary',
  'gcse-re-trinity',
  'catholic-social-teaching',
  'catholic-sources-of-authority',
  'catholic-eschatology',
  'uk_oak_core',
  'question_banks',
]);

/**
 * Returns true if the domain or key belongs to pinned core syllabus manifests or question banks.
 */
export function isCoreSyllabusPinned(keyOrDomain: string): boolean {
  if (!keyOrDomain) return false;
  const lower = keyOrDomain.toLowerCase().trim();
  if (PINNED_CORE_MANIFESTS.has(lower)) return true;
  for (const pinned of PINNED_CORE_MANIFESTS) {
    if (lower.includes(pinned)) return true;
  }
  return false;
}

export function openLocalDB(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not supported in this runtime environment.'));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn();
    };
    const timer = setTimeout(() => {
      finish(() => reject(new Error('IndexedDB open timed out (connection blocked).')));
    }, 2500);

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      const tx = request.transaction;

      // 1. Manifests Store
      if (!db.objectStoreNames.contains(STORE_MANIFESTS)) {
        db.createObjectStore(STORE_MANIFESTS, { keyPath: 'meta.domainId' });
      }

      // 2. Student Progress Store + Migration
      if (!db.objectStoreNames.contains(STORE_PROGRESS)) {
        const progStore = db.createObjectStore(STORE_PROGRESS, { autoIncrement: true });
        progStore.createIndex('cohortCode', 'cohortCode', { unique: false });
        progStore.createIndex('topicId', 'topicId', { unique: false });
      } else if (tx) {
        const progStore = tx.objectStore(STORE_PROGRESS);
        if (!progStore.indexNames.contains('topicId')) {
          progStore.createIndex('topicId', 'topicId', { unique: false });
        }
      }

      // 3. Declarative S-Expression Views Store (VFS)
      if (!db.objectStoreNames.contains(STORE_VIEWS)) {
        db.createObjectStore(STORE_VIEWS, { keyPath: 'path' });
      }

      // 4. Dynamic In-Context Adapters
      if (!db.objectStoreNames.contains(STORE_ADAPTERS)) {
        db.createObjectStore(STORE_ADAPTERS, { keyPath: 'topicKey' });
      }

      // 5. Verified AST Bank
      if (!db.objectStoreNames.contains(STORE_AST_BANK)) {
        const astStore = db.createObjectStore(STORE_AST_BANK, { autoIncrement: true, keyPath: 'id' });
        astStore.createIndex('topicKey', 'topicKey', { unique: false });
      }

      // 6. Cached Pedagogical Lessons & Logic Point Inflations
      if (!db.objectStoreNames.contains(STORE_LESSONS)) {
        db.createObjectStore(STORE_LESSONS, { keyPath: 'key' });
      }

      // 7. Decentralized Cartridge Vault (Zero-Disk Hot Expansion)
      if (!db.objectStoreNames.contains(STORE_CARTRIDGES_VAULT)) {
        const cartStore = db.createObjectStore(STORE_CARTRIDGES_VAULT, { keyPath: 'id' });
        cartStore.createIndex('category', 'category', { unique: false });
        cartStore.createIndex('stage', 'stage', { unique: false });
        cartStore.createIndex('source', 'source', { unique: false });
        cartStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      // 8. Unified Native App State Key-Value Store (Preferences, Profile, Configs)
      if (!db.objectStoreNames.contains(STORE_APP_STATE)) {
        db.createObjectStore(STORE_APP_STATE, { keyPath: 'key' });
      }

      // 9. Structured Offline Curriculum Packs Store
      if (!db.objectStoreNames.contains(STORE_CURRICULUM_PACKS)) {
        db.createObjectStore(STORE_CURRICULUM_PACKS, { keyPath: 'id' });
      }

      // 10. Nominated Local Build Directory Handles (File System Access API)
      if (!db.objectStoreNames.contains(STORE_FS_HANDLES)) {
        db.createObjectStore(STORE_FS_HANDLES, { keyPath: 'id' });
      }

      // 11. SWF Header & Tag Census Ledger (2-stage SWF -> AST Upgrade Index)
      if (!db.objectStoreNames.contains(STORE_SWF_HEADERS)) {
        const swfStore = db.createObjectStore(STORE_SWF_HEADERS, { keyPath: 'id' });
        swfStore.createIndex('verdict', 'verdict', { unique: false });
        swfStore.createIndex('swfVersion', 'swfVersion', { unique: false });
        swfStore.createIndex('upgradeStatus', 'upgradeStatus', { unique: false });
        swfStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      // 12. Unified Reusable Asset Vault (Harvested Shapes, Audio Patches, Skills & Clips)
      if (!db.objectStoreNames.contains(STORE_ASSETS_VAULT)) {
        const assetStore = db.createObjectStore(STORE_ASSETS_VAULT, { keyPath: 'id' });
        assetStore.createIndex('kind', 'kind', { unique: false });
        assetStore.createIndex('sha256', 'sha256', { unique: false });
        assetStore.createIndex('sourceId', 'sourceId', { unique: false });
        assetStore.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };

    request.onblocked = () => {
      console.warn('[dbStore] IndexedDB open blocked by another tab/iframe connection.');
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        try { db.close(); } catch {}
      };
      finish(() => resolve(db));
    };
    request.onerror = () => finish(() => reject(request.error));
  });
}

// Alias for backwards compatibility
export const getDB = openLocalDB;

// --- Unified IndexedDB App State Operations ---

export async function getAllAppStateRecords(): Promise<AppStateRecord[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_APP_STATE, 'readonly');
      const req = tx.objectStore(STORE_APP_STATE).getAll();
      req.onsuccess = () => resolve((req.result as AppStateRecord[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function putAppStateRecord(key: string, value: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_APP_STATE, 'readwrite');
      const req = tx.objectStore(STORE_APP_STATE).put({
        key,
        value,
        updatedAt: Date.now(),
      } satisfies AppStateRecord);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to write app state record:', err);
  }
}

export async function deleteAppStateRecord(key: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_APP_STATE, 'readwrite');
      const req = tx.objectStore(STORE_APP_STATE).delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to delete app state record:', err);
  }
}

// --- Native IndexedDB Curriculum Packs Operations ---

export async function getAllCurriculumPackRecords<T = Record<string, unknown>>(): Promise<T[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CURRICULUM_PACKS, 'readonly');
      const req = tx.objectStore(STORE_CURRICULUM_PACKS).getAll();
      req.onsuccess = () => resolve((req.result as T[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function putCurriculumPackRecord<T extends { id: string }>(pack: T): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CURRICULUM_PACKS, 'readwrite');
      const req = tx.objectStore(STORE_CURRICULUM_PACKS).put(pack);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to save curriculum pack:', err);
  }
}

export async function deleteCurriculumPackRecord(packId: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_CURRICULUM_PACKS, 'readwrite');
      const req = tx.objectStore(STORE_CURRICULUM_PACKS).delete(packId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to delete curriculum pack:', err);
  }
}

// --- Lesson Logic Inflation Operations ---

export async function getBufferedLesson(key: string): Promise<CachedLessonRecord | null> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_LESSONS, 'readonly');
      const store = tx.objectStore(STORE_LESSONS);
      const req = store.get(key);
      req.onsuccess = () => {
        const record = req.result as CachedLessonRecord | undefined;
        if (record) {
          // Touch LRU access timestamp asynchronously
          try {
            const touchTx = db.transaction(STORE_LESSONS, 'readwrite');
            touchTx.objectStore(STORE_LESSONS).put({
              ...record,
              lastAccessedAt: Date.now(),
              accessCount: (record.accessCount || 0) + 1,
            });
          } catch {}
          resolve(record);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    });
  } catch (err) {
    console.warn('[dbStore] Lesson cache lookup error:', err);
    return null;
  }
}

export async function putBufferedLesson(lesson: CachedLessonRecord): Promise<void> {
  try {
    const db = await openLocalDB();
    const updatedRecord: CachedLessonRecord = {
      ...lesson,
      updatedAt: lesson.updatedAt || Date.now(),
      lastAccessedAt: Date.now(),
      accessCount: (lesson.accessCount || 0) + 1,
      isPinned: lesson.isPinned || isCoreSyllabusPinned(lesson.key) || isCoreSyllabusPinned(lesson.subject),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_LESSONS, 'readwrite');
      const store = tx.objectStore(STORE_LESSONS);
      const req = store.put(updatedRecord);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    // Enforce LRU eviction asynchronously to protect storage quotas
    enforceStorageQuotaLRU().catch((err) => console.warn('[dbStore] LRU eviction error:', err));
  } catch (err) {
    console.warn('[dbStore] Lesson cache write error:', err);
  }
}

// --- Manifest Operations ---

export async function saveManifest(manifest: DomainManifest): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MANIFESTS, 'readwrite');
    const store = tx.objectStore(STORE_MANIFESTS);
    const req = store.put(manifest);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getManifest(domainId: string): Promise<DomainManifest | null> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MANIFESTS, 'readonly');
    const store = tx.objectStore(STORE_MANIFESTS);
    const req = store.get(domainId);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

// --- Progress & Diagnostic Operations ---

export async function logProgress(record: StudentRecord): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROGRESS, 'readwrite');
    const store = tx.objectStore(STORE_PROGRESS);
    const req = store.add(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getAllProgressRecords(): Promise<StudentRecord[]> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_PROGRESS, 'readonly');
      const store = tx.objectStore(STORE_PROGRESS);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StudentRecord[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to fetch progress records:', err);
    return [];
  }
}

export async function clearAllStudentProgress(): Promise<void> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PROGRESS, 'readwrite');
      const store = tx.objectStore(STORE_PROGRESS);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to clear progress store:', err);
  }
}

export async function getTuringDiagnosticSummary(topicId: string): Promise<{ accuracy: number; commonErrors: string[] }> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PROGRESS, 'readonly');
    const store = tx.objectStore(STORE_PROGRESS);
    const index = store.index('topicId');
    const req = index.getAll(topicId);

    req.onsuccess = () => {
      const records = (req.result as StudentRecord[]) || [];
      if (records.length === 0) {
        return resolve({ accuracy: 1.0, commonErrors: [] });
      }

      const correctCount = records.filter((r) => r.isCorrect).length;
      const errors = records
        .filter((r) => !r.isCorrect && r.errorTag)
        .map((r) => r.errorTag as string);

      resolve({
        accuracy: correctCount / records.length,
        commonErrors: Array.from(new Set(errors)),
      });
    };
    req.onerror = () => reject(req.error);
  });
}

// --- Dynamic In-Context Adapter Operations ---

export async function saveTopicAdapter(adapter: TopicAdapterRecord): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ADAPTERS, 'readwrite');
    const store = tx.objectStore(STORE_ADAPTERS);
    const req = store.put({ ...adapter, updatedAt: Date.now() });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getTopicAdapter(topicKey: string): Promise<TopicAdapterRecord | null> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_ADAPTERS, 'readonly');
    const store = tx.objectStore(STORE_ADAPTERS);
    const req = store.get(topicKey);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export const DEFAULT_TOPIC_ADAPTERS: TopicAdapterRecord[] = [
  {
    topicKey: 'science_atomic_structure',
    exemplarAST:
      '(:route "quiz:mcq" :scratchpad "Isotopes are atoms of the same element with different numbers of neutrons, giving them different mass numbers." :prompt "Why do different isotopes of the same element have different mass numbers?" :options (list "They have different numbers of neutrons" "They have different numbers of protons" "They have different numbers of electrons" "Their electrons have different masses") :hint "Consider which subatomic particle in the nucleus varies without altering atomic number." :answer-key 0)',
    curriculumGuardrails: [
      'Protons = positive (relative mass 1)',
      'Neutrons = neutral (relative mass 1)',
      'Electrons = negative (negligible mass / 1/1840)',
      'Isotopes differ ONLY in neutron count',
    ],
    commonMisconceptions: ['Thinking neutrons are massless', 'Confusing atomic number with mass number'],
    updatedAt: Date.now(),
  },
  {
    topicKey: 'physics_newtons_laws',
    exemplarAST:
      '(:route "quiz:mcq" :scratchpad "Newton\'s First Law states an object remains at constant velocity unless acted upon by a resultant force." :prompt "What happens to a moving spacecraft when all engine thrust stops in deep space?" :options (list "It continues moving at a constant velocity" "It gradually slows down to a stop" "It instantly halts" "It changes direction") :hint "Remember that no friction or resultant force opposes motion in deep space." :answer-key 0)',
    curriculumGuardrails: [
      'F = ma',
      'Objects keep moving at constant velocity unless resultant force acts',
      'Friction is absent in a vacuum',
    ],
    commonMisconceptions: ['Assuming force is required to maintain motion'],
    updatedAt: Date.now(),
  },
  {
    topicKey: 'spanish_regular_verbs',
    exemplarAST:
      '(:route "quiz:mcq" :scratchpad "In Spanish, the regular -ar verb stem in present tense takes -o for \'yo\', -as for \'tú\', -a for \'él/ella\', and -amos for \'nosotros\'. For \'hablar\' with \'nosotros\', stem \'habl-\' + \'-amos\' = \'hablamos\'." :prompt "Which is the correct present tense form of \'hablar\' for \'nosotros\'?" :options (list "hablamos" "hablan" "habláis" "hablas") :hint "Identify the first person plural (-amos) ending for regular -ar verbs." :answer-key 0)',
    curriculumGuardrails: [
      '-ar verbs: -o, -as, -a, -amos, -áis, -an',
      '-er verbs: -o, -es, -e, -emos, -éis, -en',
      '-ir verbs: -o, -es, -e, -imos, -ís, -en',
    ],
    commonMisconceptions: [
      'Confusing -ar ending (-amos) with -er ending (-emos)',
      'Mixing third person plural (-an) with first person plural (-amos)',
    ],
    updatedAt: Date.now(),
  },
];

export async function bootstrapTopicAdapters(): Promise<void> {
  const db = await openLocalDB();
  for (const adapter of DEFAULT_TOPIC_ADAPTERS) {
    const existing = await getTopicAdapter(adapter.topicKey);
    if (!existing) {
      await saveTopicAdapter(adapter);
    }
  }
}

// --- Verified Synthetic AST Bank & Buffer Operations ---

export async function saveVerifiedAST(topicKey: string, rawAST: string): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AST_BANK, 'readwrite');
    const store = tx.objectStore(STORE_AST_BANK);
    const req = store.add({
      topicKey,
      rawAST,
      createdAt: Date.now(),
      lastAccessedAt: Date.now(),
      accessCount: 1,
      isPinned: isCoreSyllabusPinned(topicKey),
    });
    req.onsuccess = () => {
      resolve();
      enforceStorageQuotaLRU().catch(() => {});
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getBufferedQuestion(topicKey: string, excludePrompt?: string): Promise<string | null> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      // 1. Open readwrite transaction so we can safely check and consume
      const tx = db.transaction(STORE_AST_BANK, 'readwrite');
      const store = tx.objectStore(STORE_AST_BANK);
      const index = store.index('topicKey');
      const req = index.getAll(topicKey);

      req.onsuccess = () => {
        const results = (req.result as CachedASTRecord[]) || [];
        if (results.length === 0) return resolve(null);

        // Find a candidate that does not match excludePrompt (if supplied)
        let chosen = results[0];
        if (excludePrompt && excludePrompt.trim()) {
          const normExclude = excludePrompt.trim().toLowerCase();
          const match = results.find((r) => !r.rawAST.toLowerCase().includes(normExclude));
          if (match) {
            chosen = match;
          } else {
            // All buffered items match the active question stem; don't delete them, allow fresh AI generation
            return resolve(null);
          }
        }

        // Consume chosen candidate so it's not served repeatedly back-to-back
        if (chosen.id !== undefined) {
          store.delete(chosen.id);
        }

        resolve(chosen.rawAST);
      };

      req.onerror = () => resolve(null);
    });
  } catch (err: any) {
    if (typeof indexedDB !== 'undefined') {
      console.warn('[dbStore] Buffer lookup error:', err);
    }
    return null;
  }
}

export async function checkAndReplenishBuffer(
  topicKey: string,
  minThreshold: number = 3,
  triggerWorker: (key: string) => Promise<void>
): Promise<void> {
  try {
    const db = await openLocalDB();
    const tx = db.transaction(STORE_AST_BANK, 'readonly');
    const store = tx.objectStore(STORE_AST_BANK);
    const index = store.index('topicKey');
    const countReq = index.count(topicKey);

    countReq.onsuccess = () => {
      if (countReq.result < minThreshold) {
        triggerWorker(topicKey).catch(console.error);
      }
    };
  } catch (err) {
    console.warn('[dbStore] Buffer check error:', err);
  }
}

export async function getRandomCachedAST(topicKey: string): Promise<string | null> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_AST_BANK, 'readonly');
    const store = tx.objectStore(STORE_AST_BANK);
    const index = store.index('topicKey');
    const req = index.getAll(topicKey);

    req.onsuccess = () => {
      const results = (req.result as CachedASTRecord[]) || [];
      if (results.length === 0) return resolve(null);
      const randomItem = results[Math.floor(Math.random() * results.length)];
      resolve(randomItem.rawAST);
    };
    req.onerror = () => reject(req.error);
  });
}

// --- VFS S-Expression View Operations ---

export async function saveVfsView(path: string, content: string): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIEWS, 'readwrite');
    const store = tx.objectStore(STORE_VIEWS);
    const record: VfsViewRecord = {
      path,
      content,
      updatedAt: Date.now(),
    };
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getVfsView(path: string): Promise<string | null> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_VIEWS, 'readonly');
    const store = tx.objectStore(STORE_VIEWS);
    const req = store.get(path);
    req.onsuccess = () => {
      resolve(req.result ? (req.result as VfsViewRecord).content : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function bootstrapVfsViews(defaultViews: Record<string, string>): Promise<void> {
  for (const [path, content] of Object.entries(defaultViews)) {
    const existing = await getVfsView(path);
    if (!existing) {
      await saveVfsView(path, content);
    }
  }
}

// --- Storage Management & LRU Eviction ---

export interface StorageQuotaLRUMetrics {
  usageBytes: number;
  quotaBytes: number;
  usagePercent: number;
  totalLessonTraces: number;
  totalAstBankItems: number;
  pinnedManifestsCount: number;
  evictedLessonTraces: number;
  evictedAstItems: number;
  lastEvictionTime: number;
}

let globalEvictionMetrics: StorageQuotaLRUMetrics = {
  usageBytes: 0,
  quotaBytes: 0,
  usagePercent: 0,
  totalLessonTraces: 0,
  totalAstBankItems: 0,
  pinnedManifestsCount: PINNED_CORE_MANIFESTS.size,
  evictedLessonTraces: 0,
  evictedAstItems: 0,
  lastEvictionTime: 0,
};

export const MAX_UNPINNED_LESSON_TRACES = 35;
export const TARGET_UNPINNED_LESSON_TRACES = 25;
export const MAX_UNPINNED_AST_ITEMS = 60;
export const TARGET_UNPINNED_AST_ITEMS = 40;

/**
 * Executes LRU (Least Recently Used) eviction on unpinned generated lesson traces
 * while permanently preserving core syllabus manifests (catalog.json, question banks, Oak modules).
 */
export async function enforceStorageQuotaLRU(): Promise<StorageQuotaLRUMetrics> {
  try {
    const db = await openLocalDB();

    // 1. Storage Quota Inspection via StorageManager API
    let usageBytes = 0;
    let quotaBytes = 0;
    let usagePercent = 0;

    if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
      try {
        const estimate = await navigator.storage.estimate();
        usageBytes = estimate.usage || 0;
        quotaBytes = estimate.quota || 0;
        if (quotaBytes > 0) {
          usagePercent = Math.round((usageBytes / quotaBytes) * 100);
        }
      } catch {}
    }

    let newlyEvictedLessons = 0;
    let newlyEvictedAst = 0;

    // 2. Scan and prune unpinned generated lesson traces (STORE_LESSONS)
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_LESSONS, 'readwrite');
      const store = tx.objectStore(STORE_LESSONS);
      const req = store.getAll();

      req.onsuccess = () => {
        const lessons = (req.result as CachedLessonRecord[]) || [];
        globalEvictionMetrics.totalLessonTraces = lessons.length;

        // Strictly separate unpinned vs permanently pinned lessons
        const unpinned = lessons.filter(
          (l) => !l.isPinned && !isCoreSyllabusPinned(l.key) && !isCoreSyllabusPinned(l.subject)
        );

        const shouldEvict = unpinned.length > MAX_UNPINNED_LESSON_TRACES || usagePercent > 75;
        if (shouldEvict && unpinned.length > TARGET_UNPINNED_LESSON_TRACES) {
          // Sort ascending by lastAccessedAt (oldest accessed first)
          unpinned.sort((a, b) => {
            const timeA = a.lastAccessedAt || a.updatedAt || 0;
            const timeB = b.lastAccessedAt || b.updatedAt || 0;
            return timeA - timeB;
          });

          const excessCount = unpinned.length - TARGET_UNPINNED_LESSON_TRACES;
          const toEvict = unpinned.slice(0, excessCount);

          for (const item of toEvict) {
            store.delete(item.key);
            newlyEvictedLessons++;
          }
          console.log(
            `[Storage Quota LRU] Evicted ${newlyEvictedLessons} generated lesson traces (preserved ${
              lessons.length - unpinned.length
            } pinned manifests).`
          );
        }
        resolve();
      };
      req.onerror = () => resolve();
    });

    // 3. Scan and prune unpinned ephemeral synthetic AST question bank items (STORE_AST_BANK)
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_AST_BANK, 'readwrite');
      const store = tx.objectStore(STORE_AST_BANK);
      const req = store.getAll();

      req.onsuccess = () => {
        const astItems = (req.result as CachedASTRecord[]) || [];
        globalEvictionMetrics.totalAstBankItems = astItems.length;

        const unpinned = astItems.filter(
          (item) => !item.isPinned && !isCoreSyllabusPinned(item.topicKey)
        );

        if (unpinned.length > MAX_UNPINNED_AST_ITEMS || usagePercent > 75) {
          unpinned.sort((a, b) => {
            const timeA = a.lastAccessedAt || a.createdAt || 0;
            const timeB = b.lastAccessedAt || b.createdAt || 0;
            return timeA - timeB;
          });

          const excessCount = unpinned.length - TARGET_UNPINNED_AST_ITEMS;
          const toEvict = unpinned.slice(0, Math.max(0, excessCount));

          for (const item of toEvict) {
            if (item.id !== undefined) {
              store.delete(item.id);
              newlyEvictedAst++;
            }
          }
        }
        resolve();
      };
      req.onerror = () => resolve();
    });

    // 4. Count permanently pinned manifests
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_MANIFESTS, 'readonly');
      const store = tx.objectStore(STORE_MANIFESTS);
      const countReq = store.count();
      countReq.onsuccess = () => {
        globalEvictionMetrics.pinnedManifestsCount = Math.max(
          countReq.result,
          PINNED_CORE_MANIFESTS.size
        );
        resolve();
      };
      countReq.onerror = () => resolve();
    });

    globalEvictionMetrics = {
      ...globalEvictionMetrics,
      usageBytes,
      quotaBytes,
      usagePercent,
      evictedLessonTraces: globalEvictionMetrics.evictedLessonTraces + newlyEvictedLessons,
      evictedAstItems: globalEvictionMetrics.evictedAstItems + newlyEvictedAst,
      lastEvictionTime: Date.now(),
    };

    return globalEvictionMetrics;
  } catch (err) {
    console.warn('[Storage Quota LRU] Error enforcing quota:', err);
    return globalEvictionMetrics;
  }
}

/**
 * Diagnostic accessor for storage quota and LRU eviction status
 */
export async function getStorageQuotaMetrics(): Promise<StorageQuotaLRUMetrics> {
  try {
    return await enforceStorageQuotaLRU();
  } catch {
    return globalEvictionMetrics;
  }
}

export async function purgeInactiveManifests(
  activeDomainId: string,
  preservedDomains: string[] = ['school', 'communion']
): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MANIFESTS, 'readwrite');
    const store = tx.objectStore(STORE_MANIFESTS);
    const keysReq = store.getAllKeys();

    keysReq.onsuccess = () => {
      const keys = keysReq.result as string[];
      keys.forEach((key) => {
        // PERMANENT PINNING: Never delete core syllabus manifests or question banks
        if (
          key !== activeDomainId &&
          !preservedDomains.includes(key) &&
          !isCoreSyllabusPinned(key)
        ) {
          store.delete(key);
          console.log(`🧹 Ephemeral Cache Purge: Cleared unpinned manifest [${key}] from local IndexedDB`);
        }
      });
      resolve();
    };

    keysReq.onerror = () => reject(keysReq.error);
  });
}

// =========================================================================
// DECENTRALIZED CARTRIDGE VAULT OPERATIONS (IndexedDB Zero-Disk Expansion)
// =========================================================================

export interface VaultCartridgeRecord {
  id: string;
  title: string;
  stage: string;
  category: string;
  type?: 'Sim' | 'Slide' | 'App';
  desc: string;
  icon: string;
  source: 'builtin' | 'user' | 'imported';
  svgMarkup?: string;
  astSource?: string;
  svgFile?: string;
  astFile?: string;
  author?: string;
  version?: string;
  seal?: string;
  invariants?: string[];
  createdAt?: number;
  updatedAt?: number;
  compressedBytes?: number;
}

/**
 * Persists an expanded cartridge into the local IndexedDB vault.
 * Once stored, this cartridge runs completely offline with ZERO network downloads.
 */
export async function putVaultCartridge(cartridge: VaultCartridgeRecord): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readwrite');
    const store = tx.objectStore(STORE_CARTRIDGES_VAULT);
    const req = store.put({
      ...cartridge,
      updatedAt: cartridge.updatedAt || Date.now(),
    });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Retrieves a single expanded cartridge from IndexedDB vault by canonical ID
 */
export async function getVaultCartridge(id: string): Promise<VaultCartridgeRecord | null> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readonly');
      const store = tx.objectStore(STORE_CARTRIDGES_VAULT);
      const req = store.get(id);
      req.onsuccess = () => resolve((req.result as VaultCartridgeRecord) || null);
      req.onerror = () => resolve(null);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to retrieve vault cartridge:', err);
    return null;
  }
}

/**
 * Retrieves all expanded cartridges currently in the IndexedDB vault
 */
export async function getAllVaultCartridges(): Promise<VaultCartridgeRecord[]> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readonly');
      const store = tx.objectStore(STORE_CARTRIDGES_VAULT);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as VaultCartridgeRecord[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to get all vault cartridges:', err);
    return [];
  }
}

/**
 * Removes a cartridge from the IndexedDB vault
 */
export async function deleteVaultCartridge(id: string): Promise<void> {
  const db = await openLocalDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readwrite');
    const store = tx.objectStore(STORE_CARTRIDGES_VAULT);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

/**
 * Returns total count of cartridges cached offline in the IndexedDB vault
 */
export async function countVaultCartridges(): Promise<number> {
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_CARTRIDGES_VAULT, 'readonly');
      const store = tx.objectStore(STORE_CARTRIDGES_VAULT);
      const req = store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}

/**
 * Checks whether a cartridge is already expanded in the IndexedDB vault
 */
export async function hasVaultCartridge(id: string): Promise<boolean> {
  const found = await getVaultCartridge(id);
  return found !== null;
}

// =========================================================================
// NOMINATED LOCAL DIRECTORY HANDLE PERSISTENCE (File System Access API)
// =========================================================================

export interface StoredDirectoryHandleRecord {
  id: string;
  name: string;
  handle: any; // FileSystemDirectoryHandle (structured-cloneable in IndexedDB)
  updatedAt: number;
}

export async function saveDirectoryHandleRecord(
  id: string,
  name: string,
  handle: any
): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await openLocalDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FS_HANDLES, 'readwrite');
    const req = tx.objectStore(STORE_FS_HANDLES).put({
      id,
      name,
      handle,
      updatedAt: Date.now(),
    } satisfies StoredDirectoryHandleRecord);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getDirectoryHandleRecord(
  id: string = 'local-build-folder'
): Promise<StoredDirectoryHandleRecord | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_FS_HANDLES, 'readonly');
      const req = tx.objectStore(STORE_FS_HANDLES).get(id);
      req.onsuccess = () => resolve((req.result as StoredDirectoryHandleRecord) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteDirectoryHandleRecord(
  id: string = 'local-build-folder'
): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FS_HANDLES, 'readwrite');
      const req = tx.objectStore(STORE_FS_HANDLES).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to remove fs handle:', err);
  }
}

// =========================================================================
// SWF HEADER & CENTRIFUGE LEDGER (2-Stage SWF -> AST Upgrade Index)
// =========================================================================

export interface SwfFileAttributesFlags {
  useDirectBlit: boolean;
  useGpu: boolean;
  hasMetadata: boolean;
  actionScript3: boolean;
  useNetwork: boolean;
}

export interface SwfTagCensusSummary {
  totalTags: number;
  configTags: number;
  assetTags: number;
  codeTags: number;
  displayTags: number;
  unknownTags: number;
  tagHistogram: Record<number, number>;
  unsupportedTagIds: number[];
  binaryDataTagCount: number;
  binaryDataBytes: number;
  abcTagCount: number;
  abcTotalBytes: number;
  doActionTagCount: number;
  shapeTagCount: number;
  morphShapeTagCount: number;
  spriteTagCount: number;
  buttonTagCount: number;
  textTagCount: number;
  fontTagCount: number;
  bitmapTagCount: number;
  soundTagCount: number;
  videoTagCount: number;
  videoStreams?: Array<{
    characterId: number;
    numFrames: number;
    width: number;
    height: number;
    codecId: number;
    codecName: string;
    frameTagCount: number;
    totalVideoBytes: number;
    estimatedDurationSec: number;
  }>;
}

export type SwfUpgradeStatus = 'indexed' | 'transpiled' | 'distilled-native' | 'rejected';

export type SwfRuntimeVerdict = 'untested' | 'playable' | 'degraded' | 'cannot-play';

export interface SwfRuntimeHealthReport {
  vm: 'avm1' | 'avm2';
  verdict: SwfRuntimeVerdict;
  reasons: string[];
  framesElapsed: number;
  visibleNodes: number;
  svgNodeCount?: number;
  peakSvgNodes?: number;
  avgFrameMs?: number;
  p95FrameMs?: number;
  unhandledOpcodes: string[];
  missingApis: string[];
  externalCalls: string[];
  runtimeErrors: string[];
  scriptThrottled: boolean;
  stalledPreloader: boolean;
  checkedAt: number;
}

export interface SwfHeaderIndexRecord {
  id: string;
  fileName: string;
  contentHash: string;
  signature: 'FWS' | 'CWS' | 'ZWS' | 'UNKNOWN';
  swfVersion: number;
  compressedBytes: number;
  uncompressedBytes: number;
  width: number;
  height: number;
  frameRate: number;
  frameCount: number;
  backgroundColor?: string;
  fileAttributes?: SwfFileAttributesFlags;
  scriptLimits?: { maxRecursionDepth: number; scriptTimeoutSeconds: number };
  documentClass?: string;
  symbolClassCount: number;
  exportCount: number;
  executionModel: 'avm2-abc' | 'avm1-bytecode' | 'hybrid' | 'static-vector';
  tagCensus: SwfTagCensusSummary;
  verdict: 'signal' | 'suspect' | 'reject-low-value';
  signalReasons: string[];
  suspectReasons: string[];
  sludgeReasons: string[];
  externalDependencyHits: string[];
  sponsorSignalHits: string[];
  recommendedAction: 'upgrade-native-ast' | 'run-live-vm' | 'inspect-suspect' | 'reject-sludge';
  parserSchemaVersion: number;
  upgradeStatus: SwfUpgradeStatus;
  runtimeHealth?: SwfRuntimeHealthReport;
  vaultCartridgeId?: string;
  nativeCartridgeId?: string;
  indexedAt: number;
  updatedAt: number;
}

export async function putSwfHeaderRecord(record: SwfHeaderIndexRecord): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SWF_HEADERS, 'readwrite');
      const req = tx.objectStore(STORE_SWF_HEADERS).put({
        ...record,
        updatedAt: record.updatedAt || Date.now(),
      });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to persist SWF header record:', err);
  }
}

export async function getSwfHeaderRecord(id: string): Promise<SwfHeaderIndexRecord | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_SWF_HEADERS, 'readonly');
      const req = tx.objectStore(STORE_SWF_HEADERS).get(id);
      req.onsuccess = () => resolve((req.result as SwfHeaderIndexRecord) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function getAllSwfHeaderRecords(): Promise<SwfHeaderIndexRecord[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_SWF_HEADERS, 'readonly');
      const req = tx.objectStore(STORE_SWF_HEADERS).getAll();
      req.onsuccess = () => {
        const rows = (req.result as SwfHeaderIndexRecord[]) || [];
        rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function updateSwfHeaderUpgradeStatus(
  id: string,
  patch: Partial<
    Pick<
      SwfHeaderIndexRecord,
      | 'upgradeStatus'
      | 'vaultCartridgeId'
      | 'nativeCartridgeId'
      | 'verdict'
      | 'signalReasons'
      | 'suspectReasons'
      | 'sludgeReasons'
      | 'externalDependencyHits'
      | 'sponsorSignalHits'
      | 'recommendedAction'
      | 'parserSchemaVersion'
      | 'runtimeHealth'
    >
  >
): Promise<SwfHeaderIndexRecord | null> {
  if (typeof indexedDB === 'undefined') return null;
  try {
    const existing = await getSwfHeaderRecord(id);
    if (!existing) return null;
    const updated: SwfHeaderIndexRecord = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    };
    await putSwfHeaderRecord(updated);
    return updated;
  } catch {
    return null;
  }
}

export async function deleteSwfHeaderRecord(id: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SWF_HEADERS, 'readwrite');
      const req = tx.objectStore(STORE_SWF_HEADERS).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to delete SWF header record:', err);
  }
}

// =========================================================================
// UNIFIED REUSABLE ASSET VAULT (Shapes, Audio Patches, Skills & Clips)
// =========================================================================

export type VaultAssetKind = 'shape' | 'sound' | 'skill' | 'clip';

export interface VaultAssetRecord {
  id: string;
  kind: VaultAssetKind;
  label?: string;
  sha256: string;
  payload: string;
  defsMarkup?: string;
  viewBox?: string;
  deps?: string[];
  bytes: number;
  sourceId?: string;
  tags?: string[];
  createdAt?: number;
  updatedAt?: number;
}

export async function putVaultAsset(asset: VaultAssetRecord): Promise<void> {
  if (typeof indexedDB === 'undefined' || !asset || !asset.id) return;
  const db = await openLocalDB();
  const now = Date.now();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ASSETS_VAULT, 'readwrite');
    const req = tx.objectStore(STORE_ASSETS_VAULT).put({
      ...asset,
      createdAt: asset.createdAt || now,
      updatedAt: asset.updatedAt || now,
    });
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function getVaultAsset(id: string): Promise<VaultAssetRecord | null> {
  if (typeof indexedDB === 'undefined' || !id) return null;
  try {
    const cleanId = id.startsWith('vault:') ? id.slice(6) : id;
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS_VAULT, 'readonly');
      const req = tx.objectStore(STORE_ASSETS_VAULT).get(cleanId);
      req.onsuccess = () => resolve((req.result as VaultAssetRecord) || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function getAllVaultAssets(kind?: VaultAssetKind): Promise<VaultAssetRecord[]> {
  if (typeof indexedDB === 'undefined') return [];
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS_VAULT, 'readonly');
      const store = tx.objectStore(STORE_ASSETS_VAULT);
      const req = kind ? store.index('kind').getAll(kind) : store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as VaultAssetRecord[]) || [];
        rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        resolve(rows);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function deleteVaultAsset(id: string): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  try {
    const cleanId = id.startsWith('vault:') ? id.slice(6) : id;
    const db = await openLocalDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS_VAULT, 'readwrite');
      const req = tx.objectStore(STORE_ASSETS_VAULT).delete(cleanId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[dbStore] Failed to delete vault asset:', err);
  }
}

export async function countVaultAssets(kind?: VaultAssetKind): Promise<number> {
  if (typeof indexedDB === 'undefined') return 0;
  try {
    const db = await openLocalDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_ASSETS_VAULT, 'readonly');
      const store = tx.objectStore(STORE_ASSETS_VAULT);
      const req = kind ? store.index('kind').count(kind) : store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => resolve(0);
    });
  } catch {
    return 0;
  }
}


