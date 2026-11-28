import { describe, expect, it } from 'vitest';
import { formatWindowRange } from '../../src/utils/timeFormat.js';

describe('formatWindowRange', () => {
  it('formats a same-day window with start and end times', () => {
    expect(formatWindowRange({ start: '2026-11-27T11:00', durationHours: 4 })).toBe('11:00–15:00');
  });

  it('includes dates when a window crosses midnight', () => {
    const label = formatWindowRange({ start: '2026-11-27T17:00', durationHours: 24 });
    const [start, end] = label.split('–');
    expect(start).not.toBe(end);
    expect(label).toContain('Nov');
  });
});
