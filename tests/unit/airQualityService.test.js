import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getAirQuality, reverseGeocode } from '../../src/services/airQualityService.js';

function jsonResponse(payload) {
  return { ok: true, status: 200, json: async () => payload };
}

describe('airQualityService', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reverse geocodes coordinates to the nearest locality', async () => {
    fetch.mockResolvedValueOnce(
      jsonResponse({
        locality: 'Connaught Place',
        city: 'New Delhi',
        principalSubdivision: 'Delhi',
        countryName: 'India',
      }),
    );
    const result = await reverseGeocode(28.6315, 77.2167);
    expect(result).toEqual({
      id: 'current-location',
      name: 'Connaught Place',
      admin1: 'Delhi',
      country: 'India',
      latitude: 28.6315,
      longitude: 77.2167,
    });
  });

  it('caches current, forecast, and history data for ten minutes', async () => {
    fetch
      .mockResolvedValueOnce(
        jsonResponse({
          current: {
            time: '2026-11-27T12:00',
            us_aqi: 120,
            pm2_5: 42,
            pm10: 70,
            nitrogen_dioxide: 20,
            ozone: 50,
            carbon_monoxide: 500,
          },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          hourly: {
            time: ['2026-11-27T12:00', '2026-11-27T13:00'],
            pm2_5: [42, 38],
            us_aqi: [120, 110],
          },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          hourly: {
            time: ['2026-11-27T00:00', '2026-11-27T01:00'],
            pm2_5: [50, 30],
            us_aqi: [140, 100],
          },
        }),
      );

    const location = { name: 'Test City', latitude: 12.345, longitude: 67.891 };
    const first = await getAirQuality(location);
    const second = await getAirQuality(location);
    expect(first.current.usAqi).toBe(120);
    expect(first.forecast).toHaveLength(2);
    expect(first.history).toHaveLength(1);
    expect(second).toBe(first);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('forwards abort signals to all Open-Meteo requests', async () => {
    fetch.mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options.signal.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    const controller = new AbortController();
    const location = { name: 'Test City', latitude: 20.123, longitude: 70.456 };
    const request = getAirQuality(location, { signal: controller.signal });
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch.mock.calls.every(([, options]) => options.signal === controller.signal)).toBe(
      true,
    );
  });
});
