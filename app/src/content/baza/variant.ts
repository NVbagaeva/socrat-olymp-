/**
 * Тексты варианта базы (/baza/variant/). Числа — из content/baza/shkala.ts.
 */

import { BAZA_FORMAT } from './shkala';

export const VARIANT_BAZY = {
  title: 'Вариант базы',
  description: `Вариант ЕГЭ по базовой математике: ${BAZA_FORMAT.zadaniy} задание с кратким ответом, ${BAZA_FORMAT.minut} минут, первичный балл и отметка от 2 до 5.`,
  lead: `${BAZA_FORMAT.zadaniy} задание с кратким ответом, ${BAZA_FORMAT.minut} минут. В конце — первичный балл и отметка от 2 до 5. Три листа: ученику, учителю и разбор.`,
  format: {
    title: 'Формат экзамена',
    rows: [
      ['Заданий', `${BAZA_FORMAT.zadaniy}, все с кратким ответом`],
      ['Баллы', `по ${BAZA_FORMAT.ball} за задание, максимум ${BAZA_FORMAT.max}`],
      ['Время', `${BAZA_FORMAT.minut} минут`],
      ['Результат', 'отметка по пятибалльной шкале'],
    ] as const,
  },
  shkala: {
    title: 'Перевод баллов в отметку',
    ball: 'Первичный балл',
    otmetka: 'Отметка',
  },
} as const;
