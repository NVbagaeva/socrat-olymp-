/**
 * Первые две минуты (этап 3 воронки, docs/pervye-minuty.md): мастер
 * «Соберите первый вариант» для учителя после регистрации и блок
 * «Что дальше» после первого собранного листа. Голос автора, без «мы».
 * Действий в «Что дальше» — не больше двух.
 */

import { VARIANT_HREF } from '@/content/variant';
import { AUTH_HREF } from '@/lib/auth/config';

/** Мастер учителя: /kabinet/pervyy-variant/. */
export const MASTER = {
  title: 'Соберите первый вариант',
  zagolovok: 'Соберите первый вариант',
  lid: 'Три вопроса — и лист готов. Ответы уже выбраны: можно просто нажимать «Дальше».',
  shag: (n: number, iz: number) => `Шаг ${n} из ${iz}`,
  dalshe: 'Дальше',
  nazad: 'Назад',
  sobrat: 'Собрать вариант',
  propustit: 'Пропустить — в кабинет',
  zadaniya: {
    vopros: 'Какие задания взять?',
    vse: (s: string, po: string) => `Вся первая часть: №${s}–${po}`,
    vseNote: 'Как на экзамене',
    nachalo: (s: string, po: string) => `Задания №${s}–${po}`,
    konec: (s: string, po: string) => `Задания №${s}–${po}`,
    polovinaNote: 'Половина варианта — на урок',
  },
  skolko: {
    vopros: 'Сколько вариантов?',
    varianty: [
      { n: 1, label: 'Один', note: 'Для себя или на весь класс' },
      { n: 2, label: 'Два', note: 'Соседи по парте не спишут' },
      { n: 4, label: 'Четыре', note: 'Каждому в ряду — свой' },
    ],
  },
  rabota: {
    vopros: 'Что это за работа?',
    vidy: [
      { id: 'ege', label: 'Вариант ЕГЭ', note: 'С инструкцией и бланком ответов' },
      { id: 'sr', label: 'Самостоятельная', note: 'Короткая инструкция, без бланка' },
      { id: 'dz', label: 'Домашняя', note: 'Название в шапке листа' },
    ],
    klass: 'Класс или группа (можно не писать)',
    klassPrimer: 'например, 11 «Б»',
  },
} as const;

/** Блок «Что дальше» после первого листа в «Собрать вариант». */
export const CHTO_DALSHE = {
  zagolovok: 'Лист готов. Что дальше?',
  pdf: 'Скачать лист ученика (PDF)',
  otvety: 'Лист учителя с ответами',
  vDz: 'Выдать классу как ДЗ',
  onlayn: 'Решать онлайн с таймером',
  registraciya: 'Зарегистрироваться — сохранять и выдавать ДЗ',
  gostyuNote: 'Аккаунт бесплатный: листы сохранятся, а ученики смогут решать на сайте.',
} as const;

/** Регистрация из «Собрать вариант»: после неё — обратно к листу. */
export const REGISTRACIYA_IZ_VARIANTA = `${AUTH_HREF.registraciya}&next=${encodeURIComponent(VARIANT_HREF)}`;

/** Ключ хранилища: «Что дальше» уже показывали в этом браузере. */
export const CHTO_DALSHE_POKAZAN = 'budetege:chto-dalshe:variant';
