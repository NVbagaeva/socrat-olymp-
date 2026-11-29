import { LC } from '../../core/colors';
import { localToWorld, worldToLocal, type Placed } from '../../core/transform';
import type { ToolApi } from '../../core/types';
import type { P2 } from '../../math/vec';
import { registerTool } from '../../core/registry';
import { fmt } from '../../math/vec';
import { DASH_OPTIONS, Handle, Label, boundsOf, dashArray, type Dash } from '../kit';

interface Props {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'segment' | 'ray' | 'line' | 'arrow';
  color: string;
  width: number;
  showLength: boolean;
  dash?: Dash;
}

const FAR = 4000;

export default registerTool<Props>({
  type: 'line',
  category: 'draw',
  title: 'Отрезок',
  icon: <path d="M5 19L19 5" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ x1: -80, y1: 0, x2: 80, y2: 0, kind: 'segment', color: LC.navy, width: 3, showLength: false }),
  bounds: (p) => boundsOf([{ x: p.x1, y: p.y1 }, { x: p.x2, y: p.y2 }], 8),
  render: ({ props: p, selected, zoom, item }) => {
    const dx = p.x2 - p.x1;
    const dy = p.y2 - p.y1;
    const l = Math.hypot(dx, dy) || 1;
    const ux = dx / l;
    const uy = dy / l;
    const a = p.kind === 'line' ? { x: p.x1 - ux * FAR, y: p.y1 - uy * FAR } : { x: p.x1, y: p.y1 };
    const b = p.kind === 'line' || p.kind === 'ray' ? { x: p.x2 + ux * FAR, y: p.y2 + uy * FAR } : { x: p.x2, y: p.y2 };
    const head = 6 + p.width * 2;
    return (
      <>
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={22 / zoom} />
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={p.color} strokeWidth={p.width} strokeLinecap="round" strokeDasharray={dashArray(p.dash, p.width)} />
        {p.kind === 'arrow' && (
          <path
            d={`M${p.x2 - ux * head - uy * head * 0.6} ${p.y2 - uy * head + ux * head * 0.6}L${p.x2} ${p.y2}L${p.x2 - ux * head + uy * head * 0.6} ${p.y2 - uy * head - ux * head * 0.6}`}
            fill="none"
            stroke={p.color}
            strokeWidth={p.width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        {p.kind !== 'arrow' && (
          <>
            <circle cx={p.x1} cy={p.y1} r={p.width + 1} fill={p.color} />
            {p.kind === 'segment' && <circle cx={p.x2} cy={p.y2} r={p.width + 1} fill={p.color} />}
          </>
        )}
        {p.showLength && (
          <Label x={(p.x1 + p.x2) / 2 - uy * 14} y={(p.y1 + p.y2) / 2 + ux * 14}>
            {fmt(l / 40, 1)} см
          </Label>
        )}
        {selected && !item.locked && (
          <>
            <Handle id="a" x={p.x1} y={p.y1} zoom={zoom} scale={item.scale} />
            <Handle id="b" x={p.x2} y={p.y2} zoom={zoom} scale={item.scale} />
          </>
        )}
      </>
    );
  },
  onHandle: ({ handle, local, api, item }) => {
    const s = api.settings().snap ? snapLocal(local, item, api) : local;
    return handle === 'a' ? { x1: s.x, y1: s.y } : { x2: s.x, y2: s.y };
  },
  anchors: (p) => [
    { x: p.x1, y: p.y1 },
    { x: p.x2, y: p.y2 },
  ],
  contextActions: () => [
    {
      kind: 'select',
      label: 'Вид',
      key: 'kind',
      options: [
        { value: 'segment', label: 'Отрезок' },
        { value: 'ray', label: 'Луч' },
        { value: 'line', label: 'Прямая' },
        { value: 'arrow', label: 'Стрелка' },
      ],
    },
    { kind: 'toggle', label: 'Длина', key: 'showLength' },
    { kind: 'slider', label: 'Толщина', key: 'width', min: 1, max: 12, step: 1 },
    { kind: 'select', label: 'Линия', key: 'dash', options: DASH_OPTIONS },
  ],
});

function snapLocal(p: P2, item: Placed, api: ToolApi): P2 {
  return worldToLocal(item, api.snap(localToWorld(item, p)));
}
