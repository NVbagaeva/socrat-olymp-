#!/usr/bin/env node
/* scripts/check-auth.mjs — вход, регистрация и кабинет в браузере.

   Запуск после pnpm build:
     node scripts/check-auth.mjs [папка-для-снимков]      сборка со входом
     node scripts/check-auth.mjs --no-header               вход есть, кнопки в шапке нет
     node scripts/check-auth.mjs --disabled                сборка без входа
     node scripts/check-auth.mjs --gallery <папка>         только снимки ключевых экранов
     node scripts/check-auth.mjs --tema-kabinety [папка]   тёмная тема входа и кабинетов:
                                                           контраст axe и снимки светлая/тёмная
     NEXT_PUBLIC_ZHURNAL=1 node scripts/check-auth.mjs --zhurnal [папка]
                                                           только журнал решения задач
     NEXT_PUBLIC_PAYMENTS_ENABLED=1 node scripts/check-auth.mjs --oplata [папка]
                                                           только тарифы, оплата, лимиты и
                                                           плашка «Подарок от учителя»

   Служба входа (Supabase: GoTrue и PostgREST) здесь не настоящая, а
   мок внутри Playwright: все запросы к адресу проекта перехватываются
   и отвечают так, как отвечает сервис. Письма складываются в ящик
   мока, ссылки из них открываются в том же браузере. Так сценарий
   идёт без сети и без секретов и одинаково в CI и на машине.

   Сборку со входом собирают с переменными:
     NEXT_PUBLIC_AUTH_ENABLED=1
     NEXT_PUBLIC_AUTH_IN_HEADER=1   (для --no-header — без неё)
     NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
     NEXT_PUBLIC_SUPABASE_ANON_KEY=mock-anon-key

   Сценарии (сборка со входом и кнопкой в шапке, NEXT_PUBLIC_AUTH_IN_HEADER=1):
     • шапка на 1440: «Войти» — вторичная таблетка со словом, без
       значка, «Начать бесплатно» — основная и ведёт на регистрацию
       (регистрация открыта, REGISTRATION_OPEN); на 320,
       375, 390 и 430 в шапке знак с названием, «Войти» словом и
       бургер (оба не меньше 44×44, ничего не налезает), «Начать
       бесплатно» нет в шапке и есть на первом экране под лидом;
       горизонтальной прокрутки нет; на прокрутке шапка ниже, а
       содержимое под ней не сдвигается; в меню телефона тоже «Войти»;
     • после входа на 320 и 375: кружок с инициалами 44×44 вместо
       «Войти»; меню аккаунта с клавиатуры (фокус, стрелки, Esc
       возвращает фокус) и закрывается нажатием вне меню;
     • регистрация в один экран (docs/registraciya.md): почта, пароль,
       роль, две галочки — документы и 14+; ни имени, ни года рождения,
       ни почты родителя; без галочек запрос не уходит;
     • регистрация чужой почтой → «Регистрация пока по приглашению»,
       ошибок в консоли нет;
     • опечатка в домене (gmial.com) → подсказка, запрос не уходит;
       заполненное скрытое поле → аккаунт не создан; gmail.com →
       аккаунт создан, сразу «Что делать первым», плашка «Подтвердите
       почту» и повторное письмо; оплата без подтверждения — неактивна;
     • регистрация разрешённой почтой → сразу внутри → письмо → ссылка
       → подтверждение → кабинет; в шапке кружок с инициалами;
     • кабинет репетитора: «Мои классы», «Домашние задания», коды
       комплектов; вкладка «Профиль»: имя, почта, роль (не меняется),
       согласие, выгрузка данных;
     • «Перенести ваш прогресс с этого устройства в кабинет?»: «Да» →
       ключи №8 в аккаунте, второй раз не спрашивает; «Нет» → ничего;
     • кабинет ученика: «Прогресс», «Мои ошибки», «Отложенные»,
       «Домашние задания» — пустые состояния; класс от репетитора;
     • выход из меню шапки; неверный пароль; вход без подтверждения
       почты проходит — в кабинете плашка «Подтвердите почту»;
     • «Запомнить меня» выключено → сессия в sessionStorage;
     • сброс пароля: письмо → новый пароль → вход новым паролем;
     • два устройства: тренировка №8, начатая на компьютере, продолжается
       на телефоне с той же задачи; решённое и закладка видны в кабинете;
     • классы и ДЗ №8 (этап 3): репетитор создаёт класс и получает код,
       ученик вступает по ссылке (код помнится до входа) и по коду,
       неверный код — понятный отказ; псевдоним ученика; выдача ДЗ из
       формы с типами; ученик решает: дробь с верным значением и «5 см» —
       подсказки без траты попытки, попытки считает база, решение сразу
       после ответа, «Показать решение», «Сдать»; таблица результатов,
       что вводил ученик, комментарий к задаче, сводка по типам, работа
       над ошибками; ученику форма выдачи недоступна;
     • комплект репетитора записывается в аккаунт;
     • удаление аккаунта с подтверждением;
     • SDK не входит в первую загрузку главной и страницы задания;
     • на 390 блок аккаунта не пересекает закреплённую панель генератора
       и кнопку «?» (если она есть), горизонтальной прокрутки нет.
   Сценарии (--no-header: сборка со входом, но без кнопки в шапке —
   так сайт живёт в пробном режиме): «Войти» нет ни в шапке, ни в меню
   телефона, ни в оболочке заданий, шапка выглядит как без входа;
   /voyti/ по прямой ссылке открывает форму; после входа кружок с
   инициалами и «Мой кабинет» на месте.
   Сценарии (сборка без входа): кнопки «Войти» нет ни в шапке, ни в
   меню, ни в оболочке заданий; /voyti/ и /kabinet/ честно говорят,
   что вход не включён; адреса сервиса в сборке нет. */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import { bezBanneraCookie } from './lib/cookie-notice.mjs';
import { APP, requireSrc } from './lib/load-ts.mjs';
import { welcomeSeen } from './lib/onboarding.mjs';
import { applyFilters, createDzMock } from './lib/dz-mock.mjs';

const { generate } = requireSrc('lib/vychisleniya/generate.ts');
const { vychislit: chisloVychislit, str: chisloStr } = requireSrc('lib/ustnyySchet/chislo.ts');
const { parseTaskId } = requireSrc('lib/vychisleniya/ids.ts');
const { ru } = requireSrc('lib/vychisleniya/numbers.ts');
/* Областей на «Карте ЕГЭ» — по действующей структуре экзамена. */
const KARTA_OBLASTEY = requireSrc('lib/karta/katalog.ts').KARTA_RAZDELY.length;

/* SAYT_OUT — другая сборка (снимки «до» со сборки основной ветки). */
const OUT = process.env.SAYT_OUT ?? path.join(APP, 'out');
const PORT = 4181;
const SUPABASE = 'http://127.0.0.1:54321';
/* Сборка с журналом решения задач (NEXT_PUBLIC_ZHURNAL=1): сценарий журнала. */
const ZHURNAL_ON = process.env.NEXT_PUBLIC_ZHURNAL === '1';
/* Разделы журнала на этой сборке (этап 4б): сценарий тренажёра банка — при №7. */
const ZHURNAL_RAZDELY = (process.env.NEXT_PUBLIC_ZHURNAL_RAZDELY || '5,8')
  .split(',')
  .map((x) => Number(x.trim()));
/* Сборка с экранами прогресса (NEXT_PUBLIC_PROGRESS_UCHITEL=1 и _UCHENIK=1). */
/* Сборка с новой выдачей ДЗ (NEXT_PUBLIC_DZ2=1). */
const DZ2_ON = process.env.NEXT_PUBLIC_DZ2 === '1';
/* Разделы выдачи на этой сборке (этап 4): сценарий №4 и теории — при 4 и 9. */
const DZ2_RAZDELY = (process.env.NEXT_PUBLIC_DZ2_RAZDELY || '5,8')
  .split(',')
  .map((x) => Number(x.trim()));
const UVED_ON = process.env.NEXT_PUBLIC_UVEDOMLENIYA === '1';
/* Сборка с оплатой (NEXT_PUBLIC_PAYMENTS_ENABLED=1, docs/tarify-oplata.md). */
const PAYMENTS_ON = process.env.NEXT_PUBLIC_PAYMENTS_ENABLED === '1';
const SHKOLY_ON = process.env.NEXT_PUBLIC_SHKOLY === '1';
/* Сборка с push (NEXT_PUBLIC_UVEDOMLENIYA_PUSH=1, PR 3г). */
const PUSH_ON = UVED_ON && process.env.NEXT_PUBLIC_UVEDOMLENIYA_PUSH === '1';
const PROGRESS_ON =
  process.env.NEXT_PUBLIC_PROGRESS_UCHITEL === '1' &&
  process.env.NEXT_PUBLIC_PROGRESS_UCHENIK === '1';
const DISABLED = process.argv.includes('--disabled');
const NO_HEADER = process.argv.includes('--no-header');
/* Снимки классов и ДЗ №8 для описания PR этапа 3. */
const GALLERY_DZ = process.argv.includes('--gallery-dz')
  ? (process.argv[process.argv.indexOf('--gallery-dz') + 1] ?? 'snimki-dz')
  : null;
/* Снимки кабинета ученика с прогрессом №8 для описания PR этапа 2. */
const GALLERY_Z8 = process.argv.includes('--gallery-z8')
  ? (process.argv[process.argv.indexOf('--gallery-z8') + 1] ?? 'snimki-z8-kabinet')
  : null;
const GALLERY = process.argv.includes('--gallery')
  ? (process.argv[process.argv.indexOf('--gallery') + 1] ?? 'snimki-pr')
  : null;
/* «Карта ЕГЭ» на телефонах: снимки до/после (scripts/lib/karta-nazad.mjs). */
const SHOTS_KARTA = process.argv.includes('--shots-karta')
  ? {
      dir: process.argv[process.argv.indexOf('--shots-karta') + 1] ?? 'snimki-karta',
      pristavka: process.argv[process.argv.indexOf('--shots-karta') + 2] ?? 'posle',
    }
  : null;
/* Сценарии «← К карте» и карты на телефоне (pnpm test:karta-nazad). */
const KARTA_NAZAD = process.argv.includes('--karta-nazad');
/* Тёмная тема входа, кабинетов и онбординга (scripts/lib/tema-kabinety.mjs). */
const TEMA_KABINETY = process.argv.includes('--tema-kabinety');
const SHOTS =
  GALLERY !== null ||
  GALLERY_Z8 !== null ||
  GALLERY_DZ !== null ||
  SHOTS_KARTA !== null ||
  TEMA_KABINETY
    ? null
    : (process.argv.slice(2).find((a) => !a.startsWith('--')) ?? null);
if (SHOTS !== null) fs.mkdirSync(SHOTS, { recursive: true });

if (!fs.existsSync(path.join(OUT, 'index.html'))) {
  console.error('Нет out/index.html — сначала pnpm build.');
  process.exit(1);
}

/* Редакция правовых документов — дата из operator.json, как её считает
   сайт (lib/legal/operator.ts). */
const DOCUMENTS_VERSION = (() => {
  const { data } = JSON.parse(
    fs.readFileSync(path.join(APP, 'src', 'content', 'legal', 'operator.json'), 'utf8'),
  );
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(String(data ?? '').trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : 'chernovik';
})();

const failures = [];
let checks = 0;
function check(ok, what) {
  checks += 1;
  console.log(`${ok ? '  ok ' : '  НЕТ'} ${what}`);
  if (!ok) failures.push(what);
}

/* ── Статический сервер над out/ ───────────────────────────────── */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const server = http.createServer((req, res) => {
  let file = path.join(OUT, decodeURIComponent((req.url ?? '/').split('?')[0]));
  if (!file.startsWith(OUT)) {
    res.writeHead(403).end();
    return;
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('404');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((done) => server.listen(PORT, '127.0.0.1', done));
const SITE = `http://127.0.0.1:${PORT}`;

/* ── Мок службы входа ──────────────────────────────────────────── */

/* Школы: администратор сайта в моке и список функций (…_shkoly.sql). */
const SHKOLY_VLADELEC = 'vladelec@yandex.ru';
const SHKOLY_RPC = [
  'shkola_zayavka',
  'shkola_priglashenie',
  'shkola_prinyat',
  'moya_shkola',
  'shkola_priglasit',
  'shkola_priglashenie_otozvat',
  'shkola_ubrat',
  'admin_shkoly_zayavki',
  'admin_shkola_zayavka',
  'admin_shkola_pilot',
];

const ALLOWED = new Set([
  /* Школы: владелец сайта, завучи и учителя на 360, 390, 430. */
  'vladelec@yandex.ru',
  'zavuch360@yandex.ru',
  'zavuch390@yandex.ru',
  'zavuch430@yandex.ru',
  'uchitel360@yandex.ru',
  'uchitel390@yandex.ru',
  'uchitel430@yandex.ru',
  /* Первые две минуты: мастер учителя (360, 430) и первая задача ученика. */
  'master360@yandex.ru',
  'master430@yandex.ru',
  'uchenik390@yandex.ru',
  /* Промокод на странице оплаты: 360, 390, 430. */
  'promo360@yandex.ru',
  'promo390@yandex.ru',
  'promo430@yandex.ru',
  'oplata@yandex.ru',
  'ot-uchitelya@yandex.ru',
  'svoy@yandex.ru',
  'vtoroy@yandex.ru',
  'uchenik@yandex.ru',
  'shkolnik@yandex.ru',
  'dva@yandex.ru',
  'dz-repetitor@yandex.ru',
  'dz-uchenik1@yandex.ru',
  'dz-uchenik2@yandex.ru',
  /* Журнал решения задач: ученик и учитель. */
  'zhurnal@yandex.ru',
  'zhurnal2@yandex.ru',
  'zhurnal-uchitel@yandex.ru',
  'zhurnal-uchitel2@yandex.ru',
  'zhurnal-chuzhoy@yandex.ru',
  /* Этап 4б: ученик тренажёра по банку. */
  'zhurnal-bank@yandex.ru',
  'zhurnal-bank2@yandex.ru',
  /* Почта gmail.com — с 02.12.2026 регистрируется, как любая. */
  'zarubezh@gmail.com',
  /* Школьная почта, добавленная владельцем вручную (SIGNUP_EXTRA). */
  'shkola@school.example',
]);
/** Добавленное вручную: домены и адреса (как auth_hooks.signup_extra). */
/** Домены, которые точно не принимают почту (опечатки). */
const NET_POCHTY = new Set(['gmial.com']);

/** Данные формы регистрации, как их шлёт сайт. */
function signupData(name, role, extra = {}) {
  return {
    name,
    role,
    documents_version: DOCUMENTS_VERSION,
    accept_soglashenie: true,
    accept_soglasie: true,
    accept_vozrast_14: true,
    ...extra,
  };
}

function makeMock() {
  /* Тарифы (docs/tarify-oplata.md): сроки и платежи, как в базе. */
  /* Флаг trial_7_days (…_tarif_odin.sql) по умолчанию выключен; akcepty — offer_acceptances. */
  const tarif = {
    dostup: new Map(),
    probnyy: new Set(),
    platezhi: new Map(),
    akcepty: new Map(),
    inv: 0,
    trial7Days: false,
    /* Промокоды (…_promokody.sql): код → скидка, сроки, конец акции. */
    promokody: new Map([
      ['ZIMA20', { proc: 20, sroki: ['d30', 'ege'], do: '2099-12-31T20:59:00Z' }],
      ['LETO', { rub: 300, sroki: ['ege'], do: '2099-08-31T20:59:00Z' }],
      ['STARYY', { proc: 50, sroki: ['d30', 'ege'], do: '2020-01-01T00:00:00Z' }],
    ]),
  };
  /* promokod_tsena из миграции …_promokody.sql. */
  function promokodTsena(kod, srok, tsenaBez) {
    const k = String(kod ?? '')
      .trim()
      .toUpperCase();
    const x = tarif.promokody.get(k);
    if (!x) return { ok: false, prichina: 'net' };
    if (new Date(x.do).getTime() <= Date.now()) return { ok: false, prichina: 'istek' };
    if (!x.sroki.includes(srok)) return { ok: false, prichina: 'srok' };
    const summa = Math.max(
      1,
      x.proc ? Math.round((tsenaBez * (100 - x.proc)) / 100) : tsenaBez - x.rub,
    );
    return { ok: true, kod: k, summa, skidka: tsenaBez - summa, do: x.do };
  }
  /* Школы (…_shkoly.sql, docs/shkoly.md): заявки, школы, участники,
     приглашения. Администратор сайта в моке — по почте (SHKOLY_VLADELEC);
     сводку классов и работ задаёт сценарий (svodka). */
  const shkoly = {
    zayavki: [],
    shkoly: [],
    chleny: new Map(), // user_id → { shkola, rol, joined_at }
    priglasheniya: [],
    svodka: { klassy: [], raboty: [] },
    seq: 0,
  };
  const users = new Map(); // email → user
  const sessions = new Map(); // access_token → email
  const refreshes = new Map(); // refresh_token → email
  const verifyTokens = new Map(); // token → { email, type }
  const profiles = new Map(); // user_id → row
  const kits = []; // rows
  const consents = []; // { user_id, kind, version, accepted_at }
  const parents = new Map(); // user_id → { parent_email, confirmed_at }
  const storage = []; // { user_id, key, value, updated_at }
  const classes = []; // { id, name, tutor_id, archived_at, created_at }
  const members = []; // { class_id, user_id }
  const zhurnal = []; // строки журнала решения задач: { user_id, id, task_no, popytki, … }
  const zhurnalVarianty = [];
  const dz2 = []; // ДЗ новой выдачи: { id, tutor_id, status, p, chernovik, recipients }
  /* Уведомления (docs/kabinet-uvedomleniya.md): колокольчик и настройки, как в базе. */
  const uved = []; // { id, user_id, event, homework_id, payload, visible_at, read }
  const uvedNastroyki = new Map(); // user_id → настройки
  const uvedFlag = { kanaly: [] };
  /* Push (PR 3г): подписки, как push_subscriptions; ключ VAPID, как push_klyuch. */
  const pushSubs = []; // { user_id, endpoint, p256dh, auth }
  const pushState = {
    klyuch:
      'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  };
  let uvedSeq = 0;
  const uvedDobavit = (user_id, event, homework_id, payload = {}) =>
    uved.push({
      id: ++uvedSeq,
      user_id,
      event,
      homework_id,
      payload,
      visible_at: new Date().toISOString(),
      read: false,
    });
  /* Текущая редакция документов в «базе». */
  const edition = { version: DOCUMENTS_VERSION };
  const mailbox = []; // { to, type, link }
  let counter = 0;

  const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
  const jwt = (user) =>
    `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({
      sub: user.id,
      email: user.email,
      role: 'authenticated',
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 3600,
    })}.mock-signature`;

  const publicUser = (u) => ({
    id: u.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: u.email,
    email_confirmed_at: u.confirmed ? u.createdAt : null,
    confirmed_at: u.confirmed ? u.createdAt : null,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: u.meta,
    identities: [{ id: u.id, user_id: u.id, provider: 'email', identity_data: { email: u.email } }],
    created_at: u.createdAt,
    updated_at: u.createdAt,
  });

  const session = (u) => {
    const access = jwt(u);
    const refresh = `r-${++counter}`;
    sessions.set(access, u.email);
    refreshes.set(refresh, u.email);
    return {
      access_token: access,
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: refresh,
      user: publicUser(u),
    };
  };

  const err = (status, code, msg) => ({
    status,
    body: code === null ? { code: status, msg } : { code: status, error_code: code, msg },
  });

  const mail = (u, type, redirectTo) => {
    const token = `v-${++counter}`;
    verifyTokens.set(token, { email: u.email, type });
    const link = `${SUPABASE}/auth/v1/verify?token=${token}&type=${type}&redirect_to=${encodeURIComponent(redirectTo)}`;
    mailbox.push({ to: u.email, type, link });
  };

  /* Подтверждение почты (…_registraciya.sql): одноразовая ссылка рассыльщика. */
  const pochtaTokeny = new Map();
  const pismoPochta = (u) => {
    for (const [t, e] of pochtaTokeny) if (e === u.email) pochtaTokeny.delete(t);
    const token = String(++counter).padStart(64, 'a');
    pochtaTokeny.set(token, u.email);
    mailbox.push({ to: u.email, type: 'pochta', link: `${SUPABASE}/pochta/podtverdit?t=${token}` });
  };

  const bearer = (headers) => {
    const h = headers.authorization ?? '';
    const token = h.replace(/^Bearer\s+/i, '');
    const email = sessions.get(token);
    return email === undefined ? null : (users.get(email) ?? null);
  };

  /* Один обработчик на все запросы к адресу проекта. */
  function handle(method, url, headers, rawBody) {
    const u = new URL(url);
    const p = u.pathname;
    const body = rawBody ? JSON.parse(rawBody) : {};
    const prefersObject = (headers.accept ?? '').includes('vnd.pgrst.object');

    /* GoTrue */
    if (p === '/auth/v1/signup' && method === 'POST') {
      const email = String(body.email ?? '').toLowerCase();
      const data = body.data ?? {};
      /* Хук базы (миграция …_registraciya.sql): скрытое поле формы
         заполнено — отказ; потом приглашение. Почтовый домен — любой. */
      if (typeof data.hp === 'string' && data.hp !== '') return err(400, null, 'signup_rejected');
      if (!ALLOWED.has(email)) return err(403, null, 'invite_only');
      /* Триггеры базы: без галочек согласий (и 14+), со старой редакцией
         аккаунт не создаётся. Служба входа отдаёт отказ базы как есть,
         с кодом 500. */
      const reject = (reason) => ({ status: 500, body: { code: '23514', message: reason } });
      if (data.accept_soglashenie !== true || data.accept_soglasie !== true) {
        return reject('consents_required: без согласия регистрация невозможна');
      }
      if (data.accept_vozrast_14 !== true) {
        return reject('vozrast_required: регистрация — с 14 лет или с согласия родителя');
      }
      if (data.documents_version !== edition.version) {
        return reject('outdated_documents: редакция документов сменилась');
      }
      if (data.role !== 'student' && data.role !== 'tutor') {
        return reject('bad_role: при регистрации выбирают «ученик» или «репетитор»');
      }
      if (users.has(email)) {
        /* Существующий адрес: сервис отвечает «как будто создал», без письма. */
        const fake = publicUser({ ...users.get(email), confirmed: false });
        return { status: 200, body: { ...fake, identities: [], user_metadata: {} } };
      }
      const user = {
        id: `00000000-0000-4000-8000-${String(++counter).padStart(12, '0')}`,
        email,
        password: body.password,
        /* GOTRUE_MAILER_AUTOCONFIRM: служба входа подтверждает почту сама;
           настоящее подтверждение — pochtaOk (таблица pochta в базе). */
        confirmed: true,
        pochtaOk: false,
        meta: body.data ?? {},
        createdAt: new Date().toISOString(),
      };
      users.set(email, user);
      profiles.set(user.id, {
        user_id: user.id,
        /* Имени в форме нет — база берёт его из почты. */
        display_name: (String(user.meta.name ?? '').trim() || email.split('@')[0]).slice(0, 80),
        role: user.meta.role,
        grade: null,
        welcome_seen_at: null,
        tour_id: null,
        tour_done: false,
        created_at: user.createdAt,
      });
      for (const kind of ['soglashenie', 'soglasie', 'vozrast_14']) {
        consents.push({
          user_id: user.id,
          kind,
          version: edition.version,
          accepted_at: user.createdAt,
        });
      }
      /* Письмо «Подтвердите почту» шлёт рассыльщик — сразу кладём его в ящик. */
      pismoPochta(user);
      return { status: 200, body: session(user) };
    }
    if (p === '/auth/v1/token' && method === 'POST') {
      const grant = u.searchParams.get('grant_type');
      if (grant === 'password') {
        const user = users.get(String(body.email ?? '').toLowerCase());
        if (!user || user.password !== body.password) {
          return err(400, 'invalid_credentials', 'Invalid login credentials');
        }
        /* Вход до подтверждения почты разрешён (…_registraciya.sql). */
        return { status: 200, body: session(user) };
      }
      if (grant === 'refresh_token') {
        const email = refreshes.get(body.refresh_token);
        if (email === undefined)
          return err(400, 'refresh_token_not_found', 'Invalid Refresh Token');
        refreshes.delete(body.refresh_token);
        return { status: 200, body: session(users.get(email)) };
      }
    }
    if (p === '/auth/v1/user' && method === 'GET') {
      const user = bearer(headers);
      if (!user) return err(401, 'bad_jwt', 'invalid JWT');
      return { status: 200, body: publicUser(user) };
    }
    if (p === '/auth/v1/user' && method === 'PUT') {
      const user = bearer(headers);
      if (!user) return err(401, 'bad_jwt', 'invalid JWT');
      if (typeof body.password === 'string') {
        if (body.password.length < 8) return err(422, 'weak_password', 'Password is too weak');
        if (body.password === user.password) return err(422, 'same_password', 'Same password');
        user.password = body.password;
      }
      if (body.data) user.meta = { ...user.meta, ...body.data };
      return { status: 200, body: publicUser(user) };
    }
    if (p === '/auth/v1/logout' && method === 'POST') {
      const token = (headers.authorization ?? '').replace(/^Bearer\s+/i, '');
      const email = sessions.get(token);
      sessions.delete(token);
      if (u.searchParams.get('scope') !== 'local' && email !== undefined) {
        for (const [r, e] of refreshes) if (e === email) refreshes.delete(r);
        for (const [t, e] of sessions) if (e === email) sessions.delete(t);
      }
      return { status: 204, body: null };
    }
    if (p === '/auth/v1/recover' && method === 'POST') {
      const user = users.get(String(body.email ?? '').toLowerCase());
      if (user)
        mail(user, 'recovery', u.searchParams.get('redirect_to') ?? `${SITE}/voyti/novyy-parol/`);
      return { status: 200, body: {} };
    }
    if (p === '/auth/v1/resend' && method === 'POST') {
      const user = users.get(String(body.email ?? '').toLowerCase());
      if (user && !user.confirmed) {
        mail(user, 'signup', body.email_redirect_to ?? `${SITE}/voyti/podtverzhdenie/`);
      }
      return { status: 200, body: {} };
    }
    if (p === '/auth/v1/verify' && method === 'GET') {
      const token = u.searchParams.get('token');
      const redirect = u.searchParams.get('redirect_to') ?? SITE;
      const found = verifyTokens.get(token);
      if (!found) {
        return {
          status: 303,
          headers: {
            location: `${redirect}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`,
          },
          body: null,
        };
      }
      verifyTokens.delete(token);
      const user = users.get(found.email);
      user.confirmed = true;
      const s = session(user);
      const hash = new URLSearchParams({
        access_token: s.access_token,
        expires_at: String(s.expires_at),
        expires_in: '3600',
        refresh_token: s.refresh_token,
        token_type: 'bearer',
        type: found.type,
      });
      return { status: 303, headers: { location: `${redirect}#${hash}` }, body: null };
    }

    /* Ссылка «Подтвердите почту» (notifier.mjs): GET — кнопка, POST — отметка. */
    if (p === '/pochta/podtverdit') {
      const email = pochtaTokeny.get(u.searchParams.get('t') ?? '');
      const html = (t) => ({
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
        body: t,
      });
      if (email === undefined) return { ...html('<h1>Ссылка не подошла</h1>'), status: 400 };
      if (method === 'GET') {
        return html(
          `<h1>Подтвердите почту</h1><form method="post" action="${p}?t=${u.searchParams.get('t')}"><button type="submit">Подтвердить почту</button></form>`,
        );
      }
      users.get(email).pochtaOk = true;
      pochtaTokeny.delete(u.searchParams.get('t'));
      return html(`<h1>Почта подтверждена</h1><a href="${SITE}/kabinet/">Открыть кабинет</a>`);
    }

    /* Мягкая проверка почтового домена (infra/lite/notifier/mx.mjs):
       «нет» — только у доменов из NET_POCHTY. */
    if (p === '/pochta/mx' && method === 'GET') {
      const domen = (u.searchParams.get('domen') ?? '').toLowerCase();
      return { status: 200, body: { ok: !NET_POCHTY.has(domen) } };
    }

    /* PostgREST */
    const me = bearer(headers);
    if (p === '/rest/v1/rpc/moya_pochta_podtverzhdena' && method === 'POST') {
      if (!me) return { status: 401, body: { message: 'JWT expired' } };
      return { status: 200, body: me.pochtaOk === true };
    }
    if (p === '/rest/v1/rpc/pochta_snova' && method === 'POST') {
      if (!me) return { status: 401, body: { message: 'JWT expired' } };
      if (me.pochtaOk)
        return { status: 400, body: { message: 'already_confirmed: почта уже подтверждена' } };
      pismoPochta(me);
      return { status: 200, body: { ok: true } };
    }
    /* Сервер оплаты (infra/lite/notifier/oplata.mjs): счёт токеном вошедшего. */
    if (p === '/oplata/sozdat' && method === 'POST') {
      if (!me) return { status: 401, body: { error: 'not_signed_in' } };
      /* Без подтверждённой почты счёт не создаётся (…_registraciya.sql). */
      if (me.pochtaOk !== true) return { status: 400, body: { error: 'pochta_ne_podtverzhdena' } };
      /* Без редакции принятой оферты сервер счёт не создаёт. */
      if (!/^\d{2}\.\d{2}\.\d{4}$/.test(String(body.oferta ?? '')))
        return { status: 400, body: { error: 'oferta_ne_prinyata' } };
      const rol = profiles.get(me.id)?.role === 'tutor' ? 'repetitor' : 'uchenik';
      /* Один тариф: 890 ₽ за 30 дней, 3 490 ₽ до ЕГЭ (лесенка цен выключена). */
      const bez = body.srok === 'ege' ? 3490 : 890;
      let summa = bez;
      let promokod = null;
      if (typeof body.promokod === 'string' && body.promokod.trim() !== '') {
        const r = promokodTsena(body.promokod, body.srok, bez);
        if (!r.ok) return { status: 400, body: { error: `promokod_${r.prichina}` } };
        summa = r.summa;
        promokod = r.kod;
      }
      const inv = ++tarif.inv;
      tarif.platezhi.set(inv, {
        user: me.id,
        status: 'sozdan',
        tarif: rol,
        srok: body.srok,
        summa,
        promokod,
      });
      tarif.akcepty.set(inv, { user: me.id, versiya: body.oferta });
      return {
        status: 200,
        body: {
          inv,
          url: `https://auth.robokassa.ru/Merchant/Index.aspx?InvId=${inv}&OutSum=${summa}.00`,
        },
      };
    }
    if (p === '/rest/v1/rpc/promokod_proverit' && method === 'POST') {
      if (!me) return { status: 401, body: { message: 'not_signed_in' } };
      const bez = body.p_srok === 'ege' ? 3490 : 890;
      return { status: 200, body: { ...promokodTsena(body.p_kod, body.p_srok, bez), bez } };
    }
    /* Школы (…_shkoly.sql): те же проверки и коды ошибок, что в базе. */
    if (p.startsWith('/rest/v1/rpc/') && SHKOLY_RPC.includes(p.slice(13)) && method === 'POST') {
      const imya = p.slice(13);
      const ok = (b) => ({ status: 200, body: b });
      const pg = (message) => ({
        status: 400,
        body: { code: '23514', message, details: null, hint: null },
      });
      const POCHTA = /^[^\s<>@,;:"'()]+@[^\s<>@,;:"'()]+\.[^\s<>@,;:"'()]+$/;
      const kodNovyy = () => crypto.randomBytes(32).toString('hex');
      const dney = (n) => new Date(Date.now() + n * 86400000).toISOString();
      const imyaU = (id) => profiles.get(id)?.display_name ?? null;
      const pochtaU = (id) => [...users.values()].find((x) => x.id === id)?.email ?? null;
      const priglashenie = (shkola, rol, email, kto) => {
        for (const x of shkoly.priglasheniya)
          if (x.shkola === shkola.id && x.email === email && !x.used && !x.otozvano)
            x.otozvano = true;
        const pr = {
          id: `p${++shkoly.seq}`,
          shkola: shkola.id,
          rol,
          email,
          kod: kodNovyy(),
          kto,
          created_at: new Date().toISOString(),
          expires_at: dney(14),
          used: null,
          otozvano: false,
        };
        shkoly.priglasheniya.push(pr);
        mailbox.push({
          to: email,
          type: 'shkola',
          link: `${SITE}/kabinet/shkola/vstupit/?k=${pr.kod}`,
        });
        return pr;
      };
      if (imya === 'shkola_zayavka') {
        if ((body.p_hp ?? '') !== '') return ok({ ok: true });
        const t = (x) => String(x ?? '').trim();
        if (t(body.p_shkola).length < 2) return pg('bad_shkola');
        if (t(body.p_dolzhnost).length < 2) return pg('bad_dolzhnost');
        if (t(body.p_imya).length < 2) return pg('bad_imya');
        if (!POCHTA.test(t(body.p_email))) return pg('bad_email: проверьте адрес почты');
        if (body.p_telefon !== null && !/^\+?[0-9][0-9 ()-]{5,22}$/.test(t(body.p_telefon)))
          return pg('bad_telefon');
        if (body.p_soglasie !== true) return pg('consent_required');
        shkoly.zayavki.push({
          id: ++shkoly.seq,
          shkola: t(body.p_shkola),
          dolzhnost: t(body.p_dolzhnost),
          imya: t(body.p_imya),
          email: t(body.p_email).toLowerCase(),
          telefon: body.p_telefon ?? undefined,
          kommentariy: body.p_kommentariy ?? undefined,
          status: 'novaya',
          created_at: new Date().toISOString(),
          versiya: body.p_versiya,
          anon: body.p_anon,
        });
        return ok({ ok: true });
      }
      if (imya === 'shkola_priglashenie') {
        const pr = shkoly.priglasheniya.find((x) => x.kod === body.p_kod && !x.otozvano);
        if (!pr) return ok({ ok: false, prichina: 'net' });
        const sh = shkoly.shkoly.find((x) => x.id === pr.shkola);
        if (pr.used) return ok({ ok: false, prichina: 'ispolzovano', shkola: sh.nazvanie });
        return ok({ ok: true, shkola: sh.nazvanie, rol: pr.rol, pilot_do: sh.pilot_do });
      }
      if (!me) return { status: 401, body: { message: 'JWT expired' } };
      if (imya.startsWith('admin_') && me.email !== SHKOLY_VLADELEC) return pg('tolko_admin');
      if (imya === 'admin_shkoly_zayavki') {
        return ok(
          shkoly.zayavki.map((z) => {
            const sh = shkoly.shkoly.find((x) => x.zayavka === z.id);
            return {
              ...z,
              pismo_at: z.created_at,
              pilot: sh
                ? {
                    id: sh.id,
                    nazvanie: sh.nazvanie,
                    pilot_do: sh.pilot_do,
                    uchastnikov: [...shkoly.chleny.values()].filter((c) => c.shkola === sh.id)
                      .length,
                    priglasheno: shkoly.priglasheniya.filter(
                      (x) => x.shkola === sh.id && !x.used && !x.otozvano,
                    ).length,
                  }
                : undefined,
            };
          }),
        );
      }
      if (imya === 'admin_shkola_zayavka') {
        const z = shkoly.zayavki.find((x) => x.id === body.p_id);
        z.status = body.p_status;
        z.zametka = String(body.p_zametka ?? '').trim() || undefined;
        return ok(null);
      }
      if (imya === 'admin_shkola_pilot') {
        const z = shkoly.zayavki.find((x) => x.id === body.p_zayavka);
        let sh = shkoly.shkoly.find((x) => x.zayavka === z.id);
        if (!sh) {
          sh = {
            id: `s${++shkoly.seq}`,
            nazvanie: z.shkola,
            pilot_do: dney(body.p_dney ?? 14),
            zayavka: z.id,
          };
          shkoly.shkoly.push(sh);
          priglashenie(sh, 'admin', z.email, null);
        } else
          sh.pilot_do = new Date(
            Math.max(Date.parse(sh.pilot_do), Date.now()) + (body.p_dney ?? 14) * 86400000,
          ).toISOString();
        z.status = 'pilot';
        return ok({ shkola_id: sh.id, nazvanie: sh.nazvanie, pilot_do: sh.pilot_do });
      }
      if (imya === 'shkola_prinyat') {
        if (profiles.get(me.id)?.role !== 'tutor')
          return pg('nuzhen_uchitel: приглашение — для аккаунта учителя');
        const pr = shkoly.priglasheniya.find((x) => x.kod === body.p_kod && !x.otozvano);
        if (!pr) return pg('net_priglasheniya');
        const sh = shkoly.shkoly.find((x) => x.id === pr.shkola);
        if (pr.used)
          return pr.used === me.id
            ? ok({ shkola_id: sh.id, shkola: sh.nazvanie, rol: pr.rol })
            : pg('ispolzovano');
        const c = shkoly.chleny.get(me.id);
        if (c && c.shkola !== sh.id) return pg('drugaya_shkola');
        shkoly.chleny.set(me.id, {
          shkola: sh.id,
          rol: c?.rol === 'admin' ? 'admin' : pr.rol,
          joined_at: new Date().toISOString(),
        });
        pr.used = me.id;
        tarif.dostup.set(me.id, { tarif: 'repetitor', do: sh.pilot_do });
        return ok({ shkola_id: sh.id, shkola: sh.nazvanie, rol: pr.rol });
      }
      const ya = shkoly.chleny.get(me.id);
      const sh = ya ? shkoly.shkoly.find((x) => x.id === ya.shkola) : null;
      if (imya === 'moya_shkola') {
        if (!sh) return ok(null);
        const chleny = [...shkoly.chleny.entries()].filter(([, c]) => c.shkola === sh.id);
        const v = {
          id: sh.id,
          nazvanie: sh.nazvanie,
          pilot_do: sh.pilot_do,
          rol: ya.rol,
          admin: chleny.filter(([, c]) => c.rol === 'admin').map(([id]) => imyaU(id)),
        };
        if (ya.rol !== 'admin') return ok(v);
        return ok({
          ...v,
          uchitelya: chleny.map(([id, c]) => ({
            user_id: id,
            imya: imyaU(id),
            email: pochtaU(id),
            rol: c.rol,
            joined_at: c.joined_at,
            ya: id === me.id,
            klassov: 0,
            uchenikov: 0,
            rabot: 0,
            ...(shkoly.svodka.uchitelya?.[pochtaU(id)] ?? {}),
          })),
          priglasheniya: shkoly.priglasheniya
            .filter((x) => x.shkola === sh.id && !x.used && !x.otozvano)
            .map((x) => ({
              id: x.id,
              email: x.email,
              rol: x.rol,
              created_at: x.created_at,
              expires_at: x.expires_at,
              otpravleno: true,
            })),
          klassy: shkoly.svodka.klassy,
          raboty: shkoly.svodka.raboty,
        });
      }
      if (ya?.rol !== 'admin')
        return { status: 403, body: { code: '42501', message: 'tolko_admin_shkoly' } };
      if (imya === 'shkola_priglasit') {
        const email = String(body.p_email ?? '')
          .trim()
          .toLowerCase();
        if (!POCHTA.test(email)) return pg('bad_email: проверьте адрес почты');
        if (
          [...shkoly.chleny.entries()].some(
            ([id, c]) => c.shkola === sh.id && pochtaU(id) === email,
          )
        )
          return pg('uzhe_v_shkole: этот учитель уже в школе');
        return ok({ id: priglashenie(sh, body.p_rol ?? 'uchitel', email, imyaU(me.id)).id });
      }
      if (imya === 'shkola_priglashenie_otozvat') {
        const pr = shkoly.priglasheniya.find((x) => x.id === body.p_id && x.shkola === sh.id);
        if (pr) pr.otozvano = true;
        return ok(null);
      }
      if (imya === 'shkola_ubrat') {
        if (body.p_user === me.id) return pg('sebya_nelzya: себя убрать нельзя');
        shkoly.chleny.delete(body.p_user);
        tarif.dostup.delete(body.p_user);
        return ok(null);
      }
    }
    const TARIF_RPC = ['moy_dostup', 'probnyy_nachat', 'moy_platezh'];
    if (p.startsWith('/rest/v1/rpc/') && me && TARIF_RPC.includes(p.slice(13))) {
      const imya = p.slice(13);
      const info = () => {
        const d = tarif.dostup.get(me.id);
        const mozhno = tarif.trial7Days && !tarif.probnyy.has(me.id);
        return d && new Date(d.do).getTime() > Date.now()
          ? {
              est: true,
              tarif: d.tarif,
              do: d.do,
              cherez: d.cherez ?? 'sam',
              ...(d.uchitel === undefined ? {} : { uchitel: d.uchitel }),
              probnyy_mozhno: mozhno,
              admin: false,
            }
          : { est: false, probnyy_mozhno: mozhno, admin: false };
      };
      if (imya === 'probnyy_nachat') {
        if (!tarif.trial7Days)
          return { status: 400, body: { code: '23514', message: 'probnyy_vyklyuchen' } };
        if (tarif.probnyy.has(me.id))
          return { status: 400, body: { code: '23514', message: 'probnyy_uzhe_byl' } };
        tarif.probnyy.add(me.id);
        tarif.dostup.set(me.id, {
          tarif: 'probnyy',
          do: new Date(Date.now() + 7 * 864e5).toISOString(),
        });
      }
      if (imya === 'moy_platezh') {
        const x = tarif.platezhi.get(body.p_inv);
        if (!x || x.user !== me.id) return { status: 200, body: null };
        return {
          status: 200,
          body: { status: x.status, tarif: x.tarif, srok: x.srok, summa: x.summa },
        };
      }
      return { status: 200, body: info() };
    }
    if (p.startsWith('/rest/v1/')) {
      if (!me) return err(401, 'PGRST301', 'JWT expired');
      const table = p.slice('/rest/v1/'.length);
      const idEq = (u.searchParams.get('user_id') ?? '').replace(/^eq\./, '');
      /* Классы и ДЗ этапа 3 — отдельный мок (scripts/lib/dz-mock.mjs). */
      const dzAnswer = dz.handle(table, method, u, body, me, prefersObject);
      if (dzAnswer !== null) return dzAnswer;
      if (table === 'profiles' && method === 'GET') {
        /* RLS: свой профиль, свои ученики (репетитору), свой репетитор (ученику). */
        const mine = profiles.get(me.id);
        const visible = [...profiles.values()].filter((row) => {
          if (row.user_id === me.id) return true;
          const shared = (tutorId, studentId) =>
            classes.some(
              (c) =>
                c.tutor_id === tutorId &&
                members.some((m) => m.class_id === c.id && m.user_id === studentId),
            );
          return mine?.role === 'tutor' ? shared(me.id, row.user_id) : shared(row.user_id, me.id);
        });
        const rows = applyFilters(visible, u.searchParams);
        if (prefersObject) {
          return rows.length === 1
            ? { status: 200, body: rows[0] }
            : err(406, 'PGRST116', 'JSON object requested, multiple (or no) rows returned');
        }
        return { status: 200, body: rows };
      }
      if (table === 'profiles' && method === 'PATCH') {
        const row = profiles.get(me.id);
        /* Роль из браузера не меняется: права на колонку нет. */
        if ('role' in body) return err(403, '42501', 'permission denied for table profiles');
        if (!row || (idEq !== '' && idEq !== me.id))
          return { status: 200, body: prefersObject ? null : [] };
        const allowed = ['display_name', 'grade', 'welcome_seen_at', 'tour_id', 'tour_done'];
        for (const k of allowed) if (k in body) row[k] = body[k];
        return { status: 200, body: prefersObject ? row : [row] };
      }
      const wipe = () => {
        users.delete(me.email);
        profiles.delete(me.id);
        parents.delete(me.id);
        for (const list of [kits, storage, members]) {
          for (let i = list.length - 1; i >= 0; i -= 1)
            if (list[i].user_id === me.id) list.splice(i, 1);
        }
        for (let i = classes.length - 1; i >= 0; i -= 1)
          if (classes[i].tutor_id === me.id) classes.splice(i, 1);
        /* Журнал согласий переживает аккаунт — с отметкой об удалении. */
        for (const c of consents)
          if (c.user_id === me.id) c.account_deleted_at = new Date().toISOString();
        for (const [t, e] of sessions) if (e === me.email) sessions.delete(t);
      };
      /* Журнал решения задач (docs/kabinet-zhurnal.md): запись копится,
         повтор той же задачи заменяет её — как дополнение строки в базе. */
      if (table === 'rpc/zhurnal_push' && method === 'POST') {
        if (profiles.get(me.id)?.role !== 'student') return err(403, '42501', 'forbidden');
        const pachka = body.p ?? {};
        for (const z of pachka.zadachi ?? []) {
          const i = zhurnal.findIndex((r) => r.user_id === me.id && r.id === z.id);
          const row = { ...z, user_id: me.id };
          if (i === -1) zhurnal.push(row);
          else zhurnal[i] = row;
        }
        for (const v of pachka.varianty ?? []) zhurnalVarianty.push({ ...v, user_id: me.id });
        return {
          status: 200,
          body: {
            saved: (pachka.zadachi ?? []).length + (pachka.varianty ?? []).length,
            skipped: 0,
          },
        };
      }
      /* Чтение журнала (функции uchitel_*, moya_*): как в базе — учитель
         видит только учеников своих классов, ученику не уходит «очень быстро». */
      const ZHURNAL_RPC = [
        'uchitel_klass',
        'uchitel_klass_dni',
        'uchitel_uchenik_mesta',
        'uchitel_uchenik_dz',
        'uchitel_uchenik',
        'uchitel_lenta',
        'uchitel_zadacha',
        'uchitel_variant',
        'moya_statistika',
        'moya_lenta',
        'moy_variant',
      ];
      const rpcName = table.startsWith('rpc/') ? table.slice(4) : '';
      if (ZHURNAL_RPC.includes(rpcName) && method === 'POST') {
        return zhurnalRead(rpcName, body, me);
      }
      /* Push (PR 3г): как функции базы — только своё, адрес только сервиса push. */
      const PUSH_RPC = ['push_klyuch', 'push_podpisat', 'push_otpisat', 'moi_push'];
      if (PUSH_RPC.includes(rpcName) && method === 'POST') {
        const ok = (b) => ({ status: 200, body: b });
        const pg = (message) => ({
          status: 400,
          body: { code: '23514', message, details: null, hint: null },
        });
        const vkl = uvedFlag.kanaly.includes('push');
        if (rpcName === 'push_klyuch') return ok(vkl ? pushState.klyuch : null);
        if (rpcName === 'moi_push') return ok(pushSubs.filter((x) => x.user_id === me.id).length);
        if (rpcName === 'push_otpisat') {
          const i = pushSubs.findIndex(
            (x) => x.endpoint === body.p_endpoint && x.user_id === me.id,
          );
          if (i >= 0) pushSubs.splice(i, 1);
          return ok(i >= 0);
        }
        if (!vkl) return pg('push_off');
        if (
          !/^https:\/\/(fcm\.googleapis\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com)\//.test(
            body.p_endpoint ?? '',
          )
        ) {
          return pg('bad_endpoint');
        }
        const old = pushSubs.find((x) => x.endpoint === body.p_endpoint);
        if (old) Object.assign(old, { user_id: me.id, p256dh: body.p_p256dh, auth: body.p_auth });
        else
          pushSubs.push({
            user_id: me.id,
            endpoint: body.p_endpoint,
            p256dh: body.p_p256dh,
            auth: body.p_auth,
          });
        return ok(pushSubs.filter((x) => x.user_id === me.id).length);
      }
      /* Уведомления (PR 3б): только свои строки, как функции базы. */
      const UVED_RPC = [
        'moi_uvedomleniya',
        'uvedomleniya_schet',
        'uvedomleniya_prochitat',
        'moi_nastroyki_uvedomleniy',
        'sohranit_nastroyki_uvedomleniy',
      ];
      if (UVED_RPC.includes(rpcName) && method === 'POST') {
        const ok = (b) => ({ status: 200, body: b });
        const role = profiles.get(me.id)?.role;
        const svoi = uved.filter((x) => x.user_id === me.id);
        if (rpcName === 'uvedomleniya_schet') return ok(svoi.filter((x) => !x.read).length);
        if (rpcName === 'uvedomleniya_prochitat') {
          let n = 0;
          for (const x of svoi) {
            if (!x.read && (body.p_ids == null || body.p_ids.includes(x.id))) {
              x.read = true;
              n += 1;
            }
          }
          return ok(n);
        }
        if (rpcName === 'moi_uvedomleniya') {
          const limit = Math.min(Math.max(body.p_limit ?? 30, 1), 100);
          return ok(
            svoi
              .filter((x) => body.p_before == null || x.id < body.p_before)
              .sort((a, b) => b.id - a.id)
              .slice(0, limit)
              .map((x) => ({
                id: x.id,
                event: x.event,
                payload: x.payload,
                visible_at: x.visible_at,
                read: x.read,
                ...(x.homework_id ? { homework_id: x.homework_id } : {}),
                ...(dz2.find((d) => d.id === x.homework_id)?.p?.title
                  ? { title: dz2.find((d) => d.id === x.homework_id).p.title }
                  : {}),
                ...(x.event === 'dz_sdano' && x.payload.uchenik
                  ? { uchenik_name: profiles.get(x.payload.uchenik)?.display_name }
                  : {}),
              })),
          );
        }
        const sob =
          role === 'tutor'
            ? ['dz_sdano', 'dz_ne_sdali']
            : role === 'student'
              ? [
                  'dz_novoe',
                  'dz_izmeneno',
                  'dz_vozvrat',
                  'dz_kommentariy',
                  'dz_napominanie',
                  'dz_srok',
                ]
              : [];
        const def = (e) => e !== 'dz_sdano';
        const cur = uvedNastroyki.get(me.id) ?? {
          kanaly: {},
          quiet_on: true,
          quiet_from: '22:00',
          quiet_to: '08:00',
          tz: 'Europe/Moscow',
          digest: 'day',
        };
        const vid = (c) => ({
          sobytiya: sob,
          kanaly: Object.fromEntries(
            sob.map((e) => [
              e,
              {
                pochta: c.kanaly[e]?.pochta ?? def(e),
                push: c.kanaly[e]?.push ?? def(e),
              },
            ]),
          ),
          quiet_on: c.quiet_on,
          quiet_from: c.quiet_from,
          quiet_to: c.quiet_to,
          tz: c.tz,
          digest: c.digest,
          dostupno: uvedFlag.kanaly,
        });
        if (rpcName === 'moi_nastroyki_uvedomleniy') return ok(vid(cur));
        const p = body.p ?? {};
        const pg = (message) => ({
          status: 400,
          body: { code: '23514', message, details: null, hint: null },
        });
        const HHMM = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
        for (const e of Object.keys(p.kanaly ?? {}))
          if (!sob.includes(e)) return pg(`bad_settings: событие ${e}`);
        if ((p.quiet_from && !HHMM.test(p.quiet_from)) || (p.quiet_to && !HHMM.test(p.quiet_to)))
          return pg('bad_settings');
        if (p.digest && !['day', 'week', 'off'].includes(p.digest)) return pg('bad_settings');
        const next = { ...cur, ...p, kanaly: p.kanaly ?? cur.kanaly };
        uvedNastroyki.set(me.id, next);
        return ok(vid(next));
      }
      /* Новая выдача ДЗ (docs/kabinet-dz2.md): учительские функции. */
      if (table.startsWith('rpc/dz2_') && method === 'POST') {
        const fn = table.slice(4);
        const role = profiles.get(me.id)?.role;
        const pg = (code, message) => ({
          status: 400,
          body: { code, message, details: null, hint: null },
        });
        /* Отчёт «Посмотреть подробнее»: права — как dz2_otchet_dostup. */
        if (['dz2_otchet', 'dz2_otchet_usloviya', 'dz2_otchet_podhod'].includes(fn)) {
          return dz2OtchetRpc(fn, body, me.id, pg);
        }
        if (DZ2_UCHENIK.includes(fn)) {
          if (role !== 'student') return pg('42501', 'forbidden');
          return dz2Uchenik(fn, body, me.id, pg);
        }
        if (role !== 'tutor') return pg('42501', 'forbidden');
        const mine = (id) => dz2.find((d) => d.id === id && d.tutor_id === me.id);
        if (fn === 'dz2_save') {
          const p = body.p ?? {};
          const old = p.id ? mine(p.id) : undefined;
          if (p.id && (old === undefined || !['draft', 'template'].includes(old.status)))
            return pg('P0001', 'not_draft');
          const row = old ?? { id: `dz2-${dz2.length + 1}`, tutor_id: me.id, chernovik: null };
          Object.assign(row, {
            status: p.status ?? 'draft',
            p,
            created_at: new Date().toISOString(),
          });
          if (old === undefined) dz2.push(row);
          return { status: 200, body: row.id };
        }
        if (fn === 'dz2_chernovik') {
          const d = mine(body.p_id);
          if (d === undefined) return pg('42501', 'forbidden');
          d.chernovik = body.p;
          return { status: 200, body: null };
        }
        if (fn === 'dz2_publish') {
          const d = mine(body.p_id);
          if (d === undefined || d.status !== 'draft') return pg('P0001', 'not_draft');
          const ids = new Set();
          for (const t of d.p.targets ?? []) {
            if (t.class_id)
              for (const m of members) if (m.class_id === t.class_id) ids.add(m.user_id);
            if (t.student_id) ids.add(t.student_id);
          }
          if (ids.size === 0) return pg('P0001', 'no_recipients');
          d.status = 'published';
          d.recipients = [...ids];
          for (const id of ids) uvedDobavit(id, 'dz_novoe', d.id);
          return { status: 200, body: { id: d.id, recipients: ids.size } };
        }
        if (fn === 'dz2_spisok') {
          return {
            status: 200,
            body: dz2
              .filter((d) => d.tutor_id === me.id)
              .map((d) => ({
                id: d.id,
                title: d.p.title,
                status: d.status,
                created_at: d.created_at,
                ...(d.p.due_at ? { due_at: d.p.due_at } : {}),
                ...(d.p.publish_at ? { publish_at: d.p.publish_at } : {}),
                items: (d.p.items ?? []).length,
                recipients: (d.recipients ?? []).length,
                submitted: 0,
              })),
          };
        }
        if (fn === 'dz2_copy') {
          const d = mine(body.p_id);
          if (d === undefined) return pg('42501', 'forbidden');
          const row = {
            id: `dz2-${dz2.length + 1}`,
            tutor_id: me.id,
            status: body.p_status ?? 'draft',
            p: { ...d.p, targets: [] },
            chernovik: d.chernovik,
            created_at: new Date().toISOString(),
          };
          dz2.push(row);
          return { status: 200, body: row.id };
        }
        if (fn === 'dz2_delete') {
          const i = dz2.findIndex(
            (d) =>
              d.id === body.p_id &&
              d.tutor_id === me.id &&
              ['draft', 'template'].includes(d.status),
          );
          if (i < 0) return pg('42501', 'forbidden');
          dz2.splice(i, 1);
          return { status: 200, body: null };
        }
        if (fn === 'dz2_edit') {
          const d = mine(body.p_id);
          if (d === undefined) return pg('42501', 'forbidden');
          if (body.p?.closed === true) d.status = 'closed';
          if (body.p?.closed === false) d.status = 'published';
          return { status: 200, body: null };
        }
        /* Итоги (PR 2г): только своё ДЗ, только его получатели. */
        if (['dz2_itogi', 'dz2_otvety', 'dz2_vernut', 'dz2_comment'].includes(fn)) {
          const d = mine(body.p_id);
          if (d === undefined || !['published', 'closed'].includes(d.status))
            return pg('42501', 'forbidden');
          dz2Prepare(d);
          const items = d.p.items ?? [];
          if (fn === 'dz2_itogi') {
            return {
              status: 200,
              body: {
                id: d.id,
                title: d.p.title,
                status: d.status,
                due_at: d.p.due_at ?? null,
                publish_at: d.p.publish_at ?? null,
                items: items.map((it) => ({
                  id: it.id,
                  position: it.position,
                  kind: it.kind,
                  task_no: it.task_no,
                  title: it.title,
                  goal_kind: it.goal_kind ?? 'all',
                  goal_n: it.goal_n ?? null,
                })),
                ucheniki: (d.recipients ?? []).map((uid) => ({
                  id: uid,
                  name: profiles.get(uid)?.display_name,
                  status: dz2Status(d, uid),
                  ...(d.u.sdano.has(uid) ? { submitted_at: d.u.sdano.get(uid).at } : {}),
                  ...(d.u.kommentarii.get(uid) ? { comment: d.u.kommentarii.get(uid) } : {}),
                  seconds: 0,
                  progress: Object.fromEntries(items.map((it) => [it.id, dz2Progress(d, it, uid)])),
                })),
              },
            };
          }
          if (!(d.recipients ?? []).includes(body.p_student)) return pg('42501', 'forbidden');
          const uid = body.p_student;
          if (fn === 'dz2_otvety') {
            return {
              status: 200,
              body: items.flatMap((it) =>
                dz2Tasks(d, it, uid).map((t) => {
                  const a = dz2Otvet(d, t, uid);
                  return {
                    id: t.id,
                    item_id: it.id,
                    position: t.position,
                    kind: t.kind,
                    task_ref: t.task_ref,
                    question_html: t.question_html,
                    ...(t.risunok ? { risunok: t.risunok } : {}),
                    answer_key: t.answer,
                    state: a.state,
                    attempts: a.attempts,
                    hint_steps: a.hint_steps,
                    seconds: 0,
                    ...(a.entries.length ? { answers: a.entries } : {}),
                  };
                }),
              ),
            };
          }
          if (fn === 'dz2_vernut') {
            if (!d.u.sdano.has(uid)) return pg('23514', 'not_submitted: ученик ещё не сдал');
            d.u.sdano.delete(uid);
            d.u.vozvrat.set(uid, {
              comment: String(body.p_comment ?? '').trim(),
              at: new Date().toISOString(),
            });
            d.u.events.push({ user_id: uid, event: 'returned' });
            return { status: 200, body: null };
          }
          d.u.kommentarii.set(uid, String(body.p_comment ?? '').trim());
          d.u.events.push({ user_id: uid, event: 'commented' });
          return { status: 200, body: null };
        }
        return pg('P0001', 'unknown');
      }
      /* Черновик: учитель читает свою строку ДЗ с рабочей копией. */
      if (table === 'homework2' && method === 'GET') {
        const id = (u.searchParams.get('id') ?? '').replace(/^eq\./, '');
        const d = dz2.find((x) => x.id === id && x.tutor_id === me.id);
        if (d === undefined)
          return err(406, 'PGRST116', 'JSON object requested, multiple (or no) rows returned');
        const row = {
          id: d.id,
          title: d.p.title,
          note: d.p.note ?? null,
          status: d.status,
          publish_at: d.p.publish_at ?? null,
          due_at: d.p.due_at ?? null,
          after_due: d.p.after_due ?? 'late_ok',
          hints_allowed: d.p.hints_allowed ?? true,
          attempts_limit: d.p.attempts_limit ?? null,
          solutions_when: d.p.solutions_when ?? 'instant',
          individual: d.p.individual ?? false,
          kontrol: d.p.kontrol ?? false,
          chernovik: d.chernovik,
        };
        return { status: 200, body: prefersObject ? row : [row] };
      }
      if (table === 'rpc/delete_my_account' && method === 'POST') {
        wipe();
        return { status: 204, body: null };
      }
      if (table === 'rpc/export_my_data' && method === 'POST') {
        return {
          status: 200,
          body: {
            account: { id: me.id, email: me.email },
            consents: consents.filter((c) => c.user_id === me.id),
            profiles: [profiles.get(me.id)],
            kits: kits.filter((k) => k.user_id === me.id),
            user_storage: storage.filter((r) => r.user_id === me.id),
          },
        };
      }
      if (table === 'consents' && method === 'GET') {
        const kind = (u.searchParams.get('kind') ?? '').replace(/^eq\./, '');
        const rows = consents
          .filter((c) => c.user_id === me.id && (kind === '' || c.kind === kind))
          .sort((a, b) => (a.accepted_at < b.accepted_at ? 1 : -1));
        return { status: 200, body: rows };
      }
      if (table === 'parent_consents' && method === 'GET') {
        const row = parents.get(me.id);
        return { status: 200, body: row ? [{ user_id: me.id, ...row }] : [] };
      }
      if (table === 'classes' && method === 'GET') {
        const rows = classes.filter(
          (c) =>
            c.tutor_id === me.id || members.some((m) => m.class_id === c.id && m.user_id === me.id),
        );
        return { status: 200, body: rows };
      }
      if (table === 'class_members' && method === 'GET') {
        const rows = members.filter(
          (m) =>
            m.user_id === me.id || classes.some((c) => c.id === m.class_id && c.tutor_id === me.id),
        );
        return { status: 200, body: rows };
      }
      if (table === 'user_storage' && method === 'POST') {
        /* Ученик младше 18 до согласия родителя прогресс не пишет. */
        if (parents.get(me.id)?.confirmed_at === null) {
          return err(403, '42501', 'new row violates row-level security policy');
        }
        const rows = Array.isArray(body) ? body : [body];
        for (const r of rows) {
          if (!/^budetege:[a-z0-9:_-]{1,80}$/.test(r.key)) {
            return err(400, '23514', 'violates check constraint "user_storage_key_check"');
          }
          const row = {
            user_id: me.id,
            key: r.key,
            value: r.value,
            updated_at: new Date().toISOString(),
          };
          const i = storage.findIndex((x) => x.user_id === me.id && x.key === r.key);
          if (i === -1) storage.push(row);
          else storage[i] = row;
        }
        return { status: 201, body: null };
      }
      if (table === 'user_storage' && method === 'GET') {
        return { status: 200, body: storage.filter((r) => r.user_id === me.id) };
      }
      if (table === 'user_storage' && method === 'DELETE') {
        /* key=in.(a,b) — значения могут быть в кавычках. */
        const list = /^in\.\((.*)\)$/.exec(u.searchParams.get('key') ?? '');
        const keys = new Set(
          (list?.[1] ?? '')
            .split(',')
            .map((k) => k.trim().replace(/^"(.*)"$/, '$1'))
            .filter(Boolean),
        );
        for (let i = storage.length - 1; i >= 0; i -= 1) {
          if (storage[i].user_id === me.id && keys.has(storage[i].key)) storage.splice(i, 1);
        }
        return { status: 204, body: null };
      }
      if (table === 'kits' && method === 'POST') {
        const rows = Array.isArray(body) ? body : [body];
        for (const r of rows) {
          if (r.user_id !== me.id) return err(403, '42501', 'row-level security');
          const i = kits.findIndex((k) => k.user_id === me.id && k.code === r.code);
          const row = {
            ...r,
            created_at: i === -1 ? new Date().toISOString() : kits[i].created_at,
          };
          if (i === -1) kits.push(row);
          else kits[i] = row;
        }
        return { status: 201, body: prefersObject ? rows[0] : rows };
      }
      if (table === 'kits' && method === 'GET') {
        const mine = kits
          .filter((k) => k.user_id === me.id)
          .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
        return { status: 200, body: mine };
      }
    }
    return { status: 404, body: { msg: `мок: нет обработчика ${method} ${p}` } };
  }

  /** Тестовые данные, как их кладёт кнопка «Сервер: тестовые данные». */
  const dz = createDzMock({ profiles, classes, members });

  /* ── Чтение журнала для экранов прогресса ── */
  /* Ошибка функции базы — в формате PostgREST: код в начале message. */
  const perr = (status, code, message) => ({
    status,
    body: { code, message, details: null, hint: null },
  });
  const SOLVED = ['right', 'hinted', 'wrong', 'revealed'];
  const moyStudent = (tutorId, studentId) =>
    classes.some(
      (c) =>
        c.tutor_id === tutorId &&
        members.some((m) => m.class_id === c.id && m.user_id === studentId),
    );
  const day = (iso) => new Date(Date.parse(iso) + 3 * 3600000).toISOString().slice(0, 10);
  const bystro = (z) =>
    z.outcome === 'right' &&
    z.attempts_n <= 1 &&
    z.hint_steps === 0 &&
    !z.shown_solution &&
    (z.level ?? 1) >= 2 &&
    z.active_ms < 8000;
  const vid = (z, uchitel, polno) => {
    const last = [...(z.popytki ?? [])].reverse()[0];
    const out = { ...z, last_answer: last?.answer, verified: false };
    delete out.user_id;
    if (!polno) {
      delete out.popytki;
      delete out.uslovie_tex;
      delete out.risunok;
    }
    if (uchitel && bystro(z)) out.bystro = true;
    return out;
  };
  const vPeriode = (z, b) =>
    day(z.started_at) >= b.p_from &&
    day(z.started_at) <= b.p_to &&
    (b.p_task_no == null || z.task_no === b.p_task_no);
  function svodka(uid, b) {
    const rows = zhurnal.filter((z) => z.user_id === uid && vPeriode(z, b));
    const solved = rows.filter((z) => SOLVED.includes(z.outcome));
    const group = (key) => {
      const m = new Map();
      for (const z of rows) {
        const k = key(z);
        const g = m.get(k) ?? { solved: 0, right: 0, active_ms: 0, z };
        if (SOLVED.includes(z.outcome)) g.solved += 1;
        if (z.outcome === 'right') g.right += 1;
        g.active_ms += z.active_ms;
        m.set(k, g);
      }
      return [...m.values()];
    };
    return {
      active_ms: rows.reduce((a, z) => a + z.active_ms, 0),
      total_ms: rows.reduce((a, z) => a + z.total_ms, 0),
      solved: solved.length,
      right: rows.filter((z) => z.outcome === 'right').length,
      po_zadaniyam: group((z) => z.task_no)
        .map((g) => ({
          task_no: g.z.task_no,
          solved: g.solved,
          right: g.right,
          active_ms: g.active_ms,
        }))
        .sort((a, c) => a.task_no - c.task_no),
      dni: group((z) => day(z.started_at)).map((g) => ({
        day: day(g.z.started_at),
        solved: g.solved,
        active_ms: g.active_ms,
      })),
      slabye: group((z) => `${z.task_no}|${z.kind}`)
        .filter((g) => g.solved >= 3)
        .sort((a, c) => a.right / a.solved - c.right / c.solved)
        .slice(0, 5)
        .map((g) => ({ task_no: g.z.task_no, kind: g.z.kind, solved: g.solved, right: g.right })),
      varianty: zhurnalVarianty
        .filter(
          (v) =>
            v.user_id === uid && day(v.finished_at) >= b.p_from && day(v.finished_at) <= b.p_to,
        )
        .map((v) => {
          const out = { ...v };
          delete out.user_id;
          return out;
        }),
    };
  }
  function lenta(uid, b, uchitel) {
    return zhurnal
      .filter(
        (z) =>
          z.user_id === uid && vPeriode(z, b) && (b.p_before == null || z.started_at < b.p_before),
      )
      .sort((a, c) => (a.started_at < c.started_at ? 1 : -1))
      .slice(0, 50)
      .map((z) => vid(z, uchitel, false));
  }
  function variant(uid, id, uchitel) {
    const v = zhurnalVarianty.find((x) => x.user_id === uid && x.id === id);
    if (v === undefined) return perr(400, 'P0002', 'not_found');
    const out = {
      ...v,
      zadachi: zhurnal
        .filter((z) => z.user_id === uid && z.place_ref === id)
        .map((z) => vid(z, uchitel, true)),
    };
    delete out.user_id;
    return { status: 200, body: out };
  }
  function zhurnalRead(name, b, me) {
    const role = profiles.get(me.id)?.role;
    if (name.startsWith('uchitel_')) {
      if (role !== 'tutor')
        return perr(
          403,
          '42501',
          name.startsWith('uchitel_klass') ? 'forbidden' : 'not_your_student',
        );
      if (name === 'uchitel_klass_dni') {
        /* Журнал по датам: ученик × день из записей журнала, как свёртка zhurnal_dni. */
        const c = classes.find((x) => x.id === b.p_class && x.tutor_id === me.id);
        if (c === undefined) return perr(403, '42501', 'forbidden');
        const ids = new Set(members.filter((m) => m.class_id === c.id).map((m) => m.user_id));
        const m = new Map();
        for (const z of zhurnal) {
          if (!ids.has(z.user_id) || !vPeriode(z, { ...b, p_task_no: b.p_task_no ?? null }))
            continue;
          const k = `${z.user_id}|${day(z.started_at)}`;
          const g = m.get(k) ?? {
            id: z.user_id,
            day: day(z.started_at),
            solved: 0,
            right: 0,
            active_ms: 0,
          };
          if (SOLVED.includes(z.outcome)) g.solved += 1;
          if (z.outcome === 'right') g.right += 1;
          g.active_ms += z.active_ms;
          m.set(k, g);
        }
        return { status: 200, body: [...m.values()] };
      }
      if (name === 'uchitel_klass') {
        const c = classes.find((x) => x.id === b.p_class && x.tutor_id === me.id);
        if (c === undefined) return perr(403, '42501', 'forbidden');
        const ids = members.filter((m) => m.class_id === c.id).map((m) => m.user_id);
        const karta = [];
        for (const uid of ids) {
          for (const g of svodka(uid, { ...b, p_task_no: null }).po_zadaniyam)
            karta.push({ id: uid, ...g });
        }
        return {
          status: 200,
          body: {
            class: { id: c.id, name: c.name },
            ucheniki: ids.map((uid) => {
              const mine = zhurnal.filter((z) => z.user_id === uid);
              const last = mine
                .map((z) => day(z.started_at))
                .sort()
                .at(-1);
              const ned = svodka(uid, {
                p_from: '2000-01-01',
                p_to: '2100-01-01',
                p_task_no: null,
              });
              return {
                id: uid,
                name: profiles.get(uid)?.display_name ?? '',
                s: '2026-01-01',
                ...(last === undefined ? {} : { last_day: last }),
                nedelya: { solved: ned.solved, active_ms: ned.active_ms, dni: ned.dni.length },
              };
            }),
            karta,
            skryto: 0,
          },
        };
      }
      if (!moyStudent(me.id, b.p_student)) return perr(403, '42501', 'not_your_student');
      const uid = b.p_student;
      if (name === 'uchitel_uchenik_dz') {
        /* ДЗ этого учителя, выданные ученику: статус по сдаче, как dz2_status. */
        const body = dz2
          .filter(
            (d) =>
              d.tutor_id === me.id && (d.recipients ?? []).includes(uid) && d.status !== 'draft',
          )
          .map((d) => {
            const sdano = d.u?.sdano?.get?.(uid);
            return {
              id: d.id,
              title: d.p.title,
              kontrol: Boolean(d.p.kontrol),
              publish_at: d.created_at,
              ...(d.p.due_at == null ? {} : { due_at: d.p.due_at }),
              status: sdano === undefined ? 'not_started' : 'submitted',
              elementov: (d.p.items ?? []).length,
              vypolneno: 0,
              otvecheno: 0,
              verno: 0,
              seconds: 0,
            };
          });
        return { status: 200, body };
      }
      if (name === 'uchitel_uchenik_mesta') {
        /* Посещения (перерыв больше 30 минут — новый заход) и места, как в базе. */
        const rows = zhurnal
          .filter((z) => z.user_id === uid && vPeriode(z, b))
          .sort((x, y) => x.started_at.localeCompare(y.started_at));
        const zakr = (z) => SOLVED.includes(z.outcome);
        const pos = [];
        for (const z of rows) {
          const nach = Date.parse(z.started_at);
          const kon = nach + z.total_ms;
          const last = pos.at(-1);
          if (last !== undefined && nach - last.kon <= 30 * 60000) {
            last.kon = Math.max(last.kon, kon);
            last.rows.push(z);
          } else pos.push({ nach, kon, rows: [z] });
        }
        const mesta = new Map();
        for (const z of rows) {
          const gruppa = z.place === 'trenazher' ? z.kind : (z.place_ref ?? '');
          const k = `${z.place}|${z.task_no}|${gruppa}`;
          const g = mesta.get(k) ?? {
            place: z.place,
            task_no: z.task_no,
            gruppa,
            zadach: 0,
            solved: 0,
            right: 0,
            hinted: 0,
            active_ms: 0,
            last: z.started_at,
          };
          g.zadach += 1;
          if (zakr(z)) g.solved += 1;
          if (z.outcome === 'right') g.right += 1;
          if (z.outcome === 'hinted' || z.outcome === 'revealed') g.hinted += 1;
          g.active_ms += z.active_ms;
          if (z.started_at > g.last) g.last = z.started_at;
          mesta.set(k, g);
        }
        return {
          status: 200,
          body: {
            poseshcheniya: pos.reverse().map((p) => ({
              nachalo: new Date(p.nach).toISOString(),
              konets: new Date(p.kon).toISOString(),
              active_ms: p.rows.reduce((a, z) => a + z.active_ms, 0),
              zadach: p.rows.length,
              solved: p.rows.filter(zakr).length,
              right: p.rows.filter((z) => z.outcome === 'right').length,
              razdely: [...new Set(p.rows.map((z) => z.task_no))].sort((x, y) => x - y),
              mesta: [...new Set(p.rows.map((z) => z.place))].sort(),
            })),
            mesta: [...mesta.values()],
          },
        };
      }
      if (name === 'uchitel_uchenik') {
        return {
          status: 200,
          body: {
            id: uid,
            name: profiles.get(uid)?.display_name ?? '',
            s: '2026-01-01',
            progress_allowed: true,
            svodka: svodka(uid, b),
          },
        };
      }
      if (name === 'uchitel_lenta') return { status: 200, body: lenta(uid, b, true) };
      if (name === 'uchitel_zadacha') {
        const z = zhurnal.find((x) => x.user_id === uid && x.id === b.p_id);
        return z === undefined
          ? perr(400, 'P0002', 'not_found')
          : { status: 200, body: vid(z, true, true) };
      }
      return variant(uid, b.p_id, true);
    }
    if (role !== 'student') return perr(403, '42501', 'forbidden');
    if (name === 'moya_statistika') return { status: 200, body: svodka(me.id, b) };
    if (name === 'moya_lenta') return { status: 200, body: lenta(me.id, b, false) };
    return variant(me.id, b.p_id, false);
  }

  function seedClass(tutorEmail, studentEmails, name = 'Тестовый класс') {
    const id = `class-${classes.length + 1}`;
    classes.push({
      id,
      name,
      tutor_id: users.get(tutorEmail).id,
      archived_at: null,
      created_at: new Date().toISOString(),
    });
    for (const email of studentEmails) {
      members.push({ class_id: id, user_id: users.get(email).id });
    }
  }

  /* ── Новая выдача ДЗ, сторона ученика (PR 2в): та же логика, что в
     базе (supabase/migrations/20261123120000_dz2.sql) — видимость,
     попытки, решения, прогресс по цели, сдача с опозданием. Ключей
     ученику мок не отдаёт так же, как база. */
  const DZ2_UCHENIK = [
    'dz2_moi',
    'dz2_open',
    'dz2_check',
    'dz2_hint',
    'dz2_mark',
    'dz2_kartochka',
    'dz2_ustnyy',
    'dz2_ustnyy_podhod',
    'dz2_submit',
  ];
  function dz2Prepare(d) {
    if (d.u !== undefined) return d.u;
    d.u = {
      otvety: new Map(),
      marks: new Map(),
      sdano: new Map(),
      vozvrat: new Map(),
      kommentarii: new Map(),
      kartochki: new Map(),
      events: [],
    };
    (d.p.items ?? []).forEach((it, i) => {
      it.id ??= `${d.id}-e${i + 1}`;
      (it.tasks ?? []).forEach((t, j) => {
        t.id ??= `${d.id}-e${i + 1}-t${j + 1}${t.student_id ? `-${t.student_id}` : ''}`;
      });
    });
    return d.u;
  }
  const dz2Vidno = (d, uid) =>
    ['published', 'closed'].includes(d.status) &&
    (d.recipients ?? []).includes(uid) &&
    (d.p.publish_at == null || Date.parse(d.p.publish_at) <= Date.now());
  const dz2DuePassed = (d) => d.p.due_at != null && Date.parse(d.p.due_at) < Date.now();
  const dz2Tasks = (d, it, uid) =>
    (it.tasks ?? []).filter((t) => (d.p.individual ? t.student_id === uid : t.student_id == null));
  const dz2Otvet = (d, t, uid) =>
    d.u.otvety.get(`${uid}|${t.id}`) ?? {
      state: 'open',
      attempts: 0,
      hint_steps: 0,
      entries: [],
      order: 0,
    };
  function dz2Progress(d, it, uid) {
    if (it.kind === 'ustnyy') {
      const cel = it.spec?.cel === 'vremya' ? 'vremya' : 'verno';
      const need = cel === 'vremya' ? Number(it.spec.minut) * 60 : Number(it.spec?.n ?? 1);
      const done = Math.min(d.u.marks.get(`${uid}|${it.id}`) ?? 0, need);
      return { done, need, completed: done >= need, cel };
    }
    if (it.kind === 'kartochki' || it.kind === 'teoriya') {
      const need = it.kind === 'teoriya' ? 1 : Number(it.spec?.kartochek ?? 1);
      const done = d.u.marks.get(`${uid}|${it.id}`) ?? 0;
      return { done, need, completed: done >= need };
    }
    const tasks = dz2Tasks(d, it, uid);
    const closed = tasks
      .map((t) => dz2Otvet(d, t, uid))
      .filter((a) => a.state !== 'open')
      .sort((a, b) => a.order - b.order);
    if (it.goal_kind === 'streak') {
      let run = 0;
      let best = 0;
      for (const a of closed) {
        run = a.state === 'right' ? run + 1 : 0;
        best = Math.max(best, run);
      }
      return {
        done: run,
        need: it.goal_n,
        completed: best >= it.goal_n,
        closed: closed.length,
        total: tasks.length,
      };
    }
    const need = it.goal_n ?? tasks.length;
    return { done: closed.length, need, completed: closed.length >= need && tasks.length > 0 };
  }
  function dz2Status(d, uid) {
    const s = d.u.sdano.get(uid);
    if (s !== undefined) return s.late ? 'late' : 'submitted';
    if (d.u.vozvrat.has(uid)) return 'returned';
    if (dz2DuePassed(d)) return 'missed';
    const started = [...d.u.otvety.keys(), ...d.u.marks.keys()].some((k) =>
      k.startsWith(`${uid}|`),
    );
    return started ? 'in_progress' : 'not_started';
  }
  function dz2Zakryto(d, uid) {
    if (d.status === 'closed') return 'homework_closed';
    if (d.u.sdano.has(uid)) return 'already_submitted';
    if (dz2DuePassed(d) && d.p.after_due === 'closed') return 'due_passed';
    return null;
  }
  const dz2ReshenieMozhno = (d, state) =>
    d.p.solutions_when === 'instant'
      ? state !== 'open'
      : d.p.solutions_when === 'after_due'
        ? dz2DuePassed(d)
        : false;
  const normalno = (x) => {
    const v = String(x ?? '')
      .trim()
      .replace(/[−–—]/g, '-')
      .replace(',', '.');
    return /^-?\d+(\.\d+)?$/.test(v) ? String(Number(v)) : null;
  };
  function dz2Najti(uid, pick) {
    for (const d of dz2) {
      if (!dz2Vidno(d, uid)) continue;
      dz2Prepare(d);
      for (const it of d.p.items ?? []) {
        const r = pick(d, it);
        if (r !== undefined) return r;
      }
    }
    return null;
  }
  /* Отчёт «Посмотреть подробнее» — как dz2_otchet (…_dz2_otchet.sql):
     учитель-владелец по своему получателю; ученик — своё после сдачи
     (контрольная — после срока); остальным — forbidden. */
  function dz2OtchetDostup(d, student, me) {
    if (d === undefined || student == null || !(d.recipients ?? []).includes(student)) return null;
    dz2Prepare(d);
    if (d.tutor_id === me) return 'uchitel';
    if (
      student === me &&
      dz2Vidno(d, me) &&
      d.u.sdano.has(me) &&
      (!d.p.kontrol || d.p.due_at == null || dz2DuePassed(d))
    )
      return 'uchenik';
    return null;
  }
  function dz2OtchetRpc(fn, body, me, pg) {
    const ok = (b) => ({ status: 200, body: b });
    if (fn === 'dz2_otchet_podhod') {
      for (const d of dz2) {
        const ph = (d.u?.podhody ?? []).find((x) => x.id === body.p_podhod);
        if (ph === undefined) continue;
        if (dz2OtchetDostup(d, ph.user_id, me) === null) return pg('42501', 'forbidden');
        return ok(ph.primery.map(({ ms, ...x }) => ({ ...x, ms: Math.round(ms) })));
      }
      return pg('42501', 'forbidden');
    }
    const d = dz2.find((x) => x.id === body.p_id);
    const uid = body.p_student ?? me;
    const kto = dz2OtchetDostup(d, uid, me);
    if (kto === null) return pg('42501', 'forbidden');
    const items = d.p.items ?? [];
    if (fn === 'dz2_otchet_usloviya') {
      const it = items.find((x) => x.id === body.p_item);
      if (it === undefined) return pg('42501', 'forbidden');
      return ok(
        dz2Tasks(d, it, uid).map((t) => ({
          id: t.id,
          question_html: t.question_html,
          ...(t.risunok ? { risunok: t.risunok } : {}),
        })),
      );
    }
    const sdano = d.u.sdano.get(uid);
    return ok({
      id: d.id,
      title: d.p.title,
      kontrol: Boolean(d.p.kontrol),
      ...(d.p.due_at == null ? {} : { due_at: d.p.due_at }),
      kto,
      student: uid,
      ...(kto === 'uchitel' ? { name: profiles.get(uid)?.display_name } : {}),
      status: dz2Status(d, uid),
      ...(sdano ? { submitted_at: sdano.at } : {}),
      podrobno_s: { ustnyy: '2026-12-11T09:00:00Z', kartochki: '2026-12-11T09:00:00Z' },
      items: items.map((it) => {
        const key = `${uid}|${it.id}`;
        const progress = dz2Progress(d, it, uid);
        const e = {
          id: it.id,
          position: it.position,
          kind: it.kind,
          ...(it.task_no == null ? {} : { task_no: it.task_no }),
          title: it.title,
          spec: it.spec ?? {},
          goal_kind: it.goal_kind ?? 'all',
          progress,
          ...(progress.completed ? { completed_at: new Date().toISOString() } : {}),
        };
        if (['opornye', 'trenazher'].includes(it.kind)) {
          e.tasks = dz2Tasks(d, it, uid).map((t) => {
            const a = dz2Otvet(d, t, uid);
            return {
              id: t.id,
              position: t.position,
              kind: t.kind,
              /* Ученику ключ — по правилу решений ДЗ (мок: «сразу»). */
              ...(kto === 'uchitel' || a.state !== 'open' ? { answer_key: t.answer } : {}),
              state: a.state,
              attempts: a.attempts,
              hint_steps: a.hint_steps,
              seconds: 0,
              ...(a.entries.length ? { answers: a.entries } : {}),
            };
          });
        }
        if (it.kind === 'variant') e.popytki = [];
        if (it.kind === 'kartochki') {
          e.karty = [...(d.u.kartochki.get(key)?.entries() ?? [])].map(([card_id, k]) => ({
            card_id,
            ...(k.tekst ? { tekst: k.tekst } : {}),
            znayu: k.znayu,
            ne_znayu: k.ne_znayu,
            posledniy: k.posledniy ?? false,
            first_at: '2026-12-11T10:00:00Z',
            last_at: '2026-12-11T10:00:00Z',
          }));
        }
        if (it.kind === 'ustnyy') {
          const ph = (d.u.podhody ?? []).filter((x) => x.item_id === it.id && x.user_id === uid);
          e.podhody = ph.map(({ primery: _p, item_id: _i, user_id: _u, ...x }) => x);
          const po = new Map();
          for (const x of ph.flatMap((q) => q.primery)) {
            const r = po.get(x.priyom) ?? { priyom: x.priyom, vsego: 0, oshibok: 0, ms: 0 };
            r.vsego += 1;
            r.oshibok += x.verno ? 0 : 1;
            r.ms += x.ms;
            po.set(x.priyom, r);
          }
          e.priyomy = [...po.values()]
            .map((r) => ({ ...r, ms: Math.round(r.ms / r.vsego) }))
            .sort((a, b) => b.oshibok - a.oshibok || b.vsego - a.vsego);
          e.bez_podrobnostey = Math.max(
            0,
            (d.u.marks.get(key) ?? 0) - ph.reduce((sum, x) => sum + x.plus, 0),
          );
        }
        return e;
      }),
    });
  }
  function dz2Uchenik(fn, body, uid, pg) {
    const ok = (b) => ({ status: 200, body: b });
    if (fn === 'dz2_moi') {
      return ok(
        dz2
          .filter((d) => dz2Vidno(d, uid))
          .map((d) => {
            dz2Prepare(d);
            const items = d.p.items ?? [];
            return {
              id: d.id,
              title: d.p.title,
              after_due: d.p.after_due ?? 'late_ok',
              kontrol: d.p.kontrol ?? false,
              status: dz2Status(d, uid),
              items: items.length,
              items_done: items.filter((it) => dz2Progress(d, it, uid).completed).length,
              tutor_name: profiles.get(d.tutor_id)?.display_name,
              ...(d.p.due_at ? { due_at: d.p.due_at } : {}),
              ...(d.u.sdano.has(uid) ? { submitted_at: d.u.sdano.get(uid).at } : {}),
            };
          }),
      );
    }
    if (fn === 'dz2_open' || fn === 'dz2_submit') {
      const d = dz2.find((x) => x.id === body.p_id && dz2Vidno(x, uid));
      if (d === undefined) return pg('42501', 'not_your_homework');
      dz2Prepare(d);
      if (fn === 'dz2_submit') {
        const why = dz2Zakryto(d, uid);
        if (why !== null) return pg('23514', why);
        const late = dz2DuePassed(d);
        d.u.sdano.set(uid, { at: new Date().toISOString(), late });
        d.u.events.push({ user_id: d.tutor_id, event: 'submitted', from: uid });
        uvedDobavit(d.tutor_id, 'dz_sdano', d.id, {
          uchenik: uid,
          ...(late ? { pozdno: true } : {}),
        });
        return ok({ status: late ? 'late' : 'submitted' });
      }
      const zakryto = dz2Zakryto(d, uid);
      return ok({
        id: d.id,
        title: d.p.title,
        ...(d.p.note ? { note: d.p.note } : {}),
        ...(d.p.due_at ? { due_at: d.p.due_at } : {}),
        after_due: d.p.after_due ?? 'late_ok',
        hints_allowed: d.p.hints_allowed ?? true,
        ...(d.p.attempts_limit ? { attempts_limit: d.p.attempts_limit } : {}),
        solutions_when: d.p.solutions_when ?? 'instant',
        kontrol: d.p.kontrol ?? false,
        status: dz2Status(d, uid),
        ...(zakryto === null ? {} : { zakryto }),
        ...(d.u.vozvrat.get(uid)?.comment ? { return_comment: d.u.vozvrat.get(uid).comment } : {}),
        ...(d.u.kommentarii.get(uid) ? { comment: d.u.kommentarii.get(uid) } : {}),
        items: (d.p.items ?? []).map((it) => ({
          id: it.id,
          position: it.position,
          kind: it.kind,
          task_no: it.task_no,
          title: it.title,
          spec: it.spec ?? {},
          goal_kind: it.goal_kind ?? 'all',
          ...(it.goal_n ? { goal_n: it.goal_n } : {}),
          progress: dz2Progress(d, it, uid),
          ...(it.tasks === undefined || it.tasks.length === 0
            ? {}
            : {
                tasks: dz2Tasks(d, it, uid).map((t) => {
                  const a = dz2Otvet(d, t, uid);
                  return {
                    id: t.id,
                    position: t.position,
                    kind: t.kind,
                    task_ref: t.task_ref,
                    question_html: t.question_html,
                    ...(t.risunok ? { risunok: t.risunok } : {}),
                    state: a.state,
                    attempts: a.attempts,
                    hint_steps: a.hint_steps,
                    ...(a.entries.length ? { answers: a.entries } : {}),
                    ...(dz2ReshenieMozhno(d, a.state)
                      ? { solution: { answer: t.answer, razbor: t.razbor ?? null } }
                      : {}),
                  };
                }),
              }),
        })),
      });
    }
    if (fn === 'dz2_check' || fn === 'dz2_hint') {
      const found = dz2Najti(uid, (d, it) => {
        const t = dz2Tasks(d, it, uid).find((x) => x.id === body.p_task);
        return t === undefined ? undefined : { d, it, t };
      });
      if (found === null) return pg('42501', 'not_your_task');
      const { d, t } = found;
      const why = dz2Zakryto(d, uid);
      if (why !== null) return pg('23514', why);
      const key = `${uid}|${t.id}`;
      const a = { ...dz2Otvet(d, t, uid) };
      if (fn === 'dz2_hint') {
        if (d.p.hints_allowed === false)
          return pg('23514', 'not_allowed: подсказки в этом ДЗ выключены');
        const step = t.razbor?.shagi?.[body.p_step - 1] ?? null;
        if (step !== null && a.state === 'open') a.hint_steps = Math.max(a.hint_steps, body.p_step);
        d.u.otvety.set(key, a);
        return ok({ step });
      }
      if (a.state !== 'open') return ok({ kind: 'closed', state: a.state });
      const n = normalno(body.p_answer);
      if (n === null) {
        a.entries = [
          ...a.entries,
          { a: body.p_answer, ok: false, vid: 'format', at: new Date().toISOString() },
        ];
        d.u.otvety.set(key, a);
        return ok({ kind: 'format' });
      }
      const right = n === normalno(t.answer);
      a.attempts += 1;
      a.entries = [
        ...a.entries,
        { a: body.p_answer, ok: right, vid: 'answer', at: new Date().toISOString() },
      ];
      const lim = d.p.attempts_limit ?? null;
      a.state = right ? 'right' : lim !== null && a.attempts >= lim ? 'wrong' : 'open';
      a.order = Date.now() + Math.random();
      d.u.otvety.set(key, a);
      return ok({
        kind: right ? 'right' : 'wrong',
        state: a.state,
        attempts: a.attempts,
        left: lim === null ? null : Math.max(lim - a.attempts, 0),
        solution: dz2ReshenieMozhno(d, a.state)
          ? { answer: t.answer, razbor: t.razbor ?? null }
          : null,
      });
    }
    /* Ответ по карточке: как в базе (20261218130000_dz2_kartochki.sql) —
       done = число разных карточек, не меньше прежнего. */
    if (fn === 'dz2_kartochka') {
      const found = dz2Najti(uid, (d, it) =>
        it.id === body.p_item && it.kind === 'kartochki' ? { d, it } : undefined,
      );
      if (found === null) return pg('42501', 'not_your_task');
      const { d, it } = found;
      const why = dz2Zakryto(d, uid);
      if (why !== null) return pg('23514', why);
      if (typeof body.p_card !== 'string' || typeof body.p_znayu !== 'boolean') {
        return pg('22023', 'bad_kartochka');
      }
      const key = `${uid}|${it.id}`;
      const karty = d.u.kartochki.get(key) ?? new Map();
      const k = karty.get(body.p_card) ?? { znayu: 0, ne_znayu: 0, tekst: '' };
      if (body.p_znayu) k.znayu += 1;
      else k.ne_znayu += 1;
      k.posledniy = body.p_znayu;
      k.tekst = String(body.p_tekst ?? k.tekst).slice(0, 300);
      karty.set(body.p_card, k);
      d.u.kartochki.set(key, karty);
      d.u.marks.set(key, Math.max(d.u.marks.get(key) ?? 0, karty.size));
      return ok(dz2Progress(d, it, uid));
    }
    if (fn === 'dz2_mark') {
      const found = dz2Najti(uid, (d, it) =>
        it.id === body.p_item && ['kartochki', 'teoriya'].includes(it.kind) ? { d, it } : undefined,
      );
      if (found === null) return pg('42501', 'not_your_task');
      const { d, it } = found;
      const why = dz2Zakryto(d, uid);
      if (why !== null) return pg('23514', why);
      const key = `${uid}|${it.id}`;
      d.u.marks.set(
        key,
        Math.max(d.u.marks.get(key) ?? 0, Math.min(Math.max(body.p_done, 0), 500)),
      );
      return ok(dz2Progress(d, it, uid));
    }
    if (fn === 'dz2_ustnyy') {
      /* Как в базе: подходы складываются, засчитывается то, что в цели. */
      const found = dz2Najti(uid, (d, it) =>
        it.id === body.p_item && it.kind === 'ustnyy' ? { d, it } : undefined,
      );
      if (found === null) return pg('42501', 'not_your_task');
      const { d, it } = found;
      const why = dz2Zakryto(d, uid);
      if (why !== null) return pg('23514', why);
      const key = `${uid}|${it.id}`;
      const plus =
        it.spec?.cel === 'vremya'
          ? Math.min(Math.max(body.p_sek, 0), 3600)
          : Math.min(Math.max(body.p_verno, 0), 500);
      d.u.marks.set(key, Math.min((d.u.marks.get(key) ?? 0) + plus, 3600));
      return ok(dz2Progress(d, it, uid));
    }
    if (fn === 'dz2_ustnyy_podhod') {
      /* Как в базе (…_dz2_ustnyy_podhody.sql): подход целиком, верные
         считает «база» по выражению примера, повтор id не удваивает. */
      const found = dz2Najti(uid, (d, it) =>
        it.id === body.p_item && it.kind === 'ustnyy' ? { d, it } : undefined,
      );
      if (found === null) return pg('42501', 'not_your_task');
      const { d, it } = found;
      /* Сервер без новой миграции: функции нет — сайт пишет прежним dz2_ustnyy. */
      if (d.netPodhoda === true)
        return {
          status: 404,
          body: {
            code: 'PGRST202',
            message: 'Could not find the function public.dz2_ustnyy_podhod(p, p_item) in the schema cache',
            details: null,
            hint: null,
          },
        };
      const p = body.p ?? {};
      d.u.podhody ??= [];
      if (d.u.podhody.some((x) => x.id === p.id)) return ok(dz2Progress(d, it, uid));
      const why = dz2Zakryto(d, uid);
      if (why !== null) return pg('23514', why);
      if (!Array.isArray(p.primery) || p.primery.length > 500) return pg('23514', 'bad_podhod');
      const primery = p.primery.map((x, i) => {
        let otvet = null;
        try {
          otvet = chisloStr(chisloVychislit(x.expr));
        } catch {
          otvet = null;
        }
        const otvety = Array.isArray(x.otvety) ? [...x.otvety] : undefined;
        const verno =
          otvety === undefined
            ? otvet !== null && x.vvod === otvet
            : x.vvod.split(';').sort().join(';') === [...otvety].sort().join(';');
        return { ...x, pos: i + 1, otvet: otvety?.[0] ?? otvet, verno };
      });
      const verno = primery.filter((x) => x.verno).length;
      const plus = it.spec?.cel === 'vremya' ? Math.min(Math.max(p.sek, 0), 3600) : verno;
      d.u.podhody.push({
        id: p.id,
        item_id: it.id,
        user_id: uid,
        created_at: new Date().toISOString(),
        rezhim: p.rezhim,
        sek: p.sek,
        vsego: primery.length,
        verno,
        plus,
        primery,
      });
      const key = `${uid}|${it.id}`;
      d.u.marks.set(key, Math.min((d.u.marks.get(key) ?? 0) + plus, 3600));
      return ok({ ...dz2Progress(d, it, uid), verno, vsego: primery.length });
    }
    return pg('P0001', 'unknown');
  }

  return {
    handle,
    tarif,
    shkoly,
    dz,
    zhurnal,
    zhurnalVarianty,
    dz2,
    uved,
    uvedNastroyki,
    uvedFlag,
    uvedDobavit,
    pushSubs,
    pushState,
    users,
    mailbox,
    kits,
    profiles,
    consents,
    parents,
    storage,
    classes,
    members,
    edition,
    seedClass,
  };
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers':
    'apikey, authorization, content-type, x-client-info, x-supabase-api-version, prefer, accept, accept-profile, content-profile',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'access-control-expose-headers': 'content-range',
};

async function installMock(context, mock) {
  await context.route(`${SUPABASE}/**`, async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: CORS });
      return;
    }
    const headers = Object.fromEntries(
      Object.entries(req.headers()).map(([k, v]) => [k.toLowerCase(), v]),
    );
    let out;
    try {
      out = mock.handle(req.method(), req.url(), headers, req.postData());
    } catch (e) {
      out = { status: 500, body: { msg: `мок упал: ${e.message}` } };
    }
    /* Страницы рассыльщика (ссылка «Подтвердите почту») — HTML как есть. */
    const html = String(out.headers?.['content-type'] ?? '').startsWith('text/html');
    await route.fulfill({
      status: out.status,
      headers: {
        ...CORS,
        ...(out.headers ?? {}),
        'content-type': html ? 'text/html; charset=utf-8' : 'application/json',
      },
      body:
        out.body === null || out.body === undefined
          ? ''
          : html
            ? out.body
            : JSON.stringify(out.body),
    });
  });
}

/* ── Браузер ───────────────────────────────────────────────────── */

/* Баннер cookie (components/CookieNotice.tsx) на телефоне закрывает низ
   экрана, и клик по кнопке формы попадал бы в него. Здесь проверяется
   вход, а не баннер: браузер — с уже прочитанным баннером. */
const browser = bezBanneraCookie(
  await chromium.launch({
    args: ['--no-sandbox'],
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
  }),
);

if (SHOTS !== null) fs.mkdirSync(SHOTS, { recursive: true });
async function shot(page, name) {
  if (SHOTS === null) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: false });
}

/** Консоль страницы: ошибки копятся, их не должно быть ни в одном сценарии.
    Исключение одно: Chromium сам пишет «Failed to load resource … 4xx» на
    любой ответ службы входа с кодом ошибки (неверный пароль, адрес не в
    списке). Это запись браузера о сетевом ответе, а не ошибка сайта —
    такая строка есть у любого сайта с формой входа. Всё остальное,
    включая исключения в коде страницы, роняет проверку. */
function watchConsole(page, bucket) {
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const fromService = (m.location()?.url ?? '').startsWith(SUPABASE);
    if (fromService && /Failed to load resource/.test(m.text())) return;
    bucket.push(`console: ${m.text()}`);
  });
  page.on('pageerror', (e) => bucket.push(`pageerror: ${e.message}`));
}

async function noHorizontalScroll(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

/** Шапка и первый экран главной на телефоне: что видно и где стоит. */
async function phoneHead(page) {
  return page.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || getComputedStyle(el).visibility === 'hidden') return null;
      return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right, bottom: r.bottom };
    };
    const q = (sel) => document.querySelector(sel);
    const login = q('.site-head a.auth-widget__login');
    const logo = q('.site-head .logo');
    /* Прежний первый экран (HeroSection, база) и синяя сцена (SumerkiHero). */
    const hero = q('.hero__start, .sm-start');
    const lead = q('.hero__lead, .sm__lid');
    const door = q('.hero__doors, .sm-dver');
    const heroBox = box(hero);
    return {
      login: box(login),
      loginText: login?.innerText.trim() ?? null,
      /* Значок есть в разметке, но в публичной шапке без переключателя
         темы скрыт — считается только видимый. */
      loginIcon: box(login?.querySelector('.auth-login__ico') ?? null) !== null,
      burger: box(q('.site-head .burger')),
      level: box(q('.site-head .site-head__level')),
      /* Правый край видимой части логотипа: название, вылезшее из ужатого
         блока, наезжало на «Профиль / База». */
      logoInkRight: logo
        ? Math.max(
            ...[logo, ...logo.querySelectorAll('*')].map((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 1
                ? Math.min(
                    r.right,
                    logo.getBoundingClientRect().right +
                      (getComputedStyle(logo).overflow === 'hidden' ? 0 : 1e4),
                  )
                : 0;
            }),
          )
        : null,
      startVisible: box(q('.site-head .site-head__start')) !== null,
      logo: box(logo),
      nameVisible:
        box(logo?.querySelector('.logo__name') ?? null) !== null &&
        (logo?.querySelector('.logo__name')?.getBoundingClientRect().width ?? 0) > 1,
      heroStart: heroBox,
      /* Ширина содержимого первого экрана — по дверям (у прежнего
         первого экрана это ряд дверей, у синей сцены — сама дверь). */
      doorW: door?.getBoundingClientRect().width ?? null,
      heroStartHref: hero?.getAttribute('href') ?? null,
      heroOrder:
        heroBox !== null &&
        lead !== null &&
        door !== null &&
        heroBox.y >= lead.getBoundingClientRect().bottom &&
        heroBox.bottom <= door.getBoundingClientRect().top,
    };
  });
}

async function newPage(mock, width, errors) {
  const context = await browser.newContext({
    viewport: { width, height: width < 500 ? 844 : 900 },
    deviceScaleFactor: 1,
    hasTouch: width < 500,
  });
  await installMock(context, mock);
  const page = await context.newPage();
  watchConsole(page, errors);
  return { context, page };
}

const LOGIN = 'a.auth-widget__login';
const AVATAR = '.auth-widget__button';

/* ── Сборка без входа ──────────────────────────────────────────── */

async function runDisabled() {
  const errors = [];
  const { context, page } = await newPage(makeMock(), 1440, errors);
  await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
  check((await page.locator(LOGIN).count()) === 0, 'главная: кнопки «Войти» нет');
  check((await page.locator('.auth-widget').count()) === 0, 'главная: блока аккаунта нет');
  check(
    (await page.locator('.site-head__cta .btn--primary').innerText()).includes('Начать бесплатно'),
    'главная: «Начать бесплатно» на месте, как раньше',
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('.burger');
  await page.waitForSelector('#site-menu');
  check(
    !(await page.locator('#site-menu').innerText()).includes('Войти'),
    'меню телефона: «Войти» нет',
  );
  await page.goto(`${SITE}/zadaniya/grafiki-funkciy/linear/`, { waitUntil: 'networkidle' });
  check(
    (await page
      .locator('.site-head--kabinet .auth-widget, .site-head--kabinet ' + LOGIN)
      .count()) === 0,
    'оболочка заданий: входа нет',
  );
  check(
    (await page.locator('.topbar__user').count()) === 0,
    'оболочка заданий: выдуманного пользователя в шапке нет',
  );
  for (const p of ['/voyti/', '/kabinet/', '/voyti/podtverzhdenie/', '/voyti/novyy-parol/']) {
    const res = await page.goto(`${SITE}${p}`, { waitUntil: 'networkidle' });
    check(
      res.ok() && (await page.locator('body').innerText()).includes('Вход пока недоступен'),
      `${p}: «Вход пока недоступен»`,
    );
  }
  /* Адреса сервиса и SDK в сборке нет. */
  let supabaseTrace = 0;
  for (const f of walk(path.join(OUT, '_next'))) {
    if (!f.endsWith('.js')) continue;
    const t = fs.readFileSync(f, 'utf8');
    if (t.includes('supabase.co') || t.includes('GoTrueClient')) supabaseTrace += 1;
  }
  check(supabaseTrace === 0, 'в сборке без входа нет следов SDK и адреса сервиса');
  check(
    errors.length === 0,
    `ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
  );
  await context.close();
}

function* walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}

/* ── Сборка со входом ──────────────────────────────────────────── */

/* Прогресс №8 прежнего формата: при входе он сворачивается в журнал LOG_8,
   в аккаунт уходит журнал, а сам прежний ключ остаётся в браузере. */
const PROGRESS_8 = 'budetege:vychisleniya-8:v1';
const LOG_8 = 'budetege:vychisleniya-8:log:v1';
const PREP_8 = 'budetege:vychisleniya-8:prep:v1';

/** Отметить обязательные галочки регистрации: документы и 14+. */
async function tickConsents(page) {
  await page.check('input[name="accept-dokumenty"]');
  await page.check('input[name="accept-vozrast"]');
}

/** Вкладка кабинета «Профиль». */
async function openProfile(page) {
  await page.click('.kabinet__tabs [role="tab"]:has-text("Профиль")');
  await page.waitForSelector('[data-section="profile"]');
}

async function login(page, email, password) {
  await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL(`${SITE}/kabinet/`);
  await page.waitForSelector('.kabinet');
}

/** Зарегистрировать и подтвердить почту прямо в моке, без формы. */
function registerInMock(mock, email, password, name, role, extra = {}) {
  mock.handle(
    'POST',
    `${SUPABASE}/auth/v1/signup`,
    {},
    JSON.stringify({ email, password, data: signupData(name, role, extra) }),
  );
  mock.users.get(email).confirmed = true;
  mock.users.get(email).pochtaOk = true;
  /* Письмо «Подтвердите почту» этому аккаунту больше не нужно. */
  for (let i = mock.mailbox.length - 1; i >= 0; i -= 1) {
    if (mock.mailbox[i].to === email && mock.mailbox[i].type === 'pochta')
      mock.mailbox.splice(i, 1);
  }
}

async function runEnabled() {
  const mock = makeMock();
  const errors = [];

  /* 1. Шапка до входа, 1440 и 390. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
    check((await page.locator(LOGIN).count()) === 1, 'главная 1440: кнопка «Войти» есть');
    check(
      (await page.locator(LOGIN).innerText()).trim() === 'Войти',
      'главная 1440: на кнопке видно слово «Войти»',
    );
    /* Регистрация открыта (REGISTRATION_OPEN): «Начать бесплатно»
       ведёт на вкладку «Регистрация» страницы входа. */
    check(
      (await page.locator('.site-head__cta .btn--primary').getAttribute('href')) ===
        '/voyti/?vkladka=registraciya',
      'главная: «Начать бесплатно» ведёт на регистрацию',
    );
    check(
      !(await page.locator('.site-head .auth-login__ico').isVisible()),
      'главная 1440: у «Войти» нет значка-дубля',
    );
    check(
      await page.locator('.site-head__cta .btn--primary').isVisible(),
      'главная 1440: «Начать бесплатно» — основная кнопка в шапке',
    );
    check(
      !(await page.locator('.hero__start, .sm-start').isVisible()),
      'главная 1440: на первом экране «Начать бесплатно» не повторяется',
    );
    await shot(page, 'shapka-do-vhoda-1440');
    await context.close();
  }
  /* Телефон: в шапке знак с названием, «Войти» словом (вторичная
     таблетка, без значка) и бургер; «Начать бесплатно» в шапке нет —
     она на первом экране главной, под лидом, над дверями. Тап-зоны не
     меньше 44×44, ничего не налезает, прокрутки вбок нет и на 320. */
  for (const width of [320, 375, 390, 430]) {
    const { context, page } = await newPage(mock, width, errors);
    await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
    check(await noHorizontalScroll(page), `главная ${width}: горизонтальной прокрутки нет`);
    const head = await phoneHead(page);
    check(head.login !== null, `главная ${width}: «Войти» видна в шапке`);
    check(head.loginText === 'Войти', `главная ${width}: на кнопке слово «Войти»`);
    /* На телефоне рядом с переключателем темы «Войти» — кружок 44×44 со
       значком, слово — для скринридера (auth-widget.css). */
    check(head.loginIcon, `главная ${width}: «Войти» — кружок со значком`);
    check(
      head.login !== null && head.login.w >= 44 && head.login.h >= 44,
      `главная ${width}: «Войти» не меньше 44×44`,
    );
    check(
      head.burger !== null && head.burger.w >= 44 && head.burger.h >= 44,
      `главная ${width}: бургер не меньше 44×44`,
    );
    check(!head.startVisible, `главная ${width}: «Начать бесплатно» в шапке нет`);
    /* До 480px от логотипа остаётся знак (site.css), рядом «Профиль / База». */
    check(
      width < 480 || head.nameVisible,
      `главная ${width}: название сайта видно рядом со знаком`,
    );
    check(
      head.level !== null && head.logoInkRight !== null && head.logoInkRight <= head.level.x,
      `главная ${width}: логотип не налезает на «Профиль / База»`,
    );
    check(
      head.login !== null && (head.logo === null || head.logo.right <= head.login.x - 4),
      `главная ${width}: логотип не налезает на «Войти»`,
    );
    check(
      head.login !== null && head.burger !== null && head.login.right <= head.burger.x,
      `главная ${width}: «Войти» не налезает на бургер`,
    );
    check(head.burger !== null && head.burger.right <= width, `главная ${width}: бургер в экране`);
    check(
      head.heroStart !== null &&
        head.doorW !== null &&
        head.heroStart.w >= head.doorW - 1 &&
        head.heroStart.w >= width - 64 &&
        head.heroStart.h >= 44,
      `главная ${width}: «Начать бесплатно» на первом экране во всю ширину содержимого`,
    );
    check(
      head.heroStartHref === '/voyti/?vkladka=registraciya',
      `главная ${width}: «Начать бесплатно» ведёт на регистрацию (регистрация открыта)`,
    );
    check(head.heroOrder, `главная ${width}: «Начать бесплатно» под лидом и над дверями`);
    if (width === 390) {
      check(
        (await page.locator(LOGIN).getAttribute('href')) === '/voyti/',
        'главная 390: «Войти» ведёт на /voyti/',
      );
      await shot(page, 'shapka-do-vhoda-390');
      /* На прокрутке шапка не сжимается — та же, что в кабинете
         (одна шапка на весь сайт, VerhneeMenu). */
      await page.evaluate(() => window.scrollTo(0, 300));
      await page.waitForTimeout(400);
      const head = await page.evaluate(() =>
        document.querySelector('.site-head').getBoundingClientRect(),
      );
      check(head.height === 64 && head.top === 0, 'прокрутка: шапка 64px и у верха');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.click('.burger');
      await page.waitForSelector('#site-menu');
      check(
        (await page.locator('#site-menu a[href="/voyti/"]').count()) === 1,
        'меню телефона: пункт «Войти» есть',
      );
      await shot(page, 'menyu-390');
    }
    await context.close();
  }

  /* 2. Страница входа; регистрация в один экран: почта, пароль, роль и
        две галочки, подсказки под полями; без галочек запрос не уходит;
        чужая почта — «по приглашению». */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    check((await page.locator('h1').innerText()) === 'Вход', '/voyti/: заголовок «Вход»');
    await shot(page, 'vhod-1440');
    await page.click('[role="tab"]:has-text("Зарегистрироваться")');
    for (const lishnee of ['name', 'birth-year', 'parent-email']) {
      check(
        (await page.locator(`input[name="${lishnee}"]`).count()) === 0,
        `в форме регистрации нет поля ${lishnee}`,
      );
    }
    check(
      (await page.locator('.auth-form input[name="email"] ~ .field__msg').innerText()).includes(
        'Gmail',
      ),
      'подсказка под почтой: подойдёт любая, в том числе Gmail',
    );
    await page.fill('input[name="email"]', 'chuzhoy@yandex.ru');
    await page.fill('input[name="password"]', 'parol-dlinnyy-1');
    {
      const roleCards = await page.locator('.role-card').allInnerTexts();
      check(
        roleCards.some((t) => t.includes('Я учитель')) &&
          roleCards.some((t) => t.includes('Я ученик')) &&
          !roleCards.some((t) => /репетитор/i.test(t)),
        'выбор роли «Кто вы?»: «Я ученик» и «Я учитель», без «репетитора»',
      );
    }
    await page.click('.role-card[data-role="student"]');
    check(
      (await page.locator('input[name="birth-year"]').count()) === 0,
      'ученику год рождения не нужен',
    );
    await page.click('.role-card[data-role="tutor"]');
    check(
      (await page.locator('.consent-checks input[type="checkbox"]').count()) === 3 &&
        (await page.locator('.consent-checks input[name="accept-pisma"]').count()) === 1,
      'галочек три: документы, 14+ и письма по желанию',
    );
    const docLinks = await page
      .locator('.consent-checks a')
      .evaluateAll((list) => list.map((a) => a.getAttribute('href')));
    check(
      docLinks.includes('/soglashenie/') &&
        docLinks.includes('/soglasie/') &&
        docLinks.includes('/politika/'),
      'галочка документов со ссылками на соглашение, согласие и политику',
    );
    check(
      (await page.locator('label:has(input[name="accept-vozrast"])').innerText()).includes(
        'Мне есть 14 лет',
      ),
      'вторая галочка: «Мне есть 14 лет, либо регистрация согласована с родителем…»',
    );
    await shot(page, 'registraciya-1440');

    /* Без галочек запрос не уходит. */
    const before = mock.users.size;
    let asked = false;
    page.on('request', (r) => {
      if (r.url().includes('/auth/v1/signup')) asked = true;
    });
    await page.click('button[type="submit"]');
    await page.waitForSelector('.field__msg--error');
    check(
      (await page.locator('.field__msg--error').innerText()).startsWith(
        'Отметьте первые две галочки',
      ),
      'без галочек: «Отметьте первые две галочки…»',
    );
    check(!asked && mock.users.size === before, 'без галочек запрос на сервер не уходит');

    await tickConsents(page);
    await page.click('button[type="submit"]');
    await page.waitForFunction(
      () =>
        document.querySelector('.field__msg--error')?.textContent ===
        'Регистрация пока по приглашению.',
    );
    check(
      (await page.locator('.field__msg--error').innerText()) === 'Регистрация пока по приглашению.',
      'чужая почта: «Регистрация пока по приглашению.»',
    );
    const html = await page.content();
    check(
      !html.includes('svoy@yandex.ru') && !html.includes('invite_only'),
      'чужая почта: ни разрешённых адресов, ни технических слов на экране',
    );
    check(errors.length === 0, 'чужая почта: ошибок в консоли нет');
    await context.close();
  }

  /* 2а. Gmail регистрируется; опечатка в домене ловится до отправки;
        скрытое поле отсекает бота. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    let asked = 0;
    page.on('request', (r) => {
      if (r.url().includes('/auth/v1/signup')) asked += 1;
    });
    await page.goto(`${SITE}/voyti/?vkladka=registraciya`, { waitUntil: 'networkidle' });
    const email = page.locator('input[name="email"]');

    /* Опечатка: домен не принимает почту — подсказка, запрос не уходит. */
    await email.fill('ivan@gmial.com');
    await page.locator('input[name="password"]').click();
    await page.waitForFunction(() =>
      document.querySelector('.auth-form .field__msg--error')?.textContent?.includes('опечатка'),
    );
    check(true, 'gmial.com: подсказка об опечатке после ухода с поля');
    await page.fill('input[name="password"]', 'parol-dlinnyy-1');
    await page.click('.role-card[data-role="tutor"]');
    await tickConsents(page);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(300);
    check(asked === 0, 'gmial.com: запрос регистрации не уходит');

    /* Бот заполнил скрытое поле — база отказывает, аккаунта нет. */
    await email.fill('zarubezh@gmail.com');
    await page.evaluate(() => {
      const hp = document.querySelector('input[name="website"]');
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      set.call(hp, 'http://spam.example');
      hp.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.click('button[type="submit"]');
    await page.waitForSelector('.field__msg--error');
    check(!mock.users.has('zarubezh@gmail.com'), 'скрытое поле заполнено: аккаунт не создан');
    check(
      !(await page.content()).includes('signup_rejected'),
      'скрытое поле: технического слова на экране нет',
    );
    await context.close();
  }
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/voyti/?vkladka=registraciya`, { waitUntil: 'networkidle' });
    await page.fill('input[name="email"]', 'zarubezh@gmail.com');
    await page.fill('input[name="password"]', 'parol-dlinnyy-1');
    await page.click('.role-card[data-role="tutor"]');
    check(
      !(await page.isChecked('input[name="accept-pisma"]')),
      'галочка «письма о подготовке» по умолчанию снята',
    );
    await tickConsents(page);
    await page.click('button[type="submit"]');
    /* Учитель после регистрации — сразу в мастер «Соберите первый вариант». */
    await page.waitForURL(`${SITE}/kabinet/pervyy-variant/`);
    await page.waitForSelector('[data-testid="master-shag"]');
    check(true, 'учитель после регистрации: мастер первого варианта');
    await page.goto(`${SITE}/kabinet/pervye-shagi/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.ps__kartochka');
    check(mock.users.has('zarubezh@gmail.com'), 'gmail.com: аккаунт создан без третьей галочки');
    check(
      mock.users.get('zarubezh@gmail.com')?.meta.accept_pisma === false,
      'без галочки «письма» согласие на письма не уходит',
    );
    {
      const me = mock.users.get('zarubezh@gmail.com');
      const kinds = mock.consents
        .filter((c) => c.user_id === me.id)
        .map((c) => c.kind)
        .sort();
      check(
        JSON.stringify(kinds) === JSON.stringify(['soglashenie', 'soglasie', 'vozrast_14'].sort()),
        `согласия: два документа и 14+ (${kinds.join(', ')})`,
      );
    }
    const kartochki = await page.locator('.ps__nazvanie').allInnerTexts();
    check(
      kartochki.length === 3 &&
        kartochki[0].includes('вариант') &&
        kartochki[1].includes('ДЗ') &&
        kartochki[2].includes('лист учителя'),
      `первые шаги учителя: собрать вариант → выдать ДЗ → лист учителя (${kartochki.join(' | ')})`,
    );
    check(
      (await page.locator('[data-testid="pochta-plashka"]').count()) === 1,
      'почта не подтверждена: мягкая плашка на месте',
    );
    check(await noHorizontalScroll(page), 'первые шаги 1440: горизонтальной прокрутки нет');
    await shot(page, 'pervye-shagi-1440');

    /* «Отправить письмо ещё раз» — второе письмо, потом пауза. */
    const pisem = mock.mailbox.length;
    await page.click('[data-testid="pochta-eshche-raz"]');
    await page.waitForFunction(() =>
      document.querySelector('[data-testid="pochta-plashka"]')?.textContent?.includes('через'),
    );
    check(mock.mailbox.length === pisem + 1, 'повторное письмо ушло');

    /* Оплата без подтверждения: кнопка неактивна, плашка объясняет. */
    await page.goto(`${SITE}/oplata/?srok=d30`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="oplata-knopka"]');
    check(
      await page.locator('[data-testid="oplata-knopka"]').isDisabled(),
      'оплата без подтверждения почты: кнопка неактивна',
    );
    check(
      (await page.locator('[data-testid="pochta-plashka"]').innerText()).includes('чек'),
      'оплата без подтверждения: плашка объясняет, зачем почта',
    );
    check(errors.length === 0, `gmail и первые шаги: ошибок в консоли нет (${errors.join(' | ')})`);
    await context.close();
    /* Дальше сценарий ждёт пустой почтовый ящик и одного нового
       пользователя — убираем этот аккаунт и его письма. */
    const gm = mock.users.get('zarubezh@gmail.com');
    mock.users.delete(gm.email);
    mock.profiles.delete(gm.id);
    for (let i = mock.consents.length - 1; i >= 0; i -= 1) {
      if (mock.consents[i].user_id === gm.id) mock.consents.splice(i, 1);
    }
    mock.mailbox.splice(0);
  }
  /* Первые две минуты (docs/pervye-minuty.md): учитель — мастер из трёх
     шагов с готовыми ответами, вариант собирается сам, над листом —
     «Что дальше» с двумя действиями; ученик — одна задача с подсказкой. */
  for (const width of [360, 430]) {
    const { context, page } = await newPage(mock, width, errors);
    const email = `master${width}@yandex.ru`;
    await page.goto(`${SITE}/voyti/?vkladka=registraciya`, { waitUntil: 'networkidle' });
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', 'parol-dlinnyy-1');
    await page.click('.role-card[data-role="tutor"]');
    await tickConsents(page);
    await page.click('button[type="submit"]');
    await page.waitForURL(`${SITE}/kabinet/pervyy-variant/`);
    await page.waitForSelector('[data-testid="master-shag"]');
    check(
      (await page.locator('[data-testid="master-shag"]').innerText()).includes('1'),
      `мастер ${width}: шаг 1 из 3`,
    );
    check(
      (await page.locator('.ms__variant[data-vybran]').count()) === 1,
      `мастер ${width}: ответ уже выбран — можно сразу «Дальше»`,
    );
    check(await noHorizontalScroll(page), `мастер ${width}: горизонтальной прокрутки нет`);
    {
      const r = await page.locator('[data-testid="master-dalshe"]').boundingBox();
      check(
        r !== null && r.y + r.height <= 844 && r.height >= 44,
        `мастер ${width}: «Дальше» на первом экране`,
      );
    }
    await shot(page, `pervyy-variant-shag1-${width}`);
    /* Обновить страницу — мастер остаётся (не уводит на вход). */
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="master-shag"]');
    check(
      page.url() === `${SITE}/kabinet/pervyy-variant/`,
      `мастер ${width}: после обновления страница та же`,
    );
    await page.click('[data-testid="master-dalshe"]');
    await page.waitForFunction(() =>
      document.querySelector('[data-testid="master-shag"]')?.textContent?.includes('2'),
    );
    await page.click('[data-testid="master-dalshe"]');
    await page.waitForFunction(() =>
      document.querySelector('[data-testid="master-shag"]')?.textContent?.includes('3'),
    );
    await shot(page, `pervyy-variant-shag3-${width}`);
    await page.click('[data-testid="master-dalshe"]');
    await page.waitForURL(/\/variant\/$/);
    await page.waitForSelector('[data-testid="chto-dalshe"]');
    check(true, `мастер ${width}: три раза «Дальше» — лист собран без настроек`);
    {
      const knopki = await page
        .locator(
          '[data-testid="chto-dalshe"] .btn, [data-testid="chto-dalshe"] a, [data-testid="chto-dalshe"] button',
        )
        .count();
      check(knopki <= 2, `«Что дальше» ${width}: не больше двух действий (${knopki})`);
      check(
        (await page.locator('[data-testid="chto-dalshe-pdf"]').count()) === 1,
        `«Что дальше» ${width}: учителю — PDF`,
      );
      /* Прокрутка плавная — ждём, пока лист доедет до экрана. */
      const vidno = await page
        .waitForFunction(
          () => {
            const r = document
              .querySelector('[data-testid="chto-dalshe"]')
              ?.getBoundingClientRect();
            return r !== undefined && r.top >= 0 && r.top < window.innerHeight / 2;
          },
          null,
          { timeout: 5000 },
        )
        .then(
          () => true,
          () => false,
        );
      check(vidno, `«Что дальше» ${width}: после сборки экран прокручен к листу`);
    }
    check(!page.url().includes('sobrat'), `мастер ${width}: ?sobrat=1 убран из адреса`);
    check(await noHorizontalScroll(page), `«Что дальше» ${width}: горизонтальной прокрутки нет`);
    await shot(page, `chto-dalshe-uchitel-${width}`);
    /* Второй раз «Что дальше» не показывается. */
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('.var-btn--tyoplyy');
    await page.waitForSelector('.var-kit');
    check(
      (await page.locator('[data-testid="chto-dalshe"]').count()) === 0,
      `«Что дальше» ${width}: только после первого листа`,
    );
    await context.close();
  }
  {
    const { context, page } = await newPage(mock, 390, errors);
    await page.goto(`${SITE}/voyti/?vkladka=registraciya`, { waitUntil: 'networkidle' });
    await page.fill('input[name="email"]', 'uchenik390@yandex.ru');
    await page.fill('input[name="password"]', 'parol-dlinnyy-1');
    await page.click('.role-card[data-role="student"]');
    await tickConsents(page);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/trenazher\//);
    await page.waitForSelector('.trn-podskazka-knopka');
    check(true, 'ученик после регистрации: одна задача тренажёра, кнопка подсказки на месте');
    await page.click('.trn-podskazka-knopka');
    await page.waitForSelector('.trn-podskazka');
    check(
      (await page.locator('.trn-podskazka').innerText()).trim().length > 10,
      'ученик: подсказка открывается',
    );
    check(await noHorizontalScroll(page), 'первая задача 390: горизонтальной прокрутки нет');
    await shot(page, 'pervaya-zadacha-uchenik-390');
    await context.close();
    /* Как выше: дальше сценарий ждёт пустой ящик и одного нового пользователя. */
    for (const email of ['master360@yandex.ru', 'master430@yandex.ru', 'uchenik390@yandex.ru']) {
      const u = mock.users.get(email);
      mock.users.delete(email);
      mock.profiles.delete(u.id);
      for (let i = mock.consents.length - 1; i >= 0; i -= 1) {
        if (mock.consents[i].user_id === u.id) mock.consents.splice(i, 1);
      }
    }
    mock.mailbox.splice(0);
  }
  {
    const { context, page } = await newPage(mock, 390, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    check(await noHorizontalScroll(page), '/voyti/ 390: горизонтальной прокрутки нет');
    await shot(page, 'vhod-390');
    await page.click('[role="tab"]:has-text("Зарегистрироваться")');
    await page.click('.role-card[data-role="student"]');
    check(await noHorizontalScroll(page), 'регистрация 390: горизонтальной прокрутки нет');
    const knopka = await page.locator('[data-testid="registraciya-knopka"]').boundingBox();
    check((knopka?.height ?? 0) >= 48, 'регистрация 390: главная кнопка не ниже 48 px');
    await shot(page, 'registraciya-390');
    await context.close();
  }

  /* 3. Регистрация разрешённой почтой → сразу внутри → письмо →
        подтверждение → кабинет репетитора; перенос прогресса «Да». */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    /* Онбординг уже прошёл в этом браузере, и в тренажёре №8 есть прогресс. */
    await page.goto(`${SITE}/voyti/?vkladka=registraciya`, { waitUntil: 'networkidle' });
    await page.evaluate(
      ([progressKey, prepKey]) => {
        localStorage.setItem(
          'budetege:onboarding:v1',
          JSON.stringify({
            welcomeSeen: true,
            active: null,
            tours: { repetitor: { step: 0, done: true } },
          }),
        );
        localStorage.setItem(
          progressKey,
          JSON.stringify({ kinds: { '8.A': { done: 3, right: 2, seconds: 90 } }, mistakes: [] }),
        );
        localStorage.setItem(prepKey, JSON.stringify({ 'P8-1': [1, 3] }));
      },
      [PROGRESS_8, PREP_8],
    );
    check(
      (await page.locator('[role="tab"][aria-selected="true"]').innerText()).includes(
        'Зарегистрироваться',
      ),
      '?vkladka=registraciya открывает вкладку регистрации',
    );
    await page.fill('input[name="email"]', 'svoy@yandex.ru');
    await page.fill('input[name="password"]', 'kor');
    check(
      (await page.locator('.password + .field__msg').innerText()).startsWith('Ещё 5'),
      'подсказка о длине пароля по мере ввода',
    );
    await page.fill('input[name="password"]', 'moy-dlinnyy-parol');
    await page.click('.role-card[data-role="tutor"]');
    await tickConsents(page);
    /* Третья галочка — по желанию: письма о подготовке к ЕГЭ. */
    await page.check('input[name="accept-pisma"]');
    await page.click('button[type="submit"]');
    await page.waitForURL(`${SITE}/kabinet/pervyy-variant/`);
    await page.waitForSelector('[data-testid="master-shag"]');
    check(true, 'разрешённая почта: сразу внутри, мастер «Соберите первый вариант»');
    check(
      mock.mailbox.length === 1 && mock.mailbox[0].type === 'pochta',
      'письмо «Подтвердите почту» отправлено в фоне',
    );
    {
      const me = mock.users.get('svoy@yandex.ru');
      const mine = mock.consents.filter((c) => c.user_id === me.id);
      check(
        mine.length === 3 && me.meta.documents_version === mock.edition.version,
        'согласия записаны: два документа и 14+ текущей редакции',
      );
      check(me.meta.accept_pisma === true, 'галочка «письма» отмечена — согласие ушло в базу');
      check(
        !('signup_ip' in me.meta) && !('bootstrap_admin' in me.meta) && !('name' in me.meta),
        'форма не шлёт ни IP, ни отметок администратора, ни имени',
      );
    }
    await shot(page, 'pervyy-variant-uchitel-1440');

    await page.waitForSelector(AVATAR);
    check((await page.locator(AVATAR).innerText()).trim() === 'S', 'в шапке кружок по почте: «S»');
    check(
      (await page.locator('[data-testid="pochta-plashka"]').count()) === 1,
      'до подтверждения: плашка «Подтвердите почту»',
    );

    /* Ссылка из письма: страница с кнопкой (GET ничего не меняет), потом отметка. */
    await page.goto(mock.mailbox[0].link, { waitUntil: 'networkidle' });
    check(!mock.users.get('svoy@yandex.ru').pochtaOk, 'открыть ссылку — ещё не подтверждение');
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Почта подтверждена');
    check(
      mock.users.get('svoy@yandex.ru').pochtaOk,
      'кнопка на странице из письма подтвердила почту',
    );

    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.kabinet[data-role="tutor"]');
    check(
      (await page.locator('[data-testid="pochta-plashka"]').count()) === 0,
      'после подтверждения плашки нет',
    );

    /* Первый вход: вопрос о переносе прогресса. */
    await page.waitForSelector('[role="dialog"]');
    check(
      (await page.locator('[role="dialog"]').innerText()).includes(
        'Перенести ваш прогресс с этого устройства в кабинет?',
      ),
      'первый вход: «Перенести ваш прогресс с этого устройства в кабинет?»',
    );
    check(
      (await page.locator('[role="dialog"] .import-list').innerText()).includes('№8'),
      'в вопросе названо, что переносится: №8',
    );
    await shot(page, 'perenos-vopros-1440');
    await page.click('[role="dialog"] button:has-text("Да, перенести")');
    await page.waitForSelector('.kabinet__notice--ok');
    {
      const me = mock.users.get('svoy@yandex.ru');
      const keys = mock.storage
        .filter((r) => r.user_id === me.id)
        .map((r) => r.key)
        .sort();
      check(
        keys.length === 2 && keys.includes(LOG_8) && keys.includes(PREP_8),
        `«Да»: журнал №8 и опорные записаны в аккаунт (${keys.join(', ')})`,
      );
      const archive = Object.values(
        mock.storage.find((r) => r.user_id === me.id && r.key === LOG_8)?.value?.archive ?? {},
      );
      check(
        archive.length === 1 && archive[0]?.['8.A']?.done === 3,
        '«Да»: прежние счётчики перенесены в журнал',
      );
    }
    check(
      (await page.evaluate((k) => localStorage.getItem(k), PROGRESS_8)) !== null,
      'прогресс в браузере после переноса остался',
    );

    /* Кабинет репетитора: разделы с пустыми состояниями. */
    check(
      (await page.locator('.kabinet__role').innerText()) === 'Кабинет учителя',
      'кабинет: «Кабинет учителя»',
    );
    /* Классы и ДЗ грузятся каждый сам (components/dz/KabinetDz.tsx). */
    await page.waitForFunction(() =>
      ['classes', 'homework'].every(
        (name) => !document.querySelector(`[data-section="${name}"]`)?.textContent?.includes('…'),
      ),
    );
    const home = await page.locator('.kabinet').innerText();
    check(
      home.includes('Мои классы') && home.includes('У вас пока нет классов'),
      'репетитор: «Мои классы» — «У вас пока нет классов»',
    );
    check(
      home.includes('Домашние задания') && home.includes('Заданий пока нет'),
      'репетитор: «Домашние задания» — пустое состояние',
    );
    check(home.includes('Пока ни одного'), 'репетитор: кодов комплектов честно нет');
    check(
      (await page.locator('[data-section="progress"], [data-section="mistakes"]').count()) === 0,
      'репетитор: разделов ученика нет',
    );
    await shot(page, 'kabinet-repetitor-1440');

    /* Вкладка «Профиль». */
    await openProfile(page);
    check(page.url().endsWith('/kabinet/?vkladka=profil'), 'вкладка «Профиль» — в адресе');
    check((await page.locator('dd[data-field="name"]').innerText()) === 'svoy', 'профиль: имя');
    check(
      (await page.locator('dd[data-field="email"]').innerText()) === 'svoy@yandex.ru',
      'профиль: почта',
    );
    check((await page.locator('[data-field="role"]').innerText()) === 'Учитель', 'профиль: роль');
    const savedText = await page.locator('[data-section="saved"]').innerText();
    check(
      savedText.includes('просмотрено'),
      'профиль: факт «приветствие просмотрено» перенесён из браузера',
    );
    check(savedText.includes('Тур для учителя — пройден'), 'профиль: пройденный тур перенесён');
    check(savedText.includes('№8 «Вычисления» — перенесён'), 'профиль: перенос №8 виден');
    check(
      (await page.locator('[data-field="consent"]').innerText()).includes('редакция документов от'),
      'профиль: когда и на какую редакцию дано согласие',
    );
    await shot(page, 'kabinet-profil-1440');

    /* Выгрузка данных. */
    const download = page.waitForEvent('download');
    await page.click('[data-section="documents"] button:has-text("Выгрузить мои данные")');
    check(
      (await download).suggestedFilename() === 'budetege-moi-dannye.json',
      'выгрузка данных: файл budetege-moi-dannye.json',
    );

    /* Смена имени; роль в кабинете не меняется. */
    await page.click('[data-section="profile"] button:has-text("Изменить имя")');
    check(
      (await page.locator('[data-section="profile"] .role-card').count()) === 0,
      'в профиле выбора роли нет',
    );
    await page.fill('[data-section="profile"] input[autocomplete="name"]', 'Наталия В.');
    await page.click('[data-section="profile"] button[type="submit"]');
    await page.waitForSelector('dd[data-field="name"]:has-text("Наталия В.")');
    check(
      mock.profiles.get(mock.users.get('svoy@yandex.ru').id).display_name === 'Наталия В.',
      'имя записано в базу',
    );
    check(
      mock.profiles.get(mock.users.get('svoy@yandex.ru').id).role === 'tutor',
      'роль в базе не изменилась',
    );
    check(
      (await page.locator(AVATAR).innerText()).trim() === 'НВ',
      'инициалы в шапке обновились: «НВ»',
    );

    /* Второй заход в кабинет: вопроса о переносе больше нет. */
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.kabinet');
    await page.waitForSelector('[data-section="kits"]');
    check(
      (await page.locator('[role="dialog"]').count()) === 0,
      'второй вход: вопрос о переносе не повторяется',
    );
    await shot(page, 'shapka-posle-vhoda-1440');

    /* Телефон после входа: вместо «Войти» — кружок с инициалами 44×44,
       по нажатию меню «Мой кабинет» / «Выйти»; меню с клавиатуры: фокус
       на первом пункте, стрелки, Esc закрывает и возвращает фокус на
       кружок; касание вне меню закрывает. */
    for (const width of [320, 375]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
      await page.waitForSelector(AVATAR);
      check(await noHorizontalScroll(page), `после входа ${width}: прокрутки вбок нет`);
      const head = await phoneHead(page);
      const avatar = await page.locator(AVATAR).boundingBox();
      check(head.login === null, `после входа ${width}: «Войти» в шапке нет`);
      check(
        avatar !== null && avatar.width >= 44 && avatar.height >= 44,
        `после входа ${width}: кружок аккаунта не меньше 44×44`,
      );
      check(
        avatar !== null && head.burger !== null && avatar.x + avatar.width <= head.burger.x,
        `после входа ${width}: кружок не налезает на бургер`,
      );
      check(!head.startVisible, `после входа ${width}: «Начать бесплатно» в шапке нет`);
      check(width < 480 || head.nameVisible, `после входа ${width}: название сайта видно`);
    }
    await page.focus(AVATAR);
    await page.keyboard.press('Enter');
    await page.waitForSelector('.auth-widget__menu');
    check(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute('role') === 'menuitem' &&
          document.activeElement.textContent?.includes('Мой кабинет'),
      ),
      'меню аккаунта с клавиатуры: фокус на «Мой кабинет»',
    );
    await page.keyboard.press('ArrowDown');
    check(
      await page.evaluate(() => document.activeElement?.textContent?.includes('Выйти') === true),
      'меню аккаунта: стрелка вниз — «Выйти»',
    );
    check(
      (await page.locator(AVATAR).getAttribute('aria-expanded')) === 'true',
      'меню аккаунта: aria-expanded="true"',
    );
    await shot(page, 'menyu-akkaunta-375');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.auth-widget__menu', { state: 'detached' });
    check(
      await page.evaluate(() => document.activeElement?.classList.contains('auth-widget__button')),
      'меню аккаунта: Esc закрывает и возвращает фокус на кружок',
    );
    await page.click(AVATAR);
    await page.waitForSelector('.auth-widget__menu');
    await page.mouse.click(20, 400);
    await page.waitForSelector('.auth-widget__menu', { state: 'detached' });
    check(true, 'меню аккаунта: касание вне меню закрывает');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.kabinet');

    /* Выход из меню шапки. */
    await page.click(AVATAR);
    await page.waitForSelector('.auth-widget__menu');
    check(
      (await page.locator('.auth-widget__menu').innerText()).includes('Мой кабинет'),
      'меню аккаунта: «Мой кабинет» и «Выйти»',
    );
    await shot(page, 'menyu-akkaunta-1440');
    await page.click('.auth-widget__menu button:has-text("Выйти")');
    await page.waitForSelector(LOGIN);
    check(
      (await page.evaluate(() => localStorage.getItem('budetege-auth'))) === null,
      'выход: сессии в хранилище нет',
    );
    check(mock.users.has('svoy@yandex.ru'), 'выход: пользователь остался');
    check(
      errors.length === 0,
      `регистрация и кабинет: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
    );
    await context.close();
  }

  /* 3а. Старый пользователь с иностранной почтой: зарегистрирован до
        правила о доменах — входит как раньше. */
  {
    const createdAt = new Date().toISOString();
    const old = {
      id: '00000000-0000-4000-8000-0000000000aa',
      email: 'staryy@gmail.com',
      password: 'staryy-parol-1',
      confirmed: true,
      meta: { name: 'Старый Пользователь', role: 'tutor', documents_version: mock.edition.version },
      createdAt,
    };
    mock.users.set(old.email, old);
    mock.profiles.set(old.id, {
      user_id: old.id,
      display_name: 'Старый Пользователь',
      role: 'tutor',
      grade: null,
      welcome_seen_at: createdAt,
      tour_id: null,
      tour_done: true,
      created_at: createdAt,
    });
    for (const kind of ['soglashenie', 'soglasie']) {
      mock.consents.push({
        user_id: old.id,
        kind,
        version: mock.edition.version,
        accepted_at: createdAt,
      });
    }
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    await page.fill('input[name="email"]', 'Staryy@Gmail.com');
    await page.fill('input[name="password"]', 'staryy-parol-1');
    await page.click('button[type="submit"]');
    await page.waitForURL(`${SITE}/kabinet/`);
    await page.waitForSelector('.kabinet');
    check(
      (await page.locator('.auth-form__domain').count()) === 0,
      'вход старого пользователя с gmail.com: подсказки о доменах нет, кабинет открылся',
    );
    await context.close();
  }

  /* 4. Неверный пароль; неподтверждённая почта; «Запомнить меня» выключено. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    await page.fill('input[name="email"]', 'svoy@yandex.ru');
    await page.fill('input[name="password"]', 'ne-tot-parol');
    await page.click('button[type="submit"]');
    await page.waitForSelector('.field__msg--error');
    check(
      (await page.locator('.field__msg--error').innerText()) === 'Неверная почта или пароль.',
      'неверный пароль: «Неверная почта или пароль.»',
    );
    await shot(page, 'nevernyy-parol-1440');

    /* Второй разрешённый адрес регистрируется, но почту не подтверждает. */
    mock.handle(
      'POST',
      `${SUPABASE}/auth/v1/signup`,
      {},
      JSON.stringify({
        email: 'vtoroy@yandex.ru',
        password: 'vtoroy-parol-123',
        data: signupData('Второй', 'student'),
      }),
    );
    await page.fill('input[name="email"]', 'vtoroy@yandex.ru');
    await page.fill('input[name="password"]', 'vtoroy-parol-123');
    await page.click('button[type="submit"]');
    /* Вход до подтверждения почты разрешён: в кабинете — мягкая плашка. */
    await page.waitForURL(`${SITE}/kabinet/`);
    await page.waitForSelector('[data-testid="pochta-plashka"]');
    check(
      (await page.locator('[data-testid="pochta-plashka"]').innerText()).includes(
        'vtoroy@yandex.ru',
      ),
      'без подтверждения: вход проходит, в кабинете плашка «Подтвердите почту» с адресом',
    );
    await shot(page, 'pochta-plashka-1440');
    await page.evaluate(() => {
      localStorage.removeItem('budetege-auth');
      sessionStorage.removeItem('budetege-auth');
    });
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });

    /* Вход без «Запомнить меня». */
    await page.fill('input[name="email"]', 'svoy@yandex.ru');
    await page.fill('input[name="password"]', 'moy-dlinnyy-parol');
    await page.click('.auth-form__row .check--box input');
    await page.click('button[type="submit"]');
    await page.waitForURL(`${SITE}/kabinet/`);
    await page.waitForSelector('.kabinet');
    const where = await page.evaluate(() => ({
      local: localStorage.getItem('budetege-auth'),
      session: sessionStorage.getItem('budetege-auth'),
    }));
    check(
      where.local === null && where.session !== null,
      '«Запомнить меня» выключено: сессия в sessionStorage',
    );
    await openProfile(page);
    await page.click('[data-section="account"] button:has-text("Выйти")');
    await page.waitForURL(`${SITE}/`);
    check(errors.length === 0, 'вход: ошибок в консоли нет');
    await context.close();
  }

  /* 5. Сброс пароля. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Забыли пароль?")');
    await page.fill('input[name="email"]', 'svoy@yandex.ru');
    await page.click('button[type="submit"]');
    await page.waitForSelector('.state');
    check(
      (await page.locator('.state h4').innerText()) === 'Проверьте почту',
      'сброс: «Проверьте почту»',
    );
    const letter = mock.mailbox.at(-1);
    check(letter.type === 'recovery' && letter.to === 'svoy@yandex.ru', 'письмо сброса отправлено');
    await shot(page, 'sbros-otpravlen-1440');
    await page.goto(letter.link, { waitUntil: 'networkidle' });
    await page.waitForSelector('input[name="password"]');
    check(
      page.url().startsWith(`${SITE}/voyti/novyy-parol/`),
      'ссылка сброса открыла «Новый пароль»',
    );
    await shot(page, 'novyy-parol-1440');
    await page.fill('input[name="password"]', 'sovsem-novyy-parol');
    await page.fill('input[name="password-repeat"]', 'sovsem-novyy-parol');
    await page.click('button[type="submit"]');
    await page.waitForSelector('.state');
    check(
      (await page.locator('.state h4').innerText()) === 'Пароль сохранён',
      'новый пароль сохранён',
    );
    check(
      mock.users.get('svoy@yandex.ru').password === 'sovsem-novyy-parol',
      'пароль изменён на сервере',
    );
    await context.close();
  }

  /* 6. Устаревшая ссылка. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(
      `${SITE}/voyti/podtverzhdenie/#error=access_denied&error_code=otp_expired&error_description=expired`,
      { waitUntil: 'networkidle' },
    );
    await page.waitForSelector('.state');
    check(
      (await page.locator('.state h4').innerText()) === 'Ссылка не подошла',
      'устаревшая ссылка: честный экран',
    );
    await context.close();
  }

  /* 7. Кабинет ученика: пустые состояния, «Нет» на вопрос о переносе,
        класс от репетитора; репетитор видит свой класс. */
  {
    registerInMock(mock, 'uchenik@yandex.ru', 'uchenik-parol-1', 'Тестовый ученик 1', 'student');
    const { context, page } = await newPage(mock, 390, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    await page.evaluate(
      (key) => localStorage.setItem(key, JSON.stringify({ kinds: { '8.B': { done: 1 } } })),
      PROGRESS_8,
    );
    await login(page, 'uchenik@yandex.ru', 'uchenik-parol-1');
    await page.waitForSelector('[role="dialog"]');
    await shot(page, 'perenos-vopros-390');
    await page.click('[role="dialog"] button:has-text("Нет")');
    await page.waitForSelector('[role="dialog"]', { state: 'detached' });
    const student = mock.users.get('uchenik@yandex.ru');
    check(
      mock.storage.filter((r) => r.user_id === student.id).length === 0,
      '«Нет»: в аккаунт ничего не ушло',
    );
    check(
      (await page.locator('.kabinet__role').innerText()) === 'Кабинет ученика',
      'кабинет: «Кабинет ученика»',
    );
    /* Главная ученика — «Карта ЕГЭ»: без прогресса — 0 из всех областей и без прогноза;
       карточки ДЗ нет, пока ДЗ не выдано; плашки «Войдите…» у вошедшего нет. */
    await page.waitForSelector(
      '[data-section="karta"] .karta-holst[data-gotov], [data-section="karta"] .karta-ps',
    );
    const kartaItog = (await page.locator('.karta-shapka__itog').innerText()).replace(/\s+/g, ' ');
    check(
      kartaItog.includes(`Освоено 0 из ${KARTA_OBLASTEY}`) &&
        kartaItog.includes('Решите ещё немного'),
      `ученик: карта — «Освоено 0 из ${KARTA_OBLASTEY}», прогноза нет (${kartaItog})`,
    );
    check((await page.locator('.karta-gost').count()) === 0, 'ученик: плашки «Войдите…» нет');
    check(
      /* На телефоне карта — список (KartaSpisok), на компьютере — острова. */
      (await page.locator('[data-section="karta"] :is(.karta-ostrov, .karta-ps__uzel)').count()) ===
        KARTA_OBLASTEY,
      `ученик: на карте ${KARTA_OBLASTEY} областей`,
    );
    await page.waitForFunction(() => document.querySelector('.karta-dz') === null, null, {
      timeout: 10000,
    });
    check(
      (await page.locator('.karta-dz').count()) === 0,
      'ученик без ДЗ: карточки ДЗ под картой нет',
    );
    check(
      (await page.locator('[data-section="kits"]').count()) === 0,
      'ученик: кодов комплектов репетитора нет',
    );
    check(await noHorizontalScroll(page), 'кабинет ученика 390: горизонтальной прокрутки нет');
    await shot(page, 'kabinet-uchenik-390');
    /* Классы — на вкладке профиля. */
    await openProfile(page);
    await page.waitForFunction(
      () => !document.querySelector('[data-section="classes"]')?.textContent?.includes('…'),
    );
    check(
      (await page.locator('[data-section="classes"]').innerText()).includes('пока не в классе'),
      'ученик без класса: «Ты пока не в классе» (в профиле)',
    );

    /* «Нет» запомнено: при следующем заходе вопроса нет. */
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await page.waitForSelector(
      '[data-section="karta"] .karta-holst[data-gotov], [data-section="karta"] .karta-ps',
    );
    check(
      (await page.locator('[role="dialog"]').count()) === 0,
      '«Нет» запомнено: вопрос не повторяется',
    );
    check(
      mock.storage.filter((r) => r.user_id === student.id).length === 0,
      '«Нет»: и после следующего прохода синхронизации прогресс гостя не в аккаунте',
    );

    /* Тестовый класс, как после кнопки «Сервер: тестовые данные». */
    mock.seedClass('svoy@yandex.ru', ['uchenik@yandex.ru']);
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await openProfile(page);
    await page.waitForSelector('.klass-list');
    const klass = await page.locator('[data-section="classes"]').innerText();
    check(
      klass.includes('Тестовый класс') && klass.includes('Учитель: Наталия В.'),
      'ученик в классе: название класса и имя учителя (в профиле)',
    );
    check(await noHorizontalScroll(page), 'профиль 390: горизонтальной прокрутки нет');
    await shot(page, 'kabinet-profil-390');
    await context.close();
  }
  {
    /* Школьник, зарегистрированный до 02.12.2026 (тогда ученик младше 18
       указывал почту родителя): до согласия родителя вопроса о переносе
       нет, есть плашка. Новая регистрация такой строки не создаёт —
       заводим её в макете, как она лежит у старых аккаунтов. */
    registerInMock(mock, 'shkolnik@yandex.ru', 'shkolnik-parol-1', 'Школьник', 'student');
    mock.parents.set(mock.users.get('shkolnik@yandex.ru').id, {
      parent_email: 'mama@yandex.ru',
      confirmed_at: null,
    });
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    await page.evaluate(
      (key) => localStorage.setItem(key, JSON.stringify({ kinds: { '8.B': { done: 1 } } })),
      PROGRESS_8,
    );
    await login(page, 'shkolnik@yandex.ru', 'shkolnik-parol-1');
    await page.waitForSelector('.kabinet__notice');
    check(
      (await page.locator('.kabinet__notice').innerText()).includes('Ждём согласия родителя'),
      'школьник: плашка «Ждём согласия родителя»',
    );
    check(
      (await page.locator('[role="dialog"]').count()) === 0,
      'школьник до согласия родителя: вопроса о переносе нет',
    );
    await shot(page, 'kabinet-shkolnik-1440');
    await context.close();
  }

  /* 7б. Два устройства: тренировка №8, начатая на компьютере, продолжается
         на телефоне с той же задачи; решённое и закладка — в кабинете. */
  {
    registerInMock(mock, 'dva@yandex.ru', 'dva-ustroystva-1', 'Ученик Два', 'student');
    const dva = mock.users.get('dva@yandex.ru');
    const KEYS = [
      'budetege:vychisleniya-8:log:v1',
      'budetege:trainer:8:session',
      'budetege:zakladki:v1',
    ];
    /* Записи браузера совпали с аккаунтом — синхронизация дошла. */
    const pushed = async (page) => {
      const until = Date.now() + 15000;
      for (;;) {
        const local = await page.evaluate((ks) => ks.map((k) => localStorage.getItem(k)), KEYS);
        const same = KEYS.every((key, i) => {
          const row = mock.storage.find((r) => r.user_id === dva.id && r.key === key);
          return (
            row !== undefined &&
            local[i] !== null &&
            JSON.stringify(row.value) === JSON.stringify(JSON.parse(local[i]))
          );
        });
        if (same || Date.now() > until) return same;
        await new Promise((done) => setTimeout(done, 250));
      }
    };
    const TRAINER = `${SITE}/zadaniya/vychisleniya/trenazher/`;
    const CARD = '.trn-zadacha[data-task]';

    const desk = await newPage(mock, 1280, errors);
    await welcomeSeen(desk.context);
    await login(desk.page, 'dva@yandex.ru', 'dva-ustroystva-1');
    check(
      (await desk.page.locator('[role="dialog"]').count()) === 0,
      'два устройства: без прогресса гостя вопроса о переносе нет',
    );
    await desk.page.goto(TRAINER, { waitUntil: 'networkidle' });
    /* Стартовый экран тренажёра: «Выбрать темы» → 5 задач → «Начать». */
    await desk.page.waitForSelector('.trn-start');
    await desk.page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
    await desk.page.locator('.trn-seg button').filter({ hasText: /^5$/ }).first().click();
    await desk.page.locator('.trn-vybor__start').click();
    await desk.page.waitForSelector(CARD);
    const first = await desk.page.locator(CARD).getAttribute('data-task');
    const parsed = parseTaskId(first);
    const right = ru(generate(parsed.prototype, parsed.seed, parsed.level).otvet);
    await desk.page.fill('.trn-ekran .otvet-input__field', right);
    await desk.page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
    await desk.page.locator('.trn-knopki button:has-text("Дальше")').click();
    await desk.page.waitForFunction(
      ([sel, id]) => document.querySelector(sel)?.getAttribute('data-task') !== id,
      [CARD, first],
    );
    const second = await desk.page.locator(CARD).getAttribute('data-task');
    await desk.page.locator('.trn-zadacha .zakladka').click();
    check(await pushed(desk.page), 'компьютер: журнал, тренировка и закладка ушли в аккаунт');
    await desk.context.close();

    const phone = await newPage(mock, 390, errors);
    await welcomeSeen(phone.context);
    await login(phone.page, 'dva@yandex.ru', 'dva-ustroystva-1');
    /* Журнал №8 с компьютера приехал: на карте №8 — «в процессе». */
    await phone.page
      .waitForFunction(
        () =>
          document.querySelector(
            '.karta-ostrov--v-processe .karta-ostrov__kontur[data-cel="oblast:8"], .karta-ps__uzel--v-processe[data-no="8"]',
          ) !== null,
        null,
        { timeout: 10000 },
      )
      .catch(() => {});
    const vProcesse8 =
      (await phone.page
        .locator(
          '.karta-ostrov--v-processe .karta-ostrov__kontur[data-cel="oblast:8"], .karta-ps__uzel--v-processe[data-no="8"]',
        )
        .count()) === 1;
    check(vProcesse8, 'телефон: на карте №8 «в процессе» — решённое на компьютере приехало');
    if (!vProcesse8) {
      /* Что видит телефон, когда №8 не «в процессе»: приехал ли журнал,
         в каком состоянии узел и есть ли запись в аккаунте. */
      const vid = await phone.page.evaluate(() => {
        const uzel = document.querySelector('[data-no="8"], [data-cel="oblast:8"]');
        const log = localStorage.getItem('budetege:vychisleniya-8:log:v1');
        return {
          url: location.pathname,
          uzel: uzel === null ? null : (uzel.closest('li, g') ?? uzel).getAttribute('class'),
          zhurnal: log === null ? null : log.length,
          klyuchi: Object.keys(localStorage).filter((k) => k.startsWith('budetege')),
        };
      });
      const vAkkaunte = mock.storage.some(
        (r) => r.user_id === dva.id && r.key === 'budetege:vychisleniya-8:log:v1',
      );
      console.log(`    телефон, №8: ${JSON.stringify({ ...vid, vAkkaunte })}`);
      /* Карта не перерисовалась или посчитала «не начато»? Перезагрузка
         покажет: после неё карта строится заново из localStorage. */
      await phone.page.reload({ waitUntil: 'networkidle' });
      await phone.page.waitForTimeout(1500);
      const posle = await phone.page.evaluate(() => {
        const uzel = document.querySelector('[data-no="8"], [data-cel="oblast:8"]');
        const log = localStorage.getItem('budetege:vychisleniya-8:log:v1');
        return {
          uzel: uzel === null ? null : (uzel.closest('li, g') ?? uzel).getAttribute('class'),
          vidy: log === null ? null : JSON.parse(log).attempts?.map((a) => a.kind),
        };
      });
      console.log(`    телефон, №8 после перезагрузки: ${JSON.stringify(posle)}`);
    }
    const laterRaw = await phone.page.evaluate(() => localStorage.getItem('budetege:zakladki:v1'));
    check(
      typeof laterRaw === 'string' && laterRaw.includes(second),
      'телефон: закладка с компьютера приехала в хранилище',
    );
    check(
      await noHorizontalScroll(phone.page),
      'кабинет с прогрессом 390: горизонтальной прокрутки нет',
    );
    await shot(phone.page, 'kabinet-uchenik-progress-390');
    await phone.page.goto(TRAINER, { waitUntil: 'networkidle' });
    await phone.page.waitForSelector(CARD);
    check(
      (await phone.page.locator(CARD).getAttribute('data-task')) === second,
      'телефон: тренировка продолжается с той же задачи',
    );
    check(
      (await phone.page.locator('.trn-zadacha .zakladka').getAttribute('aria-pressed')) === 'true',
      'телефон: задача отмечена «Отложить на потом»',
    );
    await phone.context.close();
  }

  /* 7в. Классы и ДЗ №8: класс и код, вступление, выдача, решение,
         результаты, работа над ошибками. */
  {
    registerInMock(mock, 'dz-repetitor@yandex.ru', 'dz-repetitor-1', 'Ирина Петровна', 'tutor');
    registerInMock(mock, 'dz-uchenik1@yandex.ru', 'dz-uchenik-1', 'Аня Смирнова', 'student');
    registerInMock(mock, 'dz-uchenik2@yandex.ru', 'dz-uchenik-2', 'Петя Иванов', 'student');
    const tutorUser = mock.users.get('dz-repetitor@yandex.ru');
    const s1 = mock.users.get('dz-uchenik1@yandex.ru');
    const text = async (page, sel) =>
      (await page.locator(sel).first().innerText()).replace(/\s+/g, ' ');

    /* Репетитор: пустые состояния, класс и код. */
    const tutor = await newPage(mock, 1280, errors);
    await welcomeSeen(tutor.context);
    await login(tutor.page, 'dz-repetitor@yandex.ru', 'dz-repetitor-1');
    await tutor.page.waitForFunction(
      () => !document.querySelector('[data-section="classes"]')?.textContent?.includes('…'),
    );
    check(
      (await text(tutor.page, '[data-section="classes"]')).includes(
        'У вас пока нет классов — создайте первый',
      ),
      'ДЗ: репетитор без классов — «У вас пока нет классов — создайте первый»',
    );
    await tutor.page.waitForFunction(
      () => !document.querySelector('[data-section="homework"]')?.textContent?.includes('…'),
    );
    check(
      (await text(tutor.page, '[data-section="homework"]')).includes('Заданий пока нет'),
      'ДЗ: репетитор без заданий — «Заданий пока нет»',
    );
    await tutor.page.fill('input[name="class-name"]', 'Группа по средам');
    await tutor.page.locator('[data-section="classes"] button:has-text("Создать класс")').click();
    await tutor.page.waitForSelector('.dz-klassy__item');
    const code = (await tutor.page.locator('.dz-klassy__code').innerText()).trim();
    check(/^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/.test(code), `ДЗ: у класса код из 6 знаков (${code})`);
    await shot(tutor.page, 'dz-kabinet-repetitor-1280');
    await tutor.page.locator('.dz-klassy__name').click();
    await tutor.page.waitForSelector('.dz-code');
    check(
      (await tutor.page.locator('.dz-link').innerText()).includes(`/kabinet/vstupit/?kod=${code}`),
      'ДЗ: на странице класса — ссылка-приглашение с кодом',
    );
    const classUrl = tutor.page.url();

    /* Ученик 1: ссылка до входа — код помнится и подставляется после входа. */
    const st1 = await newPage(mock, 390, errors);
    await welcomeSeen(st1.context);
    await st1.page.goto(`${SITE}/kabinet/vstupit/?kod=${code}`, { waitUntil: 'networkidle' });
    await st1.page.waitForSelector('text=войди в кабинет ученика');
    check(true, 'ДЗ: ссылка-приглашение без входа — «войди в кабинет ученика»');
    await login(st1.page, 'dz-uchenik1@yandex.ru', 'dz-uchenik-1');
    await st1.page.waitForSelector('[data-form="join"] input[name="class-code"]');
    check(
      (await st1.page.inputValue('[data-form="join"] input[name="class-code"]')) === code,
      'ДЗ: после входа код из ссылки уже в форме «Вступить»',
    );
    await st1.page.locator('[data-form="join"] button:has-text("Дальше")').click();
    await st1.page.waitForSelector('[data-join="confirm"]');
    check(
      (await text(st1.page, '[data-join="confirm"]')).includes('Группа по средам') &&
        (await text(st1.page, '[data-join="confirm"]')).includes('будет видеть'),
      'ДЗ: до вступления — класс, учитель и что учитель увидит',
    );
    await st1.page.locator('[data-join="confirm"] button:has-text("Вступить в класс")').click();
    await st1.page.waitForSelector('[data-form="join"] .dz-ok');
    check(
      (await text(st1.page, '[data-form="join"] .dz-ok')).includes('Группа по средам'),
      'ДЗ: ученик вступил по ссылке — «Готово: ты в классе …»',
    );

    /* Ученик 2: неверный код, потом код строчными и с дефисом. */
    const st2 = await newPage(mock, 1280, errors);
    await welcomeSeen(st2.context);
    await login(st2.page, 'dz-uchenik2@yandex.ru', 'dz-uchenik-2');
    await st2.page.waitForSelector('[data-form="join"] input[name="class-code"]');
    await st2.page.fill('[data-form="join"] input[name="class-code"]', 'ZZZZZZ');
    await st2.page.locator('[data-form="join"] button:has-text("Дальше")').click();
    await st2.page.waitForFunction(() =>
      document.querySelector('[data-form="join"]')?.textContent?.includes('Такого кода нет'),
    );
    check(
      (await text(st2.page, '[data-form="join"]')).includes('Такого кода нет'),
      'ДЗ: неверный код — «Такого кода нет или класс сейчас не принимает учеников»',
    );
    await st2.page.fill(
      '[data-form="join"] input[name="class-code"]',
      `${code.slice(0, 3).toLowerCase()}-${code.slice(3).toLowerCase()}`,
    );
    await st2.page.locator('[data-form="join"] button:has-text("Дальше")').click();
    await st2.page.locator('[data-join="confirm"] button:has-text("Вступить в класс")').click();
    await st2.page.waitForSelector('[data-form="join"] .dz-ok');
    check(true, 'ДЗ: код строчными и с дефисом тоже подходит');

    /* Репетитор: двое в классе, псевдоним ученика. */
    await tutor.page.goto(classUrl, { waitUntil: 'networkidle' });
    await tutor.page.waitForSelector('.dz-members__item');
    check(
      (await tutor.page.locator('.dz-members__item').count()) === 2,
      'ДЗ: в классе двое учеников',
    );
    const petya = tutor.page.locator('.dz-members__item', { hasText: 'Петя Иванов' });
    await petya.locator('button:has-text("Переименовать")').click();
    await tutor.page.locator('.dz-members__item input').fill('Петя (среда)');
    await tutor.page.locator('.dz-members__item button:has-text("Сохранить")').click();
    await tutor.page.waitForSelector('.dz-members__name:has-text("Петя (среда)")');
    check(true, 'ДЗ: репетитор переименовал ученика для себя');
    await shot(tutor.page, 'dz-klass-1280');

    /* Выдать ДЗ из формы: типы 8.A и 8.B по одной задаче, 2 попытки, решения сразу. */
    await tutor.page.goto(`${SITE}/kabinet/dz-vydat/?ot=trenazher&tipy=8.A,8.B&n=1`, {
      waitUntil: 'networkidle',
    });
    await tutor.page.waitForSelector('[data-section="preview"] .dz-preview__item');
    await tutor.page.waitForFunction(
      () => document.querySelectorAll('[data-section="preview"] .dz-preview__item').length === 2,
    );
    check(true, 'ДЗ: форма выдачи из тренажёра — типы уже отмечены, в предпросмотре 2 задачи');
    check(
      (await tutor.page.locator('[data-list="students"] input:checked').count()) === 3,
      'ДЗ: по умолчанию — всему классу (галочка «Всему классу» и оба ученика)',
    );
    check(
      !(await tutor.page.getByRole('checkbox', { name: 'Показывать «Запомни»' }).isChecked()) &&
        !(await tutor.page
          .getByRole('checkbox', { name: 'Показывать разобранный пример' })
          .isChecked()),
      'ДЗ: «Запомни» и разобранный пример по умолчанию выключены',
    );
    await tutor.page.fill('input[name="title"]', 'ДЗ: степени и корни');
    await tutor.page.getByRole('radio', { name: '2', exact: true }).check();
    await tutor.page.getByRole('radio', { name: 'Сразу после ответа' }).check();
    await shot(tutor.page, 'dz-vydat-1280');
    await tutor.page.locator('button[type="submit"]:has-text("Выдать")').click();
    await tutor.page.waitForSelector('text=Задание выдано');
    const hw = mock.dz.homework.find((h) => h.title === 'ДЗ: степени и корни');
    check(
      hw !== undefined &&
        hw.attempts_limit === 2 &&
        hw.solutions_when === 'instant' &&
        !hw.show_memo,
      'ДЗ: в базе — 2 попытки, решения сразу, «Запомни» выключено',
    );
    const hwTasks = mock.dz.tasks
      .filter((t) => t.homework_id === hw.id)
      .sort((a, b) => a.position - b.position);
    const keyOf = (task) => mock.dz.keys.find((k) => k.task_id === task.id).answer;
    check(
      hwTasks.length === 2 && hwTasks.every((t) => t.student_id === null),
      'ДЗ: один набор на всех — 2 общие задачи',
    );
    check(
      !hwTasks.some((t) => /банк|новая/.test(t.question_html)),
      'ДЗ: в условии для ученика нет меток «банк/новая»',
    );

    /* Ученик 1 (телефон): ДЗ в кабинете, плашка в №8, решение. */
    /* Карточка ДЗ под картой: название, срок, «сделано 0 из N». */
    await st1.page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await st1.page.waitForSelector('.karta-dz');
    check(
      (await text(st1.page, '.karta-dz')).includes('ДЗ: степени и корни') &&
        /сделано 0 из \d+/.test(await text(st1.page, '.karta-dz')),
      'ДЗ: у ученика под картой — карточка задания, «сделано 0 из N»',
    );
    await st1.page.goto(`${SITE}/zadaniya/vychisleniya/`, { waitUntil: 'networkidle' });
    await st1.page.waitForSelector('[data-block="dz-plashka"]');
    check(
      (await text(st1.page, '[data-block="dz-plashka"]')).includes('У вас домашнее задание до'),
      'ДЗ: в разделе №8 — плашка «У вас домашнее задание до …»',
    );
    await shot(st1.page, 'dz-plashka-390');
    await st1.page.locator('[data-block="dz-plashka"] a').click();
    await st1.page.waitForSelector('.dz-task');
    const field = '.dz-answer .otvet-input__field';
    const left = () => st1.page.locator('[data-left]').getAttribute('data-left');
    const key1 = keyOf(hwTasks[0]);
    const asFraction = (decimal) => {
      const [int, frac = ''] = decimal.replace('-', '').split('.');
      const den = 10 ** frac.length;
      const num = Number(`${int}${frac}`);
      const g = (a, b) => (b === 0 ? a : g(b, a % b));
      const d = g(num, den) || 1;
      return `${decimal.startsWith('-') ? '−' : ''}${(num / d) * (den / d === 1 ? 2 : 1)}/${den / d === 1 ? 2 : den / d}`;
    };
    await st1.page.fill(field, asFraction(key1));
    await st1.page.locator('.dz-answer button:has-text("Проверить")').click();
    await st1.page.waitForSelector('.dz-answer .otvet-hint');
    check(
      (await text(st1.page, '.dz-answer .otvet-hint')).startsWith('Значение верное') &&
        (await left()) === '2',
      `ДЗ: «${asFraction(key1)}» — «Значение верное…», попытка не потрачена`,
    );
    await st1.page.fill(field, '5 см');
    await st1.page.locator('.dz-answer button:has-text("Проверить")').click();
    await st1.page.waitForSelector('.dz-answer .otvet-hint');
    check(
      (await text(st1.page, '.dz-answer .otvet-hint')).includes('только число') &&
        (await left()) === '2',
      'ДЗ: «5 см» — подсказка о записи, попытка не потрачена',
    );
    const wrong1 = String(Number(key1) + 1).replace('.', ',');
    await st1.page.fill(field, wrong1);
    await st1.page.locator('.dz-answer button:has-text("Проверить")').click();
    await st1.page.waitForSelector('.dz-verdict--wrong');
    check((await left()) === '1', 'ДЗ: неверный ответ — осталась 1 попытка');
    await st1.page.fill(field, key1.replace('.', ','));
    await st1.page.locator('.dz-answer button:has-text("Проверить")').click();
    await st1.page.waitForSelector('.dz-verdict--right');
    await st1.page.waitForSelector('.z8-razbor');
    check(true, 'ДЗ: верно — и сразу решение по шагам (решения «сразу после ответа»)');
    check(await noHorizontalScroll(st1.page), 'ДЗ: решение ДЗ 390 — горизонтальной прокрутки нет');
    await shot(st1.page, 'dz-reshenie-390');
    await st1.page.locator('.dz-strip__btn').nth(1).click();
    await st1.page.waitForSelector(`.dz-task[data-task="${hwTasks[1].id}"]`);
    await st1.page.locator('.dz-answer button:has-text("Показать решение")').click();
    await st1.page
      .locator(
        '.modal button:has-text("Показать решение"), [role="dialog"] button:has-text("Показать решение")',
      )
      .last()
      .click();
    await st1.page.waitForSelector('.z8-razbor');
    check(
      (await st1.page.locator('.dz-strip__btn.is-revealed').count()) === 1,
      'ДЗ: «Показать решение» закрывает задачу — в ленте она отмечена',
    );
    await st1.page.locator('.dz-submit button:has-text("Сдать задание")').click();
    await st1.page.locator('[role="dialog"] button:has-text("Сдать задание")').click();
    await st1.page.waitForSelector('[data-state="submitted"]');
    check(
      (await text(st1.page, '[data-state="submitted"]')).includes('Верно 1 из 2'),
      'ДЗ: после «Сдать» — «Сдано … · Верно 1 из 2»',
    );

    /* Ученику форма выдачи недоступна. */
    await st2.page.goto(`${SITE}/kabinet/dz-vydat/`, { waitUntil: 'networkidle' });
    await st2.page.waitForSelector('text=Эта страница — для учителя.');
    check(true, 'ДЗ: ученику форма выдачи — «Эта страница — для учителя»');

    /* Репетитор: таблица, что вводил ученик, комментарий, работа над ошибками. */
    await tutor.page.goto(`${SITE}/kabinet/domashka/?id=${hw.id}`, { waitUntil: 'networkidle' });
    await tutor.page.waitForSelector('.dz-table');
    const row1 = tutor.page.locator(`tr[data-student="${s1.id}"]`);
    const marks1 = await row1
      .locator('.dz-cell')
      .evaluateAll((els) => els.map((e) => e.dataset.mark));
    check(
      marks1.join(',') === 'right,revealed',
      `ДЗ: в таблице у ученика 1 — верно, с решением (${marks1.join(',')})`,
    );
    const marks2 = await tutor.page
      .locator('tr[data-student]')
      .nth(1)
      .locator('.dz-cell')
      .evaluateAll((els) => els.map((e) => e.dataset.mark));
    check(marks2.join(',') === 'none,none', 'ДЗ: у ученика 2 — не решал');
    check(
      (await text(tutor.page, '[data-section="kinds"]')).includes('1 из 2 ошиблись') ||
        (await text(tutor.page, '[data-section="kinds"]')).includes('1 из 2 ошибся'),
      'ДЗ: сводка по типам — «1 из 2 ошиблись»',
    );
    await row1.locator('.dz-cell').first().click();
    await tutor.page.waitForSelector('[data-section="cell"]');
    check(
      (await text(tutor.page, '[data-section="cell"] [data-field="entered"]')).includes(wrong1),
      `ДЗ: клик по клетке — что вводил ученик (${wrong1})`,
    );
    await shot(tutor.page, 'dz-rezultaty-1280');
    await tutor.page
      .locator('[data-section="task-comment"] textarea')
      .fill('Посмотри, как сокращаются степени');
    await tutor.page.locator('[data-section="task-comment"] button:has-text("Сохранить")').click();
    await tutor.page.waitForSelector('[data-section="task-comment"] .dz-ok');
    check(
      hwTasks[0].comment === 'Посмотри, как сокращаются степени',
      'ДЗ: комментарий к задаче сохранён',
    );
    await st1.page.reload({ waitUntil: 'networkidle' });
    await st1.page.locator('.dz-strip__btn').first().click();
    await st1.page.waitForSelector('[data-note="task"]');
    check(true, 'ДЗ: ученик видит комментарий репетитора к задаче');

    await tutor.page
      .locator('[data-section="kinds"] a:has-text("Выдать работу над ошибками")')
      .click();
    await tutor.page.waitForSelector('[data-section="preview"] .dz-preview-people');
    check(
      (await tutor.page.locator('[data-list="students"] input').count()) === 1,
      'ДЗ: работа над ошибками — только тому, кто ошибся',
    );
    await tutor.page.locator('button[type="submit"]:has-text("Выдать")').click();
    await tutor.page.waitForSelector('text=Задание выдано');
    const fix = mock.dz.homework.find((h) => h.parent_id === hw.id);
    const fixTasks = fix === undefined ? [] : mock.dz.tasks.filter((t) => t.homework_id === fix.id);
    check(
      fix !== undefined &&
        fix.origin === 'oshibki' &&
        fixTasks.length === 1 &&
        fixTasks[0].student_id === s1.id &&
        fixTasks[0].kind === hwTasks[1].kind &&
        fixTasks[0].question_html !== hwTasks[1].question_html,
      'ДЗ: работа над ошибками — новый аналог задачи с ошибкой, тот же тип, ученику 1',
    );
    /* Телефон: экраны репетитора без горизонтальной прокрутки. */
    await tutor.page.setViewportSize({ width: 390, height: 844 });
    for (const [what, url] of [
      ['кабинет', `${SITE}/kabinet/`],
      ['класс', classUrl],
      ['выдача', `${SITE}/kabinet/dz-vydat/?ot=trenazher&tipy=8.A,8.B&n=1`],
      ['результаты', `${SITE}/kabinet/domashka/?id=${hw.id}`],
    ]) {
      await tutor.page.goto(url, { waitUntil: 'networkidle' });
      await tutor.page.waitForTimeout(800);
      check(
        await noHorizontalScroll(tutor.page),
        `ДЗ: репетитор, ${what} 390 — горизонтальной прокрутки нет`,
      );
    }
    await st1.page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await st1.page.waitForSelector('.karta-dz');
    check(
      await noHorizontalScroll(st1.page),
      'ДЗ: ученик, кабинет 390 — горизонтальной прокрутки нет',
    );
    void tutorUser;
    await st1.context.close();
    await st2.context.close();
    await tutor.context.close();
  }

  /* 8. Комплект репетитора уходит в аккаунт; телефон: блок аккаунта и панели. */
  {
    const { context, page } = await newPage(mock, 390, errors);
    await login(page, 'svoy@yandex.ru', 'sovsem-novyy-parol');
    await page.waitForSelector('.dz-klassy__item');
    const klass = await page.locator('[data-section="classes"]').innerText();
    check(
      klass.includes('Тестовый класс') && klass.includes('1 ученик'),
      'репетитор: свой класс и сколько в нём учеников',
    );
    /* Имена учеников — на странице класса. */
    await page.locator('.dz-klassy__name', { hasText: 'Тестовый класс' }).click();
    await page.waitForSelector('.dz-members__item');
    check(
      (await page.locator('.dz-members').innerText()).includes('Тестовый ученик 1'),
      'репетитор: на странице класса — ученик',
    );
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dz-klassy__item');
    check(await noHorizontalScroll(page), 'кабинет 390: горизонтальной прокрутки нет');
    await shot(page, 'kabinet-repetitor-390');

    await page.goto(`${SITE}/zadaniya/vychisleniya/generator/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.site-head--kabinet ' + AVATAR);
    check(await noHorizontalScroll(page), 'генератор 390: горизонтальной прокрутки нет');
    await shot(page, 'shapka-posle-vhoda-390');
    const boxes = await page.evaluate(() => {
      const box = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { top: r.top, left: r.left, bottom: r.bottom, right: r.right };
      };
      return {
        auth: box('.site-head--kabinet .auth-widget'),
        bar: box('.gen-actbar'),
        fab: box('.help-fab'),
      };
    });
    const apart = (a, b) =>
      a === null ||
      b === null ||
      a.bottom <= b.top ||
      a.top >= b.bottom ||
      a.right <= b.left ||
      a.left >= b.right;
    check(boxes.auth !== null, 'генератор 390: блок аккаунта в шапке есть');
    check(
      apart(boxes.auth, boxes.bar),
      'блок аккаунта не перекрывает закреплённую панель генератора',
    );
    check(apart(boxes.auth, boxes.fab), 'блок аккаунта не перекрывает кнопку «?»');

    /* Скачивание листа (общий генератор): «Сгенерировать», затем «Скачать
       PDF» — ссылка открывает новую вкладку, её закрываем. */
    await page.locator('.gen-actbar .gen-go').click();
    await page.waitForSelector('.gen-paper.is-live .gen-task');
    const kitBtn = page.locator('a.gen-pv__pdf[href]');
    if ((await kitBtn.count()) === 1) {
      /* Адрес листа несёт код комплекта (lib/komplekt.ts, withKit). */
      const code = new URL(await kitBtn.getAttribute('href'), SITE).searchParams.get('kit') ?? '';
      const popup = context
        .waitForEvent('page')
        .then((p) => p.close())
        .catch(() => {});
      await kitBtn.click();
      await popup;
      const deadline = Date.now() + 5000;
      while (Date.now() < deadline && mock.kits.length === 0) {
        await page.waitForTimeout(100);
      }
      check(
        mock.kits.length === 1 && code !== '' && mock.kits[0].code === code,
        `комплект ${code} записан в аккаунт`,
      );
      await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.kit-list');
      check(
        (await page.locator('.kit-list__code').first().innerText()) === code,
        'кабинет: код комплекта в списке',
      );
      await shot(page, 'kabinet-komplekty-390');
    } else {
      check(false, 'генератор №8: кнопка скачивания листа не найдена');
    }
    await context.close();
  }

  /* 9. Удаление аккаунта. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await login(page, 'svoy@yandex.ru', 'sovsem-novyy-parol');
    const id = mock.users.get('svoy@yandex.ru').id;
    await openProfile(page);
    await page.click('[data-section="account"] button:has-text("Удалить аккаунт")');
    await page.waitForSelector('[role="dialog"]');
    await shot(page, 'udalenie-1440');
    await page.click('[role="dialog"] button:has-text("Удалить")');
    await page.waitForSelector('.state');
    check(
      (await page.locator('.state h4').innerText()) === 'Аккаунт удалён',
      'удаление: «Аккаунт удалён»',
    );
    check(!mock.users.has('svoy@yandex.ru'), 'пользователя на сервере нет');
    check(mock.kits.length === 0, 'комплекты удалены каскадом');
    check(
      mock.storage.filter((r) => r.user_id === id).length === 0,
      'перенесённый прогресс удалён каскадом',
    );
    check(
      mock.consents.filter((c) => c.user_id === id && c.account_deleted_at).length === 3,
      'записи о согласии (два документа и 14+) остались с отметкой об удалении',
    );
    await page.waitForSelector(LOGIN);
    check(
      (await page.evaluate(
        () => localStorage.getItem('budetege-auth') ?? sessionStorage.getItem('budetege-auth'),
      )) === null,
      'после удаления сессии нет',
    );
    check(
      errors.length === 0,
      `удаление: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
    );
    await context.close();
  }

  if (ZHURNAL_ON) await runZhurnal();
  if (PROGRESS_ON) await runProgress();
  if (DZ2_ON) await runDz2();
  if (UVED_ON) await runUvedomleniya();
  if (PAYMENTS_ON) await runOplata();
  if (PAYMENTS_ON) await runPromokod();
  if (PAYMENTS_ON) await runLimity();
  if (PAYMENTS_ON) await runOtUchitelya();
  if (SHKOLY_ON) await runShkoly();

  sdkOutsideFirstLoad();
}

/** SDK входа не должен попадать в первую загрузку страниц. */
function sdkOutsideFirstLoad() {
  for (const p of ['', 'zadaniya/grafiki-funkciy/linear']) {
    const html = fs.readFileSync(path.join(OUT, p, 'index.html'), 'utf8');
    const srcs = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"[^>]*>/g)].map((m) => m[1]);
    let sdk = false;
    for (const src of srcs) {
      const t = fs.readFileSync(path.join(OUT, decodeURIComponent(src.split('?')[0])), 'utf8');
      if (t.includes('GoTrueClient') || t.includes('PostgrestClient')) sdk = true;
    }
    check(!sdk, `/${p}: SDK входа не в первой загрузке`);
  }
}

/* ── Журнал решения задач (docs/kabinet-zhurnal.md) ──
   Ученик решает №8 в тренажёре: неверно, потом верно; вторую задачу —
   с подсказкой. В «базу» уходят ответы как есть, номера попыток,
   подсказка, время и исход. Учитель журнал не пишет. Снимки экрана
   тренажёра с записью — на телефоне и компьютере. */
/* ── Этап 4б: тренажёр по банку (№7) — журнал и «В домашку» ────────
   Сборка с NEXT_PUBLIC_ZHURNAL_RAZDELY и NEXT_PUBLIC_DZ2_RAZDELY с №7.
   Ученик решает задачу №7 неверно и уходит дальше — в журнале строка
   раздела 7 с типом, попыткой и исходом «ошибка». Учитель на том же
   экране выбора тем кладёт тренажёр «В домашку»; в №11 разминки в ДЗ не
   идут (кнопка берёт только типы адаптера). */
async function runZhurnalBanka(mock, errors) {
  /* У каждой ширины свой ученик: тренировка синхронизируется с аккаунтом,
     и второй вход продолжил бы начатую. */
  const uchenik = { 375: 'zhurnal-bank@yandex.ru', 1280: 'zhurnal-bank2@yandex.ru' };
  for (const email of Object.values(uchenik)) {
    registerInMock(mock, email, 'zhurnal-parol-1', 'Банк Ученик', 'student', { birth_year: 2000 });
  }
  for (const width of [375, 1280]) {
    mock.zhurnal.length = 0;
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, uchenik[width], 'zhurnal-parol-1');
    await page.goto(`${SITE}/zadaniya/uravneniya/trenazher/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.trn-start');
    await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
    check(
      (await page.locator('.dz2-knopka').count()) === 0,
      `журнал банка ${width}: ученик не видит «В домашку»`,
    );
    await page.locator('.trn-vybor__start').click();
    const CARD = '.trn-zadacha[data-task]';
    await page.waitForSelector(CARD);
    const first = await page.locator(CARD).getAttribute('data-task');
    await page.fill('.trn-ekran .otvet-input__field', '987654');
    await page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
    await page.waitForSelector('.trn-verdikt--net');
    await page.locator('.trn-knopki button:has-text("Дальше")').click();
    await page.waitForFunction(
      ([sel, id]) => document.querySelector(sel)?.getAttribute('data-task') !== id,
      [CARD, first],
    );
    const until = Date.now() + 15000;
    const rowOf = (id) =>
      mock.zhurnal.find((r) => r.task_ref === id && r.outcome !== null && r.outcome !== undefined);
    while (Date.now() < until && rowOf(first) === undefined) {
      await new Promise((done) => setTimeout(done, 250));
    }
    const a = rowOf(first);
    check(a !== undefined, `журнал банка ${width}: задача №7 ушла в базу`);
    if (a !== undefined) {
      check(
        a.task_no === 7 && a.place === 'trenazher' && a.kind.length > 0 && a.level === 1,
        `журнал банка ${width}: раздел 7, тип, место, сложность (${a.task_no}, ${a.kind}, ${a.level})`,
      );
      check(
        a.popytki.length === 1 &&
          a.popytki[0].answer === '987654' &&
          !a.popytki[0].ok &&
          a.outcome === 'wrong',
        `журнал банка ${width}: попытка и исход «ошибка» (${a.outcome})`,
      );
      check(
        typeof a.gen_hash === 'string' && a.gen_hash.length === 16 && a.uslovie_tex.length > 0,
        `журнал банка ${width}: отпечаток и условие для учителя`,
      );
    }
    await context.close();
  }

  /* Опорные №7 (этап 4в): неверный ответ в блоке — строка «opornye» в журнале. */
  {
    const { BLOKI_OPORNYH } = requireSrc('lib/zadanie7/opornye.ts');
    const blok = BLOKI_OPORNYH[0];
    mock.zhurnal.length = 0;
    const { context, page } = await newPage(mock, 375, errors);
    await welcomeSeen(context);
    await login(page, uchenik[375], 'zhurnal-parol-1');
    await page.goto(`${SITE}/zadaniya/uravneniya/opornye-zadachi/${blok.slug}/`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.op-zad');
    check(
      (await page.locator('.dz2-knopka').count()) === 0,
      'журнал опорных №7: ученик не видит «В домашку»',
    );
    await page.locator('.op-zad__pole input').first().fill('987654');
    await page.locator('.op-zad__glavnaya').first().click();
    const until = Date.now() + 15000;
    const row = () => mock.zhurnal.find((r) => r.place === 'opornye' && r.task_no === 7);
    while (Date.now() < until && (row() === undefined || row().popytki.length === 0)) {
      await new Promise((done) => setTimeout(done, 250));
    }
    const r = row();
    check(
      r !== undefined &&
        r.kind === blok.id &&
        r.place_ref === blok.id &&
        r.task_ref === blok.zadachi[0].id &&
        r.popytki.length === 1 &&
        !r.popytki[0].ok,
      `журнал опорных №7: блок, задача и неверная попытка (${r?.kind}, ${r?.popytki?.length})`,
    );
    await context.close();
  }

  /* Опорные №1 (этап 4г): свой экран раздела — неверный ответ в журнале
     строкой «opornye»: блок, «микрозадача@seed», сложность части 1. */
  if (ZHURNAL_RAZDELY.includes(1)) {
    const { prepPool1 } = requireSrc('lib/planimetriya/prep/pool.ts');
    const { OPORNYE1_HREF } = requireSrc('lib/planimetriya/trening/links.ts');
    const blok = prepPool1()[0];
    mock.zhurnal.length = 0;
    const { context, page } = await newPage(mock, 375, errors);
    await welcomeSeen(context);
    await login(page, uchenik[375], 'zhurnal-parol-1');
    await page.goto(`${SITE}${OPORNYE1_HREF}${blok.slug}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.op-zad');
    check(
      (await page.locator('.dz2-knopka').count()) === 0,
      'журнал опорных №1: ученик не видит «В домашку»',
    );
    check(
      (await page.locator('.dz2-ryad:visible').count()) === 0,
      'журнал опорных №1: у ученика нет пустого ряда кнопки',
    );
    await page.locator('.op-zad__pole input').first().fill('987654');
    await page.locator('.op-zad__glavnaya').first().click();
    const until = Date.now() + 15000;
    const row = () => mock.zhurnal.find((r) => r.place === 'opornye' && r.task_no === 1);
    while (Date.now() < until && (row() === undefined || row().popytki.length === 0)) {
      await new Promise((done) => setTimeout(done, 250));
    }
    const r = row();
    const z0 = blok.zadachi[0];
    check(
      r !== undefined &&
        r.kind === blok.id &&
        r.place_ref === blok.id &&
        r.task_ref === `${z0.id}@${z0.seed}` &&
        r.level === 1 &&
        r.popytki.length === 1 &&
        !r.popytki[0].ok,
      `журнал опорных №1: блок, задача@seed и неверная попытка (${r?.kind}, ${r?.task_ref}, ${r?.popytki?.length})`,
    );
    await context.close();
  }

  /* Опорные №3 (этап 4д): числовая задача блока — неверный ответ в журнале;
     учитель кладёт блок «В домашку» — только числовые задачи, с ответом и чертежом. */
  if (ZHURNAL_RAZDELY.includes(3) && DZ2_RAZDELY.includes(3)) {
    const B = requireSrc('lib/stereo/opornye3/bloki.ts');
    const { OPORNYE3_HREF, TRENAZHER3_HREF } = requireSrc('lib/zadanie3/links.ts');
    const blok = B.BLOKI_3.find((b) => b.gotov && B.zadachiBloka(b.id)[0]?.vid === 'chislo');
    check(blok !== undefined, 'опорные №3: есть блок с числовой первой задачей');
    if (blok !== undefined) {
      const z0 = B.zadachiBloka(blok.id)[0];
      mock.zhurnal.length = 0;
      const u = await newPage(mock, 375, errors);
      await welcomeSeen(u.context);
      await login(u.page, uchenik[375], 'zhurnal-parol-1');
      await u.page.goto(`${SITE}${OPORNYE3_HREF}${blok.slug}/`, { waitUntil: 'networkidle' });
      await u.page.waitForSelector('.o3-zad__input');
      check(
        (await u.page.locator('.dz2-knopka').count()) === 0,
        'журнал опорных №3: ученик не видит «В домашку»',
      );
      await u.page.locator('.o3-zad__input input').first().fill('987654');
      await u.page.locator('.o3-btn-glavnaya').first().click();
      const until = Date.now() + 15000;
      const row = () => mock.zhurnal.find((r) => r.place === 'opornye' && r.task_no === 3);
      while (Date.now() < until && (row() === undefined || row().popytki.length === 0)) {
        await new Promise((done) => setTimeout(done, 250));
      }
      const r = row();
      check(
        r !== undefined &&
          r.kind === blok.id &&
          r.task_ref === z0.id &&
          r.level === 1 &&
          r.popytki.length === 1 &&
          !r.popytki[0].ok,
        `журнал опорных №3: блок, задача и неверная попытка (${r?.kind}, ${r?.task_ref})`,
      );
      await u.context.close();

      const { context, page } = await newPage(mock, 1280, errors);
      await welcomeSeen(context);
      await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
      await page.evaluate(() => {
        for (const k of Object.keys(localStorage))
          if (k.includes('dz2')) localStorage.removeItem(k);
      });
      await page.goto(`${SITE}${OPORNYE3_HREF}${blok.slug}/`, { waitUntil: 'networkidle' });
      await page.locator('.dz2-ryad .dz2-knopka__glavnaya').click();
      await page.waitForSelector('.dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');
      if (SHOTS !== null) {
        for (const w of [375, 1280]) {
          await page.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: path.join(SHOTS, `dz2-opornye3-${w}.png`),
            style: '.help-fab, .help-fab * { visibility: hidden !important; }',
          });
        }
        await page.setViewportSize({ width: 1280, height: 900 });
      }
      const korz = await page.evaluate(() => {
        for (const k of Object.keys(localStorage))
          if (k.includes('dz2') && k.includes('korzin')) return localStorage.getItem(k);
        return null;
      });
      const op3 = (JSON.parse(korz ?? '{}').elementy ?? []).find(
        (e) => e.task_no === 3 && e.vid === 'opornye',
      );
      const chislo = B.zadachiBloka(blok.id).filter((z) => z.vid === 'chislo').length;
      check(
        op3 !== undefined &&
          op3.tasks.length === chislo &&
          op3.tasks.every(
            (t) =>
              /^-?[0-9]+(\.[0-9]+)?$/.test(t.answer) && t.question_html.includes('dz2-chertezh'),
          ),
        `ДЗ 4д: блок опорных №3 — числовые задачи с ответом и чертежом (${op3?.tasks?.length} из ${chislo})`,
      );
      /* Тренажёр №3: «Выбрать темы» → «В домашку» — прототипы выбранных типов. */
      await page.goto(`${SITE}${TRENAZHER3_HREF}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.trn-start');
      await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
      await page.locator('.trn-vybor__ryadom .dz2-knopka__glavnaya').click();
      await page.waitForSelector('.trn-vybor__ryadom .dz2-knopka__glavnaya[aria-pressed="true"]');
      const korz2 = await page.evaluate(() => {
        for (const k of Object.keys(localStorage))
          if (k.includes('dz2') && k.includes('korzin')) return localStorage.getItem(k);
        return null;
      });
      const t3 = (JSON.parse(korz2 ?? '{}').elementy ?? []).find(
        (e) => e.task_no === 3 && e.vid === 'trenazher',
      );
      check(
        t3 !== undefined && t3.tipy.length > 0 && t3.tipy.every((t) => /^P03-[0-9]{2}$/.test(t)),
        `ДЗ 4д: тренажёр №3 в корзине — прототипы (${t3?.tipy?.length})`,
      );
      await context.close();
    }
  }

  /* Тренажёр №12 по типам (TrenazherEkran, этап 4е): неверный ответ — в
     журнале задача раздела 12 с подтипом; учитель на панели фильтров кладёт
     тренажёр «В домашку» — только типы, которые знает адаптер. */
  if (ZHURNAL_RAZDELY.includes(12) && DZ2_RAZDELY.includes(12)) {
    const ADRES = '/zadaniya/grafiki-funkciy/linear/trenazher/';
    mock.zhurnal.length = 0;
    const u = await newPage(mock, 1280, errors);
    await welcomeSeen(u.context);
    await login(u.page, uchenik[1280], 'zhurnal-parol-1');
    await u.page.goto(`${SITE}${ADRES}`, { waitUntil: 'networkidle' });
    check(
      (await u.page.locator('.dz2-knopka').count()) === 0,
      'журнал №12 по типам: ученик не видит «В домашку»',
    );
    await u.page
      .getByRole('button', { name: /^Начать тренировку/ })
      .first()
      .click();
    await u.page.locator('.tsess__body input.ttask__input').first().waitFor();
    await u.page.locator('.tsess__body input.ttask__input').first().fill('987654');
    await u.page
      .locator('.tsess__body')
      .getByRole('button', { name: 'Проверить', exact: true })
      .click();
    const until = Date.now() + 15000;
    const row = () => mock.zhurnal.find((r) => r.place === 'trenazher' && r.task_no === 12);
    while (Date.now() < until && (row() === undefined || row().popytki.length === 0)) {
      await new Promise((done) => setTimeout(done, 250));
    }
    const r = row();
    check(
      r !== undefined &&
        r.kind.length > 0 &&
        /#0$/.test(r.task_ref) &&
        r.popytki.length === 1 &&
        !r.popytki[0].ok,
      `журнал №12 по типам: подтип, задача и неверная попытка (${r?.kind}, ${r?.task_ref})`,
    );
    await u.context.close();

    const { context, page } = await newPage(mock, 1280, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.includes('dz2')) localStorage.removeItem(k);
    });
    await page.goto(`${SITE}${ADRES}`, { waitUntil: 'networkidle' });
    const knopka = page.locator('.flt .dz2-ryad .dz2-knopka__glavnaya');
    await knopka.click();
    await page.waitForSelector('.flt .dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');
    if (SHOTS !== null) {
      for (const w of [375, 1280]) {
        await page.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
        await knopka.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: path.join(SHOTS, `dz2-trenazher12-${w}.png`),
          style: '.help-fab, .help-fab * { visibility: hidden !important; }',
        });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    const korz = await page.evaluate(() => {
      for (const k of Object.keys(localStorage))
        if (k.includes('dz2') && k.includes('korzin')) return localStorage.getItem(k);
      return null;
    });
    const t12 = (JSON.parse(korz ?? '{}').elementy ?? []).find(
      (e) => e.task_no === 12 && e.vid === 'trenazher',
    );
    check(
      t12 !== undefined &&
        t12.tipy.length > 0 &&
        t12.tipy.every((t) => t !== '12Q.A' && t !== '12Q.G'),
      `ДЗ 4е: тренажёр №12 по типам в корзине (${t12?.tipy?.join(',')})`,
    );
    await context.close();
  }

  /* Вторая часть, тренажёр №19 (этап 4ж): только журнал — неверный ответ
     пишется строкой раздела 19 с методом и уровнем «высокий». */
  if (ZHURNAL_RAZDELY.includes(19)) {
    mock.zhurnal.length = 0;
    const u = await newPage(mock, 375, errors);
    await welcomeSeen(u.context);
    await login(u.page, uchenik[375], 'zhurnal-parol-1');
    await u.page.goto(`${SITE}/zadaniya/parametr/trenazher/`, { waitUntil: 'networkidle' });
    await u.page.locator('.cfg-bar__start').click();
    await u.page.locator('.z19-ttask .ttask__input').waitFor();
    await u.page.locator('.z19-ttask .ttask__input').fill('[1; 2]');
    await u.page.locator('.z19-ttask .ttask__actions button').first().click();
    const until = Date.now() + 15000;
    const row = () => mock.zhurnal.find((r) => r.task_no === 19);
    while (Date.now() < until && (row() === undefined || row().popytki.length === 0)) {
      await new Promise((done) => setTimeout(done, 250));
    }
    const r = row();
    check(
      r !== undefined &&
        r.place === 'trenazher' &&
        r.level === 3 &&
        r.kind.length > 0 &&
        r.popytki.length === 1 &&
        !r.popytki[0].ok,
      `журнал №19: тренажёр, метод, высокий уровень и неверная попытка (${r?.kind}, ${r?.level})`,
    );
    await u.context.close();
  }

  /* Учитель: блоки опорных №1 (чертёж) и №13 (таблица) «В домашку» (этап 4г);
     ученик видит чертёж в условии ДЗ после очистки. */
  if (DZ2_RAZDELY.includes(1) && DZ2_RAZDELY.includes(13)) {
    const { prepPool1 } = requireSrc('lib/planimetriya/prep/pool.ts');
    const { OPORNYE1_HREF } = requireSrc('lib/planimetriya/trening/links.ts');
    const { prepPool13 } = requireSrc('lib/zadanie13/opornye/pool.ts');
    const { OPORNYE13_HREF } = requireSrc('lib/zadanie13/links.ts');
    const blok1 = prepPool1()[0];
    const blok13 = prepPool13().find(
      (b) =>
        b.vid !== 'tip' &&
        b.zadachi.some((x) => x.tablitsaHtml !== null && x.vybory === null && x.zapolni === null),
    );
    const { context, page } = await newPage(mock, 1280, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.includes('dz2')) localStorage.removeItem(k);
    });
    await page.goto(`${SITE}${OPORNYE1_HREF}${blok1.slug}/`, { waitUntil: 'networkidle' });
    await page.locator('.dz2-ryad .dz2-knopka__glavnaya').click();
    await page.waitForSelector('.dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');
    if (SHOTS !== null) {
      for (const w of [375, 1280]) {
        await page.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: path.join(SHOTS, `dz2-opornye1-${w}.png`),
          style: '.help-fab, .help-fab * { visibility: hidden !important; }',
        });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    check(blok13 !== undefined, 'ДЗ 4г: у №13 есть блок с таблицей условия');
    if (blok13 !== undefined) {
      await page.goto(`${SITE}${OPORNYE13_HREF}${blok13.slug}/`, { waitUntil: 'networkidle' });
      await page.locator('.dz2-ryad .dz2-knopka__glavnaya').click();
      await page.waitForSelector('.dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');
    }
    const korz = await page.evaluate(() => {
      for (const k of Object.keys(localStorage))
        if (k.includes('dz2') && k.includes('korzin')) return localStorage.getItem(k);
      return null;
    });
    const el = JSON.parse(korz ?? '{}').elementy ?? [];
    const NORM = /^-?[0-9]+(\.[0-9]+)?$/;
    const op1 = el.find((e) => e.task_no === 1 && e.vid === 'opornye');
    const op13 = el.find((e) => e.task_no === 13 && e.vid === 'opornye');
    check(
      op1 !== undefined &&
        op1.tasks.length === blok1.zadachi.length &&
        op1.tasks.every(
          (t) => NORM.test(t.answer) && t.razbor?.shagi?.length > 0 && t.level === 1,
        ) &&
        op1.tasks.filter((t) => t.question_html.includes('dz2-chertezh')).length ===
          blok1.zadachi.filter((x) => x.risunokSvg !== null).length,
      `ДЗ 4г: блок опорных №1 — ответы, разбор и чертежи (${op1?.tasks?.length})`,
    );
    check(
      op13 !== undefined &&
        op13.tasks.length > 0 &&
        op13.tasks.every((t) => NORM.test(t.answer) && t.level === 2) &&
        op13.tasks.some((t) => t.question_html.includes('dz2-tablitsa')),
      `ДЗ 4г: блок опорных №13 — ответы и таблица условия (${op13?.tasks?.length})`,
    );
    await context.close();

    /* Ученик: ДЗ с задачами блока №1 — чертёж в условии после очистки. */
    if (op1 !== undefined) {
      const uid = mock.users.get(uchenik[1280]).id;
      const tutor = mock.users.get('zhurnal-uchitel@yandex.ru');
      mock.dz2.push({
        id: 'dz2-chertezh-1',
        tutor_id: tutor.id,
        status: 'published',
        recipients: [uid],
        created_at: new Date().toISOString(),
        p: {
          title: 'Планиметрия по чертежу',
          note: '',
          due_at: '2027-05-20T15:00:00.000Z',
          after_due: 'late_ok',
          hints_allowed: true,
          attempts_limit: 2,
          solutions_when: 'instant',
          individual: false,
          kontrol: false,
          items: [
            {
              position: 1,
              kind: 'opornye',
              task_no: 1,
              title: op1.title,
              spec: op1.spec,
              goal_kind: 'all',
              tasks: op1.tasks.slice(0, 3).map((t, j) => ({ ...t, position: j + 1 })),
            },
          ],
        },
      });
      const s = await newPage(mock, 375, errors);
      await welcomeSeen(s.context);
      await login(s.page, uchenik[1280], 'zhurnal-parol-1');
      await s.page.goto(`${SITE}/kabinet/domashki/reshat/?id=dz2-chertezh-1`, {
        waitUntil: 'networkidle',
      });
      await s.page.waitForSelector('[data-page="reshat-dz2"]');
      /* Первый невыполненный элемент открыт сразу. */
      const elem = s.page.locator('.dz2-u-element[data-kind="opornye"]');
      await elem.locator('.dz2-u-zadacha').first().waitFor();
      const ris = elem.locator('.dz2-u-zadacha__uslovie .dz2-chertezh svg').first();
      const s0 = blok1.zadachi[0].risunokSvg;
      if (s0 !== null) {
        await ris.waitFor();
        const vnutri = await ris.evaluate((svg) => ({
          text: svg.querySelectorAll('text').length,
          fig: svg.querySelectorAll('path, circle, line, polygon').length,
          w: svg.getBoundingClientRect().width,
        }));
        check(
          vnutri.text > 0 && vnutri.fig > 0 && vnutri.w > 100 && vnutri.w <= 375,
          `ДЗ 4г ученик: чертёж в условии после очистки — подписи и фигуры (${JSON.stringify(vnutri)})`,
        );
      }
      if (SHOTS !== null) {
        for (const w of [375, 1280]) {
          await s.page.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
          await elem.locator('.dz2-u-zadacha').first().scrollIntoViewIfNeeded();
          await s.page.evaluate(() => document.fonts.ready);
          await s.page.screenshot({
            path: path.join(SHOTS, `dz2-u-chertezh1-${w}.png`),
            style: '.help-fab, .help-fab * { visibility: hidden !important; }',
          });
        }
      }
      await s.context.close();
    }
  }

  /* Учитель: «В домашку» у тренажёра №7; №11 — без разминок. */
  if (DZ2_RAZDELY.includes(7) && DZ2_RAZDELY.includes(11)) {
    const { context, page } = await newPage(mock, 1280, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.goto(`${SITE}/zadaniya/uravneniya/trenazher/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.trn-start');
    await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
    const knopka = page.locator('.trn-vybor__ryadom .dz2-knopka__glavnaya');
    await knopka.waitFor();
    await knopka.click();
    await page.waitForSelector('.trn-vybor__ryadom .dz2-knopka__glavnaya[aria-pressed="true"]');
    if (SHOTS !== null) {
      for (const w of [375, 1280]) {
        await page.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
        await knopka.scrollIntoViewIfNeeded();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: path.join(SHOTS, `dz2-trenazher7-${w}.png`),
          style: '.help-fab, .help-fab * { visibility: hidden !important; }',
        });
      }
      await page.setViewportSize({ width: 1280, height: 900 });
    }
    /* Блок опорных №7 — целиком. */
    {
      const { BLOKI_OPORNYH } = requireSrc('lib/zadanie7/opornye.ts');
      await page.goto(`${SITE}/zadaniya/uravneniya/opornye-zadachi/${BLOKI_OPORNYH[0].slug}/`, {
        waitUntil: 'networkidle',
      });
      await page.locator('.dz2-ryad .dz2-knopka__glavnaya').click();
      await page.waitForSelector('.dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');
      if (SHOTS !== null) {
        for (const w of [375, 1280]) {
          await page.setViewportSize({ width: w, height: w < 500 ? 844 : 900 });
          await page.evaluate(() => document.fonts.ready);
          await page.screenshot({
            path: path.join(SHOTS, `dz2-opornye7-${w}.png`),
            style: '.help-fab, .help-fab * { visibility: hidden !important; }',
          });
        }
        await page.setViewportSize({ width: 1280, height: 900 });
      }
    }
    await page.goto(`${SITE}/zadaniya/tekstovye-zadachi/trenazher/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.trn-start');
    await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
    await page.locator('.trn-vybor__ryadom .dz2-knopka__glavnaya').click();
    await page.waitForSelector('.trn-vybor__ryadom .dz2-knopka__glavnaya[aria-pressed="true"]');
    const korz = await page.evaluate(() => {
      for (const k of Object.keys(localStorage))
        if (k.includes('dz2') && k.includes('korzin')) return localStorage.getItem(k);
      return null;
    });
    const el = JSON.parse(korz ?? '{}').elementy ?? [];
    const t7 = el.find((e) => e.task_no === 7 && e.vid === 'trenazher');
    const t11 = el.find((e) => e.task_no === 11 && e.vid === 'trenazher');
    const op7 = el.find((e) => e.task_no === 7 && e.vid === 'opornye');
    const NORM = /^-?[0-9]+(\.[0-9]+)?$/;
    check(
      op7 !== undefined &&
        op7.tasks.length ===
          requireSrc('lib/zadanie7/opornye.ts').BLOKI_OPORNYH[0].zadachi.length &&
        op7.tasks.every((t) => NORM.test(t.answer) && t.razbor?.shagi?.length > 0),
      `ДЗ 4в: блок опорных №7 в корзине — все задачи с ответами и разбором (${op7?.tasks?.length})`,
    );
    check(
      t7 !== undefined && t7.tipy.length > 0,
      `ДЗ 4б: тренажёр №7 в корзине (${t7?.tipy?.length} типов)`,
    );
    check(
      t11 !== undefined && t11.tipy.length > 0 && t11.tipy.every((t) => !t.startsWith('RZ-')),
      `ДЗ 4б: тренажёр №11 без разминок (${t11?.tipy?.length} типов)`,
    );
    await context.close();
  }
}

async function runZhurnal() {
  const mock = makeMock();
  /* У каждой ширины свой ученик: тренировка синхронизируется с аккаунтом,
     и второй вход продолжил бы начатую. */
  const uchenik = { 375: 'zhurnal@yandex.ru', 1280: 'zhurnal2@yandex.ru' };
  for (const email of Object.values(uchenik)) {
    registerInMock(mock, email, 'zhurnal-parol-1', 'Журнал Ученик', 'student', {
      birth_year: 2000,
    });
  }
  const errors = [];
  const answerOfTask = (id) => {
    const parsed = parseTaskId(id);
    return generate(parsed.prototype, parsed.seed, parsed.level).otvet;
  };
  for (const width of [375, 1280]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, uchenik[width], 'zhurnal-parol-1');
    await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.trn-start');
    await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
    await page.locator('.trn-seg button').filter({ hasText: /^5$/ }).first().click();
    await page.locator('.trn-vybor__start').click();
    const CARD = '.trn-zadacha[data-task]';
    await page.waitForSelector(CARD);
    const first = await page.locator(CARD).getAttribute('data-task');
    const right = answerOfTask(first);
    const wrongTyped = ` ${ru(right + 1)} `;
    await page.fill('.trn-ekran .otvet-input__field', wrongTyped);
    await page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
    await page.waitForSelector('.trn-verdikt--net');
    await page.fill('.trn-ekran .otvet-input__field', ru(right));
    await page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
    await page.locator('.trn-knopki button:has-text("Дальше")').click();
    await page.waitForFunction(
      ([sel, id]) => document.querySelector(sel)?.getAttribute('data-task') !== id,
      [CARD, first],
    );
    const second = await page.locator(CARD).getAttribute('data-task');
    const hint = page.locator('.trn-ekran button:has-text("Подсказка")');
    const hinted = (await hint.count()) > 0;
    if (hinted) await hint.first().click();
    await page.fill('.trn-ekran .otvet-input__field', ru(answerOfTask(second)));
    await page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
    await page.waitForSelector('.trn-verdikt--da');
    if (SHOTS !== null) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(SHOTS, `zhurnal-trenazher-8-${width}.png`) });
    }
    /* Очередь уходит через 3 с после изменения. */
    const until = Date.now() + 15000;
    const rowOf = (id) =>
      mock.zhurnal.find((r) => r.task_ref === id && r.outcome !== null && r.outcome !== undefined);
    while (Date.now() < until && (rowOf(first) === undefined || rowOf(second) === undefined)) {
      await new Promise((done) => setTimeout(done, 250));
    }
    const a = rowOf(first);
    const b = rowOf(second);
    check(a !== undefined && b !== undefined, `журнал ${width}: обе задачи ушли в базу`);
    if (a !== undefined) {
      check(
        a.task_no === 8 && a.kind === parseTaskId(first).prototype && a.place === 'trenazher',
        `журнал ${width}: раздел, тип и место задачи`,
      );
      check(
        a.popytki.length === 2 &&
          a.popytki[0].answer === wrongTyped &&
          !a.popytki[0].ok &&
          a.popytki[1].ok &&
          a.popytki[1].n === 2,
        `журнал ${width}: обе попытки с ответом как есть: ${JSON.stringify(a.popytki)}`,
      );
      check(
        a.outcome === 'wrong',
        `журнал ${width}: верно со второй попытки — ошибка (${a.outcome})`,
      );
      check(
        typeof a.gen_hash === 'string' && a.gen_hash.length === 16 && a.uslovie_tex.length > 0,
        `журнал ${width}: отпечаток и условие для учителя`,
      );
      check(
        a.total_ms > 0 && a.active_ms > 0 && a.active_ms <= a.total_ms,
        `журнал ${width}: активное и общее время (${a.active_ms} из ${a.total_ms})`,
      );
    }
    if (b !== undefined) {
      check(
        b.outcome === (hinted ? 'hinted' : 'right') && b.hint_steps === (hinted ? 1 : 0),
        `журнал ${width}: подсказка и исход второй задачи (${b.outcome}, ${b.hint_steps})`,
      );
    }
    await context.close();
    mock.zhurnal.length = 0;
  }
  /* Учитель журнал не пишет: очереди у него нет. */
  registerInMock(mock, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2', 'Журнал Учитель', 'tutor');
  const { context, page } = await newPage(mock, 1280, errors);
  await welcomeSeen(context);
  await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
  await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
  await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
  await page.locator('.trn-seg button').filter({ hasText: /^5$/ }).first().click();
  await page.locator('.trn-vybor__start').click();
  await page.waitForSelector('.trn-zadacha[data-task]');
  const id = await page.locator('.trn-zadacha[data-task]').getAttribute('data-task');
  await page.fill('.trn-ekran .otvet-input__field', ru(answerOfTask(id)));
  await page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
  await new Promise((done) => setTimeout(done, 5000));
  check(mock.zhurnal.length === 0, 'журнал: учитель в журнал не пишет');
  await context.close();
  if (ZHURNAL_RAZDELY.includes(7)) await runZhurnalBanka(mock, errors);
  check(
    errors.length === 0,
    `журнал: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
  );
}

/* ── Экраны прогресса (кабинет v2, этап 1б; docs/kabinet-zhurnal.md) ──
   Журнал заполнен заранее (как его пишет браузер ученика — это проверяет
   runZhurnal): учитель открывает класс, ученика, задачу и вариант; чужого
   ученика ему не показывают; Excel скачивается; ученик видит «Мою
   статистику» без пометки «очень быстро». Снимки — 375 и 1280. */
async function runProgress() {
  const M = requireSrc('lib/zhurnal/model.ts');
  const mock = makeMock();
  const emails = ['zhurnal@yandex.ru', 'zhurnal2@yandex.ru', 'zhurnal-chuzhoy@yandex.ru'];
  const names = ['Аня Смирнова', 'Борис Ким', 'Чужой ученик'];
  emails.forEach((e, i) =>
    registerInMock(mock, e, 'zhurnal-parol-1', names[i], 'student', { birth_year: 2000 }),
  );
  registerInMock(mock, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2', 'Журнал Учитель', 'tutor');
  registerInMock(mock, 'zhurnal-uchitel2@yandex.ru', 'zhurnal-parol-2', 'Другой учитель', 'tutor');
  mock.seedClass('zhurnal-uchitel@yandex.ru', emails.slice(0, 2), '11 «А»');
  mock.seedClass('zhurnal-uchitel2@yandex.ru', emails.slice(2), 'Чужой класс');
  const uid = (e) => mock.users.get(e).id;

  /* Журнал: задачи №8 (те же числа собираются по id) и №5, вариант. */
  const now = Date.now();
  const iso = (minAgo) => new Date(now - minAgo * 60000).toISOString();
  const z8 = (i, outcome, activeMs, level, popytki, extra = {}) => {
    const ref = `8.${'ABCDH'[i % 5]}|zh${i}|${level === 2 ? 'advanced' : 'base'}`;
    const p = parseTaskId(ref);
    const g = generate(p.prototype, p.seed, p.level);
    return {
      id: M.idIz(ref),
      task_no: 8,
      kind: p.prototype,
      task_ref: ref,
      place: 'trenazher',
      place_ref: 'r1',
      gen_hash: M.otpechatokUsloviya(g.uslovie),
      uslovie_tex: g.uslovie,
      level,
      outcome,
      answer_key: String(g.otvet),
      attempts_n: popytki.length,
      hint_steps: 0,
      hint_wrong: [],
      shown_fact: false,
      shown_solution: false,
      skipped: false,
      active_ms: activeMs,
      total_ms: activeMs + 30000,
      started_at: iso(60 * 24 * (i % 6) + i),
      closed_at: iso(60 * 24 * (i % 6) + i - 1),
      popytki: popytki.map((a, n) => ({
        n: n + 1,
        answer: a === true ? ru(g.otvet) : a,
        ok: a === true,
        vid: 'answer',
        at: iso(i),
      })),
      ...extra,
    };
  };
  const a = uid(emails[0]);
  const rows = [
    z8(1, 'right', 3000, 2, [true]),
    z8(2, 'wrong', 95000, 1, ['7', true], { hint_steps: 2, hint_wrong: [1] }),
    z8(3, 'right', 64000, 1, [true]),
    z8(4, 'hinted', 120000, 2, [true], { hint_steps: 1 }),
    z8(5, 'wrong', 80000, 1, ['0,5']),
    z8(6, 'right', 50000, 1, [true]),
    z8(7, 'revealed', 150000, 1, [], { shown_solution: true }),
  ].map((z) => ({ ...z, user_id: a }));
  for (let i = 0; i < 4; i += 1) {
    rows.push({
      id: M.idIz(`5|${i}`),
      user_id: a,
      task_no: 5,
      kind: '5:P03',
      task_ref: `5:P03:${i + 1}`,
      place: 'opornye',
      place_ref: 'summa',
      uslovie_tex:
        'В урне 4 белых и 6 чёрных шаров. Наугад достают два. Найдите вероятность того, что оба белые.',
      level: 2,
      outcome: i < 3 ? 'right' : 'wrong',
      answer_key: '0,13',
      attempts_n: 1,
      hint_steps: 0,
      hint_wrong: [],
      shown_fact: false,
      shown_solution: false,
      skipped: false,
      active_ms: 70000,
      total_ms: 90000,
      started_at: iso(60 * 24 * i + 30),
      closed_at: iso(60 * 24 * i + 29),
      popytki: [{ n: 1, answer: i < 3 ? '0,13' : '0,4', ok: i < 3, vid: 'answer', at: iso(30) }],
    });
  }
  const variantId = M.idIz('variant|demo');
  mock.zhurnalVarianty.push(
    {
      id: M.idIz('variant|old'),
      user_id: a,
      source: 'sobrat',
      set_code: 'K7M2',
      variant_no: 1,
      title: 'Вариант 1',
      started_at: iso(60 * 24 * 9),
      finished_at: iso(60 * 24 * 9 - 200),
      primary_score: 9,
      max_score: 32,
      test_score: 52,
      active_ms: 9000000,
      total_ms: 11000000,
    },
    {
      id: variantId,
      user_id: a,
      source: 'sobrat',
      set_code: 'K7M2',
      variant_no: 2,
      title: 'Вариант 2',
      started_at: iso(300),
      finished_at: iso(100),
      primary_score: 14,
      max_score: 32,
      test_score: 70,
      active_ms: 10000000,
      total_ms: 12000000,
      /* Часть 2 — самопроверка ученика (миграция 20261128160000_chast2_v_zhurnale.sql). */
      chast2: [
        {
          no: 14,
          shablon: 'r14-trig',
          otvet: '\\text{а)}\\ x=\\frac{\\pi}{2}+\\pi n;\\ \\text{б)}\\ \\frac{5\\pi}{2}',
          verno: 'а) $\\frac{\\pi}{2}+\\pi n$; б) $\\frac{5\\pi}{2}$',
          sverka: 'sovpadaet',
          reshenie: true,
          ball: 2,
          max: 2,
        },
        {
          no: 15,
          shablon: 'r15',
          verno: '$\\sqrt{3}$',
          sverka: 'ne-sovpadaet',
          otvet: '2',
          ball: 1,
          max: 3,
        },
        { no: 18, shablon: 'r18', verno: '$a=2$', max: 4 },
      ],
    },
  );
  rows.push(
    { ...z8(9, 'right', 240000, 1, [true]), user_id: a, place: 'variant', place_ref: variantId },
    { ...z8(10, 'wrong', 300000, 1, ['12']), user_id: a, place: 'variant', place_ref: variantId },
  );
  rows.push({ ...z8(11, 'right', 70000, 1, [true]), id: M.idIz('b1'), user_id: uid(emails[1]) });
  rows.push({ ...z8(12, 'right', 70000, 1, [true]), id: M.idIz('c1'), user_id: uid(emails[2]) });
  mock.zhurnal.push(...rows);
  const bystraya = rows[0].id;
  const klass = mock.classes.find((c) => c.name === '11 «А»').id;

  const errors = [];
  for (const width of [375, 1280]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    const snap = async (name) => {
      const shire = await page.evaluate(() =>
        [...document.querySelectorAll('main *')]
          .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1)
          .slice(0, 4)
          .map(
            (e) =>
              `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]}:${Math.round(e.getBoundingClientRect().right)}`,
          )
          .join(', '),
      );
      check(
        await noHorizontalScroll(page),
        `прогресс ${width} ${name}: без горизонтальной прокрутки страницы ${shire}`,
      );
      if (SHOTS === null) return;
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(SHOTS, `progress-${name}-${width}.png`),
        fullPage: true,
        style: '.help-fab, .help-fab * { visibility: hidden !important; }',
      });
    };

    await page.goto(`${SITE}/kabinet/progress/klass/?id=${klass}`, { waitUntil: 'networkidle' });
    /* Журнал по датам — вид по умолчанию: ученики × дни, отметка открывает день.
       Уже 600 px таблицы нет — карточка на ученика (#586): те же ученики,
       дни с решениями, тап по дню открывает тот же день. */
    const uzkiy = width < 600;
    if (uzkiy) {
      await page.waitForSelector('.pu-mkarty');
      const imenaM = await page.locator('.pu-mkarty .pu-obzor__imya:visible').allTextContents();
      check(
        imenaM.join('|') === 'Аня Смирнова|Борис Ким',
        `журнал ${width}: свои ученики в карточках (${imenaM.join('|')})`,
      );
      check(
        !(await page.locator('.pu-zh').isVisible()),
        `журнал ${width}: на телефоне вместо таблицы — карточки`,
      );
    } else {
      await page.waitForSelector('.pu-zh');
      const imenaZh = await page.locator('.pu-zh tbody th').allTextContents();
      check(
        imenaZh.join('|') === 'Аня Смирнова|Борис Ким',
        `журнал ${width}: свои ученики (${imenaZh.join('|')})`,
      );
      check(
        (await page.locator('.pu-zh thead .pu-zh__den').count()) === 30,
        `журнал ${width}: 30 дней в шапке`,
      );
      check(
        (await page.locator('.pu-zh .is-segodnya').count()) >= 3,
        `журнал ${width}: сегодня отмечено`,
      );
    }
    const otmetka = page
      .locator(uzkiy ? 'button.pu-mkarty__den:visible' : '.pu-zh__otmetka')
      .first();
    check((await otmetka.count()) === 1, `журнал ${width}: есть отметка с решёнными задачами`);
    if ((await otmetka.count()) === 1) {
      await otmetka.click();
      await page.locator('.modal .pu-lenta').waitFor();
      check(
        (await page.locator('.modal .pu-lenta a').count()) > 0,
        `журнал ${width}: окно дня — задачи со ссылками`,
      );
      if (SHOTS !== null) {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: path.join(SHOTS, `progress-zhurnal-den-${width}.png`),
          style: '.help-fab, .help-fab * { visibility: hidden !important; }',
        });
      }
      await page.keyboard.press('Escape');
    }
    await snap('zhurnal');
    await page.locator('.pu-chip:has-text("По заданиям")').click();
    if (uzkiy) {
      await page.waitForSelector('.pu-mkarty .pu-obzor__imya:visible');
      const imena = await page.locator('.pu-mkarty .pu-obzor__imya:visible').allTextContents();
      check(
        imena.join('|') === 'Аня Смирнова|Борис Ким',
        `класс ${width}: свои ученики (${imena.join('|')})`,
      );
      check(
        (await page.locator('.pu-mkarty__den:visible').allTextContents()).some((t) =>
          t.startsWith('№7:'),
        ),
        `класс ${width}: №8 показан как задание 7 ЕГЭ-2027`,
      );
    } else {
      await page.waitForSelector('.pu-karta');
      const imena = await page.locator('.pu-karta tbody th').allTextContents();
      check(
        imena.join('|') === 'Аня Смирнова|Борис Ким',
        `класс ${width}: свои ученики (${imena.join('|')})`,
      );
      check(
        (await page.locator('.pu-karta thead th').allTextContents()).includes('№7'),
        `класс ${width}: №8 показан как задание 7 ЕГЭ-2027`,
      );
    }
    check(!(await page.content()).includes('Чужой ученик'), `класс ${width}: чужого ученика нет`);
    await snap('klass');

    await page.goto(`${SITE}/kabinet/progress/uchenik/?id=${a}&klass=${klass}`, {
      waitUntil: 'networkidle',
    });
    /* Карточка ученика: вкладки. Посещения и тренажёр — свои таблицы. */
    await page.locator('.pu-vkladki [role="tab"]:has-text("Посещения")').click();
    await page.waitForSelector('.pu-tablitsa tbody tr');
    check((await page.locator('.pu-tablitsa tbody tr').count()) >= 1, `ученик ${width}: посещения`);
    await snap('uchenik-poseshcheniya');
    await page.locator('.pu-vkladki [role="tab"]:has-text("Тренажёр")').click();
    await page.waitForSelector('.pu-mesto .pu-tablitsa tbody tr');
    check((await page.locator('.pu-mesto').count()) >= 1, `ученик ${width}: тренажёр по типам`);
    await snap('uchenik-trenazher');
    await page.locator('.pu-vkladki').getByRole('tab', { name: 'ДЗ', exact: true }).click();
    await page.waitForSelector('.pu-dz, .pu .card p:has-text("ещё не выдавали")');
    check(
      (await page.locator('.pu-dz, .pu .card p:has-text("ещё не выдавали")').count()) >= 1,
      `ученик ${width}: вкладка «ДЗ»`,
    );
    await snap('uchenik-dz');
    await page.locator('.pu-vkladki [role="tab"]:has-text("Обзор")').click();
    await page.waitForSelector('.pu-dinamika');
    check(
      (await page.locator('.pu-dinamika').count()) === 1,
      `ученик ${width}: динамика тестового балла`,
    );
    await page.locator('.pu-vkladki [role="tab"]:has-text("Что решал")').click();
    await page.waitForSelector('.pu-lenta');
    check(
      (await page.locator('.pu-bystro').count()) === 1,
      `ученик ${width}: одна пометка «очень быстро»`,
    );
    if (width === 1280) {
      const [dl] = await Promise.all([
        page.waitForEvent('download'),
        page.locator('button:has-text("Excel")').click(),
      ]);
      /* Имя файла (по-русски) проверяет test:zhurnal: headless-Chromium
         отдаёт для не-ASCII имени «download». Здесь — сам файл. */
      const file = path.join(os.tmpdir(), `progress-${Date.now()}.xlsx`);
      await dl.saveAs(file);
      const py = spawnSync(
        'python3',
        [
          '-c',
          'import sys,openpyxl;ws=openpyxl.load_workbook(sys.argv[1]).active;print(ws.max_row, ws["F2"].value)',
          file,
        ],
        { encoding: 'utf8' },
      );
      if (py.status === 0)
        check(
          /^14 /.test(py.stdout.trim()),
          `Excel ученика: строки на месте (${py.stdout.trim()})`,
        );
      else check(spawnSync('unzip', ['-t', file]).status === 0, 'Excel ученика: архив .xlsx цел');
      fs.rmSync(file, { force: true });
    }
    await snap('uchenik');

    await page.goto(`${SITE}/kabinet/progress/zadacha/?u=${a}&id=${bystraya}`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.pu-uslovie .katex');
    check(
      (await page.locator('.pu-vnimanie').count()) === 0,
      `задача ${width}: собрана заново, не по записи`,
    );
    check(
      (await page.locator('.pu-bystro').count()) === 1,
      `задача ${width}: пометка «очень быстро»`,
    );
    await snap('zadacha');

    await page.goto(`${SITE}/kabinet/progress/variant/?u=${a}&id=${variantId}`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.pu-tablica tbody tr');
    check(
      (await page.locator('.pu-tablica').first().locator('tbody tr').count()) === 2,
      `вариант ${width}: две задачи`,
    );
    /* Часть 2: самопроверка ученика по заданиям, номера ЕГЭ-2027. */
    const ch2 = page.locator('.pu-tablica').nth(1);
    check((await ch2.locator('tbody tr').count()) === 3, `вариант ${width}: часть 2 — три задания`);
    check(
      (await ch2.locator('tbody tr').first().innerText()).includes('№13') &&
        (await ch2.locator('tbody tr').first().locator('.katex').count()) >= 2,
      `вариант ${width}: часть 2 — №14 хранения как №13, ответы набраны KaTeX`,
    );
    check(
      (await page.locator('text=Часть 2: 3 из 9, оценено заданий 2 из 3').count()) === 1,
      `вариант ${width}: итог части 2 — 3 из 9, оценено 2 из 3`,
    );
    check(
      (await ch2.locator('tbody tr').nth(2).innerText()).includes('не оценил'),
      `вариант ${width}: неоценённое задание — «не оценил»`,
    );
    await snap('variant');

    /* Чужой ученик: база отказывает, экран говорит спокойно. */
    await page.goto(`${SITE}/kabinet/progress/uchenik/?id=${uid(emails[2])}`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('text=Этого ученика нет среди ваших учеников.');
    check(
      !(await page.content()).includes('Чужой ученик'),
      `чужой ученик ${width}: имени и данных нет`,
    );
    await context.close();
  }

  /* Ученик: своя статистика, без пометок для учителя. */
  for (const width of [375, 1280]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, emails[0], 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/statistika/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.pu-lenta');
    check(
      (await page.locator('.pu-bystro').count()) === 0 &&
        !(await page.content()).includes('очень быстро'),
      `статистика ${width}: без пометки «очень быстро»`,
    );
    check(
      (await page.locator('.pu-lenta a').count()) === 0,
      `статистика ${width}: лента без ссылок учителя`,
    );
    check(await noHorizontalScroll(page), `статистика ${width}: без горизонтальной прокрутки`);
    if (SHOTS !== null) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(SHOTS, `progress-statistika-${width}.png`),
        fullPage: true,
        style: '.help-fab, .help-fab * { visibility: hidden !important; }',
      });
    }
    /* Ученик не открывает экраны учителя. */
    await page.goto(`${SITE}/kabinet/progress/uchenik/?id=${a}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Эта страница — для учителя.');
    await context.close();
  }
  check(
    errors.length === 0,
    `прогресс: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
  );
}

/* ── Новая выдача ДЗ (кабинет v2, этап 2б; docs/kabinet-dz2.md) ──
   Учитель кладёт «В домашку» тренажёр №8 (выбранные типы) и блок опорных
   №8, открывает мастер, ставит цель «Верных подряд», выбирает класс и
   выдаёт: в «базу» уходят задачи с ответами в нормальной записи, рабочая
   копия черновика и публикация. Ученик кнопки «В домашку» не видит.
   Снимки — 375 и 1280. */
async function runDz2() {
  const NORM = /^-?[0-9]+(\.[0-9]+)?$/;
  const { prepPool } = requireSrc('lib/vychisleniya/prep/pool.ts');
  const blok = prepPool()[0];
  const mock = makeMock();
  registerInMock(mock, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2', 'Журнал Учитель', 'tutor');
  for (const e of ['zhurnal@yandex.ru', 'zhurnal2@yandex.ru']) {
    registerInMock(
      mock,
      e,
      'zhurnal-parol-1',
      e.startsWith('zhurnal2') ? 'Борис Ким' : 'Аня Смирнова',
      'student',
      { birth_year: 2000 },
    );
  }
  mock.seedClass(
    'zhurnal-uchitel@yandex.ru',
    ['zhurnal@yandex.ru', 'zhurnal2@yandex.ru'],
    '11 «А»',
  );
  const errors = [];
  const snap = async (page, name, width) => {
    check(await noHorizontalScroll(page), `ДЗ ${width} ${name}: без горизонтальной прокрутки`);
    if (SHOTS === null) return;
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(SHOTS, `dz2-${name}-${width}.png`),
      fullPage: true,
      style: '.help-fab, .help-fab * { visibility: hidden !important; }',
    });
  };

  for (const width of [375, 1280]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');

    await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.trn-start');
    await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
    const knopka = page.locator('.trn-vybor__ryadom .dz2-knopka__glavnaya');
    await knopka.waitFor();
    await knopka.click();
    await page.waitForSelector('.trn-vybor__ryadom .dz2-knopka__glavnaya[aria-pressed="true"]');
    check(
      (await page.locator('.trn-vybor__ryadom .dz2-knopka__korzina').textContent()).includes('(1)'),
      `ДЗ ${width}: в корзине один элемент`,
    );
    /* Ряд «Начать» на телефоне прилипает к низу экрана: проверяется, что
       кнопка, прокрученная в видимую часть, не закрыта им и нажимается. */
    await knopka.scrollIntoViewIfNeeded();
    check(
      await knopka.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return top !== null && el.contains(top);
      }),
      `ДЗ ${width}: «В домашку» видна и не закрыта рядом «Начать»`,
    );
    await snap(page, 'trenazher', width);

    await page.goto(`${SITE}/zadaniya/vychisleniya/opornye-zadachi/${blok.slug}/`, {
      waitUntil: 'networkidle',
    });
    await page.locator('.dz2-ryad .dz2-knopka__glavnaya').click();
    await page.waitForSelector('.dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');

    await page.goto(`${SITE}/kabinet/dz2/vydat/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dz2-element');
    check(
      (await page.locator('.dz2-element').count()) === 2,
      `ДЗ ${width}: в мастере два элемента`,
    );
    /* Опорные: не весь блок — первая задача снята в «Выбрать задачи». */
    const op = page.locator('.dz2-element').nth(1);
    await op.locator('.dz2-vybor__zag').click();
    const galki = op.locator('.dz2-vybor__zadacha input[type="checkbox"]');
    const vsego = await galki.count();
    check(
      vsego > 1 && (await galki.first().isChecked()),
      `ДЗ ${width}: у блока список задач, все отмечены (${vsego})`,
    );
    check(
      (await op.locator('.dz2-vybor__uslovie').first().innerText()).trim().length > 0,
      `ДЗ ${width}: в списке видно условие задачи`,
    );
    await galki.first().uncheck();
    check(
      (await op.locator('.dz2-element__verh').innerText()).includes(
        `задач: ${vsego - 1} из ${vsego}`,
      ),
      `ДЗ ${width}: в заголовке блока «задач: ${vsego - 1} из ${vsego}»`,
    );
    const tr = page.locator('.dz2-element').first();
    /* Тренажёр: «Снять все» и два первых типа — в ДЗ только они. */
    await tr.locator('.dz2-vybor__zag').click();
    const tipyGalki = tr.locator('.dz2-vybor__gruppa input[type="checkbox"]');
    const tipovVsego = await tipyGalki.count();
    check(tipovVsego > 2, `ДЗ ${width}: у тренажёра список типов (${tipovVsego})`);
    await tr.locator('.dz2-vybor__vse button').nth(1).click();
    await tipyGalki.nth(0).check();
    await tipyGalki.nth(1).check();
    check(
      (await tr.locator('.dz2-element__nazvanie').innerText()).includes('типов — 2'),
      `ДЗ ${width}: название тренажёра — «типов — 2»`,
    );
    await tr.locator('select').nth(1).selectOption('streak');
    await tr.locator('input[type="number"]').fill('3');
    await page.locator('input[placeholder="ДЗ к пятнице"]').fill(`ДЗ на ${width}`);
    await page.locator('label:has-text("11 «А» (2)")').click();
    await page.locator('input[type="datetime-local"]').nth(1).fill('2027-05-20T18:00');
    await snap(page, 'master', width);
    await page.locator('.dz2-deystviya button:has-text("Выдать")').click();
    await page.waitForSelector('.dz2-uspeh');
    check(
      (await page.locator('.dz2-uspeh').textContent()).includes('учеников — 2'),
      `ДЗ ${width}: выдано двоим`,
    );

    const d = mock.dz2.find((x) => x.p.title === `ДЗ на ${width}`);
    check(d !== undefined && d.status === 'published', `ДЗ ${width}: опубликовано`);
    if (d !== undefined) {
      const [t1, t2] = d.p.items;
      check(
        t1.kind === 'trenazher' &&
          t1.goal_kind === 'streak' &&
          t1.goal_n === 3 &&
          t1.tasks.length === 10,
        `ДЗ ${width}: тренажёр — цель «3 подряд», запас 10 (${t1.tasks.length})`,
      );
      check(
        t1.tasks.every(
          (t) => NORM.test(t.answer) && t.question_html.length > 0 && t.task_ref.length > 0,
        ),
        `ДЗ ${width}: задачи тренажёра с ответами`,
      );
      check(
        t1.spec.tipy.length >= 2 && t1.tasks.every((t) => t1.spec.tipy.includes(t.kind)),
        `ДЗ ${width}: задачи тренажёра — только отмеченных типов (${[...new Set(t1.tasks.map((t) => t.kind))].join(', ')})`,
      );
      check(
        t2.kind === 'opornye' && t2.tasks.length > 0 && t2.tasks.every((t) => NORM.test(t.answer)),
        `ДЗ ${width}: опорные с ответами (${t2.tasks.length})`,
      );
      check(
        t2.tasks.length === vsego - 1 && t2.tasks.every((t, i) => t.position === i + 1),
        `ДЗ ${width}: в ДЗ ушли только отмеченные опорные — ${t2.tasks.length} из ${vsego}, позиции подряд`,
      );
      check(
        d.p.due_at === '2027-05-20T15:00:00.000Z',
        `ДЗ ${width}: дедлайн по Москве в UTC (${d.p.due_at})`,
      );
      check(
        JSON.stringify(d.p.targets) === JSON.stringify([{ class_id: mock.classes[0].id }]),
        `ДЗ ${width}: класс`,
      );
      check(d.chernovik?.korzina?.elementy?.length === 2, `ДЗ ${width}: рабочая копия сохранена`);
    }
    check(
      (await page.locator('.dz2-element').count()) === 0,
      `ДЗ ${width}: корзина очищена после выдачи`,
    );

    await page.goto(`${SITE}/kabinet/dz2/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dz2-kartochka');
    check(
      (await page.locator('.dz2-kartochka:has-text("Выдано")').count()) >= 1,
      `ДЗ ${width}: в списке «Выдано»`,
    );
    await snap(page, 'spisok', width);
    await context.close();
  }

  /* Ученик кнопки «В домашку» не видит. */
  const { context, page } = await newPage(mock, 1280, errors);
  await welcomeSeen(context);
  await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
  await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
  await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
  await page.waitForSelector('.trn-vybor__start');
  check((await page.locator('.dz2-knopka').count()) === 0, 'ДЗ: ученик не видит «В домашку»');
  await context.close();

  await runDz2Uchenik(mock, errors, snap);
  await runDz2Ustnyy(mock, errors, snap);
  await runDz2Otchet(mock, errors, snap);
  await runDz2Itogi(mock, errors, snap);
  if (DZ2_RAZDELY.includes(4) && DZ2_RAZDELY.includes(9)) await runDz2Etap4(mock, errors, snap);
  check(
    errors.length === 0,
    `ДЗ: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
  );
}

/* ── Этап 4а: опорные №4 и «В домашку» у глав теории ────────────────
   Сборка с NEXT_PUBLIC_DZ2_RAZDELY=4,5,8,9. Учитель кладёт блок опорных
   №4 (задачи с ответами, сложность базовая) и главу теории №9 — у каждой
   написанной главы своя кнопка; в разделе вне выдачи (№7) кнопок нет;
   ученик их не видит. */
async function runDz2Etap4(mock, errors, snap) {
  const NORM = /^-?[0-9]+(\.[0-9]+)?$/;
  const { prep4Pool } = requireSrc('lib/veroyatnost/pool.ts');
  const blok4 = prep4Pool()[0];
  for (const width of [375, 1280]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) if (k.includes('dz2')) localStorage.removeItem(k);
    });

    await page.goto(`${SITE}/zadaniya/veroyatnost/opornye-zadachi/${blok4.id}/`, {
      waitUntil: 'networkidle',
    });
    await page.locator('.dz2-ryad .dz2-knopka__glavnaya').click();
    await page.waitForSelector('.dz2-ryad .dz2-knopka__glavnaya[aria-pressed="true"]');
    await snap(page, 'opornye4', width);

    await page.goto(`${SITE}/zadaniya/proizvodnaya/teoriya/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.vteor-razdel .dz2-knopka__glavnaya');
    const glavy = await page.locator('.vteor-razdel:not(.is-skoro)').count();
    const knopki = await page.locator('.vteor-razdel .dz2-knopka__glavnaya').count();
    check(
      knopki > 0 && knopki <= glavy,
      `ДЗ 4а ${width}: у глав теории №9 кнопки (${knopki} из ${glavy})`,
    );
    const pervaya = page
      .locator('.vteor-razdel')
      .filter({ has: page.locator('.dz2-knopka__glavnaya') })
      .first();
    const glavaId = (await pervaya.getAttribute('id')).replace(/^teoriya-/, '');
    await pervaya.locator('.dz2-knopka__glavnaya').click();
    await pervaya.locator('.dz2-knopka__glavnaya[aria-pressed="true"]').waitFor();
    check(await noHorizontalScroll(page), `ДЗ 4а ${width}: теория №9 без горизонтальной прокрутки`);
    if (SHOTS !== null) {
      /* Теория длинная: снимок — экран у первой главы с кнопкой, а не вся страница. */
      await pervaya
        .locator('.vteor-razdel__title')
        .evaluate((el) => el.scrollIntoView({ block: 'start' }));
      await page.evaluate(() => window.scrollBy(0, -90));
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(SHOTS, `dz2-teoriya9-${width}.png`),
        style: '.help-fab, .help-fab * { visibility: hidden !important; }',
      });
    }

    /* Раздел вне выдачи на этой сборке: первый из №10, №21, №7, которого нет в списке. */
    const vne = [
      [10, 'prikladnye-zadachi'],
      [21, 'naibolshee-naimenshee'],
      [7, 'uravneniya'],
    ].find(([n]) => !DZ2_RAZDELY.includes(n));
    if (vne !== undefined) {
      await page.goto(`${SITE}/zadaniya/${vne[1]}/teoriya/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('.vteor-razdel');
      check(
        (await page.locator('.dz2-knopka').count()) === 0,
        `ДЗ 4а ${width}: в теории №${vne[0]} (вне выдачи) кнопок нет`,
      );
    }

    const korz = await page.evaluate(() => {
      for (const k of Object.keys(localStorage))
        if (k.includes('dz2') && k.includes('korzin')) return localStorage.getItem(k);
      return null;
    });
    const el = JSON.parse(korz ?? '{}').elementy ?? [];
    const op4 = el.find((e) => e.key === `opornye:4:${blok4.id}`);
    const t9 = el.find((e) => e.key === `teoriya:9:${glavaId}`);
    check(
      op4 !== undefined &&
        op4.task_no === 4 &&
        op4.tasks.length > 0 &&
        op4.tasks.every((t) => NORM.test(t.answer) && t.level === 1),
      `ДЗ 4а ${width}: опорные №4 в корзине, ответы и базовая сложность (${op4?.tasks?.length})`,
    );
    check(
      t9 !== undefined && t9.vid === 'teoriya' && t9.task_no === 9 && t9.spec.glava === glavaId,
      `ДЗ 4а ${width}: глава теории №9 в корзине`,
    );
    await context.close();
  }

  const { context, page } = await newPage(mock, 375, errors);
  await welcomeSeen(context);
  await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
  await page.goto(`${SITE}/zadaniya/proizvodnaya/teoriya/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.vteor-razdel');
  check(
    (await page.locator('.dz2-knopka').count()) === 0,
    'ДЗ 4а: ученик не видит «В домашку» у теории',
  );
  await context.close();
}

/* ── Итоги ДЗ у учителя (PR 2г) ────────────────────────────────────
   После решения учениками: таблица «ученики × элементы», ответы ученика
   (неверный и верный, верный ответ, попытки, шаг подсказки),
   комментарий, «Вернуть на доработку» — ученик видит ДЗ на доработке с
   комментарием и снова решает. Права: чужой учитель итогов не видит,
   ученик тоже. 375 и 1280. */
async function runDz2Itogi(mock, errors, snap) {
  registerInMock(mock, 'zhurnal-uchitel2@yandex.ru', 'zhurnal-parol-2', 'Другой учитель', 'tutor');
  const anya = mock.users.get('zhurnal@yandex.ru');
  const dz375 = mock.dz2.find((d) => d.p.title === 'ДЗ на 375');
  const teoriya = mock.dz2.find((d) => d.id === 'dz2-teoriya-375');
  const z1 = dz375.p.items[0].tasks[0];

  /* 375: итоги из списка, ответы Ани, комментарий. */
  {
    const { context, page } = await newPage(mock, 375, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.goto(`${SITE}/kabinet/dz2/`, { waitUntil: 'networkidle' });
    await page
      .locator('.dz2-kartochka', { hasText: 'ДЗ на 375' })
      .locator('a:has-text("Итоги")')
      .click();
    await page.waitForSelector('[data-page="itogi-dz2"]');
    const rows = page.locator('.dz2-tablica tbody tr');
    check((await rows.count()) === 2, 'Итоги 375: два ученика');
    const anyaRow = page.locator(`.dz2-tablica tbody tr[data-uchenik="${anya.id}"]`);
    check(
      (await anyaRow.getAttribute('data-status')) === 'in_progress',
      'Итоги 375: Аня — в работе',
    );
    const yach = anyaRow.locator(`td[data-item="${dz375.p.items[0].id}"]`);
    check(
      (await yach.textContent()).includes('1/3') &&
        (await yach.getAttribute('class')).includes('nachato'),
      `Итоги 375: тренажёр «подряд» — 1/3, начато (${await yach.textContent()})`,
    );
    await anyaRow.locator('.dz2-tablica__imya').click();
    const panel = page.locator(`[data-otvety="${anya.id}"]`);
    await panel.locator('.dz2-otvety__zadacha').first().waitFor();
    const zad = panel.locator(`.dz2-otvety__zadacha[data-task="${z1.id}"]`);
    check(
      (await zad.locator('.dz2-u-otvety__otvet.is-net').count()) === 1 &&
        (await zad.locator('.dz2-u-otvety__otvet.is-da').count()) === 1,
      'Итоги 375: неверный и верный ответ',
    );
    const meta = await zad.locator('.dz2-otvety__meta').textContent();
    check(
      meta.includes('попыток: 2') && meta.includes('верный ответ'),
      `Итоги 375: попытки и верный ответ (${meta})`,
    );
    const t2 = dz375.p.items[1].tasks[0];
    check(
      (
        await panel
          .locator(`.dz2-otvety__zadacha[data-task="${t2.id}"] .dz2-otvety__meta`)
          .textContent()
      ).includes('шагов подсказки: 1'),
      'Итоги 375: шаг подсказки виден учителю',
    );
    await panel.locator('textarea').first().fill('Тренажёр — хорошо, дорешай опорные.');
    await panel.locator('button:has-text("Сохранить комментарий")').click();
    await panel.locator('.dz2-uspeh').waitFor();
    check(
      dz375.u.kommentarii.get(anya.id) === 'Тренажёр — хорошо, дорешай опорные.' &&
        dz375.u.events.some((e) => e.event === 'commented' && e.user_id === anya.id),
      'Итоги 375: комментарий и событие ученику',
    );
    check(
      (await panel.locator('button:has-text("Вернуть на доработку")').count()) === 0,
      'Итоги 375: несданное не возвращается',
    );
    await snap(page, 'itogi', 375);
    await context.close();
  }

  /* 1280: сданное ДЗ — «Вернуть на доработку». */
  {
    const { context, page } = await newPage(mock, 1280, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.goto(`${SITE}/kabinet/dz2/itogi/?id=${teoriya.id}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-page="itogi-dz2"]');
    check(await page.locator('.dz2-tablica thead').isVisible(), 'Итоги 1280: таблица с шапкой');
    const row = page.locator(`.dz2-tablica tbody tr[data-uchenik="${anya.id}"]`);
    check((await row.getAttribute('data-status')) === 'submitted', 'Итоги 1280: Аня сдала');
    check(
      (await row.locator('td.dz2-yach--gotovo').count()) === 2,
      'Итоги 1280: теория и карточки выполнены',
    );
    await row.locator('.dz2-tablica__imya').click();
    const panel = page.locator(`[data-otvety="${anya.id}"]`);
    await panel.locator('button:has-text("Вернуть на доработку")').waitFor();
    await panel.locator('textarea').nth(1).fill('Реши опорные задачи.');
    await panel.locator('button:has-text("Вернуть на доработку")').click();
    await page.locator('.modal button:has-text("Вернуть на доработку")').click();
    await panel.locator('.dz2-uspeh').waitFor();
    await page.waitForSelector(
      `.dz2-tablica tbody tr[data-uchenik="${anya.id}"][data-status="returned"]`,
    );
    check(
      !teoriya.u.sdano.has(anya.id) &&
        teoriya.u.vozvrat.get(anya.id)?.comment === 'Реши опорные задачи.' &&
        teoriya.u.events.some((e) => e.event === 'returned' && e.user_id === anya.id),
      'Итоги 1280: возвращено, событие ученику',
    );
    await snap(page, 'itogi', 1280);
    await context.close();
  }

  /* Ученик видит доработку и комментарий, снова решает. */
  {
    const { context, page } = await newPage(mock, 375, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/domashki/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dz2-u-kartochka');
    check(
      (await page.locator('.dz2-u-kartochka').first().getAttribute('data-dz2')) === teoriya.id,
      'Доработка: ДЗ на доработке — первым в «Моих домашках»',
    );
    await page.goto(`${SITE}/kabinet/domashki/reshat/?id=${teoriya.id}`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('[data-note="return"]');
    check(
      (await page.locator('[data-note="return"]').textContent()).includes('Реши опорные задачи.'),
      'Доработка: комментарий учителя вверху ДЗ',
    );
    check((await page.locator('.dz2-u-sdat button').count()) === 1, 'Доработка: можно снова сдать');
    await snap(page, 'vozvrat', 375);
    await page.goto(`${SITE}/kabinet/domashki/reshat/?id=${dz375.id}`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('[data-note="comment"]');
    check(
      (await page.locator('[data-note="comment"]').textContent()).includes('дорешай опорные'),
      'Комментарий учителя виден ученику',
    );
    await snap(page, 'dorabotka', 375);

    /* Ученик итогов не видит. */
    await page.goto(`${SITE}/kabinet/dz2/itogi/?id=${dz375.id}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.state');
    check((await page.locator('.dz2-tablica').count()) === 0, 'Итоги: ученику не показываются');
    await context.close();
  }

  /* Чужой учитель итогов не видит. */
  {
    const { context, page } = await newPage(mock, 1280, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel2@yandex.ru', 'zhurnal-parol-2');
    await page.goto(`${SITE}/kabinet/dz2/itogi/?id=${dz375.id}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.state');
    check(
      (await page.locator('.dz2-tablica').count()) === 0 &&
        (await page.locator('.state').textContent()).includes('другим учителем'),
      'Итоги: чужой учитель не видит учеников',
    );
    await context.close();
  }
}

/* ── Ученик решает ДЗ (PR 2в) ──────────────────────────────────────
   После выдачи учителем: кабинет и «Мои домашки», неверный и верный
   ответ (попытка, вердикт, решение «сразу»), подсказка опорных, глава
   теории «Прочитано», карточки раздела засчитываются в ДЗ, «Сдать».
   Права: чужое ДЗ не открывается, учитель «Мои домашки» не видит
   (ключи и чужие задачи — в SQL-тесте supabase/tests/dz2.test.sql).
   375 и 1280. */
/* Устный счёт в ДЗ: ученик решает подход прямо на экране ДЗ, база
   получает верные примеры, цель засчитывается; на 375 и 1280. */
async function runDz2Ustnyy(mock, errors, snap) {
  const { vychislit, str } = requireSrc('lib/ustnyySchet/chislo.ts');
  const tutor = mock.users.get('zhurnal-uchitel@yandex.ru');
  const dz = (id, uid) => ({
    id,
    tutor_id: tutor.id,
    status: 'published',
    recipients: [uid],
    created_at: new Date().toISOString(),
    p: {
      title: `Устный счёт ${id}`,
      after_due: 'late_ok',
      hints_allowed: true,
      solutions_when: 'instant',
      individual: false,
      kontrol: false,
      items: [
        {
          position: 1,
          kind: 'ustnyy',
          task_no: null,
          title: 'Устный счёт',
          spec: { priyomy: ['na-11'], uroven: 1, cel: 'verno', n: 5 },
          goal_kind: 'all',
          tasks: [],
        },
      ],
    },
  });
  /* Учитель: «+ Устный счёт» в мастере — приёмы, цель «минуты». */
  for (const width of [375, 1280]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.goto(`${SITE}/kabinet/dz2/vydat/`, { waitUntil: 'networkidle' });
    await page.locator('.dz2-vybor__plashka--ustnyy').click();
    const el = page.locator('.dz2-element:has(.dz2-ustnyy)');
    await el.waitFor();
    await page.locator('.dz2-deystviya button:has-text("Выдать")').click();
    check(
      (await page.locator('body').textContent()).includes('не отмечено ни одного приёма'),
      `ДЗ устный ${width}: без приёмов выдать нельзя`,
    );
    const galki = el.locator('.dz2-ustnyy input[type="checkbox"]');
    await galki.nth(0).check();
    await galki.nth(1).check();
    await el.locator('select').nth(1).selectOption('vremya');
    await el.locator('input[type="number"]').fill('15');
    await el.locator('input[type="number"]').blur();
    check(
      (await el.locator('.dz2-element__verh').textContent()).includes('2 приёма · 15 мин'),
      `ДЗ устный ${width}: подпись элемента — приёмы и минуты`,
    );
    await page.locator('input[placeholder="ДЗ к пятнице"]').fill(`Устный на ${width}`);
    await page.locator('label:has-text("11 «А» (2)")').click();
    await snap(page, 'ustnyy-master', width);
    await page.locator('.dz2-deystviya button:has-text("Выдать")').click();
    await page.waitForSelector('.dz2-uspeh');
    const d = mock.dz2.find((x) => x.p.title === `Устный на ${width}`);
    const it = d?.p.items?.[0];
    check(
      it?.kind === 'ustnyy' &&
        it.task_no === null &&
        it.spec.cel === 'vremya' &&
        it.spec.minut === 15 &&
        it.spec.priyomy.length === 2 &&
        it.spec.n === undefined,
      `ДЗ устный ${width}: в базу — вид, без раздела, приёмы и минуты (${JSON.stringify(it)})`,
    );
    await context.close();
  }

  for (const [width, email] of [
    [375, 'zhurnal@yandex.ru'],
    [1280, 'zhurnal2@yandex.ru'],
  ]) {
    const uid = mock.users.get(email).id;
    const id = `dz2-ustnyy-${width}`;
    mock.dz2.push(dz(id, uid));
    const d = mock.dz2.find((x) => x.id === id);
    /* На 1280 — сервер без миграции подходов: прогресс уходит прежним способом. */
    if (width === 1280) d.netPodhoda = true;
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, email, 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/domashki/reshat/?id=${id}`, { waitUntil: 'networkidle' });
    const el = page.locator('.dz2-u-element[data-kind="ustnyy"]');
    await el.waitFor();
    check(
      (await el.locator('.dz2-element__vid').textContent()).trim() === 'Устный счёт',
      `ДЗ устный ${width}: подпись вида без номера раздела`,
    );
    if (!(await el.locator('button:has-text("Начать подход")').isVisible())) {
      await el.locator('.dz2-u-element__verh').click();
    }
    await el.locator('button:has-text("Начать подход")').click();
    for (let i = 0; i < 5; i += 1) {
      const vopros = el.locator('.us-igra__vopros');
      await vopros.waitFor();
      const expr = await vopros.getAttribute('data-expr');
      await el.locator('#us-otvet').fill(str(vychislit(expr)).replace('.', ','));
      await page.keyboard.press('Enter');
      await page.waitForFunction(
        ([e]) =>
          document.querySelector('.us-igra__vopros')?.getAttribute('data-expr') !== e ||
          document.querySelector('.dz2-ustnyy__zapis') !== null,
        [expr],
      );
    }
    await el.locator('.dz2-ustnyy__zapis:has-text("засчитан")').waitFor({ timeout: 20000 });
    check(
      d.u.marks.get(`${uid}|${d.p.items[0].id}`) === 5,
      `ДЗ устный ${width}: база получила 5 верных`,
    );
    if (width === 1280) {
      check(
        (d.u.podhody ?? []).length === 0,
        'ДЗ устный: без функции подходов на сервере — откат на dz2_ustnyy',
      );
    } else {
      const ph = d.u.podhody ?? [];
      check(
        ph.length === 1 &&
          ph[0].primery.length === 5 &&
          ph[0].verno === 5 &&
          ph[0].primery.every((x) => typeof x.expr === 'string' && x.ms >= 0),
        'ДЗ устный: подход ушёл целиком — 5 примеров, верные посчитала база',
      );
    }
    await el
      .locator('.dz2-u-element.is-gotovo, .dz2-u-element__gotovo')
      .first()
      .waitFor()
      .catch(() => undefined);
    check(
      (await page.locator('.dz2-u-element[data-kind="ustnyy"].is-gotovo').count()) === 1,
      `ДЗ устный ${width}: цель выполнена`,
    );
    await snap(page, 'ustnyy', width);
    await context.close();
  }
}

/* Отчёт «Посмотреть подробнее» (components/dz2/Otchet.tsx) после
   runDz2Ustnyy: учитель — карточка ученика → «ДЗ» → «Посмотреть
   подробнее»; сводка, подход раскрывается и грузит примеры, «Только
   ошибки». На 1280 сервер был без подходов — честное «подробности
   сохраняются с …», без пустых таблиц. Чужой ученик отчёт не открывает.
   Права всерьёз — supabase/tests/dz2-otchet.test.sql. */
async function runDz2Otchet(mock, errors, snap) {
  for (const [width, email, chuzhoy] of [
    [375, 'zhurnal@yandex.ru', 'zhurnal2@yandex.ru'],
    [1280, 'zhurnal2@yandex.ru', 'zhurnal@yandex.ru'],
  ]) {
    const uid = mock.users.get(email).id;
    const id = `dz2-ustnyy-${width}`;
    {
      const { context, page } = await newPage(mock, width, errors);
      await welcomeSeen(context);
      await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
      await page.goto(`${SITE}/kabinet/progress/uchenik/?id=${uid}#dz`, { waitUntil: 'networkidle' });
      const ryad = page.locator('.pu-dz__ryad', { hasText: `Устный счёт ${id}` });
      await ryad.waitFor();
      await ryad.locator('a:has-text("Посмотреть подробнее")').click();
      await page.waitForSelector('[data-page="otchet-dz2"][data-dz2]');
      check(
        page.url().includes(`/kabinet/dz2/otchet/?id=${id}&u=${uid}`),
        `ДЗ отчёт ${width}: «Посмотреть подробнее» ведёт в отчёт по ученику`,
      );
      const svod = (await page.locator('[data-svodka]').textContent()) ?? '';
      const el = page.locator('.dz2-otchet__element[data-kind="ustnyy"]');
      if (width === 375) {
        check(
          svod.includes('устный счёт: 5 из 5 примеров верно'),
          `ДЗ отчёт 375: сводка по устному счёту (${svod})`,
        );
        const ph = el.locator('[data-podhod]');
        check((await ph.count()) === 1, 'ДЗ отчёт 375: один подход');
        check(
          (await ph.locator('[data-primer]').count()) === 0,
          'ДЗ отчёт 375: примеры не грузятся, пока подход свёрнут',
        );
        await ph.locator('summary').click();
        await ph.locator('[data-primer]').nth(4).waitFor();
        check(
          (await ph.locator('[data-primer]').count()) === 5 &&
            (await ph.locator('.dz2-otchet__primer.is-neverno').count()) === 0,
          'ДЗ отчёт 375: при раскрытии — 5 примеров, все верные',
        );
        await snap(page, 'otchet-uchitel', width);
        await page.locator('label:has-text("Только ошибки")').click();
        await el.locator('text=Ошибок здесь нет.').waitFor();
        check((await el.locator('[data-podhod]').count()) === 0, 'ДЗ отчёт 375: «Только ошибки» скрыл верный подход');
      } else {
        check(
          ((await el.locator('[data-bez-podrobnostey]').textContent()) ?? '').includes(
            'раньше записан только итог: +5 верных',
          ) && (await el.locator('[data-podhod], .dz2-otchet__priyomy').count()) === 0,
          'ДЗ отчёт 1280: подходы без подробностей — одной строкой, без пустых таблиц',
        );
        await snap(page, 'otchet-uchitel', width);
      }
      await context.close();
    }
    /* Чужой ученик (не получатель) свой отчёт по этой ДЗ не открывает. */
    {
      const { context, page } = await newPage(mock, width, errors);
      await welcomeSeen(context);
      await login(page, chuzhoy, 'zhurnal-parol-1');
      await page.goto(`${SITE}/kabinet/domashki/otchet/?id=${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-page="otchet-dz2"]');
      check(
        (await page.locator('[data-page="otchet-dz2"]').getAttribute('data-oshibka')) === 'forbidden' &&
          (await page.locator('[data-primer], [data-podhod]').count()) === 0,
        `ДЗ отчёт ${width}: чужой ученик ответов не видит`,
      );
      await context.close();
    }
  }
}

async function runDz2Uchenik(mock, errors, snap) {
  const { prep5Pool } = requireSrc('lib/veroyatnost/pool.ts');
  const { otkrytRazbor } = requireSrc('lib/veroyatnost/razbor.ts');
  const { typeset, typesetText } = requireSrc('lib/tex.ts');
  const Z = requireSrc('lib/dz2/zadachi.ts');
  const nabor = { tekst: typesetText, formula: (tex) => typeset(`$${tex}$`) };
  const bank5 = prep5Pool()[0];
  const tasks5 = bank5.zadachi.slice(0, 3).map((z, j) => ({
    ...Z.zadachaOpornaya5(z, otkrytRazbor(z.steps, z.seal), nabor),
    position: j + 1,
  }));
  const tutor = mock.users.get('zhurnal-uchitel@yandex.ru');
  const anya = mock.users.get('zhurnal@yandex.ru');
  const boris = mock.users.get('zhurnal2@yandex.ru');
  /* ДЗ с теорией, карточками и опорными №5 (с картинкой) — каждому
     ученику своё, чтобы прогон на 375 и 1280 начинался с нуля. */
  const sTeoriey = (id, uid) => ({
    id,
    tutor_id: tutor.id,
    status: 'published',
    recipients: [uid],
    created_at: new Date().toISOString(),
    p: {
      title: `Вероятность ${id}`,
      note: 'Сначала теория, потом задачи.',
      due_at: '2027-05-20T15:00:00.000Z',
      after_due: 'late_ok',
      hints_allowed: true,
      attempts_limit: 2,
      solutions_when: 'instant',
      individual: false,
      kontrol: false,
      items: [
        {
          position: 1,
          kind: 'teoriya',
          task_no: 5,
          title: 'Теория №5: «Координатная прямая»',
          spec: { glava: 'koordinatnaya-pryamaya' },
          goal_kind: 'all',
          tasks: [],
        },
        {
          position: 2,
          kind: 'kartochki',
          task_no: 5,
          title: 'Карточки №5',
          spec: { kartochek: 2 },
          goal_kind: 'all',
          tasks: [],
        },
        {
          position: 3,
          kind: 'opornye',
          task_no: 5,
          title: `Опорные задачи №5: ${bank5.nazvanie ?? bank5.id}`,
          spec: { blok: bank5.id },
          goal_kind: 'all',
          tasks: tasks5.map((t) => ({ ...t })),
        },
      ],
    },
  });
  mock.dz2.push(sTeoriey('dz2-teoriya-375', anya.id), sTeoriey('dz2-teoriya-1280', boris.id));
  /* Чужое: выдано только Борису — Аня его не открывает. */
  const chuzhoe = mock.dz2.find((d) => d.id === 'dz2-teoriya-1280');

  for (const [width, email, svoe] of [
    [375, 'zhurnal@yandex.ru', 'dz2-teoriya-375'],
    [1280, 'zhurnal2@yandex.ru', 'dz2-teoriya-1280'],
  ]) {
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, email, 'zhurnal-parol-1');
    const uid = mock.users.get(email).id;

    /* Кабинет: карточка «Мои домашки» с активными ДЗ. */
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    const kart = page.locator('[data-section="dz2-uchenik"]');
    await kart.waitFor();
    await kart.locator('.dz2-u-mini__stroka').first().waitFor();
    check(
      (await kart.locator('.dz2-u-mini__stroka').count()) === 3,
      `ДЗ ученик ${width}: в кабинете три активных ДЗ`,
    );

    /* «Мои домашки». */
    await page.goto(`${SITE}/kabinet/domashki/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dz2-u-kartochka');
    check(
      (await page.locator('.dz2-u-kartochka').count()) === 3,
      `ДЗ ученик ${width}: в списке три ДЗ`,
    );
    check(
      (await page.locator('.dz2-u-kartochka').first().textContent()).includes('20 мая'),
      `ДЗ ученик ${width}: дедлайн по Москве`,
    );
    await snap(page, 'moi', width);

    /* ДЗ, выданное учителем в прогоне выше: тренажёр (3 подряд) и опорные №8. */
    const vydannoe = mock.dz2.find((d) => d.p.title === `ДЗ на ${width}`);
    await page.locator(`.dz2-u-kartochka[data-dz2="${vydannoe.id}"] a`).click();
    await page.waitForSelector('[data-page="reshat-dz2"]');
    const el1 = page.locator('.dz2-u-element').first();
    await el1.locator('.dz2-u-zadacha').waitFor();
    const z1 = vydannoe.p.items[0].tasks[0];
    const wrong = String(Number(z1.answer) + 1).replace('.', ',');
    await el1.locator('.dz2-u-otvet input').fill(wrong);
    await el1.locator('.dz2-u-otvet button[type="submit"]').click();
    await el1.locator('.dz2-u-verdikt--net').waitFor();
    check(
      (await el1.locator('.dz2-u-lenta__nomer').first().getAttribute('class')).includes(
        'is-probuet',
      ),
      `ДЗ ученик ${width}: после неверного ответа задача «пробует»`,
    );
    check(
      !(await el1.locator('[data-block="reshenie"]').isVisible()),
      `ДЗ ученик ${width}: до верного ответа решения нет`,
    );
    await el1.locator('.dz2-u-otvet input').fill(z1.answer.replace('.', ','));
    await el1.locator('.dz2-u-otvet button[type="submit"]').click();
    await el1.locator('.dz2-u-verdikt--da').waitFor();
    await el1.locator('[data-block="reshenie"]').waitFor();
    check(
      (await el1.locator('.dz2-u-lenta__nomer').first().getAttribute('class')).includes('is-right'),
      `ДЗ ученик ${width}: верный ответ — задача закрыта`,
    );
    const a1 = vydannoe.u.otvety.get(`${uid}|${z1.id}`);
    check(
      a1?.attempts === 2 && a1?.state === 'right',
      `ДЗ ученик ${width}: в «базе» две попытки и «верно»`,
    );
    await snap(page, 'reshat', width);

    /* Опорные №8: подсказка — первый шаг разбора. */
    const el2 = page.locator('.dz2-u-element').nth(1);
    await el2.locator('.dz2-u-element__verh').click();
    await el2.locator('.dz2-u-zadacha').waitFor();
    await el2.locator('button:has-text("Подсказка")').click();
    await el2.locator('[data-block="podskazka"] .dz2-u-razbor__shag').first().waitFor();
    check(
      (await el2.locator('[data-block="podskazka"] .katex').count()) > 0,
      `ДЗ ученик ${width}: подсказка с формулой KaTeX`,
    );
    const t2 = vydannoe.p.items[1].tasks[0];
    check(
      vydannoe.u.otvety.get(`${uid}|${t2.id}`)?.hint_steps === 1,
      `ДЗ ученик ${width}: шаг подсказки записан`,
    );

    /* Права: чужое ДЗ не открывается. */
    if (width === 375) {
      await page.goto(`${SITE}/kabinet/domashki/reshat/?id=${chuzhoe.id}`, {
        waitUntil: 'networkidle',
      });
      await page.waitForSelector('.state, [data-page="reshat-dz2"]');
      check(
        (await page.locator('[data-page="reshat-dz2"]').count()) === 0 &&
          (await page.locator('body').textContent()).includes('ДЗ не найдено'),
        'ДЗ ученик: чужое ДЗ не открывается',
      );
    }

    /* ДЗ с теорией и карточками. */
    await page.goto(`${SITE}/kabinet/domashki/reshat/?id=${svoe}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-page="reshat-dz2"]');
    const dSvoe = mock.dz2.find((d) => d.id === svoe);
    const teor = page.locator('.dz2-u-element[data-kind="teoriya"]');
    check(
      (await teor.locator('a:has-text("Открыть главу")').getAttribute('href')) ===
        '/zadaniya/slozhnaya-veroyatnost/teoriya/#teoriya-koordinatnaya-pryamaya',
      `ДЗ ученик ${width}: ссылка на главу теории`,
    );
    await teor.locator('.dz2-u-element__telo button:has-text("Прочитано")').click();
    await teor.locator('.dz2-u-verdikt--da').waitFor();
    check(
      (await teor.locator('.dz2-u-element__gotovo').count()) === 1,
      `ДЗ ученик ${width}: теория — «Выполнено»`,
    );

    /* Опорные №5: картинка условия своя. */
    const op5 = page.locator('.dz2-u-element[data-kind="opornye"]');
    await op5.locator('.dz2-u-element__verh').click();
    await op5.locator('.dz2-u-zadacha').waitFor();
    const img = op5.locator('.dz2-u-zadacha__risunok');
    if (tasks5[0].risunok) {
      check(
        (await img.getAttribute('src')) === tasks5[0].risunok,
        `ДЗ ученик ${width}: картинка условия №5`,
      );
    }
    await snap(page, 'teoriya', width);

    /* Карточки: из ДЗ — на вкладку раздела, пройденные засчитываются. */
    await page.locator('.dz2-u-element[data-kind="kartochki"] .dz2-u-element__verh').click();
    await page
      .locator('.dz2-u-element[data-kind="kartochki"] a:has-text("Открыть карточки")')
      .click();
    await page.waitForURL(/\/zadaniya\/slozhnaya-veroyatnost\/kartochki\//);
    await page.locator('.dz2-plashka').waitFor();
    check(
      (await page.locator('.dz2-plashka').textContent()).includes(dSvoe.p.title),
      `ДЗ ученик ${width}: плашка «засчитывается в ДЗ»`,
    );
    await page.locator('.kart-start__main button:has-text("Начать")').click();
    /* Карточки трёх видов: «сама» (перевернуть → «Знаю»), с числом
       (ответ → «Дальше»), «верно/неверно» (выбор → «Дальше»). */
    for (let i = 0; i < 2; i += 1) {
      const front = page.locator('.kart-card--front');
      await front.waitFor();
      const pole = front.locator('.kart-card__forma input');
      if (await front.locator('.kart-card__tap').isVisible()) {
        await front.locator('.kart-card__tap').click();
        await page.locator('.kart-actions__da').click();
      } else {
        if (await pole.isVisible()) {
          await pole.fill('0');
          await front.locator('.kart-card__forma button[type="submit"]').click();
        } else {
          await front.locator('.kart-card__vybor button').first().click();
        }
        await page.locator('.kart-actions button').last().click();
      }
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(500);
    const kartEl = dSvoe.p.items[1];
    check(
      (dSvoe.u.marks.get(`${uid}|${kartEl.id}`) ?? 0) >= 2,
      `ДЗ ученик ${width}: две карточки засчитаны в ДЗ (${dSvoe.u.marks.get(`${uid}|${kartEl.id}`) ?? 0})`,
    );
    const otvetyKart = [...(dSvoe.u.kartochki.get(`${uid}|${kartEl.id}`)?.values() ?? [])];
    check(
      otvetyKart.length >= 2 &&
        otvetyKart.every((k) => k.znayu + k.ne_znayu >= 1 && k.tekst.trim() !== ''),
      `ДЗ ученик ${width}: ответы по карточкам записаны с текстом (${otvetyKart.length})`,
    );

    /* «Сдать». */
    await page.goto(`${SITE}/kabinet/domashki/reshat/?id=${svoe}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.dz2-u-sdat button');
    await page.locator('.dz2-u-sdat button').click();
    await page.locator('.modal button:has-text("Сдать ДЗ")').click();
    await page.waitForSelector('[data-banner="already_submitted"]');
    check(
      dSvoe.u.sdano.has(uid) &&
        dSvoe.u.events.some((e) => e.event === 'submitted' && e.from === uid),
      `ДЗ ученик ${width}: сдано, учителю событие «сдано»`,
    );
    check(
      (await page.locator('.dz2-u-otvet input:not([readonly])').count()) === 0,
      `ДЗ ученик ${width}: после сдачи ответы не меняются`,
    );
    await snap(page, 'sdano', width);

    /* После сдачи — свои ответы подробно: карточки с ответами. */
    await page.locator('[data-moi-otvety]').click();
    await page.waitForSelector('[data-page="otchet-dz2"][data-dz2]');
    const kartyOtcheta = page.locator('.dz2-otchet__element[data-kind="kartochki"] [data-karta]');
    check(
      (await kartyOtcheta.count()) >= 2,
      `ДЗ ученик ${width}: в своих ответах — карточки (${await kartyOtcheta.count()})`,
    );
    check(
      (await page.locator('.dz2-otchet__element[data-kind="teoriya"] [data-teoriya]').textContent()).includes(
        'прочитано',
      ),
      `ДЗ ученик ${width}: в своих ответах — отметка теории`,
    );
    await snap(page, 'otchet-uchenik', width);
    await context.close();
  }

  /* Учитель «Мои домашки» не видит. */
  {
    const { context, page } = await newPage(mock, 1280, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await page.goto(`${SITE}/kabinet/domashki/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.state');
    check(
      (await page.locator('.dz2-u-kartochka').count()) === 0 &&
        (await page.locator('.state').textContent()).includes('для ученика'),
      'ДЗ: учителю «Мои домашки» не показываются',
    );
    await context.close();
  }
}

/* ── Уведомления: колокольчик и настройки (PR 3б) ─────────────────
   Колокольчик в шапке со счётчиком своих непрочитанных; страница: свои
   уведомления (чужие не видны), тексты ученику и учителю, открытие
   отмечает прочитанными и обнуляет счётчик, переход в ДЗ и в итоги;
   настройки: без каналов — пояснение, с почтой — таблица событий,
   тихие часы, пояс, сводка учителю; сохранение. Без входа — «Войдите».
   375 и 1280. */
/* ── Тарифы и оплата (docs/tarify-oplata.md) ──
   Ученик: в кабинете «Мой тариф» — бесплатный доступ и пробная неделя;
   пробная включается, второй раз кнопки нет. Страница оплаты: тариф по
   роли, цена из конфига, «Перейти к оплате» — счёт токеном вошедшего и
   переход в Robokassa. Возврат на «Оплата прошла»: ждём уведомления,
   после него — срок доступа. Без входа страница оплаты зовёт войти, после
   входа возвращает на оплату. «Оплата не прошла» — ссылка на тарифы. */
/* Промокод на странице оплаты, телефоны 360–430 (docs/tarify-oplata.md). */
async function runPromokod() {
  const mock = makeMock();
  for (const width of [360, 390, 430]) {
    const email = `promo${width}@yandex.ru`;
    registerInMock(mock, email, 'promo-parol-1', 'Пётр Скидкин', 'student', { birth_year: 2000 });
    const errors = [];
    const { context, page } = await newPage(mock, width, errors);
    await context.route('https://auth.robokassa.ru/**', (r) =>
      r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Robokassa</h1>' }),
    );
    const snap = async (name) => {
      check(
        await noHorizontalScroll(page),
        `промокод ${width} ${name}: без горизонтальной прокрутки`,
      );
      if (SHOTS === null) return;
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(SHOTS, `promokod-${name}-${width}.png`),
        style: '.help-fab, .help-fab * { visibility: hidden !important; }',
      });
    };
    const stroka = async () => (await page.textContent('[data-testid="oplata-stroka"]')) ?? '';
    await login(page, email, 'promo-parol-1');
    await page.goto(`${SITE}/oplata/?srok=d30`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="oplata-promo-otkryt"]');
    check(
      (await page.locator('[data-testid="oplata-promo-pole"]').count()) === 0,
      `промокод ${width}: поле свёрнуто под «Есть промокод?»`,
    );
    const ssylka = await page.locator('[data-testid="oplata-promo-otkryt"]').boundingBox();
    check((ssylka?.height ?? 0) >= 44, `промокод ${width}: «Есть промокод?» не ниже 44 px`);
    await page.click('[data-testid="oplata-promo-otkryt"]');

    /* Неверный код: причина под полем, цена прежняя. */
    await page.fill('[data-testid="oplata-promo-pole"]', 'opechatka');
    await page.click('[data-testid="oplata-promo-primenit"]');
    await page.waitForSelector('[data-testid="oplata-promo-oshibka"]');
    check(
      ((await page.textContent('[data-testid="oplata-promo-oshibka"]')) ?? '').includes(
        'Такого промокода нет',
      ),
      `промокод ${width}: неверный код — понятная причина`,
    );
    check(/— 890/.test(await stroka()), `промокод ${width}: с неверным кодом цена прежняя`);
    await page.fill('[data-testid="oplata-promo-pole"]', 'staryy');
    await page.click('[data-testid="oplata-promo-primenit"]');
    await page.waitForSelector('text=Срок этого промокода закончился');
    check(true, '');

    /* Верный код: цена со скидкой, старая зачёркнута, срок акции. */
    await page.fill('[data-testid="oplata-promo-pole"]', ' zima20 ');
    await page.click('[data-testid="oplata-promo-primenit"]');
    await page.waitForSelector('[data-testid="oplata-promo-ok"]');
    const ok = (await page.textContent('[data-testid="oplata-promo-ok"]')) ?? '';
    check(
      /— 712/.test(await stroka()),
      `промокод ${width}: цена со скидкой 20% (${await stroka()})`,
    );
    check(
      /890/.test((await page.textContent('[data-testid="oplata-bez-skidki"]')) ?? ''),
      `промокод ${width}: старая цена зачёркнута`,
    );
    check(
      ok.includes('ZIMA20') && /до 31 декабря 2099, 23:59 \(МСК\)/.test(ok),
      `промокод ${width}: код и срок акции по Москве (${ok})`,
    );
    const ryad = await page.$$eval('.oplata-promo__ryad > *', (els) =>
      els.map((e) => Math.round(e.getBoundingClientRect().top)),
    );
    check(new Set(ryad).size === 1, `промокод ${width}: поле и «Применить» в одну строку`);
    await page.locator('input[name="accept-oferta"]').check();
    await snap('primenen');
    await Promise.all([
      page.waitForURL(/auth\.robokassa\.ru/),
      page.click('[data-testid="oplata-knopka"]'),
    ]);
    const schet = mock.tarif.platezhi.get(mock.tarif.inv);
    check(
      schet?.summa === 712 && schet?.promokod === 'ZIMA20',
      `промокод ${width}: счёт по цене со скидкой (${schet?.summa}, ${schet?.promokod})`,
    );

    /* Код из ссылки: подставлен и проверен сам; для 30 дней LETO не подходит. */
    await page.goto(`${SITE}/oplata/?srok=d30&promokod=LETO`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="oplata-promo-oshibka"]');
    check(
      ((await page.textContent('[data-testid="oplata-promo-oshibka"]')) ?? '').includes(
        'для другого срока',
      ),
      `промокод ${width}: код из ссылки не для этого срока — причина`,
    );
    await page.goto(`${SITE}/oplata/?srok=ege&promokod=leto`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="oplata-promo-ok"]');
    check(
      /— 3\s190/.test(await stroka()),
      `промокод ${width}: код из ссылки применён (${await stroka()})`,
    );
    check(
      (await page.inputValue('[data-testid="oplata-promo-pole"]')) === 'LETO',
      `промокод ${width}: поле заполнено кодом из ссылки`,
    );

    /* Акция кончилась между «Применить» и оплатой: счёта нет, причина видна. */
    const leto = mock.tarif.promokody.get('LETO');
    const bylo = leto.do;
    leto.do = '2020-01-01T00:00:00Z';
    const inv = mock.tarif.inv;
    await page.locator('input[name="accept-oferta"]').check();
    await page.click('[data-testid="oplata-knopka"]');
    await page.waitForSelector('text=Срок этого промокода закончился');
    check(mock.tarif.inv === inv, `промокод ${width}: просроченный код — счёта нет`);
    check(
      (await page.locator('[data-testid="oplata-bez-skidki"]').count()) === 0,
      `промокод ${width}: после отказа — цена без скидки`,
    );
    leto.do = bylo;
    check(errors.length === 0, `промокод ${width}: ошибок в консоли нет (${errors.join('; ')})`);
    await context.close();
  }
}

/* ── Школы (docs/shkoly.md) ────────────────────────────────────── */

async function runShkoly() {
  const mock = makeMock();
  registerInMock(mock, SHKOLY_VLADELEC, 'vladelec-parol-1', 'Наталия Багаева', 'tutor');
  const SKRYT = '.help-fab, .help-fab *, .bnav, .bnav * { visibility: hidden !important; }';
  const POCHTA_PISMA = (to) =>
    [...mock.mailbox].reverse().find((m) => m.to === to && m.type === 'shkola');
  for (const width of [360, 390, 430]) {
    const errors = [];
    const zavuch = `zavuch${width}@yandex.ru`;
    const uchitel = `uchitel${width}@yandex.ru`;
    registerInMock(mock, zavuch, 'zavuch-parol-1', 'Анна Сергеевна', 'tutor');
    registerInMock(mock, uchitel, 'uchitel-parol-1', 'Ольга Николаевна', 'tutor');
    const novaya = async () => newPage(mock, width, errors);
    const snimok = async (page, name, el = null) => {
      check(await noHorizontalScroll(page), `школы ${width} ${name}: без горизонтальной прокрутки`);
      if (SHOTS === null) return;
      await page.evaluate(() => document.fonts.ready);
      const file = path.join(SHOTS, `shkoly-${name}-${width}.png`);
      if (el === null) await page.screenshot({ path: file, style: SKRYT });
      else
        await page.locator(el).screenshot({
          path: file,
          style: `${SKRYT} .site-head { visibility: hidden !important; }`,
        });
    };
    const voytiS = async (page, email, parol) => {
      await page.fill('input[name="email"]', email);
      await page.fill('input[name="password"]', parol);
      await page.click('button[type="submit"]');
    };

    /* 1. Гость: страница, пример кабинета, форма с галочкой. */
    let { context, page } = await novaya();
    await page.goto(`${SITE}/dlya-shkol/`, { waitUntil: 'networkidle' });
    check(
      (await page.locator('h1').innerText()).includes('кафедра'),
      `школы ${width}: страница «Для школ» открылась`,
    );
    await snimok(page, 'pervyy-ekran');
    const primer = page.locator('.shk-kab--demo');
    check((await primer.count()) === 1, `школы ${width}: пример кабинета завуча на странице`);
    await primer.scrollIntoViewIfNeeded();
    await snimok(page, 'primer-uchitelya', '.shk-primer');
    await primer.locator('[role="tab"]:has-text("Классы")').click();
    check(
      (await primer.locator('[data-testid="shk-klassy"] li').count()) === 3,
      `школы ${width}: в примере — классы с результатами`,
    );
    await snimok(page, 'primer-klassy', '.shk-primer');
    await primer.locator('[role="tab"]:has-text("Работы")').click();
    await snimok(page, 'primer-raboty', '.shk-primer');

    const forma = page.locator('[data-testid="shk-forma"]');
    await forma.scrollIntoViewIfNeeded();
    const politika = forma.locator('a[href="/politika/"]');
    check((await politika.count()) === 1, `школы ${width}: у галочки — ссылка на политику`);
    await forma.locator('input[name="shkola"]').fill('Лицей № 2');
    await forma.locator('input[name="dolzhnost"]').fill('Завуч');
    await forma.locator('input[name="imya"]').fill('Анна Сергеевна');
    await forma.locator('input[name="email"]').fill(zavuch);
    await forma.locator('input[name="telefon"]').fill('+7 900 123-45-67');
    await forma.locator('textarea[name="kommentariy"]').fill('Две параллели 11-х, 4 учителя');
    await page.click('[data-testid="shk-forma-knopka"]');
    await page.waitForSelector('text=Без согласия заявку не отправить');
    check(
      mock.shkoly.zayavki.filter((z) => z.email === zavuch).length === 0,
      `школы ${width}: без галочки заявка не уходит`,
    );
    const knopka = await page.locator('[data-testid="shk-forma-knopka"]').boundingBox();
    check((knopka?.height ?? 0) >= 44, `школы ${width}: кнопка формы не ниже 44 px`);
    await forma.locator('input[name="shk-soglasie"]').check();
    await snimok(page, 'forma', '[data-testid="shk-forma"]');
    await page.click('[data-testid="shk-forma-knopka"]');
    await page.waitForSelector('[data-testid="shk-forma-gotovo"]');
    const z = mock.shkoly.zayavki.find((x) => x.email === zavuch);
    check(
      z?.shkola === 'Лицей № 2' && z?.telefon === '+7 900 123-45-67' && z?.versiya !== undefined,
      `школы ${width}: заявка записана с телефоном и редакцией согласия`,
    );
    await snimok(page, 'forma-gotovo', '[data-testid="shk-forma"]');
    await context.close();

    /* 2. Владелец сайта: заявки и «Открыть пилот». */
    ({ context, page } = await novaya());
    await login(page, SHKOLY_VLADELEC, 'vladelec-parol-1');
    await page.goto(`${SITE}/admin/shkoly/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="shk-zayavka"]');
    const kartochka = page.locator('[data-testid="shk-zayavka"]', { hasText: zavuch });
    check((await kartochka.count()) === 1, `школы ${width}: заявка видна в кабинете владельца`);
    await kartochka.locator('[data-testid="shk-otkryt-pilot"]').click();
    await page.waitForSelector('text=пилот открыт');
    check(z?.status === 'pilot', `школы ${width}: заявка — в статусе «Пилот»`);
    check(
      (await kartochka.locator('select').inputValue()) === 'pilot',
      `школы ${width}: после «Открыть пилот» в списке статус «Пилот»`,
    );
    await snimok(page, 'zayavki');
    const pismo = POCHTA_PISMA(zavuch);
    check(
      pismo !== undefined,
      `школы ${width}: приглашение администратора ушло на почту из заявки`,
    );
    await context.close();

    /* 3. Завуч: ссылка из письма → вход → «Принять» → кабинет школы. */
    ({ context, page } = await novaya());
    await page.goto(pismo.link, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="shk-vstupit-voyti"]');
    check(
      (await page.locator('body').innerText()).includes('Лицей № 2'),
      `школы ${width}: без входа видно название школы`,
    );
    await snimok(page, 'priglashenie');
    await page.click('[data-testid="shk-vstupit-voyti"]');
    await page.waitForSelector('input[name="email"]');
    await voytiS(page, zavuch, 'zavuch-parol-1');
    await page.waitForURL(/\/kabinet\/shkola\/vstupit\/\?k=/);
    await page.click('[data-testid="shk-prinyat"]');
    await page.click('[data-testid="shk-vstupil"]');
    await page.waitForSelector('[data-testid="shk-kab"]');
    check(
      mock.tarif.dostup.get(mock.users.get(zavuch).id)?.tarif === 'repetitor',
      `школы ${width}: у завуча тариф «Учитель» на пилот`,
    );

    /* Приглашение учителя. */
    await page.fill('[data-testid="shk-priglasit-pochta"]', 'не почта');
    await page.click('[data-testid="shk-priglasit"]');
    await page.waitForSelector('text=Проверьте адрес почты');
    await page.fill('[data-testid="shk-priglasit-pochta"]', uchitel);
    await page.click('[data-testid="shk-priglasit"]');
    await page.waitForSelector(`[data-testid="shk-priglasheniya"] >> text=${uchitel}`);
    await snimok(page, 'kabinet-zavucha');
    await context.close();

    /* 4. Учитель принимает приглашение. */
    ({ context, page } = await novaya());
    await login(page, uchitel, 'uchitel-parol-1');
    await page.goto(POCHTA_PISMA(uchitel).link, { waitUntil: 'networkidle' });
    await page.click('[data-testid="shk-prinyat"]');
    await page.click('[data-testid="shk-vstupil"]');
    await page.waitForSelector('.shk-uchitel');
    check(
      (await page.locator('.shk-uchitel').innerText()).includes('Анна Сергеевна'),
      `школы ${width}: учитель видит школу и администратора`,
    );
    check(
      (await page.locator('[data-testid="shk-kab"]').count()) === 0,
      `школы ${width}: сводки школы у учителя нет`,
    );
    await snimok(page, 'kabinet-uchitelya');
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="kabinet-shkola"]');
    check(true, '');
    await context.close();

    /* 5. Завуч видит учителя, его класс и работы — без учеников. */
    mock.shkoly.svodka = {
      uchitelya: { [uchitel]: { klassov: 1, uchenikov: 24, rabot: 2 } },
      klassy: [
        {
          id: 'k1',
          klass: '11 «А»',
          uchitel: 'Ольга Николаевна',
          uchenikov: 24,
          rabot: 2,
          sdano: 83,
          verno: 67,
        },
      ],
      raboty: [
        {
          id: 'r1',
          nazvanie: 'Вариант № 1 — первая часть',
          uchitel: 'Ольга Николаевна',
          klassy: ['11 «А»'],
          vydano_at: new Date().toISOString(),
          srok: new Date(Date.now() + 2 * 86400000).toISOString(),
          zadaniy: 12,
          poluchateley: 24,
          sdali: 20,
          verno: 67,
        },
      ],
    };
    ({ context, page } = await novaya());
    await login(page, zavuch, 'zavuch-parol-1');
    await page.goto(`${SITE}/kabinet/shkola/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="shk-uchitelya"]');
    check(
      (await page.locator('[data-testid="shk-uchitelya"] li').count()) === 2,
      `школы ${width}: в школе завуч и учитель`,
    );
    await page.click('[data-testid="shk-kab"] [role="tab"]:has-text("Классы")');
    await page.waitForSelector('[data-testid="shk-klassy"] >> text=83 %');
    await snimok(page, 'klassy');
    await page.click('[data-testid="shk-kab"] [role="tab"]:has-text("Работы")');
    await page.waitForSelector('[data-testid="shk-raboty"] >> text=20 из 24');
    await snimok(page, 'raboty');
    mock.shkoly.svodka = { klassy: [], raboty: [] };
    check(errors.length === 0, `школы ${width}: ошибок в консоли нет (${errors.join('; ')})`);
    await context.close();
  }
}

async function runOplata() {
  const mock = makeMock();
  registerInMock(mock, 'oplata@yandex.ru', 'oplata-parol-1', 'Вера Платова', 'student', {
    birth_year: 2000,
  });
  const vera = mock.users.get('oplata@yandex.ru');
  for (const width of [375, 1280]) {
    const errors = [];
    const { context, page } = await newPage(mock, width, errors);
    await context.route('https://auth.robokassa.ru/**', (r) =>
      r.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Robokassa</h1>' }),
    );
    const snap = async (name) => {
      check(
        await noHorizontalScroll(page),
        `Оплата ${width} ${name}: без горизонтальной прокрутки`,
      );
      if (SHOTS === null) return;
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(SHOTS, `oplata-${name}-${width}.png`),
        fullPage: true,
        style: '.help-fab, .help-fab * { visibility: hidden !important; }',
      });
    };

    if (width === 375) {
      /* Без входа: зовёт войти, после входа — обратно на оплату. */
      await page.goto(`${SITE}/oplata/?srok=d30`, { waitUntil: 'networkidle' });
      await page.waitForSelector('text=войдите в аккаунт');
      await snap('voyti');
      await page.click('a.btn--primary:has-text("Войти")');
      await page.waitForURL(/\/voyti\/\?next=/);
      await page.fill('input[name="email"]', 'oplata@yandex.ru');
      await page.fill('input[name="password"]', 'oplata-parol-1');
      await page.click('button[type="submit"]');
      await page.waitForURL(`${SITE}/oplata/?srok=d30`);
      check(true, 'после входа вернулись на оплату');
    } else {
      await login(page, 'oplata@yandex.ru', 'oplata-parol-1');
    }

    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    const tarifText = () => page.textContent('[data-testid="moy-tarif"]');
    await page.waitForSelector('[data-testid="moy-tarif"]');
    if (width === 375) {
      check((await tarifText())?.includes('бесплатный доступ'), 'Мой тариф: бесплатный доступ');
      await snap('kabinet-besplatno');
    } else {
      check(
        /Ученик — до .+ включительно/.test((await tarifText()) ?? ''),
        'Мой тариф: оплаченный «Ученик» со сроком',
      );
    }
    check(
      (await page.locator('[data-testid="probnyy-nachat"]').count()) === 0,
      `${width}: пробной недели нет (флаг trial_7_days выключен)`,
    );

    await page.goto(`${SITE}/oplata/?srok=d30`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="oplata-stroka"]');
    const stroka = (await page.textContent('[data-testid="oplata-stroka"]')) ?? '';
    check(
      /«Ученик», 30 дней — 890/.test(stroka),
      `оплата ${width}: тариф по роли и цена (${stroka})`,
    );
    check(
      ((await page.textContent('[data-testid="oplata-pochta"]')) ?? '').includes(
        'oplata@yandex.ru',
      ),
      `оплата ${width}: видно, на какую почту откроется доступ`,
    );
    check(
      ((await page.textContent('[data-testid="oplata-vozvrat"]')) ?? '').startsWith(
        'Возврат 100% стоимости в течение 7 календарных дней',
      ),
      `оплата ${width}: условие возврата как в оферте`,
    );
    /* Без галочки оферты счёт не создаётся. */
    const bylo = mock.tarif.inv;
    await page.click('[data-testid="oplata-knopka"]');
    await page.waitForSelector('text=без согласия с офертой');
    check(mock.tarif.inv === bylo, `оплата ${width}: без галочки оферты счёта нет`);
    await page.locator('input[name="accept-oferta"]').check();
    await snap('stranica');
    await Promise.all([
      page.waitForURL(/auth\.robokassa\.ru/),
      page.click('[data-testid="oplata-knopka"]'),
    ]);
    const inv = mock.tarif.inv;
    check(
      mock.tarif.platezhi.get(inv)?.user === vera.id,
      `оплата ${width}: счёт создан от имени ученика`,
    );
    check(
      /^\d{2}\.\d{2}\.\d{4}$/.test(mock.tarif.akcepty.get(inv)?.versiya ?? ''),
      `оплата ${width}: редакция оферты ушла на сервер`,
    );

    /* Robokassa вернула на сайт; уведомление придёт чуть позже. */
    await page.goto(`${SITE}/oplata/uspeh/?InvId=${inv}`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('text=Ждём подтверждения');
    await snap('zhdem');
    mock.tarif.platezhi.get(inv).status = 'oplachen';
    const konets = new Date(Date.now() + 30 * 864e5);
    mock.tarif.dostup.set(vera.id, { tarif: 'uchenik', do: konets.toISOString() });
    const den = new Date(konets.getTime() - 1).toLocaleDateString('ru-RU', {
      timeZone: 'Europe/Moscow',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    await page.waitForSelector('[data-testid="oplata-gotovo"]', { timeout: 15000 });
    const gotovo = (await page.textContent('[data-testid="oplata-gotovo"]')) ?? '';
    check(
      gotovo.includes(`«Ученик» открыт до ${den}`),
      `оплата ${width}: срок после оплаты (${gotovo})`,
    );
    check(
      (await page.getAttribute('[data-testid="oplata-sobrat"]', 'href')) === '/variant/',
      `оплата ${width}: «Собрать первый вариант» ведёт в «Собрать вариант»`,
    );
    await snap('uspeh');

    await page.goto(`${SITE}/oplata/oshibka/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Оплата не прошла');
    check(
      (await page.getAttribute('a.btn--primary:has-text("К тарифам")', 'href')) === '/tarify/',
      `${width}: с ошибки — к тарифам`,
    );
    await snap('oshibka');

    /* Кнопки тарифов ведут на оплату и в кабинет. */
    await page.goto(`${SITE}/tarify/`, { waitUntil: 'networkidle' });
    const hrefs = await page.$$eval('[data-oplata="vklyuchena"]', (a) =>
      a.map((x) => x.getAttribute('href')),
    );
    check(
      hrefs.some((h) => /^\/oplata\/\?srok=(d30|ege)$/.test(h ?? '')),
      `тарифы ${width}: кнопка ведёт на оплату`,
    );
    check(
      hrefs.includes('/oplata/?srok=d30') && hrefs.includes('/oplata/?srok=ege'),
      `тарифы ${width}: обе платные колонки ведут на оплату`,
    );
    check(!hrefs.includes('/kabinet/'), `тарифы ${width}: пробной недели нет`);

    check(
      errors.length === 0,
      `оплата ${width}: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
    );
    await context.close();
  }
}

/* ── Лимиты бесплатного доступа (lib/tarify/limity.ts) ──
   Без тарифа: опорные — первый блок навыка открыт, второй закрыт
   карточкой «Этот блок — по тарифу»; тренажёр — 11-я задача за день
   закрыта карточкой «На сегодня бесплатные задачи закончились»;
   «Назад» уводит со страницы. «Моя статистика» — карточка «по тарифу».
   С тарифом карточек нет. */
async function runLimity() {
  const mock = makeMock();
  registerInMock(mock, 'oplata@yandex.ru', 'oplata-parol-1', 'Вера Платова', 'student', {
    birth_year: 2000,
  });
  const vera = mock.users.get('oplata@yandex.ru');
  const den = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  for (const [width, platnyy] of [
    [375, false],
    [1280, true],
  ]) {
    const errors = [];
    const { context, page } = await newPage(mock, width, errors);
    await context.addInitScript((d) => {
      /* Ключ проверок открывает всё (lib/tarify/dostup.ts) — здесь проверяем лимиты. */
      localStorage.removeItem('budetege:dostup:proverka');
      if (localStorage.getItem('budetege:tarif:trenazher') === null) {
        localStorage.setItem(
          'budetege:tarif:trenazher',
          JSON.stringify({ den: d, ids: Array.from({ length: 10 }, (_, i) => `staraya-${i}`) }),
        );
      }
    }, den);
    const snap = async (name) => {
      check(
        await noHorizontalScroll(page),
        `Лимиты ${width} ${name}: без горизонтальной прокрутки`,
      );
      if (SHOTS === null) return;
      await page.screenshot({ path: path.join(SHOTS, `limit-${name}-${width}.png`) });
    };
    if (platnyy) {
      mock.tarif.dostup.set(vera.id, {
        tarif: 'uchenik',
        do: new Date(Date.now() + 864e5).toISOString(),
      });
      await login(page, 'oplata@yandex.ru', 'oplata-parol-1');
    }
    const kartochka = async (tekst) => {
      try {
        await page.getByRole('dialog').filter({ hasText: tekst }).waitFor({ timeout: 8000 });
        return true;
      } catch {
        return false;
      }
    };

    await page.goto(`${SITE}/zadaniya/planimetriya/opornye-zadachi/summa-uglov/`, {
      waitUntil: 'networkidle',
    });
    await page.waitForTimeout(1500);
    check(
      (await page.locator('[data-limit]').count()) === 0,
      `лимиты ${width}: первый блок навыка открыт`,
    );
    await page.goto(`${SITE}/zadaniya/planimetriya/opornye-zadachi/smezhnye-i-parallelnye/`, {
      waitUntil: 'networkidle',
    });
    const opornyeZakryty = await kartochka('по тарифу');
    check(
      platnyy ? !opornyeZakryty : opornyeZakryty,
      `лимиты ${width}: второй блок ${platnyy ? 'открыт с тарифом' : 'закрыт'}`,
    );
    if (!platnyy) await snap('opornye');

    await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
    /* Тренировка «Все типы вперемешку»: первая задача — одиннадцатая за день. */
    await page.click('text=Все типы вперемешку');
    const nachat = page.locator('button:has-text("Начать")').first();
    if (await nachat.isVisible().catch(() => false)) await nachat.click();
    const trenazherZakryt = await kartochka('закончились');
    check(
      platnyy ? !trenazherZakryt : trenazherZakryt,
      `лимиты ${width}: 11-я задача тренажёра ${platnyy ? 'открыта с тарифом' : 'закрыта'}`,
    );
    if (!platnyy) {
      await snap('trenazher');
      check(
        (await page.getAttribute('[role="dialog"] a[data-testid="limit-tarify"]', 'href')) ===
          '/tarify/',
        'лимиты: из карточки — к тарифам',
      );
    } else {
      await page.goto(`${SITE}/kabinet/statistika/`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      check(
        (await page.locator('[data-testid="po-tarifu"]').count()) === 0,
        'Моя статистика с тарифом открыта',
      );
      mock.tarif.dostup.delete(vera.id);
      await page.goto(`${SITE}/kabinet/statistika/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid="po-tarifu"]', { timeout: 8000 }).catch(() => {});
      check(
        (await page.locator('[data-testid="po-tarifu"]').count()) === 1,
        'Моя статистика без тарифа — по тарифу',
      );
      await snap('statistika');
    }
    check(
      errors.length === 0,
      `лимиты ${width}: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
    );
    await context.close();
  }
}

/**
 * Плашка «Подарок от учителя» (components/tarify/OtUchitelyaPlashka.tsx):
 * у ученика учителя с тарифом «Учитель» — над тренажёром, без карточки
 * лимита; на других вкладках и при своём тарифе — нет.
 */
async function runOtUchitelya() {
  const den = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  const TRENAZHER = `${SITE}/zadaniya/vychisleniya/trenazher/`;
  for (const width of [360, 430, 1280]) {
    /* Свой мок на ширину: тренировка прошлой ширины не продолжается. */
    const mock = makeMock();
    registerInMock(
      mock,
      'ot-uchitelya@yandex.ru',
      'lena-dlinnyy-parol-7',
      'Лена Учебная',
      'student',
      {
        birth_year: 2000,
      },
    );
    const lena = mock.users.get('ot-uchitelya@yandex.ru');
    const errors = [];
    const { context, page } = await newPage(mock, width, errors);
    await context.addInitScript((d) => {
      localStorage.removeItem('budetege:dostup:proverka');
      /* Дневной лимит уже исчерпан: с доступом от учителя карточки быть не должно. */
      localStorage.setItem(
        'budetege:tarif:trenazher',
        JSON.stringify({ den: d, ids: Array.from({ length: 10 }, (_, i) => `staraya-${i}`) }),
      );
    }, den);
    mock.tarif.dostup.set(lena.id, {
      tarif: 'repetitor',
      do: new Date(Date.now() + 864e5).toISOString(),
      cherez: 'uchitel',
      uchitel: 'Ирина Сергеевна',
    });
    await login(page, 'ot-uchitelya@yandex.ru', 'lena-dlinnyy-parol-7');
    const plashka = page.locator('[data-testid="ot-uchitelya"]');

    await page.goto(TRENAZHER, { waitUntil: 'networkidle' });
    await plashka.waitFor({ timeout: 8000 }).catch(() => {});
    check((await plashka.count()) === 1, `от учителя ${width}: плашка над тренажёром`);
    const tekst = (await plashka.textContent().catch(() => '')) ?? '';
    check(
      tekst.includes('бесплатн') && tekst.includes('Ирина Сергеевна'),
      `от учителя ${width}: в плашке — что тренажёр бесплатный и имя учителя`,
    );
    check(await noHorizontalScroll(page), `от учителя ${width}: без горизонтальной прокрутки`);
    if (SHOTS !== null) {
      await plashka.scrollIntoViewIfNeeded().catch(() => {});
      await page.screenshot({ path: path.join(SHOTS, `ot-uchitelya-${width}.png`) });
    }
    await page.click('text=Все типы вперемешку');
    const nachat = page.locator('button:has-text("Начать")').first();
    if (await nachat.isVisible().catch(() => false)) await nachat.click();
    await page.waitForTimeout(2000);
    check(
      (await page.getByRole('dialog').filter({ hasText: 'закончились' }).count()) === 0,
      `от учителя ${width}: 11-я задача тренажёра открыта`,
    );

    await page.goto(`${SITE}/zadaniya/vychisleniya/teoriya/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    check((await plashka.count()) === 0, `от учителя ${width}: в теории плашки нет`);

    /* Свой тариф — плашки нет. */
    mock.tarif.dostup.set(lena.id, {
      tarif: 'uchenik',
      do: new Date(Date.now() + 864e5).toISOString(),
    });
    await page.goto(TRENAZHER, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    check((await plashka.count()) === 0, `от учителя ${width}: со своим тарифом плашки нет`);
    check(
      errors.length === 0,
      `от учителя ${width}: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
    );
    await context.close();
  }
}

async function runUvedomleniya() {
  const mock = makeMock();
  registerInMock(mock, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2', 'Журнал Учитель', 'tutor');
  registerInMock(mock, 'zhurnal@yandex.ru', 'zhurnal-parol-1', 'Аня Смирнова', 'student', {
    birth_year: 2000,
  });
  registerInMock(mock, 'zhurnal2@yandex.ru', 'zhurnal-parol-1', 'Борис Ким', 'student', {
    birth_year: 2000,
  });
  registerInMock(mock, 'zhurnal-chuzhoy@yandex.ru', 'zhurnal-parol-1', 'Чужой ученик', 'student', {
    birth_year: 2000,
  });
  mock.seedClass(
    'zhurnal-uchitel@yandex.ru',
    ['zhurnal@yandex.ru', 'zhurnal2@yandex.ru'],
    '11 «А»',
  );
  const tutor = mock.users.get('zhurnal-uchitel@yandex.ru');
  const chuzhoy = mock.users.get('zhurnal-chuzhoy@yandex.ru');
  const anya = mock.users.get('zhurnal@yandex.ru');
  const boris = mock.users.get('zhurnal2@yandex.ru');
  mock.dz2.push({
    id: 'dz2-uv-1',
    tutor_id: tutor.id,
    status: 'published',
    recipients: [anya.id, boris.id],
    created_at: new Date().toISOString(),
    p: { title: 'Вероятность к пятнице', items: [], due_at: '2027-05-20T15:00:00.000Z' },
  });
  const errors = [];
  const snap = async (page, name, width) => {
    check(
      await noHorizontalScroll(page),
      `Уведомления ${width} ${name}: без горизонтальной прокрутки`,
    );
    if (SHOTS === null) return;
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: path.join(SHOTS, `uved-${name}-${width}.png`),
      fullPage: true,
      style: '.help-fab, .help-fab * { visibility: hidden !important; }',
    });
  };

  for (const [width, uchenik] of [
    [375, anya],
    [1280, boris],
  ]) {
    const email = uchenik === anya ? 'zhurnal@yandex.ru' : 'zhurnal2@yandex.ru';
    mock.uvedDobavit(uchenik.id, 'dz_novoe', 'dz2-uv-1');
    mock.uvedDobavit(uchenik.id, 'dz_napominanie', 'dz2-uv-1', { za: 24 });
    mock.uvedDobavit(chuzhoy.id, 'dz_vozvrat', 'dz2-uv-1');
    mock.uvedFlag.kanaly = [];

    /* Ученик: колокольчик, список, прочитано, переход в ДЗ. */
    const { context, page } = await newPage(mock, width, errors);
    await welcomeSeen(context);
    await login(page, email, 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    const bell = page.locator('.kolokolchik').first();
    await page.waitForSelector('.kolokolchik[data-schet="2"]');
    check(await bell.isVisible(), `Уведомления ${width}: колокольчик в шапке виден`);
    check(
      (await bell.locator('.kolokolchik__schet').textContent()) === '2',
      `Уведомления ${width}: на колокольчике 2`,
    );
    check(
      (await bell.getAttribute('aria-label')).includes('2'),
      `Уведомления ${width}: число новых в подписи колокольчика`,
    );
    await bell.click();
    await page.waitForURL(/\/kabinet\/uvedomleniya\//);
    await page.waitForSelector('.uved-stroka');
    const stroki = page.locator('.uved-stroka');
    check(
      (await stroki.count()) === 2,
      `Уведомления ${width}: свои два, чужого нет (${await stroki.count()})`,
    );
    check(
      (await stroki.first().textContent()).includes('меньше суток') &&
        (await stroki.nth(1).textContent()).includes('Новое ДЗ: «Вероятность к пятнице»'),
      `Уведомления ${width}: тексты ученику`,
    );
    check(
      (await page.locator('.uved-stroka.is-novoe').count()) === 2,
      `Уведомления ${width}: новые отмечены`,
    );
    await page.waitForSelector('.kolokolchik[data-schet="0"]');
    check(
      mock.uved.filter((x) => x.user_id === uchenik.id).every((x) => x.read) &&
        mock.uved.filter((x) => x.user_id === chuzhoy.id).every((x) => !x.read),
      `Уведомления ${width}: прочитаны свои, чужие нет`,
    );
    check(
      (await bell.locator('.kolokolchik__schet').count()) === 0,
      `Уведомления ${width}: значок счётчика исчез`,
    );
    await snap(page, 'spisok', width);
    await stroki.nth(1).click();
    await page.waitForURL(/\/kabinet\/domashki\/reshat\/\?id=dz2-uv-1/);
    check(true, `Уведомления ${width}: уведомление ведёт в ДЗ`);

    /* Ученик: настройки без каналов. */
    await page.goto(`${SITE}/kabinet/uvedomleniya/?vkladka=nastroyki`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.uved-nastroyki');
    check(
      (await page.locator('.uved-vkladki__vkladka[aria-selected="true"]').textContent()) ===
        'Настройки',
      `Уведомления ${width}: вкладка из адреса`,
    );
    check(
      await page.locator('[data-kanaly="net"]').isVisible(),
      `Уведомления ${width}: без каналов — пояснение`,
    );
    check(
      (await page.locator('input[name="digest"]').count()) === 0,
      `Уведомления ${width}: у ученика нет сводки`,
    );
    await page.locator('.uved-galka:has-text("Включить тихие часы") input').uncheck();
    await page.locator('select.uved-pole').selectOption('Asia/Yekaterinburg');
    await page.locator('.uved-nastroyki button[type="submit"]').click();
    await page.waitForSelector('.uved-uspeh');
    const sohr = mock.uvedNastroyki.get(uchenik.id);
    check(
      sohr?.quiet_on === false && sohr?.tz === 'Asia/Yekaterinburg',
      `Уведомления ${width}: настройки ученика сохранены`,
    );
    await snap(page, 'nastroyki-uchenik', width);
    await context.close();

    /* Учитель: «сдано» и «не сдали», переход в итоги; настройки с почтой. */
    mock.uvedDobavit(tutor.id, 'dz_sdano', 'dz2-uv-1', { uchenik: boris.id });
    mock.uvedDobavit(tutor.id, 'dz_ne_sdali', 'dz2-uv-1', { skolko: 1, vsego: 2 });
    mock.uvedFlag.kanaly = ['pochta'];
    mock.uvedNastroyki.delete(tutor.id);
    const u = await newPage(mock, width, errors);
    await welcomeSeen(u.context);
    await login(u.page, 'zhurnal-uchitel@yandex.ru', 'zhurnal-parol-2');
    await u.page.goto(`${SITE}/kabinet/uvedomleniya/`, { waitUntil: 'networkidle' });
    await u.page.waitForSelector('.uved-stroka');
    const ts = u.page.locator('.uved-stroka');
    check(
      (await ts.first().textContent()).includes('не сдали 1 из 2') &&
        (await ts.nth(1).textContent()).includes('Борис Ким: ДЗ «Вероятность к пятнице» сдано'),
      `Уведомления ${width}: тексты учителю`,
    );
    check(
      (await ts.first().getAttribute('href')) === '/kabinet/dz2/itogi/?id=dz2-uv-1',
      `Уведомления ${width}: учителю — в итоги`,
    );
    await snap(u.page, 'uchitel', width);
    await u.page.locator('.uved-vkladki__vkladka:has-text("Настройки")').click();
    await u.page.waitForSelector('.uved-tablica');
    const sdano = u.page.locator('input[aria-label="Ученик сдал ДЗ: Почта"]');
    check(
      !(await sdano.isChecked()),
      `Уведомления ${width}: письмо о каждой сдаче по умолчанию выключено`,
    );
    check(
      await u.page.locator('input[aria-label="После срока: кто не сдал: Почта"]').isChecked(),
      `Уведомления ${width}: «не сдали» письмом по умолчанию`,
    );
    await sdano.check();
    await u.page.locator('.uved-galka:has-text("Раз в неделю") input').check();
    await u.page.locator('.uved-nastroyki button[type="submit"]').click();
    await u.page.waitForSelector('.uved-uspeh');
    const ts2 = mock.uvedNastroyki.get(tutor.id);
    check(
      ts2?.kanaly?.dz_sdano?.pochta === true && ts2?.digest === 'week',
      `Уведомления ${width}: настройки учителя сохранены`,
    );
    await snap(u.page, 'nastroyki-uchitel', width);
    await u.context.close();
  }

  if (PUSH_ON) await runPushNaUstroystve(mock, anya, snap, errors);

  /* Без входа. */
  {
    const { context, page } = await newPage(mock, 375, errors);
    await page.goto(`${SITE}/kabinet/uvedomleniya/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.state');
    check(
      (await page.locator('.state').textContent()).includes('Войдите'),
      'Уведомления: без входа — «Войдите»',
    );
    check(
      (await page.locator('.kolokolchik').count()) === 0,
      'Уведомления: без входа колокольчика нет',
    );
    await context.close();
  }
  check(
    errors.length === 0,
    `Уведомления: ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
  );
}

/* ── Push на этом устройстве (PR 3г) ───────────────────────────── */

/* Поддельные push API браузера: в Chromium без сервиса Google подписка
   не создаётся, поэтому PushManager, Notification и service worker —
   свои. Что проверяем — экран и запросы к базе, а не сам Chromium. */
function pushBrauzer({ permission = 'default', otvet = 'granted', est = true } = {}) {
  return ({ permission: perm0, otvet: otv, est: e }) => {
    if (!e) {
      try {
        delete window.PushManager;
      } catch {}
      Object.defineProperty(window, 'PushManager', { value: undefined, configurable: true });
      Object.defineProperty(window, 'Notification', { value: undefined, configurable: true });
      return;
    }
    /* Подписка и разрешение переживают перезагрузку, как у браузера. */
    const hran = JSON.parse(localStorage.getItem('__push') || 'null');
    const st = { perm: hran?.perm ?? perm0, sub: null, reg: hran?.reg ?? false, registered: [] };
    const sohr = () =>
      localStorage.setItem(
        '__push',
        JSON.stringify({ perm: st.perm, reg: st.reg, endpoint: st.sub?.endpoint ?? null }),
      );
    const sdelat = (endpoint) => ({
      endpoint,
      toJSON: () => ({ endpoint, keys: { p256dh: 'B' + 'x'.repeat(86), auth: 'y'.repeat(22) } }),
      unsubscribe: async () => {
        st.sub = null;
        sohr();
        return true;
      },
    });
    if (hran?.endpoint) st.sub = sdelat(hran.endpoint);
    window.__push = st;
    class FakeNotification {
      static get permission() {
        return st.perm;
      }
      static async requestPermission() {
        st.perm = otv;
        sohr();
        return otv;
      }
    }
    Object.defineProperty(window, 'Notification', { value: FakeNotification, configurable: true });
    Object.defineProperty(window, 'PushManager', {
      value: function PushManager() {},
      configurable: true,
    });
    const pushManager = {
      async getSubscription() {
        return st.sub;
      },
      async subscribe(opts) {
        const key = new Uint8Array(opts.applicationServerKey);
        st.klyuchDlina = key.length;
        st.sub = sdelat(
          'https://fcm.googleapis.com/fcm/send/fake-' + Math.random().toString(36).slice(2),
        );
        sohr();
        return st.sub;
      },
    };
    const reg = { pushManager };
    const sw = {
      async register(url, o) {
        st.reg = true;
        st.registered.push([url, o?.scope]);
        sohr();
        return reg;
      },
      get ready() {
        return Promise.resolve(reg);
      },
      async getRegistration() {
        return st.reg ? reg : undefined;
      },
    };
    Object.defineProperty(Navigator.prototype, 'serviceWorker', {
      get: () => sw,
      configurable: true,
    });
  };
}

async function runPushNaUstroystve(mock, anya, snap, errors) {
  mock.uvedFlag.kanaly = ['pochta', 'push'];
  for (const width of [375, 1280]) {
    mock.pushSubs.length = 0;
    const { context, page } = await newPage(mock, width, errors);
    await context.addInitScript(pushBrauzer(), {
      permission: 'default',
      otvet: 'granted',
      est: true,
    });
    await welcomeSeen(context);
    await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/uvedomleniya/?vkladka=nastroyki`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.uved-push[data-push="vykl"]');
    check(
      await page.locator('input[aria-label="Новое ДЗ: Push"]').isVisible(),
      `Push ${width}: столбец «Push» в таблице`,
    );
    await snap(page, 'push-vykl', width);
    await page.locator('.uved-push button:has-text("Включить на этом устройстве")').click();
    await page.waitForSelector('.uved-push[data-push="vkl"]');
    const reg = await page.evaluate(() => window.__push);
    check(
      reg.registered.length === 1 &&
        reg.registered[0][0] === '/sw.js' &&
        reg.registered[0][1] === '/',
      `Push ${width}: service worker /sw.js — только по кнопке`,
    );
    check(reg.klyuchDlina === 65, `Push ${width}: ключ VAPID передан браузеру (65 байт)`);
    check(
      mock.pushSubs.length === 1 &&
        mock.pushSubs[0].user_id === anya.id &&
        mock.pushSubs[0].endpoint.startsWith('https://fcm.googleapis.com/') &&
        mock.pushSubs[0].auth === 'y'.repeat(22),
      `Push ${width}: подписка записана в базу на вошедшего`,
    );
    check(
      (await page.locator('.uved-push').textContent()).includes('включён'),
      `Push ${width}: «включён»`,
    );
    await snap(page, 'push-vkl', width);
    /* Перезагрузка: включено, подписка не задвоилась. */
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('.uved-push[data-push="vkl"]');
    check(mock.pushSubs.length === 1, `Push ${width}: после перезагрузки одна подписка`);
    await page.locator('.uved-push button:has-text("Выключить на этом устройстве")').click();
    await page.waitForSelector('.uved-push[data-push="vykl"]');
    check(mock.pushSubs.length === 0, `Push ${width}: выключение убрало подписку из базы`);
    await context.close();
  }

  /* Браузер не разрешил — пояснение, подписки нет. */
  {
    const { context, page } = await newPage(mock, 375, errors);
    await context.addInitScript(pushBrauzer(), {
      permission: 'default',
      otvet: 'denied',
      est: true,
    });
    await welcomeSeen(context);
    await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/uvedomleniya/?vkladka=nastroyki`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.uved-push[data-push="vykl"]');
    await page.locator('.uved-push button:has-text("Включить на этом устройстве")').click();
    await page.waitForSelector('.uved-push[data-push="zapret"]');
    check(
      (await page.locator('.uved-push').textContent()).includes('запрещены в настройках браузера'),
      'Push: отказ браузера — как разрешить',
    );
    check(mock.pushSubs.length === 0, 'Push: без разрешения подписки нет');
    await snap(page, 'push-zapret', 375);
    await context.close();
  }

  /* Ключа на сервере ещё нет — понятная ошибка. */
  {
    const klyuch = mock.pushState.klyuch;
    mock.pushState.klyuch = null;
    const { context, page } = await newPage(mock, 375, errors);
    await context.addInitScript(pushBrauzer(), {
      permission: 'default',
      otvet: 'granted',
      est: true,
    });
    await welcomeSeen(context);
    await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/uvedomleniya/?vkladka=nastroyki`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.uved-push[data-push="vykl"]');
    await page.locator('.uved-push button:has-text("Включить на этом устройстве")').click();
    await page.waitForSelector('.uved-push .field-message, .uved-push [role="alert"]');
    check(
      (await page.locator('.uved-push').textContent()).includes('ещё не готов'),
      'Push: нет ключа — «ещё не готов»',
    );
    mock.pushState.klyuch = klyuch;
    await context.close();
  }

  /* iPhone в Safari: инструкция «На экран „Домой“». */
  {
    const context = await browser.newContext({
      viewport: { width: 375, height: 844 },
      deviceScaleFactor: 1,
      hasTouch: true,
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    });
    await installMock(context, mock);
    await context.addInitScript(pushBrauzer(), {
      permission: 'default',
      otvet: 'granted',
      est: false,
    });
    const page = await context.newPage();
    watchConsole(page, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/uvedomleniya/?vkladka=nastroyki`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.uved-push[data-push="ios"]');
    check(
      (await page.locator('.uved-push').textContent()).includes('На экран „Домой“'),
      'Push: iPhone — инструкция',
    );
    check(
      (await page.locator('.uved-push button').count()) === 0,
      'Push: iPhone в Safari — без кнопки',
    );
    check(
      (await page.locator('link[rel="manifest"]').getAttribute('href')) === '/manifest.webmanifest',
      'Push: manifest для экрана «Домой» подключён',
    );
    await snap(page, 'push-ios', 375);
    await context.close();
  }

  /* Push выключен флагом каналов — блока нет. */
  {
    mock.uvedFlag.kanaly = ['pochta'];
    const { context, page } = await newPage(mock, 375, errors);
    await welcomeSeen(context);
    await login(page, 'zhurnal@yandex.ru', 'zhurnal-parol-1');
    await page.goto(`${SITE}/kabinet/uvedomleniya/?vkladka=nastroyki`, {
      waitUntil: 'networkidle',
    });
    await page.waitForSelector('.uved-tablica');
    check((await page.locator('.uved-push').count()) === 0, 'Push: без "push" в каналах блока нет');
    await context.close();
  }
}

/* ── Вход включён, кнопки в шапке нет (пробный режим) ──────────── */

async function runNoHeader() {
  const mock = makeMock();
  const errors = [];

  /* Гость: шапка как без входа. */
  {
    const { context, page } = await newPage(mock, 1440, errors);
    await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.site-head__cta .btn--primary');
    check((await page.locator(LOGIN).count()) === 0, 'главная 1440: кнопки «Войти» нет');
    check(
      (await page.locator('.site-head a[href^="/voyti/"]').count()) === 0,
      'главная: в шапке нет ссылок на страницу входа',
    );
    check(
      (await page.locator('.site-head__cta .btn--primary').getAttribute('href')) !==
        '/voyti/?vkladka=registraciya',
      'главная: «Начать бесплатно» ведёт туда же, куда без входа',
    );
    await shot(page, 'bez-knopki-shapka-1440');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('.burger');
    await page.waitForSelector('#site-menu');
    check(
      !(await page.locator('#site-menu').innerText()).includes('Войти'),
      'меню телефона: «Войти» нет',
    );
    await shot(page, 'bez-knopki-menyu-390');
    await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
    check(
      (await page
        .locator('.site-head--kabinet .auth-widget, .site-head--kabinet ' + LOGIN)
        .count()) === 0,
      'оболочка заданий: входа нет',
    );
    await context.close();
  }

  /* Прямая ссылка: страница входа работает, после входа кружок на месте. */
  {
    registerInMock(mock, 'svoy@yandex.ru', 'moy-dlinnyy-parol', 'Наталия Багаева', 'tutor');
    const { context, page } = await newPage(mock, 390, errors);
    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    check(
      (await page.locator('h1').innerText()) === 'Вход',
      '/voyti/ по прямой ссылке: форма входа открывается',
    );
    check(
      (await page.locator('[role="tab"]:has-text("Зарегистрироваться")').count()) === 1,
      '/voyti/: вкладка регистрации на месте',
    );
    await shot(page, 'bez-knopki-vhod-390');
    await login(page, 'svoy@yandex.ru', 'moy-dlinnyy-parol');
    check(
      (await page.locator('.kabinet__role').innerText()) === 'Кабинет учителя',
      'вход по прямой ссылке ведёт в кабинет',
    );
    await page.click('.burger');
    await page.waitForSelector('#site-menu');
    const menu = await page.locator('#site-menu').innerText();
    check(
      menu.includes('Мой кабинет') && menu.includes('Выйти'),
      'после входа в меню телефона: «Мой кабинет» и «Выйти»',
    );
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SITE}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector(AVATAR);
    check(
      (await page.locator(AVATAR).innerText()).trim() === 'НБ',
      'после входа в шапке кружок «НБ»',
    );
    await page.click(AVATAR);
    await page.click('.auth-widget__menu button:has-text("Выйти")');
    await page.waitForSelector('.site-head__cta .btn--primary');
    await page.waitForFunction(() => !document.querySelector('.auth-widget__button'));
    check((await page.locator(LOGIN).count()) === 0, 'после выхода «Войти» в шапке снова нет');
    await context.close();
  }
  check(
    errors.length === 0,
    `ошибок в консоли нет${errors.length ? `: ${errors.join(' | ')}` : ''}`,
  );
  sdkOutsideFirstLoad();
}

/* ── Снимки для описания PR ────────────────────────────────────── */

/** Ключевые экраны на четырёх ширинах, с плотностью 2 — их смотрит человек.
    Запуск: node scripts/check-auth.mjs --gallery <папка>. Проверок здесь
    нет: только снимки. Годится любая сборка со входом. */
/**
 * Классы и ДЗ №8 на пяти ширинах. Класс — тестовыми данными, ДЗ выдаётся
 * через форму и решается учеником один раз (на первой ширине); дальше
 * те же экраны снимаются на остальных ширинах.
 */
async function runGalleryDz(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const mock = makeMock();
  registerInMock(mock, 'dz-repetitor@yandex.ru', 'dz-repetitor-1', 'Ирина Петровна', 'tutor');
  registerInMock(mock, 'dz-uchenik1@yandex.ru', 'dz-uchenik-1', 'Аня Смирнова', 'student');
  registerInMock(mock, 'dz-uchenik2@yandex.ru', 'dz-uchenik-2', 'Петя Иванов', 'student');
  mock.seedClass(
    'dz-repetitor@yandex.ru',
    ['dz-uchenik1@yandex.ru', 'dz-uchenik2@yandex.ru'],
    'Группа по средам',
  );
  const s1 = mock.users.get('dz-uchenik1@yandex.ru');
  let hw = null;
  const context = async (width) => {
    const ctx = await browser.newContext({
      viewport: { width, height: width < 500 ? 812 : 900 },
      deviceScaleFactor: 2,
      hasTouch: width < 500,
    });
    await welcomeSeen(ctx);
    await installMock(ctx, mock);
    return { ctx, page: await ctx.newPage() };
  };
  const ready = (page, sections) =>
    page.waitForFunction(
      (names) =>
        names.every(
          (n) =>
            document.querySelector(`[data-section="${n}"]`) !== null &&
            !document.querySelector(`[data-section="${n}"]`).textContent.includes('…'),
        ),
      sections,
    );

  for (const width of [1280, 375, 390, 430, 768]) {
    const snap = async (page, name, fullPage = true) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: path.join(dir, `${width}-${name}.png`),
        fullPage,
        /* Высокая страница снимается по частям: закреплённая шапка иначе
           повторилась бы посреди снимка. */
        style:
          '.help-fab, .help-fab * { visibility: hidden !important; } .site-head { position: static !important; }',
      });
    };

    /* Репетитор: кабинет, класс, выдача. */
    const t = await context(width);
    await login(t.page, 'dz-repetitor@yandex.ru', 'dz-repetitor-1');
    await ready(t.page, ['classes', 'homework']);
    const klass = mock.classes.find((k) => k.name === 'Группа по средам');
    await t.page.goto(`${SITE}/kabinet/klassy/?id=${klass.id}`, { waitUntil: 'networkidle' });
    await t.page.waitForSelector('.dz-members__item');
    await snap(t.page, '02-klass');
    await t.page.goto(`${SITE}/kabinet/dz-vydat/?ot=trenazher&tipy=8.A,8.C,8.H&n=1`, {
      waitUntil: 'networkidle',
    });
    await t.page.waitForFunction(
      () => document.querySelectorAll('[data-section="preview"] .dz-preview__item').length === 3,
    );
    await t.page.fill('input[name="title"]', 'ДЗ к среде: степени и логарифмы');
    await t.page.getByRole('radio', { name: '2', exact: true }).check();
    await t.page.getByRole('radio', { name: 'Сразу после ответа' }).check();
    await t.page.fill(
      '[data-section="settings"] textarea',
      'Повтори свойства степеней перед решением.',
    );
    await snap(t.page, '03-vydat');
    if (hw === null) {
      await t.page.locator('button[type="submit"]:has-text("Выдать")').click();
      await t.page.waitForSelector('text=Задание выдано');
      hw = mock.dz.homework.find((h) => h.title === 'ДЗ к среде: степени и логарифмы');
      /* Ученик 1 решает: ошибка и верно в первой, решение во второй. */
      const st = await context(width);
      await login(st.page, 'dz-uchenik1@yandex.ru', 'dz-uchenik-1');
      await st.page.goto(`${SITE}/kabinet/domashka/?id=${hw.id}`, { waitUntil: 'networkidle' });
      await st.page.waitForSelector('.dz-task');
      const hwTasks = mock.dz.tasks
        .filter((x) => x.homework_id === hw.id)
        .sort((a, b) => a.position - b.position);
      const key = mock.dz.keys.find((k) => k.task_id === hwTasks[0].id).answer;
      await st.page.fill(
        '.dz-answer .otvet-input__field',
        String(Number(key) + 1).replace('.', ','),
      );
      await st.page.locator('.dz-answer button:has-text("Проверить")').click();
      await st.page.waitForSelector('.dz-verdict--wrong');
      await st.page.fill('.dz-answer .otvet-input__field', key.replace('.', ','));
      await st.page.locator('.dz-answer button:has-text("Проверить")').click();
      await st.page.waitForSelector('.dz-verdict--right');
      await st.page.locator('.dz-strip__btn').nth(1).click();
      await st.page.locator('.dz-answer button:has-text("Показать решение")').click();
      await st.page.locator('[role="dialog"] button:has-text("Показать решение")').click();
      await st.page.waitForSelector('.z8-razbor');
      await st.ctx.close();
    }
    await t.page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    await ready(t.page, ['classes', 'homework']);
    await snap(t.page, '01-kabinet-repetitora');
    await t.page.goto(`${SITE}/kabinet/domashka/?id=${hw.id}`, { waitUntil: 'networkidle' });
    await t.page.waitForSelector('.dz-table');
    await t.page.locator(`tr[data-student="${s1.id}"] .dz-cell`).first().click();
    await t.page.waitForSelector('[data-section="cell"]');
    await snap(t.page, '05-rezultaty');
    if (width === 1280) {
      for (const list of ['uchenik', 'uchitel']) {
        await t.page.goto(`${SITE}/kabinet/domashka/pechat/?id=${hw.id}&list=${list}`, {
          waitUntil: 'networkidle',
        });
        await t.page.waitForTimeout(1500);
        await snap(t.page, `09-pechat-${list}`, false);
      }
    }
    await t.ctx.close();

    /* Ученик: кабинет, плашка в №8, решение. */
    const st = await context(width);
    await login(st.page, 'dz-uchenik1@yandex.ru', 'dz-uchenik-1');
    await st.page.waitForSelector('.karta-dz');
    await snap(st.page, '06-kabinet-uchenika');
    await st.page.goto(`${SITE}/zadaniya/vychisleniya/`, { waitUntil: 'networkidle' });
    await st.page.waitForSelector('[data-block="dz-plashka"]');
    await snap(st.page, '07-plashka-8', false);
    await st.page.goto(`${SITE}/kabinet/domashka/?id=${hw.id}`, { waitUntil: 'networkidle' });
    await st.page.waitForSelector('.dz-task');
    await st.page.locator('.dz-strip__btn').first().click();
    await st.page.waitForSelector('.z8-razbor');
    await snap(st.page, '08-reshenie-dz');
    await st.ctx.close();
  }
  console.log(`Снимки: ${dir}`);
}

/**
 * Кабинет ученика после тренировки №8: решено, ошибка, закладка, история.
 * Тренировка проходит один раз на компьютере; на остальных ширинах тот же
 * ученик входит заново, и прогресс приходит из аккаунта.
 */
async function runGalleryZ8(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const mock = makeMock();
  registerInMock(mock, 'dva@yandex.ru', 'dva-ustroystva-1', 'Анна Смирнова', 'student');
  const me = mock.users.get('dva@yandex.ru');
  const CARD = '.trn-zadacha[data-task]';
  const answerOf = (id) => {
    const p = parseTaskId(id);
    return generate(p.prototype, p.seed, p.level).otvet;
  };
  let trained = false;
  for (const width of [1280, 375, 390, 430, 768]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 500 ? 812 : 900 },
      deviceScaleFactor: 2,
      hasTouch: width < 500,
    });
    await welcomeSeen(context);
    await installMock(context, mock);
    const page = await context.newPage();
    await login(page, 'dva@yandex.ru', 'dva-ustroystva-1');
    if (!trained) {
      await page.goto(`${SITE}/zadaniya/vychisleniya/trenazher/`, { waitUntil: 'networkidle' });
      /* Стартовый экран тренажёра: «Выбрать темы» → 5 задач → «Начать». */
      await page.waitForSelector('.trn-start');
      await page.locator('.trn-rezhim:has-text("Выбрать темы")').click();
      await page.locator('.trn-seg button').filter({ hasText: /^5$/ }).first().click();
      await page.locator('.trn-vybor__start').click();
      for (let i = 0; i < 5; i += 1) {
        await page.waitForSelector(CARD);
        const id = await page.locator(CARD).getAttribute('data-task');
        const right = answerOf(id);
        await page.fill('.trn-ekran .otvet-input__field', ru(i === 1 ? right + 1 : right));
        await page.locator('.trn-otvetnaya button:has-text("Проверить")').click();
        if (i === 1) {
          await page.waitForSelector('.trn-verdikt--net');
          await page.locator('.trn-knopki button:has-text("Решение")').first().click();
        }
        if (i === 2) await page.locator('.trn-zadacha .zakladka').click();
        const next = page.locator('.trn-knopki button:has-text("Дальше")');
        if ((await next.count()) > 0) await next.click();
        else await page.locator('.trn-knopki button:has-text("К итогам")').click();
      }
      await page.waitForSelector('.trn-itogi');
      /* Записи — в аккаунт: после паузы синхронизации в моке есть журнал. */
      const until = Date.now() + 15000;
      while (
        Date.now() < until &&
        !mock.storage.some((r) => r.user_id === me.id && r.key === 'budetege:istoriya:v1')
      ) {
        await new Promise((done) => setTimeout(done, 250));
      }
      trained = true;
      await page.goto(`${SITE}/kabinet/`, { waitUntil: 'networkidle' });
    }
    await page.waitForFunction(
      () =>
        /Решено\s*5\s*из\s*260/.test(
          document.querySelector('[data-section="progress"]')?.textContent ?? '',
        ),
      null,
      { timeout: 15000 },
    );
    await page.evaluate(() => document.fonts.ready);
    /* «?» закреплена в углу экрана: на склеенном снимке всей страницы
       она висела бы посреди блока. */
    await page.screenshot({
      path: path.join(dir, `${width}-08-kabinet-progress.png`),
      fullPage: true,
      style: '.help-fab, .help-fab * { visibility: hidden !important; }',
    });
    await context.close();
  }
  console.log(`Снимки: ${dir}`);
}

async function runGallery(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const mock = makeMock();
  registerInMock(mock, 'svoy@yandex.ru', 'moy-dlinnyy-parol', 'Наталия Багаева', 'tutor');
  registerInMock(mock, 'uchenik@yandex.ru', 'uchenik-parol-1', 'Тестовый ученик 1', 'student');
  registerInMock(mock, 'vtoroy@yandex.ru', 'vtoroy-parol-123', 'Тестовый ученик 2', 'student');
  mock.seedClass('svoy@yandex.ru', ['uchenik@yandex.ru', 'vtoroy@yandex.ru']);

  for (const width of [375, 390, 768, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 500 ? 812 : 900 },
      deviceScaleFactor: 2,
      hasTouch: width < 500,
    });
    await installMock(context, mock);
    const page = await context.newPage();
    const snap = async (name, fullPage = true) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(dir, `${width}-${name}.png`), fullPage });
    };

    await page.goto(`${SITE}/voyti/`, { waitUntil: 'networkidle' });
    await snap('01-vhod');
    await page.click('[role="tab"]:has-text("Зарегистрироваться")');
    await page.fill('input[name="name"]', 'Тестовый ученик');
    await page.fill('input[name="email"]', 'uchenik@yandex.ru');
    await page.fill('input[name="password"]', 'dlinnyy-parol-uchenika');
    await page.click('.role-card[data-role="student"]');
    await page.fill('input[name="birth-year"]', String(new Date().getFullYear() - 16));
    await page.fill('input[name="parent-email"]', 'mama@yandex.ru');
    await tickConsents(page);
    await snap('02-registraciya');

    /* Ученик: в браузере есть прогресс №8 — вопрос о переносе. */
    await page.evaluate(
      (key) => localStorage.setItem(key, JSON.stringify({ kinds: { '8.A': { done: 3 } } })),
      PROGRESS_8,
    );
    await login(page, 'uchenik@yandex.ru', 'uchenik-parol-1');
    await page.waitForSelector('[role="dialog"]');
    await snap('03-perenos-progressa', false);
    await page.click('[role="dialog"] button:has-text("Нет")');
    await page.waitForSelector('[role="dialog"]', { state: 'detached' });
    await page.waitForSelector('.klass-list');
    await snap('04-kabinet-uchenika');
    await openProfile(page);
    await snap('05-profil');
    await page.click('[data-section="account"] button:has-text("Выйти")');
    await page.waitForURL(`${SITE}/`);

    /* Репетитор: свой класс с учениками. */
    await login(page, 'svoy@yandex.ru', 'moy-dlinnyy-parol');
    await page.waitForSelector('.dz-klassy__item');
    await page.waitForSelector('[role="dialog"]');
    await page.click('[role="dialog"] button:has-text("Нет")');
    await page.waitForSelector('[role="dialog"]', { state: 'detached' });
    await snap('06-kabinet-repetitora');
    await context.close();
  }
  console.log(`Снимки: ${dir}`);
}

try {
  if (DISABLED) await runDisabled();
  else if (GALLERY !== null) await runGallery(GALLERY);
  else if (GALLERY_Z8 !== null) await runGalleryZ8(GALLERY_Z8);
  else if (GALLERY_DZ !== null) await runGalleryDz(GALLERY_DZ);
  else if (NO_HEADER) await runNoHeader();
  else if (process.argv.includes('--zhurnal')) await runZhurnal();
  else if (process.argv.includes('--progress')) await runProgress();
  else if (process.argv.includes('--dz2')) await runDz2();
  else if (process.argv.includes('--uvedomleniya')) await runUvedomleniya();
  else if (process.argv.includes('--shkoly')) await runShkoly();
  else if (process.argv.includes('--ot-uchitelya')) await runOtUchitelya();
  else if (process.argv.includes('--oplata')) {
    await runOplata();
    await runPromokod();
    await runLimity();
    await runOtUchitelya();
  } else if (TEMA_KABINETY) {
    const { temaKabinety } = await import('./lib/tema-kabinety.mjs');
    const dir = process.argv[process.argv.indexOf('--tema-kabinety') + 1];
    await temaKabinety(
      { browser, SITE, makeMock, installMock, registerInMock, login, check },
      dir && !dir.startsWith('--') ? dir : null,
    );
  } else if (SHOTS_KARTA !== null || KARTA_NAZAD) {
    const K = await import('./lib/karta-nazad.mjs');
    const deps = { browser, SITE, mock: makeMock(), installMock, registerInMock, login, check };
    if (SHOTS_KARTA !== null) await K.snimkiKarty(deps, SHOTS_KARTA.dir, SHOTS_KARTA.pristavka);
    else await K.proverkiKartaNazad(deps, SHOTS);
  } else await runEnabled();
} finally {
  await browser.close();
  server.close();
}

console.log(`\nПроверок: ${checks}, не прошло: ${failures.length}.`);
if (failures.length > 0) {
  console.error('\nНе прошли:');
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
