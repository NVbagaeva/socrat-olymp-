/**
 * База, задание №1 «Простейшие текстовые задачи»: прототипы тренажёра.
 *
 * Четыре группы — те, что встречаются в №1 базового ЕГЭ: округление
 * вверх (хватит ли упаковок, мест, автобусов), округление вниз (сколько
 * можно купить, на сколько дней хватит), покупки и сдача, движение и
 * перевод единиц. Числа подбирает генератор; тексты — свои, не копии
 * задач открытого банка.
 *
 * Деньги считаются в копейках, длины и массы — в целых мелких единицах,
 * поэтому ответ получается точно, без плавающей точки. proverka
 * пересчитывает ответ другим путём: перебором по одному предмету,
 * по дням, по минутам.
 */

import { slovo } from '../chisla';
import {
  chTekst,
  chTex,
  chTexKl,
  chislo,
  etap,
  num,
  otvetStroka,
  podobrat,
  rubKop,
  syuzhet,
  vopros,
} from '../kirpichi';
import type { GruppaBazy, HintStep, Params, Prototip, Resheno } from '../types';

export const GRUPPY_01: GruppaBazy[] = [
  { id: 'A', nazvanie: 'Округление вверх', znak: '\\lceil x \\rceil', ton: 'blue' },
  { id: 'B', nazvanie: 'Округление вниз', znak: '\\lfloor x \\rfloor', ton: 'orange' },
  { id: 'C', nazvanie: 'Покупки, сдача, тарифы', znak: '1000 - x', ton: 'green' },
  { id: 'D', nazvanie: 'Движение и единицы', znak: 'v \\cdot t', ton: 'navy' },
];

/* ── Общие разборы ─────────────────────────────────────────────── */

/** Деление с остатком в TeX: «57 : 5 = 11» или «57 : 5 = 11 (ост. 2)». */
function delenie(a: number, b: number): string {
  const q = Math.floor(a / b);
  const r = a % b;
  return r === 0 ? `${a} : ${b} = ${q}` : `${a} : ${b} = ${q}\\ (\\text{ост. } ${r})`;
}

/**
 * Округление вверх: всего nuzhno единиц, в одну упаковку (место,
 * автобус) входит naOdin. Если есть остаток, нужна ещё одна.
 */
function vverh(o: {
  nuzhno: number;
  naOdin: number;
  /** Шаги до деления: как получили nuzhno. */
  podgotovka: { title: string; lines: string[] }[];
  /** «пачек клея», «автобусов». */
  chego: readonly [string, string, string];
  /** Почему вверх — словами сюжета. */
  pochemu: string;
  /** Неверное «всего» — типичная ошибка (забыли часть). */
  lovushka?: number;
  /** Вопрос подсказки про «всего». */
  voprosVsego?: string;
  sdvig: number;
}): Resheno {
  const { nuzhno: n, naOdin: k } = o;
  const q = Math.floor(n / k);
  const otvet = String(n % k === 0 ? q : q + 1);
  const hints: HintStep[] = [];
  if (o.lovushka !== undefined) {
    hints.push(
      vopros(
        o.voprosVsego ?? 'Сколько всего нужно разместить?',
        String(n),
        [String(o.lovushka), String(n - (o.lovushka - n))].filter((x) => Number(x) > 0),
        o.sdvig,
        'Считаем всех, о ком говорится в условии.',
      ),
    );
  }
  hints.push(
    vopros(
      `Чему равно частное $${n} : ${k}$?`,
      n % k === 0 ? String(q) : `${q} и остаток ${n % k}`,
      n % k === 0 ? [String(q + 1), String(q - 1)] : [String(q), `${q + 1} и остаток ${n % k}`],
      o.sdvig + 1,
    ),
    vopros(
      'Какой ответ записать?',
      otvet,
      n % k === 0 ? [String(q + 1), String(q - 1)] : [String(q), String(q + 2)],
      o.sdvig + 2,
      o.pochemu,
    ),
  );
  return {
    otvet,
    etapy: [
      ...o.podgotovka.map((s) => etap(s.title, ...s.lines)),
      etap('Делим', `$${delenie(n, k)}$.`),
      etap(
        'Округляем вверх',
        n % k === 0
          ? `Делится нацело: нужно ровно $${q}$ ${slovo(q, o.chego)}.`
          : `${o.pochemu} Остаток $${n % k}$ тоже нужно разместить, значит, нужна ещё одна: $${q} + 1 = ${otvet}$.`,
        otvetStroka(otvet),
      ),
    ],
    hints,
  };
}

/** Перебор: сколько упаковок по k закрывают n. */
function pereborVverh(n: number, k: number): string {
  let upakovok = 0;
  for (let ostalos = n; ostalos > 0; ostalos -= k) upakovok += 1;
  return String(upakovok);
}

/** Перебор: сколько раз по k можно отнять от n. */
function pereborVniz(n: number, k: number): number {
  let raz = 0;
  for (let ostalos = n; ostalos >= k; ostalos -= k) raz += 1;
  return raz;
}

/** Округление вниз: на den рублей по cena за штуку. */
function vniz(o: {
  vsego: number;
  cena: number;
  podgotovka?: { title: string; lines: string[] }[];
  chego: readonly [string, string, string];
  pochemu: string;
  sdvig: number;
  /** Последний шаг после округления (букет, акция) — свой. */
  dalshe?: { otvet: number; title: string; lines: string[]; hint: HintStep };
}): Resheno {
  const { vsego: n, cena: k } = o;
  const q = Math.floor(n / k);
  const itog = o.dalshe?.otvet ?? q;
  const otvet = String(itog);
  return {
    otvet,
    etapy: [
      ...(o.podgotovka ?? []).map((s) => etap(s.title, ...s.lines)),
      etap('Делим', `$${delenie(n, k)}$.`),
      etap(
        'Округляем вниз',
        n % k === 0
          ? `Делится нацело: ровно $${q}$ ${slovo(q, o.chego)}.`
          : `${o.pochemu} Остатка $${n % k}$ на ещё одну не хватит: берём $${q}$.`,
        ...(o.dalshe === undefined ? [otvetStroka(otvet)] : []),
      ),
      ...(o.dalshe === undefined
        ? []
        : [etap(o.dalshe.title, ...o.dalshe.lines, otvetStroka(otvet))]),
    ],
    hints: [
      vopros(
        `Чему равно частное $${n} : ${k}$?`,
        n % k === 0 ? String(q) : `${q} и остаток ${n % k}`,
        n % k === 0
          ? [String(q + 1), String(q - 1)]
          : [String(q + 1), `${q - 1} и остаток ${n % k}`],
        o.sdvig,
      ),
      vopros(
        'Сколько получится?',
        String(q),
        [String(q + 1), String(q - 1)],
        o.sdvig + 1,
        o.pochemu,
      ),
      ...(o.dalshe === undefined ? [] : [o.dalshe.hint]),
    ],
  };
}

/* ══ Группа A. Округление вверх ═══════════════════════════════════ */

/* ── P01. Упаковки на ремонт ──────────────────────────────────── */

const REMONT = [
  {
    nachalo: (n: number) =>
      `Для ремонта требуется ${n} ${slovo(n, ['рулон', 'рулона', 'рулонов'])} обоев.`,
    vopros: (k: number) =>
      `Какое наименьшее количество пачек обойного клея нужно для такого ремонта, если 1 пачка клея рассчитана на ${k} ${slovo(k, ['рулон', 'рулона', 'рулонов'])}?`,
    chto: 'рулоны',
  },
  {
    nachalo: (n: number) =>
      `Для облицовки стены требуется ${n} ${slovo(n, ['плитка', 'плитки', 'плиток'])}.`,
    vopros: (k: number) =>
      `Какое наименьшее количество мешков плиточного клея нужно купить, если одного мешка хватает на ${k} ${slovo(k, ['плитку', 'плитки', 'плиток'])}?`,
    chto: 'плитки',
  },
  {
    nachalo: (n: number) =>
      `Для сборки мебели нужно ${n} ${slovo(n, ['шуруп', 'шурупа', 'шурупов'])}.`,
    vopros: (k: number) =>
      `Шурупы продаются в коробках по ${k} штук. Какое наименьшее количество коробок нужно купить?`,
    chto: 'шурупы',
  },
] as const;

