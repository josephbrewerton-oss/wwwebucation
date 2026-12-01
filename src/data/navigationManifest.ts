// src/data/navigationManifest.ts
/**
 * Canonical Navigation & Site Hierarchy Manifest
 * Single point of truth driving the persistent navbar, dropdowns, mobile drawer, and footer.
 * Organized capability-first (Engine & Authoring -> Pre-Loaded Curriculum Packs -> Governance).
 */

export interface NavRouteItem {
  id: string;
  path: string;
  label: string;
  icon: string;
  description?: string;
  badge?: string;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: string;
  color?: string;
  items: NavRouteItem[];
}

export const ENGINE_BUILD_ITEMS: NavRouteItem[] = [
  { id: 'simulators', path: 'player', label: 'Interactive Vector Player', icon: '▶', description: 'Run 67 pre-loaded .astb labs, simulations & readers offline' },
  { id: 'create-lesson', path: 'player?tool=create', label: 'Author & Remix (.ast)', icon: '✎', description: 'Draft pure-SVG cartridges with AI and hand-finish them' },
  { id: 'upgrade-swf', path: 'player?import=swf', label: 'Lift Legacy Flash (.swf)', icon: '⚡', description: 'Lift clean .swf assets to native .ast or run in pure SVG' },
  { id: 'curriculum-studio', path: 'curriculum-studio', label: 'Curriculum & Pack Studio', icon: '⧉', description: 'Package .astb cartridge bundles for offline distribution' },
  { id: 'overseas-curriculums', path: 'curriculum-studio?tab=overseas', label: 'Import Overseas Syllabus', icon: '🌐', description: 'Load Kenya, India, Ghana, Philippines, CSV or JSON syllabi' },
  { id: 'teacher-beacon', path: 'teacher-beacon', label: 'Classroom Beacon Sync', icon: '📡', description: 'Push live cartridges across pupil screens with zero internet' },
  { id: 'architecture-spec', path: 'player?preset=lumina-architecture', label: 'Engine Architecture (.ast)', icon: '◈', description: 'Interactive specification of the AST player & WASM pool' },
];

export const CURRICULUM_LAB_ITEMS: NavRouteItem[] = [
  { id: 'lessons', path: 'learning-zone', label: 'UK Lessons & Units', icon: '📖', description: 'National Curriculum units across Key Stages 1–4' },
  { id: 'constellation', path: 'learning-zone?tab=constellation', label: 'Topic Map', icon: '✦', description: 'Visual map linking school subjects and topics' },
  { id: 'practice-lab', path: 'practice-lab', label: 'Practice Lab Drills', icon: '✓', description: 'Diagnostic questions & misconception coaching' },
  { id: 'revision', path: 'revision', label: 'GCSE Exam & Flashcards', icon: '▤', description: 'AQA, Edexcel & OCR mark schemes, flashcards & spelling' },
  { id: 'phonics', path: 'phonics', label: 'Phonics & Decodable Readers', icon: 'Aa', description: 'Phases 2–5 sound mats & illustrated vector books' },
  { id: 'languages', path: 'languages', label: 'Languages & MFL', icon: '🗣️', description: 'Spanish, French, German & Latin verb wheels' },
  { id: 'shakespeare', path: 'shakespeare', label: 'Shakespeare Theatre', icon: '🎭', description: 'Interactive drama & textual annotations' },
  { id: 'profile', path: 'profile', label: 'Student Progress & Badges', icon: '★', description: 'On-device mastery tracking with zero cloud telemetry' },
];

export const CATHOLIC_SANCTUARY_ITEMS: NavRouteItem[] = [
  { id: 'catholic-overview', path: 'catholic-life', label: 'Sanctuary Overview', icon: '✝', description: 'Pre-loaded faith formation & liturgical pack' },
  { id: 'altar-anatomy', path: 'catholic-life?tab=altar-anatomy', label: 'High Altar Explorer', icon: '🕯', description: 'Interactive guide to sacred altar vessels & rubrics' },
  { id: 'church-tour', path: 'catholic-life?tab=church-tour', label: 'Church 3D Tour', icon: '🏛', description: 'Interactive walkthrough of Catholic sanctuary' },
  { id: 'latin-prayers', path: 'catholic-life?tab=latin-prayers', label: 'Latin Mass Prayers', icon: '📜', description: 'Ecclesiastical pronunciation & chants' },
  { id: 'mass-order', path: 'catholic-life?tab=mass', label: 'The Holy Mass', icon: '🍞', description: 'Step-by-step liturgy guide' },
  { id: 'first-communion', path: 'first-communion', label: 'First Holy Communion', icon: '🕊', description: 'Sacramental preparation pathway' },
];

export const SCHOOL_GOVERNANCE_ITEMS: NavRouteItem[] = [
  { id: 'licensing', path: 'licensing', label: 'School Licensing & Terms', icon: '⚖', description: 'Free school charter & open-source OGL/AGPLv3 terms' },
  { id: 'privacy', path: 'privacy', label: 'Pupil Privacy (Zero Cloud)', icon: '🛡', description: 'UK GDPR Art. 25 on-device privacy guarantees' },
  { id: 'child-safety', path: 'child-safety', label: 'Child Safety & KCSIE', icon: '🔒', description: 'Statutory safeguarding compliance' },
  { id: 'news', path: 'news', label: 'News & Releases', icon: '📰', description: 'Engine updates and new curriculum packs' },
  { id: 'settings', path: 'settings', label: 'Accessibility & Settings', icon: '⚙', description: 'Sensory preferences, BSL, Eco AI & offline storage' },
];

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'engine',
    label: 'Engine & Authoring',
    icon: '⚡',
    color: '#0284c7',
    items: ENGINE_BUILD_ITEMS,
  },
  {
    id: 'curriculum',
    label: 'Curriculum Packs',
    icon: '📚',
    color: '#0f766e',
    items: CURRICULUM_LAB_ITEMS,
  },
  {
    id: 'catholic',
    label: 'Catholic Sanctuary Pack',
    icon: '✝',
    color: '#b45309',
    items: CATHOLIC_SANCTUARY_ITEMS,
  },
  {
    id: 'school',
    label: 'Schools & Privacy',
    icon: '🛡',
    color: '#475569',
    items: SCHOOL_GOVERNANCE_ITEMS,
  },
];
