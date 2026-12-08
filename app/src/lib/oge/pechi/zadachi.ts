/**
 * Вопросы 1–5 сюжета «Печь для бани». Каждый собирает функция по
 * набору данных условия (tipy.ts): текст в формулировке ФИПИ, верный
 * ответ (запись бланка) и разбор по шагам — как в задачнике: объём →
 * какая печь подходит → стоимость; проценты — пропорцией; радиус арки —
 * теоремой Пифагора.
 *
 * Разбор на странице собран этими же функциями с числами ФИПИ, а
 * тренажёр — случайным вариантом (variant()): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import { chislo, otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import {
  drovyanye,
  elektro,
  obem,
  pech,
  perimetr,
  ploshchadDveri,
  ploshchadPola,
  ploshchadSten,
  podkhodit,
  podkhodyashchayaDrova,
  radiusArki,
  stenyBezDveri,
  tochno,
} from './raschet';
import type { Arka, Nabor, Pech } from './tipy';

export type VidVoprosa =
  /* Задание 1: соответствие, три цифры. */
  | 'massy'
  | 'stoimosti'
  | 'obemMax'
  | 'obemMin'
  /* Задание 2: парное отделение. */
  | 'obem'
  | 'pol'
  | 'potolok'
  | 'steny'
  /* Задание 3: какая печь подходит и во что обойдётся. */
  | 'deshevle'
  | 'dorozhe'
  | 'drovaDostavka'
  | 'elektroDostavka'
  /* Задание 4: проценты. */
  | 'skidkaDrova'
  | 'skidkaElektro'
  | 'proshlyyGod'
  | 'dostavkaSkidka'
  /* Задание 5: радиус арки кожуха. */
  | 'arkaCentr'
  | 'arkaSegment';

/** Какое задание ОГЭ (1–5) — вид вопроса. */
export const ZADANIE_VIDA: Readonly<Record<VidVoprosa, 1 | 2 | 3 | 4 | 5>> = {
  massy: 1,
  stoimosti: 1,
  obemMax: 1,
  obemMin: 1,
  obem: 2,
  pol: 2,
  potolok: 2,
  steny: 2,
  deshevle: 3,
  dorozhe: 3,
  drovaDostavka: 3,
  elektroDostavka: 3,
  skidkaDrova: 4,
  skidkaElektro: 4,
  proshlyyGod: 4,
  dostavkaSkidka: 4,
  arkaCentr: 5,
  arkaSegment: 5,
};

export interface Vopros {
  vid: VidVoprosa;
  tekst: string;
  /** Задание 1: строка таблицы для заполнения — «Масса (кг) | 45 | 20 | 53». */
  sootvetstvie?: { zagolovok: string; znacheniya: readonly string[] };
  /** Задание 5: чертёж передней панели печи. */
  arka?: Arka;
  klyuch: Klyuch;
  reshenie: readonly string[];
  /**
   * Числа вопроса, которых нет в наборе (доставка, скидки, порядок в
   * таблице): по ним pnpm test:oge-pechi пересчитывает ответ сам.
   */
  dannye: Readonly<Record<string, number | readonly number[]>>;
}

const rub = (n: number) => `${chislo(n)} руб.`;
const m = (x: number) => chislo(x);
/** Число для формулы в долларах: «2,5» → «2{,}5», «12 900» → «12\,900». */
const tx = (x: number) => vTex(chislo(x));
const pechNomer = (p: Pech) => `печь № ${p.nomer}`;
const ZAPOLNITE =
  'Заполните таблицу, в бланк ответов перенесите последовательность трёх цифр без пробелов, запятых и других дополнительных символов.';

/* ── 1. Соответствие: массы, стоимости, объёмы → номера печей ───── */

type VidSootvetstviya = 'massy' | 'stoimosti' | 'obemMax' | 'obemMin';

const SOOTVETSTVIE: Record<
  VidSootvetstviya,
  { tekst: string; zagolovok: string; znachenie: (p: Pech) => number; edinica: string }
