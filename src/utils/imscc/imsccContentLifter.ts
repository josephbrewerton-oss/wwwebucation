// src/utils/imscc/imsccContentLifter.ts
/**
 * Composable pure content lifters for IMS Common Cartridge (.imscc):
 *   - HTML pages → typed AST sections, headings, paragraphs, lists, tables, callouts,
 *     sanitized inline/referenced SVGs, packaged raster images, external/missing-remote stubs,
 *     and bounded raw-HTML audit fallback nodes.
 *   - QTI 1.2 & QTI 2.x assessments → typed checkpoint nodes (MCQ, true/false,
 *     short-answer/cloze) with explicit `needsReview` flags for complex/vendor dialects.
 *   - IMS Basic LTI & WebLink XML descriptors → airgap-honest stub nodes.
 */

import type {
  ImsccBslGlossAnnotator,
  ImsccCheckpointNode,
  ImsccCheckpointOption,
  ImsccContentNode,
  ImsccExternalLinkStubNode,
  ImsccLiftWarning,
  ImsccLtiLaunchStubNode,
  ImsccPackagedAsset,
  ImsccProvenance,
  ImsccQtiDialect,
  ImsccQuestionKind,
} from './imsccTypes';
import {
  type ImsccZipArchive,
  type ImsccZipEntry,
  type XmlElementNode,
  classifyUrl,
  detectXxeDeclarations,
  findImsccZipEntry,
  getAttr,
  getChildElements,
  getDescendantElements,
  getElementText,
  getFirstChildElement,
  normalizeArchivePath,
  parseXmlTree,
  readImsccZipEntryBytes,
  readImsccZipEntryText,
  resolveArchiveRelativePath,
  safeDecodePercent,
  sanitizeSvgMarkup,
} from './imsccXmlZip';

export interface ContentLiftContext {
  archive: ImsccZipArchive;
  warnings: ImsccLiftWarning[];
  packagedAssets: Map<string, ImsccPackagedAsset>;
  maxInlineRasterBytes: number;
  bslAnnotator?: ImsccBslGlossAnnotator;
  nextNodeId: (prefix: string) => string;
  /** Archive paths referenced from HTML/XML content (used to avoid false orphan warnings) */
  referencedArchivePaths?: Set<string>;
  /** QTI item identifiers referenced from assessments (e.g. Canvas question bank items) */
  referencedQuestionIds?: Set<string>;
}

function uint8ToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += 0x8000) {
    parts.push(String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length))));
  }
  return btoa(parts.join(''));
}

export function inferMimeType(pathStr: string): string {
  const lower = pathStr.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  if (lower.endsWith('.avif')) return 'image/avif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.txt')) return 'text/plain';
  return 'application/octet-stream';
}

export function isRasterImagePath(pathStr: string): boolean {
  return /\.(?:png|jpe?g|gif|webp|bmp|avif)$/i.test(pathStr);
}

/**
 * Packages raw raster image bytes into `ctx.packagedAssets` (deduplicated by archive path)
 * and returns the packaged asset record.
 */
export function packageRasterAsset(
  archivePath: string,
  imgBytes: Uint8Array,
  ctx: ContentLiftContext
): ImsccPackagedAsset {
  const mimeType = inferMimeType(archivePath);
  const existingKey = `asset:${archivePath.toLowerCase()}`;
  let packaged = ctx.packagedAssets.get(existingKey);
  if (!packaged) {
    const assetId = ctx.nextNodeId('asset');
    const deferredLargeAsset = imgBytes.byteLength > ctx.maxInlineRasterBytes;
    packaged = {
      assetId,
      archivePath,
      mimeType,
      byteLength: imgBytes.byteLength,
      base64Data: deferredLargeAsset ? undefined : uint8ToBase64(imgBytes),
      deferredLargeAsset,
    };
    ctx.packagedAssets.set(existingKey, packaged);
  }
  return packaged;
}

/**
 * Resolves Canvas/IMSCC placeholder tokens inside HTML `href`/`src` attributes:
 *   - `$IMS-CC-FILEBASE$/...` (or `%24IMS-CC-FILEBASE%24/...`) -> `web_resources/...` / `files/...` / root
 *   - `$WIKI_REFERENCE$/pages/<slug>` -> `wiki_content/<slug>.html`
 *   - `$CANVAS_OBJECT_REFERENCE$/...` & `$CANVAS_COURSE_REFERENCE$/...` -> internal LMS cross-reference
 */
export function resolveCanvasTokenHref(
  rawHref: string,
  archive: ImsccZipArchive
):
  | { kind: 'filebase'; entry: ImsccZipEntry | null; logicalPath: string; escapedRoot: boolean }
  | { kind: 'wiki'; entry: ImsccZipEntry | null; slug: string }
  | { kind: 'canvas-ref'; token: string; rest: string }
  | null {
  // Strip ?query / #fragment BEFORE percent-decoding so %23 stays literal '#'
  const withoutSuffix = String(rawHref || '').trim().split('#')[0].split('?')[0];
  const decoded = safeDecodePercent(withoutSuffix);

  const filebaseMatch = decoded.match(/^\$IMS-CC-FILEBASE\$(?:\/(.*))?$/i);
  if (filebaseMatch) {
    const relRaw = (filebaseMatch[1] || '').replace(/^\/+/, '');
    const norm = normalizeArchivePath(relRaw, { stripUrlSuffix: false, decodePercent: false });
    if (norm.escapedRoot) {
      return { kind: 'filebase', entry: null, logicalPath: relRaw, escapedRoot: true };
    }
    const candidates = [
      `web_resources/${norm.path}`,
      norm.path,
      `files/${norm.path}`,
    ];
    for (const c of candidates) {
      const hit = findImsccZipEntry(archive, c);
      if (hit) {
        return { kind: 'filebase', entry: hit, logicalPath: hit.name, escapedRoot: false };
      }
    }
    return { kind: 'filebase', entry: null, logicalPath: `web_resources/${norm.path}`, escapedRoot: false };
  }

  const wikiMatch = decoded.match(/^\$WIKI_REFERENCE\$(?:\/pages\/(.*))?$/i);
  if (wikiMatch) {
    const slug = (wikiMatch[1] || '').replace(/^\/+|\/+$/g, '');
    const hit = slug
      ? findImsccZipEntry(archive, `wiki_content/${slug}.html`) ||
        findImsccZipEntry(archive, `wiki_content/${slug}`)
      : null;
    return { kind: 'wiki', entry: hit, slug };
  }

  const canvasMatch = decoded.match(/^(\$CANVAS_(?:OBJECT|COURSE)_REFERENCE\$)(?:\/(.*))?$/i);
  if (canvasMatch) {
    return { kind: 'canvas-ref', token: canvasMatch[1], rest: canvasMatch[2] || '' };
  }

  return null;
}

