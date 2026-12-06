/**
 * Тексты раздела задания 19 ЕГЭ-2027 «Задачи на числа и их свойства»
 * (номер хранения 20, код chisla): шапка, вкладки, «О задании»,
 * подписи тренажёра, опорных и генератора. Главы теории —
 * content/teoriya20/.
 *
 * Тексты — от автора раздела («я»), к ученику — на «ты»
 * (docs/razdel-pravila.md). Номер задания — только через nomerRazdela.
 */

import { OPORNYE } from './opornye';
import { nomerDvumya, nomerRazdela } from './struktura';
import { taskName } from './tasks';
import type { Uroven20 } from './teoriya20/tipy';
import type { RazdelTab } from './vkladki';
import { zagolovokRazdela } from '@/lib/seo';
import { tekstyOpornyh } from './treningBanka';

const KOD = 'chisla';
const NO = nomerRazdela(KOD);

export const ZADANIE20 = {
  no: nomerDvumya(KOD),
  slug: '20',
  title: taskName('20'),
  lead: 'Задачи с пунктами а, б, в про натуральные числа: 12 методов, разборы с образцом оформления, тренажёр по пунктам и генератор вариантов.',
  badge: 'Профильный уровень',
  tabs: [
    { id: 'o-zadanii', label: 'О задании', tail: '', icon: 'sheet' },
    { id: 'teoriya', label: 'Теория', tail: 'teoriya/', icon: 'book' },
    { id: 'opornye', label: OPORNYE.title, tail: OPORNYE.tail, icon: 'target' },
    { id: 'trenazher', label: 'Тренажёр', tail: 'trenazher/', icon: 'dumbbell' },
    { id: 'generator', label: 'Генератор', tail: 'generator/', icon: 'settings' },
  ] as readonly RazdelTab[],
} as const;

/** Заголовок окна: «Задание 19 ЕГЭ профиль: Задачи на числа… . Вкладка — Будет на ЕГЭ». */
export function zadanie20Title(tab: string): string {
  return zagolovokRazdela(20, ZADANIE20.title, tab);
}

export const PROGRESS_20 = {
  /** Ключ прочитанных глав теории (lib/theoryRead). */
  teoriyaKey: '20',
} as const;

export const O_ZADANII_20 = {
  title: `Задание ${NO}. Задачи на числа и их свойства`,
  lead: 'Развёрнутый ответ, максимум — 4 балла. Три пункта: а, б, в.',
  about: [
    'В задании описана ситуация с натуральными числами: числа на доске, карточки, суммы, средние, делимость, расстановки. Дальше — три вопроса про эту ситуацию. Задание проверяет не формулы, а умение рассуждать: придумать подходящий пример, доказать, что чего-то быть не может, и найти наибольшее или наименьшее значение.',
    'В разделе я разбираю 12 методов. В каждой главе — идея простыми словами, признаки, по которым метод узнаётся в условии, разобранная задача с двумя слоями решения («Как догадаться» и «Как записать на экзамене») и типичные ошибки. Отдельная глава — о том, как оформить решение, чтобы эксперт поставил полный балл.',
  ],
  punktyTitle: 'Из чего состоят пункты',
  punkty: [
    {
      bukva: 'а',
      title: 'Пункт а — «Может ли…?»',
      text: 'Чаще всего ответ «да». Нужен конкретный пример и проверка того, что он подходит под все условия. Объяснять, как ты нашёл пример, не нужно.',
    },
    {
      bukva: 'б',
      title: 'Пункт б — снова «Может ли…?»',
      text: 'Чаще ответ «нет». Нужно доказательство: предположить, что может, и прийти к противоречию. Фраза «не получилось подобрать» доказательством не считается.',
    },
    {
      bukva: 'в',
      title: 'Пункт в — «Найдите наибольшее (наименьшее)…»',
      text: 'Самый трудный. Решение из двух частей: оценка (больше нельзя) и пример (столько можно). Без любой из частей пункт не засчитают.',
    },
  ],
  kriteriiTitle: 'Сколько баллов за что',
  kriteriiLead:
    'Критерии оценивания — по демоверсии ЕГЭ-2027 (ФИПИ). Баллы ставятся за обоснованные ответы: верный ответ без объяснения не засчитывается.',
  plan: 'Главы теории',
  kTeorii: 'Открыть теорию',
  kTrenazheru: 'Решать в тренажёре',
} as const;

export const BLOKI_20 = {
  teoriya: 'Теория',
  razbor: 'Разбор',
  zadachi: (n: number) => `Задачи главы (${n})`,
  ideya: 'Идея простыми словами',
  uznat: 'Как узнать метод по условию',
  oshibki: 'Типичные ошибки',
  neverno: 'Так пишут',
  pochemu: 'Почему не засчитают',
  verno: 'Как надо',
  metod: (n: number) => `Метод ${n}`,
  metody: 'Методы',
  zagotovka: 'Заготовка для всех пунктов',
  dogadatsya: 'Как догадаться',
  zapis: 'Как записать на экзамене',
  otvet: 'Ответ',
  uslovie: 'Условие',
} as const;

export const UROVNI_20: Record<Uroven20, string> = {
  razminka: 'Разминка',
  ege: 'Уровень ЕГЭ',
  povyshennyy: 'Повышенный',
};

