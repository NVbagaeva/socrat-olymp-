/**
 * Вопросы 1–5 сюжета «Участок». Каждый собирает функция по плану и
 * номерам объектов: текст, верный ответ (запись бланка) и разбор по
 * шагам — как в задачнике: клетки → метры, теорема Пифагора для
 * расстояния «наискосок», пропорция для процентов, упаковки — вверх.
 *
 * Разбор на странице собран этими же функциями с номерами ФИПИ, а
 * тренажёр — случайным вариантом (variant()): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import { chislo, otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import {
  dorozhki,
  kletok,
  kontur,
  m2,
  obekt,
  ploshchadPlitki,
  ploshchadPloshchadok,
  rasstoyanie,
  storonyKontura,
  vorotaKakChast,
  type Rasstoyanie,
} from './geometriya';
import { sluchaynayaTablica, type Tablica5 } from './tablicy';
import { STROENIYA, type Nazvanie, type Plan, type Pryamougolnik } from './tipy';

/** Номер объекта на плане: id → цифра. */
export type Nomera = Readonly<Record<string, number>>;

export type VidVoprosa =
  | 'tablica'
  | 'rasstoyanie'
  | 'perimetr'
  | 'ploshchad'
  | 'grunt'
  | 'plitka'
  | 'plitkaM2'
  | 'dolya'
  | 'dolyaOgoroda'
  | 'dolyaPlitki'
  | 'dolyaStroeniy'
  | 'procent'
  | 'otoplenie'
  | 'kraska';

export interface Vopros {
  vid: VidVoprosa;
  tekst: string;
  /** Задание 1: объекты таблицы. */
  obekty?: readonly string[];
  /** Задание 5: таблица выбора. */
  tablica5?: Tablica5;
  klyuch: Klyuch;
  reshenie: readonly string[];
  /** Объекты, которые подсветить на плане в разборе. */
  podsvetka: readonly string[];
  /** Расстояние: ближайшие точки — отрезок на плане в разборе. */
  otrezok?: Rasstoyanie;
  /** Данные вопроса для проверки (pnpm test:oge-uchastok пересчитывает ответ сам). */
  dano?: {
    ids?: readonly string[];
    chto?: ChtoVylozhit;
    upakovka?: number;
    paket?: number;
  };
}

/** Ворота — не объект с номером, но до них спрашивают расстояние. */
export const VOROTA = 'vorota';
const NAZVANIE_VOROT: Nazvanie = { im: 'ворота', rod: 'ворот' };

const zagl = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function nazvanie(plan: Plan, id: string): Nazvanie {
  return id === VOROTA ? NAZVANIE_VOROT : obekt(plan, id).nazvanie;
}

function chasti(plan: Plan, id: string): readonly Pryamougolnik[] {
  return id === VOROTA ? [vorotaKakChast(plan)] : obekt(plan, id).chasti;
}

/** «(№ 4)» — у ворот номера нет. */
function nomer(nomera: Nomera, id: string): string {
  return nomera[id] === undefined ? '' : ` (№ ${nomera[id]})`;
}

/** Размеры частей в клетках, как в задачнике: «высота · ширина». */
function razmery(ch: readonly Pryamougolnik[]): string {
  return ch.map(([, , w, h]) => `${chislo(h)} · ${chislo(w)}`).join(' + ');
}

/** «6 · 5 = 30» или «3 · 3 = 9» — площадь в клетках с выкладкой. */
function vKletkakh(ch: readonly Pryamougolnik[]): string {
  return `${razmery(ch)} = ${kletki(kletok(ch))}`;
}

/** Слово после числа: «клетка», «клетки», «клеток». */
function slovoKletki(n: number): string {
  const d = n % 10;
  const s = n % 100;
  return !Number.isInteger(n)
    ? 'клетки'
    : s >= 11 && s <= 14
      ? 'клеток'
      : d === 1
        ? 'клетка'
        : d >= 2 && d <= 4
          ? 'клетки'
          : 'клеток';
}

/** «1 клетка», «4 клетки», «2,5 клетки», «18 клеток». */
export function kletki(n: number): string {
  return `${chislo(n)} ${slovoKletki(n)}`;
}

/** Число для формулы в долларах: «2,5» → «2{,}5». */
const tx = (x: number) => vTex(chislo(x));

