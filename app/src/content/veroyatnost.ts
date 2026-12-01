/**
 * Тексты страниц заданий №4 и №5 — теория вероятностей.
 *
 * Здесь только то, что читается глазами. Описаний теории, разборов и
 * рекламных фраз нет намеренно: их пишет автор, а пустое место
 * честнее придуманного текста.
 *
 * Названия разделов — «Вероятность: простая» и «Вероятность:
 * сложная» — по позициям заданий №4 и №5 в кодификаторе ФИПИ.
 */

import { OPORNYE } from './opornye';
import { TUTORS_TAIL, type RazdelTab, TUTORS_LABEL } from './vkladki';
import type { TutorMaterial } from './sections';
import { counted } from '@/lib/plural';
import { taskName } from './tasks';

import { assetUrl } from '@/lib/assetUrl';
import type { ShapkaArt } from '@/components/tasks/IllyustratsiyaShapki';
import { OPORNYE_4 } from '@/lib/veroyatnost/metody4';
import { METODY_5 } from '@/lib/veroyatnost/metody5';
import { nomerDvumya, nomerRazdela } from '@/content/struktura';
/* Вкладка раздела описывается общим типом: лента у всех заданий одна
   (components/tasks/RazdelTabs). Имя оставлено прежним, чтобы
   не править импорты по всему разделу. */
export type VeroyatnostTab = RazdelTab;

export interface VeroyatnostSection {
  /** Номер задания в экзамене, две цифры — как в банке заданий. */
  no: string;
  /** Часть адреса: /zadaniya/{slug}. */
  slug: string;
  /** Название темы: заголовок страницы. */
  title: string;
  /**
   * Короткое имя темы — для тренажёра и генератора. Там страница уже
   * внутри задания, и номер в подписи «Задание №4. …» повторял бы
   * сам себя. Нет поля — берётся полное название.
   */
  korotko?: string;
  /** Одна строка под заголовком. Про устройство раздела, не про предмет. */
  lead: string;
  /** Пометка уровня рядом с заголовком. Нет поля — бейджа нет (№5: профильный уровень без пометки). */
  badge?: string;
  /** Вкладки раздела по порядку — у №4 и №5 они одинаковые. */
  tabs: readonly VeroyatnostTab[];
  /**
   * Материалы вкладки «Для репетиторов»: заголовок, строка под ним и
   * карточки файлов. Вкладка — обычная страница раздела
   * (components/tasks/veroyatnost/Repetitory45).
   */
  tutors?: { title: string; lead: string; items: TutorMaterial[] };
  /**
   * Иллюстрация справа в шапке раздела. Декор: alt у неё пустой,
   * ничего, кроме настроения, она не сообщает. Нет поля — шапка
   * одноколоночная, и текст занимает всю ширину. У №5 своей картинки
   * пока нет, поэтому поле необязательное.
   */
  art?: ShapkaArt;
}

/**
 * Вкладки заданий №4 и №5 — одни и те же: О задании · Теория ·
 * Ключевые методы решения · Опорные задачи · Тренажёр · Генератор ·
 * Для репетиторов. Сам адрес раздела — это «О задании», теория живёт
 * на своём адресе. «Для репетиторов» — обычная вкладка со страницей,
 * а не меню в ленте. «Узнай метод» — режим тренажёра, а не вкладка.
 */
const TABS: readonly VeroyatnostTab[] = [
  { id: 'o-zadanii', label: 'О задании', tail: '', icon: 'sheet' },
  { id: 'teoriya', label: 'Теория', tail: 'teoriya/', icon: 'book' },
  { id: 'metody', label: 'Ключевые методы решения', tail: 'metody/', icon: 'bulb' },
  { id: 'opornye', label: OPORNYE.title, tail: OPORNYE.tail, icon: 'target' },
  { id: 'trenazher', label: 'Тренажёр', tail: 'trenazher/', icon: 'dumbbell' },
  { id: 'generator', label: 'Генератор', tail: 'generator/', icon: 'settings' },
  { id: 'repetitory', label: TUTORS_LABEL, tail: TUTORS_TAIL, icon: 'materials' },
];
const TABS_4 = TABS;
const TABS_5 = TABS;

