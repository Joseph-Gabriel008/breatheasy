import { translate } from '../data/translations.js';
import { getAqiCategory } from './aqiCategories.js';
import { findBestDepartureWindows } from './commuteScore.js';
import { DEFAULT_AQI, LIMITS, RISK_LEVELS } from './constants.js';
import { normalizeFamilyProfile, sanitizeText, validateLanguage } from './validators.js';

const SAFE_OUTDOOR_AQI = 100;
const ROLE_VULNERABILITY = Object.freeze({
  infant: 5,
  pregnant: 5,
  elderly: 4,
  child: 3,
  adult: 1,
});

function readingFromAqi(aqi) {
  const reading =
    typeof aqi === 'number' ? aqi : aqi && typeof aqi === 'object' ? (aqi.usAqi ?? aqi.aqi) : null;
  return typeof reading === 'number' && Number.isFinite(reading)
    ? Math.min(LIMITS.AQI_MAX, Math.max(LIMITS.AQI_MIN, reading))
    : DEFAULT_AQI;
}

function adviceBand(aqi) {
  if (aqi <= 50) return 'good';
  if (aqi <= SAFE_OUTDOOR_AQI) return 'moderate';
  if (aqi <= 150) return 'sensitive';
  if (aqi <= 200) return 'unhealthy';
  return 'veryUnhealthy';
}

function isVulnerable(member) {
  return Boolean(member.sensitive || member.role !== 'adult' || member.age < 5 || member.age >= 60);
}

function memberCandidates(profile) {
  const candidates = profile.namedMembers.map((member) => ({ ...member }));
  if (
    profile.childrenUnder5 &&
    !candidates.some((member) => member.age < 5 || member.role === 'infant')
  ) {
    candidates.push({ name: 'Children under 5', role: 'infant', sensitive: true });
  }
  if (profile.schoolAge && !candidates.some((member) => member.role === 'child')) {
    candidates.push({ name: 'School-age children', role: 'child', sensitive: false });
  }
  if (
    profile.elderly &&
    !candidates.some((member) => member.age >= 60 || member.role === 'elderly')
  ) {
    candidates.push({ name: 'Older adults', role: 'elderly', sensitive: false });
  }
  if (profile.pregnant && !candidates.some((member) => member.role === 'pregnant')) {
    candidates.push({ name: 'Pregnant family member', role: 'pregnant', sensitive: true });
  }
  if (profile.respiratorySensitive && !candidates.some((member) => member.sensitive)) {
    candidates.push({
      name: 'Respiratory-sensitive family member',
      role: 'adult',
      sensitive: true,
    });
  }
  return candidates.length > 0
    ? candidates
    : [{ name: 'Household', role: 'adult', sensitive: false }];
}

function riskForMember(member, aqi) {
  if (!isVulnerable(member)) {
    if (aqi <= 50) return 'low';
    if (aqi <= 150) return 'moderate';
    if (aqi <= 200) return 'high';
    return 'very-high';
  }
  if (aqi <= 50) return 'low';
  if (aqi <= 100) return 'moderate';
  if (aqi <= 150) return 'high';
  return 'very-high';
}

function vulnerabilitySort(left, right) {
  const leftWeight = ROLE_VULNERABILITY[left.role] + (left.sensitive ? 2 : 0);
  const rightWeight = ROLE_VULNERABILITY[right.role] + (right.sensitive ? 2 : 0);
  return rightWeight - leftWeight;
}

function buildMemberRisks(candidates, aqi, language) {
  return candidates.slice(0, LIMITS.MAX_NAMED_MEMBERS).map((member) => {
    const riskLevel = riskForMember(member, aqi);
    const role = translate(language, `role.${member.role}`);
    const risk = translate(language, `risk.${riskLevel}`);
    const reason = member.sensitive
      ? `${sanitizeText(member.name)} is respiratory-sensitive (${role}); the estimated risk is ${risk}. Reduce exposure and follow their clinician's action plan if they have one.`
      : `${sanitizeText(member.name)} is in the ${role} group; the estimated risk is ${risk}. Children, pregnancy, and older age call for extra precautions.`;
    return { name: sanitizeText(member.name), role: member.role, riskLevel, reason };
  });
}

