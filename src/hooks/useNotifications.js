import { useCallback, useEffect, useRef, useState } from 'react';
import { shouldNotify } from '../utils/notificationThreshold.js';
import { getAqiCategory } from '../utils/aqiCategories.js';
import { useLocalStorage } from './useLocalStorage.js';

const BRIEFING_CHECK_MS = 60 * 1000;

function getNotificationConstructor() {
  return typeof globalThis.Notification === 'function' ? globalThis.Notification : null;
}

/**
 * Manage opt-in browser notifications for briefings and AQI thresholds.
 * @param {{current:object}|null} airQuality
 * @param {number} threshold
 * @param {string} language
 * @returns {object}
 */
export function useNotifications(airQuality, threshold, language) {
  const NotificationClass = getNotificationConstructor();
  const supported = Boolean(NotificationClass);
  const [permission, setPermission] = useState(
    supported ? NotificationClass.permission : 'unsupported',
  );
  const [enabled, setEnabled] = useLocalStorage('breatheeasy-notifications-enabled', false);
  const lastAlertAt = useRef(0);
  const previousAqi = useRef(null);

  const show = useCallback(
    async (title, body) => {
      if (!supported || NotificationClass.permission !== 'granted') return false;
      const options = { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' };
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.getRegistration();
        if (registration) {
          await registration.showNotification(title, options);
          return true;
        }
      }
      new NotificationClass(title, options);
      return true;
    },
    [NotificationClass, supported],
  );

  const enable = useCallback(async () => {
    if (!supported) return 'unsupported';
    const result = await NotificationClass.requestPermission();
    setPermission(result);
    if (result === 'granted') setEnabled(true);
    return result;
  }, [NotificationClass, setEnabled, supported]);

  const disable = useCallback(() => setEnabled(false), [setEnabled]);

  const sendBriefing = useCallback(async () => {
    if (!airQuality?.current) return false;
    const category = getAqiCategory(airQuality.current.usAqi ?? 0);
    return show(
      language === 'hi'
        ? 'आज की हवा की ब्रीफिंग'
        : language === 'ta'
          ? 'இன்றைய காற்று நிலை'
          : 'Your morning air briefing',
      `${airQuality.location?.name || 'Your area'}: AQI ${airQuality.current.usAqi ?? '—'} · ${category.label}. ${category.action}`,
    );
  }, [airQuality, language, show]);

  const sendTest = useCallback(
    () =>
      show(
        'BreatheEasy alerts are on',
        'You will receive briefings and threshold alerts while the app is open.',
      ),
    [show],
  );

  useEffect(() => {
    if (!enabled || !airQuality?.current) return;
    const current = Number(airQuality.current.usAqi);
    const previous = previousAqi.current;
    previousAqi.current = current;
    if (previous === null || !Number.isFinite(current)) return;
    if (shouldNotify({ current, previous, threshold, lastNotifiedAt: lastAlertAt.current })) {
      const category = getAqiCategory(current);
      show(
        'Air quality threshold crossed',
        `${category.label}: AQI ${current}. ${category.action}`,
      );
      lastAlertAt.current = Date.now();
    }
  }, [airQuality, enabled, show, threshold]);

  useEffect(() => {
    if (!enabled || permission !== 'granted') return undefined;
    const checkBriefing = () => {
      const now = new Date();
      const today = now.toISOString().slice(0, 10);
      const lastSent = globalThis.localStorage.getItem('breatheeasy-last-briefing');
      if (now.getHours() >= 7 && lastSent !== today) {
        sendBriefing().then((sent) => {
          if (sent) globalThis.localStorage.setItem('breatheeasy-last-briefing', today);
        });
      }
    };
    checkBriefing();
    const timer = globalThis.setInterval(checkBriefing, BRIEFING_CHECK_MS);
    return () => globalThis.clearInterval(timer);
  }, [enabled, permission, sendBriefing]);

  return {
    supported,
    permission,
    enabled,
    enable,
    disable,
    sendBriefing,
    sendTest,
  };
}
