function hourLabel(value, includeDate = false) {
  return new Intl.DateTimeFormat(undefined, {
    ...(includeDate ? { weekday: 'short', month: 'short', day: 'numeric' } : {}),
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
}

/**
 * Format a forecast window without hiding cross-day ranges.
 * @param {{start:string,durationHours:number}} window
 * @returns {string}
 */
export function formatWindowRange(window) {
  const start = new Date(window.start);
  const end = new Date(start.getTime() + window.durationHours * 60 * 60 * 1000);
  const crossesDay = start.toDateString() !== end.toDateString();
  return `${hourLabel(start, crossesDay)}–${hourLabel(end, crossesDay)}`;
}
