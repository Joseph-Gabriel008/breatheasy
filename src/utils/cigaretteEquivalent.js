import { CIGARETTE_EQUIVALENT_SOURCE, PM25_CIGARETTE_EQUIVALENT_UG_M3 } from './constants.js';

const OUTPUT_PRECISION = 2;

/**
 * Estimate a daily cigarette-equivalent communication value from PM2.5.
 * Invalid or negative readings return zero. This is not a biological dose estimate.
 * @param {number} pm25 PM2.5 concentration in µg/m³.
 * @returns {number} Estimated cigarettes per day, rounded to two decimals.
 */
export function estimateCigaretteEquivalent(pm25) {
  if (typeof pm25 !== 'number' || !Number.isFinite(pm25) || pm25 <= 0) return 0;
  return Number((pm25 / PM25_CIGARETTE_EQUIVALENT_UG_M3).toFixed(OUTPUT_PRECISION));
}

export { CIGARETTE_EQUIVALENT_SOURCE };
