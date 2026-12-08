/**
 * Задание 5 сюжета «Тарифы» без рисунка: смартфон в кредит в трёх
 * салонах, домашний интернет «Омега» с тремя тарифными планами,
 * смартфон в кредит в трёх банках при ограниченном первом взносе.
 *
 * Как у «Квартиры» (kvartira/tablicy.ts): вопрос, ответ и разбор
 * считаются из данных таблицы — годятся и для задач ФИПИ (разбор), и для
 * случайных (тренажёр). Генераторы берут только «хорошие» числа: суммы
 * целые, самый дешёвый вариант один и заметно дешевле остальных.
 */

import { chislo, otvetBlanka, type Sluchay } from '@/lib/oge/chisla';
import type { Vopros } from './tipy';

const BUKVY = ['А', 'Б', 'В'] as const;
const rub = (n: number) => chislo(n);

/** Единственный минимум с запасом: второй по цене дороже хотя бы на zazor. */
function odinMinimum(summy: readonly number[], zazor: number): boolean {
  const s = [...summy].sort((a, b) => a - b);
  return s.length < 2 || s[1]! - s[0]! >= zazor;
}

/* ── Смартфон в кредит: три салона ─────────────────────────────── */

export interface Salon {
  /** Стоимость смартфона, руб. */
  tsena: number;
  /** Первоначальный взнос, % от стоимости. */
  vznos: number;
  /** Срок кредита, мес. */
  srok: number;
  /** Ежемесячный платёж, руб. */
  platezh: number;
}

export const SALONY_FIPI: readonly Salon[] = [
  { tsena: 18000, vznos: 25, srok: 12, platezh: 1300 },
  { tsena: 17400, vznos: 20, srok: 6, platezh: 2550 },
  { tsena: 18600, vznos: 30, srok: 12, platezh: 1250 },
];

export const summaSalona = (s: Salon) => (s.tsena * s.vznos) / 100 + s.srok * s.platezh;

export function voprosSalony(salony: readonly Salon[]): Vopros {
  const summy = salony.map(summaSalona);
  const min = Math.min(...summy);
  const kto = BUKVY[summy.indexOf(min)]!;
  const tekst =
    'Определите, в каком из салонов покупка смартфона с учётом полностью выплаченного кредита обойдётся дешевле. В ответ запишите эту сумму в рублях.';
  return {
    vid: 'salony',
    podvid: 'salony',
    tekst,
    bloki: [
      {
        tip: 'tekst',
        s: 'Абонент хочет приобрести новый смартфон. В трёх салонах сотовой связи этот смартфон продаётся в кредит (сначала делается первоначальный взнос, а потом ежемесячно в течение всего срока кредита вносятся платежи) на разных условиях. Условия приведены в таблице.',
      },
      {
        tip: 'tablica',
        kolonki: [
          'Салон',
          'Стоимость смартфона (руб.)',
          'Первоначальный взнос (% от стоимости)',
          'Срок кредита (мес.)',
          'Ежемесячный платёж (руб.)',
        ],
        stroki: salony.map((s, i) => [
          BUKVY[i]!,
          rub(s.tsena),
          String(s.vznos),
          String(s.srok),
          rub(s.platezh),
        ]),
      },
      { tip: 'tekst', s: tekst },
    ],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(min) },
    reshenie: [
      'Полная цена покупки — первоначальный взнос плюс все ежемесячные платежи.',
      ...salony.map((s, i) => {
        const v = (s.tsena * s.vznos) / 100;
        const p = s.srok * s.platezh;
        return `Салон ${BUKVY[i]}: взнос ${rub(s.tsena)} · ${chislo(s.vznos / 100)} = ${rub(v)} руб.; платежи ${rub(s.platezh)} · ${s.srok} = ${rub(p)} руб.; всего ${rub(v)} + ${rub(p)} = ${rub(v + p)} руб.`;
      }),
      `Дешевле всего — в салоне ${kto}: ${rub(min)} руб.`,
    ],
  };
}

