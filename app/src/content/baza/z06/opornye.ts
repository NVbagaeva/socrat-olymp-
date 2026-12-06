/**
 * База, №6: опорные задачи — один шаг из тех, из которых складывается
 * выбор варианта: время в пути через полночь, округление вверх (машины,
 * пакетики), стоимость с условием на доставку, тариф со сверхлимитом,
 * процент от суммы, покупка в кредит. Ответ — число; независимый
 * пересчёт сверяет pnpm test:baza.
 */

import { tex, zapis } from '@/lib/baza/chisla';
import type { BlokOpornyh, MikroZadacha, NavykOpornyh } from '@/lib/baza/types';

const zadachi = (slug: string, spisok: Omit<MikroZadacha, 'id'>[]): MikroZadacha[] =>
  spisok.map((z, i) => ({ ...z, id: `b6-${slug}-${String(i + 1).padStart(2, '0')}` }));

/** Пересчёт в плавающей точке → запись бланка (до сотых). */
const bl = (x: number): string => zapis(Math.round(x * 100), 100);
const vr = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** Десятичное число в TeX. */
const d = (x: number): string => String(x).replace('.', '{,}');

/* ── Время в пути через полночь ── */

const POEZDA: [number, number][] = [
  [21 * 60 + 47, 6 * 60 + 19],
  [14 * 60 + 9, 0 * 60 + 28],
  [22 * 60 + 25, 8 * 60 + 12],
  [19 * 60 + 24, 6 * 60 + 10],
  [23 * 60 + 5, 7 * 60 + 40],
  [18 * 60 + 37, 4 * 60 + 14],
];

const blokVremya: BlokOpornyh = {
  slug: 'vremya',
  nazvanie: 'Время в пути через полночь',
  opisanie: 'До полуночи плюс после полуночи',
  zapomni: 'Сутки — $24$ ч $= 1440$ мин.',
  znak: '24\\ \\text{ч} - t_1 + t_2',
  zadachi: zadachi(
    'vremya',
    POEZDA.map(([ot, pr]) => {
      const doPolunochi = 1440 - ot;
      const vsego = doPolunochi + pr;
      return {
        uslovie: `Поезд отправляется в ${vr(ot)} и прибывает на следующие сутки в ${vr(pr)}. Сколько минут он находится в пути?`,
        otvet: String(vsego),
        podskazka: 'Посчитайте, сколько минут до полуночи, и прибавьте время прибытия.',
        razbor: [
          `До полуночи: $1440 - ${ot} = ${doPolunochi}$ мин.`,
          `После полуночи: $${pr}$ мин. Всего $${doPolunochi} + ${pr} = ${tex(String(vsego))}$.`,
        ],
        proverka: () => String((((pr - ot) % 1440) + 1440) % 1440),
      };
    }),
  ),
};

/* ── Округление вверх ── */

const OKRUGLENIE: [number, number, string][] = [
  [42, 4, 'Груз $42$ т, машина берёт $4$ т. Сколько машин нужно?'],
  [45, 5.5, 'Груз $45$ т, машина берёт $5{,}5$ т. Сколько машин нужно?'],
  [
    800,
    300,
    'Нужно окрасить $800$ г пряжи, пакетик краски рассчитан на $300$ г. Сколько пакетиков купить?',
  ],
  [36, 10, 'Груз $36$ т, машина берёт $10$ т. Сколько машин нужно?'],
  [
    1300,
    400,
    'Нужно окрасить $1300$ г пряжи, пакетик краски рассчитан на $400$ г. Сколько пакетиков купить?',
  ],
  [70, 8, 'Нужно перевезти $70$ человек, в микроавтобусе $8$ мест. Сколько микроавтобусов нужно?'],
];

