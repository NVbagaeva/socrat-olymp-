import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { answerFromMarks, formatIntervals, type Interval } from '../../math/intervals';
import { fmt } from '../../math/vec';
import { Label } from '../kit';

/**
 * Числовая прямая. Тап по прямой — точка; тап по точке — закрашенная ↔
 * выколотая; тап по промежутку — выделить в ответ; в режиме «метод
 * интервалов» над промежутками — дуги со знаками, тап меняет знак.
 * Точку убирают, утащив её с прямой вверх или вниз.
 */
export interface NumberLineProps {
  min: number;
  max: number;
  step: number;
  points: { x: number; open: boolean }[];
  signs: ('+' | '-' | '')[];
  shaded: boolean[];
  intervals: boolean;
  showAnswer: boolean;
}

const L = 12 * CM;
const xs = (p: NumberLineProps, x: number) => ((x - p.min) / (p.max - p.min)) * L - L / 2;
const fromPx = (p: NumberLineProps, px: number) => p.min + ((px + L / 2) / L) * (p.max - p.min);
const sorted = (p: NumberLineProps) => [...p.points].sort((a, b) => a.x - b.x);

/** Ответ, отмеченный на прямой: выделенные промежутки и отдельные закрашенные точки. */
export function answerOf(p: Pick<NumberLineProps, 'points' | 'shaded'>): Interval[] {
  return answerFromMarks(p.points, p.shaded);
}

/** Пересобрать знаки и выделение после смены точек: промежуток наследует то, что было в его середине. */
function rezone(old: NumberLineProps, points: NumberLineProps['points']): Pick<NumberLineProps, 'points' | 'signs' | 'shaded'> {
  const os = sorted(old);
  const ns = [...points].sort((a, b) => a.x - b.x);
  const zoneOf = (pts: typeof os, x: number) => {
    let k = 0;
    while (k < pts.length && x > pts[k]!.x) k++;
    return k;
  };
  const mid = (i: number) => {
    const a = i === 0 ? ns[0]!.x - 1 : ns[i - 1]!.x;
    const b = i === ns.length ? ns[ns.length - 1]!.x + 1 : ns[i]!.x;
    return (a + b) / 2;
  };
  const n = ns.length + 1;
  const signs: NumberLineProps['signs'] = [];
  const shaded: boolean[] = [];
  for (let i = 0; i < n; i++) {
    if (!ns.length) {
      signs.push(old.signs[0] ?? '');
      shaded.push(old.shaded[0] ?? false);
      continue;
    }
    const k = zoneOf(os, mid(i));
    signs.push(old.signs[k] ?? '');
    shaded.push(old.shaded[k] ?? false);
  }
  return { points: ns, signs, shaded };
}

function snapX(p: NumberLineProps, x: number) {
  const s = p.step / 2;
  return Math.round(x / s) * s;
}

