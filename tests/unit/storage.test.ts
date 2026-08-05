import { describe, expect, it, beforeEach } from 'vitest';
import {
  loadSettings,
  saveSettings,
  normalizeSettings,
  DEFAULT_SETTINGS,
} from '../../src/utils/storage';

describe('хранилище настроек', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('возвращает значения по умолчанию при пустом хранилище', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('сохраняет и загружает настройки', () => {
    saveSettings({
      threshold: 90,
      smoothing: 2.5,
      precision: 0.2,
      invert: true,
      showSource: false,
    });
    expect(loadSettings()).toEqual({
      threshold: 90,
      smoothing: 2.5,
      precision: 0.2,
      invert: true,
      showSource: false,
    });
  });

  it('нормализует выход за пределы диапазона', () => {
    expect(
      normalizeSettings({
        threshold: 999,
        smoothing: -5,
        precision: 2,
      }),
    ).toMatchObject({
      threshold: 255,
      smoothing: 0,
      precision: 1,
    });
  });

  it('восстанавливается после повреждённого JSON', () => {
    localStorage.setItem('vector-trace-studio:settings', '{битый');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
