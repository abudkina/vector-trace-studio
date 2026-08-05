/// <reference lib="webworker" />

import { traceImage, type TraceParams, type TraceResult } from '../core/trace';

export interface TraceRequest {
  type: 'trace';
  id: number;
  width: number;
  height: number;
  buffer: ArrayBuffer;
  params: TraceParams;
}

export interface TraceResponse {
  type: 'done' | 'error';
  id: number;
  result?: TraceResult;
  message?: string;
}

/**
 * Web Worker: тяжёлая трассировка вне основного потока.
 */
self.onmessage = (event: MessageEvent<TraceRequest>) => {
  const message = event.data;

  if (message.type !== 'trace') {
    return;
  }

  try {
    const data = new Uint8ClampedArray(message.buffer);
    const pixels = new ImageData(data, message.width, message.height);
    const result = traceImage(pixels, message.params);

    const response: TraceResponse = {
      type: 'done',
      id: message.id,
      result,
    };
    self.postMessage(response);
  } catch (error) {
    const response: TraceResponse = {
      type: 'error',
      id: message.id,
      message:
        error instanceof Error
          ? error.message
          : 'Не удалось выполнить трассировку изображения.',
    };
    self.postMessage(response);
  }
};

export {};
