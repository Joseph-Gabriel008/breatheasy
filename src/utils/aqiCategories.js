import { LIMITS } from './constants.js';

/** US EPA AQI categories in ascending order. */
export const AQI_CATEGORIES = Object.freeze([
  Object.freeze({
    key: 'good',
    label: 'Good',
    min: 0,
    max: 50,
    color: '#00E400',
    textColor: '#000000',
    meaning: 'Air quality is satisfactory and air pollution poses little or no risk.',
    icon: '✓',
    action: 'Enjoy outdoor activities; keep sensitive family members aware of local conditions.',
  }),
  Object.freeze({
    key: 'moderate',
    label: 'Moderate',
    min: 51,
    max: 100,
    color: '#FFFF00',
    textColor: '#000000',
    meaning: 'Air quality is acceptable; unusually sensitive people should watch for symptoms.',
    icon: '≈',
    action: 'Sensitive people can reduce prolonged or heavy exertion if symptoms occur.',
  }),
  Object.freeze({
    key: 'unhealthy-sensitive',
    label: 'Unhealthy for Sensitive Groups',
    min: 101,
    max: 150,
    color: '#FF7E00',
    textColor: '#000000',
    meaning:
      'Sensitive groups may experience health effects; the general public is less likely to be affected.',
    icon: '!',
    action:
      'Sensitive family members should limit prolonged outdoor exertion and consider a well-fitting mask.',
  }),
  Object.freeze({
    key: 'unhealthy',
    label: 'Unhealthy',
    min: 151,
    max: 200,
    color: '#FF0000',
    textColor: '#FFFFFF',
    meaning:
      'Everyone may begin to experience health effects; sensitive groups may experience more serious effects.',
    icon: '×',
    action:
      'Move activities indoors, reduce outdoor exertion, and use cleaner-air transport where possible.',
  }),
  Object.freeze({
    key: 'very-unhealthy',
    label: 'Very Unhealthy',
    min: 201,
    max: 300,
    color: '#8F3F97',
    textColor: '#FFFFFF',
    meaning: 'Health warnings of emergency conditions apply to the entire population.',
    icon: '⚠',
    action: 'Avoid outdoor activity; keep windows closed and run compatible air filtration.',
  }),
  Object.freeze({
    key: 'hazardous',
    label: 'Hazardous',
    min: 301,
    max: Number.POSITIVE_INFINITY,
    color: '#7E0023',
    textColor: '#FFFFFF',
    meaning: 'Emergency conditions: everyone is more likely to be affected.',
    icon: '☠',
    action:
      'Stay indoors in filtered air, postpone outdoor exercise, and seek care for breathing symptoms.',
  }),
]);

/**
 * Find the US AQI category for a finite, non-negative AQI value.
 * Decimal values belong to the band containing them; values above 500 remain hazardous.
 * @param {number} aqi
 * @returns {object|null} The matching category, or null for invalid input.
 */
export function getAqiCategory(aqi) {
  if (typeof aqi !== 'number' || !Number.isFinite(aqi) || aqi < LIMITS.AQI_MIN) {
    return null;
  }
  return AQI_CATEGORIES.find((category) => aqi <= category.max) || null;
}
