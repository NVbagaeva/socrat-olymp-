/**
 * Задание 5 сюжета «Квартира»: выбор по таблице — электроплита,
 * стиральная машина, тариф на интернет. Ответ и разбор считаются из
 * данных таблицы, поэтому подходят и для таблиц из банка ФИПИ (Разбор),
 * и для случайных (тренажёр).
 */

import { chislo, type Sluchay } from '@/lib/oge/chisla';

export interface Tablica5 {
  /** Абзац условия до таблицы. */
  uslovie: string;
  kolonki: readonly string[];
  stroki: readonly (readonly string[])[];
  vopros: string;
  otvet: number;
  reshenie: readonly string[];
}

/* ── Электроплита ──────────────────────────────────────────────── */

export interface Plita {
  model: string;
  obem: number;
  tmax: number;
  tsena: number;
  podkl: number;
  /** Доставка, % от цены; null — бесплатно. */
  dostavka: number | null;
  gab: readonly [number, number, number];
}

export interface UslovieePlity {
  shirina?: number;
  glubina?: number;
  obemMin?: number;
  tmaxMin?: number;
}

const rub = (n: number) => chislo(n);
const dost = (d: number | null) => (d === null ? 'бесплатно' : String(d));
const stoimostDostavki = (tsena: number, d: number | null) => (d === null ? 0 : (tsena * d) / 100);

function itog(ryad: { model: string; tsena: number; podkl: number; dostavka: number | null }[]): {
  otvet: number;
  stroki: string[];
} {
  const stroki: string[] = [];
  let min = Infinity;
  for (const r of ryad) {
    const d = stoimostDostavki(r.tsena, r.dostavka);
    const s = r.tsena + r.podkl + d;
    min = Math.min(min, s);
    stroki.push(
      `${r.model}: ${rub(r.tsena)} + ${rub(r.podkl)}${
        d === 0
          ? ''
          : ` + ${rub(r.tsena)} · ${chislo(r.dostavka! / 100)} = ${rub(r.tsena)} + ${rub(r.podkl)} + ${rub(d)}`
      } = ${rub(s)} руб.`,
    );
  }
  return { otvet: min, stroki };
}

export function zadachaPlity(modeli: readonly Plita[], u: UslovieePlity): Tablica5 {
  const trebovaniya: string[] = [];
  if (u.shirina !== undefined) trebovaniya.push(`шириной ${u.shirina} см`);
  if (u.glubina !== undefined) trebovaniya.push(`глубиной ${u.glubina} см`);
  if (u.obemMin !== undefined) trebovaniya.push(`с духовкой объёмом не менее ${u.obemMin} л`);
  if (u.tmaxMin !== undefined)
    trebovaniya.push(`с максимальной температурой не менее ${u.tmaxMin} °C`);
  const podkhodit = (m: Plita) =>
    (u.shirina === undefined || m.gab[1] === u.shirina) &&
    (u.glubina === undefined || m.gab[2] === u.glubina) &&
    (u.obemMin === undefined || m.obem >= u.obemMin) &&
    (u.tmaxMin === undefined || m.tmax >= u.tmaxMin);
  const ok = modeli.filter(podkhodit);
  const lishnie = modeli.filter((m) => !podkhodit(m)).map((m) => m.model);
  const { otvet, stroki } = itog(ok);
  return {
    uslovie: `В квартире планируется заменить электрическую плиту. Характеристики электроплит, условия подключения и доставки приведены в таблице. Планируется купить электрическую плиту ${trebovaniya.join(' ')}.`,
    kolonki: [
      'Модель',
      'Объём духовки (л)',
      'Максимальная температура (°C)',
      'Стоимость плиты (руб.)',
      'Стоимость подключения (руб.)',
      'Стоимость доставки (% от стоимости плиты)',
      'Габариты (высота × ширина × глубина, см)',
    ],
    stroki: modeli.map((m) => [
      m.model,
      String(m.obem),
      String(m.tmax),
      rub(m.tsena),
      rub(m.podkl),
      dost(m.dostavka),
      m.gab.join('×'),
    ]),
    vopros:
      'Сколько рублей будет стоить наиболее дешёвый подходящий вариант вместе с подключением и доставкой?',
    otvet,
    reshenie: [
      `Условию «${trebovaniya.join(' ')}» не подходят модели ${lishnie.join(', ')} — вычёркиваем их.`,
      'Для оставшихся считаем полную стоимость: плита + подключение + доставка.',
      ...stroki,
      `Наименьшая сумма — ${rub(otvet)} руб.`,
    ],
  };
}

/* ── Стиральная машина ─────────────────────────────────────────── */

