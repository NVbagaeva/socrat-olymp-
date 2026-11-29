import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { fmt, type P2 } from '../../math/vec';
import { Handle, Label } from '../kit';

/** Векторы a и b на клетчатой плоскости: координаты, сумма, разность, скалярное произведение, угол. */
interface Props {
  a: P2;
  b: P2;
  sum: boolean;
  diff: boolean;
  dot: boolean;
}

const U = 28;
const N = 7;

export function vectorInfo(a: P2, b: P2) {
  const dot = a.x * b.x + a.y * b.y;
  const la = Math.hypot(a.x, a.y);
  const lb = Math.hypot(b.x, b.y);
  const angle = la && lb ? (Math.acos(Math.max(-1, Math.min(1, dot / (la * lb)))) * 180) / Math.PI : NaN;
  return { dot, la, lb, angle };
}

function Arrow({ from, to, color, name }: { from: P2; to: P2; color: string; name: string }) {
  const A = { x: from.x * U, y: -from.y * U };
  const B = { x: to.x * U, y: -to.y * U };
  const l = Math.hypot(B.x - A.x, B.y - A.y) || 1;
  const ux = (B.x - A.x) / l;
  const uy = (B.y - A.y) / l;
  const h = 11;
  return (
    <g>
      <line x1={A.x} y1={A.y} x2={B.x - ux * 6} y2={B.y - uy * 6} stroke={color} strokeWidth={3} strokeLinecap="round" />
      <path d={`M${B.x} ${B.y}L${B.x - ux * h - uy * h * 0.5} ${B.y - uy * h + ux * h * 0.5}L${B.x - ux * h + uy * h * 0.5} ${B.y - uy * h - ux * h * 0.5}Z`} fill={color} />
      <Label x={(A.x + B.x) / 2 - uy * 14} y={(A.y + B.y) / 2 + ux * 14} size={14} className="lab-vertex">
        {name}
      </Label>
    </g>
  );
}

export default registerTool<Props>({
  type: 'vectors',
  category: 'functions',
  title: 'Векторы',
  hint: 'Тяните концы векторов: координаты, сумма, разность, скалярное произведение и угол.',
  keywords: ['вектор', 'скалярное произведение', 'координаты вектора', 'угол между векторами'],
  icon: <path d="M4 20L18 6M12 6h6v6M4 20l14 0" />,
  version: 1,
  defaultProps: () => ({ a: { x: 3, y: 1 }, b: { x: 1, y: 3 }, sum: false, diff: false, dot: true }),
  bounds: () => ({ x: -N * U, y: -N * U, w: 2 * N * U, h: 2 * N * U + 60 }),
  render: ({ props: p, zoom, item }) => {
    const grid = [];
    for (let i = -N; i <= N; i++) {
      grid.push(<line key={`v${i}`} x1={i * U} y1={-N * U} x2={i * U} y2={N * U} className={i === 0 ? 'lab-g-axis' : 'lab-g-grid'} />);
      grid.push(<line key={`h${i}`} x1={-N * U} y1={i * U} x2={N * U} y2={i * U} className={i === 0 ? 'lab-g-axis' : 'lab-g-grid'} />);
    }
    const s = { x: p.a.x + p.b.x, y: p.a.y + p.b.y };
    const inf = vectorInfo(p.a, p.b);
    const lines = [`a(${fmt(p.a.x)}; ${fmt(p.a.y)}), |a| = ${fmt(inf.la)}`, `b(${fmt(p.b.x)}; ${fmt(p.b.y)}), |b| = ${fmt(inf.lb)}`];
    if (p.sum) lines.push(`a + b = (${fmt(s.x)}; ${fmt(s.y)})`);
    if (p.diff) lines.push(`a − b = (${fmt(p.a.x - p.b.x)}; ${fmt(p.a.y - p.b.y)})`);
    if (p.dot) lines.push(`a·b = ${fmt(p.a.x)}·${fmt(p.b.x)} + ${fmt(p.a.y)}·${fmt(p.b.y)} = ${fmt(inf.dot)}, угол ${Number.isFinite(inf.angle) ? fmt(inf.angle, 1) + '°' : '—'}`);
    return (
      <>
        <rect x={-N * U} y={-N * U} width={2 * N * U} height={2 * N * U} className="lab-paper" />
        {grid}
        {p.sum && (
          <>
            <line x1={p.a.x * U} y1={-p.a.y * U} x2={s.x * U} y2={-s.y * U} className="lab-ray lab-ray--muted" />
            <line x1={p.b.x * U} y1={-p.b.y * U} x2={s.x * U} y2={-s.y * U} className="lab-ray lab-ray--muted" />
            <Arrow from={{ x: 0, y: 0 }} to={s} color={LC.green} name="a+b" />
          </>
        )}
        {p.diff && <Arrow from={p.b} to={p.a} color={LC.amber} name="a−b" />}
        <Arrow from={{ x: 0, y: 0 }} to={p.a} color={LC.blue} name="a" />
        <Arrow from={{ x: 0, y: 0 }} to={p.b} color={LC.red} name="b" />
        {!item.locked && (
          <>
            <Handle id="a" x={p.a.x * U} y={-p.a.y * U} zoom={zoom} scale={item.scale} r={6} />
            <Handle id="b" x={p.b.x * U} y={-p.b.y * U} zoom={zoom} scale={item.scale} r={6} />
          </>
        )}
        {lines.map((l, i) => (
          <text key={i} x={-N * U} y={N * U + 18 + i * 17} fontSize={13} className="lab-label">
            {l}
          </text>
        ))}
      </>
    );
  },
  onHandle: ({ handle, local }) => {
    const q = { x: Math.max(-N, Math.min(N, Math.round(local.x / U))), y: Math.max(-N, Math.min(N, Math.round(-local.y / U))) };
    return handle === 'a' ? { a: q } : { b: q };
  },
  contextActions: () => [
    { kind: 'toggle', label: 'a + b', key: 'sum' },
    { kind: 'toggle', label: 'a − b', key: 'diff' },
    { kind: 'toggle', label: 'Скалярное', key: 'dot' },
  ],
});