> = {
  massy: {
    tekst: 'Установите соответствие между массами и номерами печей.',
    zagolovok: 'Масса (кг)',
    znachenie: (p) => p.massa,
    edinica: 'кг',
  },
  stoimosti: {
    tekst: 'Установите соответствие между стоимостями и номерами печей.',
    zagolovok: 'Стоимость (руб.)',
    znachenie: (p) => p.tsena,
    edinica: 'руб.',
  },
  obemMax: {
    tekst:
      'Установите соответствие между объёмами помещения и номерами печей, для которых данный объём является наибольшим для отопления помещений.',
    zagolovok: 'Объём (куб. м)',
    znachenie: (p) => p.obemMax,
    edinica: 'куб. м',
  },
  obemMin: {
    tekst:
      'Установите соответствие между объёмами помещения и номерами печей, для которых данный объём является наименьшим для отопления помещений.',
    zagolovok: 'Объём (куб. м)',
    znachenie: (p) => p.obemMin,
    edinica: 'куб. м',
  },
};

/** poryadok — номера печей в порядке столбцов таблицы: [3, 1, 2] → «20, 45, 53». */
export function voprosSootvetstvie(
  n: Nabor,
  vid: VidSootvetstviya,
  poryadok: readonly number[],
): Vopros {
  const s = SOOTVETSTVIE[vid];
  const stolbcy = poryadok.map((k) => pech(n, k));
  const otvet = poryadok.join('');
  const pervyy =
    vid === 'obemMax'
      ? 'Объём помещения в таблице — промежуток «от — до». Наибольший объём, который отопит печь, — правое число.'
      : vid === 'obemMin'
        ? 'Объём помещения в таблице — промежуток «от — до». Наименьший объём для печи — левое число.'
        : `Ищем каждое значение в столбце «${s.zagolovok}» таблицы.`;
  return {
    vid,
    tekst: `${s.tekst} ${ZAPOLNITE}`,
    sootvetstvie: { zagolovok: s.zagolovok, znacheniya: stolbcy.map((p) => m(s.znachenie(p))) },
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      pervyy,
      ...stolbcy.map((p) => `${m(s.znachenie(p))} ${s.edinica} — ${pechNomer(p)}.`),
      `Записываем номера в порядке таблицы: ${otvet}.`,
    ],
    dannye: { poryadok },
  };
}

/* ── 2. Парное отделение: объём, пол, потолок, стены ──────────── */

const izmereniya = (n: Nabor) =>
  `длина ${m(n.parilka.dlina)} м, ширина ${m(n.parilka.shirina)} м, высота ${m(n.parilka.vysota)} м`;

export function voprosObem(n: Nabor): Vopros {
  const p = n.parilka;
  const v = obem(p);
  return {
    vid: 'obem',
    tekst: 'Найдите объём парного отделения строящейся бани. Ответ дайте в кубических метрах.',
    klyuch: { tip: 'chislo', otvet: otvetBlanka(v) },
    reshenie: [
      `Парное отделение — прямоугольный параллелепипед: ${izmereniya(n)}.`,
      'Объём равен произведению длины, ширины и высоты.',
      `Объём: ${m(p.dlina)} · ${m(p.shirina)} · ${m(p.vysota)} = ${m(v)} м³.`,
    ],
    dannye: {},
  };
}