export interface Stiralka {
  model: string;
  vmest: number;
  tip: 'фронт.' | 'верт.';
  tsena: number;
  podkl: number;
  dostavka: number | null;
  gab: readonly [number, number, number];
}

export function zadachaStiralki(
  modeli: readonly Stiralka[],
  u: { tip: 'фронт.' | 'верт.'; vmestMin: number },
): Tablica5 {
  const tipSlovom = u.tip === 'верт.' ? 'вертикальной' : 'фронтальной';
  const podkhodit = (m: Stiralka) => m.tip === u.tip && m.vmest >= u.vmestMin;
  const ok = modeli.filter(podkhodit);
  const poTipu = modeli.filter((m) => m.tip !== u.tip).map((m) => m.model);
  const poVmest = modeli.filter((m) => m.tip === u.tip && m.vmest < u.vmestMin).map((m) => m.model);
  const { otvet, stroki } = itog(ok);
  return {
    uslovie: `В квартире планируется установить стиральную машину. Характеристики стиральных машин, условия подключения и доставки приведены в таблице. Планируется купить стиральную машину с ${tipSlovom} загрузкой вместимостью не менее ${chislo(u.vmestMin)} кг.`,
    kolonki: [
      'Модель',
      'Вместимость барабана (кг)',
      'Тип загрузки',
      'Стоимость (руб.)',
      'Стоимость подключения (руб.)',
      'Стоимость доставки (% от стоимости машины)',
      'Габариты (высота × ширина × глубина, см)',
    ],
    stroki: modeli.map((m) => [
      m.model,
      chislo(m.vmest),
      m.tip,
      rub(m.tsena),
      rub(m.podkl),
      dost(m.dostavka),
      m.gab.join('×'),
    ]),
    vopros:
      'Сколько рублей будет стоить наиболее дешёвый подходящий вариант вместе с подключением и доставкой?',
    otvet,
    reshenie: [
      `Нужна машина с ${tipSlovom} загрузкой — вычёркиваем модели ${poTipu.join(', ')}.`,
      ...(poVmest.length > 0
        ? [`Вместимость не менее ${chislo(u.vmestMin)} кг — вычёркиваем ещё ${poVmest.join(', ')}.`]
        : []),
      'Для оставшихся считаем полную стоимость: машина + подключение + доставка.',
      ...stroki,
      `Наименьшая сумма — ${rub(otvet)} руб.`,
    ],
  };
}

/* ── Интернет ──────────────────────────────────────────────────── */

export interface Tarif {
  nazvanie: string;
  abon: number;
  /** Мб в абонентской плате; null — безлимит. */
  vklyucheno: number | null;
  /** Руб. за 1 Мб сверх. */
  sverkh: number | null;
}

export function zadachaInterneta(tarify: readonly Tarif[], trafik: number): Tablica5 {
  const stroki: string[] = [];
  let min = Infinity;
  for (const t of tarify) {
    const lishnie = t.vklyucheno === null ? 0 : Math.max(0, trafik - t.vklyucheno);
    const doplata = lishnie * (t.sverkh ?? 0);
    const s = t.abon + doplata;
    min = Math.min(min, s);
    stroki.push(
      t.vklyucheno === null
        ? `${t.nazvanie}: ${rub(t.abon)} руб. — трафик без ограничений.`
        : lishnie === 0
          ? `${t.nazvanie}: ${chislo(trafik)} Мб входят в абонентскую плату — ${rub(t.abon)} руб.`
          : `${t.nazvanie}: ${rub(t.abon)} + ${chislo(t.sverkh!)} · (${chislo(trafik)} − ${chislo(t.vklyucheno)}) = ${rub(t.abon)} + ${rub(doplata)} = ${rub(s)} руб.`,
    );
  }
  return {
    uslovie: `В квартире планируется подключить интернет. Предполагается, что трафик составит ${chislo(trafik)} Мб в месяц, и исходя из этого выбирается наиболее дешёвый вариант. Интернет-провайдер предлагает три тарифных плана.`,
    kolonki: ['Тарифный план', 'Абонентская плата', 'Плата за трафик'],
    stroki: tarify.map((t) => [
      t.nazvanie,
      t.vklyucheno === null
        ? `${rub(t.abon)} руб. за неограниченное количество Мб трафика`
        : `${rub(t.abon)} руб. за ${chislo(t.vklyucheno)} Мб трафика в месяц`,
      t.vklyucheno === null
        ? '—'
        : `${chislo(t.sverkh!)} руб. за 1 Мб сверх ${chislo(t.vklyucheno)} Мб`,
    ]),
    vopros: `Сколько рублей нужно будет заплатить за интернет за месяц, если трафик действительно будет равен ${chislo(trafik)} Мб?`,
    otvet: min,
    reshenie: [...stroki, `Наименьшая сумма — ${rub(min)} руб.`],
  };
}

