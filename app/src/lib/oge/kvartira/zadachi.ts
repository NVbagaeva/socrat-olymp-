/**
 * Вопросы 1–5 сюжета «Квартира». Каждый собирает функция по плану и
 * номерам помещений: текст, верный ответ (запись бланка) и разбор по
 * шагам — как в задачнике: клетки → м², пропорция для процентов,
 * округление упаковок вверх.
 *
 * Разбор на странице собран этими же функциями с номерами ФИПИ, а
 * тренажёр — случайным вариантом (variant()): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import { chislo, otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import { kletok, oknaPomeshcheniya, pomeshchenie } from './geometriya';
import { sluchaynayaTablica, type Tablica5 } from './tablicy';
import type { Plan, Pomeshchenie } from './tipy';

/** Номер помещения на плане: id → цифра. */
export type Nomera = Readonly<Record<string, number>>;

export interface Vopros {
  /** Тип — для подписи и разбора: «Помещения», «Площадь»… */
  vid: 'tablica' | 'ploshchad' | 'okno' | 'procent' | 'plitka' | 'vybor';
  tekst: string;
  /** Задание 1: объекты таблицы. */
  obekty?: readonly string[];
  /** Задание 5: таблица выбора. */
  tablica5?: Tablica5;
  klyuch: Klyuch;
  reshenie: readonly string[];
}

/** С заглавной: строка разбора начинается с названия помещения. */
const zagl = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
/** Число для формулы в долларах: «23,04» → «23{,}04». */
const tx = (x: number) => vTex(chislo(x));
const m2 = (kl: number, plan: Plan) => kl * plan.kletka * plan.kletka;
const sKletki = (plan: Plan) =>
  `${chislo(plan.kletka)} · ${chislo(plan.kletka)} = ${chislo(plan.kletka ** 2)} м²`;

/* ── 1. Какими цифрами обозначены помещения ───────────────────── */

export function voprosTablica(plan: Plan, nomera: Nomera, ids: readonly string[]): Vopros {
  const obekty = ids.map((id) => pomeshchenie(plan, id).nazvanie.im);
  const otvet = ids.map((id) => String(nomera[id])).join('');
  return {
    vid: 'tablica',
    tekst: `Для объектов, указанных в таблице, определите, какими цифрами они обозначены на плане. Заполните таблицу, в бланк перенесите последовательность ${ids.length === 4 ? 'четырёх' : String(ids.length)} цифр без пробелов, запятых и других дополнительных символов.`,
    obekty,
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      'Читаем текст условия по фразам и сразу отмечаем каждое помещение на плане.',
      ...ids.map((id) => `${zagl(pomeshchenie(plan, id).nazvanie.im)} — цифра ${nomera[id]}.`),
      `Записываем цифры в порядке таблицы: ${otvet}.`,
    ],
  };
}

/* ── 2. Площадь помещения ─────────────────────────────────────── */

function razmery(p: Pomeshchenie): string {
  return p.ploshchadi.map(([, , w, h]) => `${h} · ${w}`).join(' + ');
}

