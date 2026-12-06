/**
 * Письма уведомлений (docs/kabinet-uvedomleniya.md, PR 3в). Строка очереди
 * из notify_zabrat → тема, текст и HTML → готовое письмо MIME.
 *
 * Правила текстов те же, что у колокольчика (app/src/lib/uvedomleniya/model.ts):
 * ученику — на «ты», учителю — на «вы», без «мы» и без рода («сдано», а
 * не «сдал»). Текста ДЗ и комментариев в письме нет — только название,
 * срок и ссылка (минимум данных, В-12).
 *
 * Адреса страниц повторяют app/src/lib/dz2/links.ts и
 * app/src/lib/uvedomleniya/links.ts; совпадение проверяет check.mjs.
 */

import { nomerEge } from './nomera.mjs';
import { PRIVETSTVIE } from './privetstvie.mjs';
import crypto from 'node:crypto';

export const ADRESA = {
  reshat: '/kabinet/domashki/reshat/',
  itogi: '/kabinet/dz2/itogi/',
  spisok: '/kabinet/dz2/',
  nastroyki: '/kabinet/uvedomleniya/?vkladka=nastroyki',
  kabinet: '/kabinet/',
};

export const SAYT = 'Будет на ЕГЭ';

const CVET = { siniy: '#1f5fd0', oranzhevyy: '#e07a2f', tekst: '#1c2233', seryy: '#5b6478', fon: '#eef3fb' };

const POYAS = {
  'Europe/Kaliningrad': 'МСК−1',
  'Europe/Moscow': 'МСК',
  'Europe/Samara': 'МСК+1',
  'Asia/Yekaterinburg': 'МСК+2',
  'Asia/Omsk': 'МСК+3',
  'Asia/Novosibirsk': 'МСК+4',
  'Asia/Krasnoyarsk': 'МСК+4',
  'Asia/Irkutsk': 'МСК+5',
  'Asia/Yakutsk': 'МСК+6',
  'Asia/Vladivostok': 'МСК+7',
  'Asia/Magadan': 'МСК+8',
  'Asia/Kamchatka': 'МСК+9',
};

/** «25 ноября, 18:00 (МСК)» — в поясе получателя. */
export function srok(iso, tz = 'Europe/Moscow') {
  if (!iso) return null;
  let zona = tz;
  try {
    new Intl.DateTimeFormat('ru-RU', { timeZone: zona });
  } catch {
    zona = 'Europe/Moscow';
  }
  const d = new Date(iso);
  const den = d.toLocaleDateString('ru-RU', { timeZone: zona, day: 'numeric', month: 'long' });
  const vremya = d.toLocaleTimeString('ru-RU', { timeZone: zona, hour: '2-digit', minute: '2-digit' });
  return `${den}, ${vremya} (${POYAS[zona] ?? zona})`;
}

const imya = (t) => `«${t === undefined || t === null || t === '' ? 'Без названия' : t}»`;

export const ekran = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Содержание письма без оформления: тема, абзацы, кнопка, важное ли.
 * `u` — строка notify_zabrat.
 */
