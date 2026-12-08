/**
 * Вопросы 1–5 сюжета «Тарифы». Каждый собирает функция по данным сюжета:
 * текст в формулировке ФИПИ, верный ответ (запись бланка) и разбор по
 * шагам — как в задачнике: значения по рисунку, перерасход сверх пакета,
 * пропорция для процентов, неполный пакет интернета — целиком.
 *
 * Разбор на странице собран этими же функциями на данных ФИПИ, тренажёр —
 * случайным вариантом (variant()): один код, одни ответы.
 */

import { chislo, otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import {
  GIGABAYT,
  HARAKTERISTIKI,
  MESYACY,
  MINUTA,
  PAKET,
  harakteristika,
  lishGb,
  lishMinut,
  paketov,
  prevyshenGb,
  prevyshenMinut,
  procent,
  slovo,
  sotye,
  stoimostGoda,
  stoimostMesyaca,
} from './raschet';
import type { Syuzhet, Tarif, Vopros } from './tipy';
import {
  sluchaynayaOmega,
  sluchaynyeBanki,
  sluchaynyeSalony,
  voprosBanki,
  voprosOmega,
  voprosSalony,
} from './zadacha5';

export type Ryad = 'minuty' | 'gb';

const zagl = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const rub = (n: number) => chislo(n);
/** Число для формулы в долларах: «3,75» → «3{,}75». */
const tx = (x: number) => vTex(chislo(x));
const im = (i: number) => MESYACY.im[i]!;
/** «375 мин» / «3,75 ГБ» — значение ряда с единицей. */
const sEd = (ryad: Ryad, v: number) => (ryad === 'minuty' ? `${v} мин` : `${chislo(v)} ГБ`);
/** Список месяцев: «январь (300), февраль (275)». */
const spisok = (s: Syuzhet, mesyacy: readonly number[], ryad: Ryad) =>
  mesyacy.map((i) => `${im(i)} (${sEd(ryad, s[ryad][i]!)})`).join(', ');
/** Где на рисунке ряд: так ученик не перепутает линии. */
const LINIYA: Record<Ryad, string> = {
  minuty: 'Минуты — сплошная линия, их шкала слева.',
  gb: 'Гигабайты — пунктирная линия, их шкала справа.',
};

const PRIMER_MESYACEV =
  '(например, для месяцев май, январь, ноябрь, август в ответ нужно записать число 51118)';

/* ── 1. Номера месяцев по значениям ───────────────────────────── */

export function voprosMesyacy(s: Syuzhet, ryad: Ryad, znacheniya: readonly number[]): Vopros {
  const mesyacy = znacheniya.map((v) => s[ryad].findIndex((x) => sotye(x) === sotye(v)));
  const otvet = mesyacy.map((i) => String(i + 1)).join('');
  const chto = ryad === 'gb' ? 'трафику мобильного интернета' : 'количеству исходящих вызовов';
  const tekst = `Определите, какие месяцы соответствуют указанному в таблице ${chto}. Заполните таблицу, в бланк ответов перенесите числа, соответствующие номерам месяцев, без пробелов, запятых и других дополнительных символов ${PRIMER_MESYACEV}.`;
  return {
    vid: 'mesyacy',
    podvid: ryad,
    tekst,
    bloki: [
      { tip: 'tekst', s: tekst },
      {
        tip: 'tablica',
        zapolnit: true,
        stroki: [
          [
            ryad === 'gb' ? 'Мобильный интернет' : 'Исходящие вызовы',
            ...znacheniya.map((v) => (ryad === 'gb' ? `${chislo(v)} ГБ` : `${v} мин.`)),
          ],
          ['Номер месяца', ...znacheniya.map(() => '')],
        ],
      },
    ],
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      LINIYA[ryad],
      ...znacheniya.map(
        (v, k) => `${zagl(sEd(ryad, v))} — ${im(mesyacy[k]!)}, месяц № ${mesyacy[k]! + 1}.`,
      ),
      `Записываем номера месяцев подряд, в порядке таблицы: ${otvet}.`,
    ],
  };
}

/* ── 1. Периоды и характеристики ──────────────────────────────── */

