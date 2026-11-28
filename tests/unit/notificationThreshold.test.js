import { describe, expect, it } from 'vitest';
import { shouldNotify } from '../../src/utils/notificationThreshold.js';

const HOUR_MS = 60 * 60 * 1000;
const now = new Date('2026-11-01T08:00:00Z').getTime();

describe('shouldNotify', () => {
  it('notifies on an upward threshold crossing', () => {
    expect(shouldNotify({ current: 120, previous: 90, threshold: 100, now })).toBe(true);
    expect(shouldNotify({ current: 100, previous: 99, threshold: 100, now })).toBe(true);
  });

  it('does not notify when already above, falling, or below threshold', () => {
    expect(shouldNotify({ current: 130, previous: 120, threshold: 100, now })).toBe(false);
    expect(shouldNotify({ current: 90, previous: 130, threshold: 100, now })).toBe(false);
    expect(shouldNotify({ current: 80, previous: 70, threshold: 100, now })).toBe(false);
  });

  it('treats a first reading above threshold as a crossing', () => {
    expect(shouldNotify({ current: 140, threshold: 100, now })).toBe(true);
    expect(shouldNotify({ current: 80, threshold: 100, now })).toBe(false);
  });

  it('suppresses notifications during the cooldown', () => {
    expect(
      shouldNotify({
        current: 140,
        previous: 80,
        threshold: 100,
        lastNotifiedAt: now - 11 * HOUR_MS,
        now,
      }),
    ).toBe(false);
  });

  it('allows a new crossing exactly when the cooldown ends', () => {
    expect(
      shouldNotify({
        current: 140,
        previous: 80,
        threshold: 100,
        lastNotifiedAt: now - 12 * HOUR_MS,
        now,
      }),
    ).toBe(true);
  });

  it('supports a custom cooldown including zero', () => {
    expect(
      shouldNotify({
        current: 140,
        previous: 80,
        threshold: 100,
        lastNotifiedAt: now - HOUR_MS,
        cooldownHours: 2,
        now,
      }),
    ).toBe(false);
    expect(
      shouldNotify({
        current: 140,
        previous: 80,
        threshold: 100,
        lastNotifiedAt: now,
        cooldownHours: 0,
        now,
      }),
    ).toBe(true);
  });

  it('rejects invalid readings, timestamps, and cooldowns', () => {
    expect(shouldNotify({ current: Number.NaN, previous: 50, threshold: 100, now })).toBe(false);
    expect(shouldNotify({ current: 120, previous: '80', threshold: 100, now })).toBe(false);
    expect(shouldNotify({ current: 120, previous: 80, threshold: 501, now })).toBe(false);
    expect(
      shouldNotify({
        current: 120,
        previous: 80,
        threshold: 100,
        cooldownHours: -1,
        now,
      }),
    ).toBe(false);
    expect(
      shouldNotify({
        current: 120,
        previous: 80,
        threshold: 100,
        lastNotifiedAt: 'yesterday',
        now,
      }),
    ).toBe(false);
  });
});
