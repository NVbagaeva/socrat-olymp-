/**
 * Вопросы 1–5 сюжета «План местности». Каждый собирает функция по карте,
 * номерам пунктов и скоростям: текст, верный ответ (запись бланка) и
 * разбор по шагам — как в задачнике: длины шоссе по клеткам или из
 * условия, просёлок — гипотенуза (теорема Пифагора), время — путь,
 * делённый на скорость, расход бензина — уравнение.
 *
 * Разбор на странице собран этими же функциями с номерами ФИПИ, а
 * тренажёр — случайным вариантом (variant()): один код, одни ответы.
 */

import type { Klyuch } from '@/lib/otvet/tipy';
import { chislo, otvetBlanka, sluchay, type Sluchay } from '@/lib/oge/chisla';
import { vTex } from '@/lib/oge/matem';
import {
  doroga,
  forma,
  km,
  konechnaya,
  minutyDrob,
  naOdnomShosse,
  pifagor,
  punkt,
  putPoShosse,
  sostav,
  uchastki,
  ugol,
  vsePuti,
  vyvodPryamoy,
  vyvodShosse,
} from './geometriya';
import {
  sluchaynayaTablica,
  zadachaMagazinov,
  type Magazin,
  type TablicaMagazinov,
} from './magaziny';
import { nazvanie, type Karta } from './tipy';

/** Число для формулы в долларах: «9,2» → «9{,}2». */
const tx = (x: number) => vTex(chislo(x));

/** Номер пункта на плане: id → цифра. */
export type Nomera = Readonly<Record<string, number>>;
/** Скорости [по шоссе, по просёлку], км/ч. */
export type Skorosti = readonly [number, number];

export type VidVoprosa =
  'tablica' | 'shosse' | 'put-km' | 'pryamaya' | 'vremya' | 'min-vremya' | 'benzin' | 'magazin';

export interface Vopros {
  vid: VidVoprosa;
  /** Какое задание ОГЭ (1–5) — метка карточки. */
  zadanie: 1 | 2 | 3 | 4 | 5;
  tekst: string;
  /** Задание 1: объекты таблицы («д. Новая»). */
  obekty?: readonly string[];
  /** Задание про продукты: абзац и таблица до вопроса. */
  tablica?: { uslovie: string; kolonki: readonly string[]; stroki: readonly (readonly string[])[] };
  klyuch: Klyuch;
  reshenie: readonly string[];
  /**
   * Исходные данные вопроса: пункты пути (или пары), второй путь,
   * известный расход, таблица цен. По ним test:oge-plan-mestnosti
   * пересчитывает ответ своим способом.
   */
  ishodnye: {
    tochki?: readonly string[];
    tochki2?: readonly string[];
    skorosti?: Skorosti;
    dano?: DanoBenzin;
    magaziny?: TablicaMagazinov;
  };
}

/** Путь для вопроса о времени или бензине. */
export interface Put {
  tochki: readonly string[];
  /** После «если поедут…»: «через село Речное», «по прямой лесной дорожке». */
  kak: string;
  /** В вопросе о бензине: «через Речное», «напрямик». Нет — как kak. */
  kakBenzin?: string;
}

const P = (karta: Karta, id: string) => punkt(karta, id);
const rod = (karta: Karta, id: string) => nazvanie(P(karta, id), 'rod');
const vin = (karta: Karta, id: string) => nazvanie(P(karta, id), 'vin');
const imya = (karta: Karta, id: string) => P(karta, id).imya;

/* ── Текст условия ────────────────────────────────────────────── */

/** Номера пунктов, данные в тексте ({N:id}). */
export function dannyeNomera(karta: Karta): string[] {
  return [...karta.tekst.matchAll(/\{N:([\w-]+)\}/g)].map((m) => m[1]!);
}

