/**
 * База, №6, группа B: наборы — билеты, экскурсии, маршруты, переводчики
 * (покрыть всё и уложиться в сумму), музеи и инструменты (покрыть всё
 * дешевле всего), пиццы (три разные с условиями).
 *
 * Перебор всех наборов строк таблицы (их не больше 63) — и в solve, и в
 * proverka; пересчёт в proverka идёт по битовым маскам независимо.
 */

import { etap, num, otvetStroka, podobrat, spisok, syuzhet, vopros } from '../kirpichi';
import type { Params, Prototip } from '../types';
import { ch, cht, podmnozhestva, tabl, vsePerestanovki } from './obshchee';

/* ── Сюжеты покрытия ──────────────────────────────────────────── */

interface SyuzhetPokrytiya {
  /** Элементы, которые нужно покрыть: в таблице и в тексте. */
  elementy: readonly string[];
  vTekste: string;
  shapka: readonly [string, string, string];
  /** Строка: «билет», «экскурсия»… — для разбора. */
  chto: string;
  chtoMn: string;
  /** Наибольшее число элементов в строке таблицы. */
  maks: number;
  ceny: readonly [number, number];
  /** Текст условия: S — сумма в TeX. */
  tekst: (S: string, strogo: boolean) => string;
}

const ATTRAKCIONY: SyuzhetPokrytiya = {
  elementy: ['Карусель', 'Колесо обозрения', 'Автодром', '«Ромашка»', '«Весёлый тир»'],
  vTekste: 'карусель, колесо обозрения, автодром, «Ромашка» и «Весёлый тир»',
  shapka: ['Номер билета', 'Набор аттракционов', 'Стоимость (руб.)'],
  chto: 'билет',
  chtoMn: 'билеты',
  maks: 2,
  ceny: [100, 600],
  tekst: (S, strogo) =>
    `В городском парке работает $5$ аттракционов: карусель, колесо обозрения, автодром, «Ромашка» и «Весёлый тир». В кассах продаётся $6$ видов билетов, каждый из которых на один или два аттракциона. Сведения о стоимости билетов представлены в таблице. Какие билеты должен купить Андрей, чтобы посетить все пять аттракционов и потратить ${strogo ? 'менее' : 'не более'} $${S}$ рублей? В ответе укажите какой-нибудь один набор номеров билетов без пробелов, запятых и других дополнительных символов.`,
};

const EKSKURSII: SyuzhetPokrytiya = {
  elementy: ['Крепость', 'Загородный дворец', 'Парк', 'Музей живописи'],
  vTekste: 'крепость, загородный дворец, парк и музей живописи',
  shapka: ['Номер экскурсии', 'Посещаемые объекты', 'Стоимость (руб.)'],
  chto: 'экскурсия',
  chtoMn: 'экскурсии',
  maks: 2,
  ceny: [150, 450],
  tekst: (S, strogo) =>
    `Турист подбирает экскурсии. Сведения об экскурсиях представлены в таблице. Пользуясь таблицей, подберите набор экскурсий так, чтобы турист посетил четыре объекта: крепость, загородный дворец, парк и музей живописи, а суммарная стоимость экскурсий ${strogo ? 'была меньше' : 'не превышала'} $${S}$ рублей. В ответе укажите какой-нибудь один набор номеров экскурсий без пробелов, запятых и других дополнительных символов.`,
};

const GORODA: SyuzhetPokrytiya = {
  elementy: ['Владимир', 'Ярославль', 'Суздаль', 'Ростов'],
  vTekste: 'Владимир, Ярославль, Суздаль и Ростов Великий',
  shapka: ['Номер маршрута', 'Посещаемые города', 'Стоимость (руб.)'],
  chto: 'маршрут',
  chtoMn: 'маршруты',
  maks: 3,
  ceny: [1500, 4000],
  tekst: (S, strogo) =>
    `Путешественник из Москвы хочет посетить четыре города Золотого кольца России: Владимир, Ярославль, Суздаль и Ростов Великий. Турагентство предлагает маршруты с посещением некоторых городов Золотого кольца. Сведения о стоимости билетов и маршрутах представлены в таблице. Какие маршруты должен выбрать путешественник, чтобы побывать во всех четырёх городах и затратить ${strogo ? 'менее' : 'не более'} $${S}$ рублей? В ответе укажите какой-нибудь один набор номеров маршрутов без пробелов, запятых и других дополнительных символов.`,
};

