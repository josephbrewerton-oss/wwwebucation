// src/utils/imscc/imsccAstBuilder.ts
/**
 * Offline, AGPLv3-Compatible IMS Common Cartridge (.imscc) Manifest Parser,
 * Course Tree Lifter, Pure-SVG Stage Frame Renderer, & Lumina AST Compiler.
 *
 * Architecture:
 *   - Deterministic sidecar module strictly separate from `.astb` bytecode compilation
 *     and official release checksum registries.
 *   - Zero external npm dependencies (native Web `DecompressionStream('deflate-raw')`
 *     with `node:zlib` fallback; deterministic single-pass XML/HTML/SVG tokenizer).
 *   - Zero network calls, zero LMS emulation, zero telemetry.
 *
 * Licence & Provenance Boundary:
 *   - This lifter module is licensed under AGPL-3.0-or-later (WWWebucation / Lumina).
 *   - Imported .imscc archives frequently contain third-party CC-BY, CC-BY-SA, OER,
 *     or All-Rights-Reserved publisher materials. Original LOM/CC rights strings,
 *     manifest IDs, and archive paths are preserved verbatim without re-licensing.
 */

import { escapeSvgText, sanitizeId } from '../../surfaces/player/services/customCartridgeFactory';
import {
  type ContentLiftContext,
  liftHtmlToAstNodes,
  liftLtiDescriptor,
  liftQtiXmlToCheckpoints,
  liftWebLinkDescriptor,
} from './imsccContentLifter';
import type {
  BuiltImsccCartridge,
  ImsccBslGlossAnnotator,
  ImsccBslGlossHook,
  ImsccCalloutNode,
  ImsccCheckpointNode,
  ImsccContentNode,
  ImsccLessonNode,
  ImsccLicenseProvenance,
  ImsccLiftOptions,
  ImsccLiftReport,
  ImsccLiftStats,
  ImsccLiftWarning,
  ImsccManifest,
  ImsccMetadata,
  ImsccModuleNode,
  ImsccOrganization,
  ImsccOrgItem,
  ImsccPackagedAsset,
  ImsccProvenance,
  ImsccResource,
  ImsccResourceKind,
  ImsccSvgDiagramNode,
  ImsccSvgStageFrame,
  ImsccTableNode,
  LiftedImsccCourse,
} from './imsccTypes';
import {
  type ImsccZipArchive,
  type XmlElementNode,
  classifyUrl,
  detectXxeDeclarations,
  getAttr,
  getChildElements,
  getDescendantElements,
  getElementText,
  getFirstChildElement,
  normalizeArchivePath,
  parseImsccZipDirectory,
  parseXmlTree,
  readImsccZipEntryText,
  resolveArchiveRelativePath,
  sanitizeSvgMarkup,
} from './imsccXmlZip';

const DEFAULT_MAX_STAGE_FRAMES = 64;
const DEFAULT_MAX_INLINE_RASTER_BYTES = 256 * 1024;
const LICENSE_CAVEAT =
  'Lumina IMSCC lifter code is AGPL-3.0-or-later. Third-party course content inside this archive retains its original copyright/OER/Creative Commons licence; verify rights before redistribution.';

// ============================================================================
// 1. PURE HELPERS: RESOURCE CLASSIFICATION, LICENCE PROVENANCE & BSL HOOKS
// ============================================================================

export function classifyImsccResourceKind(rawType: string, href?: string): ImsccResourceKind {
  const t = rawType.toLowerCase();
  const h = (href || '').toLowerCase();

  if (t.includes('imsbasiclti') || t.includes('imslti') || t.includes('blti')) return 'lti-link';
  if (t.includes('imswl') || t.includes('weblink')) return 'web-link';
  if (t.includes('imsqti_xmlv2') || t.includes('imsqti_item_xmlv2') || t.includes('imsqti_test_xmlv2')) {
    return 'qti-2.x';
  }
  if (t.includes('imsqti') || t.includes('qti')) return 'qti-1.2';
  if (t.includes('imsdt') || t.includes('discussion')) return 'discussion-topic';
  if (t.includes('assignment')) return 'assignment';
  if (t.includes('associatedcontent')) return 'associated-content';
  if (t.includes('imscp') || h.endsWith('imsmanifest.xml')) return 'submanifest';
  if (t.includes('webcontent') || /\.(x?html?|htm|svg)$/i.test(h)) return 'webcontent';
  return 'unknown';
}

export function extractLicenseProvenance(metadataEl: XmlElementNode | undefined): ImsccLicenseProvenance {
  if (!metadataEl) {
    return {
      detectedLicense: 'Unknown (no rights metadata)',
      licenseMissing: true,
      caveat: LICENSE_CAVEAT,
    };
  }
  const rightsEl = getDescendantElements(metadataEl, 'rights')[0];
  const rawRights = rightsEl ? getElementText(rightsEl) : '';
  const copyrightFlag = getElementText(getDescendantElements(metadataEl, 'copyrightandotherrestrictions')[0]);
  const combined = [rawRights, copyrightFlag].filter(Boolean).join(' · ').trim();

  if (!combined) {
    return {
      detectedLicense: 'Unknown (no rights metadata)',
      licenseMissing: true,
      caveat: LICENSE_CAVEAT,
    };
  }

  const ccMatch = combined.match(/cc[\s-]*by(?:[\s-]*(?:sa|nc|nd))?(?:[\s-]*[0-9.]+)?/i);
  const cc0Match = /\b(?:cc0|public\s+domain)\b/i.test(combined);
  const detectedLicense = ccMatch
    ? ccMatch[0].toUpperCase().replace(/\s+/g, '-')
    : cc0Match
      ? 'CC0 / Public Domain'
      : /all\s+rights\s+reserved/i.test(combined)
        ? 'All Rights Reserved'
        : combined.slice(0, 80);

  return {
    sourceRightsText: combined.slice(0, 320),
    detectedLicense,
    licenseMissing: false,
    caveat: LICENSE_CAVEAT,
  };
}

const BSL_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'have', 'will',
  'are', 'was', 'were', 'been', 'being', 'about', 'what', 'when', 'where', 'which',
  'there', 'their', 'they', 'then', 'than', 'also', 'each', 'more', 'most', 'some',
  'such', 'only', 'very', 'just', 'over', 'after', 'before', 'between', 'through',
]);

/**
 * Deterministic, non-mutating default BSL/accessibility gloss hook.
 * Extracts concise uppercase gloss keywords and a short spoken summary without
 * altering any AST structure or importing heavy lexicon tables.
 */
export const defaultBslGlossAnnotator: ImsccBslGlossAnnotator = (
  text: string,
  nodeKind
): ImsccBslGlossHook | undefined => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return undefined;
  const words = clean
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !BSL_STOP_WORDS.has(w.toLowerCase()));

  const glossTokens: string[] = [];
  for (const w of words) {
    const up = w.toUpperCase();
    if (!glossTokens.includes(up)) glossTokens.push(up);
    if (glossTokens.length >= 8) break;
  }

  return {
    glossTokens,
    spokenSummary: clean.slice(0, 220),
    ariaLabel: `${nodeKind}: ${clean.slice(0, 96)}`,
  };
};

// ============================================================================
// 2. MANIFEST PARSER (ROOT + NESTED SUB-MANIFESTS)
// ============================================================================

function parseManifestMetadata(
  manifestEl: XmlElementNode,
  fallbackTitle: string
): ImsccMetadata {
  const metaEl = getFirstChildElement(manifestEl, 'metadata');
  const schema = getElementText(metaEl ? getFirstChildElement(metaEl, 'schema') : undefined) || undefined;
  const schemaVersion =
    getElementText(metaEl ? getFirstChildElement(metaEl, 'schemaversion') : undefined) || undefined;

  const generalEl = metaEl ? getDescendantElements(metaEl, 'general')[0] : undefined;
  const titleEl = generalEl ? getDescendantElements(generalEl, 'title')[0] : undefined;
  const descEl = generalEl ? getDescendantElements(generalEl, 'description')[0] : undefined;
  const langEl = generalEl ? getDescendantElements(generalEl, 'language')[0] : undefined;

  const title = getElementText(titleEl) || fallbackTitle;
  const description = getElementText(descEl) || undefined;
  const language = (getElementText(langEl) || 'en').slice(0, 16);

  const keywords: string[] = [];
  if (generalEl) {
    for (const kw of getDescendantElements(generalEl, 'keyword')) {
      const t = getElementText(kw);
      if (t) keywords.push(t);
    }
  }

  const authors: string[] = [];
  if (metaEl) {
    for (const ent of getDescendantElements(metaEl, 'entity')) {
      const raw = getElementText(ent);
      const fnMatch = raw.match(/FN:([^\r\n;]+)/i);
      const cleanAuthor = (fnMatch ? fnMatch[1] : raw).trim();
      if (cleanAuthor && !authors.includes(cleanAuthor)) authors.push(cleanAuthor);
    }
  }

  return {
    schema,
    schemaVersion,
    title,
    description,
    language,
    authors,
    keywords,
    license: extractLicenseProvenance(metaEl),
  };
}

