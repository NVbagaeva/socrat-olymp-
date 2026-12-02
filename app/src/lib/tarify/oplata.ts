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
 * акцепт (редакция, время, IP) в offer_acceptances.
 */
export async function sozdatSchet(srok: Srok): Promise<string> {
  const supabase = await getClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new OplataError('not_signed_in');
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/oplata/sozdat`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ srok, oferta: prodavets.dataOferty }),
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
}

/** Статус своего платежа; null — не нашёлся (чужой или нет такого). */
export async function statusPlatezha(inv: number): Promise<Platezh | null> {
  const supabase = await getClient();
  const { data, error } = await supabase.rpc('moy_platezh', { p_inv: inv });
  if (error !== null) throw new OplataError('oshibka');
  return (data as Platezh | null) ?? null;
}
