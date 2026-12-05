/**
 * Теория задания №16 «Неравенства» — главы по макету
 * docs/mockups/zadanie-16/teoriya.png.
 *
 * У главы три вкладки: «Теория» (пункты с карточками), «Разбор»
 * (опорные задачи с решением) и «Тренировочная работа» (десять
 * заданий с проверкой ответа). Номера пунктов («4.1», «4.2») не
 * пишутся руками — их считает punktyGlavy16 по порядку. Главы
 * «Скоро» — отдельными строками содержания с замком.
 *
 * Пока написаны только примеры с макета (главы 4 и 6); у остальных
 * пустой блок показывает «Готовится». Задания — свои или с
 * изменёнными числами; чужие пособия сюда не переносятся и в
 * репозиторий не кладутся.
 *
 * Формулы — только $…$ (KaTeX), выделение — **…**. Ответ — TeX-запись
 * множества через точку с запятой: «(-\infty;\,1)\cup(4;\,+\infty)»,
 * её же разбирает автопроверка (lib/zadanie16/otvet.ts).
 */

import { metodIntervalov16, type Chertezh16 } from '@/lib/zadanie16/chertezh';
import type { Yakor16 } from '@/lib/zadanie16/teoriya-yakorya';
import { DOP_RABOTY_16 } from './praktika16';

/**
 * Вид карточки: даёт метку с значком и цвет. Метку можно заменить
 * полем metka («Ещё пример»).
 */
export type Ton16 =
  'opredelenie' | 'vazhno' | 'vyvod' | 'primer' | 'oshibka' | 'ogranicheniya' | 'algoritm';

/** Половина сравнения «неверно / верно». */
export interface Variant16 {
  title: string;
  text?: string;
  chertezh?: Chertezh16;
  /** Ответ варианта: TeX-запись множества. */
  otvet?: string;
}

/** Карточка теории. */
export interface Kartochka16 {
  ton: Ton16;
  /**
   * Имя карточки для «Повторить теорию» из карточек по теории
   * (lib/zadanie16/teoriya-yakorya.ts): на странице это id «t16-<имя>».
   */
  yakor?: Yakor16;
  /** Своя подпись метки вместо стандартной. */
  metka?: string;
  title?: string;
  text?: string;
  /** Формула крупно, TeX без долларов. */
  tex?: string;
  /** Нумерованные шаги. */
  shagi?: string[];
  /** Числовая прямая, система или эскиз параболы. */
  chertezh?: Chertezh16;
  /** Строка под чертежом. */
  podpis?: string;
  /** Ответ: TeX-запись множества, выводится «Ответ: x ∈ …». */
  otvet?: string;
  /** Неверное решение рядом с верным. */
  sravnenie?: { neverno: Variant16; verno: Variant16 };
  /** Плитки «выражение → условие» (ограничения ОДЗ). */
  plitki?: { tex: string; text: string }[];
  /** Плашка-вывод внизу карточки. */
  itog?: string;
  /** Ширина на широком экране, из шести колонок; по умолчанию 2. */
  shirina?: 2 | 3 | 4 | 6;
}

/** Пункт теории главы: «4.1 Стандартный вид». */
export interface Punkt16 {
  id: string;
  title: string;
  kartochki: Kartochka16[];
}

/** Опорная задача вкладки «Разбор»: условие, решение по шагам, ответ. */
export interface Opornaya16 {
  id: string;
  uslovie: string;
  shagi: string[];
  chertezh?: Chertezh16;
  /** Ответ: TeX-запись множества. */
  otvet: string;
}

/** Задание тренировочной работы. */
export interface Zadanie16 {
  id: string;
  /** Условие: «Решите неравенство $x^2-5x+6<0$». */
  uslovie: string;
  /** Ответ: TeX-запись множества (lib/zadanie16/otvet.ts). */
  otvet: string;
}

/** Тренировочная работа: десять заданий. */
export interface Rabota16 {
  id: string;
  title: string;
  zadaniya: Zadanie16[];
}

export interface Glava16 {
  /** Идентификатор: якорь прокрутки и ключ «прочитано». */
  id: string;
  title: string;
  /** Глава ещё не открыта: в содержании замок, в теории — «Скоро». */
  skoro?: true;
  lead?: string;
  teoriya: Punkt16[];
  opornye: Opornaya16[];
  raboty: Rabota16[];
}