/** periody — номера первых месяцев периодов «i — i + 1» (0 — январь). */
export function voprosPeriody(s: Syuzhet, periody: readonly number[]): Vopros {
  const bukvy = ['А', 'Б', 'В', 'Г'].slice(0, periody.length);
  const nomera = periody.map((i) => harakteristika(s, i)!);
  const otvet = nomera.join('');
  const tekst =
    'Пользуясь рисунком, поставьте в соответствие каждому из указанных периодов времени характеристику израсходованных минут и гигабайтов.';
  const smena = (ryad: Ryad, i: number) => {
    const a = s[ryad][i]!;
    const b = s[ryad][i + 1]!;
    return `${ryad === 'minuty' ? 'минуты' : 'гигабайты'}: ${chislo(a)} → ${chislo(b)} (${sotye(b) > sotye(a) ? 'больше' : 'меньше'})`;
  };
  return {
    vid: 'periody',
    podvid: 'periody',
    tekst,
    bloki: [
      { tip: 'tekst', s: tekst },
      {
        tip: 'tablica',
        kolonki: ['Периоды', 'Характеристики'],
        stroki: periody.map((i, k) => [
          `${bukvy[k]}) ${im(i)} – ${im(i + 1)}`,
          `${k + 1}) ${HARAKTERISTIKI[k]}`,
        ]),
      },
      {
        tip: 'tekst',
        s: 'В таблице под каждой буквой укажите соответствующий номер. В ответ запишите последовательность цифр без пробелов, запятых и других дополнительных символов.',
      },
      { tip: 'bukvy', bukvy },
    ],
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      'Для каждого периода смотрим, куда идут обе линии: сплошная (минуты) и пунктирная (гигабайты).',
      ...periody.map(
        (i, k) =>
          `${bukvy[k]}) ${zagl(im(i))} – ${im(i + 1)}: ${smena('minuty', i)}, ${smena('gb', i)} — характеристика ${nomera[k]}.`,
      ),
      `Ответ по буквам А, Б, В, Г: ${otvet}.`,
    ],
  };
}

/* ── 2. Сколько потратил за месяц ─────────────────────────────── */

/** Шаги разбора стоимости месяца (их же берёт вопрос о переходе на новый тариф). */
function shagiStoimosti(s: Syuzhet, i: number): string[] {
  const t = s.tarif;
  const m = s.minuty[i]!;
  const g = s.gb[i]!;
  const st = stoimostMesyaca(s, i);
  const shagi = [
    `В ${MESYACY.pr[i]} по рисунку: ${m} мин исходящих вызовов и ${chislo(g)} ГБ интернета.`,
  ];
  if (lishMinut(t, m) === 0) {
    shagi.push(`Минут не больше пакета (${t.minuty} мин) — за звонки доплаты нет.`);
  } else {
    const d = lishMinut(t, m);
    shagi.push(
      `Минуты сверх пакета: ${m} − ${t.minuty} = ${d} мин; доплата: ${chislo(t.tsenaMinuty)} · ${d} = ${rub(st.zaMinuty)} руб.`,
    );
  }
  if (paketov(t, g) === 0) {
    shagi.push(`Интернета не больше пакета (${chislo(t.gb)} ГБ) — за интернет доплаты нет.`);
  } else {
    const d = lishGb(t, g);
    const k = paketov(t, g);
    const delenie =
      sotye(d) % sotye(t.paket) === 0
        ? `${chislo(d)} : ${chislo(t.paket)} = ${k}`
        : `${chislo(d)} : ${chislo(t.paket)} = ${chislo(d / t.paket)}, неполный пакет оплачивается целиком — ${k}`;
    shagi.push(
      `Интернет сверх пакета: ${chislo(g)} − ${chislo(t.gb)} = ${chislo(d)} ГБ; пакетов по ${chislo(t.paket)} ГБ: ${delenie}; доплата: ${rub(t.tsenaPaketa)} · ${k} = ${rub(st.zaInternet)} руб.`,
    );
  }
  const chasti = [st.abonplata, st.zaMinuty, st.zaInternet].filter((x) => x > 0);
  shagi.push(
    chasti.length === 1
      ? `Всего — только абонентская плата: ${rub(st.itogo)} руб.`
      : `Всего: ${chasti.map(rub).join(' + ')} = ${rub(st.itogo)} руб.`,
  );
  return shagi;
}

export function voprosStoimost(s: Syuzhet, i: number): Vopros {
  const tekst = `Сколько рублей потратил абонент на услуги связи в ${MESYACY.pr[i]}?`;
  return {
    vid: 'stoimost',
    podvid: stoimostMesyaca(s, i).itogo === s.tarif.abonplata ? 'bez-doplaty' : 'doplata',
    tekst,
    bloki: [{ tip: 'tekst', s: tekst }],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(stoimostMesyaca(s, i).itogo) },
    reshenie: [
      ...shagiStoimosti(s, i),
      `SMS: за весь год ${s.smsZaGod} — меньше пакета одного месяца (${s.tarif.sms}), за них не доплачивают.`,
    ],
  };
}

