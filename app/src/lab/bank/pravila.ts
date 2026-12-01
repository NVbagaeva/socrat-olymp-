/**
 * Правило доступа доски к номеру банка — то же, что у генератора
 * (components/generator/Generator.tsx, lib/tarify/dostup.ts):
 *   — полный доступ (тариф, аккаунт владельца) — всё;
 *   — база — открыта целиком;
 *   — открытые без тарифа номера — одна пробная (вставка задачи с
 *     доски тратит её, как первый лист в генераторе);
 *   — остальные — закрыты: видны с замком и ведут на тарифы.
 * Чистая функция: без React и хранилища (тесты — bank.test.ts).
 */
export type Dostup = 'otkryt' | 'probnaya' | 'potrachena' | 'zakryt';

export interface Usloviya {
  polnyy: boolean;
  /** generatorBezLimita(scope) */
  bezLimita: boolean;
  /** generatorOtkryt(scope) */
  otkrytBezTarifa: boolean;
  /** Пробных осталось (useProbnyhOstalos); null — ещё не знаем. */
  probnyh: number | null;
}

export function dostupNomera(u: Usloviya): Dostup {
  if (u.polnyy || u.bezLimita) return 'otkryt';
  if (!u.otkrytBezTarifa) return 'zakryt';
  return (u.probnyh ?? 0) > 0 ? 'probnaya' : 'potrachena';
}

/** Можно ли получить новую задачу (вставить, заменить, «другие числа»). */
export const mozhnoNovuyu = (d: Dostup): boolean => d === 'otkryt' || d === 'probnaya';

/**
 * Кто открывает ответ, решение и подсказку: учитель — ведущий комнаты;
 * без совместной работы — сам владелец доски.
 */
export function uchitel(vKomnate: boolean, vedushchiy: boolean): boolean {
  return !vKomnate || vedushchiy;
}

/** Поля задачи, которые меняет только учитель. */
export const POLYA_UCHITELYA = ['otvet', 'shagov', 'podskazka'] as const;

/**
 * Изменение задачи от участника, который не ведущий: поля учителя
 * остаются как у нас (ученик не откроет ответ даже подделанным
 * сообщением). Новая задача от ученика — с закрытым ответом.
 */
export function ohranitPolyaUchitelya<P extends object>(chuzhie: P, svoi: P | undefined): P {
  const out = { ...chuzhie } as Record<string, unknown>;
  const s = svoi as Record<string, unknown> | undefined;
  for (const k of POLYA_UCHITELYA) {
    if (s === undefined) out[k] = k === 'shagov' ? 0 : false;
    else out[k] = s[k];
  }
  return out as P;
}
