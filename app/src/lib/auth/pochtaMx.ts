/**
 * Мягкая проверка почтового домена перед регистрацией
 * (infra/lite/notifier/mx.mjs, docs/registraciya.md): ловит опечатки
 * вроде «gmial.com». На сервер уходит только домен, не адрес.
 *
 * Любая неясность — «да»: нет связи, сервер молчит дольше 3 секунд,
 * адрес сервера не задан. Закрыть регистрацию из-за сети нельзя.
 */

import { SUPABASE_URL } from './config';

const kesh = new Map<string, boolean>();

/** Принимает ли домен адреса почту. false — только при точном «нет». */
export async function pochtaPrinimaetsya(email: string): Promise<boolean> {
  const domen = email.trim().toLowerCase().split('@')[1] ?? '';
  if (domen === '' || SUPABASE_URL === '') return true;
  const est = kesh.get(domen);
  if (est !== undefined) return est;
  try {
    const r = await fetch(
      `${SUPABASE_URL.replace(/\/$/, '')}/pochta/mx?domen=${encodeURIComponent(domen)}`,
      { signal: AbortSignal.timeout(3000) },
    );
    if (!r.ok) return true;
    const d = (await r.json()) as { ok?: unknown };
    const ok = d.ok !== false;
    kesh.set(domen, ok);
    return ok;
  } catch {
    return true;
  }
}