/* ── Таблицы ФИПИ (задачник, примеры решений) ─────────────────── */

export const PLITY_FIPI: readonly Plita[] = [
  { model: 'А', obem: 50, tmax: 280, tsena: 8990, podkl: 1800, dostavka: null, gab: [85, 50, 54] },
  { model: 'Б', obem: 50, tmax: 300, tsena: 9690, podkl: 650, dostavka: 10, gab: [85, 50, 54] },
  { model: 'В', obem: 50, tmax: 260, tsena: 12690, podkl: 700, dostavka: 10, gab: [85, 60, 60] },
  { model: 'Г', obem: 52, tmax: 250, tsena: 16490, podkl: 900, dostavka: 15, gab: [85, 60, 60] },
  { model: 'Д', obem: 70, tmax: 270, tsena: 18090, podkl: 1100, dostavka: null, gab: [85, 60, 45] },
  { model: 'Е', obem: 58, tmax: 250, tsena: 18790, podkl: 1400, dostavka: null, gab: [85, 50, 60] },
  { model: 'Ж', obem: 54, tmax: 275, tsena: 18900, podkl: 850, dostavka: 10, gab: [85, 50, 60] },
  { model: 'З', obem: 46, tmax: 250, tsena: 20990, podkl: 750, dostavka: 15, gab: [87, 50, 60] },
  { model: 'И', obem: 70, tmax: 270, tsena: 20690, podkl: 600, dostavka: null, gab: [85, 50, 60] },
  { model: 'К', obem: 67, tmax: 255, tsena: 21990, podkl: 1400, dostavka: null, gab: [85, 50, 60] },
];

export const STIRALKI_FIPI: readonly Stiralka[] = [
  {
    model: 'А',
    vmest: 5,
    tip: 'фронт.',
    tsena: 25000,
    podkl: 4500,
    dostavka: 10,
    gab: [85, 60, 40],
  },
  {
    model: 'Б',
    vmest: 7,
    tip: 'верт.',
    tsena: 27000,
    podkl: 1700,
    dostavka: null,
    gab: [85, 60, 45],
  },
  {
    model: 'В',
    vmest: 5,
    tip: 'фронт.',
    tsena: 25500,
    podkl: 5000,
    dostavka: 10,
    gab: [85, 60, 40],
  },
  {
    model: 'Г',
    vmest: 6.5,
    tip: 'фронт.',
    tsena: 24000,
    podkl: 4500,
    dostavka: 10,
    gab: [85, 60, 44],
  },
  {
    model: 'Д',
    vmest: 6,
    tip: 'фронт.',
    tsena: 29000,
    podkl: 1700,
    dostavka: null,
    gab: [85, 60, 45],
  },
  {
    model: 'Е',
    vmest: 6,
    tip: 'верт.',
    tsena: 27800,
    podkl: 1900,
    dostavka: 10,
    gab: [89, 60, 40],
  },
  {
    model: 'Ж',
    vmest: 6,
    tip: 'верт.',
    tsena: 26600,
    podkl: 2200,
    dostavka: null,
    gab: [89, 60, 40],
  },
  {
    model: 'З',
    vmest: 6,
    tip: 'фронт.',
    tsena: 20200,
    podkl: 6300,
    dostavka: 15,
    gab: [85, 60, 42],
  },
  {
    model: 'И',
    vmest: 5,
    tip: 'верт.',
    tsena: 27000,
    podkl: 1800,
    dostavka: null,
    gab: [85, 60, 40],
  },
  {
    model: 'К',
    vmest: 5,
    tip: 'фронт.',
    tsena: 28000,
    podkl: 1800,
    dostavka: null,
    gab: [85, 60, 40],
  },
];

export const TARIFY_FIPI: readonly Tarif[] = [
  { nazvanie: 'План «700»', abon: 650, vklyucheno: 700, sverkh: 1.5 },
  { nazvanie: 'План «800»', abon: 750, vklyucheno: 800, sverkh: 1 },
  { nazvanie: 'План «Безлимитный»', abon: 900, vklyucheno: null, sverkh: null },
];

/* ── Случайные таблицы для тренажёра ──────────────────────────── */

const MODELI = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'];

/** Единственный минимум и хотя бы два подходящих варианта. */
function khoroshiy(t: Tablica5, podkhodyat: number, summy: number[]): boolean {
  return podkhodyat >= 2 && summy.filter((s) => s === t.otvet).length === 1;
}

