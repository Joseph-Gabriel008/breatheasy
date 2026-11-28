import { useCallback, useEffect, useRef, useState } from 'react';
import { getAirQuality, getStaleAirQuality } from '../services/airQualityService.js';
import { CACHE_TTL_MS } from '../utils/constants.js';

/**
 * Load and refresh air quality for a location.
 * @param {{name:string,latitude:number,longitude:number}|null} location
 * @returns {object}
 */
export function useAirQuality(location) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshIndex, setRefreshIndex] = useState(0);
  const activeRequest = useRef(null);
  const forceNextRequest = useRef(false);

  const refresh = useCallback(() => {
    forceNextRequest.current = true;
    setRefreshIndex((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!location) {
      setData(null);
      return undefined;
    }

    const controller = new AbortController();
    activeRequest.current?.abort();
    activeRequest.current = controller;
    setLoading(true);
    setError('');

    const force = forceNextRequest.current;
    forceNextRequest.current = false;
    getAirQuality(location, { signal: controller.signal, force })
      .then((result) => setData(result))
      .catch((requestError) => {
        if (requestError.name === 'AbortError') return;
        const stale = getStaleAirQuality(location);
        if (stale) {
          setData(stale);
          setError('You are viewing cached air-quality data.');
        } else {
          setError('Live air quality is unavailable. Please try another city or refresh.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [location, refreshIndex]);

  useEffect(() => {
    if (!location) return undefined;
    const timer = globalThis.setInterval(refresh, CACHE_TTL_MS);
    const handleOnline = () => refresh();
    globalThis.addEventListener('online', handleOnline);
    return () => {
      globalThis.clearInterval(timer);
      globalThis.removeEventListener('online', handleOnline);
    };
  }, [location, refresh]);

  return { data, loading, error, refresh };
}
