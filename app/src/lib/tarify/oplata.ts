'use client';

/**
 * Оплата Robokassa со стороны сайта (docs/tarify-oplata.md, шаг 2):
 * сервер оплаты на api.budetege.ru создаёт счёт от имени вошедшего и
 * отдаёт подписанную ссылку; после оплаты Robokassa возвращает человека
 * на /oplata/uspeh/?InvId=…, а доступ включается по уведомлению сервера.
 */

import { getClient } from '@/lib/auth/client';
import { SUPABASE_URL } from '@/lib/auth/config';
import { prodavets } from '@/lib/legal/prodavets';
import type { Srok } from './config';

export { OPLATA_HREF } from './href';

export class OplataError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

/**
 * Создать счёт и получить ссылку на оплату. Вместе со сроком уходит
 * редакция оферты, которую человек принял галочкой: сервер записывает
 * акцепт (редакция, время, IP) в offer_acceptances. Промокод — по
 * желанию: скидку считает база, неверный код — ошибка promokod_….
 */
export async function sozdatSchet(srok: Srok, promokod?: string): Promise<string> {
  const supabase = await getClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new OplataError('not_signed_in');
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/oplata/sozdat`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      srok,
      oferta: prodavets.dataOferty,
      ...(promokod ? { promokod } : {}),
    }),
  });
  const d = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!r.ok || typeof d.url !== 'string') throw new OplataError(d.error ?? `http_${r.status}`);
  return d.url;
}

export interface Platezh {
  status: 'sozdan' | 'oplachen';
  tarif: 'uchenik' | 'repetitor';
  srok: Srok;
  summa: number;
  promokod?: string | null;
  /** Цена без скидки; null — без промокода. */
  bez?: number | null;
}

/** Ответ базы на промокод (promokod_proverit, миграция …_promokody.sql). */
export type Promokod =
  | { ok: true; kod: string; summa: number; skidka: number; do: string; bez: number }
  | { ok: false; prichina: PromokodPrichina; bez: number };
export type PromokodPrichina = 'net' | 'istek' | 'limit' | 'srok';

/** Что будет с ценой по коду. Ошибка сети или базы — OplataError. */
export async function proveritPromokod(kod: string, srok: Srok): Promise<Promokod> {
  const supabase = await getClient();
  const { data, error } = await supabase.rpc('promokod_proverit', { p_kod: kod, p_srok: srok });
  if (error !== null || data === null) throw new OplataError('oshibka');
  return data as Promokod;
}

/** Статус своего платежа; null — не нашёлся (чужой или нет такого). */
export async function statusPlatezha(inv: number): Promise<Platezh | null> {
  const supabase = await getClient();
  const { data, error } = await supabase.rpc('moy_platezh', { p_inv: inv });
  if (error !== null) throw new OplataError('oshibka');
  return (data as Platezh | null) ?? null;
}
