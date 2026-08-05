/**
 * Готовит бинарную карту на OffscreenCanvas (если доступен) или обычном canvas.
 * Используется для превью порога без полной трассировки.
 */
export async function paintBinarizedPreview(
  sourcePixels: ImageData,
  threshold: number,
  invert: boolean,
  targetCanvas: HTMLCanvasElement,
): Promise<void> {
  const { width, height, data } = sourcePixels;

  if (typeof OffscreenCanvas !== 'undefined') {
    const off = new OffscreenCanvas(width, height);
    const ctx = off.getContext('2d');
    if (!ctx) {
      throw new Error('Не удалось создать OffscreenCanvas.');
    }
    const imageData = ctx.createImageData(width, height);
    fillBinarized(imageData.data, data, threshold, invert);
    ctx.putImageData(imageData, 0, 0);

    const blob = await off.convertToBlob({ type: 'image/png' });
    const bitmap = await createImageBitmap(blob);
    targetCanvas.width = width;
    targetCanvas.height = height;
    const targetCtx = targetCanvas.getContext('2d');
    if (!targetCtx) {
      bitmap.close();
      throw new Error('Не удалось получить контекст холста.');
    }
    targetCtx.clearRect(0, 0, width, height);
    targetCtx.drawImage(bitmap, 0, 0);
    bitmap.close();
    return;
  }

  targetCanvas.width = width;
  targetCanvas.height = height;
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Не удалось получить контекст холста.');
  }
  const imageData = ctx.createImageData(width, height);
  fillBinarized(imageData.data, data, threshold, invert);
  ctx.putImageData(imageData, 0, 0);
}

function fillBinarized(
  out: Uint8ClampedArray,
  input: Uint8ClampedArray,
  threshold: number,
  invert: boolean,
): void {
  for (let i = 0; i < input.length; i += 4) {
    const r = input[i]!;
    const g = input[i + 1]!;
    const b = input[i + 2]!;
    const a = input[i + 3]!;
    let value = 255;

    if (a >= 16) {
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const dark = luma < threshold;
      value = dark !== invert ? 0 : 255;
    }

    out[i] = value;
    out[i + 1] = value;
    out[i + 2] = value;
    out[i + 3] = 255;
  }
}
