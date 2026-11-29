import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import type { Cell } from '../../math/cubeNets';

interface Props {
  shape: string;
  cell: number;
  color: string;
}

/** Фигуры по клеткам (x, y). Гексамино 11 развёрток куба — для задания «какая развёртка складывается». */
export const SHAPES: Record<string, { title: string; cells: Cell[] }> = {
  mono: { title: 'Мономино', cells: [[0, 0]] },
  domino: { title: 'Домино', cells: [[0, 0], [1, 0]] },
  triI: { title: 'Тримино I', cells: [[0, 0], [1, 0], [2, 0]] },
  triL: { title: 'Тримино L', cells: [[0, 0], [0, 1], [1, 1]] },
  tetI: { title: 'Тетрамино I', cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  tetO: { title: 'Тетрамино O', cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  tetT: { title: 'Тетрамино T', cells: [[0, 0], [1, 0], [2, 0], [1, 1]] },
  tetS: { title: 'Тетрамино S', cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  tetL: { title: 'Тетрамино L', cells: [[0, 0], [0, 1], [0, 2], [1, 2]] },
  penF: { title: 'Пентамино F', cells: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]] },
  penL: { title: 'Пентамино L', cells: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]] },
  penP: { title: 'Пентамино P', cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]] },
  penT: { title: 'Пентамино T', cells: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]] },
  penU: { title: 'Пентамино U', cells: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
  penV: { title: 'Пентамино V', cells: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] },
  penW: { title: 'Пентамино W', cells: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]] },
  penX: { title: 'Пентамино X', cells: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]] },
  penZ: { title: 'Пентамино Z', cells: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]] },
  hexCross: { title: 'Гексамино «крест»', cells: [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]] },
  hexT: { title: 'Гексамино «Т»', cells: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2]] },
  hexStairs: { title: 'Гексамино «лесенка»', cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]] },
  hexBad: { title: 'Гексамино 2×2+2', cells: [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1], [3, 1]] },
  hexRect: { title: 'Гексамино 2×3', cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
  hexLine: { title: 'Гексамино-полоска', cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]] },
};

export function shapeCells(p: Pick<Props, 'shape'>): Cell[] {
  return (SHAPES[p.shape] ?? SHAPES.tetT!).cells;
}

function box(p: Props) {
  const c = shapeCells(p);
  const w = (Math.max(...c.map((q) => q[0])) + 1) * p.cell;
  const h = (Math.max(...c.map((q) => q[1])) + 1) * p.cell;
  return { x: -w / 2, y: -h / 2, w, h };
}

export default registerTool<Props>({
  type: 'polyomino',
  category: 'plane',
  title: 'Полимино',
  hint: 'Фигуры из клеток: от домино до гексамино (развёртки куба).',
  keywords: ['пентамино', 'тетрамино', 'клетки', 'развёртка куба'],
  icon: <path d="M4 4h6v6H4zM10 4h6v6h-6zM10 10h6v6h-6zM10 16h6v4h-6z" />,
  version: 1,
  defaultProps: () => ({ shape: 'tetT', cell: 40, color: LC.blue }),
  bounds: box,
  render: ({ props: p }) => {
    const b = box(p);
    return (
      <>
        {shapeCells(p).map(([x, y], i) => (
          <rect
            key={i}
            x={b.x + x * p.cell}
            y={b.y + y * p.cell}
            width={p.cell}
            height={p.cell}
            fill={p.color}
            fillOpacity={0.55}
            stroke={p.color}
            strokeWidth={2}
            rx={2}
          />
        ))}
      </>
    );
  },
  contextActions: () => [
    {
      kind: 'select',
      label: 'Фигура',
      key: 'shape',
      options: Object.entries(SHAPES).map(([value, s]) => ({ value, label: s.title })),
    },
  ],
});
