import { useEffect, useState } from 'react';

/**
 * Track browser connectivity.
 * @returns {boolean}
 */
export function useOnlineStatus() {
  const [online, setOnline] = useState(() => globalThis.navigator?.onLine ?? true);

  useEffect(() => {
    const update = () => setOnline(globalThis.navigator.onLine);
    globalThis.addEventListener('online', update);
    globalThis.addEventListener('offline', update);
    return () => {
      globalThis.removeEventListener('online', update);
      globalThis.removeEventListener('offline', update);
    };
  }, []);

  return online;
}
