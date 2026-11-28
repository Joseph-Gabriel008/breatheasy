import {
  BUDGET_LEVELS,
  COMMUTE_MODES,
  LANGUAGE_CODES,
  LIMITS,
  MEMBER_ROLES,
  RISK_LEVELS,
} from './constants.js';

const CONTROL_CHARACTER_MAX = 0x1f;
const CONTROL_CHARACTER_RANGE_MIN = 0x7f;
const CONTROL_CHARACTER_RANGE_MAX = 0x9f;
const HOME_KEYS = ['purifier', 'sealedWindows', 'exhaust'];
const INDOOR_HACK_KEYS = ['ventilation', 'cleaning', 'cooking', 'filtration', 'plants', 'diy'];

function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasOwn(record, key) {
  return Object.prototype.hasOwnProperty.call(record, key);
}

function safeLimit(value, fallback) {
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

function truncateSafely(value, maxLength) {
  if (value.length <= maxLength) return value;
  let result = value.slice(0, maxLength);
  const lastCode = result.charCodeAt(result.length - 1);
  if (lastCode >= 0xd800 && lastCode <= 0xdbff) result = result.slice(0, -1);
  return result;
}

/**
 * Remove control characters, trim surrounding whitespace, and cap text length.
 * Non-string input is treated as empty rather than coerced.
 * @param {*} value
 * @param {number} [maxLength]
 * @returns {string}
 */
export function sanitizeText(value, maxLength = LIMITS.MAX_TEXT_LENGTH) {
  if (typeof value !== 'string') return '';
  const limit = safeLimit(maxLength, LIMITS.MAX_TEXT_LENGTH);
  const cleaned = Array.from(value, (character) => {
    const code = character.codePointAt(0);
    const isControl =
      code <= CONTROL_CHARACTER_MAX ||
      (code >= CONTROL_CHARACTER_RANGE_MIN && code <= CONTROL_CHARACTER_RANGE_MAX);
    return isControl ? '' : character;
  })
    .join('')
    .trim();
  return truncateSafely(cleaned, limit);
}

/**
 * Check whether a commute mode is in the supported allow-list.
 * @param {*} mode
 * @returns {boolean}
 */
export function validateCommuteMode(mode) {
  return typeof mode === 'string' && COMMUTE_MODES.includes(mode);
}

/**
 * Check whether a language code is supported.
 * @param {*} language
 * @returns {boolean}
 */
export function validateLanguage(language) {
  return typeof language === 'string' && LANGUAGE_CODES.includes(language);
}

/**
 * Validate a named household member without coercing any values.
 * @param {*} member
 * @returns {boolean}
 */
export function validateMember(member) {
  if (!isRecord(member)) return false;
  const id = sanitizeText(member.id, LIMITS.MAX_ID_LENGTH);
  const name = sanitizeText(member.name, LIMITS.MAX_MEMBER_NAME_LENGTH);
  return (
    id.length > 0 &&
    id.length <= LIMITS.MAX_ID_LENGTH &&
    name.length > 0 &&
    name.length <= LIMITS.MAX_MEMBER_NAME_LENGTH &&
    typeof member.age === 'number' &&
    Number.isFinite(member.age) &&
    member.age >= LIMITS.AGE_MIN &&
    member.age <= LIMITS.AGE_MAX &&
    typeof member.role === 'string' &&
    MEMBER_ROLES.includes(member.role) &&
    typeof member.sensitive === 'boolean'
  );
}

function isValidAqiRecord(aqi) {
  if (!isRecord(aqi)) return false;
  const reading = hasOwn(aqi, 'usAqi') ? aqi.usAqi : aqi.aqi;
  if (
    typeof reading !== 'number' ||
    !Number.isFinite(reading) ||
    reading < LIMITS.AQI_MIN ||
    reading > LIMITS.AQI_MAX
  ) {
    return false;
  }
  const pollutants = ['pm25', 'pm10', 'no2', 'o3', 'co'];
  return pollutants.every((key) => {
    const value = aqi[key];
    return (
      value === undefined ||
      value === null ||
      (typeof value === 'number' && Number.isFinite(value) && value >= 0)
    );
  });
}

/**
 * Validate the complete family profile shape and every allow-listed value.
 * @param {*} profile
 * @returns {boolean}
 */
export function isValidFamilyProfile(profile) {
  if (!isRecord(profile)) return false;
  const flagKeys = ['childrenUnder5', 'schoolAge', 'elderly', 'pregnant', 'respiratorySensitive'];
  if (
    !Number.isInteger(profile.memberCount) ||
    profile.memberCount < LIMITS.FAMILY_MIN ||
    profile.memberCount > LIMITS.FAMILY_MAX ||
    !Array.isArray(profile.namedMembers) ||
    profile.namedMembers.length > profile.memberCount ||
    profile.namedMembers.length > LIMITS.MAX_NAMED_MEMBERS ||
    !profile.namedMembers.every(validateMember) ||
    !flagKeys.every((key) => typeof profile[key] === 'boolean') ||
    !validateCommuteMode(profile.commuteMode) ||
    !isRecord(profile.home) ||
    !HOME_KEYS.every((key) => typeof profile.home[key] === 'boolean') ||
    typeof profile.budget !== 'string' ||
    !BUDGET_LEVELS.includes(profile.budget) ||
    !validateLanguage(profile.language) ||
    typeof profile.alertThreshold !== 'number' ||
    !Number.isFinite(profile.alertThreshold) ||
    profile.alertThreshold < LIMITS.AQI_MIN ||
    profile.alertThreshold > LIMITS.AQI_MAX
  ) {
    return false;
  }
  return (
    new Set(profile.namedMembers.map((member) => member.id)).size === profile.namedMembers.length
  );
}

function normalizeMember(member, index) {
  const record = isRecord(member) ? member : {};
  const rawAge =
    typeof record.age === 'number' && Number.isFinite(record.age)
      ? Math.min(LIMITS.AGE_MAX, Math.max(LIMITS.AGE_MIN, record.age))
      : 30;
  const role =
    typeof record.role === 'string' && MEMBER_ROLES.includes(record.role) ? record.role : 'adult';
  return {
    id: sanitizeText(record.id, LIMITS.MAX_ID_LENGTH) || `member-${index + 1}`,
    name: sanitizeText(record.name, LIMITS.MAX_MEMBER_NAME_LENGTH) || `Member ${index + 1}`,
    age: rawAge,
    role,
    sensitive: record.sensitive === true,
  };
}

/**
 * Produce a complete, bounded family profile, applying conservative defaults.
 * Invalid enum values fall back to defaults; invalid members are normalized rather than trusted.
 * @param {*} profile
 * @returns {object}
 */
export function normalizeFamilyProfile(profile) {
  const source = isRecord(profile) ? profile : {};
  const memberSource = Array.isArray(source.namedMembers) ? source.namedMembers : [];
  const namedMembers = memberSource.slice(0, LIMITS.MAX_NAMED_MEMBERS).map(normalizeMember);
  const usedIds = new Set();
  namedMembers.forEach((member, index) => {
    const baseId = member.id;
    let suffix = 0;
    while (usedIds.has(member.id)) {
      suffix += 1;
      member.id = `${baseId}-${suffix}`.slice(0, LIMITS.MAX_ID_LENGTH);
      if (member.id === baseId) member.id = `member-${index + 1}-${suffix}`;
    }
    usedIds.add(member.id);
  });
  const requestedCount = Number.isInteger(source.memberCount)
    ? Math.min(LIMITS.FAMILY_MAX, Math.max(LIMITS.FAMILY_MIN, source.memberCount))
    : Math.max(LIMITS.FAMILY_MIN, namedMembers.length);
  const memberCount = Math.max(requestedCount, Math.min(namedMembers.length, LIMITS.FAMILY_MAX));
  namedMembers.splice(memberCount);
  const home = isRecord(source.home) ? source.home : {};
  const hasFlag = (key) => typeof source[key] === 'boolean';
  return {
    memberCount,
    namedMembers,
    childrenUnder5: hasFlag('childrenUnder5')
      ? source.childrenUnder5
      : namedMembers.some((member) => member.age < 5 || member.role === 'infant'),
    schoolAge: hasFlag('schoolAge')
      ? source.schoolAge
      : namedMembers.some(
          (member) => member.age >= 5 && member.age < 18 && member.role === 'child',
        ),
    elderly: hasFlag('elderly')
      ? source.elderly
      : namedMembers.some((member) => member.age >= 60 || member.role === 'elderly'),
    pregnant: hasFlag('pregnant')
      ? source.pregnant
      : namedMembers.some((member) => member.role === 'pregnant'),
    respiratorySensitive: hasFlag('respiratorySensitive')
      ? source.respiratorySensitive
      : namedMembers.some((member) => member.sensitive),
    commuteMode: validateCommuteMode(source.commuteMode) ? source.commuteMode : 'walk',
    home: {
      purifier: home.purifier === true,
      sealedWindows: home.sealedWindows === true,
      exhaust: home.exhaust === true,
    },
    budget:
      typeof source.budget === 'string' && BUDGET_LEVELS.includes(source.budget)
        ? source.budget
        : 'medium',
    language: validateLanguage(source.language) ? source.language : 'en',
    alertThreshold:
      typeof source.alertThreshold === 'number' && Number.isFinite(source.alertThreshold)
        ? Math.min(LIMITS.AQI_MAX, Math.max(LIMITS.AQI_MIN, source.alertThreshold))
        : LIMITS.AQI_MAX / 2,
  };
}

function isValidForecastItem(item) {
  if (!isRecord(item)) return false;
  const time = sanitizeText(item.time, 80);
  const reading = hasOwn(item, 'usAqi') ? item.usAqi : item.aqi;
  const validReading =
    reading === null ||
    (typeof reading === 'number' &&
      Number.isFinite(reading) &&
      reading >= LIMITS.AQI_MIN &&
      reading <= LIMITS.AQI_MAX);
  const validPm25 =
    item.pm25 === undefined ||
    item.pm25 === null ||
    (typeof item.pm25 === 'number' && Number.isFinite(item.pm25) && item.pm25 >= 0);
  return (
    time.length > 0 &&
    time.length <= 80 &&
    validReading &&
    validPm25 &&
    (reading !== null || item.pm25 != null)
  );
}

/**
 * Validate the payload accepted by the advice endpoint.
 * @param {*} payload
 * @returns {boolean}
 */
export function validateAdvicePayload(payload) {
  return Boolean(
    isRecord(payload) &&
    isValidAqiRecord(payload.aqi) &&
    Array.isArray(payload.forecast) &&
    payload.forecast.length <= LIMITS.MAX_FORECAST_ITEMS &&
    payload.forecast.every(isValidForecastItem) &&
    isValidFamilyProfile(payload.profile) &&
    validateLanguage(payload.language),
  );
}

function isValidChatMessage(message) {
  if (!isRecord(message) || !['user', 'assistant'].includes(message.role)) return false;
  if (typeof message.content !== 'string' || message.content.length > LIMITS.MAX_MESSAGE_LENGTH) {
    return false;
  }
  return sanitizeText(message.content, LIMITS.MAX_MESSAGE_LENGTH).length > 0;
}

/**
 * Validate chat history, current air data, family context, and language.
 * @param {*} payload
 * @returns {boolean}
 */
export function validateChatPayload(payload) {
  return Boolean(
    isRecord(payload) &&
    Array.isArray(payload.messages) &&
    payload.messages.length > 0 &&
    payload.messages.length <= LIMITS.MAX_CHAT_MESSAGES &&
    payload.messages.every(isValidChatMessage) &&
    isValidAqiRecord(payload.aqi) &&
    isValidFamilyProfile(payload.profile) &&
    validateLanguage(payload.language),
  );
}

function isBoundedText(value, required = true) {
  if (typeof value !== 'string') return false;
  const cleaned = sanitizeText(value, LIMITS.MAX_PLAN_TEXT_LENGTH);
  return cleaned.length > 0 || !required;
}

function isStringArray(value) {
  return (
    Array.isArray(value) &&
    value.length <= LIMITS.MAX_PLAN_ITEMS &&
    value.every((item) => isBoundedText(item))
  );
}

/**
 * Validate the deterministic fallback-plan schema.
 * @param {*} plan
 * @returns {boolean}
 */
export function validatePlan(plan) {
  if (!isRecord(plan)) return false;
  const risk = plan.todayRisk;
  const memberRisksValid =
    Array.isArray(plan.memberRisks) &&
    plan.memberRisks.length <= LIMITS.MAX_NAMED_MEMBERS &&
    plan.memberRisks.every(
      (member) =>
        isRecord(member) &&
        isBoundedText(member.name) &&
        typeof member.role === 'string' &&
        MEMBER_ROLES.includes(member.role) &&
        typeof member.riskLevel === 'string' &&
        RISK_LEVELS.includes(member.riskLevel) &&
        isBoundedText(member.reason),
    );
  const windowsValid =
    Array.isArray(plan.outdoorWindows) &&
    plan.outdoorWindows.length <= LIMITS.MAX_PLAN_ITEMS &&
    plan.outdoorWindows.every(
      (window) =>
        isRecord(window) &&
        isBoundedText(window.start) &&
        isBoundedText(window.end) &&
        isBoundedText(window.label),
    );
  const hacks = plan.indoorHacks;
  return Boolean(
    isRecord(risk) &&
    typeof risk.level === 'string' &&
    RISK_LEVELS.includes(risk.level) &&
    isBoundedText(risk.reason) &&
    memberRisksValid &&
    windowsValid &&
    isBoundedText(plan.schoolAdvice) &&
    isBoundedText(plan.commuteAdvice) &&
    isBoundedText(plan.maskGuidance) &&
    isStringArray(plan.lowEmissionAlternatives) &&
    isRecord(hacks) &&
    INDOOR_HACK_KEYS.every((key) => isStringArray(hacks[key])) &&
    isStringArray(plan.kidsAndElderlyCare) &&
    isStringArray(plan.emergencyWarningSigns) &&
    isBoundedText(plan.whyThisAdvice) &&
    isBoundedText(plan.commuteTip),
  );
}

/**
 * Validate a successful chat response while allowing optional metadata.
 * @param {*} reply
 * @returns {boolean}
 */
export function validateChatReply(reply) {
  if (!isRecord(reply) || !isBoundedText(reply.reply)) return false;
  if (reply.reply.length > LIMITS.MAX_CHAT_REPLY_LENGTH) return false;
  return (
    (reply.source === undefined || isBoundedText(reply.source)) &&
    (reply.disclaimer === undefined || isBoundedText(reply.disclaimer, false))
  );
}
