/**
 * Задание 5 сюжета «Участок»: оптимальный выбор по таблице — газовое
 * или электрическое отопление (через сколько часов окупится газ) и
 * краска для забора (самый дешёвый вариант с доставкой). Ответ и разбор
 * считаются из данных таблицы: годятся и для таблиц задачника (Разбор),
 * и для случайных (тренажёр).
 *
 * Деньги и расходы считаются в целых сотых (копейки, сотые доли
 * килограмма): так 1,1 · 4,4 = 4,84 выходит точно, без хвостов
 * двоичной арифметики.
 */

import { chislo, type Sluchay } from '@/lib/oge/chisla';

export interface Tablica5 {
  vid: 'otoplenie' | 'kraska';
  /** Абзац условия до таблицы. */
  uslovie: string;
  kolonki: readonly string[];
  stroki: readonly (readonly string[])[];
  vopros: string;
  otvet: number;
  reshenie: readonly string[];
}

/** Число с одной-двумя цифрами после запятой → целое число сотых. */
const sotyh = (x: number) => Math.round(x * 100);
const rub = (n: number) => `${chislo(n)} руб.`;

/* ── Отопление: газ или электричество ─────────────────────────── */

export interface Otoplenie {
  /** Газовое: котёл, прочее оборудование и монтаж (руб.), расход (куб. м/ч), цена газа (руб./куб. м). */
  gaz: { kotel: number; montazh: number; raskhod: number; tsena: number };
  /** Электрическое: нагреватель, монтаж (руб.), мощность (кВт), цена (руб./(кВт · ч)). */
  elektro: { kotel: number; montazh: number; moshchnost: number; tsena: number };
  /** Формулировка 4.4–4.5 задачника: «устроить зимнее отопление». */
  zimnee?: boolean;
}

/** Часы окупаемости газа — целое число или null, если не окупается ровно. */
export function chasyOtopleniya(o: Otoplenie): number | null {
  const raznica = o.gaz.kotel + o.gaz.montazh - o.elektro.kotel - o.elektro.montazh;
  /* Экономия за час в десятитысячных рубля: (сотые · сотые). */
  const ekon =
    sotyh(o.elektro.moshchnost) * sotyh(o.elektro.tsena) -
    sotyh(o.gaz.raskhod) * sotyh(o.gaz.tsena);
  if (raznica <= 0 || ekon <= 0 || (raznica * 10000) % ekon !== 0) return null;
  return (raznica * 10000) / ekon;
}

export function zadachaOtopleniya(o: Otoplenie): Tablica5 {
  const { gaz: g, elektro: e } = o;
  const vsegoG = g.kotel + g.montazh;
  const vsegoE = e.kotel + e.montazh;
  const chasG = (sotyh(g.raskhod) * sotyh(g.tsena)) / 10000;
  const chasE = (sotyh(e.moshchnost) * sotyh(e.tsena)) / 10000;
  const ekon = Math.round((chasE - chasG) * 10000) / 10000;
  const otvet = chasyOtopleniya(o);
  if (otvet === null) throw new Error('Отопление: часы окупаемости не целые');
  return {
    vid: 'otoplenie',
    uslovie: o.zimnee
      ? 'Хозяин участка планирует устроить в жилом доме зимнее отопление. Он рассматривает два варианта: электрическое или газовое отопление. Цены на оборудование и стоимость его установки, данные о расходе газа, электроэнергии и их стоимости даны в таблице.'
      : 'Хозяин участка планирует установить в жилом доме систему отопления. Он рассматривает два варианта: электрическое или газовое отопление. Цены на оборудование и стоимость его установки, данные о расходе газа, электроэнергии и их стоимости даны в таблице.',
    kolonki: [
      '',
      'Нагреватель (котёл)',
      'Прочее оборудование и монтаж',
      'Средн. расход газа / средн. потребл. мощность',
      'Стоимость газа / электроэнергии',
    ],
    stroki: [
      [
        'Газовое отопление',
        rub(g.kotel),
        rub(g.montazh),
        `${chislo(g.raskhod)} куб. м/ч`,
        `${chislo(g.tsena)} руб./куб. м`,
      ],
      [
        'Электр. отопление',
        rub(e.kotel),
        rub(e.montazh),
        `${chislo(e.moshchnost)} кВт`,
        `${chislo(e.tsena)} руб./(кВт · ч)`,
      ],
    ],
    vopros: o.zimnee
      ? 'Обдумав оба варианта, хозяин решил установить газовое оборудование. Через сколько часов непрерывной работы отопления экономия от использования газа вместо электричества компенсирует разницу в стоимости устройства газового и электрического оборудования?'
      : 'Обдумав оба варианта, хозяин решил установить газовое отопление. Через сколько часов непрерывной работы отопления экономия от использования газа вместо электричества компенсирует разницу в стоимости покупки и установки газового и электрического оборудования?',
    otvet,
    reshenie: [
      `Газовое отопление обойдётся в ${chislo(g.kotel)} + ${chislo(g.montazh)} = ${chislo(vsegoG)} руб.`,
      `Электрическое — в ${chislo(e.kotel)} + ${chislo(e.montazh)} = ${chislo(vsegoE)} руб.`,
      `Газ дороже на ${chislo(vsegoG)} − ${chislo(vsegoE)} = ${chislo(vsegoG - vsegoE)} руб. — эту разницу должна покрыть экономия.`,
      `Час работы на газе: ${chislo(g.raskhod)} · ${chislo(g.tsena)} = ${chislo(chasG)} руб.`,
      `Час работы на электричестве: ${chislo(e.moshchnost)} · ${chislo(e.tsena)} = ${chislo(chasE)} руб.`,
      `Экономия за час: ${chislo(chasE)} − ${chislo(chasG)} = ${chislo(ekon)} руб.`,
      `Разница окупится через ${chislo(vsegoG - vsegoE)} : ${chislo(ekon)} = ${chislo(otvet)} ч.`,
    ],
  };
}

