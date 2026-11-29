import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { localToWorld, worldToLocal } from '../../core/transform';
import { perimeter, polygonArea } from '../../math/geometry2d';
import { fmt, type P2 } from '../../math/vec';
import { Handle, Label, boundsOf, pts } from '../kit';

interface Props {
  points: P2[];
  color: string;
  /** Заливка (инструмент «Заливка»). */
  fill?: string | null;
  info: boolean;
}

export default registerTool<Props>({
  type: 'polygon',
  category: 'plane',
  title: 'Многоугольник по точкам',
  hint: 'Перетаскивайте вершины; «+ вершина» делит самую длинную сторону.',
  keywords: ['многоугольник', 'четырёхугольник', 'вершины'],
  icon: <path d="M4 18L7 5l10 2 3 9-8 4z" />,
  version: 1,
  defaultProps: () => ({
    points: [
      { x: -80, y: 60 },
      { x: -40, y: -60 },
      { x: 80, y: -40 },
      { x: 60, y: 60 },
    ],
    color: LC.violet,
    info: false,
  }),
  bounds: (p) => boundsOf(p.points, 4),
  anchors: (p) => p.points,
  render: ({ props: p, selected, zoom, item }) => {
    const c = p.points.reduce((a, q) => ({ x: a.x + q.x / p.points.length, y: a.y + q.y / p.points.length }), { x: 0, y: 0 });
    return (
      <>
        <polygon points={pts(p.points)} fill={p.fill ?? p.color} fillOpacity={p.fill ? 0.6 : 0.18} stroke={p.color} strokeWidth={2} strokeLinejoin="round" />
        {p.points.map((q, i) => {
          const d = Math.hypot(q.x - c.x, q.y - c.y) || 1;
          return (
            <Label key={i} x={q.x + ((q.x - c.x) / d) * 16} y={q.y + ((q.y - c.y) / d) * 16} size={14} className="lab-vertex">
              {String.fromCharCode(65 + (i % 26))}
            </Label>
          );
        })}
        {p.info && (
          <Label x={c.x} y={c.y} size={13}>
            {`S = ${fmt(polygonArea(p.points) / CM / CM)} см², P = ${fmt(perimeter(p.points) / CM)} см`}
          </Label>
        )}
        {selected && !item.locked && p.points.map((q, i) => <Handle key={i} id={`v${i}`} x={q.x} y={q.y} zoom={zoom} scale={item.scale} />)}
      </>
    );
  },
  onHandle: ({ handle, local, item, api }) => {
    const i = Number(handle.slice(1));
    const w = api.snap(localToWorld(item, local));
    const l = worldToLocal(item, w);
    const points = item.props.points.map((q, k) => (k === i ? l : q));
    return { points };
  },
  contextActions: () => [
    {
      kind: 'button',
      label: '+ вершина',
      run: (item) => {
        const P = item.props.points;
        let best = 0;
        let bl = -1;
        P.forEach((a, i) => {
          const b = P[(i + 1) % P.length]!;
          const l = Math.hypot(b.x - a.x, b.y - a.y);
          if (l > bl) {
            bl = l;
            best = i;
          }
        });
        const a = P[best]!;
        const b = P[(best + 1) % P.length]!;
        const points = [...P];
        points.splice(best + 1, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        return { points };
      },
    },
    {
      kind: 'button',
      label: '− вершина',
      run: (item) => (item.props.points.length > 3 ? { points: item.props.points.slice(0, -1) } : undefined),
    },
    { kind: 'toggle', label: 'Площадь', key: 'info' },
  ],
});