const blokOkruglenie: BlokOpornyh = {
  slug: 'okruglenie',
  nazvanie: 'Округление вверх',
  opisanie: 'Машины, пакетики, автобусы — только целые',
  zapomni: 'Если делится с остатком, нужен ещё один.',
  znak: '\\lceil a : b \\rceil',
  zadachi: zadachi(
    'okruglenie',
    OKRUGLENIE.map(([a, b, uslovie]) => {
      const otvet = Math.ceil(a / b - 1e-9);
      return {
        uslovie,
        otvet: String(otvet),
        podskazka: 'Разделите и округлите вверх: неполная машина тоже едет.',
        razbor: [
          `$${a} : ${d(b)} ${a % b === 0 ? '=' : '\\approx'} ${d(Math.round((a / b) * 100) / 100)}$.`,
          `Нужно $${otvet}$.`,
        ],
        proverka: () => {
          let k = 0;
          while (k * b < a) k += 1;
          return String(k);
        },
      };
    }),
  ),
};

/* ── Доставка с условием ── */

/** [кол-во, цена, доставка, порог, вид: 1 — бесплатно, 2 — 50%] */
const DOSTAVKA: [number, number, number, number, number][] = [
  [12, 270, 350, 3600, 1],
  [13, 300, 200, 3400, 1],
  [12, 280, 250, 3000, 2],
  [15, 240, 400, 3500, 1],
  [10, 380, 300, 3500, 2],
  [14, 260, 300, 3800, 1],
];

const blokDostavka: BlokOpornyh = {
  slug: 'dostavka',
  nazvanie: 'Доставка с условием',
  opisanie: 'Условие проверяю по стоимости товара',
  zapomni: '«Превышает $X$» — строго больше $X$.',
  znak: 'n \\cdot c + \\text{дост.}',
  zadachi: zadachi(
    'dostavka',
    DOSTAVKA.map(([n, c, dost, porog, vid]) => {
      const tovar = n * c;
      const srabotalo = tovar > porog;
      const dostItog = srabotalo ? (vid === 1 ? 0 : dost / 2) : dost;
      const otvet = tovar + dostItog;
      return {
        uslovie: `Нужно купить $${n}$ книг по $${c}$ руб. Доставка стоит $${dost}$ руб., ${vid === 1 ? 'бесплатная' : 'со скидкой $50\\%$'}, если сумма заказа превышает $${porog}$ руб. Сколько рублей стоит покупка с доставкой?`,
        otvet: String(otvet),
        podskazka: 'Сначала стоимость книг, потом сравните её с порогом.',
        razbor: [
          `Книги: $${n} \\cdot ${c} = ${tovar}$; $${tovar} ${srabotalo ? '>' : '\\leqslant'} ${porog}$.`,
          `Доставка $${dostItog}$ руб.: всего $${tovar} + ${dostItog} = ${tex(String(otvet))}$.`,
        ],
        proverka: () => bl(n * c + (n * c > porog ? (vid === 1 ? 0 : 0.5) : 1) * dost),
      };
    }),
  ),
};

/* ── Тариф со сверхлимитом ── */

/** [абонентская плата, включено, цена сверх (в десятых), объём] */
const TARIFY: [number, number, number, number][] = [
  [90, 100, 15, 350],
  [300, 300, 20, 650],
  [200, 420, 4, 500],
  [300, 350, 15, 550],
  [400, 500, 25, 700],
  [150, 200, 10, 380],
];

const blokTarif: BlokOpornyh = {
  slug: 'tarif',
  nazvanie: 'Тариф со сверхлимитом',
  opisanie: 'Абонентская плата плюс доплата за превышение',
  zapomni: 'Доплата — только за объём сверх включённого.',
  znak: 'F + (u - N) \\cdot a',
  zadachi: zadachi(
    'tarif',
    TARIFY.map(([f, n, a, u]) => {
      const sverh = u - n;
      const otvet = zapis(f * 10 + sverh * a, 10);
      return {
        uslovie: `Тариф: $${f}$ руб. в месяц за $${n}$ Мб, сверх — $${d(a / 10)}$ руб. за $1$ Мб. Трафик за месяц — $${u}$ Мб. Сколько рублей придётся заплатить?`,
        otvet,
        podskazka: 'Сколько мегабайт сверх включённых? Только за них доплата.',
        razbor: [
          `Сверх: $${u} - ${n} = ${sverh}$ Мб, доплата $${sverh} \\cdot ${d(a / 10)} = ${d((sverh * a) / 10)}$.`,
          `Всего: $${f} + ${d((sverh * a) / 10)} = ${tex(otvet)}$.`,
        ],
        proverka: () => bl(f + Math.max(0, u - n) * (a / 10)),
      };
    }),
  ),
};