const P01: Prototip = {
  id: 'P01',
  gruppa: 'A',
  title: 'Упаковки на ремонт',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const { n, k } = podobrat(
      () => ({ n: rng.int(31, 99), k: rng.int(4, 12) }),
      ({ n, k }) => n % k !== 0 && n > 3 * k,
    );
    return { n, k, v: rng.int(0, REMONT.length - 1) };
  },
  text(p) {
    const s = syuzhet(REMONT, p);
    return `${s.nachalo(num(p, 'n'))} ${s.vopros(num(p, 'k'))}`;
  },
  solve(p) {
    const s = syuzhet(REMONT, p);
    return vverh({
      nuzhno: num(p, 'n'),
      naOdin: num(p, 'k'),
      podgotovka: [],
      chego: ['упаковка', 'упаковки', 'упаковок'],
      pochemu: `Упаковок должно хватить на все ${s.chto}.`,
      sdvig: num(p, 'n'),
    });
  },
  proverka(p) {
    return pereborVverh(num(p, 'n'), num(p, 'k'));
  },
};

/* ── P02. Места: палатки, комнаты, каюты ──────────────────────── */

const MESTA = [
  {
    text: (n: number, k: number) =>
      `В школе есть ${['', '', 'двух', 'трёх', 'четырёх', 'пяти', 'шести', 'семи', 'восьми'][k]}местные туристические палатки. Какое наименьшее число палаток нужно взять в поход, в котором участвует ${n} ${slovo(n, ['человек', 'человека', 'человек'])}?`,
    chego: ['палатка', 'палатки', 'палаток'],
  },
  {
    text: (n: number, k: number) =>
      `В общежитии института в каждой комнате можно поселить не более ${['', '', 'двух', 'трёх', 'четырёх', 'пяти', 'шести', 'семи', 'восьми'][k]} человек. Какое наименьшее количество комнат нужно для поселения ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'иногороднего студента' : 'иногородних студентов'}?`,
    chego: ['комната', 'комнаты', 'комнат'],
  },
  {
    text: (n: number, k: number) =>
      `В каждую лодку на прокате помещается не более ${['', '', 'двух', 'трёх', 'четырёх', 'пяти', 'шести', 'семи', 'восьми'][k]} человек. Какое наименьшее число лодок нужно взять, чтобы покатать на озере ${n} ${slovo(n, ['школьника', 'школьников', 'школьников'])} за один раз?`,
    chego: ['лодка', 'лодки', 'лодок'],
  },
] as const;

const P02: Prototip = {
  id: 'P02',
  gruppa: 'A',
  title: 'Палатки, комнаты, лодки',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, MESTA.length - 1);
    const { n, k } = podobrat(
      () => ({ n: rng.int(13, 95), k: rng.int(2, 6) }),
      ({ n, k }) => n % k !== 0 && n > 4 * k,
    );
    return { n, k, v };
  },
  text(p) {
    return syuzhet(MESTA, p).text(num(p, 'n'), num(p, 'k'));
  },
  solve(p) {
    const n = num(p, 'n');
    return vverh({
      nuzhno: n,
      naOdin: num(p, 'k'),
      podgotovka: [],
      chego: syuzhet(MESTA, p).chego,
      pochemu: `Место нужно всем ${n} людям, никого нельзя оставить.`,
      sdvig: n,
    });
  },
  proverka(p) {
    return pereborVverh(num(p, 'n'), num(p, 'k'));
  },
};

/* ── P03. Автобусы и шлюпки: две группы людей ─────────────────── */

const DVE_GRUPPY = [
  {
    text: (a: number, b: number, k: number) =>
      `В летнем лагере ${a} ${slovo(a, ['ребёнок', 'ребёнка', 'детей'])} и ${b} ${slovo(b, ['воспитатель', 'воспитателя', 'воспитателей'])}. В одном автобусе можно перевозить не более ${k} пассажиров. Какое наименьшее количество таких автобусов понадобится, чтобы за один раз перевезти всех из лагеря в город?`,
    chego: ['автобус', 'автобуса', 'автобусов'],
    kto: 'Детей и воспитателей',
  },
  {
    text: (a: number, b: number, k: number) =>
      `Теплоход рассчитан на ${a} ${slovo(a, ['пассажира', 'пассажиров', 'пассажиров'])} и ${b} ${slovo(b, ['члена', 'членов', 'членов'])} команды. Каждая спасательная шлюпка может вместить ${k} человек. Какое наименьшее число шлюпок должно быть на теплоходе, чтобы в случае необходимости в них можно было разместить всех пассажиров и всех членов команды?`,
    chego: ['шлюпка', 'шлюпки', 'шлюпок'],
    kto: 'Пассажиров и команды',
  },
  {
    text: (a: number, b: number, k: number) =>
      `На экскурсию едут ${a} ${slovo(a, ['школьник', 'школьника', 'школьников'])} и ${b} ${slovo(b, ['учитель', 'учителя', 'учителей'])}. В один микроавтобус помещается ${k} пассажиров. Какое наименьшее число микроавтобусов нужно заказать?`,
    chego: ['микроавтобус', 'микроавтобуса', 'микроавтобусов'],
    kto: 'Школьников и учителей',
  },
] as const;

const P03: Prototip = {
  id: 'P03',
  gruppa: 'A',
  title: 'Автобусы и шлюпки',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, DVE_GRUPPY.length - 1);
    const { a, b, k } = podobrat(
      () =>
        v === 1
          ? { a: rng.int(60, 80) * 10, b: rng.int(4, 8) * 5, k: rng.pick([40, 50, 60, 70, 80]) }
          : v === 0
            ? { a: rng.int(140, 260), b: rng.int(18, 30), k: rng.pick([20, 30, 40, 45, 50, 52]) }
            : { a: rng.int(40, 90), b: rng.int(3, 8), k: rng.pick([12, 15, 16, 18, 20]) },
      ({ a, b, k }) => (a + b) % k !== 0 && Math.floor(a / k) !== Math.ceil((a + b) / k) - 1,
    );
    return { a, b, k, v };
  },
  text(p) {
    return syuzhet(DVE_GRUPPY, p).text(num(p, 'a'), num(p, 'b'), num(p, 'k'));
  },
  solve(p) {
    const s = syuzhet(DVE_GRUPPY, p);
    const a = num(p, 'a');
    const b = num(p, 'b');
    return vverh({
      nuzhno: a + b,
      naOdin: num(p, 'k'),
      podgotovka: [
        {
          title: 'Считаем всех',
          lines: [`${s.kto} вместе: $${a} + ${b} = ${a + b}$.`],
        },
      ],
      chego: s.chego,
      pochemu: 'Места должны быть у всех, никого нельзя оставить.',
      lovushka: a,
      sdvig: a + b,
    });
  },
  proverka(p) {
    return pereborVverh(num(p, 'a') + num(p, 'b'), num(p, 'k'));
  },
};

/* ── P04. Расход по дням: чай, бумага ─────────────────────────── */

const RASHOD = [
  {
    text: (r: number, d: number, k: number) =>
      `Каждый день во время конференции расходуется ${r} ${slovo(r, ['пакетик', 'пакетика', 'пакетиков'])} чая. Конференция длится ${d} ${slovo(d, ['день', 'дня', 'дней'])}. В пачке чая ${k} пакетиков. Какого наименьшего количества пачек чая хватит на все дни конференции?`,
    edinica: ['день', 'дня', 'дней'] as const,
    chto: 'пакетиков',
  },
  {
    text: (r: number, d: number, k: number) =>
      `В пачке ${k} листов бумаги формата А4. За неделю в офисе расходуется ${r} ${slovo(r, ['лист', 'листа', 'листов'])}. Какого наименьшего количества пачек бумаги хватит на ${d} ${slovo(d, ['неделю', 'недели', 'недель'])}?`,
    edinica: ['неделю', 'недели', 'недель'] as const,
    chto: 'листов',
  },
  {
    text: (r: number, d: number, k: number) =>
      `На каждый урок рисования в художественной школе уходит ${r} ${slovo(r, ['лист', 'листа', 'листов'])} ватмана. В четверти ${d} ${slovo(d, ['урок', 'урока', 'уроков'])}. Ватман продаётся в упаковках по ${k} листов. Какого наименьшего количества упаковок хватит на всю четверть?`,
    edinica: ['урок', 'урока', 'уроков'] as const,
    chto: 'листов',
  },
] as const;

