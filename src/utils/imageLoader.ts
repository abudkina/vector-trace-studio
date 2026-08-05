import { ValidationError, validateFile, validateUrl } from './validation';
import { logger } from './logger';

export interface LoadedImage {
  width: number;
  height: number;
  pixels: ImageData;
  sourceName: string;
}

/** Декодирует Blob в ImageBitmap с проверкой целостности */
async function decodeBlob(blob: Blob, name: string): Promise<LoadedImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new ValidationError(
      'Файл повреждён или не является изображением. Попробуйте другой файл.',
    );
  }

  if (bitmap.width < 1 || bitmap.height < 1) {
    bitmap.close();
    throw new ValidationError('Изображение имеет нулевой размер.');
  }

  const maxSide = 2048;
  let width = bitmap.width;
  let height = bitmap.height;
  if (width > maxSide || height > maxSide) {
    const scale = maxSide / Math.max(width, height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    bitmap.close();
    throw new ValidationError('Не удалось создать холст для обработки изображения.');
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let pixels: ImageData;
  try {
    pixels = ctx.getImageData(0, 0, width, height);
  } catch {
    throw new ValidationError('Не удалось прочитать пиксели изображения.');
  }

  logger.info('Изображение загружено', { name, width, height });

  return { width, height, pixels, sourceName: name };
}

/** Загружает изображение из файла пользователя */
export async function loadFromFile(file: File): Promise<LoadedImage> {
  validateFile(file);
  return decodeBlob(file, file.name);
}

/** Загружает изображение по URL с обработкой сетевых ошибок */
export async function loadFromUrl(address: string): Promise<LoadedImage> {
  const validUrl = validateUrl(address);

  let response: Response;
  try {
    response = await fetch(validUrl, { mode: 'cors' });
  } catch {
    throw new ValidationError(
      'Не удалось загрузить изображение по адресу. Проверьте ссылку и доступность ресурса.',
    );
  }

  if (!response.ok) {
    throw new ValidationError(
      `Сервер вернул ошибку ${response.status}. Изображение недоступно по этой ссылке.`,
    );
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType && !contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
    throw new ValidationError('По указанному адресу находится не изображение.');
  }

  let blob: Blob;
  try {
    blob = await response.blob();
  } catch {
    throw new ValidationError('Не удалось прочитать данные изображения с сервера.');
  }

  if (blob.size <= 0) {
    throw new ValidationError('Получен пустой ответ. Изображение недоступно.');
  }

  const name = validUrl.split('/').pop()?.split('?')[0] || 'изображение';
  return decodeBlob(blob, name);
}
