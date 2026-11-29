import { LC } from '../core/colors';
import { CM } from '../core/types';
import type { Task } from './types';

const grid = { background: 'grid' as const, snap: false, grid: CM / 2 };

/** Десять стартовых заданий по темам ЕГЭ. */
export const TASKS: Task[] = [
  {
    id: 'seredinnyy-perpendikulyar',
    title: 'Серединный перпендикуляр циркулем и линейкой',
    topic: 'Построения',
    statement:
      'Постройте серединный перпендикуляр к отрезку $AB$. Циркулем проведите две дуги одного радиуса с центрами в $A$ и $B$, затем по линейке — прямую через точки их пересечения.',
    board: {
      title: 'Серединный перпендикуляр',
      settings: { ...grid, background: 'plain' },
      items: [
        { id: 'ab', type: 'line', x: 0, y: 0, locked: true, props: { x1: -110, y1: 20, x2: 110, y2: -20, kind: 'segment', color: LC.ink, width: 3 } },
        { type: 'text', x: -128, y: 44, locked: true, props: { text: 'A', size: 22, bold: true } },
        { type: 'text', x: 128, y: -44, locked: true, props: { text: 'B', size: 22, bold: true } },
        { type: 'compass', x: -260, y: 120, props: { r: 4 * CM } },
        { type: 'ruler', x: 60, y: 220, props: { length: 15 } },
      ],
    },
    check: {
      kind: 'all',
      of: [
        { kind: 'count', type: 'arc', min: 2, message: 'Сначала проведите циркулем две дуги — с центрами в концах отрезка' },
        { kind: 'perpBisector', segment: 'ab' },
      ],
    },
    hints: [
      'Поставьте иглу циркуля в $A$, раствор — больше половины $AB$. Вращайте за навершие: получится дуга.',
      'Не меняя раствора, переставьте иглу в $B$ и проведите вторую дугу.',
      'Дуги пересекаются в двух точках. Режим «Отрезок» (или перо вдоль линейки) — прямая через них.',
    ],
    solution:
      'Точки пересечения дуг равноудалены от $A$ и $B$, значит, лежат на серединном перпендикуляре. Через две точки проходит ровно одна прямая — это и есть серединный перпендикуляр.',
  },
  {
    id: 'vpisannyy-ugol',
    title: 'Вписанный угол',
    topic: 'Планиметрия',
    ege: '1',
    statement: 'Центральный угол $AOB$ равен $100^\\circ$. Найдите вписанный угол $ACB$, опирающийся на ту же дугу. Подвигайте точку $C$ — меняется ли угол?',
    answerLabel: 'Угол ACB в градусах',
    board: {
      title: 'Вписанный угол',
      settings: { ...grid, background: 'plain' },
      items: [{ type: 'inscribedAngle', x: 0, y: 0, props: { a: (140 * Math.PI) / 180, b: (40 * Math.PI) / 180, c: (-90 * Math.PI) / 180, central: false } }],
    },
    check: { kind: 'answer', number: 50 },
    hints: ['Включите «Центральный угол» на панели над окружностью.', 'Вписанный угол равен половине центрального, опирающегося на ту же дугу.'],
    solution: '$\\angle ACB = \\tfrac12\\angle AOB = \\tfrac12 \\cdot 100^\\circ = 50^\\circ$. Пока $C$ на той же дуге, угол не меняется.',
  },
  {
    id: 'ploshchad-na-kletkah',
    title: 'Площадь фигуры на клетчатой бумаге',
    topic: 'Планиметрия',
    ege: '1',
    statement: 'Найдите площадь четырёхугольника, изображённого на клетчатой бумаге с размером клетки $1 \\times 1$.',
    answerLabel: 'Площадь',
    board: {
      title: 'Площадь на клетках',
      settings: { ...grid, background: 'plain' },
      items: [
        {
          type: 'gridPolygon',
          x: 0,
          y: 0,
          locked: true,
          props: { cols: 9, rows: 8, points: [{ x: 1, y: 1 }, { x: 7, y: 2 }, { x: 6, y: 6 }, { x: 2, y: 5 }], showArea: false, showNodes: false },
        },
      ],
    },
    check: { kind: 'answer', number: 20 },
    hints: [
      'Формула Пика: $S = \\text{В} + \\tfrac{\\text{Г}}{2} - 1$, где В — узлы внутри, Г — узлы на границе.',
      'Или достройте до прямоугольника и вычтите прямоугольные треугольники по углам.',
    ],
    solution: 'Описанный прямоугольник $6 \\times 5 = 30$; по углам — треугольники площадью $3$, $3$, $2$ и $2$: $30 - 10 = 20$. По Пику: $\\text{В} = 17$, $\\text{Г} = 8$, $S = 17 + 4 - 1 = 20$.',
  },
  {
    id: 'razvertka-kuba',
    title: 'Какая развёртка складывается в куб',
    topic: 'Стереометрия',
    statement: 'Перед вами четыре фигуры из шести квадратов. Какая из них — развёртка куба? Вращайте и двигайте фигуры, сравните с развёрткой настоящего куба (Стереометрия → Куб → «Развёртку — на холст»).',
    answerLabel: 'Номер фигуры',
    board: {
      title: 'Развёртки куба',
      settings: grid,
      items: [
        { type: 'polyomino', x: -260, y: -60, props: { shape: 'hexLine', cell: 30, color: LC.blue } },
        { type: 'polyomino', x: 0, y: -60, props: { shape: 'hexRect', cell: 30, color: LC.green } },
        { type: 'polyomino', x: -220, y: 120, props: { shape: 'hexCross', cell: 30, color: LC.amber } },
        { type: 'polyomino', x: 60, y: 120, props: { shape: 'hexBad', cell: 30, color: LC.violet } },
        { type: 'numberCard', x: -380, y: -60, locked: true, props: { n: 1 } },
        { type: 'numberCard', x: -120, y: -60, locked: true, props: { n: 2 } },
        { type: 'numberCard', x: -380, y: 120, locked: true, props: { n: 3 } },
        { type: 'numberCard', x: -80, y: 120, locked: true, props: { n: 4 } },
      ],
    },
    check: { kind: 'answer', number: 3 },
    hints: ['У куба 4 боковые грани идут «поясом» и две грани — по разные стороны от него.', 'Квадрат $2 \\times 2$ внутри развёртки невозможен: три грани у одной вершины уже не плоские.'],
    solution: 'Складывается фигура 3 («крест»): пояс из четырёх граней и по грани сверху и снизу. В полоске из шести две грани наложатся, в прямоугольнике $2 \\times 3$ и в фигуре 4 есть квадрат $2 \\times 2$.',
  },
  {
    id: 'sechenie-kuba',
    title: 'Сечение куба — пятиугольник',
    topic: 'Стереометрия',
    ege: '14',
    statement:
      'Включите сечение куба и передвиньте точки $K$, $L$, $M$ по рёбрам так, чтобы сечение плоскостью $KLM$ стало пятиугольником.',
    board: {
      title: 'Сечение куба',
      settings: { ...grid, background: 'plain' },
      items: [{ type: 'solid', x: 0, y: 0, props: { kind: 'cube', mode: 'glass', labels: true } }],
    },
    check: { kind: 'section', sides: 5 },
    hints: [
      'Нажмите «Сечение» на панели над кубом и тяните точки $K$, $L$, $M$ — они скользят по рёбрам.',
      'Пятиугольник получается, когда плоскость пересекает пять граней из шести. Попробуйте: $K = A_1$, $L$ — середина $BC$, $M$ — середина $CD$.',
    ],
    solution:
      'Через $A_1$ и середины $BC$ и $CD$: прямая $LM$ пересекает прямые $AB$ и $AD$ вне куба; соединяя эти точки с $A_1$, получаем ещё две точки на рёбрах $BB_1$ и $DD_1$. Сечение — пятиугольник.',
  },
  {
    id: 'vesy-uravnenie',
    title: 'Решите уравнение на весах',
    topic: 'Алгебра',
    ege: '6',
    statement: 'Решите уравнение $3x + 2 = x + 8$, выполняя одинаковые действия с обеими чашами весов, пока на одной чаше не останется один $x$.',
    board: {
      title: 'Весы',
      settings: { ...grid, background: 'plain' },
      items: [{ type: 'balance', x: 0, y: 0, props: { lx: 3, l1: 2, rx: 1, r1: 8, xVal: 3, steps: [] } }],
    },
    check: { kind: 'balance', x: 3 },
    hints: ['Уберите по одному $x$ с обеих чаш — останется $2x + 2 = 8$.', 'Уберите по 1 с обеих чаш дважды, затем «Разделить обе чаши».'],
    solution: '3x + 2 = x + 8 → 2x + 2 = 8 → 2x = 6 → x = 3.',
  },
  {
    id: 'metod-intervalov',
    title: 'Метод интервалов',
    topic: 'Неравенства',
    ege: '15',
    statement: 'Решите неравенство $\\dfrac{(x + 2)(x - 1)}{x - 3} \\le 0$. Отметьте нули на прямой (тап по прямой), сделайте нужные точки выколотыми, расставьте знаки и выделите промежутки ответа.',
    board: {
      title: 'Метод интервалов',
      settings: { ...grid, background: 'plain' },
      items: [{ type: 'numberLine', x: 0, y: 0, props: { min: -5, max: 5, step: 1, intervals: true, points: [], signs: [''], shaded: [false] } }],
    },
    check: { kind: 'numberLine', answer: '(-∞;-2]∪[1;3)' },
    hints: [
      'Нули числителя $-2$ и $1$ входят в ответ (неравенство нестрогое), нуль знаменателя $3$ — всегда выколот.',
      'Справа от 3 знак «+», дальше знаки чередуются (все множители в первой степени).',
    ],
    solution: 'Знаки: на $(-\\infty; -2)$ «−», на $(-2; 1)$ «+», на $(1; 3)$ «−», на $(3; +\\infty)$ «+». Ответ: $(-\\infty; -2] \\cup [1; 3)$.',
  },
  {
    id: 'grafik-proizvodnoy',
    title: 'Экстремум по графику производной',
    topic: 'Производная',
    ege: '8',
    statement: 'На плоскости — график производной $f\'(x)$. Найдите точку максимума функции $f(x)$.',
    answerLabel: 'Точка максимума',
    board: {
      title: 'График производной',
      settings: { ...grid, background: 'plain' },
      items: [
        {
          type: 'graph',
          x: 0,
          y: 0,
          props: { rows: [{ src: 'y = 0.2(x+3)(x-1)(x-4)', color: LC.crimson }], xmin: -5, xmax: 6, ymin: -5, ymax: 6, zeros: true, extrema: false, cross: false },
        },
      ],
    },
    check: { kind: 'answer', number: 1 },
    hints: ['Это график $f\'$, а не $f$. Точка максимума $f$ — там, где $f\'$ меняет знак с «+» на «−».', 'Нули $f\'$: $-3$, $1$ и $4$. Посмотрите знак $f\'$ слева и справа от каждого.'],
    solution: 'На $(-3; 1)$ $f\'(x) > 0$, на $(1; 4)$ $f\'(x) < 0$: $f$ возрастает, потом убывает — в $x = 1$ максимум. В $-3$ и $4$ — минимумы.',
  },
  {
    id: 'parametr-dva-kornya',
    title: 'Параметр: ровно два корня',
    topic: 'Параметры',
    ege: '18',
    statement: 'При каких $a$ уравнение $|x^2 - 4| = a$ имеет ровно два корня? Двигайте ползунок $a$ и считайте точки пересечения.',
    answerLabel: 'Множество значений параметра: например, {0}U(4;+inf)',
    board: {
      title: 'Параметр',
      settings: { ...grid, background: 'plain' },
      items: [
        {
          type: 'graph',
          x: 0,
          y: 0,
          props: {
            rows: [
              { src: 'y = abs(x^2 - 4)', color: LC.blue },
              { src: 'y = a', color: LC.amber },
            ],
            params: { a: { v: 2, min: -2, max: 8 } },
            xmin: -5,
            xmax: 5,
            ymin: -2,
            ymax: 8,
            zeros: false,
            cross: true,
          },
        },
      ],
    },
    check: { kind: 'answer', intervals: '{0}∪(4;+∞)' },
    hints: ['При $a = 0$ — касание оси в точках $\\pm 2$: два корня.', 'При $0 < a < 4$ прямая пересекает график в четырёх точках, при $a = 4$ — в трёх.'],
    solution: '$a < 0$ — корней нет; $a = 0$ — два ($x = \\pm 2$); $0 < a < 4$ — четыре; $a = 4$ — три; $a > 4$ — два. Ответ: $\\{0\\} \\cup (4; +\\infty)$.',
  },
  {
    id: 'summa-sem',
    title: 'Сумма 7 на двух кубиках: опыт и теория',
    topic: 'Вероятность',
    ege: '4',
    statement:
      'Бросают два игральных кубика. Найдите вероятность того, что в сумме выпадет 7. Проведите не меньше 1000 испытаний симуляцией и сравните частоту с вероятностью. Ответ округлите до сотых.',
    answerLabel: 'Вероятность',
    board: {
      title: 'Сумма 7',
      settings: { ...grid, background: 'plain' },
      items: [
        { type: 'simulation', x: 0, y: 0, props: { exp: 'sum2', n: 1000, highlight: 7 } },
        { type: 'die', x: -300, y: -40, props: { sides: 6 } },
        { type: 'die', x: -300, y: 70, props: { sides: 6 } },
      ],
    },
    check: {
      kind: 'all',
      of: [
        { kind: 'prop', type: 'simulation', key: 'total', min: 1000, message: 'Сначала проведите не меньше 1000 испытаний: кнопка «Запустить» над симуляцией' },
        { kind: 'answer', number: 0.17, tolerance: 0.0051 },
      ],
    },
    hints: ['Всего исходов $6 \\cdot 6 = 36$, все равновозможны.', 'Сумма $7$: $(1; 6)$, $(2; 5)$, $(3; 4)$, $(4; 3)$, $(5; 2)$, $(6; 1)$ — шесть исходов.'],
    solution: '$P = \\tfrac{6}{36} = \\tfrac16 \\approx 0{,}17$. Частота в $1000$ испытаний обычно отличается от $\\tfrac16$ на сотые, и чем больше испытаний, тем ближе.',
  },
];

export const taskById = (id: string): Task | undefined => TASKS.find((t) => t.id === id);