function parseOrgItem(
  itemEl: XmlElementNode,
  manifestId: string,
  seenItemIds: Set<string>,
  warnings: ImsccLiftWarning[],
  sourcePath: string
): ImsccOrgItem {
  const rawId = getAttr(itemEl, 'identifier') || `item_${seenItemIds.size + 1}`;
  let identifier = rawId;
  if (seenItemIds.has(rawId)) {
    let suffix = 2;
    while (seenItemIds.has(`${rawId}__dup${suffix}`)) suffix++;
    identifier = `${rawId}__dup${suffix}`;
    warnings.push({
      code: 'DUPLICATE_IDENTIFIER',
      severity: 'warning',
      message: `Duplicate organization <item> identifier "${rawId}" in manifest "${manifestId}"; disambiguated as "${identifier}".`,
      manifestId,
      sourcePath,
    });
  }
  seenItemIds.add(identifier);

  const title = getElementText(getFirstChildElement(itemEl, 'title')) || identifier;
  const identifierRef = getAttr(itemEl, 'identifierref') || undefined;
  const isVisibleAttr = getAttr(itemEl, 'isvisible').toLowerCase();
  const isVisible = isVisibleAttr !== 'false';
  const parameters = getAttr(itemEl, 'parameters') || undefined;
  const children = getChildElements(itemEl, 'item').map((child) =>
    parseOrgItem(child, manifestId, seenItemIds, warnings, sourcePath)
  );

  return {
    identifier,
    manifestId,
    title,
    identifierRef,
    isVisible,
    parameters,
    children,
  };
}

function parseManifestElement(
  manifestEl: XmlElementNode,
  sourcePath: string,
  parentXmlBase: string,
  fallbackTitle: string,
  seenOrgIds: Set<string>,
  seenItemIds: Set<string>,
  seenResIds: Set<string>,
  warnings: ImsccLiftWarning[]
): ImsccManifest {
  const manifestId = getAttr(manifestEl, 'identifier') || `manifest_${sourcePath}`;
  const ownBase = getAttr(manifestEl, 'xml:base', 'base');
  const xmlBase = ownBase
    ? resolveArchiveRelativePath(sourcePath, ownBase, parentXmlBase).path
    : parentXmlBase;

  const metadata = parseManifestMetadata(manifestEl, fallbackTitle);
  const orgsContainer = getFirstChildElement(manifestEl, 'organizations');
  const defaultOrganizationId = orgsContainer ? getAttr(orgsContainer, 'default') || undefined : undefined;

  const organizations: ImsccOrganization[] = [];
  if (orgsContainer) {
    for (const orgEl of getChildElements(orgsContainer, 'organization')) {
      const rawOrgId = getAttr(orgEl, 'identifier') || `org_${organizations.length + 1}`;
      let orgId = rawOrgId;
      if (seenOrgIds.has(rawOrgId)) {
        let suffix = 2;
        while (seenOrgIds.has(`${rawOrgId}__dup${suffix}`)) suffix++;
        orgId = `${rawOrgId}__dup${suffix}`;
        warnings.push({
          code: 'DUPLICATE_IDENTIFIER',
          severity: 'warning',
          message: `Duplicate <organization> identifier "${rawOrgId}" in manifest "${manifestId}"; disambiguated as "${orgId}".`,
          manifestId,
          sourcePath,
        });
      }
      seenOrgIds.add(orgId);

      const orgTitle = getElementText(getFirstChildElement(orgEl, 'title')) || metadata.title;
      const items = getChildElements(orgEl, 'item').map((it) =>
        parseOrgItem(it, manifestId, seenItemIds, warnings, sourcePath)
      );
      organizations.push({
        identifier: orgId,
        manifestId,
        structure: getAttr(orgEl, 'structure') || undefined,
        title: orgTitle,
        items,
      });
    }
  }

  const resources: ImsccResource[] = [];
  const resContainer = getFirstChildElement(manifestEl, 'resources');
  if (resContainer) {
    const resContainerBase = getAttr(resContainer, 'xml:base', 'base');
    for (const resEl of getChildElements(resContainer, 'resource')) {
      const rawResId = getAttr(resEl, 'identifier') || `res_${resources.length + 1}`;
      let resId = rawResId;
      if (seenResIds.has(rawResId)) {
        let suffix = 2;
        while (seenResIds.has(`${rawResId}__dup${suffix}`)) suffix++;
        resId = `${rawResId}__dup${suffix}`;
        warnings.push({
          code: 'DUPLICATE_IDENTIFIER',
          severity: 'warning',
          message: `Duplicate <resource> identifier "${rawResId}" in manifest "${manifestId}"; first declaration wins for lookups, duplicate recorded as "${resId}".`,
          manifestId,
          resourceId: rawResId,
          sourcePath,
        });
      }
      seenResIds.add(resId);

      const rawType = getAttr(resEl, 'type') || 'unknown';
      const resBase = getAttr(resEl, 'xml:base', 'base') || resContainerBase;
      const combinedBase = [xmlBase, resBase].filter(Boolean).join('/');
      const rawHref = getAttr(resEl, 'href') || undefined;
      let resolvedHref: string | undefined;

      if (rawHref) {
        if (classifyUrl(rawHref) === 'remote-http') {
          resolvedHref = rawHref;
        } else {
          const r = resolveArchiveRelativePath(sourcePath, rawHref, combinedBase);
          if (r.escapedRoot) {
            warnings.push({
              code: 'PATH_TRAVERSAL_BLOCKED',
              severity: 'error',
              message: `Blocked path traversal href "${rawHref}" on resource "${resId}".`,
              manifestId,
              resourceId: resId,
              sourcePath,
            });
          } else {
            resolvedHref = r.path;
          }
        }
      }

      const files: ImsccResource['files'] = [];
      for (const fEl of getChildElements(resEl, 'file')) {
        const fRaw = getAttr(fEl, 'href');
        if (!fRaw) continue;
        const r = resolveArchiveRelativePath(sourcePath, fRaw, combinedBase);
        if (r.escapedRoot) {
          warnings.push({
            code: 'PATH_TRAVERSAL_BLOCKED',
            severity: 'error',
            message: `Blocked path traversal <file href="${fRaw}"> on resource "${resId}".`,
            manifestId,
            resourceId: resId,
            sourcePath,
          });
          continue;
        }
        files.push({ path: r.path, rawHref: fRaw });
      }

      // If resource omitted primary href, fall back to first declared <file>
      if (!resolvedHref && files.length > 0) {
        resolvedHref = files[0].path;
      }

      const dependencies = getChildElements(resEl, 'dependency')
        .map((d) => ({ identifierRef: getAttr(d, 'identifierref') }))
        .filter((d) => Boolean(d.identifierRef));

      resources.push({
        identifier: resId,
        manifestId,
        rawType,
        kind: classifyImsccResourceKind(rawType, resolvedHref),
        href: resolvedHref,
        rawHref,
        xmlBase: combinedBase,
        files,
        dependencies,
      });
    }
  }

  // Inline nested <manifest> children
  const subManifests: ImsccManifest[] = [];
  for (const childManifestEl of getChildElements(manifestEl, 'manifest')) {
    const sub = parseManifestElement(
      childManifestEl,
      sourcePath,
      xmlBase,
      fallbackTitle,
      seenOrgIds,
      seenItemIds,
      seenResIds,
      warnings
    );
    subManifests.push(sub);
    warnings.push({
      code: 'NESTED_MANIFEST_MERGED',
      severity: 'info',
      message: `Merged inline nested sub-manifest "${sub.identifier}" from "${sourcePath}".`,
      manifestId: sub.identifier,
      sourcePath,
    });
  }

  return {
    identifier: manifestId,
    sourcePath,
    xmlBase,
    metadata,
    defaultOrganizationId,
    organizations,
    resources,
    subManifests,
  };
}

/**
 * Pure manifest XML parser supporting nested `<manifest>` elements, duplicate ID
 * detection, path normalization, and XXE declaration warnings.
 */
