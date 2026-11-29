import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { localToWorld, worldToLocal } from '../../core/transform';
import { angleDeg, bisectorFoot, circumcircle, incircle, polygonArea, projectOnLine } from '../../math/geometry2d';
import { dist2, fmt, type P2 } from '../../math/vec';
import { Handle, Label, boundsOf, pts } from '../kit';

interface Props {
  A: P2;
  B: P2;
  C: P2;
  sides: boolean;
  angles: boolean;
  heights: boolean;
  medians: boolean;
  bisectors: boolean;
  incircle: boolean;
  circumcircle: boolean;
  area: boolean;
}

const V = ['A', 'B', 'C'] as const;

export default registerTool<Props>({
  type: 'triangle',
  category: 'plane',
  title: 'Треугольник',
  hint: 'Вершины перетаскиваются. Включайте высоты, медианы, биссектрисы, вписанную и описанную окружности.',
  keywords: ['высота', 'медиана', 'биссектриса', 'вписанная', 'описанная', 'площадь'],
  icon: <path d="M4 19L10 5l10 14z" />,
  version: 1,
  defaultProps: () => ({
    A: { x: -110, y: 70 },
    B: { x: 120, y: 70 },
    C: { x: -30, y: -90 },
    sides: true,
    angles: true,
    heights: false,
    medians: false,
    bisectors: false,
    incircle: false,
    circumcircle: false,
    area: false,
  }),
  bounds: (p) => {
    const extra: P2[] = [];
    if (p.circumcircle) {
      const c = circumcircle(p.A, p.B, p.C);
      if (c && c.r < 5000) extra.push({ x: c.c.x - c.r, y: c.c.y - c.r }, { x: c.c.x + c.r, y: c.c.y + c.r });
    }
    return boundsOf([p.A, p.B, p.C, ...extra], 20);
  },
  anchors: (p) => [p.A, p.B, p.C],
  render: ({ props: p, zoom, item }) => {
    const P = { A: p.A, B: p.B, C: p.C };
    const g = { x: (p.A.x + p.B.x + p.C.x) / 3, y: (p.A.y + p.B.y + p.C.y) / 3 };
    const other = (v: (typeof V)[number]) => V.filter((u) => u !== v).map((u) => P[u]) as [P2, P2];
    const ic = p.incircle ? incircle(p.A, p.B, p.C) : null;
    const cc = p.circumcircle ? circumcircle(p.A, p.B, p.C) : null;
    return (
      <>
        <polygon points={pts([p.A, p.B, p.C])} className="lab-fig" strokeLinejoin="round" />
        {p.heights &&
          V.map((v) => {
            const [b, c] = other(v);
            const h = projectOnLine(P[v], b, c);
            return (
              <g key={`h${v}`} className="lab-el lab-el--h">
                <line x1={P[v].x} y1={P[v].y} x2={h.x} y2={h.y} />
                {/* продолжение стороны для тупоугольного */}
                <line x1={b.x} y1={b.y} x2={h.x} y2={h.y} strokeDasharray="3 4" strokeWidth={1} />
              </g>
            );
          })}
        {p.medians &&
          V.map((v) => {
            const [b, c] = other(v);
            return <line key={`m${v}`} className="lab-el lab-el--m" x1={P[v].x} y1={P[v].y} x2={(b.x + c.x) / 2} y2={(b.y + c.y) / 2} />;
          })}
        {p.bisectors &&
          V.map((v) => {
            const [b, c] = other(v);
            const f = bisectorFoot(P[v], b, c);
            return <line key={`b${v}`} className="lab-el lab-el--b" x1={P[v].x} y1={P[v].y} x2={f.x} y2={f.y} />;
          })}
        {ic && <circle cx={ic.c.x} cy={ic.c.y} r={ic.r} className="lab-el lab-el--in" />}
        {cc && cc.r < 5000 && (
          <>
            <circle cx={cc.c.x} cy={cc.c.y} r={cc.r} className="lab-el lab-el--out" />
            <circle cx={cc.c.x} cy={cc.c.y} r={2.5} className="lab-ink-fill" />
          </>
        )}
        {p.sides &&
          V.map((v) => {
            const [b, c] = other(v);
            const m = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
            const d = dist2(m, g) || 1;
            return (
              <Label key={`s${v}`} x={m.x + ((m.x - g.x) / d) * 16} y={m.y + ((m.y - g.y) / d) * 16} size={13}>
                {fmt(dist2(b, c) / CM, 1)}
              </Label>
            );
          })}
        {V.map((v) => {
          const q = P[v];
          const d = dist2(q, g) || 1;
          const [b, c] = other(v);
          return (
            <g key={v}>
              <Label x={q.x + ((q.x - g.x) / d) * 18} y={q.y + ((q.y - g.y) / d) * 18} size={15} className="lab-vertex">
                {v}
              </Label>
              {p.angles && (
                <Label x={q.x + ((g.x - q.x) / d) * 30} y={q.y + ((g.y - q.y) / d) * 30} size={11} className="lab-value">
                  {fmt(angleDeg(b, q, c), 0)}°
                </Label>
              )}
            </g>
          );
        })}
        {p.area && (
          <Label x={g.x} y={g.y} size={13} className="lab-value">
            S = {fmt(polygonArea([p.A, p.B, p.C]) / CM / CM)}
          </Label>
        )}
        {!item.locked && V.map((v) => <Handle key={`H${v}`} id={v} x={P[v].x} y={P[v].y} zoom={zoom} scale={item.scale} />)}
      </>
    );
  },
  onHandle: ({ handle, local, item, api }) => {
    const l = worldToLocal(item, api.snap(localToWorld(item, local)));
    return { [handle]: l };
  },
  contextActions: () => [
    { kind: 'toggle', label: 'Стороны', key: 'sides' },
    { kind: 'toggle', label: 'Углы', key: 'angles' },
    { kind: 'toggle', label: 'Высоты', key: 'heights' },
    { kind: 'toggle', label: 'Медианы', key: 'medians' },
    { kind: 'toggle', label: 'Биссектрисы', key: 'bisectors' },
    { kind: 'toggle', label: 'Вписанная', key: 'incircle' },
    { kind: 'toggle', label: 'Описанная', key: 'circumcircle' },
    { kind: 'toggle', label: 'Площадь', key: 'area' },
  ],
});
