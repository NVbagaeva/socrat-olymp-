import { registerTool } from '../../core/registry';
import { CM, type Item } from '../../core/types';
import { LC } from '../../core/colors';
import { fmt } from '../../math/vec';
import { DASH_OPTIONS, Label, MARK_OPTIONS, arcPath, dashArray, type Dash } from '../kit';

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

/** Цвета выделения равных элементов — кнопками в контекстной панели. */
const MARKS: [string, string][] = [
  ['Красным', LC.red],
  ['Синим', LC.blue],
  ['Зелёным', LC.green],
  ['Оранжевым', LC.amber],
];
const MARK_COLORS = [
  ...MARKS.map(([label, c]) => ({ kind: 'button' as const, label, run: () => ({ markColor: c }) })),
  { kind: 'button' as const, label: 'Без цвета', run: () => ({ markColor: null }) },
];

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
  dash?: Dash;
  /** Перпендикуляр или параллельная к прямой base через точку a. */
  mode?: 'perp' | 'par' | null;
  base?: string | null;
  /** Равные отрезки: число засечек и цвет выделения. */
  ticks?: number;
  markColor?: string | null;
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
        {p.markColor && <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={p.markColor} strokeOpacity={0.28} strokeWidth={(p.width + 7) * Math.min(1.5, k)} strokeLinecap="round" />}
        <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={p.color} strokeWidth={p.width * Math.min(1.5, k)} strokeLinecap="round" strokeDasharray={dashArray(p.dash, p.width * Math.min(1.5, k))} />
        {(p.ticks ?? 0) > 0 &&
          Array.from({ length: p.ticks! }, (_, t) => {
            const off = (t - (p.ticks! - 1) / 2) * 5 * k;
            const cx = p.dx / 2 + ux * off;
            const cy = p.dy / 2 + uy * off;
            const h = 7 * k;
            return <line key={t} x1={cx - uy * h} y1={cy + ux * h} x2={cx + uy * h} y2={cy - ux * h} stroke={p.markColor ?? p.color} strokeWidth={2 * k} strokeLinecap="round" />;
          })}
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
    if (!a) return null;
    if (it.props.mode) {
      const base = byId.get(it.props.base ?? '');
      if (!base) return null;
      const bx = Number(base.props.dx);
      const by = Number(base.props.dy);
      const l = Math.hypot(bx, by) || 1;
      const [dx, dy] = it.props.mode === 'perp' ? [(-by / l) * 120, (bx / l) * 120] : [(bx / l) * 120, (by / l) * 120];
      return { x: a.x, y: a.y, rotation: 0, scale: 1, flip: false, props: { ...it.props, dx, dy } } as Partial<Item<LineProps>>;
    }
    const b = byId.get(it.props.b);
    if (!b) return null;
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
    { kind: 'select', label: 'Линия', key: 'dash', options: DASH_OPTIONS },
    { kind: 'select', label: 'Равные', key: 'ticks', options: MARK_OPTIONS },
    ...MARK_COLORS,
  ],
});

interface CircleProps {
  c: string;
  p: string;
  r: number;
  color: string;
  width: number;
  showR: boolean;
  dash?: Dash;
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
        <circle r={p.r} fill="none" stroke={p.color} strokeWidth={p.width * Math.min(1.5, k)} strokeDasharray={dashArray(p.dash, p.width * Math.min(1.5, k))} />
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
  contextActions: () => [
    { kind: 'toggle', label: 'Радиус', key: 'showR' },
    { kind: 'slider', label: 'Толщина', key: 'width', min: 1, max: 8, step: 0.5 },
    { kind: 'select', label: 'Линия', key: 'dash', options: DASH_OPTIONS },
  ],
});

/* ── Угол по трём точкам: дуги равенства, заливка, величина; 90° — квадратик ── */
interface AngleProps {
  a: string;
  o: string;
  b: string;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  arcs: number;
  color: string;
  markColor?: string | null;
  showValue: boolean;
  reflex: boolean;
}