/** Подписи задачи а-б-в: проверка по пунктам, подсказки, оформление. */
export const ZADACHA_20 = {
  punkt: (b: string) => `Пункт ${b})`,
  da: 'Да',
  net: 'Нет',
  chislo: 'Ответ',
  polePodskazka: 'Число или дробь: 14, 33/70',
  proverit: 'Проверить',
  verno: 'Верно!',
  neverno: 'Пока неверно. Попробуй ещё раз или возьми подсказку.',
  neRazobral: 'Не понимаю запись: введи целое число или дробь через косую черту.',
  nabor: 'В этом пункте ответ — список. Реши на бумаге и сверь с ответом.',
  sverit: 'Показать ответ',
  podskazka: 'Подсказка',
  eshchePodskazka: 'Следующий вопрос',
  podskazkaTitle: (i: number, n: number) => `Вопрос себе ${i} из ${n}`,
  oformit: 'Как это оформить',
  skrytOformit: 'Скрыть оформление',
  sdatsya: 'Показать решение',
  reshenoBall: 'Пункт решён',
  plashka: '4 балла',
} as const;

export const TRENAZHER_20 = {
  title: 'Тренажёр',
  lead: 'Задача целиком: ответ на каждый пункт проверяется отдельно. Застрял — возьми подсказку: это вопрос, который стоит задать себе. После решения открой «Как это оформить» и сравни со своей записью.',
  metody: 'Методы',
  vseMetody: 'Все методы',
  uroven: 'Уровень',
  vseUrovni: 'Все уровни',
  naydeno: (n: number) => `Задач: ${n}`,
  nachat: 'Начать',
  pusto: 'Под этот выбор задач нет — сними часть фильтров.',
  zadacha: (i: number, n: number) => `Задача ${i} из ${n}`,
  dalee: 'Следующая задача',
  nazad: 'Предыдущая',
  kSpisku: 'Сменить выбор',
  resheno: (a: number, b: number) => `Решено пунктов: ${a} из ${b}`,
  zadanie: `Задание ${NO}`,
} as const;

export const OPORNYE20 = (() => {
  const t = tekstyOpornyh(
    `Короткие задачи на одно умение: из этих умений складывается любая задача №${NO}. В каждом блоке десять задач — от простых к экзаменационным.`,
  );
  return {
    ...t,
    gde: 'Где пригодится',
    piPodskazka: 'Ответ здесь — целое число или конечная десятичная дробь.',
  };
})();

/** Навыки — группы блоков опорных задач на вкладке. */
export const NAVYKI20 = [
  {
    id: 'primery',
    nazvanie: 'Пример и оценка',
    lead: 'Подобрать пример под условие и довести оценку до точного ответа.',
    ton: 'blue',
    bloki: [
      { slug: 'primer', znak: '\\exists' },
      { slug: 'ocenka-primer', znak: '\\le' },
      { slug: 'celye-granicy', znak: '>' },
    ],
  },
  {
    id: 'summy',
    nazvanie: 'Суммы и средние',
    lead: 'Наименьшая сумма различных чисел, среднее арифметическое, целая часть.',
    ton: 'orange',
    bloki: [
      { slug: 'summa-razlichnyh', znak: '\\Sigma' },
      { slug: 'srednee', znak: '\\bar x' },
      { slug: 'celaya-chast', znak: '\\tfrac{a}{b}' },
    ],
  },
  {
    id: 'delimost',
    nazvanie: 'Делимость',
    lead: 'Чётность, остатки, признаки делимости, простые множители, числа на круге.',
    ton: 'green',
    bloki: [
      { slug: 'chetnost-ostatki', znak: '\\bmod' },
      { slug: 'delimost-cifry', znak: '\\vdots' },
      { slug: 'prostye-mnozhiteli', znak: 'p^k' },
      { slug: 'sosedi-na-kruge', znak: '\\circ' },
    ],
  },
] as const;

/** Генератор: слова конфига. */
export const GENERATOR20_TEXTS = {
  section: `№${NO} · Числа и их свойства`,
  sheet: {
    chip: `Задание ${NO}`,
    title: 'Задачи на числа и их свойства',
    course: 'Профильная математика',
    teacher: 'Багаева Н.В.',
  },
};

/** Слова печатного листа. */
export const SHEET_20 = {
  head: {
    course: 'Профильная математика',
    author: 'Багаева Н.В.',
    motto: 'Больше, чем подготовка',
  },
  title: {
    chip: `Задание ${NO}`,
    text: 'Задачи на числа и их свойства',
    subtitle: 'Задачи с развёрнутым ответом',
  },
  runner: `Задание ${NO} · Числа и их свойства`,
  resheniya: 'Решения',
  vse: 'Листы ученика и учителя',
  ball: '4 балла',
  pechat: 'Скачать PDF / Печать',
  pechatLead: 'В окне печати выберите «Сохранить как PDF», чтобы получить файл.',
  foot: {
    course: 'Профильная математика',
    social: [
      { icon: 'telegram', label: 't.me/budet_na_ege_math', href: 'https://t.me/budet_na_ege_math' },
      {
        icon: 'youtube',
        label: 'youtube.com/@math_princess',
        href: 'https://youtube.com/@math_princess',
      },
    ],
    rights:
      'Материалы платформы "Будет на ЕГЭ". Авторские материалы Багаевой Н.В. ' +
      'Распространение без разрешения автора запрещено.',
  },
} as const;

/** Онлайн-решение набора из генератора. */
export const NABOR_20 = {
  title: 'Решать онлайн',
  lead: `Задачи №${NO} из генератора. Решай на бумаге, ответы на пункты вписывай в поля и сверяй. Потом открой решение и критерии и поставь себе балл.`,
  foto: 'Фото решения и проверка учителем появятся, когда на сайте заработает хранилище фото. Пока балл ставишь ты сам по критериям — так же, как во второй части онлайн-вариантов.',
  pusto: 'В адресе нет набора задач. Собери набор в генераторе и нажми «Решать онлайн».',
  kGeneratoru: 'Открыть генератор',
} as const;
