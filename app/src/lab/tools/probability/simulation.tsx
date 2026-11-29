import { registerTool } from '../../core/registry';
import { diceSumDistribution, randInt, rng, simulate } from '../../math/probability';
import { fmt } from '../../math/vec';

/** Симуляция N испытаний: гистограмма частот рядом с теоретической вероятностью. */
export type Experiment = 'die' | 'sum2' | 'coin' | 'coins3';
interface Props {
  exp: Experiment;
  n: number;
  seed: number;
  freq: Record<string, number>;
  total: number;
  highlight: number | null;
}

export const EXPERIMENTS: Record<Experiment, { title: string; outcomes: number[]; label: (v: number) => string; theory: (v: number) => number; trial: (r: () => number) => number }> = {
  die: { title: 'Один кубик', outcomes: [1, 2, 3, 4, 5, 6], label: String, theory: () => 1 / 6, trial: (r) => randInt(r, 6) },
  sum2: {
    title: 'Сумма двух кубиков',
    outcomes: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    label: String,
    theory: (v) => diceSumDistribution(2, 6).get(v) ?? 0,
    trial: (r) => randInt(r, 6) + randInt(r, 6),
  },
  coin: { title: 'Монета', outcomes: [0, 1], label: (v) => (v ? 'орёл' : 'решка'), theory: () => 0.5, trial: (r) => (r() < 0.5 ? 1 : 0) },
  coins3: {
    title: 'Три монеты: число орлов',
    outcomes: [0, 1, 2, 3],
    label: String,
    theory: (v) => [1, 3, 3, 1][v]! / 8,
    trial: (r) => (r() < 0.5 ? 1 : 0) + (r() < 0.5 ? 1 : 0) + (r() < 0.5 ? 1 : 0),
  },
};

const W = 400;
const H = 180;

export default registerTool<Props>({
  type: 'simulation',
  category: 'probability',
  title: 'Симуляция N испытаний',
  hint: '10, 100, 1000, 10 000 бросков: частота приближается к вероятности — закон больших чисел.',
  keywords: ['частота', 'закон больших чисел', 'эксперимент', 'гистограмма', 'сумма 7'],
  icon: <path d="M4 20h16M6 20v-6M10 20V8M14 20v-9M18 20v-4" />,
  version: 1,
  defaultProps: () => ({ exp: 'sum2', n: 100, seed: 1, freq: {}, total: 0, highlight: 7 }),
  bounds: () => ({ x: -W / 2 - 10, y: -H / 2 - 40, w: W + 20, h: H + 110 }),
  render: ({ props: p }) => {
    const e = EXPERIMENTS[p.exp];
    const k = e.outcomes.length;
    const bw = W / k;
    const maxP = Math.max(...e.outcomes.map((v) => Math.max(e.theory(v), p.total ? (p.freq[v] ?? 0) / p.total : 0))) * 1.15 || 1;
    const Y = (q: number) => H / 2 - (q / maxP) * H;
    const hv = p.highlight;
    return (
      <>
        <rect x={-W / 2 - 10} y={-H / 2 - 40} width={W + 20} height={H + 110} rx={10} className="lab-window" />
        <text x={-W / 2} y={-H / 2 - 18} fontSize={14} fontWeight={600} className="lab-label">
          {e.title}: {p.total ? `${p.total.toLocaleString('ru-RU')} испытаний` : 'нажмите «Запустить»'}
        </text>
        <line x1={-W / 2} y1={H / 2} x2={W / 2} y2={H / 2} className="lab-g-axis" />
        {e.outcomes.map((v, i) => {
          const f = p.total ? (p.freq[v] ?? 0) / p.total : 0;
          const t = e.theory(v);
          const x = -W / 2 + i * bw;
          return (
            <g key={v} data-handle={`h${v}`}>
              <rect x={x + 4} y={Y(f)} width={bw - 8} height={H / 2 - Y(f)} className={hv === v ? 'lab-sim-bar lab-sim-bar--hi' : 'lab-sim-bar'} />
              <line x1={x + 2} y1={Y(t)} x2={x + bw - 2} y2={Y(t)} className="lab-sim-theory" />
              <text x={x + bw / 2} y={H / 2 + 15} textAnchor="middle" fontSize={11.5} className="lab-ruler-num">
                {e.label(v)}
              </text>
            </g>
          );
        })}
        {hv !== null && e.outcomes.includes(hv) && (
          <text x={-W / 2} y={H / 2 + 40} fontSize={13} className="lab-value">
            {`«${e.label(hv)}»: частота ${p.total ? fmt((p.freq[hv] ?? 0) / p.total, 4) : '—'} · вероятность ${fmt(e.theory(hv), 4)}`}
          </text>
        )}
        <text x={-W / 2} y={H / 2 + 58} fontSize={11.5} className="lab-ruler-num">
          Столбики — частоты, черта — теоретическая вероятность. Тап по столбику — выбрать исход.
        </text>
      </>
    );
  },
  onHandle: ({ handle, phase }) => (phase === 'end' ? { highlight: Number(handle.slice(1)) } : undefined),
  contextActions: () => [
    {
      kind: 'select',
      label: 'Опыт',
      key: 'exp',
      options: (Object.keys(EXPERIMENTS) as Experiment[]).map((k) => ({ value: k, label: EXPERIMENTS[k].title })),
    },
    {
      kind: 'select',
      label: 'N',
      key: 'n',
      options: [10, 100, 1000, 10000].map((n) => ({ value: n, label: n.toLocaleString('ru-RU') })),
    },
    {
      kind: 'button',
      label: 'Запустить',
      run: (it) => {
        const seed = (it.props.seed * 9301 + 49297) % 233280;
        const e = EXPERIMENTS[it.props.exp];
        const r = rng(seed + Date.now());
        const f = simulate(it.props.n, () => e.trial(r));
        return { seed, freq: Object.fromEntries(f), total: it.props.n };
      },
    },
    {
      kind: 'button',
      label: 'Добавить ещё N',
      run: (it) => {
        const e = EXPERIMENTS[it.props.exp];
        const r = rng(it.props.seed + Date.now());
        const f = simulate(it.props.n, () => e.trial(r));
        const freq = { ...it.props.freq };
        for (const [k, v] of f) freq[k] = (freq[k] ?? 0) + v;
        return { freq, total: it.props.total + it.props.n };
      },
    },
    { kind: 'button', label: 'Сбросить', run: () => ({ freq: {}, total: 0 }) },
  ],
});
