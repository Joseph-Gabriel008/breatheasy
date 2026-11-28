import { ACH_TARGET, UNIT_TO_METERS } from './constants.js';

const OUTPUT_PRECISION = 2;

function positiveDimension(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function round(value) {
  return Number(value.toFixed(OUTPUT_PRECISION));
}

/**
 * Calculate the portable-purifier CADR needed for a target equivalent ACH.
 * @param {number} volumeM3 Room volume in cubic metres.
 * @returns {number} Required CADR in m³/hour; zero for invalid volume.
 */
export function cadrForRoom(volumeM3) {
  if (typeof volumeM3 !== 'number' || !Number.isFinite(volumeM3) || volumeM3 <= 0) {
    return 0;
  }
  return volumeM3 * ACH_TARGET;
}

/**
 * Size a room and evaluate an optional purifier's CADR against the ACH target.
 * Dimensions may be feet or metres; CADR is always expressed in m³/hour.
 * @param {{length:number,width:number,ceilingHeight:number,unit?:'ft'|'m',cadr?:number|null}} room
 * @returns {{length:number,width:number,ceilingHeight:number,unit:string,volumeM3:number,recommendedCadr:number,ach:number|null,adequate:boolean,explanation:string}}
 */
export function calculateRoomAir({ length, width, ceilingHeight, unit = 'ft', cadr = null } = {}) {
  const dimensions = [
    positiveDimension(length),
    positiveDimension(width),
    positiveDimension(ceilingHeight),
  ];
  const conversion = Object.prototype.hasOwnProperty.call(UNIT_TO_METERS, unit)
    ? UNIT_TO_METERS[unit]
    : 0;
  const volumeM3 = dimensions[0] * dimensions[1] * dimensions[2] * conversion ** 3;
  const validCadr = typeof cadr === 'number' && Number.isFinite(cadr) && cadr >= 0 ? cadr : null;
  const rawAch = volumeM3 > 0 && validCadr !== null ? validCadr / volumeM3 : null;
  const adequate = rawAch !== null && rawAch >= ACH_TARGET;
  let explanation;
  if (volumeM3 <= 0) {
    explanation = 'Enter positive numeric dimensions and a supported unit (ft or m).';
  } else if (rawAch === null) {
    explanation = `This ${round(volumeM3)} m³ room needs about ${round(cadrForRoom(volumeM3))} m³/hour of CADR for ${ACH_TARGET} air changes per hour. Add the purifier CADR to check it.`;
  } else {
    explanation = `At ${round(rawAch)} equivalent air changes per hour, this purifier ${adequate ? 'meets' : 'does not meet'} the ${ACH_TARGET} ACH target. Use a higher CADR setting or a larger unit if needed.`;
  }
  return {
    length,
    width,
    ceilingHeight,
    unit,
    volumeM3: round(volumeM3),
    recommendedCadr: round(cadrForRoom(volumeM3)),
    ach: rawAch === null ? null : round(rawAch),
    adequate,
    explanation,
  };
}
