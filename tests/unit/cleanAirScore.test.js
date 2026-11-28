import { describe, expect, it } from 'vitest';
import { calculateCleanAirScore, calculateStreak } from '../../src/utils/cleanAirScore.js';

describe('calculateCleanAirScore', () => {
  it('awards 100 for completed actions, active travel, and clean air', () => {
    expect(
      calculateCleanAirScore({
        checklist: [true, { completed: true }],
        commuteMode: 'bike',
        aqi: 0,
      }),
    ).toBe(100);
  });

  it('awards zero for no actions, a solo car, and very polluted air', () => {
    expect(calculateCleanAirScore({ checklist: [], commuteMode: 'car', aqi: 300 })).toBe(0);
  });

  it('combines checklist, commute, and air-quality components', () => {
    expect(
      calculateCleanAirScore({
        checklist: [true, { completed: true }, true, false],
        commuteMode: 'metro',
        aqi: 150,
      }),
    ).toBe(72);
  });

  it('ignores incomplete or malformed checklist entries', () => {
    expect(
      calculateCleanAirScore({
        checklist: [{ completed: 'yes' }, null, false],
        commuteMode: 'walk',
        aqi: 0,
      }),
    ).toBe(40);
  });

  it('accepts an air-quality record from the dashboard', () => {
    expect(calculateCleanAirScore({ checklist: [], commuteMode: 'walk', aqi: { usAqi: 0 } })).toBe(
      40,
    );
    expect(calculateCleanAirScore({ checklist: [], commuteMode: 'walk', aqi: { aqi: 300 } })).toBe(
      20,
    );
  });

  it('keeps scores bounded and gives no air-quality points for invalid AQI', () => {
    expect(calculateCleanAirScore({ checklist: [true], commuteMode: 'walk', aqi: 900 })).toBe(80);
    expect(
      calculateCleanAirScore({ checklist: [true], commuteMode: 'walk', aqi: Number.NaN }),
    ).toBe(80);
    expect(calculateCleanAirScore({ checklist: 'invalid', commuteMode: 'plane', aqi: 20 })).toBe(
      19,
    );
  });
});

describe('calculateStreak', () => {
  const today = new Date('2026-11-10T12:00:00Z');

  it('counts consecutive days including today', () => {
    expect(calculateStreak(['2026-11-08', '2026-11-09', '2026-11-10'], today)).toEqual({
      current: 3,
      best: 3,
    });
  });

  it('keeps a streak ending yesterday current until today is missed', () => {
    expect(calculateStreak(['2026-11-08', '2026-11-09', '2026-11-10'], '2026-11-11')).toEqual({
      current: 3,
      best: 3,
    });
    expect(calculateStreak(['2026-11-08', '2026-11-09'], '2026-11-11')).toEqual({
      current: 0,
      best: 2,
    });
  });

  it('separates the current run from the historical best', () => {
    expect(
      calculateStreak(['2026-11-01', '2026-11-02', '2026-11-05', '2026-11-06'], today),
    ).toEqual({ current: 0, best: 2 });
  });

  it('ignores duplicates, invalid dates, and future dates', () => {
    expect(
      calculateStreak(
        ['2026-11-09', '2026-11-09', 'invalid', '2026-11-12', new Date('2026-11-10T23:00:00Z')],
        today,
      ),
    ).toEqual({ current: 2, best: 2 });
  });

  it('handles empty input and an invalid today value', () => {
    expect(calculateStreak([], today)).toEqual({ current: 0, best: 0 });
    expect(calculateStreak(['2026-11-10'], 'not-a-date')).toEqual({ current: 0, best: 0 });
  });
});