/** Три салона: цены близкие, переплата разная — дешевле не всегда тот, где дешевле смартфон. */
export function sluchaynyeSalony(r: Sluchay): Salon[] {
  for (;;) {
    const salony = BUKVY.map(() => {
      const tsena = r.ot(150, 200) * 100;
      const vznos = r.iz([10, 15, 20, 25, 30]);
      const srok = r.iz([6, 10, 12]);
      const ostatok = (tsena * (100 - vznos)) / 100;
      /* Переплата 2–15 %, платёж кратен 50 руб. */
      const platezh = Math.round((ostatok * (1 + r.ot(2, 15) / 100)) / srok / 50) * 50;
      return { tsena, vznos, srok, platezh };
    });
    const summy = salony.map(summaSalona);
    const deshevleVsego = summy.indexOf(Math.min(...summy));
    const tsenaMin = Math.min(...salony.map((s) => s.tsena));
    if (
      new Set(salony.map((s) => s.tsena)).size === 3 &&
      odinMinimum(summy, 100) &&
      /* Чаще ловушка: самый дешёвый смартфон — не самая дешёвая покупка. */
      (salony[deshevleVsego]!.tsena !== tsenaMin || r.ot(1, 3) === 1)
    ) {
      return salony;
    }
  }
}

/* ── Домашний интернет «Омега»: три тарифных плана ─────────────── */

export interface PlanOmegi {
  /** Мегабайт в абонентской плате (0 — плана без абонентской платы). */
  paket: number;
  /** Абонентская плата, руб. (0 — нет). */
  plata: number;
  /** Цена 1 Мб сверх пакета, руб. */
  tsena: number;
}

export interface Omega {
  plany: readonly PlanOmegi[];
  /** Трафик в месяц, Мб. */
  trafik: number;
}

export const OMEGA_FIPI: Omega = {
  plany: [
    { paket: 0, plata: 0, tsena: 1.4 },
    { paket: 400, plata: 320, tsena: 1.2 },
    { paket: 900, plata: 880, tsena: 0.5 },
  ],
  trafik: 850,
};

/** Плата за месяц по плану, руб. (в целых копейках — без хвостов). */
export function plataOmegi(p: PlanOmegi, trafik: number): number {
  const sverkh = Math.max(0, trafik - p.paket);
  return (p.plata * 100 + Math.round(p.tsena * 100) * sverkh) / 100;
}

export function voprosOmega(o: Omega): Vopros {
  const imya = (p: PlanOmegi) => `«${p.paket}»`;
  const summy = o.plany.map((p) => plataOmegi(p, o.trafik));
  const min = Math.min(...summy);
  const tekst = `Абонент предполагает, что трафик составит ${o.trafik} Мб в месяц, и выбирает наиболее дешёвый тарифный план. Сколько рублей должен будет заплатить абонент за месяц, если трафик действительно будет равен ${o.trafik} Мб?`;
  return {
    vid: 'omega',
    podvid: 'omega',
    tekst,
    bloki: [
      {
        tip: 'tekst',
        s: 'Помимо мобильного интернета, абонент использует домашний интернет от провайдера «Омега». Этот интернет-провайдер предлагает три тарифных плана. Условия приведены в таблице.',
      },
      {
        tip: 'tablica',
        kolonki: ['Тарифный план', 'Абонентская плата', 'Плата за трафик'],
        stroki: o.plany.map((p) =>
          p.paket === 0
            ? [imya(p), 'Нет', `${chislo(p.tsena)} руб. за 1 Мб`]
            : [
                imya(p),
                `${rub(p.plata)} руб. за ${p.paket} Мб трафика в месяц`,
                `${chislo(p.tsena)} руб. за 1 Мб сверх ${p.paket} Мб`,
              ],
        ),
      },
      { tip: 'tekst', s: tekst },
    ],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(min) },
    reshenie: [
      `Считаем плату за ${o.trafik} Мб по каждому плану.`,
      ...o.plany.map((p, i) => {
        if (p.paket === 0) {
          return `План ${imya(p)}: ${chislo(p.tsena)} · ${o.trafik} = ${rub(summy[i]!)} руб.`;
        }
        if (o.trafik <= p.paket) {
          return `План ${imya(p)}: ${o.trafik} Мб входят в ${p.paket} Мб абонентской платы — ${rub(p.plata)} руб.`;
        }
        const sverkh = o.trafik - p.paket;
        return `План ${imya(p)}: сверх пакета ${o.trafik} − ${p.paket} = ${sverkh} Мб; плата ${rub(p.plata)} + ${chislo(p.tsena)} · ${sverkh} = ${rub(summy[i]!)} руб.`;
      }),
      `Дешевле всего — план ${imya(o.plany[summy.indexOf(min)]!)}: ${rub(min)} руб. в месяц.`,
    ],
  };
}