export function voprosPol(n: Nabor, chto: 'pol' | 'potolok'): Vopros {
  const p = n.parilka;
  const s = ploshchadPola(p);
  return {
    vid: chto,
    tekst: `Найдите площадь ${chto === 'pol' ? 'пола' : 'потолка'} парного отделения строящейся бани. Ответ дайте в квадратных метрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s) },
    reshenie: [
      chto === 'pol'
        ? `Пол — прямоугольник: длина ${m(p.dlina)} м, ширина ${m(p.shirina)} м. Высота здесь не нужна.`
        : `Потолок — такой же прямоугольник, как пол: длина ${m(p.dlina)} м, ширина ${m(p.shirina)} м. Высота здесь не нужна.`,
      `Площадь ${chto === 'pol' ? 'пола' : 'потолка'}: ${m(p.dlina)} · ${m(p.shirina)} = ${m(s)} м².`,
    ],
    dannye: {},
  };
}

export function voprosSteny(n: Nabor): Vopros {
  const p = n.parilka;
  const per = perimetr(p);
  const sSten = ploshchadSten(p);
  const sDveri = ploshchadDveri(p);
  const otvet = stenyBezDveri(p);
  return {
    vid: 'steny',
    tekst:
      'Найдите суммарную площадь стен парного отделения строящейся бани (без площади двери). Ответ дайте в квадратных метрах.',
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      `Четыре стены вместе — прямоугольник, у которого одна сторона равна периметру пола, а другая — высоте ${m(p.vysota)} м.`,
      `Периметр пола: ${m(p.dlina)} + ${m(p.shirina)} + ${m(p.dlina)} + ${m(p.shirina)} = ${m(per)} м.`,
      `Площадь всех стен: ${m(per)} · ${m(p.vysota)} = ${m(sSten)} м².`,
      `Ширина двери ${p.dverShirina} см = ${m(p.dverShirina / 100)} м; площадь двери: ${m(p.dverShirina / 100)} · ${m(p.dverVysota)} = ${m(sDveri)} м².`,
      `Без двери: ${m(sSten)} − ${m(sDveri)} = ${m(otvet)} м².`,
    ],
    dannye: {},
  };
}

/* ── 3. Подходящая печь и её стоимость ────────────────────────── */

/** Шаги «какая дровяная печь подходит по объёму» — общие для вопросов 3. */
function shagiPodbora(n: Nabor): string[] {
  const p = n.parilka;
  const v = obem(p);
  return [
    `Объём парного отделения: ${m(p.dlina)} · ${m(p.shirina)} · ${m(p.vysota)} = ${m(v)} м³.`,
    ...drovyanye(n).map((d) =>
      podkhodit(d, v)
        ? `Дровяная ${pechNomer(d)} — от ${m(d.obemMin)} до ${m(d.obemMax)} куб. м: ${m(v)} входит в этот промежуток, подходит.`
        : `Дровяная ${pechNomer(d)} — от ${m(d.obemMin)} до ${m(d.obemMax)} куб. м: ${m(v)} ${v > d.obemMax ? 'больше' : 'меньше'}, чем ${m(v > d.obemMax ? d.obemMax : d.obemMin)}, — не подходит.`,
    ),
  ];
}

export function voprosDeshevle(n: Nabor): Vopros {
  const d = podkhodyashchayaDrova(n);
  const e = elektro(n);
  const sE = e.tsena + n.kabel;
  const otvet = sE - d.tsena;
  return {
    vid: 'deshevle',
    tekst:
      'На сколько рублей покупка дровяной печи, подходящей по объёму парного отделения, обойдётся дешевле электрической с учётом установки?',
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      ...shagiPodbora(n),
      `Дровяная ${pechNomer(d)}: ${rub(d.tsena)}, установка без дополнительных затрат.`,
      `Электрическая (${pechNomer(e)}) с подведением кабеля: ${chislo(e.tsena)} + ${chislo(n.kabel)} = ${rub(sE)}`,
      `Дровяная дешевле на ${chislo(sE)} − ${chislo(d.tsena)} = ${rub(otvet)}`,
    ],
    dannye: {},
  };
}

export function voprosDorozhe(n: Nabor): Vopros {
  const d = podkhodyashchayaDrova(n);
  const e = elektro(n);
  const otvet = d.tsena - e.tsena;
  return {
    vid: 'dorozhe',
    tekst:
      'На сколько рублей покупка дровяной печи, подходящей по объёму парного отделения, обойдётся дороже электрической без учёта установки?',
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      ...shagiPodbora(n),
      `Без учёта установки сравниваем только цены: дровяная ${pechNomer(d)} — ${rub(d.tsena)}, электрическая (${pechNomer(e)}) — ${rub(e.tsena)}`,
      `Дровяная дороже на ${chislo(d.tsena)} − ${chislo(e.tsena)} = ${rub(otvet)}`,
    ],
    dannye: {},
  };
}

export function voprosDrovaDostavka(n: Nabor, dostavka: number): Vopros {
  const d = podkhodyashchayaDrova(n);
  const otvet = d.tsena + dostavka;
  return {
    vid: 'drovaDostavka',
    tekst: `Во сколько рублей обойдётся покупка дровяной печи, подходящей по объёму парного отделения, с доставкой, если доставка печи до дачного участка будет стоить ${chislo(dostavka)} рублей?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      ...shagiPodbora(n),
      `Печь с доставкой: ${chislo(d.tsena)} + ${chislo(dostavka)} = ${rub(otvet)}`,
    ],
    dannye: { dostavka },
  };
}