const PEREVODCHIKI: SyuzhetPokrytiya = {
  elementy: ['Английский', 'Немецкий', 'Испанский', 'Французский'],
  vTekste: 'английским, немецким, испанским и французским',
  shapka: ['Номер переводчика', 'Языки', 'Стоимость услуг (руб. в день)'],
  chto: 'переводчик',
  chtoMn: 'переводчики',
  maks: 2,
  ceny: [2000, 7000],
  tekst: (S, strogo) =>
    `Для обслуживания международного семинара необходимо собрать группу переводчиков. Сведения о кандидатах представлены в таблице. Пользуясь таблицей, соберите хотя бы одну группу, в которой переводчики вместе владеют всеми четырьмя языками: английским, немецким, испанским и французским, а суммарная стоимость их услуг ${strogo ? 'меньше' : 'не превышает'} $${S}$ рублей в день. В ответе укажите какой-нибудь один набор номеров переводчиков без пробелов, запятых и других дополнительных символов.`,
};

const SYUZHETY_09 = [ATTRAKCIONY, EKSKURSII, GORODA, PEREVODCHIKI];

/** Шаг цен в таблицах наборов, руб. */
const SHAG_CEN = 50;

interface Stroki {
  /** Маски элементов по строкам. */
  maski: number[];
  ceny: number[];
}

function stroki(p: Params): Stroki {
  return { maski: spisok(p, 'm'), ceny: spisok(p, 'c') };
}

function sostav(sy: SyuzhetPokrytiya, mask: number): string {
  const imena = sy.elementy.filter((_, j) => (mask >> j) & 1);
  return imena.map((x, i) => (i === 0 ? x : x.startsWith('«') ? x : x.toLowerCase())).join(', ');
}

/** Наборы строк, покрывающие все элементы, с суммой. */
function pokrytiya(n: number, s: Stroki, vse: number): { nabor: number[]; summa: number }[] {
  return podmnozhestva(n)
    .filter((nabor) => nabor.reduce((m, i) => m | (s.maski[i] ?? 0), 0) === vse)
    .map((nabor) => ({ nabor, summa: nabor.reduce((a, i) => a + (s.ceny[i] ?? 0), 0) }));
}

/** Случайные строки: каждая — один-два (до maks) элемента, все элементы где-то есть. */
function sluchaynyeStroki(rng: Parameters<Prototip['generate']>[0], sy: SyuzhetPokrytiya): Stroki {
  const k = sy.elementy.length;
  const maski: number[] = [];
  while (maski.length < 6) {
    const razmer = rng.int(1, sy.maks);
    const el = rng.sample(
      Array.from({ length: k }, (_, j) => j),
      razmer,
    );
    const m = el.reduce((a, j) => a | (1 << j), 0);
    if (!maski.includes(m)) maski.push(m);
  }
  const ceny = maski.map((m) => {
    const razmer = m.toString(2).replace(/0/g, '').length;
    const [ot, d] = sy.ceny;
    return (
      Math.round(rng.int(ot, d) / SHAG_CEN) * SHAG_CEN + (razmer - 1) * rng.int(0, 4) * SHAG_CEN
    );
  });
  return { maski, ceny };
}

/* ── P09. Набор в пределах суммы: какой-нибудь один ───────────── */