/** Условие целиком: сюжет, скорости, длины (или сторона клетки). */
export function tekstUsloviya(karta: Karta, nomera: Nomera, [v1, v2]: Skorosti): string {
  const syuzhet = karta.tekst.replace(/\{N:([\w-]+)\}/g, (_, id: string) => String(nomera[id]));
  const skorosti = `По шоссе ${karta.kto} едут со скоростью ${v1} км/ч, а ${karta.poProsyolku} — со скоростью ${v2} км/ч.`;
  let dliny: string;
  if (karta.setka !== null) {
    dliny = `На плане изображено взаимное расположение населённых пунктов, длина стороны каждой клетки равна ${chislo(karta.setka)} км.`;
  } else {
    const d = (karta.dannye ?? []).map(([a, b]) => ({
      ot: `от ${rod(karta, a)} до ${rod(karta, b)}`,
      km: chislo(km(karta, a, b)),
    }));
    const chasti = d.map((x, i) => (i === 0 ? `${x.ot} равно ${x.km} км` : `${x.ot} — ${x.km} км`));
    const posl = chasti.pop();
    dliny = `Расстояние ${chasti.join(', ')}, а ${posl}.`;
  }
  return `${syuzhet} ${skorosti} ${dliny}`;
}

/* ── 1. Какими цифрами обозначены пункты ──────────────────────── */

export function voprosTablica(
  karta: Karta,
  nomera: Nomera,
  ids: readonly string[],
  tekst?: string,
): Vopros {
  const otvet = ids.map((id) => String(nomera[id])).join('');
  const skolko = ids.length === 4 ? 'четырёх' : ids.length === 3 ? 'трёх' : String(ids.length);
  return {
    ishodnye: { tochki: ids },
    vid: 'tablica',
    zadanie: 1,
    tekst:
      tekst ??
      `Пользуясь описанием, определите, какими цифрами на плане обозначены населённые пункты. Заполните таблицу, в бланк ответов перенесите последовательность ${skolko} цифр без пробелов, запятых и других дополнительных символов.`,
    obekty: ids.map((id) => nazvanie(P(karta, id), 'kr')),
    klyuch: { tip: 'cifry', otvet },
    reshenie: [
      'Читаем описание маршрутов по одной фразе и сразу подписываем пункты на плане.',
      ...ids.map(
        (id) => `${nazvanie(P(karta, id), 'kr')} — цифра ${nomera[id]}: ${P(karta, id).primeta}.`,
      ),
      `Записываем цифры в порядке таблицы: ${otvet}.`,
    ],
  };
}

/* ── 2. Расстояние по шоссе ───────────────────────────────────── */

export function voprosShosse(
  karta: Karta,
  nomera: Nomera,
  a: string,
  b: string,
  tekst?: string,
): Vopros {
  const o = vyvodShosse(karta, a, b);
  return {
    ishodnye: { tochki: [a, b] },
    vid: 'shosse',
    zadanie: 2,
    tekst:
      tekst ??
      `Найдите расстояние от ${rod(karta, a)} до ${rod(karta, b)} по шоссе. Ответ дайте в километрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(o.km) },
    reshenie: [
      `${imya(karta, a)} (№ ${nomera[a]}) и ${imya(karta, b)} (№ ${nomera[b]}) стоят на одном прямом шоссе — расстояние по нему и есть ответ.`,
      `${o.vyvod}.`,
    ],
  };
}

/** Сколько километров по шоссе от a до b через угол c. */
export function voprosPutKm(
  karta: Karta,
  nomera: Nomera,
  a: string,
  c: string,
  b: string,
  tekst?: string,
): Vopros {
  const o1 = vyvodShosse(karta, a, c);
  const o2 = vyvodShosse(karta, c, b);
  const s = o1.km + o2.km;
  return {
    ishodnye: { tochki: [a, c, b] },
    vid: 'put-km',
    zadanie: 2,
    tekst:
      tekst ??
      `Сколько километров проедут ${karta.kto} от ${rod(karta, a)} до ${rod(karta, b)}, если они поедут по шоссе через ${vin(karta, c)}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(s) },
    reshenie: [
      `Путь по шоссе: ${imya(karta, a)} (№ ${nomera[a]}) → ${imya(karta, c)} (№ ${nomera[c]}) → ${imya(karta, b)} (№ ${nomera[b]}); в ${nazvanie(P(karta, c), 'pr')} шоссе поворачивает под прямым углом.`,
      `${o1.vyvod}.`,
      `${o2.vyvod}.`,
      `Всего: ${chislo(o1.km)} + ${chislo(o2.km)} = ${chislo(s)} км.`,
    ],
  };
}

