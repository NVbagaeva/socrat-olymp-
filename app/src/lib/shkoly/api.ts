'use client';

/**
 * Школы в браузере (миграция …_shkoly.sql, docs/shkoly.md). Права решает
 * база: функции сами проверяют, кто спрашивает. Форму пилота шлём
 * запросом без SDK — она стоит на лёгкой публичной странице.
 */

import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/auth/config';
import { documentsVersion } from '@/lib/legal/operator';

export type ShkolaRol = 'admin' | 'uchitel';

export interface Uchitel {
  user_id: string;
  imya: string | null;
  email: string | null;
  rol: ShkolaRol;
  joined_at: string;
  ya: boolean;
  klassov: number;
  uchenikov: number;
  rabot: number;
}

export interface Priglashenie {
  id: string;
  email: string;
  rol: ShkolaRol;
  created_at: string;
  expires_at: string;
  otpravleno: boolean;
}

export interface KlassSvodka {
  id: string;
  klass: string;
  uchitel: string | null;
  uchenikov: number;
  rabot: number;
  /** % сданных работ из выданных ученикам класса; null — нечего считать. */
  sdano: number | null;
  /** % верных ответов; null — ответов ещё нет. */
  verno: number | null;
}

export interface RabotaSvodka {
  id: string;
  nazvanie: string;
  uchitel: string | null;
  klassy?: string[];
  vydano_at: string;
  srok?: string;
  zadaniy: number;
  poluchateley: number;
  sdali: number;
  verno?: number;
}

export interface MoyaShkola {
  id: string;
  nazvanie: string;
  pilot_do: string;
  rol: ShkolaRol;
  admin: string[] | null;
  uchitelya?: Uchitel[];
  priglasheniya?: Priglashenie[];
  klassy?: KlassSvodka[];
  raboty?: RabotaSvodka[];
}

export class ShkolaError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

const kodOshibki = (message: unknown): string =>
  /^([a-z_]+)/.exec(String(message ?? ''))?.[1] ?? 'oshibka';

async function rpc<T>(imya: string, args: Record<string, unknown> = {}): Promise<T> {
  const { getClient } = await import('@/lib/auth/client');
  const supabase = await getClient();
  const { data, error } = await supabase.rpc(imya, args);
  if (error !== null) throw new ShkolaError(kodOshibki(error.message));
  return data as T;
}

/* ── Форма пилота (гость или вошедший) ───────────────────────────── */

export interface Zayavka {
  shkola: string;
  dolzhnost: string;
  imya: string;
  email: string;
  telefon: string;
  kommentariy: string;
  hp: string;
}

export async function otpravitZayavku(z: Zayavka): Promise<void> {
  const { anonId, istochnik } = await import('@/lib/voronka/otpravka');
  const { referrer: _referrer, ...utm } = istochnik();
  const pusto = (s: string) => (s.trim() === '' ? null : s.trim());
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/shkola_zayavka`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_shkola: z.shkola.trim(),
      p_dolzhnost: z.dolzhnost.trim(),
      p_imya: z.imya.trim(),
      p_email: z.email.trim(),
      p_telefon: pusto(z.telefon),
      p_kommentariy: pusto(z.kommentariy),
      p_soglasie: true,
      p_versiya: documentsVersion,
      p_hp: z.hp,
      p_anon: anonId(),
      p_utm: utm,
    }),
  }).catch(() => null);
  if (r === null) throw new ShkolaError('oshibka');
  if (r.ok) return;
  const telo = (await r.json().catch(() => ({}))) as { message?: unknown };
  throw new ShkolaError(kodOshibki(telo.message));
}

/* ── Школьный кабинет ────────────────────────────────────────────── */

export const moyaShkola = () => rpc<MoyaShkola | null>('moya_shkola');
export const priglasit = (email: string, rol: ShkolaRol = 'uchitel') =>
  rpc<{ id: string }>('shkola_priglasit', { p_email: email.trim(), p_rol: rol });
export const otozvat = (id: string) => rpc<null>('shkola_priglashenie_otozvat', { p_id: id });
export const ubrat = (userId: string) => rpc<null>('shkola_ubrat', { p_user: userId });

/** Страница приглашения: что за школа — без входа. */
export type PriglashenieInfo =
  | { ok: true; shkola: string; rol: ShkolaRol; pilot_do: string }
  | { ok: false; prichina: 'net' | 'ispolzovano' | 'istek'; shkola?: string };

export async function priglashenieInfo(kod: string): Promise<PriglashenieInfo> {
  const r = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/shkola_priglashenie`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ p_kod: kod }),
  });
  if (!r.ok) throw new ShkolaError('oshibka');
  return (await r.json()) as PriglashenieInfo;
}

export const prinyat = (kod: string) =>
  rpc<{ shkola_id: string; shkola: string; rol: ShkolaRol }>('shkola_prinyat', { p_kod: kod });

/* ── Заявки — администратору сайта ───────────────────────────────── */

export type ZayavkaStatus = 'novaya' | 'v_rabote' | 'pilot' | 'otkaz';

export interface ZayavkaAdmin {
  id: number;
  shkola: string;
  dolzhnost: string;
  imya: string;
  email: string;
  telefon?: string;
  kommentariy?: string;
  status: ZayavkaStatus;
  zametka?: string;
  utm_source?: string;
  created_at: string;
  pismo_at?: string;
  pilot?: {
    id: string;
    nazvanie: string;
    pilot_do: string;
    uchastnikov: number;
    priglasheno: number;
  };
}

export const adminZayavki = () => rpc<ZayavkaAdmin[]>('admin_shkoly_zayavki');
export const adminStatus = (id: number, status: ZayavkaStatus, zametka: string | null) =>
  rpc<null>('admin_shkola_zayavka', { p_id: id, p_status: status, p_zametka: zametka });
export const adminPilot = (id: number, dney = 14) =>
  rpc<{ shkola_id: string; nazvanie: string; pilot_do: string }>('admin_shkola_pilot', {
    p_zayavka: id,
    p_dney: dney,
  });