const P04: Prototip = {
  id: 'P04',
  gruppa: 'A',
  title: 'Расход за несколько дней',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, RASHOD.length - 1);
    const { r, d, k } = podobrat(
      () =>
        v === 0
          ? { r: rng.int(4, 9) * 10, d: rng.int(4, 9), k: rng.pick([50, 75, 100]) }
          : v === 1
            ? { r: rng.int(9, 19) * 100, d: rng.int(2, 8), k: rng.pick([250, 500]) }
            : { r: rng.int(12, 30), d: rng.int(8, 12), k: rng.pick([50, 100]) },
      ({ r, d, k }) => (r * d) % k !== 0,
    );
    return { r, d, k, v };
  },
  text(p) {
    return syuzhet(RASHOD, p).text(num(p, 'r'), num(p, 'd'), num(p, 'k'));
  },
  solve(p) {
    const s = syuzhet(RASHOD, p);
    const r = num(p, 'r');
    const d = num(p, 'd');
    return vverh({
      nuzhno: r * d,
      naOdin: num(p, 'k'),
      podgotovka: [
        {
          title: 'Сколько нужно всего',
          lines: [`За ${d} ${slovo(d, s.edinica)}: $${r} \\cdot ${d} = ${r * d}$ ${s.chto}.`],
        },
      ],
      voprosVsego: 'Сколько нужно на весь срок?',
      chego: ['упаковка', 'упаковки', 'упаковок'],
      pochemu: 'Упаковок должно хватить на весь срок.',
      lovushka: r,
      sdvig: r + d,
    });
  },
  proverka(p) {
    let vsego = 0;
    for (let i = 0; i < num(p, 'd'); i += 1) vsego += num(p, 'r');
    return pereborVverh(vsego, num(p, 'k'));
  },
};

/* ── P05. Граммы и килограммы: краска, сахар, кислота ─────────── */

const GRAMMY = [
  {
    text: (r: number, s: number, k: number) =>
      `Для покраски 1 кв. м потолка требуется ${r} г краски. Краска продаётся в банках по ${k} кг. Какое наименьшее количество банок краски нужно для покраски потолка площадью ${s} кв. м?`,
    shag: (r: number, s: number) => `На $${s}$ кв. м: $${r} \\cdot ${s} = ${r * s}$ г краски.`,
    chego: ['банка', 'банки', 'банок'],
  },
  {
    text: (r: number, s: number, k: number) =>
      `В летнем лагере на каждого участника полагается ${r} г сахара в день. В лагере ${s} ${slovo(s, ['человек', 'человека', 'человек'])}. Какое наименьшее количество ${k === 1 ? 'килограммовых' : `${k}-килограммовых`} упаковок сахара нужно на весь лагерь на 7 дней?`,
    shag: (r: number, s: number) =>
      `За день: $${r} \\cdot ${s} = ${r * s}$ г. За 7 дней: $${r * s} \\cdot 7 = ${r * s * 7}$ г.`,
    chego: ['упаковка', 'упаковки', 'упаковок'],
  },
] as const;

const P05: Prototip = {
  id: 'P05',
  gruppa: 'A',
  title: 'Граммы в килограммовых упаковках',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, GRAMMY.length - 1);
    const { r, s, k } = podobrat(
      () =>
        v === 0
          ? { r: rng.int(12, 30) * 10, s: rng.int(20, 70), k: rng.pick([2, 3, 5]) }
          : { r: rng.pick([20, 25, 30, 40, 50]), s: rng.int(120, 260), k: 1 },
      ({ r, s, k }) => (r * s * (v === 1 ? 7 : 1)) % (k * 1000) !== 0,
    );
    return { r, s, k, v };
  },
  text(p) {
    return syuzhet(GRAMMY, p).text(num(p, 'r'), num(p, 's'), num(p, 'k'));
  },
  solve(p) {
    const s = syuzhet(GRAMMY, p);
    const r = num(p, 'r');
    const pl = num(p, 's');
    const k = num(p, 'k');
    const g = r * pl * (num(p, 'v') === 1 ? 7 : 1);
    return vverh({
      nuzhno: g,
      naOdin: k * 1000,
      podgotovka: [
        { title: 'Сколько нужно всего', lines: [s.shag(r, pl)] },
        { title: 'Переводим в граммы', lines: [`В упаковке $${k}$ кг $= ${k * 1000}$ г.`] },
      ],
      chego: s.chego,
      pochemu: 'Упаковок должно хватить на весь объём.',
      sdvig: r + pl,
    });
  },
  proverka(p) {
    let g = 0;
    const dney = num(p, 'v') === 1 ? 7 : 1;
    for (let i = 0; i < num(p, 's') * dney; i += 1) g += num(p, 'r');
    return pereborVverh(g, num(p, 'k') * 1000);
  },
};

/* ── P06. Литры и пакетики: маринад ───────────────────────────── */

const P06: Prototip = {
  id: 'P06',
  gruppa: 'A',
  title: 'Рецепт на несколько литров',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({ g: rng.int(8, 16), l: rng.int(5, 12), k: rng.pick([10, 15, 20, 25]) }),
      ({ g, l, k }) => (g * l) % k !== 0 && g !== k,
    );
  },
  text(p) {
    const l = num(p, 'l');
    return `Для приготовления маринада на 1 литр воды требуется ${num(p, 'g')} г лимонной кислоты. Лимонная кислота продаётся в пакетиках по ${num(p, 'k')} г. Какое наименьшее число пакетиков нужно хозяйке для приготовления ${l} ${slovo(l, ['литра', 'литров', 'литров'])} маринада?`;
  },
  solve(p) {
    const g = num(p, 'g');
    const l = num(p, 'l');
    return vverh({
      nuzhno: g * l,
      naOdin: num(p, 'k'),
      podgotovka: [{ title: 'Сколько нужно кислоты', lines: [`$${g} \\cdot ${l} = ${g * l}$ г.`] }],
      chego: ['пакетик', 'пакетика', 'пакетиков'],
      pochemu: 'Кислоты должно хватить на весь маринад.',
      voprosVsego: 'Сколько кислоты нужно всего?',
      lovushka: g,
      sdvig: g + l,
    });
  },
  proverka(p) {
    return pereborVverh(num(p, 'g') * num(p, 'l'), num(p, 'k'));
  },
};

/* ══ Группа B. Округление вниз ════════════════════════════════════ */

/* ── P07. Сколько можно купить ────────────────────────────────── */

const KUPIT = [
  ['Сырок', 'сырков'],
  ['Йогурт', 'йогуртов'],
  ['Тетрадь', 'тетрадей'],
  ['Карандаш', 'карандашей'],
  ['Булочка', 'булочек'],
] as const;

const P07: Prototip = {
  id: 'P07',
  gruppa: 'B',
  title: 'Сколько можно купить',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const { c, d } = podobrat(
      () => ({ c: rng.int(11, 39), d: rng.int(8, 30) * 10 }),
      ({ c, d }) => d % c !== 0 && d > 4 * c,
    );
    return { c, d, v: rng.int(0, KUPIT.length - 1) };
  },
  text(p) {
    const [kto, kogo] = syuzhet(KUPIT, p);
    const c = num(p, 'c');
    return `${kto} стоит ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])}. Какое наибольшее число ${kogo} можно купить на ${num(p, 'd')} рублей?`;
  },
  solve(p) {
    return vniz({
      vsego: num(p, 'd'),
      cena: num(p, 'c'),
      chego: ['штука', 'штуки', 'штук'],
      pochemu: 'Купить можно только целое число, и денег должно хватить.',
      sdvig: num(p, 'd'),
    });
  },
  proverka(p) {
    let shtuk = 0;
    for (let potracheno = num(p, 'c'); potracheno <= num(p, 'd'); potracheno += num(p, 'c')) {
      shtuk += 1;
    }
    return String(shtuk);
  },
};

/* ── P08. Тариф «каждый вечер» ────────────────────────────────── */

