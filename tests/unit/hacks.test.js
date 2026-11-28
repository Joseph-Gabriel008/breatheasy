import { describe, expect, it } from 'vitest';
import hacks from '../../src/data/hacks.json';

const REQUIRED_KEYS = [
  'id',
  'title',
  'category',
  'cost',
  'effort',
  'impact',
  'description',
  'why',
  'safety',
];

describe('clean-air hacks data', () => {
  it('contains at least 26 complete objects with unique IDs', () => {
    expect(hacks.length).toBeGreaterThanOrEqual(26);
    expect(new Set(hacks.map(({ id }) => id)).size).toBe(hacks.length);
    hacks.forEach((hack) => {
      expect(Object.keys(hack).sort()).toEqual([...REQUIRED_KEYS].sort());
      REQUIRED_KEYS.forEach((key) => {
        expect(typeof hack[key]).toBe('string');
        expect(hack[key].length).toBeGreaterThan(0);
      });
    });
  });

  it('uses the supported categories and rating values', () => {
    hacks.forEach((hack) => {
      expect(['ventilation', 'cooking', 'cleaning', 'filtration', 'plants', 'DIY']).toContain(
        hack.category,
      );
      expect(['free', 'low', 'medium']).toContain(hack.cost);
      expect(['low', 'medium', 'high']).toContain(hack.effort);
      expect(['low', 'medium', 'high']).toContain(hack.impact);
    });
  });

  it('includes accurate myth corrections and detailed DIY fan safety', () => {
    expect(hacks.some(({ why }) => why.startsWith('Myth:'))).toBe(true);
    const fan = hacks.find(({ id }) => id === 'box-fan-merv13');
    expect(fan.category).toBe('DIY');
    expect(fan.safety).toMatch(/rated power supply/);
    expect(fan.safety).toMatch(/never cover the motor/);
    expect(fan.safety).toMatch(/overheats/);
  });
});
