import { LC } from './colors';
import { itemBounds, unionRect, type Rect } from './transform';
import type { Item } from './types';
import { snyatPopravku } from '../ui/webkitFo';

/**
 * PNG из SVG холста: копия слоя объектов в отдельный SVG со стилями,
 * отрисовка в canvas. HTML-объекты (3D, KaTeX) в картинку попадают
 * так, как браузер умеет рисовать foreignObject (Chrome — да).
 */
export async function exportPng(svg: SVGSVGElement, items: readonly Item[], ids: string[] | null, scale = 2): Promise<Blob> {
  const chosen = ids?.length ? items.filter((i) => ids.includes(i.id)) : items;
  const r: Rect = unionRect(chosen.map(itemBounds)) ?? { x: 0, y: 0, w: 400, h: 300 };
  const pad = 20;
  const box = { x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad };
  const layer = svg.querySelector('[data-layer="items"]');
  if (!layer) throw new Error('Нет слоя объектов');
  const clone = layer.cloneNode(true) as SVGGElement;
  clone.removeAttribute('transform');
  inlineStyles(layer, clone);
  snyatPopravku(clone);
  if (ids?.length) {
    clone.querySelectorAll('[data-item]').forEach((el) => {
      if (!ids.includes(el.getAttribute('data-item') ?? '')) el.remove();
    });
  }
  clone.querySelectorAll('[data-ui]').forEach((el) => el.remove());
  const ns = 'http://www.w3.org/2000/svg';
  const out = document.createElementNS(ns, 'svg');
  out.setAttribute('xmlns', ns);
  out.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
  out.setAttribute('width', String(box.w * scale));
  out.setAttribute('height', String(box.h * scale));
  const bg = document.createElementNS(ns, 'rect');
  Object.entries({ x: box.x, y: box.y, width: box.w, height: box.h, fill: LC.white }).forEach(([k, v]) =>
    bg.setAttribute(k, String(v)),
  );
  out.append(bg, clone);
  const xml = new XMLSerializer().serializeToString(out);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(box.w * scale);
  canvas.height = Math.ceil(box.h * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Не удалось собрать PNG'))), 'image/png'));
}

/** Миниатюра доски для «Моих досок»: JPEG не шире 320 px. */
export async function exportThumb(svg: SVGSVGElement, items: readonly Item[]): Promise<string | undefined> {
  if (!items.length) return undefined;
  const png = await exportPng(svg, items, null, 1);
  const bmp = await createImageBitmap(png);
  const k = Math.min(1, 320 / bmp.width, 200 / bmp.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bmp.width * k));
  canvas.height = Math.max(1, Math.round(bmp.height * k));
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL('image/jpeg', 0.72);
}

const PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'fill-opacity', 'font-size', 'font-family', 'font-weight', 'color'];

/** Цвета у нас из CSS-переменных — в отдельном SVG их нет, переносим вычисленные. */
function inlineStyles(src: Element, dst: Element) {
  if (src instanceof SVGElement && !(src instanceof SVGForeignObjectElement)) {
    const cs = getComputedStyle(src);
    dst.setAttribute('style', PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
  } else if (src instanceof SVGForeignObjectElement) return;
  for (let i = 0; i < src.children.length && i < dst.children.length; i++) inlineStyles(src.children[i]!, dst.children[i]!);
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** PDF A4 (альбом) с картинкой доски по центру; pdf-lib грузится только здесь. */
/** PDF: каждая картинка — свой лист A4 (альбомный или книжный — как картинка). */
export async function pngToPdf(pngs: Blob | Blob[], title: string): Promise<Blob> {
  const { PDFDocument } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  for (const png of Array.isArray(pngs) ? pngs : [pngs]) {
    const img = await doc.embedPng(new Uint8Array(await png.arrayBuffer()));
    const [W, H] = img.height > img.width * 1.15 ? [595, 842] : [842, 595];
    const page = doc.addPage([W, H]);
    const m = 28;
    const k = Math.min((W - 2 * m) / img.width, (H - 2 * m) / img.height);
    page.drawImage(img, { x: (W - img.width * k) / 2, y: (H - img.height * k) / 2, width: img.width * k, height: img.height * k });
  }
  return new Blob([(await doc.save()) as BlobPart], { type: 'application/pdf' });
}

export async function copyPng(png: Blob) {
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
}
