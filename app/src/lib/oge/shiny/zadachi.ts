/**
 * Вопросы 1–5 сюжета «Шины». Каждый собирает функция по модели и шинам:
 * текст (дословно как у ФИПИ), верный ответ (запись бланка) и разбор по
 * шагам — как в стороннем задачнике: H = p % от B, d в миллиметрах,
 * D = 2H + d, проценты — пропорцией от заводского диаметра.
 *
 * Разбор на странице собран этими же функциями на данных ФИПИ, а
 * тренажёр — случайным вариантом (variant()): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import { chislo, otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import {
  diametrS,
  diskS,
  dolya,
  f,
  markirovka,
  mm,
  odna,
  razreshennye,
  shirinyDlyaDiska,
  vysotaS,
  vyr,
} from './raschet';
import type { Model, Shina } from './tipy';

export type VidVoprosa =
  | 'naimenshaya'
  | 'naibolshaya'
  | 'vysota'
  | 'diametr'
  | 'raznicaDiametrov'
  | 'raznicaRadiusov'
  | 'procent';

export interface Vopros {
  vid: VidVoprosa;
  /** Текст с формулами ($…$) и числами — для Tekst. */
  tekst: string;
  klyuch: Klyuch;
  reshenie: readonly string[];
  /** Задания 1: столбец таблицы (диаметр диска), который смотрим. */
  disk?: number;
  /** Шины, о которых вопрос, — для проверки. */
  shiny: readonly Shina[];
}

const otvetChislo = (x: number): Klyuch => ({ tip: 'chislo', otvet: otvetBlanka(x) });
const spisok = (a: readonly number[]) =>
  a.length === 1 ? `${a[0]} мм` : `${a.slice(0, -1).join(', ')} и ${a[a.length - 1]} мм`;

/** «H = 195 · 0,6 = 117 мм». */
const shagH = (s: Shina) => `${vyr(`H = ${s.b} · ${dolya(s.p)} = ${chislo(mm(vysotaS(s)))}`)} мм`;
/** «d = 16 · 25,4 = 406,4 мм». */
const shagD = (s: Shina) => `${vyr(`d = ${s.d} · 25,4 = ${chislo(mm(diskS(s)))}`)} мм`;
/** «D = 2 · 117 + 406,4 = 640,4 мм». */
const shagDiametr = (s: Shina) =>
  `${vyr(`D = 2H + d = 2 · ${chislo(mm(vysotaS(s)))} + ${chislo(mm(diskS(s)))} = ${chislo(mm(diametrS(s)))}`)} мм`;
/** Шина целиком: параметры и диаметр колеса — одной-двумя строками разбора. */
function shagiKolesa(kto: string, s: Shina): string[] {
  return [
    `${kto} ${markirovka(s)}: ${vyr(`B = ${s.b}`)} мм, ${shagH(s)}, ${shagD(s)}.`,
    `Диаметр колеса: ${shagDiametr(s)}.`,
  ];
}

/* ── Условие ──────────────────────────────────────────────────── */

/** Пример маркировки из текста ФИПИ — он же на рис. 1. */
export const PRIMER: Shina = { b: 195, p: 65, d: 15 };

/**
 * Текст условия — дословно как у ФИПИ, абзацами. Меняется только
 * заводская шина модели; таблица — отдельно (TablicaShin).
 */
