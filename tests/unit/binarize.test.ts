import { describe, expect, it } from 'vitest';
import { binarize } from '../../src/core/binarize';
import { createTestImage } from '../helpers/image';

describe('бинаризация', () => {
  it('помечает тёмный прямоугольник как чернила', () => {
    const img = createTestImage(20, 20, { x: 5, y: 5, w: 10, h: 10 });
    const map = binarize(img, 128, false);

    expect(map.width).toBe(20);
    expect(map.height).toBe(20);
    expect(map.data[5 * 20 + 5]).toBe(1);
    expect(map.data[0]).toBe(0);
  });

  it('инвертирует результат при включённой инверсии', () => {
    const img = createTestImage(8, 8, { x: 2, y: 2, w: 4, h: 4 });
    const normal = binarize(img, 128, false);
    const inverted = binarize(img, 128, true);

    expect(normal.data[2 * 8 + 2]).toBe(1);
    expect(inverted.data[2 * 8 + 2]).toBe(0);
    expect(inverted.data[0]).toBe(1);
  });

  it('считает почти прозрачные пиксели фоном', () => {
    const data = new Uint8ClampedArray(4);
    data[0] = 0;
    data[1] = 0;
    data[2] = 0;
    data[3] = 5;
    const img = new ImageData(data, 1, 1);
    const map = binarize(img, 128, false);
    expect(map.data[0]).toBe(0);
  });
});
