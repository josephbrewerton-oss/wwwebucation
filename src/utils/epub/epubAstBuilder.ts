// src/utils/epub/epubAstBuilder.ts
/**
 * Compiles a parsed EPUB book into a 100% Native Pure-SVG + Zero-JS AST Lumina Book Cartridge.
 *
 * Uses Lumina's built-in `storybook-reader` and `save-slots` skills so every imported EPUB
 * automatically receives:
 *  - Keyboard & touch page turning (Left/Right arrows, Prev/Next buttons, clickable page dots)
 *  - Live BSL / Makaton signing & multilingual subtitles via :subtitles / :keyframes
 *  - On-demand Read Aloud TTS (via #btn-read-page)
 *  - 3-slot persistent offline bookmarking (via `save-slots` + autoload)
 *  - Classroom smartboard pen annotation directly over book pages
 *  - Zero runtime JS overhead (pure declarative AST + W3C SVG)
 */

import type { ParsedEpubBook } from './epubParser';
import { escapeSvgText } from '../../surfaces/player/services/customCartridgeFactory';

export interface BuiltEpubCartridge {
  id: string;
  title: string;
  author: string;
  language: string;
  pageCount: number;
  chapterCount: number;
  truncated: boolean;
  svgMarkup: string;
  astSource: string;
}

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

