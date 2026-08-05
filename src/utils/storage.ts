import { clamp } from './validation';

const SETTINGS_KEY = 'vector-trace-studio:settings';

/** Параметры трассировки, сохраняемые между сессиями */
export interface TraceSettings {
  threshold: number;
  smoothing: number;
  precision: number;
  invert: boolean;
  showSource: boolean;
}

export const DEFAULT_SETTINGS: TraceSettings = {
  threshold: 128,
  smoothing: 1.5,
  precision: 0.55,
  invert: false,
  showSource: true,
};

/** Нормализует и ограничивает значения настроек */
export function normalizeSettings(raw: Partial<TraceSettings>): TraceSettings {
  return {
    threshold: clamp(raw.threshold ?? DEFAULT_SETTINGS.threshold, 0, 255),
    smoothing: clamp(raw.smoothing ?? DEFAULT_SETTINGS.smoothing, 0, 10),
    precision: clamp(raw.precision ?? DEFAULT_SETTINGS.precision, 0, 1),
    invert: Boolean(raw.invert ?? DEFAULT_SETTINGS.invert),
    showSource: Boolean(raw.showSource ?? DEFAULT_SETTINGS.showSource),
  };
}

/** Читает настройки из LocalStorage */
export function loadSettings(): TraceSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Partial<TraceSettings>;
    return normalizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Сохраняет настройки в LocalStorage */
export function saveSettings(settings: TraceSettings): void {
  const normalized = normalizeSettings(settings);
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
}