export function abzacyUsloviya(m: Model): string[] {
  const pr = PRIMER;
  return [
    'Автомобильное колесо представляет из себя металлический диск с установленной на него резиновой шиной. Диаметр диска совпадает с диаметром внутреннего отверстия в шине.',
    `Для маркировки автомобильных шин применяется единая система обозначений. Например, ${markirovka(pr)} (рис. 1). Первое число означает ширину шины в миллиметрах (размер ${f('B')} на рис. 2). Второе число — высота боковины шины ${f('H')} в процентах от ширины шины.`,
    `Например, шина с маркировкой ${markirovka(pr)} имеет ширину ${vyr(`B = ${pr.b}`)} мм и высоту боковины ${vyr(`H = ${pr.b} · ${dolya(pr.p)} = ${chislo(mm(vysotaS(pr)))}`)} (мм).`,
    `Буква ${f('\\mathrm{R}')} означает, что шина имеет радиальную конструкцию, то есть нити каркаса в боковине шины расположены вдоль радиусов колеса. Такие шины применяются на всех легковых автомобилях.`,
    `За буквой ${f('\\mathrm{R}')} следует диаметр диска ${f('d')} в дюймах (в одном дюйме 25,4 мм). Таким образом, общий диаметр колеса ${f('D')} можно найти, зная диаметр диска и высоту боковины.`,
    `Завод производит легковые автомобили определённой модели и устанавливает на них колёса с шинами ${markirovka(m.zavod)}.`,
  ];
}

/** Вводная фраза к таблице (у ФИПИ — начало задания 1). */
export const PERED_TABLICEY =
  'Завод допускает установку шин с другими маркировками. В таблице показаны разрешённые размеры шин.';

/* ── 1. Наименьшая / наибольшая ширина по таблице ─────────────── */

export function voprosShirina(m: Model, d: number, kakaya: 'naimenshaya' | 'naibolshaya'): Vopros {
  const shiriny = shirinyDlyaDiska(m, d);
  if (shiriny.length === 0) throw new Error(`${m.id}: для диска ${d} нет шин`);
  const min = kakaya === 'naimenshaya';
  const otvet = min ? Math.min(...shiriny) : Math.max(...shiriny);
  return {
    vid: kakaya,
    tekst: `Шины какой ${min ? 'наименьшей' : 'наибольшей'} ширины можно устанавливать на автомобиль, если диаметр диска равен ${d} дюймам? Ответ дайте в миллиметрах.`,
    klyuch: otvetChislo(otvet),
    disk: d,
    shiny: [],
    reshenie: [
      `Смотрим в таблице столбец «${d}» — диаметр диска ${d} дюймов. Строки с прочерком в этом столбце не подходят.`,
      `Допустимая ширина: ${spisok(shiriny)}.`,
      `${min ? 'Наименьшая' : 'Наибольшая'} из них — ${otvet} мм.`,
    ],
  };
}

/* ── 2. Высота боковины ───────────────────────────────────────── */

export function voprosVysota(s: Shina): Vopros {
  const h = mm(vysotaS(s));
  return {
    vid: 'vysota',
    tekst: `Сколько миллиметров составляет высота боковины шины, имеющей маркировку ${markirovka(s)}?`,
    klyuch: otvetChislo(h),
    shiny: [s],
    reshenie: [
      `В маркировке ${markirovka(s)} первое число — ширина шины: ${vyr(`B = ${s.b}`)} мм; второе — высота боковины в процентах от ширины: ${s.p} %.`,
      `${s.p} % — это ${dolya(s.p)} ширины: ${shagH(s)}.`,
    ],
  };
}

/* ── 3. Диаметр колеса с завода ───────────────────────────────── */

export function voprosDiametr(m: Model): Vopros {
  const s = m.zavod;
  return {
    vid: 'diametr',
    tekst: 'Найдите диаметр колеса автомобиля, выходящего с завода. Ответ дайте в миллиметрах.',
    klyuch: otvetChislo(mm(diametrS(s))),
    shiny: [s],
    reshenie: [
      `С завода — шины ${markirovka(s)}: ${vyr(`B = ${s.b}`)} мм, высота боковины — ${s.p} % от ${f('B')}, диаметр диска — ${s.d} дюймов.`,
      `Высота боковины: ${shagH(s)}.`,
      `Диаметр диска в миллиметрах (1 дюйм = 25,4 мм): ${shagD(s)}.`,
      `Колесо — это диск и две боковины, сверху и снизу: ${shagDiametr(s)}.`,
    ],
  };
}

/* ── 4. На сколько изменится диаметр при замене шин ───────────── */

