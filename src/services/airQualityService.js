import { CACHE_TTL_MS } from '../utils/constants.js';
import { readCache, writeCache } from '../utils/cache.js';

const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_GEOCODING_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';
const memoryCache = new Map();

function cacheKey(location) {
  return `breatheeasy-aqi-v1:${location.latitude.toFixed(3)}:${location.longitude.toFixed(3)}`;
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`Air quality service returned ${response.status}`);
  }
  return response.json();
}

function numberOrNull(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function getForecast(payload, currentTime) {
  const hourly = payload.hourly || {};
  const times = hourly.time || [];
  const start = Math.max(
    0,
    times.findIndex((time) => time >= currentTime),
  );
  return times
    .map((time, index) => ({
      time,
      pm25: numberOrNull(hourly.pm2_5?.[index]),
      usAqi: numberOrNull(hourly.us_aqi?.[index]),
    }))
    .slice(start, start + 24)
    .filter((item) => item.pm25 !== null || item.usAqi !== null);
}

function getHistory(payload) {
  const hourly = payload.hourly || {};
  const times = hourly.time || [];
  const grouped = new Map();

  times.forEach((time, index) => {
    const date = time.slice(0, 10);
    const existing = grouped.get(date) || { pm25Total: 0, aqiTotal: 0, count: 0 };
    const pm25 = numberOrNull(hourly.pm2_5?.[index]);
    const aqi = numberOrNull(hourly.us_aqi?.[index]);
    if (pm25 !== null) existing.pm25Total += pm25;
    if (aqi !== null) existing.aqiTotal += aqi;
    existing.count += 1;
    grouped.set(date, existing);
  });

  return Array.from(grouped.entries())
    .map(([date, values]) => ({
      date,
      pm25: values.count ? values.pm25Total / values.count : null,
      usAqi: values.count ? values.aqiTotal / values.count : null,
    }))
    .slice(-7);
}

/**
 * Search for cities using Open-Meteo geocoding.
 * @param {string} query
 * @param {AbortSignal} [signal]
 * @returns {Promise<Array<object>>}
 */
export async function searchCities(query, signal) {
  const cleaned = query.trim();
  if (cleaned.length < 2) return [];
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(cleaned)}&count=6&language=en&format=json`;
  const payload = await fetchJson(url, { signal });
  return (payload.results || []).map((result) => ({
    id: String(result.id),
    name: result.name,
    admin1: result.admin1 || '',
    country: result.country || '',
    latitude: Number(result.latitude),
    longitude: Number(result.longitude),
  }));
}

/**
 * Resolve a browser location to the nearest available locality.
 * @param {number} latitude
 * @param {number} longitude
 * @param {AbortSignal} [signal]
 * @returns {Promise<object>}
 */
export async function reverseGeocode(latitude, longitude, signal) {
  const url = `${REVERSE_GEOCODING_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
  const result = await fetchJson(url, { signal });
  return {
    id: 'current-location',
    name: result.locality || result.city || result.principalSubdivision || 'Current location',
    admin1: result.principalSubdivision || '',
    country: result.countryName || '',
    latitude,
    longitude,
  };
}

function parseAirQuality(location, currentPayload, forecastPayload, historyPayload) {
  const current = currentPayload.current || {};
  return {
    location,
    current: {
      time: current.time || new Date().toISOString(),
      usAqi: numberOrNull(current.us_aqi),
      pm25: numberOrNull(current.pm2_5),
      pm10: numberOrNull(current.pm10),
      no2: numberOrNull(current.nitrogen_dioxide),
      o3: numberOrNull(current.ozone),
      co: numberOrNull(current.carbon_monoxide),
    },
    forecast: getForecast(forecastPayload, current.time),
    history: getHistory(historyPayload),
    fetchedAt: new Date().toISOString(),
    isStale: false,
  };
}

/**
 * Load current AQI, a 24-hour forecast, and seven-day history.
 * @param {{name:string,latitude:number,longitude:number}} location
 * @param {{signal?:AbortSignal,force?:boolean}} [options]
 * @returns {Promise<object>}
 */
export async function getAirQuality(location, { signal, force = false } = {}) {
  if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) {
    throw new Error('A valid location is required');
  }

  const key = cacheKey(location);
  const memory = memoryCache.get(key);
  if (!force && memory && Date.now() - memory.cachedAt < CACHE_TTL_MS) return memory.data;
  if (!force) {
    const stored = readCache(key, CACHE_TTL_MS, globalThis.sessionStorage);
    if (stored?.data) {
      memoryCache.set(key, stored);
      return stored.data;
    }
  }

  const coordinates = `latitude=${location.latitude}&longitude=${location.longitude}&timezone=auto`;
  const currentUrl = `${AIR_QUALITY_URL}?${coordinates}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,carbon_monoxide`;
  const forecastUrl = `${AIR_QUALITY_URL}?${coordinates}&hourly=pm2_5,us_aqi&forecast_days=2`;
  const historyUrl = `${AIR_QUALITY_URL}?${coordinates}&hourly=pm2_5,us_aqi&past_days=7&forecast_days=1`;
  const [currentPayload, forecastPayload, historyPayload] = await Promise.all([
    fetchJson(currentUrl, { signal }),
    fetchJson(forecastUrl, { signal }),
    fetchJson(historyUrl, { signal }),
  ]);

  const data = parseAirQuality(location, currentPayload, forecastPayload, historyPayload);
  const entry = { data, cachedAt: Date.now() };
  memoryCache.set(key, entry);
  writeCache(key, data, globalThis.sessionStorage);
  return data;
}

/**
 * Return a cached result even when its TTL has expired.
 * @param {{latitude:number,longitude:number}} location
 * @returns {object|null}
 */
export function getStaleAirQuality(location) {
  const key = cacheKey(location);
  const memory = memoryCache.get(key);
  const stored = readCache(key, Number.MAX_SAFE_INTEGER, globalThis.sessionStorage);
  const entry = memory || stored;
  if (!entry?.data) return null;
  return { ...entry.data, isStale: true };
}
