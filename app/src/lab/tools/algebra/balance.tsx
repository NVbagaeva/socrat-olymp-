import { registerTool } from '../../core/registry';

/**
 * Весы-уравнение ax + b = cx + d. Неизвестный x — «гиря» с заданной
 * массой xVal; если с чашами поступают неравно, весы наклоняются.
 * Тап по блоку снимает его с чаши, кнопки «+x», «+1» кладут.
 */
export interface BalanceProps {
  lx: number;
  l1: number;
  rx: number;
  r1: number;
  xVal: number;
  steps: string[];
}

const C = 26;

export function weights(p: BalanceProps) {
  return { L: p.lx * p.xVal + p.l1, R: p.rx * p.xVal + p.r1 };
}

/** Решено: на одной чаше один x, на другой только единицы, весы в равновесии. */
export function solvedValue(p: BalanceProps): number | null {
  const { L, R } = weights(p);
  if (Math.abs(L - R) > 1e-9) return null;
  if (p.lx === 1 && p.l1 === 0 && p.rx === 0) return p.r1;
  if (p.rx === 1 && p.r1 === 0 && p.lx === 0) return p.l1;
  return null;
}

const eq = (p: BalanceProps) => {
  const side = (x: number, one: number) => [x ? `${x === 1 ? '' : x}x` : '', one ? String(one) : ''].filter(Boolean).join(' + ') || '0';
  return `${side(p.lx, p.l1)} = ${side(p.rx, p.r1)}`;
};

function Pan({ cx, cy, nx, n1, side }: { cx: number; cy: number; nx: number; n1: number; side: 'l' | 'r' }) {
  const blocks: React.ReactNode[] = [];
  const per = 4;
  const items = [...Array.from({ length: nx }, () => 'x' as const), ...Array.from({ length: n1 }, () => '1' as const)];
  items.forEach((k, i) => {
    const row = Math.floor(i / per);
    const col = i % per;
    const x = cx - (per * (C + 4)) / 2 + col * (C + 4) + 2;
    const y = cy - (row + 1) * (C + 4);
    blocks.push(
      <g key={i} data-handle={`${side}${k}`} className="lab-bal-block">
        {k === 'x' ? (
          <>
            <rect x={x} y={y} width={C} height={C} rx={5} className="lab-bal-x" />
            <text x={x + C / 2} y={y + C / 2 + 5} textAnchor="middle" fontSize={15} fontStyle="italic" className="lab-bal-t">
              x
            </text>
          </>
        ) : (
          <>
            <rect x={x + 3} y={y + 3} width={C - 6} height={C - 6} rx={3} className="lab-bal-1" />
            <text x={x + C / 2} y={y + C / 2 + 4} textAnchor="middle" fontSize={12} className="lab-bal-t">
              1
            </text>
          </>
        )}
      </g>,
    );
  });
  return (
    <g>
      <line x1={cx} y1={cy - 120} x2={cx} y2={cy} className="lab-bal-string" />
      <path d={`M${cx - 80} ${cy}h160l-14 12h-132z`} className="lab-bal-pan" />
      {blocks}
    </g>
  );
}

