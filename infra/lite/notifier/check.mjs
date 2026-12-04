#!/usr/bin/env node
/**
 * Проверка рассыльщика без базы и без почты (docs/kabinet-uvedomleniya.md,
 * PR 3в): поддельный SMTP-сервер и поддельный PostgREST на 127.0.0.1.
 *
 *   node infra/lite/notifier/check.mjs
 *
 * Письма: тексты всех событий (без «мы», без рода, ученику на «ты»,
 * учителю на «вы»), ссылки совпадают с сайтом, экранирование, тема в
 * UTF-8, «Отписаться» в заголовках, срок в поясе получателя.
 * SMTP: вход, точки в начале строк, 4xx — повтор, 5xx — отказ, обрыв.
 * Цикл: тик → пачка → итоги в базу, в журнал не попадает адрес.
 * «Отписаться»: GET ничего не меняет, POST отписывает, плохая ссылка — 400.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pismaOtpiskaHref, pismoChekaut24, pismoKonets, pismoProbnaya, pismoSerii } from './seriya.mjs';
import { gotovoDo, PRIVETSTVIE } from './privetstvie.mjs';
import { ADRESA, LID_PDF, pismo, pismoChek, pismoLid, pismoOplata, pismoPochta, pismoRoditelyu, pismoReferal, pismoShkolaPriglashenie, pismoShkolaZayavka, REFERALY_ADRESA, SHKOLY_ADRESA, soderzhanie, srok, zagolovok } from './pisma.mjs';
import { otpravit, SmtpError } from './smtp.mjs';
import crypto from 'node:crypto';
import { bezAdresov, klyuchiVapid, obrabotchik, prohod, prohodCheki, prohodLidy, prohodPisma, prohodOplata, prohodPochta, prohodReferaly, prohodRoditeli, prohodShkoly, soderzhaniePush } from './notifier.mjs';
import { ADRES_PUSH, b64u, izB64u, otpravitPush, vapidKlyuchi, vapidZagolovok, zashifrovat } from './webpush.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
let n = 0;
const ok = (name, fn) =>
  Promise.resolve()
    .then(fn)
    .then(
      () => {
        n += 1;
      },
      (e) => {
        console.error(`✗ ${name}\n  ${e.stack ?? e}`);
        process.exitCode = 1;
      },
    );

const U = '3f2c1a9e-1111-4222-8333-444455556666';
const HW = '9a8b7c6d-0000-4000-8000-000000000001';
const SAYT = 'https://budetege.ru';
const cfgPisem = { sayt: SAYT, apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' };
const baza = (event, extra = {}) => ({
  id: 7,
  channel: 'pochta',
  event,
  to: 'uchenik@example.test',
  role: event === 'dz_sdano' || event === 'dz_ne_sdali' || event === 'digest' ? 'tutor' : 'student',
  tz: 'Europe/Moscow',
  payload: {},
  homework_id: HW,
  title: 'Логарифмы',
  due_at: '2026-11-25T15:00:00Z',
  otpiska: { u: U, t: 'a'.repeat(32) },
  ...extra,
});

const SOBYTIYA = [
  baza('dz_novoe'),
  baza('dz_izmeneno'),
  baza('dz_vozvrat'),
  baza('dz_kommentariy'),
  baza('dz_napominanie', { payload: { za: 24 } }),
  baza('dz_napominanie', { payload: { za: 3 } }),
  baza('dz_srok', { payload: { pozdno: true } }),
  baza('dz_srok', { payload: { pozdno: false } }),
  baza('dz_sdano', { payload: { pozdno: false }, uchenik_name: 'Аня С.' }),
  baza('dz_sdano', { payload: { pozdno: true } }),
  baza('dz_ne_sdali', { payload: { skolko: 3, vsego: 12 } }),
  baza('digest', {
    homework_id: undefined,
    period: 'day',
    svodka: [
      { id: HW, title: 'Логарифмы', vsego: 12, sdali: 9, novyh: 4 },
      { id: 'x2', title: 'Степени', vsego: 5, sdali: 2, novyh: 1, ne_sdali: 3 },
    ],
  }),
  baza('digest', { homework_id: undefined, period: 'week', svodka: [] }),
];

const dekod = (raw) => {
  const chasti = [...raw.matchAll(/Content-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+?)\r\n--/g)];
  return chasti.map((m) => Buffer.from(m[1].replace(/\r\n/g, ''), 'base64').toString('utf8'));
};

/* ── Письма ─────────────────────────────────────────────────────── */

await ok('адреса совпадают с сайтом', () => {
  const dz2 = fs.readFileSync(path.join(ROOT, 'app/src/lib/dz2/links.ts'), 'utf8');
  const uv = fs.readFileSync(path.join(ROOT, 'app/src/lib/uvedomleniya/links.ts'), 'utf8');
  assert.ok(dz2.includes(`reshat: '${ADRESA.reshat}'`), 'reshat');
  assert.ok(dz2.includes(`itogi: '${ADRESA.itogi}'`), 'itogi');
  assert.ok(dz2.includes(`spisok: '${ADRESA.spisok}'`), 'spisok');
  assert.ok(uv.includes(`nastroyki: '${ADRESA.nastroyki}'`), 'nastroyki');
});

const ROD = /(^|[^а-яё])(сдал|сдала|выдал|выдала|оставил|оставила|изменил|изменила|вернул|вернула|отправил|отправила|получил|получила|прочитал|прочитала|забыл|забыла|успел|успела)([^а-яё]|$)/i;
const MY = /(^|[^а-яё])(мы|нас|нам|наш|наша|наше|наши|нашего|нашей)([^а-яё]|$)/i;

for (const u of SOBYTIYA) {
  const tag = `${u.event} ${JSON.stringify(u.payload)}`;
  await ok(`письмо ${tag}`, () => {
    const p = pismo(u, cfgPisem);
    assert.ok(p, 'письмо собрано');
    const [tekst, html] = dekod(p.raw);
    assert.equal(tekst, p.tekst, 'текст в base64');
    assert.equal(html, p.html, 'HTML в base64');
    const vse = `${p.tema}\n${p.tekst}`;
    assert.doesNotMatch(vse, MY, 'без «мы»');
    assert.doesNotMatch(vse, ROD, 'без рода');
    if (u.event !== 'digest') assert.ok(p.tema.includes('«Логарифмы»'), 'название в кавычках');
    // Ученику — на «ты», учителю — на «вы».
    if (u.role === 'tutor') assert.doesNotMatch(vse, /(^|[^а-яё])(ты|тебе|твой|твоё|проверь|посмотри|сдай)([^а-яё]|$)/i);
    else assert.doesNotMatch(vse, /(^|[^а-яё])(вы|вам|ваш|ваше|проверьте|посмотрите|сдайте)([^а-яё]|$)/i);
    // Ссылка: ученику — в ДЗ, учителю — в итоги, сводка — в список.
    const zhdem =
      u.event === 'digest'
        ? `${SAYT}/kabinet/dz2/`
        : u.role === 'tutor'
          ? `${SAYT}/kabinet/dz2/itogi/?id=${HW}`
          : `${SAYT}/kabinet/domashki/reshat/?id=${HW}`;
    assert.ok(p.tekst.includes(zhdem), `ссылка ${zhdem}`);
    assert.ok(p.html.includes(zhdem), 'ссылка в HTML');
    assert.ok(p.tekst.includes(`${SAYT}/kabinet/uvedomleniya/?vkladka=nastroyki`), 'настройки');
    const otp = `https://api.budetege.ru/otpiska?u=${U}&t=${'a'.repeat(32)}`;
    assert.ok(p.tekst.includes(otp), 'отписка в тексте');
    assert.ok(p.raw.includes(`List-Unsubscribe: <${otp}>`), 'List-Unsubscribe');
    assert.ok(p.raw.includes('List-Unsubscribe-Post: List-Unsubscribe=One-Click'), 'one-click');
    assert.match(p.raw, /^Subject: =\?UTF-8\?B\?/m, 'тема в UTF-8');
    assert.match(p.raw, /^To: <uchenik@example\.test>$/m);
    assert.ok(!p.raw.split('\r\n\r\n')[0].split('\r\n').some((l) => l.length > 998), 'строки заголовков короткие');
  });
}

