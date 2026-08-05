import { describe, expect, it } from 'vitest';
import {
  cleanupContours,
  countNodes,
  deleteNode,
  moveNode,
  rebuildFromContours,
  removeTinyContours,
} from '../../src/core/nodes';

describe('редактор узлов', () => {
  const square = [
    [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 0, y: 0 },
    ],
  ];

  it('считает узлы', () => {
    expect(countNodes(square)).toBe(5);
  });

  it('удаляет узел и сохраняет контур', () => {
    const next = deleteNode(square, 0, 1);
    expect(countNodes(next)).toBe(4);
    expect(next[0]!.some((p) => p.x === 10 && p.y === 0)).toBe(false);
  });

  it('отбрасывает слишком короткий контур после удаления', () => {
    const tiny = [
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 0 },
      ],
    ];
    const next = deleteNode(tiny, 0, 1);
    expect(next).toHaveLength(0);
  });

  it('убирает мелкие контуры', () => {
    const mixed = [
      square[0]!,
      [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    ];
    expect(removeTinyContours(mixed, 4)).toHaveLength(1);
  });

  it('подчищает почти прямую линию', () => {
    const line = [
      [
        { x: 0, y: 0 },
        { x: 1, y: 0.01 },
        { x: 2, y: -0.01 },
        { x: 3, y: 0 },
        { x: 3, y: 0 },
      ],
    ];
    const cleaned = cleanupContours(line, 0.5);
    expect(countNodes(cleaned)).toBeLessThan(countNodes(line));
  });

  it('перемещает узел', () => {
    const moved = moveNode(square, 0, 1, 12, 1);
    expect(moved[0]![1]).toEqual({ x: 12, y: 1 });
  });

  it('пересобирает SVG из контуров', () => {
    const result = rebuildFromContours(square, 20, 20, 0.4);
    expect(result.contourCount).toBe(1);
    expect(result.svg).toContain('<path');
    expect(result.nodeCount).toBe(5);
  });
});