/* ── 3. Расстояние по прямой ──────────────────────────────────── */

export function voprosPryamaya(
  karta: Karta,
  nomera: Nomera,
  a: string,
  b: string,
  tekst?: string,
): Vopros {
  const p = vyvodPryamoy(karta, a, b);
  return {
    ishodnye: { tochki: [a, b] },
    vid: 'pryamaya',
    zadanie: 3,
    tekst:
      tekst ??
      `Найдите расстояние от ${rod(karta, a)} до ${rod(karta, b)} по прямой. Ответ дайте в километрах.`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(p.km) },
    reshenie: [
      `${imya(karta, a)} (№ ${nomera[a]}) и ${imya(karta, b)} (№ ${nomera[b]}) соединяет прямая дорога — по ней и меряем расстояние.`,
      ...p.shagi,
    ],
  };
}

/* ── 4. Время в пути ──────────────────────────────────────────── */

/** «42 : 40 = 1,05 ч = 63 мин» или «26 : 12 · 60 = 130 мин». */
function vremyaChasti(d: number, v: number): string {
  const ch = d / v;
  const min = (d * 60) / v;
  /* Часы — если это короткая конечная дробь (до тысячных), иначе сразу минуты. */
  return konechnaya(d, v) && Math.abs(ch * 1000 - Math.round(ch * 1000)) < 1e-9
    ? `${chislo(d)} : ${v} = ${chislo(ch)} ч = ${chislo(min)} мин`
    : `${chislo(d)} : ${v} · 60 = ${chislo(min)} мин`;
}

/** Строки разбора: длины всех участков пути (без повторов). */
function dlinyUchastkov(
  karta: Karta,
  puti: readonly (readonly string[])[],
  uzhe = new Set<string>(),
): string[] {
  const out: string[] = [];
  for (const put of puti) {
    for (const u of uchastki(karta, put)) {
      const k = [u.ot, u.do].sort().join('|');
      if (uzhe.has(k)) continue;
      uzhe.add(k);
      if (u.vid === 'shosse') {
        out.push(`По шоссе ${vyvodShosse(karta, u.ot, u.do).vyvod}.`);
      } else {
        const c = ugol(karta, u.ot, u.do)!;
        const k1 = vyvodShosse(karta, u.ot, c.id);
        const k2 = vyvodShosse(karta, c.id, u.do);
        out.push(
          `Напрямик ${imya(karta, u.ot)} — ${imya(karta, u.do)}: гипотенуза, катеты ${k1.vyvod}; ${k2.vyvod}. ${pifagor(k1.km, k2.km, u.km)}.`,
        );
      }
    }
  }
  return out;
}

/** «по шоссе 18 + 24 = 42 км» — сумма участков одного вида. */
function summa(karta: Karta, put: readonly string[], vid: 'shosse' | 'prosyolok'): string {
  const u = uchastki(karta, put).filter((x) => x.vid === vid);
  const s = u.reduce((t, x) => t + x.km, 0);
  return u.length > 1
    ? `${u.map((x) => chislo(x.km)).join(' + ')} = ${chislo(s)} км`
    : `${chislo(s)} км`;
}

