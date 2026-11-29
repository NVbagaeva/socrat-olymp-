import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { perimeter, polygonArea } from '../../math/geometry2d';
import { fmt, type P2 } from '../../math/vec';
import { DASH_OPTIONS, Handle, Label, dashArray, pts, type Dash } from '../kit';

/**
 * Базовые фигуры: ширина w и высота h задают рамку, вершины — по виду.
 * Ручка в правом нижнем углу меняет размер, «перекос» — у параллелограмма,
 * трапеции и дельтоида.
 */
export type ShapeKind =
  | 'rect'
  | 'square'
  | 'triangle'
  | 'rightTriangle'
  | 'rhombus'
  | 'parallelogram'
  | 'trapezoid'
  | 'rightTrapezoid'
  | 'kite'
  | 'ellipse'
  | 'star'
  | 'arrowShape';

interface Props {
  kind: ShapeKind;
  w: number;
  h: number;
  /** Доля: сдвиг верхней стороны, верхнее основание трапеции, «плечи» дельтоида. */
  k: number;
  color: string;
  fill?: string | null;
  info: boolean;
  width?: number;
  dash?: Dash;
}

export const SHAPE_TITLES: Record<ShapeKind, string> = {
  rect: 'Прямоугольник',
  square: 'Квадрат',
  triangle: 'Равнобедренный треугольник',
  rightTriangle: 'Прямоугольный треугольник',
  rhombus: 'Ромб',
  parallelogram: 'Параллелограмм',
  trapezoid: 'Равнобедренная трапеция',
  rightTrapezoid: 'Прямоугольная трапеция',
  kite: 'Дельтоид',
  ellipse: 'Эллипс',
  star: 'Звезда',
  arrowShape: 'Стрелка-фигура',
};

export function shapeVertices(p: Pick<Props, 'kind' | 'w' | 'h' | 'k'>): P2[] {
  const W = p.w / 2;
  const H = p.h / 2;
  const k = p.k;
  switch (p.kind) {
    case 'rect':
    case 'square':
      return [{ x: -W, y: -H }, { x: W, y: -H }, { x: W, y: H }, { x: -W, y: H }];
    case 'triangle':
      return [{ x: 0, y: -H }, { x: W, y: H }, { x: -W, y: H }];
    case 'rightTriangle':
      return [{ x: -W, y: -H }, { x: W, y: H }, { x: -W, y: H }];
    case 'rhombus':
      return [{ x: 0, y: -H }, { x: W, y: 0 }, { x: 0, y: H }, { x: -W, y: 0 }];
    case 'parallelogram': {
      const s = p.w * k * 0.5;
      return [{ x: -W + s, y: -H }, { x: W, y: -H }, { x: W - s, y: H }, { x: -W, y: H }];
    }
    case 'trapezoid': {
      const t = W * k;
      return [{ x: -t, y: -H }, { x: t, y: -H }, { x: W, y: H }, { x: -W, y: H }];
    }
    case 'rightTrapezoid':
      return [{ x: -W, y: -H }, { x: -W + p.w * k, y: -H }, { x: W, y: H }, { x: -W, y: H }];
    case 'kite': {
      // Дельтоид: ось симметрии вертикальна, «плечи» на высоте k от верха
      const y = -H + p.h * k;
      return [{ x: 0, y: -H }, { x: W, y }, { x: 0, y: H }, { x: -W, y }];
    }
    case 'star':
      return Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 0.42 : 1;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        return { x: W * r * Math.cos(a), y: H * r * Math.sin(a) };
      });
    case 'arrowShape':
      return [
        { x: -W, y: -H * 0.4 },
        { x: W * 0.2, y: -H * 0.4 },
        { x: W * 0.2, y: -H },
        { x: W, y: 0 },
        { x: W * 0.2, y: H },
        { x: W * 0.2, y: H * 0.4 },
        { x: -W, y: H * 0.4 },
      ];
    case 'ellipse':
      return Array.from({ length: 64 }, (_, i) => ({ x: W * Math.cos((i / 64) * 2 * Math.PI), y: H * Math.sin((i / 64) * 2 * Math.PI) }));
  }
}

const SKEW = new Set<ShapeKind>(['parallelogram', 'trapezoid', 'rightTrapezoid', 'kite']);

