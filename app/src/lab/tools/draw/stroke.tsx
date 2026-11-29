import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { smoothPath, type Brush, type SP } from '../../ui/strokes';
import { StrokeArt } from '../../ui/StrokeArt';
import { boundsOf } from '../kit';

interface Props {
  points: SP[];
  color: string;
  width: number;
  /** Старые доски: marker = текстовыделитель. */
  marker: boolean;
  brush?: Brush;
  /** Заливка замкнутого штриха (инструмент «Заливка»). */
  fill?: string | null;
  /** Непрозрачность штриха. */
  opacity?: number;
}

export default registerTool<Props>({
  type: 'stroke',
  category: 'draw',
  title: 'Штрих',
  icon: <path d="M4 18c4-8 8 4 16-10" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ points: [], color: LC.navy, width: 3, marker: false }),
  anchors: (p) =>
    p.points.length === 2 ? p.points.map(([x, y]) => ({ x, y })) : [],
  bounds: (p) => boundsOf(p.points.map(([x, y]) => ({ x, y })), p.width),
  render: ({ props: p, zoom }) => {
    const brush: Brush = p.brush ?? (p.marker ? 'highlighter' : 'gel');
    if (p.points.length === 2 && brush !== 'highlighter')
      return <line x1={p.points[0]![0]} y1={p.points[0]![1]} x2={p.points[1]![0]} y2={p.points[1]![1]} stroke={p.color} strokeWidth={p.width} strokeLinecap="round" />;
    return (
      <>
        {/* широкая прозрачная зона — чтобы ластик и выделение попадали */}
        <path d={smoothPath(p.points)} fill={p.fill ? 'transparent' : 'none'} stroke="transparent" strokeWidth={Math.max(22 / zoom, p.width * 3)} />
        <g opacity={p.opacity ?? 1}>
        <StrokeArt pts={p.points} color={p.color} width={!p.brush && p.marker ? p.width / 4 : p.width} brush={brush} fill={p.fill} />
        </g>
      </>
    );
  },
});
