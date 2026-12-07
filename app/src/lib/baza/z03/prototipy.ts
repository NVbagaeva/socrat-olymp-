/**
 * База, задание №3 «Чтение графиков и диаграмм»: прототипы тренажёра.
 *
 * Четыре группы — те, что встречаются в №3 базового ЕГЭ: график по дням
 * (температура, курс, цена на бирже), столбчатая диаграмма (по месяцам и
 * по дням), график зависимости (давление за трое суток, разогрев
 * двигателя, крутящий момент, давление и высота) и таблица (штрафы,
 * налог, баллы, цены, расписание, медали).
 *
 * Рисунок строит свой движок (grafik.ts) по числам задачи. Значения
 * хранятся номерами линий сетки — целыми, поэтому ответ точный, а точка
 * всегда стоит на узле. Генератор берёт только такие данные, при
 * которых ответ единственный: наибольшее значение одно, ни одна точка не
 * лежит ровно на пороге. proverka считает ответ по тем же данным другим
 * путём: сортировкой вместо поиска наибольшего, перебором времени.
 *
 * Сюжеты и числа — свои: годы и источники не называются, данные
 * придуманы для упражнения.
 */

import { slovo, tex } from '../chisla';
import { chislo, etap, num, otvetStroka, podobrat, spisok, syuzhet, vopros } from '../kirpichi';
import type { Rng } from '../kirpichi';
import type { GruppaBazy, HintStep, Params, Prototip } from '../types';
import { MESYACY_KRATKO, diagramma, grafikTochki, tablica, type OsY } from './grafik';

export const GRUPPY_03: GruppaBazy[] = [
  { id: 'A', nazvanie: 'График по дням', znak: '\\nearrow\\searrow', ton: 'blue' },
  { id: 'B', nazvanie: 'Столбчатая диаграмма', znak: '\\blacksquare', ton: 'orange' },
  { id: 'C', nazvanie: 'График зависимости', znak: 'y(x)', ton: 'green' },
  { id: 'D', nazvanie: 'Таблица', znak: '\\boxplus', ton: 'navy' },
];

/* ── Общее ─────────────────────────────────────────────────────── */

const MESYACY_ROD = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;
const MESYACY_IM = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
] as const;

/** Случайное блуждание по линиям сетки 0…L: шаг не больше maxShag. */
function bluzhdanie(rng: Rng, n: number, L: number, maxShag: number, start?: number): number[] {
  const out = [start ?? rng.int(1, L - 1)];
  while (out.length < n) {
    const pred = out[out.length - 1] ?? 0;
    let s = rng.int(-maxShag, maxShag);
    if (s === 0) s = rng.int(0, 1) === 0 ? -1 : 1;
    out.push(Math.min(L, Math.max(0, pred + s)));
  }
  return out;
}

/** Номера элементов с наибольшим (znak 1) или наименьшим (−1) значением. */
function gdeEkstremum(k: readonly number[], znak: 1 | -1, ot = 0, doV = k.length - 1): number[] {
  const kusok = k.slice(ot, doV + 1);
  const e = znak === 1 ? Math.max(...kusok) : Math.min(...kusok);
  return kusok.flatMap((v, i) => (v === e ? [ot + i] : []));
}

/** Экстремум по сортировке — независимый пересчёт для proverka. */
function ekstremumSortom(k: readonly number[], znak: 1 | -1): number {
  const s = [...k].sort((a, b) => a - b);
  return (znak === 1 ? s[s.length - 1] : s[0]) ?? NaN;
}

/** Ось: значение линии сетки i = (min + i·shag) / md. */
interface Os {
  min: number;
  shag: number;
  L: number;
  md: number;
}

const osIz = (p: Params): Os => ({
  min: num(p, 'omin'),
  shag: num(p, 'oshag'),
  L: num(p, 'oL'),
  md: num(p, 'md'),
});
const znach = (o: Os, i: number): string => chislo(o.min + i * o.shag, o.md);
const znachTex = (o: Os, i: number): string => tex(znach(o, i));
const osY = (o: Os, podpisKazhdye = 1): OsY => ({
  min: o.min / o.md,
  max: (o.min + o.L * o.shag) / o.md,
  shag: o.shag / o.md,
  podpisKazhdye,
});

const NAIB = { 1: 'наибольш', [-1]: 'наименьш' } as const;

/** Подсказка о периоде: какие точки смотреть. */
function hintPerioda(ot: string, doV: string, vse: boolean, sdvig: number): HintStep {
  return vopros(
    'Какие точки смотрим?',
    vse ? 'Все точки рисунка' : `Только с ${ot} по ${doV} включительно`,
    vse
      ? ['Только первую и последнюю', 'Только точки на подписанных линиях']
      : ['Все точки рисунка', `С ${ot} по ${doV}, не включая концы`],
    sdvig,
    vse
      ? 'Спрашивают про весь показанный период.'
      : 'Слово «включительно» значит, что крайние дни тоже считаются.',
  );
}

/* ══ Группа A. График по дням ═════════════════════════════════════ */

interface SyuzhetDni {
  /** Вступление: что показано на рисунке. */
  vstuplenie: (gde: string, d1: number, d2: number, mes: string) => string;
  gde: readonly string[];
  /** Что спрашивают: винительный, творительный, именительный. */
  vin: string;
  tvor: string;
  rod: 'f' | 'm';
  im: string;
  /** «Ответ дайте в градусах Цельсия.» */
  otvetV: string;
  /** Порог: «18 градусов Цельсия». */
  porog: (s: string) => string;
  /** Ось: min, shag, L, md, подпись через k линий. */
  os: (rng: Rng, mes: number) => Os & { kazhdye: number };
  /** Шаг блуждания и месяцы. */
  maxShag: number;
  mesyacy: readonly number[];
}

const DNI: readonly SyuzhetDni[] = [
  {
    vstuplenie: (gde, d1, d2, mes) =>
      `На рисунке жирными точками показана среднесуточная температура воздуха ${gde} каждый день с ${d1} по ${d2} ${mes}. По горизонтали указываются числа месяца, по вертикали — температура в градусах Цельсия. Для наглядности жирные точки соединены линией.`,
    gde: [
      'в Бресте',
      'в Казани',
      'в Перми',
      'в Самаре',
      'в Ярославле',
      'в Твери',
      'в Пскове',
      'в Омске',
    ],
    vin: 'среднесуточную температуру',
    tvor: 'среднесуточной температурой',
    rod: 'f',
    im: 'среднесуточная температура',
    otvetV: 'Ответ дайте в градусах Цельсия.',
    porog: (s) =>
      `${s} ${slovo(Number(s.replace('−', '-')), ['градуса', 'градусов', 'градусов'])} Цельсия`,
    os: (rng, mes) => {
      const zima = mes === 0 || mes === 1 || mes === 11;
      return zima
        ? { min: rng.pick([-16, -14, -12]), shag: 2, L: 9, md: 1, kazhdye: 1 }
        : { min: rng.pick([10, 12, 14]), shag: 2, L: 8, md: 1, kazhdye: 1 };
    },
    maxShag: 3,
    mesyacy: [0, 1, 5, 6, 7, 11],
  },
  {
    vstuplenie: (_, d1, d2, mes) =>
      `На рисунке жирными точками показан курс евро, установленный Центробанком РФ, каждый день с ${d1} по ${d2} ${mes}. По горизонтали указываются числа месяца, по вертикали — цена евро в рублях. Для наглядности жирные точки соединены линией.`,
    gde: [''],
    vin: 'курс евро',
    tvor: 'курсом евро',
    rod: 'm',
    im: 'курс евро',
    otvetV: 'Ответ дайте в рублях.',
    porog: (s) =>
      `${s} ${slovo(Number(s.replace(',', '.')) % 1 === 0 ? Number(s) : 2, ['рубля', 'рублей', 'рублей'])}`,
    os: (rng) => ({ min: rng.int(880, 990) * 2, shag: 2, L: 10, md: 10, kazhdye: 1 }),
    maxShag: 3,
    mesyacy: [1, 2, 3, 8, 9, 10],
  },
  {
    vstuplenie: (_, d1, d2, mes) =>
      `На рисунке жирными точками показана цена олова на момент закрытия биржевых торгов каждый день с ${d1} по ${d2} ${mes}. По горизонтали указываются числа месяца, по вертикали — цена тонны олова в долларах США. Для наглядности жирные точки соединены линией.`,
    gde: [''],
    vin: 'цену олова',
    tvor: 'ценой олова',
    rod: 'f',
    im: 'цена олова',
    otvetV: 'Ответ дайте в долларах США за тонну.',
    porog: (s) => `${s} долларов за тонну`,
    os: (rng) => ({ min: rng.int(22, 28) * 1000, shag: 200, L: 10, md: 1, kazhdye: 2 }),
    maxShag: 3,
    mesyacy: [0, 2, 3, 4, 9, 10],
  },
];

/** Числа рисунка: номера линий сетки k и сама ось. */
type DannyeOsi = { k: number[]; omin: number; oshag: number; oL: number; md: number } & Record<
  string,
  number | number[]
>;

/** Общие параметры графика по дням. */
function dniParams(rng: Rng): DannyeOsi {
  const v = rng.int(0, DNI.length - 1);
  const s = DNI[v] ?? DNI[0];
  if (s === undefined) throw new Error('нет сюжета');
  const m = rng.pick(s.mesyacy);
  const os = s.os(rng, m);
  const n = rng.int(11, 15);
  const d1 = rng.int(1, 28 - n + 1);
  return {
    v,
    g: rng.int(0, s.gde.length - 1),
    m,
    d1,
    omin: os.min,
    oshag: os.shag,
    oL: os.L,
    md: os.md,
    kz: os.kazhdye,
    k: bluzhdanie(rng, n, os.L, s.maxShag),
  };
}

const dni = (p: Params): SyuzhetDni => syuzhet(DNI, p);
const mesRod = (p: Params): string => MESYACY_ROD[num(p, 'm')] ?? '';
const vstuplenie = (p: Params): string => {
  const k = spisok(p, 'k');
  const s = dni(p);
  return s.vstuplenie(
    s.gde[num(p, 'g')] ?? '',
    num(p, 'd1'),
    num(p, 'd1') + k.length - 1,
    mesRod(p),
  );
};

function risunokDni(p: Params): string {
  const k = spisok(p, 'k');
  const o = osIz(p);
  const d1 = num(p, 'd1');
  return grafikTochki({
    podpisiX: k.map((_, i) => String(d1 + i)),
    y: k.map((i) => (o.min + i * o.shag) / o.md),
    os: osY(o, num(p, 'kz')),
    opisanie: `${dni(p).im[0]?.toUpperCase()}${dni(p).im.slice(1)} по дням с ${d1} по ${d1 + k.length - 1} ${mesRod(p)}`,
  });
}