function sluchaynayaPlita(r: Sluchay): Tablica5 {
  for (;;) {
    const modeli: Plita[] = MODELI.map((model) => {
      const shirina = r.iz([50, 60]);
      const tsena = r.ot(80, 230) * 100 - 10;
      /* 15 % от цены «…90» — с копейками: такой доставке — только 10 %. */
      const d = r.iz([null, null, 10, 15]);
      return {
        model,
        obem: r.iz([46, 50, 52, 54, 58, 60, 67, 70]),
        tmax: r.iz([250, 255, 260, 270, 275, 280, 300]),
        tsena,
        podkl: r.iz([600, 650, 700, 750, 800, 850, 900, 1100, 1400, 1500, 1800]),
        dostavka: d === 15 && (tsena * 15) % 100 !== 0 ? 10 : d,
        gab: [r.iz([85, 85, 85, 87]), shirina, r.iz([45, 54, 60, 60])] as const,
      };
    }).sort((a, b) => a.tsena - b.tsena);
    modeli.forEach((m, i) => (m.model = MODELI[i]!));
    const u: UslovieePlity = r.iz([true, false])
      ? { shirina: r.iz([50, 60]), obemMin: r.iz([52, 54, 58]) }
      : { glubina: r.iz([54, 60]), tmaxMin: r.iz([260, 270, 275]) };
    const t = zadachaPlity(modeli, u);
    const ok = modeli.filter(
      (m) =>
        (u.shirina === undefined || m.gab[1] === u.shirina) &&
        (u.glubina === undefined || m.gab[2] === u.glubina) &&
        (u.obemMin === undefined || m.obem >= u.obemMin) &&
        (u.tmaxMin === undefined || m.tmax >= u.tmaxMin),
    );
    const summy = ok.map((m) => m.tsena + m.podkl + stoimostDostavki(m.tsena, m.dostavka));
    if (khoroshiy(t, ok.length, summy) && ok.length <= 5) return t;
  }
}

function sluchaynayaStiralka(r: Sluchay): Tablica5 {
  for (;;) {
    const modeli: Stiralka[] = MODELI.map((model) => ({
      model,
      vmest: r.iz([5, 5, 6, 6, 6.5, 7]),
      tip: r.iz(['фронт.', 'верт.'] as const),
      tsena: r.ot(200, 300) * 100,
      podkl: r.ot(17, 63) * 100,
      dostavka: r.iz([null, null, 10, 15]),
      gab: [r.iz([85, 89]), 60, r.iz([40, 42, 44, 45])] as const,
    }));
    const u = { tip: r.iz(['фронт.', 'верт.'] as const), vmestMin: r.iz([6, 6.5]) };
    const t = zadachaStiralki(modeli, u);
    const ok = modeli.filter((m) => m.tip === u.tip && m.vmest >= u.vmestMin);
    const summy = ok.map((m) => m.tsena + m.podkl + stoimostDostavki(m.tsena, m.dostavka));
    if (khoroshiy(t, ok.length, summy) && ok.length <= 4) return t;
  }
}

function sluchaynyyInternet(r: Sluchay): Tablica5 {
  for (;;) {
    const a = r.iz([300, 400, 500, 600, 700]);
    const b = a + r.iz([200, 300, 500]);
    const tarify: Tarif[] = [
      {
        nazvanie: `План «${a}»`,
        abon: r.ot(5, 7) * 100 + r.iz([0, 50]),
        vklyucheno: a,
        sverkh: r.iz([1.5, 2, 2.5]),
      },
      {
        nazvanie: `План «${b}»`,
        abon: r.ot(7, 9) * 100 + r.iz([0, 20, 50]),
        vklyucheno: b,
        sverkh: r.iz([1, 1.5]),
      },
      { nazvanie: 'План «Безлимитный»', abon: r.ot(9, 11) * 100, vklyucheno: null, sverkh: null },
    ];
    const trafik = a + r.ot(1, Math.floor((b - a) / 50)) * 50;
    const t = zadachaInterneta(tarify, trafik);
    const summy = tarify.map((x) =>
      x.vklyucheno === null
        ? x.abon
        : x.abon + Math.max(0, trafik - x.vklyucheno) * (x.sverkh ?? 0),
    );
    /* Ответ — не самый дешёвый по абонентской плате: иначе задача решается не глядя. */
    if (khoroshiy(t, 3, summy) && t.otvet !== tarify[0]!.abon) return t;
  }
}

export function sluchaynayaTablica(r: Sluchay): Tablica5 {
  return r.iz([sluchaynayaPlita, sluchaynayaStiralka, sluchaynyyInternet])(r);
}
