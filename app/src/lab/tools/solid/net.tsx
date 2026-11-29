import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import type { P2 } from '../../math/vec';
import { boundsOf, pts } from '../kit';

/** Плоская развёртка тела, положенная на холст. */
interface Props {
  faces: P2[][];
  circles: { x: number; y: number; r: number }[];
  sectors: { x: number; y: number; r: number; deg: number }[];
  color: string;
  title: string;
}

export default registerTool<Props>({
  type: 'net',
  category: 'solid',
  title: 'Развёртка',
  icon: <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />,
  hidden: true,
  version: 1,
  defaultProps: () => ({ faces: [], circles: [], sectors: [], color: LC.violet, title: 'Развёртка' }),
  bounds: (p) =>
    boundsOf(
      [
        ...p.faces.flat(),
        ...p.circles.flatMap((c) => [{ x: c.x - c.r, y: c.y - c.r }, { x: c.x + c.r, y: c.y + c.r }]),
        ...p.sectors.flatMap((s) => [{ x: s.x - s.r, y: s.y - s.r }, { x: s.x + s.r, y: s.y + s.r }]),
      ],
      6,
    ),
  anchors: (p) => p.faces.flat(),
  render: ({ props: p }) => (
    <>
      {p.faces.map((f, i) => (
        <polygon key={i} points={pts(f)} fill={p.color} fillOpacity={0.18} stroke={p.color} strokeWidth={2} strokeLinejoin="round" />
      ))}
      {p.circles.map((c, i) => (
        <circle key={`c${i}`} cx={c.x} cy={c.y} r={c.r} fill={p.color} fillOpacity={0.18} stroke={p.color} strokeWidth={2} />
      ))}
      {p.sectors.map((s, i) => {
        // Сектор симметрично вниз от вершины
        const a0 = Math.PI / 2 - (s.deg * Math.PI) / 360;
        const a1 = Math.PI / 2 + (s.deg * Math.PI) / 360;
        const P0 = { x: s.x + s.r * Math.cos(a0), y: s.y + s.r * Math.sin(a0) };
        const P1 = { x: s.x + s.r * Math.cos(a1), y: s.y + s.r * Math.sin(a1) };
        return (
          <path
            key={`s${i}`}
            d={`M${s.x} ${s.y}L${P0.x} ${P0.y}A${s.r} ${s.r} 0 ${s.deg > 180 ? 1 : 0} 1 ${P1.x} ${P1.y}Z`}
            fill={p.color}
            fillOpacity={0.18}
            stroke={p.color}
            strokeWidth={2}
          />
        );
      })}
    </>
  ),
});