/** Задачник, задание 1, вопрос 10 (и тренажёр 4.1). */
export const OTOPLENIE_FIPI: Otoplenie = {
  gaz: { kotel: 24000, montazh: 14316, raskhod: 1.1, tsena: 4.4 },
  elektro: { kotel: 19000, montazh: 11000, moshchnost: 4.4, tsena: 5.3 },
};

/* ── Краска для забора ────────────────────────────────────────── */

export interface Magazin {
  /** Расход краски, кг на кв. м. */
  raskhod: number;
  /** Масса краски в банке, кг. */
  massa: number;
  /** Стоимость одной банки, руб. */
  tsena: number;
  /** Стоимость доставки заказа, руб. */
  dostavka: number;
}

export interface Kraska {
  /** Площадь забора, кв. м. */
  ploshchad: number;
  magaziny: readonly [Magazin, Magazin];
}

/** Сколько банок нужно: краски — расход · площадь, банки — вверх. */
export function banok(m: Magazin, ploshchad: number): number {
  /* Сотые доли кг: расход (сотые) · площадь и масса банки (сотые). */
  return Math.ceil((sotyh(m.raskhod) * ploshchad) / sotyh(m.massa));
}

/**
 * Можно ли округлять «в два шага», как в задачнике: сначала краску до
 * целого килограмма вверх, потом банки. Ответ должен выйти тем же —
 * иначе разбор задачника и наш спорили бы.
 */
export function okrugleniyeSoglasno(m: Magazin, ploshchad: number): boolean {
  const kg = Math.ceil((sotyh(m.raskhod) * ploshchad) / 100);
  return Math.ceil((kg * 100) / sotyh(m.massa)) === banok(m, ploshchad);
}

export const stoimostKraski = (m: Magazin, ploshchad: number) =>
  banok(m, ploshchad) * m.tsena + m.dostavka;