export function voprosElektroDostavka(n: Nabor, dostavka: number): Vopros {
  const e = elektro(n);
  const otvet = e.tsena + n.kabel + dostavka;
  return {
    vid: 'elektroDostavka',
    tekst: `Во сколько рублей обойдётся покупка электрической печи с установкой и доставкой, если доставка печи до дачного участка будет стоить ${chislo(dostavka)} рублей?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      `Электрическая — ${pechNomer(e)}, она стоит ${rub(e.tsena)}`,
      `Установка — подведение кабеля, ${rub(n.kabel)}; доставка — ${rub(dostavka)}`,
      `Всего: ${chislo(e.tsena)} + ${chislo(n.kabel)} + ${chislo(dostavka)} = ${rub(otvet)}`,
    ],
    dannye: { dostavka },
  };
}

/* ── 4. Проценты: скидка, прошлогодняя цена, скидка на доставку ─── */

/** Цена со скидкой: шаги «p% от цены» и «цена − скидка». */
function shagiSkidki(tsena: number, procent: number, chto: string): { shag: string; itog: number } {
  const skidka = tochno((tsena * procent) / 100);
  const itog = tsena - skidka;
  return {
    shag: `${chto} со скидкой ${procent} %: ${chislo(tsena)} − ${chislo(tsena)} · ${chislo(procent / 100)} = ${chislo(tsena)} − ${chislo(skidka)} = ${rub(itog)}`,
    itog,
  };
}

export function voprosSkidka(n: Nabor, nomer: number, procent: number): Vopros {
  const p = pech(n, nomer);
  const s = shagiSkidki(p.tsena, procent, 'Цена');
  const drova = p.tip === 'drova';
  return {
    vid: drova ? 'skidkaDrova' : 'skidkaElektro',
    tekst: drova
      ? `На дровяную печь, масса которой ${p.massa} кг, сделали скидку ${procent}%. Сколько рублей стала стоить печь?`
      : `На электрическую печь сделали скидку ${procent}%. Сколько рублей стала стоить печь?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s.itog) },
    reshenie: [
      drova
        ? `Масса ${p.massa} кг — у печи № ${p.nomer}, её цена — ${rub(p.tsena)}`
        : `Электрическая — печь № ${p.nomer}, её цена — ${rub(p.tsena)}`,
      `Скидка ${procent} % — это ${chislo(procent / 100)} цены.`,
      s.shag,
    ],
    dannye: { nomer, procent },
  };
}

