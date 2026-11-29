import { registerTool } from '../../core/registry';

/** Блоки десятков: кубик 1, полоска 10, пластина 100. «Разбить» меняет на десять меньших. */
interface Props {
  kind: 1 | 10 | 100;
}
const C = 14;
const size = (k: Props['kind']) => (k === 1 ? { w: C, h: C } : k === 10 ? { w: C, h: C * 10 } : { w: C * 10, h: C * 10 });

export default registerTool<Props>({
  type: 'baseTen',
  category: 'numbers',
  title: 'Блоки десятков',
  hint: 'Единица, десяток, сотня. «Разбить» — обмен на десять меньших блоков.',
  keywords: ['разряды', 'единицы', 'десятки', 'сотни'],
  icon: <path d="M3 3h4v18H3zM10 3h11v11H10zM10 17h4v4h-4z" />,
  version: 1,
  defaultProps: () => ({ kind: 10 }),
  bounds: (p) => {
    const s = size(p.kind);
    return { x: -s.w / 2, y: -s.h / 2, w: s.w, h: s.h };
  },
  render: ({ props: p }) => {
    const s = size(p.kind);
    const cells = [];
    for (let i = 0; i < s.w / C; i++) for (let j = 0; j < s.h / C; j++) cells.push(<rect key={`${i}-${j}`} x={-s.w / 2 + i * C} y={-s.h / 2 + j * C} width={C} height={C} className={`lab-b10 lab-b10--${p.kind}`} />);
    return <>{cells}</>;
  },
  contextActions: () => [
    {
      kind: 'select',
      label: 'Блок',
      key: 'kind',
      options: [
        { value: 1, label: 'Единица' },
        { value: 10, label: 'Десяток' },
        { value: 100, label: 'Сотня' },
      ],
    },
    {
      kind: 'button',
      label: 'Разбить на 10',
      run: (it, api) => {
        if (it.props.kind === 1) return;
        const k = it.props.kind === 100 ? 10 : 1;
        for (let i = 0; i < 10; i++) {
          api.addItem({ type: 'baseTen', x: it.x - 4.5 * (C + 4) + i * (C + 4), y: it.y + (k === 10 ? 0 : 0), props: { kind: k } });
        }
        api.removeItem(it.id);
      },
    },
  ],
});
