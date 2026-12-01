import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { Label } from '../kit';

/**
 * Тригонометрическая окружность — три вида:
 *   sincos — подписанные оси косинусов (горизонтальная) и синусов
 *            (вертикальная) со значениями ±½, ±√2/2, ±√3/2, ±1;
 *   tan    — то же и ось тангенсов: касательная x = 1 со значениями
 *            0, ±√3/3, ±1, ±√3;
 *   cot    — то же и ось котангенсов: касательная y = 1.
 * Точки стандартных углов (кратные π/6 и π/4) с подписями в радианах или
 * градусах. Ось y на экране смотрит вниз: точка угла a — (R·cos a, −R·sin a).
 */
type Variant = 'sincos' | 'tan' | 'cot';
interface Props {
  variant: Variant;
  /** Радиус, px холста (единица окружности). */
  r: number;
  /** Подписи углов. */
  labels: 'rad' | 'deg' | 'none';
  /** Точки стандартных углов. */
  dots: boolean;
  /** Значения на осях синусов и косинусов. */
  values: boolean;
}

/** Углы окружности: шестые и четверти π. Подпись в радианах — как пишут в школе. */
const ANGLES: { a: number; rad: string; deg: number }[] = [
  [0, '0'],
  [1 / 6, 'π/6'],
  [1 / 4, 'π/4'],
  [1 / 3, 'π/3'],
  [1 / 2, 'π/2'],
  [2 / 3, '2π/3'],
  [3 / 4, '3π/4'],
  [5 / 6, '5π/6'],
  [1, 'π'],
  [7 / 6, '7π/6'],
  [5 / 4, '5π/4'],
  [4 / 3, '4π/3'],
  [3 / 2, '3π/2'],
  [5 / 3, '5π/3'],
  [7 / 4, '7π/4'],
  [11 / 6, '11π/6'],
].map(([k, rad]) => ({ a: (k as number) * Math.PI, rad: rad as string, deg: Math.round((k as number) * 180) }));

/** Значения на осях синусов и косинусов. */
const AXIS_VALUES: [number, string, number][] = [
  // [значение, подпись, ряд подписи под осью cos: соседние значения близко — через ряд]
  [0.5, '½', 0],
  [Math.SQRT2 / 2, '√2/2', 1],
  [Math.sqrt(3) / 2, '√3/2', 0],
  [1, '1', 1],
];
/** Значения на осях тангенсов и котангенсов. */
const TAN_VALUES: [number, string][] = [
  [0, '0'],
  [Math.sqrt(3) / 3, '√3/3'],
  [1, '1'],
  [Math.sqrt(3), '√3'],
];

const MARGIN = 1.6 * CM;

function half(p: Props) {
  const R = p.r;
  if (p.variant === 'tan') return { x: R + 1.9 * CM, y: Math.sqrt(3) * R + 0.9 * CM };
  if (p.variant === 'cot') return { x: Math.sqrt(3) * R + 1.6 * CM, y: R + MARGIN };
  return { x: R + MARGIN, y: R + MARGIN };
}

/** Ось со стрелкой и подписью на конце. */
function Axis({ x1, y1, x2, y2, label, lx, ly, cls }: { x1: number; y1: number; x2: number; y2: number; label: string; lx: number; ly: number; cls: string }) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const s = 9;
  const head = `M${x2} ${y2}L${x2 - s * Math.cos(a - 0.4)} ${y2 - s * Math.sin(a - 0.4)}M${x2} ${y2}L${x2 - s * Math.cos(a + 0.4)} ${y2 - s * Math.sin(a + 0.4)}`;
  return (
    <g className={cls}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <path d={head} fill="none" />
      <Label x={lx} y={ly} size={15} className="lab-trig__axis-name">
        {label}
      </Label>
    </g>
  );
}

// Углы по умолчанию скрыты: окружность — чистая основа; «Показать углы» в панели объекта
const create = (variant: Variant) => ({ variant, r: 4 * CM, labels: 'rad' as const, dots: false, values: variant === 'sincos' });

