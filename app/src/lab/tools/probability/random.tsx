import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { pickWeighted } from '../../math/probability';
import { regularPolygon } from '../../math/geometry2d';
import { arcPath, pts } from '../kit';

const rnd = () => Math.random();

/* ── Кубики d4…d20 ── */
interface DieProps {
  sides: 4 | 6 | 8 | 12 | 20;
  value: number;
  rolls: number;
  color: string;
}
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
const SHAPE: Record<number, number> = { 4: 3, 6: 4, 8: 4, 12: 5, 20: 6 };

registerTool<DieProps>({
  type: 'die',
  category: 'probability',
  title: 'Кубик',
  hint: 'Тап — бросить. Есть d4, d6, d8, d12, d20.',
  keywords: ['игральная кость', 'бросок', 'кость', 'd6', 'd20'],
  icon: <path d="M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01" />,
  version: 1,
  defaultProps: () => ({ sides: 6, value: 6, rolls: 0, color: LC.crimson }),
  bounds: () => ({ x: -36, y: -36, w: 72, h: 92 }),
  render: ({ props: p }) => {
    const v = Math.max(1, Math.min(p.sides, p.value));
    return (
      <g data-handle="roll" className="lab-rollable" key={p.rolls}>
        {p.sides === 6 ? (
          <>
            <rect x={-32} y={-32} width={64} height={64} rx={12} fill="var(--color-surface)" stroke={p.color} strokeWidth={3} className="lab-roll-anim" />
            {PIPS[v]!.map(([x, y], i) => (
              <circle key={i} cx={x * 16} cy={y * 16} r={6} fill={p.color} />
            ))}
          </>
        ) : (
          <>
            <polygon points={pts(regularPolygon(SHAPE[p.sides] === 4 ? 4 : SHAPE[p.sides]!, 38, SHAPE[p.sides] === 4 ? -Math.PI / 4 + Math.PI / 4 : -Math.PI / 2))} fill="var(--color-surface)" stroke={p.color} strokeWidth={3} strokeLinejoin="round" className="lab-roll-anim" />
            <text y={9} textAnchor="middle" fontSize={26} fontWeight={700} fill={p.color}>
              {v}
            </text>
          </>
        )}
        <text y={52} textAnchor="middle" fontSize={11} className="lab-ruler-num">
          d{p.sides}
          {p.rolls ? ` · бросков: ${p.rolls}` : ' · тап — бросить'}
        </text>
      </g>
    );
  },
  onHandle: ({ phase, local, startLocal, item }) => {
    if (phase !== 'end' || Math.hypot(local.x - startLocal.x, local.y - startLocal.y) > 6) return;
    return { value: 1 + Math.floor(rnd() * item.props.sides), rolls: item.props.rolls + 1 };
  },
  contextActions: () => [
    {
      kind: 'select',
      label: 'Граней',
      key: 'sides',
      options: [4, 6, 8, 12, 20].map((n) => ({ value: n, label: `d${n}` })),
    },
    { kind: 'button', label: 'Бросить', run: (it) => ({ value: 1 + Math.floor(rnd() * it.props.sides), rolls: it.props.rolls + 1 }) },
  ],
});

/* ── Монета ── */
interface CoinProps {
  heads: boolean;
  flips: number;
}
registerTool<CoinProps>({
  type: 'coin',
  category: 'probability',
  title: 'Монета',
  hint: 'Тап — подбросить: орёл или решка.',
  keywords: ['орёл', 'решка', 'подбросить'],
  icon: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z" />,
  version: 1,
  defaultProps: () => ({ heads: true, flips: 0 }),
  bounds: () => ({ x: -36, y: -36, w: 72, h: 92 }),
  render: ({ props: p }) => (
    <g data-handle="flip" className="lab-rollable" key={p.flips}>
      <circle r={34} className="lab-coin lab-roll-anim" />
      <circle r={27} className="lab-coin-in" />
      <text y={8} textAnchor="middle" fontSize={p.heads ? 15 : 22} fontWeight={700} className="lab-coin-t">
        {p.heads ? 'Орёл' : '1 ₽'}
      </text>
      <text y={52} textAnchor="middle" fontSize={11} className="lab-ruler-num">
        {p.heads ? 'орёл' : 'решка'}
        {p.flips ? ` · бросков: ${p.flips}` : ''}
      </text>
    </g>
  ),
  onHandle: ({ phase, local, startLocal, item }) => {
    if (phase !== 'end' || Math.hypot(local.x - startLocal.x, local.y - startLocal.y) > 6) return;
    return { heads: rnd() < 0.5, flips: item.props.flips + 1 };
  },
});

