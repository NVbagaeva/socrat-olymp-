/**
 * ОГЭ, задания 1–5, сюжет «Тарифы»: модель условия.
 *
 * Условие ФИПИ: рисунок с расходом минут исходящих вызовов и гигабайт
 * мобильного интернета по месяцам года, тариф абонента (абонентская
 * плата, пакеты, цены сверх пакета) и SMS за год. Сайт хранит ровно эти
 * данные: по ним рисуется график (components/oge/tarify) и считаются
 * все ответы (raschet.ts), поэтому рисунок и ответ разойтись не могут.
 *
 * Гигабайты в данных — десятичные (2,75), но считаются в сотых долях
 * гигабайта (raschet.ts → sotye): так 3,75 − 3 не даёт 0,7500000001.
 */

import type { Klyuch } from '@/lib/otvet/tipy';

/** Тариф мобильной связи: абонентская плата, пакеты и цены сверх них. */
export interface Tarif {
  /** «Стандартный» — без кавычек. */
  nazvanie: string;
  /** Абонентская плата, руб. в месяц. */
  abonplata: number;
  /** Пакет исходящих вызовов, минут в месяц. */
  minuty: number;
  /** Пакет мобильного интернета, ГБ в месяц. */
  gb: number;
  /** Пакет SMS в месяц. */
  sms: number;
  /** Исходящие вызовы сверх пакета, руб./мин. */
  tsenaMinuty: number;
  /** Интернет сверх пакета продаётся пакетами: tsenaPaketa руб. за paket ГБ. */
  tsenaPaketa: number;
  paket: number;
  /** SMS сверх пакета, руб./шт. */
  tsenaSms: number;
}

/** Шкала оси графика: от 0 до 8 · shag, линии сетки — через shag / 2. */
export interface Shkala {
  shag: number;
}

/**
 * Сюжет — один рисунок с тарифом: как планировка у «Квартиры». Вопросы
 * к нему собирает генератор (zadachi.ts).
 */
export interface Syuzhet {
  id: string;
  /** Короткое имя для переключателя тренажёра: «Как у ФИПИ», «Студент». */
  imya: string;
  /** Год расхода на рисунке: 2019 у ФИПИ. */
  god: number;
  tarif: Tarif;
  /** Минуты исходящих вызовов по месяцам, январь — первый. */
  minuty: readonly number[];
  /** Трафик мобильного интернета, ГБ, по месяцам. */
  gb: readonly number[];
  /** SMS за весь год: меньше пакета одного месяца — за SMS не платят. */
  smsZaGod: number;
  shkalaMinut: Shkala;
  shkalaGb: Shkala;
  /**
   * Новый тариф задания 5 («перейдёт ли абонент»): пакеты и цены. Его
   * абонентскую плату выбирает генератор — так выходит то «перейдёт»,
   * то «останется».
   */
  novyy: Omit<Tarif, 'nazvanie' | 'abonplata'>;
}

/** Кусок вопроса по порядку: абзац, таблица условия, таблица для ответа. */
export type Blok =
  | { tip: 'tekst'; s: string }
  /**
   * Таблица условия. Строка из одной ячейки — подзаголовок на всю
   * ширину («В абонентскую плату включены пакеты:»), как у ФИПИ.
   */
  | {
      tip: 'tablica';
      kolonki?: readonly string[];
      stroki: readonly (readonly string[])[];
      /** Задание 1: вторая строка — пустые клетки для номеров месяцев. */
      zapolnit?: boolean;
    }
  /** Пустая таблица «А Б В Г» — куда вписать номера. */
  | { tip: 'bukvy'; bukvy: readonly string[] };

export type VidVoprosa =
  | 'mesyacy'
  | 'periody'
  | 'stoimost'
  | 'schet'
  | 'ekstremum'
  | 'procentMesyacy'
  | 'abonplata'
  | 'perekhod'
  | 'salony'
  | 'omega'
  | 'banki';

export interface Vopros {
  vid: VidVoprosa;
  /** Уточнение вида: 'gb', 'minuty', 'neMinuty', 'max-gb', 'rost'… — для проверки разнообразия. */
  podvid: string;
  /** Главный вопрос одной фразой — для списка в разметке страницы. */
  tekst: string;
  bloki: readonly Blok[];
  klyuch: Klyuch;
  /** Разбор по шагам: короткие фразы, выкладки набираются KaTeX. */
  reshenie: readonly string[];
}
