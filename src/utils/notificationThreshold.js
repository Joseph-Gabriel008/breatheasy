import { LIMITS, NOTIFICATION_COOLDOWN_HOURS } from './constants.js';

const HOUR_MS = 60 * 60 * 1000;

function isValidReading(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= LIMITS.AQI_MIN;
}

/**
 * Decide whether an upward threshold crossing should trigger an alert.
 * A first reading above threshold counts as a crossing; unchanged, downward,
 * or cooling-down readings do not. Recovery notifications are not sent.
 * @param {{current:number,previous?:number|null,threshold:number,lastNotifiedAt?:number|null,cooldownHours?:number,now?:number}} input
 * @returns {boolean}
 */
export function shouldNotify({
  current,
  previous = null,
  threshold,
  lastNotifiedAt = null,
  cooldownHours = NOTIFICATION_COOLDOWN_HOURS,
  now = Date.now(),
}) {
  if (
    !isValidReading(current) ||
    !isValidReading(threshold) ||
    threshold > LIMITS.AQI_MAX ||
    (previous !== null && !isValidReading(previous)) ||
    typeof now !== 'number' ||
    !Number.isFinite(now) ||
    now < 0 ||
    typeof cooldownHours !== 'number' ||
    !Number.isFinite(cooldownHours) ||
    cooldownHours < 0
  ) {
    return false;
  }
  const crossed =
    previous === null ? current >= threshold : previous < threshold && current >= threshold;
  if (!crossed) return false;
  if (lastNotifiedAt === null || lastNotifiedAt === undefined) return true;
  if (
    typeof lastNotifiedAt !== 'number' ||
    !Number.isFinite(lastNotifiedAt) ||
    lastNotifiedAt < 0
  ) {
    return false;
  }
  return now - lastNotifiedAt >= cooldownHours * HOUR_MS;
}
