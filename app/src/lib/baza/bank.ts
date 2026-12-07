/**
 * Банк задач раздела базы: прототипы → задачи с числами.
 *
 * Задачи детерминированы: зерно — «раздел:прототип:номер попытки»,
 * поэтому пересборка даёт тот же банк, а ключ задачи («P01-03») всегда
 * означает одну и ту же задачу. Повторы чисел отбрасываются. Файлы для
 * браузера (public/data/baza/N/) пишет scripts/build-bank-baza.mjs.
 */

import { rngOf } from '../vychisleniya/rng';
import KARTA from './kartinkiBazy.json';
import { zapechatat } from './secret';
import type { Params, Prototip, ZadachaBazy, ZadachaLite } from './types';

/** Ключ задачи банка базы: «P01-03», в большом прототипе — «P02-117». */
export const KLYUCH_BAZY = /^P\d\d-\d{2,3}$/;

/** Ключ n-й задачи прототипа (с 1): «P01-03», в большом прототипе — «P02-117». */
export function klyuchZadachi(prototip: string, n: number, zadach: number): string {
  return `${prototip}-${String(n).padStart(zadach > 99 ? 3 : 2, '0')}`;
}

interface SyuzhetyPrototipa {
  /** Параметр задачи с номером сюжета; null — у прототипа один сюжет. */
  param: string | null;
  /** Ключ картинки по номеру сюжета. */
  klyuchi: readonly string[];
}
const KARTA_KARTINOK = KARTA as Readonly<
  Record<string, Readonly<Record<string, SyuzhetyPrototipa>>>
>;

/**
 * Ключ картинки сюжета: свой у прототипа (№1, Prototip.syuzhet) или по
 * разметке lib/baza/kartinkiBazy.json (№2–21). Файлы картинок —
 * lib/kartinkiZadach.ts (kartinkaBazy).
 */
function klyuchKartinki(slug: string, proto: Prototip, params: Params): string | undefined {
  if (proto.syuzhet !== undefined) return proto.syuzhet(params);
  const s = KARTA_KARTINOK[slug]?.[proto.id];
  if (s === undefined) return undefined;
  const v = s.param === null ? 0 : params[s.param];
  return s.klyuchi[typeof v === 'number' ? v : 0];
}

/** Задачи одного прототипа. Бросает, если разных задач меньше заявленного. */
export function zadachiPrototipa(slug: string, proto: Prototip): ZadachaBazy[] {
  const out: ZadachaBazy[] = [];
  const vidennye = new Set<string>();
  /* Рисунок по параметрам строится один раз: генератор часто повторяет
     те же параметры, а чертёж (№12, №13) дорогой. */
  const risunki = new Map<string, string | undefined>();
  for (let i = 0; out.length < proto.zadach; i += 1) {
    if (i > proto.zadach * 60) {
      throw new Error(`База №${slug}, ${proto.id}: разных задач меньше ${proto.zadach}`);
    }
    const params = proto.generate(rngOf(`baza:${slug}:${proto.id}:${i}`));
    const text = proto.text(params);
    let risunok: string | undefined;
    if (proto.risunok !== undefined) {
      const klyuch = JSON.stringify(params);
      if (risunki.has(klyuch)) {
        risunok = risunki.get(klyuch);
      } else {
        risunok = proto.risunok(params);
        risunki.set(klyuch, risunok);
      }
    }
    /* Одинаковое условие — та же задача, даже если параметры записаны
       иначе. Условие — текст вместе с рисунком: у №2 текст один и тот
       же, задачи различает таблица соответствия. */
    const uslovie = risunok === undefined ? text : `${text}\n${risunok}`;
    if (vidennye.has(uslovie)) continue;
    vidennye.add(uslovie);
    const r = proto.solve(params);
    const kartinka = klyuchKartinki(slug, proto, params);
    out.push({
      id: klyuchZadachi(proto.id, out.length + 1, proto.zadach),
      prototypeId: proto.id,
      params,
      text,
      otvet: r.otvet,
      ...(r.dopustimye === undefined ? {} : { dopustimye: r.dopustimye }),
      tip: proto.tip,
      ...(risunok === undefined ? {} : { risunok }),
      ...(kartinka === undefined ? {} : { kartinka }),
    });
  }
  return out;
}

export function bankRazdela(slug: string, prototipy: readonly Prototip[]): ZadachaBazy[] {
  return prototipy.flatMap((proto) => zadachiPrototipa(slug, proto));
}

export function lite(z: ZadachaBazy): ZadachaLite {
  return {
    id: z.id,
    prototypeId: z.prototypeId,
    params: z.params,
    text: z.text,
    ...(z.risunok === undefined ? {} : { risunok: z.risunok }),
    ...(z.kartinka === undefined ? {} : { kartinka: z.kartinka }),
    seal: zapechatat({
      tip: z.tip,
      otvet: z.otvet,
      ...(z.dopustimye === undefined ? {} : { dopustimye: z.dopustimye }),
    }),
  };
}

/** Файлы данных раздела для браузера: имя файла (без .json) → содержимое. */
export function dannyeDlyaBrauzera(bank: readonly ZadachaBazy[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of [...new Set(bank.map((z) => z.prototypeId))].sort()) {
    out[p] = JSON.stringify(bank.filter((z) => z.prototypeId === p).map(lite)) + '\n';
  }
  return out;
}