const sKletki = (plan: Plan) =>
  `${chislo(plan.kletka)} · ${chislo(plan.kletka)} = ${chislo(plan.kletka ** 2)} м²`;

/** 2–4 штуки, остальные — штук (5–20 — тоже «штук»). */
function shtuk(n: number): string {
  const d = n % 10;
  const s = n % 100;
  if (s >= 11 && s <= 14) return 'штук';
  return d >= 2 && d <= 4 ? 'штуки' : 'штук';
}

/** «≈ 3,4 — округляем в большую сторону: 4» или «= 4». */
function vverkh(chislitel: number, znamenatel: number): { stroka: string; otvet: number } {
  const q = chislitel / znamenatel;
  const otvet = Math.ceil(q - 1e-9);
  const q100 = Math.round(q * 100);
  if (Math.abs(q - otvet) < 1e-9) return { stroka: `= ${otvet}`, otvet };
  const pokaz = `${Math.abs(q * 100 - q100) < 1e-9 ? '=' : '≈'} ${chislo(q100 / 100)}`;
  return { stroka: `${pokaz} — округляем в большую сторону: ${otvet}`, otvet };
}

/* ── 1. Какими цифрами обозначены объекты ─────────────────────── */

const PO_ZNACHKU = new Set(['yabloni', 'eli', 'cvetnik', 'ogorod']);

export function voprosTablica(plan: Plan, nomera: Nomera, ids: readonly string[]): Vopros {
  const obekty = ids.map((id) => obekt(plan, id).nazvanie.im);
  const otvet = ids.map((id) => String(nomera[id])).join('');
  return {
    vid: 'tablica',
    tekst: `Для объектов, указанных в таблице, определите, какими цифрами они обозначены на плане. Заполните таблицу, в бланк ответов перенесите последовательность ${ids.length === 4 ? 'четырёх' : String(ids.length)} цифр без пробелов, запятых и других дополнительных символов.`,
    obekty,
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      'Читаем условие по фразам и сразу подписываем объекты на плане: «справа от ворот», «в глубине участка», «напротив дома». Посадки и огород узнаём по значкам из условных обозначений.',
      ...ids.map((id) => {
        const o = obekt(plan, id);
        return `${zagl(o.nazvanie.im)} — цифра ${nomera[id]}${PO_ZNACHKU.has(o.tip) ? ' (по значку на плане)' : ''}.`;
      }),
      `Записываем цифры в порядке таблицы: ${otvet}.`,
    ],
    podsvetka: [],
    dano: { ids },
  };
}

/* ── 2. Расстояние между объектами ────────────────────────────── */

/** Расстояние в метрах, если оно целое; иначе null. */
export function rasstoyanieM(plan: Plan, a: string, b: string): number | null {
  const r = rasstoyanie(chasti(plan, a), chasti(plan, b));
  const dx = r.dx * plan.kletka;
  const dy = r.dy * plan.kletka;
  const d = Math.sqrt(dx * dx + dy * dy);
  return d > 0 && Math.abs(d - Math.round(d)) < 1e-9 ? Math.round(d) : null;
}