export function parseImsccManifestXml(
  manifestXml: string,
  sourcePath = 'imsmanifest.xml',
  fallbackTitle = 'Imported Course',
  warnings: ImsccLiftWarning[] = [],
  sharedSeen?: { orgIds: Set<string>; itemIds: Set<string>; resIds: Set<string> }
): ImsccManifest {
  for (const xxe of detectXxeDeclarations(manifestXml)) {
    warnings.push({
      code: 'XXE_DECLARATION_STRIPPED',
      severity: 'warning',
      message: `${xxe} in "${sourcePath}".`,
      sourcePath,
    });
  }

  const doc = parseXmlTree(manifestXml, 'xml');
  const manifestEl = getDescendantElements(doc, 'manifest')[0];
  if (!manifestEl) {
    throw new Error(`Invalid IMSCC manifest "${sourcePath}": missing root <manifest> element.`);
  }

  const seen = sharedSeen || {
    orgIds: new Set<string>(),
    itemIds: new Set<string>(),
    resIds: new Set<string>(),
  };

  return parseManifestElement(
    manifestEl,
    sourcePath,
    '',
    fallbackTitle,
    seen.orgIds,
    seen.itemIds,
    seen.resIds,
    warnings
  );
}

/**
 * Flattens resources across a root manifest and all nested sub-manifests.
 * First declaration wins on duplicate identifier collisions (warnings already emitted).
 */
export function collectManifestResources(manifest: ImsccManifest): {
  resourceMap: Map<string, ImsccResource>;
  allResources: ImsccResource[];
  manifestCount: number;
  nestedCount: number;
} {
  const resourceMap = new Map<string, ImsccResource>();
  const allResources: ImsccResource[] = [];
  let manifestCount = 0;
  let nestedCount = 0;

  const walk = (m: ImsccManifest, isNested: boolean) => {
    manifestCount++;
    if (isNested) nestedCount++;
    for (const r of m.resources) {
      allResources.push(r);
      if (!resourceMap.has(r.identifier)) {
        resourceMap.set(r.identifier, r);
      }
    }
    for (const sub of m.subManifests) {
      walk(sub, true);
    }
  };
  walk(manifest, false);
  return { resourceMap, allResources, manifestCount, nestedCount };
}

// ============================================================================
// 3. COURSE TREE LIFTER (MODULES, LESSONS, ORPHAN & BROKEN-REF DETECTION)
// ============================================================================

async function loadExternalSubManifests(
  manifest: ImsccManifest,
  archive: ImsccZipArchive,
  warnings: ImsccLiftWarning[],
  seen: { orgIds: Set<string>; itemIds: Set<string>; resIds: Set<string> },
  visitedPaths: Set<string>
): Promise<void> {
  // 1. Check resources marked as submanifest or pointing to another imsmanifest.xml
  for (const res of manifest.resources) {
    if (res.kind === 'submanifest' && res.href && !visitedPaths.has(res.href.toLowerCase())) {
      const subXml = await readImsccZipEntryText(archive, res.href);
      if (subXml) {
        visitedPaths.add(res.href.toLowerCase());
        const sub = parseImsccManifestXml(subXml, res.href, manifest.metadata.title, warnings, seen);
        manifest.subManifests.push(sub);
        warnings.push({
          code: 'NESTED_MANIFEST_MERGED',
          severity: 'info',
          message: `Loaded referenced sub-manifest "${sub.identifier}" from "${res.href}".`,
          manifestId: sub.identifier,
          resourceId: res.identifier,
          sourcePath: res.href,
        });
        await loadExternalSubManifests(sub, archive, warnings, seen, visitedPaths);
      }
    }
  }
  // 2. Also discover any unreferenced nested `*/imsmanifest.xml` inside subdirectories
  for (const entry of archive.entries.values()) {
    const lower = entry.name.toLowerCase();
    if (lower !== 'imsmanifest.xml' && lower.endsWith('/imsmanifest.xml') && !visitedPaths.has(lower)) {
      const subXml = await readImsccZipEntryText(archive, entry.name);
      if (subXml) {
        visitedPaths.add(lower);
        const sub = parseImsccManifestXml(subXml, entry.name, manifest.metadata.title, warnings, seen);
        manifest.subManifests.push(sub);
        warnings.push({
          code: 'NESTED_MANIFEST_MERGED',
          severity: 'info',
          message: `Discovered nested sub-manifest "${sub.identifier}" at "${entry.name}".`,
          manifestId: sub.identifier,
          sourcePath: entry.name,
        });
      }
    }
  }
}

async function liftResourceToContentNodes(
  res: ImsccResource,
  itemTitle: string,
  organizationId: string,
  itemId: string,
  ctx: ContentLiftContext
): Promise<ImsccContentNode[]> {
  const provenance: ImsccProvenance = {
    manifestId: res.manifestId,
    organizationId,
    itemId,
    resourceId: res.identifier,
    sourcePath: res.href || `(resource:${res.identifier})`,
    rawHref: res.rawHref,
  };

  // Remote direct URL resource -> external-link stub
  if (res.href && classifyUrl(res.href) === 'remote-http') {
    ctx.warnings.push({
      code: 'EXTERNAL_LINK_STUBBED',
      severity: 'info',
      message: `Resource "${res.identifier}" points directly to remote URL "${res.href}"; emitted external-link stub.`,
      manifestId: res.manifestId,
      resourceId: res.identifier,
      sourcePath: res.href,
    });
    return [
      {
        id: ctx.nextNodeId('ext-res'),
        kind: 'external-link',
        title: itemTitle,
        targetUrl: res.href,
        airgapNote: 'External web resource requires internet access and is stubbed for offline honesty.',
        provenance,
      },
    ];
  }

  if (!res.href) {
    ctx.warnings.push({
      code: 'MISSING_ARCHIVE_FILE',
      severity: 'warning',
      message: `Resource "${res.identifier}" (${res.rawType}) declares no href or <file> entry.`,
      manifestId: res.manifestId,
      resourceId: res.identifier,
    });
    return [];
  }

  const textContent = await readImsccZipEntryText(ctx.archive, res.href);
  if (textContent === null) {
    ctx.warnings.push({
      code: 'MISSING_ARCHIVE_FILE',
      severity: 'error',
      message: `Resource "${res.identifier}" references missing archive file "${res.href}".`,
      manifestId: res.manifestId,
      resourceId: res.identifier,
      sourcePath: res.href,
    });
    return [
      {
        id: ctx.nextNodeId('missing-file'),
        kind: 'missing-remote-resource',
        title: itemTitle,
        remoteUrl: res.href,
        mediaContext: 'resource',
        airgapNote: `Declared archive file "${res.href}" was not present inside the .imscc ZIP package.`,
        provenance,
      },
    ];
  }

  if (res.kind === 'lti-link') {
    return [liftLtiDescriptor(textContent, itemTitle, provenance, ctx)];
  }
  if (res.kind === 'web-link') {
    return [liftWebLinkDescriptor(textContent, itemTitle, provenance, ctx)];
  }
  if (res.kind === 'qti-1.2' || res.kind === 'qti-2.x') {
    return liftQtiXmlToCheckpoints(textContent, provenance, ctx);
  }
  if (res.href.toLowerCase().endsWith('.svg')) {
    const san = sanitizeSvgMarkup(textContent);
    if (san.modified) {
      ctx.warnings.push({
        code: 'SVG_SANITIZED',
        severity: 'warning',
        message: `Sanitized standalone SVG "${res.href}" (stripped: ${san.strippedFeatures.join(', ')}).`,
        manifestId: res.manifestId,
        resourceId: res.identifier,
        sourcePath: res.href,
      });
    }
    return [
      {
        id: ctx.nextNodeId('svg'),
        kind: 'svg-diagram',
        title: itemTitle,
        sanitizedSvg: san.sanitizedSvg,
        sanitizedModified: san.modified,
        strippedFeatures: san.strippedFeatures,
        provenance,
        bsl: ctx.bslAnnotator?.(itemTitle, 'svg-diagram', provenance),
      },
    ];
  }

  if (res.kind === 'discussion-topic' || res.kind === 'assignment') {
    const doc = parseXmlTree(textContent, 'xml');
    const title = getElementText(getDescendantElements(doc, 'title')[0]) || itemTitle;
    const textEl = getDescendantElements(doc, 'text')[0];
    const innerText = getElementText(textEl);
    if (innerText && /<[a-z]/i.test(innerText)) {
      return liftHtmlToAstNodes(innerText, provenance, ctx);
    }
    return [
      {
        id: ctx.nextNodeId('callout'),
        kind: 'callout',
        tone: 'note',
        title,
        text: innerText || `${res.kind} (${res.href})`,
        provenance,
        bsl: ctx.bslAnnotator?.(`${title}. ${innerText}`, 'callout', provenance),
      },
    ];
  }

  if (res.kind === 'webcontent' || /\.(x?html?|htm)$/i.test(res.href)) {
    return liftHtmlToAstNodes(textContent, provenance, ctx);
  }

  ctx.warnings.push({
    code: 'UNSUPPORTED_RESOURCE_TYPE',
    severity: 'warning',
    message: `Unsupported resource type "${res.rawType}" ("${res.href}") recorded as offline audit note.`,
    manifestId: res.manifestId,
    resourceId: res.identifier,
    sourcePath: res.href,
  });
  return [
    {
      id: ctx.nextNodeId('raw-res'),
      kind: 'raw-html-fallback',
      reason: `Unsupported IMSCC resource type "${res.rawType}"`,
      textExcerpt: `${itemTitle} (${res.href})`,
      auditHtmlExcerpt: stripScriptTags(textContent.slice(0, 512)),
      provenance,
    },
  ];
}