/* ── 3. Сколько месяцев… ──────────────────────────────────────── */

export type Schet = 'neMinuty' | 'daMinuty' | 'daGb' | 'neGb' | 'oba' | 'ni' | 'rovno';

export const SCHETY: readonly Schet[] = [
  'neMinuty',
  'daMinuty',
  'daGb',
  'neGb',
  'oba',
  'ni',
  'rovno',
];

/** Месяцы, подходящие под вопрос (rovno — расходы ровно summa руб.). */
export function mesyacySchet(s: Syuzhet, vid: Schet, summa = s.tarif.abonplata): number[] {
  return s.minuty
    .map((_, i) => i)
    .filter((i) => {
      const m = prevyshenMinut(s, i);
      const g = prevyshenGb(s, i);
      switch (vid) {
        case 'neMinuty':
          return !m;
        case 'daMinuty':
          return m;
        case 'daGb':
          return g;
        case 'neGb':
          return !g;
        case 'oba':
          return m && g;
        case 'ni':
          return !m && !g;
        case 'rovno':
          return stoimostMesyaca(s, i).itogo === summa;
      }
    });
}

export function voprosSchet(s: Syuzhet, vid: Schet, summa = s.tarif.abonplata): Vopros {
  const t = s.tarif;
  const Y = s.god;
  const mesyacy = mesyacySchet(s, vid, summa);
  const n = mesyacy.length;
  const tekst = {
    neMinuty: `Сколько месяцев в ${Y} году абонент не превышал лимит по пакету исходящих минут?`,
    daMinuty: `Сколько месяцев в ${Y} году абонент превысил лимит по пакету исходящих минут?`,
    daGb: `Сколько месяцев в ${Y} году абонент превысил лимит по пакету мобильного интернета?`,
    neGb: `Сколько месяцев в ${Y} году абонент не превышал лимит по пакету мобильного интернета?`,
    oba: `Сколько месяцев в ${Y} году абонент превысил лимит и по пакету минут, и по пакету мобильного интернета?`,
    ni: `Сколько месяцев в ${Y} году абонент не превышал лимит ни по пакету минут, ни по пакету мобильного интернета?`,
    rovno: `Сколько месяцев в ${Y} году расходы по тарифу составили ровно ${rub(summa)} рублей?`,
  }[vid];
  const pM = `${t.minuty} мин`;
  const pG = `${chislo(t.gb)} ГБ`;
  const rovnoPaket = (ryad: Ryad) =>
    mesyacy.some((i) => sotye(s[ryad][i]!) === sotye(ryad === 'minuty' ? t.minuty : t.gb))
      ? ` Ровно ${ryad === 'minuty' ? pM : pG} — лимит не превышен.`
      : '';
  const shagi: string[] = [];
  switch (vid) {
    case 'neMinuty':
    case 'daMinuty':
      shagi.push(`${LINIYA.minuty} В пакете ${pM}.`);
      shagi.push(
        `${vid === 'neMinuty' ? `Не больше ${pM}` : `Больше ${pM}`}: ${spisok(s, mesyacy, 'minuty')}.${rovnoPaket('minuty')}`,
      );
      break;
    case 'daGb':
    case 'neGb':
      shagi.push(`${LINIYA.gb} В пакете ${pG}.`);
      shagi.push(
        `${vid === 'neGb' ? `Не больше ${pG}` : `Больше ${pG}`}: ${spisok(s, mesyacy, 'gb')}.${rovnoPaket('gb')}`,
      );
      break;
    case 'oba':
    case 'ni': {
      const pervyy = s.minuty
        .map((_, i) => i)
        .filter((i) => (vid === 'oba') === prevyshenMinut(s, i));
      shagi.push(`В пакете ${pM} и ${pG}.`);
      shagi.push(
        `${vid === 'oba' ? `Минут больше ${pM}` : `Минут не больше ${pM}`}: ${spisok(s, pervyy, 'minuty')}.`,
      );
      shagi.push(
        `Из них ${vid === 'oba' ? `интернета больше ${pG}` : `интернета не больше ${pG}`}: ${n === 0 ? 'ни одного' : spisok(s, mesyacy, 'gb')}.`,
      );
      break;
    }
    case 'rovno':
      if (summa === t.abonplata) {
        shagi.push(
          `${rub(summa)} руб. — это только абонентская плата: в такой месяц нет доплаты ни за минуты (не больше ${pM}), ни за интернет (не больше ${pG}).`,
        );
        shagi.push(
          `Такие месяцы: ${mesyacy.map((i) => `${im(i)} (${s.minuty[i]} мин, ${chislo(s.gb[i]!)} ГБ)`).join(', ')}.`,
        );
      } else {
        const d = summa - t.abonplata;
        shagi.push(
          `Сверх абонентской платы доплачено ${rub(summa)} − ${rub(t.abonplata)} = ${rub(d)} руб.`,
        );
        shagi.push(
          `Доплата складывается из ${chislo(t.tsenaMinuty)} руб. за каждую минуту сверх ${pM} и ${rub(t.tsenaPaketa)} руб. за каждый пакет интернета сверх ${pG}. Считаем расход месяцев с перерасходом.`,
        );
        shagi.push(
          `Ровно ${rub(summa)} руб.: ${mesyacy
            .map((i) => {
              const st = stoimostMesyaca(s, i);
              return `${im(i)} (${[st.abonplata, st.zaMinuty, st.zaInternet]
                .filter((x) => x > 0)
                .map(rub)
                .join(' + ')} = ${rub(st.itogo)})`;
            })
            .join(', ')}.`,
        );
      }
      break;
  }
  shagi.push(`Таких месяцев: ${n}.`);
  return {
    vid: 'schet',
    podvid: vid,
    tekst,
    bloki: [{ tip: 'tekst', s: tekst }],
    klyuch: { tip: 'chislo', otvet: String(n) },
    reshenie: shagi,
  };
}

