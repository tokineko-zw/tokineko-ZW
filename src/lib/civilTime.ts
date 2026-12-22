const MINUTE = 60_000;
const DAY = 1440 * MINUTE;
const formatters = new Map<string, Intl.DateTimeFormat>();

// Read historical civil time from the runtime's IANA data, never the visitor's time zone.
function offsetAt(zone: string, instant: number): number {
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-GB-u-ca-gregory-nu-latn', {
      timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
    });
    formatters.set(zone, formatter);
  }
  const fields: Record<string, number> = {};
  for (const { type, value } of formatter.formatToParts(instant)) {
    if (type !== 'literal') fields[type] = Number(value);
  }
  const local = Date.UTC(fields.year, fields.month - 1, fields.day, fields.hour, fields.minute, fields.second);
  if (!Number.isFinite(local)) throw new RangeError('Unavailable time zone data');
  return (local - instant) / MINUTE;
}

// `wall` is the face of the local clock encoded as UTC for arithmetic.
// Test offsets on both sides of a possible transition by round-tripping each instant.
// Zero matches means a skipped time. Two matches are sorted by the actual instant.
export function possibleOffsets(zone: string, wall: number): number[] {
  const candidates = new Set([offsetAt(zone, wall - DAY), offsetAt(zone, wall + DAY)]);
  return [...candidates]
    .filter((offset) => offsetAt(zone, wall - Math.round(offset * MINUTE)) === offset)
    .sort((a, b) => b - a);
}

export function formatUtcOffset(minutes: number): string {
  const total = Math.round(Math.abs(minutes) * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `UTC${minutes < 0 ? '-' : '+'}${pad(Math.floor(total / 3600))}:${pad(Math.floor(total / 60) % 60)}` +
    (total % 60 ? ':' + pad(total % 60) : '');
}

// Meeus, Astronomical Algorithms, ch. 28, eq. 28.3. Evaluate at the UTC instant,
// not at local midnight. No intermediate rounding of longitude or time zone.
export function equationOfTime(utcMs: number): number {
  const rad = Math.PI / 180;
  const t = (utcMs - Date.UTC(2000, 0, 1, 12)) / (36525 * DAY);
  const longitude = rad * (280.46646 + t * (36000.76983 + 0.0003032 * t));
  const anomaly = rad * (357.52911 + t * (35999.05029 - 0.0001537 * t));
  const eccentricity = 0.016708634 - t * (0.000042037 + t * 0.0000001267);
  const tilt = 23.43929111 - t * (0.013004167 + t * (0.000000164 - 0.000000504 * t));
  const obliquity = tilt + 0.00256 * Math.cos(rad * (125.04 - 1934.136 * t));
  const y = Math.tan(rad * obliquity / 2) ** 2;
  const angle = y * Math.sin(2 * longitude)
    - 2 * eccentricity * Math.sin(anomaly)
    + 4 * eccentricity * y * Math.sin(anomaly) * Math.cos(2 * longitude)
    - 0.5 * y ** 2 * Math.sin(4 * longitude)
    - 1.25 * eccentricity ** 2 * Math.sin(2 * anomaly);
  return angle * 4 / rad;
}
