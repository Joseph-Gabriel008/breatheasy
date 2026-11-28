export const LANGUAGES = Object.freeze(['en', 'ta', 'hi']);
export const COMMUTE_MODES = Object.freeze([
  'walk',
  'bike',
  'bus',
  'metro',
  'two-wheeler',
  'car',
  'carpool',
]);
export const RISK_LEVELS = Object.freeze(['low', 'moderate', 'high', 'very-high']);
export const MEMBER_ROLES = Object.freeze(['infant', 'child', 'adult', 'elderly', 'pregnant']);
export const CHAT_ROLES = Object.freeze(['user', 'assistant']);
export const DEFAULT_DISCLAIMER =
  'General air-quality information, not medical advice. Seek emergency help for severe symptoms.';

/** A validation failure containing no user-provided values. */
export class SchemaError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'SchemaError';
    this.code = 'INVALID_PAYLOAD';
  }
}

/**
 * Remove ASCII/C1 control characters, optionally preserving line breaks.
 * @param {string} value
 * @param {{allowNewlines?:boolean}} [options]
 * @returns {string}
 */
export function stripControlChars(value, { allowNewlines = false } = {}) {
  if (typeof value !== 'string') return '';
  const normalized = value.replace(/\r\n?/g, '\n');
  let result = '';
  for (const character of normalized) {
    const code = character.charCodeAt(0);
    const isControl = code <= 0x1f || (code >= 0x7f && code <= 0x9f);
    if (!isControl) result += character;
    else if (code === 0x0a) result += allowNewlines ? '\n' : ' ';
    else if (code === 0x09) result += ' ';
  }
  return result.trim();
}

function fail(message) {
  throw new SchemaError(message);
}

function record(value, field) {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    fail(`${field} must be an object.`);
  return value;
}

function array(value, field, { min = 0, max } = {}) {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    fail(`${field} must be an array with ${min}-${max} entries.`);
  }
  return value;
}

function text(
  value,
  field,
  { min = 1, max = 200, allowNewlines = false, rejectDangerousMarkup = false } = {},
) {
  if (typeof value !== 'string') fail(`${field} must be a string.`);
  let result = stripControlChars(value, { allowNewlines });
  if (!allowNewlines) result = result.replace(/\s+/g, ' ');
  else result = result.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
  if (result.length < min || result.length > max) fail(`${field} has an invalid length.`);
  if (rejectDangerousMarkup && isDangerousMarkup(result)) fail(`${field} contains unsafe markup.`);
  return result;
}

function isDangerousMarkup(value) {
  return (
    /<\s*\/?\s*(?:script|iframe|object|embed|svg|math|style|link|meta|base|form)\b/i.test(value) ||
    /<\s*[a-z][^>]*\s+on[a-z]+\s*=/i.test(value) ||
    /(?:javascript|vbscript)\s*:/i.test(value) ||
    /data\s*:\s*text\s*\/\s*html/i.test(value)
  );
}

function number(value, field, { min = 0, max = 1000000, integer = false, nullable = false } = {}) {
  if (nullable && value === null) return null;
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    fail(`${field} must be a valid number.`);
  }
  return value;
}

function boolean(value, field) {
  if (typeof value !== 'boolean') fail(`${field} must be a boolean.`);
  return value;
}

function enumeration(value, field, values) {
  if (typeof value !== 'string' || !values.includes(value)) fail(`${field} is not supported.`);
  return value;
}

/**
 * Validate and sanitize the six current air-quality measurements.
 * @param {unknown} payload
 * @returns {{usAqi:number,pm25:number,pm10:number,no2:number,o3:number,co:number}}
 */
export function parseAqi(payload) {
  const value = record(payload, 'aqi');
  return {
    usAqi: number(value.usAqi, 'aqi.usAqi'),
    pm25: number(value.pm25, 'aqi.pm25'),
    pm10: number(value.pm10, 'aqi.pm10'),
    no2: number(value.no2, 'aqi.no2'),
    o3: number(value.o3, 'aqi.o3'),
    co: number(value.co, 'aqi.co'),
  };
}

/**
 * Validate and sanitize a forecast of at most 48 hourly entries.
 * @param {unknown} payload
 * @returns {Array<{time:string,pm25:number,usAqi:number}>}
 */
export function parseForecast(payload) {
  return array(payload, 'forecast', { max: 48 }).map((item, index) => {
    const value = record(item, `forecast[${index}]`);
    const time = text(value.time, `forecast[${index}].time`, { max: 80 });
    if (!/^\d{4}-\d{2}-\d{2}T/.test(time) || !Number.isFinite(Date.parse(time)))
      fail(`forecast[${index}].time is invalid.`);
    return {
      time,
      pm25: number(value.pm25, `forecast[${index}].pm25`),
      usAqi: number(value.usAqi, `forecast[${index}].usAqi`),
    };
  });
}

/**
 * Validate and sanitize a family exposure profile.
 * @param {unknown} payload
 * @returns {object}
 */