export default registerTool<Props>({
  type: 'trigCircle',
  category: 'functions',
  title: 'Тригонометрическая окружность',
  hint: 'Оси синусов и косинусов подписаны; точки π/6, π/4, π/3… В панели объекта — вид с осью тангенсов или котангенсов, подписи в радианах или градусах.',
  keywords: ['синус', 'косинус', 'единичная окружность', 'тригонометрия', 'sin', 'cos', 'радианы'],
  icon: (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M2 12h20M12 2v20M12 12l5-5" />
    </>
  ),
  version: 1,
  defaultProps: () => create('sincos'),
  bounds: (p) => {
    const h = half(p);
    return { x: -h.x, y: -h.y, w: 2 * h.x, h: 2 * h.y };
  },
  anchors: (p) => [{ x: 0, y: 0 }, ...ANGLES.map(({ a }) => ({ x: p.r * Math.cos(a), y: -p.r * Math.sin(a) }))],
  render: ({ props: p }) => {
    const R = p.r;
    const ext = R + 1.15 * CM;
    const tick = 5;
    return (
      <g className="lab-trig">
        <rect x={-half(p).x} y={-half(p).y} width={2 * half(p).x} height={2 * half(p).y} fill="transparent" />
        {/* Оси косинусов и синусов */}
        <Axis x1={-ext} y1={0} x2={ext} y2={0} label="cos" lx={ext + 4} ly={-14} cls="lab-trig__axis" />
        <Axis x1={0} y1={ext} x2={0} y2={-ext} label="sin" lx={22} ly={-ext + 4} cls="lab-trig__axis" />
        <circle r={R} className="lab-trig__circle" fill="none" />
        {/* Значения на осях синусов и косинусов */}
        {p.values &&
          AXIS_VALUES.flatMap(([v, t, row]) =>
            [1, -1].flatMap((sg) => {
              const lab = sg < 0 ? `−${t}` : t;
              return [
                <line key={`cx${v}${sg}`} x1={sg * v * R} y1={-tick} x2={sg * v * R} y2={tick} className="lab-trig__tick" />,
                <Label key={`cl${v}${sg}`} x={sg * v * R} y={16 + row * 13} size={11} className="lab-trig__value">
                  {lab}
                </Label>,
                <line key={`sy${v}${sg}`} x1={-tick} y1={-sg * v * R} x2={tick} y2={-sg * v * R} className="lab-trig__tick" />,
                <Label key={`sl${v}${sg}`} x={-8} y={-sg * v * R} size={11} anchor="end" className="lab-trig__value">
                  {lab}
                </Label>,
              ];
            }),
          )}
        {/* Ось тангенсов: касательная x = 1 */}
        {p.variant === 'tan' && (
          <>
            <Axis x1={R} y1={Math.sqrt(3) * R + 0.5 * CM} x2={R} y2={-Math.sqrt(3) * R - 0.6 * CM} label="tg" lx={R + 20} ly={-Math.sqrt(3) * R - 0.5 * CM} cls="lab-trig__axis lab-trig__axis--extra" />
            {TAN_VALUES.flatMap(([v, t]) =>
              (v === 0 ? [1] : [1, -1]).flatMap((sg) => [
                <line key={`tx${v}${sg}`} x1={R - tick} y1={-sg * v * R} x2={R + tick} y2={-sg * v * R} className="lab-trig__tick lab-trig__tick--extra" />,
                <Label key={`tl${v}${sg}`} x={R + 9} y={-sg * v * R} size={11} anchor="start" className="lab-trig__value lab-trig__value--extra">
                  {sg < 0 ? `−${t}` : t}
                </Label>,
              ]),
            )}
          </>
        )}
        {/* Ось котангенсов: касательная y = 1 */}
        {p.variant === 'cot' && (
          <>
            <Axis x1={-Math.sqrt(3) * R - 0.5 * CM} y1={-R} x2={Math.sqrt(3) * R + 0.6 * CM} y2={-R} label="ctg" lx={Math.sqrt(3) * R + 0.6 * CM + 20} ly={-R} cls="lab-trig__axis lab-trig__axis--extra" />
            {TAN_VALUES.flatMap(([v, t]) =>
              (v === 0 ? [1] : [1, -1]).flatMap((sg) => [
                <line key={`kx${v}${sg}`} x1={sg * v * R} y1={-R - tick} x2={sg * v * R} y2={-R + tick} className="lab-trig__tick lab-trig__tick--extra" />,
                <Label key={`kl${v}${sg}`} x={sg * v * R} y={-R - 15} size={11} className="lab-trig__value lab-trig__value--extra">
                  {sg < 0 ? `−${t}` : t}
                </Label>,
              ]),
            )}
          </>
        )}
        {/* Точки стандартных углов */}
        {p.dots &&
          ANGLES.map(({ a, rad, deg }) => {
            const x = R * Math.cos(a);
            const y = -R * Math.sin(a);
            // У добавочной оси (тангенсов справа, котангенсов сверху) подписи ближних углов — внутрь круга, чтобы не наехать на её значения
            const nearExtra = (p.variant === 'tan' && Math.cos(a) > 0.8) || (p.variant === 'cot' && Math.sin(a) > 0.8);
            const lr = nearExtra ? R - 24 : R + (p.labels === 'rad' && rad.length > 3 ? 26 : 20);
            // Углы на осях (0, π/2, π, 3π/2): подпись — в сторону от оси, чтобы не лечь на линию
            const onX = Math.abs(Math.sin(a)) < 1e-9;
            const onY = Math.abs(Math.cos(a)) < 1e-9;
            const lx = onY ? 16 : lr * Math.cos(a);
            const ly = onX ? -13 : -lr * Math.sin(a);
            return (
              <g key={rad}>
                <circle cx={x} cy={y} r={3.5} className="lab-trig__dot" />
                {p.labels !== 'none' && (
                  <Label x={onX ? (R + 14) * Math.sign(Math.cos(a)) : lx} y={onY ? (R + 14) * -Math.sign(Math.sin(a)) : ly} size={12} anchor={onY ? 'start' : 'middle'} className="lab-trig__angle">
                    {p.labels === 'rad' ? rad : `${deg}°`}
                  </Label>
                )}
              </g>
            );
          })}
        <circle r={2.5} className="lab-trig__origin" />
      </g>
    );
  },
  contextActions: (item) => [
    { kind: 'button', label: item.props.dots ? 'Скрыть углы' : 'Показать углы', run: (it) => ({ dots: !it.props.dots }) },
    {
      kind: 'select',
      label: 'Вид',
      key: 'variant',
      options: [
        { value: 'sincos', label: 'оси sin и cos' },
        { value: 'tan', label: 'с осью тангенсов' },
        { value: 'cot', label: 'с осью котангенсов' },
      ],
    },
    {
      kind: 'select',
      label: 'Подписи углов',
      key: 'labels',
      options: [
        { value: 'rad', label: 'радианы' },
        { value: 'deg', label: 'градусы' },
        { value: 'none', label: 'без подписей' },
      ],
    },
    { kind: 'toggle', label: 'Значения sin и cos', key: 'values' },
    { kind: 'slider', label: 'Радиус', key: 'r', min: 2 * CM, max: 8 * CM, step: CM / 2, format: (v) => `${v / CM} см` },
  ],
});