/**
 * Короткое имя темы №4 — для тренажёра и генератора: там страница уже
 * внутри задания, и «Задание №4» в подписи повторяло бы само себя.
 * Берётся из списка заданий (content/tasks.ts): тем же словом тема
 * подписана в левом меню и на карточке банка.
 */
export const KOROTKO_4 = taskName('4');

/**
 * Заголовок раздела №4 — один на все вкладки: он живёт в шапке
 * раздела, а не в страницах, и по вкладкам не дублируется.
 */
export const ZAGOLOVOK_4 = `Задание №${nomerRazdela('veroyatnost')}. ${KOROTKO_4}`;

/** Короткое имя и заголовок темы №5 — устроены так же, как у №4. */
export const KOROTKO_5 = taskName('5');
export const ZAGOLOVOK_5 = `Задание №${nomerRazdela('slozhnaya-veroyatnost')}. ${KOROTKO_5}`;

/**
 * Подзаголовок раздела: число методов — то, что ученик видит в
 * тренажёре и на опорных задачах (у №4 семь разделов списка Б,
 * lib/veroyatnost/metody4.ts; у №5 десять методов автора).
 */
function podzagolovok(metodov: number): string {
  return `Одно задание — ${counted(metodov, 'метод', 'метода', 'методов')}. Ученик смотрит на условие, узнаёт структуру и берёт подходящий метод.`;
}
export const PODZAGOLOVOK_4 = podzagolovok(OPORNYE_4.length);
export const PODZAGOLOVOK_5 = podzagolovok(METODY_5.length);

export const VEROYATNOST: readonly VeroyatnostSection[] = [
  {
    no: nomerDvumya('veroyatnost'),
    slug: '4',
    title: ZAGOLOVOK_4,
    korotko: KOROTKO_4,
    lead: PODZAGOLOVOK_4,
    badge: 'Базовый уровень',
    tabs: TABS_4,
    art: {
      src: assetUrl('/images/zadanie-04/shapka-veroyatnost-prostaya.webp'),
      width: 900,
      height: 423,
    },
    /* Те же две карточки, что у задания №12. Файлы — сборник
       «Задание 4», который собирает scripts/build-pdf-4.mjs и кладёт
       в app/public по этим же путям (workflow «PDF 4»). Здесь стоят
       файлы для ученика, а не для учителя: меню открыто всем, кто
       зашёл на страницу темы, и ответы из него скачивались бы заодно;
       файлы учителя уезжают архивом со страницы запуска CI. */
    tutors: {
      title: 'Для репетиторов',
      lead: `Материалы для занятий по теме «${KOROTKO_4}».`,
      items: [
        {
          id: 'workbook',
          title: 'Рабочая тетрадь для репетиторов',
          lead: 'Задачи с заготовками рисунков и строкой для ответа',
          icon: 'doc',
          file: assetUrl('/materials/veroyatnost/teoriya-veroyatnostey-uchenik.pdf'),
        },
        {
          id: 'pdf',
          title: 'PDF-практикум',
          lead: 'Те же задания чёрно-белым — для принтера',
          icon: 'pdf',
          file: assetUrl('/materials/veroyatnost/teoriya-veroyatnostey-uchenik-chb.pdf'),
        },
        /* Печатная база тренажёра: все прототипы, варианты 1–10.
           Собирает scripts/build-pdf-4-baza.mjs (workflow «PDF 4 база»);
           файл учителя с решениями — только архивом CI. */
        {
          id: 'baza',
          title: `Печатная база задания ${nomerRazdela('veroyatnost')}`,
          lead: 'Все прототипы тренажёра, по десять вариантов, без рисунков — со строкой для ответа',
          icon: 'pdf',
          file: assetUrl('/materials/veroyatnost/teoriya-veroyatnostey-baza-uchenik.pdf'),
        },
      ],
    },
  },
  {
    no: nomerDvumya('slozhnaya-veroyatnost'),
    slug: '5',
    title: ZAGOLOVOK_5,
    korotko: KOROTKO_5,
    lead: PODZAGOLOVOK_5,
    /* Бейджа уровня нет: задание №5 — профильный уровень, и пометки
       «Базовый уровень» у него быть не должно. */
    tabs: TABS_5,
    /* Сборник «Задание 5»: scripts/build-pdf-5.mjs, workflow «PDF 5».
       Как и у №4, здесь только файлы для ученика. */
    tutors: {
      title: 'Для репетиторов',
      lead: `Материалы для занятий по теме «${KOROTKO_5}».`,
      items: [
        {
          id: 'workbook',
          title: 'Рабочая тетрадь для репетиторов',
          lead: 'Опорные задачи и прототипы с заготовками рисунков и строкой для ответа',
          icon: 'doc',
          file: assetUrl('/materials/slozhnaya-veroyatnost/veroyatnosti-sobytiy-uchenik.pdf'),
        },
        {
          id: 'pdf',
          title: 'PDF-практикум',
          lead: 'Те же задания чёрно-белым — для принтера',
          icon: 'pdf',
          file: assetUrl('/materials/slozhnaya-veroyatnost/veroyatnosti-sobytiy-uchenik-chb.pdf'),
        },
      ],
    },
  },
];

