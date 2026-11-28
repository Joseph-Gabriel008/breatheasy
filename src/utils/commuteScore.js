import { getAqiCategory } from './aqiCategories.js';
import {
  COMMUTE_CO2_KG_PER_KM,
  COMMUTE_MODES,
  DEFAULT_AQI,
  DEFAULT_COMMUTE_DISTANCE_KM,
  LIMITS,
} from './constants.js';
import { validateCommuteMode } from './validators.js';

const COMMUTE_SCORE_WEIGHTS = Object.freeze({ exposure: 45, emissions: 30, suitability: 25 });
const MODE_EXPOSURE_FACTORS = Object.freeze({
  walk: 1,
  bike: 1,
  bus: 0.65,
  metro: 0.5,
  'two-wheeler': 0.95,
  car: 0.55,
  carpool: 0.55,
});
const MAX_EMISSIONS_FACTOR = Math.max(...Object.values(COMMUTE_CO2_KG_PER_KM));
const MAX_EXPOSURE_AQI = 300;
const HOURLY_WINDOW_MS = 60 * 60 * 1000;
const MAX_FORECAST_GAP_MS = 90 * 60 * 1000;
const MAX_WINDOW_AQI_CHANGE = 20;
const MAX_WINDOW_RESULTS = 6;
const ROUNDING_PRECISION = { aqi: 1, emissions: 3, score: 0 };

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function round(value, precision) {
  return Number(value.toFixed(precision));
}

function aqiFromRecord(record) {
  if (typeof record === 'number') return record;
  if (!record || typeof record !== 'object') return null;
  const reading = Object.prototype.hasOwnProperty.call(record, 'usAqi') ? record.usAqi : record.aqi;
  return typeof reading === 'number' && Number.isFinite(reading) ? reading : null;
}

function usableAqi(record) {
  const reading = aqiFromRecord(record);
  return reading !== null ? clamp(reading, LIMITS.AQI_MIN, LIMITS.AQI_MAX) : DEFAULT_AQI;
}