await ok('тексты событий', () => {
  const t = (u) => soderzhanie(u, SAYT);
  assert.equal(t(SOBYTIYA[0]).tema, 'Новое ДЗ: «Логарифмы»');
  assert.ok(t(SOBYTIYA[0]).abzacy.includes('Срок — 25 ноября, 18:00 (МСК).'));
  assert.equal(t(SOBYTIYA[4]).tema, 'До дедлайна ДЗ «Логарифмы» меньше суток');
  assert.equal(t(SOBYTIYA[5]).tema, 'До дедлайна ДЗ «Логарифмы» меньше 3 часов');
  assert.equal(t(SOBYTIYA[5]).vazhnoe, true);
  assert.match(t(SOBYTIYA[6]).abzacy[0], /с опозданием/);
  assert.match(t(SOBYTIYA[7]).abzacy[0], /приём закрыт/);
  assert.equal(t(SOBYTIYA[8]).tema, 'Аня С.: ДЗ «Логарифмы» сдано');
  assert.equal(t(SOBYTIYA[9]).tema, 'Ученик: ДЗ «Логарифмы» сдано с опозданием');
  assert.equal(t(SOBYTIYA[10]).tema, 'ДЗ «Логарифмы»: не сдали 3 из 12');
  const d = t(SOBYTIYA[11]);
  assert.equal(d.tema, 'Сводка по ДЗ за день');
  assert.equal(d.stroki.length, 2);
  assert.equal(d.stroki[0].tekst, 'сдали 9 из 12, новых сдач — 4');
  assert.equal(d.stroki[1].tekst, 'сдали 2 из 5, новых сдач — 1, после срока не сдали — 3');
  assert.equal(d.stroki[1].vazhnoe, true);
  assert.equal(t(SOBYTIYA[12]).tema, 'Сводка по ДЗ за неделю');
  assert.equal(t(baza('dz_novoe', { title: '' })).tema, 'Новое ДЗ: «Без названия»');
  assert.equal(t(baza('neizvestnoe')), null);
  assert.equal(pismo(baza('neizvestnoe'), cfgPisem), null);
  assert.equal(t(baza('dz_novoe', { due_at: undefined })).abzacy.length, 1, 'без срока — без строки срока');
});

await ok('срок в поясе получателя', () => {
  assert.equal(srok('2026-11-25T15:00:00Z', 'Europe/Moscow'), '25 ноября, 18:00 (МСК)');
  assert.equal(srok('2026-11-25T15:00:00Z', 'Europe/Samara'), '25 ноября, 19:00 (МСК+1)');
  assert.equal(srok('2026-11-25T15:00:00Z', 'Asia/Vladivostok'), '26 ноября, 01:00 (МСК+7)');
  assert.equal(srok('2026-11-25T15:00:00Z', 'Europe/Berlin'), '25 ноября, 16:00 (Europe/Berlin)');
  assert.equal(srok('2026-11-25T15:00:00Z', 'Не/Пояс'), '25 ноября, 18:00 (МСК)');
  assert.equal(srok(null), null);
});

await ok('экранирование и тема', () => {
  const p = pismo(baza('dz_novoe', { title: '<script>alert(1)</script> & "x"' }), cfgPisem);
  assert.ok(!p.html.includes('<script>'), 'тег экранирован');
  assert.ok(p.html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;x&quot;'));
  const z = zagolovok('Новое ДЗ: «Очень длинное название домашнего задания по логарифмам и степеням»');
  for (const l of z.split('\r\n ')) assert.ok(l.length <= 75, `кусок ${l.length}`);
  const sobrano = z
    .split('\r\n ')
    .map((k) => Buffer.from(k.slice(10, -2), 'base64'))
    .reduce((a, b) => Buffer.concat([a, b]));
  assert.equal(sobrano.toString('utf8'), 'Новое ДЗ: «Очень длинное название домашнего задания по логарифмам и степеням»');
  assert.equal(zagolovok('ASCII only'), 'ASCII only');
  const bez = pismo(baza('dz_novoe', { otpiska: undefined }), cfgPisem);
  assert.ok(!bez.raw.includes('List-Unsubscribe'), 'без подписи — без заголовка');
});

await ok('в журнал — без адресов', () => {
  assert.equal(bezAdresov('550 5.1.1 <uchenik@example.test>: user unknown'), '550 5.1.1 <<адрес>>: user unknown');
  assert.equal(bezAdresov('RCPT TO:a.b+c@mail.ru rejected'), 'RCPT TO:<адрес> rejected');
  assert.equal(bezAdresov('x'.repeat(400)).length, 300);
});

/* ── Поддельный SMTP ────────────────────────────────────────────── */

function smtpServer({ starttls = false } = {}) {
  const pisma = [];
  const komandy = [];
  const otkazy = new Map(); // адрес → ответ на RCPT
  const server = net.createServer((s) => {
    s.write('220 fake ESMTP\r\n');
    let buf = '';
    let data = false;
    let tek = null;
    s.on('data', (ch) => {
      buf += ch.toString('utf8');
      for (;;) {
        if (data) {
          const i = buf.indexOf('\r\n.\r\n');
          if (i < 0) return;
          tek.raw = buf.slice(0, i);
          buf = buf.slice(i + 5);
          data = false;
          pisma.push(tek);
          s.write('250 2.0.0 Ok: queued as ABC\r\n');
          continue;
        }
        const i = buf.indexOf('\r\n');
        if (i < 0) return;
        const line = buf.slice(0, i);
        buf = buf.slice(i + 2);
        komandy.push(line);
        if (line.startsWith('EHLO')) {
          s.write(`250-fake\r\n250-PIPELINING\r\n${starttls ? '250-STARTTLS\r\n' : ''}250 AUTH PLAIN\r\n`);
        } else if (line.startsWith('STARTTLS')) {
          s.write('454 TLS not available\r\n');
        } else if (line.startsWith('AUTH PLAIN')) {
          const [, user, pass] = Buffer.from(line.slice(11), 'base64').toString().split('\0');
          s.write(user === 'noreply@budetege.ru' && pass === 'sekret' ? '235 ok\r\n' : '535 5.7.8 bad auth\r\n');
        } else if (line.startsWith('MAIL FROM:')) {
          tek = { from: line.slice(11, -1) };
          s.write('250 ok\r\n');
        } else if (line.startsWith('RCPT TO:')) {
          tek.to = line.slice(9, -1);
          const o = otkazy.get(tek.to);
          if (o === 'obryv') {
            s.destroy();
            return;
          }
          s.write(o ?? '250 ok\r\n');
        } else if (line === 'DATA') {
          data = true;
          s.write('354 go\r\n');
        } else if (line === 'QUIT') {
          s.end('221 bye\r\n');
        } else {
          s.write('500 what\r\n');
        }
      }
    });
    s.on('error', () => {});
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port, pisma, komandy, otkazy })),
  );
}

const fs1 = await smtpServer();
const smtpCfg = { host: '127.0.0.1', port: fs1.port, user: 'noreply@budetege.ru', pass: 'sekret', timeoutMs: 5000 };

await ok('SMTP: письмо доходит, вход PLAIN, точки удваиваются', async () => {
  const otv = await otpravit(smtpCfg, {
    from: 'noreply@budetege.ru',
    to: 'a@example.test',
    raw: 'Subject: t\r\n\r\nстрока\r\n.точка в начале\r\nконец',
  });
  assert.match(otv, /^250 /);
  const p = fs1.pisma.at(-1);
  assert.equal(p.from, 'noreply@budetege.ru');
  assert.equal(p.to, 'a@example.test');
  assert.ok(p.raw.includes('\r\n..точка в начале\r\n'));
  assert.ok(fs1.komandy.some((k) => k.startsWith('AUTH PLAIN')));
});

await ok('SMTP: без входа (Mailpit)', async () => {
  const do_ = fs1.komandy.length;
  await otpravit({ ...smtpCfg, bezVhoda: true }, { from: 'f@x.test', to: 'b@example.test', raw: 'Subject: t\r\n\r\nx' });
  assert.ok(!fs1.komandy.slice(do_).some((k) => k.startsWith('AUTH')));
});

await ok('SMTP: 4xx — временная, 5xx — постоянная, обрыв — временная', async () => {
  fs1.otkazy.set('vremenno@example.test', '450 4.2.1 mailbox busy\r\n');
  fs1.otkazy.set('net@example.test', '550 5.1.1 <net@example.test> user unknown\r\n');
  fs1.otkazy.set('obryv@example.test', 'obryv');
  const lovim = async (to) => {
    try {
      await otpravit(smtpCfg, { from: 'f@x.test', to, raw: 'x' });
    } catch (e) {
      return e;
    }
    throw new Error('ждали ошибку');
  };
  const e1 = await lovim('vremenno@example.test');
  assert.ok(e1 instanceof SmtpError && e1.code === 450 && e1.vremennaya);
  const e2 = await lovim('net@example.test');
  assert.ok(e2 instanceof SmtpError && e2.code === 550 && !e2.vremennaya);
  const e3 = await lovim('obryv@example.test');
  assert.ok(e3 instanceof SmtpError && e3.code === 0 && e3.vremennaya);
  const e4 = await otpravit({ ...smtpCfg, pass: 'nevernyy' }, { from: 'f@x.test', to: 'a@x.test', raw: 'x' }).catch((e) => e);
  assert.ok(e4 instanceof SmtpError && e4.code === 535);
  assert.ok(!e4.message.includes('nevernyy') && !e4.message.includes(Buffer.from('\0noreply@budetege.ru\0nevernyy').toString('base64')), 'пароль не в ошибке');
  const e5 = await otpravit({ ...smtpCfg, port: 1 }, { from: 'f@x.test', to: 'a@x.test', raw: 'x' }).catch((e) => e);
  assert.ok(e5 instanceof SmtpError && e5.vremennaya, 'нет связи — повтор');
});