/* ── 3. Наибольшее и наименьшее ───────────────────────────────── */

export function voprosEkstremum(s: Syuzhet, ryad: Ryad, kakoe: 'max' | 'min'): Vopros {
  const v = s[ryad];
  const zn = kakoe === 'max' ? Math.max(...v) : Math.min(...v);
  const gde = v.map((_, i) => i).filter((i) => sotye(v[i]!) === sotye(zn));
  const slovoMax = kakoe === 'max';
  const tekst =
    ryad === 'minuty'
      ? `Какое ${slovoMax ? 'наибольшее' : 'наименьшее'} количество минут исходящих вызовов за месяц было в ${s.god} году?`
      : `Какой ${slovoMax ? 'наибольший' : 'наименьший'} трафик мобильного интернета в гигабайтах за месяц был в ${s.god} году?`;
  return {
    vid: 'ekstremum',
    podvid: `${kakoe}-${ryad}`,
    tekst,
    bloki: [{ tip: 'tekst', s: tekst }],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(zn) },
    reshenie: [
      LINIYA[ryad],
      `Самая ${slovoMax ? 'высокая' : 'низкая'} точка этой линии — ${gde.map(im).join(' и ')}: ${
        ryad === 'minuty' ? `${zn} ${slovo(zn, MINUTA)}` : `${chislo(zn)} ${slovo(zn, GIGABAYT)}`
      }.`,
    ],
  };
}

/* ── 4. На сколько процентов изменился расход ─────────────────── */

/** Сравнение месяца i + 1 с месяцем i; null — ответ не конечная дробь до сотых. */
export function procentMesyacev(s: Syuzhet, ryad: Ryad, i: number) {
  const k = ryad === 'gb' ? sotye : (x: number) => x;
  return procent(k(s[ryad][i]!), k(s[ryad][i + 1]!));
}

export function voprosProcentMesyacy(s: Syuzhet, ryad: Ryad, i: number): Vopros {
  const a = s[ryad][i]!;
  const b = s[ryad][i + 1]!;
  const p = procentMesyacev(s, ryad, i)!;
  const bolshe = sotye(b) > sotye(a);
  const chto =
    ryad === 'gb'
      ? `${bolshe ? 'увеличился' : 'уменьшился'} трафик мобильного интернета`
      : `${bolshe ? 'увеличилось' : 'уменьшилось'} количество минут исходящих вызовов`;
  const tekst = `На сколько процентов ${chto} в ${MESYACY.pr[i + 1]} по сравнению с ${MESYACY.tv[i]} ${s.god} года?`;
  const ed = ryad === 'gb' ? 'ГБ' : 'мин';
  return {
    vid: 'procentMesyacy',
    podvid: `${ryad}-${bolshe ? 'rost' : 'spad'}`,
    tekst,
    bloki: [{ tip: 'tekst', s: tekst }],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(p.izmenenie) },
    reshenie: [
      `${LINIYA[ryad]} ${zagl(im(i))} — ${chislo(a)} ${ed}, ${im(i + 1)} — ${chislo(b)} ${ed}.`,
      `Сравниваем с ${MESYACY.tv[i]}, это 100 %: ${chislo(a)} ${ed} — 100 %, ${chislo(b)} ${ed} — $x\\%$.`,
      `$x = ${tx(b)} \\cdot 100 : ${tx(a)} = ${tx(p.dolya)}$.`,
      bolshe
        ? `$${tx(p.dolya)} - 100 = ${tx(p.izmenenie)}$ — на столько процентов больше.`
        : `$100 - ${tx(p.dolya)} = ${tx(p.izmenenie)}$ — на столько процентов меньше.`,
    ],
  };
}