export const P09_06: Prototip = {
  id: 'P09',
  gruppa: 'B',
  title: 'Набор билетов в пределах суммы',
  tip: 'lyuboe',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, SYUZHETY_09.length - 1);
        const sy = SYUZHETY_09[v] ?? ATTRAKCIONY;
        const s = stroki0(sluchaynyeStroki(rng, sy));
        const vse = (1 << sy.elementy.length) - 1;
        const summy = [
          ...new Set(pokrytiya(6, { maski: s.m, ceny: s.c }, vse).map((x) => x.summa)),
        ].sort((a, b) => a - b);
        const strogo = rng.int(0, 1);
        const k = rng.int(0, 1);
        const nizh = summy[k] ?? 0;
        const verh = summy[k + 1] ?? nizh + 500;
        /* Порог между k-й и следующей суммой: подходят наборы до k-й включительно. */
        const S =
          strogo === 1
            ? nizh + SHAG_CEN
            : Math.min(verh - SHAG_CEN, nizh + rng.int(0, 2) * SHAG_CEN);
        return { v, m: s.m, c: s.c, S, strogo } as Params;
      },
      (p) => {
        const ok = podhodyat09(p);
        const sy = syuzhet(SYUZHETY_09, p);
        const vse = (1 << sy.elementy.length) - 1;
        const vseNabory = pokrytiya(6, stroki(p), vse);
        /* Подходит один-два набора, но наборов-покрытий больше: есть из чего выбирать. */
        return (
          ok.length >= 1 &&
          ok.length <= 2 &&
          vseNabory.length >= 3 &&
          ok.every((x) => x.nabor.length >= 2)
        );
      },
    );
  },
  text(p) {
    const sy = syuzhet(SYUZHETY_09, p);
    return sy.tekst(cht(num(p, 'S')), num(p, 'strogo') === 1);
  },
  risunok(p) {
    const sy = syuzhet(SYUZHETY_09, p);
    const s = stroki(p);
    return tabl(
      sy.shapka,
      s.maski.map((m, i) => [String(i + 1), sostav(sy, m), ch(s.ceny[i] ?? 0)]),
    );
  },
  solve(p) {
    const sy = syuzhet(SYUZHETY_09, p);
    const s = stroki(p);
    const ok = podhodyat09(p);
    const S = num(p, 'S');
    const strogo = num(p, 'strogo') === 1;
    const otvet = (ok[0]?.nabor ?? []).map((i) => i + 1).join('');
    const opis = (x: { nabor: number[]; summa: number }) =>
      `${x.nabor.map((i) => `$${i + 1}$`).join(', ')}: $${x.nabor.map((i) => cht(s.ceny[i] ?? 0)).join(' + ')} = ${cht(x.summa)}$`;
    const vse = (1 << sy.elementy.length) - 1;
    const drugie = pokrytiya(6, s, vse)
      .filter((x) => !ok.some((y) => y.nabor.join() === x.nabor.join()))
      .sort((a, b) => a.summa - b.summa)
      .slice(0, 2);
    return {
      otvet,
      dopustimye: ok.flatMap((x) => vsePerestanovki(x.nabor.map((i) => i + 1).join(''))),
      etapy: [
        etap(
          'Как искать',
          `Каждый элемент должен встретиться хотя бы в одной выбранной строке. Начинаю с того, что встречается реже всего, и перебираю варианты.`,
        ),
        etap(
          'Перебираем наборы',
          ...ok.map(
            (x) => `${opis(x)} — ${strogo ? 'меньше' : 'не больше'} $${cht(S)}$, подходит.`,
          ),
          ...drugie.map(
            (x) => `${opis(x)} — ${strogo ? 'не меньше' : 'больше'} $${cht(S)}$, не подходит.`,
          ),
          `Подходит набор ${ok.map((x) => x.nabor.map((i) => i + 1).join('')).join(' или ')} (в любом порядке). ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          `Сколько ${sy.chtoMn === 'экскурсии' ? 'экскурсий' : sy.chtoMn === 'переводчики' ? 'переводчиков' : sy.chtoMn === 'маршруты' ? 'маршрутов' : 'билетов'} в подходящем наборе?`,
          String(ok[0]?.nabor.length ?? 2),
          ['2', '3', '4'],
          S / SHAG_CEN,
          'Чем меньше строк в наборе, тем обычно дешевле — но проверь сумму.',
        ),
        vopros(
          `Какой набор подходит?`,
          otvet,
          [otvet, ...drugie.map((x) => x.nabor.map((i) => i + 1).join(''))],
          S / SHAG_CEN + 1,
          `Проверь, что набор покрывает всё и сумма ${strogo ? 'меньше' : 'не больше'} $${cht(S)}$.`,
        ),
      ],
    };
  },
  proverka(p) {
    const sy = syuzhet(SYUZHETY_09, p);
    const m = spisok(p, 'm');
    const c = spisok(p, 'c');
    const S = num(p, 'S');
    const nado = (1 << sy.elementy.length) - 1;
    let luchshiy = '';
    let luchshayaSumma = Infinity;
    for (let mask = 1; mask < 64; mask += 1) {
      let pokryto = 0;
      let summa = 0;
      let nabor = '';
      for (let i = 0; i < 6; i += 1) {
        if ((mask & (1 << i)) === 0) continue;
        pokryto |= m[i] ?? 0;
        summa += c[i] ?? 0;
        nabor += String(i + 1);
      }
      const vLimite = num(p, 'strogo') === 1 ? summa < S : summa <= S;
      if (pokryto === nado && vLimite && summa < luchshayaSumma) {
        luchshayaSumma = summa;
        luchshiy = nabor;
      }
    }
    return luchshiy;
  },
};

const stroki0 = (s: Stroki) => ({ m: s.maski, c: s.ceny });

/** Подходящие наборы, самый дешёвый первым. */
function podhodyat09(p: Params): { nabor: number[]; summa: number }[] {
  const sy = syuzhet(SYUZHETY_09, p);
  const S = num(p, 'S');
  const strogo = num(p, 'strogo') === 1;
  return pokrytiya(6, stroki(p), (1 << sy.elementy.length) - 1)
    .filter((x) => (strogo ? x.summa < S : x.summa <= S))
    .sort((a, b) => a.summa - b.summa);
}

/* ── P10. Покрыть всё дешевле всего ───────────────────────────── */

const SYUZHETY_10: SyuzhetPokrytiya[] = [
  {
    elementy: ['Эрмитаж', 'Русский музей', 'Петропавловская крепость', 'Исаакиевский собор'],
    vTekste: '',
    shapka: ['Номер маршрута', 'Посещаемые объекты', 'Стоимость (руб.)'],
    chto: 'маршрут',
    chtoMn: 'маршруты',
    maks: 2,
    ceny: [250, 1500],
    tekst: () =>
      'Турист, прибывший в Санкт-Петербург, хочет посетить четыре музея: Эрмитаж, Русский музей, Петропавловскую крепость и Исаакиевский собор. Экскурсионные кассы предлагают маршруты с посещением одного или нескольких объектов. Сведения о стоимости билетов и посещаемых объектах представлены в таблице. Какие маршруты должен выбрать турист, чтобы посетить все четыре музея и потратить на все билеты наименьшую сумму? В ответе запишите набор номеров маршрутов без пробелов, запятых и других дополнительных символов.',
  },
  {
    elementy: ['Лопата', 'Тяпка', 'Вилы', 'Грабли'],
    vTekste: '',
    shapka: ['Номер набора', 'Инструменты', 'Стоимость (руб.)'],
    chto: 'набор',
    chtoMn: 'наборы',
    maks: 2,
    ceny: [120, 460],
    tekst: () =>
      'Для обработки дачного участка дачнику необходимо приобрести лопату, тяпку, вилы и грабли. В магазине продаются наборы инструментов, некоторые наборы состоят только из одного инструмента. Цены приведены в таблице. Пользуясь таблицей, соберите полный комплект необходимых инструментов так, чтобы суммарная стоимость была наименьшей. В ответе для собранного комплекта укажите номера наборов без пробелов, запятых и других дополнительных символов.',
  },
  {
    elementy: ['Краска', 'Кисть', 'Валик', 'Растворитель'],
    vTekste: '',
    shapka: ['Номер набора', 'Состав набора', 'Стоимость (руб.)'],
    chto: 'набор',
    chtoMn: 'наборы',
    maks: 2,
    ceny: [150, 900],
    tekst: () =>
      'Для ремонта нужно купить краску, кисть, валик и растворитель. В строительном магазине продаются наборы, некоторые из них состоят только из одного товара. Цены приведены в таблице. Пользуясь таблицей, соберите полный комплект так, чтобы суммарная стоимость была наименьшей. В ответе укажите номера наборов без пробелов, запятых и других дополнительных символов.',
  },
];

function minimalnye10(p: Params): { nabor: number[]; summa: number }[] {
  const sy = syuzhet(SYUZHETY_10, p);
  return pokrytiya(6, stroki(p), (1 << sy.elementy.length) - 1).sort((a, b) => a.summa - b.summa);
}

export const P10_06: Prototip = {
  id: 'P10',
  gruppa: 'B',
  title: 'Полный комплект за наименьшую сумму',
  tip: 'nomera',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const v = rng.int(0, SYUZHETY_10.length - 1);
        const s = sluchaynyeStroki(rng, SYUZHETY_10[v] ?? EKSKURSII);
        return { v, m: s.maski, c: s.ceny.map((x) => Math.round(x / 10) * 10) } as Params;
      },
      (p) => {
        const vse = minimalnye10(p);
        /* Самый дешёвый набор один, и он не из одних «одиночек»: есть ловушка. */
        return (
          vse.length >= 3 &&
          (vse[0]?.summa ?? 0) < (vse[1]?.summa ?? 0) &&
          (vse[0]?.nabor.length ?? 0) >= 2
        );
      },
    );
  },
  text(p) {
    return syuzhet(SYUZHETY_10, p).tekst('', false);
  },
  risunok(p) {
    const sy = syuzhet(SYUZHETY_10, p);
    const s = stroki(p);
    return tabl(
      sy.shapka,
      s.maski.map((m, i) => [String(i + 1), sostav(sy, m), ch(s.ceny[i] ?? 0)]),
    );
  },
  solve(p) {
    const s = stroki(p);
    const vse = minimalnye10(p);
    const luchshiy = vse[0] ?? { nabor: [], summa: 0 };
    const otvet = luchshiy.nabor.map((i) => i + 1).join('');
    const opis = (x: { nabor: number[]; summa: number }) =>
      `${x.nabor.map((i) => `$${i + 1}$`).join(', ')}: $${x.nabor.map((i) => cht(s.ceny[i] ?? 0)).join(' + ')} = ${cht(x.summa)}$`;
    return {
      otvet,
      etapy: [
        etap(
          'Перебираем полные комплекты',
          'Сравниваю наборы, которые вместе дают всё нужное; лишних строк не беру — они только добавляют стоимость.',
          ...vse.slice(0, 4).map((x) => `${opis(x)}.`),
        ),
        etap(
          'Выбираем самый дешёвый',
          `Наименьшая сумма — $${cht(luchshiy.summa)}$. ${otvetStroka(otvet)}`,
        ),
      ],
      hints: [
        vopros(
          'Какова наименьшая стоимость полного комплекта?',
          `$${cht(luchshiy.summa)}$`,
          vse.slice(1, 4).map((x) => `$${cht(x.summa)}$`),
          luchshiy.summa / 10,
          'Переберите варианты: одна строка с двумя элементами иногда дешевле двух отдельных, иногда дороже.',
        ),
        vopros(
          'Какой набор номеров выбрать?',
          otvet,
          vse.slice(0, 4).map((x) => x.nabor.map((i) => i + 1).join('')),
          luchshiy.summa / 10 + 1,
          'Сравни суммы всех полных комплектов.',
        ),
      ],
    };
  },
  proverka(p) {
    const sy = syuzhet(SYUZHETY_10, p);
    const m = spisok(p, 'm');
    const c = spisok(p, 'c');
    const nado = (1 << sy.elementy.length) - 1;
    let luchshiy = '';
    let min = Infinity;
    for (let mask = 1; mask < 64; mask += 1) {
      let pokryto = 0;
      let summa = 0;
      for (let i = 0; i < 6; i += 1)
        if (mask & (1 << i)) {
          pokryto |= m[i] ?? 0;
          summa += c[i] ?? 0;
        }
      if (pokryto === nado && summa < min) {
        min = summa;
        luchshiy = [0, 1, 2, 3, 4, 5]
          .filter((i) => mask & (1 << i))
          .map((i) => String(i + 1))
          .join('');
      }
    }
    return luchshiy;
  },
};

/* ── P11. Три разные пиццы ─────────────────────────────────────── */

/** [состав, мясная?, с грибами?] */
const PICCY: readonly (readonly [string, boolean, boolean])[] = [
  ['Говядина, оливки, помидоры', true, false],
  ['Ветчина', true, false],
  ['«2 сыра»', false, false],
  ['Курица, грибы, майонез', true, true],
  ['Оливки, сладкий перец, помидоры', false, false],
  ['Ветчина, грибы', true, true],
  ['«4 сыра»', false, false],
  ['Помидоры, сладкий перец', false, false],
  ['«Болоньезе»', true, false],
  ['Куриное филе, ананас, сыр', true, false],
  ['Оливки, грибы, помидоры', false, true],
  ['Грибы, сыр, зелень', false, true],
  ['Пепперони', true, false],
  ['Охотничьи колбаски, грибы', true, true],
];

const NET_PICCY = ['', false, false] as const;
const piccy11 = (p: Params) => spisok(p, 'k').map((i) => PICCY[i] ?? NET_PICCY);

function troyki11(p: Params): { nabor: number[]; summa: number }[] {
  const pz = piccy11(p);
  const c = spisok(p, 'c');
  return podmnozhestva(6)
    .filter((n) => n.length === 3)
    .filter(
      (n) =>
        n.some((i) => pz[i]?.[2]) &&
        n.some((i) => pz[i]?.[1]) &&
        n.some((i) => pz[i]?.[1] === false),
    )
    .map((n) => ({ nabor: n, summa: n.reduce((a, i) => a + (c[i] ?? 0), 0) }))
    .sort((a, b) => a.summa - b.summa);
}

export const P11_06: Prototip = {
  id: 'P11',
  gruppa: 'B',
  title: 'Три пиццы с условиями',
  tip: 'lyuboe',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => {
        const k = rng.sample(
          PICCY.map((_, i) => i),
          6,
        );
        const c = k.map(() => rng.int(24, 50) * 10);
        const troyki = troyki11({ k, c });
        const k1 = rng.int(0, 1);
        const S = Math.round(((troyki[k1]?.summa ?? 0) + rng.int(0, 4) * 10) / 50) * 50;
        return { k, c, S } as Params;
      },
      (p) => {
        const ok = troyki11(p).filter((x) => x.summa <= num(p, 'S'));
        return ok.length >= 1 && ok.length <= 2 && troyki11(p).length >= 4;
      },
    );
  },
  text(p) {
    return `В таблице представлены сведения о пиццах в интернет-магазине. Виталию нужно купить три разные пиццы так, чтобы среди них была хотя бы одна с грибами, хотя бы одна вегетарианская и хотя бы одна мясная. Какие пиццы должен выбрать Виталий, если он рассчитывает потратить на всё не более $${cht(num(p, 'S'))}$ рублей? В ответе укажите какой-нибудь один набор номеров пицц без пробелов, запятых и других дополнительных символов.`;
  },
  risunok(p) {
    const pz = piccy11(p);
    const c = spisok(p, 'c');
    return tabl(
      ['Номер пиццы', 'Состав / название', 'Тип', 'Стоимость (руб.)'],
      pz.map((x, i) => [String(i + 1), x[0], x[1] ? 'Мясная' : 'Вегетарианская', ch(c[i] ?? 0)]),
    );
  },
  solve(p) {
    const pz = piccy11(p);
    const c = spisok(p, 'c');
    const S = num(p, 'S');
    const vse = troyki11(p);
    const ok = vse.filter((x) => x.summa <= S);
    const otvet = (ok[0]?.nabor ?? []).map((i) => i + 1).join('');
    const griby = pz.map((x, i) => (x[2] ? i + 1 : 0)).filter((x) => x > 0);
    const opis = (x: { nabor: number[]; summa: number }) =>
      `${x.nabor.map((i) => `$${i + 1}$`).join(', ')}: $${x.nabor.map((i) => cht(c[i] ?? 0)).join(' + ')} = ${cht(x.summa)}$`;
    return {
      otvet,
      dopustimye: ok.flatMap((x) => vsePerestanovki(x.nabor.map((i) => i + 1).join(''))),
      etapy: [
        etap(
          'Начинаем с грибов',
          `Пиццы с грибами: ${griby.map((k) => `$${k}$`).join(', ')}. Одна из них обязательно в наборе.`,
          'К ней добавляю самые дешёвые так, чтобы были и мясная, и вегетарианская.',
        ),
        etap(
          'Проверяем суммы',
          ...ok.map((x) => `${opis(x)} — не больше $${cht(S)}$, подходит.`),
          ...vse
            .filter((x) => x.summa > S)
            .slice(0, 2)
            .map((x) => `${opis(x)} — больше $${cht(S)}$.`),
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какие пиццы с грибами?',
          griby.join(', '),
          [
            pz
              .map((x, i) => (x[1] ? i + 1 : 0))
              .filter((k) => k > 0)
              .join(', '),
            pz
              .map((x, i) => (x[1] ? 0 : i + 1))
              .filter((k) => k > 0)
              .join(', '),
          ],
          S / 50,
          'Грибы указаны в составе.',
        ),
        vopros(
          'Какая наименьшая сумма за три подходящие пиццы?',
          `$${cht(vse[0]?.summa ?? 0)}$`,
          vse.slice(1, 4).map((x) => `$${cht(x.summa)}$`),
          S / 50 + 1,
          'Нужны три разные пиццы: хотя бы одна с грибами, одна мясная и одна вегетарианская.',
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    const c = spisok(p, 'c');
    const S = num(p, 'S');
    let luchshiy = '';
    let min = Infinity;
    for (let a = 0; a < 6; a += 1)
      for (let b = a + 1; b < 6; b += 1)
        for (let d = b + 1; d < 6; d += 1) {
          const tri = [a, b, d].map((i) => PICCY[k[i] ?? 0] ?? NET_PICCY);
          const ok = tri.some((x) => x?.[2]) && tri.some((x) => x?.[1]) && tri.some((x) => !x?.[1]);
          const summa = (c[a] ?? 0) + (c[b] ?? 0) + (c[d] ?? 0);
          if (ok && summa <= S && summa < min) {
            min = summa;
            luchshiy = `${a + 1}${b + 1}${d + 1}`;
          }
        }
    return luchshiy;
  },
};
