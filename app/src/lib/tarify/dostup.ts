'use client';

/**
 * Доступ к генераторам, пока нет оплаты и тарифов в аккаунте.
 *
 *   — Генераторы разделов из BESPLATNO.generatorKody (единственный
 *     источник, lib/tarify/config.ts) и генераторы базы открыты
 *     целиком, без счётчика.
 *   — Остальные генераторы и «Собрать вариант» открыты с одной пробной
 *     генерацией (BESPLATNO.generatorProbnyh). Потом — окно тарифов со
 *     снимком листа учителя этого задания (GenZamok.tsx). Собранный лист
 *     остаётся: его можно печатать.
 *   — Полный доступ — по действующему тарифу из базы (пробный, свой
 *     или от учителя, lib/tarify/moyDostup.ts) и у аккаунтов из
 *     POLNYY_DOSTUP_SHA256: всё открыто, без счётчика.
 *
 * Счётчик живёт в браузере (localStorage), сайт статический: это мягкое
 * ограничение витрины, а не защита. Настоящие лимиты появятся вместе
 * с тарифами в аккаунте — проверять их будет сервер.
 *
 * Проверки сайта (scripts/check-*.mjs) гоняют закрытые генераторы на
 * своём сервере 127.0.0.1: им всё открывает ключ PROVERKA_KEY в
 * хранилище. На budetege.ru ключ не действует.
 */

import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSessionUser } from '@/lib/auth/session';
import { storage } from '@/lib/storage';
import { track } from '@/lib/voronka/track';
import { BESPLATNO, nomerDlyaPodpisi } from './config';
import { useTarifOtkryt } from './moyDostup';

/** «Собрать вариант» — свой счётчик пробной генерации. */
export const SOBRAT_VARIANT = 'variant';

/**
 * Полный доступ: SHA-256 почты аккаунта (строчными, без пробелов по
 * краям). Адресов в коде сайта нет — как и у списка регистрации
 * (docs/AUTH.md). Добавить почту:
 *   printf '%s' 'adres@mail.ru' | sha256sum
 */
export const POLNYY_DOSTUP_SHA256: readonly string[] = [
  /* Владелец сайта. */
  'b21ee108e9ab541ad8f914fe9e391942afc13890f6d98b5a97e8c02351acf937',
];

/**
 * Открыт ли генератор без тарифа. Решение владельца от 02.12.2026: все
 * генераторы открыты — бесплатные без счётчика (generatorBezLimita),
 * остальные с пробной генерацией, после неё окно тарифов. Закрытых
 * целиком больше нет; функция остаётся, чтобы правило читалось в одном
 * месте (её зовут генератор и лаборатория, src/lab/bank/rol.ts).
 */
export function generatorOtkryt(_scope: string): boolean {
  return true;
}

/**
 * Генератор открыт целиком, без счётчика пробных генераций: бесплатные
 * разделы профиля (BESPLATNO.generatorKody → generatorNomera) и
 * генераторы базы (BESPLATNO.generatorBazy).
 */
export function generatorBezLimita(scope: string): boolean {
  return (
    (BESPLATNO.generatorNomera as readonly string[]).includes(scope) ||
    (BESPLATNO.generatorBazy && scope.startsWith('baza-'))
  );
}

/* ── Полный доступ ─────────────────────────────────────────────── */

/** Ключ проверок: localStorage['budetege:dostup:proverka'] = 'true'. */
export const PROVERKA_KEY = 'dostup:proverka';

function proverka(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return (
    (host === '127.0.0.1' || host === 'localhost') &&
    storage.get<boolean>(PROVERKA_KEY, false) === true
  );
}

const bezPodpiski = () => () => {};

const proveneno = new Map<string, boolean>();

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Вошёл аккаунт с полным доступом. На сервере, при гидратации и пока
 * считается отпечаток почты — false.
 */
export function usePolnyyDostup(): boolean {
  const naProverke = useSyncExternalStore(bezPodpiski, proverka, () => false);
  const user = useSessionUser();
  const poTarifu = useTarifOtkryt();
  const email = user?.email.trim().toLowerCase() ?? '';
  const [otvet, setOtvet] = useState<{ email: string; ok: boolean } | null>(null);
  useEffect(() => {
    if (email === '' || proveneno.has(email)) return undefined;
    let alive = true;
    sha256(email)
      .then((hash) => {
        const ok = POLNYY_DOSTUP_SHA256.includes(hash);
        proveneno.set(email, ok);
        if (alive) setOtvet({ email, ok });
      })
      .catch(() => {
        /* Нет crypto.subtle (не https) — полного доступа нет. */
        proveneno.set(email, false);
      });
    return () => {
      alive = false;
    };
  }, [email]);
  if (naProverke || poTarifu) return true;
  if (email === '') return false;
  return proveneno.get(email) ?? (otvet?.email === email && otvet.ok);
}

/* ── Пробные генерации ─────────────────────────────────────────── */

const KEY = 'generator:probnye';
const EVENT = 'budetege:probnye';

function potracheno(): Record<string, number> {
  const raw = storage.get<unknown>(KEY, {});
  return raw !== null && typeof raw === 'object' ? (raw as Record<string, number>) : {};
}

/** Сколько пробных генераций осталось в генераторе. */
export function probnyhOstalos(scope: string): number {
  const n = Number(potracheno()[scope] ?? 0);
  return Math.max(0, BESPLATNO.generatorProbnyh - (Number.isFinite(n) ? n : 0));
}

/**
 * Номер задания для статистики воронки: номер ЕГЭ, у «Собрать вариант» —
 * «variant», у базы — область как есть («baza-12»).
 */
export function nomerDlyaStatistiki(scope: string): string {
  return nomerDlyaPodpisi(scope);
}

/** Пробная генерация потрачена. */
export function potratitProbnuyu(scope: string): void {
  track('generation_trial_used', { nomer: nomerDlyaStatistiki(scope) });
  const vse = potracheno();
  storage.set(KEY, { ...vse, [scope]: Number(vse[scope] ?? 0) + 1 });
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void): () => void {
  const fromStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.endsWith(KEY)) onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', fromStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', fromStorage);
  };
}

/** Осталось пробных генераций; на сервере и при гидратации — null. */
export function useProbnyhOstalos(scope: string): number | null {
  return useSyncExternalStore(
    subscribe,
    () => probnyhOstalos(scope),
    () => null,
  );
}