/* ── 4. Абонентская плата: проценты ───────────────────────────── */

export type Abon =
  /** «В следующем году повысилась на p %. Сколько рублей?» */
  | { vid: 'povysilas'; p: number }
  /** «Выросла (снизилась) на p % по сравнению с прошлым годом. Сколько была?» */
  | { vid: 'proshlyy'; p: number; rost: boolean }
  /** «Повысилась и составила X рублей. На сколько процентов?» */
  | { vid: 'stala'; x: number }
  /** «В прошлом году составляла X рублей. На сколько процентов выросла (снизилась)?» */
  | { vid: 'byla'; x: number };

/** Целый результат в рублях — иначе вопрос не задаётся. */
export function abonDopustim(a: number, q: Abon): boolean {
  switch (q.vid) {
    case 'povysilas':
      return (a * (100 + q.p)) % 100 === 0;
    case 'proshlyy':
      return q.p > 0 && q.p < 100 && (a * 100) % (q.rost ? 100 + q.p : 100 - q.p) === 0;
    case 'stala':
      return q.x > a && procent(a, q.x) !== null;
    case 'byla':
      return q.x !== a && procent(q.x, a) !== null;
  }
}

export function voprosAbonplata(s: Syuzhet, q: Abon): Vopros {
  const t = s.tarif;
  const a = t.abonplata;
  const Y = s.god;
  const tar = `абонентская плата по тарифу «${t.nazvanie}»`;
  let tekst: string;
  let otvet: number;
  let reshenie: string[];
  switch (q.vid) {
    case 'povysilas':
      otvet = (a * (100 + q.p)) / 100;
      tekst = `В ${Y + 1} году ${tar} повысилась на ${q.p}%. Сколько рублей составила абонентская плата в ${Y + 1} году?`;
      reshenie = [
        `${Y} год: ${rub(a)} руб. — это 100 %. В ${Y + 1} году — на ${q.p} % больше, то есть ${100 + q.p} %.`,
        `${rub(a)} руб. — 100 %, $x$ руб. — ${100 + q.p} %.`,
        `$x = ${tx(a)} \\cdot ${100 + q.p} : 100 = ${tx(otvet)}$ руб.`,
      ];
      break;
    case 'proshlyy': {
      const dolya = q.rost ? 100 + q.p : 100 - q.p;
      otvet = (a * 100) / dolya;
      tekst = `Известно, что в ${Y} году ${tar} ${q.rost ? 'выросла' : 'снизилась'} на ${q.p}% по сравнению с ${Y - 1} годом. Сколько рублей составляла абонентская плата в ${Y - 1} году?`;
      reshenie = [
        `За 100 % берём плату ${Y - 1} года — её и ищем: $x$ руб. В ${Y} году она на ${q.p} % ${q.rost ? 'больше' : 'меньше'}, то есть ${dolya} %, и равна ${rub(a)} руб.`,
        `$x$ руб. — 100 %, ${rub(a)} руб. — ${dolya} %.`,
        `$x = ${tx(a)} \\cdot 100 : ${dolya} = ${tx(otvet)}$ руб.`,
      ];
      break;
    }
    case 'stala': {
      const p = procent(a, q.x)!;
      otvet = p.izmenenie;
      tekst = `В январе ${Y + 1} года ${tar} повысилась и составила ${rub(q.x)} рублей. На сколько процентов повысилась абонентская плата?`;
      reshenie = [
        `${Y} год: ${rub(a)} руб. — 100 %; ${Y + 1} год: ${rub(q.x)} руб. — $x\\%$.`,
        `$x = ${tx(q.x)} \\cdot 100 : ${tx(a)} = ${tx(p.dolya)}$.`,
        `$${tx(p.dolya)} - 100 = ${tx(p.izmenenie)}$ — на столько процентов повысилась.`,
      ];
      break;
    }
    case 'byla': {
      const p = procent(q.x, a)!;
      const rost = a > q.x;
      otvet = p.izmenenie;
      tekst = `Известно, что в ${Y - 1} году ${tar} составляла ${rub(q.x)} рублей. На сколько процентов ${rost ? 'выросла' : 'снизилась'} абонентская плата в ${Y} году по сравнению с ${Y - 1} годом?`;
      reshenie = [
        `Сравниваем с ${Y - 1} годом: ${rub(q.x)} руб. — 100 %, ${rub(a)} руб. — $x\\%$.`,
        `$x = ${tx(a)} \\cdot 100 : ${tx(q.x)} = ${tx(p.dolya)}$.`,
        rost
          ? `$${tx(p.dolya)} - 100 = ${tx(p.izmenenie)}$ — на столько процентов выросла.`
          : `$100 - ${tx(p.dolya)} = ${tx(p.izmenenie)}$ — на столько процентов снизилась.`,
      ];
      break;
    }
  }
  return {
    vid: 'abonplata',
    podvid: q.vid === 'proshlyy' ? `proshlyy-${q.rost ? 'rost' : 'spad'}` : q.vid,
    tekst,
    bloki: [{ tip: 'tekst', s: tekst }],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie,
  };
}

