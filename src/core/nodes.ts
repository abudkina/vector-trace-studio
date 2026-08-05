import type { Point } from './binarize';
import { fitCurvesForContours, type VectorPath } from './curves';
import { simplifyContour } from './simplify';
import { buildSvg, buildSvgPreview } from './svg';

/** Считает общее число узлов во всех контурах */
export function countNodes(contours: Point[][]): number {
  return contours.reduce((sum, c) => sum + c.length, 0);
}

/**
 * Удаляет узел из контура.
 * Для замкнутых контуров сохраняет замыкание; слишком короткие контуры отбрасываются.
 */
export function deleteNode(
  contours: Point[][],
  contourIndex: number,
  pointIndex: number,
): Point[][] {
  if (contourIndex < 0 || contourIndex >= contours.length) {
    return contours.map((c) => c.map((p) => ({ ...p })));
  }

  const result: Point[][] = [];

  for (let i = 0; i < contours.length; i++) {
    const contour = contours[i]!;
    if (i !== contourIndex) {
      result.push(contour.map((p) => ({ ...p })));
      continue;
    }

    if (pointIndex < 0 || pointIndex >= contour.length) {
      result.push(contour.map((p) => ({ ...p })));
      continue;
    }

    const closed =
      contour.length > 2 &&
      contour[0]!.x === contour[contour.length - 1]!.x &&
      contour[0]!.y === contour[contour.length - 1]!.y;

    let next = contour.filter((_, idx) => idx !== pointIndex).map((p) => ({ ...p }));

    if (closed && next.length >= 2) {
      // Если удалили первую/последнюю точку замыкания — пересоберём замыкание
      const first = next[0]!;
      const last = next[next.length - 1]!;
      if (first.x !== last.x || first.y !== last.y) {
        next = [...next, { ...first }];
      }
    }

    if (next.length >= 3) {
      result.push(next);
    }
  }

  return result;
}

/** Удаляет контуры короче minPoints узлов */
export function removeTinyContours(contours: Point[][], minPoints = 4): Point[][] {
  return contours
    .map((c) => c.map((p) => ({ ...p })))
    .filter((c) => c.length >= minPoints);
}

/** Дополнительное упрощение всех контуров (подчистка точек) */
export function cleanupContours(contours: Point[][], tolerance: number): Point[][] {
  return contours
    .map((c) => simplifyContour(c, tolerance))
    .filter((c) => c.length >= 3);
}

/** Пересобирает SVG из отредактированных контуров */
export function rebuildFromContours(
  contours: Point[][],
  width: number,
  height: number,
  precision: number,
): { paths: VectorPath[]; svg: string; svgPreview: string; contourCount: number; nodeCount: number } {
  const paths = fitCurvesForContours(contours, precision);
  return {
    paths,
    svg: buildSvg(paths, { width, height }),
    svgPreview: buildSvgPreview(paths, { width, height }),
    contourCount: paths.length,
    nodeCount: countNodes(contours),
  };
}

/** Перемещает узел в новые координаты */
export function moveNode(
  contours: Point[][],
  contourIndex: number,
  pointIndex: number,
  x: number,
  y: number,
): Point[][] {
  return contours.map((contour, ci) => {
    if (ci !== contourIndex) {
      return contour.map((p) => ({ ...p }));
    }

    const closed =
      contour.length > 2 &&
      contour[0]!.x === contour[contour.length - 1]!.x &&
      contour[0]!.y === contour[contour.length - 1]!.y;

    return contour.map((p, pi) => {
      if (pi === pointIndex) {
        return { x, y };
      }
      if (closed && pointIndex === 0 && pi === contour.length - 1) {
        return { x, y };
      }
      if (closed && pointIndex === contour.length - 1 && pi === 0) {
        return { x, y };
      }
      return { ...p };
    });
  });
}
