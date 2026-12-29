import clipping, { type Pair } from 'polygon-clipping';
export type Point = Pair;
export const northSides = ['unknown', 'top', 'right', 'bottom', 'left'] as const;
export const sampleBox: Point[] = [
  [50, 50],
  [950, 50],
  [950, 950],
  [50, 950],
];
export const sampleL: Point[] = [
  [50, 50],
  [650, 50],
  [650, 350],
  [950, 350],
  [950, 950],
  [50, 950],
];

// Integer coordinates relative to the image. Preserve proportions on both client and server.
function area(p: Point[]) {
  return (
    Math.abs(
      p.reduce((a, [x, y], i) => {
        const [u, v] = p[(i + 1) % p.length];
        return a + x * v - y * u;
      }, 0),
    ) / 2
  );
}
function turn(a: Point, b: Point, c: Point) {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function crosses(a: Point, b: Point, c: Point, d: Point) {
  for (const i of [0, 1])
    if (Math.max(a[i], b[i]) < Math.min(c[i], d[i]) || Math.max(c[i], d[i]) < Math.min(a[i], b[i])) return false;
  return turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0;
}
export function directions(north: number) {
  return [7, 0, 1, 6, -1, 2, 5, 4, 3].map((k) =>
    k === -1 ? 'C' : north > 0 ? ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(k + 8 - 2 * (north - 1)) % 8] : '',
  );
}
export function measure(raw: unknown) {
  if (
    !Array.isArray(raw) ||
    raw.length < 3 ||
    raw.length > 48 ||
    !raw.every(
      (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000),
    )
  )
    return null;
  const p = raw as Point[];
  const n = p.length;
  if (new Set(p.map((v) => v.join(','))).size !== n) return null;
  for (let i = 0; i < n; i++) {
    const a = p[i],
      b = p[(i + 1) % n],
      c = p[(i + 2) % n];
    if (turn(a, b, c) === 0 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) <= 0) return null;
    for (let j = i + 2; j < n; j++)
      if (!(i === 0 && j === n - 1) && crosses(a, b, p[j], p[(j + 1) % n])) return null;
  }
  const xs = p.map((a) => a[0]),
    ys = p.map((a) => a[1]);
  const left = Math.min(...xs),
    top = Math.min(...ys),
    width = Math.max(...xs) - left,
    height = Math.max(...ys) - top;
  const total = area(p);
  if (total < 1000 || width < 20 || height < 20) return null;
  const cell = (width * height) / 9;
  try {
    const areas = Array.from({ length: 9 }, (_, i) => {
      const x = left + ((i % 3) * width) / 3,
        y = top + (Math.floor(i / 3) * height) / 3,
        r = x + width / 3,
        b = y + height / 3;
      const clipped = clipping.intersection(
        [p],
        [
          [
            [x, y],
            [r, y],
            [r, b],
            [x, b],
          ],
        ],
      );
      return clipped.reduce(
        (sum, rings) => sum + rings.reduce((a, ring, k) => a + (k ? -1 : 1) * area(ring), 0),
        0,
      );
    });
    if (Math.abs(areas.reduce((a, b) => a + b, 0) - total) > 0.01) return null;
    return {
      left,
      top,
      width,
      height,
      coverage: areas.map((a) => Math.round((100 * a) / cell)),
      fill: Math.round((total * 100) / (width * height)),
    };
  } catch {
    return null;
  }
}