export function voprosPloshchad(plan: Plan, nomera: Nomera, id: string, imya?: string): Vopros {
  const p = pomeshchenie(plan, id);
  const kl = kletok(p);
  const s = m2(kl, plan);
  const kto = imya ?? p.nazvanie.rod;
  return {
    vid: 'ploshchad',
    tekst: `Найдите площадь ${kto}. Ответ дайте в квадратных метрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s) },
    reshenie: [
      `Площадь ${kto} (№ ${nomera[id]}) в клетках: ${razmery(p)} = ${kl}.`,
      `Сторона клетки — ${chislo(plan.kletka)} м, площадь одной клетки: ${sKletki(plan)}.`,
      `Площадь: ${chislo(plan.kletka ** 2)} · ${kl} = ${chislo(s)} м².`,
    ],
  };
}

/** Площадь меньшей или большей лоджии (их две и они разные). */
export function voprosLodzhiya(plan: Plan, nomera: Nomera, kakaya: 'menshey' | 'bolshey'): Vopros {
  const l = plan.pomeshcheniya
    .filter((p) => p.tip === 'lodzhiya')
    .sort((a, b) => kletok(a) - kletok(b));
  const p = kakaya === 'menshey' ? l[0]! : l[l.length - 1]!;
  const v = voprosPloshchad(
    plan,
    nomera,
    p.id,
    `${kakaya === 'menshey' ? 'меньшей' : 'большей'} лоджии`,
  );
  return {
    ...v,
    reshenie: [
      `Лоджий две: ${l.map((x) => `№ ${nomera[x.id]} — ${razmery(x)} = ${kletok(x)} клеток`).join(', ')}.`,
      ...v.reshenie,
    ],
  };
}

/* ── 2. Ширина окна ───────────────────────────────────────────── */

export function voprosOkno(plan: Plan, nomera: Nomera, id: string): Vopros {
  const p = pomeshchenie(plan, id);
  const okno = oknaPomeshcheniya(plan, id)[0]!;
  const sm = Math.round(plan.kletka * 100);
  const otvet = okno.dl * sm;
  return {
    vid: 'okno',
    tekst: `Найдите ширину окна ${p.nazvanie.pr}. Ответ дайте в сантиметрах.`,
    klyuch: { tip: 'chislo', otvet: String(otvet) },
    reshenie: [
      `Ширина окна ${p.nazvanie.pr} (№ ${nomera[id]}) в клетках: ${okno.dl}.`,
      `Сторона клетки — ${chislo(plan.kletka)} м, то есть ${sm} см.`,
      `Ширина окна: ${sm} · ${okno.dl} = ${otvet} см.`,
    ],
  };
}

/* ── 3. На сколько процентов больше / меньше ──────────────────── */

/** Ответ «на сколько процентов» — конечная десятичная дробь, не больше двух знаков. */
export function procentKonechnyy(a: number, b: number): boolean {
  return (Math.abs(a - b) * 10000) % b === 0 && a !== b;
}

export function voprosProcent(plan: Plan, nomera: Nomera, aId: string, bId: string): Vopros {
  const a = pomeshchenie(plan, aId);
  const b = pomeshchenie(plan, bId);
  const ka = kletok(a);
  const kb = kletok(b);
  const bolshe = ka > kb;
  const proc = (Math.abs(ka - kb) * 100) / kb;
  const dolya = (ka * 100) / kb;
  return {
    vid: 'procent',
    tekst: `На сколько процентов площадь ${a.nazvanie.rod} ${bolshe ? 'больше' : 'меньше'} площади ${b.nazvanie.rod}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(proc) },
    reshenie: [
      `Считаем площади в клетках — переводить в м² не нужно, проценты от этого не меняются.`,
      `${zagl(a.nazvanie.im)} (№ ${nomera[aId]}): ${razmery(a)} = ${ka} кл.; ${b.nazvanie.im} (№ ${nomera[bId]}): ${razmery(b)} = ${kb} кл.`,
      `Сравниваем с площадью ${b.nazvanie.rod} — это 100 %: ${kb} кл. — 100 %, ${ka} кл. — $x\\%$.`,
      `$x = ${ka} \\cdot 100 : ${kb} = ${tx(dolya)}\\%$.`,
      bolshe
        ? `$${tx(dolya)} - 100 = ${tx(proc)}$ — на столько процентов больше.`
        : `$100 - ${tx(dolya)} = ${tx(proc)}$ — на столько процентов меньше.`,
    ],
  };
}

/* ── 4. Плитка и паркет ───────────────────────────────────────── */

export interface Pokrytie {
  vid: 'Плитка для пола' | 'Паркетная доска';
  /** Размеры в см. */
  a: number;
  b: number;
  upakovka: number;
}

export function voprosPlitka(
  plan: Plan,
  nomera: Nomera,
  ids: readonly string[],
  p: Pokrytie,
): Vopros {
  const pom = ids.map((id) => pomeshchenie(plan, id));
  const kl = pom.reduce((s, x) => s + kletok(x), 0);
  const kuda =
    ids.length === 2 && pom.every((x) => x.tip === 'lodzhiya')
      ? 'в обеих лоджиях'
      : pom[0]!.nazvanie.pr;
  const sKl = plan.kletka ** 2;
  const sPl = (p.a / 100) * (p.b / 100);
  const shtuk = Math.round((kl * sKl) / sPl);
  const upak = Math.ceil(shtuk / p.upakovka);
  const vylozhit = p.vid === 'Паркетная доска' ? 'паркетной доски' : 'плитки';
  return {
    vid: 'plitka',
    tekst: `${p.vid} размером ${p.a} см на ${p.b} см продаётся в упаковках по ${p.upakovka} штук. Сколько упаковок ${vylozhit} понадобилось, чтобы выложить пол ${kuda}?`,
    klyuch: { tip: 'chislo', otvet: String(upak) },
    reshenie: [
      `Площадь ${kuda === 'в обеих лоджиях' ? 'обеих лоджий' : pom[0]!.nazvanie.rod} (№ ${ids.map((id) => nomera[id]).join(' и ')}) в клетках: ${pom.map(razmery).join(' + ')} = ${kl}.`,
      `Площадь клетки: ${sKletki(plan)}; площадь пола: ${chislo(sKl)} · ${kl} = ${chislo(kl * sKl)} м².`,
      `Одна ${p.vid === 'Паркетная доска' ? 'доска' : 'плитка'}: ${chislo(p.a / 100)} · ${chislo(p.b / 100)} = ${chislo(sPl)} м².`,
      `Нужно штук: ${chislo(kl * sKl)} : ${chislo(sPl)} = ${shtuk}.`,
      shtuk % p.upakovka === 0
        ? `Упаковок: ${shtuk} : ${p.upakovka} = ${upak}.`
        : `Упаковок: ${shtuk} : ${p.upakovka} ${Number.isInteger((shtuk * 10) / p.upakovka) ? '=' : '≈'} ${chislo(Math.round((shtuk * 10) / p.upakovka) / 10)} — округляем в большую сторону: ${upak}.`,
    ],
  };
}

