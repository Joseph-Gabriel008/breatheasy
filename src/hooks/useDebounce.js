import { useEffect, useState } from 'react';
import { DEBOUNCE_MS } from '../utils/constants.js';

/**
 * Delay a rapidly changing value.
 * @param {unknown} value
 * @param {number} [delay]
 * @returns {unknown}
 */
export function useDebounce(value, delay = DEBOUNCE_MS) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = globalThis.setTimeout(() => setDebounced(value), delay);
    return () => globalThis.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