/** Как записывать ответ: строка над заданиями работы. */
export const PRIMER_OTVETA_16 =
  'Ответ записывайте промежутками через «;», например: $(-\\infty;\\,-2]\\cup(3;\\,+\\infty)$.';

/** Заданий в тренировочной работе. */
export const ZADANIY_V_RABOTE = 10;

export const BLOKI_16 = {
  /* Вкладки главы. «Разбор», а не «Опорные задачи»: так зовётся
     верхняя вкладка раздела. */
  teoriya: 'Теория',
  razbor: 'Разбор',
  rabota: `Тренировочная работа (${ZADANIY_V_RABOTE} заданий)`,
  gotovitsya: 'Готовится',
  gotovitsyaTeoriya: 'Карточки теории этого пункта ещё пишутся.',
  gotovitsyaRazbor: 'Разбор опорных задач появится вместе с теорией главы.',
  gotovitsyaRabota: (n: number) => `${n} заданий с проверкой ответа — готовятся.`,
  skoro: 'Скоро',
  skoroText: 'Глава в работе: появится после основных глав.',
  reshenie: 'Решение',
  otvet: 'Ответ',
  neverno: 'Неверно',
  verno: 'Верно',
  metki: {
    opredelenie: 'Определение',
    vazhno: 'Важно',
    vyvod: 'Вывод',
    primer: 'Пример',
    oshibka: 'Частая ошибка',
    ogranicheniya: 'Ограничения',
    algoritm: 'Алгоритм',
  } satisfies Record<Ton16, string>,
} as const;

const pusto = (id: string, title: string): Punkt16 => ({ id, title, kartochki: [] });
const rabota = (id: string, title = 'Работа 1'): Rabota16 => ({ id, title, zadaniya: [] });

/* ── Глава 4: метод интервалов (примеры с макета) ───────────── */

const STANDARTNYY_VID: Kartochka16[] = [
  {
    ton: 'opredelenie',
    yakor: 'opredelenie',
    shirina: 3,
    text: '**Метод интервалов** — способ решения неравенств, основанный на определении знака выражения на промежутках, на которые числовая прямая разбивается его нулями.',
  },
  {
    ton: 'vyvod',
    yakor: 'algoritm',
    shirina: 3,
    text: 'Чтобы решить неравенство $f(x)>0$ (или $f(x)<0$):',
    shagi: [
      '**Привести к стандартному виду:** справа $0$, слева произведение, разложенное на множители до конца.',
      'Найти нули множителей.',
      'Отметить нули на числовой прямой.',
      'Определить знак выражения на каждом промежутке.',
      'Записать ответ.',
    ],
  },
  {
    ton: 'oshibka',
    yakor: 'razlozhit',
    title: 'Не разложили до конца',
    text: 'Решим $(x-1)(x^2-6x+9)>0$. Квадратный трёхчлен — тоже произведение: $x^2-6x+9=(x-3)^2$.',
    shirina: 6,
    sravnenie: {
      neverno: {
        title: 'Знаки чередуются, не разложив',
        text: 'Нули $1$ и $3$, знаки «через один»: $+\\;-\\;+$.',
        chertezh: {
          vid: 'pryamaya',
          tochki: [
            { x: 1, tex: '1', zakrashena: false },
            { x: 3, tex: '3', zakrashena: false },
          ],
          znaki: ['+', '-', '+'],
          shtrikh: [
            { ot: -1, do: 0 },
            { ot: 1, do: 2 },
          ],
        },
        otvet: '(-\\infty;\\,1)\\cup(3;\\,+\\infty)',
      },
      verno: {
        title: 'Разложили до конца',
        text: '$(x-1)(x-3)^2>0$: нуль $3$ чётной кратности, знак через него не меняется.',
        chertezh: metodIntervalov16({
          korni: [
            { x: 1, tex: '1' },
            { x: 3, tex: '3', kratnost: 2 },
          ],
          sprava: '+',
          znak: '>',
        }),
        otvet: '(1;\\,3)\\cup(3;\\,+\\infty)',
      },
    },
  },
];

