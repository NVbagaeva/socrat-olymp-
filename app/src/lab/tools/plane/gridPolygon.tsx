import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { boundaryLatticePoints, interiorLatticePoints, pointInPolygon, polygonArea } from '../../math/geometry2d';
import { fmt, type P2 } from '../../math/vec';
import { Handle, Label, pts } from '../kit';

/**
 * Клетчатый лист с многоугольником по узлам — задачи ЕГЭ «на клетчатой
 * бумаге». Вершины — в целых узлах; площадь по формуле Пика и по
 * координатам.
 */
interface Props {
  cols: number;
  rows: number;
  cell: number;
  /** Вершины в узлах: (0,0) — левый верхний. */
  points: P2[];
  showNodes: boolean;
  showArea: boolean;
  color: string;
}

const box = (p: Props) => ({ x: (-p.cols * p.cell) / 2, y: (-p.rows * p.cell) / 2, w: p.cols * p.cell, h: p.rows * p.cell });
const toLocal = (p: Props, q: P2) => ({ x: (q.x - p.cols / 2) * p.cell, y: (q.y - p.rows / 2) * p.cell });

export function gridArea(p: Pick<Props, 'points'>) {
  const pts2 = p.points.map((q) => ({ x: q.x, y: -q.y }));
  const B = boundaryLatticePoints(pts2);
  const I = interiorLatticePoints(pts2);
  return { B, I, pick: I + B / 2 - 1, shoelace: polygonArea(pts2) };
}

export default registerTool<Props>({
  type: 'gridPolygon',
  category: 'plane',
  title: 'Фигура на клетках',
  hint: 'Вершины встают в узлы. Площадь — по формуле Пика S = В + Г/2 − 1 и по координатам.',
  keywords: ['клетчатая бумага', 'пик', 'площадь', 'клетки', 'егэ'],
  icon: (
    <>
      <path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" strokeWidth="1" />
      <path d="M3 21L9 3l12 12z" strokeWidth="2" />
    </>
  ),
  version: 1,
  defaultProps: () => ({
    cols: 10,
    rows: 8,
    cell: 20,
    points: [
      { x: 1, y: 6 },
      { x: 7, y: 6 },
      { x: 5, y: 2 },
      { x: 3, y: 2 },
    ],
    showNodes: false,
    showArea: true,
    color: LC.amber,
  }),
  bounds: (p) => box(p),
  anchors: (p) => p.points.map((q) => toLocal(p, q)),
  render: ({ props: p, zoom, item }) => {
    const b = box(p);
    const lines = [];
    for (let i = 0; i <= p.cols; i++) lines.push(<line key={`c${i}`} x1={b.x + i * p.cell} y1={b.y} x2={b.x + i * p.cell} y2={b.y + b.h} />);
    for (let j = 0; j <= p.rows; j++) lines.push(<line key={`r${j}`} x1={b.x} y1={b.y + j * p.cell} x2={b.x + b.w} y2={b.y + j * p.cell} />);
    const L = p.points.map((q) => toLocal(p, q));
    const nodes = [];
    if (p.showNodes) {
      for (let i = 0; i <= p.cols; i++)
        for (let j = 0; j <= p.rows; j++) {
          const w = pointInPolygon({ x: i, y: j }, p.points);
          if (w === 'outside') continue;
          const q = toLocal(p, { x: i, y: j });
          nodes.push(<circle key={`${i}-${j}`} cx={q.x} cy={q.y} r={3.5} className={w === 'border' ? 'lab-node lab-node--b' : 'lab-node lab-node--i'} />);
        }
    }
    const a = gridArea(p);
    return (
      <>
        <rect x={b.x} y={b.y} width={b.w} height={b.h} className="lab-paper" />
        <g className="lab-paper-grid">{lines}</g>
        <polygon points={pts(L)} fill={p.color} fillOpacity={0.25} stroke={p.color} strokeWidth={2.5} strokeLinejoin="round" />
        {nodes}
        {p.showArea && (
          <Label x={0} y={b.y + b.h + 16} size={13} className="lab-value">
            {`Пик: В = ${a.I}, Г = ${a.B}, S = ${a.I} + ${a.B}/2 − 1 = ${fmt(a.pick)} · по координатам S = ${fmt(a.shoelace)}`}
          </Label>
        )}
        {!item.locked && L.map((q, i) => <Handle key={i} id={`v${i}`} x={q.x} y={q.y} zoom={zoom} scale={item.scale} r={6} />)}
      </>
    );
  },
  onHandle: ({ handle, local, item }) => {
    const p = item.props;
    const i = Number(handle.slice(1));
    const q = {
      x: Math.max(0, Math.min(p.cols, Math.round(local.x / p.cell + p.cols / 2))),
      y: Math.max(0, Math.min(p.rows, Math.round(local.y / p.cell + p.rows / 2))),
    };
    return { points: p.points.map((v, k) => (k === i ? q : v)) };
  },
  contextActions: () => [
    {
      kind: 'button',
      label: '+ вершина',
      run: (item) => {
        const P = item.props.points;
        const a = P[P.length - 1]!;
        const b = P[0]!;
        return { points: [...P, { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) + 1 }] };
      },
    },
    { kind: 'button', label: '− вершина', run: (item) => (item.props.points.length > 3 ? { points: item.props.points.slice(0, -1) } : undefined) },
    { kind: 'toggle', label: 'Узлы', key: 'showNodes' },
    { kind: 'toggle', label: 'Площадь', key: 'showArea' },
    { kind: 'slider', label: 'Ширина', key: 'cols', min: 4, max: 24, step: 1 },
    { kind: 'slider', label: 'Высота', key: 'rows', min: 4, max: 20, step: 1 },
  ],
});
