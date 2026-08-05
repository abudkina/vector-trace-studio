import { describe, expect, it } from 'vitest';
import { binarize } from '../../src/core/binarize';
import { findContours } from '../../src/core/contours';
import { simplifyContour, simplifyContours } from '../../src/core/simplify';
import { createTestImage } from '../helpers/image';

describe('контуры и упрощение', () => {
  it('находит контур прямоугольника', () => {
    const img = createTestImage(30, 30, { x: 8, y: 8, w: 12, h: 12 });
    const map = binarize(img, 128);
    const contours = findContours(map);
    expect(contours.length).toBeGreaterThanOrEqual(1);
    expect(contours[0]!.length).toBeGreaterThanOrEqual(3);
  });

  it('упрощает почти прямую линию до двух точек', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 1, y: 0.01 },
      { x: 2, y: -0.01 },
      { x: 3, y: 0 },
    ];
    const simplified = simplifyContour(points, 0.5);
    expect(simplified.length).toBe(2);
    expect(simplified[0]).toEqual({ x: 0, y: 0 });
    expect(simplified[1]).toEqual({ x: 3, y: 0 });
  });

  it('сохраняет углы при малом допуске', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 0, y: 0 },
    ];
    const simplified = simplifyContour(points, 0.1);
    expect(simplified.length).toBeGreaterThanOrEqual(4);
  });

  it('отбрасывает слишком короткие контуры после упрощения', () => {
    const result = simplifyContours(
      [
        [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ],
      ],
      1,
    );
    expect(result).toHaveLength(0);
  });
});