export function buildEpubCartridgeAst(
  book: ParsedEpubBook,
  cleanId: string
): BuiltEpubCartridge {
  const pages = book.pages;
  const pageCount = pages.length;
  const maxPageIdx = Math.max(0, pageCount - 1);
  const safeTitle = escapeSvgText(book.title.slice(0, 48));
  const safeAuthor = escapeSvgText(book.author.slice(0, 34));

  // Build SVG page spreads (#book-page-0 .. #book-page-(N-1))
  const pageGroupsSvg = pages
    .map((p, idx) => {
      const displayAttr = idx === 0 ? 'inline' : 'none';
      const chapterLabel = escapeSvgText(p.chapterTitle.slice(0, 56));
      const linesSvg = p.lines
        .map((line, li) => {
          if (!line) return '';
          const y = 136 + li * 23;
          return `      <text x="86" y="${y}" fill="#1e293b" font-size="15.5" font-family="Georgia, 'Times New Roman', serif">${escapeSvgText(line)}</text>`;
        })
        .filter(Boolean)
        .join('\n');

      return `    <g id="book-page-${idx}" display="${displayAttr}">
      <text x="86" y="106" fill="#0369a1" font-size="12" font-weight="800" letter-spacing="0.8" font-family="system-ui, sans-serif">${chapterLabel}</text>
      <line x1="86" y1="114" x2="714" y2="114" stroke="#e2e8f0" stroke-width="1.5"/>
${linesSvg}
    </g>`;
    })
    .join('\n');

  // Build clickable progress dots (up to 16 evenly sampled dots for long books, or 1 per page <= 16)
  const dotIndices: number[] = [];
  const maxDots = Math.min(pageCount, 16);
  for (let d = 0; d < maxDots; d++) {
    const targetPage = maxDots === pageCount ? d : Math.round((d / Math.max(1, maxDots - 1)) * maxPageIdx);
    if (!dotIndices.includes(targetPage)) dotIndices.push(targetPage);
  }
  const dotsSpan = (dotIndices.length - 1) * 18;
  const dotStartX = 400 - dotsSpan / 2;
  const dotsSvg = dotIndices
    .map((pg, di) => {
      const cx = (dotStartX + di * 18).toFixed(1);
      const fill = pg === 0 ? '#0284c7' : '#cbd5e1';
      return `      <circle id="page-dot-${pg}" class="page-dot" data-page="${pg}" cx="${cx}" cy="446" r="5.5" fill="${fill}" style="cursor:pointer"/>`;
    })
    .join('\n');

  const svgMarkup = `<svg viewBox="0 0 800 480" xmlns="http://www.w3.org/2000/svg" role="document" aria-label="${safeTitle}">
  <defs>
    <linearGradient id="epub-desk-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="100%" stop-color="#1e293b"/>
    </linearGradient>
    <linearGradient id="epub-paper-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fffdf8"/>
      <stop offset="100%" stop-color="#f8f4ea"/>
    </linearGradient>
  </defs>
  <rect width="800" height="480" fill="url(#epub-desk-bg)"/>
  <g id="scene-root">
    <!-- Top Header Ribbon -->
    <rect x="48" y="16" width="704" height="48" rx="12" fill="#0b1324" stroke="#334155" stroke-width="1.5"/>
    <text x="68" y="38" fill="#f8fafc" font-size="14" font-weight="800" font-family="system-ui, sans-serif">📖 ${safeTitle}</text>
    <text x="68" y="54" fill="#94a3b8" font-size="10.5" font-family="system-ui, sans-serif">${safeAuthor} · Offline EPUB Book</text>
    <text id="book-page-num" x="732" y="45" fill="#38bdf8" font-size="12" font-weight="800" text-anchor="end" font-family="monospace">Page 1 of ${pageCount}</text>

    <!-- Open Book Parchment Surface -->
    <rect x="48" y="74" width="704" height="338" rx="14" fill="url(#epub-paper-bg)" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="48" y="74" width="14" height="338" rx="6" fill="#e2d9c8"/>
${pageGroupsSvg}

    <!-- Bottom Interactive Reader Bar (Zero-JS Declarative Skills) -->
    <g id="btn-prev-page" style="cursor:pointer">
      <rect x="48" y="424" width="94" height="40" rx="10" fill="#1e293b" stroke="#475569" stroke-width="1.5"/>
      <text x="95" y="449" fill="#f8fafc" font-size="12.5" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">◀ Prev</text>
    </g>
    <g id="btn-read-page" style="cursor:pointer">
      <rect x="152" y="424" width="114" height="40" rx="10" fill="#0284c7" stroke="#38bdf8" stroke-width="1.5"/>
      <text x="209" y="449" fill="#ffffff" font-size="12" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">🔊 Read Page</text>
    </g>
    <g id="epub-dots">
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

  const pageTextArgs = pages
    .map((p) => `'${escapeSingleQuotedExpr(p.spokenText.slice(0, 320))}'`)
    .join(' ');

  const subtitlesAst = pages
    .map((p, idx) => {
      const start = (idx / pageCount).toFixed(3);
      const end = ((idx + 1) / pageCount).toFixed(3);
      return `    (:start ${start} :end ${end} :en "${escapeAstQuoted(p.spokenText.slice(0, 280))}")`;
    })
    .join('\n');

  const keyframesAst = pages
    .map((p, idx) => {
      const t = (idx / pageCount).toFixed(3);
      return `    (:t ${t} :title "${escapeAstQuoted(`Page ${idx + 1}: ${p.chapterTitle}`)}" :rule "${escapeAstQuoted(p.spokenText.slice(0, 140))}")`;
    })
    .join('\n');

  const pageBindingsAst = pages
    .map(
      (_p, idx) =>
        `    (:target "#book-page-${idx}" :attr "display" :expr "(if (= (clamp (round (or page 0)) 0 ${maxPageIdx}) ${idx}) 'inline' 'none')")`
    )
    .join('\n');

  const dotBindingsAst = dotIndices
    .map(
      (pg) =>
        `    (:target "#page-dot-${pg}" :attr "fill" :expr "(if (= (clamp (round (or page 0)) 0 ${maxPageIdx}) ${pg}) '#0284c7' '#cbd5e1')")`
    )
    .join('\n');

  const safeAstTitle = escapeAstQuoted(book.title);
  const saveNamespace = `epub_${cleanId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 28)}`;

  const astSource = `(:scene
  :id "${escapeAstQuoted(cleanId)}"
  :type "Slide"
  :title "${safeAstTitle}"
  :stage "OFFLINE EPUB READER"
  :duration ${Math.max(20, pageCount * 12).toFixed(1)}
  (:use-skill "storybook-reader" :pages ${pageCount} :hint-default "Use Prev/Next, arrow keys, or Read Page")
  (:use-skill "save-slots" :slots 3 :vars "page" :namespace "${saveNamespace}" :autoload 1 :save-target "#btn-save-slot")
  (:vars (
    (:var :name "page" :val 0 :min 0 :max ${maxPageIdx} :step 1 :label "Book Page")
    (:var :name "activeWord" :val "" :label "Selected Note")
    (:var :name "activePhonemes" :val "" :label "Phonemes")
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
  ))
  (:bindings (
${pageBindingsAst}
${dotBindingsAst}
    (:target "#book-page-num" :attr "textContent" :expr "(str 'Page ' (+ (clamp (round (or page 0)) 0 ${maxPageIdx}) 1) ' of ${pageCount}')")
    (:target "#save-status-txt" :attr "textContent" :expr "(if (= save_status 1) '✓ Bookmarked' '🔖 Bookmark')")
  ))
)`;

  return {
    id: cleanId,
    title: book.title,
    author: book.author,
    language: book.language,
    pageCount,
    chapterCount: book.chapterCount,
    truncated: book.truncated,
    svgMarkup,
    astSource,
  };
}