await ok('SMTP: STARTTLS предложен, но не вышел — ошибка, письмо не уходит открыто', async () => {
  const fs2 = await smtpServer({ starttls: true });
  const e = await otpravit({ ...smtpCfg, port: fs2.port }, { from: 'f@x.test', to: 'a@x.test', raw: 'x' }).catch((x) => x);
  assert.ok(e instanceof SmtpError && e.code === 454);
  assert.equal(fs2.pisma.length, 0);
  fs2.server.close();
});

/* ── Поддельный PostgREST ───────────────────────────────────────── */

function restServer() {
  const vyzovy = [];
  const st = { ochered: [], itogi: [], otpiski: [], klyuch: 'service-key', pushOchered: [], vapid: null, pushRez: [], roditeli: [], roditelItog: [], soglasiya: [], podtverzhdeniya: [], pochtaItog: [], pochtaOk: [], oplata: [], oplataItog: [], cheki: [], chekItog: [], lidy: [], lidItog: [], lidPdf: [], lidOtpiski: [], seriya: [], razovye: [], itogiPisem: [], pismaOtpiski: [], shkZayavki: [], shkPr: [], shkItog: [], ref: [], refItog: [] };
  const server = http.createServer(async (req, res) => {
    let telo = '';
    for await (const ch of req) telo += ch;
    const args = telo === '' ? {} : JSON.parse(telo);
    const imya = req.url.replace('/rpc/', '');
    vyzovy.push({ imya, args, auth: req.headers.authorization });
    const json = (kod, x) => {
      res.writeHead(kod, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(x));
    };
    if (req.headers.authorization !== `Bearer ${st.klyuch}`) return json(401, { message: 'JWT' });
    if (imya === 'notify_tick_pochta') return json(200, { napominaniya: 0, svodki: 1 });
    if (imya === 'notify_zabrat') return json(200, st.ochered.splice(0, args.p_limit));
    if (imya === 'notify_itog') {
      st.itogi.push(args);
      return json(200, args.p_rezultat === 'sent' ? 'sent' : args.p_rezultat === 'povtor' ? 'wait' : 'failed');
    }
    if (imya === 'notify_zabrat_push') return json(200, st.pushOchered.splice(0, args.p_limit));
    if (imya === 'push_vapid') return json(200, st.vapid);
    if (imya === 'push_vapid_sohranit') {
      st.vapid ??= { public: args.p_public, private: args.p_private };
      return json(200, st.vapid);
    }
    if (imya === 'push_rezultat') {
      st.pushRez.push(args);
      return json(200, null);
    }
    if (imya === 'roditel_zabrat') return json(200, st.roditeli.splice(0, args.p_limit));
    if (imya === 'pochta_zabrat') return json(200, st.podtverzhdeniya.splice(0, args.p_limit));
    if (imya === 'lead_seriya_zabrat') {
      st.seriyaArgs?.push(args);
      return json(200, st.seriya.splice(0, args.p_limit));
    }
    if (['oplata_napominaniya2_zabrat', 'probnaya_zabrat', 'konets_zabrat'].includes(imya))
      return json(200, st.razovye.filter((r) => r.ochered === imya).splice(0, args.p_limit));
    if (imya === 'lead_seriya_itog' || imya === 'pisma_razovoe_itog') {
      st.itogiPisem.push({ imya, ...args });
      return json(200, null);
    }
    if (imya === 'pisma_otpiska') {
      if (args.p_t !== 'c'.repeat(32)) return json(400, { code: '23514', message: 'bad_link' });
      st.pismaOtpiski.push(args);
      return json(200, true);
    }
    if (imya === 'shkoly_zayavki_zabrat') return json(200, st.shkZayavki.splice(0, args.p_limit));
    if (imya === 'shkola_priglasheniya_zabrat') return json(200, st.shkPr.splice(0, args.p_limit));
    if (imya === 'shkoly_zayavka_itog' || imya === 'shkola_priglashenie_itog') {
      st.shkItog.push({ imya, ...args });
      return json(200, null);
    }
    if (imya === 'shkoly_ochistit') return json(200, 0);
    if (imya === 'referaly_pisma_zabrat') return json(200, st.ref.splice(0, args.p_limit));
    if (imya === 'referal_pismo_itog') {
      st.refItog.push(args);
      return json(200, null);
    }
    if (imya === 'lead_zabrat') return json(200, st.lidy.splice(0, args.p_limit));
    if (imya === 'lead_itog') {
      st.lidItog.push(args);
      return json(200, null);
    }
    if (imya === 'lead_ochistit') return json(200, 0);
    if (imya === 'lead_pdf') {
      if (args.p_token !== 'e'.repeat(64)) return json(400, { code: '23514', message: 'bad_token: ссылка устарела' });
      st.lidPdf.push(args);
      return json(200, 'uchitel');
    }
    if (imya === 'lead_otpiska') {
      if (args.p_t !== 'f'.repeat(32)) return json(400, { code: '23514', message: 'bad_link' });
      st.lidOtpiski.push(args);
      return json(200, true);
    }
    if (imya === 'oplata_napominaniya_zabrat') return json(200, st.oplata.splice(0, args.p_limit));
    if (imya === 'oplata_cheki_zabrat') return json(200, st.cheki.splice(0, args.p_limit));
    if (imya === 'oplata_chek_itog') {
      st.chekItog.push(args);
      return json(200, null);
    }
    if (imya === 'oplata_napominanie_itog') {
      st.oplataItog.push(args);
      return json(200, null);
    }
    if (imya === 'pochta_itog') {
      st.pochtaItog.push(args);
      return json(200, null);
    }
    if (imya === 'pochta_podtverdit') {
      if (args.p_token !== 'a'.repeat(64)) return json(400, { code: '23514', message: 'bad_token: ссылка устарела' });
      st.pochtaOk.push(args);
      return json(200, 'c1000000-0000-0000-0000-000000000000');
    }
    if (imya === 'roditel_itog') {
      st.roditelItog.push(args);
      return json(200, null);
    }
    if (imya === 'confirm_parent_consent') {
      if (args.p_token !== 'd'.repeat(64)) return json(400, { code: 'P0001', message: 'bad_token: ссылка устарела' });
      st.soglasiya.push(args);
      return json(200, 'c1000000-0000-0000-0000-000000000000');
    }
    if (imya === 'notify_otpiska') {
      if (args.p_t !== 'b'.repeat(32)) return json(400, { code: '23514', message: 'bad_link' });
      st.otpiski.push(args);
      return json(200, true);
    }
    return json(404, { message: 'нет функции' });
  });
  return new Promise((resolve) =>
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port, vyzovy, st })),
  );
}

const rs = await restServer();
const cfg = {
  rest: `http://127.0.0.1:${rs.port}`,
  klyuch: 'service-key',
  sayt: SAYT,
  apiDomain: 'api.budetege.ru',
  from: 'noreply@budetege.ru',
  smtp: smtpCfg,
  intervalMs: 60000,
  pauzaMs: 0,
  pachka: 2,
};

await ok('проход: тик, пачки, итоги', async () => {
  const do_ = fs1.pisma.length;
  rs.st.ochered.push(
    { ...baza('dz_novoe'), id: 1, to: 'u1@example.test' },
    { ...baza('dz_napominanie', { payload: { za: 3 } }), id: 2, to: 'vremenno@example.test' },
    { ...baza('dz_srok', { payload: {} }), id: 3, to: 'net@example.test' },
    { ...baza('dz_sdano', { payload: {} }), id: 4, to: 'u4@example.test' },
    { ...baza('neizvestnoe'), id: 5, to: 'u5@example.test' },
  );
  const it = await prohod(cfg);
  assert.deepEqual(
    { sent: it.sent, povtor: it.povtor, failed: it.failed },
    { sent: 2, povtor: 1, failed: 2 },
  );
  assert.equal(rs.vyzovy[0].imya, 'notify_tick_pochta');
  assert.equal(rs.vyzovy.filter((v) => v.imya === 'notify_zabrat').length, 3, 'пачки по 2: 2+2+1');
  const itogi = Object.fromEntries(rs.st.itogi.map((x) => [x.p_id, x.p_rezultat]));
  assert.deepEqual(itogi, { 1: 'sent', 2: 'povtor', 3: 'failed', 4: 'sent', 5: 'failed' });
  for (const x of rs.st.itogi) assert.ok(!/@/.test(x.p_detail ?? ''), `без адреса: ${x.p_detail}`);
  assert.equal(fs1.pisma.length - do_, 2);
  assert.ok(rs.vyzovy.every((v) => v.auth === 'Bearer service-key'));
});

await ok('проход без почты: тик и push, писем не берёт', async () => {
  const do_ = rs.vyzovy.length;
  rs.st.ochered.push({ ...baza('dz_novoe'), id: 9 });
  const it = await prohod({ ...cfg, smtp: { ...smtpCfg, pass: '', bezVhoda: false }, vapid: { public: 'x', private: 'y' } });
  assert.equal(it.sent, 0);
  assert.deepEqual(rs.vyzovy.slice(do_).map((v) => v.imya), ['notify_tick_pochta', 'notify_zabrat_push']);
  rs.st.ochered.length = 0;
});