export function soderzhanie(u, sayt) {
  const dz = imya(u.title);
  const p = u.payload ?? {};
  const s = srok(u.due_at, u.tz);
  const id = u.homework_id === undefined ? null : encodeURIComponent(u.homework_id);
  const vDz = id === null ? null : { tekst: 'Открыть ДЗ', href: `${sayt}${ADRESA.reshat}?id=${id}` };
  const vItogi = id === null ? null : { tekst: 'Открыть итоги', href: `${sayt}${ADRESA.itogi}?id=${id}` };
  const srokAbz = s === null ? [] : [`Срок — ${s}.`];
  switch (u.event) {
    case 'dz_novoe':
      return { tema: `Новое ДЗ: ${dz}`, abzacy: [`Новое ДЗ ${dz}.`, ...srokAbz], knopka: vDz };
    case 'dz_izmeneno':
      return {
        tema: `ДЗ ${dz} изменено`,
        abzacy: [`В ДЗ ${dz} поменялись условия или срок — проверь перед сдачей.`, ...srokAbz],
        knopka: vDz,
      };
    case 'dz_vozvrat':
      return {
        tema: `ДЗ ${dz} вернули на доработку`,
        abzacy: [`ДЗ ${dz} вернули на доработку. Посмотри комментарии учителя и сдай ещё раз.`, ...srokAbz],
        knopka: vDz,
        vazhnoe: true,
      };
    case 'dz_kommentariy':
      return {
        tema: `Комментарий учителя к ДЗ ${dz}`,
        abzacy: [`К ДЗ ${dz} есть новый комментарий учителя. Прочитать его можно в ДЗ.`],
        knopka: vDz,
      };
    case 'dz_napominanie': {
      const za = p.za === 3 ? 'меньше 3 часов' : 'меньше суток';
      return {
        tema: `До дедлайна ДЗ ${dz} ${za}`,
        abzacy: [`До дедлайна ДЗ ${dz} ${za}, а ДЗ ещё не сдано.`, ...srokAbz],
        knopka: vDz,
        vazhnoe: p.za === 3,
      };
    }
    case 'dz_srok':
      return p.pozdno === true
        ? {
            tema: `Срок ДЗ ${dz} прошёл`,
            abzacy: [`Срок ДЗ ${dz} прошёл, но сдать ещё можно — с опозданием.`],
            knopka: vDz,
            vazhnoe: true,
          }
        : {
            tema: `Срок ДЗ ${dz} прошёл`,
            abzacy: [`Срок ДЗ ${dz} прошёл, приём закрыт. Решения и разборы остаются в ДЗ.`],
            knopka: vDz,
            vazhnoe: true,
          };
    case 'dz_sdano': {
      const kto = u.uchenik_name || 'Ученик';
      const pozdno = p.pozdno === true ? ' с опозданием' : '';
      return {
        tema: `${kto}: ДЗ ${dz} сдано${pozdno}`,
        abzacy: [`${kto}: ДЗ ${dz} сдано${pozdno}. Ответы и время — в итогах.`],
        knopka: vItogi,
      };
    }
    case 'dz_ne_sdali':
      return {
        tema: `ДЗ ${dz}: не сдали ${p.skolko ?? 0} из ${p.vsego ?? 0}`,
        abzacy: [
          `Дедлайн ДЗ ${dz} прошёл: не сдали ${p.skolko ?? 0} из ${p.vsego ?? 0}.`,
          'Кто именно — в итогах; там же можно продлить срок.',
        ],
        knopka: vItogi,
      };
    case 'zanyatiya':
      return pismoZanyatiy(p, sayt);
    case 'digest': {
      const za = u.period === 'week' ? 'неделю' : 'день';
      const spisok = Array.isArray(u.svodka) ? u.svodka : [];
      return {
        tema: `Сводка по ДЗ за ${za}`,
        abzacy: [spisok.length === 0 ? `За ${za} новых сдач нет.` : `Что изменилось по ДЗ за ${za}:`],
        stroki: spisok.map((x) => {
          const chasti = [`сдали ${x.sdali ?? 0} из ${x.vsego ?? 0}`];
          if ((x.novyh ?? 0) > 0) chasti.push(`новых сдач — ${x.novyh}`);
          if (x.ne_sdali !== undefined && x.ne_sdali > 0) chasti.push(`после срока не сдали — ${x.ne_sdali}`);
          return {
            nazvanie: imya(x.title),
            href: `${sayt}${ADRESA.itogi}?id=${encodeURIComponent(x.id)}`,
            tekst: chasti.join(', '),
            vazhnoe: x.ne_sdali !== undefined && x.ne_sdali > 0,
          };
        }),
        knopka: { tekst: 'Все ДЗ', href: `${sayt}${ADRESA.spisok}` },
      };
    }
    default:
      return null;
  }
}

/* ── «Пора позаниматься» ─────────────────────────────────────────── */

/** Мотивирующие фразы; номер — payload.motiv (свой на каждый день). */
export const MOTIV = [
  'Пятнадцать минут сегодня экономят час в апреле.',
  'Баллы на ЕГЭ складываются из таких вечеров, а не из одной ночи перед экзаменом.',
  'Ошибка, разобранная сразу, на экзамене уже не повторится.',
  'Серия не прерывается: каждый день по чуть-чуть надёжнее, чем рывок раз в неделю.',
];

