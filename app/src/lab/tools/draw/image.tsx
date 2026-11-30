import { useSyncExternalStore } from 'react';
import { imagesVersion, imageUrl, isImageRef, loadImage, putImage, subscribeImages } from '../../core/images';
import { registerTool } from '../../core/registry';
import { localToWorld } from '../../core/transform';
import type { Item, ToolApi } from '../../core/types';
import { Handle } from '../kit';

/**
 * Картинка или скриншот. w × h — размер всей картинки на доске, crop —
 * видимая часть долями (x, y, ширина, высота). В режиме обрезки видна
 * вся картинка, лишнее затемнено, рамку тянут за углы и стороны.
 */
interface Props {
  src: string;
  w: number;
  h: number;
  cx?: number;
  cy?: number;
  cw?: number;
  ch?: number;
  cropping?: boolean;
}

/** Картинка по ссылке на хранилище: пока байты подтягиваются из IndexedDB — серая подложка. */
function Picture({ src, x, y, w, h }: { src: string; x?: number; y?: number; w: number; h: number }) {
  useSyncExternalStore(subscribeImages, imagesVersion, imagesVersion);
  const url = imageUrl(src);
  return url ? <image href={url} x={x} y={y} width={w} height={h} preserveAspectRatio="none" /> : <rect x={x} y={y} width={w} height={h} className="lab-image-wait" />;
}

const crop = (p: Props) => ({ x: p.cx ?? 0, y: p.cy ?? 0, w: p.cw ?? 1, h: p.ch ?? 1 });
const MIN = 0.04;

/** Рамка заданного соотношения сторон, наибольшая внутри текущей, по её центру. */
function aspect(p: Props, ratio: number) {
  const c = crop(p);
  const W = c.w * p.w;
  const H = c.h * p.h;
  const w = Math.min(W, H * ratio);
  const h = w / ratio;
  const cw = w / p.w;
  const ch = h / p.h;
  return { cx: c.x + (c.w - cw) / 2, cy: c.y + (c.h - ch) / 2, cw, ch };
}

/**
 * Сдвиг центра объекта при входе в обрезку и выходе из неё: видимая
 * часть остаётся на месте, меняется только то, что считается центром.
 */
function shiftCenter(item: Item<Props>, api: ToolApi, toFull: boolean) {
  const p = item.props;
  const c = crop(p);
  // Центр видимой части в координатах полной картинки (центр полной — 0,0)
  const off = { x: (c.x + c.w / 2 - 0.5) * p.w, y: (c.y + c.h / 2 - 0.5) * p.h };
  const target = localToWorld(item, toFull ? { x: -off.x, y: -off.y } : off);
  api.updateItem(item.id, { x: target.x, y: target.y, props: { ...p, cropping: toFull } });
}