/* ── 5. Перейдёт ли абонент на новый тариф ────────────────────── */

export function novyyTarif(s: Syuzhet, abonplata: number): Tarif {
  return { ...s.novyy, nazvanie: 'Новый', abonplata };
}

/** Строки «март — 25, май — 50» и итог перерасхода за год по тарифу t. */
function pererashod(s: Syuzhet, t: Tarif) {
  const mes = s.minuty.map((_, i) => i);
  const minuty = mes.filter((i) => lishMinut(t, s.minuty[i]!) > 0);
  const gb = mes.filter((i) => paketov(t, s.gb[i]!) > 0);
  const vsegoMinut = minuty.reduce((x, i) => x + lishMinut(t, s.minuty[i]!), 0);
  const vsegoPaketov = gb.reduce((x, i) => x + paketov(t, s.gb[i]!), 0);
  return {
    minuty,
    gb,
    vsegoMinut,
    vsegoPaketov,
    strokaMinut: minuty.map((i) => `${im(i)} — ${lishMinut(t, s.minuty[i]!)}`).join(', '),
    strokaGb: gb
      .map((i) => {
        const k = paketov(t, s.gb[i]!);
        return `${im(i)} — ${chislo(lishGb(t, s.gb[i]!))} ГБ (${k} ${slovo(k, PAKET)})`;
      })
      .join(', '),
  };
}

function shagiGoda(s: Syuzhet, t: Tarif, kakoy: string): string[] {
  const p = pererashod(s, t);
  const itog = stoimostGoda(s, t);
  const shagi: string[] = [];
  shagi.push(
    p.minuty.length === 0
      ? `${kakoy}: минут ни в одном месяце не больше пакета (${t.minuty} мин).`
      : `${kakoy}, минуты сверх пакета ${t.minuty} мин: ${p.strokaMinut}; всего ${p.vsegoMinut} мин, доплата ${chislo(t.tsenaMinuty)} · ${p.vsegoMinut} = ${rub(t.tsenaMinuty * p.vsegoMinut)} руб.`,
  );
  shagi.push(
    p.gb.length === 0
      ? `Интернета ни в одном месяце не больше пакета (${chislo(t.gb)} ГБ).`
      : `Интернет сверх пакета ${chislo(t.gb)} ГБ: ${p.strokaGb}; всего ${p.vsegoPaketov} ${slovo(p.vsegoPaketov, PAKET)} по ${chislo(t.paket)} ГБ, доплата ${rub(t.tsenaPaketa)} · ${p.vsegoPaketov} = ${rub(t.tsenaPaketa * p.vsegoPaketov)} руб.`,
  );
  const chasti = [
    `${rub(t.abonplata)} · 12`,
    ...(p.vsegoMinut > 0 ? [rub(t.tsenaMinuty * p.vsegoMinut)] : []),
    ...(p.vsegoPaketov > 0 ? [rub(t.tsenaPaketa * p.vsegoPaketov)] : []),
  ];
  shagi.push(`За год: ${chasti.join(' + ')} = ${rub(itog)} руб.`);
  return shagi;
}

