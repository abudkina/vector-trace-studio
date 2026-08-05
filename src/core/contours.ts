import type { BinaryMap, Point } from './binarize';
import { getPixel } from './binarize';

/** Направления обхода контура (Мур: 8-соседство), по часовой стрелке */
const DIRS: ReadonlyArray<Point> = [
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
];

/**
 * Трассировка внешних контуров методом Мура (Moore-neighbor).
 * Возвращает замкнутые полилинии в координатах пикселей.
 */
export function findContours(map: BinaryMap): Point[][] {
  const visited = new Uint8Array(map.width * map.height);
  const contours: Point[][] = [];

  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const index = y * map.width + x;
      if (map.data[index] !== 1 || visited[index]) {
        continue;
      }

      if (getPixel(map, x - 1, y) === 1) {
        continue;
      }

      const contour = walkContour(map, x, y, visited);
      if (contour.length >= 3) {
        contours.push(contour);
      }
    }
  }

  return contours;
}

function walkContour(
  map: BinaryMap,
  startX: number,
  startY: number,
  visited: Uint8Array,
): Point[] {
  const contour: Point[] = [];
  let x = startX;
  let y = startY;
  let direction = 0;
  const limit = map.width * map.height * 4;

  for (let step = 0; step < limit; step++) {
    contour.push({ x, y });
    visited[y * map.width + x] = 1;

    const searchStart = (direction + 6) % 8;
    let found = false;

    for (let i = 0; i < 8; i++) {
      const dir = (searchStart + i) % 8;
      const delta = DIRS[dir]!;
      const nx = x + delta.x;
      const ny = y + delta.y;

      if (getPixel(map, nx, ny) === 1) {
        x = nx;
        y = ny;
        direction = dir;
        found = true;
        break;
      }
    }

    if (!found) {
      break;
    }

    if (x === startX && y === startY && contour.length > 2) {
      break;
    }
  }

  return contour;
}