/** Время пути: строки по шоссе и напрямик и итог. */
function vremyaPuti(
  karta: Karta,
  put: readonly string[],
  [v1, v2]: Skorosti,
): { min: number; stroki: string[] } {
  const s = sostav(karta, put);
  const t1 = (s.shosse * 60) / v1;
  const t2 = (s.prosyolok * 60) / v2;
  const stroki: string[] = [];
  if (s.shosse > 0)
    stroki.push(`По шоссе ${summa(karta, put, 'shosse')}; время: ${vremyaChasti(s.shosse, v1)}.`);
  if (s.prosyolok > 0)
    stroki.push(
      `Напрямик ${summa(karta, put, 'prosyolok')}; время: ${vremyaChasti(s.prosyolok, v2)}.`,
    );
  if (s.shosse > 0 && s.prosyolok > 0)
    stroki.push(`Всего: ${chislo(t1)} + ${chislo(t2)} = ${chislo(t1 + t2)} мин.`);
  return { min: t1 + t2, stroki };
}

export function voprosVremya(
  karta: Karta,
  nomera: Nomera,
  v: Skorosti,
  put: Put,
  tekst?: string,
): Vopros {
  const a = put.tochki[0]!;
  const b = put.tochki[put.tochki.length - 1]!;
  const t = vremyaPuti(karta, put.tochki, v);
  return {
    ishodnye: { tochki: put.tochki, skorosti: v },
    vid: 'vremya',
    zadanie: 4,
    tekst:
      tekst ??
      `Сколько минут затратят на дорогу ${karta.kto} из ${rod(karta, a)} в ${vin(karta, b)}, если поедут ${put.kak}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(t.min) },
    reshenie: [
      `Путь: ${put.tochki.map((id) => `${imya(karta, id)} (№ ${nomera[id]})`).join(' → ')}.`,
      ...dlinyUchastkov(karta, [put.tochki]),
      ...t.stroki,
    ],
  };
}

/** Самый быстрый из маршрутов условия: время каждого и наименьшее. */
export function voprosMinVremya(karta: Karta, nomera: Nomera, v: Skorosti, tekst?: string): Vopros {
  const m = karta.marshruty.map((x) => ({ x, t: vremyaPuti(karta, x.put, v) }));
  const min = Math.min(...m.map((y) => y.t.min));
  const luchshiy = m.find((y) => y.t.min === min)!;
  return {
    ishodnye: { tochki: [karta.start, karta.finish], skorosti: v },
    vid: 'min-vremya',
    zadanie: 4,
    tekst:
      tekst ??
      `За какое наименьшее количество минут ${karta.kto} могут добраться из ${rod(karta, karta.start)} до ${rod(karta, karta.finish)}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(min) },
    reshenie: [
      `Из ${rod(karta, karta.start)} (№ ${nomera[karta.start]}) в ${vin(karta, karta.finish)} (№ ${nomera[karta.finish]}) ведут ${m.length} ${forma(m.length, 'маршрут', 'маршрута', 'маршрутов')}. Сначала находим длины участков.`,
      ...dlinyUchastkov(
        karta,
        m.map((y) => y.x.put),
      ),
      ...m.map(({ x }) => {
        const s = sostav(karta, x.put);
        const chasti: string[] = [];
        if (s.shosse > 0)
          chasti.push(
            `по шоссе ${summa(karta, x.put, 'shosse')}, ${chislo(s.shosse)} · 60 : ${v[0]} = ${chislo((s.shosse * 60) / v[0])} мин`,
          );
        if (s.prosyolok > 0)
          chasti.push(
            `напрямик ${summa(karta, x.put, 'prosyolok')}, ${chislo(s.prosyolok)} · 60 : ${v[1]} = ${chislo((s.prosyolok * 60) / v[1])} мин`,
          );
        const t = (s.shosse * 60) / v[0] + (s.prosyolok * 60) / v[1];
        const itog =
          chasti.length > 1
            ? `; всего ${chislo((s.shosse * 60) / v[0])} + ${chislo((s.prosyolok * 60) / v[1])} = ${chislo(t)} мин`
            : '';
        return `Маршрут ${x.kak}: ${chasti.join('; ')}${itog}.`;
      }),
      `Быстрее всего — маршрут ${luchshiy.x.kak}: ${chislo(min)} мин.`,
    ],
  };
}