export default registerTool<Props>({
  type: 'image',
  category: 'draw',
  title: 'Изображение',
  icon: <path d="M4 5h16v14H4z" />,
  hidden: true,
  erasable: true,
  version: 1,
  defaultProps: () => ({ src: '', w: 200, h: 150, cx: 0, cy: 0, cw: 1, ch: 1, cropping: false }),
  // Любая доска на входе (автосохранение, файл, ссылка, изменение от другого участника): байты картинки — в хранилище, в объекте остаётся ссылка
  deserialize: (raw) => {
    const p = { src: '', w: 200, h: 150, cx: 0, cy: 0, cw: 1, ch: 1, cropping: false, ...((raw as object) ?? {}) } as Props;
    if (typeof p.src !== 'string') p.src = '';
    else if (p.src.startsWith('data:')) p.src = putImage(p.src);
    else if (isImageRef(p.src)) void loadImage(p.src);
    return p;
  },
  bounds: (p) => {
    if (p.cropping) return { x: -p.w / 2, y: -p.h / 2, w: p.w, h: p.h };
    const c = crop(p);
    return { x: (-p.w * c.w) / 2, y: (-p.h * c.h) / 2, w: p.w * c.w, h: p.h * c.h };
  },
  // Растяжение по оси меняет пропорции всей картинки; рамка обрезки задана долями и едет вместе с ней
  stretch: (p, axis, k) => (axis === 'x' ? { w: p.w * k } : { h: p.h * k }),
  render: ({ props: p, zoom, item, selected }) => {
    const c = crop(p);
    if (!p.cropping) {
      const W = p.w * c.w;
      const H = p.h * c.h;
      return (
        <svg x={-W / 2} y={-H / 2} width={W} height={H} viewBox={`${c.x * p.w} ${c.y * p.h} ${W} ${H}`} preserveAspectRatio="none" overflow="hidden">
          <Picture src={p.src} w={p.w} h={p.h} />
        </svg>
      );
    }
    const x0 = -p.w / 2;
    const y0 = -p.h / 2;
    const r = { x: x0 + c.x * p.w, y: y0 + c.y * p.h, w: c.w * p.w, h: c.h * p.h };
    const k = 1 / (zoom * item.scale);
    const corners: [string, number, number][] = [
      ['tl', r.x, r.y],
      ['tr', r.x + r.w, r.y],
      ['bl', r.x, r.y + r.h],
      ['br', r.x + r.w, r.y + r.h],
      ['t', r.x + r.w / 2, r.y],
      ['b', r.x + r.w / 2, r.y + r.h],
      ['l', r.x, r.y + r.h / 2],
      ['r', r.x + r.w, r.y + r.h / 2],
    ];
    return (
      <>
        <Picture src={p.src} x={x0} y={y0} w={p.w} h={p.h} />
        {/* Затемнение вне рамки */}
        <path d={`M${x0} ${y0}h${p.w}v${p.h}h${-p.w}ZM${r.x} ${r.y}v${r.h}h${r.w}v${-r.h}Z`} fillRule="evenodd" className="lab-crop-shade" pointerEvents="none" />
        <g data-handle="move">
          <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="transparent" className="lab-crop-frame" strokeWidth={2 * k} />
          <path
            d={`M${r.x + r.w / 3} ${r.y}v${r.h}M${r.x + (2 * r.w) / 3} ${r.y}v${r.h}M${r.x} ${r.y + r.h / 3}h${r.w}M${r.x} ${r.y + (2 * r.h) / 3}h${r.w}`}
            className="lab-crop-thirds"
            strokeWidth={k}
          />
        </g>
        {selected &&
          corners.map(([id, x, y]) => <Handle key={id} id={id} x={x} y={y} zoom={zoom} scale={item.scale} r={id.length === 2 ? 11 : 8} kind={id.length === 2 ? 'point' : 'hollow'} />)}
      </>
    );
  },
  onHandle: ({ handle, local, startLocal, start, item }) => {
    const p = item.props;
    if (!p.cropping) return;
    const fx = (local.x + p.w / 2) / p.w;
    const fy = (local.y + p.h / 2) / p.h;
    const s = crop(start.props);
    let { x, y, w, h } = s;
    const cl = (v: number) => Math.max(0, Math.min(1, v));
    if (handle === 'move') {
      const dx = (local.x - startLocal.x) / p.w;
      const dy = (local.y - startLocal.y) / p.h;
      x = Math.max(0, Math.min(1 - w, s.x + dx));
      y = Math.max(0, Math.min(1 - h, s.y + dy));
    } else {
      let x1 = s.x;
      let y1 = s.y;
      let x2 = s.x + s.w;
      let y2 = s.y + s.h;
      if (handle.includes('l')) x1 = Math.min(cl(fx), x2 - MIN);
      if (handle.includes('r')) x2 = Math.max(cl(fx), x1 + MIN);
      if (handle.includes('t')) y1 = Math.min(cl(fy), y2 - MIN);
      if (handle.includes('b')) y2 = Math.max(cl(fy), y1 + MIN);
      x = x1;
      y = y1;
      w = x2 - x1;
      h = y2 - y1;
    }
    return { cx: x, cy: y, cw: w, ch: h };
  },
  contextActions: (item) =>
    item.props.cropping
      ? [
          { kind: 'button', label: 'Готово', run: (it, api) => shiftCenter(it, api, false) },
          { kind: 'button', label: 'Квадрат', run: (it) => aspect(it.props, 1) },
          { kind: 'button', label: '4:3', run: (it) => aspect(it.props, 4 / 3) },
          { kind: 'button', label: '16:9', run: (it) => aspect(it.props, 16 / 9) },
          {
            kind: 'button',
            label: 'Вся картинка',
            run: () => ({ cx: 0, cy: 0, cw: 1, ch: 1 }),
          },
        ]
      : [{ kind: 'button', label: 'Обрезать', run: (it, api) => shiftCenter(it, api, true) }],
});
