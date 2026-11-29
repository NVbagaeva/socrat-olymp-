import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { primeFactors } from '../../math/probability';
import type { P2 } from '../../math/vec';

/**
 * Круги простых множителей: n точек, сгруппированных по разложению.
 * 12 = 2·2·3 — три группы по 2·2; цвет кольца — простой множитель.
 */
interface Props {
  n: number;
}

const PRIME_COLORS: Record<number, string> = { 2: LC.blue, 3: LC.green, 5: LC.amber, 7: LC.red, 11: LC.violet, 13: LC.pink };
const colorOf = (p: number) => PRIME_COLORS[p] ?? LC.grey;

interface Dot {
  c: P2;
  color: string;
}

/** Раскладка: самый большой множитель — внешний круг из групп. */
function layout(factors: number[], c: P2, r: number, out: Dot[]) {
  if (!factors.length) {
    out.push({ c, color: '' });
    return;
  }
  const [p, ...rest] = factors as [number, ...number[]];
  const sub = p === 2 ? r * 0.48 : r * Math.min(0.48, Math.sin(Math.PI / p) * 0.95);
  for (let i = 0; i < p; i++) {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / p + (p === 2 ? Math.PI / 2 : 0);
    const before = out.length;
    layout(rest, { x: c.x + (r - sub) * Math.cos(a), y: c.y + (r - sub) * Math.sin(a) }, sub, out);
    for (let k = before; k < out.length; k++) if (!out[k]!.color) out[k]!.color = colorOf(p);
  }
}

export default registerTool<Props>({
  type: 'primeCircles',
  category: 'numbers',
  title: 'Круги простых множителей',
  hint: 'Число как группы точек по разложению на простые множители.',
  keywords: ['простые', 'разложение', 'делители', 'множители'],
  icon: <path d="M7 7a2 2 0 1 0 0 .1M17 7a2 2 0 1 0 0 .1M7 17a2 2 0 1 0 0 .1M17 17a2 2 0 1 0 0 .1" />,
  version: 1,
  defaultProps: () => ({ n: 12 }),
  bounds: () => ({ x: -100, y: -100, w: 200, h: 230 }),
  render: ({ props: p }) => {
    const n = Math.max(1, Math.min(400, Math.round(p.n)));
    const f = primeFactors(n).sort((a, b) => b - a);
    const dots: Dot[] = [];
    layout(f, { x: 0, y: 0 }, 96, dots);
    const rr = Math.max(1.5, Math.min(10, 96 / Math.sqrt(n) / 1.6));
    return (
      <>
        {dots.map((d, i) => (
          <circle key={i} cx={d.c.x} cy={d.c.y} r={rr} fill={d.color || colorOf(f[f.length - 1] ?? 1)} />
        ))}
        <text y={122} textAnchor="middle" fontSize={16} className="lab-label">
          {n === 1 ? '1' : `${n} = `}
          {n > 1 &&
            f
              .slice()
              .reverse()
              .map((q, i) => (
                <tspan key={i} fill={colorOf(q)} fontWeight={700}>
                  {i ? ' · ' : ''}
                  {q}
                </tspan>
              ))}
        </text>
      </>
    );
  },
  contextActions: () => [{ kind: 'number', label: 'Число', key: 'n', min: 1, max: 400, step: 1 }],
});
