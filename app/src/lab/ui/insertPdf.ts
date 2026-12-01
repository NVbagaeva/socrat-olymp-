import { minZ } from '../core/board';
import { putImage } from '../core/images';
import { pageList } from '../core/pages';
import type { LabStore } from '../core/store';
import type * as PdfJsNs from 'pdfjs-dist';

/**
 * PDF подложкой: каждая страница документа — своя страница доски с
 * закреплённой картинкой на заднем плане; писать и рисовать — поверх.
 * pdf.js грузится только здесь, когда PDF действительно вставляют.
 */
const MAX_PAGES = 40;
const SIDE = 1600; // px по длинной стороне листа

type PdfJs = typeof PdfJsNs;
let pdfjs: Promise<PdfJs> | null = null;
function loadPdfJs(): Promise<PdfJs> {
  pdfjs ??= import('pdfjs-dist/legacy/build/pdf.mjs').then((m) => {
    const lib = m as unknown as PdfJs;
    lib.GlobalWorkerOptions.workerPort ??= new Worker(new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url), { type: 'module' });
    return lib;
  });
  return pdfjs;
}

export const isPdf = (f: Blob) => f.type === 'application/pdf' || (f instanceof File && /\.pdf$/i.test(f.name));

export async function insertPdf(store: LabStore, file: Blob): Promise<number> {
  if (file.size > 40_000_000) {
    store.toast('PDF больше 40 МБ — уменьшите его');
    return 0;
  }
  store.toast('Открываю PDF…');
  let doc;
  try {
    const lib = await loadPdfJs();
    doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  } catch {
    store.toast('Не получилось открыть PDF');
    return 0;
  }
  const n = Math.min(doc.numPages, MAX_PAGES);
  let done = 0;
  for (let k = 1; k <= n; k++) {
    store.toast(`Ставлю PDF: страница ${k} из ${n}…`);
    const page = await doc.getPage(k);
    const base = page.getViewport({ scale: 1 });
    const scale = SIDE / Math.max(base.width, base.height);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(vp.width);
    canvas.height = Math.round(vp.height);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const src = putImage(canvas.toDataURL('image/jpeg', 0.85));
    // Первая страница — на текущую, если она пустая; дальше — новые страницы доски
    if (k > 1 || store.getState().board.items.length) store.newPage();
    const s = store.getState();
    const zoom = s.board.viewport.zoom;
    const fit = Math.min((s.screen.w * 0.92) / zoom / canvas.width, (s.screen.h * 0.92) / zoom / canvas.height);
    const c = store.viewCenter();
    store.addItem({ type: 'image', x: c.x, y: c.y, z: minZ(s.board.items) - 1, locked: true, props: { src, w: canvas.width * fit, h: canvas.height * fit } }, { select: false });
    done++;
  }
  void doc.destroy();
  store.setMode('pen');
  const pages = pageList(store.getState().board).length;
  store.toast(doc.numPages > n ? `PDF на доске: первые ${n} страниц из ${doc.numPages}` : n === 1 ? 'PDF на доске — пишите поверх' : `PDF на доске: страниц — ${n} (всего страниц доски ${pages})`);
  return done;
}