/* ── P01. Наибольшее или наименьшее за весь период ────────────── */

const P01: Prototip = {
  id: 'P01',
  gruppa: 'A',
  title: 'Наибольшее и наименьшее значение',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => ({ ...dniParams(rng), z }),
      (p) => gdeEkstremum(p.k as number[], z).length === 1,
    );
  },
  text(p) {
    const z = num(p, 'z') as 1 | -1;
    return `${vstuplenie(p)} Определите по рисунку ${NAIB[z]}${dni(p).rod === 'f' ? 'ую' : 'ий'} ${dni(p).vin} за данный период. ${dni(p).otvetV}`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z') as 1 | -1;
    const i = gdeEkstremum(k, z)[0] ?? 0;
    const d = num(p, 'd1') + i;
    const otvet = znach(o, k[i] ?? 0);
    const drugoe = gdeEkstremum(k, z === 1 ? -1 : 1)[0] ?? 0;
    return {
      otvet,
      etapy: [
        etap('Что ищем', `${z === 1 ? 'Самую высокую' : 'Самую низкую'} точку на всём графике.`),
        etap('Находим точку', `Это точка над числом ${d}.`),
        etap(
          'Читаем значение',
          `Проводим от точки горизонталь к вертикальной оси: $${znachTex(o, k[i] ?? 0)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        hintPerioda('', '', true, i),
        vopros(
          `Какая точка ${z === 1 ? 'самая высокая' : 'самая низкая'}?`,
          `Над числом ${d}`,
          [`Над числом ${num(p, 'd1') + drugoe}`, `Над числом ${num(p, 'd1')}`],
          d,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          [String(d), znach(o, (k[i] ?? 0) + z)],
          i + 1,
          'В ответ идёт значение по вертикали, а не число месяца.',
        ),
      ],
    };
  },
  proverka(p) {
    return znach(osIz(p), ekstremumSortom(spisok(p, 'k'), num(p, 'z') as 1 | -1));
  },
  risunok: risunokDni,
};

/* ── P02. Наибольшее или наименьшее в части периода ───────────── */

const P02: Prototip = {
  id: 'P02',
  gruppa: 'A',
  title: 'Значение в части периода',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => {
        const p = dniParams(rng);
        const n = (p.k as number[]).length;
        const a = rng.int(0, Math.floor(n / 2) - 1);
        const b = rng.int(a + 4, n - 2);
        return { ...p, z, a, b };
      },
      (p) => {
        const k = p.k as number[];
        const vnutri = gdeEkstremum(k, z, p.a, p.b);
        const vse = gdeEkstremum(k, z);
        /* Ответ в части периода отличается от ответа за весь период. */
        return vnutri.length === 1 && vse.every((i) => i < p.a || i > p.b);
      },
    );
  },
  text(p) {
    const z = num(p, 'z') as 1 | -1;
    const d1 = num(p, 'd1');
    return `${vstuplenie(p)} Определите по рисунку ${NAIB[z]}${dni(p).rod === 'f' ? 'ую' : 'ий'} ${dni(p).vin} в период с ${d1 + num(p, 'a')} по ${d1 + num(p, 'b')} ${mesRod(p)} включительно. ${dni(p).otvetV}`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z') as 1 | -1;
    const d1 = num(p, 'd1');
    const a = num(p, 'a');
    const b = num(p, 'b');
    const i = gdeEkstremum(k, z, a, b)[0] ?? 0;
    const vse = gdeEkstremum(k, z)[0] ?? 0;
    const otvet = znach(o, k[i] ?? 0);
    return {
      otvet,
      etapy: [
        etap(
          'Отмечаем период',
          `Смотрим только точки над числами с ${d1 + a} по ${d1 + b} — включая оба крайних дня.`,
        ),
        etap(
          'Находим точку',
          `${z === 1 ? 'Выше' : 'Ниже'} всех в этом периоде точка над числом ${d1 + i}.`,
        ),
        etap(
          'Читаем значение',
          `По вертикальной оси: $${znachTex(o, k[i] ?? 0)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        hintPerioda(String(d1 + a), String(d1 + b), false, i),
        vopros(
          'Какое значение в этом периоде нужное?',
          otvet,
          [znach(o, k[vse] ?? 0), String(d1 + i)],
          i + a,
          `Точка над числом ${d1 + vse} — вне периода, её не берём.`,
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    return znach(
      osIz(p),
      ekstremumSortom(k.slice(num(p, 'a'), num(p, 'b') + 1), num(p, 'z') as 1 | -1),
    );
  },
  risunok: risunokDni,
};

/* ── P03. Какого числа ─────────────────────────────────────────── */

const P03: Prototip = {
  id: 'P03',
  gruppa: 'A',
  title: 'Какого числа',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => ({ ...dniParams(rng), z }),
      (p) => gdeEkstremum(p.k as number[], z).length === 1,
    );
  },
  text(p) {
    const z = num(p, 'z') as 1 | -1;
    const s = dni(p);
    const okon = s.rod === 'f' ? 'ой' : 'им';
    return `${vstuplenie(p)} Определите по рисунку, какого числа ${s.im} ${s.rod === 'f' ? 'была' : 'был'} ${NAIB[z]}${okon} за данный период.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z') as 1 | -1;
    const i = gdeEkstremum(k, z)[0] ?? 0;
    const d = num(p, 'd1') + i;
    const otvet = String(d);
    return {
      otvet,
      etapy: [
        etap(
          'Находим точку',
          `${z === 1 ? 'Самая высокая' : 'Самая низкая'} точка графика — со значением $${znachTex(o, k[i] ?? 0)}$.`,
        ),
        etap(
          'Опускаемся к горизонтальной оси',
          `Под точкой — число месяца $${d}$. Спрашивают «какого числа» — это и есть ответ.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          `Где ${z === 1 ? 'самая высокая' : 'самая низкая'} точка?`,
          `Над числом ${d}`,
          [
            `Над числом ${d === num(p, 'd1') ? d + 1 : d - 1}`,
            `Над числом ${num(p, 'd1') + k.length - 1 === d ? d - 2 : num(p, 'd1') + k.length - 1}`,
          ],
          d,
        ),
        vopros(
          'Что записать в ответ?',
          String(d),
          [znach(o, k[i] ?? 0), String(i + 1)],
          i,
          'Спрашивают число месяца — читаем горизонтальную ось.',
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    const z = num(p, 'z') as 1 | -1;
    const e = ekstremumSortom(k, z);
    return String(num(p, 'd1') + k.indexOf(e));
  },
  risunok: risunokDni,
};

/* ── P04. Сколько дней выше или ниже порога ───────────────────── */

const P04: Prototip = {
  id: 'P04',
  gruppa: 'A',
  title: 'Сколько дней выше порога',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => {
        const p = dniParams(rng);
        return { ...p, z, t: rng.int(2, (p.oL as number) - 2) };
      },
      (p) => {
        const k = p.k as number[];
        const c = k.filter((x) => (z === 1 ? x > p.t : x < p.t)).length;
        /* Ни одна точка не стоит на пороге — ответ не зависит от «выше или равно». */
        return !k.includes(p.t) && c >= 2 && c <= k.length - 2;
      },
    );
  },
  text(p) {
    const z = num(p, 'z');
    const s = dni(p);
    return `${vstuplenie(p)} Определите по рисунку, сколько дней из данного периода ${s.im} ${s.rod === 'f' ? 'была' : 'был'} ${z === 1 ? 'выше' : 'ниже'} ${s.porog(znach(osIz(p), num(p, 't')))}.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z');
    const t = num(p, 't');
    const d1 = num(p, 'd1');
    const dniOk = k.flatMap((x, i) => ((z === 1 ? x > t : x < t) ? [d1 + i] : []));
    const otvet = String(dniOk.length);
    return {
      otvet,
      etapy: [
        etap(
          'Проводим линию порога',
          `Горизонталь на уровне $${znachTex(o, t)}$ — это линия сетки.`,
        ),
        etap(
          z === 1 ? 'Считаем точки над линией' : 'Считаем точки под линией',
          `Это дни: ${dniOk.join(', ')}.`,
          `Всего $${dniOk.length}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Где проходит порог?',
          `По линии $${znachTex(o, t)}$`,
          [`По линии $${znachTex(o, t + 1)}$`, `По линии $${znachTex(o, t - 1)}$`],
          t,
        ),
        vopros(
          `Сколько точек ${z === 1 ? 'выше' : 'ниже'} этой линии?`,
          otvet,
          [String(k.length - dniOk.length), String(dniOk.length + 1)],
          k.length,
          'Считаем каждую точку отдельно, линия порога — граница.',
        ),
      ],
    };
  },
  proverka(p) {
    const t = num(p, 't');
    const z = num(p, 'z');
    let c = 0;
    for (const x of [...spisok(p, 'k')].sort((a, b) => a - b))
      if (z === 1 ? x - t > 0 : t - x > 0) c += 1;
    return String(c);
  },
  risunok: risunokDni,
};

/* ── P05. Разность наибольшего и наименьшего ──────────────────── */