/** skidki — скидки на печи 1, 2, 3 в процентах. */
export function voprosProshlyyGod(n: Nabor, skidki: readonly number[], nomer: number): Vopros {
  const p = pech(n, nomer);
  const s = skidki[nomer - 1]!;
  const ostalos = 100 - s;
  const otvet = tochno((p.tsena * 100) / ostalos);
  return {
    vid: 'proshlyyGod',
    tekst: `В прошлом году печи, указанные в таблице, стоили дороже. На них были сделаны скидки: на печь номер 1 скидка составила ${skidki[0]}%, на печь номер 2 – ${skidki[1]}%, на печь номер 3 – ${skidki[2]}%. Сколько рублей стоила печь номер ${nomer} в прошлом году?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      `Печь № ${nomer} сейчас стоит ${rub(p.tsena)} — на ${s} % меньше, чем в прошлом году.`,
      `Прошлогодняя цена — 100 %, нынешняя — 100 − ${s} = ${ostalos} % от неё.`,
      `Пропорция: $x$ руб. — 100 %, ${chislo(p.tsena)} руб. — ${ostalos} %.`,
      `$x = ${tx(p.tsena)} \\cdot 100 : ${ostalos} = ${tx(otvet)}$ руб.`,
    ],
    dannye: { skidki, nomer },
  };
}

export interface UsloviyaDostavki {
  /** Доставка любой печи, руб. */
  dostavka: number;
  /** Скидки действуют при цене печи больше porog руб. */
  porog: number;
  /** Скидка на товар и на доставку, %. */
  naTovar: number;
  naDostavku: number;
}

export function voprosDostavkaSkidka(n: Nabor, nomer: number, u: UsloviyaDostavki): Vopros {
  const p = pech(n, nomer);
  const deystvuet = p.tsena > u.porog;
  const t = shagiSkidki(p.tsena, deystvuet ? u.naTovar : 0, 'Печь');
  const d = shagiSkidki(u.dostavka, deystvuet ? u.naDostavku : 0, 'Доставка');
  const otvet = t.itog + d.itog;
  return {
    vid: 'dostavkaSkidka',
    tekst: `Доставка любой печи из магазина до участка стоит ${chislo(u.dostavka)} рублей. При покупке печи стоимостью больше ${chislo(u.porog)} рублей магазин делает скидку ${u.naTovar}% на товар и ${u.naDostavku}% на доставку. Сколько рублей будет стоить покупка печи номер ${nomer} с доставкой на этих условиях?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: deystvuet
      ? [
          `Печь № ${nomer} стоит ${rub(p.tsena)} — больше ${chislo(u.porog)}, значит, обе скидки действуют.`,
          t.shag,
          d.shag,
          `Всего: ${chislo(t.itog)} + ${chislo(d.itog)} = ${rub(otvet)}`,
        ]
      : [
          `Печь № ${nomer} стоит ${rub(p.tsena)} — не больше ${chislo(u.porog)}, скидок нет.`,
          `Всего: ${chislo(p.tsena)} + ${chislo(u.dostavka)} = ${rub(otvet)}`,
        ],
    dannye: { nomer, ...u },
  };
}

/* ── 5. Радиус арки кожуха ────────────────────────────────────── */

const TEKST_ARKI_CENTR =
  'Хозяин выбрал дровяную печь. Чертёж передней панели печи показан на рисунке. Печь снабжена кожухом вокруг дверцы топки. Верхняя часть кожуха выполнена в виде арки, приваренной к передней стенке печки по дуге окружности с центром в середине нижней части кожуха (см. рис.). Для установки печки хозяину понадобилось узнать радиус закругления арки $R$. Размеры кожуха в сантиметрах показаны на рисунке. Найдите радиус закругления арки в сантиметрах.';

const TEKST_ARKI_SEGMENT =
  'Хозяин выбрал дровяную печь. Чертёж печи показан на рисунке. Размеры указаны в см. Печь снабжена кожухом вокруг дверцы топки. Верхняя часть кожуха выполнена в виде арки, приваренной к передней стенке по дуге окружности (см. рис.). Для установки печки хозяину понадобилось узнать радиус закругления арки $R$. Размеры кожуха показаны на рисунке. Найдите радиус в сантиметрах; ответ округлите до десятых.';

