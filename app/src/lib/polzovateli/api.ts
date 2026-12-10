'use client';

/**
 * Раздел «Пользователи» администратора и отметка «был на сайте»
 * (миграция …_admin_polzovateli.sql). Права решает база.
 */

export type PolzovatelRol = 'student' | 'tutor' | 'admin';

export interface Polzovatel {
  id: string;
  imya: string;
  email: string;
  rol: PolzovatelRol;
  klass?: number;
  zaregistrirovan: string;
  pochta_podtverzhdena: boolean;
  posledniy_zahod?: string;
}

export class PolzovateliError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export async function adminPolzovateli(): Promise<Polzovatel[]> {
  const { getClient } = await import('@/lib/auth/client');
  const supabase = await getClient();
  const { data, error } = await supabase.rpc('admin_polzovateli');
  if (error !== null) {
    throw new PolzovateliError(/^([a-z_]+)/.exec(error.message)?.[1] ?? 'oshibka');
  }
  return (data ?? []) as Polzovatel[];
}

const TOUCH_KEY = 'posledniy-zahod';
const RAZ_V = 10 * 60 * 1000;

/**
 * Отметить, что вошедший человек открыл сайт. Не чаще раза в 10 минут на
 * устройстве (и база не пишет чаще). Ошибки молча пропускаем: это только
 * статистика для администратора.
 */
export async function otmetitZahod(userId: string): Promise<void> {
  const key = `${TOUCH_KEY}:${userId}`;
  try {
    const bylo = Number(localStorage.getItem(key) ?? 0);
    if (Date.now() - bylo < RAZ_V) return;
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* хранилище закрыто — всё равно отметим */
  }
  try {
    const { getClient } = await import('@/lib/auth/client');
    const supabase = await getClient();
    await supabase.rpc('touch_last_seen');
  } catch {
    /* без сети — не страшно */
  }
}
