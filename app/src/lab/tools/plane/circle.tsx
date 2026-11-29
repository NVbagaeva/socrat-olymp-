import { LC } from '../../core/colors';
import { registerTool } from '../../core/registry';
import { CM } from '../../core/types';
import { fmt } from '../../math/vec';
import { Handle, Label } from '../kit';

interface Props {
  r: number;
  color: string;
  /** Заливка (инструмент «Заливка»). */
  fill?: string | null;
  info: boolean;
}

export default registerTool<Props>({
  type: 'circle',
  category: 'plane',
  title: 'Окружность',
  hint: 'Центр, радиус, длина окружности и площадь круга.',
  keywords: ['круг', 'радиус'],
  icon: <circle cx="12" cy="12" r="8" />,
  version: 1,
  defaultProps: () => ({ r: 2 * CM, color: LC.blue, info: true }),
  bounds: (p) => ({ x: -p.r, y: -p.r, w: 2 * p.r, h: 2 * p.r }),
  anchors: (p) => [{ x: 0, y: 0 }, { x: p.r, y: 0 }],
  render: ({ props: p, zoom, item, selected }) => (
    <>
      <circle r={p.r} fill={p.fill ?? p.color} fillOpacity={p.fill ? 0.6 : 0.12} stroke={p.color} strokeWidth={2} />
      <circle r={3} fill={p.color} />
      {p.info && (
        <>
          <line x1={0} y1={0} x2={p.r} y2={0} stroke={p.color} strokeDasharray="5 4" strokeWidth={1.5} />
          <Label x={p.r / 2} y={-12} size={13}>
            r = {fmt(p.r / CM)}
          </Label>
          <Label x={0} y={p.r * 0.5} size={12}>
            {`C = ${fmt((2 * Math.PI * p.r) / CM)}, S = ${fmt((Math.PI * p.r * p.r) / CM / CM)}`}
          </Label>
        </>
      )}
      {selected && !item.locked && <Handle id="r" x={p.r} y={0} zoom={zoom} scale={item.scale} />}
    </>
  ),
  onHandle: ({ local, api }) => {
    const r = Math.max(8, Math.hypot(local.x, local.y));
    const g = api.settings();
    return { r: g.snap ? Math.max(g.grid, Math.round(r / g.grid) * g.grid) : r };
  },
  contextActions: () => [{ kind: 'toggle', label: 'Размеры', key: 'info' }],
});
