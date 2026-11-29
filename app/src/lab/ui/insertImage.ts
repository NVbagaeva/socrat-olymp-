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
    const show = Math.min(1, 480 / Math.max(cw, ch));
    store.addItem({ type: 'image', props: { src, w: cw * show, h: ch * show } });
    store.toast('Картинка на доске. Обрезать — кнопка «Обрезать» над ней');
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