const P08: Prototip = {
  id: 'P08',
  gruppa: 'B',
  title: 'Тариф со списанием каждый день',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => ({ f: rng.int(11, 29), m: rng.int(2, 7) * 100 }),
      ({ f, m }) => m % f !== 0,
    );
  },
  text(p) {
    const f = num(p, 'f');
    const r = slovo(f, ['рубль', 'рубля', 'рублей']);
    return `По тарифному плану «Каждый день» компания сотовой связи каждый вечер снимает со счёта абонента ${f} ${r}. Если на счёте осталось меньше ${f} ${slovo(f, ['рубля', 'рублей', 'рублей'])}, то на следующее утро номер блокируют до пополнения счёта. Сегодня утром у Лизы на счёте было ${num(p, 'm')} рублей. Сколько дней (включая сегодняшний) она сможет пользоваться телефоном, не пополняя счёта?`;
  },
  solve(p) {
    return vniz({
      vsego: num(p, 'm'),
      cena: num(p, 'f'),
      chego: ['день', 'дня', 'дней'],
      pochemu: 'Каждый день оплачивается целиком, неоплаченный день номер заблокирован.',
      sdvig: num(p, 'm') + num(p, 'f'),
    });
  },
  proverka(p) {
    /* Моделируем по дням: утром номер работает, если не заблокирован. */
    let schet = num(p, 'm');
    let dney = 0;
    for (;;) {
      dney += 1;
      schet -= num(p, 'f');
      if (schet < num(p, 'f')) break;
    }
    return String(dney);
  },
};

/* ── P09. Букет из нечётного числа цветов ─────────────────────── */

const CVETY = [
  ['Ромашки', 'ромашек'],
  ['Тюльпаны', 'тюльпанов'],
  ['Розы', 'роз'],
  ['Хризантемы', 'хризантем'],
] as const;

const P09: Prototip = {
  id: 'P09',
  gruppa: 'B',
  title: 'Букет из нечётного числа цветов',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    const { c, d } = podobrat(
      () => ({ c: rng.int(4, 12) * 5, d: rng.int(3, 12) * 100 }),
      ({ c, d }) => Math.floor(d / c) % 2 === 0 && Math.floor(d / c) >= 4 && d % c !== 0,
    );
    return { c, d, v: rng.int(0, CVETY.length - 1) };
  },
  text(p) {
    const [kto, kogo] = syuzhet(CVETY, p);
    return `На день рождения полагается дарить букет из нечётного числа цветов. ${kto} стоят ${num(p, 'c')} рублей за штуку. У Вани есть ${num(p, 'd')} рублей. Из какого наибольшего числа ${kogo} он может купить букет Маше на день рождения?`;
  },
  solve(p) {
    const q = Math.floor(num(p, 'd') / num(p, 'c'));
    return vniz({
      vsego: num(p, 'd'),
      cena: num(p, 'c'),
      chego: ['цветок', 'цветка', 'цветков'],
      pochemu: 'Денег должно хватить.',
      sdvig: q,
      dalshe: {
        otvet: q - 1,
        title: 'Делаем число нечётным',
        lines: [
          `$${q}$ — чётное, такой букет дарить нельзя. Берём на один цветок меньше: $${q} - 1 = ${q - 1}$.`,
        ],
        hint: vopros(
          `Хватает на $${q}$ цветков. Сколько будет в букете?`,
          String(q - 1),
          [String(q), String(q + 1)],
          q,
          'Число цветов должно быть нечётным, а больше купить нельзя.',
        ),
      },
    });
  },
  proverka(p) {
    let luchshiy = 0;
    for (let n = 1; n * num(p, 'c') <= num(p, 'd'); n += 1) if (n % 2 === 1) luchshiy = n;
    return String(luchshiy);
  },
};

/* ── P10. Акция «две по цене трёх» ────────────────────────────── */

const AKCIYA = [
  ['Шоколадка', 'шоколадки', 'шоколадок'],
  ['Пачка печенья', 'пачки печенья', 'пачек печенья'],
  ['Банка сока', 'банки сока', 'банок сока'],
] as const;

const P10: Prototip = {
  id: 'P10',
  gruppa: 'B',
  title: 'Акция: две по цене трёх',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    const { c, d } = podobrat(
      () => ({ c: rng.int(4, 9) * 5, d: rng.int(12, 40) * 10 }),
      ({ c, d }) => Math.floor(d / c) % 2 === 1 && Math.floor(d / c) >= 5,
    );
    return { c, d, v: rng.int(0, AKCIYA.length - 1) };
  },
  text(p) {
    const [kto, dve, kogo] = syuzhet(AKCIYA, p);
    return `${kto} стоит ${num(p, 'c')} рублей. В воскресенье в супермаркете действует специальное предложение: заплатив за две ${dve}, покупатель получает три (одну в подарок). Какое наибольшее количество ${kogo} можно получить на ${num(p, 'd')} рублей в воскресенье?`;
  },
  solve(p) {
    const q = Math.floor(num(p, 'd') / num(p, 'c'));
    const podarkov = Math.floor(q / 2);
    return vniz({
      vsego: num(p, 'd'),
      cena: num(p, 'c'),
      chego: ['штука', 'штуки', 'штук'],
      pochemu: 'Оплатить можно только целое число.',
      sdvig: q,
      dalshe: {
        otvet: q + podarkov,
        title: 'Добавляем подарки',
        lines: [
          `За каждые две оплаченные — одна в подарок. Пар среди $${q}$: $${q} : 2 = ${podarkov}$ (одна остаётся без пары).`,
          `Всего: $${q} + ${podarkov} = ${q + podarkov}$.`,
        ],
        hint: vopros(
          `Оплачено $${q}$. Сколько будет подарков?`,
          String(podarkov),
          [String(podarkov + 1), String(Math.floor(q / 3))],
          q,
          'Подарок дают за каждую пару оплаченных.',
        ),
      },
    });
  },
  proverka(p) {
    let dengi = num(p, 'd');
    let oplacheno = 0;
    let poluchil = 0;
    while (dengi >= num(p, 'c')) {
      dengi -= num(p, 'c');
      oplacheno += 1;
      poluchil += 1;
      if (oplacheno % 2 === 0) poluchil += 1;
    }
    return String(poluchil);
  },
};

/* ── P11. Окупаемость: экономия превысит затраты ──────────────── */

