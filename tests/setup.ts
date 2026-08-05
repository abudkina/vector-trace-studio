/** Полифилл ImageData для happy-dom / node-окружения тестов */
class ImageDataPolyfill {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
  readonly colorSpace = 'srgb' as const;

  constructor(dataOrWidth: Uint8ClampedArray | number, widthOrHeight?: number, height?: number) {
    if (typeof dataOrWidth === 'number') {
      this.width = dataOrWidth;
      this.height = widthOrHeight ?? 0;
      this.data = new Uint8ClampedArray(this.width * this.height * 4);
    } else {
      this.data = dataOrWidth;
      this.width = widthOrHeight ?? 0;
      this.height = height ?? 0;
    }
  }
}

if (typeof globalThis.ImageData === 'undefined') {
  // @ts-expect-error полифилл для тестов
  globalThis.ImageData = ImageDataPolyfill;
}