const plural = (n, a, b, c) => {
  const t = Math.abs(n) % 100;
  const o = t % 10;
  if (t > 10 && t < 20) return c;
  if (o === 1) return a;
  if (o >= 2 && o <= 4) return b;
  return c;
};
const zadach = (k) => `${k} ${plural(k, 'задача', 'задачи', 'задач')}`;
const DNI = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];

function punktPlana(x) {
  const nomer = `№${nomerEge(x.n)}`;
  if (x.why === 'oshibki') {
    const d = typeof x.kogda === 'string' ? new Date(`${x.kogda}T12:00:00Z`).getUTCDay() : Number.NaN;
    const kogda = Number.isNaN(d) ? 'недавно' : DNI[d];
    return { nazvanie: `${nomer}: ${zadach(x.k)}`, tekst: `${kogda} в ДЗ здесь были ошибки — закрепить, пока свежо`, vazhnoe: true };
  }
  const n = x.nedel ?? 3;
  return { nazvanie: `${nomer}: ${zadach(x.k)}`, tekst: `не открывался ${n} ${plural(n, 'неделю', 'недели', 'недель')} — проверить, что всё на месте` };
}

/** Письмо ученику: план на сегодня, почему сегодня, кнопка «Начать». */
export function pismoZanyatiy(p, sayt) {
  const plan = Array.isArray(p.plan) ? p.plan : [];
  const dney = Number.isInteger(p.dney) && p.dney > 0 ? p.dney : 2;
  const motiv = MOTIV[Number.isInteger(p.motiv) ? Math.abs(p.motiv) % MOTIV.length : 0];
  const vsego = plan.reduce((s, x) => s + (Number.isInteger(x.k) ? x.k : 0), 0);
  const tema =
    plan.length === 0
      ? `${dney} ${plural(dney, 'день', 'дня', 'дней')} без задач — пять минут сегодня?`
      : `На сегодня: №${nomerEge(plan[0].n)}, ${zadach(vsego)}`;
  const kabinet = `${sayt}${ADRESA.kabinet}`;
  return {
    tema,
    abzacy: [
      'Привет! Это Наталия Багаева, budetege.ru.',
      plan.length === 0
        ? `Уже ${dney} ${plural(dney, 'день', 'дня', 'дней')} без задач. Пяти минут сегодня хватит, чтобы серия продолжилась.`
        : 'На сегодня подобрано:',
    ],
    stroki: plan.map((x) => ({ ...punktPlana(x), href: kabinet })),
    posle: [`Почему сегодня: ${motiv}`],
    knopka: { tekst: 'Начать', href: kabinet },
  };
}

/** Подвал: почему пришло письмо, настройки, «Отписаться». */
function podval(u, sayt, otpiska) {
  return {
    pochemu: 'Письмо пришло, потому что в настройках уведомлений на сайте включена почта.',
    nastroyki: `${sayt}${ADRESA.nastroyki}`,
    otpiska,
  };
}

export function otpiskaHref(apiDomain, u) {
  if (!u.otpiska?.u || !u.otpiska?.t) return null;
  return `https://${apiDomain}/otpiska?u=${encodeURIComponent(u.otpiska.u)}&t=${encodeURIComponent(u.otpiska.t)}`;
}

function tekstPisma(s, pv) {
  const linii = [...s.abzacy];
  for (const st of s.stroki ?? []) linii.push(`— ${st.nazvanie}: ${st.tekst}. ${st.href}`);
  if (s.posle) linii.push('', ...s.posle);
  if (s.knopka) linii.push('', `${s.knopka.tekst}: ${s.knopka.href}`);
  linii.push('', '—', `${SAYT}`, pv.pochemu);
  if (pv.nastroyki) linii.push(`Настройки уведомлений: ${pv.nastroyki}`);
  if (pv.otpiska) linii.push(`Отписаться от писем: ${pv.otpiska}`);
  return linii.join('\n');
}

