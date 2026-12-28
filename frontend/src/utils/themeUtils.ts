import { useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'makonsense_theme';
const THEME_CHANGE_EVENT = 'makonsense-theme-change';

/**
 * Initializes the document theme from localStorage before or on mount.
 */
export function initThemeFromStorage(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') {
      document.documentElement.classList.add('dark');
      return true;
    }
    if (saved === 'light') {
      document.documentElement.classList.remove('dark');
      return false;
    }
  } catch {
    // ignore storage errors
  }
  return document.documentElement.classList.contains('dark');
}

/**
 * Toggles dark/light mode while suppressing CSS transitions for 1 frame
 * so colors, borders, and backgrounds snap cleanly instead of smearing.
 */
export function toggleThemeWithoutSmear(nextDark?: boolean): boolean {
  if (typeof document === 'undefined') return false;

  const currentDark = document.documentElement.classList.contains('dark');
  const targetDark = typeof nextDark === 'boolean' ? nextDark : !currentDark;

  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-theme-switch', 'true');
  styleEl.textContent = '*, *::before, *::after { transition: none !important; }';
  document.head.appendChild(styleEl);

  document.documentElement.classList.toggle('dark', targetDark);

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, targetDark ? 'dark' : 'light');
  } catch {
    // ignore storage errors
  }

  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: { isDark: targetDark } }));

  // Force synchronous reflow before re-enabling transitions
  void window.getComputedStyle(document.body).opacity;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      styleEl.remove();
    });
  });

  return targetDark;
}

/**
 * Reactive hook tracking `<html class="dark">` so imperative UI (e.g. MapLibre pins, canvases)
 * adapts immediately to Night and Light mode switches.
 */
export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () => setIsDark(document.documentElement.classList.contains('dark'));
    sync();

    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<{ isDark?: boolean }>).detail;
      if (typeof detail?.isDark === 'boolean') setIsDark(detail.isDark);
      else sync();
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener(THEME_CHANGE_EVENT, onCustom);

    return () => {
      observer.disconnect();
      window.removeEventListener(THEME_CHANGE_EVENT, onCustom);
    };
  }, []);

  return isDark;
}