const P11: Prototip = {
  id: 'P11',
  gruppa: 'B',
  title: 'Когда экономия окупит покупку',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => ({ u: rng.int(30, 70) * 100, a: rng.int(14, 25) * 100, b: rng.int(8, 16) * 100 }),
      ({ u, a, b }) => a - b >= 300 && u / (a - b) > 2 && u / (a - b) < 15,
    );
  },
  text(p) {
    return `Установка двух счётчиков воды (холодной и горячей) стоит ${num(p, 'u')} рублей. До установки счётчиков за воду платили ${num(p, 'a')} рублей ежемесячно. После установки счётчиков ежемесячная оплата воды стала составлять ${num(p, 'b')} рублей. Через какое наименьшее количество месяцев экономия по оплате воды превысит затраты на установку счётчиков, если тарифы на воду не изменятся?`;
  },
  solve(p) {
    const u = num(p, 'u');
    const a = num(p, 'a');
    const b = num(p, 'b');
    const e = a - b;
    const q = Math.floor(u / e);
    const otvet = String(q + 1);
    return {
      otvet,
      etapy: [
        etap('Экономия за месяц', `$${a} - ${b} = ${e}$ рублей.`),
        etap('Делим', `$${delenie(u, e)}$.`),
        etap(
          'Ищем, когда экономия станет больше',
          `За $${q}$ ${slovo(q, ['месяц', 'месяца', 'месяцев'])} экономия $${e} \\cdot ${q} = ${e * q}$ — ${e * q === u ? 'ровно столько, сколько стоила установка, а нужно больше' : 'меньше затрат'}.`,
          `За $${q + 1}$: $${e} \\cdot ${q + 1} = ${e * (q + 1)} > ${u}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько экономят за месяц?',
          String(e),
          [String(a), String(b)],
          u,
          'Платили раньше минус платят теперь.',
        ),
        vopros(
          'Через сколько месяцев экономия превысит затраты?',
          otvet,
          [String(q), String(q + 2)],
          e,
          '«Превысит» — значит станет строго больше.',
        ),
      ],
    };
  },
  proverka(p) {
    let mes = 0;
    let ekonomiya = 0;
    while (ekonomiya <= num(p, 'u')) {
      mes += 1;
      ekonomiya += num(p, 'a') - num(p, 'b');
    }
    return String(mes);
  },
};

/* ══ Группа C. Покупки, сдача, тарифы ═════════════════════════════ */

/* ── P12. Подписка или проездной против покупок по одному ─────── */

const PODPISKA = [
  {
    text: (s: number, c: number, n: number) =>
      `Стоимость полугодовой подписки на журнал составляет ${s} рублей, а стоимость одного номера журнала — ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])}. За полгода Аня купила ${n} ${slovo(n, ['номер', 'номера', 'номеров'])} журнала. На сколько рублей меньше она бы потратила, если бы подписалась на журнал?`,
    chto: 'номеров',
  },
  {
    text: (s: number, c: number, n: number) =>
      `Стоимость проездного билета на месяц составляет ${s} рублей, а стоимость билета на одну поездку — ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])}. Аня купила проездной и сделала за месяц ${n} ${slovo(n, ['поездку', 'поездки', 'поездок'])}. На сколько рублей больше она бы потратила, если бы покупала билеты на одну поездку?`,
    chto: 'поездок',
  },
  {
    text: (s: number, c: number, n: number) =>
      `Абонемент в бассейн на месяц стоит ${s} рублей, а разовое посещение — ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])}. За месяц Петя сходил в бассейн ${n} ${slovo(n, ['раз', 'раза', 'раз'])}, покупая разовые билеты. Сколько рублей он сэкономил бы, если бы купил абонемент?`,
    chto: 'посещений',
  },
] as const;

const P12: Prototip = {
  id: 'P12',
  gruppa: 'C',
  title: 'Подписка или по одному',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, PODPISKA.length - 1);
    const { s, c, n } = podobrat(
      () =>
        v === 1
          ? { s: rng.int(50, 90) * 10, c: rng.int(30, 55), n: rng.int(25, 45) }
          : { s: rng.int(40, 90) * 10, c: rng.int(25, 90), n: rng.int(8, 30) },
      ({ s, c, n }) => c * n > s + 20,
    );
    return { s, c, n, v };
  },
  text(p) {
    return syuzhet(PODPISKA, p).text(num(p, 's'), num(p, 'c'), num(p, 'n'));
  },
  solve(p) {
    const s = num(p, 's');
    const c = num(p, 'c');
    const n = num(p, 'n');
    const otvet = String(c * n - s);
    return {
      otvet,
      etapy: [
        etap('Покупки по одному', `$${c} \\cdot ${n} = ${c * n}$ рублей.`),
        etap('Сравниваем', `$${c * n} - ${s} = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Сколько стоят все покупки по одному?',
          String(c * n),
          [String(c + n), String(c * (n - 1))],
          n,
        ),
        vopros(
          'Как найти разницу?',
          `$${c * n} - ${s}$`,
          [`$${s} - ${c}$`, `$${c * n} + ${s}$`],
          c,
        ),
      ],
    };
  },
  proverka(p) {
    let poOdnomu = 0;
    for (let i = 0; i < num(p, 'n'); i += 1) poOdnomu += num(p, 'c');
    return String(poOdnomu - num(p, 's'));
  },
};

/* ── P13. Сдача на заправке ───────────────────────────────────── */

const P13: Prototip = {
  id: 'P13',
  gruppa: 'C',
  title: 'Сдача на заправке',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const v = rng.int(0, 1);
    return podobrat(
      () => ({
        v,
        l: rng.int(15, 30),
        c: v === 0 ? rng.int(30, 45) * 100 : rng.int(380, 560) * 10,
        w: v === 0 ? 0 : rng.int(20, 60),
      }),
      ({ l, c, w }) => l * c + w * 100 < 100000 && l * c + w * 100 > 50000,
    );
  },
  text(p) {
    const l = num(p, 'l');
    const c = num(p, 'c');
    const litrov = slovo(l, ['литр', 'литра', 'литров']);
    if (num(p, 'v') === 0) {
      return `На автозаправке клиент отдал кассиру 1000 рублей и залил в бак ${l} ${litrov} бензина. Цена бензина ${c / 100} ${slovo(c / 100, ['рубль', 'рубля', 'рублей'])} за литр. Сколько рублей сдачи должен получить клиент?`;
    }
    return `На бензоколонке один литр бензина стоит ${rubKop(c)} Водитель залил в бак ${l} ${litrov} бензина и взял бутылку воды за ${num(p, 'w')} рублей. Сколько рублей сдачи он получит с 1000 рублей?`;
  },
  solve(p) {
    const l = num(p, 'l');
    const c = num(p, 'c');
    const w = num(p, 'w');
    const benzin = l * c;
    const vsego = benzin + w * 100;
    const otvet = chislo(100000 - vsego, 100);
    return {
      otvet,
      etapy: [
        etap('Стоимость бензина', `$${chTex(c, 100)} \\cdot ${l} = ${chTex(benzin, 100)}$ рублей.`),
        ...(w === 0
          ? []
          : [
              etap(
                'Вместе с водой',
                `$${chTex(benzin, 100)} + ${w} = ${chTex(vsego, 100)}$ рублей.`,
              ),
            ]),
        etap(
          'Сдача',
          `$1000 - ${chTex(vsego, 100)} = ${chTex(100000 - vsego, 100)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько стоит бензин?',
          `$${chTex(benzin, 100)}$`,
          [`$${chTex(benzin + c, 100)}$`, `$${chTex(benzin - c, 100)}$`],
          l,
        ),
        vopros(
          'Как найти сдачу?',
          'Из 1000 вычесть все покупки',
          ['Из 1000 вычесть цену литра', 'Сложить 1000 и покупки'],
          c,
        ),
      ],
    };
  },
  proverka(p) {
    let kop = 100000 - num(p, 'w') * 100;
    for (let i = 0; i < num(p, 'l'); i += 1) kop -= num(p, 'c');
    return chislo(kop, 100);
  },
};

/* ── P14. Сколько литров залито ───────────────────────────────── */

const P14: Prototip = {
  id: 'P14',
  gruppa: 'C',
  title: 'Сколько литров залили',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => ({ c: rng.int(30, 65), l: rng.int(12, 30) }),
      ({ c, l }) => c * l < 1000 && 1000 - c * l <= 120,
    );
  },
  text(p) {
    const c = num(p, 'c');
    const s = 1000 - c * num(p, 'l');
    return `На автозаправке клиент отдал кассиру 1000 рублей и попросил залить бензин до полного бака. Цена бензина ${c} ${slovo(c, ['рубль', 'рубля', 'рублей'])} за литр. Клиент получил ${s} ${slovo(s, ['рубль', 'рубля', 'рублей'])} сдачи. Сколько литров бензина было залито в бак?`;
  },
  solve(p) {
    const c = num(p, 'c');
    const l = num(p, 'l');
    const s = 1000 - c * l;
    const otvet = String(l);
    return {
      otvet,
      etapy: [
        etap('Сколько заплатили за бензин', `$1000 - ${s} = ${c * l}$ рублей.`),
        etap('Делим на цену литра', `$${c * l} : ${c} = ${l}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros('Сколько стоил весь бензин?', String(c * l), ['1000', String(1000 + s)], c),
        vopros(
          'Что сделать дальше?',
          `Разделить на $${c}$`,
          [`Умножить на $${c}$`, `Вычесть $${c}$`],
          l,
        ),
      ],
    };
  },
  proverka(p) {
    /* По условию: заплачено 1000 минус сдача, заливаем по литру. */
    const sdacha = 1000 - num(p, 'c') * num(p, 'l');
    let litrov = 0;
    for (let s = 0; s < 1000 - sdacha; s += num(p, 'c')) litrov += 1;
    return String(litrov);
  },
};

/* ── P15. Букеты учителям ─────────────────────────────────────── */

