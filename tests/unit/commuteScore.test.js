import { describe, expect, it } from 'vitest';
import {
  COMMUTE_CO2_KG_PER_KM,
  findBestDepartureWindows,
  scoreCommuteOptions,
} from '../../src/utils/commuteScore.js';
import { COMMUTE_MODES, DEFAULT_COMMUTE_DISTANCE_KM } from '../../src/utils/constants.js';
import { forecast } from './fixtures.js';

describe('commute scoring', () => {
  it('compares all modes with bounded transparent scores', () => {
    const options = scoreCommuteOptions({ aqi: { usAqi: 90 }, currentMode: 'car' });
    expect(options.map(({ mode }) => mode)).toEqual(expect.arrayContaining(COMMUTE_MODES));
    expect(options).toHaveLength(7);
    options.forEach((option) => {
      ['exposureScore', 'emissionsScore', 'suitabilityScore', 'totalScore'].forEach((key) => {
        expect(option[key]).toBeGreaterThanOrEqual(0);
        expect(option[key]).toBeLessThanOrEqual(100);
      });
      expect(option.reason.length).toBeGreaterThan(0);
    });
  });

  it('recommends active travel in good air', () => {
    const [best] = scoreCommuteOptions({ aqi: 30, currentMode: 'car' });
    expect(['walk', 'bike']).toContain(best.mode);
    expect(best.totalScore).toBe(100);
    expect(best.recommended).toBe(true);
    expect(optionsRecommendedCount(scoreCommuteOptions({ aqi: 30 }))).toBe(1);
  });

  it('favors enclosed lower-emission transit in hazardous air', () => {
    const [best] = scoreCommuteOptions({ aqi: 350, currentMode: 'two-wheeler' });
    expect(best.mode).toBe('metro');
    expect(
      scoreCommuteOptions({ aqi: 350 }).find(({ mode }) => mode === 'walk').suitabilityScore,
    ).toBe(0);
  });

  it('calculates CO2 and savings against the current mode', () => {
    const options = scoreCommuteOptions({ aqi: 80, currentMode: 'car' });
    const car = options.find(({ mode }) => mode === 'car');
    const bike = options.find(({ mode }) => mode === 'bike');
    expect(car.estimatedCO2Kg).toBeCloseTo(0.171 * DEFAULT_COMMUTE_DISTANCE_KM, 3);
    expect(car.estimatedCO2SavedKg).toBe(0);
    expect(bike.estimatedCO2Kg).toBe(0);
    expect(bike.estimatedCO2SavedKg).toBeCloseTo(0.171 * DEFAULT_COMMUTE_DISTANCE_KM, 3);
  });

  it('allows negative savings when an option emits more than the current mode', () => {
    const car = scoreCommuteOptions({ aqi: 80, currentMode: 'walk' }).find(
      ({ mode }) => mode === 'car',
    );
    expect(car.estimatedCO2SavedKg).toBeLessThan(0);
  });

  it('uses a better forecast window to improve active-travel exposure', () => {
    const currentOnly = scoreCommuteOptions({ aqi: 180 }).find(({ mode }) => mode === 'bike');
    const withForecast = scoreCommuteOptions({ aqi: 180, forecast }).find(
      ({ mode }) => mode === 'bike',
    );
    expect(withForecast.exposureScore).toBeGreaterThan(currentOnly.exposureScore);
  });

  it('exports the shared emissions factors', () => {
    expect(COMMUTE_CO2_KG_PER_KM.walk).toBe(0);
    expect(COMMUTE_CO2_KG_PER_KM.metro).toBeLessThan(COMMUTE_CO2_KG_PER_KM.car);
  });
});

function optionsRecommendedCount(options) {
  return options.filter(({ recommended }) => recommended).length;
}

describe('findBestDepartureWindows', () => {
  it('groups similar adjacent readings and ranks lower-AQI windows first', () => {
    const windows = findBestDepartureWindows(forecast, 2);
    expect(windows).toHaveLength(2);
    expect(windows[0]).toMatchObject({
      start: '2026-11-01T10:00:00Z',
      end: '2026-11-01T11:00:00.000Z',
      averageAqi: 45,
      peakAqi: 45,
      durationHours: 1,
    });
    expect(windows[1]).toMatchObject({
      start: '2026-11-01T06:00:00Z',
      end: '2026-11-01T08:00:00.000Z',
      averageAqi: 57.5,
      peakAqi: 60,
      durationHours: 2,
    });
  });

  it('ignores invalid points, sorts unsorted forecasts, and honors limits', () => {
    const unsorted = [
      { time: '2026-11-01T10:00:00Z', usAqi: 40 },
      { time: 'not-a-date', usAqi: 1 },
      { time: '2026-11-01T06:00:00Z', usAqi: 80 },
      { time: '2026-11-01T07:00:00Z', usAqi: null },
    ];
    expect(findBestDepartureWindows(unsorted, 1)[0].averageAqi).toBe(40);
    expect(findBestDepartureWindows(unsorted, 0)).toEqual([]);
  });

  it('keeps Open-Meteo local times timezone-less when adding the final hour', () => {
    const [window] = findBestDepartureWindows([{ time: '2026-11-27T17:00', usAqi: 120 }]);
    expect(window.start).toBe('2026-11-27T17:00');
    expect(window.end).toBe('2026-11-27T18:00');
  });

  it('returns an empty array for missing or unusable forecasts', () => {
    expect(findBestDepartureWindows(null)).toEqual([]);
    expect(findBestDepartureWindows([{ time: '2026-11-01T06:00:00Z', aqi: 900 }])).toEqual([]);
  });
});
