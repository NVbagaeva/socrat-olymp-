'use client';

/** Отметка «был на сайте» (touch_last_seen). Грузится лениво из PosledniyZahod. */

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
