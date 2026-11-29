import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import type { P2 } from '../../math/vec';
import { pts } from '../kit';

interface Props {
  kind: '30-60' | '45';
  /** Короткий катет, см. */
  size: number;
}

/** Вершины: прямой угол C в начале, катеты вдоль осей; центр — середина рамки. */
function vertices(p: Props): P2[] {
  const a = p.size * CM;
  const b = p.kind === '45' ? a : a * Math.sqrt(3);
  // C — прямой угол, A — на горизонтальном катете, B — на вертикальном
  return [
    { x: -b / 2, y: a / 2 },
    { x: b / 2, y: a / 2 },
    { x: -b / 2, y: -a / 2 },
  ];
}

export default registerTool<Props>({
  type: 'setSquare',
  category: 'instruments',
  title: 'Угольник',
  hint: 'Угольник 30°–60°–90° или 45°–45°–90°: вдоль сторон пером рисуются прямые линии.',
  keywords: ['треугольник', 'перпендикуляр', 'прямой угол'],
  icon: (
    <>
      <path d="M4 20V4l16 16z" />
      <path d="M8 16V12l4 4z" />
    </>
  ),
  version: 1,
  defaultProps: () => ({ kind: '30-60', size: 6 }),
  bounds: (p) => {
    const a = p.size * CM;
    const b = p.kind === '45' ? a : a * Math.sqrt(3);
    return { x: -b / 2, y: -a / 2, w: b, h: a };
  },
  edges: (p) => {
    const [c, a, b] = vertices(p) as [P2, P2, P2];
    return [
      [c, a],
      [c, b],
      [a, b],
    ];
  },
  render: ({ props: p }) => {
    const v = vertices(p);
    const [c, a, b] = v as [P2, P2, P2];
    const ticks = [];
    const legA = a.x - c.x;
    const legB = c.y - b.y;
    for (let mm = 0; mm * (CM / 10) <= legA - 4; mm += 1) {
      const x = c.x + (mm * CM) / 10;
      ticks.push(<line key={`a${mm}`} x1={x} y1={c.y} x2={x} y2={c.y - (mm % 10 === 0 ? 12 : mm % 5 === 0 ? 8 : 4)} className="lab-tick" />);
    }
    for (let mm = 0; mm * (CM / 10) <= legB - 4; mm += 1) {
      const y = c.y - (mm * CM) / 10;
      ticks.push(<line key={`b${mm}`} x1={c.x} y1={y} x2={c.x + (mm % 10 === 0 ? 12 : mm % 5 === 0 ? 8 : 4)} y2={y} className="lab-tick" />);
    }
    // Вырез внутри, как у настоящего угольника
    const k = 0.45;
    const g = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
    const inner = v.map((q) => ({ x: g.x + (q.x - g.x) * k, y: g.y + (q.y - g.y) * k }));
    const angA = p.kind === '45' ? '45°' : '30°';
    const angB = p.kind === '45' ? '45°' : '60°';
    return (
      <>
        <path d={`M${pts(v).replace(/ /g, 'L')}ZM${pts(inner.reverse()).replace(/ /g, 'L')}Z`} className="lab-instrument" fillRule="evenodd" />
        {ticks}
        <rect x={c.x} y={c.y - 14} width={14} height={14} fill="none" className="lab-tick" />
        <text x={a.x - 34} y={a.y - 8} fontSize={12} className="lab-ruler-num">
          {angA}
        </text>
        <text x={b.x + 6} y={b.y + 30} fontSize={12} className="lab-ruler-num">
          {angB}
        </text>
      </>
    );
  },
  contextActions: () => [
    {
      kind: 'select',
      label: 'Углы',
      key: 'kind',
      options: [
        { value: '30-60', label: '30°–60°–90°' },
        { value: '45', label: '45°–45°–90°' },
      ],
    },
    { kind: 'slider', label: 'Катет', key: 'size', min: 3, max: 12, step: 1, format: (v) => `${v} см` },
  ],
});