function htmlPisma(s, pv) {
  const akcent = s.vazhnoe ? CVET.oranzhevyy : CVET.siniy;
  const abz = s.abzacy
    .map((t) => `<p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:${CVET.tekst}">${ekran(t)}</p>`)
    .join('');
  const stroki = (s.stroki ?? [])
    .map(
      (st) =>
        `<tr><td style="padding:10px 0;border-top:1px solid #dbe3f0;font-size:15px;line-height:1.4;color:${CVET.tekst}">` +
        `<a href="${ekran(st.href)}" style="color:${CVET.siniy};font-weight:600;text-decoration:none">${ekran(st.nazvanie)}</a><br>` +
        `<span style="color:${st.vazhnoe ? CVET.oranzhevyy : CVET.seryy}">${ekran(st.tekst)}</span></td></tr>`,
    )
    .join('');
  const posle = (s.posle ?? [])
    .map((t) => `<p style="margin:0 0 12px;font-size:16px;line-height:1.5;color:${CVET.tekst}">${ekran(t)}</p>`)
    .join('');
  const tabl = stroki === '' ? '' : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px">${stroki}</table>`;
  const knopka = s.knopka
    ? `<p style="margin:20px 0 4px"><a href="${ekran(s.knopka.href)}" style="display:inline-block;padding:12px 22px;border-radius:12px;background:${CVET.siniy};color:#ffffff;font-size:16px;font-weight:600;text-decoration:none">${ekran(s.knopka.tekst)}</a></p>`
    : '';
  const otp = pv.otpiska
    ? ` · <a href="${ekran(pv.otpiska)}" style="color:${CVET.seryy}">Отписаться от писем</a>`
    : '';
  return (
    '<!doctype html><html lang="ru"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    `<title>${ekran(s.tema)}</title></head>` +
    `<body style="margin:0;padding:0;background:${CVET.fon};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CVET.fon}"><tr><td align="center" style="padding:24px 16px">` +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">' +
    `<tr><td style="padding:0 4px 12px;font-size:14px;font-weight:700;color:${CVET.siniy}">${SAYT}</td></tr>` +
    `<tr><td style="background:#ffffff;border-radius:16px;border-top:4px solid ${akcent};padding:24px 20px;box-shadow:0 2px 8px rgba(28,34,51,.08)">` +
    `<h1 style="margin:0 0 16px;font-size:20px;line-height:1.3;color:${CVET.tekst}">${ekran(s.tema)}</h1>` +
    abz +
    tabl +
    posle +
    knopka +
    '</td></tr>' +
    `<tr><td style="padding:16px 4px 0;font-size:13px;line-height:1.5;color:${CVET.seryy}">${ekran(pv.pochemu)}<br>` +
    (pv.nastroyki
      ? `<a href="${ekran(pv.nastroyki)}" style="color:${CVET.seryy}">Настройки уведомлений</a>${otp}`
      : pv.otpiska
        ? `<a href="${ekran(pv.otpiska)}" style="color:${CVET.seryy}">Отписаться от писем</a>`
        : '') +
    '</td></tr>' +
    '</table></td></tr></table></body></html>'
  );
}

/** Заголовок с не-ASCII: =?UTF-8?B?…?=, куски не длиннее 75 знаков и по границе символа. */
export function zagolovok(s) {
  if (/^[\x20-\x7e]*$/.test(s)) return s;
  const kuski = [];
  let tek = '';
  for (const ch of s) {
    if (Buffer.byteLength(tek + ch) > 42) {
      kuski.push(tek);
      tek = '';
    }
    tek += ch;
  }
  if (tek !== '') kuski.push(tek);
  return kuski.map((k) => `=?UTF-8?B?${Buffer.from(k).toString('base64')}?=`).join('\r\n ');
}

const base64 = (s) => Buffer.from(s).toString('base64').replace(/.{1,76}/g, '$&\r\n');

/**
 * Готовое письмо: { tema, tekst, html, raw } или null, если событие
 * неизвестно. cfg: { sayt, apiDomain, from, domen }.
 */
export function pismo(u, cfg) {
  const s = soderzhanie(u, cfg.sayt);
  if (s === null) return null;
  const otpiska = otpiskaHref(cfg.apiDomain, u);
  return mime(s, podval(u, cfg.sayt, otpiska), { to: u.to, id: `uved-${u.id}`, otpiska }, cfg);
}

