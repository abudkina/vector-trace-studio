import type { Point } from './binarize';

/** Сегмент пути: ломаная или кубическая кривая Безье */
export type PathSegment =
  | { type: 'line'; to: Point }
  | { type: 'curve'; c1: Point; c2: Point; to: Point };

export interface VectorPath {
  start: Point;
  segments: PathSegment[];
  closed: boolean;
}

/**
 * Преобразует полилинию в путь с кривыми Безье.
 * precision 0 — максимально плавные кривые («машина времени»),
 * precision 1 — почти ломаные линии с минимальным скруглением.
 */
export function fitCurves(points: Point[], precision: number): VectorPath {
  if (points.length === 0) {
    return { start: { x: 0, y: 0 }, segments: [], closed: false };
  }

  if (points.length === 1) {
    return { start: points[0]!, segments: [], closed: false };
  }

  const t = Math.max(0, Math.min(1, precision));
  const tangentStrength = 0.45 * (1 - t) + 0.05 * t;

  const start = points[0]!;
  const segments: PathSegment[] = [];
  const closed =
    points.length > 2 &&
    points[0]!.x === points[points.length - 1]!.x &&
    points[0]!.y === points[points.length - 1]!.y;

  const work = closed ? points.slice(0, -1) : points.slice();
  if (work.length < 2) {
    return { start, segments: [], closed };
  }

  if (t >= 0.85) {
    for (let i = 1; i < work.length; i++) {
      segments.push({ type: 'line', to: work[i]! });
    }
    if (closed) {
      segments.push({ type: 'line', to: work[0]! });
    }
    return { start: work[0]!, segments, closed };
  }

  const n = work.length;
  for (let i = 0; i < n; i++) {
    const prev = work[(i - 1 + n) % n]!;
    const curr = work[i]!;
    const next = work[(i + 1) % n]!;
    const after = work[(i + 2) % n]!;

    if (!closed && i === n - 1) {
      break;
    }

    const tx1 = (next.x - prev.x) * tangentStrength;
    const ty1 = (next.y - prev.y) * tangentStrength;
    const tx2 = (after.x - curr.x) * tangentStrength;
    const ty2 = (after.y - curr.y) * tangentStrength;

    segments.push({
      type: 'curve',
      c1: { x: curr.x + tx1, y: curr.y + ty1 },
      c2: { x: next.x - tx2, y: next.y - ty2 },
      to: next,
    });

    if (!closed && i === n - 2) {
      break;
    }
  }

  return { start: work[0]!, segments, closed };
}

/** Подгоняет кривые для всех контуров */
export function fitCurvesForContours(contours: Point[][], precision: number): VectorPath[] {
  return contours.map((c) => fitCurves(c, precision));
}