/* ── 5. Бензин ────────────────────────────────────────────────── */

export interface DanoBenzin {
  /** На каких дорогах расход известен. */
  vid: 'shosse' | 'prosyolok';
  /** Литров на 100 км. */
  rashod: number;
}

const naDorogah = (vid: 'shosse' | 'prosyolok') =>
  vid === 'shosse' ? 'шоссе' : 'просёлочных дорогах';
const litrov = (x: number) => (Number.isInteger(x) ? forma(x, 'литр', 'литра', 'литров') : 'литра');

/** Расход на неизвестных дорогах из равенства объёмов бензина на двух путях. */
export function otvetBenzin(
  karta: Karta,
  p1: readonly string[],
  p2: readonly string[],
  dano: DanoBenzin,
): number {
  const s1 = sostav(karta, p1);
  const s2 = sostav(karta, p2);
  const nez = dano.vid === 'shosse' ? 'prosyolok' : 'shosse';
  const u = s1[nez] - s2[nez];
  const k = s2[dano.vid] - s1[dano.vid];
  return (k * dano.rashod) / u;
}

export function voprosBenzin(
  karta: Karta,
  nomera: Nomera,
  p1: Put,
  p2: Put,
  dano: DanoBenzin,
  tekst?: string,
): Vopros {
  const a = p1.tochki[0]!;
  const b = p1.tochki[p1.tochki.length - 1]!;
  const nez = dano.vid === 'shosse' ? 'prosyolok' : 'shosse';
  const mashina = karta.mashina ?? 'машина';
  const s1 = sostav(karta, p1.tochki);
  const s2 = sostav(karta, p2.tochki);
  /* Путь, где неизвестного больше, — слева. */
  const [l, r] = s1[nez] > s2[nez] ? [s1, s2] : [s2, s1];
  const x = otvetBenzin(karta, p1.tochki, p2.tochki, dano);
  const rs = chislo(dano.rashod);
  const storona = (s: { shosse: number; prosyolok: number }) => {
    const chleny: string[] = [];
    for (const vid of ['shosse', 'prosyolok'] as const) {
      if (s[vid] === 0) continue;
      chleny.push(`${tx(s[vid])} \\cdot ${vid === nez ? 'x' : vTex(rs)}`);
    }
    return chleny.join(' + ');
  };
  const du = l[nez] - r[nez];
  const dk = r[dano.vid] - l[dano.vid];
  const opis = (p: Put, s: { shosse: number; prosyolok: number }) =>
    `Путь ${p.kakBenzin ?? p.kak} (${p.tochki.map((id) => `${imya(karta, id)} (№ ${nomera[id]})`).join(' → ')}): по шоссе ${chislo(s.shosse)} км, по просёлочным дорогам ${chislo(s.prosyolok)} км.`;
  return {
    ishodnye: { tochki: p1.tochki, tochki2: p2.tochki, dano },
    vid: 'benzin',
    zadanie: 5,
    tekst:
      tekst ??
      `На ${naDorogah(dano.vid)} ${mashina} расходует ${rs} ${litrov(dano.rashod)} бензина на 100 км. Известно, что на путь из ${rod(karta, a)} до ${rod(karta, b)} ${p1.kakBenzin ?? p1.kak} и путь ${p2.kakBenzin ?? p2.kak} ей необходим один и тот же объём бензина. Сколько литров бензина на 100 км ${mashina} расходует на ${naDorogah(nez)}?`,
    klyuch: { tip: 'chislo', otvet: otvetBlanka(x) },
    reshenie: [
      ...dlinyUchastkov(karta, [p1.tochki, p2.tochki]),
      opis(p1, s1),
      opis(p2, s2),
      `Бензин на участок пропорционален его длине: на 100 км — расход, на 1 км — сотая часть. Пусть на ${naDorogah(nez)} расход $x$ л на 100 км. Объёмы равны (сотые доли сокращаются): $${storona(l)} = ${storona(r)}$.`,
      `$${tx(du)} \\cdot x = ${tx(dk)} \\cdot ${vTex(rs)} = ${tx(dk * dano.rashod)}$, $x = ${tx(dk * dano.rashod)} : ${tx(du)} = ${tx(x)}$.`,
    ],
  };
}