/* ── 5. Выбор по таблице ──────────────────────────────────────── */

export function voprosVybor(t: Tablica5): Vopros {
  return {
    vid: 'vybor',
    tekst: t.vopros,
    tablica5: t,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(t.otvet) },
    reshenie: t.reshenie,
  };
}

/* ── Случайный вариант ────────────────────────────────────────── */

export interface Variant {
  plan: Plan;
  nomera: Nomera;
  voprosy: readonly Vopros[];
  zerno: number;
}

const POKRYTIYA_PLITKA: readonly Omit<Pokrytie, 'upakovka'>[] = [
  { vid: 'Плитка для пола', a: 40, b: 40 },
  { vid: 'Плитка для пола', a: 20, b: 40 },
  { vid: 'Плитка для пола', a: 20, b: 20 },
];
const MOKRYE = new Set(['kukhnya', 'sanuzel', 'vannaya', 'tualet', 'koridor', 'kladovaya']);
const ZHILYE = new Set(['spalnya', 'gostinaya', 'detskaya', 'kabinet']);

function vopros2(plan: Plan, nomera: Nomera, r: Sluchay): Vopros {
  const lodzhii = plan.pomeshcheniya.filter((p) => p.tip === 'lodzhiya');
  const sOknom = plan.pomeshcheniya.filter(
    (p) => p.tip !== 'lodzhiya' && oknaPomeshcheniya(plan, p.id).length === 1,
  );
  const vidy: (() => Vopros)[] = [
    () =>
      voprosPloshchad(
        plan,
        nomera,
        r.iz(plan.pomeshcheniya.filter((p) => p.tip !== 'lodzhiya')).id,
      ),
    () =>
      voprosPloshchad(
        plan,
        nomera,
        r.iz(plan.pomeshcheniya.filter((p) => p.tip !== 'lodzhiya')).id,
      ),
  ];
  if (sOknom.length > 0) vidy.push(() => voprosOkno(plan, nomera, r.iz(sOknom).id));
  if (lodzhii.length === 2 && kletok(lodzhii[0]!) !== kletok(lodzhii[1]!)) {
    vidy.push(() => voprosLodzhiya(plan, nomera, r.iz(['menshey', 'bolshey'] as const)));
  }
  return r.iz(vidy)();
}

function vopros3(plan: Plan, nomera: Nomera, r: Sluchay): Vopros {
  const p = plan.pomeshcheniya;
  const pary: [string, string][] = [];
  for (const a of p)
    for (const b of p) if (procentKonechnyy(kletok(a), kletok(b))) pary.push([a.id, b.id]);
  const [a, b] = r.iz(pary);
  return voprosProcent(plan, nomera, a, b);
}

function vopros4(plan: Plan, nomera: Nomera, r: Sluchay): Vopros {
  const lodzhii = plan.pomeshcheniya.filter((p) => p.tip === 'lodzhiya');
  const varianty: (() => Vopros)[] = [];
  for (const pok of POKRYTIYA_PLITKA) {
    for (const p of plan.pomeshcheniya.filter((x) => MOKRYE.has(x.tip))) {
      varianty.push(() =>
        voprosPlitka(plan, nomera, [p.id], { ...pok, upakovka: r.iz([6, 8, 10, 12, 16]) }),
      );
    }
    if (lodzhii.length === 2) {
      varianty.push(() =>
        voprosPlitka(
          plan,
          nomera,
          lodzhii.map((l) => l.id),
          { ...pok, upakovka: r.iz([8, 10, 12]) },
        ),
      );
    }
  }
  for (const p of plan.pomeshcheniya.filter((x) => ZHILYE.has(x.tip))) {
    varianty.push(() =>
      voprosPlitka(plan, nomera, [p.id], {
        vid: 'Паркетная доска',
        a: 20,
        b: 80,
        upakovka: r.iz([8, 12, 16]),
      }),
    );
  }
  return r.iz(varianty)();
}

/** Вариант по зерну: планировка, случайные номера помещений, пять вопросов. */
export function variant(plany: readonly Plan[], zerno: number, planId?: string): Variant {
  const r = sluchay(zerno);
  const plan =
    planId === undefined ? r.iz(plany) : (plany.find((p) => p.id === planId) ?? plany[0]!);
  const cifry = r.peremeshat(plan.pomeshcheniya.map((_, i) => i + 1));
  const nomera: Record<string, number> = {};
  plan.pomeshcheniya.forEach((p, i) => (nomera[p.id] = cifry[i]!));
  const vTablicu = r.peremeshat(plan.pomeshcheniya.filter((p) => p.vTablicu)).slice(0, 4);
  return {
    plan,
    nomera,
    zerno,
    voprosy: [
      voprosTablica(
        plan,
        nomera,
        vTablicu.map((p) => p.id),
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
  return Object.fromEntries(plan.pomeshcheniya.map((p) => [p.id, p.nomerFipi ?? 0]));
}