export function zadachaKraski(k: Kraska): Tablica5 {
  const itogi = k.magaziny.map((m) => stoimostKraski(m, k.ploshchad));
  const otvet = Math.min(...itogi);
  const S = chislo(k.ploshchad);
  return {
    vid: 'kraska',
    uslovie: `Хозяин участка решил покрасить весь забор вокруг участка (только с внешней стороны) в зелёный цвет. Площадь забора равна ${S} кв. м, а купить краску можно в одном из двух ближайших магазинов. Цены и характеристики краски и стоимость доставки заказа даны в таблице.`,
    kolonki: [
      'Номер магазина',
      'Расход краски',
      'Масса краски в одной банке',
      'Стоимость одной банки краски',
      'Стоимость доставки заказа',
    ],
    stroki: k.magaziny.map((m, i) => [
      String(i + 1),
      `${chislo(m.raskhod)} кг/кв. м`,
      `${chislo(m.massa)} кг`,
      rub(m.tsena),
      rub(m.dostavka),
    ]),
    vopros: 'Во сколько рублей обойдётся наиболее дешёвый вариант покупки с доставкой?',
    otvet,
    reshenie: [
      `Площадь забора — ${S} м². Для каждого магазина считаем краску, банки и стоимость с доставкой.`,
      ...k.magaziny.flatMap((m, i) => {
        const kg = (sotyh(m.raskhod) * k.ploshchad) / 100;
        const n = banok(m, k.ploshchad);
        const tochno = (sotyh(m.raskhod) * k.ploshchad) % sotyh(m.massa) === 0;
        const q = kg / m.massa;
        const q100 = Math.round(q * 100);
        const chastnoe =
          Math.abs(q * 100 - q100) < 1e-9 ? `= ${chislo(q100 / 100)}` : `≈ ${chislo(q100 / 100)}`;
        return [
          `Магазин ${i + 1}: краски нужно ${chislo(m.raskhod)} · ${S} = ${chislo(kg)} кг; банок ${chislo(kg)} : ${chislo(m.massa)} ${
            tochno ? `= ${n}` : `${chastnoe} — округляем в большую сторону: ${n}`
          }.`,
          `Стоимость: ${chislo(m.tsena)} · ${n} + ${chislo(m.dostavka)} = ${chislo(itogi[i]!)} руб.`,
        ];
      }),
      `Наиболее дешёвый вариант — ${chislo(otvet)} руб.`,
    ],
  };
}

/** Задачник, задание 1, вопрос 11 (и тренажёр 4.9). */
export const KRASKA_FIPI: Kraska = {
  ploshchad: 232,
  magaziny: [
    { raskhod: 0.6, massa: 5, tsena: 2400, dostavka: 400 },
    { raskhod: 0.4, massa: 4, tsena: 2300, dostavka: 600 },
  ],
};

/* ── Случайные таблицы ────────────────────────────────────────── */

function sluchaynoeOtoplenie(r: Sluchay): Tablica5 {
  for (;;) {
    /* Как в задачнике: мощность электрокотла в кВт численно равна цене газа. */
    const raskhod = r.ot(11, 16) / 10;
    const tsenaGaza = r.ot(42, 58) / 10;
    const tsenaE = r.iz([3.8, 4.2, 4.4, 4.6, 5.3]);
    const chasy = r.iz([300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800]);
    const ekon = sotyh(tsenaGaza) * sotyh(tsenaE) - sotyh(raskhod) * sotyh(tsenaGaza);
    if ((chasy * ekon) % 10000 !== 0) continue;
    const raznica = (chasy * ekon) / 10000;
    const kotelE = r.ot(15, 20) * 1000;
    const montazhE = r.ot(9, 16) * 1000;
    const kotelG = kotelE + r.ot(2, 6) * 1000;
    const montazhG = raznica + kotelE + montazhE - kotelG;
    if (montazhG < 10000 || montazhG > 22000 || montazhG % 1000 === 0) continue;
    const o: Otoplenie = {
      gaz: { kotel: kotelG, montazh: montazhG, raskhod, tsena: tsenaGaza },
      elektro: { kotel: kotelE, montazh: montazhE, moshchnost: tsenaGaza, tsena: tsenaE },
      zimnee: r.ot(1, 3) === 1,
    };
    if (chasyOtopleniya(o) === chasy) return zadachaOtopleniya(o);
  }
}

function sluchaynayaKraska(r: Sluchay): Tablica5 {
  for (;;) {
    const ploshchad = r.iz([184, 196, 208, 216, 224, 232, 248, 256, 264, 272]);
    const magazin = (): Magazin => ({
      raskhod: r.iz([0.25, 0.3, 0.4, 0.5, 0.6]),
      massa: r.iz([2.5, 3, 4, 5, 6]),
      tsena: r.ot(15, 28) * 100,
      dostavka: r.ot(2, 10) * 100,
    });
    const magaziny = [magazin(), magazin()] as const;
    const [a, b] = magaziny.map((m) => stoimostKraski(m, ploshchad));
    if (
      magaziny.every((m) => okrugleniyeSoglasno(m, ploshchad)) &&
      magaziny[0].raskhod !== magaziny[1].raskhod &&
      Math.abs(a! - b!) >= 500
    ) {
      return zadachaKraski({ ploshchad, magaziny });
    }
  }
}

export function sluchaynayaTablica(r: Sluchay): Tablica5 {
  return r.iz([sluchaynoeOtoplenie, sluchaynayaKraska])(r);
}