/* Отдельные плитки в панели инструментов: сразу нужный вид. */
for (const [variant, title, keywords] of [
  ['tan', 'Окружность с осью тангенсов', ['тангенс', 'tg', 'ось тангенсов', 'тригонометрия']],
  ['cot', 'Окружность с осью котангенсов', ['котангенс', 'ctg', 'ось котангенсов', 'тригонометрия']],
] as const) {
  registerTool({
    type: `trigCircle:${variant}`,
    category: 'functions',
    title,
    hint: variant === 'tan' ? 'Ось тангенсов — касательная x = 1 со значениями 0, ±√3/3, ±1, ±√3.' : 'Ось котангенсов — касательная y = 1 со значениями 0, ±√3/3, ±1, ±√3.',
    keywords: [...keywords],
    icon:
      variant === 'tan' ? (
        <>
          <circle cx="11" cy="12" r="6.5" />
          <path d="M2 12h17M11 3v18M17.5 2v20" />
        </>
      ) : (
        <>
          <circle cx="12" cy="13" r="6.5" />
          <path d="M3 13h18M12 4v18M2 6.5h20" />
        </>
      ),
    version: 1,
    defaultProps: () => ({}),
    bounds: () => ({ x: -100, y: -100, w: 200, h: 200 }),
    render: () => null,
    create: (at, api) => {
      api.addItem({ type: 'trigCircle', x: at.x, y: at.y, props: create(variant) });
    },
  });
}