export function voprosRasstoyanie(plan: Plan, nomera: Nomera, a: string, b: string): Vopros {
  const na = nazvanie(plan, a);
  const nb = nazvanie(plan, b);
  const r = rasstoyanie(chasti(plan, a), chasti(plan, b));
  const k = plan.kletka;
  const otvet = rasstoyanieM(plan, a, b);
  if (otvet === null) throw new Error(`План ${plan.id}: расстояние ${a}–${b} не целое`);
  const kto = `${na.rod}${nomer(nomera, a)} и ${nb.rod}${nomer(nomera, b)}`;
  let shagi: string[];
  if (r.dx === 0 || r.dy === 0) {
    const L = r.dx + r.dy;
    shagi = [
      `Ближайшие точки ${kto} лежат друг против друга: между ними по прямой ${kletki(L)}.`,
      `Сторона клетки — ${chislo(k)} м: ${chislo(k)} · ${chislo(L)} = ${chislo(otvet)} м.`,
    ];
  } else {
    const celye = Number.isInteger(r.dx) && Number.isInteger(r.dy);
    const nachalo = `Ближайшие точки ${kto} — углы $A$ и $B$. Отрезок $AB$ — гипотенуза прямоугольного треугольника $ABC$, катеты которого идут по линиям сетки.`;
    if (celye) {
      const L = otvet / k;
      shagi = [
        nachalo,
        `Катеты в клетках: $AC = ${tx(r.dx)}$, $BC = ${tx(r.dy)}$.`,
        `По теореме Пифагора: $AB^2 = ${tx(r.dx)}^2 + ${tx(r.dy)}^2 = ${tx(r.dx ** 2)} + ${tx(r.dy ** 2)} = ${tx(L ** 2)}$, $AB = ${tx(L)}$ ${slovoKletki(L)}.`,
        `Сторона клетки — ${chislo(k)} м: ${chislo(k)} · ${chislo(L)} = ${chislo(otvet)} м.`,
      ];
    } else {
      const x = r.dx * k;
      const y = r.dy * k;
      shagi = [
        nachalo,
        `Катеты в метрах: $AC = ${tx(k)} \\cdot ${tx(r.dx)} = ${tx(x)}$ м, $BC = ${tx(k)} \\cdot ${tx(r.dy)} = ${tx(y)}$ м.`,
        `По теореме Пифагора: $AB^2 = ${tx(x)}^2 + ${tx(y)}^2 = ${tx(x * x)} + ${tx(y * y)} = ${tx(otvet ** 2)}$, $AB = ${tx(otvet)}$ м.`,
      ];
    }
  }
  return {
    vid: 'rasstoyanie',
    tekst: `Найдите расстояние от ${na.rod} до ${nb.rod} (расстояние между двумя ближайшими точками по прямой) в метрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: shagi,
    podsvetka: [a, b].filter((id) => id !== VOROTA),
    dano: { ids: [a, b] },
    otrezok: r,
  };
}

/* ── 2. Периметр фундамента дома ──────────────────────────────── */

export function voprosPerimetr(plan: Plan, nomera: Nomera, id = 'dom'): Vopros {
  const o = obekt(plan, id);
  const storony = storonyKontura(kontur(o.chasti));
  const kl = storony.reduce((s, x) => s + x, 0);
  const P = kl * plan.kletka;
  return {
    vid: 'perimetr',
    tekst: 'Найдите периметр фундамента жилого дома. Ответ дайте в метрах.',
    klyuch: { tip: 'chislo', otvet: otvetBlanka(P) },
    reshenie: [
      'Периметр — сумма длин всех сторон.',
      `Обходим фундамент дома${nomer(nomera, id)} по клеткам, начиная с левого верхнего угла: ${storony.map(chislo).join(' + ')} = ${kletki(kl)}.`,
      `Сторона клетки — ${chislo(plan.kletka)} м, периметр: ${chislo(plan.kletka)} · ${chislo(kl)} = ${chislo(P)} м.`,
    ],
    podsvetka: [id],
    dano: { ids: [id] },
  };
}

/* ── 3. Площади ───────────────────────────────────────────────── */

export function voprosPloshchad(plan: Plan, nomera: Nomera, id: string): Vopros {
  const o = obekt(plan, id);
  const kl = kletok(o.chasti);
  const s = m2(plan, kl);
  return {
    vid: 'ploshchad',
    tekst: `Найдите площадь, которую занимает ${o.nazvanie.im}. Ответ дайте в квадратных метрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s) },
    reshenie: [
      `${zagl(o.nazvanie.im)}${nomer(nomera, id)} в клетках: ${vKletkakh(o.chasti)}.`,
      `Сторона клетки — ${chislo(plan.kletka)} м, площадь одной клетки: ${sKletki(plan)}.`,
      `Площадь: ${chislo(plan.kletka ** 2)} · ${chislo(kl)} = ${chislo(s)} м².`,
    ],
    podsvetka: [id],
    dano: { ids: [id] },
  };
}

