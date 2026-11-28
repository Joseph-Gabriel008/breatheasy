import { CACHE_TTL_MS } from './constants.js';

function defaultStorage() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

function isValidTimestamp(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/**
 * Read a fresh cache entry. The returned shape is { data, cachedAt }.
 * Missing, malformed, expired, or inaccessible storage returns null.
 * @param {string} key
 * @param {number} [ttlMs]
 * @param {Storage|null} [storage]
 * @returns {{data:*,cachedAt:number}|null}
 */
export function readCache(key, ttlMs = CACHE_TTL_MS, storage = defaultStorage()) {
  if (
    typeof key !== 'string' ||
    key.length === 0 ||
    !storage ||
    typeof storage.getItem !== 'function' ||
    !Number.isFinite(ttlMs) ||
    ttlMs < 0
  ) {
    return null;
  }
  try {
    const raw = storage.getItem(key);
    if (typeof raw !== 'string') return null;
    const entry = JSON.parse(raw);
    if (!entry || typeof entry !== 'object' || !isValidTimestamp(entry.cachedAt)) return null;
    const age = Date.now() - entry.cachedAt;
    if (age < 0 || age >= ttlMs) {
      if (typeof storage.removeItem === 'function') storage.removeItem(key);
      return null;
    }
    if (!Object.prototype.hasOwnProperty.call(entry, 'data')) return null;
    return entry;
  } catch {
    return null;
  }
}

/**
 * Serialize a value into a timestamped cache entry without throwing on storage failures.
 * @param {string} key
 * @param {*} value
 * @param {Storage|null} [storage]
 * @returns {boolean} Whether the entry was stored.
 */
export function writeCache(key, value, storage = defaultStorage()) {
  if (
    typeof key !== 'string' ||
    key.length === 0 ||
    value === undefined ||
    !storage ||
    typeof storage.setItem !== 'function'
  ) {
    return false;
  }
  try {
    const entry = { data: value, cachedAt: Date.now() };
    storage.setItem(key, JSON.stringify(entry));
    return true;
  } catch {
    return false;
  }
}

/**
 * Remove one cache entry, safely handling missing or inaccessible storage.
 * @param {string} key
 * @param {Storage|null} [storage]
 * @returns {boolean} Whether removal completed without an error.
 */
export function clearCache(key, storage = defaultStorage()) {
  if (typeof key !== 'string' || key.length === 0 || !storage) return false;
  try {
    if (typeof storage.removeItem !== 'function') return false;
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
