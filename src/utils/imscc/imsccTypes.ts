// src/utils/imscc/imsccTypes.ts
/**
 * IMS Common Cartridge (.imscc) Importer — Strict TypeScript Contracts
 *
 * Offline, AGPLv3-compatible sidecar module types for lifting IMS Common Cartridge
 * (CC 1.1 / 1.2 / 1.3) ZIP archives into typed Lumina AST nodes and deterministic
 * Pure-SVG stage frames.
 *
 * Provenance & Licensing Boundary:
 *   - This lifter codebase is AGPL-3.0-or-later (WWWebucation / Lumina).
 *   - Third-party course payloads inside an imported .imscc archive retain their own
 *     copyright / Creative Commons / OER licences; the lifter never strips or re-licenses
 *     source metadata and records licence/rights strings verbatim in `ImsccLicenseProvenance`.
 */

// ============================================================================
// 1. IMS MANIFEST GRAPH TYPES (imsmanifest.xml & nested sub-manifests)
// ============================================================================

export type ImsccResourceKind =
  | 'webcontent'
  | 'qti-1.2'
  | 'qti-2.x'
  | 'lti-link'
  | 'web-link'
  | 'discussion-topic'
  | 'assignment'
  | 'associated-content'
  | 'submanifest'
  | 'unknown';

export interface ImsccLicenseProvenance {
  /** Raw rights / licence description parsed from LOM/CC metadata, if present */
  sourceRightsText?: string;
  /** Detected SPDX-like or CC licence URI/token (e.g. "CC-BY-4.0", "All Rights Reserved", "Unknown") */
  detectedLicense: string;
  /** True when the archive contained no explicit rights/licence metadata */
  licenseMissing: boolean;
  /** Explicit legal boundary note distinguishing AGPLv3 lifter code from third-party course content */
  caveat: string;
}

export interface ImsccMetadata {
  schema?: string;
  schemaVersion?: string;
  title: string;
  description?: string;
  language: string;
  authors: string[];
  keywords: string[];
  license: ImsccLicenseProvenance;
}

export interface ImsccDependency {
  identifierRef: string;
}

export interface ImsccResourceFile {
  /** Normalized POSIX path inside the archive (relative to archive root) */
  path: string;
  /** Original raw href attribute as authored in imsmanifest.xml */
  rawHref: string;
}

export interface ImsccResource {
  identifier: string;
  /** Manifest identifier that declared this resource (supports nested manifests) */
  manifestId: string;
  /** Raw IMS resource type attribute (e.g. "webcontent", "imsqti_xmlv1p2/imscc_xmlv1p1/assessment") */
  rawType: string;
  /** Normalized resource kind used by the lifter */
  kind: ImsccResourceKind;
  /** Resolved primary href normalized to archive-root POSIX path, if any */
  href?: string;
  /** Original raw href attribute for provenance */
  rawHref?: string;
  /** Base path of the manifest declaring this resource ("" for root manifest) */
  xmlBase: string;
  /** Optional IMS/Canvas intendeduse attribute (e.g. "syllabus") */
  intendedUse?: string;
  files: ImsccResourceFile[];
  dependencies: ImsccDependency[];
}

export interface ImsccOrgItem {
  identifier: string;
  manifestId: string;
  title: string;
  /** True when the <item> authored an explicit <title> child (false for untitled wrappers like Canvas LearningModules) */
  hasExplicitTitle?: boolean;
  identifierRef?: string;
  isVisible: boolean;
  parameters?: string;
  children: ImsccOrgItem[];
}

export interface ImsccOrganization {
  identifier: string;
  manifestId: string;
  structure?: string;
  title: string;
  items: ImsccOrgItem[];
}

export interface ImsccManifest {
  identifier: string;
  /** Archive-relative path to this manifest file (e.g. "imsmanifest.xml") */
  sourcePath: string;
  xmlBase: string;
  metadata: ImsccMetadata;
  defaultOrganizationId?: string;
  organizations: ImsccOrganization[];
  resources: ImsccResource[];
  subManifests: ImsccManifest[];
}

// ============================================================================
// 2. PROVENANCE, BSL / ACCESSIBILITY HOOKS & TYPED AST NODES
// ============================================================================

export interface ImsccProvenance {
  manifestId: string;
  organizationId?: string;
  itemId?: string;
  resourceId?: string;
  /** Original normalized archive path (or external URL for stubbed links) */
  sourcePath: string;
  /** Original raw href/path string before normalization, when different */
  rawHref?: string;
}

/**
 * Non-mutating BSL / Makaton / Accessibility annotation metadata attached optionally
 * to any lifted AST node without altering course hierarchy or semantic content.
 */
export interface ImsccBslGlossHook {
  /** Candidate uppercase BSL/Makaton gloss tokens (e.g. ["ATOM", "ENERGY", "WATER"]) */
  glossTokens: string[];
  /** Optional lexicon entry IDs supplied by an external resolver */
  lexiconIds?: string[];
  /** Concise plain-language summary suitable for TTS / in-vision BSL subtitle pacing */
  spokenSummary: string;
  /** Optional descriptive alt text or screen-reader cue */
  ariaLabel?: string;
}