export function voprosArka(a: Arka): Vopros {
  const { r, otvet, tochnyy } = radiusArki(a);
  const pol = a.w / 2;
  if (a.vid === 'centr') {
    return {
      vid: 'arkaCentr',
      tekst: TEKST_ARKI_CENTR,
      arka: a,
      klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
      reshenie: [
        'Обозначим: $B$ и $D$ — нижние углы кожуха, $A$ — левый конец дуги, $C$ — середина $BD$, центр окружности.',
        `$BC = ${a.w} : 2 = ${pol}$ см, $AB = ${a.h}$ см, $AC = R$ — радиус.`,
        'Треугольник $ABC$ прямоугольный: угол $B$ прямой.',
        `По теореме Пифагора: $R^2 = ${a.h}^2 + ${pol}^2 = ${a.h * a.h} + ${pol * pol} = ${a.h * a.h + pol * pol}$.`,
        `$R = ${r}$ см, потому что $${r}^2 = ${r * r}$.`,
      ],
      dannye: {},
    };
  }
  const s = a.H - a.h;
  const ch = pol * pol + s * s;
  const tysyachnye = Math.floor((ch * 1000) / (2 * s)) / 1000;
  return {
    vid: 'arkaSegment',
    tekst: TEKST_ARKI_SEGMENT,
    arka: a,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(otvet) },
    reshenie: [
      'Обозначим: $A$ и $B$ — концы дуги, $M$ — её верхняя точка, $O$ — центр окружности. Отрезок $OM$ перпендикулярен $AB$ и делит его пополам в точке $H$.',
      `$BH = ${a.w} : 2 = ${pol}$ см, $HM = ${a.H} - ${a.h} = ${s}$ см.`,
      `В прямоугольном треугольнике $OHB$: $OB = R$, $OH = R - ${s}$, $HB = ${pol}$.`,
      `По теореме Пифагора: $R^2 = (R - ${s})^2 + ${pol}^2$.`,
      `$R^2 = R^2 - ${2 * s}R + ${s * s} + ${pol * pol}$, откуда $${2 * s}R = ${ch}$.`,
      tochnyy
        ? `$R = ${ch} : ${2 * s} = ${tx(r)}$ см.`
        : Number.isInteger(r * 100)
          ? `$R = ${ch} : ${2 * s} = ${tx(r)} \\approx ${tx(otvet)}$ см.`
          : `$R = ${ch} : ${2 * s} = ${tx(tysyachnye)}\\ldots \\approx ${tx(otvet)}$ см.`,
    ],
    dannye: {},
  };
}

/* ── Случайный вариант ────────────────────────────────────────── */

/**
 * Арки с центром в середине низа: целые h и чётные w, при которых
 * радиус целый (как у ФИПИ: 60 и 64 → 68). Пропорции — как на
 * чертежах задачника: кожух не уже 0,55 высоты и не шире 1,6 высоты,
 * дуга заметно поднимается над концами.
 */
export const ARKI_CENTR: readonly Arka[] = (() => {
  const a: Arka[] = [];
  for (let h = 30; h <= 80; h += 1) {
    for (let w = 36; w <= 90; w += 2) {
      const r = Math.sqrt(h * h + (w / 2) ** 2);
      if (Number.isInteger(r) && w >= 0.55 * h && w <= 1.6 * h && r - h >= 3) {
        a.push({ vid: 'centr', w, h });
      }
    }
  }
  return a;
})();

/**
 * Арки-сегменты: подъём дуги s = H − h от 4 до 12 см, центр окружности
 * — внутри кожуха, но не у самого низа (как на рисунке задачника).
 */
export const ARKI_SEGMENT: readonly Arka[] = (() => {
  const a: Arka[] = [];
  for (let w = 36; w <= 70; w += 2) {
    for (let s = 4; s <= 12; s += 1) {
      for (let h = 32; h <= 56; h += 4) {
        const r = ((w / 2) ** 2 + s * s) / (2 * s);
        const H = h + s;
        if (H - r >= 4 && H - r <= h - 10 && w <= 1.4 * H) a.push({ vid: 'segment', w, h, H });
      }
    }
  }
  return a;
})();