const P15: Prototip = {
  id: 'P15',
  gruppa: 'C',
  title: 'Букеты для учителей',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return {
      a: rng.pick([3, 5, 7]),
      b: rng.pick([9, 11, 15]),
      n: rng.int(12, 25),
      c: rng.int(8, 16) * 5,
    };
  },
  text(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    return `Выпускники 11 «А» покупают букеты цветов для последнего звонка: из ${a} роз каждому учителю и из ${b} роз классному руководителю и директору. Они собираются подарить букеты ${num(p, 'n')} учителям (включая директора и классного руководителя), розы покупаются по оптовой цене ${num(p, 'c')} рублей за штуку. Сколько рублей стоят все розы?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const b = num(p, 'b');
    const n = num(p, 'n');
    const c = num(p, 'c');
    const roz = (n - 2) * a + 2 * b;
    const otvet = String(roz * c);
    return {
      otvet,
      etapy: [
        etap(
          'Сколько букетов каждого вида',
          `Большие букеты — классному руководителю и директору: $2$. Обычные — остальным: $${n} - 2 = ${n - 2}$.`,
        ),
        etap(
          'Сколько роз',
          `$${n - 2} \\cdot ${a} + 2 \\cdot ${b} = ${(n - 2) * a} + ${2 * b} = ${roz}$.`,
        ),
        etap('Стоимость', `$${roz} \\cdot ${c} = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Скольким учителям дарят обычный букет?',
          String(n - 2),
          [String(n), String(n - 1)],
          n,
          'Директор и классный руководитель уже входят в общее число.',
        ),
        vopros('Сколько всего роз?', String(roz), [String(n * a + 2 * b), String(n * a)], a + b),
      ],
    };
  },
  proverka(p) {
    let rubley = 0;
    for (let u = 1; u <= num(p, 'n'); u += 1)
      rubley += (u <= 2 ? num(p, 'b') : num(p, 'a')) * num(p, 'c');
    return String(rubley);
  },
};

/* ── P16. Оплата по счётчику и расход бензина ─────────────────── */

const P16: Prototip = {
  id: 'P16',
  gruppa: 'C',
  title: 'Оплата по показаниям и расходу',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, 1);
    return v === 0
      ? { v, a: rng.int(100, 990), r: rng.int(5, 15), c: rng.int(300, 900) * 10 }
      : { v, a: rng.int(3, 12) * 1000, r: rng.int(6, 11), c: rng.int(35, 60) * 100 };
  },
  text(p) {
    const a = num(p, 'a');
    const r = num(p, 'r');
    const c = num(p, 'c');
    if (num(p, 'v') === 0) {
      return `В квартире установлен прибор учёта расхода горячей воды (счётчик). Показания счётчика 1 мая составляли ${a} куб. м воды, а 1 июня — ${a + r} куб. м. Сколько нужно заплатить за горячую воду за май, если стоимость 1 куб. м горячей воды составляет ${rubKop(c)}? Ответ дайте в рублях.`;
    }
    return `Таксист за месяц проехал ${chTekst(a)} км. Цена бензина ${c / 100} рублей за литр. Средний расход бензина на 100 км составляет ${r} литров. Сколько рублей потратил таксист на бензин за этот месяц?`;
  },
  solve(p) {
    const a = num(p, 'a');
    const r = num(p, 'r');
    const c = num(p, 'c');
    if (num(p, 'v') === 0) {
      const otvet = chislo(r * c, 100);
      return {
        otvet,
        etapy: [
          etap('Расход за май', `$${a + r} - ${a} = ${r}$ куб. м.`),
          etap(
            'Оплата',
            `$${r} \\cdot ${chTex(c, 100)} = ${chTex(r * c, 100)}$ рублей.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'Сколько воды израсходовали за май?',
            String(r),
            [String(a + r), String(a)],
            a,
            'Вычитаем из нового показания старое.',
          ),
          vopros(
            'Что сделать дальше?',
            'Умножить расход на цену',
            ['Умножить показание на цену', 'Разделить цену на расход'],
            r,
          ),
        ],
      };
    }
    const litrov = (a / 100) * r;
    const otvet = String(litrov * (c / 100));
    return {
      otvet,
      etapy: [
        etap('Сколько раз по 100 км', `$${chTexKl(a)} : 100 = ${a / 100}$.`),
        etap('Сколько литров', `$${a / 100} \\cdot ${r} = ${litrov}$ литров.`),
        etap(
          'Стоимость',
          `$${litrov} \\cdot ${c / 100} = ${chTexKl(Number(otvet))}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Сколько литров бензина ушло?',
          String(litrov),
          [String(a * r), String(a / 100)],
          a,
          'Расход дан на каждые 100 км.',
        ),
        vopros('Сколько он заплатил?', otvet, [String(litrov * c), String(a * (c / 100))], r),
      ],
    };
  },
  proverka(p) {
    if (num(p, 'v') === 0) return chislo(num(p, 'c') * num(p, 'r'), 100);
    let litrov = 0;
    for (let km = 100; km <= num(p, 'a'); km += 100) litrov += num(p, 'r');
    return String((litrov * num(p, 'c')) / 100);
  },
};

/* ── P17. Сдача за товар на развес ────────────────────────────── */

const RAZVES = [
  ['клубники', 'Маша купила'],
  ['черешни', 'Оля купила'],
  ['винограда', 'Дима купил'],
] as const;

const P17: Prototip = {
  id: 'P17',
  gruppa: 'C',
  title: 'Товар на развес',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({
        c: rng.int(8, 30) * 10,
        kg: rng.int(1, 4),
        g: rng.pick([200, 250, 500, 600, 800]),
        v: rng.int(0, RAZVES.length - 1),
      }),
      ({ c, kg, g }) => (c * (kg * 1000 + g)) % 1000 === 0 && c * (kg * 1000 + g) < 1000 * 1000,
    );
  },
  text(p) {
    const [chto, kto] = syuzhet(RAZVES, p);
    const ona = kto.endsWith('а');
    return `Летом килограмм ${chto} стоит ${num(p, 'c')} рублей. ${kto} ${num(p, 'kg')} кг ${num(p, 'g')} г ${chto} и заплатил${ona ? 'а' : ''} 1000 рублей. Сколько рублей сдачи ${ona ? 'она должна' : 'он должен'} получить?`;
  },
  solve(p) {
    const c = num(p, 'c');
    const massa = num(p, 'kg') * 1000 + num(p, 'g');
    const stoit = (c * massa) / 1000;
    const otvet = String(1000 - stoit);
    return {
      otvet,
      etapy: [
        etap(
          'Переводим в килограммы',
          `$${num(p, 'kg')}$ кг $${num(p, 'g')}$ г $= ${chTex(massa, 1000)}$ кг.`,
        ),
        etap('Стоимость', `$${c} \\cdot ${chTex(massa, 1000)} = ${stoit}$ рублей.`),
        etap('Сдача', `$1000 - ${stoit} = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          `Сколько килограммов в ${num(p, 'kg')} кг ${num(p, 'g')} г?`,
          `$${chTex(massa, 1000)}$`,
          [`$${chTex(num(p, 'kg') * 100 + num(p, 'g'), 100)}$`, `$${num(p, 'kg') + num(p, 'g')}$`],
          massa,
          'В килограмме 1000 граммов.',
        ),
        vopros(
          'Сколько стоит покупка?',
          String(stoit),
          [String(c * num(p, 'kg')), String(stoit + c)],
          c,
        ),
      ],
    };
  },
  proverka(p) {
    let kop = 0;
    for (let g = 0; g < num(p, 'kg') * 1000 + num(p, 'g'); g += 1) kop += num(p, 'c') / 10;
    return String(1000 - Math.round(kop) / 100);
  },
};

/* ── P18. Сколько минут длился разговор ───────────────────────── */

const P18: Prototip = {
  id: 'P18',
  gruppa: 'C',
  title: 'Сколько минут длился разговор',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({ c: rng.pick([250, 350, 450, 550, 650]), t: rng.int(6, 18), o: rng.int(3, 30) }),
      ({ c, t, o }) => o * 100 < c && (c * t) % 100 === 0,
    );
  },
  text(p) {
    const c = num(p, 'c');
    const o = num(p, 'o');
    const bylo = (c * num(p, 't')) / 100 + o;
    return `На счёте мобильного телефона Маши было ${bylo} ${slovo(bylo, ['рубль', 'рубля', 'рублей'])}, а после разговора с Леной осталось ${o} ${slovo(o, ['рубль', 'рубля', 'рублей'])}. Известно, что разговор длился целое число минут, а одна минута разговора стоит ${Math.floor(c / 100)} ${slovo(Math.floor(c / 100), ['рубль', 'рубля', 'рублей'])} ${c % 100} копеек. Сколько минут длился разговор с Леной?`;
  },
  solve(p) {
    const c = num(p, 'c');
    const t = num(p, 't');
    const o = num(p, 'o');
    const potr = (c * t) / 100;
    const otvet = String(t);
    return {
      otvet,
      etapy: [
        etap('Сколько потрачено', `$${potr + o} - ${o} = ${potr}$ рублей.`),
        etap('Делим на цену минуты', `$${potr} : ${chTex(c, 100)} = ${t}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Сколько стоил разговор?',
          String(potr),
          [String(potr + o), String(potr + 2 * o)],
          t,
        ),
        vopros(
          'Какая цена минуты в рублях?',
          `$${chTex(c, 100)}$`,
          [`$${chTex(Math.floor(c / 100) * 100 + (c % 100) / 10, 100)}$`, `$${c}$`],
          c,
        ),
      ],
    };
  },
  proverka(p) {
    let kop = ((num(p, 'c') * num(p, 't')) / 100 + num(p, 'o')) * 100;
    let minut = 0;
    while (kop - num(p, 'c') >= num(p, 'o') * 100) {
      kop -= num(p, 'c');
      minut += 1;
    }
    return String(minut);
  },
};

