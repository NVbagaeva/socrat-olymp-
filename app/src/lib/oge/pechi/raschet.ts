/**
 * Расчёты сюжета «Печь для бани»: объём и площади парного отделения,
 * какая печь подходит по объёму, радиус арки кожуха. Чистые функции
 * от данных условия (tipy.ts) — ими пользуются вопросы, рисунки и
 * проверка pnpm test:oge-pechi.
 */

import type { Arka, Nabor, Parilka, Pech } from './tipy';

/** Убрать хвост двоичной арифметики: 3,6 · 2 · 2,2 = 15,84, а не 15,840000000000002. */
export const tochno = (x: number) => Math.round(x * 1e6) / 1e6;

export const obem = (p: Parilka) => tochno(p.dlina * p.shirina * p.vysota);
export const ploshchadPola = (p: Parilka) => tochno(p.dlina * p.shirina);
/** Периметр пола, м. */
export const perimetr = (p: Parilka) => tochno(2 * (p.dlina + p.shirina));
/** Стены целиком: периметр на высоту. */
export const ploshchadSten = (p: Parilka) => tochno(perimetr(p) * p.vysota);
export const ploshchadDveri = (p: Parilka) => tochno((p.dverShirina / 100) * p.dverVysota);
export const stenyBezDveri = (p: Parilka) => tochno(ploshchadSten(p) - ploshchadDveri(p));

/** Печь годится для помещения объёма V: V от наименьшего до наибольшего включительно. */
export const podkhodit = (pech: Pech, v: number) => v >= pech.obemMin && v <= pech.obemMax;

export const drovyanye = (n: Nabor) => n.pechi.filter((p) => p.tip === 'drova');

/** Электрическая печь набора (она одна). */
export function elektro(n: Nabor): Pech {
  const e = n.pechi.filter((p) => p.tip === 'elektro');
  if (e.length !== 1) throw new Error(`${n.id}: электрических печей ${e.length}, нужна одна`);
  return e[0]!;
}

/** Дровяная печь, подходящая по объёму парного отделения (в наборе она одна). */
export function podkhodyashchayaDrova(n: Nabor): Pech {
  const v = obem(n.parilka);
  const d = drovyanye(n).filter((p) => podkhodit(p, v));
  if (d.length !== 1)
    throw new Error(`${n.id}: по объёму ${v} подходит дровяных печей: ${d.length}`);
  return d[0]!;
}

export const pech = (n: Nabor, nomer: number) => n.pechi.find((p) => p.nomer === nomer)!;

/**
 * Радиус арки. У 'centr' — целый (данные подобраны по пифагоровым
 * тройкам), у 'segment' — дробь (w/2)² + s² над 2s, s = H − h: её
 * значение и запись с округлением до десятых считаются в целых числах,
 * без ошибок округления на половинках.
 */
export function radiusArki(a: Arka): {
  /** Точное значение (для рисунка). */
  r: number;
  /** Ответ в бланк: у 'segment' — округлённый до десятых. */
  otvet: number;
  /** Получилось ли точно (без округления). */
  tochnyy: boolean;
} {
  if (a.vid === 'centr') {
    const r2 = a.h * a.h + (a.w / 2) * (a.w / 2);
    const r = Math.round(Math.sqrt(r2));
    if (r * r !== r2) throw new Error(`арка ${a.w}×${a.h}: радиус не целый`);
    return { r, otvet: r, tochnyy: true };
  }
  const s = a.H - a.h;
  const ch = (a.w / 2) ** 2 + s * s;
  const zn = 2 * s;
  /* Половина вверх: десятые = ⌊(20·ch + zn) / (2·zn)⌋. */
  const desyatye = Math.floor((20 * ch + zn) / (2 * zn));
  return { r: ch / zn, otvet: desyatye / 10, tochnyy: (ch * 10) % zn === 0 };
}
