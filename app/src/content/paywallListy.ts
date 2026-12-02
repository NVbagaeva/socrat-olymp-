/**
 * Снимки листа учителя для окна тарифов в генераторе
 * (components/generator/GenZamok.tsx): настоящий лист этого задания,
 * снятый с собранного сайта. Собирает scripts/build-paywall-listy.mjs —
 * руками не править. Ключ — область генератора (номер хранения).
 */
export const LISTY_UCHITELYA: Readonly<Record<string, { w: number; h: number }>> = {};

/** Адрес снимка; нет снимка — null (окно покажет общий снимок трёх листов). */
export function listUchitelyaSrc(scope: string): string | null {
  return scope in LISTY_UCHITELYA ? `/images/paywall/list-uchitelya-${scope}.webp` : null;
}
