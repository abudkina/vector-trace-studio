import { binarize, type Point } from './binarize';
import { findContours } from './contours';
import { simplifyContours } from './simplify';
import { fitCurvesForContours, type VectorPath } from './curves';
import { buildSvg, buildSvgPreview } from './svg';

export interface TraceParams {
  threshold: number;
  smoothing: number;
  precision: number;
  invert: boolean;
}

export interface TraceResult {
  paths: VectorPath[];
  contours: Point[][];
  svg: string;
  svgPreview: string;
  contourCount: number;
  width: number;
  height: number;
}

/**
 * Полный конвейер: пиксели → бинаризация → контуры → упрощение → Безье → SVG.
 * Выполняется в основном потоке или в Web Worker.
 */
export function traceImage(pixels: ImageData, params: TraceParams): TraceResult {
  const map = binarize(pixels, params.threshold, params.invert);
  const rawContours = findContours(map);
  const simplified = simplifyContours(rawContours, params.smoothing);
  const paths = fitCurvesForContours(simplified, params.precision);

  const size = { width: pixels.width, height: pixels.height };

  return {
    paths,
    contours: simplified.map((c) => c.map((p) => ({ ...p }))),
    svg: buildSvg(paths, size),
    svgPreview: buildSvgPreview(paths, size),
    contourCount: paths.length,
    width: size.width,
    height: size.height,
  };
}
