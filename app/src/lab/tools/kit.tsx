import { LC } from '../core/colors';
import type { ReactNode } from 'react';
import type { P2 } from '../math/vec';

/** Ручка для перетаскивания: размер постоянный на экране (делится на зум и масштаб). */
export function Handle({
  id,
  x,
  y,
  zoom,
  scale = 1,
  r = 8,
  kind = 'point',
  title,
}: {
  id: string;
  x: number;
  y: number;
  zoom: number;
  scale?: number;
  r?: number;
  kind?: 'point' | 'ring' | 'hollow';
  title?: string;
}) {
  const k = 1 / (zoom * scale);
  return (
    <g data-handle={id} className={`lab-h lab-h--${kind}`}>
      {/* Невидимая зона касания ≥ 44 px */}
      <circle cx={x} cy={y} r={22 * k} fill="transparent" stroke="none" />
      <circle cx={x} cy={y} r={r * k} strokeWidth={2 * k} />
      {title && <title>{title}</title>}
    </g>
  );
}

/** Подпись с подложкой, читается поверх линий; не поворачивается вверх ногами. */
export function Label({
  x,
  y,
  children,
  size = 14,
  anchor = 'middle',
  className = '',
  rotate = 0,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  anchor?: 'start' | 'middle' | 'end';
  className?: string;
  rotate?: number;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      dominantBaseline="central"
      className={`lab-label ${className}`}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
      pointerEvents="none"
    >
      {children}
    </text>
  );
}

export const pts = (p: readonly P2[]) => p.map((q) => `${q.x},${q.y}`).join(' ');

export function boundsOf(points: readonly P2[], pad = 0) {
  if (!points.length) return { x: -10, y: -10, w: 20, h: 20 };
  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  for (const p of points) {
    if (p.x < x1) x1 = p.x;
    if (p.y < y1) y1 = p.y;
    if (p.x > x2) x2 = p.x;
    if (p.y > y2) y2 = p.y;
  }
  return { x: x1 - pad, y: y1 - pad, w: x2 - x1 + 2 * pad, h: y2 - y1 + 2 * pad };
}

/** Значок плитки — маленький SVG-рисунок. */
export const ico = (children: ReactNode) => children;

/** Дуга-сектор от угла a до b (радианы, экранные). */
export function arcPath(c: P2, r: number, a: number, b: number): string {
  const p1 = { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
  const p2 = { x: c.x + r * Math.cos(b), y: c.y + r * Math.sin(b) };
  let d = b - a;
  while (d < 0) d += 2 * Math.PI;
  const large = d > Math.PI ? 1 : 0;
  return `M${p1.x} ${p1.y}A${r} ${r} 0 ${large} 1 ${p2.x} ${p2.y}`;
}

export const PALETTE = [LC.navy, LC.blue, LC.green, LC.amber, LC.red, LC.violet, LC.pink, LC.ink];

/** Символ «ячейка 0,5 см» в см. */
export const toCm = (px: number) => px / 40;

/** Стиль линии: сплошная, пунктир, точки, штрихпунктир. */
export type Dash = 'solid' | 'dashed' | 'dotted' | 'dashdot';
export function dashArray(d: Dash | undefined, w: number): string | undefined {
  switch (d) {
    case 'dashed':
      return `${w * 4} ${w * 3}`;
    case 'dotted':
      return `0.01 ${w * 2.6}`;
    case 'dashdot':
      return `${w * 6} ${w * 2.5} 0.01 ${w * 2.5}`;
    default:
      return undefined;
  }
}
export const DASH_OPTIONS = [
  { value: 'solid', label: 'Сплошная' },
  { value: 'dashed', label: 'Пунктир' },
  { value: 'dotted', label: 'Точки' },
  { value: 'dashdot', label: 'Штрихпунктир' },
];
/** Метка равенства: засечки на отрезке и дуги у угла; цвет — свой. */
export const MARK_OPTIONS = [
  { value: 0, label: 'Нет' },
  { value: 1, label: 'Ⅰ' },
  { value: 2, label: 'Ⅱ' },
  { value: 3, label: 'Ⅲ' },
];