/* ── Письмо родителю ученика младше 18 ─────────────────────────── */

export const DOKUMENTY = {
  soglasie: '/soglasie/#variant-b',
  politika: '/politika/',
};

export function roditelHref(apiDomain, token) {
  return `https://${apiDomain}/roditel?t=${encodeURIComponent(token)}`;
}

/**
 * Письмо родителю: ученик (имя из профиля) указал этот адрес при
 * регистрации; ссылка ведёт на страницу подтверждения рассыльщика
 * (/roditel через Caddy). r — строка roditel_zabrat.
 */
export function pismoRoditelyu(r, cfg) {
  const imyaUchenika = r.imya === undefined || r.imya === null || r.imya === '' ? 'без имени' : r.imya;
  const s = {
    tema: 'Согласие родителя — Будет на ЕГЭ',
    abzacy: [
      `Здравствуйте! На сайте budetege.ru — это тренажёры для подготовки к ЕГЭ по математике — зарегистрирован ученик «${imyaUchenika}», и при регистрации ваш адрес указан как адрес родителя.`,
      'Ученику младше 18 лет для сохранения прогресса, домашних заданий и решений нужно согласие родителя на обработку персональных данных.',
      `Прочитать согласие: ${cfg.sayt}${DOKUMENTY.soglasie}. Политика обработки данных: ${cfg.sayt}${DOKUMENTY.politika}.`,
      'Если вы согласны, нажмите кнопку ниже и подтвердите на открывшейся странице. Ссылка действует 14 дней.',
    ],
    knopka: { tekst: 'Перейти к подтверждению', href: roditelHref(cfg.apiDomain, r.token) },
  };
  const pv = {
    pochemu:
      'Письмо пришло, потому что этот адрес указали при регистрации на сайте. Если вы не знаете этого ученика, ничего не делайте: без вашего подтверждения его данные о прогрессе не сохраняются.',
    nastroyki: null,
    otpiska: null,
  };
  return mime(s, pv, { to: r.parent_email, id: `roditel-${r.user_id}`, otpiska: null }, cfg);
}

/** Ссылка подтверждения почты: страница рассыльщика (notifier.mjs). */
export function pochtaHref(apiDomain, token) {
  return `https://${apiDomain}/pochta/podtverdit?t=${encodeURIComponent(token)}`;
}

/**
 * Письмо «Подтвердите почту» (миграция …_registraciya.sql,
 * docs/registraciya.md). Вход на сайт уже открыт — письмо нужно для
 * оплаты, выдачи ДЗ и писем с вариантами. Голос автора, без «мы».
 */
export function pismoPochta(r, cfg) {
  const s = {
    tema: 'Подтвердите почту — Будет на ЕГЭ',
    abzacy: [
      'Здравствуйте! Это Наталия Багаева, автор сайта budetege.ru. Вы только что зарегистрировались — спасибо, что заглянули.',
      'Подтвердите, пожалуйста, что этот адрес ваш: без этого не получится оплатить доступ и выдать ДЗ ученикам. Всё остальное на сайте уже открыто.',
      ...(/^\d{6}$/.test(r.kod ?? '')
        ? [
            `Можно и без ссылки: введите на сайте, в плашке «Подтвердите почту», код ${r.kod}. Код действует сутки, ссылка — 7 дней.`,
          ]
        : ['Ссылка действует 7 дней.']),
    ],
    knopka: { tekst: 'Подтвердить почту', href: pochtaHref(cfg.apiDomain, r.token) },
  };
  const pv = {
    pochemu:
      'Письмо пришло, потому что этот адрес указали при регистрации на budetege.ru. Если это были не вы, просто удалите письмо: без подтверждения адрес ни к чему не привяжется.',
    nastroyki: null,
    otpiska: null,
  };
  return mime(s, pv, { to: r.email, id: `pochta-${r.user_id}`, otpiska: null }, cfg);
}

/* ── Брошенная оплата (миграция …_oplata_napominanie.sql) ────────── */