await ok('проход: база не ответила — ошибка наружу', async () => {
  // Сбой этапа не роняет остальные: ошибка — в itog.oshibki, проход
  // в целом неудачный (/health), но письма подтверждения успевают уйти.
  const it = await prohod({ ...cfg, klyuch: 'chuzhoy' });
  assert.ok(it.oshibki.some((o) => /тик: .*notify_tick_pochta: 401/.test(o)), it.oshibki.join('; '));
  assert.ok(it.oshibki.length > 1, 'остальные этапы не пробовали');
});


/* ── Push (PR 3г) ──────────────────────────────────────────────── */

await ok('push: шифрование по примеру RFC 8291 (приложение A)', () => {
  const out = zashifrovat(
    'When I grow up, I want to be a watermelon',
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
    'BTBZMqHH6r4Tts7J_aSIgg',
    { salt: 'DGv6ra1nlYgDCS1FRnbzlw', asPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw' },
  );
  assert.equal(
    b64u(out),
    'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
  );
});

/** Сторона браузера: расшифровать aes128gcm своим закрытым ключом. */
function rasshifrovat(telo, ua, authSecret) {
  const salt = telo.subarray(0, 16);
  const idlen = telo[20];
  const asPublic = telo.subarray(21, 21 + idlen);
  const zapis = telo.subarray(21 + idlen);
  const secret = ua.computeSecret(asPublic);
  const h = (s, k, i, l) => Buffer.from(crypto.hkdfSync('sha256', k, s, i, l));
  const ikm = h(authSecret, secret, Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), asPublic]), 32);
  const cek = h(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16);
  const nonce = h(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12);
  const d = crypto.createDecipheriv('aes-128-gcm', cek, nonce);
  d.setAuthTag(zapis.subarray(zapis.length - 16));
  const t = Buffer.concat([d.update(zapis.subarray(0, zapis.length - 16)), d.final()]);
  assert.equal(t[t.length - 1], 2, 'разделитель последней записи');
  return t.subarray(0, t.length - 1).toString('utf8');
}

await ok('push: подпись VAPID проверяется открытым ключом', () => {
  const k = vapidKlyuchi();
  assert.equal(izB64u(k.public).length, 65);
  assert.equal(izB64u(k.private).length, 32);
  const z = vapidZagolovok('https://fcm.googleapis.com/fcm/send/abc', k, 'https://budetege.ru', Date.UTC(2026, 10, 24));
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(z);
  assert.ok(m, z);
  assert.equal(m[4], k.public);
  assert.deepEqual(JSON.parse(izB64u(m[1])), { typ: 'JWT', alg: 'ES256' });
  const claims = JSON.parse(izB64u(m[2]));
  assert.deepEqual(claims, { aud: 'https://fcm.googleapis.com', exp: Date.UTC(2026, 10, 24) / 1000 + 12 * 3600, sub: 'https://budetege.ru' });
  const pub = izB64u(k.public);
  const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64u(pub.subarray(1, 33)), y: b64u(pub.subarray(33)) } });
  assert.ok(crypto.verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key, dsaEncoding: 'ieee-p1363' }, izB64u(m[3])));
});

await ok('push: адреса — только сервисы push (как в базе)', () => {
  for (const a of [
    'https://fcm.googleapis.com/fcm/send/dAbC1:APA91bH-s1-telefon',
    'https://web.push.apple.com/QGwXz_s1-iphone',
    'https://updates.push.services.mozilla.com/wpush/v2/gAAAAA',
    'https://wns2-par02p.notify.windows.com/w/?token=BQYAAA%2b',
  ]) assert.ok(ADRES_PUSH.test(a), a);
  for (const a of [
    'http://fcm.googleapis.com/fcm/send/x1234567890',
    'https://rest:3000/rpc/notify_zabrat',
    'https://evil.example/fcm.googleapis.com/x',
    'https://fcm.googleapis.com.evil.example/x1234',
    'https://x.push.apple.com@evil.example/x1234',
    'https://127.0.0.1/x',
  ]) assert.ok(!ADRES_PUSH.test(a), a);
  // Списки в базе и здесь одинаковые.
  const sql = fs.readFileSync(path.join(ROOT, 'supabase/migrations/20261127120000_uvedomleniya_push.sql'), 'utf8');
  for (const host of [String.raw`fcm\.googleapis\.com`, String.raw`updates\.push\.services\.mozilla\.com`,
    String.raw`push\.services\.mozilla\.com`, String.raw`web\.push\.apple\.com`, String.raw`[a-z0-9-]+\.push\.apple\.com`,
    String.raw`[a-z0-9-]+\.notify\.windows\.com`]) {
    assert.ok(sql.includes(host), `в базе нет ${host}`);
    assert.ok(ADRES_PUSH.source.includes(host.replaceAll('/', '\\/')), `здесь нет ${host}`);
  }
});

await ok('push: содержимое — только тип и ссылка (В-5)', () => {
  assert.deepEqual(soderzhaniePush({ event: 'dz_novoe', homework_id: HW, title: 'Логарифмы' }), {
    t: 'dz_novoe',
    u: `/kabinet/domashki/reshat/?id=${HW}`,
  });
  assert.deepEqual(soderzhaniePush({ event: 'dz_sdano', homework_id: HW, uchenik_name: 'Аня С.' }), {
    t: 'dz_sdano',
    u: `/kabinet/dz2/itogi/?id=${HW}`,
  });
  assert.deepEqual(soderzhaniePush({ event: 'dz_napominanie', homework_id: HW, za: 3 }).za, 3);
  assert.equal(soderzhaniePush({ event: 'dz_srok', homework_id: HW, pozdno: true }).pozdno, true);
  assert.equal(soderzhaniePush({ event: 'dz_ne_sdali' }).u, '/kabinet/uvedomleniya/');
});

// Поддельный сервис push: /ok → 201, /gone → 410, /busy → 429, /bad → 400.
const pushPriem = [];
const ps = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  pushPriem.push({ url: req.url, headers: req.headers, telo: Buffer.concat(chunks) });
  const kod = req.url.startsWith('/ok') ? 201 : req.url.startsWith('/gone') ? 410 : req.url.startsWith('/busy') ? 429 : 400;
  res.writeHead(kod);
  res.end();
});
await new Promise((r) => ps.listen(0, '127.0.0.1', r));
const P = `http://127.0.0.1:${ps.address().port}`;
const brauzer = () => {
  const ua = crypto.createECDH('prime256v1');
  ua.generateKeys();
  const auth = crypto.randomBytes(16);
  return { ua, auth, p256dh: b64u(ua.getPublicKey()), authB: b64u(auth) };
};

await ok('push: доходит, расшифровывается, заголовки', async () => {
  const b = brauzer();
  const k = vapidKlyuchi();
  const r = await otpravitPush(
    { endpoint: `${P}/ok/sekretnyy-put`, p256dh: b.p256dh, auth: b.authB },
    { t: 'dz_novoe', u: '/kabinet/domashki/reshat/?id=1' },
    { vapid: k, sub: 'https://budetege.ru', ttl: 600, urgency: 'high', proverkaAdresa: false },
  );
  assert.equal(r.rez, 'ok');
  assert.ok(!r.detail.includes('sekretnyy'), 'в итоге — путь подписки');
  const p = pushPriem.at(-1);
  assert.equal(p.headers['content-encoding'], 'aes128gcm');
  assert.equal(p.headers.ttl, '600');
  assert.equal(p.headers.urgency, 'high');
  assert.match(p.headers.authorization, /^vapid t=.+, k=/);
  assert.deepEqual(JSON.parse(rasshifrovat(p.telo, b.ua, b.auth)), { t: 'dz_novoe', u: '/kabinet/domashki/reshat/?id=1' });
});

await ok('push: ответы сервиса', async () => {
  const b = brauzer();
  const k = vapidKlyuchi();
  const s = (put) => otpravitPush({ endpoint: `${P}${put}`, p256dh: b.p256dh, auth: b.authB }, { t: 'x', u: '/' },
    { vapid: k, sub: 'https://budetege.ru', proverkaAdresa: false });
  assert.equal((await s('/gone/1')).rez, 'gone');
  assert.equal((await s('/busy/1')).rez, 'povtor');
  assert.equal((await s('/bad/1')).rez, 'failed');
  const net_ = await otpravitPush({ endpoint: 'http://127.0.0.1:1/x', p256dh: b.p256dh, auth: b.authB }, { t: 'x', u: '/' },
    { vapid: k, sub: 'https://budetege.ru', proverkaAdresa: false, timeoutMs: 2000 });
  assert.equal(net_.rez, 'povtor');
  // С проверкой адреса — не сервис push: подписку убрать, никуда не ходить.
  const do_ = pushPriem.length;
  assert.equal((await otpravitPush({ endpoint: `${P}/ok/1`, p256dh: b.p256dh, auth: b.authB }, { t: 'x', u: '/' },
    { vapid: k, sub: 'https://budetege.ru' })).rez, 'gone');
  assert.equal(pushPriem.length, do_);
  // Кривые ключи — подписку убрать.
  assert.equal((await otpravitPush({ endpoint: `${P}/ok/1`, p256dh: 'korotkiy', auth: b.authB }, { t: 'x', u: '/' },
    { vapid: k, sub: 'https://budetege.ru', proverkaAdresa: false })).rez, 'gone');
});