/** Площадь открытого грунта огорода (вне теплицы). */
export function voprosGrunt(plan: Plan, nomera: Nomera): Vopros {
  const og = obekt(plan, 'ogorod');
  const tp = obekt(plan, 'teplica');
  const a = kletok(og.chasti);
  const b = kletok(tp.chasti);
  const s = m2(plan, a - b);
  return {
    vid: 'grunt',
    tekst:
      'Найдите площадь открытого грунта огорода (вне теплицы). Ответ дайте в квадратных метрах.',
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s) },
    reshenie: [
      `Площадь всего огорода${nomer(nomera, 'ogorod')}: ${vKletkakh(og.chasti)}.`,
      `Площадь теплицы${nomer(nomera, 'teplica')}: ${vKletkakh(tp.chasti)}.`,
      `Открытый грунт: ${chislo(a)} − ${chislo(b)} = ${kletki(a - b)}.`,
      `Площадь клетки: ${sKletki(plan)}; площадь грунта: ${chislo(plan.kletka ** 2)} · ${chislo(a - b)} = ${chislo(s)} м².`,
    ],
    podsvetka: ['ogorod'],
  };
}

/* ── 3. Плитка ────────────────────────────────────────────────── */

/** Что выкладываем: только дорожки, дорожки и все площадки, одну площадку. */
export type ChtoVylozhit = 'dorozhki' | 'vse' | { ploshchadka: string };

function kudaVylozhit(plan: Plan, chto: ChtoVylozhit, tolko: boolean): string {
  if (chto === 'dorozhki') return tolko ? 'только дорожки' : 'все дорожки';
  if (chto === 'vse') {
    return plan.ploshchadki.length === 1
      ? `все дорожки и ${plan.ploshchadki[0]!.vin}`
      : 'все дорожки и обе площадки';
  }
  return plan.ploshchadki.find((p) => p.id === chto.ploshchadka)!.vin;
}

/** Шаги разбора: площадь того, что выкладываем, в м². */
function ploshchadVykladki(plan: Plan, chto: ChtoVylozhit): { shagi: string[]; s: number } {
  const shagi: string[] = [];
  const chasti: number[] = [];
  if (chto === 'dorozhki' || chto === 'vse') {
    const d = dorozhki(plan);
    shagi.push(
      `Дорожки шириной 1 м: площадь дорожки в квадратных метрах равна её длине в метрах. Сторона клетки — ${chislo(plan.kletka)} м, значит вдоль одной клетки — ${chislo(plan.kletka)} м дорожки.`,
    );
    const dliny =
      d.dliny.length === 1
        ? `${chislo(d.summa)} м`
        : `${d.dliny.map(chislo).join(' + ')} = ${chislo(d.summa)} м`;
    shagi.push(
      d.povtor === 0
        ? `Длины прямых участков дорожек по плану: ${dliny}; площадь дорожек — ${chislo(d.ploshchad)} м².`
        : `Длины прямых участков дорожек по плану: ${dliny}. На перекрёстках плитка посчитана дважды — ${chislo(d.povtor)} м²: ${chislo(d.summa)} − ${chislo(d.povtor)} = ${chislo(d.ploshchad)} м².`,
    );
    chasti.push(d.ploshchad);
  }
  const pl =
    chto === 'dorozhki'
      ? []
      : chto === 'vse'
        ? plan.ploshchadki
        : plan.ploshchadki.filter((p) => p.id === chto.ploshchadka);
  for (const p of pl) {
    const kl = kletok(p.chasti);
    const s = m2(plan, kl);
    const imya = zagl(p.vin.replace(/^площадку/, 'площадка'));
    shagi.push(
      p.ploshchadVTekste
        ? `${imya} — ${chislo(s)} м² (дано в условии).`
        : `${imya}: ${vKletkakh(p.chasti)}, ${chislo(plan.kletka ** 2)} · ${chislo(kl)} = ${chislo(s)} м².`,
    );
    chasti.push(s);
  }
  const s = chasti.reduce((a, b) => a + b, 0);
  if (chasti.length > 1) shagi.push(`Всего: ${chasti.map(chislo).join(' + ')} = ${chislo(s)} м².`);
  return { shagi, s };
}

/**
 * Упаковки по N штук. sadovye — формулировка примера задачника:
 * «Плитки для садовых дорожек продаются в упаковках по 8 штук».
 */
