import type { LabStore } from '../core/store';

/**
 * Картинка на доску: файл, скриншот из буфера, перетаскивание. Большие
 * снимки уменьшаются до 1600 px по длинной стороне и пережимаются —
 * доска уходит в ссылки и в совместную работу, мегабайты там ни к чему.
 */
const MAX_SIDE = 1600;

export async function insertImage(store: LabStore, blob: Blob) {
  if (!blob.type.startsWith('image/')) return;
  if (blob.size > 25_000_000) {
    store.toast('Картинка больше 25 МБ — уменьшите её');
    return;
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const cw = Math.round(img.naturalWidth * k);
    const ch = Math.round(img.naturalHeight * k);
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    canvas.getContext('2d')!.drawImage(img, 0, 0, cw, ch);
    // Скриншоты (PNG) остаются PNG, пока не тяжелее 1,5 МБ: текст на них чище
    let src = canvas.toDataURL('image/png');
    if (src.length > 2_000_000) src = canvas.toDataURL('image/jpeg', 0.85);
    // Влезает в видимую часть доски с запасом (на телефоне экран узкий)
    const { screen, board } = store.getState();
    const fit = Math.min(480, (screen.w * 0.7) / board.viewport.zoom, (screen.h * 0.45) / board.viewport.zoom);
    const show = Math.min(1, fit / cw, fit / ch);
    store.addItem({ type: 'image', props: { src, w: cw * show, h: ch * show, cropping: true } });
    store.toast('Тяните рамку за углы, чтобы обрезать. Нажмите «Готово», когда хватит');
  } catch {
    store.toast('Не получилось открыть картинку');
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Вставить из буфера обмена кнопкой (iPad: клавиатуры и Ctrl+V нет). */
export async function pasteFromClipboard(store: LabStore) {
  try {
    const items = await navigator.clipboard.read();
    for (const it of items) {
      const type = it.types.find((t) => t.startsWith('image/'));
      if (type) {
        await insertImage(store, await it.getType(type));
        return;
      }
    }
    store.paste();
  } catch {
    store.toast('Браузер не дал доступ к буферу — разрешите вставку или нажмите Ctrl+V');
  }
}
