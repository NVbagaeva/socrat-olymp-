/**
 * Тексты раздела задания №16 «Неравенства»: шапка, вкладки,
 * «О задании». Главы теории — content/teoriya16.ts.
 *
 * Задания раздела составляются заново: по образцу сторонних
 * задачников, но с изменёнными числами. Сами задачники в
 * репозиторий не кладутся (scripts/check-repo-files.mjs).
 */

import { OPORNYE } from './opornye';
import { taskName } from './tasks';
import type { RazdelTab } from './vkladki';
import { nomerDvumya, nomerRazdela } from './struktura';
import { zagolovokRazdela } from '@/lib/seo';

export const ZADANIE16 = {
  no: nomerDvumya('neravenstvo'),
  slug: '16',
  title: taskName('16'),
  lead: 'Решение различных видов неравенств и их систем. Использование метода интервалов.',
  badge: 'Профильный уровень',
  tabs: [
    { id: 'o-zadanii', label: 'О задании', tail: '', icon: 'sheet' },
    { id: 'teoriya', label: 'Теория', tail: 'teoriya/', icon: 'book' },
    { id: 'opornye', label: OPORNYE.title, tail: OPORNYE.tail, icon: 'target' },
    { id: 'trenazher', label: 'Тренажёр', tail: 'trenazher/', icon: 'dumbbell' },
    { id: 'generator', label: 'Генератор', tail: 'generator/', icon: 'settings' },
  ] as readonly RazdelTab[],
} as const;

/** Заголовок окна браузера: «Вкладка · Неравенство — Будет на ЕГЭ». */
export function zadanie16Title(tab: string): string {
  return zagolovokRazdela(16, ZADANIE16.title, tab);
}

export const PROGRESS_16 = {
  /** Ключ прочитанных глав теории в lib/theoryRead. */
  teoriyaKey: '16',
} as const;

/* ── Вкладка «О задании» ────────────────────────────────────────── */

export const O_ZADANII_16 = {
  title: `Задание ${nomerRazdela('neravenstvo')}. Неравенства`,
  lead: 'Развёрнутый ответ: решение записывается полностью, ответ — промежутками.',
  about:
    'В задании нужно решить неравенство и записать ответ множеством на числовой прямой. Главные инструменты — равносильные переходы и метод интервалов: им посвящены первые главы теории. Каждая глава устроена одинаково — теория, разбор опорных задач и тренировочная работа из десяти заданий с проверкой ответа.',
  plan: 'Главы теории',
  kTeorii: 'Открыть теорию',
} as const;

/** Вкладки, которые ещё не собраны: честное пустое состояние. */
export const ZAGLUSHKA_16 = {
  title: 'Вкладка готовится',
  text: 'Генератор неравенств появится после глав теории. Пока решайте тренировочные работы в теории и на вкладке «Тренажёр».',
  kTeorii: 'Перейти к теории',
} as const;

/* ── Вкладка «Тренажёр» ─────────────────────────────────────────── */

export const TRENAZHER_16 = {
  lead: 'Задания тренировочных работ всех глав теории. У каждого — проверка ответа, подсказка по главе и верный ответ.',
  note: 'Тренировка сохраняется: можно поставить на паузу и вернуться.',
  vse: 'Все главы',
  glava: 'Глава',
  pusto: 'В этой главе заданий пока нет.',
  pole: 'Ответ',
  polePodskazka: 'Например: (-∞; -2] ∪ (3; +∞)',
  proverit: 'Проверить',
  verno: 'Верно!',
  vernoText: 'Множество совпало с верным ответом.',
  neverno: 'Пока неверно — проверьте концы промежутков и скобки.',
  podskazka: 'Подсказка',
  pokazat: 'Показать ответ',
  otvet: 'Ответ:',
  kTeorii: 'Теория главы',
} as const;
