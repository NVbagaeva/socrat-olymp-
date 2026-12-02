/**
 * Экран «Что делать первым» — сразу после регистрации
 * (/kabinet/pervye-shagi/, docs/registraciya.md). Три карточки, без
 * простыни текста. Голос — автора, от первого лица, без «мы».
 */

import { VARIANT_HREF, VARIANT_ONLAYN_HREF } from '@/content/variant';
import { tasksPage } from '@/content/tasks';
import { AUTH_HREF } from '@/lib/auth/config';
import { DZ2_HREF } from '@/lib/dz2/links';
import { KARTA_STRANICA } from '@/lib/kartaNazad';
import { href, ZADANIYA } from '@/lib/paths';

export interface Kartochka {
  id: string;
  nazvanie: string;
  tekst: string;
  knopka: string;
  href: string;
}

export const PERVYE_SHAGI = {
  title: 'Что делать первым',
  zagolovok: {
    tutor: 'Вы внутри. Вот три шага, с которых я бы начала',
    student: 'Ты внутри. Вот три шага, с которых я бы начала',
  },
  lid: {
    tutor: 'Каждый — пара минут. Начните с первого: дальше станет понятно, зачем остальные.',
    student: 'Каждый — пара минут. Начни с первого: дальше станет понятно, зачем остальные.',
  },
  vKabinet: 'Пропустить — в кабинет',
  shag: (n: number) => `Шаг ${n}`,
} as const;

/** Учитель: собрать вариант → выдать ДЗ → посмотреть лист учителя. */
export const KARTOCHKI_UCHITELYA = (dz2: boolean): readonly Kartochka[] => [
  {
    id: 'variant',
    nazvanie: 'Соберите вариант',
    tekst:
      'Выберите задания — генератор соберёт вариант со своими числами. Два одинаковых листа не выйдет.',
    knopka: 'Собрать вариант',
    href: VARIANT_HREF,
  },
  {
    id: 'dz',
    nazvanie: 'Выдайте ДЗ',
    tekst: 'Ученики решают на сайте, ответы проверяются сами, а вы видите, кто на чём споткнулся.',
    knopka: 'Выдать ДЗ',
    href: dz2 ? DZ2_HREF.vydat : AUTH_HREF.kabinet,
  },
  {
    id: 'list',
    nazvanie: 'Посмотрите лист учителя',
    tekst:
      'Ответы и пошаговые решения к каждому листу. Нажмите «Сгенерировать», затем вкладку «Учитель».',
    knopka: 'Открыть бесплатный генератор',
    href: href(ZADANIYA, '1', 'generator'),
  },
];

/** Ученик: карта → тренажёр → вариант онлайн. */
export const KARTOCHKI_UCHENIKA: readonly Kartochka[] = [
  {
    id: 'karta',
    nazvanie: 'Открой карту ЕГЭ',
    tekst: 'Все задания на одном экране: что уже получается, а где пока пусто.',
    knopka: 'Открыть карту',
    href: KARTA_STRANICA,
  },
  {
    id: 'trenazher',
    nazvanie: 'Реши пять задач',
    tekst: 'Выбери задание и начни тренажёр. Ошибся — подсказка спросит, а не выдаст ответ.',
    knopka: 'К заданиям',
    href: tasksPage.href,
  },
  {
    id: 'variant',
    nazvanie: 'Попробуй вариант',
    tekst: 'Целый вариант с таймером и баллами — чтобы понять, где ты сейчас.',
    knopka: 'Решить вариант',
    href: VARIANT_ONLAYN_HREF,
  },
];
