/* Покадровая запись прохода по сайту: 1440×900, DPR 2, 60 кадров/с.
   Время страницы виртуальное (page.clock + ручной шаг Web Animations),
   поэтому каждый кадр — ровно 1/60 с, без рывков, как бы медленно ни
   рисовал браузер. Курсор — свой слой поверх страницы, движется по
   плавным кривым; реальная мышь Playwright идёт за ним (наведение, drag).
   Запуск: node record.mjs [номер сцены …]  → frames/<сцена>/00000.jpg  */
import fs from 'node:fs';
import { open, ready, BASE, makeCtx } from './lib.mjs';

const FPS = 60, DT = 1000 / FPS;
const only = process.argv.slice(2);
const OUT = 'frames';

const CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="26" height="34" viewBox="0 0 26 34"><path d="M2 2 L2 27 L8.5 21 L13 31.5 L17.5 29.5 L13 19.5 L22 19.5 Z" fill="#111" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // ease-in-out cubic
const easeSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

class Rec {
  constructor(page, cdp, dir) {
    this.p = page; this.cdp = cdp; this.dir = dir; this.n = 0;
    this.cx = 1500; this.cy = 950; this.down = false; this.press = 0; this.visible = true;
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  }
  async start(cx, cy) {
    this.cx = cx; this.cy = cy;
    await this.p.evaluate((svg) => {
      document.documentElement.style.scrollBehavior = 'auto';
      const st = document.createElement('style');
      st.textContent = 'html,body{scroll-behavior:auto!important} .help-fab{display:none!important}';
      document.head.appendChild(st);
      const c = document.createElement('div');
      c.id = '__cur';
      c.innerHTML = svg;
      Object.assign(c.style, { position: 'fixed', left: '0', top: '0', zIndex: 2147483647, pointerEvents: 'none', transformOrigin: '2px 2px', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.25))' });
      document.body.appendChild(c);
      window.__step = (dt, x, y, s, vis) => {
        for (const a of document.getAnimations()) {
          if (!a.__v) { a.__v = 1; try { a.pause(); } catch {} }
          try { a.currentTime = (a.currentTime || 0) + dt; } catch {}
        }
        const el = document.getElementById('__cur');
        el.style.transform = `translate(${x - 2}px,${y - 2}px) scale(${s})`;
        el.style.opacity = vis ? '1' : '0';
      };
    }, CURSOR_SVG);
    await this.p.mouse.move(cx, cy);
    await this.p.clock.install();
    await this.p.clock.pauseAt(Date.now() + 1000);
  }
  async frame(fn) {
    if (fn) await fn();
    await this.p.clock.runFor(DT);
    const s = 1 - 0.18 * Math.sin(Math.min(1, this.press) * Math.PI);
    if (this.press > 0) this.press = Math.min(1, this.press + 1 / 12), this.press >= 1 && (this.press = 0);
    await this.p.evaluate(([dt, x, y, s, v]) => window.__step(dt, x, y, s, v), [DT, this.cx, this.cy, s, this.visible]);
    await this.p.screenshot({ path: `${this.dir}/${String(this.n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93, scale: 'device', caret: 'initial' });
  }
  async hold(sec) { for (let i = 0; i < Math.round(sec * FPS); i++) await this.frame(); }
  /* Курсор к точке по дуге, ease-in-out. */
  async move(x, y, sec = 0.8) {
    const x0 = this.cx, y0 = this.cy, N = Math.round(sec * FPS);
    const mx = (x0 + x) / 2 + (y - y0) * 0.12, my = (y0 + y) / 2 - (x - x0) * 0.12;
    for (let i = 1; i <= N; i++) {
      const t = ease(i / N), u = 1 - t;
      this.cx = u * u * x0 + 2 * u * t * mx + t * t * x; this.cy = u * u * y0 + 2 * u * t * my + t * t * y;
      await this.frame(() => this.p.mouse.move(this.cx, this.cy));
    }
  }
  async click(sec = 0.25) {
    this.press = 1 / 12;
    await this.frame(async () => { await this.p.mouse.down(); await this.p.mouse.up(); });
    await this.hold(sec);
  }
  /* Перетаскивание: path(t) → смещение от точки начала, t∈[0,1]. */
  async drag(sec, path) {
    const x0 = this.cx, y0 = this.cy, N = Math.round(sec * FPS);
    await this.frame(() => this.p.mouse.down());
    for (let i = 1; i <= N; i++) {
      const [dx, dy] = path(i / N);
      this.cx = x0 + dx; this.cy = y0 + dy;
      await this.frame(() => this.p.mouse.move(this.cx, this.cy));
    }
    await this.frame(() => this.p.mouse.up());
  }
  async scrollY() { return this.p.evaluate(() => scrollY); }
  async scrollTo(y, sec, curve = ease) {
    const y0 = await this.scrollY(), N = Math.round(sec * FPS);
    for (let i = 1; i <= N; i++) {
      const v = y0 + (y - y0) * curve(i / N);
      await this.frame(() => this.p.evaluate((v) => window.scrollTo(0, v), v));
    }
  }
  async type(sel, text, perChar = 0.12) {
    for (const ch of text) { await this.frame(() => this.p.type(sel, ch)); await this.hold(perChar); }
  }
}

/* Подготовка сцены: страница, прогрев (проскроллить всё, что покажем,
   чтобы ленивые картинки, KaTeX и чертежи успели загрузиться). */
async function prep(p, url, warmTo = 0, scrollTop = 0) {
  await p.goto(BASE + url);
  await ready(p);
  for (let y = 0; y <= warmTo; y += 450) { await p.evaluate((y) => scrollTo(0, y), y); await p.waitForTimeout(250); }
  await p.evaluate((y) => scrollTo(0, y), scrollTop);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(1500);
}
const box = async (loc) => { const b = await loc.first().boundingBox(); return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, top: b.y, b }; };
const docY = async (p, loc) => (await loc.first().evaluate((e) => e.getBoundingClientRect().top + scrollY));

const SCENES = {
  /* 1. Главная: попугай на кристалле, пауза, поворот перетаскиванием. */
  async s1(p, r) {
    await prep(p, '/');
    await r.start(1240, 640);
    await r.hold(1.0);
    await r.move(1105, 360, 0.9);
    await r.drag(2.4, (t) => [-260 * Math.sin(Math.PI * easeSine(t)) * 0.9 + 60 * easeSine(t), 18 * Math.sin(2 * Math.PI * t)]);
    await r.move(1180, 470, 0.5);
    await r.hold(0.5);
  },
  /* 2. Скролл главной до генератора и тренажёра с остановками. */
  async s2(p, r) {
    await prep(p, '/', 3200);
    const g = await docY(p, p.getByText('Генератор', { exact: false }).filter({ hasText: 'рабочих листов' }));
    const t = await docY(p, p.getByText('который', { exact: false }).filter({ hasText: 'Тренажёр' }));
    await r.start(1180, 560);
    await r.hold(0.3);
    await r.scrollTo(g - 260, 1.9);
    await r.hold(0.7);
    await r.scrollTo(t - 300, 1.6);
    await r.move(1000, 640, 0.6);
    await r.hold(0.4);
  },
  /* 3. Задание №3: 3D-фигура вращается. */
  async s3(p, r) {
    await prep(p, '/zadaniya/stereometriya/', 2400, 0);
    const y = await docY(p, p.getByText('Что нужно знать'));
    await p.evaluate((y) => scrollTo(0, y), y - 190);
    await p.waitForTimeout(1200);
    const cards = await p.evaluate(() => [...document.querySelectorAll('main svg')].map((s) => { const b = s.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }).filter((a) => a[2] > 150 && a[3] > 120 && a[1] > 150 && a[1] < 700));
    const [x, yy, w, h] = cards[0] || [520, 360, 300, 260];
    await r.start(900, 820);
    await r.hold(0.3);
    await r.move(x + w * 0.45, yy + h * 0.5, 0.8);
    await r.drag(3.3, (t) => [300 * Math.sin(Math.PI * easeSine(t)) - 60 * easeSine(t), -60 * Math.sin(Math.PI * easeSine(t))]);
    await r.move(x + w * 0.9, yy + h * 1.15, 0.5);
    await r.hold(0.2);
  },
  /* 4. Теория: цветные карточки и формулы. */
  async s4(p, r) {
    await prep(p, '/zadaniya/stereometriya/teoriya/', 4200);
    const a = await docY(p, p.getByText('Идея метода').first());
    const b = await docY(p, p.getByText('Важно').first());
    await p.evaluate((y) => scrollTo(0, y), a - 250);
    await p.waitForTimeout(800);
    await r.start(1250, 700);
    await r.hold(0.4);
    const y0 = await r.scrollY();
    await r.scrollTo(y0 + 760, 1.9);
    await r.hold(0.5);
    await r.scrollTo(y0 + 1520, 1.9);
    await r.hold(0.4);
  },
  /* 5. Тренажёр: подсказка-вопрос, ввод ответа, проверка. */
  async s5(p, r) {
    await prep(p, '/zadaniya/stereometriya/trenazher/');
    await p.getByText('Все типы вперемешку').click();
    await p.waitForTimeout(2500);
    await p.evaluate(() => scrollTo(0, 380));
    await p.waitForTimeout(800);
    await r.start(1200, 380);
    await r.hold(0.4);
    const h = await box(p.locator('.trn-podskazka-knopka'));
    await r.move(h.x, h.y, 0.8);
    await r.click(0.9);
    const inp = await box(p.getByPlaceholder('Число'));
    await r.move(inp.b.x + 60, inp.y, 0.7);
    await r.click(0.15);
    await r.type('input[placeholder="Число"]', '9');
    const chk = await box(p.getByRole('button', { name: 'Проверить' }));
    await r.move(chk.x, chk.y, 0.6);
    await r.click(1.3);
  },
  /* 6. Собрать вариант: плитки, «Сформировать», лист ученика. */
  async s6(p, r) {
    await prep(p, '/variant/', 1400);
    const sostav = await docY(p, p.getByText('Состав').first());
    await p.evaluate((y) => scrollTo(0, y), sostav - 300);
    await p.waitForTimeout(800);
    await r.start(1250, 820);
    await r.hold(0.3);
    const tb = await p.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.children.length === 0 && /^Вероятность:/.test(e.textContent.trim())).map((e) => e.getBoundingClientRect()).filter((r) => r.x > 400 && r.y > 0 && r.y < 900).map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })));
    const [t4, t5] = tb;
    await r.move(t4.x, t4.y - 18, 0.7); await r.click(0.3);
    await r.move(t5.x, t5.y - 18, 0.45); await r.click(0.35);
    const f = await box(p.getByRole('button', { name: 'Сформировать' }));
    await r.move(f.x, f.y, 0.6); await r.click(0.9);
    const prev = await docY(p, p.getByText('Предпросмотр листа ученика'));
    await r.scrollTo(prev - 90, 1.7);
    await r.hold(0.3);
  },
  /* 6б. Лист учителя. */
  async s6b(p, r) {
    await prep(p, '/variant/');
    await p.getByRole('button', { name: 'Сформировать' }).click();
    await p.waitForTimeout(2500);
    const kod = await p.evaluate(() => (document.body.innerText.match(/[0-9A-Z]{4}-[0-9A-Z]{5}-[0-9A-Z]{2}/) || [])[0]);
    await prep(p, `/variant/pechat/?list=uchitel&kod=${kod}`, 1400, 90);
    await r.start(1150, 720);
    await r.hold(0.4);
    await r.scrollTo(520, 1.6);
    await r.hold(0.3);
  },
  /* 7. Варианты повышенной сложности: 36 вариантов. */
  async s7(p, r) {
    await prep(p, '/povyshennye/', 4000, 0);
    const v1 = 340;
    await p.evaluate((y) => scrollTo(0, y), v1);
    await p.waitForTimeout(800);
    await r.start(1250, 640);
    await r.hold(0.3);
    const max = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await r.scrollTo(Math.min(max, v1 + 2600), 3.6, easeSine);
    await r.hold(0.3);
  },
  /* 8. Возврат на главную, пауза на заголовке (под отъезд камеры). */
  async s8(p, r) {
    await prep(p, '/');
    await r.start(1240, 640);
    await r.move(1300, 760, 1.2);
    r.visible = true;
    await r.hold(3.6);
  },
};

const { b } = await open(2);
for (const [name, fn] of Object.entries(SCENES)) {
  if (only.length && !only.includes(name)) continue;
  const t0 = Date.now();
  const { ctx } = await (async () => ({ ctx: await makeCtx(b) }))();
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  const r = new Rec(page, cdp, `${OUT}/${name}`);
  try { await fn(page, r); } catch (e) { console.error(name, 'ERROR', e.message); }
  console.log(name, r.n, 'кадров', ((Date.now() - t0) / 1000).toFixed(0) + ' с');
  await ctx.close();
}
await b.close();