export function veroyatnostBySlug(slug: string): VeroyatnostSection | undefined {
  return VEROYATNOST.find((section) => section.slug === slug);
}

/**
 * Название вкладки по её id — для заголовка вкладки (H2) и заголовка
 * окна. Берётся из ленты вкладок раздела: второго списка названий
 * у страниц нет.
 */
export function vkladka(slug: string, id: string): string {
  const tab = veroyatnostBySlug(slug)?.tabs.find((t) => t.id === id);
  if (tab === undefined) {
    throw new Error(`Нет вкладки ${id} в разделе вероятности ${slug}`);
  }
  return tab.label;
}

/**
 * Имя темы для тренажёра и генератора: короткое, если оно задано.
 * Эти экраны живут внутри задания, и номер в подписи там лишний.
 */
export function veroyatnostFamily(slug: string): string {
  const section = veroyatnostBySlug(slug);
  return section === undefined ? '' : (section.korotko ?? section.title);
}

/**
 * Заголовок окна браузера: «Тема. Вкладка — задание №N — Будет на ЕГЭ».
 * Собирается здесь, чтобы название темы и номер не переписывались
 * руками в каждой из страниц.
 *
 * Номер задания приписывается, только если его нет в самом названии:
 * у №4 название начинается с «Задание №4», и повторять его дважды
 * в одной строке незачем.
 */
export function veroyatnostTitle(slug: string, tab: string): string {
  const section = veroyatnostBySlug(slug);
  if (section === undefined) {
    throw new Error(`Нет раздела вероятности ${slug}`);
  }
  /* Вид заголовка — тот же, что у zagolovokRazdela (lib/seo.ts): номер
     ЕГЭ и «ЕГЭ профиль» в начале, по нему строится описание страницы.
     lib/seo сюда не импортируем: этот файл собирает и проверка
     check-veroyatnost, у неё свой узкий набор модулей. */
  const kratko = slug === '4' ? KOROTKO_4 : KOROTKO_5;
  const chast = tab === '' || tab === 'О задании' ? '' : `. ${tab}`;
  return `Задание ${nomerRazdela(Number(slug))} ЕГЭ профиль: ${kratko}${chast} — Будет на ЕГЭ`;
}

/* ── Слова тренажёра (раздел 07 референса) ───────────────────────── */

/** Задание, у которого есть тренажёр по методам и «Узнай метод». */
export type Zadanie = 4 | 5;

/**
 * Режимы тренажёра — форматы внутри одного конфигуратора, как у
 * задания №12: три режима референса и «Узнай метод», где считать
 * ничего не нужно — только назвать метод по условию.
 */
export type Rezhim = 'practice' | 'mixed' | 'mistakes' | 'uznay';

export interface RezhimOpisanie {
  id: Rezhim;
  title: string;
  lead: string;
}

/** Режимы — подписи по макету тренажёра; четвёртый — «Узнай метод». */
export const REZHIMY: readonly RezhimOpisanie[] = [
  { id: 'practice', title: 'Отработка', lead: 'выбранные методы' },
  { id: 'mixed', title: 'Вперемешку', lead: 'все методы' },
  { id: 'mistakes', title: 'Повтор ошибок', lead: 'только ошибки' },
  { id: 'uznay', title: 'Узнай метод', lead: 'только условие: назови метод' },
];