/* ── P19. Время в пути по расписанию ──────────────────────────── */

const POEZDA = [
  'Москва — Нижний Новгород',
  'Москва — Казань',
  'Самара — Москва',
  'Санкт-Петербург — Москва',
  'Уфа — Москва',
] as const;
const vremya = (m: number): string =>
  `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`;

const P19: Prototip = {
  id: 'P19',
  gruppa: 'C',
  title: 'Время в пути по расписанию',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => ({
        o: rng.int(17 * 60, 23 * 60 + 50),
        t: rng.int(5, 16) * 60,
        v: rng.int(0, POEZDA.length - 1),
      }),
      ({ o, t }) => o + t > 24 * 60 && o % 5 === 0,
    );
  },
  text(p) {
    const o = num(p, 'o');
    return `По расписанию поезд ${syuzhet(POEZDA, p)} отправляется в ${vremya(o)}, а прибывает в ${vremya(o + num(p, 't'))} на следующий день (время московское). Сколько часов, согласно расписанию, поезд находится в пути?`;
  },
  solve(p) {
    const o = num(p, 'o');
    const t = num(p, 't');
    const doPolunochi = 24 * 60 - o;
    const posle = o + t - 24 * 60;
    const otvet = String(t / 60);
    return {
      otvet,
      etapy: [
        etap(
          'До полуночи',
          `С ${vremya(o)} до 24:00 — $${Math.floor(doPolunochi / 60)}$ ч $${doPolunochi % 60}$ мин.`,
        ),
        etap(
          'После полуночи',
          `С 0:00 до ${vremya(o + t)} — $${Math.floor(posle / 60)}$ ч $${posle % 60}$ мин.`,
        ),
        etap(
          'Складываем',
          `$${doPolunochi} + ${posle} = ${t}$ мин $= ${otvet}$ ч.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'С чего удобно начать?',
          'Посчитать время до полуночи и после',
          ['Вычесть из времени прибытия время отправления', 'Сложить время отправления и прибытия'],
          o,
          'Поезд прибывает на следующий день — через полночь.',
        ),
        vopros(
          'Сколько часов в пути?',
          otvet,
          [
            String(t / 60 + 1),
            String(Math.abs((Math.floor((o + t) / 60) % 24) - Math.floor(o / 60))),
          ],
          t,
        ),
      ],
    };
  },
  proverka(p) {
    let minut = 0;
    for (let m = num(p, 'o'); m % (24 * 60) !== (num(p, 'o') + num(p, 't')) % (24 * 60); m += 1)
      minut += 1;
    return String(minut / 60);
  },
};

/* ══ Группа D. Движение и единицы ═════════════════════════════════ */

/* ── P20. С той же скоростью: пропорция ───────────────────────── */

const PROPORCIYA = [
  {
    text: (a: number, t1: number, t2: number) =>
      `Мотоциклист проехал ${a} ${slovo(a, ['километр', 'километра', 'километров'])} за ${t1} минут. Сколько километров он проедет за ${t2} ${slovo(t2, ['минуту', 'минуты', 'минут'])}, если будет ехать с той же скоростью?`,
    ed: 'км',
  },
  {
    text: (a: number, t1: number, t2: number) =>
      `За ${t1} минут велосипедист проехал ${a} ${slovo(a, ['километр', 'километра', 'километров'])}. Сколько километров он проедет за ${t2} ${slovo(t2, ['минуту', 'минуты', 'минут'])}, если будет ехать с той же скоростью?`,
    ed: 'км',
  },
  {
    text: (a: number, t1: number, t2: number) =>
      `Файл размером ${a} Мбайт скачался за ${t1} ${slovo(t1, ['секунду', 'секунды', 'секунд'])} (скорость загрузки считайте постоянной). Какой размер (в Мбайт) у файла, который скачается за ${t2} ${slovo(t2, ['секунду', 'секунды', 'секунд'])}?`,
    ed: 'Мбайт',
  },
] as const;

const P20: Prototip = {
  id: 'P20',
  gruppa: 'D',
  title: 'С той же скоростью',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, PROPORCIYA.length - 1);
    return podobrat(
      () => {
        const t0 = rng.int(2, 9);
        const k1 = rng.int(2, 8);
        const k2 = rng.int(2, 8);
        const skor = v === 2 ? rng.int(3, 12) : rng.int(1, 4);
        return { v, a: skor * t0 * k1, t1: t0 * k1, t2: t0 * k2 };
      },
      ({ t1, t2, a }) => t1 !== t2 && t1 <= 60 && t2 <= 60 && t1 > 5 && a > 5,
    );
  },
  text(p) {
    return syuzhet(PROPORCIYA, p).text(num(p, 'a'), num(p, 't1'), num(p, 't2'));
  },
  solve(p) {
    const a = num(p, 'a');
    const t1 = num(p, 't1');
    const t2 = num(p, 't2');
    const ed = syuzhet(PROPORCIYA, p).ed;
    const otvet = chislo(a * t2, t1);
    return {
      otvet,
      etapy: [
        etap('Скорость', `За одну единицу времени: $${a} : ${t1} = ${chTex(a, t1)}$ ${ed}.`),
        etap(
          'Новое время',
          `$${chTex(a, t1)} \\cdot ${t2} = ${tex1(otvet)}$ ${ed}.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Что найти сначала?',
          'Сколько за одну единицу времени',
          ['Сумму чисел', 'Разность времени'],
          a,
        ),
        vopros('Сколько получится?', `$${tex1(otvet)}$`, [`$${a * t2}$`, `$${a + t2 - t1}$`], t2),
      ],
    };
  },
  proverka(p) {
    let sum = 0;
    for (let i = 0; i < num(p, 't2'); i += 1) sum += num(p, 'a');
    return chislo(sum, num(p, 't1'));
  },
};

const tex1 = (s: string): string => s.replace(',', '{,}');

/* ── P21. Принтер: сколько страниц за минуты ──────────────────── */