const P05: Prototip = {
  id: 'P05',
  gruppa: 'A',
  title: 'Разность наибольшего и наименьшего',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    return podobrat(
      () => dniParams(rng),
      (p) => {
        const k = p.k as number[];
        return Math.max(...k) - Math.min(...k) >= 3;
      },
    );
  },
  text(p) {
    const s = dni(p);
    return `${vstuplenie(p)} Определите по рисунку разность между наибольшей и наименьшей ${s.tvor === 'курсом евро' ? 'ценой евро' : s.tvor.replace('ой ', 'ой ').replace('ценой', 'ценой')} за данный период. ${s.otvetV}`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const mx = Math.max(...k);
    const mn = Math.min(...k);
    const otvet = chislo((mx - mn) * o.shag, o.md);
    return {
      otvet,
      etapy: [
        etap('Наибольшее значение', `Самая высокая точка: $${znachTex(o, mx)}$.`),
        etap('Наименьшее значение', `Самая низкая точка: $${znachTex(o, mn)}$.`),
        etap(
          'Разность',
          `$${znachTex(o, mx)} - ${o.min + mn * o.shag < 0 ? `(${znachTex(o, mn)})` : znachTex(o, mn)} = ${tex(otvet)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Какое значение наибольшее?', znach(o, mx), [znach(o, mx - 1), znach(o, mn)], mx),
        vopros('Какое значение наименьшее?', znach(o, mn), [znach(o, mn + 1), znach(o, mx)], mn),
        vopros(
          'Чему равна разность?',
          otvet,
          [chislo((mx - mn + 1) * o.shag, o.md), chislo(o.min * 2 + (mx + mn) * o.shag, o.md)],
          mx + mn,
        ),
      ],
    };
  },
  proverka(p) {
    const s = [...spisok(p, 'k')].sort((a, b) => b - a);
    const o = osIz(p);
    return chislo(((s[0] ?? 0) - (s[s.length - 1] ?? 0)) * o.shag, o.md);
  },
  risunok: risunokDni,
};

/* ══ Группа B. Столбчатая диаграмма ═══════════════════════════════ */

interface GorodMes {
  gde: string;
  /** Средняя температура июля и января. */
  leto: number;
  zima: number;
}

const GORODA: readonly GorodMes[] = [
  { gde: 'в Сочи', leto: 24, zima: 6 },
  { gde: 'в Симферополе', leto: 22, zima: 0 },
  { gde: 'в Екатеринбурге', leto: 18, zima: -14 },
  { gde: 'в Санкт-Петербурге', leto: 18, zima: -6 },
  { gde: 'в Петрозаводске', leto: 16, zima: -10 },
  { gde: 'в Иркутске', leto: 18, zima: -18 },
  { gde: 'в Новосибирске', leto: 20, zima: -18 },
  { gde: 'в Калининграде', leto: 18, zima: -2 },
  { gde: 'в Мурманске', leto: 12, zima: -10 },
  { gde: 'во Владивостоке', leto: 20, zima: -12 },
  { gde: 'в Хабаровске', leto: 20, zima: -20 },
  { gde: 'в Ростове-на-Дону', leto: 24, zima: -4 },
  { gde: 'в Астрахани', leto: 26, zima: -4 },
  { gde: 'в Архангельске', leto: 16, zima: -12 },
];

/** Средние по месяцам: синусоида от зимы к лету, на линиях сетки (шаг 2). */
function mesyachnye(rng: Rng, g: GorodMes): number[] {
  return Array.from({ length: 12 }, (_, m) => {
    const t = (1 - Math.cos(((m - 0.5) / 12) * 2 * Math.PI + 0.25)) / 2;
    const v = Math.round((g.zima + (g.leto - g.zima) * t + rng.int(-2, 2)) / 2) * 2;
    /* Нулевой столбец не виден на рисунке — сдвигаем на клетку. */
    return v !== 0 ? v : m >= 3 && m <= 9 ? 2 : -2;
  });
}

function mesParams(rng: Rng): DannyeOsi {
  const v = rng.int(0, GORODA.length - 1);
  const g = GORODA[v] ?? GORODA[0];
  if (g === undefined) throw new Error('нет города');
  const t = mesyachnye(rng, g);
  const omin = Math.min(0, Math.floor((Math.min(...t) - 2) / 4) * 4);
  const omax = Math.ceil((Math.max(...t) + 2) / 4) * 4;
  /* Значения — номера линий сетки шага 2. */
  return { v, omin, oshag: 2, oL: (omax - omin) / 2, md: 1, k: t.map((x) => (x - omin) / 2) };
}

const gorod = (p: Params): GorodMes => syuzhet(GORODA, p);
const vstupMes = (p: Params): string =>
  `На диаграмме показана среднемесячная температура воздуха ${gorod(p).gde} за каждый месяц одного года. По горизонтали указываются месяцы, по вертикали — температура в градусах Цельсия.`;

function risunokMes(p: Params): string {
  const o = osIz(p);
  return diagramma({
    podpisiX: MESYACY_KRATKO,
    y: spisok(p, 'k').map((i) => (o.min + i * o.shag) / o.md),
    os: osY(o, o.L > 12 ? 2 : 1),
    opisanie: `Среднемесячная температура ${gorod(p).gde} по месяцам`,
  });
}

/* ── P06. Наибольшая или наименьшая среднемесячная ────────────── */

const CHAST_GODA = [
  { ot: 0, do: 11, tekst: 'за этот год' },
  { ot: 0, do: 5, tekst: 'в первой половине года' },
  { ot: 6, do: 11, tekst: 'во второй половине года' },
  { ot: 4, do: 11, tekst: 'в период с мая по декабрь' },
  { ot: 2, do: 9, tekst: 'в период с марта по октябрь' },
] as const;

const P06: Prototip = {
  id: 'P06',
  gruppa: 'B',
  title: 'Наибольшее и наименьшее по диаграмме',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    const c = rng.int(0, CHAST_GODA.length - 1);
    const ch = CHAST_GODA[c] ?? CHAST_GODA[0];
    return { ...mesParams(rng), z, c, ...(ch.ot === 0 && ch.do === 11 ? {} : {}) };
  },
  text(p) {
    const z = num(p, 'z') as 1 | -1;
    const ch = CHAST_GODA[num(p, 'c')] ?? CHAST_GODA[0];
    return `${vstupMes(p)} Определите по диаграмме ${NAIB[z]}ую среднемесячную температуру ${ch.tekst}. Ответ дайте в градусах Цельсия.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z') as 1 | -1;
    const ch = CHAST_GODA[num(p, 'c')] ?? CHAST_GODA[0];
    const kusok = k.slice(ch.ot, ch.do + 1);
    const e = z === 1 ? Math.max(...kusok) : Math.min(...kusok);
    const mes = ch.ot + kusok.indexOf(e);
    const vseE = z === 1 ? Math.max(...k) : Math.min(...k);
    const otvet = znach(o, e);
    return {
      otvet,
      etapy: [
        etap(
          'Отмечаем месяцы',
          ch.ot === 0 && ch.do === 11
            ? 'Смотрим все двенадцать столбцов.'
            : `Смотрим столбцы с ${MESYACY_ROD[ch.ot] ?? ''} по ${MESYACY_IM[ch.do] ?? ''}.`,
        ),
        etap(
          z === 1 ? 'Самый высокий столбец' : 'Самый низкий столбец',
          `Это ${MESYACY_IM[mes] ?? ''}: верх столбца на уровне $${znachTex(o, e)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какие столбцы смотрим?',
          ch.ot === 0 && ch.do === 11
            ? 'Все двенадцать'
            : `С ${MESYACY_ROD[ch.ot] ?? ''} по ${MESYACY_IM[ch.do] ?? ''}`,
          ['Только летние месяцы', 'Только первый и последний'],
          mes,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          [String(mes + 1), znach(o, vseE === e ? e + z : vseE)],
          e,
          'Нужна температура — значение по вертикали, а не номер месяца.',
        ),
      ],
    };
  },
  proverka(p) {
    const ch = CHAST_GODA[num(p, 'c')] ?? CHAST_GODA[0];
    return znach(
      osIz(p),
      ekstremumSortom(spisok(p, 'k').slice(ch.ot, ch.do + 1), num(p, 'z') as 1 | -1),
    );
  },
  risunok: risunokMes,
};

/* ── P07. В каком месяце ──────────────────────────────────────── */

const P07: Prototip = {
  id: 'P07',
  gruppa: 'B',
  title: 'В каком месяце',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => ({ ...mesParams(rng), z }),
      (p) => gdeEkstremum(p.k as number[], z).length === 1,
    );
  },
  text(p) {
    const z = num(p, 'z') as 1 | -1;
    return `${vstupMes(p)} Определите по диаграмме, в каком месяце среднемесячная температура была ${NAIB[z]}ей. В ответе укажите номер этого месяца.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z') as 1 | -1;
    const m = gdeEkstremum(k, z)[0] ?? 0;
    const otvet = String(m + 1);
    return {
      otvet,
      etapy: [
        etap(
          z === 1 ? 'Самый высокий столбец' : 'Самый низкий столбец',
          `Это ${MESYACY_IM[m] ?? ''}, температура $${znachTex(o, k[m] ?? 0)}$.`,
        ),
        etap('Номер месяца', `${MESYACY_IM[m] ?? ''} — ${m + 1}-й месяц года.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          `Какой столбец ${z === 1 ? 'самый высокий' : 'самый низкий'}?`,
          MESYACY_IM[m] ?? '',
          [MESYACY_IM[(m + 1) % 12] ?? '', MESYACY_IM[(m + 11) % 12] ?? ''],
          m,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          [znach(o, k[m] ?? 0), String(m), String(m + 2)],
          m + 1,
          'Нужен номер месяца: январь — 1, декабрь — 12.',
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    const z = num(p, 'z') as 1 | -1;
    return String(k.indexOf(ekstremumSortom(k, z)) + 1);
  },
  risunok: risunokMes,
};

/* ── P08. Сколько месяцев выше или ниже порога ────────────────── */

const P08: Prototip = {
  id: 'P08',
  gruppa: 'B',
  title: 'Сколько месяцев выше порога',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => {
        const p = mesParams(rng);
        return { ...p, z, t: rng.int(2, (p.oL as number) - 2) };
      },
      (p) => {
        const k = p.k as number[];
        const c = k.filter((x) => (z === 1 ? x > p.t : x < p.t)).length;
        return !k.includes(p.t) && c >= 2 && c <= 10;
      },
    );
  },
  text(p) {
    const t = znach(osIz(p), num(p, 't'));
    return `${vstupMes(p)} Определите по диаграмме, сколько месяцев среднемесячная температура была ${num(p, 'z') === 1 ? 'выше' : 'ниже'} ${t} ${slovo(Math.abs(Number(t.replace('−', '-'))), ['градуса', 'градусов', 'градусов'])} Цельсия.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z');
    const t = num(p, 't');
    const mes = k.flatMap((x, i) => ((z === 1 ? x > t : x < t) ? [MESYACY_IM[i] ?? ''] : []));
    const otvet = String(mes.length);
    return {
      otvet,
      etapy: [
        etap('Линия порога', `Уровень $${znachTex(o, t)}$ — линия сетки.`),
        etap(
          z === 1 ? 'Столбцы выше линии' : 'Столбцы ниже линии',
          `${mes.join(', ')}.`,
          `Всего $${mes.length}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Где проходит порог?',
          `По линии $${znachTex(o, t)}$`,
          [`По линии $${znachTex(o, t + 1)}$`, `По линии $${znachTex(o, t - 1)}$`],
          t,
        ),
        vopros(
          'Сколько столбцов подходит?',
          otvet,
          [String(12 - mes.length), String(mes.length - 1)],
          t + mes.length,
        ),
      ],
    };
  },
  proverka(p) {
    const t = num(p, 't');
    const z = num(p, 'z');
    return String(
      [...spisok(p, 'k')].sort((a, b) => a - b).filter((x) => (z === 1 ? x - t > 0 : t - x > 0))
        .length,
    );
  },
  risunok: risunokMes,
};

/* ── P09. Разность наибольшей и наименьшей ────────────────────── */

const MESYACY_PREDL = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
] as const;

const P09: Prototip = {
  id: 'P09',
  gruppa: 'B',
  title: 'Разность по диаграмме',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const q = rng.int(0, 1);
    return podobrat(
      () => {
        const [a = 0, b = 1] = rng.sample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 2);
        return { ...mesParams(rng), q, a, b };
      },
      (p) => q === 0 || (p.k[p.a] ?? 0) - (p.k[p.b] ?? 0) >= 2,
    );
  },
  text(p) {
    if (num(p, 'q') === 0) {
      return `${vstupMes(p)} Определите по диаграмме разность между наибольшей и наименьшей среднемесячными температурами. Ответ дайте в градусах Цельсия.`;
    }
    return `${vstupMes(p)} Определите по диаграмме, на сколько градусов Цельсия среднемесячная температура в ${MESYACY_PREDL[num(p, 'a')] ?? ''} была выше, чем в ${MESYACY_PREDL[num(p, 'b')] ?? ''}.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const q = num(p, 'q');
    const mx = q === 0 ? Math.max(...k) : (k[num(p, 'a')] ?? 0);
    const mn = q === 0 ? Math.min(...k) : (k[num(p, 'b')] ?? 0);
    const otvet = chislo((mx - mn) * o.shag, o.md);
    const mnTex = o.min + mn * o.shag < 0 ? `(${znachTex(o, mn)})` : znachTex(o, mn);
    const [pervoe, vtoroe] =
      q === 0
        ? ['Наибольшая: самый высокий столбец', 'Наименьшая: самый низкий столбец']
        : [
            `Температура в ${MESYACY_PREDL[num(p, 'a')] ?? ''}`,
            `Температура в ${MESYACY_PREDL[num(p, 'b')] ?? ''}`,
          ];
    return {
      otvet,
      etapy: [
        etap(pervoe, `Верх столбца на уровне $${znachTex(o, mx)}$.`),
        etap(vtoroe, `Верх столбца на уровне $${znachTex(o, mn)}$.`),
        etap('Разность', `$${znachTex(o, mx)} - ${mnTex} = ${tex(otvet)}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          q === 0
            ? 'Чему равна наименьшая температура?'
            : `Какая температура в ${MESYACY_PREDL[num(p, 'b')] ?? ''}?`,
          znach(o, mn),
          [znach(o, mn + 1), znach(o, mx)],
          mn,
        ),
        vopros(
          'Чему равна разность?',
          otvet,
          [
            chislo(Math.abs(o.min * 2 + (mx + mn) * o.shag), o.md),
            chislo((mx - mn - 1) * o.shag, o.md),
          ],
          mx,
          o.min + mn * o.shag < 0
            ? 'Вычитаем отрицательное число — это то же, что прибавить его модуль.'
            : undefined,
        ),
      ],
    };
  },
  proverka(p) {
    const o = osIz(p);
    const vals = spisok(p, 'k').map((i) => o.min + i * o.shag);
    if (num(p, 'q') === 1) return chislo((vals[num(p, 'a')] ?? 0) - (vals[num(p, 'b')] ?? 0), o.md);
    const s = [...vals].sort((a, b) => a - b);
    return chislo((s[s.length - 1] ?? 0) - (s[0] ?? 0), o.md);
  },
  risunok: risunokMes,
};

/* ── P10. Диаграмма по дням: посетители, осадки ───────────────── */

const PO_DNYAM = [
  {
    vstup: (d1: number, d2: number, mes: string) =>
      `На диаграмме показано количество посетителей сайта РИА «Новости» во все дни с ${d1} по ${d2} ${mes}. По горизонтали указываются дни месяца, по вертикали — количество посетителей сайта за данный день.`,
    min: 0,
    shag: 100000,
    L: 9,
    chego: 'посетителей',
    im: 'количество посетителей',
    rod: 'n',
    ed: (s: string) => `${s} посетителей`,
  },
  {
    vstup: (d1: number, d2: number, mes: string) =>
      `На диаграмме показано суточное количество осадков, выпавших в Элисте с ${d1} по ${d2} ${mes}. По горизонтали указываются числа месяца, по вертикали — количество осадков в миллиметрах.`,
    min: 0,
    shag: 1,
    L: 10,
    chego: 'осадков',
    im: 'количество осадков',
    rod: 'n',
    ed: (s: string) => `${s} ${slovo(Number(s), ['миллиметра', 'миллиметров', 'миллиметров'])}`,
  },
] as const;

const P10: Prototip = {
  id: 'P10',
  gruppa: 'B',
  title: 'Диаграмма по дням',
  tip: 'chislo',
  zadach: 30,
  generate(rng) {
    const v = rng.int(0, PO_DNYAM.length - 1);
    const s = PO_DNYAM[v] ?? PO_DNYAM[0];
    const q = rng.int(0, 2);
    return podobrat(
      () => {
        const n = rng.int(10, 14);
        const k =
          v === 1
            ? Array.from({ length: n }, () => (rng.int(0, 2) === 0 ? 0 : rng.int(1, s.L)))
            : bluzhdanie(rng, n, s.L, 3).map((x) => Math.max(1, x));
        return {
          v,
          q,
          k,
          d1: rng.int(1, 28 - n + 1),
          m: rng.int(0, 11),
          t: rng.int(2, s.L - 2),
          omin: s.min,
          oshag: s.shag,
          oL: s.L,
          md: 1,
        };
      },
      (p) => {
        const k = p.k;
        if (q === 2) {
          const c = k.filter((x) => x > p.t).length;
          return !k.includes(p.t) && c >= 2 && c <= k.length - 2;
        }
        return gdeEkstremum(k, 1).length === 1;
      },
    );
  },
  text(p) {
    const s = syuzhet(PO_DNYAM, p);
    const k = spisok(p, 'k');
    const d1 = num(p, 'd1');
    const vstup = s.vstup(d1, d1 + k.length - 1, MESYACY_ROD[num(p, 'm')] ?? '');
    const q = num(p, 'q');
    if (q === 0)
      return `${vstup} Определите по диаграмме, какого числа ${s.chego} было больше всего за данный период.`;
    if (q === 1)
      return `${vstup} Определите по диаграмме наибольшее суточное ${s.im} за данный период.`;
    return `${vstup} Определите по диаграмме, сколько было дней, когда ${s.chego} было больше ${s.ed(znach(osIz(p), num(p, 't')))}.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const q = num(p, 'q');
    const d1 = num(p, 'd1');
    if (q === 2) {
      const t = num(p, 't');
      const dniOk = k.flatMap((x, i) => (x > t ? [d1 + i] : []));
      const otvet = String(dniOk.length);
      return {
        otvet,
        etapy: [
          etap('Линия порога', `Уровень $${znachTex(o, t)}$ — линия сетки.`),
          etap(
            'Столбцы выше линии',
            `Это дни: ${dniOk.join(', ')}.`,
            `Всего $${dniOk.length}$.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'Какие столбцы считаем?',
            'Те, что выше линии порога',
            ['Те, что ниже линии порога', 'Все столбцы'],
            t,
          ),
          vopros(
            'Сколько их?',
            otvet,
            [String(k.length - dniOk.length), String(dniOk.length + 1)],
            k.length,
          ),
        ],
      };
    }
    const i = gdeEkstremum(k, 1)[0] ?? 0;
    const otvet = q === 0 ? String(d1 + i) : znach(o, k[i] ?? 0);
    return {
      otvet,
      etapy: [
        etap('Самый высокий столбец', `Над числом ${d1 + i}, высота $${znachTex(o, k[i] ?? 0)}$.`),
        etap(
          'Что спрашивают',
          q === 0
            ? 'Спрашивают «какого числа» — записываем число месяца.'
            : 'Спрашивают значение — записываем высоту столбца.',
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какой столбец самый высокий?',
          `Над числом ${d1 + i}`,
          [`Над числом ${d1 + ((i + 1) % k.length)}`, `Над числом ${d1}`].filter(
            (x) => x !== `Над числом ${d1 + i}`,
          ),
          i,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          q === 0
            ? [znach(o, k[i] ?? 0), String(i + 1)]
            : [String(d1 + i), znach(o, (k[i] ?? 0) - 1)],
          i + q,
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    const q = num(p, 'q');
    if (q === 2) return String(k.filter((x) => x - num(p, 't') > 0).length);
    const e = ekstremumSortom(k, 1);
    return q === 0 ? String(num(p, 'd1') + k.indexOf(e)) : znach(osIz(p), e);
  },
  risunok(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const d1 = num(p, 'd1');
    return diagramma({
      podpisiX: k.map((_, i) => String(d1 + i)),
      y: k.map((i) => (o.min + i * o.shag) / o.md),
      os: osY(o),
      opisanie: `${syuzhet(PO_DNYAM, p).im[0]?.toUpperCase()}${syuzhet(PO_DNYAM, p).im.slice(1)} по дням`,
    });
  },
};

/* ══ Группа C. График зависимости ═════════════════════════════════ */

/* ── P11. Давление за трое суток ──────────────────────────────── */

const DNI_NEDELI = [
  ['понедельник', 'в понедельник'],
  ['вторник', 'во вторник'],
  ['среда', 'в среду'],
  ['четверг', 'в четверг'],
  ['пятница', 'в пятницу'],
  ['суббота', 'в субботу'],
  ['воскресенье', 'в воскресенье'],
] as const;

const GDE_DAVL = [
  'в Твери',
  'в Ижевске',
  'в Вологде',
  'в Курске',
  'в Калуге',
  'в Тюмени',
  'в Липецке',
  'в Орле',
] as const;

const P11: Prototip = {
  id: 'P11',
  gruppa: 'C',
  title: 'Давление за трое суток',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const z = rng.int(0, 1) === 0 ? 1 : -1;
    return podobrat(
      () => ({
        z,
        n0: rng.int(0, 4),
        g: rng.int(0, GDE_DAVL.length - 1),
        den: rng.int(0, 2),
        omin: rng.pick([744, 746, 748, 750]),
        oshag: 1,
        oL: 12,
        md: 1,
        /* Точка каждые 6 часов: 12 интервалов, 13 узлов. */
        k: bluzhdanie(rng, 13, 12, 2),
      }),
      (p) => {
        const k = p.k;
        const ot = p.den * 4;
        /* Наибольшее за сутки — одно и внутри суток, а не на полуночи. */
        const e = gdeEkstremum(k, z, ot, ot + 4);
        return (
          e.length === 1 &&
          (e[0] ?? 0) > ot &&
          (e[0] ?? 0) < ot + 4 &&
          gdeEkstremum(k, z).every((i) => i !== e[0])
        );
      },
    );
  },
  text(p) {
    const n0 = num(p, 'n0');
    const den = DNI_NEDELI[n0 + num(p, 'den')] ?? DNI_NEDELI[0];
    const z = num(p, 'z') as 1 | -1;
    return `На рисунке показано изменение атмосферного давления ${syuzhet(GDE_DAVL, p, 'g')} в течение трёх суток. По горизонтали указаны дни недели, по вертикали — значения атмосферного давления в миллиметрах ртутного столба. Определите по рисунку ${NAIB[z]}ее значение атмосферного давления (в миллиметрах ртутного столба) ${den[1]}.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const z = num(p, 'z') as 1 | -1;
    const d = num(p, 'den');
    const den = DNI_NEDELI[num(p, 'n0') + d] ?? DNI_NEDELI[0];
    const i = gdeEkstremum(k, z, d * 4, d * 4 + 4)[0] ?? 0;
    const vse = gdeEkstremum(k, z)[0] ?? 0;
    const otvet = znach(o, k[i] ?? 0);
    return {
      otvet,
      etapy: [
        etap(
          'Находим сутки',
          `Под осью подписано «${den[0]}»: это участок между двумя толстыми вертикальными линиями.`,
        ),
        etap(
          z === 1 ? 'Самая высокая точка участка' : 'Самая низкая точка участка',
          `Значение давления: $${znachTex(o, k[i] ?? 0)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какой участок графика смотрим?',
          `Только ${den[0]}`,
          ['Весь график', 'Первые сутки'],
          i,
        ),
        vopros(
          'Какое значение нужно?',
          otvet,
          [znach(o, k[vse] ?? 0), znach(o, (k[i] ?? 0) - z)],
          i + d,
          `${z === 1 ? 'Наибольшее' : 'Наименьшее'} за все трое суток может быть в другой день.`,
        ),
      ],
    };
  },
  proverka(p) {
    const d = num(p, 'den');
    return znach(
      osIz(p),
      ekstremumSortom(spisok(p, 'k').slice(d * 4, d * 4 + 5), num(p, 'z') as 1 | -1),
    );
  },
  risunok(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const n0 = num(p, 'n0');
    return grafikTochki({
      podpisiX: k.map(() => ''),
      y: k.map((i) => (o.min + i * o.shag) / o.md),
      os: osY(o, 2),
      tochki: false,
      kletka: 25,
      granicy: [0, 4, 8, 12],
      gruppyX: [0, 1, 2].map((d) => ({
        ot: d * 4,
        do: d * 4 + 4,
        podpis: DNI_NEDELI[n0 + d]?.[0] ?? '',
      })),
      opisanie: 'Атмосферное давление в течение трёх суток',
    });
  },
};

/* ── P12. Разогрев двигателя ──────────────────────────────────── */

const MASHINY = ['легкового автомобиля', 'грузовика', 'автобуса', 'мотоцикла'] as const;

const P12: Prototip = {
  id: 'P12',
  gruppa: 'C',
  title: 'Разогрев двигателя',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const q = rng.int(0, 1);
    return podobrat(
      () => {
        const n = rng.int(8, 10);
        const k = [rng.int(0, 3)];
        while (k.length <= n) {
          const pred = k[k.length - 1] ?? 0;
          k.push(Math.min(10, pred + (pred < 6 ? rng.int(1, 2) : rng.int(0, 1))));
        }
        return {
          q,
          v: rng.int(0, MASHINY.length - 1),
          k,
          omin: 0,
          oshag: 10,
          oL: 10,
          md: 1,
          t: rng.int(4, 9),
          m: rng.int(2, n - 2),
        };
      },
      (p) => {
        const k = p.k;
        const i = k.indexOf(p.t);
        return q === 1 || (i > 0 && (k[i - 1] ?? 0) < p.t);
      },
    );
  },
  text(p) {
    const vstup = `На графике показан процесс разогрева двигателя ${syuzhet(MASHINY, p)}. На оси абсцисс откладывается время в минутах, прошедшее от запуска двигателя, на оси ординат — температура двигателя в градусах Цельсия.`;
    if (num(p, 'q') === 0) {
      return `${vstup} Определите по графику, через сколько минут с момента запуска двигатель нагреется до ${num(p, 't') * 10} °C.`;
    }
    const m = num(p, 'm');
    return `${vstup} Определите по графику, на сколько градусов Цельсия нагреется двигатель за первые ${m} ${slovo(m, ['минуту', 'минуты', 'минут'])} с момента запуска.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    if (num(p, 'q') === 0) {
      const t = num(p, 't');
      const i = k.indexOf(t);
      const otvet = String(i);
      return {
        otvet,
        etapy: [
          etap(
            'Уровень температуры',
            `Находим на вертикальной оси $${t * 10}$ и ведём горизонталь до графика.`,
          ),
          etap(
            'Время',
            `График впервые достигает этого уровня над отметкой $${i}$ мин.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'С какой оси начинаем?',
            'С вертикальной: там температура',
            ['С горизонтальной: там температура', 'С любой'],
            t,
          ),
          vopros(
            'Сколько минут?',
            otvet,
            [String(i + 1), String(t * 10)],
            i,
            'Нужно время — значение по горизонтальной оси.',
          ),
        ],
      };
    }
    const m = num(p, 'm');
    const otvet = String(((k[m] ?? 0) - (k[0] ?? 0)) * o.shag);
    return {
      otvet,
      etapy: [
        etap('Температура в начале', `В момент запуска: $${znachTex(o, k[0] ?? 0)}$ °C.`),
        etap('Через заданное время', `Через $${m}$ мин: $${znachTex(o, k[m] ?? 0)}$ °C.`),
        etap(
          'Разность',
          `$${znachTex(o, k[m] ?? 0)} - ${znachTex(o, k[0] ?? 0)} = ${tex(otvet)}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Какая температура была в момент запуска?',
          znach(o, k[0] ?? 0),
          ['0', znach(o, (k[0] ?? 0) + 1)],
          m,
        ),
        vopros(
          'На сколько нагрелся двигатель?',
          otvet,
          [
            znach(o, k[m] ?? 0),
            String(((k[m + 1] ?? 0) - (k[0] ?? 0)) * o.shag),
            String(((k[m] ?? 0) - (k[0] ?? 0) + 1) * o.shag),
          ],
          m + 1,
          'Нагрев — разность конечной и начальной температуры.',
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    if (num(p, 'q') === 0) {
      let i = 0;
      while ((k[i] ?? Infinity) < num(p, 't')) i += 1;
      return String(i);
    }
    const o = osIz(p);
    return String(o.min + (k[num(p, 'm')] ?? 0) * o.shag - (o.min + (k[0] ?? 0) * o.shag));
  },
  risunok(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    return grafikTochki({
      podpisiX: k.map((_, i) => String(i)),
      y: k.map((i) => (o.min + i * o.shag) / o.md),
      os: osY(o),
      tochki: false,
      podpisOsiX: 'мин',
      podpisOsiY: '°C',
      opisanie: 'Температура двигателя в зависимости от времени после запуска',
    });
  },
};

/* ── P13. Крутящий момент ─────────────────────────────────────── */

/** Коэффициент формулы скорости, тысячные: v = 0,036n. */
const KOEF_V = [36, 30, 24, 40] as const;

const P13: Prototip = {
  id: 'P13',
  gruppa: 'C',
  title: 'Крутящий момент двигателя',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const q = rng.int(0, 3);
    return podobrat(
      () => {
        /* Узел — 500 оборотов: 0…6000, 13 узлов; момент — линии шага 10. */
        const pik = rng.int(6, 9);
        const k = [0];
        for (let i = 1; i <= 12; i += 1) {
          const pred = k[i - 1] ?? 0;
          k.push(i <= pik ? Math.min(14, pred + rng.int(1, 3)) : Math.max(1, pred - rng.int(1, 2)));
        }
        const iM = rng.int(2, pik - 1);
        return { q, k, iM, c: rng.int(0, KOEF_V.length - 1), omin: 0, oshag: 10, oL: 14, md: 1 };
      },
      (p) => {
        const k = p.k;
        const mx = gdeEkstremum(k, 1);
        const rastet = k.slice(0, p.iM + 1).every((v, i) => i === 0 || v > (k[i - 1] ?? 0));
        return mx.length === 1 && rastet;
      },
    );
  },
  text(p) {
    const vstup =
      'На графике показана зависимость крутящего момента автомобильного двигателя от числа его оборотов в минуту. На оси абсцисс откладывается число оборотов в минуту, на оси ординат — крутящий момент в Н·м.';
    const q = num(p, 'q');
    const iM = num(p, 'iM');
    if (q === 0) {
      const M = (spisok(p, 'k')[iM] ?? 0) * 10;
      const c = KOEF_V[num(p, 'c')] ?? 36;
      return `${vstup} Скорость автомобиля (в км/ч) приближённо выражается формулой $v = ${tex(chislo(c, 1000))}n$, где $n$ — число оборотов двигателя в минуту. С какой наименьшей скоростью должен двигаться автомобиль, чтобы крутящий момент был не меньше ${M} Н·м? Ответ дайте в километрах в час.`;
    }
    if (q === 1)
      return `${vstup} Определите по графику наибольший крутящий момент двигателя. Ответ дайте в Н·м.`;
    if (q === 2)
      return `${vstup} Определите по графику, при каком числе оборотов в минуту крутящий момент двигателя наибольший.`;
    return `${vstup} Определите по графику, чему равен крутящий момент двигателя при ${iM * 500} оборотах в минуту. Ответ дайте в Н·м.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const q = num(p, 'q');
    const iM = num(p, 'iM');
    if (q === 0) {
      const M = (k[iM] ?? 0) * 10;
      const n = iM * 500;
      const c = KOEF_V[num(p, 'c')] ?? 36;
      const otvet = chislo(n * c, 1000);
      return {
        otvet,
        etapy: [
          etap('Уровень момента', `Ведём горизонталь от $${M}$ на вертикальной оси до графика.`),
          etap(
            'Наименьшее число оборотов',
            `Впервые график достигает этого уровня при $${n}$ об/мин; левее момент меньше.`,
          ),
          etap(
            'Скорость',
            `$v = ${tex(chislo(c, 1000))} \\cdot ${n} = ${tex(otvet)}$ км/ч.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'Сколько оборотов нужно?',
            String(n),
            [String(n + 500), String(M)],
            iM,
            'Берём левую точку, где график впервые доходит до уровня.',
          ),
          vopros(
            'Чему равна скорость?',
            `$${tex(otvet)}$`,
            [`$${tex(chislo((n + 500) * c, 1000))}$`, `$${tex(chislo(n * c, 100))}$`],
            n,
            'Подставляем в формулу число оборотов, а не крутящий момент.',
          ),
        ],
      };
    }
    if (q === 3) {
      const n = iM * 500;
      const otvet = znach(o, k[iM] ?? 0);
      return {
        otvet,
        etapy: [
          etap(
            'Находим отметку',
            `На горизонтальной оси $${n}$ об/мин. Подписаны только тысячи: каждая клетка — $500$ об/мин.`,
          ),
          etap(
            'Читаем момент',
            `Поднимаемся до графика и ведём горизонталь к вертикальной оси: $${znachTex(o, k[iM] ?? 0)}$.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'Сколько оборотов в одной клетке по горизонтали?',
            '500',
            ['1000', '100'],
            iM,
            'Между подписями 1000 и 2000 — две клетки.',
          ),
          vopros(
            'Чему равен момент?',
            otvet,
            [znach(o, (k[iM] ?? 0) + 1), znach(o, k[iM + 1] ?? 0)],
            iM + 1,
          ),
        ],
      };
    }
    const i = gdeEkstremum(k, 1)[0] ?? 0;
    const otvet = q === 1 ? znach(o, k[i] ?? 0) : String(i * 500);
    return {
      otvet,
      etapy: [
        etap(
          'Самая высокая точка графика',
          `Над отметкой $${i * 500}$ об/мин, момент $${znachTex(o, k[i] ?? 0)}$ Н·м.`,
        ),
        etap(
          'Что спрашивают',
          q === 1
            ? 'Нужен момент — значение по вертикали.'
            : 'Нужно число оборотов — значение по горизонтали.',
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Где самая высокая точка?',
          `Над $${i * 500}$ об/мин`,
          [`Над $${(i + 1) * 500}$ об/мин`, `Над $${(i - 1) * 500}$ об/мин`],
          i,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          q === 1
            ? [String(i * 500), znach(o, (k[i] ?? 0) - 1)]
            : [znach(o, k[i] ?? 0), String((i + 1) * 500)],
          i + q,
        ),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    const q = num(p, 'q');
    if (q === 3) return String((k[num(p, 'iM')] ?? 0) * 10);
    if (q === 0) {
      const M = k[num(p, 'iM')] ?? 0;
      let n = 0;
      while ((k[n / 500] ?? Infinity) < M) n += 500;
      return chislo(n * (KOEF_V[num(p, 'c')] ?? 36), 1000);
    }
    const e = ekstremumSortom(k, 1);
    return q === 1 ? String(e * 10) : String(k.indexOf(e) * 500);
  },
  risunok(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    return grafikTochki({
      podpisiX: k.map((_, i) => (i % 2 === 0 ? String(i * 500) : '')),
      y: k.map((i) => (o.min + i * o.shag) / o.md),
      os: osY(o, 2),
      kletka: 25,
      tochki: false,
      podpisOsiX: 'об/мин',
      podpisOsiY: 'Н·м',
      opisanie: 'Крутящий момент двигателя в зависимости от числа оборотов',
    });
  },
};

/* ── P14. Давление и высота ───────────────────────────────────── */

const P14: Prototip = {
  id: 'P14',
  gruppa: 'C',
  title: 'Давление и высота',
  tip: 'chislo',
  zadach: 20,
  generate(rng) {
    const q = rng.int(0, 1);
    /* Линии сетки по 40 мм рт. ст. от 160 до 800: номера 0…16. */
    /* Давление строго убывает: внизу по две клетки на километр, выше —
       по одной, кроме одного-двух случайных километров. */
    const dvoyki = rng.sample([4, 5, 6, 7, 8, 9, 10], rng.int(1, 2));
    const k = [15];
    for (let h = 1; h <= 10; h += 1) {
      k.push((k[h - 1] ?? 0) - (h <= 3 || dvoyki.includes(h) ? 2 : 1));
    }
    return { q, k, h: rng.int(1, 9), omin: 160, oshag: 40, oL: 16, md: 1 };
  },
  text(p) {
    const vstup =
      'На графике изображена зависимость атмосферного давления от высоты над уровнем моря. На горизонтальной оси отмечена высота над уровнем моря в километрах, на вертикальной — давление в миллиметрах ртутного столба.';
    const h = num(p, 'h');
    if (num(p, 'q') === 0)
      return `${vstup} Определите по графику, чему равно атмосферное давление на высоте ${h} км. Ответ дайте в миллиметрах ртутного столба.`;
    const P = 160 + (spisok(p, 'k')[h] ?? 0) * 40;
    return `${vstup} Определите по графику, на какой высоте (в километрах) атмосферное давление равно ${P} миллиметрам ртутного столба.`;
  },
  solve(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    const h = num(p, 'h');
    const P = znach(o, k[h] ?? 0);
    if (num(p, 'q') === 0) {
      return {
        otvet: P,
        etapy: [
          etap('Находим высоту', `На горизонтальной оси отметка $${h}$ км.`),
          etap(
            'Читаем давление',
            `Поднимаемся до графика и ведём горизонталь к вертикальной оси: $${P}$.`,
            otvetStroka(P),
          ),
        ],
        hints: [
          vopros(
            'С какой оси начинаем?',
            'С горизонтальной: там высота',
            ['С вертикальной: там высота', 'С любой'],
            h,
          ),
          vopros('Какое давление?', P, [znach(o, k[h + 1] ?? 0), znach(o, k[h - 1] ?? 0)], h),
        ],
      };
    }
    const otvet = String(h);
    return {
      otvet,
      etapy: [
        etap('Находим давление', `На вертикальной оси отметка $${P}$.`),
        etap(
          'Читаем высоту',
          `Ведём горизонталь до графика и опускаемся к горизонтальной оси: $${h}$ км.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'С какой оси начинаем?',
          'С вертикальной: там давление',
          ['С горизонтальной: там давление', 'С любой'],
          h,
        ),
        vopros('На какой высоте?', otvet, [String(h + 1), P], h + 1),
      ],
    };
  },
  proverka(p) {
    const k = spisok(p, 'k');
    const h = num(p, 'h');
    if (num(p, 'q') === 0) return String(160 + (k[h] ?? 0) * 40);
    const P = k[h] ?? 0;
    return String(k.findIndex((x) => x === P));
  },
  risunok(p) {
    const k = spisok(p, 'k');
    const o = osIz(p);
    return grafikTochki({
      podpisiX: k.map((_, i) => String(i)),
      y: k.map((i) => (o.min + i * o.shag) / o.md),
      os: osY(o, 2),
      kletka: 28,
      podpisOsiX: 'км',
      podpisOsiY: 'мм рт. ст.',
      opisanie: 'Атмосферное давление в зависимости от высоты над уровнем моря',
    });
  },
};

/* ══ Группа D. Таблица ════════════════════════════════════════════ */

/* ── P15. Штраф за превышение скорости ────────────────────────── */

const SHTRAFY: readonly [number, number, string, number][] = [
  [21, 40, '21–40', 500],
  [41, 60, '41–60', 1000],
  [61, 80, '61–80', 2000],
  [81, 999, '81 и более', 5000],
];

const P15: Prototip = {
  id: 'P15',
  gruppa: 'D',
  title: 'Штраф по таблице',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => ({ L: rng.pick([40, 60, 70, 90, 110]), s: rng.int(70, 200) }),
      ({ L, s }) => s - L >= 21 && s - L <= 110 && ![40, 41, 60, 61, 80, 81].includes(s - L),
    );
  },
  text(p) {
    return `В таблице приведены размеры штрафов за превышение максимальной разрешённой скорости, зафиксированное с помощью средств автоматической фиксации. Какой штраф должен заплатить владелец автомобиля, зафиксированная скорость которого составила ${num(p, 's')} км/ч на участке дороги с максимальной разрешённой скоростью ${num(p, 'L')} км/ч? Ответ дайте в рублях.`;
  },
  solve(p) {
    const s = num(p, 's');
    const L = num(p, 'L');
    const pr = s - L;
    const r = SHTRAFY.find(([a, b]) => pr >= a && pr <= b) ?? SHTRAFY[0];
    const otvet = String(r?.[3] ?? 0);
    return {
      otvet,
      etapy: [
        etap('Превышение скорости', `$${s} - ${L} = ${pr}$ км/ч.`),
        etap(
          'Строка таблицы',
          `$${pr}$ попадает в строку «${r?.[2] ?? ''}»: штраф $${otvet}$ руб.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('На сколько превышена скорость?', String(pr), [String(s), String(pr + 10)], pr),
        vopros(
          'Какой штраф?',
          otvet,
          SHTRAFY.map((x) => String(x[3])).filter((x) => x !== otvet),
          pr,
          'Ищем строку, в промежуток которой попадает превышение.',
        ),
      ],
    };
  },
  proverka(p) {
    const pr = num(p, 's') - num(p, 'L');
    let shtraf = 0;
    for (const [a, , , r] of SHTRAFY) if (pr >= a) shtraf = r;
    return String(shtraf);
  },
  risunok() {
    return tablica({
      shapka: [['Превышение скорости, км/ч', 'Размер штрафа, руб.']],
      stroki: SHTRAFY.map(([, , s, r]) => [s, String(r)]),
      vyravnivanie: ['middle', 'middle'],
      opisanie: 'Размеры штрафов за превышение скорости',
    });
  },
};

/* ── P16. Транспортный налог ──────────────────────────────────── */

const NALOG: readonly [number, number, string, number][] = [
  [0, 100, 'до 100 вкл.', 12],
  [101, 125, '101–125', 25],
  [126, 150, '126–150', 35],
  [151, 175, '151–175', 45],
  [176, 200, '176–200', 50],
  [201, 225, '201–225', 65],
  [226, 250, '226–250', 75],
  [251, 9999, 'свыше 250', 150],
];

const P16: Prototip = {
  id: 'P16',
  gruppa: 'D',
  title: 'Налог по таблице',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => ({ P: rng.int(70, 300), q: rng.int(0, 1) }),
      ({ P }) => !NALOG.some(([a, b]) => P === a || P === b),
    );
  },
  text(p) {
    const P = num(p, 'P');
    const vstup =
      'В таблице представлены налоговые ставки на автомобили с 1 января. Налог платится за каждую лошадиную силу (л. с.) мощности автомобиля.';
    return num(p, 'q') === 0
      ? `${vstup} Какова налоговая ставка (в рублях за 1 л. с. в год) на автомобиль мощностью ${P} л. с.?`
      : `${vstup} Сколько рублей должен заплатить владелец автомобиля мощностью ${P} л. с. в качестве налога за один год?`;
  },
  solve(p) {
    const P = num(p, 'P');
    const r = NALOG.find(([a, b]) => P >= a && P <= b) ?? NALOG[0];
    const st = r?.[3] ?? 0;
    const q = num(p, 'q');
    const otvet = String(q === 0 ? st : st * P);
    return {
      otvet,
      etapy: [
        etap(
          'Строка таблицы',
          `Мощность $${P}$ л. с. попадает в строку «${r?.[2] ?? ''}»: ставка $${st}$ руб. за 1 л. с.`,
        ),
        ...(q === 0 ? [] : [etap('Налог за год', `$${st} \\cdot ${P} = ${st * P}$ руб.`)]),
        etap('Ответ', otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Какая ставка?',
          String(st),
          NALOG.map((x) => String(x[3])).filter((x) => x !== String(st)),
          P,
        ),
        ...(q === 0
          ? [
              vopros(
                'Что записать в ответ?',
                otvet,
                [String(st * P), String(P)],
                P + 1,
                'Спрашивают ставку, а не весь налог.',
              ),
            ]
          : [
              vopros(
                'Как найти налог?',
                'Ставку умножить на мощность',
                ['Ставку разделить на мощность', 'Записать ставку'],
                P + 1,
              ),
            ]),
      ],
    };
  },
  proverka(p) {
    const P = num(p, 'P');
    let st = 0;
    for (const [a, , , r] of NALOG) if (P >= a) st = r;
    let nalog = 0;
    for (let i = 0; i < P; i += 1) nalog += st;
    return String(num(p, 'q') === 0 ? st : nalog);
  },
  risunok() {
    return tablica({
      shapka: [['Мощность, л. с.', 'Ставка, руб. за 1 л. с.']],
      stroki: NALOG.map(([, , s, r]) => [s, String(r)]),
      vyravnivanie: ['middle', 'middle'],
      opisanie: 'Налоговые ставки в зависимости от мощности автомобиля',
    });
  },
};

/* ── P17. Баллы КВН ───────────────────────────────────────────── */

const KOMANDY = [
  '«Атом»',
  '«Шумы»',
  '«Топчан»',
  '«Лёлек и Болек»',
  '«Пять углов»',
  '«Сборная лицея»',
  '«Северный ветер»',
  '«Без шансов»',
] as const;
const KONKURSY = ['Приветствие', 'СТЭМ', 'Музыка'] as const;
const ETAPY_KVN = [
  'отборочного тура',
  'четвертьфинала',
  'полуфинала',
  'финала',
  'фестиваля',
] as const;

const P17: Prototip = {
  id: 'P17',
  gruppa: 'D',
  title: 'Баллы и место команды',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const q = rng.int(0, 1);
    return podobrat(
      () => {
        const im = rng.sample([0, 1, 2, 3, 4, 5, 6, 7], 4);
        const b = im.flatMap(() => [rng.int(18, 30), rng.int(18, 30), rng.int(18, 30)]);
        return { q, im, b, kto: rng.int(0, 3), e: rng.int(0, ETAPY_KVN.length - 1) };
      },
      (p) => {
        const s = [0, 1, 2, 3].map(
          (t) => (p.b[t * 3] ?? 0) + (p.b[t * 3 + 1] ?? 0) + (p.b[t * 3 + 2] ?? 0),
        );
        return new Set(s).size === 4;
      },
    );
  },
  text(p) {
    const vstup = `Результаты ${syuzhet(ETAPY_KVN, p, 'e')} школьной лиги КВН представлены в таблице. Для каждой команды баллы по всем конкурсам суммируются. Победителем считается команда, набравшая в сумме наибольшее количество баллов.`;
    if (num(p, 'q') === 0) return `${vstup} Сколько баллов в сумме у команды-победителя?`;
    return `${vstup} Какое место заняла команда ${KOMANDY[spisok(p, 'im')[num(p, 'kto')] ?? 0] ?? ''}?`;
  },
  solve(p) {
    const im = spisok(p, 'im');
    const b = spisok(p, 'b');
    const summy = [0, 1, 2, 3].map(
      (t) => (b[t * 3] ?? 0) + (b[t * 3 + 1] ?? 0) + (b[t * 3 + 2] ?? 0),
    );
    const stroki = summy.map(
      (s, t) =>
        `${KOMANDY[im[t] ?? 0] ?? ''}: $${b[t * 3]} + ${b[t * 3 + 1]} + ${b[t * 3 + 2]} = ${s}$`,
    );
    const mx = Math.max(...summy);
    if (num(p, 'q') === 0) {
      const otvet = String(mx);
      return {
        otvet,
        etapy: [
          etap('Суммы баллов', ...stroki),
          etap('Победитель', `Наибольшая сумма — $${mx}$.`, otvetStroka(otvet)),
        ],
        hints: [
          vopros(
            'Что делаем с баллами?',
            'Складываем по каждой команде',
            ['Берём наибольший балл в таблице', 'Складываем по каждому конкурсу'],
            mx,
          ),
          vopros(
            'Сколько у победителя?',
            otvet,
            [String(Math.max(...b)), String([...summy].sort((x, y) => y - x)[1] ?? 0)],
            mx + 1,
          ),
        ],
      };
    }
    const kto = num(p, 'kto');
    const mesto = summy.filter((s) => s > (summy[kto] ?? 0)).length + 1;
    const otvet = String(mesto);
    return {
      otvet,
      etapy: [
        etap('Суммы баллов', ...stroki),
        etap(
          'Место',
          `Больше, чем у команды ${KOMANDY[im[kto] ?? 0] ?? ''}, набрали команд: $${mesto - 1}$. Значит, её место — $${mesto}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Что делаем с баллами?',
          'Складываем по каждой команде',
          ['Сравниваем первый конкурс', 'Складываем по каждому конкурсу'],
          kto,
        ),
        vopros(
          'Какое место?',
          otvet,
          ['1', '2', '3', '4'].filter((x) => x !== otvet),
          mesto,
        ),
      ],
    };
  },
  proverka(p) {
    const b = spisok(p, 'b');
    const summy = [0, 1, 2, 3].map((t) => b.slice(t * 3, t * 3 + 3).reduce((x, y) => x + y, 0));
    const poryadok = [...summy].sort((x, y) => y - x);
    if (num(p, 'q') === 0) return String(poryadok[0] ?? 0);
    return String(poryadok.indexOf(summy[num(p, 'kto')] ?? 0) + 1);
  },
  risunok(p) {
    const im = spisok(p, 'im');
    const b = spisok(p, 'b');
    return tablica({
      shapka: [['Команда', ...KONKURSY]],
      stroki: im.map((t, i) => [
        KOMANDY[t] ?? '',
        String(b[i * 3]),
        String(b[i * 3 + 1]),
        String(b[i * 3 + 2]),
      ]),
      opisanie: 'Баллы команд КВН по конкурсам',
    });
  },
};

/* ── P18. Цены в магазинах ────────────────────────────────────── */

const MAGAZINY = [
  '«Техника»',
  '«Скоростной»',
  '«Магия связи»',
  '«Профон»',
  '«Смартфон и Ко»',
  '«Прогресс»',
  '«Макропоиск»',
  '«Вселенная»',
] as const;
const GORODA_MAG = [
  'Твери',
  'Казани',
  'Перми',
  'Самары',
  'Омска',
  'Тулы',
  'Рязани',
  'Уфы',
] as const;
const TOVARY = [
  'некоторой модели смартфона',
  'некоторой модели ноутбука',
  'некоторой модели пылесоса',
  'некоторой модели наушников',
] as const;

const P18: Prototip = {
  id: 'P18',
  gruppa: 'D',
  title: 'Цены в магазинах',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const q = rng.int(0, 1);
    const baza = rng.int(40, 90) * 100;
    return podobrat(
      () => ({
        q,
        v: rng.int(0, TOVARY.length - 1),
        g: rng.int(0, GORODA_MAG.length - 1),
        c: Array.from({ length: 6 }, () => baza + rng.int(-9, 9) * 50 + rng.int(0, 9)),
      }),
      (p) => gdeEkstremum(p.c, -1).length === 1 && gdeEkstremum(p.c, 1).length === 1,
    );
  },
  text(p) {
    const vstup = `В таблице представлены данные о стоимости ${syuzhet(TOVARY, p)} в различных магазинах ${syuzhet(GORODA_MAG, p, 'g')}.`;
    return num(p, 'q') === 0
      ? `${vstup} Найдите наименьшую стоимость среди представленных предложений. Ответ дайте в рублях.`
      : `${vstup} Найдите разность между наибольшей и наименьшей стоимостью среди представленных предложений. Ответ дайте в рублях.`;
  },
  solve(p) {
    const c = spisok(p, 'c');
    const mn = Math.min(...c);
    const mx = Math.max(...c);
    if (num(p, 'q') === 0) {
      const otvet = String(mn);
      return {
        otvet,
        etapy: [
          etap('Сравниваем цены', `Самая низкая цена в столбце — $${mn}$ руб.`, otvetStroka(otvet)),
        ],
        hints: [
          vopros(
            'Какой столбец смотрим?',
            'Стоимость',
            ['Названия магазинов', 'Первую строку'],
            mn,
          ),
          vopros(
            'Какая цена наименьшая?',
            otvet,
            [String(mx), String(c[0] ?? 0) === otvet ? String(c[1] ?? 0) : String(c[0] ?? 0)],
            mn + 1,
          ),
        ],
      };
    }
    const otvet = String(mx - mn);
    return {
      otvet,
      etapy: [
        etap('Наибольшая и наименьшая', `Наибольшая цена $${mx}$, наименьшая $${mn}$.`),
        etap('Разность', `$${mx} - ${mn} = ${mx - mn}$.`, otvetStroka(otvet)),
      ],
      hints: [
        vopros(
          'Какая цена наибольшая?',
          String(mx),
          [String(mn), String(c[0] ?? 0) === String(mx) ? String(c[1] ?? 0) : String(c[0] ?? 0)],
          mx,
        ),
        vopros(
          'Чему равна разность?',
          otvet,
          [String(mx + mn), String(mx - (c[0] ?? 0) || mx - (c[1] ?? 0))],
          mn,
        ),
      ],
    };
  },
  proverka(p) {
    const s = [...spisok(p, 'c')].sort((a, b) => a - b);
    return String(num(p, 'q') === 0 ? (s[0] ?? 0) : (s[s.length - 1] ?? 0) - (s[0] ?? 0));
  },
  risunok(p) {
    return tablica({
      shapka: [['Магазин', 'Стоимость, руб.']],
      stroki: spisok(p, 'c').map((x, i) => [MAGAZINY[i] ?? '', String(x)]),
      opisanie: 'Стоимость товара в разных магазинах',
    });
  },
};

/* ── P19. Расписание электричек ───────────────────────────────── */

const MARSHRUTY = [
  ['Москва Смоленская', 'Бородино'],
  ['Москва Октябрьская', 'Тверь'],
  ['Москва Курская', 'Серпухов'],
  ['Москва Ярославская', 'Сергиев Посад'],
  ['Москва Казанская', 'Рязань'],
] as const;

const hhmm = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

const P19: Prototip = {
  id: 'P19',
  gruppa: 'D',
  title: 'Расписание электричек',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    const q = rng.int(0, 2);
    return podobrat(
      () => {
        let t = rng.int(5 * 60, 15 * 60);
        const otpr: number[] = [];
        const vputi: number[] = [];
        for (let i = 0; i < 5; i += 1) {
          t += rng.int(15, 90);
          otpr.push(t);
          vputi.push(rng.int(95, 160));
        }
        return { q, v: rng.int(0, MARSHRUTY.length - 1), otpr, vputi, nom: rng.int(0, 4) };
      },
      (p) =>
        gdeEkstremum(p.vputi, -1).length === 1 &&
        Math.max(...p.otpr.map((o, i) => o + (p.vputi[i] ?? 0))) < 24 * 60,
    );
  },
  text(p) {
    const [a, b] = syuzhet(MARSHRUTY, p);
    const vstup = `В таблице показано расписание пригородных электропоездов по направлению ${a} — ${b}.`;
    const q = num(p, 'q');
    if (q === 2) {
      return `${vstup} Сколько минут находится в пути электропоезд, который отправляется со станции ${a} в ${hhmm(spisok(p, 'otpr')[num(p, 'nom')] ?? 0)}?`;
    }
    return q === 0
      ? `${vstup} Какой из электропоездов проводит в пути меньше всего времени? В ответе укажите номер этого электропоезда.`
      : `${vstup} Сколько минут находится в пути самый быстрый из этих электропоездов?`;
  },
  solve(p) {
    const otpr = spisok(p, 'otpr');
    const vputi = spisok(p, 'vputi');
    const stroki = otpr.map(
      (o, i) => `№${i + 1}: с ${hhmm(o)} до ${hhmm(o + (vputi[i] ?? 0))} — $${vputi[i]}$ мин`,
    );
    if (num(p, 'q') === 2) {
      const n = num(p, 'nom');
      const o = otpr[n] ?? 0;
      const d = vputi[n] ?? 0;
      const prib = o + d;
      const otvet = String(d);
      const chasy = Math.floor(prib / 60) - Math.floor(o / 60);
      return {
        otvet,
        etapy: [
          etap(
            'Нужная строка',
            `Отправление в ${hhmm(o)} — электропоезд №${n + 1}, прибытие в ${hhmm(prib)}.`,
          ),
          etap(
            'Время в пути',
            `От ${hhmm(o)} до ${hhmm(Math.floor(o / 60) * 60 + 60)} — $${60 - (o % 60)}$ мин, дальше до ${hhmm(prib)} — $${d - 60 + (o % 60)}$ мин.`,
            `Всего $${d}$ мин.`,
            otvetStroka(otvet),
          ),
        ],
        hints: [
          vopros(
            'Как найти время в пути?',
            'Прибытие минус отправление',
            ['Сложить время отправления и прибытия', 'Взять время прибытия'],
            n,
          ),
          vopros(
            'Сколько минут в пути?',
            otvet,
            [String(chasy * 100 + (prib % 60) - (o % 60)), String(d + 60)],
            n + 1,
            'В часе 60 минут, а не 100: нельзя вычитать время как обычные числа.',
          ),
        ],
      };
    }
    const i = gdeEkstremum(vputi, -1)[0] ?? 0;
    const otvet = num(p, 'q') === 0 ? String(i + 1) : String(vputi[i] ?? 0);
    return {
      otvet,
      etapy: [
        etap('Время в пути каждого', 'Из времени прибытия вычитаем время отправления.', ...stroki),
        etap(
          'Самый быстрый',
          `Меньше всего — у электропоезда №${i + 1}: $${vputi[i]}$ мин.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros(
          'Как найти время в пути?',
          'Прибытие минус отправление',
          ['Сложить время отправления и прибытия', 'Взять время прибытия'],
          i,
        ),
        vopros(
          'Что записать в ответ?',
          otvet,
          num(p, 'q') === 0
            ? [String(vputi[i] ?? 0), String(((i + 1) % 5) + 1)]
            : [String(i + 1), String(Math.max(...vputi))],
          i + 1,
        ),
      ],
    };
  },
  proverka(p) {
    const otpr = spisok(p, 'otpr');
    const vputi = spisok(p, 'vputi');
    /* Считаем по минутам часов: прибытие − отправление. */
    const dlit = otpr.map((o, i) => {
      const prib = o + (vputi[i] ?? 0);
      return (Math.floor(prib / 60) - Math.floor(o / 60)) * 60 + (prib % 60) - (o % 60);
    });
    if (num(p, 'q') === 2) return String(dlit[num(p, 'nom')] ?? 0);
    const best = [...dlit].sort((a, b) => a - b)[0] ?? 0;
    return num(p, 'q') === 0 ? String(dlit.indexOf(best) + 1) : String(best);
  },
  risunok(p) {
    const [a, b] = syuzhet(MARSHRUTY, p);
    const otpr = spisok(p, 'otpr');
    const vputi = spisok(p, 'vputi');
    return tablica({
      shapka: [
        ['', 'Отправление', 'Прибытие'],
        ['Номер', a, b],
      ],
      stroki: otpr.map((o, i) => [String(i + 1), hhmm(o), hhmm(o + (vputi[i] ?? 0))]),
      vyravnivanie: ['middle', 'middle', 'middle'],
      opisanie: `Расписание электропоездов ${a} — ${b}`,
    });
  },
};

/* ── P20. Медали ──────────────────────────────────────────────── */

const STRANY = [
  'Норвегия',
  'Германия',
  'Канада',
  'Австрия',
  'Швеция',
  'Италия',
  'Франция',
  'Япония',
  'Финляндия',
  'Чехия',
] as const;
const SPORT = [
  'по лыжным гонкам',
  'по биатлону',
  'по конькобежному спорту',
  'по плаванию',
  'по лёгкой атлетике',
  'по гребле',
] as const;
const MEDALI = [
  ['серебряных', 1],
  ['бронзовых', 2],
  ['всего', 3],
] as const;

const P20: Prototip = {
  id: 'P20',
  gruppa: 'D',
  title: 'Таблица медалей',
  tip: 'chislo',
  zadach: 24,
  generate(rng) {
    return podobrat(
      () => {
        const s = rng.sample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 6);
        const zol = Array.from({ length: 6 }, () => rng.int(1, 14)).sort((a, b) => b - a);
        return {
          s,
          zol,
          ser: zol.map(() => rng.int(0, 12)),
          br: zol.map(() => rng.int(0, 12)),
          mesto: rng.int(2, 6),
          q: rng.int(0, 2),
          sp: rng.int(0, SPORT.length - 1),
        };
      },
      (p) => new Set(p.zol).size === 6,
    );
  },
  text(p) {
    const [chto] = MEDALI[num(p, 'q')] ?? MEDALI[0];
    const vstup = `В таблице показано распределение медалей на юношеских международных соревнованиях ${syuzhet(SPORT, p, 'sp')} среди шести стран, занявших первые места по количеству золотых медалей.`;
    return chto === 'всего'
      ? `${vstup} Определите с помощью таблицы, сколько всего медалей у страны, занявшей ${num(p, 'mesto')}-е место по числу золотых медалей.`
      : `${vstup} Определите с помощью таблицы, сколько ${chto} медалей у страны, занявшей ${num(p, 'mesto')}-е место по числу золотых медалей.`;
  },
  solve(p) {
    const i = num(p, 'mesto') - 1;
    const z = spisok(p, 'zol')[i] ?? 0;
    const s = spisok(p, 'ser')[i] ?? 0;
    const b = spisok(p, 'br')[i] ?? 0;
    const q = num(p, 'q');
    const strana = STRANY[spisok(p, 's')[i] ?? 0] ?? '';
    const otvet = String(q === 0 ? s : q === 1 ? b : z + s + b);
    return {
      otvet,
      etapy: [
        etap('Нужная строка', `Место ${i + 1} в таблице — ${strana}.`),
        etap(
          'Нужный столбец',
          q === 2
            ? `Складываем золотые, серебряные и бронзовые: $${z} + ${s} + ${b} = ${otvet}$.`
            : `Столбец «${q === 0 ? 'Серебряные' : 'Бронзовые'}»: $${otvet}$.`,
          otvetStroka(otvet),
        ),
      ],
      hints: [
        vopros('Какую строку смотрим?', `Место ${i + 1}`, [`Место ${i}`, `Место ${i + 2}`], i),
        vopros('Что записать в ответ?', otvet, [String(z), String(q === 0 ? b : s)], i + q),
      ],
    };
  },
  proverka(p) {
    const i = num(p, 'mesto') - 1;
    const stroka = [spisok(p, 'zol')[i] ?? 0, spisok(p, 'ser')[i] ?? 0, spisok(p, 'br')[i] ?? 0];
    const q = num(p, 'q');
    return String(q === 2 ? stroka.reduce((a, b) => a + b, 0) : (stroka[q + 1] ?? 0));
  },
  risunok(p) {
    const s = spisok(p, 's');
    const zol = spisok(p, 'zol');
    const ser = spisok(p, 'ser');
    const br = spisok(p, 'br');
    return tablica({
      shapka: [['Место', 'Страна', 'Золотые', 'Серебряные', 'Бронзовые']],
      stroki: s.map((x, i) => [
        String(i + 1),
        STRANY[x] ?? '',
        String(zol[i]),
        String(ser[i]),
        String(br[i]),
      ]),
      vyravnivanie: ['middle', 'start', 'middle', 'middle', 'middle'],
      opisanie: 'Распределение медалей по странам',
    });
  },
};

export const PROTOTIPY_03: Prototip[] = [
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
];
