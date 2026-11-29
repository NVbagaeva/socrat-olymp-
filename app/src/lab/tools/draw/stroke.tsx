import { registerTool } from '../../core/registry';
import { pressureOutline, smoothPath, type SP } from '../../ui/strokes';
import { boundsOf } from '../kit';

interface Props {
  points: SP[];
  color: string;
  width: number;
  marker: boolean;
}

export default registerTool<Props>({
  type: 'stroke',
  category: 'draw',
  title: 'Штрих',
  icon: <path d="M4 18c4-8 8 4 16-10" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ points: [], color: '#16326b', width: 3, marker: false }),
  anchors: (p) =>
    p.points.length === 2 ? p.points.map(([x, y]) => ({ x, y })) : [],
  bounds: (p) => boundsOf(p.points.map(([x, y]) => ({ x, y })), p.width),
  render: ({ props: p }) =>
    p.marker ? (
      <path d={smoothPath(p.points)} fill="none" stroke={p.color} strokeOpacity={0.35} strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" />
    ) : p.points.length === 2 ? (
      <line x1={p.points[0]![0]} y1={p.points[0]![1]} x2={p.points[1]![0]} y2={p.points[1]![1]} stroke={p.color} strokeWidth={p.width} strokeLinecap="round" />
    ) : (
      <>
        {/* широкая прозрачная зона — чтобы ластик и выделение попадали */}
        <path d={smoothPath(p.points)} fill="none" stroke="transparent" strokeWidth={Math.max(12, p.width * 3)} />
        <path d={pressureOutline(p.points, p.width)} fill={p.color} />
      </>
    ),
});
