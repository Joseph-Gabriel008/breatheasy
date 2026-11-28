import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearCache, readCache, writeCache } from '../../src/utils/cache.js';
import { CACHE_TTL_MS } from '../../src/utils/constants.js';

class MemoryStorage {
  constructor() {
    this.values = new Map();
  }

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

describe('timestamped cache', () => {
  let storage;
  const start = new Date('2026-11-01T08:00:00Z').getTime();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(start);
    storage = new MemoryStorage();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes and reads a fresh entry with cachedAt', () => {
    const value = { usAqi: 85 };
    expect(writeCache('aqi', value, storage)).toBe(true);
    expect(readCache('aqi', CACHE_TTL_MS, storage)).toEqual({ data: value, cachedAt: start });
  });

  it('expires an entry at the TTL boundary and removes it', () => {
    writeCache('aqi', { usAqi: 85 }, storage);
    vi.advanceTimersByTime(CACHE_TTL_MS - 1);
    expect(readCache('aqi', CACHE_TTL_MS, storage)).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(readCache('aqi', CACHE_TTL_MS, storage)).toBeNull();
    expect(storage.getItem('aqi')).toBeNull();
  });

  it('returns null for corrupt JSON and malformed entries', () => {
    storage.setItem('bad-json', '{');
    storage.setItem('bad-shape', JSON.stringify({ data: 1, cachedAt: 'yesterday' }));
    expect(readCache('bad-json', CACHE_TTL_MS, storage)).toBeNull();
    expect(readCache('bad-shape', CACHE_TTL_MS, storage)).toBeNull();
  });

  it('handles missing keys and unavailable storage safely', () => {
    expect(readCache('missing', CACHE_TTL_MS, storage)).toBeNull();
    expect(readCache('aqi', CACHE_TTL_MS, null)).toBeNull();
    expect(writeCache('aqi', 10, null)).toBe(false);
    expect(clearCache('aqi', null)).toBe(false);
  });

  it('does not throw when storage methods fail', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('quota');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(readCache('aqi', CACHE_TTL_MS, broken)).toBeNull();
    expect(writeCache('aqi', 10, broken)).toBe(false);
    expect(clearCache('aqi', broken)).toBe(false);
  });

  it('rejects circular values and invalid keys without writing', () => {
    const circular = {};
    circular.self = circular;
    expect(writeCache('circular', circular, storage)).toBe(false);
    expect(writeCache('', 1, storage)).toBe(false);
    expect(writeCache('undefined', undefined, storage)).toBe(false);
    expect(storage.values.size).toBe(0);
  });

  it('clears one key without touching other entries', () => {
    writeCache('first', 1, storage);
    writeCache('second', 2, storage);
    expect(clearCache('first', storage)).toBe(true);
    expect(readCache('first', CACHE_TTL_MS, storage)).toBeNull();
    expect(readCache('second', CACHE_TTL_MS, storage)?.data).toBe(2);
  });

  it('rejects future timestamps and non-finite TTLs', () => {
    storage.setItem('future', JSON.stringify({ data: 1, cachedAt: start + 1000 }));
    expect(readCache('future', CACHE_TTL_MS, storage)).toBeNull();
    writeCache('aqi', 1, storage);
    expect(readCache('aqi', Number.POSITIVE_INFINITY, storage)).toBeNull();
  });
});
