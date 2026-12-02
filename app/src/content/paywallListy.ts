/**
 * Снимки листа учителя для окна тарифов в генераторе
 * (components/generator/GenZamok.tsx): настоящий лист этого задания,
 * снятый с собранного сайта. Собирает scripts/build-paywall-listy.mjs —
 * руками не править. Ключ — область генератора (номер хранения).
 */
export const LISTY_UCHITELYA: Readonly<Record<string, { w: number; h: number }>> = {
  '2': { w: 720, h: 1100 },
  '5': { w: 720, h: 1100 },
  '7': { w: 720, h: 1100 },
  '8': { w: 720, h: 1100 },
  '9': { w: 720, h: 1100 },
  '10': { w: 720, h: 1100 },
  '12': { w: 720, h: 1100 },
  '13': { w: 720, h: 1100 },
  '14': { w: 720, h: 1100 },
  '18': { w: 720, h: 1100 },
  '21': { w: 720, h: 1100 },
};

/** Адрес снимка; нет снимка — null (окно покажет общий снимок трёх листов). */
export function listUchitelyaSrc(scope: string): string | null {
  return scope in LISTY_UCHITELYA ? `/images/paywall/list-uchitelya-${scope}.webp` : null;
}
