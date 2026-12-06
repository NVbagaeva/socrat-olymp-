#!/usr/bin/env node
/* scripts/check-lab-bank.mjs — «Задача из банка» на онлайн-доске (pnpm test:lab-bank).

   Запуск: сборка со входом (как для test:lab-collab — сеть подменяется):
     NEXT_PUBLIC_AUTH_ENABLED=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 \
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key pnpm build && pnpm test:lab-bank
   (или --base http://localhost:3000 для dev-сервера с теми же переменными).
   Без входа часть «вместе» пропускается.

   Проверяется:
     — банк доски — тот же, что у генератора: все номера с генератором,
       у каждого подтипа собирается задача (--vse: каждый подтип и источник);
     — окно выбора: номер → тип → список → «Вставить»; задача встаёт в
       видимую часть доски; несколько отмеченных — колонкой без наложений;
     — одна ссылка — одна задача: та же после перезагрузки (автосохранение);
     — отмена и повтор: вставка, «Заменить на похожую», удаление;
     — доступ правилом генератора: закрытый номер — с замком и ведёт на
       тарифы; открытый — одна пробная вставка; база — без ограничений;
       полный доступ — всё;
     — вместе: ученик видит ту же задачу с теми же числами; ответ и решение
       открывает только учитель, и тогда их видят все; подделанное
       учеником «ответ открыт» не принимается; поворот 3D и перенос доходят,
       повёрнутая учителем фигура у ученика оживает;
     — 3D-чертёж: по умолчанию картинка, «Вращать» оживляет, живой бывает
       одна фигура; 3D не поднялось — картинка с подписью;
     — окно на телефоне: шторка снизу, кнопки не меньше 44×44, без
       горизонтальной прокрутки (360, 390, 430, планшет). */
import path from 'node:path';
import { chromium, devices } from 'playwright';
import { APP, requireSrc } from './lib/load-ts.mjs';

const { BESPLATNO } = requireSrc('lib/tarify/config.ts');
import { bezBanneraCookie, DOSTUP_PROVERKA_KEY } from './lib/cookie-notice.mjs';
import { serve } from './lab/server.mjs';
import { realtimeMock } from './lab/realtime-mock.mjs';

const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? (process.argv[i + 1] ?? true) : def;
};
let base = arg('base', '');
let close = () => {};
if (!base) ({ base, close } = await serve(path.resolve(arg('out', path.join(APP, 'out')))));
const shots = arg('shots', '');

const browser = bezBanneraCookie(await chromium.launch());
const fails = [];
let passed = 0;
const ok = (cond, what) => {
  if (cond) passed++;
  else {
    fails.push(what);
    console.log('  ✗ ' + what);
  }
};
const errors = [];
const until = (p, fn, a, timeout = 15000) =>
  p.waitForFunction(fn, a, { timeout }).then(
    () => true,
    () => false,
  );

async function open({
  polnyy = true,
  room = '',
  host = false,
  viewport = { width: 1280, height: 860 },
  device = null,
  mock = null,
} = {}) {
  const context = await browser.newContext(device ?? { viewport });
  if (mock) await mock.attach(context);
  await context.addInitScript(
    ([k, on, r, h]) => {
      if (on) localStorage.setItem(k, 'true');
      else localStorage.removeItem(k);
      if (h) localStorage.setItem('lab:host:' + r, '{"all":"write","follow":false}');
    },
    [DOSTUP_PROVERKA_KEY, polnyy, room, host],
  );
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`${base}/lab/${room ? `?room=${room}` : ''}`, { timeout: 120000 });
  await page.waitForSelector('.lab-canvas', { timeout: 120000 });
  await page.waitForFunction(() => !!window.__lab && !!window.__labBank);
  return { page, context };
}
const tasks = (p) =>
  p.evaluate(() => window.__lab.getState().board.items.filter((i) => i.type === 'bankTask'));
const tekstZadachi = (p, i = 0) =>
  p.evaluate((i) => document.querySelectorAll('.lab-canvas .lab-bank__q')[i]?.textContent ?? '', i);
const zhdatZadachu = (p, n = 1) =>
  until(p, (n) => document.querySelectorAll('.lab-canvas .lab-bank__q').length >= n, n, 60000);
const ctxBtn = (p, name) =>
  p.locator('.lab-ctx .lab-chip, .lab-ctx button').filter({ hasText: name }).first();

