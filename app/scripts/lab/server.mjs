/* scripts/lab/server.mjs — раздать собранный сайт (папка out) для проверок доски. */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

export async function serve(out) {
  if (!fs.existsSync(out)) {
    console.error(`Нет папки сборки ${out}: сначала pnpm build`);
    process.exit(1);
  }
  const server = http.createServer((req, res) => {
    const [put, query] = (req.url ?? '/').split('?');
    let file = path.join(out, decodeURIComponent(put));
    if (!file.startsWith(out)) return void res.writeHead(403).end();
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      if (!put.endsWith('/')) return void res.writeHead(301, { location: put + '/' + (query ? '?' + query : '') }).end();
      file = path.join(file, 'index.html');
    }
    if (!fs.existsSync(file)) return void res.writeHead(404).end();
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { base: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}

/** Открыть доску и дождаться холста. Возвращает страницу и сеанс CDP (для касаний). */
export async function openLab(browser, base, { w = 1024, h = 768, touch = true, query = '', dark = false } = {}) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, colorScheme: dark ? 'dark' : 'light' });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/lab/${query}`, { timeout: 120000 });
  await page.waitForSelector('.lab-canvas', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__lab);
  const cdp = await context.newCDPSession(page);
  return { page, cdp, context, errors };
}

/** Касания через CDP: настоящие pointer-события типа touch, в том числе несколько пальцев. */
export function touches(cdp) {
  const send = (type, pts) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: pts.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i, radiusX: 8, radiusY: 8, force: 0.5 })),
    });
  return {
    start: (pts) => send('touchStart', pts),
    move: (pts) => send('touchMove', pts),
    end: (pts = []) => send('touchEnd', pts),
    cancel: () => send('touchCancel', []),
  };
}

/** Доска для проверок: n штрихов разными кистями и несколько картинок. */
export function makeBoard(n, images = 5, seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const brushes = ['gel', 'gel', 'gel', 'gel', 'gel', 'gel', 'ballpoint', 'pencil', 'pencil', 'highlighter'];
  const colors = ['#162340', '#1f5fd0', '#dc2626', '#0a9a6e', '#7c4dcc'];
  const W = 2400;
  const H = 1600;
  const items = [];
  for (let k = 0; k < n; k++) {
    const pts = [];
    let x = 0;
    let y = 0;
    let a = rnd() * 6.28;
    for (let i = 0; i < 40; i++) {
      a += (rnd() - 0.5) * 1.2;
      x += Math.cos(a) * 5;
      y += Math.sin(a) * 5;
      pts.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, 0.5]);
    }
    const brush = brushes[k % brushes.length];
    items.push({
      id: 's' + k,
      type: 'stroke',
      x: (rnd() - 0.5) * W,
      y: (rnd() - 0.5) * H,
      rotation: 0,
      scale: 1,
      z: k + 1,
      locked: false,
      v: 1,
      props: { points: pts, color: colors[k % colors.length], width: 3, marker: false, brush, opacity: 1 },
    });
  }
  return { board: { schemaVersion: 1, title: 'Проверка', items, viewport: { x: 512, y: 384, zoom: 1 }, settings: { background: 'grid', snap: false, grid: 20 } }, images };
}

/** Загрузить доску в страницу (картинки рисуются на месте, чтобы не гонять мегабайты через CDP). */
export async function loadBoard(page, { board, images }) {
  await page.evaluate(
    ({ board, images }) => {
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 800;
      const g = c.getContext('2d');
      for (let i = 0; i < 4000; i++) {
        g.fillStyle = `hsl(${(i * 37) % 360} 70% ${40 + (i % 30)}%)`;
        g.fillRect((i * 97) % 1200, (i * 53) % 800, 30, 30);
      }
      const src = c.toDataURL('image/jpeg', 0.9);
      for (let i = 0; i < images; i++)
        board.items.push({ id: 'img' + i, type: 'image', x: -900 + i * 450, y: 0, rotation: 0, scale: 1, z: -10 + i, locked: false, v: 1, props: { src, w: 360, h: 240, cx: 0, cy: 0, cw: 1, ch: 1, cropping: false } });
      window.__lab.loadBoard(board);
    },
    { board, images },
  );
  await page.waitForTimeout(400);
}