export function sluchaynayaOmega(r: Sluchay): Omega {
  for (;;) {
    const n1 = r.iz([200, 300, 400, 500]);
    const n2 = r.iz([700, 800, 900, 1000]);
    const plany: PlanOmegi[] = [
      { paket: 0, plata: 0, tsena: r.ot(11, 16) / 10 },
      /* Плата за пакет — около рубля за мегабайт, кратна 5 руб. */
      {
        paket: n1,
        plata: Math.round((n1 * r.ot(80, 110)) / 100 / 5) * 5,
        tsena: r.ot(10, 13) / 10,
      },
      { paket: n2, plata: Math.round((n2 * r.ot(85, 120)) / 100 / 5) * 5, tsena: 0.5 },
    ];
    const trafik = r.ot((n1 + 100) / 50, (n2 + 100) / 50) * 50;
    const summy = plany.map((p) => plataOmegi(p, trafik));
    if (summy.every(Number.isInteger) && odinMinimum(summy, 10)) return { plany, trafik };
  }
}

/* ── Смартфон в кредит: три банка, денег на взнос — не на любой ─── */

export interface Bank {
  /** Взнос: рубли или процент от стоимости. */
  vznos: { rub: number } | { procent: number };
  srok: number;
  platezh: number;
}

export interface Banki {
  /** Стоимость смартфона, руб. */
  tsena: number;
  /** Сколько есть на первоначальный взнос, руб. */
  nalichnye: number;
  banki: readonly Bank[];
}

export const BANKI_FIPI: Banki = {
  tsena: 19000,
  nalichnye: 7000,
  banki: [
    { vznos: { rub: 5000 }, srok: 12, platezh: 1250 },
    { vznos: { procent: 25 }, srok: 8, platezh: 2100 },
    { vznos: { procent: 40 }, srok: 5, platezh: 2400 },
  ],
};

export const vznosBanka = (b: Bank, tsena: number) =>
  'rub' in b.vznos ? b.vznos.rub : (tsena * b.vznos.procent) / 100;
export const summaBanka = (b: Bank, tsena: number) => vznosBanka(b, tsena) + b.srok * b.platezh;
export const khvataet = (b: Bank, k: Banki) => vznosBanka(b, k.tsena) <= k.nalichnye;