/* Панель выделенного объекта может лечь поверх кнопки — сначала снять выделение. */
const otkrytOkno = async (page) => {
  await page.evaluate(() => window.__lab.select([]));
  await page.locator('.lab-bkk').first().click();
};
async function vybrat(page, { uroven = 'profil', nomer = '1' } = {}) {
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka', { timeout: 60000 });
  if (uroven === 'baza') await page.click('.lab-bk-segm button:has-text("База")');
  await page.click(`.lab-bk-plitka button[aria-label^="Задание ${nomer}."]`);
}
async function vybratTip(page) {
  await page.waitForSelector('.lab-bk-tema .lab-bk-chip', { timeout: 90000 });
  await page.locator('.lab-bk-tema .lab-bk-chip').first().click();
  await page.waitForSelector('.lab-bk-kartochka .lab-bank__q', { timeout: 90000 });
}

/* ── 1. Банк — тот же, что у генератора ─────────────────────────── */
console.log('• банк доски: номера и подтипы генератора');
{
  const { page, context } = await open();
  const kat = await page.evaluate(() => window.__labBank.katalog());
  ok(
    kat.filter((n) => n.uroven === 'profil').length >= 15,
    `номера профиля с генератором: ${kat.filter((n) => n.uroven === 'profil').length}`,
  );
  ok(
    kat.some((n) => n.uroven === 'baza'),
    'номера базы с генератором',
  );
  /* Номера экзамена без генератора — приглушённые, «появится позже» (п. 7 плана). */
  const ves = await page.evaluate(() => fetch('/lab/bank/katalog.json').then((r) => r.json()));
  const pozzhe = ves.filter((n) => n.pozzhe);
  ok(
    pozzhe.length > 0 && pozzhe.every((n) => !kat.some((k) => k.id === n.id)),
    `номера без генератора в каталоге отдельно: ${pozzhe.map((n) => n.nomer).join(', ')}`,
  );
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka');
  const plitki = page.locator('.lab-bk-plitka[data-pozzhe]');
  ok(
    (await plitki.count()) === pozzhe.length &&
      (await plitki.first().innerText()).includes('появится позже'),
    'в окне выбора они видны приглушёнными с подписью «появится позже»',
  );
  ok((await plitki.locator('button').count()) === 0, 'и их нельзя открыть');
  await page.keyboard.press('Escape');
  const vse = arg('vse', false);
  const res = await page.evaluate(async (vse) => {
    const B = window.__labBank;
    const out = [];
    for (const n of await B.katalog()) {
      const { config } = await B.istochnik(n.id);
      const subs = config.topics.flatMap((t) => t.subtypes.map((s) => ({ s, t })));
      const nado = vse ? subs : [subs[0], subs[Math.floor(subs.length / 2)], subs[subs.length - 1]];
      for (const { s, t } of nado) {
        const sources = vse
          ? config.sources.map((x) => x.id).filter((src) => (t.sources ?? [src]).includes(src))
          : [config.sources[0].id];
        for (const src of sources) {
          try {
            const z = await B.zadacha({
              n: n.id,
              t: s.id,
              s: src,
              l: [],
              seed: 'PRVK',
              k: 0,
              z: 0,
            });
            const z2 = await B.zadacha({
              n: n.id,
              t: s.id,
              s: src,
              l: [],
              seed: 'PRVK',
              k: 0,
              z: 0,
            });
            out.push({
              id: `${n.id}/${s.id}/${src}`,
              ok: z.questionHtml.length > 0,
              same: z.questionHtml === z2.questionHtml,
            });
          } catch (e) {
            out.push({
              id: `${n.id}/${s.id}/${src}`,
              ok: false,
              net: e.name === 'NetZadachi',
              err: String(e.message).slice(0, 100),
            });
          }
        }
      }
    }
    return out;
  }, vse);
  const plohie = res.filter((r) => !r.ok && !r.net);
  ok(
    plohie.length === 0,
    `задачи собираются (${res.length - plohie.length} из ${res.length})${
      plohie.length
        ? ': ' +
          plohie
            .slice(0, 5)
            .map((r) => r.id + ' ' + r.err)
            .join('; ')
        : ''
    }`,
  );
  const net = res.filter((r) => r.net);
  if (net.length)
    console.log(`    нет в источнике (как в генераторе): ${net.map((r) => r.id).join(', ')}`);
  ok(
    res.filter((r) => r.ok).every((r) => r.same),
    'одна ссылка — одна и та же задача',
  );
  await context.close();
}

