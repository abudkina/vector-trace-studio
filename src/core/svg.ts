import type { VectorPath } from './curves';

function fmt(n: number): string {
  return (Math.round(n * 100) / 100).toString();
}

/** Преобразует один векторный путь в атрибут d */
export function pathToD(path: VectorPath): string {
  if (path.segments.length === 0) {
    return '';
  }

  const parts: string[] = [`M ${fmt(path.start.x)} ${fmt(path.start.y)}`];

  for (const segment of path.segments) {
    if (segment.type === 'line') {
      parts.push(`L ${fmt(segment.to.x)} ${fmt(segment.to.y)}`);
    } else {
      parts.push(
        `C ${fmt(segment.c1.x)} ${fmt(segment.c1.y)} ${fmt(segment.c2.x)} ${fmt(segment.c2.y)} ${fmt(segment.to.x)} ${fmt(segment.to.y)}`,
      );
    }
  }

  if (path.closed) {
    parts.push('Z');
  }

  return parts.join(' ');
}

export interface SvgOptions {
  width: number;
  height: number;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}

/**
 * Собирает чистый SVG-документ из векторных путей.
 * Подходит для лазерной резки / плоттеров (fill-rule: evenodd).
 */
export function buildSvg(paths: VectorPath[], options: SvgOptions): string {
  const {
    width,
    height,
    fill = '#000000',
    stroke = 'none',
    strokeWidth = 0,
  } = options;

  const d = paths.map(pathToD).filter(Boolean).join(' ');

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `  <path fill="${fill}" fill-rule="evenodd" stroke="${stroke}" stroke-width="${strokeWidth}" d="${d}"/>`,
    `</svg>`,
  ].join('\n');
}

/** Возвращает внутренний HTML фрагмента SVG для предпросмотра */
export function buildSvgPreview(
  paths: VectorPath[],
  options: SvgOptions,
  pathClass = 'preview-path',
): string {
  const { width, height } = options;
  const d = paths.map(pathToD).filter(Boolean).join(' ');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">`,
    `  <path class="${pathClass}" fill="rgba(20, 180, 120, 0.35)" fill-rule="evenodd" stroke="#12a874" stroke-width="1.25" d="${d}"/>`,
    `</svg>`,
  ].join('\n');
}