const ALGORITM_KRATNOST: Kartochka16[] = [
  {
    ton: 'vazhno',
    yakor: 'kratnost',
    text: 'Знак многочлена меняется только при переходе через его нули **нечётной кратности**. При переходе через нуль **чётной кратности** знак не меняется.',
    shirina: 2,
  },
  {
    ton: 'primer',
    yakor: 'primer-dva',
    title: 'Решить неравенство $(x-1)(x-4)>0$',
    shirina: 4,
    shagi: [
      'Находим нули: $x-1=0\\Rightarrow x=1$, $x-4=0\\Rightarrow x=4$.',
      'Отмечаем нули на числовой прямой — выколотыми: неравенство строгое — и определяем знак на каждом промежутке.',
      'Выбираем промежутки, где выражение положительно.',
    ],
    chertezh: metodIntervalov16({
      korni: [
        { x: 1, tex: '1' },
        { x: 4, tex: '4' },
      ],
      sprava: '+',
      znak: '>',
      dugi: true,
    }),
    otvet: '(-\\infty;\\,1)\\cup(4;\\,+\\infty)',
  },
  {
    ton: 'primer',
    yakor: 'primer-kratnost',
    title: 'Кратность нуля',
    shirina: 3,
    text: 'Решим $(x-3)(2x-6)>0$. Вынесем $2$ из второй скобки:',
    tex: '(x-3)(2x-6)>0\\;\\Longleftrightarrow\\;2(x-3)^2>0',
    chertezh: metodIntervalov16({
      korni: [{ x: 3, tex: '3', kratnost: 2 }],
      sprava: '+',
      znak: '>',
    }),
    podpis:
      'Нуль $x=3$ кратности $2$: в этой точке знак не меняется, справа и слева «$+$». Сама точка выколота: неравенство строгое.',
    otvet: '(-\\infty;\\,3)\\cup(3;\\,+\\infty)',
  },
  {
    ton: 'primer',
    yakor: 'parabola',
    metka: 'Ещё пример',
    title: '$(x-5)^2>0$',
    shirina: 3,
    chertezh: {
      vid: 'parabola',
      vetvi: 'vverh',
      oy: true,
      korni: [{ x: 5, tex: '5', zakrashena: false }],
      shtrikh: 'nad',
    },
    podpis:
      'Парабола $y=(x-5)^2$ касается оси $Ox$ в точке $5$: выражение положительно при всех $x$, кроме $x=5$.',
    otvet: '(-\\infty;\\,5)\\cup(5;\\,+\\infty)',
  },
];

/* ── Глава 6: системы (примеры с макета) ────────────────────── */

const SISTEMY: Kartochka16[] = [
  {
    ton: 'ogranicheniya',
    yakor: 'ogranicheniya',
    title: 'Откуда берутся ограничения',
    shirina: 3,
    text: 'При решении неравенства важно учитывать **область допустимых значений** (ОДЗ): ограничения возникают из условий, при которых выражение имеет смысл.',
    plitki: [
      { tex: '\\dfrac{1}{f(x)}', text: 'Знаменатель: $f(x)\\ne0$' },
      { tex: '\\sqrt{f(x)}', text: 'Под корнем: $f(x)\\ge0$' },
      { tex: '\\dfrac{1}{\\sqrt{f(x)}}', text: 'Корень в знаменателе: $f(x)>0$' },
      { tex: '\\log_a f(x)', text: 'Логарифм: $f(x)>0$, $a>0$, $a\\ne1$' },
      {
        tex: '\\operatorname{tg}x,\\ \\operatorname{ctg}x',
        text: '$\\operatorname{tg}x$: $x\\ne\\dfrac{\\pi}{2}+\\pi n$; $\\operatorname{ctg}x$: $x\\ne\\pi n$, $n\\in\\mathbb{Z}$',
      },
    ],
    itog: 'Условий несколько $\\Rightarrow$ решаем систему.',
  },
  {
    ton: 'algoritm',
    yakor: 'sistema',
    title: 'Алгоритм решения системы',
    shirina: 3,
    shagi: [
      'Решаем каждое неравенство отдельно.',
      'Изображаем решения на числовых прямых друг под другом.',
      'Находим пересечение всех решений.',
    ],
    chertezh: {
      vid: 'sistema',
      tochki: [
        { x: -3, tex: '-3' },
        { x: 0, tex: '0' },
        { x: 2, tex: '2' },
      ],
      ryady: [
        { tex: 'x>-3', mnozhestvo: '(-3;\\,+\\infty)' },
        { tex: 'x\\le2', mnozhestvo: '(-\\infty;\\,2]' },
        { tex: 'x\\ne0', mnozhestvo: '(-\\infty;\\,0)\\cup(0;\\,+\\infty)' },
      ],
    },
    otvet: '(-3;\\,0)\\cup(0;\\,2]',
  },
];

