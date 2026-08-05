import { describe, expect, it } from 'vitest';
import {
  validateUrl,
  validateFile,
  clamp,
  ValidationError,
  MAX_FILE_SIZE_BYTES,
} from '../../src/utils/validation';

describe('валидация', () => {
  describe('clamp', () => {
    it('ограничивает значение сверху и снизу', () => {
      expect(clamp(5, 0, 10)).toBe(5);
      expect(clamp(-1, 0, 10)).toBe(0);
      expect(clamp(99, 0, 10)).toBe(10);
    });

    it('обрабатывает NaN', () => {
      expect(clamp(Number.NaN, 2, 8)).toBe(2);
    });
  });

  describe('validateUrl', () => {
    it('принимает корректный https-адрес', () => {
      expect(validateUrl(' https://example.com/a.png ')).toBe('https://example.com/a.png');
    });

    it('отклоняет пустую строку', () => {
      expect(() => validateUrl('')).toThrow(ValidationError);
      expect(() => validateUrl('   ')).toThrow(/Укажите адрес/);
    });

    it('отклоняет некорректный адрес', () => {
      expect(() => validateUrl('не-ссылка')).toThrow(/неверно/);
    });

    it('отклоняет не-http протоколы', () => {
      expect(() => validateUrl('ftp://files.example/a.png')).toThrow(/HTTP и HTTPS/);
    });
  });

  describe('validateFile', () => {
    it('принимает png-файл нормального размера', () => {
      const file = new File([new Uint8Array([1, 2, 3])], 'logo.png', { type: 'image/png' });
      expect(() => validateFile(file)).not.toThrow();
    });

    it('отклоняет пустой файл', () => {
      const file = new File([], 'empty.png', { type: 'image/png' });
      expect(() => validateFile(file)).toThrow(/пуст/i);
    });

    it('отклоняет слишком большой файл', () => {
      const big = new Uint8Array(MAX_FILE_SIZE_BYTES + 1);
      const file = new File([big], 'huge.png', { type: 'image/png' });
      expect(() => validateFile(file)).toThrow(/слишком большой/i);
    });

    it('отклоняет неподдерживаемый тип', () => {
      const file = new File([new Uint8Array([1])], 'doc.pdf', { type: 'application/pdf' });
      expect(() => validateFile(file)).toThrow(/Неподдерживаемый формат/);
    });

    it('принимает файл по расширению при пустом MIME', () => {
      const file = new File([new Uint8Array([1, 2])], 'pic.webp', { type: '' });
      expect(() => validateFile(file)).not.toThrow();
    });
  });
});