/** Условие возврата — слово в слово как в оферте, п. 8.1 (app/src/content/legal/vozvrat.ts). */
export const VOZVRAT_7_DNEY =
  'Возврат 100% стоимости в течение 7 календарных дней с даты оплаты, без объяснения причин, независимо от объёма использования.';

export const TARIF_IMYA = { uchenik: 'Ученик', repetitor: 'Учитель' };
export const SROK_IMYA = { d30: '30 дней', ege: 'до ЕГЭ' };

/** Ссылка «Вернуться к оплате»: тот же срок, метки письма. */
export function oplataHref(sayt, srok) {
  const q = new URLSearchParams({
    srok: srok === 'ege' ? 'ege' : 'd30',
    utm_source: 'email',
    utm_medium: 'napominanie',
    utm_campaign: 'oplata-1ch',
  });
  return `${sayt}/oplata/?${q}`;
}

/**
 * Письмо «Оплата не завершена»: счёт создан час назад, оплаты нет.
 * Одно на счёт. r — строка oplata_napominaniya_zabrat. Голос автора.
 */
export function pismoOplata(r, cfg) {
  const tarif = TARIF_IMYA[r.tarif] ?? 'Ученик';
  const srok = SROK_IMYA[r.srok] ?? SROK_IMYA.d30;
  const summa = `${Math.round(Number(r.summa)).toLocaleString('ru-RU')} ₽`;
  const s = {
    tema: 'Оплата не завершена — Будет на ЕГЭ',
    abzacy: [
      `Здравствуйте! Это Наталия Багаева, автор сайта budetege.ru. Вы начали оплату тарифа «${tarif}», ${srok} — ${summa}, но она не завершилась. Деньги не списаны.`,
      'Если что-то сорвалось на странице оплаты — вернуться можно по кнопке ниже: тариф и срок уже выбраны.',
      VOZVRAT_7_DNEY,
    ],
    knopka: { tekst: 'Вернуться к оплате', href: oplataHref(cfg.sayt, r.srok) },
  };
  const pv = {
    pochemu:
      'Письмо пришло, потому что с этого адреса на budetege.ru начали оплату. Напоминание одно: если вы передумали, ничего делать не нужно.',
    nastroyki: null,
    otpiska: null,
  };
  return mime(s, pv, { to: r.email, id: `oplata-${r.inv}`, otpiska: null }, cfg);
}

/* ── Оплата получена (миграция …_promokody.sql) ────────────────── */

