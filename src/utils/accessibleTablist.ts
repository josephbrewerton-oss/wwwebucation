// src/utils/accessibleTablist.ts
/**
 * Zero-dependency WAI-ARIA Tablist + Fire TV / Android TV D-Pad roving tabindex helper.
 * Supports ArrowLeft/ArrowRight (or ArrowUp/ArrowDown), Home, End, and TV D-pad keys
 * without forcing synchronous layout reads or adding bundle overhead.
 */

export interface AccessibleTablistOptions {
  orientation?: 'horizontal' | 'vertical';
  /** Optional custom activation hook; defaults to clicking the newly focused tab button */
  onActivate?: (tab: HTMLElement, index: number) => void;
}

const NEXT_KEYS_H = new Set(['ArrowRight', 'DPadRight', 'Right']);
const PREV_KEYS_H = new Set(['ArrowLeft', 'DPadLeft', 'Left']);
const NEXT_KEYS_V = new Set(['ArrowDown', 'DPadDown', 'Down']);
const PREV_KEYS_V = new Set(['ArrowUp', 'DPadUp', 'Up']);
const ACTIVATE_KEYS = new Set(['Enter', ' ', 'Select', 'DPadCenter']);

export function syncTablistRovingTabindex(tablistEl: HTMLElement): void {
  const tabs = Array.from(tablistEl.querySelectorAll<HTMLElement>('[role="tab"]'));
  if (tabs.length === 0) return;
  let activeIdx = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
  if (activeIdx < 0) activeIdx = 0;
  tabs.forEach((tab, idx) => {
    tab.setAttribute('tabindex', idx === activeIdx ? '0' : '-1');
  });
}

export function wireAccessibleTablist(
  tablistEl: HTMLElement,
  options: AccessibleTablistOptions = {}
): () => void {
  const orientation = options.orientation || 'horizontal';
  if (!tablistEl.getAttribute('role')) {
    tablistEl.setAttribute('role', 'tablist');
  }
  tablistEl.setAttribute('aria-orientation', orientation);
  syncTablistRovingTabindex(tablistEl);

  const nextSet = orientation === 'vertical' ? NEXT_KEYS_V : NEXT_KEYS_H;
  const prevSet = orientation === 'vertical' ? PREV_KEYS_V : PREV_KEYS_H;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[role="tab"]');
    if (!target || !tablistEl.contains(target)) return;

    const tabs = Array.from(tablistEl.querySelectorAll<HTMLElement>('[role="tab"]')).filter(
      (t) => !(t as HTMLButtonElement).disabled && !t.hidden
    );
    if (tabs.length === 0) return;

    const currentIdx = tabs.indexOf(target);
    if (currentIdx < 0) return;

    let nextIdx = -1;
    if (nextSet.has(e.key)) {
      nextIdx = (currentIdx + 1) % tabs.length;
    } else if (prevSet.has(e.key)) {
      nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = tabs.length - 1;
    } else if (ACTIVATE_KEYS.has(e.key)) {
      e.preventDefault();
      if (options.onActivate) options.onActivate(target, currentIdx);
      else target.click();
      return;
    } else {
      return;
    }

    e.preventDefault();
    const nextTab = tabs[nextIdx];
    tabs.forEach((tab, idx) => tab.setAttribute('tabindex', idx === nextIdx ? '0' : '-1'));
    nextTab.focus();
    if (options.onActivate) {
      options.onActivate(nextTab, nextIdx);
    } else {
      nextTab.click();
    }
  };

  tablistEl.addEventListener('keydown', onKeyDown);
  return () => tablistEl.removeEventListener('keydown', onKeyDown);
}