function maybeAttachBsl<T extends ImsccContentNode>(
  node: T,
  spokenCandidate: string,
  annotator?: ImsccBslGlossAnnotator
): T {
  if (!annotator || !spokenCandidate.trim()) return node;
  const hook = annotator(spokenCandidate, node.kind, node.provenance);
  if (hook) node.bsl = hook;
  return node;
}

function serializeElementToSafeSnippet(el: XmlElementNode, depth = 0): string {
  if (depth > 8) return '';
  if (el.name === 'script' || el.name === 'style' || el.name === 'iframe' || el.name === 'object' || el.name === 'embed') {
    return '';
  }
  const attrs = Object.entries(el.attrs)
    .filter(([k]) => !k.startsWith('on') && k !== 'style')
    .map(([k, v]) => ` ${k}="${v.replace(/"/g, '&quot;')}"`)
    .join('');
  const inner = el.children
    .map((c) => (c.type === 'text' ? c.value : serializeElementToSafeSnippet(c, depth + 1)))
    .join('');
  return `<${el.name}${attrs}>${inner}</${el.name}>`;
}

// ============================================================================
// 1. HTML CONTENT LIFTER
// ============================================================================

export async function liftHtmlToAstNodes(
  htmlSource: string,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext
): Promise<ImsccContentNode[]> {
  for (const xxe of detectXxeDeclarations(htmlSource)) {
    ctx.warnings.push({
      code: 'XXE_DECLARATION_STRIPPED',
      severity: 'warning',
      message: `${xxe} in "${provenance.sourcePath}".`,
      manifestId: provenance.manifestId,
      resourceId: provenance.resourceId,
      sourcePath: provenance.sourcePath,
    });
  }

  const doc = parseXmlTree(htmlSource, 'html');
  const body = getDescendantElements(doc, 'body')[0] || doc;
  const nodes: ImsccContentNode[] = [];
  const unhandledRichElements: XmlElementNode[] = [];

  const handleImageHref = async (rawSrc: string, altText: string): Promise<void> => {
    const urlKind = classifyUrl(rawSrc);
    if (urlKind === 'remote-http') {
      ctx.warnings.push({
        code: 'MISSING_REMOTE_ASSET',
        severity: 'warning',
        message: `Remote image "${rawSrc}" cannot be fetched offline; emitted missing-remote-resource stub.`,
        manifestId: provenance.manifestId,
        resourceId: provenance.resourceId,
        sourcePath: provenance.sourcePath,
      });
      nodes.push(
        maybeAttachBsl(
          {
            id: ctx.nextNodeId('remote-img'),
            kind: 'missing-remote-resource',
            title: altText || 'Remote Image',
            remoteUrl: rawSrc,
            mediaContext: 'image',
            airgapNote: 'External remote image omitted for offline/air-gapped execution.',
            provenance: { ...provenance, rawHref: rawSrc },
          },
          `Remote image unavailable offline: ${altText || rawSrc}`,
          ctx.bslAnnotator
        )
      );
      return;
    }

    if (urlKind === 'dangerous-scheme' || urlKind === 'anchor-only') {
      return;
    }

    if (urlKind === 'data-uri') {
      const m = rawSrc.match(/^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
      if (m) {
        const mimeType = m[1].toLowerCase();
        const b64 = m[2].replace(/\s+/g, '');
        const approxBytes = Math.floor((b64.length * 3) / 4);
        const assetId = ctx.nextNodeId('inline-raster');
        ctx.packagedAssets.set(assetId, {
          assetId,
          archivePath: `${provenance.sourcePath}#${assetId}`,
          mimeType,
          byteLength: approxBytes,
          base64Data: approxBytes <= ctx.maxInlineRasterBytes ? b64 : undefined,
          deferredLargeAsset: approxBytes > ctx.maxInlineRasterBytes,
        });
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('img'),
              kind: 'raster-image',
              assetId,
              alt: altText || 'Embedded Image',
              mimeType,
              byteLength: approxBytes,
              provenance: { ...provenance, rawHref: 'data:image/*' },
            },
            altText || 'Embedded diagram image',
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    // Canvas $IMS-CC-FILEBASE$ local asset reference
    const canvasToken = resolveCanvasTokenHref(rawSrc, ctx.archive);
    if (canvasToken && canvasToken.kind === 'filebase') {
      if (canvasToken.escapedRoot) {
        ctx.warnings.push({
          code: 'PATH_TRAVERSAL_BLOCKED',
          severity: 'error',
          message: `Blocked path traversal image reference "${rawSrc}" from "${provenance.sourcePath}".`,
          manifestId: provenance.manifestId,
          resourceId: provenance.resourceId,
          sourcePath: provenance.sourcePath,
        });
        return;
      }
      if (!canvasToken.entry) {
        ctx.warnings.push({
          code: 'MISSING_ARCHIVE_FILE',
          severity: 'warning',
          message: `Referenced filebase image "${canvasToken.logicalPath}" missing from archive.`,
          manifestId: provenance.manifestId,
          resourceId: provenance.resourceId,
          sourcePath: canvasToken.logicalPath,
        });
        return;
      }
      ctx.referencedArchivePaths?.add(canvasToken.entry.name.toLowerCase());
      const imgBytes = await readImsccZipEntryBytes(ctx.archive, canvasToken.entry.name);
      if (!imgBytes) return;
      const packaged = packageRasterAsset(canvasToken.entry.name, imgBytes, ctx);
      nodes.push(
        maybeAttachBsl(
          {
            id: ctx.nextNodeId('img'),
            kind: 'raster-image',
            assetId: packaged.assetId,
            alt: altText || canvasToken.entry.name.split('/').pop() || 'Course Image',
            mimeType: packaged.mimeType,
            byteLength: imgBytes.byteLength,
            provenance: { ...provenance, sourcePath: canvasToken.entry.name, rawHref: rawSrc },
          },
          altText || 'Course illustration',
          ctx.bslAnnotator
        )
      );
      return;
    }

    // Local relative archive asset
    const resolved = resolveArchiveRelativePath(provenance.sourcePath, rawSrc);
    if (resolved.escapedRoot) {
      ctx.warnings.push({
        code: 'PATH_TRAVERSAL_BLOCKED',
        severity: 'error',
        message: `Blocked path traversal image reference "${rawSrc}" from "${provenance.sourcePath}".`,
        manifestId: provenance.manifestId,
        resourceId: provenance.resourceId,
        sourcePath: provenance.sourcePath,
      });
      return;
    }

    const entryHit = findImsccZipEntry(ctx.archive, resolved.path);
    const resolvedName = entryHit ? entryHit.name : resolved.path;

    if (resolvedName.toLowerCase().endsWith('.svg')) {
      const svgText = await readImsccZipEntryText(ctx.archive, resolvedName);
      if (!svgText) {
        ctx.warnings.push({
          code: 'MISSING_ARCHIVE_FILE',
          severity: 'warning',
          message: `Referenced SVG "${resolvedName}" not found in archive.`,
          manifestId: provenance.manifestId,
          resourceId: provenance.resourceId,
          sourcePath: resolvedName,
        });
        return;
      }
      ctx.referencedArchivePaths?.add(resolvedName.toLowerCase());
      const san = sanitizeSvgMarkup(svgText);
      if (san.modified) {
        ctx.warnings.push({
          code: 'SVG_SANITIZED',
          severity: 'warning',
          message: `Sanitized SVG "${resolvedName}" (stripped: ${san.strippedFeatures.join(', ')}).`,
          manifestId: provenance.manifestId,
          resourceId: provenance.resourceId,
          sourcePath: resolvedName,
        });
      }
      for (const rem of san.remoteHrefsBlocked) {
        ctx.warnings.push({
          code: 'MISSING_REMOTE_ASSET',
          severity: 'warning',
          message: `Blocked remote SVG href "${rem}" inside "${resolvedName}".`,
          manifestId: provenance.manifestId,
          resourceId: provenance.resourceId,
          sourcePath: resolvedName,
        });
      }
      nodes.push(
        maybeAttachBsl(
          {
            id: ctx.nextNodeId('svg'),
            kind: 'svg-diagram',
            title: altText || resolvedName.split('/').pop() || 'Diagram',
            sanitizedSvg: san.sanitizedSvg,
            sanitizedModified: san.modified,
            strippedFeatures: san.strippedFeatures,
            provenance: { ...provenance, sourcePath: resolvedName, rawHref: rawSrc },
          },
          altText || 'Vector diagram',
          ctx.bslAnnotator
        )
      );
      return;
    }

    const imgBytes = await readImsccZipEntryBytes(ctx.archive, resolvedName);
    if (!imgBytes) {
      ctx.warnings.push({
        code: 'MISSING_ARCHIVE_FILE',
        severity: 'warning',
        message: `Referenced image "${resolvedName}" missing from archive.`,
        manifestId: provenance.manifestId,
        resourceId: provenance.resourceId,
        sourcePath: resolvedName,
      });
      return;
    }

    ctx.referencedArchivePaths?.add(resolvedName.toLowerCase());
    const packaged = packageRasterAsset(resolvedName, imgBytes, ctx);

    nodes.push(
      maybeAttachBsl(
        {
          id: ctx.nextNodeId('img'),
          kind: 'raster-image',
          assetId: packaged.assetId,
          alt: altText || resolvedName.split('/').pop() || 'Course Image',
          mimeType: packaged.mimeType,
          byteLength: imgBytes.byteLength,
          provenance: { ...provenance, sourcePath: resolvedName, rawHref: rawSrc },
        },
        altText || 'Course illustration',
        ctx.bslAnnotator
      )
    );
  };

  const handleImgElement = async (img: XmlElementNode): Promise<void> => {
    const cls = getAttr(img, 'class');
    const mathml = getAttr(img, 'data-mathml');
    const alt = getAttr(img, 'alt', 'title');
    // Canvas exports LaTeX/MathML equations as <img class="equation_image" src="http://.../equation_images/..." alt="\int...">
    if ((/\bequation_image\b/i.test(cls) || Boolean(mathml)) && alt) {
      nodes.push(
        maybeAttachBsl(
          {
            id: ctx.nextNodeId('callout'),
            kind: 'callout',
            tone: 'note',
            title: 'Equation',
            text: alt,
            provenance,
          },
          `Equation: ${alt}`,
          ctx.bslAnnotator
        )
      );
      return;
    }
    const src = getAttr(img, 'src');
    if (src) await handleImageHref(src, alt);
  };

  const handleAnchorElement = async (a: XmlElementNode): Promise<void> => {
    const href = getAttr(a, 'href');
    if (!href) return;

    const canvasToken = resolveCanvasTokenHref(href, ctx.archive);
    if (canvasToken) {
      if (canvasToken.kind === 'wiki') {
        if (canvasToken.entry) {
          ctx.referencedArchivePaths?.add(canvasToken.entry.name.toLowerCase());
        }
        return;
      }
      if (canvasToken.kind === 'canvas-ref') {
        return;
      }
      if (canvasToken.kind === 'filebase') {
        if (canvasToken.escapedRoot) {
          ctx.warnings.push({
            code: 'PATH_TRAVERSAL_BLOCKED',
            severity: 'error',
            message: `Blocked path traversal filebase link "${href}" from "${provenance.sourcePath}".`,
            manifestId: provenance.manifestId,
            resourceId: provenance.resourceId,
            sourcePath: provenance.sourcePath,
          });
          return;
        }
        if (canvasToken.entry) {
          const entry = canvasToken.entry;
          ctx.referencedArchivePaths?.add(entry.name.toLowerCase());
          const label = getElementText(a) || getAttr(a, 'title') || entry.name.split('/').pop() || 'Course File';
          if (isRasterImagePath(entry.name)) {
            const imgBytes = await readImsccZipEntryBytes(ctx.archive, entry.name);
            if (imgBytes) {
              const packaged = packageRasterAsset(entry.name, imgBytes, ctx);
              nodes.push(
                maybeAttachBsl(
                  {
                    id: ctx.nextNodeId('img'),
                    kind: 'raster-image',
                    assetId: packaged.assetId,
                    alt: label,
                    mimeType: packaged.mimeType,
                    byteLength: imgBytes.byteLength,
                    provenance: { ...provenance, sourcePath: entry.name, rawHref: href },
                  },
                  label,
                  ctx.bslAnnotator
                )
              );
            }
          } else {
            const kb = Math.max(1, Math.round(entry.uncompressedSize / 1024));
            nodes.push(
              maybeAttachBsl(
                {
                  id: ctx.nextNodeId('callout'),
                  kind: 'callout',
                  tone: 'note',
                  title: 'Packaged File',
                  text: `${label} (${kb} KB · ${entry.name})`,
                  provenance: { ...provenance, sourcePath: entry.name, rawHref: href },
                },
                `Packaged file: ${label}`,
                ctx.bslAnnotator
              )
            );
          }
        }
        return;
      }
    }

    if (classifyUrl(href) === 'remote-http') {
      const label = getElementText(a) || href;
      ctx.warnings.push({
        code: 'EXTERNAL_LINK_STUBBED',
        severity: 'info',
        message: `External link "${href}" preserved as offline stub in "${provenance.sourcePath}".`,
        manifestId: provenance.manifestId,
        resourceId: provenance.resourceId,
        sourcePath: provenance.sourcePath,
      });
      nodes.push(
        maybeAttachBsl(
          {
            id: ctx.nextNodeId('ext-link'),
            kind: 'external-link',
            title: label,
            targetUrl: href,
            airgapNote: 'External web link disabled in offline/air-gapped mode.',
            provenance: { ...provenance, rawHref: href },
          },
          `External link: ${label}`,
          ctx.bslAnnotator
        )
      );
      return;
    }

    // Track local relative file references (e.g. <a href="../wiki_content/page-2.html">)
    if (classifyUrl(href) === 'local-relative') {
      const rel = resolveArchiveRelativePath(provenance.sourcePath, href);
      if (!rel.escapedRoot && rel.path) {
        const hit = findImsccZipEntry(ctx.archive, rel.path);
        if (hit) ctx.referencedArchivePaths?.add(hit.name.toLowerCase());
      }
    }
  };

  const inspectInlineLinksAndImages = async (el: XmlElementNode): Promise<void> => {
    for (const img of getDescendantElements(el, 'img')) {
      await handleImgElement(img);
    }
    for (const a of getDescendantElements(el, 'a')) {
      await handleAnchorElement(a);
    }
  };

  const visitBlock = async (el: XmlElementNode): Promise<void> => {
    const tag = el.name;
    if (tag === 'head' || tag === 'nav' || tag === 'script' || tag === 'style' || tag === 'noscript') return;

    // Headings h1..h6
    if (/^h[1-6]$/.test(tag)) {
      const text = getElementText(el);
      if (text) {
        const level = Number(tag[1]) as 1 | 2 | 3 | 4 | 5 | 6;
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('h'),
              kind: 'heading',
              level,
              text,
              provenance,
            },
            text,
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    // Paragraph
    if (tag === 'p') {
      await inspectInlineLinksAndImages(el);
      const text = getElementText(el);
      if (text) {
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('p'),
              kind: 'paragraph',
              text,
              provenance,
            },
            text,
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    // Lists
    if (tag === 'ul' || tag === 'ol') {
      const items = getChildElements(el, 'li')
        .map((li) => getElementText(li))
        .filter(Boolean);
      if (items.length > 0) {
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('list'),
              kind: 'list',
              ordered: tag === 'ol',
              items,
              provenance,
            },
            items.join('. '),
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    // Blockquote / Aside / Callout
    if (tag === 'blockquote' || tag === 'aside') {
      const text = getElementText(el);
      if (text) {
        const cls = getAttr(el, 'class').toLowerCase();
        const tone =
          cls.includes('warn') || cls.includes('danger')
            ? 'warning'
            : cls.includes('tip') || cls.includes('hint')
              ? 'tip'
              : tag === 'blockquote'
                ? 'quote'
                : 'note';
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('callout'),
              kind: 'callout',
              tone,
              text,
              provenance,
            },
            text,
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    // Tables
    if (tag === 'table') {
      const caption = getElementText(getFirstChildElement(el, 'caption')) || undefined;
      const trNodes = getDescendantElements(el, 'tr');
      let headers: string[] = [];
      const rows: string[][] = [];
      for (const tr of trNodes) {
        const ths = getChildElements(tr, 'th').map((c) => getElementText(c));
        const tds = getChildElements(tr, 'td').map((c) => getElementText(c));
        if (ths.length > 0 && headers.length === 0) {
          headers = ths;
        } else if (tds.length > 0 || ths.length > 0) {
          rows.push([...ths, ...tds]);
        }
      }
      if (headers.length > 0 || rows.length > 0) {
        const summary = [caption, headers.join(', '), ...rows.slice(0, 3).map((r) => r.join(': '))].filter(Boolean).join('. ');
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('table'),
              kind: 'table',
              caption,
              headers,
              rows,
              provenance,
            },
            summary,
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    // Inline SVG
    if (tag === 'svg') {
      // Reconstruct minimal raw SVG slice from parsed tree or raw attributes
      const rawRebuilt = serializeElementToSafeSnippet(el);
      // Also inspect original HTML for raw <script> inside SVG for audit accuracy
      const hadRawScript = /<svg\b[\s\S]*?<script\b/i.test(htmlSource);
      const san = sanitizeSvgMarkup(rawRebuilt);
      const strippedFeatures = hadRawScript
        ? Array.from(new Set([...san.strippedFeatures, 'element:<script>'])).sort()
        : san.strippedFeatures;
      const modified = san.modified || hadRawScript;
      if (modified) {
        ctx.warnings.push({
          code: 'SVG_SANITIZED',
          severity: 'warning',
          message: `Sanitized inline SVG in "${provenance.sourcePath}" (stripped: ${strippedFeatures.join(', ')}).`,
          manifestId: provenance.manifestId,
          resourceId: provenance.resourceId,
          sourcePath: provenance.sourcePath,
        });
      }
      nodes.push(
        maybeAttachBsl(
          {
            id: ctx.nextNodeId('svg'),
            kind: 'svg-diagram',
            title: getAttr(el, 'aria-label') || getElementText(getFirstChildElement(el, 'title')) || 'Inline Diagram',
            sanitizedSvg: san.sanitizedSvg,
            sanitizedModified: modified,
            strippedFeatures,
            provenance,
          },
          getAttr(el, 'aria-label') || 'Inline vector diagram',
          ctx.bslAnnotator
        )
      );
      return;
    }

    // Standalone image
    if (tag === 'img') {
      await handleImgElement(el);
      return;
    }

    // Standalone anchor link (Canvas filebase, wiki ref, or external stub)
    if (tag === 'a') {
      await handleAnchorElement(el);
      return;
    }

    // External iframe / embed / object -> airgap missing-remote-resource stub
    if (tag === 'iframe' || tag === 'embed' || tag === 'object') {
      const url = getAttr(el, 'src', 'data');
      const title = getAttr(el, 'title') || `${tag.toUpperCase()} Embed`;
      ctx.warnings.push({
        code: 'MISSING_REMOTE_ASSET',
        severity: 'warning',
        message: `Embedded <${tag}> ("${url || 'unknown'}") replaced with offline stub in "${provenance.sourcePath}".`,
        manifestId: provenance.manifestId,
        resourceId: provenance.resourceId,
        sourcePath: provenance.sourcePath,
      });
      nodes.push({
        id: ctx.nextNodeId('embed-stub'),
        kind: 'missing-remote-resource',
        title,
        remoteUrl: url || '(embedded plugin)',
        mediaContext: tag === 'iframe' ? 'iframe' : 'embed',
        airgapNote: `Interactive <${tag}> content cannot run in offline air-gapped Pure-SVG mode.`,
        provenance: { ...provenance, rawHref: url || undefined },
      });
      return;
    }

    // Interactive form/canvas/video/audio widgets -> audit raw-HTML fallback
    if (tag === 'form' || tag === 'canvas' || tag === 'video' || tag === 'audio') {
      unhandledRichElements.push(el);
      return;
    }

    // Callout-styled div/section
    if ((tag === 'div' || tag === 'section') && /\b(?:callout|alert|note|tip|warning|infobox)\b/i.test(getAttr(el, 'class'))) {
      const cls = getAttr(el, 'class').toLowerCase();
      const text = getElementText(el);
      if (text) {
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('callout'),
              kind: 'callout',
              tone: cls.includes('warn') || cls.includes('alert') ? 'warning' : cls.includes('tip') ? 'tip' : 'note',
              text,
              provenance,
            },
            text,
            ctx.bslAnnotator
          )
        );
        return;
      }
    }

    // Generic containers (section, article, main, div, figure, body)
    const childElements = getChildElements(el);
    if (childElements.length === 0) {
      const text = getElementText(el);
      if (text && (tag === 'div' || tag === 'section' || tag === 'article' || tag === 'figcaption')) {
        nodes.push(
          maybeAttachBsl(
            {
              id: ctx.nextNodeId('p'),
              kind: 'paragraph',
              text,
              provenance,
            },
            text,
            ctx.bslAnnotator
          )
        );
      }
      return;
    }

    for (const child of childElements) {
      await visitBlock(child);
    }
  };

  for (const child of getChildElements(body)) {
    await visitBlock(child);
  }

  // Emit raw-HTML audit fallback if page had unhandled interactive widgets OR yielded no structured nodes despite text
  if (unhandledRichElements.length > 0) {
    const tags = Array.from(new Set(unhandledRichElements.map((e) => `<${e.name}>`))).join(', ');
    const excerpt = unhandledRichElements.map((e) => getElementText(e)).filter(Boolean).join(' ').slice(0, 400);
    const auditHtml = unhandledRichElements.map((e) => serializeElementToSafeSnippet(e)).join('\n').slice(0, 2048);
    ctx.warnings.push({
      code: 'RAW_HTML_FALLBACK',
      severity: 'warning',
      message: `Unsupported rich HTML elements (${tags}) recorded as audit fallback in "${provenance.sourcePath}".`,
      manifestId: provenance.manifestId,
      resourceId: provenance.resourceId,
      sourcePath: provenance.sourcePath,
    });
    nodes.push({
      id: ctx.nextNodeId('raw-html'),
      kind: 'raw-html-fallback',
      reason: `Unsupported interactive HTML element(s): ${tags}`,
      textExcerpt: excerpt || `Original page contained ${tags} elements requiring manual adaptation.`,
      auditHtmlExcerpt: auditHtml,
      provenance,
    });
  } else if (nodes.length === 0) {
    const plain = getElementText(body);
    if (plain) {
      ctx.warnings.push({
        code: 'RAW_HTML_FALLBACK',
        severity: 'info',
        message: `Unstructured HTML body in "${provenance.sourcePath}" lifted via plain-text fallback.`,
        manifestId: provenance.manifestId,
        resourceId: provenance.resourceId,
        sourcePath: provenance.sourcePath,
      });
      nodes.push({
        id: ctx.nextNodeId('raw-html'),
        kind: 'raw-html-fallback',
        reason: 'Unstructured HTML without semantic block tags',
        textExcerpt: plain.slice(0, 600),
        auditHtmlExcerpt: serializeElementToSafeSnippet(body).slice(0, 2048),
        provenance,
      });
    }
  }

  return nodes;
}

// ============================================================================
// 2. QTI 1.2 & QTI 2.x BEST-EFFORT CHECKPOINT LIFTER
// ============================================================================

function detectQtiDialect(xml: string, root: XmlElementNode): ImsccQtiDialect {
  if (/imsqti_v2p2|qti\/v2p2/i.test(xml)) return 'qti-2.2';
  if (/imsqti_v2p1|imsqti_v2p0|assessmentItem/i.test(xml) || getDescendantElements(root, 'assessmentitem').length > 0) {
    return 'qti-2.1';
  }
  if (/questestinterop|imsqti_v1p2|response_lid|response_str/i.test(xml)) {
    return 'qti-1.2';
  }
  return 'unknown';
}

function extractQtiRichText(el: XmlElementNode | undefined): string {
  if (!el) return '';
  const mattexts = getDescendantElements(el, 'mattext');
  if (mattexts.length > 0) {
    return mattexts
      .map((mt) => {
        const raw = getElementText(mt);
        if (!raw) return '';
        const textType = getAttr(mt, 'texttype').toLowerCase();
        if (textType.includes('html') || /<\/?(?:div|p|span|br|strong|em|b|i|ul|ol|li|a|img|h[1-6])\b/i.test(raw)) {
          return getElementText(parseXmlTree(raw, 'html'));
        }
        return raw;
      })
      .filter(Boolean)
      .join(' ')
      .trim();
  }
  const raw = getElementText(el);
  if (/<\/?(?:div|p|span|br|strong|em|b|i|ul|ol|li)\b/i.test(raw)) {
    return getElementText(parseXmlTree(raw, 'html'));
  }
  return raw;
}

function liftQti12Item(
  itemEl: XmlElementNode,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext
): ImsccCheckpointNode {
  const itemId = getAttr(itemEl, 'ident') || ctx.nextNodeId('qti12');
  ctx.referencedQuestionIds?.add(itemId);
  const reviewReasons: string[] = [];

  // Check vendor-specific Canvas/Blackboard/D2L metadata markers
  const metaFields = getDescendantElements(itemEl, 'qtimetadatafield');
  let vendorQuestionType = '';
  for (const mf of metaFields) {
    const label = getElementText(getFirstChildElement(mf, 'fieldlabel')).toLowerCase();
    const rawEntry = getElementText(getFirstChildElement(mf, 'fieldentry'));
    const entry = rawEntry.toLowerCase();
    if (label.includes('question_type') || label.includes('cc_profile')) {
      vendorQuestionType = entry;
    }
    if (label === 'assessment_question_identifierref' && rawEntry) {
      ctx.referencedQuestionIds?.add(rawEntry);
    }
  }

  const presentation = getFirstChildElement(itemEl, 'presentation') || itemEl;
  const promptMaterials = getChildElements(presentation, 'material');
  let prompt = promptMaterials.map((m) => extractQtiRichText(m)).filter(Boolean).join(' ').trim();
  if (!prompt) {
    const flow = getFirstChildElement(presentation, 'flow');
    if (flow) {
      prompt = getChildElements(flow, 'material').map((m) => extractQtiRichText(m)).filter(Boolean).join(' ').trim();
    }
  }
  if (!prompt) prompt = getAttr(itemEl, 'title') || 'Assessment Question';

  const responseLids = getDescendantElements(presentation, 'response_lid');
  const responseStrs = getDescendantElements(presentation, 'response_str');
  const responseFibs = getDescendantElements(presentation, 'render_fib');

  // Collect correct answers from resprocessing
  const correctIds = new Set<string>();
  const acceptedAnswers: string[] = [];
  const resproc = getFirstChildElement(itemEl, 'resprocessing');
  if (resproc) {
    for (const cond of getDescendantElements(resproc, 'respcondition')) {
      const setVars = getDescendantElements(cond, 'setvar');
      const awardsScore = setVars.some((sv) => {
        const val = parseFloat(getElementText(sv));
        const action = getAttr(sv, 'action').toLowerCase();
        return (!Number.isNaN(val) && val > 0) || action === 'set';
      });
      if (setVars.length === 0 || awardsScore) {
        for (const ve of getDescendantElements(cond, 'varequal')) {
          const v = getElementText(ve);
          if (v) {
            correctIds.add(v);
            acceptedAnswers.push(v);
          }
        }
      }
    }
  }

  const feedbackText = getDescendantElements(itemEl, 'itemfeedback')
    .map((fb) => extractQtiRichText(fb))
    .filter(Boolean)[0];

  let questionKind: ImsccQuestionKind = 'unsupported';
  const options: ImsccCheckpointOption[] = [];

  if (/essay|file_upload|matching|ordering|numerical_formula|calculated/i.test(vendorQuestionType)) {
    questionKind = 'unsupported';
    reviewReasons.push(`Complex/vendor QTI 1.2 question type "${vendorQuestionType}" requires manual authoring.`);
  } else if (responseLids.length === 1) {
    const lid = responseLids[0];
    const rcardinality = getAttr(lid, 'rcardinality').toLowerCase();
    if (rcardinality === 'multiple' || rcardinality === 'ordered') {
      reviewReasons.push(`Multi-response/ordered cardinality ("${rcardinality}") flattened to single-best review item.`);
    }
    const labels = getDescendantElements(lid, 'response_label');
    for (const lbl of labels) {
      const optId = getAttr(lbl, 'ident') || `opt-${options.length + 1}`;
      const text = extractQtiRichText(lbl);
      if (text) {
        options.push({
          id: optId,
          text,
          isCorrect: correctIds.has(optId),
        });
      }
    }
    const isTrueFalse =
      vendorQuestionType.includes('true_false') ||
      (options.length === 2 &&
        options.every((o) => /^(true|false|yes|no)$/i.test(o.text.trim())));
    questionKind = isTrueFalse ? 'true-false' : 'mcq';
    if (options.length === 0) {
      questionKind = 'unsupported';
      reviewReasons.push('No response_label choices found inside <response_lid>.');
    } else if (!options.some((o) => o.isCorrect)) {
      reviewReasons.push('No correct answer key detected in <resprocessing>.');
    }
  } else if (responseLids.length > 1) {
    questionKind = 'unsupported';
    reviewReasons.push(`Multiple <response_lid> interactions (${responseLids.length}) detected (likely matching/matrix).`);
  } else if (responseStrs.length > 0 || responseFibs.length > 0) {
    questionKind = responseStrs.length > 1 ? 'cloze' : 'short-answer';
    if (acceptedAnswers.length === 0) {
      reviewReasons.push('Short-answer/cloze question has no deterministic <varequal> answer key (open/manual grading).');
    }
    if (responseStrs.length > 1) {
      reviewReasons.push(`Multi-blank cloze (${responseStrs.length} blanks) should be reviewed for Lumina checkpoint layout.`);
    }
  } else {
    reviewReasons.push('Unrecognized QTI 1.2 interaction structure.');
  }

  const needsReview = reviewReasons.length > 0;
  if (needsReview) {
    ctx.warnings.push({
      code: 'QTI_NEEDS_REVIEW',
      severity: 'warning',
      message: `QTI 1.2 item "${itemId}" flagged for review: ${reviewReasons.join(' ')}`,
      manifestId: provenance.manifestId,
      resourceId: provenance.resourceId,
      sourcePath: provenance.sourcePath,
    });
  }

  return maybeAttachBsl(
    {
      id: ctx.nextNodeId(`q-${itemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24)}`),
      kind: 'checkpoint',
      qtiDialect: 'qti-1.2',
      questionKind,
      prompt,
      options,
      acceptedAnswers: questionKind === 'short-answer' || questionKind === 'cloze' ? acceptedAnswers : [],
      generalFeedback: feedbackText,
      needsReview,
      reviewReasons,
      provenance,
    },
    `${prompt} ${options.map((o) => o.text).join('. ')}`,
    ctx.bslAnnotator
  );
}

function liftQti2xItem(
  itemEl: XmlElementNode,
  dialect: ImsccQtiDialect,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext
): ImsccCheckpointNode {
  const itemId = getAttr(itemEl, 'identifier') || ctx.nextNodeId('qti2');
  const reviewReasons: string[] = [];

  const correctValues = new Set<string>();
  for (const rd of getDescendantElements(itemEl, 'responsedeclaration')) {
    const cr = getFirstChildElement(rd, 'correctresponse');
    if (cr) {
      for (const v of getDescendantElements(cr, 'value')) {
        const val = getElementText(v);
        if (val) correctValues.add(val);
      }
    }
  }

  const body = getFirstChildElement(itemEl, 'itembody') || itemEl;
  const choiceInteractions = getDescendantElements(body, 'choiceinteraction');
  const textEntryInteractions = getDescendantElements(body, 'textentryinteraction');
  const inlineChoiceInteractions = getDescendantElements(body, 'inlinechoiceinteraction');
  const unsupportedInteractions = [
    ...getDescendantElements(body, 'extendedtextinteraction'),
    ...getDescendantElements(body, 'matchinteraction'),
    ...getDescendantElements(body, 'orderinteraction'),
    ...getDescendantElements(body, 'hotspotinteraction'),
    ...getDescendantElements(body, 'graphicgapmatchinteraction'),
    ...getDescendantElements(body, 'sliderinteraction'),
  ];

  const promptEl = getDescendantElements(body, 'prompt')[0];
  const prompt =
    getElementText(promptEl) ||
    getChildElements(body, 'p').map((p) => getElementText(p)).filter(Boolean).join(' ') ||
    getAttr(itemEl, 'title') ||
    'Assessment Item';

  const feedbackText = getDescendantElements(itemEl, 'modalfeedback')
    .map((fb) => getElementText(fb))
    .filter(Boolean)[0];

  let questionKind: ImsccQuestionKind = 'unsupported';
  const options: ImsccCheckpointOption[] = [];
  const acceptedAnswers: string[] = [];

  if (unsupportedInteractions.length > 0) {
    const names = Array.from(new Set(unsupportedInteractions.map((u) => `<${u.name}>`))).join(', ');
    questionKind = 'unsupported';
    reviewReasons.push(`Unsupported QTI 2.x interaction(s): ${names}.`);
  } else if (choiceInteractions.length === 1) {
    const ci = choiceInteractions[0];
    const maxChoices = parseInt(getAttr(ci, 'maxchoices') || '1', 10);
    if (maxChoices !== 1) {
      reviewReasons.push(`choiceInteraction maxChoices="${maxChoices}" (multi-select) requires educator review.`);
    }
    for (const sc of getDescendantElements(ci, 'simplechoice')) {
      const optId = getAttr(sc, 'identifier') || `opt-${options.length + 1}`;
      const text = getElementText(sc);
      if (text) {
        options.push({
          id: optId,
          text,
          isCorrect: correctValues.has(optId),
        });
      }
    }
    const isTf =
      options.length === 2 && options.every((o) => /^(true|false|yes|no)$/i.test(o.text.trim()));
    questionKind = isTf ? 'true-false' : 'mcq';
    if (!options.some((o) => o.isCorrect)) {
      reviewReasons.push('No matching <correctResponse><value> found for choiceInteraction.');
    }
  } else if (textEntryInteractions.length > 0 || inlineChoiceInteractions.length > 0) {
    questionKind = textEntryInteractions.length + inlineChoiceInteractions.length > 1 ? 'cloze' : 'short-answer';
    acceptedAnswers.push(...Array.from(correctValues));
    if (acceptedAnswers.length === 0) {
      reviewReasons.push('Short-answer/cloze item has no <correctResponse> values.');
    }
    if (questionKind === 'cloze') {
      reviewReasons.push('Multi-gap cloze item lifted for review.');
    }
  } else {
    reviewReasons.push('No recognized QTI 2.x interaction element found in <itemBody>.');
  }

  const needsReview = reviewReasons.length > 0;
  if (needsReview) {
    ctx.warnings.push({
      code: 'QTI_NEEDS_REVIEW',
      severity: 'warning',
      message: `QTI 2.x item "${itemId}" flagged for review: ${reviewReasons.join(' ')}`,
      manifestId: provenance.manifestId,
      resourceId: provenance.resourceId,
      sourcePath: provenance.sourcePath,
    });
  }

  return maybeAttachBsl(
    {
      id: ctx.nextNodeId(`q-${itemId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 24)}`),
      kind: 'checkpoint',
      qtiDialect: dialect,
      questionKind,
      prompt,
      options,
      acceptedAnswers,
      generalFeedback: feedbackText,
      needsReview,
      reviewReasons,
      provenance,
    },
    `${prompt} ${options.map((o) => o.text).join('. ')}`,
    ctx.bslAnnotator
  );
}

/**
 * Best-effort QTI 1.2 & QTI 2.x assessment XML lifter.
 */
export function liftQtiXmlToCheckpoints(
  qtiXml: string,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext
): ImsccCheckpointNode[] {
  for (const xxe of detectXxeDeclarations(qtiXml)) {
    ctx.warnings.push({
      code: 'XXE_DECLARATION_STRIPPED',
      severity: 'warning',
      message: `${xxe} in QTI "${provenance.sourcePath}".`,
      manifestId: provenance.manifestId,
      resourceId: provenance.resourceId,
      sourcePath: provenance.sourcePath,
    });
  }

  const doc = parseXmlTree(qtiXml, 'xml');
  const dialect = detectQtiDialect(qtiXml, doc);

  if (dialect === 'qti-2.1' || dialect === 'qti-2.2') {
    const items = getDescendantElements(doc, 'assessmentitem');
    if (items.length > 0) {
      return items.map((it) => liftQti2xItem(it, dialect, provenance, ctx));
    }
  }

  const qti12Items = getDescendantElements(doc, 'item');
  if (qti12Items.length > 0) {
    return qti12Items.map((it) => liftQti12Item(it, provenance, ctx));
  }

  // Fallback stub checkpoint when QTI XML has no liftable items
  ctx.warnings.push({
    code: 'QTI_NEEDS_REVIEW',
    severity: 'warning',
    message: `QTI XML "${provenance.sourcePath}" contained no recognizable <item> or <assessmentItem> nodes.`,
    manifestId: provenance.manifestId,
    resourceId: provenance.resourceId,
    sourcePath: provenance.sourcePath,
  });
  return [
    {
      id: ctx.nextNodeId('q-unsupported'),
      kind: 'checkpoint',
      qtiDialect: dialect,
      questionKind: 'unsupported',
      prompt: `Unparsed QTI assessment (${provenance.sourcePath})`,
      options: [],
      acceptedAnswers: [],
      needsReview: true,
      reviewReasons: ['No <item> (QTI 1.2) or <assessmentItem> (QTI 2.x) elements found.'],
      provenance,
    },
  ];
}

export interface QtiResourceLiftOptions {
  /** Optional Canvas `non_cc_assessments/<id>.xml.qti` fallback payload */
  supplementalQtiXml?: string;
  /** Optional Canvas `<id>/assessment_meta.xml` descriptor */
  assessmentMetaXml?: string;
  /** Organization item title fallback */
  itemTitle?: string;
}

/**
 * Full QTI resource lifter supporting Canvas `assessment_qti.xml` + `non_cc_assessments/*.xml.qti`
 * fallback + `assessment_meta.xml` descriptions and graceful empty-assessment shells.
 */
export async function liftQtiResourceToNodes(
  qtiXml: string,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext,
  opts: QtiResourceLiftOptions = {}
): Promise<ImsccContentNode[]> {
  for (const xxe of detectXxeDeclarations(qtiXml)) {
    ctx.warnings.push({
      code: 'XXE_DECLARATION_STRIPPED',
      severity: 'warning',
      message: `${xxe} in QTI "${provenance.sourcePath}".`,
      manifestId: provenance.manifestId,
      resourceId: provenance.resourceId,
      sourcePath: provenance.sourcePath,
    });
  }

  const doc = parseXmlTree(qtiXml, 'xml');
  const dialect = detectQtiDialect(qtiXml, doc);

  if (dialect === 'qti-2.1' || dialect === 'qti-2.2') {
    const items = getDescendantElements(doc, 'assessmentitem');
    if (items.length > 0) {
      return items.map((it) => liftQti2xItem(it, dialect, provenance, ctx));
    }
  }

  const qti12Items = getDescendantElements(doc, 'item');
  if (qti12Items.length > 0) {
    return qti12Items.map((it) => liftQti12Item(it, provenance, ctx));
  }

  // Try Canvas supplemental `non_cc_assessments/<id>.xml.qti` when primary CC QTI has 0 items
  if (opts.supplementalQtiXml) {
    const supDoc = parseXmlTree(opts.supplementalQtiXml, 'xml');
    const supItems = getDescendantElements(supDoc, 'item');
    if (supItems.length > 0) {
      return supItems.map((it) => liftQti12Item(it, provenance, ctx));
    }
    const supItems2x = getDescendantElements(supDoc, 'assessmentitem');
    if (supItems2x.length > 0) {
      return supItems2x.map((it) => liftQti2xItem(it, detectQtiDialect(opts.supplementalQtiXml!, supDoc), provenance, ctx));
    }
  }

  // If the XML is a valid QTI <assessment> / <assessmentTest> shell with 0 authored questions,
  // lift any Canvas `assessment_meta.xml` description and metadata cleanly instead of failing.
  const assessmentEl =
    getDescendantElements(doc, 'assessment')[0] ||
    getDescendantElements(doc, 'assessmenttest')[0];
  if (assessmentEl) {
    const nodes: ImsccContentNode[] = [];
    let quizTitle = getAttr(assessmentEl, 'title') || opts.itemTitle || 'Assessment';
    const metaDetails: string[] = [];

    if (opts.assessmentMetaXml) {
      const metaDoc = parseXmlTree(opts.assessmentMetaXml, 'xml');
      const metaTitle = getElementText(getDescendantElements(metaDoc, 'title')[0]);
      if (metaTitle) quizTitle = metaTitle;
      const quizType = getElementText(getDescendantElements(metaDoc, 'quiz_type')[0]);
      const points = getElementText(getDescendantElements(metaDoc, 'points_possible')[0]);
      const attempts = getElementText(getDescendantElements(metaDoc, 'allowed_attempts')[0]);
      if (quizType) metaDetails.push(`Type: ${quizType.replace(/_/g, ' ')}`);
      if (points) metaDetails.push(`Points: ${points}`);
      if (attempts) metaDetails.push(`Attempts: ${attempts === '-1' ? 'unlimited' : attempts}`);

      const descRaw = getElementText(getDescendantElements(metaDoc, 'description')[0]);
      if (descRaw) {
        if (/<[a-z]/i.test(descRaw)) {
          const descNodes = await liftHtmlToAstNodes(descRaw, provenance, ctx);
          nodes.push(...descNodes);
        } else {
          nodes.push(
            maybeAttachBsl(
              {
                id: ctx.nextNodeId('p'),
                kind: 'paragraph',
                text: descRaw,
                provenance,
              },
              descRaw,
              ctx.bslAnnotator
            )
          );
        }
      }
    }

    const summaryText = [
      `${quizTitle} contains 0 authored questions in the source IMSCC archive.`,
      metaDetails.length > 0 ? metaDetails.join(' · ') : '',
    ]
      .filter(Boolean)
      .join(' ');

    nodes.push(
      maybeAttachBsl(
        {
          id: ctx.nextNodeId('callout'),
          kind: 'callout',
          tone: 'note',
          title: 'Empty Assessment Shell',
          text: summaryText,
          provenance,
        },
        summaryText,
        ctx.bslAnnotator
      )
    );
    return nodes;
  }

  return liftQtiXmlToCheckpoints(qtiXml, provenance, ctx);
}

// ============================================================================
// 3. LTI LAUNCH & WEB LINK DESCRIPTOR LIFTERS (AIRGAP HONESTY STUBS)
// ============================================================================

export function liftLtiDescriptor(
  ltiXml: string,
  fallbackTitle: string,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext
): ImsccLtiLaunchStubNode {
  const doc = parseXmlTree(ltiXml, 'xml');
  const title = getElementText(getDescendantElements(doc, 'title')[0]) || fallbackTitle || 'External LTI Tool';
  const launchUrl =
    getElementText(getDescendantElements(doc, 'secure_launch_url')[0]) ||
    getElementText(getDescendantElements(doc, 'launch_url')[0]) ||
    undefined;
  const vendorCode = getElementText(getDescendantElements(doc, 'code')[0]) || undefined;
  const customParams: Record<string, string> = {};
  for (const prop of getDescendantElements(doc, 'property')) {
    const k = getAttr(prop, 'name');
    const v = getElementText(prop);
    if (k) customParams[k] = v;
  }

  ctx.warnings.push({
    code: 'LTI_LAUNCH_STUBBED',
    severity: 'warning',
    message: `External LTI tool "${title}" (${launchUrl || 'no launch URL'}) stubbed for offline/airgap honesty.`,
    manifestId: provenance.manifestId,
    resourceId: provenance.resourceId,
    sourcePath: provenance.sourcePath,
  });

  return maybeAttachBsl(
    {
      id: ctx.nextNodeId('lti'),
      kind: 'lti-launch',
      title,
      launchUrl,
      vendorCode,
      customParams,
      airgapNote:
        'External LTI tool launch requires a live LMS/network connection and is intentionally stubbed in offline Lumina.',
      provenance,
    },
    `External LTI activity unavailable offline: ${title}`,
    ctx.bslAnnotator
  );
}

export function liftWebLinkDescriptor(
  wlXml: string,
  fallbackTitle: string,
  provenance: ImsccProvenance,
  ctx: ContentLiftContext
): ImsccExternalLinkStubNode {
  const doc = parseXmlTree(wlXml, 'xml');
  const title = getElementText(getDescendantElements(doc, 'title')[0]) || fallbackTitle || 'External Web Link';
  const urlEl = getDescendantElements(doc, 'url')[0];
  const targetUrl = (urlEl ? getAttr(urlEl, 'href') || getElementText(urlEl) : '') || '(unspecified URL)';

  ctx.warnings.push({
    code: 'EXTERNAL_LINK_STUBBED',
    severity: 'info',
    message: `External web link "${title}" (${targetUrl}) stubbed for offline/airgap honesty.`,
    manifestId: provenance.manifestId,
    resourceId: provenance.resourceId,
    sourcePath: provenance.sourcePath,
  });

  return maybeAttachBsl(
    {
      id: ctx.nextNodeId('weblink'),
      kind: 'external-link',
      title,
      targetUrl,
      airgapNote: 'External web link requires internet access and is preserved as an honest offline stub.',
      provenance: { ...provenance, rawHref: targetUrl },
    },
    `External web link unavailable offline: ${title}`,
    ctx.bslAnnotator
  );
}
