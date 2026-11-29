import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';

interface Props {
  text: string;
  size: number;
  color: string;
  bold: boolean;
}

const lines = (p: Props) => (p.text || ' ').split('\n');

export default registerTool<Props>({
  type: 'text',
  category: 'draw',
  title: 'Текст',
  icon: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ text: '', size: 22, color: LC.navy, bold: false }),
  bounds: (p) => {
    const ls = lines(p);
    const w = Math.max(40, ...ls.map((l) => l.length * p.size * 0.56));
    const h = ls.length * p.size * 1.25;
    return { x: -w / 2, y: -h / 2, w, h };
  },
  render: ({ props: p }) => {
    const ls = lines(p);
    const h = ls.length * p.size * 1.25;
    const empty = !p.text;
    return (
      <>
        <rect x={-Math.max(40, ...ls.map((l) => l.length * p.size * 0.56)) / 2} y={-h / 2} width={Math.max(40, ...ls.map((l) => l.length * p.size * 0.56))} height={h} fill="transparent" />
        <text
          fontSize={p.size}
          fill={empty ? 'var(--color-text-tertiary)' : p.color}
          fontWeight={p.bold ? 700 : 400}
          textAnchor="middle"
          className="lab-text"
        >
          {(empty ? ['Текст'] : ls).map((l, i) => (
            <tspan key={i} x={0} y={-h / 2 + p.size * (i + 0.95)}>
              {l || ' '}
            </tspan>
          ))}
        </text>
      </>
    );
  },
  contextActions: () => [
    { kind: 'slider', label: 'Размер', key: 'size', min: 12, max: 72, step: 2 },
    { kind: 'toggle', label: 'Жирный', key: 'bold' },
  ],
});
