'use client';

/**
 * Отправка формы лид-магнита: функция базы lead_ostavit (миграция
 * …_lidy.sql) запросом без SDK — форма стоит на лёгких страницах.
 * Посетитель и метки — из lib/voronka/otpravka.ts (подгружается здесь же).
 */

import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/auth/config';
import { documentsVersion } from '@/lib/legal/operator';
import type { LidMesto, LidRol } from './config';

export class LidError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function ostavitPochtu(d: {
  email: string;
  rol: LidRol;
  mesto: LidMesto;
  hp: string;
}): Promise<void> {
  const { anonId, istochnik } = await import('@/lib/voronka/otpravka');
  const { referrer: _referrer, ...utm } = istochnik();
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/lead_ostavit`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_email: d.email.trim(),
      p_rol: d.rol,
      p_soglasie: true,
      p_versiya: documentsVersion,
      p_hp: d.hp,
      p_anon: anonId(),
      p_utm: utm,
      p_mesto: d.mesto,
    }),
  }).catch(() => null);
  if (r === null) throw new LidError('oshibka');
  if (r.ok) return;
  const telo = (await r.json().catch(() => ({}))) as { message?: unknown };
  const kod = /^([a-z_]+)/.exec(String(telo.message ?? ''))?.[1];
  throw new LidError(kod ?? 'oshibka');
}