export const GLAVY_16: Glava16[] = [
  {
    id: 'osnovy',
    title: 'Основы',
    teoriya: [
      pusto('osnovy-perehody', 'Равносильные переходы'),
      { id: 'osnovy-sistema', title: 'Система и совокупность', kartochki: [
        { ton: 'opredelenie', shirina: 3, title: 'Система означает «и»', text: 'Число должно удовлетворять каждому условию одновременно. Поэтому берём пересечение решений. Например, $x>-2$ и $x\\le3$ дают $(-2;3]$.', tex: '\\begin{cases}x>-2,\\\\x\\le3.\\end{cases}' },
        { ton: 'opredelenie', shirina: 3, title: 'Совокупность означает «или»', text: 'Достаточно выполнения хотя бы одного условия. Поэтому объединяем решения. Условия $x<-2$ или $x\\ge3$ дают два луча.', tex: '\\left[\\begin{aligned}x&<-2,\\\\x&\\ge3.\\end{aligned}\\right.', otvet: '(-\\infty;-2)\\cup[3;+\\infty)' },
        { ton: 'primer', shirina: 6, title: 'От промежутков к совокупности систем', text: 'Каждый ограниченный промежуток задаёт два одновременных ограничения. Несколько промежутков объединяются через «или». Запись $(-3;1]\\cup[4;7)$ означает следующую совокупность систем.', tex: '\\left[\\begin{aligned}&\\begin{cases}x>-3,\\\\x\\le1;\\end{cases}\\\\&\\begin{cases}x\\ge4,\\\\x<7.\\end{cases}\\end{aligned}\\right.' },
        { ton: 'oshibka', shirina: 6, title: 'Обратная замена требует решения каждой ветви', text: 'Пусть $t=x^2$ и получено $t\\le1$ или $t\\ge4$. Возвращаемся к $x$: $x^2\\le1$ или $x^2\\ge4$. Первая ветвь даёт $[-1;1]$, вторая — два луча. Объединяем все три промежутка.', otvet: '(-\\infty;-2]\\cup[-1;1]\\cup[2;+\\infty)' },
      ] },
      pusto('osnovy-zaprety', 'Типичные запреты'),
    ],
    opornye: [],
    raboty: [rabota('osnovy-r1')],
  },
  {
    id: 'lineynye',
    title: 'Линейные неравенства',
    teoriya: [pusto('lineynye-teoriya', 'Линейные неравенства')],
    opornye: [],
    raboty: [rabota('lineynye-r1')],
  },
  {
    id: 'kvadratichnye',
    title: 'Квадратичные неравенства',
    teoriya: [
      { id: 'kvadratichnye-parabola', title: 'Метод параболы', kartochki: [
        { ton: 'algoritm', shirina: 6, title: 'От неравенства к графику', shagi: [
          'Перенесите всё влево: $ax^2+bx+c>0$ (или другой знак), $a\\ne0$. Справа должен остаться ноль.',
          'Решите $ax^2+bx+c=0$. Найдите дискриминант $D=b^2-4ac$ и действительные корни.',
          'При $a>0$ направьте ветви вверх, при $a<0$ — вниз. Отметьте корни на оси.',
          'Для знака $>$ выберите участки выше оси, для $<$ — ниже. При нестрогом знаке включите точки пересечения с осью.',
        ] },
        { ton: 'primer', shirina: 6, title: 'Два корня', tex: 'x^2-4x-5\\le0', text: 'Корни равны $-1$ и $5$. Ветви направлены вверх. Между корнями график расположен ниже оси, в корнях — на оси.', chertezh: { vid: 'parabola', vetvi: 'vverh', korni: [{ x: -1, tex: '-1', zakrashena: true }, { x: 5, tex: '5', zakrashena: true }], shtrikh: 'pod', znaki: true }, otvet: '[-1;5]' },
        { ton: 'vyvod', shirina: 6, title: 'Связь с методом интервалов', text: '$x^2-4x-5=(x+1)(x-5)$. На интервалах $(-\\infty;-1)$, $(-1;5)$ и $(5;+\\infty)$ знаки равны соответственно $+$, $-$ и $+$. Каждый множитель сохраняет знак внутри интервала. Для $\\le0$ выбираем средний интервал и оба корня.' },
      ] },
      { id: 'kvadratichnye-osobye', title: 'Особые случаи', kartochki: [
        { ton: 'vazhno', shirina: 6, title: 'Полный квадрат и один корень', tex: 'x^2-6x+9=(x-3)^2', text: 'При $D=0$ парабола касается оси. Квадрат положителен при $x\\ne3$ и равен нулю при $x=3$. Через двойной корень знак не меняется.', chertezh: { vid: 'parabola', vetvi: 'vverh', korni: [{ x: 3, tex: '3', zakrashena: true }], znaki: true }, plitki: [
          { tex: '(x-3)^2>0', text: 'Все действительные числа, кроме 3.' },
          { tex: '(x-3)^2\\ge0', text: 'Вся числовая прямая.' },
          { tex: '(x-3)^2<0', text: 'Решений нет.' },
          { tex: '(x-3)^2\\le0', text: 'Единственная точка 3.' },
        ] },
        { ton: 'vazhno', shirina: 6, title: 'Отрицательный коэффициент перед квадратом', tex: '-2(x-3)^2', text: 'Выражение неположительно. Для знака $>0$ решений нет, для $\\ge0$ подходит только $3$, для $<0$ подходят все числа, кроме $3$, для $\\le0$ подходит вся прямая.', chertezh: { vid: 'parabola', vetvi: 'vniz', korni: [{ x: 3, tex: '3', zakrashena: true }], znaki: true } },
        { ton: 'vyvod', shirina: 3, title: 'Нет действительных корней', text: 'При $D<0$ знак трёхчлена совпадает со знаком $a$ при любом $x$. Например, $x^2+1>0$ и $x^2+1\\ge0$ верны на всей прямой. Неравенства $x^2+1<0$ и $x^2+1\\le0$ решений не имеют.', chertezh: { vid: 'parabola', vetvi: 'vverh', korni: [], znaki: true } },
        { ton: 'vyvod', shirina: 3, title: 'Нет корней, ветви вниз', text: '$-x^2-1$ строго отрицательно всюду. Для $<0$ и $\\le0$ ответ — вся прямая. Для $>0$ и $\\ge0$ решений нет.', chertezh: { vid: 'parabola', vetvi: 'vniz', korni: [], znaki: true } },
      ] },
    ],
    opornye: [
      { id: 'kv-op1', uslovie: 'Решите $2x^2+x-3<0$ двумя способами.', shagi: ['Вычисляем $D=1+24=25$. Корни $-3/2$ и $1$.', 'Метод параболы: ветви вверх, отрицательные значения между корнями. Строгий знак исключает границы.', 'Метод интервалов: $2x^2+x-3=$ $(2x+3)(x-1)$. На трёх интервалах знаки $+$, $-$, $+$. Получаем тот же ответ.'], chertezh: { vid: 'parabola', vetvi: 'vverh', korni: [{ x: -1.5, tex: '-\\frac32', zakrashena: false }, { x: 1, tex: '1', zakrashena: false }], shtrikh: 'pod', znaki: true }, otvet: '(-\\frac32;1)' },
      { id: 'kv-op2', uslovie: 'Решите $x^2-6x+9\\le0$.', shagi: ['Сворачиваем трёхчлен: $x^2-6x+9=(x-3)^2$.', 'Квадрат неотрицателен. Требование «не больше нуля» выполняется только при равенстве нулю.', 'Решаем $x-3=0$, получаем $x=3$. Подстановка даёт $0\\le0$.'], otvet: '\\{3\\}' },
      { id: 'kv-op3', uslovie: 'Решите $-2x^2+8x-8<0$.', shagi: ['Выносим $-2$: $-2(x^2-4x+4)=$ $-2(x-2)^2$.', 'Делим на отрицательное число и меняем знак: $(x-2)^2>0$.', 'Квадрат положителен при всех $x$, кроме $2$. В исключённой точке исходное выражение равно нулю.'], otvet: '(-\\infty;2)\\cup(2;+\\infty)' },
    ],
    raboty: [{ id: 'kvadratichnye-r1', title: 'Парабола и особые случаи', zadaniya: [
      { id: 'kv-1', uslovie: 'Решите $x^2-5x+6<0$.', otvet: '(2;3)' },
      { id: 'kv-2', uslovie: 'Решите $x^2-5x+6\\ge0$.', otvet: '(-\\infty;2]\\cup[3;+\\infty)' },
      { id: 'kv-3', uslovie: 'Решите $-x^2+4>0$.', otvet: '(-2;2)' },
      { id: 'kv-4', uslovie: 'Решите $-x^2+4\\le0$.', otvet: '(-\\infty;-2]\\cup[2;+\\infty)' },
      { id: 'kv-5', uslovie: 'Решите $(x-3)^2\\le0$.', otvet: '\\{3\\}' },
      { id: 'kv-6', uslovie: 'Решите $(x+2)^2>0$.', otvet: '(-\\infty;-2)\\cup(-2;+\\infty)' },
      { id: 'kv-7', uslovie: 'Решите $-(x-1)^2\\ge0$.', otvet: '\\{1\\}' },
      { id: 'kv-8', uslovie: 'Решите $(x-4)^2\\ge0$.', otvet: '(-\\infty;+\\infty)' },
      { id: 'kv-9', uslovie: 'Решите $x^2+1<0$.', otvet: '\\varnothing' },
      { id: 'kv-10', uslovie: 'Решите $-x^2-1<0$.', otvet: '(-\\infty;+\\infty)' },
    ] }],
  },
  {
    id: 'intervaly',
    title: 'Метод интервалов',
    lead: 'Определение знака выражения на числовой прямой и решение неравенств.',
    teoriya: [
      { id: 'intervaly-vid', title: 'Стандартный вид', kartochki: STANDARTNYY_VID },
      {
        id: 'intervaly-algoritm',
        title: 'Алгоритм и кратность корней',
        kartochki: ALGORITM_KRATNOST,
      },
    ],
    opornye: [],
    raboty: [rabota('intervaly-r1'), rabota('intervaly-r2', 'Работа 2')],
  },
  {
    id: 'drobnye',
    title: 'Дробно-рациональные неравенства',
    teoriya: [{ id: 'drobnye-teoriya', title: 'Нули и запрещённые точки', kartochki: [
      { ton: 'algoritm', shirina: 6, title: 'Решаем одну дробь', shagi: [
        'Запишите ограничения исходных знаменателей. Сохраните их после сокращения.',
        'Перенесите всё влево и приведите к общей дроби. Справа должен стоять ноль.',
        'Разложите числитель и знаменатель на множители. Найдите их нули.',
        'Отметьте все критические точки по возрастанию. Нули знаменателя всегда выколоты.',
        'Подставьте по одному числу из каждого интервала. Знак дроби совпадает со знаком произведения её числителя и знаменателя.',
        'Выберите интервалы нужного знака. При нестрогом знаке добавьте допустимые нули числителя. Проверьте исходные ограничения.',
      ] },
      { ton: 'vazhno', shirina: 3, title: 'Почему работает метод', text: 'Между соседними критическими точками каждый множитель сохраняет знак. Поэтому сохраняется знак всей дроби. Через корень нечётной кратности знак меняется, через корень чётной кратности — сохраняется.' },
      { ton: 'oshibka', shirina: 3, title: 'Сокращение не возвращает точку', text: '$\\frac{x^2-1}{x-1}=x+1$ только при $x\\ne1$. Даже если преобразованное неравенство выполняется при $x=1$, исходная дробь там не определена.' },
      { ton: 'primer', shirina: 6, title: 'Изолированное решение', tex: '\\frac{(x-2)^2}{x+1}\\le0', text: 'При $x<-1$ дробь отрицательна. При $x>-1$ она положительна, кроме точки $2$, где равна нулю. Поэтому нужно добавить отдельную точку.', otvet: '(-\\infty;-1)\\cup\\{2\\}' },
    ] }],
    opornye: [
      { id: 'drobnye-op1', uslovie: 'Решите $\\frac{x-3}{x+2}\\ge0$.', shagi: ['Ограничение $x\\ne-2$. Нуль числителя $x=3$.', 'На интервалах $(-\\infty;-2)$, $(-2;3)$, $(3;+\\infty)$ знаки соответственно $+$, $-$, $+$.', 'Выбираем положительные интервалы. Точку $3$ включаем, точку $-2$ исключаем.'], otvet: '(-\\infty;-2)\\cup[3;+\\infty)' },
      { id: 'drobnye-op2', uslovie: 'Решите $\\frac{x+1}{x-2}\\le2$.', shagi: ['Ограничение $x\\ne2$.', 'Переносим и приводим к общей дроби: $\\frac{x+1-2(x-2)}{x-2}=\\frac{5-x}{x-2}\\le0$.', 'В точках $2$ и $5$ прямая разбивается на интервалы со знаками $-$, $+$, $-$.', 'Точку $5$ включаем, точку $2$ исключаем.'], otvet: '(-\\infty;2)\\cup[5;+\\infty)' },
      { id: 'drobnye-op3', uslovie: 'Решите $\\frac{x^2-1}{x-1}\\le3$.', shagi: ['Исходное ограничение $x\\ne1$.', 'Разлагаем числитель: $x^2-1=(x-1)(x+1)$. При $x\\ne1$ сокращаем дробь.', 'Получаем $x+1\\le3$, то есть $x\\le2$.', 'Исключаем запрещённую единицу из полученного промежутка.'], otvet: '(-\\infty;1)\\cup(1;2]' },
    ],
    raboty: [{ id: 'drobnye-r1', title: 'Нули числителя и знаменателя', zadaniya: [
      { id: 'dr-1', uslovie: 'Решите $\\frac{x-1}{x+3}>0$.', otvet: '(-\\infty;-3)\\cup(1;+\\infty)' },
      { id: 'dr-2', uslovie: 'Решите $\\frac{x-1}{x+3}\\le0$.', otvet: '(-3;1]' },
      { id: 'dr-3', uslovie: 'Решите $\\frac{2-x}{x+4}\\ge0$.', otvet: '(-4;2]' },
      { id: 'dr-4', uslovie: 'Решите $\\frac{(x-2)^2}{x+1}\\le0$.', otvet: '(-\\infty;-1)\\cup\\{2\\}' },
      { id: 'dr-5', uslovie: 'Решите $\\frac{x+2}{(x-3)^2}<0$.', otvet: '(-\\infty;-2)' },
      { id: 'dr-6', uslovie: 'Решите $\\frac{x+2}{(x-3)^2}\\ge0$.', otvet: '[-2;3)\\cup(3;+\\infty)' },
      { id: 'dr-7', uslovie: 'Решите $\\frac{1}{x-5}\\le0$.', otvet: '(-\\infty;5)' },
      { id: 'dr-8', uslovie: 'Решите $\\frac{x^2-4}{x-2}>0$.', otvet: '(-2;2)\\cup(2;+\\infty)' },
      { id: 'dr-9', uslovie: 'Решите $\\frac{x+1}{x-2}\\le2$.', otvet: '(-\\infty;2)\\cup[5;+\\infty)' },
      { id: 'dr-10', uslovie: 'Решите $\\frac{(x-1)^2}{(x+2)^2}\\le0$.', otvet: '\\{1\\}' },
    ] }, ...DOP_RABOTY_16],
  },
  {
    id: 'sistemy',
    title: 'Системы неравенств',
    lead: 'Несколько условий сразу: решаем каждое и берём пересечение.',
    teoriya: [
      { id: 'sistemy-sistemy', title: 'Системы неравенств', kartochki: SISTEMY },
      pusto('sistemy-slozhnye', 'Более сложные неравенства'),
    ],
    opornye: [],
    raboty: [rabota('sistemy-r1')],
  },
  ...(
    [
      ['irracionalnye', 'Иррациональные и с модулем'],
      ['zamena-mnozhitelya', 'Метод замены множителя'],
      ['pokazatelnye', 'Показательные'],
      ['logarifmicheskie', 'Логарифмические'],
      ['kombinirovannye', 'Комбинированные'],
    ] as const
  ).map(([id, title]): Glava16 => ({
    id,
    title,
    skoro: true,
    teoriya: [],
    opornye: [],
    raboty: [],
  })),
];

/** Пункт теории с номером — для заголовка: «4.1». */
export interface PunktNomer16 {
  /** Якорь на странице. */
  id: string;
  /** «4.1». */
  no: string;
  title: string;
}

export function punktyGlavy16(glava: Glava16, nomer: number): PunktNomer16[] {
  return glava.teoriya.map((p, i) => ({ id: p.id, no: `${nomer}.${i + 1}`, title: p.title }));
}
