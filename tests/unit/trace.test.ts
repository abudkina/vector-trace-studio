import { describe, expect, it } from 'vitest';
import { fitCurves } from '../../src/core/curves';
import { pathToD, buildSvg } from '../../src/core/svg';
import { traceImage } from '../../src/core/trace';
import { createTestImage } from '../helpers/image';

describe('кривые и SVG', () => {
  it('при высокой точности использует линии', () => {
    const path = fitCurves(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 0 },
      ],
      0.95,
    );
    expect(path.segments.every((s) => s.type === 'line')).toBe(true);
  });

  it('при низкой точности использует кривые Безье', () => {
    const path = fitCurves(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 10, y: 10 },
        { x: 0, y: 10 },
        { x: 0, y: 0 },
      ],
      0.1,
    );
    expect(path.segments.length).toBeGreaterThan(0);
    expect(path.segments.every((s) => s.type === 'curve')).toBe(true);
  });

  it('собирает валидный SVG-документ', () => {
    const path = fitCurves(
      [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 5 },
        { x: 0, y: 0 },
      ],
      0.5,
    );
    const svg = buildSvg([path], { width: 10, height: 10 });
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox="0 0 10 10"');
    expect(svg).toContain('fill-rule="evenodd"');
    expect(pathToD(path).startsWith('M ')).toBe(true);
  });

  it('полный конвейер трассировки возвращает пути', () => {
    const img = createTestImage(40, 40, { x: 10, y: 10, w: 20, h: 20 });
    const result = traceImage(img, {
      threshold: 128,
      smoothing: 1,
      precision: 0.4,
      invert: false,
    });
    expect(result.contourCount).toBeGreaterThan(0);
    expect(result.contours.length).toBeGreaterThan(0);
    expect(result.svg).toContain('<path');
    expect(result.svgPreview).toContain('preview-path');
  });
});
