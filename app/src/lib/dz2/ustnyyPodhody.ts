/**
 * Устный счёт в ДЗ: подход целиком уходит в базу (dz2_ustnyy_podhod) —
 * примеры, что ввёл ученик, время на пример. Верные считает база.
 *
 * Подход сначала кладётся в очередь браузера (localStorage) и только
 * потом отправляется: если сеть подвела, подход дошлётся при следующем
 * подходе или открытии ДЗ. У подхода свой id — база второй раз его не
 * засчитает, поэтому повтор безопасен.
 *
 * Чистые функции (sobratPodhod, razobratOchered) проверяет
 * scripts/check-dz2.mjs.
 */

import type { Hod, Rezhim } from '@/lib/ustnyySchet/sessiya';

export interface PrimerPodhoda {
  priyom: string;
  d: string[];
  v?: string;
  expr: string;
  vvod: string;
  ms: number;
}

export interface Podhod {
  id: string;
  item: string;
  rezhim: 'seriya' | 'vremya';
  sek: number;
  /** Верных по подсчёту браузера — для запасного пути на старую базу. */
  verno: number;
  primery: PrimerPodhoda[];
  at: number;
}

/** Пределы базы (миграция 20261217120000_dz2_otchet.sql). */
export const PREDEL_PRIMEROV = 500;
const PREDEL_MS = 600_000;
const PREDEL_SEK = 3600;

function uuid(): string {
  const c = globalThis.crypto;
  if (c !== undefined && typeof c.randomUUID === 'function') return c.randomUUID();
  const b = new Uint8Array(16);
  if (c !== undefined && typeof c.getRandomValues === 'function') c.getRandomValues(b);
  else for (let i = 0; i < 16; i += 1) b[i] = Math.floor(Math.random() * 256);
  b[6] = ((b[6] ?? 0) & 0x0f) | 0x40;
  b[8] = ((b[8] ?? 0) & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Подход из ходов тренировки: то, что примет база. */
export function sobratPodhod(
  item: string,
  rezhim: Rezhim,
  sek: number,
  hody: readonly Hod[],
  id: string = uuid(),
  at: number = Date.now(),
): Podhod {
  const primery = hody.slice(0, PREDEL_PRIMEROV).map((h) => ({
    priyom: h.primer.priyom,
    d: [...h.primer.d],
    ...(h.primer.v === undefined ? {} : { v: h.primer.v }),
    expr: h.primer.expr,
    vvod: h.vvod.slice(0, 40),
    ms: Math.min(PREDEL_MS, Math.max(0, Math.round(h.ms))),
  }));
  return {
    id,
    item,
    rezhim: rezhim.tip === 'vremya' ? 'vremya' : 'seriya',
    sek: Math.min(PREDEL_SEK, Math.max(0, Math.round(sek))),
    verno: hody.filter((h) => h.verno).length,
    primery,
    at,
  };
}

/* ── Очередь в браузере ────────────────────────────────────────── */

const KEY = 'budetege:dz2:ustnyy-podhody:v1';
const SROK = 14 * 24 * 3600 * 1000;
const PREDEL_OCHEREDI = 20;

/** Очередь из хранилища: битое и старше 14 дней — выбрасывается. */
export function razobratOchered(raw: string | null, now: number = Date.now()): Podhod[] {
  if (raw === null) return [];
  try {
    const x = JSON.parse(raw) as unknown;
    if (!Array.isArray(x)) return [];
    return x
      .filter(
        (p): p is Podhod =>
          typeof p === 'object' &&
          p !== null &&
          typeof (p as Podhod).id === 'string' &&
          typeof (p as Podhod).item === 'string' &&
          typeof (p as Podhod).at === 'number' &&
          Array.isArray((p as Podhod).primery) &&
          now - (p as Podhod).at <= SROK,
      )
      .slice(-PREDEL_OCHEREDI);
  } catch {
    return [];
  }
}

function prochest(): Podhod[] {
  try {
    return razobratOchered(window.localStorage.getItem(KEY));
  } catch {
    return [];
  }
}

function zapisat(list: Podhod[]): void {
  try {
    if (list.length === 0) window.localStorage.removeItem(KEY);
    else window.localStorage.setItem(KEY, JSON.stringify(list.slice(-PREDEL_OCHEREDI)));
  } catch {
    /* Хранилище недоступно — подход уйдёт только сейчас, без повтора. */
  }
}

function ubrat(id: string): void {
  zapisat(prochest().filter((p) => p.id !== id));
}

/** Ошибки, после которых повтор бессмыслен: подход из очереди убирается. */
const NAVSEGDA = new Set([
  'bad_podhod',
  'not_your_task',
  'already_submitted',
  'homework_closed',
  'due_passed',
  'progress_not_allowed',
]);

/** Базы ещё без dz2_ustnyy_podhod (миграция не применена): PostgREST не нашёл функцию. */
function netFunkcii(e: unknown): boolean {
  const m = e instanceof Error ? e.message : '';
  return m.includes('PGRST202') || m.includes('Could not find the function');
}

async function poslat(p: Podhod): Promise<unknown> {
  const api = await import('./api');
  try {
    return await api.dz2UstnyyPodhod(p.item, {
      id: p.id,
      rezhim: p.rezhim,
      sek: p.sek,
      primery: p.primery,
    });
  } catch (e) {
    /* Запасной путь: старая функция с числом верных от браузера. */
    if (netFunkcii(e)) return api.dz2Ustnyy(p.item, p.verno, p.sek);
    throw e;
  }
}

/**
 * Подход закончен: в очередь, затем в базу. Ошибка — подход остаётся в
 * очереди (кроме ошибок, при которых повтор бессмыслен).
 */
export async function otpravitPodhod(p: Podhod): Promise<void> {
  zapisat([...prochest().filter((x) => x.id !== p.id), p]);
  try {
    await poslat(p);
    ubrat(p.id);
  } catch (e) {
    const kod = (e as { code?: string }).code ?? '';
    if (NAVSEGDA.has(kod)) ubrat(p.id);
    throw e;
  }
}

/** Дослать неотправленные подходы. Сколько дошло — для обновления экрана. */
export async function doslatPodhody(): Promise<number> {
  let doshlo = 0;
  for (const p of prochest()) {
    try {
      await poslat(p);
      ubrat(p.id);
      doshlo += 1;
    } catch (e) {
      const kod = (e as { code?: string }).code ?? '';
      if (NAVSEGDA.has(kod)) ubrat(p.id);
      else break;
    }
  }
  return doshlo;
}

/** Есть ли неотправленные подходы этого элемента. */
export function estVOcheredi(item: string): boolean {
  return prochest().some((p) => p.item === item);
}
