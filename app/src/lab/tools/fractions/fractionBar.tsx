import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { reduceFraction } from '../../math/probability';
import { fmt } from '../../math/vec';
import { arcPath } from '../kit';

/** Дробные полоски и круги: целое делится на den частей, тап по части — закрасить. */
export interface FracProps {
  den: number;
  filled: boolean[];
  display: 'fraction' | 'decimal' | 'percent';
  color: string;
}

export const W = 8 * CM;
const H = 40;
const R = 2 * CM;

export function fracValue(p: Pick<FracProps, 'den' | 'filled'>): number {
  return p.filled.slice(0, p.den).filter(Boolean).length / p.den;
}

function caption(p: FracProps) {
  const k = p.filled.slice(0, p.den).filter(Boolean).length;
  if (p.display === 'decimal') return fmt(k / p.den, 4);
  if (p.display === 'percent') return `${fmt((100 * k) / p.den, 2)}%`;
  const [a, b] = reduceFraction(k, p.den);
  return k === 0 ? `0/${p.den}` : `${k}/${p.den}${a !== k ? ` = ${a}/${b}` : ''}`;
}

const actions = [
  { kind: 'slider' as const, label: 'Частей', key: 'den' as const, min: 1, max: 12, step: 1 },
  {
    kind: 'select' as const,
    label: 'Показ',
    key: 'display' as const,
    options: [
      { value: 'fraction', label: 'Дробь' },
      { value: 'decimal', label: 'Десятичная' },
      { value: 'percent', label: 'Проценты' },
    ],
  },
  { kind: 'button' as const, label: 'Всё', run: (it: { props: FracProps }) => ({ filled: Array.from({ length: it.props.den }, () => true) }) },
  { kind: 'button' as const, label: 'Ничего', run: () => ({ filled: [] }) },
];

const onHandle = ({ handle, phase, local, startLocal, item }: { handle: string; phase: string; local: { x: number; y: number }; startLocal: { x: number; y: number }; item: { props: FracProps } }) => {
  if (phase !== 'end' || Math.hypot(local.x - startLocal.x, local.y - startLocal.y) > 6) return;
  const i = Number(handle.slice(1));
  const filled = Array.from({ length: item.props.den }, (_, k) => !!item.props.filled[k]);
  filled[i] = !filled[i];
  return { filled };
};

registerTool<FracProps>({
  type: 'fractionBar',
  category: 'fractions',
  title: 'Дробная полоска',
  hint: 'Полоски одной длины: 1, 1/2 … 1/12. Ставьте одну под другой, чтобы сравнивать и складывать.',
  keywords: ['дробь', 'доли', 'сравнение дробей', 'проценты'],
  icon: <path d="M2 9h20v6H2zM7 9v6M12 9v6M17 9v6" />,
  version: 1,
  defaultProps: () => ({ den: 4, filled: [true], display: 'fraction', color: LC.pink }),
  bounds: () => ({ x: -W / 2, y: -H / 2, w: W, h: H + 26 }),
  render: ({ props: p }) => {
    const w = W / p.den;
    return (
      <>
        {Array.from({ length: p.den }, (_, i) => (
          <g key={i} data-handle={`f${i}`}>
            <rect x={-W / 2 + i * w} y={-H / 2} width={w} height={H} fill={p.filled[i] ? p.color : 'var(--color-surface)'} fillOpacity={p.filled[i] ? 0.7 : 1} stroke={p.color} strokeWidth={2} />
            <text x={-W / 2 + (i + 0.5) * w} y={5} textAnchor="middle" fontSize={p.den > 8 ? 10 : 13} className="lab-ruler-num" pointerEvents="none">
              {p.den === 1 ? '1' : `1/${p.den}`}
            </text>
          </g>
        ))}
        <text y={H / 2 + 20} textAnchor="middle" fontSize={14} className="lab-value">
          {caption(p)}
        </text>
      </>
    );
  },
  onHandle,
  contextActions: () => actions,
});

registerTool<FracProps>({
  type: 'fractionCircle',
  category: 'fractions',
  title: 'Дробный круг',
  hint: 'Круг из долей 1/n; тап по сектору — закрасить.',
  keywords: ['дробь', 'доли', 'сектор', 'проценты'],
  icon: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v9l7 5M12 12l-7 5" />,
  version: 1,
  defaultProps: () => ({ den: 3, filled: [true], display: 'fraction', color: LC.teal }),
  bounds: () => ({ x: -R, y: -R, w: 2 * R, h: 2 * R + 26 }),
  render: ({ props: p }) => (
    <>
      {p.den === 1 ? (
        <g data-handle="f0">
          <circle r={R} fill={p.filled[0] ? p.color : 'var(--color-surface)'} fillOpacity={p.filled[0] ? 0.7 : 1} stroke={p.color} strokeWidth={2} />
        </g>
      ) : (
        Array.from({ length: p.den }, (_, i) => {
          const a0 = -Math.PI / 2 + (2 * Math.PI * i) / p.den;
          const a1 = a0 + (2 * Math.PI) / p.den;
          return (
            <g key={i} data-handle={`f${i}`}>
              <path d={`M0 0L${R * Math.cos(a0)} ${R * Math.sin(a0)}${arcPath({ x: 0, y: 0 }, R, a0, a1).replace(/^M[^A]+/, '')}Z`} fill={p.filled[i] ? p.color : 'var(--color-surface)'} fillOpacity={p.filled[i] ? 0.7 : 1} stroke={p.color} strokeWidth={2} strokeLinejoin="round" />
            </g>
          );
        })
      )}
      <text y={R + 20} textAnchor="middle" fontSize={14} className="lab-value">
        {caption(p)}
      </text>
    </>
  ),
  onHandle,
  contextActions: () => actions,
});