export default registerTool<BalanceProps>({
  type: 'balance',
  category: 'algebra',
  title: 'Весы-уравнение',
  hint: 'Линейное уравнение на чашах весов. Убирайте одинаковое с обеих чаш и делите — весы должны остаться в равновесии.',
  keywords: ['уравнение', 'линейное', 'равновесие', 'решить уравнение'],
  icon: <path d="M12 4v16M5 20h14M4 8h16M4 8l-2 6h6zM20 8l-2 6h6z" />,
  version: 1,
  defaultProps: () => ({ lx: 3, l1: 2, rx: 1, r1: 8, xVal: 3, steps: [] }),
  bounds: () => ({ x: -230, y: -190, w: 460, h: 330 }),
  render: ({ props: p }) => {
    const { L, R } = weights(p);
    const tilt = Math.max(-12, Math.min(12, (R - L) * 2));
    const a = (tilt * Math.PI) / 180;
    const arm = 150;
    const lp = { x: -arm * Math.cos(a), y: -80 - arm * Math.sin(a) };
    const rp = { x: arm * Math.cos(a), y: -80 + arm * Math.sin(a) };
    const solved = solvedValue(p);
    return (
      <>
        <path d="M-40 110h80l-30-170h-20z" className="lab-bal-stand" />
        <line x1={lp.x} y1={lp.y} x2={rp.x} y2={rp.y} className="lab-bal-beam" />
        <circle cx={0} cy={-80} r={7} className="lab-bal-pivot" />
        <Pan cx={lp.x} cy={lp.y + 120} nx={p.lx} n1={p.l1} side="l" />
        <Pan cx={rp.x} cy={rp.y + 120} nx={p.rx} n1={p.r1} side="r" />
        <text y={-150} textAnchor="middle" fontSize={20} className="lab-label" fontStyle="italic">
          {eq(p)}
        </text>
        <text y={-128} textAnchor="middle" fontSize={13} className={Math.abs(L - R) < 1e-9 ? 'lab-ok' : 'lab-bad'}>
          {solved !== null ? `Решено: x = ${solved}` : Math.abs(L - R) < 1e-9 ? 'Равновесие' : 'Весы наклонились — с чашами поступили по-разному'}
        </text>
        <g data-handle="lx+">
          <rect x={-225} y={118} width={60} height={22} rx={11} className="lab-bal-btn" />
          <text x={-195} y={133} textAnchor="middle" fontSize={12}>
            + x
          </text>
        </g>
        <g data-handle="l1+">
          <rect x={-160} y={118} width={60} height={22} rx={11} className="lab-bal-btn" />
          <text x={-130} y={133} textAnchor="middle" fontSize={12}>
            + 1
          </text>
        </g>
        <g data-handle="rx+">
          <rect x={100} y={118} width={60} height={22} rx={11} className="lab-bal-btn" />
          <text x={130} y={133} textAnchor="middle" fontSize={12}>
            + x
          </text>
        </g>
        <g data-handle="r1+">
          <rect x={165} y={118} width={60} height={22} rx={11} className="lab-bal-btn" />
          <text x={195} y={133} textAnchor="middle" fontSize={12}>
            + 1
          </text>
        </g>
      </>
    );
  },
  onHandle: ({ handle, phase, item }) => {
    if (phase !== 'end') return;
    const p = item.props;
    const map: Record<string, Partial<BalanceProps>> = {
      lx: { lx: Math.max(0, p.lx - 1) },
      l1: { l1: Math.max(0, p.l1 - 1) },
      rx: { rx: Math.max(0, p.rx - 1) },
      r1: { r1: Math.max(0, p.r1 - 1) },
      'lx+': { lx: Math.min(12, p.lx + 1) },
      'l1+': { l1: Math.min(24, p.l1 + 1) },
      'rx+': { rx: Math.min(12, p.rx + 1) },
      'r1+': { r1: Math.min(24, p.r1 + 1) },
    };
    return map[handle];
  },
  contextActions: (item) => {
    const p = item.props;
    return [
      {
        kind: 'button',
        label: 'Убрать x с обеих',
        run: (it) => (it.props.lx > 0 && it.props.rx > 0 ? { lx: it.props.lx - 1, rx: it.props.rx - 1, steps: [...it.props.steps, eq(it.props)] } : undefined),
      },
      {
        kind: 'button',
        label: 'Убрать 1 с обеих',
        run: (it) => (it.props.l1 > 0 && it.props.r1 > 0 ? { l1: it.props.l1 - 1, r1: it.props.r1 - 1, steps: [...it.props.steps, eq(it.props)] } : undefined),
      },
      {
        kind: 'button',
        label: 'Разделить обе чаши',
        run: (it) => {
          const q = it.props;
          // Наибольший общий делитель всех четырёх чисел
          const g = [q.lx, q.l1, q.rx, q.r1].filter((v) => v > 0).reduce((acc, v) => gcd(acc, v), 0);
          if (g <= 1) return;
          return { lx: q.lx / g, l1: q.l1 / g, rx: q.rx / g, r1: q.r1 / g, steps: [...q.steps, eq(q)] };
        },
      },
      { kind: 'info', text: () => (p.steps.length ? `Шаги: ${[...p.steps, eq(p)].join(' → ')}` : 'Начните с одинаковых действий над обеими чашами') },
      { kind: 'number', label: 'x', key: 'xVal', min: 0, max: 12, step: 1 },
      { kind: 'number', label: 'слева x', key: 'lx', min: 0, max: 12 },
      { kind: 'number', label: '1', key: 'l1', min: 0, max: 24 },
      { kind: 'number', label: 'справа x', key: 'rx', min: 0, max: 12 },
      { kind: 'number', label: '1', key: 'r1', min: 0, max: 24 },
    ];
  },
});

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : Math.abs(a);
}