/* ── 2. Вставка, колонка, отмена, замена, сохранение ────────────── */
console.log('• вставка из окна, колонка, отмена и повтор, замена, сохранение');
{
  const { page, context } = await open();
  await vybrat(page);
  await vybratTip(page);
  const prevyu = await page.locator('.lab-bk-kartochka .lab-bank__q').first().textContent();
  await page.locator('.lab-bk-kartochka button:has-text("Вставить")').first().click();
  ok(await zhdatZadachu(page), 'задача на доске');
  ok((await tekstZadachi(page)) === prevyu, 'на доске та же задача, что в предпросмотре');
  const vid = await page.evaluate(() => {
    const r = document.querySelector('.lab-canvas .lab-bank').getBoundingClientRect();
    const c = document.querySelector('.lab-canvas').getBoundingClientRect();
    return { top: r.top - c.top, left: r.left - c.left, right: c.right - r.right, h: c.height };
  });
  ok(
    vid.top > 40 && vid.top < vid.h * 0.6 && vid.left > 0 && vid.right > 0,
    `задача в видимой части доски (${JSON.stringify(vid)})`,
  );

  // Отмена и повтор вставки
  await page.evaluate(() => window.__lab.undo());
  ok((await tasks(page)).length === 0, 'отмена убирает вставку');
  await page.evaluate(() => window.__lab.redo());
  ok((await tasks(page)).length === 1, 'повтор возвращает её');
  ok(await zhdatZadachu(page), 'и она снова показана');

  // Замена на похожую — и отмена
  await page.evaluate((id) => window.__lab.select([id]), (await tasks(page))[0].id);
  ok(
    (await ctxBtn(page, 'Показать ответ').count()) === 1 &&
      (await ctxBtn(page, 'Подсказка').count()) === 0,
    'подсказки из куска решения нет: только своя у раздела, иначе кнопки нет',
  );
  const do1 = await tekstZadachi(page);
  await ctxBtn(page, 'Заменить на похожую').click();
  ok(
    await until(
      page,
      (t) => {
        const q = document.querySelector('.lab-canvas .lab-bank__q');
        return q && q.textContent !== t;
      },
      do1,
      30000,
    ),
    'замена: другая задача того же типа',
  );
  ok(
    (await tasks(page))[0].props.ref.z === 1,
    'замена — следующая замена той же позиции генератора',
  );
  await page.evaluate(() => window.__lab.undo());
  ok(
    await until(
      page,
      (t) => document.querySelector('.lab-canvas .lab-bank__q')?.textContent === t,
      do1,
      30000,
    ),
    'отмена замены возвращает прежнюю задачу',
  );

  // Удаление — и отмена
  await page.evaluate(() => window.__lab.deleteSelection());
  ok((await tasks(page)).length === 0, 'удаление');
  await page.evaluate(() => window.__lab.undo());
  ok((await tasks(page)).length === 1, 'отмена удаления');

  // Несколько отмеченных — колонкой
  await vybrat(page);
  await vybratTip(page);
  for (let i = 0; i < 3; i++) await page.locator('.lab-bk-otmetka input').nth(i).check();
  await page.click('button:has-text("Вставить отмеченные: 3")');
  ok(await zhdatZadachu(page, 4), 'три отмеченные задачи на доске');
  await page.waitForTimeout(3500);
  const kolonka = await page.evaluate(() => {
    const it = window.__lab
      .getState()
      .board.items.filter((i) => i.type === 'bankTask')
      .slice(-3);
    return it.map((i) => ({ x: i.x, top: i.y, bottom: i.y + i.props.h }));
  });
  ok(
    kolonka.every((k) => k.x === kolonka[0].x),
    'колонка: задачи одна под другой',
  );
  ok(
    kolonka.every((k, i) => i === 0 || k.top - kolonka[i - 1].bottom >= 200),
    `под каждой — место для решения (${kolonka.map((k) => Math.round(k.top)).join(', ')})`,
  );
  await page.evaluate(() => window.__lab.undo());
  ok((await tasks(page)).length === 1, 'отмена убирает всю колонку одним шагом');

  // Закрепить, без чертежа, дублировать
  await page.evaluate((id) => window.__lab.select([id]), (await tasks(page))[0].id);
  await page.evaluate(() => window.__lab.toggleLock());
  ok((await tasks(page))[0].locked, 'задачу можно закрепить');
  await page.evaluate(() => window.__lab.toggleLock());
  await page.evaluate(() => window.__lab.duplicate());
  ok((await tasks(page)).length === 2, 'задачу можно дублировать');
  const [t0, t1] = await tasks(page);
  ok(JSON.stringify(t0.props.ref) === JSON.stringify(t1.props.ref), 'копия — та же задача');

  // Сохранение: перезагрузка — те же задачи
  const doPerezagruzki = await tekstZadachi(page);
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForFunction(() => !!window.__lab);
  ok(await zhdatZadachu(page, 2), 'после перезагрузки задачи на месте');
  ok((await tekstZadachi(page)) === doPerezagruzki, 'и это те же задачи, с теми же числами');
  await context.close();
}

