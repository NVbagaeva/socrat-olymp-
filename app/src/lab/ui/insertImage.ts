import { putImage } from '../core/images';
import type { LabStore } from '../core/store';
import type { P2 } from '../math/vec';

/**
 * Картинки на доску: файлы (сразу несколько), камера, скриншот из
 * буфера, перетаскивание. Большие снимки уменьшаются до 1600 px по
 * длинной стороне и пережимаются — доска уходит в ссылки и в
 * совместную работу, мегабайты там ни к чему.
 */
const MAX_SIDE = 1600;

async function toItem(blob: Blob): Promise<{ src: string; w: number; h: number }> {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * k);
    const h = Math.round(img.naturalHeight * k);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d')!.drawImage(img, 0, 0, w, h);
    // Скриншоты (PNG) остаются PNG, пока не тяжелее 1,5 МБ: текст на них чище. Фото — сразу JPEG.
    const photo = blob.type === 'image/jpeg' || blob.type === 'image/heic' || blob.type === 'image/heif';
    let src = photo ? canvas.toDataURL('image/jpeg', 0.85) : canvas.toDataURL('image/png');
    if (src.length > 2_000_000) src = canvas.toDataURL('image/jpeg', 0.85);
    return { src, w, h };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Поставить картинки на доску. at — мировая точка (куда бросили файл);
 * без неё — центр видимой области. Картинка вписывается в видимую часть
 * доски; одна — сразу с рамкой обрезки, несколько — лесенкой.
 */
export async function insertImages(store: LabStore, blobs: readonly Blob[], at?: P2): Promise<number> {
  const list = blobs.filter((b) => b.type.startsWith('image/'));
  if (!list.length) return 0;
  if (list.some((b) => b.size > 25_000_000)) store.toast('Картинка больше 25 МБ — уменьшите её');
  const ok = list.filter((b) => b.size <= 25_000_000).slice(0, 12);
  if (!ok.length) return 0;
  store.toast(ok.length === 1 ? 'Ставлю картинку…' : `Ставлю картинки: ${ok.length}…`);
  const done = await Promise.all(ok.map((b) => toItem(b).catch(() => null)));
  const good = done.filter((d): d is { src: string; w: number; h: number } => !!d);
  if (!good.length) {
    store.toast('Не получилось открыть картинку');
    return 0;
  }
  const s = store.getState();
  const zoom = s.board.viewport.zoom;
  // Влезает в видимую часть доски с запасом (на телефоне экран узкий)
  const fit = Math.min(480, (s.screen.w * 0.7) / zoom, (s.screen.h * 0.45) / zoom);
  const c = at ?? store.viewCenter();
  const step = 28 / zoom;
  const one = good.length === 1;
  const ids: string[] = [];
  store.beginGesture();
  good.forEach((g, i) => {
    const k = Math.min(1, fit / g.w, fit / g.h);
    const off = (i - (good.length - 1) / 2) * step;
    // Одна картинка — сразу в режиме обрезки: рамку тянут за углы
    ids.push(store.addItem({ type: 'image', x: c.x + off, y: c.y + off, props: { src: putImage(g.src), w: g.w * k, h: g.h * k, cropping: one } }, { select: false }));
  });
  store.endGesture();
  store.setMode('select');
  store.select(ids);
  const failed = ok.length - good.length;
  store.toast(
    failed
      ? `На доске картинок: ${good.length}, не открылось: ${failed}`
      : good.length === 1
        ? 'Тяните рамку за углы, чтобы обрезать. Нажмите «Готово», когда хватит'
        : `Картинок на доске: ${good.length}`,
  );
  return good.length;
}

/** Вставить из буфера обмена кнопкой (iPad: клавиатуры и Ctrl+V нет). */
export async function pasteFromClipboard(store: LabStore) {
  try {
    const items = await navigator.clipboard.read();
    const blobs: Blob[] = [];
    for (const it of items) {
      const type = it.types.find((t) => t.startsWith('image/'));
      if (type) blobs.push(await it.getType(type));
    }
    if (blobs.length) await insertImages(store, blobs);
    else store.paste();
  } catch {
    store.toast('Браузер не дал доступ к буферу — разрешите вставку или нажмите Ctrl+V');
  }
}