export function voprosPlitka(
  plan: Plan,
  chto: ChtoVylozhit,
  upakovka: number,
  sadovye = false,
): Vopros {
  const { shagi, s } = ploshchadVykladki(plan, chto);
  const sPl = ploshchadPlitki(plan);
  const n = Math.round(s / sPl);
  const { stroka, otvet } = vverkh(n, upakovka);
  const kuda = kudaVylozhit(plan, chto, !sadovye && plan.ploshchadki.length > 0);
  const tekst = sadovye
    ? `Плитки для садовых дорожек продаются в упаковках по ${upakovka} ${shtuk(upakovka)}. Сколько упаковок плиток понадобилось, чтобы выложить ${kuda}?`
    : `Тротуарная плитка продаётся в упаковках по ${upakovka} ${shtuk(upakovka)}. Сколько упаковок плитки понадобилось, чтобы выложить ${kuda}?`;
  return {
    vid: 'plitka',
    tekst,
    klyuch: { tip: 'chislo', otvet: String(otvet) },
    reshenie: [
      ...shagi,
      plan.plitka === 100
        ? `Плитка 1 м × 1 м покрывает 1 м², значит плиток нужно ${n}.`
        : `Одна плитка: ${chislo(plan.plitka / 100)} · ${chislo(plan.plitka / 100)} = ${chislo(sPl)} м²; плиток: ${chislo(s)} : ${chislo(sPl)} = ${n}.`,
      `Упаковок: ${n} : ${upakovka} ${stroka}.`,
    ],
    podsvetka: [],
    dano: { chto, upakovka },
  };
}

/** Упаковки, рассчитанные на S м². */
export function voprosPlitkaM2(plan: Plan, chto: ChtoVylozhit, paket: number): Vopros {
  const { shagi, s } = ploshchadVykladki(plan, chto);
  const { stroka, otvet } = vverkh(s, paket);
  return {
    vid: 'plitkaM2',
    tekst: `Тротуарная плитка продаётся в упаковках, рассчитанных на ${chislo(paket)} м². Сколько упаковок такой плитки понадобилось, чтобы выложить ${kudaVylozhit(plan, chto, false)}?`,
    klyuch: { tip: 'chislo', otvet: String(otvet) },
    reshenie: [...shagi, `Упаковок: ${chislo(s)} : ${chislo(paket)} ${stroka}.`],
    podsvetka: [],
    dano: { chto, paket },
  };
}

/* ── 4. Проценты ──────────────────────────────────────────────── */

/** Процент — конечная десятичная дробь, не длиннее сотых. */
export function konechnyy(x: number): boolean {
  return Math.abs(x * 100 - Math.round(x * 100)) < 1e-7;
}

/** Процент можно честно округлить до целого: не рядом с половиной. */
export function okruglyaemyy(x: number): boolean {
  return Math.abs(x - Math.floor(x) - 0.5) > 0.02;
}

/** Части и целое в одних единицах: клетки, если всё целое, иначе м². */
function edinicy(plan: Plan, ...kl: number[]): { v: number[]; ed: string } {
  return kl.every(Number.isInteger)
    ? { v: kl, ed: 'кл.' }
    : { v: kl.map((x) => m2(plan, x)), ed: 'м²' };
}

/** Пропорция «целое — 100 %, часть — x %» и ответ (с округлением, если нужно). */
function proporciya(
  chast: number,
  celoe: number,
  ed: string,
): { shagi: string[]; otvet: number; okrugl: boolean } {
  const x = (chast * 100) / celoe;
  const okrugl = !konechnyy(x);
  const shagi = [
    `${chislo(celoe)} ${ed} — 100 %, ${chislo(chast)} ${ed} — $x\\%$.`,
    okrugl
      ? `$x = ${tx(chast)} \\cdot 100 : ${tx(celoe)} \\approx ${tx(Math.round(x * 100) / 100)}\\%$; округляем до целого: ${Math.round(x)}.`
      : `$x = ${tx(chast)} \\cdot 100 : ${tx(celoe)} = ${tx(x)}\\%$.`,
  ];
  return { shagi, otvet: okrugl ? Math.round(x) : x, okrugl };
}

const OKRUGLIT = ' Ответ округлите до целого.';

function uchastokKl(plan: Plan): string {
  return `${chislo(plan.h)} · ${chislo(plan.w)} = ${kletki(plan.w * plan.h)}`;
}

