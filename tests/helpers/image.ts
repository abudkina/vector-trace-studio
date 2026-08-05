/** Создаёт ImageData с чёрным прямоугольником на белом фоне */
export function createTestImage(
  width: number,
  height: number,
  shape?: { x: number; y: number; w: number; h: number },
): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
    data[i + 3] = 255;
  }

  const rect = shape ?? {
    x: Math.floor(width * 0.25),
    y: Math.floor(height * 0.25),
    w: Math.floor(width * 0.5),
    h: Math.floor(height * 0.5),
  };

  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const i = (y * width + x) * 4;
      data[i] = 0;
      data[i + 1] = 0;
      data[i + 2] = 0;
      data[i + 3] = 255;
    }
  }

  return new ImageData(data, width, height);
}