/**
 * Слова конфигуратора тренировки заданий №4 и №5 — по макету
 * trenazher.png: три шага, закреплённая сводка справа, прогресс по
 * методам внизу. Числа в подписях приходят из банка и хранилища.
 */
export const TRENAZHER_SLOVA = {
  metody: {
    step: '1',
    title: 'Выбери методы',
    lead: 'Отметь, по каким методам хочешь решать задачи.',
    vBanke: (n: number): string => `В банке: ${counted(n, 'задача', 'задачи', 'задач')}`,
    vse: 'Выбрать все',
    vseLead: (n: number): string => `Все методы (${counted(n, 'задача', 'задачи', 'задач')})`,
    /** Подпись кружка прогресса на карточке для озвучки. */
    progress: 'решено верно',
  },
  rezhim: {
    step: '2',
    title: 'Режим',
    lead: 'Выбери, как тренироваться.',
    oshibok: (n: number): string => counted(n, 'задача', 'задачи', 'задач'),
    netOshibok: 'ошибок пока нет',
    novoe: 'Новое',
  },
  skolko: {
    step: '3',
    title: 'Сколько задач',
    lead: 'Выбери количество задач.',
    all: 'Все',
  },
  svodka: {
    title: 'Выбранная тренировка',
    metody: (n: number): string => `Выбраны методы (${n})`,
    vseMetody: 'Все методы',
    ubrat: 'Убрать метод',
    rezhim: 'Режим',
    skolko: 'Количество задач',
    podskazki: 'Показывать подсказки',
    start: 'Начать тренировку',
    minut: (n: number): string => `≈ ${counted(n, 'минута', 'минуты', 'минут')}`,
  },
  progress: {
    title: 'Мой прогресс по методам',
    lead: 'Доля верно решённых задач в тренажёре.',
    leadUznay: 'Доля верно узнанных методов в режиме «Узнай метод».',
    trenazher: 'Тренажёр',
    uznay: 'Узнай метод',
    ring: 'решено верно',
    ringUznay: 'узнано верно',
    pusto: 'Пока ни одной закрытой задачи',
    sbros: 'Сбросить прогресс',
  },
} as const;

/**
 * Ярлыки к конфигуратору — как у задания №12: адрес /trenazher/{id}/
 * открывает ту же вкладку с уже выбранным методом или режимом.
 */
export const YARLYKI_REZHIMOV: readonly { id: string; title: string; mode: Rezhim }[] = [
  { id: 'mixed', title: 'Вперемешку', mode: 'mixed' },
  { id: 'uznay-metod', title: 'Узнай метод', mode: 'uznay' },
];

/** Слова тренажёра одного задания: общие, кроме номера задания. */
export function trenazherSlova(zadanie: Zadanie) {
  return {
    zhdem: 'Собираем подход…',
    schet: (i: number, n: number): string => `Задача ${i} из ${n}`,
    istochnik: `Прототип задания ${zadanie}`,
    dalshe: 'Следующая',
    zavershit: 'Завершить подход',
    progress: {
      title: 'Прогресс тренажёра',
      lead: 'Считается отдельно по каждому методу: верных ответов из закрытых задач.',
      ring: 'решено верно',
      pusto: 'Пока ни одной закрытой задачи',
      sbros: 'Сбросить прогресс',
    },
  } as const;
}

/* ── Слова режима «Узнай метод» ──────────────────────────────────── */

export function uznaySlova(zadanie: Zadanie) {
  return {
    vopros: 'Каким методом решается задача?',
    verno: 'Верно',
    neverno: 'Неверно',
    pravilnyy: 'Правильный метод:',
    priznaki: 'Признаки в условии:',
    kakVidno: 'Как это было видно:',
    istochnik: { prototip: `Прототип задания ${zadanie}`, opornaya: 'Опорная задача' },
    progress: {
      title: 'Прогресс «Узнай метод»',
      lead: 'Считается отдельно от решённых задач: узнано верно из показанных, по каждому методу.',
      ring: 'узнано верно',
      pusto: 'Пока ни одной задачи',
      sbros: 'Сбросить прогресс',
    },
  } as const;
}

/* ── Слова подготовительных задач ────────────────────────────────── */

/**
 * Вкладка опорных задач устроена как у задания №12: лента блоков
 * сверху, страница блока с рядом кружков и одной задачей на экране.
 * Слова общие для №4 и №5 — разница только в числе блоков и задач,
 * а его даёт банк.
 */