export function voprosDolya(plan: Plan, nomera: Nomera, id: string): Vopros {
  const o = obekt(plan, id);
  const { v, ed } = edinicy(plan, kletok(o.chasti), plan.w * plan.h);
  const p = proporciya(v[0]!, v[1]!, ed);
  return {
    vid: 'dolya',
    tekst: `Сколько процентов площади всего участка занимает ${o.nazvanie.im}?${p.okrugl ? OKRUGLIT : ''}`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(p.otvet) },
    reshenie: [
      `Площадь участка: ${uchastokKl(plan)}; ${o.nazvanie.im}${nomer(nomera, id)}: ${vKletkakh(o.chasti)}. Переводить в м² не нужно — проценты от этого не меняются.`,
      ...p.shagi,
    ],
    podsvetka: [id],
    dano: { ids: [id] },
  };
}

export function voprosDolyaOgoroda(plan: Plan, nomera: Nomera): Vopros {
  const og = obekt(plan, 'ogorod');
  const tp = obekt(plan, 'teplica');
  const p = proporciya(kletok(tp.chasti), kletok(og.chasti), 'кл.');
  return {
    vid: 'dolyaOgoroda',
    tekst: `Сколько процентов от площади всего огорода занимает теплица?${p.okrugl ? OKRUGLIT : ''}`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(p.otvet) },
    reshenie: [
      `Огород${nomer(nomera, 'ogorod')}: ${vKletkakh(og.chasti)}; теплица${nomer(nomera, 'teplica')}: ${vKletkakh(tp.chasti)}.`,
      ...p.shagi,
    ],
    podsvetka: ['ogorod', 'teplica'],
  };
}

export function voprosDolyaPlitki(plan: Plan): Vopros {
  const { shagi, s } = ploshchadVykladki(plan, 'vse');
  const U = m2(plan, plan.w * plan.h);
  const p = proporciya(s, U, 'м²');
  const pl = plan.ploshchadki.length === 1 ? 'площадка' : 'площадки';
  return {
    vid: 'dolyaPlitki',
    tekst: `Сколько процентов от площади всего участка занимает плитка (дорожки и ${pl})?${p.okrugl ? OKRUGLIT : ''}`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(p.otvet) },
    reshenie: [
      `Площадь участка: ${uchastokKl(plan)}, ${chislo(plan.kletka ** 2)} · ${chislo(plan.w * plan.h)} = ${chislo(U)} м².`,
      ...shagi,
      ...p.shagi,
    ],
    podsvetka: [],
  };
}

export function voprosDolyaStroeniy(plan: Plan, nomera: Nomera): Vopros {
  /* Порядок, как в задачнике: жилой дом, гараж, сарай, баня. */
  const poryadok = [...STROENIYA];
  const str = plan.obekty
    .filter((o) => STROENIYA.has(o.tip))
    .sort((a, b) => poryadok.indexOf(a.tip) - poryadok.indexOf(b.tip));
  const kl = str.map((o) => kletok(o.chasti));
  const vsego = kl.reduce((a, b) => a + b, 0);
  const { v, ed } = edinicy(plan, vsego, plan.w * plan.h);
  const p = proporciya(v[0]!, v[1]!, ed);
  return {
    vid: 'dolyaStroeniy',
    tekst: `Сколько процентов от площади всего участка занимают строения (${str.map((o) => o.nazvanie.im).join(', ')})?${p.okrugl ? OKRUGLIT : ''}`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(p.otvet) },
    reshenie: [
      `Площадь участка: ${uchastokKl(plan)}.`,
      ...str.map((o) => `${zagl(o.nazvanie.im)}${nomer(nomera, o.id)}: ${vKletkakh(o.chasti)}.`),
      `Строения вместе: ${kl.map(chislo).join(' + ')} = ${kletki(vsego)}.`,
      ...p.shagi,
    ],
    podsvetka: str.map((o) => o.id),
  };
}

