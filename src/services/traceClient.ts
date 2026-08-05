import type { TraceParams, TraceResult } from '../core/trace';
import { traceImage } from '../core/trace';
import type { TraceRequest, TraceResponse } from '../workers/trace.worker';
import { logger } from '../utils/logger';

/**
 * Клиент трассировки: предпочитает Web Worker, при сбое — синхронный запасной путь.
 */
export class TraceClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<
    number,
    {
      resolve: (r: TraceResult) => void;
      reject: (e: Error) => void;
    }
  >();

  constructor() {
    try {
      this.worker = new Worker(new URL('../workers/trace.worker.ts', import.meta.url), {
        type: 'module',
      });
      this.worker.onmessage = (event: MessageEvent<TraceResponse>) => {
        const { id, type, result, message } = event.data;
        const wait = this.pending.get(id);
        if (!wait) {
          return;
        }
        this.pending.delete(id);
        if (type === 'done' && result) {
          wait.resolve(result);
        } else {
          wait.reject(new Error(message ?? 'Ошибка трассировки.'));
        }
      };
      this.worker.onerror = (event) => {
        logger.error('Сбой Web Worker', event.message);
        this.worker?.terminate();
        this.worker = null;
        for (const [, wait] of this.pending) {
          wait.reject(new Error('Фоновый поток трассировки недоступен.'));
        }
        this.pending.clear();
      };
    } catch (error) {
      logger.warn('Web Worker недоступен, используется основной поток', error);
      this.worker = null;
    }
  }

  async run(pixels: ImageData, params: TraceParams): Promise<TraceResult> {
    if (!this.worker) {
      return traceImage(pixels, params);
    }

    const id = this.nextId++;
    const buffer = pixels.data.buffer.slice(0);

    return new Promise<TraceResult>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });

      const request: TraceRequest = {
        type: 'trace',
        id,
        width: pixels.width,
        height: pixels.height,
        buffer,
        params,
      };

      try {
        this.worker!.postMessage(request, [buffer]);
      } catch (error) {
        this.pending.delete(id);
        logger.warn('Не удалось отправить задачу воркеру', error);
        resolve(traceImage(pixels, params));
      }
    });
  }

  destroy(): void {
    this.worker?.terminate();
    this.worker = null;
    this.pending.clear();
  }
}
