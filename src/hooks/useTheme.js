import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'breatheeasy-theme';
const DARK_MODE_QUERY = '(prefers-color-scheme: dark)';
const THEME_MODES = ['system', 'light', 'dark'];

/** @typedef {'system'|'light'|'dark'} ThemeMode */
/** @typedef {'light'|'dark'} ResolvedTheme */

/**
 * Read the saved theme without assuming browser APIs are available.
 * @returns {ThemeMode}
 */
function getStoredTheme() {
  if (typeof window === 'undefined') return 'system';

  try {
    const storedTheme = window.localStorage.getItem(STORAGE_KEY);
    return THEME_MODES.includes(storedTheme) ? storedTheme : 'system';
  } catch {
    return 'system';
  }
}

/**
 * Get the operating-system color preference when matchMedia is supported.
 * @returns {MediaQueryList|null}
 */
function getDarkModeQuery() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;

  try {
    return window.matchMedia(DARK_MODE_QUERY);
  } catch {
    return null;
  }
}

/**
 * Persist the theme preference and keep the document color scheme in sync.
 * Browser APIs are accessed only after mounting or behind availability guards.
 * @returns {{theme:ThemeMode,setTheme:(theme:ThemeMode)=>void,resolvedTheme:ResolvedTheme}}
 */
export function useTheme() {
  const [theme, setThemeState] = useState(getStoredTheme);
  const [systemPrefersDark, setSystemPrefersDark] = useState(
    () => getDarkModeQuery()?.matches ?? false,
  );
  const resolvedTheme = theme === 'system' ? (systemPrefersDark ? 'dark' : 'light') : theme;

  const setTheme = useCallback((nextTheme) => {
    if (THEME_MODES.includes(nextTheme)) {
      setThemeState(nextTheme);
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The selected theme still works when storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    if (theme !== 'system') return undefined;

    const mediaQuery = getDarkModeQuery();
    if (!mediaQuery) return undefined;

    const updateSystemTheme = (event) => setSystemPrefersDark(event.matches);
    setSystemPrefersDark(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', updateSystemTheme);
      return () => mediaQuery.removeEventListener('change', updateSystemTheme);
    }

    if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(updateSystemTheme);
      return () => mediaQuery.removeListener(updateSystemTheme);
    }

    return undefined;
  }, [theme]);

  return { theme, setTheme, resolvedTheme };
}