await ok('push: проход — ключи, все устройства, итоги', async () => {
  rs.st.vapid = null;
  const b1 = brauzer();
  const b2 = brauzer();
  const sub = (put, b) => ({ endpoint: `${P}${put}`, p256dh: b.p256dh, auth: b.authB });
  rs.st.pushOchered.push(
    { id: 21, channel: 'push', event: 'dz_novoe', homework_id: HW, ttl: 86400, subs: [sub('/ok/a', b1), sub('/gone/b', b2)] },
    { id: 22, channel: 'push', event: 'dz_napominanie', homework_id: HW, za: 3, ttl: 3000, subs: [sub('/busy/a', b1)] },
    { id: 23, channel: 'push', event: 'dz_sdano', homework_id: HW, ttl: 86400, subs: [sub('/gone/c', b1)] },
  );
  const do_ = pushPriem.length;
  const doItog = rs.st.itogi.length;
  const c = { ...cfg, vapid: undefined, smtp: { ...smtpCfg, pass: '', bezVhoda: false }, proverkaAdresaPush: false };
  const it = await prohod(c);
  assert.deepEqual(it.push, { sent: 1, povtor: 1, failed: 1 });
  assert.ok(rs.st.vapid, 'ключи VAPID не созданы');
  assert.deepEqual(c.vapid, rs.st.vapid, 'взяты не ключи из базы');
  const itogi = Object.fromEntries(rs.st.itogi.slice(doItog).map((x) => [x.p_id, x.p_rezultat]));
  assert.deepEqual(itogi, { 21: 'sent', 22: 'povtor', 23: 'failed' });
  assert.deepEqual(rs.st.pushRez.map((x) => [x.p_endpoint.replace(P, ''), x.p_ok, x.p_gone]), [
    ['/ok/a', true, false], ['/gone/b', false, true], ['/busy/a', false, false], ['/gone/c', false, true],
  ]);
  const prishlo = pushPriem.slice(do_);
  assert.equal(prishlo.length, 4);
  assert.equal(prishlo[0].headers.urgency, 'normal');
  assert.equal(prishlo[2].headers.urgency, 'high', '«за 3 часа» — важное');
  assert.equal(prishlo[2].headers.ttl, '3000');
  assert.deepEqual(JSON.parse(rasshifrovat(prishlo[3].telo, b1.ua, b1.auth)), { t: 'dz_sdano', u: `/kabinet/dz2/itogi/?id=${HW}` });
  for (const x of rs.st.itogi.slice(doItog)) assert.ok(!/\/(ok|gone|busy)\//.test(x.p_detail ?? ''), `путь подписки в журнале: ${x.p_detail}`);
});

await ok('push: ключи из базы не пересоздаются', async () => {
  rs.st.vapid = { public: 'P'.repeat(87), private: 's'.repeat(43) };
  const c = { ...cfg, vapid: undefined };
  assert.deepEqual(await klyuchiVapid(c), rs.st.vapid);
});

ps.close();

/* ── «Отписаться» ──────────────────────────────────────────────── */

const sost = { posledniyUspeh: Date.now() };
const hs = http.createServer(obrabotchik(cfg, sost));
await new Promise((r) => hs.listen(0, '127.0.0.1', r));
const H = `http://127.0.0.1:${hs.address().port}`;

await ok('отписка: GET — страница с кнопкой, ничего не меняет', async () => {
  const r = await fetch(`${H}/otpiska?u=${U}&t=${'b'.repeat(32)}`);
  assert.equal(r.status, 200);
  const t = await r.text();
  assert.ok(t.includes('<form method="post"'));
  assert.ok(t.includes('Отписаться'));
  assert.ok(t.includes('name="viewport"'));
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(rs.st.otpiski.length, 0);
});

await ok('отписка: POST в один клик', async () => {
  const r = await fetch(`${H}/otpiska?u=${U}&t=${'b'.repeat(32)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'List-Unsubscribe=One-Click',
  });
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Письма выключены/);
  assert.deepEqual(rs.st.otpiski, [{ p_user: U, p_t: 'b'.repeat(32) }]);
});

await ok('отписка: чужая подпись и кривые ссылки — 400', async () => {
  const r1 = await fetch(`${H}/otpiska?u=${U}&t=${'c'.repeat(32)}`, { method: 'POST' });
  assert.equal(r1.status, 400);
  assert.match(await r1.text(), /Ссылка не подошла/);
  for (const q of ['', `?u=${U}`, `?u=x&t=${'b'.repeat(32)}`, `?u=${U}&t=<script>`]) {
    const r = await fetch(`${H}/otpiska${q}`);
    assert.equal(r.status, 400, q);
    assert.ok(!(await r.text()).includes('<script>'));
  }
  assert.equal(rs.st.otpiski.length, 1);
  assert.equal((await fetch(`${H}/otpiska?u=${U}&t=${'b'.repeat(32)}`, { method: 'DELETE' })).status, 405);
  assert.equal((await fetch(`${H}/drugoe`)).status, 404);
});

/* ── Письмо родителю ────────────────────────────────────────────── */

await ok('родителю: письмо без рода, со ссылкой на подтверждение и документами', async () => {
  const p = pismoRoditelyu(
    { user_id: U, parent_email: 'mama@example.test', imya: 'Петя <b>', token: 'e'.repeat(64) },
    { sayt: SAYT, apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' },
  );
  assert.match(p.tekst, /зарегистрирован ученик «Петя <b>»/);
  assert.ok(p.html.includes('Петя &lt;b&gt;') && !p.html.includes('Петя <b>'));
  assert.ok(p.tekst.includes(`https://api.budetege.ru/roditel?t=${'e'.repeat(64)}`));
  assert.ok(p.tekst.includes('/soglasie/#variant-b') && p.tekst.includes('/politika/'));
  assert.ok(!/List-Unsubscribe/.test(p.raw));
  assert.match(p.raw, /\r\nTo: <mama@example\.test>\r\n/);
});

await ok('родителю: проход отправляет, кривой адрес — без повтора, временный сбой — повтор', async () => {
  const do_ = fs1.pisma.length;
  rs.st.roditeli.push(
    { user_id: 'a', parent_email: 'mama@example.test', imya: 'Аня', token: 'f'.repeat(64) },
    { user_id: 'b', parent_email: 'ne adres\r\nBcc: x@y.z', imya: 'Боря', token: 'f'.repeat(64) },
  );
  const it = await prohodRoditeli(cfg);
  assert.deepEqual(it, { sent: 1, povtor: 0, failed: 1 });
  assert.equal(fs1.pisma.length, do_ + 1);
  assert.deepEqual(rs.st.roditelItog, [{ p_user: 'b', p_povtor: false }]);
  rs.st.roditeli.push({ user_id: 'c', parent_email: 'mama@example.test', imya: 'Вера', token: 'f'.repeat(64) });
  const sboy = async () => {
    throw new Error('обрыв связи');
  };
  const it2 = await prohodRoditeli(cfg, sboy);
  assert.deepEqual(it2, { sent: 0, povtor: 1, failed: 0 });
  assert.deepEqual(rs.st.roditelItog.at(-1), { p_user: 'c', p_povtor: true });
});

await ok('родителю: GET ничего не меняет, POST записывает согласие с IP', async () => {
  const g = await fetch(`${H}/roditel?t=${'d'.repeat(64)}`);
  assert.equal(g.status, 200);
  assert.match(await g.text(), /Даю согласие/);
  assert.equal(rs.st.soglasiya.length, 0);
  const p = await fetch(`${H}/roditel?t=${'d'.repeat(64)}`, {
    method: 'POST',
    headers: { 'x-forwarded-for': '203.0.113.9' },
  });
  assert.equal(p.status, 200);
  assert.deepEqual(rs.st.soglasiya, [{ p_token: 'd'.repeat(64), p_ip: '203.0.113.9' }]);
  const chuzhoy = await fetch(`${H}/roditel?t=${'9'.repeat(64)}`, { method: 'POST' });
  assert.equal(chuzhoy.status, 400);
  for (const q of ['', '?t=short', `?t=${'d'.repeat(63)}<`]) {
    const r = await fetch(`${H}/roditel${q}`);
    assert.equal(r.status, 400, q);
  }
});

/* ── «Подтвердите почту» (…_registraciya.sql) ───────────────────── */

await ok('подтверждение: письмо со ссылкой, без отписки и без «мы»', async () => {
  const p = pismoPochta(
    { user_id: U, email: 'masha@example.test', token: 'a'.repeat(64) },
    { sayt: SAYT, apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' },
  );
  assert.ok(p.tekst.includes(`https://api.budetege.ru/pochta/podtverdit?t=${'a'.repeat(64)}`));
  assert.match(p.raw, /\r\nTo: <masha@example\.test>\r\n/);
  assert.ok(!/List-Unsubscribe/.test(p.raw));
  assert.ok(!/(^|[^а-яё])(мы|наш[а-яё]*)([^а-яё]|$)/i.test(p.tekst), 'в письме «мы»');
});

await ok('подтверждение: проход отправляет, кривой адрес — без повтора', async () => {
  const do_ = fs1.pisma.length;
  rs.st.podtverzhdeniya.push(
    { user_id: 'a', email: 'masha@example.test', token: 'a'.repeat(64) },
    { user_id: 'b', email: 'ne adres\r\nBcc: x@y.z', token: 'a'.repeat(64) },
  );
  const it = await prohodPochta(cfg);
  assert.deepEqual(it, { sent: 1, povtor: 0, failed: 1 });
  assert.equal(fs1.pisma.length, do_ + 1);
  assert.deepEqual(rs.st.pochtaItog, [{ p_user: 'b', p_povtor: false }]);
});

await ok('подтверждение: код из 6 цифр — в письме рядом со ссылкой', () => {
  const k = { sayt: 'https://budetege.ru', apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' };
  const r = { user_id: U, email: 'masha@example.test', token: 'c'.repeat(64) };
  const sKodom = dekod(pismoPochta({ ...r, kod: '042517' }, k).raw).join('\n');
  assert.match(sKodom, /код 042517/);
  assert.match(sKodom, /pochta\/podtverdit\?t=c{64}/);
  // Старая база без кода — письмо прежнее, без пустого «код».
  const bezKoda = dekod(pismoPochta(r, k).raw).join('\n');
  assert.doesNotMatch(bezKoda, /код\s/);
  assert.match(bezKoda, /действует 7 дней/);
});

await ok('подтверждение: GET ничего не меняет, POST подтверждает, чужая ссылка — 400', async () => {
  const g = await fetch(`${H}/pochta/podtverdit?t=${'a'.repeat(64)}`);
  assert.equal(g.status, 200);
  assert.match(await g.text(), /Подтвердить почту/);
  assert.equal(rs.st.pochtaOk.length, 0);
  // После подтверждения — сразу на сайт, в кабинет.
  const p = await fetch(`${H}/pochta/podtverdit?t=${'a'.repeat(64)}`, {
    method: 'POST',
    redirect: 'manual',
  });
  assert.equal(p.status, 303);
  assert.match(p.headers.get('location') ?? '', /\/kabinet\/\?pochta=podtverzhdena$/);
  assert.deepEqual(rs.st.pochtaOk, [{ p_token: 'a'.repeat(64) }]);
  assert.equal((await fetch(`${H}/pochta/podtverdit?t=${'9'.repeat(64)}`, { method: 'POST' })).status, 400);
  for (const q of ['', '?t=short', `?t=${'a'.repeat(63)}<`]) {
    assert.equal((await fetch(`${H}/pochta/podtverdit${q}`)).status, 400, q);
  }
});

/* ── «Оплата не завершена» (…_oplata_napominanie.sql) ─────────────── */

await ok('брошенная оплата: тариф, сумма, ссылка с метками, возврат как в оферте, без «мы»', async () => {
  const p = pismoOplata(
    { inv: 42, user_id: U, email: 'masha@example.test', tarif: 'uchenik', srok: 'ege', summa: 3490 },
    { sayt: 'https://budetege.ru', apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' },
  );
  assert.ok(p.tekst.includes('«Ученик», до ЕГЭ — 3\u00a0490 ₽'), p.tekst);
  assert.ok(
    p.tekst.includes(
      'https://budetege.ru/oplata/?srok=ege&utm_source=email&utm_medium=napominanie&utm_campaign=oplata-1ch',
    ),
  );
  assert.ok(p.tekst.includes('Возврат 100% стоимости в течение 7 календарных дней'));
  assert.match(p.raw, /\r\nTo: <masha@example\.test>\r\n/);
  assert.ok(!/(^|[^а-яё])(мы|наш[а-яё]*)([^а-яё]|$)/i.test(p.tekst), 'в письме «мы»');
});

await ok('брошенная оплата: проход отправляет, кривой адрес — без повтора', async () => {
  const do_ = fs1.pisma.length;
  rs.st.oplata.push(
    { inv: 1, user_id: 'a', email: 'masha@example.test', tarif: 'repetitor', srok: 'd30', summa: 890 },
    { inv: 2, user_id: 'b', email: 'ne adres\r\nBcc: x@y.z', tarif: 'uchenik', srok: 'd30', summa: 890 },
  );
  const it = await prohodOplata(cfg);
  assert.deepEqual(it, { sent: 1, povtor: 0, failed: 1 });
  assert.equal(fs1.pisma.length, do_ + 1);
  assert.deepEqual(rs.st.oplataItog, []);
});

/* ── «Оплата получена» (…_promokody.sql) ──────────────────────── */

await ok('оплата получена: сумма, скидка по коду, срок, счёт, чек от Robokassa, без «мы»', async () => {
  const r = {
    inv: 42, user_id: U, email: 'masha@example.test', tarif: 'uchenik', srok: 'd30', summa: 590, bez: 890,
    promokod: 'ZIMA', oplachen_at: '2026-12-03T11:05:00Z', konets: '2027-01-02T11:05:00Z',
  };
  const p = pismoChek(r, cfgPisem);
  assert.ok(p.tekst.includes('Тариф «Ученик», 30 дней: 590 ₽ вместо 890 ₽ — по промокоду ZIMA.'), p.tekst);
  assert.ok(p.tekst.includes('Доступ действует до 2 января 2027 включительно.'), p.tekst);
  // «До ЕГЭ»: конец — начало 1 июля, в письме последний день — 30 июня, как на сайте.
  const ege = pismoChek({ ...r, srok: 'ege', konets: '2027-06-30T21:00:00Z' }, cfgPisem);
  assert.ok(ege.tekst.includes('Доступ действует до 30 июня 2027 включительно.'), ege.tekst);
  assert.ok(p.tekst.includes('Счёт № 42, оплачен 3 декабря 2026, 14:05 (МСК).'), p.tekst);
  assert.ok(p.tekst.includes('Кассовый чек придёт отдельным письмом от Robokassa.'));
  assert.ok(p.tekst.includes('Возврат 100% стоимости в течение 7 календарных дней'));
  assert.ok(p.tekst.includes('https://budetege.ru/kabinet/'));
  assert.match(p.raw, /Subject: /);
  assert.ok(!/(^|[^а-яё])(мы|наш[а-яё]*)([^а-яё]|$)/i.test(p.tekst), 'в письме «мы»');
  // Без кода — без «вместо»; учителю — кнопка «Собрать вариант».
  const u = pismoChek({ ...r, tarif: 'repetitor', srok: 'ege', summa: 3490, bez: null, promokod: null }, cfgPisem);
  assert.ok(u.tekst.includes('Тариф «Учитель», до ЕГЭ: 3\u00a0490 ₽.'), u.tekst);
  assert.ok(!u.tekst.includes('вместо'));
  assert.ok(u.tekst.includes('https://budetege.ru/variant/'));
});

await ok('оплата получена: проход отправляет, сбой почты — повтор, кривой адрес — без повтора', async () => {
  const do_ = fs1.pisma.length;
  rs.st.cheki.push(
    { inv: 1, user_id: 'a', email: 'masha@example.test', tarif: 'repetitor', srok: 'd30', summa: 890 },
    { inv: 2, user_id: 'b', email: 'ne adres\r\nBcc: x@y.z', tarif: 'uchenik', srok: 'd30', summa: 890 },
  );
  const it = await prohodCheki(cfg);
  assert.deepEqual(it, { sent: 1, povtor: 0, failed: 1 });
  assert.equal(fs1.pisma.length, do_ + 1);
  assert.deepEqual(rs.st.chekItog, []);
  rs.st.cheki.push({ inv: 3, user_id: 'c', email: 'masha@example.test', tarif: 'uchenik', srok: 'd30', summa: 890 });
  const sboy = async () => {
    throw new Error('сеть упала');
  };
  const it2 = await prohodCheki(cfg, sboy);
  assert.deepEqual(it2, { sent: 0, povtor: 1, failed: 0 });
  assert.deepEqual(rs.st.chekItog, [{ p_inv: 3, p_povtor: true }]);
});

/* ── Лид-магнит (…_lidy.sql) ───────────────────────────────────── */

await ok('лид-магнит: ссылка на PDF, Telegram, отписка в один клик, без «мы»', async () => {
  const cfgP = { sayt: 'https://budetege.ru', apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' };
  const r = { id: 5, email: 'masha@example.test', rol: 'uchitel', token: 'e'.repeat(64), otpiska_t: 'f'.repeat(32) };
  const p = pismoLid(r, cfgP);
  assert.ok(p.tekst.includes(`https://api.budetege.ru/lead/pdf?t=${'e'.repeat(64)}`));
  assert.ok(p.tekst.includes('https://t.me/budet_na_ege_math'));
  assert.ok(p.tekst.includes('Собрать вариант'), 'учителю — про «Собрать вариант»');
  assert.ok(!pismoLid({ ...r, rol: 'uchenik' }, cfgP).tekst.includes('Собрать вариант'));
  const otp = `https://api.budetege.ru/lead/otpiska?i=5&t=${'f'.repeat(32)}`;
  assert.ok(p.raw.includes(`List-Unsubscribe: <${otp}>`));
  assert.ok(p.raw.includes('List-Unsubscribe-Post: List-Unsubscribe=One-Click'));
  assert.ok(p.html.includes('Отписаться от писем'));
  assert.ok(!/Content-Disposition: attachment/i.test(p.raw), 'файл не вложением');
  assert.ok(!/(^|[^а-яё])(мы|наш[а-яё]*)([^а-яё]|$)/i.test(p.tekst), 'в письме «мы»');
});

await ok('лид-магнит: проход отправляет, кривой адрес — без повтора', async () => {
  const do_ = fs1.pisma.length;
  rs.st.lidy.push(
    { id: 1, email: 'masha@example.test', rol: 'uchenik', token: 'e'.repeat(64), otpiska_t: 'f'.repeat(32) },
    { id: 2, email: 'ne adres\r\nBcc: x@y.z', rol: 'uchenik', token: 'e'.repeat(64), otpiska_t: 'f'.repeat(32) },
  );
  const it = await prohodLidy(cfg);
  assert.deepEqual(it, { sent: 1, povtor: 0, failed: 1, udaleno: 0 });
  assert.equal(fs1.pisma.length, do_ + 1);
  assert.deepEqual(rs.st.lidItog, [{ p_id: 2, p_povtor: false }]);
});

/* ── Школы (…_shkoly.sql) ───────────────────────────────────────── */

await ok('школы: адреса писем совпадают с сайтом', () => {
  const l = fs.readFileSync(path.join(ROOT, 'app/src/lib/shkoly/links.ts'), 'utf8');
  assert.ok(l.includes(`vstupit: '${SHKOLY_ADRESA.vstupit}'`), 'vstupit');
  assert.ok(l.includes(`admin: '${SHKOLY_ADRESA.admin}'`), 'admin');
});

const ZAYAVKA = {
  id: 3, shkola: 'Лицей № 2', dolzhnost: 'Завуч', imya: 'Анна', email: 'zavuch@example.test',
  telefon: null, kommentariy: 'Две параллели', utm_source: 'vk', created_at: '2026-12-04T10:00:00Z',
  komu: ['owner@example.test', 'vtoroy@example.test'],
};
const PRIGL = {
  id: '9a8b7c6d-0000-4000-8000-0000000000aa', email: 'uchitel@example.test', rol: 'uchitel',
  kod: 'a'.repeat(64), shkola: 'Лицей № 2', kto: 'Анна Завуч', expires_at: '2026-12-18T10:00:00Z',
};

await ok('школы: письмо о заявке — все поля, кнопка к заявкам; приглашение — ссылка с кодом, без «мы»', () => {
  const z = pismoShkolaZayavka(ZAYAVKA, cfgPisem, 'owner@example.test');
  assert.ok(z.raw.includes('To: <owner@example.test>'));
  for (const t of ['Лицей № 2', 'Завуч', 'Анна', 'zavuch@example.test', 'Телефон: —', 'Две параллели', 'Источник: vk'])
    assert.ok(z.tekst.includes(t), t);
  assert.ok(z.tekst.includes(`${SAYT}${SHKOLY_ADRESA.admin}`));
  const u = pismoShkolaPriglashenie(PRIGL, cfgPisem);
  assert.ok(u.tekst.includes(`${SAYT}${SHKOLY_ADRESA.vstupit}?k=${'a'.repeat(64)}`));
  assert.ok(u.tekst.includes('Анна Завуч приглашает'));
  assert.ok(u.tekst.includes('18 декабря 2026'), 'срок ссылки');
  assert.ok(!/(^|[^а-яё])(мы|наш[а-яё]*)([^а-яё]|$)/i.test(u.tekst), 'в письме «мы»');
  const a = pismoShkolaPriglashenie({ ...PRIGL, rol: 'admin' }, cfgPisem);
  assert.ok(a.tekst.includes('вы — администратор'), 'завучу — про администратора');
  assert.ok(a.tekst.includes('без ответов и имён учеников'));
  // Название школы в HTML экранируется.
  assert.ok(!pismoShkolaPriglashenie({ ...PRIGL, shkola: '<b>x</b>' }, cfgPisem).html.includes('<b>x</b>'));
});

await ok('школы: проход — письма всем администраторам, сбои с повтором и без', async () => {
  const do_ = fs1.pisma.length;
  rs.st.shkZayavki.push(
    ZAYAVKA,
    // Временный сбой у одного и кривой адрес у другого — повтор.
    { ...ZAYAVKA, id: 4, komu: ['vremenno@example.test', 'ne adres'] },
  );
  fs1.otkazy.set('net@example.test', '550 5.1.1 <net@example.test> user unknown\r\n');
  rs.st.shkPr.push(PRIGL, { ...PRIGL, id: 'p2', email: 'net@example.test' });
  const it = await prohodShkoly(cfg);
  assert.deepEqual(it, { zayavki: 1, priglasheniya: 1, povtor: 1, failed: 1, udaleno: 0 });
  assert.equal(fs1.pisma.length - do_, 3, 'двум администраторам и одно приглашение');
  assert.deepEqual(rs.st.shkItog, [
    { imya: 'shkoly_zayavka_itog', p_id: 4, p_povtor: true },
    { imya: 'shkola_priglashenie_itog', p_id: 'p2', p_povtor: false },
  ]);
});

/* ── Рекомендации (…_referaly.sql) ──────────────────────────────── */

const REF = {
  priglashennyy: 'c1000000-0000-0000-0000-000000000000', email: 'katya@example.test', imya: 'Катя',
  dney: 14, dostup_do: '2027-01-17T21:00:00Z',
};

await ok('рекомендации: письмо — сколько дней и до какого дня, кнопка в кабинет, без «мы»', () => {
  const p = pismoReferal(REF, cfgPisem);
  assert.ok(p.raw.includes('To: <katya@example.test>'));
  assert.ok(p.tekst.includes('Катя'));
  assert.ok(p.tekst.includes('добавлено 14 дней'));
  assert.ok(p.tekst.includes('17 января 2027'), 'до какого дня');
  assert.ok(p.tekst.includes(`${SAYT}${REFERALY_ADRESA.kabinet}`));
  assert.ok(!/(^|[^а-яё])(мы|наш[а-яё]*)([^а-яё]|$)/i.test(p.tekst), 'в письме «мы»');
  assert.ok(!pismoReferal({ ...REF, imya: '<b>x</b>' }, cfgPisem).html.includes('<b>x</b>'));
  const l = fs.readFileSync(path.join(ROOT, 'app/src/lib/referaly/links.ts'), 'utf8');
  assert.ok(l.includes(`kabinet: '${REFERALY_ADRESA.kabinet}'`), 'адрес кабинета совпадает с сайтом');
});

await ok('рекомендации: проход — письмо и отказ почты без повтора', async () => {
  const do_ = fs1.pisma.length;
  fs1.otkazy.set('net@example.test', '550 5.1.1 <net@example.test> user unknown\r\n');
  rs.st.ref.push(REF, { ...REF, priglashennyy: 'p2', email: 'net@example.test' });
  const it = await prohodReferaly(cfg);
  assert.deepEqual(it, { sent: 1, povtor: 0, failed: 1 });
  assert.equal(fs1.pisma.length - do_, 1);
  assert.deepEqual(rs.st.refItog, [
    { p_priglashennyy: 'p2', p_povtor: false },
  ]);
});

await ok('лид-магнит: ссылка ведёт на файл, чужая — страница «устарела»', async () => {
  const r = await fetch(`${H}/lead/pdf?t=${'e'.repeat(64)}`, { redirect: 'manual' });
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), `${cfg.sayt}${LID_PDF}`);
  assert.deepEqual(rs.st.lidPdf, [{ p_token: 'e'.repeat(64) }]);
  for (const q of [`?t=${'9'.repeat(64)}`, '?t=short', '']) {
    const b = await fetch(`${H}/lead/pdf${q}`, { redirect: 'manual' });
    assert.equal(b.status, 400, q);
    assert.match(await b.text(), /Ссылка устарела/);
  }
});

await ok('лид-магнит: отписка — GET только страница, POST отписывает', async () => {
  const q = `?i=5&t=${'f'.repeat(32)}`;
  const g = await fetch(`${H}/lead/otpiska${q}`);
  assert.equal(g.status, 200);
  assert.match(await g.text(), /Отписаться/);
  assert.equal(rs.st.lidOtpiski.length, 0);
  const p = await fetch(`${H}/lead/otpiska${q}`, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
  assert.equal(p.status, 200);
  assert.deepEqual(rs.st.lidOtpiski, [{ p_id: 5, p_t: 'f'.repeat(32) }]);
  assert.equal((await fetch(`${H}/lead/otpiska?i=5&t=${'0'.repeat(32)}`, { method: 'POST' })).status, 400);
  assert.equal((await fetch(`${H}/lead/otpiska?i=x&t=${'f'.repeat(32)}`)).status, 400);
  assert.equal((await fetch(`${H}/lead/drugoe`)).status, 404);
});

/* ── Письма по расписанию (…_pisma.sql) ─────────────────────────── */

const MY_PISMA = /(^|[^а-яё])(мы|нас|наш[а-яё]*)([^а-яё]|$)/i;
const cfgS = { sayt: 'https://budetege.ru', apiDomain: 'api.budetege.ru', from: 'noreply@budetege.ru' };

await ok('цепочка: письма 2–4 — тема, одна кнопка с метками, отписка, без «мы»; неготовое не уходит', async () => {
  const temy = new Set();
  for (const n of [1, 2, 3, 4]) assert.ok(PRIVETSTVIE[n], `нет шаблона письма ${n}`);
  assert.equal(PRIVETSTVIE[1].gotovo, true, 'письмо 1 (вариант) должно быть готово всегда');
  for (let n = 2; n <= 4; n++) {
    for (const rol of ['uchitel', 'uchenik']) {
      const p = pismoSerii({ id: 5, email: 'a@b.ru', rol, nomer: n, otpiska_t: 'f'.repeat(32) }, cfgS);
      if (PRIVETSTVIE[n].gotovo !== true) {
        assert.equal(p, null, `письмо ${n} без текста ушло бы`);
        continue;
      }
      assert.ok(p, `письмо ${n} пустое`);
      temy.add(p.tema);
      const knopki = p.html.match(/display:inline-block;padding:12px 22px/g) ?? [];
      assert.equal(knopki.length, 1, `письмо ${n}: кнопок ${knopki.length}`);
      assert.match(p.tekst, new RegExp(`utm_source=email&utm_medium=seriya&utm_campaign=${n}&utm_content=knopka`));
      assert.ok(p.raw.includes(`List-Unsubscribe: <https://api.budetege.ru/lead/otpiska?i=5&t=${'f'.repeat(32)}>`));
      assert.ok(p.raw.includes('List-Unsubscribe-Post: List-Unsubscribe=One-Click'));
      assert.ok(!MY_PISMA.test(p.tekst), `письмо ${n} (${rol}): «мы»`);
      assert.ok(!/\[Здесь будет/.test(p.tekst), `письмо ${n}: заглушка вместо текста`);
    }
  }
  assert.equal(pismoSerii({ id: 5, email: 'a@b.ru', rol: 'uchitel', nomer: 5, otpiska_t: 'f'.repeat(32) }, cfgS), null);
  // Готовность подряд: неготовое письмо останавливает всё, что после него.
  assert.equal(gotovoDo({ 1: { gotovo: true }, 2: { gotovo: true }, 3: { gotovo: false }, 4: { gotovo: true } }), 2);
  assert.equal(gotovoDo({ 1: { gotovo: true }, 2: { gotovo: true }, 3: { gotovo: true }, 4: { gotovo: true } }), 4);
  if (PRIVETSTVIE[4].gotovo) {
    const p4 = pismoSerii({ id: 5, email: 'a@b.ru', rol: 'uchitel', nomer: 4, otpiska_t: 'f'.repeat(32) }, cfgS);
    assert.ok(p4.tekst.includes('Возврат 100% стоимости в течение 7 календарных дней'), 'в письме 4 нет возврата');
    assert.ok(p4.tekst.includes('/tarify/?'), 'письмо 4 — не на тарифы');
  }
});

await ok('цепочка: рассыльщик сообщает базе, до какого письма готовы тексты', async () => {
  rs.st.seriyaArgs = [];
  await prohodPisma(cfg);
  assert.ok(rs.st.seriyaArgs.length > 0, 'lead_seriya_zabrat не вызвана');
  assert.equal(rs.st.seriyaArgs.at(-1).p_do, gotovoDo());
});

await ok('разовые письма: чекаут через сутки, пробная, конец тарифа', async () => {
  const otp = pismaOtpiskaHref('api.budetege.ru', 'Masha@x.ru', 'c'.repeat(32));
  assert.equal(otp, `https://api.budetege.ru/pisma/otpiska?e=Masha%40x.ru&t=${'c'.repeat(32)}`);
  const c = pismoChekaut24(
    { inv: 7, email: 'Masha@x.ru', tarif: 'repetitor', srok: 'ege', summa: 3490, podpis: 'c'.repeat(32) },
    cfgS,
  );
  assert.ok(c.tekst.includes('«Учитель», до ЕГЭ — 3\u00a0490 ₽'), c.tekst);
  assert.ok(c.tekst.includes('/oplata/?srok=ege&utm_source=email&utm_medium=napominanie&utm_campaign=oplata-24ch'));
  assert.ok(c.tekst.includes('Возврат 100% стоимости в течение 7 календарных дней'));
  assert.ok(c.raw.includes(`List-Unsubscribe: <${otp}>`));
  const pr = pismoProbnaya({ user_id: 'u', email: 'Masha@x.ru', rol: 'uchitel', nomer: '7', podpis: 'c'.repeat(32) }, cfgS);
  assert.ok(pr.tekst.includes('генератор №7'));
  assert.ok(pr.tekst.includes('utm_campaign=probnaya'));
  assert.ok(pr.tekst.includes('№1, 3, 4 и 10'));
  const k = pismoKonets(
    { dostup_id: 3, user_id: 'u', email: 'Masha@x.ru', tarif: 'uchenik', konets: '2026-12-10T21:00:00Z', podpis: 'c'.repeat(32) },
    cfgS,
  );
  assert.ok(k.tekst.includes('до 10 декабря включительно'), k.tekst);
  assert.ok(k.tekst.includes('utm_campaign=konets-3d'));
  for (const p of [c, pr, k]) assert.ok(!MY_PISMA.test(p.tekst), `«мы» в «${p.tema}»`);
});

await ok('письма по расписанию: проход по очередям, сбой — назад в очередь', async () => {
  const do_ = fs1.pisma.length;
  rs.st.seriya.push(
    { id: 1, email: 'masha@example.test', rol: 'uchitel', nomer: 2, otpiska_t: 'f'.repeat(32) },
    { id: 2, email: 'ne adres', rol: 'uchitel', nomer: 4, otpiska_t: 'f'.repeat(32) },
  );
  rs.st.razovye.push(
    { ochered: 'konets_zabrat', dostup_id: 9, user_id: 'u', email: 'masha@example.test', tarif: 'uchenik',
      konets: new Date(Date.now() + 3 * 864e5).toISOString(), podpis: 'c'.repeat(32) },
  );
  const it = await prohodPisma(cfg);
  assert.deepEqual(it.seriya, { sent: 1, povtor: 0, failed: 1 });
  assert.deepEqual(it.konets3, { sent: 1, povtor: 0, failed: 0 });
  assert.deepEqual(it.chekaut24, { sent: 0, povtor: 0, failed: 0 });
  assert.equal(fs1.pisma.length, do_ + 2);
  // Кривой адрес — без повтора (письмо не вернулось в очередь).
  assert.deepEqual(rs.st.itogiPisem, []);
});

await ok('отписка от писем аккаунта: GET — страница, POST — отписка', async () => {
  const q = `?e=${encodeURIComponent('masha@x.ru')}&t=${'c'.repeat(32)}`;
  const g = await fetch(`${H}/pisma/otpiska${q}`);
  assert.equal(g.status, 200);
  assert.match(await g.text(), /Отписаться/);
  assert.equal(rs.st.pismaOtpiski.length, 0);
  const p = await fetch(`${H}/pisma/otpiska${q}`, { method: 'POST', body: 'List-Unsubscribe=One-Click' });
  assert.equal(p.status, 200);
  assert.deepEqual(rs.st.pismaOtpiski, [{ p_email: 'masha@x.ru', p_t: 'c'.repeat(32) }]);
  assert.equal((await fetch(`${H}/pisma/otpiska?e=masha%40x.ru&t=${'0'.repeat(32)}`, { method: 'POST' })).status, 400);
  assert.equal((await fetch(`${H}/pisma/otpiska?e=ne-adres&t=${'c'.repeat(32)}`)).status, 400);
});

await ok('здоровье', async () => {
  assert.equal((await fetch(`${H}/health`)).status, 200);
  sost.posledniyUspeh = Date.now() - 10 * 60000;
  assert.equal((await fetch(`${H}/health`)).status, 503);
});

hs.close();
rs.server.close();
fs1.server.close();

if (process.exitCode) {
  console.error('Рассыльщик: есть ошибки.');
} else {
  console.log(`Рассыльщик: все проверки прошли (${n}).`);
}
