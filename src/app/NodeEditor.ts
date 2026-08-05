import type { Point } from '../core/binarize';
import {
  cleanupContours,
  countNodes,
  deleteNode,
  moveNode,
  rebuildFromContours,
  removeTinyContours,
} from '../core/nodes';
import { getSession, hasEditableContours, setSessionContours } from '../state/session';
import { logger } from '../utils/logger';

interface Selection {
  contourIndex: number;
  pointIndex: number;
}

/**
 * Страница «Редактор узлов» — подчистка и правка точек контуров.
 */
export class NodeEditor {
  private root: HTMLElement;
  private canvas!: HTMLCanvasElement;
  private status!: HTMLElement;
  private error!: HTMLElement;
  private meta!: HTMLElement;
  private contours: Point[][] = [];
  private selection: Selection | null = null;
  private dragging = false;
  private width = 0;
  private height = 0;
  private precision = 0.55;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  constructor(root: HTMLElement) {
    this.root = root;
  }

  start(): void {
    if (!hasEditableContours()) {
      this.root.innerHTML = this.emptyMarkup();
      this.root.querySelector('#back-studio')?.addEventListener('click', () => {
        location.hash = '#/';
      });
      return;
    }

    const session = getSession();
    this.contours = session.contours.map((c) => c.map((p) => ({ ...p })));
    this.width = session.width;
    this.height = session.height;
    this.precision = session.settings?.precision ?? 0.55;

    this.root.innerHTML = this.markup();
    this.bind();
    this.redraw();
    this.updateMeta();
    logger.info('Редактор узлов открыт', { nodes: countNodes(this.contours) });
  }

  destroy(): void {
    /* нет фоновых ресурсов */
  }

  private emptyMarkup(): string {
    return `
<header class="header">
  <nav class="nav" aria-label="Навигация">
    <a href="#/" class="nav-link">Студия</a>
    <a href="#/editor" class="nav-link is-active" aria-current="page">Редактор узлов</a>
  </nav>
  <h1 class="brand">Редактор <span>узлов</span></h1>
  <p class="tagline">Сначала выполните трассировку на странице студии — затем здесь можно подчистить точки.</p>
</header>
<main class="layout layout-single">
  <section class="panel">
    <p class="status">Нет контуров для редактирования. Загрузите изображение и дождитесь SVG.</p>
    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="back-studio" aria-label="Вернуться в студию">Вернуться в студию</button>
    </div>
  </section>
</main>
<footer class="footer"><p>Работает полностью в браузере. Файлы не отправляются на сервер.</p></footer>
`;
  }

  private markup(): string {
    return `
<a class="skip-link" href="#editor-canvas">Перейти к холсту редактора</a>
<header class="header">
  <nav class="nav" aria-label="Навигация">
    <a href="#/" class="nav-link">Студия</a>
    <a href="#/editor" class="nav-link is-active" aria-current="page">Редактор узлов</a>
  </nav>
  <h1 class="brand">Редактор <span>узлов</span></h1>
  <p class="tagline">Клик — выбрать узел, перетаскивание — сдвинуть, «Удалить узел» — подчистить лишние точки.</p>
</header>
<main class="layout">
  <section class="panel" aria-labelledby="editor-tools-title">
    <h2 id="editor-tools-title">Инструменты</h2>
    <div class="btn-row">
      <button type="button" class="btn btn-secondary" id="btn-delete-node" aria-label="Удалить выбранный узел" disabled>Удалить узел</button>
      <button type="button" class="btn btn-secondary" id="btn-cleanup" aria-label="Упростить контуры ещё сильнее">Подчистить точки</button>
      <button type="button" class="btn btn-secondary" id="btn-remove-tiny" aria-label="Удалить мелкие контуры">Убрать мелочь</button>
    </div>
    <div class="btn-row">
      <button type="button" class="btn btn-primary" id="btn-apply" aria-label="Применить правки и вернуться в студию">Применить</button>
      <button type="button" class="btn btn-secondary" id="btn-cancel" aria-label="Отменить и вернуться в студию">Отмена</button>
    </div>
    <p class="status" id="editor-status" role="status" aria-live="polite">Выберите узел на холсте.</p>
    <div class="error-box" id="editor-error" role="alert" hidden></div>
    <div class="meta" id="editor-meta"></div>
  </section>
  <section class="preview-area" aria-labelledby="editor-canvas-title">
    <h2 id="editor-canvas-title">Контуры</h2>
    <div class="stage stage-editor">
      <canvas id="editor-canvas" class="editor-canvas" aria-label="Холст редактора узлов" tabindex="0"></canvas>
    </div>
  </section>
</main>
<footer class="footer"><p>Работает полностью в браузере. Файлы не отправляются на сервер.</p></footer>
`;
  }