registerTool<Props>({
  type: 'shape',
  category: 'shapes',
  title: 'Фигура',
  icon: <path d="M4 4h16v16H4z" />,
  hidden: true,
  version: 1,
  defaultProps: () => ({ kind: 'rect', w: 4 * CM, h: 2.5 * CM, k: 0.4, color: LC.blue, fill: null, info: false, width: 2.2, dash: 'solid' }),
  bounds: (p) => ({ x: -p.w / 2, y: -p.h / 2, w: p.w, h: p.h }),
  anchors: (p) => (p.kind === 'ellipse' ? [{ x: 0, y: 0 }] : shapeVertices(p)),
  render: ({ props: p, selected, zoom, item }) => {
    const v = shapeVertices(p);
    const fillC = p.fill ?? p.color;
    return (
      <>
        {p.kind === 'ellipse' ? (
          <ellipse rx={p.w / 2} ry={p.h / 2} fill={fillC} fillOpacity={p.fill ? 0.6 : 0.12} stroke={p.color} strokeWidth={p.width ?? 2.2} strokeDasharray={dashArray(p.dash, p.width ?? 2.2)} strokeLinecap="round" />
        ) : (
          <polygon points={pts(v)} fill={fillC} fillOpacity={p.fill ? 0.6 : 0.12} stroke={p.color} strokeWidth={p.width ?? 2.2} strokeDasharray={dashArray(p.dash, p.width ?? 2.2)} strokeLinejoin="round" strokeLinecap="round" />
        )}
        {p.kind === 'kite' && <line x1={0} y1={-p.h / 2} x2={0} y2={p.h / 2} stroke={p.color} strokeDasharray="5 5" strokeWidth={1.2} />}
        {p.info && (
          <Label x={0} y={p.h / 2 + 16} size={12.5} className="lab-value">
            {p.kind === 'ellipse'
              ? `S = ${fmt((Math.PI * p.w * p.h) / 4 / CM / CM)} см²`
              : `S = ${fmt(polygonArea(v) / CM / CM)} см², P = ${fmt(perimeter(v) / CM)} см`}
          </Label>
        )}
        {selected && !item.locked && (
          <>
            <Handle id="size" x={p.w / 2} y={p.h / 2} zoom={zoom} scale={item.scale} title="Размер" />
            {p.kind !== 'square' && (
              <>
                <Handle id="w" x={p.w / 2} y={0} zoom={zoom} scale={item.scale} r={6} kind="hollow" title="Растянуть по ширине" />
                <Handle id="h" x={0} y={p.h / 2} zoom={zoom} scale={item.scale} r={6} kind="hollow" title="Растянуть по высоте" />
              </>
            )}
            {SKEW.has(p.kind) && (
              <Handle
                id="k"
                x={p.kind === 'kite' ? p.w / 2 : p.kind === 'trapezoid' ? (p.w / 2) * p.k : p.kind === 'rightTrapezoid' ? -p.w / 2 + p.w * p.k : -p.w / 2 + p.w * p.k * 0.5}
                y={p.kind === 'kite' ? -p.h / 2 + p.h * p.k : -p.h / 2}
                zoom={zoom}
                scale={item.scale}
                kind="ring"
                title="Форма"
              />
            )}
          </>
        )}
      </>
    );
  },
  onHandle: ({ handle, local, item, api }) => {
    const p = item.props;
    const g = api.settings();
    const sn = (v: number) => (g.snap ? Math.max(g.grid, Math.round(v / g.grid) * g.grid) : Math.max(10, v));
    if (handle === 'w') return { w: sn(Math.abs(local.x) * 2) };
    if (handle === 'h') return { h: sn(Math.abs(local.y) * 2) };
    if (handle === 'size') {
      const w = sn(Math.abs(local.x) * 2);
      return p.kind === 'square' ? { w, h: w } : { w, h: sn(Math.abs(local.y) * 2) };
    }
    const c = (v: number) => Math.max(0.05, Math.min(0.95, v));
    if (p.kind === 'kite') return { k: c((local.y + p.h / 2) / p.h) };
    if (p.kind === 'trapezoid') return { k: c(local.x / (p.w / 2)) };
    if (p.kind === 'rightTrapezoid') return { k: c((local.x + p.w / 2) / p.w) };
    return { k: c(((local.x + p.w / 2) / p.w) * 2) };
  },
  contextActions: (item) => [
    {
      kind: 'select',
      label: 'Вид',
      key: 'kind',
      options: (Object.keys(SHAPE_TITLES) as ShapeKind[]).map((k) => ({ value: k, label: SHAPE_TITLES[k] })),
    },
    { kind: 'toggle', label: 'Площадь', key: 'info' },
    { kind: 'slider', label: 'Толщина', key: 'width', min: 1, max: 10, step: 0.5 },
    { kind: 'select', label: 'Линия', key: 'dash', options: DASH_OPTIONS },
    ...(item.props.fill ? [{ kind: 'button' as const, label: 'Без заливки', run: () => ({ fill: null }) }] : []),
  ],
});

const ICONS: Record<ShapeKind, React.ReactNode> = {
  rect: <path d="M3 7h18v10H3z" />,
  square: <path d="M5 5h14v14H5z" />,
  triangle: <path d="M12 4l9 16H3z" />,
  rightTriangle: <path d="M4 4v16h16zM4 16h4v4" />,
  rhombus: <path d="M12 3l8 9-8 9-8-9z" />,
  parallelogram: <path d="M8 6h13l-5 12H3z" />,
  trapezoid: <path d="M8 6h8l5 12H3z" />,
  rightTrapezoid: <path d="M4 6h10l6 12H4z" />,
  kite: <path d="M12 3l7 7-7 11-7-11z" />,
  ellipse: <ellipse cx="12" cy="12" rx="9" ry="6" />,
  star: <path d="M12 3l2.6 6 6.4.5-4.9 4.2 1.5 6.3L12 16.6 6.4 20l1.5-6.3L3 9.5 9.4 9z" />,
  arrowShape: <path d="M3 9h10V5l8 7-8 7v-4H3z" />,
};

for (const kind of Object.keys(SHAPE_TITLES) as ShapeKind[]) {
  registerTool({
    type: `shape:${kind}`,
    category: 'shapes',
    title: SHAPE_TITLES[kind],
    hint: 'Тяните угловую ручку — размер; кольцо — форма. Заливка — инструмент внизу.',
    keywords: kind === 'kite' ? ['дельтоид', 'четырёхугольник'] : ['фигура', 'четырёхугольник'],
    icon: ICONS[kind],
    version: 1,
    defaultProps: () => ({}),
    bounds: () => ({ x: -80, y: -50, w: 160, h: 100 }),
    render: () => null,
    create: (at, api) => {
      const sq = kind === 'square' || kind === 'rhombus' || kind === 'star';
      api.addItem({
        type: 'shape',
        x: at.x,
        y: at.y,
        props: { kind, w: (sq ? 3.5 : 4.5) * CM, h: (kind === 'kite' ? 4.5 : sq ? 3.5 : 2.8) * CM, k: kind === 'kite' ? 0.3 : kind === 'trapezoid' ? 0.45 : 0.4, color: api.color() },
      });
    },
  });
}
