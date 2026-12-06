/**
 * Правило доступа доски к номеру банка (docs/math-lab/BANK-NA-DOSKE.md, п. 1):
 *   — полный доступ (тариф, аккаунт владельца) — всё;
 *   — бесплатные номера (BESPLATNO.generatorKody) и база — без
 *     ограничений: доска на уроке и есть демонстрация продукта;
 *   — остальные — замок и ссылка на тарифы. Пробную генерацию доска
 *     НЕ тратит: она одна на аккаунт, и сжигать её посреди живого
 *     урока — худшее место для замка. Пробная остаётся генератору.
 * Чистая функция: без React и хранилища (тесты — bank.test.ts).
 */
export type Dostup = 'otkryt' | 'zakryt';

export interface Usloviya {
  polnyy: boolean;
  /** generatorBezLimita(scope): бесплатный номер или база. */
  bezLimita: boolean;
}

export function dostupNomera(u: Usloviya): Dostup {
  return u.polnyy || u.bezLimita ? 'otkryt' : 'zakryt';
}

/** Можно ли получить новую задачу (вставить, заменить, «другие числа»). */
export const mozhnoNovuyu = (d: Dostup): boolean => d === 'otkryt';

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