/* ── Рулетка с секторами ── */
interface SpinnerProps {
  /** «Красный:1, Синий:2, Зелёный:1» — имя и вес сектора. */
  sectors: string;
  angle: number;
  result: string;
  spins: number;
}
const SPIN_COLORS = [LC.red, LC.blue, LC.green, LC.amber, LC.violet, LC.pink, LC.teal, LC.grey];
export function parseSectors(s: string): { name: string; w: number }[] {
  const out = s
    .split(/[,;\n]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      const [name, w] = x.split(':');
      const v = Number((w ?? '1').replace(',', '.'));
      return { name: (name ?? '').trim() || '?', w: Number.isFinite(v) && v > 0 ? v : 1 };
    });
  return out.length ? out.slice(0, 12) : [{ name: 'A', w: 1 }];
}
registerTool<SpinnerProps>({
  type: 'spinner',
  category: 'probability',
  title: 'Рулетка',
  hint: 'Секторы с весами: «Красный:1, Синий:3». Тап — крутить.',
  keywords: ['вертушка', 'колесо', 'секторы'],
  icon: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v9h9M12 12l-6 6M12 1v4" />,
  version: 1,
  defaultProps: () => ({ sectors: 'Красный:1, Синий:2, Зелёный:1', angle: 0, result: '', spins: 0 }),
  bounds: () => ({ x: -90, y: -100, w: 180, h: 220 }),
  render: ({ props: p }) => {
    const S = parseSectors(p.sectors);
    const total = S.reduce((a, s) => a + s.w, 0);
    let a = -Math.PI / 2;
    return (
      <g data-handle="spin" className="lab-rollable">
        <g transform={`rotate(${p.angle})`} className="lab-spinner-disc">
          {S.map((s, i) => {
            const da = (s.w / total) * 2 * Math.PI;
            const a0 = a;
            a += da;
            const mid = a0 + da / 2;
            const d = S.length === 1 ? 'M80 0A80 80 0 1 1 -80 0A80 80 0 1 1 80 0' : `M0 0L${80 * Math.cos(a0)} ${80 * Math.sin(a0)}${arcPath({ x: 0, y: 0 }, 80, a0, a).replace(/^M[^A]+/, '')}Z`;
            return (
              <g key={i}>
                <path d={d} fill={SPIN_COLORS[i % SPIN_COLORS.length]} fillOpacity={0.75} stroke="var(--color-surface)" strokeWidth={2} />
                <text x={50 * Math.cos(mid)} y={50 * Math.sin(mid) + 4} textAnchor="middle" fontSize={11} fill={LC.white} fontWeight={600}>
                  {s.name.slice(0, 10)}
                </text>
              </g>
            );
          })}
        </g>
        <path d="M0 -92l-8 -10h16z" className="lab-ink-fill" />
        <circle r={6} className="lab-ink-fill" />
        <text y={104} textAnchor="middle" fontSize={13} className="lab-value">
          {p.result ? `Выпало: ${p.result}` : 'Тап — крутить'}
        </text>
      </g>
    );
  },
  onHandle: ({ phase, local, startLocal, item }) => {
    if (phase !== 'end' || Math.hypot(local.x - startLocal.x, local.y - startLocal.y) > 6) return;
    const S = parseSectors(item.props.sectors);
    const i = pickWeighted(rnd, S.map((s) => s.w));
    const total = S.reduce((a, s) => a + s.w, 0);
    const before = S.slice(0, i).reduce((a, s) => a + s.w, 0);
    // Стрелка сверху: поворачиваем диск, чтобы середина сектора i оказалась под ней
    const mid = ((before + S[i]!.w * (0.15 + 0.7 * rnd())) / total) * 360;
    const base = Math.ceil(item.props.angle / 360) * 360 + 1080;
    return { angle: base - mid, result: S[i]!.name, spins: item.props.spins + 1 };
  },
  contextActions: () => [{ kind: 'text', label: 'Секторы', key: 'sectors', placeholder: 'Красный:1, Синий:2', wide: true }],
});