function addOneHour(time) {
  const hasExplicitZone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(time);
  const date = new Date(Date.parse(time) + HOURLY_WINDOW_MS);
  if (hasExplicitZone) return date.toISOString();
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function forecastPoints(forecast) {
  if (!Array.isArray(forecast)) return [];
  return forecast
    .slice(0, LIMITS.MAX_FORECAST_ITEMS)
    .map((item) => ({ item, aqi: aqiFromRecord(item) }))
    .filter(
      ({ item, aqi }) =>
        item &&
        typeof item === 'object' &&
        typeof item.time === 'string' &&
        aqi !== null &&
        aqi >= LIMITS.AQI_MIN &&
        aqi <= LIMITS.AQI_MAX &&
        Number.isFinite(Date.parse(item.time)),
    )
    .sort((left, right) => Date.parse(left.item.time) - Date.parse(right.item.time));
}

/**
 * Group contiguous hourly forecasts into the lowest-AQI departure windows.
 * Each result covers the grouped forecast hours plus one final hour.
 * @param {Array<{time:string,usAqi?:number,aqi?:number}>} forecast
 * @param {number} [limit]
 * @returns {Array<{start:string,end:string,label:string,averageAqi:number,peakAqi:number,durationHours:number}>}
 */
export function findBestDepartureWindows(forecast, limit = 2) {
  if (Number.isInteger(limit) && limit <= 0) return [];
  const resultLimit = Number.isInteger(limit) ? clamp(limit, 1, MAX_WINDOW_RESULTS) : 2;
  const points = forecastPoints(forecast);
  if (points.length === 0) return [];
  const groups = [];
  let group = [];
  points.forEach((point, index) => {
    const previous = points[index - 1];
    const gap = previous ? Date.parse(point.item.time) - Date.parse(previous.item.time) : null;
    const changedBand = previous && Math.abs(point.aqi - previous.aqi) > MAX_WINDOW_AQI_CHANGE;
    if (previous && (gap <= 0 || gap > MAX_FORECAST_GAP_MS || changedBand)) {
      groups.push(group);
      group = [];
    }
    group.push(point);
  });
  groups.push(group);
  return groups
    .map((items) => {
      const values = items.map(({ aqi }) => aqi);
      const average = values.reduce((total, value) => total + value, 0) / values.length;
      const category = getAqiCategory(average);
      return {
        start: items[0].item.time,
        end: addOneHour(items[items.length - 1].item.time),
        label: category ? `${category.label} air window` : 'Lower-AQI window',
        averageAqi: round(average, ROUNDING_PRECISION.aqi),
        peakAqi: Math.max(...values),
        durationHours: items.length,
      };
    })
    .sort(
      (left, right) =>
        left.averageAqi - right.averageAqi ||
        left.peakAqi - right.peakAqi ||
        Date.parse(left.start) - Date.parse(right.start),
    )
    .slice(0, resultLimit);
}

function exposureScore(aqi, mode) {
  const ambientScore =
    aqi <= 50 ? 100 : Math.max(0, 1 - (aqi - 50) / (MAX_EXPOSURE_AQI - 50)) * 100;
  return Math.round(clamp(ambientScore * MODE_EXPOSURE_FACTORS[mode], 0, 100));
}

function emissionsScore(mode) {
  return Math.round((1 - COMMUTE_CO2_KG_PER_KM[mode] / MAX_EMISSIONS_FACTOR) * 100);
}

function suitabilityScore(aqi, mode) {
  if (mode === 'walk' || mode === 'bike') {
    if (aqi <= 50) return 100;
    if (aqi <= 100) return 80;
    if (aqi <= 150) return 50;
    if (aqi <= 200) return 20;
    return 0;
  }
  if (mode === 'two-wheeler') {
    if (aqi <= 50) return 65;
    if (aqi <= 100) return 55;
    if (aqi <= 150) return 35;
    if (aqi <= 200) return 10;
    return 0;
  }
  if (mode === 'car') {
    if (aqi <= 50) return 55;
    if (aqi <= 100) return 60;
    if (aqi <= 150) return 70;
    if (aqi <= 200) return 78;
    return 85;
  }
  if (mode === 'carpool') {
    return aqi <= 100 ? 88 : aqi <= 200 ? 75 : 60;
  }
  if (mode === 'bus') return aqi <= 100 ? 90 : aqi <= 200 ? 78 : 62;
  return aqi <= 100 ? 95 : aqi <= 200 ? 85 : 70;
}

function reasonFor(mode, aqi, exposure) {
  const active = mode === 'walk' || mode === 'bike';
  if (active && aqi > 150) return 'Low emissions, but outdoor exposure is too high at this AQI.';
  if (active)
    return 'Zero tailpipe emissions; choose a low-AQI departure window and watch symptoms.';
  if (mode === 'metro')
    return 'Lower-emission enclosed transit with less roadside exposure than open travel.';
  if (mode === 'bus' || mode === 'carpool')
    return 'Shared transport lowers per-person emissions; keep windows closed in polluted air.';
  if (mode === 'two-wheeler')
    return 'Lower emissions than a solo car, but open-air exposure remains high.';
  if (exposure < 30)
    return 'An enclosed cabin reduces exposure, but solo driving has the highest estimated emissions.';
  return 'Enclosed travel offers protection, but solo driving has the highest estimated emissions.';
}

/**
 * Compare every supported commute mode using transparent 0–100 scores.
 * CO2 uses a representative 10km one-way trip and can be negative when an
 * option emits more than the current mode. Results are sorted best first.
 * @param {{aqi?:number|object,forecast?:Array<object>,currentMode?:string}} [input]
 * @returns {Array<{mode:string,exposureScore:number,emissionsScore:number,suitabilityScore:number,totalScore:number,estimatedCO2Kg:number,estimatedCO2SavedKg:number,reason:string,recommended:boolean}>}
 */
export function scoreCommuteOptions({ aqi, forecast = [], currentMode } = {}) {
  const referenceMode = validateCommuteMode(currentMode) ? currentMode : 'car';
  const currentAqi = usableAqi(aqi);
  const bestWindow = findBestDepartureWindows(forecast, 1)[0];
  const effectiveAqi = bestWindow ? Math.min(currentAqi, bestWindow.averageAqi) : currentAqi;
  const referenceFactor = COMMUTE_CO2_KG_PER_KM[referenceMode];
  const options = COMMUTE_MODES.map((mode) => {
    const exposure = exposureScore(effectiveAqi, mode);
    const emissions = emissionsScore(mode);
    const suitability = suitabilityScore(effectiveAqi, mode);
    const total = Math.round(
      (exposure * COMMUTE_SCORE_WEIGHTS.exposure +
        emissions * COMMUTE_SCORE_WEIGHTS.emissions +
        suitability * COMMUTE_SCORE_WEIGHTS.suitability) /
        100,
    );
    return {
      mode,
      exposureScore: exposure,
      emissionsScore: emissions,
      suitabilityScore: suitability,
      totalScore: clamp(total, 0, 100),
      estimatedCO2Kg: round(
        COMMUTE_CO2_KG_PER_KM[mode] * DEFAULT_COMMUTE_DISTANCE_KM,
        ROUNDING_PRECISION.emissions,
      ),
      estimatedCO2SavedKg: round(
        (referenceFactor - COMMUTE_CO2_KG_PER_KM[mode]) * DEFAULT_COMMUTE_DISTANCE_KM,
        ROUNDING_PRECISION.emissions,
      ),
      reason: reasonFor(mode, effectiveAqi, exposure),
      recommended: false,
    };
  }).sort(
    (left, right) =>
      right.totalScore - left.totalScore ||
      right.emissionsScore - left.emissionsScore ||
      COMMUTE_MODES.indexOf(left.mode) - COMMUTE_MODES.indexOf(right.mode),
  );
  if (options[0]) options[0].recommended = true;
  return options;
}

export { COMMUTE_CO2_KG_PER_KM, DEFAULT_COMMUTE_DISTANCE_KM, COMMUTE_SCORE_WEIGHTS };