export function voprosPerekhod(s: Syuzhet, abonplata: number): Vopros {
  const n = novyyTarif(s, abonplata);
  const staryy = stoimostGoda(s);
  const novyy = stoimostGoda(s, n);
  const pereydyot = novyy < staryy;
  const Y = s.god;
  const tekst = `Перейдёт ли абонент на новый тариф? В ответе запишите ежемесячную абонентскую плату по тарифу, который выберет абонент на ${Y + 1} год.`;
  return {
    vid: 'perekhod',
    podvid: pereydyot ? 'pereydyot' : 'ostanetsya',
    tekst,
    bloki: [
      {
        tip: 'tekst',
        s: `В конце ${Y} года оператор связи предложил абоненту перейти на новый тариф, условия которого приведены в таблице.`,
      },
      {
        tip: 'tablica',
        stroki: [
          ['Стоимость перехода на тариф', '0 руб.'],
          ['Абонентская плата в месяц', `${rub(abonplata)} руб.`],
          ['В абонентскую плату включены пакеты:'],
          ['пакет исходящих вызовов', `${n.minuty} минут`],
          ['пакет мобильного интернета', `${chislo(n.gb)} ГБ`],
          ['пакет SMS', `${n.sms} SMS`],
          ['После расходования пакетов:'],
          ['входящие вызовы', '0 руб./мин.'],
          ['исходящие вызовы*', `${chislo(n.tsenaMinuty)} руб./мин.`],
          ['мобильный интернет (пакет)', `${rub(n.tsenaPaketa)} руб. за ${chislo(n.paket)} ГБ`],
          ['SMS', `${chislo(n.tsenaSms)} руб./шт.`],
        ],
      },
      { tip: 'tekst', s: '*исходящие вызовы на номера, зарегистрированные на территории РФ' },
      {
        tip: 'tekst',
        s: `Абонент решает, перейти ли ему на новый тариф, посчитав, сколько бы он потратил на услуги связи за ${Y} г., если бы пользовался им. Если получится меньше, чем он потратил фактически за ${Y} г., то абонент примет решение сменить тариф.`,
      },
      { tip: 'tekst', s: tekst },
    ],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(pereydyot ? abonplata : s.tarif.abonplata) },
    reshenie: [
      ...shagiGoda(s, s.tarif, `Тариф «${s.tarif.nazvanie}»`),
      ...shagiGoda(s, n, 'Новый тариф'),
      pereydyot
        ? `${rub(novyy)} < ${rub(staryy)} — новый тариф дешевле, абонент перейдёт на него. Его абонентская плата — ${rub(abonplata)} руб.`
        : `${rub(novyy)} > ${rub(staryy)} — новый тариф дороже, абонент останется на тарифе «${s.tarif.nazvanie}». Его абонентская плата — ${rub(s.tarif.abonplata)} руб.`,
    ],
  };
}

/** Абонентские платы нового тарифа, при которых годовые суммы различаются хотя бы на 60 руб. */
export function platyPerekhoda(s: Syuzhet): { pereydyot: number[]; ostanetsya: number[] } {
  const staryy = stoimostGoda(s);
  const pereydyot: number[] = [];
  const ostanetsya: number[] = [];
  for (let a = s.tarif.abonplata + 10; a <= s.tarif.abonplata + 250; a += 10) {
    const d = stoimostGoda(s, novyyTarif(s, a)) - staryy;
    if (d <= -60) pereydyot.push(a);
    if (d >= 60) ostanetsya.push(a);
  }
  return { pereydyot, ostanetsya };
}

/* ── Случайный вариант ────────────────────────────────────────── */

export interface Variant {
  syuzhet: Syuzhet;
  voprosy: readonly Vopros[];
  zerno: number;
}

/** Значения ряда, которые встречаются ровно один раз: только по ним спрашивают месяц. */
export function edinstvennye(s: Syuzhet, ryad: Ryad): number[] {
  const v = s[ryad];
  return v.filter((x) => v.filter((y) => sotye(y) === sotye(x)).length === 1);
}

/** Для каждой характеристики 1–4 — периоды, где она верна. */
export function periodyPoHarakteristike(s: Syuzhet): number[][] {
  const po: number[][] = [[], [], [], []];
  for (let i = 0; i < 11; i += 1) {
    const h = harakteristika(s, i);
    if (h !== null) po[h - 1]!.push(i);
  }
  return po;
}

function vopros1(s: Syuzhet, r: Sluchay): Vopros {
  const vid = r.iz(['gb', 'minuty', 'periody'] as const);
  if (vid === 'periody') {
    const periody = periodyPoHarakteristike(s).map((spisokI) => r.iz(spisokI));
    return voprosPeriody(
      s,
      [...periody].sort((a, b) => a - b),
    );
  }
  return voprosMesyacy(s, vid, r.peremeshat(edinstvennye(s, vid)).slice(0, 4));
}

function vopros2(s: Syuzhet, r: Sluchay): Vopros {
  const vse = s.minuty.map((_, i) => i);
  const sDoplatoy = vse.filter((i) => stoimostMesyaca(s, i).itogo > s.tarif.abonplata);
  /* Чаще — месяц с доплатой: так в задаче есть что считать. */
  return voprosStoimost(s, r.ot(1, 5) === 1 ? r.iz(vse) : r.iz(sDoplatoy));
}

