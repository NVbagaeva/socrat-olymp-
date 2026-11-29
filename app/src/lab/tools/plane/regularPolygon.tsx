import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { polygonArea, regularPolygon } from '../../math/geometry2d';
import { fmt } from '../../math/vec';
import { Handle, Label, pts } from '../kit';

interface Props {
  n: number;
  r: number;
  color: string;
  /** Заливка (инструмент «Заливка»). */
  fill?: string | null;
  info: boolean;
}

const NAMES: Record<number, string> = { 3: 'Треугольник', 4: 'Квадрат', 5: 'Пятиугольник', 6: 'Шестиугольник', 8: 'Восьмиугольник' };

export default registerTool<Props>({
  type: 'regularPolygon',
  category: 'plane',
  title: 'Правильный многоугольник',
  hint: 'От 3 до 12 сторон. Ручка на вершине меняет размер.',
  keywords: ['треугольник', 'квадрат', 'шестиугольник', 'n-угольник'],
  icon: <path d="M12 3l8.5 6.2-3.3 10H6.8L3.5 9.2z" />,
  version: 1,
  defaultProps: () => ({ n: 6, r: 2.5 * CM, color: LC.green, info: false }),
  bounds: (p) => ({ x: -p.r, y: -p.r, w: 2 * p.r, h: 2 * p.r }),
  anchors: (p) => regularPolygon(p.n, p.r),
  render: ({ props: p, selected, zoom, item }) => {
    const v = regularPolygon(p.n, p.r);
    const side = 2 * p.r * Math.sin(Math.PI / p.n);
    return (
      <>
        <polygon points={pts(v)} fill={p.fill ?? p.color} fillOpacity={p.fill ? 0.6 : 0.22} stroke={p.color} strokeWidth={2} strokeLinejoin="round" />
        {p.info && (
          <Label x={0} y={0} size={13}>
            {`${NAMES[p.n] ?? `${p.n}-угольник`}: a = ${fmt(side / CM)} см, S = ${fmt(polygonArea(v) / CM / CM)} см²`}
          </Label>
        )}
        {selected && !item.locked && <Handle id="size" x={v[0]!.x} y={v[0]!.y} zoom={zoom} scale={item.scale} />}
      </>
    );
  },
  onHandle: ({ local }) => ({ r: Math.max(10, Math.hypot(local.x, local.y)) }),
  contextActions: () => [
    { kind: 'slider', label: 'Стороны', key: 'n', min: 3, max: 12, step: 1 },
    { kind: 'toggle', label: 'Размеры', key: 'info' },
  ],
});
