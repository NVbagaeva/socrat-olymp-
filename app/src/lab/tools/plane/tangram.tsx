import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import type { P2 } from '../../math/vec';
import { boundsOf, pts } from '../kit';

/** Семь частей танграма из квадрата 4×4. */
const RAW: { name: string; pts: [number, number][]; color: string }[] = [
  { name: 'Большой треугольник', pts: [[0, 0], [4, 0], [2, 2]], color: LC.blue },
  { name: 'Большой треугольник', pts: [[0, 0], [2, 2], [0, 4]], color: LC.red },
  { name: 'Средний треугольник', pts: [[4, 2], [4, 4], [2, 4]], color: LC.green },
  { name: 'Малый треугольник', pts: [[2, 2], [3, 1], [3, 3]], color: LC.amber },
  { name: 'Малый треугольник', pts: [[0, 4], [1, 3], [2, 4]], color: LC.violet },
  { name: 'Квадрат', pts: [[2, 2], [3, 3], [2, 4], [1, 3]], color: LC.pink },
  { name: 'Параллелограмм', pts: [[3, 1], [4, 0], [4, 2], [3, 3]], color: LC.teal },
];
const U = 40;

export function tanPiece(i: number): { points: P2[]; center: P2; color: string } {
  const r = RAW[i] ?? RAW[0]!;
  const c = r.pts.reduce((a, [x, y]) => ({ x: a.x + x / r.pts.length, y: a.y + y / r.pts.length }), { x: 0, y: 0 });
  return { points: r.pts.map(([x, y]) => ({ x: (x - c.x) * U, y: (y - c.y) * U })), center: { x: c.x * U, y: c.y * U }, color: r.color };
}

interface Props {
  piece: number;
}

registerTool<Props>({
  type: 'tan',
  category: 'plane',
  title: 'Часть танграма',
  icon: <path d="M4 20L12 4l8 16z" />,
  hidden: true,
  version: 1,
  defaultProps: () => ({ piece: 0 }),
  bounds: (p) => boundsOf(tanPiece(p.piece).points),
  anchors: (p) => tanPiece(p.piece).points,
  render: ({ props: p }) => {
    const t = tanPiece(p.piece);
    return <polygon points={pts(t.points)} fill={t.color} fillOpacity={0.75} stroke="var(--color-surface)" strokeWidth={2} strokeLinejoin="round" />;
  },
});

export default registerTool<Props>({
  type: 'tangram',
  category: 'plane',
  title: 'Танграм',
  hint: 'Семь частей квадрата: соберите фигуру. Поворот — на 45° с Shift.',
  keywords: ['головоломка', 'квадрат'],
  icon: <path d="M4 4h16v16H4zM4 4l16 16M12 12l8-8M8 16l4-4" />,
  version: 1,
  defaultProps: () => ({ piece: 0 }),
  bounds: () => ({ x: -80, y: -80, w: 160, h: 160 }),
  render: () => null,
  create: (at, api) => {
    for (let i = 0; i < RAW.length; i++) {
      const t = tanPiece(i);
      api.addItem({ type: 'tan', x: at.x - 2 * U + t.center.x, y: at.y - 2 * U + t.center.y, props: { piece: i } });
    }
  },
});
