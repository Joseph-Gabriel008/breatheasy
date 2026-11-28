import { useCallback, useEffect, useRef, useState } from 'react';
import { requestAdvice } from '../services/adviceService.js';
import { buildFallbackPlan } from '../utils/fallbackPlan.js';

/**
 * Manage personalized plan requests and safe local fallbacks.
 * @param {{current:object,forecast:Array<object>}|null} airQuality
 * @param {object} profile
 * @param {string} language
 * @returns {object}
 */
export function useAdvice(airQuality, profile, language) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('fallback');
  const controllerRef = useRef(null);
  const hasGenerated = useRef(false);

  const generate = useCallback(async () => {
    if (!airQuality?.current) return;
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError('');

    try {
      const result = await requestAdvice(
        {
          aqi: airQuality.current,
          forecast: airQuality.forecast || [],
          profile,
          language,
        },
        { signal: controller.signal },
      );
      if (!controller.signal.aborted) {
        setPlan(result.plan);
        setSource(result.source);
      }
    } catch (requestError) {
      if (requestError.name === 'AbortError') return;
      setPlan(
        buildFallbackPlan({
          aqi: airQuality.current,
          forecast: airQuality.forecast,
          profile,
          language,
        }),
      );
      setSource('fallback');
      setError('Live personalization is unavailable. Your rule-based safety plan is ready.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [airQuality, profile, language]);

  useEffect(() => {
    if (!airQuality?.current || hasGenerated.current) return undefined;
    const timer = globalThis.setTimeout(() => {
      if (!hasGenerated.current) {
        hasGenerated.current = true;
        generate();
      }
    }, 500);
    return () => globalThis.clearTimeout(timer);
  }, [airQuality, generate]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  return { plan, loading, error, source, generate };
}
