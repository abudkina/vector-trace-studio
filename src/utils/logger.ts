/** Уровни журналирования приложения */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const prefixes: Record<LogLevel, string> = {
  debug: '[ОТЛАДКА]',
  info: '[ИНФО]',
  warn: '[ПРЕДУПРЕЖДЕНИЕ]',
  error: '[ОШИБКА]',
};

/**
 * Структурированный логгер — единственная точка вывода диагностических сообщений.
 * console.log в прикладном коде запрещён.
 */
export const logger = {
  debug(message: string, data?: unknown): void {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.debug(prefixes.debug, message, data ?? '');
    }
  },

  info(message: string, data?: unknown): void {
    // eslint-disable-next-line no-console
    console.info(prefixes.info, message, data ?? '');
  },

  warn(message: string, data?: unknown): void {
    // eslint-disable-next-line no-console
    console.warn(prefixes.warn, message, data ?? '');
  },

  error(message: string, data?: unknown): void {
    // eslint-disable-next-line no-console
    console.error(prefixes.error, message, data ?? '');
  },
};
