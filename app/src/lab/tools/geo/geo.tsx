import { registerTool } from '../../core/registry';
import { CM, type Item } from '../../core/types';
import { LC } from '../../core/colors';
import { fmt } from '../../math/vec';
import { Label } from '../kit';

/**
 * Построения как в динамической геометрии: точки и объекты по точкам.
 * Отрезок, луч, прямая и окружность зависят от своих точек — тянешь
 * точку, и всё построенное через неё следует за ней (deriveItems).
 */

interface PointProps {
  label: string;
  color: string;
  /** Середина отрезка: зависимая точка между двумя точками. */
  of?: [string, string] | null;
}

registerTool<PointProps>({
  type: 'gpoint',
  category: 'draw',
  title: 'Точка',
  icon: <circle cx="12" cy="12" r="3" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ label: 'A', color: LC.navy, of: null }),
  bounds: () => ({ x: -8, y: -8, w: 16, h: 16 }),
  anchors: () => [{ x: 0, y: 0 }],
  render: ({ props: p, zoom, item }) => {
    const k = 1 / (zoom * item.scale);
    return (
      <>
        <circle r={16 * k} fill="transparent" />
        <circle r={5.5 * k} fill={p.of ? 'var(--color-surface)' : p.color} stroke={p.color} strokeWidth={2 * k} />
        {p.label && (
          <Label x={10 * k} y={-12 * k} size={15 * k} anchor="start" className="lab-vertex">
            {p.label}
          </Label>
        )}
      </>
    );
  },
  derive: (it, byId) => {
    if (!it.props.of) return { rotation: 0, scale: 1 };
    const a = byId.get(it.props.of[0]);
    const b = byId.get(it.props.of[1]);
    if (!a || !b) return null;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, rotation: 0, scale: 1 };
  },
  contextActions: () => [{ kind: 'text', label: 'Имя', key: 'label', placeholder: 'A' }],
});

export type GLineKind = 'segment' | 'ray' | 'line';
interface LineProps {
  a: string;
  b: string;
  kind: GLineKind;
  dx: number;
  dy: number;
  color: string;
  width: number;
  showLength: boolean;
}

const FAR = 6000;
const lenOf = (p: LineProps) => Math.hypot(p.dx, p.dy);

registerTool<LineProps>({
  type: 'gline',
  category: 'draw',
  title: 'Отрезок по точкам',
  icon: <path d="M5 19L19 5" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ a: '', b: '', kind: 'segment', dx: 100, dy: 0, color: LC.navy, width: 2.5, showLength: false }),
  bounds: (p) => {
    const x = Math.min(0, p.dx);
    const y = Math.min(0, p.dy);
    return { x: x - 6, y: y - 6, w: Math.abs(p.dx) + 12, h: Math.abs(p.dy) + 12 };
  },
  render: ({ props: p, zoom, item }) => {
    const l = lenOf(p) || 1;
    const ux = p.dx / l;
    const uy = p.dy / l;
    const from = p.kind === 'line' ? { x: -ux * FAR, y: -uy * FAR } : { x: 0, y: 0 };
    const to = p.kind === 'segment' ? { x: p.dx, y: p.dy } : { x: p.dx + ux * FAR, y: p.dy + uy * FAR };
    const k = 1 / (zoom * item.scale);
    return (
      <>
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="transparent" strokeWidth={16 * k} />
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={p.color} strokeWidth={p.width * Math.min(1.5, k)} strokeLinecap="round" />
        {p.showLength && (
          <Label x={p.dx / 2 - uy * 14 * k} y={p.dy / 2 + ux * 14 * k} size={13 * k} className="lab-value">
            {fmt(l / CM, 2)}
          </Label>
        )}
      </>
    );
  },
  derive: (it, byId) => {
    const a = byId.get(it.props.a);
    const b = byId.get(it.props.b);
    if (!a || !b) return null;
    return { x: a.x, y: a.y, rotation: 0, scale: 1, flip: false, props: { ...it.props, dx: b.x - a.x, dy: b.y - a.y } } as Partial<Item<LineProps>>;
  },
  contextActions: () => [
    {
      kind: 'select',
      label: 'Вид',
      key: 'kind',
      options: [
        { value: 'segment', label: 'Отрезок' },
        { value: 'ray', label: 'Луч' },
        { value: 'line', label: 'Прямая' },
      ],
    },
    { kind: 'toggle', label: 'Длина', key: 'showLength' },
    { kind: 'slider', label: 'Толщина', key: 'width', min: 1, max: 8, step: 0.5 },
  ],
});

interface CircleProps {
  c: string;
  p: string;
  r: number;
  color: string;
  width: number;
  showR: boolean;
}

registerTool<CircleProps>({
  type: 'gcircle',
  category: 'draw',
  title: 'Окружность по центру и точке',
  icon: <circle cx="12" cy="12" r="8" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ c: '', p: '', r: 60, color: LC.navy, width: 2.5, showR: false }),
  bounds: (p) => ({ x: -p.r - 6, y: -p.r - 6, w: 2 * p.r + 12, h: 2 * p.r + 12 }),
  anchors: () => [{ x: 0, y: 0 }],
  render: ({ props: p, zoom, item }) => {
    const k = 1 / (zoom * item.scale);
    return (
      <>
        <circle r={p.r} fill="none" stroke="transparent" strokeWidth={16 * k} />
        <circle r={p.r} fill="none" stroke={p.color} strokeWidth={p.width * Math.min(1.5, k)} />
        {p.showR && (
          <Label x={0} y={-p.r - 12 * k} size={13 * k} className="lab-value">
            r = {fmt(p.r / CM, 2)}
          </Label>
        )}
      </>
    );
  },
  derive: (it, byId) => {
    const c = byId.get(it.props.c);
    const q = byId.get(it.props.p);
    if (!c || !q) return null;
    return { x: c.x, y: c.y, rotation: 0, scale: 1, props: { ...it.props, r: Math.hypot(q.x - c.x, q.y - c.y) } } as Partial<Item<CircleProps>>;
  },
  contextActions: () => [{ kind: 'toggle', label: 'Радиус', key: 'showR' }],
});