export function voprosBanki(k: Banki): Vopros {
  const podkhodyat = k.banki.filter((b) => khvataet(b, k));
  const min = Math.min(...podkhodyat.map((b) => summaBanka(b, k.tsena)));
  const kto = BUKVY[k.banki.findIndex((b) => khvataet(b, k) && summaBanka(b, k.tsena) === min)]!;
  const tekst =
    'Абонент оформил кредит в банке, в котором ему хватило денежных средств для первоначального взноса, затраты на покупку смартфона с учётом выплаченного кредита оказались наименьшими. В ответе запишите сумму, выплаченную по истечении срока кредитования за смартфон, в рублях.';
  return {
    vid: 'banki',
    podvid: 'banki',
    tekst,
    bloki: [
      {
        tip: 'tekst',
        s: `Абонент решил купить новый смартфон. Стоимость смартфона составляет ${rub(k.tsena)} рублей, но у абонента есть на покупку смартфона только ${rub(k.nalichnye)} рублей, которые он может внести в качестве первоначального взноса, чтобы купить смартфон в кредит (сначала делается первоначальный взнос, а потом ежемесячно в течение всего срока кредита вносятся платежи). Три банка предложили абоненту кредит на разных условиях. Условия приведены в таблице.`,
      },
      {
        tip: 'tablica',
        kolonki: [
          'Банк',
          'Первоначальный взнос',
          'Срок кредита (мес.)',
          'Ежемесячный платёж (руб.)',
        ],
        stroki: k.banki.map((b, i) => [
          BUKVY[i]!,
          'rub' in b.vznos
            ? `${rub(b.vznos.rub)} руб.`
            : `${b.vznos.procent}% от стоимости смартфона`,
          String(b.srok),
          rub(b.platezh),
        ]),
      },
      { tip: 'tekst', s: tekst },
    ],
    klyuch: { tip: 'chislo', otvet: otvetBlanka(min) },
    reshenie: [
      `Сначала проверяем, хватит ли ${rub(k.nalichnye)} руб. на первоначальный взнос, потом считаем полную сумму.`,
      ...k.banki.map((b, i) => {
        const v = vznosBanka(b, k.tsena);
        const vz =
          'rub' in b.vznos
            ? `взнос ${rub(v)} руб.`
            : `взнос ${rub(k.tsena)} · ${chislo(b.vznos.procent / 100)} = ${rub(v)} руб.`;
        if (!khvataet(b, k)) {
          return `Банк ${BUKVY[i]}: ${vz} — больше ${rub(k.nalichnye)} руб., денег не хватает, банк не подходит.`;
        }
        const p = b.srok * b.platezh;
        return `Банк ${BUKVY[i]}: ${vz} — хватает; платежи ${rub(b.platezh)} · ${b.srok} = ${rub(p)} руб.; всего ${rub(v)} + ${rub(p)} = ${rub(v + p)} руб.`;
      }),
      `Из подходящих банков дешевле всего банк ${kto}: ${rub(min)} руб.`,
    ],
  };
}

export function sluchaynyeBanki(r: Sluchay): Banki {
  for (;;) {
    const tsena = r.ot(15, 20) * 1000;
    const p1 = r.iz([20, 25, 30]);
    const p2 = r.iz([35, 40, 45]);
    /* Денег хватает на взнос в банках А и Б, но не в В. */
    const nalichnye =
      r.ot(Math.ceil((tsena * p1) / 100 / 500), Math.floor(((tsena * p2) / 100 - 1) / 500)) * 500;
    const rubVznos = r.ot(30, nalichnye / 100) * 100;
    const platezh = (vznos: number, srok: number) =>
      Math.round(((tsena - vznos) * (1 + r.ot(2, 14) / 100)) / srok / 50) * 50;
    const srokA = r.iz([10, 12]);
    const srokB = r.iz([6, 7, 8]);
    const srokV = r.iz([4, 5]);
    const k: Banki = {
      tsena,
      nalichnye,
      banki: [
        { vznos: { rub: rubVznos }, srok: srokA, platezh: platezh(rubVznos, srokA) },
        { vznos: { procent: p1 }, srok: srokB, platezh: platezh((tsena * p1) / 100, srokB) },
        { vznos: { procent: p2 }, srok: srokV, platezh: platezh((tsena * p2) / 100, srokV) },
      ],
    };
    const ok = k.banki.filter((b) => khvataet(b, k));
    const summyOk = ok.map((b) => summaBanka(b, tsena));
    const summaV = summaBanka(k.banki[2]!, tsena);
    if (
      ok.length === 2 &&
      odinMinimum(summyOk, 100) &&
      /* Ловушка как у ФИПИ: недоступный банк — самый выгодный. */
      summaV < Math.min(...summyOk) - 100
    ) {
      return k;
    }
  }
}