const DOSTAVKI = [700, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700] as const;
const SKIDKI = [5, 10, 15, 20, 25, 30] as const;
/** Скидки прошлого года: прошлогодняя цена — целое число рублей. */
const SKIDKI_PROSHLOGO = [10, 15, 20, 25, 30, 35, 40, 50] as const;

/** Скидка, при которой прошлогодняя цена печи — целые рубли. */
function skidkaProshlogo(r: Sluchay, tsena: number): number {
  const mozhno = SKIDKI_PROSHLOGO.filter((s) => (tsena * 100) % (100 - s) === 0);
  return r.iz(mozhno);
}

export interface Variant {
  nabor: Nabor;
  voprosy: readonly Vopros[];
  zerno: number;
}

function vopros1(n: Nabor, r: Sluchay): Vopros {
  const vid = r.iz(['massy', 'stoimosti', 'obemMax', 'obemMin'] as const);
  return voprosSootvetstvie(n, vid, r.peremeshat(n.pechi.map((p) => p.nomer)));
}

function vopros2(n: Nabor, r: Sluchay): Vopros {
  const vid = r.iz(['obem', 'pol', 'potolok', 'steny'] as const);
  if (vid === 'obem') return voprosObem(n);
  if (vid === 'steny') return voprosSteny(n);
  return voprosPol(n, vid);
}

function vopros3(n: Nabor, r: Sluchay): Vopros {
  const vid = r.iz(['deshevle', 'dorozhe', 'drovaDostavka', 'elektroDostavka'] as const);
  if (vid === 'deshevle') return voprosDeshevle(n);
  if (vid === 'dorozhe') return voprosDorozhe(n);
  const d = r.iz(DOSTAVKI);
  return vid === 'drovaDostavka' ? voprosDrovaDostavka(n, d) : voprosElektroDostavka(n, d);
}

function vopros4(n: Nabor, r: Sluchay): Vopros {
  const vid = r.iz(['skidkaDrova', 'skidkaElektro', 'proshlyyGod', 'dostavkaSkidka'] as const);
  if (vid === 'skidkaDrova') return voprosSkidka(n, r.iz(drovyanye(n)).nomer, r.iz(SKIDKI));
  if (vid === 'skidkaElektro') return voprosSkidka(n, elektro(n).nomer, r.iz(SKIDKI));
  if (vid === 'proshlyyGod') {
    const skidki = n.pechi.map((p) => skidkaProshlogo(r, p.tsena));
    return voprosProshlyyGod(n, skidki, r.iz(n.pechi).nomer);
  }
  const p = r.iz(n.pechi);
  /* Порог — круглые тысячи ниже цены печи: скидка действует, как в задачнике. */
  const porog = (Math.ceil(p.tsena / 1000) - 1 - r.ot(0, 2)) * 1000;
  return voprosDostavkaSkidka(n, p.nomer, {
    dostavka: r.iz([800, 900, 1000, 1100, 1200, 1500]),
    porog,
    naTovar: r.iz([5, 10, 15]),
    naDostavku: r.iz([20, 25, 30, 35, 40]),
  });
}

function vopros5(r: Sluchay): Vopros {
  /* Основной прототип ФИПИ — втрое чаще дополнительного. */
  return voprosArka(r.ot(1, 4) === 4 ? r.iz(ARKI_SEGMENT) : r.iz(ARKI_CENTR));
}

/** Вариант по зерну: набор данных и пять вопросов — по одному на задания 1–5. */
export function variant(nabory: readonly Nabor[], zerno: number, naborId?: string): Variant {
  const r = sluchay(zerno);
  const nabor =
    naborId === undefined ? r.iz(nabory) : (nabory.find((x) => x.id === naborId) ?? nabory[0]!);
  return {
    nabor,
    zerno,
    voprosy: [
      vopros1(nabor, r),
      vopros2(nabor, r),
      vopros3(nabor, r),
      vopros4(nabor, r),
      vopros5(r),
    ],
  };
}
