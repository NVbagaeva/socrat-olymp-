/**
 * Окно выбора заданий кабинета (components/dz2/VyborVKabinete.tsx): какую
 * страницу раздела профиля открыть. Отдельным модулем — lib/dz2/links.ts
 * берут кнопки «В домашку» на всех страницах, а данным разделов там не место.
 */

import { OPORNYE } from '@/content/opornye';
import { taskBase, type ExamTask } from '@/content/tasks';
import { VKLADKI_12 } from '@/content/vkladki';
import { href } from '@/lib/paths';

/**
 * Вкладки разделов (по коду адреса), устроенных не как остальные: опорных
 * задач у них нет (графики функций — VKLADKI_12, тренажёр по всем типам).
 */
const VKLADKI_BEZ_OPORNYH: Readonly<Record<string, readonly { id: string; tail: string }[]>> = {
  'grafiki-funkciy': VKLADKI_12,
};

/**
 * Опорные задачи раздела, а у раздела без них — тренажёр (там тоже
 * «В домашку»). Что адрес есть в сборке у каждого раздела, проверяет
 * scripts/check-links.mjs.
 */
export function dz2VyborHref(task: ExamTask): string {
  const svoi = task.kod === undefined ? undefined : VKLADKI_BEZ_OPORNYH[task.kod];
  if (svoi === undefined) return href(taskBase(task), OPORNYE.tail);
  const tail = svoi.find((v) => v.id === 'trenazher')?.tail ?? '';
  return href(taskBase(task), tail);
}
