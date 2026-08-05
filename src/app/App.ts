import type { LoadedImage } from '../utils/imageLoader';
import { loadFromFile, loadFromUrl } from '../utils/imageLoader';
import { ValidationError, debounce } from '../utils/validation';
import { loadSettings, saveSettings, type TraceSettings } from '../utils/storage';
import { logger } from '../utils/logger';
import { TraceClient } from '../services/traceClient';
import { paintBinarizedPreview } from '../services/offscreen';

/**
 * Главный контроллер интерфейса «Вектор Трейс Студия».
 */
export class App {
  private root: HTMLElement;
  private settings: TraceSettings;
  private image: LoadedImage | null = null;
  private currentSvg = '';
  private client = new TraceClient();
  private requestId = 0;
  private debouncedTrace: () => void;

  private elError!: HTMLElement;
  private elStatus!: HTMLElement;
  private elCanvas!: HTMLCanvasElement;
  private elSvgLayer!: HTMLElement;
  private elMeta!: HTMLElement;
  private elDropzone!: HTMLElement;
  private elFile!: HTMLInputElement;
  private elUrl!: HTMLInputElement;
  private elThreshold!: HTMLInputElement;
  private elSmoothing!: HTMLInputElement;
  private elPrecision!: HTMLInputElement;
  private elInvert!: HTMLInputElement;
  private elShowSource!: HTMLInputElement;
  private elDownload!: HTMLButtonElement;
  private elReset!: HTMLButtonElement;
  private elValThreshold!: HTMLElement;
  private elValSmoothing!: HTMLElement;
  private elValPrecision!: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.settings = loadSettings();
    this.debouncedTrace = debounce(() => {
      void this.runTrace();
    }, 180);
  }

  start(): void {
    this.root.innerHTML = this.markup();
    this.bindElements();
    this.bindEvents();
    this.syncSliders();
    logger.info('Приложение запущено');
  }

  destroy(): void {
    this.client.destroy();
  }

  private markup(): string {
    const s = this.settings;
    return `
<a class="skip-link" href="#preview">Перейти к предпросмотру</a>
<header class="header">
  <h1 class="brand">Вектор <span>Трейс</span> Студия</h1>
  <p class="tagline">Загрузите чёрно-белый рисунок или логотип — получите чистые SVG-пути для лазера, плоттера и стикеров.</p>
</header>
<main class="layout">
  <section class="panel" aria-labelledby="panel-title">
    <h2 id="panel-title">Исходник и настройки</h2>
    <div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="Загрузить изображение с устройства">
      <strong>Перетащите файл сюда</strong>
      <p>или нажмите, чтобы выбрать PNG, JPEG, WebP, GIF, BMP (до 10 МБ)</p>
      <input class="sr-only" type="file" id="file-input" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,.png,.jpg,.jpeg,.webp,.gif,.bmp" aria-label="Выбор файла изображения" />
    </div>
    <div class="url-field">
      <label for="url-input">Или вставьте ссылку на изображение</label>
      <div class="url-row">
        <input id="url-input" type="url" placeholder="https://пример.рф/логотип.png" autocomplete="off" spellcheck="false" />
        <button type="button" class="btn btn-secondary" id="url-btn" aria-label="Загрузить изображение по ссылке">Загрузить</button>
      </div>
    </div>
    <div class="controls">
      <div class="slider">
        <div class="slider-head">
          <label for="slider-threshold">Порог</label>
          <span id="val-threshold">${s.threshold}</span>
        </div>
        <input id="slider-threshold" type="range" min="0" max="255" step="1" value="${s.threshold}" aria-valuemin="0" aria-valuemax="255" aria-valuenow="${s.threshold}" aria-describedby="hint-threshold" />
        <p class="slider-hint" id="hint-threshold">Бинаризация: что станет «чернилами», а что — фоном.</p>
      </div>
      <div class="slider">
        <div class="slider-head">
          <label for="slider-smoothing">Сглаживание</label>
          <span id="val-smoothing">${s.smoothing.toFixed(1)}</span>
        </div>
        <input id="slider-smoothing" type="range" min="0" max="10" step="0.1" value="${s.smoothing}" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${s.smoothing}" aria-describedby="hint-smoothing" />
        <p class="slider-hint" id="hint-smoothing">Упрощение путей: меньше узлов — чище резка.</p>
      </div>
      <div class="slider">
        <div class="slider-head">
          <label for="slider-precision">Точность</label>
          <span id="val-precision">${Math.round(s.precision * 100)}%</span>
        </div>
        <input id="slider-precision" type="range" min="0" max="100" step="1" value="${Math.round(s.precision * 100)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(s.precision * 100)}" aria-describedby="hint-precision" />
        <p class="slider-hint" id="hint-precision">Машина времени: ломаные линии ↔ плавные кривые Безье.</p>
      </div>
      <label class="toggle">
        <input type="checkbox" id="toggle-invert" ${s.invert ? 'checked' : ''} />
        Инвертировать цвета
      </label>
      <label class="toggle">
        <input type="checkbox" id="toggle-source" ${s.showSource ? 'checked' : ''} />
        Показывать исходник под путями
      </label>
    </div>
    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="download-btn" disabled aria-label="Скачать SVG-файл">Скачать SVG</button>
      <button type="button" class="btn btn-secondary" id="reset-btn" aria-label="Сбросить настройки к значениям по умолчанию">Сбросить</button>
    </div>
    <p class="status" id="status" role="status" aria-live="polite">Загрузите изображение, чтобы начать.</p>
    <div class="error-box" id="error" role="alert" hidden></div>
  </section>
  <section class="preview-area" id="preview" aria-labelledby="preview-title">
    <h2 id="preview-title">Предпросмотр</h2>
    <div class="stage" id="stage">
      <p class="stage-empty" id="stage-empty">Здесь появятся SVG-пути поверх вашего рисунка.</p>
      <canvas class="layer-canvas is-hidden" id="preview-canvas" aria-label="Бинаризованное изображение"></canvas>
      <div class="layer-svg" id="svg-layer" aria-hidden="true"></div>
    </div>
    <div class="meta" id="meta" aria-live="polite"></div>
  </section>
</main>
<footer class="footer">
  <p>Работает полностью в браузере. Файлы не отправляются на сервер.</p>
</footer>
`;
  }

  private bindElements(): void {
    this.elError = this.must('#error');
    this.elStatus = this.must('#status');
    this.elCanvas = this.must('#preview-canvas') as HTMLCanvasElement;
    this.elSvgLayer = this.must('#svg-layer');
    this.elMeta = this.must('#meta');
    this.elDropzone = this.must('#dropzone');
    this.elFile = this.must('#file-input') as HTMLInputElement;
    this.elUrl = this.must('#url-input') as HTMLInputElement;
    this.elThreshold = this.must('#slider-threshold') as HTMLInputElement;
    this.elSmoothing = this.must('#slider-smoothing') as HTMLInputElement;
    this.elPrecision = this.must('#slider-precision') as HTMLInputElement;
    this.elInvert = this.must('#toggle-invert') as HTMLInputElement;
    this.elShowSource = this.must('#toggle-source') as HTMLInputElement;
    this.elDownload = this.must('#download-btn') as HTMLButtonElement;
    this.elReset = this.must('#reset-btn') as HTMLButtonElement;
    this.elValThreshold = this.must('#val-threshold');
    this.elValSmoothing = this.must('#val-smoothing');
    this.elValPrecision = this.must('#val-precision');
  }

  private must<T extends HTMLElement = HTMLElement>(selector: string): T {
    const el = this.root.querySelector<T>(selector);
    if (!el) {
      throw new Error(`Элемент не найден: ${selector}`);
    }
    return el;
  }

  private bindEvents(): void {
    this.elDropzone.addEventListener('click', () => this.elFile.click());
    this.elDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.elFile.click();
      }
    });

    this.elFile.addEventListener('change', () => {
      const file = this.elFile.files?.[0];
      if (file) {
        void this.handleFile(file);
      }
      this.elFile.value = '';
    });

    for (const type of ['dragenter', 'dragover']) {
      this.elDropzone.addEventListener(type, (e) => {
        e.preventDefault();
        this.elDropzone.classList.add('is-active');
      });
    }
    for (const type of ['dragleave', 'drop']) {
      this.elDropzone.addEventListener(type, (e) => {
        e.preventDefault();
        this.elDropzone.classList.remove('is-active');
      });
    }
    this.elDropzone.addEventListener('drop', (e) => {
      const file = (e as DragEvent).dataTransfer?.files?.[0];
      if (file) {
        void this.handleFile(file);
      }
    });

    this.root.querySelector('#url-btn')?.addEventListener('click', () => {
      void this.handleUrl();
    });
    this.elUrl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void this.handleUrl();
      }
    });

    this.elThreshold.addEventListener('input', () => {
      this.settings.threshold = Number(this.elThreshold.value);
      this.syncSliders();
      this.persistAndTrace();
    });
    this.elSmoothing.addEventListener('input', () => {
      this.settings.smoothing = Number(this.elSmoothing.value);
      this.syncSliders();
      this.persistAndTrace();
    });
    this.elPrecision.addEventListener('input', () => {
      this.settings.precision = Number(this.elPrecision.value) / 100;
      this.syncSliders();
      this.persistAndTrace();
    });
    this.elInvert.addEventListener('change', () => {
      this.settings.invert = this.elInvert.checked;
      this.persistAndTrace();
    });
    this.elShowSource.addEventListener('change', () => {
      this.settings.showSource = this.elShowSource.checked;
      saveSettings(this.settings);
      this.updateSourceVisibility();
    });

    this.elDownload.addEventListener('click', () => this.downloadSvg());
    this.elReset.addEventListener('click', () => this.resetSettings());
  }

  private syncSliders(): void {
    this.elThreshold.value = String(this.settings.threshold);
    this.elSmoothing.value = String(this.settings.smoothing);
    this.elPrecision.value = String(Math.round(this.settings.precision * 100));
    this.elInvert.checked = this.settings.invert;
    this.elShowSource.checked = this.settings.showSource;

    this.elValThreshold.textContent = String(this.settings.threshold);
    this.elValSmoothing.textContent = this.settings.smoothing.toFixed(1);
    this.elValPrecision.textContent = `${Math.round(this.settings.precision * 100)}%`;

    this.elThreshold.setAttribute('aria-valuenow', String(this.settings.threshold));
    this.elSmoothing.setAttribute('aria-valuenow', String(this.settings.smoothing));
    this.elPrecision.setAttribute(
      'aria-valuenow',
      String(Math.round(this.settings.precision * 100)),
    );
  }

  private persistAndTrace(): void {
    saveSettings(this.settings);
    this.debouncedTrace();
  }

  private showError(text: string): void {
    this.elError.hidden = false;
    this.elError.textContent = text;
    logger.warn(text);
  }

  private hideError(): void {
    this.elError.hidden = true;
    this.elError.textContent = '';
  }

  private setStatus(text: string, busy = false): void {
    this.elStatus.textContent = text;
    this.elStatus.classList.toggle('is-busy', busy);
  }

  private async handleFile(file: File): Promise<void> {
    this.hideError();
    this.setStatus('Читаем файл…', true);
    try {
      this.image = await loadFromFile(file);
      this.setStatus(`Загружено: ${this.image.sourceName}`);
      await this.runTrace();
    } catch (error) {
      this.handleException(error);
    }
  }

  private async handleUrl(): Promise<void> {
    this.hideError();
    this.setStatus('Загружаем по ссылке…', true);
    try {
      this.image = await loadFromUrl(this.elUrl.value);
      this.setStatus(`Загружено: ${this.image.sourceName}`);
      await this.runTrace();
    } catch (error) {
      this.handleException(error);
    }
  }

  private handleException(error: unknown): void {
    const text =
      error instanceof ValidationError || error instanceof Error
        ? error.message
        : 'Произошла неизвестная ошибка. Попробуйте ещё раз.';
    this.showError(text);
    this.setStatus('Готово к новой загрузке');
  }

  private async runTrace(): Promise<void> {
    if (!this.image) {
      return;
    }

    const myId = ++this.requestId;
    this.setStatus('Строим SVG-пути…', true);
    this.hideError();

    try {
      await paintBinarizedPreview(
        this.image.pixels,
        this.settings.threshold,
        this.settings.invert,
        this.elCanvas,
      );
      this.updateSourceVisibility();

      const result = await this.client.run(this.image.pixels, {
        threshold: this.settings.threshold,
        smoothing: this.settings.smoothing,
        precision: this.settings.precision,
        invert: this.settings.invert,
      });

      if (myId !== this.requestId) {
        return;
      }

      this.currentSvg = result.svg;
      this.elSvgLayer.innerHTML = result.svgPreview;
      this.root.querySelector('#stage-empty')?.remove();
      this.elDownload.disabled = result.contourCount === 0;

      this.elMeta.innerHTML = `
        <span>Контуров: <strong>${result.contourCount}</strong></span>
        <span>Размер: <strong>${result.width}×${result.height}</strong></span>
        <span>Файл: <strong>${this.escape(this.image.sourceName)}</strong></span>
      `;

      if (result.contourCount === 0) {
        this.setStatus('Контуры не найдены. Измените порог или инверсию.');
        this.showError(
          'Не удалось выделить фигуры. Попробуйте другой порог или включите инверсию.',
        );
      } else {
        this.setStatus('Готово. Можно скачать SVG.');
      }
    } catch (error) {
      if (myId !== this.requestId) {
        return;
      }
      this.handleException(error);
    }
  }

  private updateSourceVisibility(): void {
    const hasImage = Boolean(this.image);
    this.elCanvas.classList.toggle('is-hidden', !hasImage || !this.settings.showSource);
  }

  private downloadSvg(): void {
    if (!this.currentSvg) {
      this.showError('Нет SVG для скачивания. Сначала загрузите изображение.');
      return;
    }

    try {
      const blob = new Blob([this.currentSvg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const baseName = (this.image?.sourceName || 'рисунок').replace(/\.[^.]+$/, '');
      link.href = url;
      link.download = `${baseName}-вектор.svg`;
      link.click();
      URL.revokeObjectURL(url);
      this.setStatus('SVG сохранён на устройство.');
      logger.info('SVG скачан');
    } catch (error) {
      logger.error('Сбой скачивания', error);
      this.showError('Не удалось сохранить файл. Попробуйте ещё раз.');
    }
  }

  private resetSettings(): void {
    this.settings = {
      threshold: 128,
      smoothing: 1.5,
      precision: 0.55,
      invert: false,
      showSource: true,
    };
    saveSettings(this.settings);
    this.syncSliders();
    this.hideError();
    this.setStatus('Настройки сброшены.');
    this.debouncedTrace();
  }

  private escape(text: string): string {
    return text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }
}
