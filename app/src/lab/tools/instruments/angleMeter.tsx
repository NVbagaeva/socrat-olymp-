import { registerTool } from '../../core/registry';
import { angleDeg } from '../../math/geometry2d';
import { fmt, type P2 } from '../../math/vec';
import { Handle, Label, arcPath, boundsOf } from '../kit';

interface Props {
  A: P2;
  O: P2;
  B: P2;
}

export default registerTool<Props>({
  type: 'angleMeter',
  category: 'instruments',
  title: 'Измеритель углов',
  hint: 'Три точки: вершина и две на сторонах. Угол пересчитывается на ходу.',
  keywords: ['угол', 'градус'],
  icon: <path d="M4 19h16M4 19l11-12" />,
  version: 1,
  defaultProps: () => ({ A: { x: 120, y: 40 }, O: { x: -60, y: 40 }, B: { x: 60, y: -100 } }),
  bounds: (p) => boundsOf([p.A, p.O, p.B], 12),
  anchors: (p) => [p.A, p.O, p.B],
  render: ({ props: p, zoom, item }) => {
    const a = Math.atan2(p.A.y - p.O.y, p.A.x - p.O.x);
    const b = Math.atan2(p.B.y - p.O.y, p.B.x - p.O.x);
    let d = b - a;
    while (d < -Math.PI) d += 2 * Math.PI;
    while (d > Math.PI) d -= 2 * Math.PI;
    const [from, to] = d > 0 ? [a, b] : [b, a];
    const midA = (from + (to < from ? to + 2 * Math.PI : to)) / 2;
    const ang = angleDeg(p.A, p.O, p.B);
    return (
      <>
        <line x1={p.O.x} y1={p.O.y} x2={p.A.x} y2={p.A.y} className="lab-ray" />
        <line x1={p.O.x} y1={p.O.y} x2={p.B.x} y2={p.B.y} className="lab-ray" />
        <path d={arcPath(p.O, 34, from, to)} className="lab-angle-arc" />
        <Label x={p.O.x + Math.cos(midA) * 62} y={p.O.y + Math.sin(midA) * 62} size={16} className="lab-value">
          {fmt(ang, 1)}°
        </Label>
        <Handle id="A" x={p.A.x} y={p.A.y} zoom={zoom} scale={item.scale} />
        <Handle id="O" x={p.O.x} y={p.O.y} zoom={zoom} scale={item.scale} kind="ring" />
        <Handle id="B" x={p.B.x} y={p.B.y} zoom={zoom} scale={item.scale} />
      </>
    );
  },
  onHandle: ({ handle, local }) => ({ [handle]: { x: local.x, y: local.y } }),
  contextActions: () => [{ kind: 'info', text: (i) => `∠AOB = ${fmt(angleDeg(i.props.A, i.props.O, i.props.B), 1)}°` }],
});