function buildOutdoorWindows(forecast, aqi, language) {
  const safeWindows = findBestDepartureWindows(forecast, 4).filter(
    (window) => window.peakAqi <= SAFE_OUTDOOR_AQI,
  );
  if (safeWindows.length > 0) {
    return safeWindows.map((window) => ({
      start: window.start,
      end: window.end,
      label: `${window.label}; ${window.averageAqi} average AQI`,
    }));
  }
  if (aqi <= SAFE_OUTDOOR_AQI) {
    return [
      {
        start: 'Early morning',
        end: 'Before rush hour',
        label: translate(language, 'plan.outdoor.checkLive'),
      },
    ];
  }
  return [];
}

function buildIndoorHacks(profile, aqi) {
  const polluted = aqi > SAFE_OUTDOOR_AQI;
  return {
    ventilation: polluted
      ? [
          'Keep windows and exterior doors closed while outdoor AQI is elevated; reopen only when cleaner air returns.',
          profile.home.exhaust
            ? 'Use the kitchen and bathroom exhausts for pollutants and moisture, but avoid drawing more outdoor smoke indoors.'
            : 'Use localized kitchen and bathroom exhaust where available; never block required combustion-air vents.',
          'A portable HEPA purifier cleans particles but does not remove carbon dioxide or replace safe combustion ventilation.',
        ]
      : [
          'Cross-ventilate when outdoor air is cleaner, opening windows on opposite sides for a short period.',
          'Use kitchen exhaust while cooking and bathroom exhaust after showers to remove pollutants and moisture.',
          'Recheck outdoor AQI before extending ventilation; traffic and smoke can change quickly.',
        ],
    cleaning: [
      'Dust with a slightly damp microfiber cloth and wet-mop instead of dry sweeping or shaking dusty textiles.',
      'Vacuum with a sealed HEPA-filter cleaner and clean its filter as the manufacturer directs.',
      'Leave shoes at the door and wash bedding weekly to reduce tracked-in dust and allergens.',
    ],
    cooking: [
      'Use back burners and switch on an exhaust that vents outdoors before cooking.',
      'Cover pots, avoid repeated high-heat frying, and avoid indoor charcoal or wood cooking.',
      'If smoke or gas is present, ventilate safely and leave the area; do not rely on a particle purifier for gas.',
    ],
    filtration: [
      'Use the highest HVAC filter grade the system can safely accommodate; MERV-13 is useful where compatible.',
      'Size a portable HEPA purifier for the room and run it continuously on an appropriate speed.',
      'Replace filters on schedule and whenever loaded; turn off and follow the manual if airflow or noise changes.',
    ],
    plants: [
      'A few houseplants may improve comfort, but ordinary potted plants do not meaningfully filter a whole room.',
      'Choose non-toxic plants around children and pets, keep them pest-free, and avoid fragrant species if sensitive.',
      'Do not overwater: damp soil and stagnant trays can grow mold and worsen indoor air quality.',
    ],
    diy: [
      'Seal obvious gaps around windows and doors with removable weatherstrip, without blocking exits or combustion-air openings.',
      'A box-fan with a correctly sized MERV-13 filter can reduce particles when airflow is toward the filter; follow a vetted build design.',
      'Keep any DIY fan stable and guarded, use an undamaged rated power supply, never cover the motor, and do not leave it unattended or run it near heat, water, smoke, or gas.',
    ],
    purifier: [
      profile.home.purifier
        ? 'Use the existing purifier in the occupied room with doors mostly closed; check that its CADR meets the room-size target.'
        : 'Prioritize a correctly sized HEPA purifier for the room where vulnerable family members spend the most time.',
      'Place the purifier with unobstructed intake and outflow, away from walls as the manual requires.',
      'A purifier reduces particles, not carbon monoxide, carbon dioxide, radon, or all gases; use source control and alarms.',
    ],
  };
}

