'use client';

/**
 * Подход устного счёта в ДЗ: что уходит в базу и что делать, если не ушло.
 *
 * После подхода браузер отправляет его целиком (dz2_ustnyy_podhod,
 * миграции 20261218120000_dz2_ustnyy_podhody.sql и …125000_dz2_ustnyy_tekst.sql):
 * примеры, запись примера, ввод ученика,
 * время на пример. Верные база считает сама. Один запрос — как раньше
 * dz2_ustnyy, решение ученика не замедляется.
 *
 * Прогресс не теряется:
 *  - функции на сервере ещё нет или подход она не приняла — итог уходит
 *    прежним dz2_ustnyy (верные и секунды, как до подробностей);
 *  - нет связи — подход ложится в очередь браузера (localStorage, 14 дней)
 *    и уходит при следующем открытии элемента; id подхода не даёт базе
 *    засчитать его дважды.
 */

import { browserStorage } from '@/lib/storage';
import { sluchaynyyId } from '@/lib/zhurnal/model';
import type { Hod, Rezhim } from '@/lib/ustnyySchet/sessiya';
import type { Progress } from './uchenik';

/** Пределы — те же, что проверяет база. */
export const PODHOD_PREDEL = {
  primerov: 500,
  expr: 120,
  vvod: 40,
  tekst: 160,
  ms: 600_000,
  sek: 3600,
} as const;
const CHISLO = /^-?[0-9]{1,12}(\.[0-9]{1,8})?$/;

export interface PrimerPodhoda {
  priyom: string;
  d: string[];
  v?: string;
  expr: string;
  /** Как пример видел ученик — только для отчёта учителю. */
  tekst?: string;
  otvety?: string[];
  vvod: string;
  ms: number;
}

export interface Podhod {
  id: string;
  rezhim: Rezhim['tip'];
  sek: number;
  primery: PrimerPodhoda[];
}

/** Итог для прежнего способа записи (dz2_ustnyy). */
export interface ItogPodhoda {
  verno: number;
  sek: number;
}

export function sobratPodhod(rezhim: Rezhim, sek: number, hody: readonly Hod[]): Podhod {
  return {
    id: sluchaynyyId(),
    rezhim: rezhim.tip,
    sek: Math.min(PODHOD_PREDEL.sek, Math.max(0, Math.round(sek))),
    primery: hody.slice(0, PODHOD_PREDEL.primerov).map((h) => {
      const p = h.primer;
      /* Данные приёма — только для показа: что не число, не отправляем. */
      const d = p.d.length <= 8 && p.d.every((x) => CHISLO.test(x)) ? [...p.d] : [];
      return {
        priyom: p.priyom,
        d,
        ...(p.v === undefined ? {} : { v: p.v.slice(0, 40) }),
        expr: p.expr,
        ...(typeof p.text === 'string' && p.text !== ''
          ? { tekst: p.text.slice(0, PODHOD_PREDEL.tekst) }
          : {}),
        ...(p.otvety === undefined ? {} : { otvety: [...p.otvety] }),
        vvod: h.vvod.slice(0, PODHOD_PREDEL.vvod),
        ms: Math.min(PODHOD_PREDEL.ms, Math.max(0, Math.round(h.ms))),
      };
    }),
  };
}

/* ── Очередь неотправленных подходов ───────────────────────────── */

interface VOcheredi {
  item: string;
  podhod: Podhod;
  itog: ItogPodhoda;
  at: number;
}

const KEY = 'budetege:dz2:ustnyy-podhody:v1';
const SROK = 14 * 24 * 3600 * 1000;
const MAKS = 20;

function prochest(): VOcheredi[] {
  try {
    const raw = browserStorage()?.getItem(KEY) ?? null;
    if (raw === null) return [];
    const x: unknown = JSON.parse(raw);
    if (!Array.isArray(x)) return [];
    return x.filter(
      (v): v is VOcheredi =>
        typeof v === 'object' &&
        v !== null &&
        typeof (v as VOcheredi).item === 'string' &&
        typeof (v as VOcheredi).podhod?.id === 'string' &&
        Array.isArray((v as VOcheredi).podhod?.primery) &&
        typeof (v as VOcheredi).itog?.verno === 'number' &&
        typeof (v as VOcheredi).at === 'number' &&
        Date.now() - (v as VOcheredi).at < SROK,
    );
  } catch {
    return [];
  }
}

function zapisat(list: VOcheredi[]): void {
  try {
    const s = browserStorage();
    if (s === null) return;
    if (list.length === 0) s.removeItem(KEY);
    else s.setItem(KEY, JSON.stringify(list.slice(-MAKS)));
  } catch {
    /* Хранилище недоступно или переполнено — подход не сохранится, как и раньше. */
  }
}

export function vOchered(item: string, podhod: Podhod, itog: ItogPodhoda): void {
  zapisat([
    ...prochest().filter((v) => v.podhod.id !== podhod.id),
    { item, podhod, itog, at: Date.now() },
  ]);
}

function snyat(id: string): void {
  zapisat(prochest().filter((v) => v.podhod.id !== id));
}

/** Подход ждёт в очереди (не ушёл из-за связи). */
export function podhodVOcheredi(id: string): boolean {
  return prochest().some((v) => v.podhod.id === id);
}

/* ── Отправка ──────────────────────────────────────────────────── */

const NET_FUNKCII = /PGRST202|Could not find the function/i;
const SET =
  /Failed to fetch|NetworkError|Load failed|network request failed|ChunkLoadError|Loading chunk|dynamically imported module|JWT expired|PGRST30[13]/i;

function tekst(e: unknown): string {
  return e instanceof Error ? `${e.name} ${e.message}` : String(e);
}

/** Ответ базы: прогресс элемента и верные по её счёту (у прежнего способа их нет). */
export type Otpravleno = Progress & { verno?: number };

/**
 * Отправить подход. Нет связи — бросает ошибку, подход уже в очереди.
 * Остальные отказы базы (ДЗ сдано, срок прошёл) — бросает без очереди:
 * записывать больше нечего, как и раньше.
 */
export async function otpravitPodhod(
  item: string,
  podhod: Podhod,
  itog: ItogPodhoda,
): Promise<Otpravleno> {
  const api = await import('./api').catch((e: unknown) => {
    vOchered(item, podhod, itog);
    throw e;
  });
  try {
    const r = await api.dz2UstnyyPodhod(item, podhod);
    snyat(podhod.id);
    return r;
  } catch (e) {
    const t = tekst(e);
    if (SET.test(t)) {
      vOchered(item, podhod, itog);
      throw e;
    }
    snyat(podhod.id);
    /* Функции ещё нет на сервере или подход она не приняла — итог прежним способом. */
    if (NET_FUNKCII.test(t) || (e instanceof api.Dz2Error && e.code === 'bad_podhod')) {
      return api.dz2Ustnyy(item, itog.verno, itog.sek);
    }
    throw e;
  }
}

/** Дослать подходы элемента из очереди. Возвращает, сколько ушло. */
export async function doslat(item: string): Promise<number> {
  let n = 0;
  for (const v of prochest().filter((x) => x.item === item)) {
    try {
      await otpravitPodhod(v.item, v.podhod, v.itog);
      n += 1;
    } catch {
      /* Нет связи — остаётся в очереди; отказ базы — снят. Дальше не пробуем. */
      if (prochest().some((x) => x.podhod.id === v.podhod.id)) break;
    }
  }
  return n;
}
