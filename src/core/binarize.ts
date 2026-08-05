/** Точка на плоскости */
export interface Point {
  x: number;
  y: number;
}

/** Бинарная карта: 1 — «чернила», 0 — фон */
export interface BinaryMap {
  width: number;
  height: number;
  data: Uint8Array;
}

/**
 * Бинаризация изображения по яркости.
 * threshold: 0–255; пиксели темнее порога считаются «чернилами» (если инверсия выключена).
 */
export function binarize(
  pixels: ImageData,
  threshold: number,
  invert = false,
): BinaryMap {
  const { width, height, data } = pixels;
  const out = new Uint8Array(width * height);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const a = data[i + 3]!;

    if (a < 16) {
      out[p] = invert ? 1 : 0;
      continue;
    }

    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    const dark = luma < threshold;
    out[p] = (dark !== invert ? 1 : 0) as 0 | 1;
  }

  return { width, height, data: out };
}

/** Возвращает значение пикселя с безопасными границами (вне карты — 0) */
export function getPixel(map: BinaryMap, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) {
    return 0;
  }
  return map.data[y * map.width + x]!;
}
