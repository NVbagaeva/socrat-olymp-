import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { arcPath } from '../kit';

/** Дуга или окружность, проведённая циркулем. Центр объекта — игла. */
interface Props {
  r: number;
  /** Начало и конец дуги, радианы (экранные); |a1 − a0| ≥ 2π — окружность. */
  a0: number;
  a1: number;
  color: string;
  width: number;
}

export default registerTool<Props>({
  type: 'arc',
  category: 'draw',
  title: 'Дуга',
  icon: <path d="M4 16a8 8 0 0 1 16 0" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ r: 80, a0: 0, a1: Math.PI, color: LC.navy, width: 2 }),
  bounds: (p) => ({ x: -p.r - p.width, y: -p.r - p.width, w: 2 * (p.r + p.width), h: 2 * (p.r + p.width) }),
  anchors: () => [{ x: 0, y: 0 }],
  render: ({ props: p, zoom }) => {
    const full = Math.abs(p.a1 - p.a0) >= 2 * Math.PI - 1e-3;
    const [from, to] = p.a1 >= p.a0 ? [p.a0, p.a1] : [p.a1, p.a0];
    const d = full ? `M${p.r} 0A${p.r} ${p.r} 0 1 1 ${-p.r} 0A${p.r} ${p.r} 0 1 1 ${p.r} 0` : arcPath({ x: 0, y: 0 }, p.r, from, to);
    return (
      <>
        <path d={d} fill="none" stroke="transparent" strokeWidth={22 / zoom} />
        <path d={d} fill="none" stroke={p.color} strokeWidth={p.width} strokeLinecap="round" />
      </>
    );
  },
});
