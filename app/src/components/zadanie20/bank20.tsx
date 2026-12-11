import { zadachiTrenazhera20 } from '@/content/teoriya20';
import { zadachaView20 } from './vid20';

/**
 * Задачи тренажёра №20 с вёрсткой. Собираются в браузере
 * (Trenazher20Lazy грузит модуль после открытия вкладки): набранные на
 * сервере, они весили в странице 8 МБ.
 */
export function sobratZadachi20() {
  return zadachiTrenazhera20().map(zadachaView20);
}