export function voprosRaznicaDiametrov(m: Model, nov: Shina): Vopros {
  const d0 = diametrS(m.zavod);
  const d1 = diametrS(nov);
  if (d0 === d1) throw new Error(`${m.id}: диаметр не меняется`);
  const bolshe = d1 > d0;
  const r = mm(Math.abs(d1 - d0));
  return {
    vid: 'raznicaDiametrov',
    tekst: `На сколько миллиметров ${bolshe ? 'увеличится' : 'уменьшится'} диаметр колеса, если заменить колёса, установленные на заводе, колёсами с шинами маркировки ${markirovka(nov)}?`,
    klyuch: otvetChislo(r),
    shiny: [m.zavod, nov],
    reshenie: [
      ...shagiKolesa('Заводская шина', m.zavod),
      ...shagiKolesa('Новая шина', nov),
      bolshe
        ? `${chislo(mm(d1))} − ${chislo(mm(d0))} = ${chislo(r)} мм — на столько увеличится диаметр.`
        : `${chislo(mm(d0))} − ${chislo(mm(d1))} = ${chislo(r)} мм — на столько уменьшится диаметр.`,
    ],
  };
}

/* ── 4. На сколько радиус одного колеса больше / меньше другого ─ */

export function voprosRaznicaRadiusov(a: Shina, b: Shina): Vopros {
  if (a.d !== b.d) throw new Error('радиусы сравниваем при одном диске');
  const ha = vysotaS(a);
  const hb = vysotaS(b);
  if (ha === hb) throw new Error('радиусы равны');
  const bolshe = ha > hb;
  const r = mm(Math.abs(ha - hb));
  return {
    vid: 'raznicaRadiusov',
    tekst: `На сколько миллиметров радиус колеса с шиной маркировки ${markirovka(a)} ${bolshe ? 'больше' : 'меньше'}, чем радиус колеса с шиной маркировки ${markirovka(b)}?`,
    klyuch: otvetChislo(r),
    shiny: [a, b],
    reshenie: [
      `Радиус колеса — высота боковины и половина диаметра диска: ${f('R = H + \\dfrac{d}{2}')}.`,
      `У обеих шин диск ${a.d} дюймов: половины дисков одинаковые, и разница радиусов равна разнице высот боковин.`,
      `Первая шина: ${shagH(a)}. Вторая: ${shagH(b)}.`,
      bolshe
        ? `${chislo(mm(ha))} − ${chislo(mm(hb))} = ${chislo(r)} мм — на столько радиус первого колеса больше.`
        : `${chislo(mm(hb))} − ${chislo(mm(ha))} = ${chislo(r)} мм — на столько радиус первого колеса меньше.`,
    ],
  };
}

/* ── 5. На сколько процентов изменится пробег за оборот ────────── */

/** x = D₁ · 100 : D₀ в десятых: округление до десятых и запас до границы. */
function procentDesyatye(d0: number, d1: number): { x: number; zapas: number } {
  const t = (d1 * 1000) / d0;
  return { x: Math.round(t) / 10, zapas: 0.5 - Math.abs(t - Math.round(t)) };
}

/**
 * Хороший вопрос на проценты: округление до десятых однозначно (до
 * границы «…,…5» не ближе 0,01 %) и ответ не ноль.
 */
export function procentKhoroshiy(m: Model, nov: Shina): boolean {
  const { x, zapas } = procentDesyatye(diametrS(m.zavod), diametrS(nov));
  return zapas >= 0.1 && x !== 100;
}