/** «На сколько процентов площадь A больше (меньше) площади B». */
export function voprosProcent(plan: Plan, nomera: Nomera, aId: string, bId: string): Vopros {
  const a = obekt(plan, aId);
  const b = obekt(plan, bId);
  const { v, ed } = edinicy(plan, kletok(a.chasti), kletok(b.chasti));
  const [ka, kb] = v as [number, number];
  const bolshe = ka > kb;
  const dolya = (ka * 100) / kb;
  const proc = Math.abs(dolya - 100);
  return {
    vid: 'procent',
    tekst: `На сколько процентов площадь, которую занимает ${a.nazvanie.im}, ${bolshe ? 'больше' : 'меньше'} площади, которую занимает ${b.nazvanie.im}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(proc) },
    reshenie: [
      `${zagl(a.nazvanie.im)}${nomer(nomera, aId)}: ${vKletkakh(a.chasti)}; ${b.nazvanie.im}${nomer(nomera, bId)}: ${vKletkakh(b.chasti)}.`,
      `Сравниваем с площадью, которую занимает ${b.nazvanie.im}, — это 100 %: ${chislo(kb)} ${ed} — 100 %, ${chislo(ka)} ${ed} — $x\\%$.`,
      `$x = ${tx(ka)} \\cdot 100 : ${tx(kb)} = ${tx(dolya)}\\%$.`,
      bolshe
        ? `$${tx(dolya)} - 100 = ${tx(proc)}$ — на столько процентов больше.`
        : `$100 - ${tx(dolya)} = ${tx(proc)}$ — на столько процентов меньше.`,
    ],
    podsvetka: [aId, bId],
    dano: { ids: [aId, bId] },
  };
}

/* ── 5. Выбор по таблице ──────────────────────────────────────── */

export function voprosVybor(t: Tablica5): Vopros {
  return {
    vid: t.vid,
    tekst: t.vopros,
    tablica5: t,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(t.otvet) },
    reshenie: t.reshenie,
    podsvetka: [],
  };
}

/* ── Случайный вариант ────────────────────────────────────────── */

export interface Variant {
  plan: Plan;
  nomera: Nomera;
  voprosy: readonly Vopros[];
  zerno: number;
}

/** Объекты, площадь которых спрашивают: есть граница, площадь не дана. */
function izmerimye(plan: Plan) {
  return plan.obekty.filter((o) => o.chasti.length > 0 && o.tip !== 'ogorod' && o.tip !== 'mangal');
}

/** Пары для вопроса о расстоянии: целое число метров, объекты не касаются. */
export function paryRasstoyaniy(plan: Plan): [string, string][] {
  const ids = [
    ...plan.obekty
      .filter((o) => o.chasti.length > 0 && o.tip !== 'ogorod' && o.tip !== 'mangal')
      .map((o) => o.id),
    VOROTA,
  ];
  const pary: [string, string][] = [];
  ids.forEach((a, i) =>
    ids.slice(i + 1).forEach((b) => {
      if (rasstoyanieM(plan, a, b) !== null) pary.push([a, b]);
    }),
  );
  return pary;
}

/** Пары для «на сколько процентов больше/меньше»: ответ не длиннее сотых. */
export function paryProcentov(plan: Plan): [string, string][] {
  const o = izmerimye(plan);
  const pary: [string, string][] = [];
  for (const a of o) {
    for (const b of o) {
      const ka = kletok(a.chasti);
      const kb = kletok(b.chasti);
      if (ka !== kb && konechnyy((Math.abs(ka - kb) * 100) / kb)) pary.push([a.id, b.id]);
    }
  }
  return pary;
}

function vopros2(plan: Plan, nomera: Nomera, r: Sluchay): Vopros {
  const pary = paryRasstoyaniy(plan);
  const vidy: (() => Vopros)[] = [];
  if (pary.length > 0) {
    /* Наискосок (по теореме Пифагора) — чаще: на экзамене это главный подвох. */
    const vzves = pary.flatMap((p) => {
      const r0 = rasstoyanie(chasti(plan, p[0]), chasti(plan, p[1]));
      return r0.dx > 0 && r0.dy > 0 ? [p, p, p, p] : [p];
    });
    const rast = () => {
      const [a, b] = r.peremeshat(r.iz(vzves));
      return voprosRasstoyanie(plan, nomera, a!, b!);
    };
    vidy.push(rast, rast);
  }
  if (plan.obekty.some((o) => o.id === 'dom')) vidy.push(() => voprosPerimetr(plan, nomera));
  return r.iz(vidy)();
}

function vopros3(plan: Plan, nomera: Nomera, r: Sluchay): Vopros {
  const ploshchadi = izmerimye(plan).filter((o) => !o.ploshchadVTekste);
  const kuda: ChtoVylozhit[] = ['dorozhki'];
  if (plan.ploshchadki.length > 0) {
    kuda.push('vse', ...plan.ploshchadki.map((p) => ({ ploshchadka: p.id })));
  }
  const vidy: (() => Vopros)[] = [
    () => voprosPloshchad(plan, nomera, r.iz(ploshchadi).id),
    () =>
      voprosPlitka(
        plan,
        r.iz(kuda),
        r.iz(plan.plitka === 100 ? [3, 4, 5, 6, 7, 8, 9, 10] : [6, 7, 8, 9, 10, 12]),
        plan.plitka === 100 && r.ot(0, 1) === 1,
      ),
    () => voprosPlitkaM2(plan, r.iz(kuda), r.iz([1.5, 2, 2.5, 3.5, 4.5])),
  ];
  if (plan.obekty.some((o) => o.tip === 'ogorod') && plan.obekty.some((o) => o.tip === 'teplica')) {
    vidy.push(() => voprosGrunt(plan, nomera));
  }
  return r.iz(vidy)();
}

function vopros4(plan: Plan, nomera: Nomera, r: Sluchay): Vopros {
  const vidy: (() => Vopros)[] = [];
  const dolya = izmerimye(plan).filter((o) =>
    okruglyaemyy((kletok(o.chasti) * 100) / (plan.w * plan.h)),
  );
  if (dolya.length > 0) vidy.push(() => voprosDolya(plan, nomera, r.iz(dolya).id));
  const pary = paryProcentov(plan);
  if (pary.length > 0) {
    const proc = () => {
      const [a, b] = r.iz(pary);
      return voprosProcent(plan, nomera, a, b);
    };
    vidy.push(proc, proc);
  }
  const og = plan.obekty.find((o) => o.tip === 'ogorod');
  const tp = plan.obekty.find((o) => o.tip === 'teplica');
  if (og !== undefined && tp !== undefined) {
    if (konechnyy((kletok(tp.chasti) * 100) / kletok(og.chasti))) {
      vidy.push(() => voprosDolyaOgoroda(plan, nomera));
    }
  }
  const sPl = dorozhki(plan).ploshchad + ploshchadPloshchadok(plan);
  if (okruglyaemyy((sPl * 100) / m2(plan, plan.w * plan.h)))
    vidy.push(() => voprosDolyaPlitki(plan));
  const str = plan.obekty
    .filter((o) => STROENIYA.has(o.tip))
    .reduce((s, o) => s + kletok(o.chasti), 0);
  if (okruglyaemyy((str * 100) / (plan.w * plan.h)))
    vidy.push(() => voprosDolyaStroeniy(plan, nomera));
  return r.iz(vidy)();
}

/** Вариант по зерну: план, случайные номера объектов, пять вопросов. */
export function variant(plany: readonly Plan[], zerno: number, planId?: string): Variant {
  const r = sluchay(zerno);
  const plan =
    planId === undefined ? r.iz(plany) : (plany.find((p) => p.id === planId) ?? plany[0]!);
  const cifry = r.peremeshat(plan.obekty.map((_, i) => i + 1));
  const nomera: Record<string, number> = {};
  plan.obekty.forEach((o, i) => (nomera[o.id] = cifry[i]!));
  const vTablicu = r.peremeshat(plan.obekty.filter((o) => o.vTablicu)).slice(0, 4);
  return {
    plan,
    nomera,
    zerno,
    voprosy: [
      voprosTablica(
        plan,
        nomera,
        vTablicu.map((o) => o.id),
      ),
      vopros2(plan, nomera, r),
      vopros3(plan, nomera, r),
      vopros4(plan, nomera, r),
      voprosVybor(sluchaynayaTablica(r)),
    ],
  };
}

/** Номера ФИПИ — для разбора на плане из банка. */
export function nomeraFipi(plan: Plan): Nomera {
  return Object.fromEntries(plan.obekty.map((o) => [o.id, o.nomerFipi ?? 0]));
}

/** Текст описания с номерами объектов вместо {id}. */
export function opisanie(plan: Plan, nomera: Nomera): string {
  return plan.opisanie.replace(/\{([a-z-]+)\}/g, (_, id: string) => String(nomera[id] ?? '?'));
}
