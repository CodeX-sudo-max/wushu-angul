const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Formats an ISO YYYY-MM-DD date string into "25 Dec 2026" without timezone conversion.
 * Returns the original string for non-ISO values and an empty string when missing.
 */
export function formatDisplayDate(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) return raw;

  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) {
    return raw;
  }

  const utcCheck = new Date(Date.UTC(year, monthIdx, day));
  if (
    utcCheck.getUTCFullYear() !== year ||
    utcCheck.getUTCMonth() !== monthIdx ||
    utcCheck.getUTCDate() !== day
  ) {
    return raw;
  }

  return `${day} ${SHORT_MONTHS[monthIdx]} ${year}`;
}
