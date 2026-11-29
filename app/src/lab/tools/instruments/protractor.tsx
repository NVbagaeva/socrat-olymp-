import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { fmt } from '../../math/vec';
import { Handle, arcPath } from '../kit';

interface Props {
  full: boolean;
  /** Углы лучей-ручек в градусах (против часовой от нуля шкалы). */
  a1: number;
  a2: number;
}

const R = 6 * CM;

/** Экранная точка на окружности для угла в градусах (ось y экрана вниз). */
const at = (deg: number, r: number) => ({ x: r * Math.cos((deg * Math.PI) / 180), y: -r * Math.sin((deg * Math.PI) / 180) });

export function protractorAngle(p: Props): number {
  let d = Math.abs(p.a2 - p.a1) % 360;
  if (d > 180) d = 360 - d;
  return d;
}

export default registerTool<Props>({
  type: 'protractor',
  category: 'instruments',
  title: 'Транспортир',
  hint: 'Две ручки-луча показывают угол между ними. Есть 180° и 360°.',
  keywords: ['угол', 'градус', 'измерить угол'],
  icon: (
    <>
      <path d="M2 18a10 10 0 0 1 20 0z" />
      <path d="M12 18l5-7" />
    </>
  ),
  version: 1,
  defaultProps: () => ({ full: false, a1: 0, a2: 60 }),
  bounds: (p) => ({ x: -R - 10, y: -R - 30, w: 2 * R + 20, h: p.full ? 2 * R + 60 : R + 50 }),
  anchors: () => [{ x: 0, y: 0 }],
  render: ({ props: p, zoom, item }) => {
    const ticks = [];
    const max = p.full ? 359 : 180;
    for (let d = 0; d <= max; d++) {
      const len = d % 10 === 0 ? 16 : d % 5 === 0 ? 11 : 6;
      const a = at(d, R);
      const b = at(d, R - len);
      ticks.push(<line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="lab-tick" />);
      if (d % 10 === 0) {
        const t = at(d, R - 28);
        const t2 = at(d, R - 46);
        ticks.push(
          <text key={`o${d}`} x={t.x} y={t.y} fontSize={10} textAnchor="middle" dominantBaseline="central" className="lab-ruler-num">
            {d}
          </text>,
        );
        if (!p.full)
          ticks.push(
            <text key={`i${d}`} x={t2.x} y={t2.y} fontSize={8} textAnchor="middle" dominantBaseline="central" className="lab-ruler-num lab-ruler-num--inner">
              {180 - d}
            </text>,
          );
      }
    }
    const r1 = at(p.a1, R + 26);
    const r2 = at(p.a2, R + 26);
    const ang = protractorAngle(p);
    // Дуга от меньшего угла к большему (по короткой стороне)
    let from = Math.min(p.a1, p.a2);
    let to = Math.max(p.a1, p.a2);
    if (to - from > 180) [from, to] = [to, from + 360];
    const mid = at((from + to) / 2, 70);
    const body = p.full ? (
      <circle r={R} className="lab-instrument" />
    ) : (
      <path d={`M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z`} className="lab-instrument" />
    );
    return (
      <>
        {body}
        {p.full ? (
          <circle r={R - 56} className="lab-instrument-cut" />
        ) : (
          <path d={`M${-(R - 56)} 0A${R - 56} ${R - 56} 0 0 1 ${R - 56} 0Z`} className="lab-instrument-cut" />
        )}
        {ticks}
        <line x1={-R} y1={0} x2={R} y2={0} className="lab-tick" />
        <circle r={3} className="lab-ink-fill" />
        <path d={arcPath({ x: 0, y: 0 }, 40, (-to * Math.PI) / 180, (-from * Math.PI) / 180)} className="lab-angle-arc" />
        <line x1={0} y1={0} x2={r1.x} y2={r1.y} className="lab-ray" />
        <line x1={0} y1={0} x2={r2.x} y2={r2.y} className="lab-ray" />
        <text x={mid.x} y={mid.y} fontSize={16} textAnchor="middle" dominantBaseline="central" className="lab-value">
          {fmt(ang, 0)}°
        </text>
        {!item.locked && (
          <>
            <Handle id="a1" x={r1.x} y={r1.y} zoom={zoom} scale={item.scale} title="Луч 1" />
            <Handle id="a2" x={r2.x} y={r2.y} zoom={zoom} scale={item.scale} title="Луч 2" />
          </>
        )}
      </>
    );
  },
  onHandle: ({ handle, local, item, shift }) => {
    let d = (Math.atan2(-local.y, local.x) * 180) / Math.PI;
    if (!item.props.full) d = Math.max(0, Math.min(180, d < -90 ? 180 : d));
    else d = (d + 360) % 360;
    d = shift ? Math.round(d / 5) * 5 : Math.round(d);
    return handle === 'a1' ? { a1: d } : { a2: d };
  },
  contextActions: () => [
    { kind: 'toggle', label: '360°', key: 'full' },
    { kind: 'info', text: (i) => `Угол: ${fmt(protractorAngle(i.props), 0)}°` },
  ],
});
