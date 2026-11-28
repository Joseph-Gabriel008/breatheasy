import { describe, expect, it } from 'vitest';
import { AQI_CATEGORIES, getAqiCategory } from '../../src/utils/aqiCategories.js';

describe('US AQI categories', () => {
  it.each([
    [0, 'good'],
    [50, 'good'],
    [51, 'moderate'],
    [100, 'moderate'],
    [101, 'unhealthy-sensitive'],
    [150, 'unhealthy-sensitive'],
    [151, 'unhealthy'],
    [200, 'unhealthy'],
    [201, 'very-unhealthy'],
    [300, 'very-unhealthy'],
    [301, 'hazardous'],
    [500, 'hazardous'],
  ])('maps AQI %i to %s', (aqi, key) => {
    expect(getAqiCategory(aqi)?.key).toBe(key);
  });

  it('uses the containing band for decimal AQI values', () => {
    expect(getAqiCategory(50.9).key).toBe('moderate');
    expect(getAqiCategory(100.9).key).toBe('unhealthy-sensitive');
    expect(getAqiCategory(300.9).key).toBe('hazardous');
  });

  it('keeps every reading above 300 hazardous', () => {
    expect(getAqiCategory(900).label).toBe('Hazardous');
  });

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY, '50', null])(
    'rejects invalid AQI input %s',
    (value) => {
      expect(getAqiCategory(value)).toBeNull();
    },
  );

  it('provides complete category metadata and EPA colors', () => {
    expect(AQI_CATEGORIES).toHaveLength(6);
    expect(AQI_CATEGORIES.map(({ color }) => color)).toEqual([
      '#00E400',
      '#FFFF00',
      '#FF7E00',
      '#FF0000',
      '#8F3F97',
      '#7E0023',
    ]);
    AQI_CATEGORIES.forEach((category) => {
      expect(category).toEqual(
        expect.objectContaining({
          key: expect.any(String),
          label: expect.any(String),
          textColor: expect.any(String),
          meaning: expect.any(String),
          icon: expect.any(String),
          action: expect.any(String),
        }),
      );
    });
  });
});
