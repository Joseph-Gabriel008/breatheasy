/** Cache entries remain fresh for ten minutes. */
export const CACHE_TTL_MS = 10 * 60 * 1000;

/** User-facing searches are delayed by 400ms. */
export const DEBOUNCE_MS = 400;

/** Bounds and collection sizes used by the pure domain layer. */
export const LIMITS = Object.freeze({
  AQI_MIN: 0,
  AQI_MAX: 500,
  FAMILY_MIN: 1,
  FAMILY_MAX: 12,
  MAX_NAMED_MEMBERS: 12,
  AGE_MIN: 0,
  AGE_MAX: 120,
  MAX_TEXT_LENGTH: 240,
  MAX_MEMBER_NAME_LENGTH: 60,
  MAX_ID_LENGTH: 80,
  MAX_CHAT_MESSAGES: 6,
  MAX_MESSAGE_LENGTH: 1200,
  MAX_CHAT_REPLY_LENGTH: 6000,
  MAX_FORECAST_ITEMS: 72,
  MAX_PLAN_ITEMS: 24,
  MAX_PLAN_TEXT_LENGTH: 4000,
});

/** Supported household member roles. */
export const MEMBER_ROLES = Object.freeze(['infant', 'child', 'adult', 'elderly', 'pregnant']);

/** Supported commute modes, ordered from active to motorized. */
export const COMMUTE_MODES = Object.freeze([
  'walk',
  'bike',
  'bus',
  'metro',
  'two-wheeler',
  'car',
  'carpool',
]);

/** Supported household budget bands. */
export const BUDGET_LEVELS = Object.freeze(['low', 'medium', 'high']);

/** Supported interface languages. */
export const LANGUAGE_CODES = Object.freeze(['en', 'ta', 'hi']);

/** Canonical risk levels used in generated plans. */
export const RISK_LEVELS = Object.freeze(['low', 'moderate', 'high', 'very-high']);

/**
 * US EPA reference concentrations. These are regulatory benchmarks, not
 * individualized medical thresholds.
 */
export const POLLUTANT_LIMITS = Object.freeze({
  pm25: Object.freeze({ limit: 35, unit: 'µg/m³', averagingPeriod: '24 hours' }),
  pm10: Object.freeze({ limit: 150, unit: 'µg/m³', averagingPeriod: '24 hours' }),
  no2: Object.freeze({ limit: 100, unit: 'ppb', averagingPeriod: '1 hour' }),
  o3: Object.freeze({ limit: 0.07, unit: 'ppm', averagingPeriod: '8 hours' }),
  co: Object.freeze({ limit: 9, unit: 'ppm', averagingPeriod: '8 hours' }),
});

/**
 * Representative tailpipe CO2 estimates in kg per passenger-kilometre.
 * Real values vary with occupancy, grid mix, vehicle, and operating conditions.
 */
export const COMMUTE_CO2_KG_PER_KM = Object.freeze({
  walk: 0,
  bike: 0,
  bus: 0.068,
  metro: 0.041,
  'two-wheeler': 0.059,
  car: 0.171,
  carpool: 0.085,
});

/** Default one-way distance used when comparing commute emissions. */
export const DEFAULT_COMMUTE_DISTANCE_KM = 10;

/** Target equivalent air changes per hour for a room with a portable purifier. */
export const ACH_TARGET = 4.8;

/** Supported dimensions and their conversion to metres. */
export const UNIT_TO_METERS = Object.freeze({ ft: 0.3048, m: 1 });

/** PM2.5 concentration used by the cigarette-equivalence communication rule. */
export const PM25_CIGARETTE_EQUIVALENT_UG_M3 = 22;

/**
 * Source and limitation of the PM2.5 cigarette-equivalence estimate.
 * Berkeley Earth's rule of thumb compares 22µg/m³ of 24-hour average PM2.5
 * with roughly one cigarette per day. It compares population-level health
 * risks, not inhaled toxicant doses, and is not a medical equivalence.
 * @see https://berkeleyearth.org/our-impact-old/
 */
export const CIGARETTE_EQUIVALENT_SOURCE =
  'Berkeley Earth cigarette-equivalence rule of thumb: 22 µg/m³ of 24-hour average PM2.5 ≈ one cigarette/day. Population-risk comparison only; not an inhaled-dose or medical equivalence.';

/** Default notification cooldown in hours. */
export const NOTIFICATION_COOLDOWN_HOURS = 12;

/** Weighting for the three components of the clean-air score. */
export const CLEAN_AIR_WEIGHTS = Object.freeze({
  checklist: 60,
  commute: 20,
  airQuality: 20,
});

/** Milliseconds in one calendar day when normalizing streak dates. */
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Cautious AQI used when an input reading is unavailable. */
export const DEFAULT_AQI = 100;