function buildLowEmissionAlternatives(profile, aqi) {
  const alternatives = [];
  if (aqi <= SAFE_OUTDOOR_AQI) {
    alternatives.push(
      'Walk or cycle for short trips when the route has clean air and safe infrastructure.',
    );
  }
  alternatives.push(
    'Use metro, bus, or carpool instead of a solo car trip when travel is necessary.',
  );
  alternatives.push(
    'Combine errands, shift departure away from peak traffic, or work and study from home where possible.',
  );
  if (profile.budget === 'low') {
    alternatives.push(
      'Choose lower-cost shared transit and avoid relying on a new vehicle purchase for cleaner air.',
    );
  }
  return alternatives;
}

/**
 * Build a deterministic, rule-based plan without network or clock dependencies.
 * Risk is escalated for the most vulnerable household member; English details
 * may remain when a translation is not available.
 * @param {{aqi?:number|object,forecast?:Array<object>,profile?:object,language?:string}} input
 * @returns {object}
 */
export function buildFallbackPlan({ aqi, forecast = [], profile = {}, language = 'en' } = {}) {
  const reading = readingFromAqi(aqi);
  const safeProfile = normalizeFamilyProfile(profile);
  const safeLanguage = validateLanguage(language) ? language : 'en';
  const category = getAqiCategory(reading);
  const band = adviceBand(reading);
  const candidates = memberCandidates(safeProfile).sort(vulnerabilitySort);
  const mostVulnerable = candidates[0];
  const todayLevel =
    reading <= 50
      ? RISK_LEVELS[0]
      : reading <= 100
        ? RISK_LEVELS[1]
        : reading <= 200
          ? RISK_LEVELS[2]
          : RISK_LEVELS[3];
  return {
    todayRisk: {
      level: todayLevel,
      reason: translate(safeLanguage, 'plan.todayReason', {
        aqi: reading,
        category: category.label,
        member: mostVulnerable.name,
        level: translate(safeLanguage, `risk.${todayLevel}`),
      }),
    },
    memberRisks: buildMemberRisks(candidates, reading, safeLanguage),
    outdoorWindows: buildOutdoorWindows(
      Array.isArray(forecast) ? forecast : [],
      reading,
      safeLanguage,
    ),
    schoolAdvice: translate(safeLanguage, `plan.school.${band}`),
    commuteAdvice: translate(safeLanguage, `plan.commute.${band}`, {
      mode: safeProfile.commuteMode,
    }),
    maskGuidance: translate(safeLanguage, `plan.mask.${band}`),
    lowEmissionAlternatives: buildLowEmissionAlternatives(safeProfile, reading),
    indoorHacks: buildIndoorHacks(safeProfile, reading),
    kidsAndElderlyCare: [
      'Keep medication and a written asthma or respiratory action plan accessible; follow the treating clinician’s instructions.',
      'Watch infants, young children, pregnant family members, and older adults for breathing changes, unusual tiredness, or reduced activity.',
      'Never put a respirator on anyone who cannot wear it safely; babies under two must not wear masks, and children need age-appropriate well-fitting options with supervision.',
    ],
    emergencyWarningSigns: [
      'Severe or rapidly worsening breathlessness, inability to speak full sentences, blue or gray lips, confusion, or fainting.',
      'Chest pain, coughing blood, or a severe asthma attack that does not improve after the prescribed rescue plan.',
      'A child with ribs pulling inward, grunting, extreme drowsiness, or poor drinking: seek urgent medical care.',
    ],
    whyThisAdvice: translate(safeLanguage, 'plan.why', {
      aqi: reading,
      category: category.label,
      member: mostVulnerable.name,
    }),
    commuteTip: translate(safeLanguage, `plan.commuteTip.${band}`),
  };
}