/** Суммы «ровно X рублей», о которых можно спросить: X встречается хотя бы раз. */
export function summyRovno(s: Syuzhet): number[] {
  return [...new Set(s.minuty.map((_, i) => stoimostMesyaca(s, i).itogo))].sort((a, b) => a - b);
}

function vopros3(s: Syuzhet, r: Sluchay): Vopros {
  const vidy: (() => Vopros)[] = [];
  for (const vid of SCHETY) {
    if (vid === 'rovno') {
      const summy = summyRovno(s);
      vidy.push(() =>
        voprosSchet(
          s,
          'rovno',
          r.ot(1, 2) === 1 && summy.includes(s.tarif.abonplata) ? s.tarif.abonplata : r.iz(summy),
        ),
      );
    } else if (mesyacySchet(s, vid).length > 0) {
      vidy.push(() => voprosSchet(s, vid));
    }
  }
  for (const ryad of ['minuty', 'gb'] as const) {
    for (const k of ['max', 'min'] as const) vidy.push(() => voprosEkstremum(s, ryad, k));
  }
  return r.iz(vidy)();
}

const PROCENTY = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 75, 80, 90] as const;

/** Все допустимые вопросы об абонентской плате для сюжета. */
export function voprosyAbonplaty(s: Syuzhet): Abon[] {
  const a = s.tarif.abonplata;
  const out: Abon[] = [];
  for (const p of PROCENTY) {
    const kandidaty: Abon[] = [
      { vid: 'povysilas', p },
      { vid: 'proshlyy', p, rost: true },
      { vid: 'proshlyy', p, rost: false },
    ];
    for (const q of kandidaty) if (abonDopustim(a, q)) out.push(q);
    /* «Стала X» и «была X» — X получается из целого процента. */
    if ((a * (100 + p)) % 100 === 0) out.push({ vid: 'stala', x: (a * (100 + p)) / 100 });
    for (const rost of [true, false]) {
      const d = rost ? 100 + p : 100 - p;
      if (d > 0 && (a * 100) % d === 0) {
        const q: Abon = { vid: 'byla', x: (a * 100) / d };
        if (abonDopustim(a, q)) out.push(q);
      }
    }
  }
  return out;
}

/** Пары месяцев для «на сколько процентов»: ответ — конечная дробь до сотых. */
export function paryProcentov(s: Syuzhet): { ryad: Ryad; i: number }[] {
  const out: { ryad: Ryad; i: number }[] = [];
  for (const ryad of ['minuty', 'gb'] as const) {
    for (let i = 0; i < 11; i += 1) if (procentMesyacev(s, ryad, i) !== null) out.push({ ryad, i });
  }
  return out;
}

function vopros4(s: Syuzhet, r: Sluchay): Vopros {
  if (r.ot(1, 2) === 1) {
    const { ryad, i } = r.iz(paryProcentov(s));
    return voprosProcentMesyacy(s, ryad, i);
  }
  const vse = voprosyAbonplaty(s);
  /* Сначала вид вопроса, потом числа: иначе частые виды вытеснят редкие. */
  const vid = r.iz([...new Set(vse.map((q) => q.vid))]);
  return voprosAbonplata(s, r.iz(vse.filter((q) => q.vid === vid)));
}

function vopros5(s: Syuzhet, r: Sluchay): Vopros {
  switch (r.iz(['perekhod', 'salony', 'omega', 'banki'] as const)) {
    case 'perekhod': {
      const p = platyPerekhoda(s);
      const pereydyot = r.ot(1, 2) === 1 ? p.pereydyot : p.ostanetsya;
      return voprosPerekhod(
        s,
        r.iz(pereydyot.length > 0 ? pereydyot : [...p.pereydyot, ...p.ostanetsya]),
      );
    }
    case 'salony':
      return voprosSalony(sluchaynyeSalony(r));
    case 'omega':
      return voprosOmega(sluchaynayaOmega(r));
    case 'banki':
      return voprosBanki(sluchaynyeBanki(r));
  }
}

/** Вариант по зерну: сюжет (или заданный), пять вопросов — как задания 1–5. */
export function variant(syuzhety: readonly Syuzhet[], zerno: number, syuzhetId?: string): Variant {
  const r = sluchay(zerno);
  const s =
    syuzhetId === undefined
      ? r.iz(syuzhety)
      : (syuzhety.find((x) => x.id === syuzhetId) ?? syuzhety[0]!);
  return {
    syuzhet: s,
    zerno,
    voprosy: [vopros1(s, r), vopros2(s, r), vopros3(s, r), vopros4(s, r), vopros5(s, r)],
  };
}