/* ── 5. Продукты ──────────────────────────────────────────────── */

export function magazinyKarty(karta: Karta): Magazin[] {
  return karta.magaziny.map((id) => ({
    kratko: nazvanie(P(karta, id), 'kr'),
    pr: nazvanie(P(karta, id), 'pr'),
    imya: imya(karta, id),
  }));
}

export function voprosMagazin(karta: Karta, t: TablicaMagazinov): Vopros {
  const z = zadachaMagazinov(t, karta.kto);
  return {
    ishodnye: { magaziny: t },
    vid: 'magazin',
    zadanie: 5,
    tekst: z.vopros,
    tablica: { uslovie: z.uslovie, kolonki: z.kolonki, stroki: z.stroki },
    klyuch: { tip: 'chislo', otvet: otvetBlanka(z.otvet) },
    reshenie: z.reshenie,
  };
}

/* ── Кандидаты: что можно спросить на карте ───────────────────── */

const para = (a: string, b: string) => [a, b].sort().join('|');

/** Пары на одном шоссе, расстояние между которыми не дано прямо. */
export function paryShosse(karta: Karta): [string, string][] {
  const dano = new Set((karta.dannye ?? []).map(([a, b]) => para(a, b)));
  const out: [string, string][] = [];
  for (const p of karta.punkty)
    for (const q of karta.punkty)
      if (p.id < q.id && naOdnomShosse(karta, p.id, q.id) && !dano.has(para(p.id, q.id)))
        out.push([p.id, q.id]);
  return out;
}

/** Пути по шоссе через угол: [a, угол, b]. */
export function putiCherezUgol(karta: Karta): [string, string, string][] {
  const out: [string, string, string][] = [];
  for (const p of karta.punkty)
    for (const q of karta.punkty) {
      if (p.id >= q.id) continue;
      const c = ugol(karta, p.id, q.id);
      if (c !== null) out.push([p.id, c.id, q.id]);
    }
  return out;
}

export const prosyolki = (karta: Karta) => karta.dorogi.filter((d) => d.vid === 'prosyolok');

/** Путь по шоссе a → c → b. */
export function putUgol(karta: Karta, [a, c, b]: readonly [string, string, string]): string[] {
  return [...putPoShosse(karta, a, c)!, ...putPoShosse(karta, c, b)!.slice(1)];
}

/** Пути для вопроса о времени: маршруты условия, через угол, напрямик. */
export function putiVremeni(karta: Karta): Put[] {
  const out: Put[] = karta.marshruty.map((m) => ({ tochki: m.put, kak: m.kak }));
  for (const t of putiCherezUgol(karta)) {
    const [a, c, b] = vStoronuStarta(karta, t);
    out.push({
      tochki: putUgol(karta, [a, c, b]),
      kak: `по шоссе через ${vin(karta, c)}`,
      kakBenzin: `через ${vin(karta, c)}`,
    });
  }
  for (const d of prosyolki(karta)) {
    const [a, , b] = vStoronuStarta(karta, [d.a, '', d.b]);
    out.push({
      tochki: [a, b],
      kak: d.po ?? 'по прямой просёлочной дороге',
      kakBenzin: 'напрямик',
    });
  }
  return out;
}

/** Первым — пункт, который ближе к старту по шоссе (оттуда и едут). */
function vStoronuStarta(
  karta: Karta,
  [a, c, b]: readonly [string, string, string],
): [string, string, string] {
  const s = karta.start;
  const blizhe = (x: string) => x === s || naOdnomShosse(karta, s, x);
  return blizhe(b) && !blizhe(a) ? [b, c, a] : [a, c, b];
}