function stripScriptTags(input: string): string {
  let previous: string;
  let current = input;
  do {
    previous = current;
    current = current.replace(/<script\b[\s\S]*?<\/script\s*(?:[^>"']|"[^"]*"|'[^']*')*>/gi, '');
  } while (current !== previous);
  return current;
}

// ============================================================================
// 4. DETERMINISTIC PURE-SVG STAGE FRAME RENDERER (800x480)
// ============================================================================

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) {
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars) : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function renderTableFrameSvg(table: ImsccTableNode, moduleTitle: string, lessonTitle: string): string {
  const cols = Math.max(1, Math.min(5, table.headers.length || (table.rows[0]?.length ?? 1)));
  const colW = Math.floor(624 / cols);
  const caption = escapeSvgText((table.caption || lessonTitle).slice(0, 58));
  const parts: string[] = [
    `      <text x="86" y="106" fill="#0369a1" font-size="11.5" font-weight="800" font-family="system-ui, sans-serif">${escapeSvgText(moduleTitle.slice(0, 44))} · TABLE</text>`,
    `      <text x="86" y="128" fill="#0f172a" font-size="15" font-weight="800" font-family="system-ui, sans-serif">${caption}</text>`,
  ];
  let y = 144;
  if (table.headers.length > 0) {
    parts.push(`      <rect x="86" y="${y}" width="${colW * cols}" height="30" rx="4" fill="#0f172a"/>`);
    for (let c = 0; c < cols; c++) {
      const lbl = escapeSvgText((table.headers[c] || '').slice(0, Math.max(8, Math.floor(colW / 7))));
      parts.push(
        `      <text x="${94 + c * colW}" y="${y + 20}" fill="#f8fafc" font-size="12" font-weight="700" font-family="system-ui, sans-serif">${lbl}</text>`
      );
    }
    y += 32;
  }
  const visibleRows = table.rows.slice(0, 7);
  visibleRows.forEach((row, rIdx) => {
    const fill = rIdx % 2 === 0 ? '#f8fafc' : '#e2e8f0';
    parts.push(`      <rect x="86" y="${y}" width="${colW * cols}" height="28" fill="${fill}" stroke="#cbd5e1" stroke-width="0.8"/>`);
    for (let c = 0; c < cols; c++) {
      const cell = escapeSvgText((row[c] || '').slice(0, Math.max(8, Math.floor(colW / 7))));
      parts.push(
        `      <text x="${94 + c * colW}" y="${y + 19}" fill="#1e293b" font-size="11.5" font-family="system-ui, sans-serif">${cell}</text>`
      );
    }
    y += 28;
  });
  return parts.join('\n');
}

export function renderDiagramFrameSvg(diagram: ImsccSvgDiagramNode, moduleTitle: string): string {
  const title = escapeSvgText(diagram.title.slice(0, 56));
  const badge = diagram.sanitizedModified ? ' · SANITIZED SVG' : ' · VECTOR DIAGRAM';
  // Nest sanitized SVG inside a clipped sub-viewport so coordinates stay safely inside the parchment
  const inner = diagram.sanitizedSvg.replace(
    /^<svg\b([^>]*)>/i,
    '<svg x="86" y="132" width="628" height="256" preserveAspectRatio="xMidYMid meet"$1>'
  );
  return [
    `      <text x="86" y="106" fill="#0369a1" font-size="11.5" font-weight="800" font-family="system-ui, sans-serif">${escapeSvgText(moduleTitle.slice(0, 38))}${badge}</text>`,
    `      <text x="86" y="124" fill="#0f172a" font-size="14" font-weight="800" font-family="system-ui, sans-serif">${title}</text>`,
    `      <rect x="84" y="130" width="632" height="260" rx="8" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.2"/>`,
    `      ${inner}`,
  ].join('\n');
}

export function renderCheckpointFrameSvg(cp: ImsccCheckpointNode, moduleTitle: string): string {
  const badgeFill = cp.needsReview ? '#b45309' : '#0f766e';
  const badgeText = cp.needsReview ? 'NEEDS REVIEW' : cp.questionKind.toUpperCase();
  const promptLines = wrapLines(cp.prompt, 62).slice(0, 3);
  const parts: string[] = [
    `      <text x="86" y="106" fill="#0369a1" font-size="11.5" font-weight="800" font-family="system-ui, sans-serif">${escapeSvgText(moduleTitle.slice(0, 38))} · CHECKPOINT (${cp.qtiDialect.toUpperCase()})</text>`,
    `      <rect x="590" y="90" width="124" height="22" rx="6" fill="${badgeFill}"/>`,
    `      <text x="652" y="105" fill="#ffffff" font-size="10.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">${escapeSvgText(badgeText)}</text>`,
  ];
  promptLines.forEach((line, i) => {
    parts.push(
      `      <text x="86" y="${138 + i * 22}" fill="#0f172a" font-size="14.5" font-weight="700" font-family="Georgia, serif">${escapeSvgText(line)}</text>`
    );
  });
  let optY = 148 + promptLines.length * 22;
  if (cp.options.length > 0) {
    cp.options.slice(0, 5).forEach((opt, i) => {
      const letter = String.fromCharCode(65 + i);
      parts.push(`      <rect x="86" y="${optY}" width="628" height="30" rx="6" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1"/>`);
      parts.push(
        `      <text x="100" y="${optY + 20}" fill="#1e293b" font-size="13" font-family="system-ui, sans-serif">${letter}. ${escapeSvgText(opt.text.slice(0, 64))}</text>`
      );
      optY += 36;
    });
  } else if (cp.acceptedAnswers.length > 0) {
    parts.push(`      <rect x="86" y="${optY}" width="628" height="44" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-dasharray="5 3"/>`);
    parts.push(
      `      <text x="102" y="${optY + 27}" fill="#475569" font-size="13" font-family="monospace">Short Answer / Cloze (${cp.acceptedAnswers.length} accepted key(s) stored)</text>`
    );
  } else {
    parts.push(`      <rect x="86" y="${optY}" width="628" height="52" rx="8" fill="#fef3c7" stroke="#f59e0b"/>`);
    parts.push(
      `      <text x="102" y="${optY + 22}" fill="#92400e" font-size="12.5" font-weight="700" font-family="system-ui, sans-serif">Educator review required for complex QTI interaction</text>`
    );
    parts.push(
      `      <text x="102" y="${optY + 40}" fill="#78350f" font-size="11" font-family="system-ui, sans-serif">${escapeSvgText((cp.reviewReasons[0] || '').slice(0, 76))}</text>`
    );
  }
  return parts.join('\n');
}

export function renderStubFrameSvg(
  node: Extract<ImsccContentNode, { kind: 'external-link' | 'missing-remote-resource' | 'lti-launch' | 'raw-html-fallback' }>,
  moduleTitle: string
): string {
  const title =
    node.kind === 'raw-html-fallback'
      ? `HTML Audit Fallback (${node.provenance.sourcePath})`
      : node.title;
  const target =
    node.kind === 'external-link'
      ? node.targetUrl
      : node.kind === 'missing-remote-resource'
        ? node.remoteUrl
        : node.kind === 'lti-launch'
          ? node.launchUrl || '(LTI launch descriptor)'
          : node.reason;
  const note =
    node.kind === 'raw-html-fallback' ? node.textExcerpt.slice(0, 140) : node.airgapNote;
  const noteLines = wrapLines(note, 62).slice(0, 4);

  const parts: string[] = [
    `      <text x="86" y="106" fill="#b45309" font-size="11.5" font-weight="800" font-family="system-ui, sans-serif">${escapeSvgText(moduleTitle.slice(0, 36))} · AIRGAP STUB (${node.kind.toUpperCase()})</text>`,
    `      <rect x="86" y="124" width="628" height="248" rx="12" fill="#fffbeb" stroke="#f59e0b" stroke-width="1.8"/>`,
    `      <text x="108" y="156" fill="#78350f" font-size="16" font-weight="800" font-family="system-ui, sans-serif">${escapeSvgText(title.slice(0, 56))}</text>`,
    `      <text x="108" y="182" fill="#92400e" font-size="11.5" font-family="monospace">${escapeSvgText(target.slice(0, 68))}</text>`,
    `      <line x1="108" y1="196" x2="692" y2="196" stroke="#fde68a" stroke-width="1.2"/>`,
  ];
  noteLines.forEach((line, i) => {
    parts.push(
      `      <text x="108" y="${224 + i * 22}" fill="#451a03" font-size="13.5" font-family="system-ui, sans-serif">${escapeSvgText(line)}</text>`
    );
  });
  parts.push(
    `      <text x="108" y="346" fill="#92400e" font-size="10.5" font-family="monospace">Provenance: manifest=${escapeSvgText(node.provenance.manifestId)} · resource=${escapeSvgText(node.provenance.resourceId || 'inline')}</text>`
  );
  return parts.join('\n');
}

function renderTextAndCalloutFrameSvg(
  moduleTitle: string,
  lessonTitle: string,
  lines: Array<{ text: string; style: 'heading' | 'body' | 'bullet' | 'callout' }>
): string {
  const parts: string[] = [
    `      <text x="86" y="106" fill="#0369a1" font-size="11.5" font-weight="800" letter-spacing="0.6" font-family="system-ui, sans-serif">${escapeSvgText(moduleTitle.slice(0, 34))} · ${escapeSvgText(lessonTitle.slice(0, 32))}</text>`,
    `      <line x1="86" y1="114" x2="714" y2="114" stroke="#e2e8f0" stroke-width="1.5"/>`,
  ];
  let y = 138;
  for (const row of lines.slice(0, 11)) {
    if (row.style === 'heading') {
      parts.push(
        `      <text x="86" y="${y}" fill="#0f172a" font-size="16" font-weight="800" font-family="system-ui, sans-serif">${escapeSvgText(row.text)}</text>`
      );
      y += 26;
    } else if (row.style === 'callout') {
      parts.push(`      <rect x="86" y="${y - 16}" width="628" height="24" rx="4" fill="#eff6ff" stroke="#93c5fd" stroke-width="1"/>`);
      parts.push(
        `      <text x="96" y="${y}" fill="#1e3a8a" font-size="13.5" font-style="italic" font-family="Georgia, serif">${escapeSvgText(row.text)}</text>`
      );
      y += 25;
    } else if (row.style === 'bullet') {
      parts.push(
        `      <text x="98" y="${y}" fill="#1e293b" font-size="14.5" font-family="Georgia, serif">• ${escapeSvgText(row.text)}</text>`
      );
      y += 23;
    } else {
      parts.push(
        `      <text x="86" y="${y}" fill="#1e293b" font-size="14.5" font-family="Georgia, serif">${escapeSvgText(row.text)}</text>`
      );
      y += 23;
    }
  }
  return parts.join('\n');
}

function buildStageFramesForModules(
  modules: ImsccModuleNode[],
  maxFrames: number,
  warnings: ImsccLiftWarning[]
): { frames: ImsccSvgStageFrame[]; truncated: boolean } {
  const frames: ImsccSvgStageFrame[] = [];
  let truncated = false;

  const pushFrame = (frame: Omit<ImsccSvgStageFrame, 'frameIndex' | 'frameId'>): boolean => {
    if (frames.length >= maxFrames) {
      truncated = true;
      return false;
    }
    const idx = frames.length;
    frames.push({
      ...frame,
      frameIndex: idx,
      frameId: `imscc-frame-${idx}`,
    });
    return true;
  };

  const emitLesson = (modTitle: string, lesson: ImsccLessonNode) => {
    let textBuf: Array<{ text: string; style: 'heading' | 'body' | 'bullet' | 'callout' }> = [];
    let spokenBuf: string[] = [];
    let firstBsl: ImsccBslGlossHook | undefined = lesson.bsl;

    const flushTextBuf = () => {
      if (textBuf.length === 0) return;
      pushFrame({
        moduleTitle: modTitle,
        lessonTitle: lesson.title,
        frameKind: 'lesson',
        svgGroupMarkup: renderTextAndCalloutFrameSvg(modTitle, lesson.title, textBuf),
        spokenText: spokenBuf.join(' ').trim() || lesson.title,
        provenance: lesson.provenance,
        bsl: firstBsl,
      });
      textBuf = [];
      spokenBuf = [];
    };

    const appendStyledLines = (
      style: 'heading' | 'body' | 'bullet' | 'callout',
      rawText: string,
      maxChars = 64,
      bsl?: ImsccBslGlossHook
    ) => {
      if (!firstBsl && bsl) firstBsl = bsl;
      const wrapped = wrapLines(rawText, maxChars);
      for (const line of wrapped) {
        if (textBuf.length >= 10) {
          flushTextBuf();
          if (truncated) return;
        }
        textBuf.push({ text: line, style });
      }
      spokenBuf.push(rawText);
    };

    for (const node of lesson.children) {
      if (truncated) break;
      switch (node.kind) {
        case 'heading':
          appendStyledLines('heading', node.text, 54, node.bsl);
          break;
        case 'paragraph':
          appendStyledLines('body', node.text, 64, node.bsl);
          break;
        case 'list':
          for (const item of node.items) {
            appendStyledLines('bullet', item, 60, node.bsl);
            if (truncated) break;
          }
          break;
        case 'callout':
          appendStyledLines('callout', `${(node as ImsccCalloutNode).title ? `${(node as ImsccCalloutNode).title}: ` : ''}${node.text}`, 60, node.bsl);
          break;
        case 'raster-image':
          appendStyledLines('callout', `[Packaged Image: ${node.alt} · ${node.mimeType}, ${Math.max(1, Math.round(node.byteLength / 1024))} KB]`, 60, node.bsl);
          break;
        case 'table':
          flushTextBuf();
          pushFrame({
            moduleTitle: modTitle,
            lessonTitle: lesson.title,
            frameKind: 'table',
            svgGroupMarkup: renderTableFrameSvg(node, modTitle, lesson.title),
            spokenText: node.bsl?.spokenSummary || `${lesson.title} table`,
            provenance: node.provenance,
            bsl: node.bsl,
          });
          break;
        case 'svg-diagram':
          flushTextBuf();
          pushFrame({
            moduleTitle: modTitle,
            lessonTitle: lesson.title,
            frameKind: 'diagram',
            svgGroupMarkup: renderDiagramFrameSvg(node, modTitle),
            spokenText: node.bsl?.spokenSummary || node.title,
            provenance: node.provenance,
            bsl: node.bsl,
          });
          break;
        case 'checkpoint':
          flushTextBuf();
          pushFrame({
            moduleTitle: modTitle,
            lessonTitle: lesson.title,
            frameKind: 'checkpoint',
            svgGroupMarkup: renderCheckpointFrameSvg(node, modTitle),
            spokenText: node.bsl?.spokenSummary || node.prompt,
            provenance: node.provenance,
            bsl: node.bsl,
          });
          break;
        case 'external-link':
        case 'missing-remote-resource':
        case 'lti-launch':
        case 'raw-html-fallback':
          flushTextBuf();
          pushFrame({
            moduleTitle: modTitle,
            lessonTitle: lesson.title,
            frameKind: 'stub',
            svgGroupMarkup: renderStubFrameSvg(node, modTitle),
            spokenText: node.bsl?.spokenSummary || `${node.kind}: ${lesson.title}`,
            provenance: node.provenance,
            bsl: node.bsl,
          });
          break;
        case 'section':
          appendStyledLines('heading', node.title, 54, node.bsl);
          break;
      }
    }
    flushTextBuf();
  };

  const walkMod = (mod: ImsccModuleNode) => {
    for (const lesson of mod.lessons) {
      if (truncated) break;
      emitLesson(mod.title, lesson);
    }
    for (const sub of mod.subModules) {
      if (truncated) break;
      walkMod(sub);
    }
  };
  for (const mod of modules) {
    if (truncated) break;
    walkMod(mod);
  }

  if (truncated) {
    warnings.push({
      code: 'TRUNCATED_CONTENT',
      severity: 'info',
      message: `Stage frame output capped at ${maxFrames} frames for low-RAM offline playback; full AST graph remains intact in course.modules.`,
    });
  }

  return { frames, truncated };
}

// ============================================================================
// 5. TOP-LEVEL ARCHIVE LIFTER & LUMINA CARTRIDGE COMPILER
// ============================================================================

/**
 * Lifts an `.imscc` binary archive (`Uint8Array` / `ArrayBuffer`) into a typed AST
 * course tree, deterministic SVG stage frames, packaged offline assets, and a full
 * provenance & compliance report.
 */
export async function liftImsccArchive(
  input: ArrayBuffer | Uint8Array,
  options: ImsccLiftOptions = {}
): Promise<LiftedImsccCourse> {
  const fileName = options.fileName || 'course.imscc';
  const maxStageFrames = options.maxStageFrames ?? DEFAULT_MAX_STAGE_FRAMES;
  const maxInlineRasterBytes = options.maxInlineRasterBytes ?? DEFAULT_MAX_INLINE_RASTER_BYTES;
  const bslAnnotator = options.disableDefaultBslHooks
    ? undefined
    : (options.bslAnnotator ?? defaultBslGlossAnnotator);

  const archive = parseImsccZipDirectory(input);
  const warnings: ImsccLiftWarning[] = [];

  for (const blocked of archive.blockedTraversalEntries) {
    warnings.push({
      code: 'PATH_TRAVERSAL_BLOCKED',
      severity: 'error',
      message: `Blocked zip-slip archive entry "${blocked}" attempting to escape archive root.`,
      sourcePath: blocked,
    });
  }

  // Locate root imsmanifest.xml
  let rootManifestPath = 'imsmanifest.xml';
  if (!archive.lowerIndex.has('imsmanifest.xml')) {
    const candidate = Array.from(archive.entries.keys()).find((k) =>
      k.toLowerCase().endsWith('/imsmanifest.xml')
    );
    if (!candidate) {
      throw new Error(`Invalid IMSCC archive "${fileName}": missing imsmanifest.xml.`);
    }
    rootManifestPath = candidate;
  }

  const rootManifestXml = await readImsccZipEntryText(archive, rootManifestPath);
  if (!rootManifestXml) {
    throw new Error(`Invalid IMSCC archive "${fileName}": could not read "${rootManifestPath}".`);
  }

  const fallbackTitle = fileName.replace(/\.imscc$/i, '').replace(/[-_]+/g, ' ').trim() || 'IMSCC Course';
  const sharedSeen = {
    orgIds: new Set<string>(),
    itemIds: new Set<string>(),
    resIds: new Set<string>(),
  };

  const manifest = parseImsccManifestXml(
    rootManifestXml,
    rootManifestPath,
    fallbackTitle,
    warnings,
    sharedSeen
  );

  if (manifest.metadata.license.licenseMissing) {
    warnings.push({
      code: 'LICENSE_METADATA_MISSING',
      severity: 'info',
      message:
        'No LOM/IMSCC rights or Creative Commons licence metadata found in imsmanifest.xml. Verify third-party redistribution rights manually.',
      manifestId: manifest.identifier,
      sourcePath: rootManifestPath,
    });
  }

  await loadExternalSubManifests(
    manifest,
    archive,
    warnings,
    sharedSeen,
    new Set([normalizeArchivePath(rootManifestPath).path.toLowerCase()])
  );

  const { resourceMap, allResources, manifestCount, nestedCount } = collectManifestResources(manifest);

  // Track referenced resources (including transitive <dependency> chains) for orphan detection
  const referencedResourceIds = new Set<string>();
  const markReferenced = (resId: string) => {
    if (referencedResourceIds.has(resId)) return;
    referencedResourceIds.add(resId);
    const r = resourceMap.get(resId);
    if (r) {
      for (const dep of r.dependencies) {
        markReferenced(dep.identifierRef);
      }
    }
  };

  let nodeSeq = 0;
  const packagedAssetsMap = new Map<string, ImsccPackagedAsset>();
  const liftCtx: ContentLiftContext = {
    archive,
    warnings,
    packagedAssets: packagedAssetsMap,
    maxInlineRasterBytes,
    bslAnnotator,
    nextNodeId: (prefix: string) => `${prefix}_${++nodeSeq}`,
  };

  const brokenResourceRefs: ImsccLiftReport['brokenResourceRefs'] = [];
  const modules: ImsccModuleNode[] = [];

  // Gather organizations across root + nested sub-manifests
  const allOrgs: ImsccOrganization[] = [];
  const collectOrgs = (m: ImsccManifest) => {
    const preferred = m.defaultOrganizationId
      ? m.organizations.find((o) => o.identifier === m.defaultOrganizationId)
      : undefined;
    if (preferred) {
      allOrgs.push(preferred);
      for (const o of m.organizations) {
        if (o !== preferred) allOrgs.push(o);
      }
    } else {
      allOrgs.push(...m.organizations);
    }
    for (const sub of m.subManifests) collectOrgs(sub);
  };
  collectOrgs(manifest);

  const liftOrgItemIntoModule = async (
    item: ImsccOrgItem,
    orgId: string,
    parentMod: ImsccModuleNode
  ): Promise<void> => {
    if (!item.isVisible) return;

    if (item.identifierRef) {
      const res = resourceMap.get(item.identifierRef);
      if (!res) {
        brokenResourceRefs.push({
          itemId: item.identifier,
          identifierRef: item.identifierRef,
          manifestId: item.manifestId,
        });
        warnings.push({
          code: 'BROKEN_RESOURCE_REF',
          severity: 'error',
          message: `Organization item "${item.title}" (${item.identifier}) references missing resource "${item.identifierRef}".`,
          manifestId: item.manifestId,
          resourceId: item.identifierRef,
        });
      } else {
        markReferenced(res.identifier);
        const contentNodes = await liftResourceToContentNodes(res, item.title, orgId, item.identifier, liftCtx);
        const lessonProv: ImsccProvenance = {
          manifestId: res.manifestId,
          organizationId: orgId,
          itemId: item.identifier,
          resourceId: res.identifier,
          sourcePath: res.href || `(resource:${res.identifier})`,
          rawHref: res.rawHref,
        };
        parentMod.lessons.push({
          id: liftCtx.nextNodeId('lesson'),
          kind: 'lesson',
          title: item.title,
          resourceKind: res.kind,
          children: contentNodes,
          provenance: lessonProv,
          bsl: bslAnnotator?.(item.title, 'lesson', lessonProv),
        });
      }
    }

    if (item.children.length > 0) {
      const subModProv: ImsccProvenance = {
        manifestId: item.manifestId,
        organizationId: orgId,
        itemId: item.identifier,
        sourcePath: manifest.sourcePath,
      };
      const subMod: ImsccModuleNode = {
        id: liftCtx.nextNodeId('mod'),
        kind: 'module',
        title: item.title,
        lessons: [],
        subModules: [],
        provenance: subModProv,
        bsl: bslAnnotator?.(item.title, 'module', subModProv),
      };
      for (const ch of item.children) {
        await liftOrgItemIntoModule(ch, orgId, subMod);
      }
      if (subMod.lessons.length > 0 || subMod.subModules.length > 0) {
        parentMod.subModules.push(subMod);
      }
    }
  };

  for (const org of allOrgs) {
    for (const topItem of org.items) {
      if (!topItem.isVisible) continue;
      const modProv: ImsccProvenance = {
        manifestId: topItem.manifestId,
        organizationId: org.identifier,
        itemId: topItem.identifier,
        sourcePath: manifest.sourcePath,
      };
      const mod: ImsccModuleNode = {
        id: liftCtx.nextNodeId('mod'),
        kind: 'module',
        title: topItem.title,
        lessons: [],
        subModules: [],
        provenance: modProv,
        bsl: bslAnnotator?.(topItem.title, 'module', modProv),
      };

      if (topItem.identifierRef) {
        await liftOrgItemIntoModule({ ...topItem, children: [] }, org.identifier, mod);
      }
      for (const child of topItem.children) {
        await liftOrgItemIntoModule(child, org.identifier, mod);
      }
      if (mod.lessons.length > 0 || mod.subModules.length > 0) {
        modules.push(mod);
      }
    }
  }

  // Detect orphan resources (present in manifest but never referenced by any organization item or dependency)
  const orphanResourceIds: string[] = [];
  for (const res of allResources) {
    if (res.kind === 'submanifest') continue;
    if (!referencedResourceIds.has(res.identifier)) {
      orphanResourceIds.push(res.identifier);
      warnings.push({
        code: 'ORPHAN_RESOURCE',
        severity: 'info',
        message: `Resource "${res.identifier}" (${res.href || res.rawType}) is not referenced by any organization item.`,
        manifestId: res.manifestId,
        resourceId: res.identifier,
        sourcePath: res.href,
      });
    }
  }

  const { frames: stageFrames } = buildStageFramesForModules(modules, maxStageFrames, warnings);

  // Aggregate deterministic statistics & QTI review queue
  const stats: ImsccLiftStats = {
    manifestsParsed: manifestCount,
    nestedManifestsMerged: nestedCount,
    modulesLifted: 0,
    lessonsLifted: 0,
    sectionsLifted: 0,
    checkpointsLifted: 0,
    checkpointsNeedingReview: 0,
    svgDiagramsInlined: 0,
    rasterAssetsPackaged: packagedAssetsMap.size,
    tablesLifted: 0,
    calloutsLifted: 0,
    rawHtmlFallbacks: 0,
    externalLinksStubbed: 0,
    ltiLaunchesStubbed: 0,
    missingRemoteAssets: 0,
    brokenResourceRefs: brokenResourceRefs.length,
    orphanResources: orphanResourceIds.length,
    duplicateIdentifiers: warnings.filter((w) => w.code === 'DUPLICATE_IDENTIFIER').length,
    sanitizationEvents: warnings.filter(
      (w) => w.code === 'SVG_SANITIZED' || w.code === 'XXE_DECLARATION_STRIPPED' || w.code === 'PATH_TRAVERSAL_BLOCKED'
    ).length,
    stageFramesEmitted: stageFrames.length,
  };

  const qtiReviewQueue: ImsccLiftReport['qtiReviewQueue'] = [];
  let cleanLessons = 0;

  const tallyModule = (mod: ImsccModuleNode) => {
    stats.modulesLifted++;
    for (const lesson of mod.lessons) {
      stats.lessonsLifted++;
      let lessonHasStubOrReview = false;
      for (const n of lesson.children) {
        if (n.kind === 'section' || n.kind === 'heading') stats.sectionsLifted++;
        else if (n.kind === 'table') stats.tablesLifted++;
        else if (n.kind === 'callout') stats.calloutsLifted++;
        else if (n.kind === 'svg-diagram') stats.svgDiagramsInlined++;
        else if (n.kind === 'raw-html-fallback') {
          stats.rawHtmlFallbacks++;
          lessonHasStubOrReview = true;
        } else if (n.kind === 'external-link') {
          stats.externalLinksStubbed++;
          lessonHasStubOrReview = true;
        } else if (n.kind === 'lti-launch') {
          stats.ltiLaunchesStubbed++;
          lessonHasStubOrReview = true;
        } else if (n.kind === 'missing-remote-resource') {
          stats.missingRemoteAssets++;
          lessonHasStubOrReview = true;
        } else if (n.kind === 'checkpoint') {
          stats.checkpointsLifted++;
          if (n.needsReview) {
            stats.checkpointsNeedingReview++;
            lessonHasStubOrReview = true;
            qtiReviewQueue.push({
              checkpointId: n.id,
              promptExcerpt: n.prompt.slice(0, 120),
              qtiDialect: n.qtiDialect,
              questionKind: n.questionKind,
              reasons: n.reviewReasons,
              sourcePath: n.provenance.sourcePath,
            });
          }
        }
      }
      if (!lessonHasStubOrReview && lesson.children.length > 0) cleanLessons++;
    }
    for (const sub of mod.subModules) tallyModule(sub);
  };
  for (const mod of modules) tallyModule(mod);

  const totalReferencedLessons = stats.lessonsLifted + brokenResourceRefs.length;
  const cleanCoveragePct =
    totalReferencedLessons === 0 ? 100 : Math.round((cleanLessons / totalReferencedLessons) * 100);

  const report: ImsccLiftReport = {
    sourceFileName: fileName,
    courseTitle: manifest.metadata.title,
    language: manifest.metadata.language,
    schemaVersion: manifest.metadata.schemaVersion || manifest.metadata.schema || 'IMS Common Cartridge',
    license: manifest.metadata.license,
    stats,
    cleanCoveragePct,
    qtiReviewQueue,
    orphanResourceIds,
    brokenResourceRefs,
    warnings,
  };

  return {
    manifest,
    modules,
    stageFrames,
    packagedAssets: Array.from(packagedAssetsMap.values()),
    report,
  };
}

// ============================================================================
// 6. LUMINA PURE-SVG & ZERO-JS DECLARATIVE AST CARTRIDGE COMPILER
// ============================================================================

function escapeAstQuoted(s: string): string {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function escapeSingleQuotedExpr(s: string): string {
  return String(s || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, '')
    .replace(/"/g, '')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function collectAllCheckpoints(modules: ImsccModuleNode[]): ImsccCheckpointNode[] {
  const out: ImsccCheckpointNode[] = [];
  const visit = (m: ImsccModuleNode) => {
    for (const l of m.lessons) {
      for (const c of l.children) {
        if (c.kind === 'checkpoint') out.push(c);
      }
    }
    for (const sub of m.subModules) visit(sub);
  };
  for (const m of modules) visit(m);
  return out;
}

/**
 * Compiles a `LiftedImsccCourse` into a 100% Pure-SVG + Zero-JS Lumina Cartridge
 * compatible with `customCartridgeFactory` and `cartridgeImporter`.
 */
export function compileImsccToLuminaCartridge(
  course: LiftedImsccCourse,
  explicitId?: string
): BuiltImsccCartridge {
  const cleanId = sanitizeId(explicitId || course.manifest.identifier || course.report.courseTitle, 'imscc-course');
  const frames =
    course.stageFrames.length > 0
      ? course.stageFrames
      : [
          {
            frameIndex: 0,
            frameId: 'imscc-frame-0',
            moduleTitle: course.report.courseTitle,
            lessonTitle: 'Course Overview',
            frameKind: 'summary' as const,
            svgGroupMarkup: renderTextAndCalloutFrameSvg(course.report.courseTitle, 'Empty Course', [
              { text: 'No liftable lessons were found in this IMSCC archive.', style: 'body' },
            ]),
            spokenText: `${course.report.courseTitle}. No liftable lessons were found.`,
            provenance: { manifestId: course.manifest.identifier, sourcePath: course.manifest.sourcePath },
          },
        ];

  const frameCount = frames.length;
  const maxPageIdx = Math.max(0, frameCount - 1);
  const safeTitle = escapeSvgText(course.report.courseTitle.slice(0, 48));
  const author = course.manifest.metadata.authors[0] || 'IMSCC Course Author';
  const safeAuthor = escapeSvgText(author.slice(0, 34));

  const pageGroupsSvg = frames
    .map(
      (f, idx) =>
        `    <g id="book-page-${idx}" data-imscc-frame="${f.frameId}" data-imscc-kind="${f.frameKind}" display="${idx === 0 ? 'inline' : 'none'}">\n${f.svgGroupMarkup}\n    </g>`
    )
    .join('\n');

  const dotIndices: number[] = [];
  const maxDots = Math.min(frameCount, 16);
  for (let d = 0; d < maxDots; d++) {
    const target = maxDots === frameCount ? d : Math.round((d / Math.max(1, maxDots - 1)) * maxPageIdx);
    if (!dotIndices.includes(target)) dotIndices.push(target);
  }
  const dotStartX = 400 - ((dotIndices.length - 1) * 18) / 2;
  const dotsSvg = dotIndices
    .map((pg, di) => {
      const cx = (dotStartX + di * 18).toFixed(1);
      const fill = pg === 0 ? '#0284c7' : '#cbd5e1';
      return `      <circle id="page-dot-${pg}" class="page-dot" data-page="${pg}" cx="${cx}" cy="446" r="5.5" fill="${fill}" style="cursor:pointer"/>`;
    })
    .join('\n');

  const svgMarkup = `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="document" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="imscc-desk-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="imscc-paper-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fffdf8"/>
      <stop offset="100%" stop-color="#f8f4ea"/>
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#imscc-desk-bg)"/>
  <g id="scene-root">
    <rect x="48" y="16" width="704" height="48" rx="12" fill="#0b1324" stroke="#334155" stroke-width="1.5"/>
    <text x="68" y="38" fill="#f8fafc" font-size="14" font-weight="800" font-family="system-ui, sans-serif">${safeTitle}</text>
    <text x="68" y="54" fill="#94a3b8" font-size="10.5" font-family="system-ui, sans-serif">${safeAuthor} · Offline IMSCC Course (${escapeSvgText(course.report.license.detectedLicense.slice(0, 28))})</text>
    <text id="book-page-num" x="732" y="45" fill="#38bdf8" font-size="12" font-weight="800" text-anchor="end" font-family="monospace">Frame 1 of ${frameCount}</text>

    <rect x="48" y="74" width="704" height="338" rx="14" fill="url(#imscc-paper-bg)" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="48" y="74" width="14" height="338" rx="6" fill="#dbeafe"/>
${pageGroupsSvg}

    <g id="btn-prev-page" style="cursor:pointer">
      <rect x="48" y="424" width="94" height="40" rx="10" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
      <text x="95" y="449" fill="#f8fafc" font-size="12.5" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">◀ Prev</text>
    </g>
    <g id="btn-read-page" style="cursor:pointer">
      <rect x="152" y="424" width="114" height="40" rx="10" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="209" y="449" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">🔊 Read Frame</text>
    </g>
    <g id="imscc-dots">
${dotsSvg}
    </g>
    <g id="btn-save-slot" style="cursor:pointer">
      <rect x="534" y="424" width="114" height="40" rx="10" fill="#0f766e" stroke="#2dd4bf" stroke-width="1.5"/>
      <text id="save-status-txt" x="591" y="449" fill="#f0fdfa" font-size="11.5" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">🔖 Bookmark</text>
    </g>
    <g id="btn-next-page" style="cursor:pointer">
      <rect x="658" y="424" width="94" height="40" rx="10" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
      <text x="705" y="449" fill="#f8fafc" font-size="12.5" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">Next ▶</text>
    </g>
  </g>
</svg>`;

  const pageTextArgs = frames
    .map((f) => `'${escapeSingleQuotedExpr((f.bsl?.spokenSummary || f.spokenText).slice(0, 300))}'`)
    .join(' ');

  const subtitlesAst = frames
    .map((f, idx) => {
      const start = (idx / frameCount).toFixed(3);
      const end = ((idx + 1) / frameCount).toFixed(3);
      const glossComment =
        f.bsl && f.bsl.glossTokens.length > 0 ? ` ;; bsl-gloss: ${f.bsl.glossTokens.join(' ')}` : '';
      return `    (:start ${start} :end ${end} :en "${escapeAstQuoted((f.bsl?.spokenSummary || f.spokenText).slice(0, 260))}")${glossComment}`;
    })
    .join('\n');

  const keyframesAst = frames
    .map((f, idx) => {
      const t = (idx / frameCount).toFixed(3);
      return `    (:t ${t} :title "${escapeAstQuoted(`${f.moduleTitle} — ${f.lessonTitle}`)}" :rule "${escapeAstQuoted(f.spokenText.slice(0, 140))}")`;
    })
    .join('\n');

  const pageBindingsAst = frames
    .map(
      (_f, idx) =>
        `    (:target "#book-page-${idx}" :attr "display" :expr "(if (= (clamp (round (or page 0)) 0 ${maxPageIdx}) ${idx}) 'inline' 'none')")`
    )
    .join('\n');

  const dotBindingsAst = dotIndices
    .map(
      (pg) =>
        `    (:target "#page-dot-${pg}" :attr "fill" :expr "(if (= (clamp (round (or page 0)) 0 ${maxPageIdx}) ${pg}) '#0284c7' '#cbd5e1')")`
    )
    .join('\n');

  // Emit interactive Lumina checkpoints for all liftable MCQ / True-False QTI items
  const allCheckpoints = collectAllCheckpoints(course.modules);
  const interactiveCheckpoints = allCheckpoints.filter(
    (cp) => (cp.questionKind === 'mcq' || cp.questionKind === 'true-false') && cp.options.length >= 2
  );
  const checkpointsAstBlock =
    interactiveCheckpoints.length > 0
      ? `\n  (:interactive (\n${interactiveCheckpoints
          .slice(0, 16)
          .map((cp, idx) => {
            const t = ((idx + 1) / (Math.min(interactiveCheckpoints.length, 16) + 1)).toFixed(3);
            const ansIdx = Math.max(0, cp.options.findIndex((o) => o.isCorrect));
            const optsStr = cp.options
              .slice(0, 4)
              .map((o) => `"${escapeAstQuoted(o.text.slice(0, 120))}"`)
              .join(' ');
            const explanation = escapeAstQuoted(
              cp.generalFeedback ||
                (cp.needsReview
                  ? `Flagged for review (${cp.reviewReasons.join('; ')})`
                  : `Correct answer: ${cp.options[ansIdx]?.text || ''}`)
            );
            return `    (:checkpoint :t ${t} :title "${escapeAstQuoted(`Q${idx + 1} (${cp.qtiDialect})`)}" :prompt "${escapeAstQuoted(cp.prompt.slice(0, 220))}" :options (${optsStr}) :answer ${ansIdx} :explanation "${explanation}")`;
          })
          .join('\n')}\n  ))`
      : '';

  const saveNamespace = `imscc_${cleanId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 26)}`;
  const truncated = course.report.warnings.some((w) => w.code === 'TRUNCATED_CONTENT');

  const astSource = `;; Cartridge: ${escapeAstQuoted(course.report.courseTitle)} (IMS Common Cartridge Offline Lift)
;; Provenance: manifest="${escapeAstQuoted(course.manifest.identifier)}" source="${escapeAstQuoted(course.report.sourceFileName)}"
;; Licence: ${escapeAstQuoted(course.report.license.detectedLicense)} — ${escapeAstQuoted(course.report.license.caveat)}
(:scene
  :id "${escapeAstQuoted(cleanId)}"
  :engine-version "2.7.0"
  :type "Slide"
  :title "${escapeAstQuoted(course.report.courseTitle)}"
  :stage "OFFLINE IMSCC COURSE"
  :duration ${Math.max(20, frameCount * 12).toFixed(1)}
  (:use-skill "storybook-reader" :pages ${frameCount} :hint-default "Use Prev/Next, arrow keys, or Read Frame")
  (:use-skill "save-slots" :slots 3 :vars "page" :namespace "${saveNamespace}" :autoload 1 :save-target "#btn-save-slot")
  (:vars (
    (:var :name "page" :val 0 :min 0 :max ${maxPageIdx} :step 1 :label "Course Frame")
    (:var :name "activeWord" :val "" :label "Selected Term")
    (:var :name "activePhonemes" :val "" :label "BSL Gloss")
  ))
  (:computed (
    (:name "activePage" :expr "(clamp (round (or page 0)) 0 ${maxPageIdx})")
    (:name "pageText" :expr "(or (nth (clamp (round (or page 0)) 0 ${maxPageIdx}) ${pageTextArgs}) '')")
  ))
  (:subtitles (
${subtitlesAst}
  ))
  (:keyframes (
${keyframesAst}
  ))${checkpointsAstBlock}
  (:bindings (
${pageBindingsAst}
${dotBindingsAst}
    (:target "#book-page-num" :attr "textContent" :expr "(str 'Frame ' (+ (clamp (round (or page 0)) 0 ${maxPageIdx}) 1) ' of ${frameCount}')")
    (:target "#save-status-txt" :attr "textContent" :expr "(if (= save_status 1) '✓ Bookmarked' '🔖 Bookmark')")
  ))
)`;

  return {
    id: cleanId,
    title: course.report.courseTitle,
    author,
    language: course.report.language,
    frameCount,
    checkpointCount: allCheckpoints.length,
    truncated,
    course,
    svgMarkup,
    astSource,
    report: course.report,
  };
}

/**
 * Convenience entry point: lifts an `.imscc` archive and compiles a ready-to-play
 * Lumina Pure-SVG + Zero-JS AST cartridge in one deterministic call.
 */
export async function buildImsccCartridgeFromArchive(
  input: ArrayBuffer | Uint8Array,
  options: ImsccLiftOptions = {},
  explicitId?: string
): Promise<BuiltImsccCartridge> {
  const course = await liftImsccArchive(input, options);
  return compileImsccToLuminaCartridge(course, explicitId);
}
