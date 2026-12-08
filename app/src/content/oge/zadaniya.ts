/**
 * Раздел ОГЭ 2027: структура экзамена и что из неё уже готово.
 *
 * ОГЭ — отдельный экзамен, а не уровень ЕГЭ: у него свой список
 * заданий, свои варианты и свои адреса (/oge/, lib/paths.ts → OGE).
 * Задания 1–5 — один блок с общим сюжетом (план квартиры, листы бумаги…),
 * поэтому в списке это одна карточка.
 *
 * Адрес задания — по коду (`kod`), номер в адрес не пишется: номера
 * меняются вместе со структурой экзамена, код — нет.
 *
 * gotovo: false — карточка видна как «скоро», но ссылкой не становится:
 * ни одна кнопка раздела не ведёт в заглушку (CLAUDE.md).
 */

import { ogeHref, OGE_TAIL } from '@/lib/paths';

export const OGE_GOD = 2027;

export interface OgeZadanie {
  /** Номер в КИМ: «1–5» для блока, иначе число. */
  nomer: string;
  /** Код раздела — часть адреса. */
  kod: string;
  nazvanie: string;
  /** Чему учит, одной строкой. */
  opisanie: string;
  chast: 1 | 2;
  gotovo: boolean;
}

export const OGE_ZADANIYA: readonly OgeZadanie[] = [
  {
    nomer: '1–5',
    kod: 'prakticheskie-zadachi',
    nazvanie: 'Практические задачи',
    opisanie: 'План квартиры, листы бумаги, участок, тарифы — пять вопросов на один сюжет',
    chast: 1,
    gotovo: true,
  },
  { nomer: '6', kod: 'vychisleniya', nazvanie: 'Вычисления', opisanie: 'Дроби, десятичные и обыкновенные', chast: 1, gotovo: false },
  { nomer: '7', kod: 'chislovaya-pryamaya', nazvanie: 'Числа на прямой', opisanie: 'Сравнение и расположение чисел', chast: 1, gotovo: false },
  { nomer: '8', kod: 'stepeni-i-korni', nazvanie: 'Степени и корни', opisanie: 'Значение выражения с корнями и степенями', chast: 1, gotovo: false },
  { nomer: '9', kod: 'uravneniya', nazvanie: 'Уравнения', opisanie: 'Линейные, квадратные, дробные', chast: 1, gotovo: false },
  { nomer: '10', kod: 'veroyatnost', nazvanie: 'Вероятность', opisanie: 'Классическая вероятность', chast: 1, gotovo: false },
  { nomer: '11', kod: 'grafiki-funkciy', nazvanie: 'Графики функций', opisanie: 'Соответствие графиков и формул', chast: 1, gotovo: false },
  { nomer: '12', kod: 'raschety-po-formulam', nazvanie: 'Расчёты по формулам', opisanie: 'Подставить и посчитать', chast: 1, gotovo: false },
  { nomer: '13', kod: 'neravenstva', nazvanie: 'Неравенства', opisanie: 'Неравенства и их системы', chast: 1, gotovo: false },
  { nomer: '14', kod: 'progressii', nazvanie: 'Прогрессии', opisanie: 'Арифметическая и геометрическая в задачах', chast: 1, gotovo: false },
  { nomer: '15', kod: 'treugolniki', nazvanie: 'Треугольники', opisanie: 'Углы, стороны, площади', chast: 1, gotovo: false },
  { nomer: '16', kod: 'okruzhnost', nazvanie: 'Окружность', opisanie: 'Вписанные и описанные', chast: 1, gotovo: false },
  { nomer: '17', kod: 'chetyrekhugolniki', nazvanie: 'Четырёхугольники', opisanie: 'Параллелограмм, ромб, трапеция', chast: 1, gotovo: false },
  { nomer: '18', kod: 'kletchataya-bumaga', nazvanie: 'Фигуры на клетках', opisanie: 'Площади и длины по рисунку', chast: 1, gotovo: false },
  { nomer: '19', kod: 'utverzhdeniya', nazvanie: 'Верные утверждения', opisanie: 'Анализ геометрических высказываний', chast: 1, gotovo: false },
  { nomer: '20', kod: 'algebra', nazvanie: 'Уравнения и неравенства', opisanie: 'Развёрнутое решение', chast: 2, gotovo: false },
  { nomer: '21', kod: 'tekstovye-zadachi', nazvanie: 'Текстовые задачи', opisanie: 'Движение, работа, смеси', chast: 2, gotovo: false },
  { nomer: '22', kod: 'postroenie-grafikov', nazvanie: 'Графики с параметром', opisanie: 'Построить график и найти m', chast: 2, gotovo: false },
  { nomer: '23', kod: 'geometriya-vychislenie', nazvanie: 'Геометрия: вычисление', opisanie: 'Задача с обоснованием', chast: 2, gotovo: false },
  { nomer: '24', kod: 'geometriya-dokazatelstvo', nazvanie: 'Геометрия: доказательство', opisanie: 'Доказать утверждение', chast: 2, gotovo: false },
  { nomer: '25', kod: 'geometriya-povyshennaya', nazvanie: 'Геометрия повышенной сложности', opisanie: 'Самая трудная задача', chast: 2, gotovo: false },
];

/** Адрес страницы задания ОГЭ по коду. */
export function ogeZadanieHref(z: Pick<OgeZadanie, 'kod'>): string {
  return ogeHref(z.kod);
}

/** Сюжеты ФИПИ для заданий 1–5. */
export interface OgeSyuzhet {
  kod: string;
  nazvanie: string;
  opisanie: string;
  gotovo: boolean;
}

export const OGE_SYUZHETY: readonly OgeSyuzhet[] = [
  { kod: 'kvartira', nazvanie: 'Квартира', opisanie: 'План на клетках: помещения, площади, плитка, проценты', gotovo: false },
  { kod: 'listy-bumagi', nazvanie: 'Листы бумаги', opisanie: 'Форматы А0–А6: размеры, площади, отношения', gotovo: false },
  { kod: 'uchastok', nazvanie: 'Участок', opisanie: 'План дачного участка', gotovo: false },
  { kod: 'pechi', nazvanie: 'Печи для бани', opisanie: 'Выбор печи по объёму и цене', gotovo: false },
  { kod: 'shiny', nazvanie: 'Шины', opisanie: 'Маркировка и размеры колёс', gotovo: false },
  { kod: 'tarify', nazvanie: 'Тарифы', opisanie: 'Мобильная связь и интернет', gotovo: false },
  { kod: 'plan-mestnosti', nazvanie: 'План местности', opisanie: 'Деревни, дороги и маршруты', gotovo: false },
];

/** Тренировочные варианты ОГЭ 2027. */
export interface OgeVariant {
  nomer: string;
  istochnik: string;
  gotovo: boolean;
}

export const OGE_VARIANTY: readonly OgeVariant[] = [
  { nomer: '01', istochnik: 'ФИПИ', gotovo: false },
  { nomer: '02', istochnik: 'ФИПИ', gotovo: false },
];

export const OGE_VARIANTY_HREF = ogeHref(OGE_TAIL.varianty);
export const OGE_HREF = ogeHref();