/* ── Проценты и кредит ── */

/** [цена, взнос %, месяцев, платёж] */
const KREDITY: [number, number, number, number][] = [
  [11000, 25, 12, 940],
  [12400, 30, 12, 880],
  [13400, 20, 6, 1900],
  [12000, 15, 12, 920],
  [12100, 25, 6, 1640],
  [12500, 25, 12, 810],
];

const blokKredit: BlokOpornyh = {
  slug: 'kredit',
  nazvanie: 'Покупка в кредит',
  opisanie: 'Взнос в процентах плюс все платежи',
  zapomni: '$p\\%$ от $a$ — это $a \\cdot \\dfrac{p}{100}$.',
  znak: 'a \\cdot \\tfrac{p}{100} + n \\cdot b',
  zadachi: zadachi(
    'kredit',
    KREDITY.map(([c, p, n, b]) => {
      const vznos = (c * p) / 100;
      const otvet = vznos + n * b;
      return {
        uslovie: `Смартфон стоит $${c}$ руб. Первоначальный взнос — $${p}\\%$ стоимости, затем $${n}$ ежемесячных платежей по $${b}$ руб. Сколько рублей стоит покупка?`,
        otvet: String(otvet),
        podskazka: 'Взнос — процент от цены; к нему прибавьте все платежи.',
        razbor: [
          `Взнос: $${c} \\cdot ${d(p / 100)} = ${vznos}$. Платежи: $${n} \\cdot ${b} = ${n * b}$.`,
          `Всего: $${vznos} + ${n * b} = ${tex(String(otvet))}$.`,
        ],
        proverka: () => bl(c * (p / 100) + b * n),
      };
    }),
  ),
};

/** [цена, процент в десятых] */
const DOHOD: [number, number][] = [
  [13000, 60],
  [22200, 30],
  [17000, 35],
  [14500, 45],
  [21000, 20],
  [15500, 55],
];

const blokProcent: BlokOpornyh = {
  slug: 'procent',
  nazvanie: 'Процент от суммы',
  opisanie: 'Доход салона — процент от стоимости',
  zapomni: '$3{,}5\\% = 0{,}035$.',
  znak: 'a \\cdot 0{,}0p',
  zadachi: zadachi(
    'procent',
    DOHOD.map(([c, p]) => {
      const otvet = zapis(c * p, 1000);
      return {
        uslovie: `Салон получает $${d(p / 10)}\\%$ от стоимости проданного изделия. Изделие стоит $${c}$ руб. Сколько рублей получит салон?`,
        otvet,
        podskazka: 'Переведите процент в десятичную дробь и умножьте.',
        razbor: [
          `$${d(p / 10)}\\% = ${d(p / 1000)}$.`,
          `$${c} \\cdot ${d(p / 1000)} = ${tex(otvet)}$.`,
        ],
        proverka: () => bl((c / 100) * (p / 10)),
      };
    }),
  ),
};

export const OPORNYE_06: NavykOpornyh[] = [
  {
    id: 'otbor',
    nazvanie: 'Таблица и время',
    lead: 'Время в пути и округление вверх',
    ton: 'green',
    bloki: [blokVremya, blokOkruglenie],
  },
  {
    id: 'stoimost',
    nazvanie: 'Полная стоимость',
    lead: 'Доставка с условием и тариф со сверхлимитом',
    ton: 'blue',
    bloki: [blokDostavka, blokTarif],
  },
  {
    id: 'procenty',
    nazvanie: 'Проценты и кредит',
    lead: 'Процент от суммы и покупка в кредит',
    ton: 'orange',
    bloki: [blokProcent, blokKredit],
  },
];