  private bind(): void {
    this.canvas = this.root.querySelector('#editor-canvas') as HTMLCanvasElement;
    this.status = this.root.querySelector('#editor-status') as HTMLElement;
    this.error = this.root.querySelector('#editor-error') as HTMLElement;
    this.meta = this.root.querySelector('#editor-meta') as HTMLElement;

    const resize = () => this.redraw();
    window.addEventListener('resize', resize, { once: false });

    this.root.querySelector('#btn-delete-node')?.addEventListener('click', () => this.onDelete());
    this.root.querySelector('#btn-cleanup')?.addEventListener('click', () => this.onCleanup());
    this.root.querySelector('#btn-remove-tiny')?.addEventListener('click', () => this.onRemoveTiny());
    this.root.querySelector('#btn-apply')?.addEventListener('click', () => this.onApply());
    this.root.querySelector('#btn-cancel')?.addEventListener('click', () => {
      location.hash = '#/';
    });

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.canvas.addEventListener('pointerup', () => {
      this.dragging = false;
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.dragging = false;
    });
    this.canvas.addEventListener('keydown', (e) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.selection) {
        e.preventDefault();
        this.onDelete();
      }
    });
  }

  private showError(text: string): void {
    this.error.hidden = false;
    this.error.textContent = text;
  }

  private hideError(): void {
    this.error.hidden = true;
    this.error.textContent = '';
  }

  private updateMeta(): void {
    this.meta.innerHTML = `
      <span>Контуров: <strong>${this.contours.length}</strong></span>
      <span>Узлов: <strong>${countNodes(this.contours)}</strong></span>
    `;
    const del = this.root.querySelector('#btn-delete-node') as HTMLButtonElement | null;
    if (del) {
      del.disabled = !this.selection;
    }
  }

  private redraw(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;

    const cssW = parent.clientWidth || 400;
    const cssH = parent.clientHeight || 280;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(cssW * dpr);
    this.canvas.height = Math.floor(cssH * dpr);
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;

    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Шахматный фон
    ctx.fillStyle = '#f3f0e8';
    ctx.fillRect(0, 0, cssW, cssH);

    if (this.width < 1 || this.height < 1) return;

    this.scale = Math.min(cssW / this.width, cssH / this.height) * 0.92;
    this.offsetX = (cssW - this.width * this.scale) / 2;
    this.offsetY = (cssH - this.height * this.scale) / 2;

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    for (let ci = 0; ci < this.contours.length; ci++) {
      const contour = this.contours[ci]!;
      if (contour.length < 2) continue;

      ctx.beginPath();
      ctx.moveTo(contour[0]!.x, contour[0]!.y);
      for (let i = 1; i < contour.length; i++) {
        ctx.lineTo(contour[i]!.x, contour[i]!.y);
      }
      ctx.strokeStyle = '#12a874';
      ctx.lineWidth = 1.5 / this.scale;
      ctx.stroke();

      for (let pi = 0; pi < contour.length; pi++) {
        const p = contour[pi]!;
        const selected =
          this.selection?.contourIndex === ci && this.selection.pointIndex === pi;
        ctx.beginPath();
        ctx.arc(p.x, p.y, (selected ? 5 : 3.5) / this.scale, 0, Math.PI * 2);
        ctx.fillStyle = selected ? '#ff6b6b' : '#0f1a17';
        ctx.fill();
        ctx.strokeStyle = selected ? '#ffc9c9' : '#1ec98a';
        ctx.lineWidth = 1.2 / this.scale;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private toImageCoords(clientX: number, clientY: number): Point {
    const rect = this.canvas.getBoundingClientRect();
    const x = (clientX - rect.left - this.offsetX) / this.scale;
    const y = (clientY - rect.top - this.offsetY) / this.scale;
    return { x, y };
  }

  private hitTest(point: Point): Selection | null {
    const threshold = 8 / this.scale;
    let best: Selection | null = null;
    let bestDist = threshold;

    for (let ci = 0; ci < this.contours.length; ci++) {
      const contour = this.contours[ci]!;
      for (let pi = 0; pi < contour.length; pi++) {
        const p = contour[pi]!;
        const d = Math.hypot(p.x - point.x, p.y - point.y);
        if (d <= bestDist) {
          bestDist = d;
          best = { contourIndex: ci, pointIndex: pi };
        }
      }
    }
    return best;
  }

  private onPointerDown(e: PointerEvent): void {
    const img = this.toImageCoords(e.clientX, e.clientY);
    const hit = this.hitTest(img);
    this.selection = hit;
    this.dragging = Boolean(hit);
    this.canvas.setPointerCapture(e.pointerId);
    this.hideError();
    this.status.textContent = hit
      ? `Выбран узел ${hit.pointIndex + 1} контура ${hit.contourIndex + 1}. Перетащите или удалите.`
      : 'Узел не найден. Кликните ближе к точке.';
    this.updateMeta();
    this.redraw();
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.dragging || !this.selection) return;
    const img = this.toImageCoords(e.clientX, e.clientY);
    this.contours = moveNode(
      this.contours,
      this.selection.contourIndex,
      this.selection.pointIndex,
      img.x,
      img.y,
    );
    this.redraw();
  }

  private onDelete(): void {
    if (!this.selection) {
      this.showError('Сначала выберите узел на холсте.');
      return;
    }
    this.contours = deleteNode(
      this.contours,
      this.selection.contourIndex,
      this.selection.pointIndex,
    );
    this.selection = null;
    this.status.textContent = 'Узел удалён.';
    this.hideError();
    this.updateMeta();
    this.redraw();
  }

  private onCleanup(): void {
    const before = countNodes(this.contours);
    this.contours = cleanupContours(this.contours, 1.2);
    this.selection = null;
    const after = countNodes(this.contours);
    this.status.textContent = `Подчистка: было ${before} узлов, стало ${after}.`;
    this.hideError();
    this.updateMeta();
    this.redraw();
  }

  private onRemoveTiny(): void {
    const before = this.contours.length;
    this.contours = removeTinyContours(this.contours, 6);
    this.selection = null;
    this.status.textContent = `Убрано мелких контуров: ${before - this.contours.length}.`;
    this.hideError();
    this.updateMeta();
    this.redraw();
  }

  private onApply(): void {
    if (this.contours.length === 0) {
      this.showError('Не осталось контуров. Отмените или вернитесь в студию.');
      return;
    }
    const rebuilt = rebuildFromContours(
      this.contours,
      this.width,
      this.height,
      this.precision,
    );
    setSessionContours(this.contours, rebuilt.svg, rebuilt.svgPreview);
    this.status.textContent = 'Правки применены. Возвращаемся в студию…';
    location.hash = '#/';
  }
}
