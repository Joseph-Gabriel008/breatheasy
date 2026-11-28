import { useCallback, useEffect, useState } from 'react';

function getStoredValue(key, initialValue) {
  try {
    const stored = globalThis.localStorage.getItem(key);
    return stored ? JSON.parse(stored) : initialValue;
  } catch {
    return initialValue;
  }
}

/**
 * Persist a JSON-serializable value in localStorage.
 * @param {string} key
 * @param {unknown} initialValue
 * @returns {[unknown,Function]}
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => getStoredValue(key, initialValue));

  useEffect(() => {
    try {
      globalThis.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // The app remains usable when storage is unavailable.
    }
  }, [key, value]);

  const remove = useCallback(() => {
    try {
      globalThis.localStorage.removeItem(key);
    } catch {
      // Storage can be disabled by the browser.
    }
    setValue(initialValue);
  }, [initialValue, key]);

  return [value, setValue, remove];
}
