import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { fmt } from '../../math/vec';
import { Label, arcPath } from '../kit';
import { snapToAnchors } from '../anchors';
import { worldToLocal } from '../../core/transform';

/**
 * Циркуль. Центр объекта — игла. Грифель — на расстоянии r под углом angle.
 * Ручка-навершие вращает циркуль вокруг иглы и рисует дугу реальным штрихом.
 */
interface Props {
  r: number;
  /** Направление на грифель, радианы (экранные). */
  angle: number;
  /** Идёт проведение дуги: накопленный угол от начала. */
  sweep: number;
  sweepFrom: number;
  /** Угол между указателем и грифелем в начале вращения. */
  spinOff: number;
}

const LEG = 7 * CM;

function hinge(p: Props) {
  const half = Math.min(p.r / 2, LEG - 4);
  const h = Math.sqrt(Math.max(LEG * LEG - half * half, 400));
  const mx = (Math.cos(p.angle) * p.r) / 2;
  const my = (Math.sin(p.angle) * p.r) / 2;
  // Шарнир — «над» серединой: по нормали влево от направления на грифель
  return { x: mx + Math.sin(p.angle) * h, y: my - Math.cos(p.angle) * h };
}

export default registerTool<Props>({
  type: 'compass',
  category: 'instruments',
  title: 'Циркуль',
  hint: 'Игла — в точку, грифель — на нужный раствор. Вращайте за навершие: рисуется дуга или окружность.',
  keywords: ['окружность', 'дуга', 'раствор', 'построение'],
  icon: (
    <>
      <circle cx="12" cy="4" r="1.6" />
      <path d="M12 6L6 21M12 6l6 15M8 15h8" />
    </>
  ),
  version: 1,
  defaultProps: () => ({ r: 3 * CM, angle: 0, sweep: 0, sweepFrom: 0, spinOff: 0 }),
  bounds: (p) => {
    const h = hinge(p);
    const xs = [0, Math.cos(p.angle) * p.r, h.x];
    const ys = [0, Math.sin(p.angle) * p.r, h.y];
    const x = Math.min(...xs) - 24;
    const y = Math.min(...ys) - 24;
    return { x, y, w: Math.max(...xs) + 24 - x, h: Math.max(...ys) + 24 - y };
  },
  render: ({ props: p, zoom, item, api }) => {
    const pen = { x: Math.cos(p.angle) * p.r, y: Math.sin(p.angle) * p.r };
    const h = hinge(p);
    const k = 1 / (zoom * item.scale);
    const drawing = p.sweep !== 0;
    const color = api.color();
    return (
      <>
        {drawing && (
          <path
            d={
              Math.abs(p.sweep) >= 2 * Math.PI
                ? `M${p.r} 0A${p.r} ${p.r} 0 1 1 ${-p.r} 0A${p.r} ${p.r} 0 1 1 ${p.r} 0`
                : arcPath({ x: 0, y: 0 }, p.r, Math.min(p.sweepFrom, p.sweepFrom + p.sweep), Math.max(p.sweepFrom, p.sweepFrom + p.sweep))
            }
            fill="none"
            stroke={color}
            strokeWidth={api.width()}
            strokeLinecap="round"
          />
        )}
        <line x1={0} y1={0} x2={pen.x} y2={pen.y} className="lab-compass-span" strokeWidth={1.2 * k} />
        <Label x={pen.x / 2 + Math.sin(p.angle) * -16} y={pen.y / 2 - Math.cos(p.angle) * -16} size={13 * Math.min(2, k * 1.2)}>
          r = {fmt(p.r / CM, 1)} см
        </Label>
        {/* Ножки */}
        <g data-handle="needle">
          <line x1={h.x} y1={h.y} x2={0} y2={0} className="lab-compass-leg" />
          <path d={`M0 0l-3 -14h6z`} transform={`rotate(${(Math.atan2(-h.x, h.y) * 180) / Math.PI})`} className="lab-compass-tip" />
          <circle r={22 * k} fill="transparent" />
          <title>Игла: переставить циркуль</title>
        </g>
        <g data-handle="pencil">
          <line x1={h.x} y1={h.y} x2={pen.x} y2={pen.y} className="lab-compass-leg lab-compass-leg--pen" />
          <circle cx={pen.x} cy={pen.y} r={4} className="lab-compass-lead" />
          <circle cx={pen.x} cy={pen.y} r={22 * k} fill="transparent" />
          <title>Грифель: изменить раствор</title>
        </g>
        <g data-handle="spin" className="lab-compass-top">
          <circle cx={h.x} cy={h.y} r={9} />
          <line x1={h.x} y1={h.y - 9} x2={h.x} y2={h.y - 24} strokeWidth={6} strokeLinecap="round" />
          <circle cx={h.x} cy={h.y - 16} r={22 * k} fill="transparent" />
          <title>Навершие: вращать и чертить</title>
        </g>
        <circle r={2.5} className="lab-ink-fill" />
      </>
    );
  },
  onHandle: ({ handle, phase, item, world, api, start }) => {
    const p = item.props;
    const tol = 14;
    if (handle === 'needle') {
      if (phase === 'start') return;
      const s = start;
      const dx = world.x - s.x;
      const dy = world.y - s.y;
      // Сдвиг всего циркуля; игла липнет к точкам.
      const target = snapToAnchors(api, { x: world.x, y: world.y }, tol, item.id);
      const moved = target.x !== world.x || target.y !== world.y ? target : { x: s.x + dx, y: s.y + dy };
      api.updateItem(item.id, { x: moved.x, y: moved.y });
      return;
    }
    if (handle === 'pencil') {
      const w = snapToAnchors(api, world, tol, item.id);
      const l = worldToLocal(item, w);
      return { r: Math.max(10, Math.hypot(l.x, l.y)), angle: Math.atan2(l.y, l.x) };
    }
    // spin: вращение вокруг иглы, накопление угла
    const l = worldToLocal(item, world);
    const ang = Math.atan2(l.y, l.x) - p.spinOff;
    if (phase === 'start') return { sweepFrom: p.angle, sweep: 0, spinOff: Math.atan2(l.y, l.x) - p.angle };
    if (phase === 'move') {
      let d = ang - p.angle;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const sweep = Math.max(-2 * Math.PI, Math.min(2 * Math.PI, p.sweep + d));
      return { angle: ang, sweep };
    }
    // end: дуга становится настоящим объектом
    if (Math.abs(p.sweep) > 0.02) {
      const a0 = Math.min(p.sweepFrom, p.sweepFrom + p.sweep);
      const full = Math.abs(p.sweep) >= 2 * Math.PI - 0.05;
      api.addItem({
        type: 'arc',
        x: item.x,
        y: item.y,
        z: item.z - 0.5,
        scale: item.scale,
        props: { r: p.r, a0: full ? 0 : a0, a1: full ? 2 * Math.PI : a0 + Math.abs(p.sweep), color: api.color(), width: api.width() },
      });
      api.track('compass_arc');
    }
    return { sweep: 0 };
  },
  contextActions: () => [
    { kind: 'slider', label: 'Раствор', key: 'r', min: CM / 2, max: 20 * CM, step: CM / 10, format: (v) => `${fmt(v / CM, 1)} см` },
  ],
});
