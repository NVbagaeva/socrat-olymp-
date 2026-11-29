import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { fmt } from '../../math/vec';

interface Props {
  n: number;
  color: string;
}

export default registerTool<Props>({
  type: 'numberCard',
  category: 'numbers',
  title: 'Карточка с числом',
  hint: 'Число на карточке — для счёта, сравнения и составления выражений.',
  keywords: ['число', 'цифра'],
  icon: <path d="M5 3h14v18H5zM10 9l2-2v10" />,
  version: 1,
  defaultProps: () => ({ n: 7, color: LC.amber }),
  bounds: (p) => {
    const w = Math.max(56, String(p.n).length * 20 + 24);
    return { x: -w / 2, y: -36, w, h: 72 };
  },
  render: ({ props: p }) => {
    const w = Math.max(56, String(p.n).length * 20 + 24);
    return (
      <>
        <rect x={-w / 2} y={-36} width={w} height={72} rx={10} fill={p.color} fillOpacity={0.14} stroke={p.color} strokeWidth={2} />
        <text y={12} textAnchor="middle" fontSize={34} fontWeight={700} fill={p.color} className="lab-text">
          {fmt(p.n, 4)}
        </text>
      </>
    );
  },
  contextActions: () => [{ kind: 'number', label: 'Число', key: 'n', step: 1 }],
});
