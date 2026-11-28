import { describe, expect, it } from 'vitest';
import { checkRateLimit, createRateLimiter, resetRateLimits } from '../../api/_lib/rateLimit.js';

describe('in-memory rate limiting', () => {
  it('enforces a configurable fixed window independently per IP', () => {
    let now = 1000;
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 5000,
      now: () => now,
      cleanupIntervalMs: 0,
    });
    const first = limiter.check('192.0.2.1');
    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    const second = limiter.check('192.0.2.1');
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    const blocked = limiter.check('192.0.2.1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfter).toBe(5);
    expect(limiter.check('192.0.2.2').allowed).toBe(true);
    now += 5000;
    expect(limiter.check('192.0.2.1').allowed).toBe(true);
  });

  it('cleans expired entries and can be reset', () => {
    let now = 0;
    const store = new Map();
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 100,
      now: () => now,
      store,
      cleanupIntervalMs: 0,
    });
    limiter.check('192.0.2.1');
    limiter.check('192.0.2.2');
    expect(limiter.size()).toBe(2);
    now = 101;
    limiter.cleanup();
    expect(limiter.size()).toBe(0);
    limiter.check('192.0.2.3');
    limiter.reset();
    expect(limiter.size()).toBe(0);
  });

  it('bounds the store by evicting the entry with the earliest reset', () => {
    let now = 0;
    const limiter = createRateLimiter({
      limit: 5,
      windowMs: 1000,
      now: () => now,
      cleanupIntervalMs: 0,
      maxEntries: 2,
    });
    limiter.check('first');
    now = 100;
    limiter.check('second');
    now = 200;
    limiter.check('third');
    expect(limiter.size()).toBe(2);
    expect(limiter.check('first').allowed).toBe(true);
  });

  it('supports the shared checkRateLimit API and test reset', () => {
    resetRateLimits();
    expect(checkRateLimit('192.0.2.8', { limit: 1, windowMs: 1000 }).allowed).toBe(true);
    expect(checkRateLimit('192.0.2.8', { limit: 1, windowMs: 1000 }).allowed).toBe(false);
    resetRateLimits();
    expect(checkRateLimit('192.0.2.8', { limit: 1, windowMs: 1000 }).allowed).toBe(true);
  });

  it('rejects invalid limiter configuration', () => {
    expect(() => createRateLimiter({ limit: 0, windowMs: 1000 })).toThrow(RangeError);
    expect(() => createRateLimiter({ limit: 1, windowMs: 0 })).toThrow(RangeError);
    expect(() => createRateLimiter({ limit: 1, windowMs: 1000, maxEntries: 0 })).toThrow(
      RangeError,
    );
  });
});