const angleOf = (p: AngleProps) => {
  let d = Math.atan2(p.by, p.bx) - Math.atan2(p.ay, p.ax);
  while (d < 0) d += 2 * Math.PI;
  return d;
};

registerTool<AngleProps>({
  type: 'gangle',
  category: 'draw',
  title: 'Угол',
  icon: <path d="M20 19H4l12-12" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ a: '', o: '', b: '', ax: 50, ay: 0, bx: 0, by: -50, arcs: 1, color: LC.navy, markColor: LC.amber, showValue: false, reflex: false }),
  bounds: () => ({ x: -40, y: -40, w: 80, h: 80 }),
  render: ({ props: p, zoom, item }) => {
    const k = 1 / (zoom * item.scale);
    let a0 = Math.atan2(p.ay, p.ax);
    let d = angleOf(p);
    // Меньший из двух углов, если не просят «больший»
    if (d > Math.PI !== p.reflex) {
      a0 = Math.atan2(p.by, p.bx);
      d = 2 * Math.PI - d;
    }
    const deg = (d * 180) / Math.PI;
    const r0 = Math.min(26 * k, Math.hypot(p.ax, p.ay) * 0.45, Math.hypot(p.bx, p.by) * 0.45);
    const mc = p.markColor ?? p.color;
    const mid = a0 + d / 2;
    if (Math.abs(deg - 90) < 0.6) {
      const s = r0 * 0.6;
      const u = { x: Math.cos(a0) * s, y: Math.sin(a0) * s };
      const v = { x: Math.cos(a0 + d) * s, y: Math.sin(a0 + d) * s };
      return (
        <>
          <path d={`M0 0L${u.x} ${u.y}L${u.x + v.x} ${u.y + v.y}L${v.x} ${v.y}Z`} fill={mc} fillOpacity={p.markColor ? 0.22 : 0} stroke={mc} strokeWidth={1.8 * k} />
          {p.showValue && (
            <Label x={Math.cos(mid) * r0 * 1.9} y={Math.sin(mid) * r0 * 1.9} size={13 * k} className="lab-value">
              90°
            </Label>
          )}
        </>
      );
    }
    const sector = `M0 0L${Math.cos(a0) * r0} ${Math.sin(a0) * r0}${arcPath({ x: 0, y: 0 }, r0, a0, a0 + d).replace(/^M[^A]+/, '')}Z`;
    return (
      <>
        <path d={sector} fill={mc} fillOpacity={p.markColor ? 0.22 : 0} stroke="none" />
        {Array.from({ length: Math.max(1, p.arcs) }, (_, i) => (
          <path key={i} d={arcPath({ x: 0, y: 0 }, r0 + i * 4 * k, a0, a0 + d)} fill="none" stroke={mc} strokeWidth={1.8 * k} />
        ))}
        {p.showValue && (
          <Label x={Math.cos(mid) * (r0 + 18 * k)} y={Math.sin(mid) * (r0 + 18 * k)} size={13 * k} className="lab-value">
            {fmt(deg, 1)}°
          </Label>
        )}
      </>
    );
  },
  derive: (it, byId) => {
    const A = byId.get(it.props.a);
    const O = byId.get(it.props.o);
    const B = byId.get(it.props.b);
    if (!A || !O || !B) return null;
    return { x: O.x, y: O.y, rotation: 0, scale: 1, props: { ...it.props, ax: A.x - O.x, ay: A.y - O.y, bx: B.x - O.x, by: B.y - O.y } } as Partial<Item<AngleProps>>;
  },
  contextActions: () => [
    { kind: 'select', label: 'Дуг', key: 'arcs', options: MARK_OPTIONS.slice(1) },
    ...MARK_COLORS,
    { kind: 'toggle', label: 'Величина', key: 'showValue' },
    { kind: 'toggle', label: 'Больший угол', key: 'reflex' },
  ],
});