const P21: Prototip = {
  id: 'P21',
  gruppa: 'D',
  title: 'Принтер: минуты и секунды',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({ s: rng.int(3, 15), m: rng.int(2, 12) }),
      ({ s, m }) => (m * 60) % s === 0,
    );
  },
  text(p) {
    const m = num(p, 'm');
    const s = num(p, 's');
    return `Принтер печатает одну страницу за ${s} ${slovo(s, ['секунду', 'секунды', 'секунд'])}. Сколько страниц можно напечатать на этом принтере за ${m} ${slovo(m, ['минуту', 'минуты', 'минут'])}?`;
  },
  solve(p) {
    const s = num(p, 's');
    const m = num(p, 'm');
    const otvet = String((m * 60) / s);
    return {
      otvet,
      etapy: [
        etap('Переводим минуты в секунды', `$${m} \\cdot 60 = ${m * 60}$ секунд.`),
        etap('Делим', `$${m * 60} : ${s} = ${otvet}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          `Сколько секунд в ${m} минутах?`,
          String(m * 60),
          [String(m * 100), String(m * 6)],
          m,
        ),
        vopros('Сколько страниц?', otvet, [String(m * 60 * s), String(m * s)], s),
      ],
    };
  },
  proverka(p) {
    let stranic = 0;
    for (let t = num(p, 's'); t <= num(p, 'm') * 60; t += num(p, 's')) stranic += 1;
    return String(stranic);
  },
};

/* ── P22. Футы и мили ─────────────────────────────────────────── */

const P22: Prototip = {
  id: 'P22',
  gruppa: 'D',
  title: 'Футы и мили',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const v = rng.int(0, 1);
    return v === 0
      ? { v, x: rng.int(24, 40) * 1000 }
      : podobrat(
          () => ({ v, x: rng.int(30, 120) }),
          ({ x }) => (x * 10) % 16 === 0,
        );
  },
  text(p) {
    const x = num(p, 'x');
    if (num(p, 'v') === 0) {
      return `Система навигации самолёта информирует пассажира о том, что полёт проходит на высоте ${chTekst(x)} футов. Выразите высоту полёта в метрах. Считайте, что 1 фут равен 30,5 см.`;
    }
    return `Спидометр автомобиля показывает скорость в милях в час. Какую скорость (в милях в час) показывает спидометр, если автомобиль движется со скоростью ${x} км в час? Считайте, что 1 миля равна 1,6 км.`;
  },
  solve(p) {
    const x = num(p, 'x');
    if (num(p, 'v') === 0) {
      const sm = x * 305;
      const otvet = chislo(sm, 1000);
      return {
        otvet,
        etapy: [
          etap('Футы в сантиметры', `$${chTexKl(x)} \\cdot 30{,}5 = ${chTexKl(sm, 10)}$ см.`),
          etap(
            'Сантиметры в метры',
            `В метре $100$ см: $${chTexKl(sm, 10)} : 100 = ${tex1(otvet)}$ м.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'Что сделать с числом футов?',
            'Умножить на 30,5',
            ['Разделить на 30,5', 'Умножить на 3,05'],
            x,
          ),
          vopros(
            'Как перевести сантиметры в метры?',
            'Разделить на 100',
            ['Умножить на 100', 'Разделить на 1000'],
            x / 1000,
          ),
        ],
      };
    }
    const otvet = chislo(x * 10, 16);
    return {
      otvet,
      etapy: [
        etap(
          'Километры в мили',
          `В одной миле $1{,}6$ км: $${x} : 1{,}6 = ${tex1(otvet)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Что сделать с числом километров?',
          'Разделить на 1,6',
          ['Умножить на 1,6', 'Вычесть 1,6'],
          x,
        ),
        vopros(
          'Сколько миль в час?',
          `$${tex1(otvet)}$`,
          [`$${chTex(x * 16, 10)}$`, `$${chTex(x * 10 - 16, 10)}$`],
          x + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const x = num(p, 'x');
    /* Через целые миллиметры и метры. */
    if (num(p, 'v') === 0) return chislo(x * 305, 1000);
    let mil = 0;
    let m = x * 1000;
    while (m >= 1600) {
      m -= 1600;
      mil += 1;
    }
    return chislo(mil * 1600 + m, 1600);
  },
};

/* ── P23. Средняя скорость в км/ч ─────────────────────────────── */

const P23: Prototip = {
  id: 'P23',
  gruppa: 'D',
  title: 'Скорость в километрах в час',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => ({ m: rng.pick([100, 150, 200, 240, 300, 400, 500, 600]), s: rng.int(12, 120) }),
      ({ m, s }) => {
        const kmch = (m * 3600) / (s * 1000);
        return Number.isInteger(kmch * 10) && kmch > 6 && kmch < 40;
      },
    );
  },
  text(p) {
    const s = num(p, 's');
    return `Бегун пробежал ${num(p, 'm')} метров за ${s} ${slovo(s, ['секунду', 'секунды', 'секунд'])}. Найдите среднюю скорость бегуна на дистанции. Ответ дайте в километрах в час.`;
  },
  solve(p) {
    const m = num(p, 'm');
    const s = num(p, 's');
    const otvet = chislo(m * 36, s * 10);
    return {
      otvet,
      etapy: [
        etap(
          'Переводим в километры и часы',
          `$${m}$ м $= ${chTex(m, 1000)}$ км, $${s}$ с $= \\dfrac{${s}}{3600}$ ч.`,
        ),
        etap(
          'Скорость',
          `$${chTex(m, 1000)} : \\dfrac{${s}}{3600} = \\dfrac{${chTex(m, 1000)} \\cdot 3600}{${s}} = ${tex1(otvet)}$ км/ч.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Сколько километров в ${m} метрах?`,
          `$${chTex(m, 1000)}$`,
          [`$${chTex(m, 100)}$`, `$${chTex(m, 10)}$`],
          m,
          'В километре 1000 метров.',
        ),
        vopros(
          'Как перевести м/с в км/ч?',
          'Умножить на 3,6',
          ['Разделить на 3,6', 'Умножить на 60'],
          s,
          'В часе 3600 с, в километре 1000 м: $3600 : 1000 = 3{,}6$.',
        ),
      ],
    };
  },
  proverka(p) {
    /* Сколько метров за час, потом в километры. */
    const zaChas = (num(p, 'm') * 3600) / num(p, 's');
    return chislo(Math.round(zaChas * 10), 10000);
  },
};

/**
 * Картинки сюжетов (lib/kartinkiZadach.ts, папка images/zadachi/b1/):
 * прототип → ключ на каждый вариант сюжета `v`. Нет `v` или вариантов
 * больше, чем картинок, — общая картинка прототипа (первая или
 * последняя в списке). Промпты — tools/kartinki-zadach.json.
 */
const SYUZHETY_01: Readonly<Record<string, readonly string[]>> = {
  P01: ['b1-oboi-klej', 'b1-plitka-klej', 'b1-shurupy'],
  P02: ['b1-palatki', 'b1-obshchezhitie', 'b1-lodki'],
  P03: ['b1-lager-avtobusy', 'b1-teplohod-shlyupki', 'b1-ekskursiya-mikroavtobus'],
  P04: ['b1-chay-konferenciya', 'b1-bumaga-ofis', 'b1-vatman'],
  P05: ['b1-kraska-potolok', 'b1-sahar-lager'],
  P06: ['b1-marinad'],
  P07: ['b1-syrki', 'b1-yogurty', 'b1-tetradi', 'b1-karandashi', 'b1-bulochki'],
  P08: ['b1-tarif-telefon'],
  P09: ['b1-buket-romashki', 'b1-buket-tyulpany', 'b1-buket-rozy', 'b1-buket-hrizantemy'],
  P10: ['b1-akciya-shokolad', 'b1-akciya-pechene', 'b1-akciya-sok'],
  P11: ['b1-schetchiki-vody'],
  P12: ['b1-podpiska-zhurnal', 'b1-proezdnoy', 'b1-abonement-basseyn'],
  P13: ['b1-zapravka', 'b1-benzokolonka-voda'],
  P14: ['b1-polnyy-bak'],
  P15: ['b1-buket-uchitelyam'],
  P16: ['b1-schetchik-goryachey', 'b1-taksi-benzin'],
  P17: ['b1-klubnika', 'b1-chereshnya', 'b1-vinograd'],
  P18: ['b1-razgovor-telefon'],
  P19: ['b1-poezd-noch'],
  P20: ['b1-motocikl', 'b1-velosiped', 'b1-skachivanie-fayla'],
  P21: ['b1-printer'],
  P22: ['b1-samolet-vysota', 'b1-spidometr-mili'],
  P23: ['b1-begun'],
};

function sKartinkoy(proto: Prototip): Prototip {
  const klyuchi = SYUZHETY_01[proto.id];
  if (klyuchi === undefined || klyuchi.length === 0) return proto;
  return {
    ...proto,
    syuzhet(p) {
      const v = typeof p.v === 'number' ? p.v : 0;
      return klyuchi[Math.min(v, klyuchi.length - 1)] ?? klyuchi[0] ?? '';
    },
  };
}

export const PROTOTIPY_01: Prototip[] = [
  P01,
  P02,
  P03,
  P04,
  P05,
  P06,
  P07,
  P08,
  P09,
  P10,
  P11,
  P12,
  P13,
  P14,
  P15,
  P16,
  P17,
  P18,
  P19,
  P20,
  P21,
  P22,
  P23,
].map(sKartinkoy);

/** Для опорных задач и проверок: деление с остатком и перебор. */
export { delenie, pereborVverh, pereborVniz };
export type { Params };
