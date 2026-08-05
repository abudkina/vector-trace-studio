import type { Point } from './binarize';

/** Квадрат расстояния от точки до отрезка AB */
function distToSegmentSq(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (dx === 0 && dy === 0) {
    const ex = point.x - a.x;
    const ey = point.y - a.y;
    return ex * ex + ey * ey;
  }

  const t = ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy);
  const clamped = Math.max(0, Math.min(1, t));
  const px = a.x + clamped * dx - point.x;
  const py = a.y + clamped * dy - point.y;
  return px * px + py * py;
}

/**
 * Упрощение полилинии алгоритмом Дугласа–Пекера.
 * tolerance — максимальное отклонение в пикселях (слайдер «Сглаживание»).
 */
export function simplifyContour(points: Point[], tolerance: number): Point[] {
  if (points.length <= 2 || tolerance <= 0) {
    return points.slice();
  }

  const tolSq = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack: Array<[number, number]> = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxDist = -1;
    let maxIndex = -1;

    for (let i = start + 1; i < end; i++) {
      const d = distToSegmentSq(points[i]!, points[start]!, points[end]!);
      if (d > maxDist) {
        maxDist = d;
        maxIndex = i;
      }
    }

    if (maxDist > tolSq && maxIndex >= 0) {
      keep[maxIndex] = 1;
      stack.push([start, maxIndex], [maxIndex, end]);
    }
  }

  const result: Point[] = [];
  for (let i = 0; i < points.length; i++) {
    if (keep[i]) {
      result.push(points[i]!);
    }
  }
  return result;
}

/** Упрощает все контуры с заданным допуском */
export function simplifyContours(contours: Point[][], tolerance: number): Point[][] {
  return contours
    .map((c) => simplifyContour(c, tolerance))
    .filter((c) => c.length >= 3);
}