/* ── Урна с шарами ── */
interface UrnProps {
  /** «красный:3, синий:2» */
  balls: string;
  drawn: string[];
  replace: boolean;
}
const BALL_COLORS: Record<string, string> = { красный: LC.red, синий: LC.blue, зелёный: LC.green, зеленый: LC.green, жёлтый: LC.yellow, желтый: LC.yellow, белый: LC.snow, чёрный: LC.black, черный: LC.black };
export function parseBalls(s: string) {
  return parseSectors(s).map((b) => ({ name: b.name.toLowerCase(), n: Math.max(0, Math.round(b.w)) }));
}
registerTool<UrnProps>({
  type: 'urn',
  category: 'probability',
  title: 'Урна с шарами',
  hint: 'Шары разных цветов: тап — вынуть шар (с возвращением или без).',
  keywords: ['шары', 'мешок', 'вынуть', 'без возвращения'],
  icon: <path d="M6 6h12l-1 14H7zM9 13a1 1 0 1 0 0 .1M14 15a1 1 0 1 0 0 .1M12 10a1 1 0 1 0 0 .1" />,
  version: 1,
  defaultProps: () => ({ balls: 'красный:3, синий:2', drawn: [], replace: false }),
  bounds: () => ({ x: -90, y: -90, w: 180, h: 200 }),
  render: ({ props: p }) => {
    const B = parseBalls(p.balls);
    const left = B.map((b) => ({ ...b, n: p.replace ? b.n : Math.max(0, b.n - p.drawn.filter((d) => d === b.name).length) }));
    const all = left.flatMap((b) => Array.from({ length: b.n }, () => b.name));
    const total = all.length;
    return (
      <g data-handle="draw" className="lab-rollable">
        <path d="M-70 -60h140l-12 130h-116z" className="lab-urn" />
        {all.slice(0, 40).map((name, i) => (
          <circle key={i} cx={-52 + (i % 7) * 17} cy={56 - Math.floor(i / 7) * 17} r={7.5} fill={BALL_COLORS[name] ?? LC.grey} stroke="var(--color-text)" strokeWidth={0.6} />
        ))}
        <text y={-70} textAnchor="middle" fontSize={12} className="lab-label">
          {left.map((b) => `${b.name}: ${b.n}`).join(', ')} · всего {total}
        </text>
        <text y={92} textAnchor="middle" fontSize={12.5} className="lab-value">
          {p.drawn.length ? `Вынуто: ${p.drawn.slice(-6).join(', ')}` : 'Тап — вынуть шар'}
        </text>
      </g>
    );
  },
  onHandle: ({ phase, local, startLocal, item }) => {
    if (phase !== 'end' || Math.hypot(local.x - startLocal.x, local.y - startLocal.y) > 6) return;
    const p = item.props;
    const B = parseBalls(p.balls).map((b) => ({ ...b, n: p.replace ? b.n : Math.max(0, b.n - p.drawn.filter((d) => d === b.name).length) }));
    const total = B.reduce((a, b) => a + b.n, 0);
    if (!total) return;
    const i = pickWeighted(rnd, B.map((b) => b.n));
    return { drawn: [...p.drawn, B[i]!.name] };
  },
  contextActions: () => [
    { kind: 'text', label: 'Шары', key: 'balls', placeholder: 'красный:3, синий:2', wide: true },
    { kind: 'toggle', label: 'С возвращением', key: 'replace' },
    { kind: 'button', label: 'Вернуть все', run: () => ({ drawn: [] }) },
  ],
});