/* ── 2б. 3D-чертёж: картинка, «Вращать», живая одна ─────────────── */
console.log('• 3D-чертёж задачи: картинка по умолчанию, живая одна');
{
  const { page, context } = await open();
  await vybrat(page, { nomer: '3' });
  await vybratTip(page);
  for (let i = 0; i < 2; i++) await page.locator('.lab-bk-otmetka input').nth(i).check();
  await page.click('button:has-text("Вставить отмеченные: 2")');
  ok(await zhdatZadachu(page, 2), 'две задачи со стереометрией на доске');
  const figury = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.lab-canvas .lab-bank__fig--3d')].map((f) => ({
        kartinka: f.hasAttribute('data-kartinka'),
        svg: !!f.querySelector('svg'),
      })),
    );
  const zhivyh = () => page.evaluate(() => document.querySelectorAll('.lab-canvas .vr').length);
  const f0 = await figury();
  ok(f0.length === 2, `у обеих задач 3D-чертёж (${f0.length})`);
  ok(
    f0.every((f) => f.kartinka && f.svg) && (await zhivyh()) === 0,
    'по умолчанию — картинка чертежа, живых нет',
  );
  const vrashchat = page.locator('.lab-canvas .lab-bank button:has-text("Вращать")');
  /* Колонка задач выше экрана, доску Playwright не прокручивает — жмём в странице */
  const nazhat = (l) => l.evaluate((b) => b.click());
  ok((await vrashchat.count()) === 2, 'у каждой картинки — «Вращать»');
  await nazhat(vrashchat.first());
  ok(
    await until(page, () => document.querySelectorAll('.lab-canvas .vr').length === 1),
    '«Вращать» оживляет фигуру',
  );
  let f = await figury();
  ok(!f[0].kartinka && f[1].kartinka, 'ожила та, что нажали; вторая — картинка');
  ok((await vrashchat.count()) === 1, 'у живой кнопки «Вращать» нет');
  await nazhat(vrashchat.first());
  ok(
    await until(page, () => {
      const v = [...document.querySelectorAll('.lab-canvas .lab-bank__fig--3d')];
      return v[1] && !v[1].hasAttribute('data-kartinka') && v[0].hasAttribute('data-kartinka');
    }),
    'оживили вторую — первая снова картинка',
  );
  ok((await zhivyh()) === 1, 'живая фигура одна');
  // Ракурс повернули у всех (так приходит поворот учителя) — фигура оживает
  const id0 = (await tasks(page))[0].id;
  await page.evaluate((id) => window.__lab.updateProps(id, { az: 50, el: 30 }, false), id0);
  ok(
    await until(page, () => {
      const v = [...document.querySelectorAll('.lab-canvas .lab-bank__fig--3d')];
      return v[0] && !v[0].hasAttribute('data-kartinka') && v[1].hasAttribute('data-kartinka');
    }),
    'фигура, которую повернули у всех, оживает сама',
  );
  // Удалили живую — ничего живого не осталось
  await page.evaluate((id) => window.__lab.removeItems([id]), id0);
  ok(
    await until(page, () => document.querySelectorAll('.lab-canvas .vr').length === 0),
    'живую фигуру убрали с доски — живых нет',
  );
  await context.close();
}
{
  /* Данные фигуры не разобрались — картинка остаётся, с подписью. (Кусок
     кода не приехал — Next сам перезагружает страницу, проверять нечего.) */
  const { page, context } = await open();
  await vybrat(page, { nomer: '3' });
  await vybratTip(page);
  await page.locator('.lab-bk-kartochka button:has-text("Вставить")').first().click();
  ok(await zhdatZadachu(page), 'задача со стереометрией на доске');
  const errDo = errors.length;
  await page.evaluate(() => {
    const parse = JSON.parse;
    JSON.parse = (t, ...r) => {
      if (typeof t === 'string' && /^\{"(m|sc)"/.test(t)) throw new SyntaxError('битые данные 3D');
      return parse(t, ...r);
    };
  });
  await page
    .locator('.lab-canvas .lab-bank button:has-text("Вращать")')
    .first()
    .evaluate((b) => b.click());
  ok(
    await until(page, () =>
      /Вращение недоступно на этом устройстве/.test(
        document.querySelector('.lab-canvas .lab-bank__net-3d')?.textContent ?? '',
      ),
    ),
    '3D не поднялось — подпись «вращение недоступно на этом устройстве»',
  );
  ok(
    await page.evaluate(() => !!document.querySelector('.lab-canvas .lab-bank__fig--3d svg')),
    'и картинка чертежа на месте',
  );
  errors.length = errDo;
  await context.close();
}

/* ── 3. Доступ — правилом генератора ────────────────────────────── */
console.log('• доступ без тарифа');
{
  const { page, context } = await open({ polnyy: false });
  await page.evaluate(() => localStorage.removeItem('budetege:generator:probnye'));
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka');
  const kat = await page.evaluate(() => window.__labBank.katalog());
  /* Правило доски (docs/math-lab/BANK-NA-DOSKE.md, п. 1): бесплатные номера
     и база — без ограничений; платные без тарифа — замок, и пробная
     генерация генератора при этом не тратится. */
  const besplatnye = BESPLATNO.generatorNomera;
  const platnye = kat.filter((n) => n.uroven === 'profil' && !besplatnye.includes(n.scope));
  ok(
    platnye.length > 0 &&
      (await page.locator('.lab-bk-plitka[data-zakryt]').count()) === platnye.length,
    'без тарифа платные номера профиля сразу с замком',
  );
  const platnyy = platnye[0];
  await page.click(`.lab-bk-plitka button[aria-label^="Задание ${platnyy.nomer}."]`);
  const tarif = page.locator('.lab-bk-zamok a');
  ok(
    (await tarif.getAttribute('href'))?.includes('/tarify/'),
    'закрытый номер ведёт на страницу тарифов',
  );
  ok(
    (await page.locator('.lab-bk-kartochka button:has-text("Вставить")').count()) === 0,
    'у закрытого номера нечего вставить',
  );
  ok(
    await page.evaluate((scope) => {
      const raw = localStorage.getItem('budetege:generator:probnye');
      const v = raw ? JSON.parse(raw) : {};
      return !v || v[scope] === undefined || v[scope] === 0;
    }, platnyy.scope),
    'пробная генерация генератора не потрачена',
  );
  await page.click('.lab-bk-nazad');
  // Бесплатный номер — без счётчика: после вставки не закрывается
  const besplatnyy = kat.find((n) => n.uroven === 'profil' && besplatnye.includes(n.scope));
  await page.click(`.lab-bk-plitka button[aria-label^="Задание ${besplatnyy.nomer}."]`);
  await vybratTip(page);
  await page.locator('.lab-bk-kartochka button:has-text("Вставить")').first().click();
  ok(await zhdatZadachu(page), 'бесплатный номер: вставка работает');
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka');
  ok(
    (await page
      .locator(`.lab-bk-plitka[data-zakryt] button[aria-label^="Задание ${besplatnyy.nomer}."]`)
      .count()) === 0,
    'бесплатный номер после вставки открыт',
  );
  await page.click(`.lab-bk-plitka button[aria-label^="Задание ${besplatnyy.nomer}."]`);
  await vybratTip(page);
  await page.locator('.lab-bk-kartochka button:has-text("Вставить")').first().click();
  ok(await zhdatZadachu(page, 2), 'бесплатный номер: вставок сколько угодно');
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka');
  // База — открыта без счётчика
  await page.click('.lab-bk-segm button:has-text("База")');
  ok((await page.locator('.lab-bk-plitka[data-zakryt]').count()) === 0, 'база открыта целиком');
  await page.keyboard.press('Escape');
  // Замена на закрытом — не меняет задачу
  await page.evaluate((id) => window.__lab.select([id]), (await tasks(page))[0].id);
  ok(
    (await ctxBtn(page, 'Заменить на похожую').count()) === 1,
    'замена у бесплатного номера — без ограничений',
  );
  await context.close();
}
{
  const { page, context } = await open({ polnyy: true });
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka');
  ok(
    (await page.locator('.lab-bk-plitka[data-zakryt]').count()) === 0,
    'полный доступ: открыто всё',
  );
  await context.close();
}

/* ── 4. Вместе: учитель и ученик ────────────────────────────────── */
console.log('• вместе: учитель вставляет, ученик видит');
{
  const mock = realtimeMock();
  const ROOM = 'bank' + Date.now().toString(36);
  const t = await open({ room: ROOM, host: true, mock });
  const naSvyazi = await until(
    t.page,
    () => document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 1'),
    null,
    8000,
  );
  if (!naSvyazi) {
    console.log('  совместной работы на этой сборке нет (сборка без входа) — часть пропущена');
  } else {
    const u = await open({ room: ROOM, polnyy: false, mock });
    ok(
      await until(u.page, () =>
        document.querySelector('.lab-collab-badge')?.textContent.includes('Вместе: 2'),
      ),
      'оба в комнате',
    );
    ok(
      await t.page.evaluate(() => {
        const a = document.querySelector('.lab-bkk')?.getBoundingClientRect();
        const b = document.querySelector('.lab-collab-badge')?.getBoundingClientRect();
        return !!a && !!b && (a.top >= b.bottom || a.bottom <= b.top || a.left >= b.right || a.right <= b.left);
      }),
      'кнопка банка не под строкой «Вместе: 2» — её можно нажать',
    );
    await vybrat(t.page, { nomer: '3' });
    await vybratTip(t.page);
    await t.page.locator('.lab-bk-kartochka button:has-text("Вставить")').first().click();
    ok(await zhdatZadachu(t.page), 'учитель вставил задачу');
    ok(await zhdatZadachu(u.page), 'ученик сразу её видит');
    ok((await tekstZadachi(t.page)) === (await tekstZadachi(u.page)), 'с теми же числами');
    const id = (await tasks(t.page))[0].id;

    // Ученик: в меню нет ответа и решения
    await u.page.evaluate((id) => window.__lab.select([id]), id);
    await u.page.waitForSelector('.lab-ctx');
    ok((await ctxBtn(u.page, 'Показать ответ').count()) === 0, 'у ученика нет «Показать ответ»');
    ok((await ctxBtn(u.page, 'Решение').count()) === 0, 'у ученика нет «Решение по шагам»');
    // Подделка: ученик сам ставит «ответ открыт»
    await u.page.evaluate((id) => window.__lab.updateProps(id, { otvet: true, shagov: 3 }), id);
    await t.page.waitForTimeout(1200);
    ok(
      !(await tasks(t.page))[0].props.otvet,
      'подделанное учеником «ответ открыт» учитель не принимает',
    );
    await u.page.evaluate(
      (id) => window.__lab.updateProps(id, { otvet: false, shagov: 0 }, false),
      id,
    );

    // Учитель открывает ответ и шаги решения
    await t.page.evaluate((id) => window.__lab.select([id]), id);
    await ctxBtn(t.page, 'Показать ответ').click();
    ok(
      await until(u.page, () => !!document.querySelector('.lab-canvas .lab-bank__otvet')),
      'учитель открыл ответ — ученик видит',
    );
    await ctxBtn(t.page, 'Решение').click();
    ok(
      await until(
        u.page,
        () => document.querySelectorAll('.lab-canvas .lab-bank__shagi > li').length === 1,
      ),
      'первый шаг решения — у ученика',
    );
    const vsego = await t.page.evaluate(
      () => document.querySelector('.lab-bank__reshenie .lab-bank__metka').textContent,
    );
    if (/из [2-9]/.test(vsego)) {
      await ctxBtn(t.page, 'Следующий шаг').click();
      ok(
        await until(
          u.page,
          () => document.querySelectorAll('.lab-canvas .lab-bank__shagi > li').length === 2,
        ),
        'следующий шаг — по одному',
      );
    }
    if (shots) {
      await t.page.screenshot({ path: `${shots}/vmeste-uchitel.png` });
      await u.page.screenshot({ path: `${shots}/vmeste-uchenik.png` });
    }
    // Поворот 3D и перенос
    await t.page.evaluate((id) => window.__lab.updateProps(id, { az: 63, el: 41 }, false), id);
    ok(
      await until(
        u.page,
        (id) => {
          const i = window.__lab.getState().board.items.find((x) => x.id === id);
          return i?.props.az === 63 && i?.props.el === 41;
        },
        id,
      ),
      'поворот фигуры дошёл до ученика',
    );
    ok(
      await until(u.page, () => {
        const f = document.querySelector('.lab-canvas .lab-bank__fig--3d');
        return f && !f.hasAttribute('data-kartinka') && !!document.querySelector('.lab-canvas .vr');
      }),
      'у ученика повёрнутая учителем фигура ожила — поворот виден',
    );
    await t.page.evaluate((id) => window.__lab.updateItem(id, { x: 333 }), id);
    ok(
      await until(
        u.page,
        (id) => window.__lab.getState().board.items.find((x) => x.id === id)?.x === 333,
        id,
      ),
      'перенос дошёл до ученика',
    );
    await u.context.close();
  }
  await t.context.close();
}

/* ── 5. Окно на телефоне и планшете ─────────────────────────────── */
console.log('• окно выбора на телефоне и планшете');
for (const [name, opts] of [
  [
    '360',
    { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  ],
  ['390', devices['iPhone 13']],
  ['430', devices['iPhone 14 Pro Max']],
  ['планшет', devices['iPad (gen 7)']],
]) {
  const { page, context } = await open({ device: opts });
  await otkrytOkno(page);
  await page.waitForSelector('.lab-bk-plitka');
  const sheet = await page.evaluate(() => {
    const d = document.querySelector('.lab-bk').getBoundingClientRect();
    return {
      bottom: Math.round(window.innerHeight - d.bottom),
      w: Math.round(d.width),
      vw: window.innerWidth,
      scroll:
        document.querySelector('.lab-bk__body').scrollWidth >
        document.querySelector('.lab-bk__body').clientWidth,
    };
  });
  if (name !== 'планшет')
    ok(
      sheet.bottom <= 1 && sheet.w === sheet.vw,
      `${name}: шторка снизу во всю ширину (${JSON.stringify(sheet)})`,
    );
  ok(!sheet.scroll, `${name}: без горизонтальной прокрутки`);
  if (shots) await page.screenshot({ path: `${shots}/okno-${name}-nomera.png` });
  await page.click('.lab-bk-plitka button[aria-label^="Задание 1."]');
  await vybratTip(page);
  if (shots) await page.screenshot({ path: `${shots}/okno-${name}-spisok.png` });
  const melkie = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        '.lab-bk button, .lab-bk .lab-bk-otmetka, .lab-bk input[type=search]',
      ),
    ]
      .filter((b) => b.offsetParent !== null)
      .map((b) => {
        const r = b.getBoundingClientRect();
        return {
          t: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 20),
          w: Math.round(r.width),
          h: Math.round(r.height),
        };
      })
      .filter((r) => r.w < 44 || r.h < 44),
  );
  ok(
    melkie.length === 0,
    `${name}: кнопки не меньше 44×44 ${melkie.length ? JSON.stringify(melkie.slice(0, 5)) : ''}`,
  );
  const nalozhenie = await page.evaluate(() => {
    const k = [...document.querySelectorAll('.lab-bk-kartochka__knopki')][0];
    const bs = [...k.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
    return bs.some((a, i) =>
      bs.some(
        (b, j) =>
          i < j &&
          a.left < b.right - 1 &&
          b.left < a.right - 1 &&
          a.top < b.bottom - 1 &&
          b.top < a.bottom - 1,
      ),
    );
  });
  ok(!nalozhenie, `${name}: кнопки карточки не наезжают друг на друга`);
  await page.locator('.lab-bk-kartochka button:has-text("Вставить")').first().click();
  ok(await zhdatZadachu(page), `${name}: вставка с телефона`);
  await page.waitForTimeout(600);
  if (shots) await page.screenshot({ path: `${shots}/doska-${name}.png` });
  await context.close();
}

await browser.close();
close();
const real = errors.filter((e) => !/ResizeObserver loop/.test(e));
ok(
  real.length === 0,
  `ошибок на странице нет${real.length ? ': ' + real.slice(0, 3).join(' | ') : ''}`,
);
console.log(`\n${passed} проверок прошло, ${fails.length} — нет`);
if (fails.length) {
  fails.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
