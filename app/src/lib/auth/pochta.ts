'use client';

/**
 * Подтверждена ли почта вошедшего (docs/registraciya.md). Служба входа
 * подтверждает почту сама при регистрации, поэтому её отметка в сессии
 * ничего не значит: настоящее подтверждение — в базе (таблица pochta,
 * функция moya_pochta_podtverzhdena), ссылку из письма шлёт рассыльщик.
 *
 * Ответ запоминается на аккаунт; при возврате на вкладку — спрашиваем
 * снова (человек мог подтвердить на телефоне). База недоступна — считаем
 * подтверждённой: проверку всё равно делает сервер при оплате и выдаче ДЗ.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { useSessionUser } from './session';

const otvety = new Map<string, boolean>();
const vPuti = new Set<string>();
const slushateli = new Set<() => void>();
const soobshchit = () => slushateli.forEach((l) => l());

async function sprosit(userId: string): Promise<void> {
  if (vPuti.has(userId)) return;
  vPuti.add(userId);
  try {
    const { getClient } = await import('./client');
    const sb = await getClient();
    const { data, error } = await sb.rpc('moya_pochta_podtverzhdena');
    otvety.set(userId, error !== null ? true : data === true);
  } catch {
    otvety.set(userId, true);
  } finally {
    vPuti.delete(userId);
    soobshchit();
  }
}

function podpiska(l: () => void): () => void {
  slushateli.add(l);
  return () => slushateli.delete(l);
}

/** true / false — ответ базы; null — ещё не знаем или никто не вошёл. */
export function useMoyaPochta(): boolean | null {
  const user = useSessionUser();
  const id = user?.id ?? null;
  const otvet = useSyncExternalStore(
    podpiska,
    () => (id === null ? null : (otvety.get(id) ?? null)),
    () => null,
  );
  useEffect(() => {
    if (id === null) return undefined;
    if (!otvety.has(id)) void sprosit(id);
    const snova = () => {
      if (document.visibilityState === 'visible' && otvety.get(id) === false) void sprosit(id);
    };
    document.addEventListener('visibilitychange', snova);
    return () => document.removeEventListener('visibilitychange', snova);
  }, [id]);
  return otvet;
}

export class PochtaError extends Error {
  constructor(readonly kod: string) {
    super(kod);
  }
}

/** «Отправить письмо ещё раз»: письмо встаёт в очередь рассыльщика. */
export async function otpravitPismoSnova(): Promise<void> {
  const { getClient } = await import('./client');
  const sb = await getClient();
  const { error } = await sb.rpc('pochta_snova');
  if (error !== null) {
    throw new PochtaError(/^([a-z_]+)/.exec(error.message ?? '')?.[1] ?? 'oshibka');
  }
}

/** Ответ на код из письма: подтверждено или сколько попыток осталось. */
export type OtvetKoda = { ok: true } | { ok: false; ostalos: number };

/**
 * Код из письма, введённый на сайте. Неверный код — ответ с остатком
 * попыток; устаревший код и кончившиеся попытки — PochtaError
 * (kod_ustarel, too_many_kod). Подтверждение запоминается сразу.
 */
export async function vvestiKod(userId: string, kod: string): Promise<OtvetKoda> {
  const { getClient } = await import('./client');
  const sb = await getClient();
  const { data, error } = await sb.rpc('pochta_kod', { p_kod: kod });
  if (error !== null) {
    throw new PochtaError(/^([a-z_]+)/.exec(error.message ?? '')?.[1] ?? 'oshibka');
  }
  const d = (data ?? {}) as { ok?: boolean; ostalos?: number };
  if (d.ok === true) {
    otvety.set(userId, true);
    soobshchit();
    return { ok: true };
  }
  return { ok: false, ostalos: typeof d.ostalos === 'number' ? d.ostalos : 0 };
}
