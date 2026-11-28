import { CLEAN_AIR_WEIGHTS, DAY_MS, LIMITS } from './constants.js';

const COMMUTE_SCORES = Object.freeze({
  walk: 100,
  bike: 100,
  bus: 80,
  metro: 85,
  'two-wheeler': 30,
  carpool: 60,
  car: 0,
});
const AQI_SCORE_FLOOR = 300;
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function aqiReading(value) {
  if (typeof value === 'number') return value;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const reading = Object.prototype.hasOwnProperty.call(value, 'usAqi') ? value.usAqi : value.aqi;
  return typeof reading === 'number' ? reading : null;
}

function dateKey(value) {
  let date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'string' && DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    date = new Date(Date.UTC(year, month - 1, day));
    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }
    return date.getTime();
  } else if (typeof value === 'string') {
    date = new Date(value);
  } else {
    return null;
  }
  if (!Number.isFinite(date.getTime())) return null;
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/**
 * Score completed checklist actions, commute emissions, and current air quality.
 * The components contribute 60, 20, and 20 points respectively.
 * @param {{checklist?:Array<boolean|{completed:boolean}>,commuteMode?:string,aqi?:number|{usAqi?:number,aqi?:number}}} [input]
 * @returns {number} A score from 0 to 100.
 */
export function calculateCleanAirScore({ checklist = [], commuteMode, aqi } = {}) {
  const entries = Array.isArray(checklist) ? checklist : [];
  const completed = entries.filter((entry) =>
    typeof entry === 'boolean'
      ? entry
      : entry && typeof entry === 'object' && entry.completed === true,
  ).length;
  const checklistPoints =
    entries.length > 0 ? (completed / entries.length) * CLEAN_AIR_WEIGHTS.checklist : 0;
  const commutePoints = Object.prototype.hasOwnProperty.call(COMMUTE_SCORES, commuteMode)
    ? (COMMUTE_SCORES[commuteMode] / 100) * CLEAN_AIR_WEIGHTS.commute
    : 0;
  const reading = aqiReading(aqi);
  const validAqi =
    typeof reading === 'number' && Number.isFinite(reading) && reading >= LIMITS.AQI_MIN;
  const airPoints = validAqi
    ? Math.max(0, 1 - Math.min(reading, AQI_SCORE_FLOOR) / AQI_SCORE_FLOOR) *
      CLEAN_AIR_WEIGHTS.airQuality
    : 0;
  return Math.round(Math.min(100, Math.max(0, checklistPoints + commutePoints + airPoints)));
}

/**
 * Calculate current and best consecutive-day activity streaks.
 * Today may be unfinished, so a streak ending yesterday still counts as current.
 * Future and invalid dates are ignored.
 * @param {Array<string|Date>} activeDates
 * @param {Date|string} [today]
 * @returns {{current:number,best:number}}
 */
export function calculateStreak(activeDates, today = new Date()) {
  if (!Array.isArray(activeDates)) return { current: 0, best: 0 };
  const todayKey = dateKey(today);
  if (todayKey === null) return { current: 0, best: 0 };
  const days = [
    ...new Set(activeDates.map(dateKey).filter((key) => key !== null && key <= todayKey)),
  ].sort((left, right) => left - right);
  let best = 0;
  let run = 0;
  let previous = null;
  days.forEach((day) => {
    run = previous !== null && day - previous === DAY_MS ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  });
  let current = 0;
  let cursor = days.includes(todayKey) ? todayKey : todayKey - DAY_MS;
  const activeSet = new Set(days);
  while (activeSet.has(cursor)) {
    current += 1;
    cursor -= DAY_MS;
  }
  return { current, best };
}