export function voprosProcent(m: Model, nov: Shina): Vopros {
  const d0 = diametrS(m.zavod);
  const d1 = diametrS(nov);
  const { x } = procentDesyatye(d0, d1);
  const bolshe = d1 > d0;
  const r = Math.round(Math.abs(x - 100) * 10) / 10;
  return {
    vid: 'procent',
    tekst: `На сколько процентов ${bolshe ? 'увеличится' : 'уменьшится'} пробег автомобиля при одном обороте колеса, если заменить колёса, установленные на заводе, колёсами с шинами маркировки ${markirovka(nov)}? Результат округлите до десятых.`,
    klyuch: otvetChislo(r),
    shiny: [m.zavod, nov],
    reshenie: [
      `За один оборот колесо проезжает длину своей окружности ${f('C = \\pi D')}. Число ${f('\\pi')} общее, поэтому пробеги относятся так же, как диаметры.`,
      ...shagiKolesa('Заводская шина', m.zavod),
      ...shagiKolesa('Новая шина', nov),
      `Заводской диаметр — 100 %: ${chislo(mm(d0))} мм — 100 %, ${chislo(mm(d1))} мм — ${f('x\\%')}.`,
      `${vyr(`x = ${chislo(mm(d1))} · 100 : ${chislo(mm(d0))} ≈ ${chislo(x)}`)}.`,
      bolshe
        ? `${vyr(`${chislo(x)} − 100 = ${chislo(r)}`)} — на столько процентов увеличится пробег.`
        : `${vyr(`100 − ${chislo(x)} = ${chislo(r)}`)} — на столько процентов уменьшится пробег.`,
    ],
  };
}

/* ── Случайный вариант ────────────────────────────────────────── */

export interface Variant {
  model: Model;
  voprosy: readonly Vopros[];
  zerno: number;
}

/**
 * Задание 1: наименьшая или наибольшая ширина. Чаще — столбец, где
 * ответ не совпадает с крайней строкой таблицы (там есть прочерки):
 * так вопрос проверяет чтение таблицы, а не первую строку.
 */
function vopros1(m: Model, r: Sluchay): Vopros {
  const kakaya = r.iz(['naimenshaya', 'naibolshaya'] as const);
  const vse = m.diski.filter((d) => shirinyDlyaDiska(m, d).length > 0);
  const kray = kakaya === 'naimenshaya' ? m.stroki[0]!.b : m.stroki[m.stroki.length - 1]!.b;
  const interesnye = vse.filter((d) => {
    const sh = shirinyDlyaDiska(m, d);
    return (kakaya === 'naimenshaya' ? sh[0] : sh[sh.length - 1]) !== kray;
  });
  const d = interesnye.length > 0 && r.ot(1, 3) > 1 ? r.iz(interesnye) : r.iz(vse);
  return voprosShirina(m, d, kakaya);
}

/** Пары шин на одном диске с разной высотой боковины. */
export function paryRadiusov(m: Model): [Shina, Shina][] {
  const vse = razreshennye(m);
  const pary: [Shina, Shina][] = [];
  for (const a of vse)
    for (const b of vse) if (a.d === b.d && vysotaS(a) !== vysotaS(b)) pary.push([a, b]);
  return pary;
}

function vopros4(m: Model, r: Sluchay): Vopros {
  const drugie = razreshennye(m).filter((s) => diametrS(s) !== diametrS(m.zavod));
  const pary = paryRadiusov(m);
  if (pary.length > 0 && r.ot(1, 3) === 1) {
    const [a, b] = r.iz(pary);
    return voprosRaznicaRadiusov(a, b);
  }
  return voprosRaznicaDiametrov(m, r.iz(drugie));
}

/** Вариант по зерну: модель (случайная или заданная) и пять вопросов. */
export function variant(modeli: readonly Model[], zerno: number, modelId?: string): Variant {
  const r = sluchay(zerno);
  const model =
    modelId === undefined ? r.iz(modeli) : (modeli.find((x) => x.id === modelId) ?? modeli[0]!);
  const vse = razreshennye(model);
  const neZavod = vse.filter((s) => !odna(s, model.zavod));
  const dlyaProcenta = neZavod.filter((s) => procentKhoroshiy(model, s));
  return {
    model,
    zerno,
    voprosy: [
      vopros1(model, r),
      voprosVysota(r.iz(neZavod)),
      voprosDiametr(model),
      vopros4(model, r),
      voprosProcent(model, r.iz(dlyaProcenta)),
    ],
  };
}