/** Целое ли время пути (минуты). */
export function celoeVremya(karta: Karta, put: readonly string[], v: Skorosti): boolean {
  const { ch, zn } = minutyDrob(karta, put, v);
  return ch % zn === 0;
}

/**
 * Можно ли спросить «наименьшее время»: оно целое, у одного маршрута
 * условия и не больше, чем у любого другого пути по дорогам карты.
 */
export function minVremyaGodno(karta: Karta, v: Skorosti): boolean {
  const t = (put: readonly string[]) => {
    const { ch, zn } = minutyDrob(karta, put, v);
    return ch / zn;
  };
  const m = karta.marshruty.map((x) => t(x.put));
  const min = Math.min(...m);
  const vse = vsePuti(karta, karta.start, karta.finish).map(t);
  const luchshiy = karta.marshruty[m.indexOf(min)]!;
  return (
    celoeVremya(karta, luchshiy.put, v) &&
    m.filter((x) => x - min < 0.5).length === 1 &&
    vse.filter((x) => x - min < 0.5).length === 1
  );
}

export interface KandidatBenzin {
  p1: Put;
  p2: Put;
  dano: DanoBenzin;
}

/** Расход: на шоссе 5–9,5 л, на просёлке 7–13 л на 100 км, с десятыми. */
const RASKHOD = { shosse: [50, 95], prosyolok: [70, 130] } as const;

/** Пары путей с одинаковым бензином и «хорошим» ответом. */
export function kandidatyBenzin(karta: Karta): KandidatBenzin[] {
  if (karta.transport !== 'mashina') return [];
  const pary: [Put, Put][] = [];
  const m = karta.marshruty.map((x) => ({ tochki: x.put, kak: x.kak }));
  for (let i = 0; i < m.length; i += 1)
    for (let j = i + 1; j < m.length; j += 1) pary.push([m[i]!, m[j]!]);
  for (const d of prosyolki(karta)) {
    const [a, , b] = vStoronuStarta(karta, [d.a, '', d.b]);
    const c = ugol(karta, a, b);
    if (c === null) continue;
    pary.push([
      {
        tochki: putUgol(karta, [a, c.id, b]),
        kak: `по шоссе через ${vin(karta, c.id)}`,
        kakBenzin: `через ${vin(karta, c.id)}`,
      },
      { tochki: [a, b], kak: d.po ?? 'по прямой просёлочной дороге', kakBenzin: 'напрямик' },
    ]);
  }
  const out: KandidatBenzin[] = [];
  for (const [p1, p2] of pary) {
    const s1 = sostav(karta, p1.tochki);
    const s2 = sostav(karta, p2.tochki);
    for (const vid of ['shosse', 'prosyolok'] as const) {
      const nez = vid === 'shosse' ? 'prosyolok' : 'shosse';
      const u = s1[nez] - s2[nez];
      const k = s2[vid] - s1[vid];
      if (u === 0 || k === 0 || Math.sign(u) !== Math.sign(k)) continue;
      const [ot, doo] = RASKHOD[vid];
      for (let r10 = ot; r10 <= doo; r10 += 1) {
        if ((k * r10) % u !== 0) continue;
        const x10 = (k * r10) / u;
        const [xo, xd] = RASKHOD[nez];
        if (x10 < xo || x10 > xd) continue;
        const shosse = vid === 'shosse' ? r10 : x10;
        const pros = vid === 'shosse' ? x10 : r10;
        /* На просёлке расход больше, но не вдвое: в 1,15–1,6 раза. */
        if (pros < shosse * 1.15 || pros > shosse * 1.6) continue;
        out.push({ p1, p2, dano: { vid, rashod: r10 / 10 } });
      }
    }
  }
  return out;
}

