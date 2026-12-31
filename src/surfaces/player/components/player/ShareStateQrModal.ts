// src/components/player/ShareStateQrModal.ts
/**
 * Classroom Lesson State Sharing & Offline QR Modal
 *
 * Strictly lazy-loaded on "Share State" click (0 bytes added to initial SPA boot).
 * Renders an exact deterministic URL hash (#st=v2.<payload>) + crisp pure-SVG QR code
 * with pure white quiet zone for back-of-classroom smartphone/tablet scanning.
 */

import {
  buildShareableStateUrl,
  type LessonStateSnapshot,
} from '../../../../utils/lessonStateCodec';
import { renderQrSvg } from '../../../../utils/offlineQrSvg';

export interface ShareStateQrModalProps {
  presetId: string;
  presetLabel: string;
  captureSnapshot: () => Promise<LessonStateSnapshot>;
  onClose: () => void;
}

export function renderShareStateQrModal(props: ShareStateQrModalProps): HTMLElement {
  const { presetId, presetLabel, captureSnapshot, onClose } = props;

  const wrapper = document.createElement('div');
  wrapper.className = 'lumina-share-state-drawer';
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', 'Share exact lesson state');
  wrapper.style.cssText =
    'padding:18px 20px; background:#0f172a; border-bottom:1px solid #1e293b; color:#f8fafc; font-family:system-ui,-apple-system,sans-serif;';

  const header = document.createElement('div');
  header.style.cssText =
    'display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;';

  const titleWrap = document.createElement('div');
  const titleEl = document.createElement('h3');
  titleEl.textContent = 'Share Exact Lesson State';
  titleEl.style.cssText = 'margin:0; font-size:0.98rem; font-weight:800; color:#f8fafc; letter-spacing:-0.01em;';
  const metaLine = document.createElement('p');
  metaLine.textContent = `${presetLabel} · Capturing live stage state…`;
  metaLine.style.cssText =
    'margin:3px 0 0; font-size:0.78rem; color:#94a3b8; font-variant-numeric:tabular-nums;';
  titleWrap.append(titleEl, metaLine);

  const actionsTop = document.createElement('div');
  actionsTop.style.cssText = 'display:flex; align-items:center; gap:8px; flex-wrap:wrap;';

  const refreshBtn = document.createElement('button');
  refreshBtn.type = 'button';
  refreshBtn.textContent = 'Refresh State';
  refreshBtn.style.cssText =
    'min-height:40px; padding:0 14px; border-radius:8px; background:#1e293b; color:#e2e8f0; border:1px solid #334155; font-size:0.8rem; font-weight:700; cursor:pointer; white-space:nowrap;';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'Close';
  closeBtn.style.cssText =
    'min-height:40px; padding:0 14px; border-radius:8px; background:#1e293b; color:#cbd5e1; border:1px solid #334155; font-size:0.8rem; font-weight:700; cursor:pointer; white-space:nowrap;';
  closeBtn.addEventListener('click', onClose);

  actionsTop.append(refreshBtn, closeBtn);
  header.append(titleWrap, actionsTop);
  wrapper.appendChild(header);

  const grid = document.createElement('div');
  grid.style.cssText =
    'display:grid; grid-template-columns:minmax(220px, 240px) minmax(0, 1fr); gap:18px; align-items:center;';

  // Pure-white quiet-zone container for crisp classroom QR scanning
  const qrCard = document.createElement('div');
  qrCard.style.cssText =
    'background:#ffffff; border-radius:10px; padding:12px; display:flex; align-items:center; justify-content:center; min-height:224px; box-shadow:0 4px 16px rgba(0,0,0,0.35);';
  qrCard.textContent = 'Generating QR…';

  const detailsCol = document.createElement('div');
  detailsCol.style.cssText = 'display:flex; flex-direction:column; gap:12px; min-width:0;';

  const desc = document.createElement('p');
  desc.textContent =
    'Students scan this code or open the link to jump straight to this exact board position or lab setup — works offline with zero server storage.';
  desc.style.cssText = 'margin:0; font-size:0.82rem; color:#cbd5e1; line-height:1.45;';

  const urlRow = document.createElement('div');
  urlRow.style.cssText = 'display:flex; gap:8px; align-items:stretch; flex-wrap:wrap;';

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.readOnly = true;
  urlInput.setAttribute('aria-label', 'Shareable lesson state URL');
  urlInput.style.cssText =
    'flex:1; min-width:200px; min-height:40px; padding:0 12px; border-radius:8px; background:#020617; color:#e2e8f0; border:1px solid #334155; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:0.78rem;';
  urlInput.addEventListener('focus', () => urlInput.select());

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.textContent = 'Copy Lesson Link';
  copyBtn.style.cssText =
    'min-height:40px; padding:0 16px; border-radius:8px; background:#0284c7; color:#ffffff; border:1px solid #38bdf8; font-size:0.8rem; font-weight:700; cursor:pointer; white-space:nowrap;';

  const statusLine = document.createElement('div');
  statusLine.setAttribute('role', 'status');
  statusLine.setAttribute('aria-live', 'polite');
  statusLine.style.cssText =
    'font-size:0.76rem; color:#94a3b8; font-variant-numeric:tabular-nums; min-height:18px;';

  urlRow.append(urlInput, copyBtn);
  detailsCol.append(desc, urlRow, statusLine);
  grid.append(qrCard, detailsCol);
  wrapper.appendChild(grid);

  let latestShareUrl = '';
  let disposed = false;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };
  document.addEventListener('keydown', onKeyDown);

  const observer = new MutationObserver(() => {
    if (!wrapper.isConnected) {
      disposed = true;
      document.removeEventListener('keydown', onKeyDown);
      observer.disconnect();
    }
  });
  if (typeof document !== 'undefined' && document.body) {
    observer.observe(document.body, { childList: true, subtree: true });
  }

  copyBtn.addEventListener('click', async () => {
    if (!latestShareUrl) return;
    try {
      await navigator.clipboard.writeText(latestShareUrl);
      copyBtn.textContent = 'Link Copied';
      statusLine.textContent = 'Lesson state link copied to clipboard.';
      statusLine.style.color = '#34d399';
      setTimeout(() => {
        if (disposed) return;
        copyBtn.textContent = 'Copy Lesson Link';
      }, 2200);
    } catch {
      urlInput.focus();
      urlInput.select();
      statusLine.textContent = 'Select and copy the URL above.';
      statusLine.style.color = '#fbbf24';
    }
  });

  async function generate() {
    refreshBtn.disabled = true;
    statusLine.textContent = 'Reading current stage state…';
    statusLine.style.color = '#94a3b8';
    try {
      const snapshot = await captureSnapshot();
      if (disposed) return;
      const safeSnapshot: LessonStateSnapshot = {
        ...snapshot,
        presetId: snapshot.presetId || presetId,
      };
      const built = buildShareableStateUrl(safeSnapshot);
      latestShareUrl = built.url;
      urlInput.value = built.url;

      const modeLabel =
        built.mode === 'chess'
          ? 'Chess position'
          : built.mode === 'draughts'
            ? 'Draughts position'
            : built.mode === 'circuit'
              ? 'Wired circuit'
              : built.mode === 'script'
                ? 'Script state'
                : 'Lab parameters';

      if (built.qrCompatible) {
        const qr = renderQrSvg(built.url, {
          sizePx: 216,
          ecLevel: 'M',
          ariaLabel: `QR code for ${presetLabel} lesson state`,
        });
        if (disposed) return;
        qrCard.style.background = '#ffffff';
        qrCard.style.color = '#0f172a';
        qrCard.innerHTML = qr.svg;
        metaLine.textContent = `${presetLabel} · ${modeLabel} · ${built.byteLength} B state · QR v${qr.version} (${qr.ecLevel}) · Offline`;
        if (built.fallbackReason) {
          statusLine.textContent = `Ready (QR + Link) — ${built.fallbackReason}`;
          statusLine.style.color = '#fbbf24';
        } else {
          statusLine.textContent = `Ready — ${built.hash.length} character URL hash with CRC-16 check.`;
          statusLine.style.color = '#94a3b8';
        }
      } else {
        // Graceful fallback: link is still valid and copyable even when URL exceeds offline QR v10 capacity
        qrCard.style.background = '#1e293b';
        qrCard.style.color = '#e2e8f0';
        qrCard.replaceChildren();
        const fallbackBox = document.createElement('div');
        fallbackBox.style.cssText = 'text-align:center; padding:12px; display:flex; flex-direction:column; gap:6px;';
        const heading = document.createElement('div');
        heading.textContent = 'Link-Only Mode';
        heading.style.cssText = 'font-size:0.86rem; font-weight:800; color:#fbbf24;';
        const detail = document.createElement('div');
        detail.textContent = `This state link is ${built.urlByteLength} bytes (above the ${built.maxQrBytes}-byte offline QR scan limit). Use "Copy Lesson Link" to share it directly.`;
        detail.style.cssText = 'font-size:0.75rem; color:#cbd5e1; line-height:1.45;';
        fallbackBox.append(heading, detail);
        qrCard.appendChild(fallbackBox);

        metaLine.textContent = `${presetLabel} · ${modeLabel} · ${built.byteLength} B state · Link-only fallback`;
        statusLine.textContent = built.exceedsSafeUrlLimit
          ? `Warning: ${built.fallbackReason}`
          : built.fallbackReason || `Link ready (${built.urlByteLength} B) — copy and share via chat, LMS, or local mesh.`;
        statusLine.style.color = built.exceedsSafeUrlLimit ? '#f87171' : '#fbbf24';
      }
    } catch (err: any) {
      if (disposed) return;
      qrCard.style.background = '#1e293b';
      qrCard.style.color = '#fca5a5';
      qrCard.textContent = 'State exceeds shareable link capacity';
      statusLine.textContent = err?.message || 'Could not capture lesson state from stage.';
      statusLine.style.color = '#f87171';
    } finally {
      if (!disposed) refreshBtn.disabled = false;
    }
  }

  refreshBtn.addEventListener('click', () => {
    void generate();
  });

  void generate();

  return wrapper;
}
