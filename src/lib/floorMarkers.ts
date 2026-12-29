import { measure, type Point } from './floorGeometry';

export const kinds = ['door', 'bed', 'stove', 'bedroom', 'kitchen', 'bathroom', 'living'] as const;
export type Kind = (typeof kinds)[number];
export type Mark = { kind: Kind; x: number; y: number };
export function parseMarks(raw: unknown): Mark[] | null {
  if (!Array.isArray(raw) || raw.length > 32) return null;
  const out: Mark[] = [];
  for (const p of raw) {
    if (!p || !kinds.includes(p.kind) || ![p.x, p.y].every((n) => Number.isInteger(n) && n >= 0 && n <= 1000))
      return null;
    out.push({ kind: p.kind, x: p.x, y: p.y });
  }
  return out;
}

export function proposal(raw: Record<string, unknown>) {
  if (!Array.isArray(raw.outline)) return null;
  const outline: Point[] = raw.outline.slice();
  const first = outline[0],
    last = outline.at(-1);
  if (first && last && first[0] === last[0] && first[1] === last[1]) outline.pop();
  if (!measure(outline)) return null;
  const marks = parseMarks(raw.marks);
  return marks ? { outline, marks } : null;
}

// Boundary points (e.g. a front door) belong to the outline. Never assign cutouts to a room.
export function cellOf(
  p: Mark,
  poly: Point[],
  bounds: { left: number; top: number; width: number; height: number },
) {
  let inside = false;
  for (let i = 0; i < poly.length; i++) {
    const [x, y] = poly[i],
      [u, v] = poly[(i + 1) % poly.length];
    if ((p.x - x) * (v - y) === (p.y - y) * (u - x) && (p.x - x) * (p.x - u) <= 0 && (p.y - y) * (p.y - v) <= 0) {
      inside = true;
      break;
    }
    if (y > p.y !== v > p.y && p.x < x + ((u - x) * (p.y - y)) / (v - y)) inside = !inside;
  }
  const third = (d: number, len: number) => Math.min(2, Math.floor((d * 3) / len));
  return inside ? third(p.x - bounds.left, bounds.width) + 3 * third(p.y - bounds.top, bounds.height) : -1;
}
