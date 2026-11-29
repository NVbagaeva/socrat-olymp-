import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { angleDeg } from '../../math/geometry2d';
import { fmt } from '../../math/vec';
import { Handle, Label, arcPath } from '../kit';

/** Вписанный угол: A и B на окружности, C бегает по дуге — угол ACB не меняется. */
interface Props {
  r: number;
  a: number;
  b: number;
  c: number;
  central: boolean;
}

const on = (r: number, t: number) => ({ x: r * Math.cos(t), y: r * Math.sin(t) });

export default registerTool<Props>({
  type: 'inscribedAngle',
  category: 'plane',
  title: 'Вписанный угол',
  hint: 'Двигайте точку C по окружности: вписанный угол равен половине центрального.',
  keywords: ['окружность', 'центральный угол', 'дуга', 'егэ'],
  icon: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M5 15L12 4l7 11" />
    </>
  ),
  version: 1,
  defaultProps: () => ({ r: 3 * CM, a: (150 * Math.PI) / 180, b: (30 * Math.PI) / 180, c: (-100 * Math.PI) / 180, central: true }),
  bounds: (p) => ({ x: -p.r - 24, y: -p.r - 24, w: 2 * p.r + 48, h: 2 * p.r + 48 }),
  render: ({ props: p, zoom, item }) => {
    const A = on(p.r, p.a);
    const B = on(p.r, p.b);
    const C = on(p.r, p.c);
    const O = { x: 0, y: 0 };
    const ins = angleDeg(A, C, B);
    const cen = angleDeg(A, O, B);
    // центральный угол, опирающийся на ту же дугу, что и вписанный
    const sameSide = Math.abs(ins - cen / 2) < 0.5;
    const centralVal = sameSide ? cen : 360 - cen;
    const ca = Math.atan2(A.y - C.y, A.x - C.x);
    const cb = Math.atan2(B.y - C.y, B.x - C.x);
    let [f, t] = [ca, cb];
    let d = t - f;
    while (d < -Math.PI) d += 2 * Math.PI;
    while (d > Math.PI) d -= 2 * Math.PI;
    if (d < 0) [f, t] = [t, f];
    return (
      <>
        <circle r={p.r} className="lab-fig" fillOpacity={0.06} />
        <polyline points={`${A.x},${A.y} ${C.x},${C.y} ${B.x},${B.y}`} className="lab-ray" />
        <path d={arcPath(C, 26, f, t)} className="lab-angle-arc" />
        {p.central && (
          <>
            <polyline points={`${A.x},${A.y} 0,0 ${B.x},${B.y}`} className="lab-ray lab-ray--muted" />
            <circle r={3} className="lab-ink-fill" />
            <Label x={0} y={18} size={12}>
              O
            </Label>
          </>
        )}
        {(
          [
            ['A', A],
            ['B', B],
            ['C', C],
          ] as const
        ).map(([n, q]) => (
          <Label key={n} x={q.x * 1.12} y={q.y * 1.12} size={15} className="lab-vertex">
            {n}
          </Label>
        ))}
        <Label x={0} y={p.r + 18} size={13} className="lab-value">
          {`∠ACB = ${fmt(ins, 1)}°${p.central ? ` · ∠AOB = ${fmt(centralVal, 1)}° = 2·∠ACB` : ''}`}
        </Label>
        {!item.locked && (
          <>
            <Handle id="a" x={A.x} y={A.y} zoom={zoom} scale={item.scale} />
            <Handle id="b" x={B.x} y={B.y} zoom={zoom} scale={item.scale} />
            <Handle id="c" x={C.x} y={C.y} zoom={zoom} scale={item.scale} kind="ring" />
          </>
        )}
      </>
    );
  },
  onHandle: ({ handle, local }) => ({ [handle]: Math.atan2(local.y, local.x) }),
  contextActions: () => [{ kind: 'toggle', label: 'Центральный угол', key: 'central' }],
});
