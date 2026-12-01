/**
 * Описания страниц (<meta name="description">) разделов банка из данных
 * раздела, а не одной строкой на весь сайт.
 *
 * Заголовок страницы раздела всегда собран lib/seo.ts → zagolovokRazdela:
 * «Задание 10 ЕГЭ профиль: Текстовые задачи. Теория — Будет на ЕГЭ».
 * Из него известны номер, тема и вкладка; к ним — лид раздела из
 * content/shapki.ts (что это за задание) и шаблон вкладки (что на
 * странице и что с ней делать). Вкладка, которой нет в шаблонах, —
 * тема блока опорных задач или схемы: описание говорит о ней.
 *
 * Страница подключает так: metadata = metaRazdela(zadanie10Title(…)).
 * Заголовок не того вида — описание не подставляется, страница
 * остаётся с общим (так видно, что её надо описать руками).
 */

import type { Metadata } from 'next';
import { SHAPKI } from '@/content/shapki';
import { nomerEge, nomerRazdela, RAZDELY, type RazdelKod } from '@/content/struktura';

const VID = /^Задание (\d+) ЕГЭ профиль: (.+?) — Будет на ЕГЭ$/;

/** Лид раздела по номеру ЕГЭ: «Углы, площади и окружности — …». */
function lidPoNomeru(nomer: number): string | null {
  /* Сначала по номеру на экзамене: у скрытого раздела номер хранения
     может совпасть с чужим номером ЕГЭ (случайные величины — 6). */
  const r =
    RAZDELY.find((x) => nomerEge(x.kod as RazdelKod) === nomer) ??
    RAZDELY.find((x) => nomerRazdela(x.kod as RazdelKod) === nomer);
  return r ? (SHAPKI[r.kod as RazdelKod]?.lead ?? null) : null;
}

const strochnaya = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

type Shablon = (n: number, tema: string, lid: string) => string;

/** Вкладки раздела: что на странице и что с ней сделать. */
const VKLADKI: Record<string, Shablon> = {
  '': (n, tema, lid) =>
    `Задание ${n} ЕГЭ по профильной математике — ${strochnaya(tema)}. ${lid} Формат, баллы и с чего начать.`,
  Теория: (n, tema, lid) =>
    `Теория к заданию ${n} ЕГЭ профиль: ${strochnaya(tema)}. ${lid} Формулы, приёмы и живые чертежи — читать бесплатно.`,
  'Опорные задачи': (n, tema) =>
    `Опорные задачи к заданию ${n} ЕГЭ — ${strochnaya(tema)}: главные приёмы темы на простых задачах, подсказка на каждом шаге. Решать онлайн.`,
  Тренажёр: (n, tema) =>
    `Тренажёр задания ${n} ЕГЭ профиль — ${strochnaya(tema)}: задачи с автопроверкой, при ошибке подсказка и вторая попытка. 10 задач в день бесплатно.`,
  Генератор: (n, tema) =>
    `Генератор задания ${n} ЕГЭ — ${strochnaya(tema)}: листы ученика и учителя с ответами и решениями, в каждом варианте свои числа. Печать в PDF.`,
  Карточки: (n, tema) =>
    `Карточки к заданию ${n} ЕГЭ — ${strochnaya(tema)}: формулы и факты для быстрой проверки теории. Повторять онлайн или распечатать к уроку.`,
  'Для репетиторов': (n, tema) =>
    `Задание ${n} ЕГЭ для репетитора и учителя — ${strochnaya(tema)}: готовые уроки, порядок задач и типичные ошибки учеников, листы для печати.`,
};

/** Вкладка не из шаблонов: тема блока опорных задач, схемы, главы. */
const BLOK: Shablon = (n, tema) =>
  `Задание ${n} ЕГЭ профиль, ${strochnaya(tema)}: разбор приёма и задачи с подсказкой на каждом шаге. Решать онлайн бесплатно.`;

/**
 * Описание страницы раздела по её заголовку; null — заголовок не того вида.
 * @param title «Задание 10 ЕГЭ профиль: Текстовые задачи. Теория — Будет на ЕГЭ»
 */
export function opisanieRazdela(title: string): string | null {
  const m = title.match(VID);
  if (m === null) return null;
  const n = Number(m[1]);
  const lid = lidPoNomeru(n);
  if (lid === null) return null;
  const ostatok = m[2]!;
  /* «Тема. [Уточнение. …] Вкладка»: вкладка — последняя часть, если она
     из шаблонов; уточнения (вид функции, блок) идут к теме через запятую. */
  const chasti = ostatok.split('. ');
  const tema = chasti[0]!;
  const posledn = chasti.length > 1 ? chasti[chasti.length - 1]! : '';
  const shablon = VKLADKI[posledn];
  if (shablon) {
    const utochnenie = chasti.slice(1, -1).map(strochnaya).join(', ');
    return shablon(n, utochnenie ? `${tema}, ${utochnenie}` : tema, lid);
  }
  if (chasti.length === 1) return VKLADKI['']!(n, tema, lid);
  return BLOK(n, `${tema}: ${chasti.slice(1).map(strochnaya).join(', ')}`, lid);
}

/** metadata страницы раздела: заголовок и описание из данных раздела. */
export function metaRazdela(title: string, extra: Metadata = {}): Metadata {
  const description = opisanieRazdela(title);
  return description === null ? { title, ...extra } : { title, description, ...extra };
}
