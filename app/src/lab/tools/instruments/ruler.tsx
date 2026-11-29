import { registerTool } from '../../core/registry';
import { localToWorld } from '../../core/transform';
import { CM } from '../../core/types';
import { Handle } from '../kit';

interface Props {
  /** Длина, см. */
  length: number;
  /** Шкала: сантиметры или клетки сетки. */
  units: 'cm' | 'cells';
  /** Цвет: прозрачная, нежно-розовая, нежно-голубая. */
  tint?: 'glass' | 'pink' | 'blue';
  /** Ширина линейки: тонкая, обычная, толстая. */
  size?: 'thin' | 'normal' | 'thick';
}

const SIZES = { thin: 1.2, normal: 1.8, thick: 2.8 };
const hOf = (p: Props) => SIZES[p.size ?? 'normal'] * CM;
const PAD = 0.5 * CM;

export default registerTool<Props>({
  type: 'ruler',
  category: 'instruments',
  title: 'Линейка',
  hint: 'Шкала в см и мм. Тяните за правый край — линейка вращается; пером вдоль ребра — ровная линия.',
  keywords: ['шкала', 'см', 'измерить', 'прямая'],
  icon: (
    <>
      <rect x="2" y="8" width="20" height="8" rx="1" />
      <path d="M5 8v3M8 8v2M11 8v3M14 8v2M17 8v3M20 8v2" />
    </>
  ),
  version: 1,
  defaultProps: () => ({ length: 15, units: 'cm', tint: 'glass', size: 'normal' }),
  bounds: (p) => {
    const H = hOf(p);
    const w = p.length * CM + 2 * PAD;
    return { x: -w / 2, y: -H / 2, w, h: H };
  },
  edges: (p) => {
    const H = hOf(p);
    const w = p.length * CM + 2 * PAD;
    return [
      [
        { x: -w / 2, y: -H / 2 },
        { x: w / 2, y: -H / 2 },
      ],
      [
        { x: -w / 2, y: H / 2 },
        { x: w / 2, y: H / 2 },
      ],
    ];
  },
  render: ({ props: p, zoom, item, settings }) => {
    const H = hOf(p);
    const L = p.length * CM;
    const w = L + 2 * PAD;
    const x0 = -L / 2;
    const ticks = [];
    if (p.units === 'cm') {
      for (let mm = 0; mm <= p.length * 10; mm++) {
        const x = x0 + (mm * CM) / 10;
        const len = mm % 10 === 0 ? 14 : mm % 5 === 0 ? 10 : 6;
        ticks.push(<line key={mm} x1={x} y1={-H / 2} x2={x} y2={-H / 2 + len} className="lab-tick" />);
        if (mm % 10 === 0)
          ticks.push(
            <text key={`t${mm}`} x={x} y={-H / 2 + 26} className="lab-ruler-num" textAnchor="middle" fontSize={11}>
              {mm / 10}
            </text>,
          );
      }
    } else {
      const g = settings.grid;
      const n = Math.floor(L / g);
      for (let k = 0; k <= n; k++) {
        const x = x0 + k * g;
        ticks.push(<line key={k} x1={x} y1={-H / 2} x2={x} y2={-H / 2 + (k % 5 === 0 ? 14 : 8)} className="lab-tick" />);
        if (k % 5 === 0)
          ticks.push(
            <text key={`t${k}`} x={x} y={-H / 2 + 26} className="lab-ruler-num" textAnchor="middle" fontSize={11}>
              {k}
            </text>,
          );
      }
    }
    return (
      <>
        <rect x={-w / 2} y={-H / 2} width={w} height={H} rx={4} className={`lab-instrument lab-ruler--${p.tint ?? 'glass'}`} />
        {ticks}
        <text x={0} y={H / 2 - 10} textAnchor="middle" fontSize={10} className="lab-ruler-unit">
          {H > 1.5 * CM ? (p.units === 'cm' ? 'см' : 'клетки') : null}
        </text>
        <g data-handle="spin" className="lab-spin">
          <rect x={w / 2 - 26} y={-H / 2} width={26} height={H} fill="transparent" />
          <path d={`M${w / 2 - 13} ${-8}a8 8 0 1 1 -6 3`} className="lab-spin-ico" />
          <title>Повернуть линейку</title>
        </g>
        {item.locked ? null : <Handle id="spin" x={w / 2 - 13} y={-2} zoom={zoom} scale={item.scale} r={4} kind="hollow" />}
      </>
    );
  },
  onHandle: ({ item, world, api, shift, phase }) => {
    if (phase === 'start') return;
    // Вращение за правый край вокруг нуля шкалы.
    const L = (item.props.length * CM) / 2;
    const pivot = localToWorld(item, { x: -L, y: 0 });
    let ang = (Math.atan2(world.y - pivot.y, world.x - pivot.x) * 180) / Math.PI;
    if (shift || api.settings().snap) ang = Math.round(ang / 15) * 15;
    const r = (ang * Math.PI) / 180;
    api.updateItem(item.id, {
      rotation: (ang + 360) % 360,
      x: pivot.x + Math.cos(r) * L * item.scale,
      y: pivot.y + Math.sin(r) * L * item.scale,
    });
  },
  contextActions: () => [
    { kind: 'slider', label: 'Длина', key: 'length', min: 5, max: 30, step: 1, format: (v) => `${v} см` },
    {
      kind: 'select',
      label: 'Шкала',
      key: 'units',
      options: [
        { value: 'cm', label: 'см / мм' },
        { value: 'cells', label: 'клетки' },
      ],
    },
    {
      kind: 'select',
      label: 'Цвет',
      key: 'tint',
      options: [
        { value: 'glass', label: 'прозрачная' },
        { value: 'pink', label: 'нежно-розовая' },
        { value: 'blue', label: 'нежно-голубая' },
      ],
    },
    {
      kind: 'select',
      label: 'Ширина',
      key: 'size',
      options: [
        { value: 'thin', label: 'тонкая' },
        { value: 'normal', label: 'обычная' },
        { value: 'thick', label: 'толстая' },
      ],
    },
  ],
});
