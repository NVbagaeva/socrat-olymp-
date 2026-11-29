import { registerTool } from '../../core/registry';

/** Алгебраические плитки: x² (квадрат x×x), x (полоска x×1), 1; со знаком. */
interface Props {
  kind: 'x2' | 'x' | 'y' | '1';
  neg: boolean;
}
const X = 80;
const U = 20;
const size = (k: Props['kind']) => (k === 'x2' ? { w: X, h: X } : k === 'x' ? { w: X, h: U } : k === 'y' ? { w: U, h: X } : { w: U, h: U });
const LABEL: Record<Props['kind'], string> = { x2: 'x²', x: 'x', y: 'x', '1': '1' };

export default registerTool<Props>({
  type: 'algebraTile',
  category: 'algebra',
  title: 'Алгебраические плитки',
  hint: 'x², x и 1 со знаками: разложение на множители, выделение полного квадрата. Красные — отрицательные.',
  keywords: ['многочлен', 'разложение', 'полный квадрат', 'плитки'],
  icon: <path d="M3 3h10v10H3zM15 3h3v10h-3zM15 16h3v3h-3zM3 16h10v3H3z" />,
  version: 1,
  defaultProps: () => ({ kind: 'x2', neg: false }),
  bounds: (p) => {
    const s = size(p.kind);
    return { x: -s.w / 2, y: -s.h / 2, w: s.w, h: s.h };
  },
  render: ({ props: p }) => {
    const s = size(p.kind);
    return (
      <>
        <rect x={-s.w / 2} y={-s.h / 2} width={s.w} height={s.h} rx={3} className={`lab-tile-${p.kind === 'y' ? 'x' : p.kind}${p.neg ? ' lab-tile-neg' : ''}`} />
        <text y={p.kind === '1' ? 4 : 5} textAnchor="middle" fontSize={p.kind === '1' ? 11 : 15} fontStyle="italic" className="lab-bal-t">
          {(p.neg ? '−' : '') + LABEL[p.kind]}
        </text>
      </>
    );
  },
  contextActions: () => [
    {
      kind: 'select',
      label: 'Плитка',
      key: 'kind',
      options: [
        { value: 'x2', label: 'x²' },
        { value: 'x', label: 'x (лёжа)' },
        { value: 'y', label: 'x (стоя)' },
        { value: '1', label: '1' },
      ],
    },
    { kind: 'button', label: 'Сменить знак', run: (it) => ({ neg: !it.props.neg }) },
  ],
  create: (at, api) => {
    // Набор: x², два x, единица — сразу можно складывать квадрат
    const set: [Props['kind'], number, number][] = [
      ['x2', 0, 0],
      ['x', 0, 60],
      ['y', 60, 0],
      ['1', 60, 60],
    ];
    for (const [kind, dx, dy] of set) api.addItem({ type: 'algebraTile', x: at.x + dx, y: at.y + dy, props: { kind, neg: false } });
  },
});