/** «2 января 2027, 14:05 (МСК)» — с годом: доступ бывает и до лета. */
export function dataSGodom(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const den = d.toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const vremya = d.toLocaleTimeString('ru-RU', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${den.replace(/\s?г\.$/, '')}, ${vremya} (МСК)`;
}

/**
 * Последний день доступа: «30 июня 2027 включительно». Конец срока в базе —
 * начало следующих суток, как на сайте (MoyTarif.dataDo).
 */
export function poslednyDen(iso) {
  if (!iso) return null;
  const d = new Date(new Date(iso).getTime() - 1);
  if (Number.isNaN(d.getTime())) return null;
  const den = d.toLocaleDateString('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return `${den.replace(/\s?г\.$/, '')} включительно`;
}

const rub = (n) => `${Math.round(Number(n)).toLocaleString('ru-RU')} ₽`;

/**
 * Письмо «Оплата получена»: платёж проведён, доступ уже открыт. Сумма,
 * срок, номер счёта, скидка по промокоду. Кассовый чек (54-ФЗ) присылает
 * Robokassa — об этом строка в письме. r — строка oplata_cheki_zabrat.
 */
export function pismoChek(r, cfg) {
  const tarif = TARIF_IMYA[r.tarif] ?? 'Ученик';
  const srokImya = SROK_IMYA[r.srok] ?? SROK_IMYA.d30;
  const skidka =
    r.promokod && r.bez && Number(r.bez) > Number(r.summa)
      ? ` вместо ${rub(r.bez)} — по промокоду ${r.promokod}`
      : '';
  const do_ = poslednyDen(r.konets);
  const oplachen = dataSGodom(r.oplachen_at);
  const s = {
    tema: 'Оплата получена — Будет на ЕГЭ',
    abzacy: [
      `Здравствуйте! Это Наталия Багаева, автор сайта budetege.ru. Спасибо за оплату — доступ уже открыт.`,
      `Тариф «${tarif}», ${srokImya}: ${rub(r.summa)}${skidka}.`,
      ...(do_ ? [`Доступ действует до ${do_}.`] : []),
      `Счёт № ${r.inv}${oplachen ? `, оплачен ${oplachen}` : ''}. Кассовый чек придёт отдельным письмом от Robokassa.`,
      VOZVRAT_7_DNEY,
    ],
    knopka: {
      tekst: r.tarif === 'repetitor' ? 'Собрать вариант' : 'Перейти в кабинет',
      href: `${cfg.sayt}${r.tarif === 'repetitor' ? '/variant/' : '/kabinet/'}`,
    },
  };
  const pv = {
    pochemu:
      'Письмо пришло, потому что с этого адреса оплатили доступ на budetege.ru. Сохраните его: здесь номер счёта и срок доступа.',
    nastroyki: null,
    otpiska: null,
  };
  return mime(s, pv, { to: r.email, id: `chek-${r.inv}`, otpiska: null }, cfg);
}

/* ── Лид-магнит: вариант в PDF (миграция …_lidy.sql) ───────────── */

/** Файл варианта на сайте (app/public, собирает scripts/build-lid-pdf.mjs). */
export const LID_PDF = '/materials/variant/variant-ege-bagaeva.pdf';
export const TELEGRAM_KANAL = 'https://t.me/budet_na_ege_math';

export function lidPdfHref(apiDomain, token) {
  return `https://${apiDomain}/lead/pdf?t=${encodeURIComponent(token)}`;
}

export function lidOtpiskaHref(apiDomain, id, t) {
  return `https://${apiDomain}/lead/otpiska?i=${encodeURIComponent(id)}&t=${encodeURIComponent(t)}`;
}

/**
 * Письмо со ссылкой на вариант (не вложение). r — строка lead_zabrat:
 * { id, email, rol, token, otpiska_t }. Голос автора, без «мы».
 */
export function pismoLid(r, cfg) {
  const uchitel = r.rol === 'uchitel';
  const otpiska = lidOtpiskaHref(cfg.apiDomain, r.id, r.otpiska_t);
  const P = PRIVETSTVIE[1];
  const s = {
    tema: `${P.tema} — Будет на ЕГЭ`,
    abzacy: P.abzacy(uchitel, { telegram: TELEGRAM_KANAL }),
    knopka: { tekst: P.knopka.tekst, href: lidPdfHref(cfg.apiDomain, r.token) },
  };
  const pv = {
    pochemu:
      'Письмо пришло, потому что этот адрес оставили в форме на budetege.ru и согласились получать письма о подготовке к ЕГЭ. Отписаться можно в один клик — ссылка ниже.',
    nastroyki: null,
    otpiska,
  };
  return mime(s, pv, { to: r.email, id: `lid-${r.id}`, otpiska }, cfg);
}

/* ── Школы (миграция …_shkoly.sql, docs/shkoly.md) ─────────────── */

/** Адреса страниц школ — повторяют app/src/lib/shkoly/links.ts (сверяет check.mjs). */
export const SHKOLY_ADRESA = {
  vstupit: '/kabinet/shkola/vstupit/',
  admin: '/admin/shkoly/',
};

/** Ссылка из приглашения: страница «Вступить в школу» с кодом. */
export function shkolaVstupitHref(sayt, kod) {
  return `${sayt}${SHKOLY_ADRESA.vstupit}?k=${encodeURIComponent(kod)}`;
}

const DOLZHNOST_PUSTO = '—';

/**
 * Письмо владельцу сайта о заявке на пилот. r — строка
 * shkoly_zayavki_zabrat; komu — один из администраторов сайта.
 */
export function pismoShkolaZayavka(r, cfg, komu) {
  const stroka = (k, v) => `${k}: ${v === null || v === undefined || v === '' ? DOLZHNOST_PUSTO : v}`;
  const s = {
    tema: `Заявка на пилот: ${r.shkola}`,
    abzacy: [
      'Новая заявка со страницы «Для школ и учебных центров».',
      stroka('Школа или центр', r.shkola),
      stroka('Должность', r.dolzhnost),
      stroka('Имя', r.imya),
      stroka('Почта', r.email),
      stroka('Телефон', r.telefon),
      stroka('Комментарий', r.kommentariy),
      ...(r.utm_source ? [stroka('Источник', r.utm_source)] : []),
      'Открыть пилот на две недели — на странице заявок: школа появится в базе, а на почту из заявки уйдёт приглашение администратора школы.',
    ],
    knopka: { tekst: 'Открыть заявки', href: `${cfg.sayt}${SHKOLY_ADRESA.admin}` },
  };
  const pv = {
    pochemu: 'Письмо пришло, потому что этот адрес — у администратора budetege.ru.',
    nastroyki: null,
    otpiska: null,
  };
  return mime(s, pv, { to: komu, id: `shkola-zayavka-${r.id}`, otpiska: null }, cfg);
}

/**
 * Приглашение учителя (или администратора школы) в школьный кабинет.
 * r — строка shkola_priglasheniya_zabrat: { id, email, rol, kod, shkola, kto, expires_at }.
 */
export function pismoShkolaPriglashenie(r, cfg) {
  const admin = r.rol === 'admin';
  const do_ = dataSGodom(r.expires_at);
  const s = {
    tema: `Приглашение в школьный кабинет «${r.shkola}» — Будет на ЕГЭ`,
    abzacy: [
      admin
        ? `Здравствуйте! Это Наталия Багаева, автор сайта budetege.ru. Для «${r.shkola}» открыт пилот: вы — администратор школьного кабинета.`
        : `Здравствуйте! ${r.kto ? `${r.kto} приглашает` : 'Вас приглашают'} вас в школьный кабинет «${r.shkola}» на budetege.ru.`,
      admin
        ? 'В кабинете вы приглашаете учителей по почте и видите классы, выданные работы и результаты — сводными цифрами, без ответов и имён учеников.'
        : 'Пока идёт пилот, у вас открыт тариф «Учитель»: варианты с ответами и разбором, выдача ДЗ классу, итоги учеников. Платить не нужно.',
      'Принять приглашение можно с аккаунтом учителя: войдите или зарегистрируйтесь по кнопке ниже — на ту же почту или на другую.',
      ...(do_ ? [`Ссылка действует до ${do_}.`] : []),
    ],
    knopka: { tekst: 'Принять приглашение', href: shkolaVstupitHref(cfg.sayt, r.kod) },
  };
  const pv = {
    pochemu:
      'Письмо пришло, потому что этот адрес указали, приглашая учителя в школьный кабинет на budetege.ru. Если вы не ждали письма, просто удалите его: без вашего согласия ничего не изменится.',
    nastroyki: null,
    otpiska: null,
  };
  return mime(s, pv, { to: r.email, id: `shkola-pr-${r.id}`, otpiska: null }, cfg);
}

export function mime(s, pv, { to, id, otpiska }, cfg) {
  const tekst = tekstPisma(s, pv);
  const html = htmlPisma(s, pv);
  const granica = `=_${crypto.randomBytes(12).toString('hex')}`;
  const domen = cfg.from.split('@')[1] ?? 'localhost';
  const zag = [
    `From: ${zagolovok(SAYT)} <${cfg.from}>`,
    `To: <${to}>`,
    `Subject: ${zagolovok(s.tema)}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${id}-${crypto.randomBytes(6).toString('hex')}@${domen}>`,
    'MIME-Version: 1.0',
    'Auto-Submitted: auto-generated',
    'X-Auto-Response-Suppress: All',
  ];
  if (otpiska) {
    zag.push(`List-Unsubscribe: <${otpiska}>`, 'List-Unsubscribe-Post: List-Unsubscribe=One-Click');
  }
  zag.push(`Content-Type: multipart/alternative; boundary="${granica}"`);
  const raw =
    zag.join('\r\n') +
    '\r\n\r\n' +
    `--${granica}\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${base64(tekst)}` +
    `--${granica}\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${base64(html)}` +
    `--${granica}--\r\n`;
  return { tema: s.tema, tekst, html, raw };
}