/** Caller-provided pure hook for attaching BSL/accessibility metadata without mutating structure */
export type ImsccBslGlossAnnotator = (
  text: string,
  nodeKind: ImsccAstNode['kind'],
  provenance: ImsccProvenance
) => ImsccBslGlossHook | undefined;

export interface ImsccBaseNode {
  id: string;
  provenance: ImsccProvenance;
  bsl?: ImsccBslGlossHook;
}

export interface ImsccHeadingNode extends ImsccBaseNode {
  kind: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

export interface ImsccParagraphNode extends ImsccBaseNode {
  kind: 'paragraph';
  text: string;
}

export interface ImsccListNode extends ImsccBaseNode {
  kind: 'list';
  ordered: boolean;
  items: string[];
}

export interface ImsccCalloutNode extends ImsccBaseNode {
  kind: 'callout';
  tone: 'note' | 'quote' | 'warning' | 'tip';
  title?: string;
  text: string;
}

export interface ImsccTableNode extends ImsccBaseNode {
  kind: 'table';
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface ImsccSvgDiagramNode extends ImsccBaseNode {
  kind: 'svg-diagram';
  title: string;
  /** Sanitized inline pure-SVG markup (zero scripts/event-handlers/foreignObject) */
  sanitizedSvg: string;
  /** True if sanitizer stripped any disallowed elements or attributes */
  sanitizedModified: boolean;
  strippedFeatures: string[];
}

export interface ImsccRasterImageNode extends ImsccBaseNode {
  kind: 'raster-image';
  assetId: string;
  alt: string;
  mimeType: string;
  byteLength: number;
}

export type ImsccQtiDialect = 'qti-1.2' | 'qti-2.1' | 'qti-2.2' | 'unknown';
export type ImsccQuestionKind = 'mcq' | 'true-false' | 'short-answer' | 'cloze' | 'unsupported';

export interface ImsccCheckpointOption {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback?: string;
}

export interface ImsccCheckpointNode extends ImsccBaseNode {
  kind: 'checkpoint';
  qtiDialect: ImsccQtiDialect;
  questionKind: ImsccQuestionKind;
  prompt: string;
  options: ImsccCheckpointOption[];
  /** Accepted case-insensitive text answers for short-answer / cloze items */
  acceptedAnswers: string[];
  generalFeedback?: string;
  /** True whenever vendor extensions, multi-select/essay/matching, or incomplete scoring keys need human review */
  needsReview: boolean;
  reviewReasons: string[];
}

export interface ImsccRawHtmlFallbackNode extends ImsccBaseNode {
  kind: 'raw-html-fallback';
  reason: string;
  /** Plain-text excerpt safely extracted for offline display */
  textExcerpt: string;
  /** Bounded sanitized audit snippet (max 2048 chars, stripped of executable tags) */
  auditHtmlExcerpt: string;
}

export interface ImsccExternalLinkStubNode extends ImsccBaseNode {
  kind: 'external-link';
  title: string;
  targetUrl: string;
  airgapNote: string;
}

export interface ImsccMissingRemoteResourceStubNode extends ImsccBaseNode {
  kind: 'missing-remote-resource';
  title: string;
  remoteUrl: string;
  mediaContext: 'image' | 'embed' | 'iframe' | 'resource' | 'svg-href';
  airgapNote: string;
}

export interface ImsccLtiLaunchStubNode extends ImsccBaseNode {
  kind: 'lti-launch';
  title: string;
  launchUrl?: string;
  vendorCode?: string;
  customParams: Record<string, string>;
  airgapNote: string;
}

export interface ImsccSectionNode extends ImsccBaseNode {
  kind: 'section';
  title: string;
  children: ImsccContentNode[];
}

export type ImsccContentNode =
  | ImsccSectionNode
  | ImsccHeadingNode
  | ImsccParagraphNode
  | ImsccListNode
  | ImsccCalloutNode
  | ImsccTableNode
  | ImsccSvgDiagramNode
  | ImsccRasterImageNode
  | ImsccCheckpointNode
  | ImsccRawHtmlFallbackNode
  | ImsccExternalLinkStubNode
  | ImsccMissingRemoteResourceStubNode
  | ImsccLtiLaunchStubNode;

export interface ImsccLessonNode extends ImsccBaseNode {
  kind: 'lesson';
  title: string;
  resourceKind: ImsccResourceKind;
  children: ImsccContentNode[];
}

export interface ImsccModuleNode extends ImsccBaseNode {
  kind: 'module';
  title: string;
  lessons: ImsccLessonNode[];
  subModules: ImsccModuleNode[];
}

export type ImsccAstNode = ImsccModuleNode | ImsccLessonNode | ImsccContentNode;

// ============================================================================
// 3. PACKAGED ASSETS, SVG STAGE FRAMES & LIFT REPORT
// ============================================================================

export interface ImsccPackagedAsset {
  assetId: string;
  archivePath: string;
  mimeType: string;
  byteLength: number;
  /** Base64 data payload for offline self-contained bundling (capped per asset for low-RAM safety) */
  base64Data?: string;
  /** True when the asset exceeded the inline byte cap and was metadata-referenced only */
  deferredLargeAsset: boolean;
}

export interface ImsccSvgStageFrame {
  frameIndex: number;
  frameId: string;
  moduleTitle: string;
  lessonTitle: string;
  frameKind: 'lesson' | 'diagram' | 'table' | 'checkpoint' | 'stub' | 'summary';
  /** Deterministic SVG fragment rendered inside the 800x480 Lumina stage */
  svgGroupMarkup: string;
  spokenText: string;
  provenance: ImsccProvenance;
  bsl?: ImsccBslGlossHook;
}

export type ImsccWarningSeverity = 'info' | 'warning' | 'error';

export type ImsccWarningCode =
  | 'DUPLICATE_IDENTIFIER'
  | 'BROKEN_RESOURCE_REF'
  | 'ORPHAN_RESOURCE'
  | 'MISSING_ARCHIVE_FILE'
  | 'PATH_TRAVERSAL_BLOCKED'
  | 'XXE_DECLARATION_STRIPPED'
  | 'SVG_SANITIZED'
  | 'EXTERNAL_LINK_STUBBED'
  | 'LTI_LAUNCH_STUBBED'
  | 'MISSING_REMOTE_ASSET'
  | 'QTI_NEEDS_REVIEW'
  | 'RAW_HTML_FALLBACK'
  | 'LICENSE_METADATA_MISSING'
  | 'UNSUPPORTED_RESOURCE_TYPE'
  | 'NESTED_MANIFEST_MERGED'
  | 'TRUNCATED_CONTENT';

export interface ImsccLiftWarning {
  code: ImsccWarningCode;
  severity: ImsccWarningSeverity;
  message: string;
  manifestId?: string;
  resourceId?: string;
  sourcePath?: string;
}

export interface ImsccLiftStats {
  manifestsParsed: number;
  nestedManifestsMerged: number;
  modulesLifted: number;
  lessonsLifted: number;
  sectionsLifted: number;
  checkpointsLifted: number;
  checkpointsNeedingReview: number;
  svgDiagramsInlined: number;
  rasterAssetsPackaged: number;
  tablesLifted: number;
  calloutsLifted: number;
  rawHtmlFallbacks: number;
  externalLinksStubbed: number;
  ltiLaunchesStubbed: number;
  missingRemoteAssets: number;
  brokenResourceRefs: number;
  orphanResources: number;
  duplicateIdentifiers: number;
  sanitizationEvents: number;
  stageFramesEmitted: number;
}

export interface ImsccLiftReport {
  sourceFileName: string;
  courseTitle: string;
  language: string;
  schemaVersion: string;
  license: ImsccLicenseProvenance;
  stats: ImsccLiftStats;
  /** Ratio of referenced course items lifted cleanly without stubs/errors (0..100) */
  cleanCoveragePct: number;
  /** Explicit QTI items flagged for educator review */
  qtiReviewQueue: Array<{
    checkpointId: string;
    promptExcerpt: string;
    qtiDialect: ImsccQtiDialect;
    questionKind: ImsccQuestionKind;
    reasons: string[];
    sourcePath: string;
  }>;
  /** Explicit list of orphan resources present in manifest but unreferenced by any organization item */
  orphanResourceIds: string[];
  /** Explicit list of item identifierrefs that resolved to no resource */
  brokenResourceRefs: Array<{ itemId: string; identifierRef: string; manifestId: string }>;
  warnings: ImsccLiftWarning[];
}

export interface ImsccLiftOptions {
  /** Original archive filename (used for fallback title & report provenance) */
  fileName?: string;
  /** Maximum number of SVG stage frames emitted into the Lumina cartridge (default 64) */
  maxStageFrames?: number;
  /** Maximum byte size for base64-inlining a raster asset (default 256 KiB) */
  maxInlineRasterBytes?: number;
  /** Optional pure BSL/accessibility gloss annotator; defaults to lightweight deterministic keyword extractor */
  bslAnnotator?: ImsccBslGlossAnnotator;
  /** Disable automatic BSL gloss hook population if caller wants bare AST nodes */
  disableDefaultBslHooks?: boolean;
}

export interface LiftedImsccCourse {
  manifest: ImsccManifest;
  modules: ImsccModuleNode[];
  stageFrames: ImsccSvgStageFrame[];
  packagedAssets: ImsccPackagedAsset[];
  report: ImsccLiftReport;
}

// ============================================================================
// 4. LUMINA CARTRIDGE BUILDER OUTPUT CONTRACT
// ============================================================================

export interface BuiltImsccCartridge {
  id: string;
  title: string;
  author: string;
  language: string;
  frameCount: number;
  checkpointCount: number;
  truncated: boolean;
  /** Typed course AST graph (preserved alongside compiled S-Expression for programmatic consumers) */
  course: LiftedImsccCourse;
  /** Complete 800x480 deterministic Pure-SVG stage document */
  svgMarkup: string;
  /** Zero-JS declarative Lumina S-Expression cartridge source */
  astSource: string;
  /** Structured lift, provenance, QTI review, and airgap compliance report */
  report: ImsccLiftReport;
}
