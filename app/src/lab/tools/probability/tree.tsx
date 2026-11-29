'use client';

import { registerTool } from '../../core/registry';
import { leafProbabilities, treeIsValid, type TreeNode } from '../../math/probability';
import { newId } from '../../core/ids';
import { fmt } from '../../math/vec';

/** Дерево вероятностей: подписи и вероятности на ветках правятся прямо на дереве. */
interface Props {
  root: TreeNode;
}

const DX = 150;
const DY = 46;

interface Placed {
  n: TreeNode;
  x: number;
  y: number;
  parent: Placed | null;
  pathP: number;
}

function place(root: TreeNode): Placed[] {
  const out: Placed[] = [];
  let leaf = 0;
  const walk = (n: TreeNode, depth: number, parent: Placed | null, pathP: number): Placed => {
    const me: Placed = { n, x: depth * DX, y: 0, parent, pathP };
    out.push(me);
    if (!n.children.length) me.y = leaf++ * DY;
    else {
      const kids = n.children.map((c) => walk(c, depth + 1, me, pathP * c.p));
      me.y = (kids[0]!.y + kids[kids.length - 1]!.y) / 2;
    }
    return me;
  };
  walk(root, 0, null, 1);
  const h = Math.max(0, leaf - 1) * DY;
  out.forEach((q) => (q.y -= h / 2));
  return out;
}

function mapTree(n: TreeNode, id: string, f: (n: TreeNode) => TreeNode | null): TreeNode | null {
  if (n.id === id) return f(n);
  return { ...n, children: n.children.map((c) => mapTree(c, id, f)).filter((c): c is TreeNode => c !== null) };
}

function depthOf(n: TreeNode): number {
  return n.children.length ? 1 + Math.max(...n.children.map(depthOf)) : 0;
}

function parseP(s: string): number {
  const t = s.trim().replace(',', '.');
  const m = /^(\d+)\s*\/\s*(\d+)$/.exec(t);
  if (m) return Number(m[1]) / Number(m[2]);
  const v = Number(t);
  return Number.isFinite(v) ? v : NaN;
}

export default registerTool<Props>({
  type: 'probTree',
  category: 'probability',
  title: 'Дерево вероятностей',
  hint: 'Вероятности на ветках (можно дробью 1/3), на листьях — произведение по пути. «+» — новая ветка.',
  keywords: ['дерево', 'условная вероятность', 'умножение вероятностей'],
  icon: <path d="M4 12h4M8 12l6-6M8 12l6 6M14 6h6M14 18h6" />,
  html: true,
  version: 1,
  defaultProps: () => ({
    root: {
      id: 'r',
      label: '',
      p: 1,
      children: [
        { id: 'a', label: 'А', p: 0.3, children: [] },
        { id: 'b', label: 'не А', p: 0.7, children: [] },
      ],
    },
  }),
  bounds: (p) => {
    const pl = place(p.root);
    const ys = pl.map((q) => q.y);
    const w = (depthOf(p.root) + 1) * DX + 80;
    return { x: -40, y: Math.min(...ys) - 40, w, h: Math.max(...ys) - Math.min(...ys) + 100 };
  },
  render: ({ props: p, update }) => {
    const pl = place(p.root);
    const valid = treeIsValid(p.root, 1e-6);
    const leaves = leafProbabilities(p.root);
    const setNode = (id: string, patch: Partial<TreeNode>) => update({ root: mapTree(p.root, id, (n) => ({ ...n, ...patch }))! });
    return (
      <>
        {pl.map((q) =>
          q.parent ? (
            <line key={`e${q.n.id}`} x1={q.parent.x + 10} y1={q.parent.y} x2={q.x - 6} y2={q.y} className="lab-tree-edge" />
          ) : null,
        )}
        {pl.map((q) => (
          <g key={q.n.id}>
            <circle cx={q.x} cy={q.y} r={6} className="lab-tree-node" />
            {q.parent && (
              <foreignObject key={`p${q.n.p}`} x={(q.parent.x + q.x) / 2 - 26} y={(q.parent.y + q.y) / 2 - 24} width={52} height={22}>
                <input
                  data-html
                  className="lab-tree-p"
                  aria-label={`Вероятность ветки ${q.n.label}`}
                  defaultValue={fmt(q.n.p, 4)}
                  onKeyDown={(e) => e.stopPropagation()}
                  onBlur={(e) => {
                    const v = parseP(e.target.value);
                    if (v >= 0 && v <= 1) setNode(q.n.id, { p: v });
                    else e.target.value = fmt(q.n.p, 4);
                  }}
                />
              </foreignObject>
            )}
            {q.parent && (
              <foreignObject key={`l${q.n.label}`} x={q.x + 10} y={q.y - 11} width={80} height={22}>
                <input
                  data-html
                  className="lab-tree-label"
                  aria-label="Подпись исхода"
                  defaultValue={q.n.label}
                  onKeyDown={(e) => e.stopPropagation()}
                  onBlur={(e) => setNode(q.n.id, { label: e.target.value.slice(0, 20) })}
                />
              </foreignObject>
            )}
            {!q.n.children.length && q.parent && (
              <text x={q.x + 96} y={q.y + 4} fontSize={12} className="lab-value">
                = {fmt(q.pathP, 4)}
              </text>
            )}
            <g data-handle={`add:${q.n.id}`} className="lab-tree-btn">
              <circle cx={q.x} cy={q.y + 16} r={8} />
              <text x={q.x} y={q.y + 20} textAnchor="middle" fontSize={12}>
                +
              </text>
              <title>Добавить ветку</title>
            </g>
            {q.parent && (
              <g data-handle={`del:${q.n.id}`} className="lab-tree-btn lab-tree-btn--del">
                <circle cx={q.x - 14} cy={q.y + 16} r={8} />
                <text x={q.x - 14} y={q.y + 20} textAnchor="middle" fontSize={12}>
                  ×
                </text>
                <title>Удалить ветку</title>
              </g>
            )}
          </g>
        ))}
        <text x={-30} y={Math.max(...pl.map((q) => q.y)) + 50} fontSize={12} className={valid ? 'lab-ok' : 'lab-bad'}>
          {valid ? `Сумма по листьям: ${fmt(leaves.reduce((a, l) => a + l.p, 0), 4)}` : 'В каком-то узле сумма вероятностей веток не равна 1'}
        </text>
      </>
    );
  },
  onHandle: ({ handle, phase, item }) => {
    if (phase !== 'end') return;
    const [op, id] = handle.split(':') as [string, string];
    const root = item.props.root;
    if (op === 'add')
      return {
        root: mapTree(root, id, (n) => {
          const k = n.children.length + 1;
          const children = [...n.children, { id: newId(), label: `исход ${k}`, p: 0, children: [] }];
          // Поровну, чтобы дерево сразу было корректным
          return { ...n, children: children.map((c) => ({ ...c, p: Math.round((1 / children.length) * 10000) / 10000 })) };
        })!,
      };
    if (op === 'del') return { root: mapTree(root, id, () => null)! };
  },
});