export const PODGOTOVKA_SLOVA = {
  title: OPORNYE.title,
  lead: 'Блоки идут по порядку: каждый следующий опирается на предыдущий.',
  /** Подзаголовок №5: там блоки — методы. */
  leadPoMetodam:
    'Блоки идут по методам из «Ключевых методов решения»: в каждом десять задач, от простой к сложной.',
  allLabel: 'Все блоки',
  /** Строка над рядом кружков. */
  schet: (nomer: number, vsego: number): string => `Задача ${nomer} из ${vsego}`,
  ryad: 'Задачи блока',
  verno: 'верных',
  neverno: 'неверных',
  dalshe: 'Следующая задача →',
  dalsheNereshennaya: 'Следующая нерешённая →',
  kSpisku: 'К списку блоков →',
  /** Подпись под карточкой блока в списке. */
  zadach: (vsego: number): string => counted(vsego, 'задача', 'задачи', 'задач'),
  /** Строка «12 из 30 задач» над общей полосой. */
  izVsego: (resheno: number, vsego: number): string =>
    `${resheno} из ${counted(vsego, 'задача', 'задач', 'задач')}`,
} as const;

/**
 * Слова дорожки блоков задания №4 — вкладка «Опорные задачи» по
 * макету: шаги конспекта один за другим, карточка блока с кнопкой
 * и превью с примером задачи, внизу подсказка про тренажёр.
 */
export const DOROZHKA_SLOVA = {
  lead: 'Идём шаг за шагом: каждый блок — 10 задач на один приём.',
  tyZdes: 'Ты здесь',
  proydeno: (vsego: number): string => `Пройдено ${vsego}/${vsego}`,
  schet: (resheno: number, vsego: number): string => `${resheno}/${vsego}`,
  knopka: { povtorit: 'Повторить', prodolzhit: 'Продолжить', nachat: 'Начать' },
  /** Подпись превью для озвучки: что это за текст справа. */
  preview: 'Пример задачи блока',
  podskazka: {
    title: 'Прошёл все блоки?',
    text: 'Переходи в Тренажёр — там задачи всех методов вперемешку.',
    knopka: 'В тренажёр',
  },
} as const;

/* ── Слова листа для печати: вкладка «Генератор» ─────────────────── */

/**
 * Слова листа одного задания: название, колонтитул и заголовки
 * разделов файла с ответами. Экран генератора — тот же, что у задания
 * №12; шапка и подвал листа общие для всей платформы и берутся из
 * content/sheet12.js: там подпись курса и соцсети, а не слова про
 * линейную функцию.
 */
export interface ListSlova {
  title: { chip: string; text: string };
  runner: string;
  otvety: { title: string; note: string };
  resheniya: { title: string; note: (resheno: number, vsego: number) => string };
}

const RESHENIYA = {
  title: 'Краткие решения',
  note: (resheno: number, vsego: number): string =>
    `формулы разбора из банка, ${resheno} задач из ${vsego}`,
};

export const LIST_4: ListSlova = {
  title: { chip: `Задание ${nomerRazdela('veroyatnost')}`, text: KOROTKO_4 },
  runner: `Задание ${nomerRazdela('veroyatnost')} · ${KOROTKO_4}`,
  otvety: { title: 'Ответы', note: 'по блокам, сквозная нумерация' },
  resheniya: RESHENIYA,
};

export const LIST_5: ListSlova = {
  title: { chip: `Задание ${nomerRazdela('slozhnaya-veroyatnost')}`, text: KOROTKO_5 },
  runner: `Задание ${nomerRazdela('slozhnaya-veroyatnost')} · ${KOROTKO_5}`,
  otvety: { title: 'Ответы', note: 'по типам задач, сквозная нумерация' },
  resheniya: RESHENIYA,
};

/**
 * Слова листа по номеру задания. Страница печати — клиентский
 * компонент, а в словах есть функция подписи «Кратких решений»:
 * с сервера такой объект не передать, поэтому компонент получает
 * номер задания и выбирает слова сам.
 */
export function listSlova(zadanie: Zadanie): ListSlova {
  return zadanie === 4 ? LIST_4 : LIST_5;
}
