/** Максимальный размер загружаемого файла (10 МБ) */
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

/** Допустимые MIME-типы изображений */
export const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/bmp',
] as const;

/** Расширения файлов, соответствующие допустимым типам */
export const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'] as const;

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/** Проверяет, что строка является корректным абсолютным HTTP(S) URL */
export function validateUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError('Укажите адрес изображения.');
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError('Адрес изображения указан неверно. Пример: https://сайт.ru/рисунок.png');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError('Допускаются только адреса по протоколам HTTP и HTTPS.');
  }

  return parsed.href;
}

/** Проверяет файл перед загрузкой: тип, размер, наличие данных */
export function validateFile(file: File): void {
  if (!(file instanceof File)) {
    throw new ValidationError('Не удалось прочитать файл.');
  }

  if (file.size <= 0) {
    throw new ValidationError('Файл пуст. Выберите другое изображение.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new ValidationError('Файл слишком большой. Максимум — 10 МБ.');
  }

  const typeOk =
    ALLOWED_TYPES.includes(file.type as (typeof ALLOWED_TYPES)[number]) ||
    ALLOWED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));

  if (!typeOk) {
    throw new ValidationError(
      'Неподдерживаемый формат. Загрузите PNG, JPEG, WebP, GIF или BMP.',
    );
  }
}

/** Ограничивает число в заданном диапазоне */
export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

/** Откладывает вызов функции до паузы во входном потоке */
export function debounce<T extends (...args: never[]) => void>(
  fn: T,
  delayMs: number,
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return (...args: Parameters<T>) => {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      fn(...args);
    }, delayMs);
  };
}