export function parseProfile(payload) {
  const value = record(payload, 'profile');
  const memberCount = number(value.memberCount, 'profile.memberCount', {
    min: 1,
    max: 12,
    integer: true,
  });
  const home = record(value.home, 'profile.home');
  const namedMembers = array(value.namedMembers, 'profile.namedMembers', { max: 12 }).map(
    (item, index) => {
      const member = record(item, `profile.namedMembers[${index}]`);
      return {
        id: text(member.id, `profile.namedMembers[${index}].id`, { max: 80 }),
        name: text(member.name, `profile.namedMembers[${index}].name`, { max: 80 }),
        age: number(member.age, `profile.namedMembers[${index}].age`, {
          min: 0,
          max: 120,
          integer: true,
        }),
        role: enumeration(member.role, `profile.namedMembers[${index}].role`, MEMBER_ROLES),
        sensitive: boolean(member.sensitive, `profile.namedMembers[${index}].sensitive`),
      };
    },
  );
  if (namedMembers.length > memberCount) fail('profile.namedMembers cannot exceed memberCount.');
  return {
    memberCount,
    namedMembers,
    childrenUnder5: boolean(value.childrenUnder5, 'profile.childrenUnder5'),
    schoolAge: boolean(value.schoolAge, 'profile.schoolAge'),
    elderly: boolean(value.elderly, 'profile.elderly'),
    pregnant: boolean(value.pregnant, 'profile.pregnant'),
    respiratorySensitive: boolean(value.respiratorySensitive, 'profile.respiratorySensitive'),
    commuteMode: enumeration(value.commuteMode, 'profile.commuteMode', COMMUTE_MODES),
    home: {
      purifier: boolean(home.purifier, 'profile.home.purifier'),
      sealedWindows: boolean(home.sealedWindows, 'profile.home.sealedWindows'),
      exhaust: boolean(home.exhaust, 'profile.home.exhaust'),
    },
    budget: enumeration(value.budget, 'profile.budget', ['low', 'medium', 'high']),
    language: enumeration(value.language, 'profile.language', LANGUAGES),
    alertThreshold: number(value.alertThreshold, 'profile.alertThreshold', { min: 0, max: 500 }),
  };
}

/**
 * Validate an advice request and discard unrecognized properties.
 * @param {unknown} payload
 * @returns {{aqi:object,forecast:Array<object>,profile:object,language:string}}
 */
export function parseAdviceRequest(payload) {
  const value = record(payload, 'request');
  const language = enumeration(value.language, 'language', LANGUAGES);
  const profile = parseProfile(value.profile);
  return {
    aqi: parseAqi(value.aqi),
    forecast: parseForecast(value.forecast),
    profile: { ...profile, language },
    language,
  };
}

/**
 * Validate chat history, retaining at most the six most recent messages.
 * @param {unknown} payload
 * @returns {{messages:Array<{role:string,content:string}>,aqi:object,profile:object,language:string}}
 */
export function parseChatRequest(payload) {
  const value = record(payload, 'request');
  const language = enumeration(value.language, 'language', LANGUAGES);
  const profile = parseProfile(value.profile);
  const history = array(value.messages, 'messages', { min: 1, max: 6 });
  const messages = history.map((item, index) => {
    const message = record(item, `messages[${index}]`);
    return {
      role: enumeration(message.role, `messages[${index}].role`, CHAT_ROLES),
      content: text(message.content, `messages[${index}].content`, {
        min: 1,
        max: 1200,
        allowNewlines: true,
      }),
    };
  });
  if (!messages.some((message) => message.role === 'user'))
    fail('messages must include a user question.');
  return {
    messages: messages.slice(-6),
    aqi: parseAqi(value.aqi),
    profile: { ...profile, language },
    language,
  };
}

function parseRisk(value, field) {
  const normalized = text(value, field, { max: 30 })
    .toLowerCase()
    .replace(/[\s_]+/g, '-');
  return enumeration(normalized, field, RISK_LEVELS);
}

function stringList(value, field, { maxItems = 8, maxLength = 300, minItems = 0 } = {}) {
  return array(value, field, { min: minItems, max: maxItems }).map((item, index) =>
    text(item, `${field}[${index}]`, { max: maxLength, rejectDangerousMarkup: true }),
  );
}

/**
 * Validate and sanitize the complete advice plan returned by the model or fallback.
 * @param {unknown} payload
 * @returns {object}
 */