export default registerTool<NumberLineProps>({
  type: 'numberLine',
  category: 'numbers',
  title: 'Числовая прямая',
  hint: 'Точки закрашенные и выколотые, промежутки, режим «метод интервалов» со знаками.',
  keywords: ['метод интервалов', 'неравенство', 'промежуток', 'координатная прямая'],
  icon: <path d="M2 12h20M19 9l3 3-3 3M6 10v4M12 10v4M17 10v4" />,
  version: 1,
  defaultProps: () => ({ min: -5, max: 5, step: 1, points: [], signs: [''], shaded: [false], intervals: false, showAnswer: true }),
  bounds: () => ({ x: -L / 2 - 30, y: -70, w: L + 60, h: 130 }),
  render: ({ props: p, item }) => {
    const pts = sorted(p);
    const ticks = [];
    const n = Math.round((p.max - p.min) / p.step);
    const every = Math.max(1, Math.ceil(n / 20));
    for (let k = 0; k <= n; k++) {
      const v = p.min + k * p.step;
      const x = xs(p, v);
      ticks.push(<line key={`t${k}`} x1={x} y1={-6} x2={x} y2={6} className="lab-tick" />);
      if (k % every === 0)
        ticks.push(
          <text key={`l${k}`} x={x} y={24} textAnchor="middle" fontSize={13} className="lab-ruler-num">
            {fmt(v, 2)}
          </text>,
        );
    }
    const zones = [];
    for (let i = 0; i <= pts.length; i++) {
      const a = i === 0 ? -L / 2 - 20 : xs(p, pts[i - 1]!.x);
      const b = i === pts.length ? L / 2 + 20 : xs(p, pts[i]!.x);
      zones.push(
        <g key={`z${i}`} data-handle={`z${i}`}>
          <rect x={a} y={-16} width={Math.max(0, b - a)} height={32} fill="transparent" />
          {p.shaded[i] && <rect x={a} y={-9} width={Math.max(0, b - a)} height={18} className="lab-nl-shade" />}
        </g>,
      );
      if (p.intervals && pts.length) {
        const sg = p.signs[i] ?? '';
        const mx = (a + b) / 2;
        const hh = Math.min(34, Math.max(14, (b - a) / 3));
        zones.push(
          <g key={`s${i}`} data-handle={`sg${i}`} className="lab-nl-sign">
            <path d={`M${a + 4} -12Q${mx} ${-12 - hh * 1.6} ${b - 4} -12`} className="lab-nl-arc" />
            <circle cx={mx} cy={-18 - hh} r={14} fill="transparent" />
            <text x={mx} y={-14 - hh} textAnchor="middle" fontSize={20} className={sg === '-' ? 'lab-nl-minus' : 'lab-nl-plus'}>
              {sg === '' ? '?' : sg === '-' ? '−' : '+'}
            </text>
          </g>,
        );
      }
    }
    const ans = answerOf(p);
    return (
      <>
        <g data-handle="axis">
          <rect x={-L / 2 - 20} y={-22} width={L + 40} height={44} fill="transparent" />
        </g>
        {zones}
        <line x1={-L / 2 - 20} y1={0} x2={L / 2 + 22} y2={0} className="lab-nl-axis" />
        <path d={`M${L / 2 + 14} -6L${L / 2 + 24} 0L${L / 2 + 14} 6`} className="lab-nl-axis" fill="none" />
        <text x={L / 2 + 24} y={20} fontSize={14} className="lab-vertex">
          x
        </text>
        {ticks}
        {pts.map((q, i) => (
          <g key={`p${i}`} data-handle={`p${i}`} className="lab-nl-pt">
            <circle cx={xs(p, q.x)} cy={0} r={18} fill="transparent" />
            <circle cx={xs(p, q.x)} cy={0} r={6} className={q.open ? 'lab-nl-open' : 'lab-nl-closed'} />
            <Label x={xs(p, q.x)} y={-26 - (p.intervals ? 0 : 0)} size={12}>
              {p.intervals ? '' : fmt(q.x, 2)}
            </Label>
          </g>
        ))}
        {p.intervals &&
          pts.map((q, i) => (
            <Label key={`v${i}`} x={xs(p, q.x)} y={40} size={12} className="lab-value">
              {fmt(q.x, 2)}
            </Label>
          ))}
        {p.showAnswer && (
          <Label x={0} y={item.props.intervals ? 58 : 46} size={14} className="lab-value">
            {ans.length ? `x ∈ ${formatIntervals(ans)}` : pts.length ? 'Выделите промежутки ответа' : 'Тапните по прямой, чтобы поставить точку'}
          </Label>
        )}
      </>
    );
  },
  onHandle: ({ handle, phase, local, startLocal, item }) => {
    const p = item.props;
    if (phase === 'start') return;
    const moved = Math.hypot(local.x - startLocal.x, local.y - startLocal.y) > 6;
    const pts = sorted(p);
    if (handle.startsWith('p')) {
      const i = Number(handle.slice(1));
      if (phase === 'move' && moved) {
        if (Math.abs(local.y) > 50) return; // уводят с прямой — уберём в конце
        const x = Math.max(p.min, Math.min(p.max, snapX(p, fromPx(p, local.x))));
        const next = pts.map((q, k) => (k === i ? { ...q, x } : q));
        return { points: next };
      }
      if (phase === 'end') {
        if (Math.abs(local.y) > 50) return rezone(p, pts.filter((_, k) => k !== i));
        if (!moved) return { points: pts.map((q, k) => (k === i ? { ...q, open: !q.open } : q)) };
        return rezone(p, pts);
      }
      return;
    }
    if (phase !== 'end' || moved) return;
    if (handle === 'axis') {
      const x = snapX(p, fromPx(p, local.x));
      if (x < p.min || x > p.max || pts.some((q) => Math.abs(q.x - x) < 1e-9)) return;
      return rezone(p, [...pts, { x, open: p.intervals }]);
    }
    if (handle.startsWith('sg')) {
      const i = Number(handle.slice(2));
      const signs = [...p.signs];
      signs[i] = signs[i] === '' || signs[i] === undefined ? '+' : signs[i] === '+' ? '-' : '';
      return { signs };
    }
    if (handle.startsWith('z')) {
      const i = Number(handle.slice(1));
      const shaded = [...p.shaded];
      shaded[i] = !shaded[i];
      return { shaded };
    }
  },
  contextActions: () => [
    { kind: 'toggle', label: 'Метод интервалов', key: 'intervals' },
    { kind: 'number', label: 'от', key: 'min', step: 1 },
    { kind: 'number', label: 'до', key: 'max', step: 1 },
    { kind: 'number', label: 'шаг', key: 'step', min: 0.1, step: 0.5 },
    { kind: 'toggle', label: 'Ответ', key: 'showAnswer' },
    {
      kind: 'button',
      label: 'Знаки по правилу',
      run: (it) => {
        // Справа «+», через каждую точку знак меняется (кратность 1).
        const n = it.props.points.length;
        return { signs: Array.from({ length: n + 1 }, (_, i) => ((n - i) % 2 === 0 ? '+' : '-')) };
      },
    },
    { kind: 'button', label: 'Очистить', run: () => ({ points: [], signs: [''], shaded: [false] }) },
  ],
});