/* ── Случайный вариант ────────────────────────────────────────── */

export interface Variant {
  karta: Karta;
  nomera: Nomera;
  skorosti: Skorosti;
  voprosy: readonly Vopros[];
  zerno: number;
}

function vopros1(karta: Karta, nomera: Nomera, r: Sluchay): Vopros {
  const dany = new Set(dannyeNomera(karta));
  const k = karta.punkty.filter((p) => p.vTablicu && !dany.has(p.id));
  const n = k.length >= 5 ? 4 : 3;
  return voprosTablica(
    karta,
    nomera,
    r
      .peremeshat(k)
      .slice(0, n)
      .map((p) => p.id),
  );
}

function vopros2(karta: Karta, nomera: Nomera, r: Sluchay): Vopros {
  const vidy: (() => Vopros)[] = [];
  const sh = paryShosse(karta);
  const ug = putiCherezUgol(karta);
  if (sh.length > 0)
    vidy.push(() => {
      const [a, b] = r.iz(sh);
      const [x, , y] = vStoronuStarta(karta, [a, '', b]);
      return voprosShosse(karta, nomera, x, y);
    });
  if (ug.length > 0)
    vidy.push(() => {
      const [a, c, b] = vStoronuStarta(karta, r.iz(ug));
      return voprosPutKm(karta, nomera, a, c, b);
    });
  return r.iz(vidy)();
}

function vopros3(karta: Karta, nomera: Nomera, r: Sluchay): Vopros {
  const d = r.iz(prosyolki(karta));
  const [a, , b] = vStoronuStarta(karta, [d.a, '', d.b]);
  return voprosPryamaya(karta, nomera, a, b);
}

function vopros4(karta: Karta, nomera: Nomera, v: Skorosti, r: Sluchay): Vopros {
  const puti = putiVremeni(karta).filter((p) => celoeVremya(karta, p.tochki, v));
  const min = minVremyaGodno(karta, v);
  if (puti.length === 0 || (min && r.ot(0, 2) === 0)) return voprosMinVremya(karta, nomera, v);
  return voprosVremya(karta, nomera, v, r.iz(puti));
}

function vopros5(karta: Karta, nomera: Nomera, r: Sluchay): Vopros {
  const b = kandidatyBenzin(karta);
  if (b.length > 0 && r.ot(0, 1) === 0) {
    const k = r.iz(b);
    return voprosBenzin(karta, nomera, k.p1, k.p2, k.dano);
  }
  return voprosMagazin(karta, sluchaynayaTablica(r, magazinyKarty(karta)));
}

/** Вариант по зерну: карта, скорости, случайные номера пунктов, пять вопросов. */
export function variant(karty: readonly Karta[], zerno: number, kartaId?: string): Variant {
  const r = sluchay(zerno);
  const karta =
    kartaId === undefined ? r.iz(karty) : (karty.find((k) => k.id === kartaId) ?? karty[0]!);
  const cifry = r.peremeshat(karta.punkty.map((_, i) => i + 1));
  const nomera: Record<string, number> = {};
  karta.punkty.forEach((p, i) => (nomera[p.id] = cifry[i]!));
  const v = r.iz(karta.skorosti) as Skorosti;
  return {
    karta,
    nomera,
    skorosti: v,
    zerno,
    voprosy: [
      vopros1(karta, nomera, r),
      vopros2(karta, nomera, r),
      vopros3(karta, nomera, r),
      vopros4(karta, nomera, v, r),
      vopros5(karta, nomera, r),
    ],
  };
}

/** Номера ФИПИ — для разбора на карте из банка. */
export function nomeraFipi(karta: Karta): Nomera {
  return Object.fromEntries(karta.punkty.map((p) => [p.id, p.nomerFipi ?? 0]));
}

/** Есть ли дорога (для проверки маршрутов в тестах и данных). */
export const estDoroga = (karta: Karta, a: string, b: string) => doroga(karta, a, b) !== undefined;