export function parseAdvicePlan(payload) {
  const value = record(payload, 'plan');
  const todayRisk = record(value.todayRisk, 'plan.todayRisk');
  const indoor = record(value.indoorHacks, 'plan.indoorHacks');
  return {
    todayRisk: {
      level: parseRisk(todayRisk.level, 'plan.todayRisk.level'),
      reason: text(todayRisk.reason, 'plan.todayRisk.reason', {
        max: 1000,
        rejectDangerousMarkup: true,
      }),
    },
    memberRisks: array(value.memberRisks, 'plan.memberRisks', { min: 1, max: 12 }).map(
      (item, index) => {
        const member = record(item, `plan.memberRisks[${index}]`);
        return {
          name: text(member.name, `plan.memberRisks[${index}].name`, {
            max: 80,
            rejectDangerousMarkup: true,
          }),
          role: enumeration(member.role, `plan.memberRisks[${index}].role`, MEMBER_ROLES),
          riskLevel: parseRisk(member.riskLevel, `plan.memberRisks[${index}].riskLevel`),
          reason: text(member.reason, `plan.memberRisks[${index}].reason`, {
            max: 600,
            rejectDangerousMarkup: true,
          }),
        };
      },
    ),
    outdoorWindows: array(value.outdoorWindows, 'plan.outdoorWindows', { max: 8 }).map(
      (item, index) => {
        const window = record(item, `plan.outdoorWindows[${index}]`);
        return {
          start: text(window.start, `plan.outdoorWindows[${index}].start`, {
            max: 80,
            rejectDangerousMarkup: true,
          }),
          end: text(window.end, `plan.outdoorWindows[${index}].end`, {
            max: 80,
            rejectDangerousMarkup: true,
          }),
          label: text(window.label, `plan.outdoorWindows[${index}].label`, {
            max: 160,
            rejectDangerousMarkup: true,
          }),
        };
      },
    ),
    schoolAdvice: text(value.schoolAdvice, 'plan.schoolAdvice', {
      max: 1200,
      rejectDangerousMarkup: true,
    }),
    commuteAdvice: text(value.commuteAdvice, 'plan.commuteAdvice', {
      max: 1000,
      rejectDangerousMarkup: true,
    }),
    maskGuidance: text(value.maskGuidance, 'plan.maskGuidance', {
      max: 1000,
      rejectDangerousMarkup: true,
    }),
    lowEmissionAlternatives: stringList(
      value.lowEmissionAlternatives,
      'plan.lowEmissionAlternatives',
      { maxLength: 240 },
    ),
    indoorHacks: {
      ventilation: stringList(indoor.ventilation, 'plan.indoorHacks.ventilation'),
      cleaning: stringList(indoor.cleaning, 'plan.indoorHacks.cleaning'),
      cooking: stringList(indoor.cooking, 'plan.indoorHacks.cooking'),
      filtration: stringList(indoor.filtration, 'plan.indoorHacks.filtration'),
      plants: stringList(indoor.plants, 'plan.indoorHacks.plants'),
      diy: stringList(indoor.diy, 'plan.indoorHacks.diy'),
      purifier: stringList(indoor.purifier, 'plan.indoorHacks.purifier'),
    },
    kidsAndElderlyCare: stringList(value.kidsAndElderlyCare, 'plan.kidsAndElderlyCare'),
    emergencyWarningSigns: stringList(value.emergencyWarningSigns, 'plan.emergencyWarningSigns', {
      minItems: 1,
    }),
    whyThisAdvice: text(value.whyThisAdvice, 'plan.whyThisAdvice', {
      max: 2000,
      rejectDangerousMarkup: true,
    }),
    commuteTip: text(value.commuteTip, 'plan.commuteTip', {
      max: 1000,
      rejectDangerousMarkup: true,
    }),
  };
}

/**
 * Validate model chat output. A plain string is normalized to a reply/disclaimer object.
 * @param {unknown} payload
 * @returns {{reply:string,disclaimer:string}}
 */
export function parseChatResponse(payload) {
  if (typeof payload === 'string') {
    return {
      reply: text(payload, 'reply', {
        max: 1200,
        allowNewlines: true,
        rejectDangerousMarkup: true,
      }),
      disclaimer: DEFAULT_DISCLAIMER,
    };
  }
  const value = record(payload, 'chat response');
  const reply = text(value.reply, 'reply', {
    max: 1200,
    allowNewlines: true,
    rejectDangerousMarkup: true,
  });
  if (reply.split(/\s+/).length > 180) fail('reply is too long.');
  return {
    reply,
    disclaimer: text(value.disclaimer, 'disclaimer', { max: 400, rejectDangerousMarkup: true }),
  };
}

function validationResult(parser) {
  return (payload) => {
    try {
      return { valid: true, data: parser(payload) };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof SchemaError ? error.message : 'Invalid payload.',
      };
    }
  };
}

/** @param {unknown} payload */
export const validateAqi = validationResult(parseAqi);
/** @param {unknown} payload */
export const validateForecast = validationResult(parseForecast);
/** @param {unknown} payload */
export const validateProfile = validationResult(parseProfile);
/** @param {unknown} payload */
export const validateAdviceRequest = validationResult(parseAdviceRequest);
/** @param {unknown} payload */
export const validateChatRequest = validationResult(parseChatRequest);
/** @param {unknown} payload */
export const validateAdvicePlan = validationResult(parseAdvicePlan);
/** @param {unknown} payload */
export const validateChatResponse = validationResult(parseChatResponse);
