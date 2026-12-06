/**
 * Карточки по теории задания №16 «Неравенства».
 *
 * Колода идёт по главам теории (content/teoriya16.ts): основы, линейные,
 * квадратичные, метод интервалов, кратность нулей, ограничения (ОДЗ),
 * дробно-рациональные, системы, а с глав 7–11 —
 * модуль и корень, замена множителя, показательные, логарифмические и
 * комбинированные неравенства. `source` — якорь карточки теории #t16-…
 * (lib/zadanie16/teoriya-yakorya.ts) или пункта главы («log-osnova»).
 *
 * «Добавлено» — две карточки: как узнать знак на промежутке и как
 * отмечать нули нестрогого неравенства. Шаг «определить знак» в теории
 * назван, но не объяснён, а все её примеры строгие; без этих двух
 * фактов метод интервалов не довести до ответа.
 *
 * Числа — свои. Ответ каждого вычисления scripts/verify_cards
 * пересчитывает перебором целых чисел по самому неравенству (без метода
 * интервалов), формулы проверяет на случайных $x$. Рисунки — числовая
 * прямая и эскиз параболы движком чертежей lib/graph.
 */

import type { Kartochka, Koloda, ProverkaFormuly } from '@/lib/kartochki/tipy';
import { DOBAVLENO } from '@/lib/kartochki/tipy';
import { YAKOR_16 } from '@/lib/zadanie16/teoriya-yakorya';

const B = 'база' as const;
const E = 'важно для ЕГЭ' as const;

const K = YAKOR_16.kartochka;

/* ── Счёт для проверок: перебор целых ── */

/** Целые решения условия на отрезке [-1000; 1000]: ответы колоды лежат далеко внутри. */
function celye(uslovie: (x: number) => boolean): number[] {
  const out: number[] = [];
  for (let x = -1000; x <= 1000; x += 1) if (uslovie(x)) out.push(x);
  return out;
}

const skolko = (uslovie: (x: number) => boolean) => celye(uslovie).length;
const naibolshee = (uslovie: (x: number) => boolean) => Math.max(...celye(uslovie));
const naimenshee = (uslovie: (x: number) => boolean) => Math.min(...celye(uslovie));

/** Случайное число из [lo; hi). */
const ot = (rnd: () => number, lo: number, hi: number) => lo + rnd() * (hi - lo);

/* ── Рисунки: движок чертежей lib/graph, оси за краем поля ── */

function bezOsey(
  okno: { xmin: number; xmax: number; ymin: number; ymax: number },
  shapes: unknown[],
  alt: string,
): () => Record<string, unknown> {
  return () => ({
    window: okno,
    cell: 40,
    grid: { step: 1, show: false },
    axes: { labelX: '', labelY: '', origin: '' },
    axisLabels: 'none',
    curves: [],
    points: [],
    shapes,
    alt,
  });
}

/** Начало рисунка в координатах движка: оси — за краем окна. */
const X0 = 10;
const Y0 = 10;

const podpis = (at: [number, number], text: string, color = 'axis', size = 16) => ({
  type: 'label',
  at,
  text,
  color,
  size,
});

/** Выколотая точка: кружок с заливкой фона. */
const vykolotaya = (at: [number, number]) => ({
  type: 'circle',
  at,
  radius: 0.16,
  fill: 'bg',
  fillOpacity: 1,
  color: 'lineA',
  width: 2.4,
});

/**
 * Числовая прямая метода интервалов: нули по порядку на равных
 * расстояниях (масштаб не важен), под ними подписи, над промежутками —
 * знаки выражения.
 */
function pryamaya(nuli: readonly string[], znaki: readonly string[], alt: string) {
  const shag = 2;
  const dlina = shag * (nuli.length + 1);
  const shapes: unknown[] = [
    { type: 'segment', from: [X0, Y0], to: [X0 + dlina, Y0], color: 'axis', width: 2, arrow: true },
  ];
  nuli.forEach((t, i) => {
    const x = X0 + shag * (i + 1);
    shapes.push(vykolotaya([x, Y0]));
    shapes.push(podpis([x, Y0 - 0.65], t));
  });
  znaki.forEach((z, i) => {
    shapes.push(podpis([X0 + shag * i + shag / 2 + 0.1, Y0 + 0.6], z, 'lineB', 20));
  });
  return bezOsey(
    { xmin: X0 - 0.3, xmax: X0 + dlina + 0.3, ymin: Y0 - 1.2, ymax: Y0 + 1.2 },
    shapes,
    alt,
  );
}

const RIS_DVA = pryamaya(
  ['1', '4'],
  ['+', '−', '+'],
  'Числовая прямая с выколотыми точками 1 и 4; знаки на промежутках слева направо: плюс, минус, плюс',
);

const RIS_KRATNOST = pryamaya(
  ['−1', '2'],
  ['−', '+', '+'],
  'Числовая прямая с выколотыми точками минус один и два; знаки слева направо: минус, плюс, плюс — через точку 2 знак не меняется',
);

/* Эскиз параболы y = (x − 5)²: касается оси в точке 5. Ось — x от 2 до 8. */
const RIS_PARABOLA = (() => {
  const sx = (x: number) => X0 + (x - 2);
  const sy = (y: number) => Y0 + y * 0.45;
  const shapes: unknown[] = [
    { type: 'segment', from: [sx(2), Y0], to: [sx(8.4), Y0], color: 'axis', width: 2, arrow: true },
  ];
  const n = 40;
  for (let i = 0; i < n; i += 1) {
    const a = 2.6 + (4.8 * i) / n;
    const b = 2.6 + (4.8 * (i + 1)) / n;
    shapes.push({
      type: 'segment',
      from: [sx(a), sy((a - 5) ** 2)],
      to: [sx(b), sy((b - 5) ** 2)],
      color: 'lineA',
      width: 3,
    });
  }
  shapes.push(vykolotaya([sx(5), Y0]));
  shapes.push(podpis([sx(5), Y0 - 0.6], '5'));
  shapes.push(podpis([sx(8.2), Y0 - 0.6], 'x'));
  return bezOsey(
    { xmin: sx(2) - 0.3, xmax: sx(8.4) + 0.3, ymin: Y0 - 1.1, ymax: sy(5.76) + 0.3 },
    shapes,
    'Парабола ветвями вверх касается оси абсцисс в точке 5, точка 5 выколота; вся остальная парабола выше оси',
  );
})();

/* ── Карточки ── */

const kartochki: Kartochka[] = [
  /* ── Основы (глава 1) ── */
  {
    id: '16-ravnosilnye',
    task: 16,
    topic: 'osnovy',
    type: 'svoystvo',
    front: 'Какие неравенства называют равносильными?',
    back: 'Те, у которых **одно и то же множество решений**. Решение неравенства — цепочка равносильных переходов.',
    level: B,
    source: 'osnovy-perehody',
  },
  {
    id: '16-umnozhit-otric',
    task: 16,
    topic: 'osnovy',
    type: 'formula',
    front: 'Обе части $f<g$ умножили на число $c<0$. Что получится?',
    back: '$cf>cg$ — знак неравенства **меняется**.',
    pochemu: 'При $c>0$ знак сохраняется, при $c<0$ — меняется на противоположный.',
    level: B,
    source: 'osnovy-perehody',
  },
  {
    id: '16-delit-x-l',
    task: 16,
    topic: 'osnovy',
    type: 'verno',
    front: 'Из $x^2>3x$ после деления на $x$ получаем равносильное неравенство $x>3$.',
    verno: false,
    back: 'Неверно: при $x<0$ деление меняет знак, эти решения теряются. Верно так: $x(x-3)>0$, ответ $(-\\infty;\\,0)\\cup(3;\\,+\\infty)$.',
    level: E,
    source: 'osnovy-perehody',
  },
  {
    id: '16-sistema-sovokupnost',
    task: 16,
    topic: 'osnovy',
    type: 'svoystvo',
    front: 'Чем система неравенств отличается от совокупности?',
    back: 'Система — «и»: решения **пересекаем**.\nСовокупность — «или»: решения **объединяем**.',
    level: B,
    source: 'osnovy-sistema',
  },
  {
    id: '16-sovokupnost-v',
    task: 16,
    topic: 'osnovy',
    type: 'vychislenie',
    front:
      'Сколько целых чисел отрезка $[-5;\\,5]$ удовлетворяют совокупности $\\left[\\begin{aligned}&x<-2,\\\\ &x\\ge3?\\end{aligned}\\right.$',
    back: 'Объединение: $x<-2$ или $x\\ge3$. На отрезке подходят $-5$, $-4$, $-3$, $3$, $4$, $5$ — всего $6$.',
    otvet: '6',
    proverka: () => {
      let n = 0;
      for (let x = -5; x <= 5; x += 1) if (x < -2 || x >= 3) n += 1;
      return n;
    },
    level: B,
    source: 'osnovy-sistema',
  },
  {
    id: '16-koren-iz-nerav-l',
    task: 16,
    topic: 'osnovy',
    type: 'verno',
    front: 'Неравенство $x^2>9$ равносильно неравенству $x>3$.',
    verno: false,
    back: 'Неверно: $x=-5$ тоже подходит. Верно так: $(x-3)(x+3)>0$, ответ $(-\\infty;\\,-3)\\cup(3;\\,+\\infty)$.',
    level: E,
    source: 'osnovy-zaprety',
  },
  {
    id: '16-perevorot-l',
    task: 16,
    topic: 'osnovy',
    type: 'verno',
    front: 'Неравенство $\\dfrac{1}{x}<\\dfrac{1}{2}$ равносильно неравенству $x>2$.',
    verno: false,
    back: 'Неверно: подходят и все $x<0$. Верно так: $\\dfrac{2-x}{2x}<0$, ответ $(-\\infty;\\,0)\\cup(2;\\,+\\infty)$.',
    level: E,
    source: 'osnovy-zaprety',
  },
  {
    id: '16-kvadrat-v',
    task: 16,
    topic: 'osnovy',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $x^2\\le16$?',
    back: '$(x-4)(x+4)\\le0$, $x\\in[-4;\\,4]$. Целых — $9$.',
    otvet: '9',
    proverka: () => skolko((x) => x * x <= 16),
    level: B,
    source: 'osnovy-zaprety',
  },

  /* ── Линейные (глава 2) ── */
  {
    id: '16-lin-znak-a',
    task: 16,
    topic: 'lineynye',
    type: 'svoystvo',
    front: 'Как решить линейное неравенство $ax>b$?',
    back: '$a>0$: $x>\\dfrac{b}{a}$.\n$a<0$: $x<\\dfrac{b}{a}$ — знак меняется.\n$a=0$: $0>b$ — либо любое $x$, либо решений нет.',
    level: B,
    source: 'lineynye-teoriya',
  },
  {
    id: '16-lin-delit-l',
    task: 16,
    topic: 'lineynye',
    type: 'verno',
    front: 'Неравенство $-3x<6$ равносильно неравенству $x<-2$.',
    verno: false,
    back: 'Неверно: делим на отрицательное $-3$ — знак меняется: $x>-2$.',
    level: B,
    source: 'lineynye-teoriya',
  },
  {
    id: '16-lin-nol-l',
    task: 16,
    topic: 'lineynye',
    type: 'verno',
    front: 'Неравенство $2(x-1)-2x<3$ верно при всех $x$.',
    verno: true,
    back: 'Верно: оно равносильно $-2<3$ — верному числовому неравенству. Ответ — вся прямая.',
    level: B,
    source: 'lineynye-teoriya',
  },
  {
    id: '16-lin-nol2-l',
    task: 16,
    topic: 'lineynye',
    type: 'verno',
    front: 'У неравенства $2(x-1)-2x>3$ есть решения.',
    verno: false,
    back: 'Неверно: оно равносильно $-2>3$ — ложному числовому неравенству. Решений нет.',
    level: B,
    source: 'lineynye-teoriya',
  },
  {
    id: '16-lin-v',
    task: 16,
    topic: 'lineynye',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $\\dfrac{1-x}{2}-\\dfrac{x}{3}>1$.',
    back: 'Умножаем на $6$: $3-3x-2x>6$, $-5x>3$, $x<-\\dfrac{3}{5}$. Наибольшее целое — $-1$.',
    otvet: '-1',
    proverka: () => naibolshee((x) => (1 - x) / 2 - x / 3 > 1),
    level: B,
    source: 'lineynye-teoriya',
  },
  {
    id: '16-lin-v2',
    task: 16,
    topic: 'lineynye',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $3(x-2)\\ge5x+4$.',
    back: '$3x-6\\ge5x+4$, $-2x\\ge10$, делим на $-2$ и меняем знак: $x\\le-5$. Наибольшее целое — $-5$.',
    otvet: '-5',
    proverka: () => naibolshee((x) => 3 * (x - 2) >= 5 * x + 4),
    level: B,
    source: 'lineynye-teoriya',
  },
  {
    id: '16-lin-v3',
    task: 16,
    topic: 'lineynye',
    type: 'vychislenie',
    front: 'Сколько натуральных решений у неравенства $5-2x>-4$?',
    back: '$-2x>-9$, $x<4{,}5$. Натуральные: $1$, $2$, $3$, $4$ — всего $4$.',
    otvet: '4',
    proverka: () => skolko((x) => x >= 1 && 5 - 2 * x > -4),
    level: B,
    source: 'lineynye-teoriya',
  },

  /* ── Квадратичные (глава 3) ── */
  {
    id: '16-kv-parabola',
    task: 16,
    topic: 'kvadratichnye',
    type: 'svoystvo',
    front: 'Как решить квадратное неравенство методом параболы?',
    back: 'Найти корни трёхчлена, определить направление ветвей по знаку $a$ и выбрать, где парабола выше или ниже оси $Ox$.',
    level: B,
    source: 'kvadratichnye-parabola',
  },
  {
    id: '16-kv-v',
    task: 16,
    topic: 'kvadratichnye',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $x^2-4x-5\\le0$?',
    back: 'Корни $-1$ и $5$, ветви вверх — между корнями парабола ниже оси: $[-1;\\,5]$. Целых — $7$.',
    otvet: '7',
    proverka: () => skolko((x) => x * x - 4 * x - 5 <= 0),
    level: B,
    source: 'kvadratichnye-parabola',
  },
  {
    id: '16-kv-v2',
    task: 16,
    topic: 'kvadratichnye',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $-x^2+2x+8>0$.',
    back: 'Умножаем на $-1$: $x^2-2x-8<0$, $(x-4)(x+2)<0$, $x\\in(-2;\\,4)$. Наибольшее целое — $3$.',
    otvet: '3',
    proverka: () => naibolshee((x) => -x * x + 2 * x + 8 > 0),
    level: B,
    source: 'kvadratichnye-parabola',
  },
  {
    id: '16-kv-D-otric',
    task: 16,
    topic: 'kvadratichnye',
    type: 'svoystvo',
    front: 'Дискриминант трёхчлена $ax^2+bx+c$ отрицателен. Какой у него знак?',
    back: 'Знак **совпадает со знаком $a$** при всех $x$: парабола не пересекает ось.',
    level: E,
    source: 'kvadratichnye-osobye',
  },
  {
    id: '16-kv-vsya-l',
    task: 16,
    topic: 'kvadratichnye',
    type: 'verno',
    front: 'Неравенство $x^2+x+1>0$ верно при всех $x$.',
    verno: true,
    back: 'Верно: $D=1-4<0$ и $a=1>0$ — трёхчлен положителен всюду.',
    level: E,
    source: 'kvadratichnye-osobye',
  },
  {
    id: '16-kv-minus-l',
    task: 16,
    topic: 'kvadratichnye',
    type: 'verno',
    front: 'Неравенство $-2(x-3)^2\\ge0$ не имеет решений.',
    verno: false,
    back: 'Неверно: при $x=3$ левая часть равна $0$, а $0\\ge0$. Ответ — единственная точка $3$.',
    level: E,
    source: 'kvadratichnye-osobye',
  },
  {
    id: '16-kv-kvadrat-v',
    task: 16,
    topic: 'kvadratichnye',
    type: 'vychislenie',
    front: 'Сколько решений у неравенства $x^2-10x+25\\le0$?',
    back: '$(x-5)^2\\le0$ — квадрат не бывает отрицательным, подходит только $x=5$. Решение одно: $1$.',
    otvet: '1',
    proverka: () => skolko((x) => x * x - 10 * x + 25 <= 0),
    level: E,
    source: 'kvadratichnye-osobye',
  },

  /* ── Дробно-рациональные (глава 5) ── */
  {
    id: '16-drob-kak-proizv',
    task: 16,
    topic: 'drobnye',
    type: 'svoystvo',
    front: 'Почему знаки дроби $\\dfrac{P}{Q}$ расставляют, как у произведения $P\\cdot Q$?',
    back: 'При $Q\\ne0$ дробь и произведение **одного знака**. Отличие одно: нули знаменателя всегда выколоты.',
    level: E,
    source: 'drobnye-teoriya',
  },
  {
    id: '16-drob-znamenatel-l',
    task: 16,
    topic: 'drobnye',
    type: 'verno',
    front: 'В нестрогом неравенстве с дробью нули знаменателя отмечают закрашенными точками.',
    verno: false,
    back: 'Неверно: при нуле знаменателя дробь не определена — эти точки выколоты всегда, при любом знаке неравенства.',
    level: B,
    source: 'drobnye-teoriya',
  },
  {
    id: '16-drob-umnozhit-l',
    task: 16,
    topic: 'drobnye',
    type: 'verno',
    front: 'Неравенство $\\dfrac{x+1}{x-2}\\le2$ равносильно неравенству $x+1\\le2(x-2)$.',
    verno: false,
    back: 'Неверно: знак $x-2$ неизвестен, умножать на него нельзя. Переносим $2$ влево: $\\dfrac{5-x}{x-2}\\le0$.',
    level: E,
    source: 'drobnye-teoriya',
  },
  {
    id: '16-drob-sokr-l',
    task: 16,
    topic: 'drobnye',
    type: 'verno',
    front: 'Неравенство $\\dfrac{x^2-1}{x-1}>0$ равносильно неравенству $x+1>0$.',
    verno: false,
    back: 'Неверно: сокращать можно только при $x\\ne1$. Ответ $(-1;\\,1)\\cup(1;\\,+\\infty)$ — точка $1$ выколота.',
    level: E,
    source: 'drobnye-teoriya',
  },
  {
    id: '16-drob-v',
    task: 16,
    topic: 'drobnye',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $\\dfrac{x-5}{x+2}\\le0$?',
    back: 'Нуль числителя $5$ закрашен, нуль знаменателя $-2$ выколот: $(-2;\\,5]$. Целые от $-1$ до $5$ — всего $7$.',
    otvet: '7',
    proverka: () => skolko((x) => x !== -2 && (x - 5) / (x + 2) <= 0),
    level: B,
    source: 'drobnye-teoriya',
  },
  {
    id: '16-drob-v2',
    task: 16,
    topic: 'drobnye',
    type: 'vychislenie',
    front: 'Найдите сумму целых решений неравенства $\\dfrac{x+3}{x-4}<0$.',
    back: '$x\\in(-3;\\,4)$. Целые: $-2$, $-1$, $0$, $1$, $2$, $3$, сумма $3$.',
    otvet: '3',
    proverka: () => celye((x) => x !== 4 && (x + 3) / (x - 4) < 0).reduce((s, x) => s + x, 0),
    level: B,
    source: 'drobnye-teoriya',
  },
  {
    id: '16-drob-v3',
    task: 16,
    topic: 'drobnye',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $\\dfrac{(x-2)^2}{x+1}\\le0$.',
    back: 'Квадрат неотрицателен: подходят $x+1<0$ и отдельно $x=2$ (дробь равна $0$). Ответ $(-\\infty;\\,-1)\\cup\\{2\\}$, наибольшее целое — $2$.',
    otvet: '2',
    proverka: () => naibolshee((x) => x !== -1 && (x - 2) ** 2 / (x + 1) <= 0),
    level: E,
    source: 'drobnye-teoriya',
  },

  /* ── Метод интервалов ── */
  {
    id: '16-opredelenie',
    task: 16,
    topic: 'intervaly',
    type: 'svoystvo',
    front: 'Что такое метод интервалов?',
    back: 'Способ решения неравенств: нули выражения разбивают числовую прямую на промежутки, и на каждом **определяют знак** выражения.',
    level: B,
    source: K('opredelenie'),
  },
  {
    id: '16-algoritm',
    task: 16,
    topic: 'intervaly',
    type: 'svoystvo',
    front: 'Пять шагов метода интервалов для $f(x)>0$ (или $f(x)<0$)?',
    back: '1) Привести к стандартному виду.\n2) Найти нули множителей.\n3) Отметить нули на числовой прямой.\n4) Определить знак на каждом промежутке.\n5) Записать ответ.',
    level: E,
    source: K('algoritm'),
  },
  {
    id: '16-standartnyy-l',
    task: 16,
    topic: 'intervaly',
    type: 'verno',
    front:
      'Стандартный вид для метода интервалов: справа $0$, слева произведение, разложенное на множители до конца.',
    verno: true,
    back: 'Верно: это первый шаг алгоритма. Только тогда нули множителей — все точки смены знака.',
    level: B,
    source: K('algoritm'),
  },
  {
    id: '16-nuli-v',
    task: 16,
    topic: 'intervaly',
    type: 'vychislenie',
    front: 'Найдите сумму нулей множителей выражения $(2x-6)(x+5)(5x-1)$.',
    back: 'Нули: $2x-6=0\\Rightarrow x=3$, $x+5=0\\Rightarrow x=-5$, $5x-1=0\\Rightarrow x=0{,}2$. Сумма $3-5+0{,}2=-1{,}8$.',
    otvet: '-1,8',
    proverka: () => {
      /* Нуль множителя ax + b — где он обращается в 0. */
      const mnozhiteli: [number, number][] = [
        [2, -6],
        [1, 5],
        [5, -1],
      ];
      return mnozhiteli.reduce((s, [a, b]) => s + -b / a, 0);
    },
    level: B,
    source: K('algoritm'),
  },
  {
    id: '16-razlozhit',
    task: 16,
    topic: 'intervaly',
    type: 'formula',
    front: 'Неравенство $(x-1)(x^2-6x+9)>0$. Как разложить $x^2-6x+9$?',
    back: '$x^2-6x+9=(x-3)^2$',
    pochemu: 'Квадратный трёхчлен — тоже произведение. Не разложив его, знаки расставят неверно.',
    level: E,
    source: K('razlozhit'),
  },
  {
    id: '16-razlozhit-l',
    task: 16,
    topic: 'intervaly',
    type: 'verno',
    front:
      'Нули выражения $(x-1)(x^2-6x+9)$ — числа $1$ и $3$; знаки чередуются, поэтому $(x-1)(x^2-6x+9)>0$ при $x\\in(-\\infty;\\,1)\\cup(3;\\,+\\infty)$.',
    verno: false,
    back: 'Неверно: $(x-1)(x-3)^2>0$, нуль $3$ чётной кратности, знак через него не меняется. Ответ $(1;\\,3)\\cup(3;\\,+\\infty)$.',
    level: E,
    source: K('razlozhit'),
  },
  {
    id: '16-razlozhit-v',
    task: 16,
    topic: 'intervaly',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $(x-1)(x^2-6x+9)<0$.',
    back: '$(x-1)(x-3)^2<0$: множитель $(x-3)^2$ не отрицателен, поэтому $x-1<0$ и $x\\ne3$, то есть $x<1$. Наибольшее целое — $0$.',
    otvet: '0',
    proverka: () => naibolshee((x) => (x - 1) * (x * x - 6 * x + 9) < 0),
    level: E,
    source: K('razlozhit'),
  },
  {
    id: '16-dva-ch',
    task: 16,
    topic: 'intervaly',
    type: 'chertezh',
    front:
      'На прямой — нули выражения $(x-1)(x-4)$ и его знаки. При каких $x$ выражение больше нуля?',
    back: '$x\\in(-\\infty;\\,1)\\cup(4;\\,+\\infty)$ — промежутки со знаком «$+$». Точки выколоты: неравенство строгое.',
    figure: { dvizhok: 'graph', scena: RIS_DVA },
    level: B,
    source: K('primer-dva'),
  },
  {
    id: '16-dva-v',
    task: 16,
    topic: 'intervaly',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $(x-1)(x-4)<0$?',
    back: 'Знаки: $+$, $-$, $+$; выражение отрицательно на $(1;\\,4)$. Целые: $2$ и $3$ — всего $2$.',
    otvet: '2',
    proverka: () => skolko((x) => (x - 1) * (x - 4) < 0),
    level: B,
    source: K('primer-dva'),
  },
  {
    id: '16-vykolotye-l',
    task: 16,
    topic: 'intervaly',
    type: 'verno',
    front:
      'Неравенство строгое — нули на прямой отмечают выколотыми точками, в ответ они не входят.',
    verno: true,
    back: 'Верно: в нуле выражение равно $0$, а строгое неравенство $>0$ или $<0$ этого не допускает.',
    level: B,
    source: K('primer-dva'),
  },
  {
    id: '16-znak-promezhutok',
    task: 16,
    topic: 'intervaly',
    type: 'svoystvo',
    front: 'Как определить знак выражения на промежутке между нулями?',
    back: '**Подставить любое число** из промежутка (кроме нулей): знак выражения в нём — знак на всём промежутке.',
    pochemu:
      'Внутри промежутка нулей нет, и знак произведения не меняется. Удобно начать с большого $x$ справа.',
    level: E,
    source: DOBAVLENO,
  },
  {
    id: '16-nestrogoe',
    task: 16,
    topic: 'intervaly',
    type: 'svoystvo',
    front:
      'Неравенство нестрогое ($\\ge0$ или $\\le0$). Как отмечают нули множителей и входят ли они в ответ?',
    back: '**Закрашенными** точками: нули входят в ответ, скобки у концов квадратные — $[\\,1;\\,4\\,]$.',
    pochemu: 'В нуле выражение равно $0$, а $0\\ge0$ — верно.',
    level: E,
    source: DOBAVLENO,
  },
  {
    id: '16-celye-v',
    task: 16,
    topic: 'intervaly',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $(x+3)(x-2)<0$?',
    back: 'Нули $-3$ и $2$, выражение отрицательно на $(-3;\\,2)$. Целые: $-2$, $-1$, $0$, $1$ — всего $4$.',
    otvet: '4',
    proverka: () => skolko((x) => (x + 3) * (x - 2) < 0),
    level: B,
    source: K('primer-dva'),
  },
  {
    id: '16-tri-v',
    task: 16,
    topic: 'intervaly',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $(x+4)(x-1)(x-6)<0$.',
    back: 'Нули $-4$, $1$, $6$; знаки справа налево: $+$, $-$, $+$, $-$. Решение $(-\\infty;\\,-4)\\cup(1;\\,6)$, наибольшее целое — $5$.',
    otvet: '5',
    proverka: () => naibolshee((x) => (x + 4) * (x - 1) * (x - 6) < 0),
    level: E,
    source: K('algoritm'),
  },
  {
    id: '16-summa-v',
    task: 16,
    topic: 'intervaly',
    type: 'vychislenie',
    front: 'Найдите сумму целых решений неравенства $(x-2)(x-7)<0$.',
    back: 'Решение $(2;\\,7)$, целые: $3$, $4$, $5$, $6$. Сумма $18$.',
    otvet: '18',
    proverka: () => celye((x) => (x - 2) * (x - 7) < 0).reduce((s, x) => s + x, 0),
    level: B,
    source: K('primer-dva'),
  },

  /* ── Кратность нулей ── */
  {
    id: '16-kratnost',
    task: 16,
    topic: 'kratnost',
    type: 'svoystvo',
    front: 'При переходе через какие нули многочлен меняет знак, а через какие — нет?',
    back: 'Через нули **нечётной** кратности знак меняется, через нули **чётной** кратности — не меняется.',
    level: E,
    source: K('kratnost'),
  },
  {
    id: '16-chetnaya-l',
    task: 16,
    topic: 'kratnost',
    type: 'verno',
    front: 'При переходе через нуль $x=3$ выражения $(x-1)(x-3)^2$ знак меняется.',
    verno: false,
    back: 'Неверно: у $x=3$ кратность $2$ — чётная, знак через него не меняется.',
    level: E,
    source: K('kratnost'),
  },
  {
    id: '16-nechetnaya-l',
    task: 16,
    topic: 'kratnost',
    type: 'verno',
    front: 'При переходе через нуль $x=2$ выражения $(x-2)^3(x+1)$ знак меняется.',
    verno: true,
    back: 'Верно: у $x=2$ кратность $3$ — нечётная, знак меняется.',
    level: B,
    source: K('kratnost'),
  },
  {
    id: '16-kratnost-ch',
    task: 16,
    topic: 'kratnost',
    type: 'chertezh',
    front: 'Знаки выражения $(x+1)(x-2)^2$ на прямой. Почему через $2$ знак не меняется?',
    back: 'У нуля $2$ **кратность $2$** — чётная: $(x-2)^2>0$ и слева, и справа от него. Через $-1$ (кратность $1$) знак меняется.',
    figure: { dvizhok: 'graph', scena: RIS_KRATNOST },
    level: E,
    source: K('kratnost'),
  },
  {
    id: '16-vynesti',
    task: 16,
    topic: 'kratnost',
    type: 'formula',
    front: 'Какая кратность у нуля $3$ в выражении $(x-3)(2x-6)$?',
    back: '$(x-3)(2x-6)=2(x-3)^2$ — кратность $2$',
    pochemu: 'Выносим $2$ из второй скобки — и видно, что множитель $x-3$ повторяется.',
    level: E,
    source: K('primer-kratnost'),
  },
  {
    id: '16-kratnost-chislo-v',
    task: 16,
    topic: 'kratnost',
    type: 'vychislenie',
    front: 'Какова кратность нуля $x=1$ у выражения $(x-1)^2(3x-3)$?',
    back: '$3x-3=3(x-1)$, поэтому $(x-1)^2(3x-3)=3(x-1)^3$ — кратность $3$.',
    otvet: '3',
    proverka: () => {
      /* Множители (a, b, степень): сколько раз x − 1 входит в ax + b. */
      const mnozhiteli: [number, number, number][] = [
        [1, -1, 2],
        [3, -3, 1],
      ];
      return mnozhiteli.filter(([a, b]) => a * 1 + b === 0).reduce((s, [, , m]) => s + m, 0);
    },
    level: B,
    source: K('primer-kratnost'),
  },
  {
    id: '16-kratnost-v',
    task: 16,
    topic: 'kratnost',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $(x-3)^2(x+2)(x-6)<0$?',
    back: 'Нуль $3$ чётной кратности — знак не меняется, сама точка выколота. Решение $(-2;\\,3)\\cup(3;\\,6)$, целые: $-1$, $0$, $1$, $2$, $4$, $5$ — всего $6$.',
    otvet: '6',
    proverka: () => skolko((x) => (x - 3) ** 2 * (x + 2) * (x - 6) < 0),
    level: E,
    source: K('kratnost'),
  },
  {
    id: '16-kratnost2-v',
    task: 16,
    topic: 'kratnost',
    type: 'vychislenie',
    front: 'Найдите наименьшее целое решение неравенства $(x+1)^2(x-4)>0$.',
    back: '$(x+1)^2>0$ при $x\\ne-1$, поэтому нужно $x-4>0$: решение $(4;\\,+\\infty)$, наименьшее целое — $5$.',
    otvet: '5',
    proverka: () => naimenshee((x) => (x + 1) ** 2 * (x - 4) > 0),
    level: B,
    source: K('kratnost'),
  },
  {
    id: '16-kvadrat-l',
    task: 16,
    topic: 'kratnost',
    type: 'verno',
    front: 'Неравенство $(x-5)^2>0$ верно при всех $x$.',
    verno: false,
    back: 'Неверно: при $x=5$ выражение равно $0$. Ответ $(-\\infty;\\,5)\\cup(5;\\,+\\infty)$.',
    level: E,
    source: K('parabola'),
  },
  {
    id: '16-parabola-ch',
    task: 16,
    topic: 'kratnost',
    type: 'chertezh',
    front: 'Эскиз параболы $y=(x-5)^2$. Решите по нему неравенство $(x-5)^2>0$.',
    back: 'Парабола **касается** оси в точке $5$ и выше оси везде, кроме неё: $x\\in(-\\infty;\\,5)\\cup(5;\\,+\\infty)$.',
    figure: { dvizhok: 'graph', scena: RIS_PARABOLA },
    level: B,
    source: K('parabola'),
  },

  /* ── Ограничения (ОДЗ) ── */
  {
    id: '16-odz',
    task: 16,
    topic: 'odz',
    type: 'svoystvo',
    front: 'Откуда в неравенстве берутся ограничения (ОДЗ)?',
    back: 'Из условий, **при которых выражение имеет смысл**: знаменатель, корень, логарифм, тангенс и котангенс.',
    level: B,
    source: K('ogranicheniya'),
  },
  {
    id: '16-znamenatel',
    task: 16,
    topic: 'odz',
    type: 'svoystvo',
    front: 'Какое ограничение даёт выражение $\\dfrac{1}{f(x)}$?',
    back: 'Знаменатель не равен нулю: $f(x)\\ne0$.',
    level: B,
    source: K('ogranicheniya'),
  },
  {
    id: '16-koren',
    task: 16,
    topic: 'odz',
    type: 'svoystvo',
    front: 'Какое ограничение даёт выражение $\\sqrt{f(x)}$?',
    back: 'Под корнем неотрицательное число: $f(x)\\ge0$.',
    level: B,
    source: K('ogranicheniya'),
  },
  {
    id: '16-koren-znam-l',
    task: 16,
    topic: 'odz',
    type: 'verno',
    front: 'Для выражения $\\dfrac{1}{\\sqrt{f(x)}}$ достаточно условия $f(x)\\ge0$.',
    verno: false,
    back: 'Неверно: корень стоит в знаменателе и не может быть нулём, поэтому $f(x)>0$.',
    level: E,
    source: K('ogranicheniya'),
  },
  {
    id: '16-log',
    task: 16,
    topic: 'odz',
    type: 'svoystvo',
    front: 'Какие ограничения даёт $\\log_a f(x)$?',
    back: '$f(x)>0$, $a>0$, $a\\ne1$.',
    level: E,
    source: K('ogranicheniya'),
  },
  {
    id: '16-log-osn-l',
    task: 16,
    topic: 'odz',
    type: 'verno',
    front: 'Выражение $\\log_x 5$ имеет смысл при $x=1$.',
    verno: false,
    back: 'Неверно: основание логарифма $a>0$ и $a\\ne1$.',
    level: B,
    source: K('ogranicheniya'),
  },
  {
    id: '16-tg',
    task: 16,
    topic: 'odz',
    type: 'svoystvo',
    front: 'При каких $x$ не определены $\\operatorname{tg}x$ и $\\operatorname{ctg}x$?',
    back: '$\\operatorname{tg}x$: $x\\ne\\dfrac{\\pi}{2}+\\pi n$; $\\operatorname{ctg}x$: $x\\ne\\pi n$, $n\\in\\mathbb{Z}$.',
    level: E,
    source: K('ogranicheniya'),
  },
  {
    id: '16-odz-v',
    task: 16,
    topic: 'odz',
    type: 'vychislenie',
    front: 'Сколько целых чисел входит в ОДЗ выражения $\\sqrt{x+2}+\\dfrac{1}{\\sqrt{4-x}}$?',
    back: 'Под корнем $x+2\\ge0$, корень в знаменателе — $4-x>0$. ОДЗ $[-2;\\,4)$, целые: от $-2$ до $3$ — всего $6$.',
    otvet: '6',
    proverka: () => skolko((x) => x + 2 >= 0 && 4 - x > 0 && Number.isFinite(1 / Math.sqrt(4 - x))),
    level: E,
    source: K('ogranicheniya'),
  },
  {
    id: '16-log-v',
    task: 16,
    topic: 'odz',
    type: 'vychislenie',
    front: 'Найдите наименьшее целое $x$, при котором имеет смысл $\\log_3(2x-7)$.',
    back: '$2x-7>0\\Rightarrow x>3{,}5$. Наименьшее целое — $4$.',
    otvet: '4',
    proverka: () => naimenshee((x) => Number.isFinite(Math.log(2 * x - 7)) && 2 * x - 7 > 0),
    level: B,
    source: K('ogranicheniya'),
  },
  {
    id: '16-odz-sistema-l',
    task: 16,
    topic: 'odz',
    type: 'verno',
    front: 'Если ограничений несколько, их решают системой.',
    verno: true,
    back: 'Верно: выражение имеет смысл, когда выполнены **все** условия сразу — это система.',
    level: B,
    source: K('ogranicheniya'),
  },

  /* ── Системы неравенств ── */
  {
    id: '16-sistema',
    task: 16,
    topic: 'sistemy',
    type: 'svoystvo',
    front: 'Алгоритм решения системы неравенств?',
    back: '1) Решить каждое неравенство отдельно.\n2) Изобразить решения на числовых прямых друг под другом.\n3) Найти **пересечение** всех решений.',
    level: E,
    source: K('sistema'),
  },
  {
    id: '16-peresechenie-l',
    task: 16,
    topic: 'sistemy',
    type: 'verno',
    front: 'Решение системы неравенств — объединение решений всех её неравенств.',
    verno: false,
    back: 'Неверно: **пересечение** — подходят только $x$, которые решают все неравенства сразу.',
    level: B,
    source: K('sistema'),
  },
  {
    id: '16-sistema-v',
    task: 16,
    topic: 'sistemy',
    type: 'vychislenie',
    front:
      'Сколько целых решений у системы $\\begin{cases}x>-4,\\\\ x\\le3,\\\\ x\\ne1\\end{cases}$?',
    back: 'Пересечение: $(-4;\\,1)\\cup(1;\\,3]$. Целые: $-3$, $-2$, $-1$, $0$, $2$, $3$ — всего $6$.',
    otvet: '6',
    proverka: () => skolko((x) => x > -4 && x <= 3 && x !== 1),
    level: B,
    source: K('sistema'),
  },
  {
    id: '16-sistema2-v',
    task: 16,
    topic: 'sistemy',
    type: 'vychislenie',
    front:
      'Найдите наибольшее целое решение системы $\\begin{cases}(x-1)(x-5)<0,\\\\ x\\le3.\\end{cases}$',
    back: 'Первое: $(1;\\,5)$, второе: $(-\\infty;\\,3]$. Пересечение $(1;\\,3]$, наибольшее целое — $3$.',
    otvet: '3',
    proverka: () => naibolshee((x) => (x - 1) * (x - 5) < 0 && x <= 3),
    level: E,
    source: K('sistema'),
  },
  {
    id: '16-sistema3-v',
    task: 16,
    topic: 'sistemy',
    type: 'vychislenie',
    front:
      'Сколько целых решений у системы $\\begin{cases}(x+2)(x-6)<0,\\\\ (x-1)(x-9)>0\\end{cases}$?',
    back: 'Первое: $(-2;\\,6)$, второе: $(-\\infty;\\,1)\\cup(9;\\,+\\infty)$. Пересечение $(-2;\\,1)$, целые $-1$ и $0$ — всего $2$.',
    otvet: '2',
    proverka: () => skolko((x) => (x + 2) * (x - 6) < 0 && (x - 1) * (x - 9) > 0),
    level: E,
    source: K('sistema'),
  },

  /* ── Модуль и корень (глава 7) ── */
  {
    id: '16-modul-menshe',
    task: 16,
    topic: 'modul-koren',
    type: 'formula',
    front: 'Чему равносильно неравенство $|f|<g$?',
    back: 'Двойному неравенству $-g<f<g$, то есть системе $\\begin{cases}f<g,\\\\ f>-g.\\end{cases}$',
    level: E,
    source: 'irracionalnye-modul',
  },
  {
    id: '16-modul-bolshe',
    task: 16,
    topic: 'modul-koren',
    type: 'formula',
    front: 'Чему равносильно неравенство $|f|>g$?',
    back: 'Совокупности $\\left[\\begin{aligned}&f>g,\\\\ &f<-g.\\end{aligned}\\right.$',
    pochemu: 'Модуль больше $g$, если само выражение больше $g$ или меньше $-g$.',
    level: E,
    source: 'irracionalnye-modul',
  },
  {
    id: '16-modul-raznost',
    task: 16,
    topic: 'modul-koren',
    type: 'formula',
    front: 'Какое выражение того же знака заменяет разность модулей $|f|-|g|$?',
    back: '$(f-g)(f+g)$',
    pochemu:
      '$|f|-|g|$ и $f^2-g^2=(f-g)(f+g)$ одного знака: оба положительны ровно тогда, когда $|f|>|g|$.',
    level: E,
    source: 'irracionalnye-modul',
  },
  {
    id: '16-modul-v',
    task: 16,
    topic: 'modul-koren',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $|2x-3|\\le|x+1|$?',
    back: '$(2x-3-x-1)(2x-3+x+1)\\le0$, то есть $(x-4)(3x-2)\\le0$: $x\\in\\left[\\frac{2}{3};\\,4\\right]$. Целые: $1$, $2$, $3$, $4$ — всего $4$.',
    otvet: '4',
    proverka: () => skolko((x) => Math.abs(2 * x - 3) <= Math.abs(x + 1)),
    level: E,
    source: 'irracionalnye-modul',
  },
  {
    id: '16-koren-menshe',
    task: 16,
    topic: 'modul-koren',
    type: 'formula',
    front: 'Чему равносильно неравенство $\\sqrt{f}<g$?',
    back: 'Системе $\\begin{cases}f\\ge0,\\\\ g>0,\\\\ f<g^2.\\end{cases}$',
    pochemu:
      'Корень определён при $f\\ge0$ и неотрицателен, поэтому $g$ обязано быть положительным.',
    level: E,
    source: 'irracionalnye-koren',
  },
  {
    id: '16-koren-bolshe',
    task: 16,
    topic: 'modul-koren',
    type: 'svoystvo',
    front: 'Неравенство $\\sqrt{f}>g$. Какие два случая разбирают?',
    back: '1) $g<0$ — тогда достаточно $f\\ge0$.\n2) $g\\ge0$ — тогда обе части можно возвести в квадрат: $f>g^2$.',
    level: E,
    source: 'irracionalnye-koren',
  },
  {
    id: '16-koren-kvadrat-l',
    task: 16,
    topic: 'modul-koren',
    type: 'verno',
    front: 'Неравенство $\\sqrt{x+5}<x-1$ равносильно неравенству $x+5<(x-1)^2$.',
    verno: false,
    back: 'Неверно: нужны ещё условия $x+5\\ge0$ и $x-1>0$. Например, $x=-5$ подходит ко второму неравенству, но $\\sqrt{0}<-6$ ложно.',
    level: E,
    source: 'irracionalnye-koren',
  },
  {
    id: '16-koren-v',
    task: 16,
    topic: 'modul-koren',
    type: 'vychislenie',
    front: 'Найдите наименьшее целое решение неравенства $\\sqrt{x+5}<x-1$.',
    back: 'Условия: $x>1$ и $x+5<(x-1)^2\\Leftrightarrow (x-4)(x+1)>0$. Вместе: $x>4$. Наименьшее целое — $5$.',
    otvet: '5',
    proverka: () => naimenshee((x) => x + 5 >= 0 && Math.sqrt(x + 5) < x - 1),
    level: E,
    source: 'irracionalnye-koren',
  },
  {
    id: '16-koren-mnozhitel-v',
    task: 16,
    topic: 'modul-koren',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $(x-3)\\sqrt{x+1}\\le0$?',
    back: 'Либо $x+1=0$, то есть $x=-1$, либо $x+1>0$ и $x\\le3$. Решение $[-1;\\,3]$, целые: $-1$, $0$, $1$, $2$, $3$ — всего $5$.',
    otvet: '5',
    proverka: () => skolko((x) => x + 1 >= 0 && (x - 3) * Math.sqrt(x + 1) <= 0),
    level: E,
    source: 'irracionalnye-koren',
  },

  /* ── Метод замены множителя (глава 8) ── */
  {
    id: '16-zamena-ideya',
    task: 16,
    topic: 'zamena',
    type: 'svoystvo',
    front: 'В чём идея метода замены множителя?',
    back: 'Сложный множитель заменяют простым, который на ОДЗ имеет **тот же знак** и те же нули. Знаки выражения не меняются — дальше метод интервалов.',
    level: E,
    source: 'zamena-ideya',
  },
  {
    id: '16-zamena-pokaz',
    task: 16,
    topic: 'zamena',
    type: 'formula',
    front: 'Чем заменяют множитель $a^{f}-a^{g}$?',
    back: '$(a-1)(f-g)$',
    pochemu:
      'При $a>1$ степень растёт, при $0<a<1$ убывает — множитель $a-1$ учитывает оба случая.',
    level: E,
    source: 'zamena-tablica',
  },
  {
    id: '16-zamena-log',
    task: 16,
    topic: 'zamena',
    type: 'formula',
    front: 'Чем заменяют множитель $\\log_a f-\\log_a g$?',
    back: '$(a-1)(f-g)$ — на ОДЗ: $f>0$, $g>0$, $a>0$, $a\\ne1$.',
    level: E,
    source: 'zamena-tablica',
  },
  {
    id: '16-zamena-log1',
    task: 16,
    topic: 'zamena',
    type: 'formula',
    front: 'Чем заменяют множитель $\\log_a f$?',
    back: '$(a-1)(f-1)$',
    pochemu: '$\\log_a f=\\log_a f-\\log_a 1$ — частный случай разности логарифмов.',
    level: E,
    source: 'zamena-tablica',
  },
  {
    id: '16-zamena-koren',
    task: 16,
    topic: 'zamena',
    type: 'formula',
    front: 'Чем заменяют множитель $\\sqrt{f}-\\sqrt{g}$?',
    back: '$f-g$ — при условиях $f\\ge0$, $g\\ge0$.',
    level: E,
    source: 'zamena-tablica',
  },
  {
    id: '16-zamena-odz-l',
    task: 16,
    topic: 'zamena',
    type: 'verno',
    front: 'После замены множителя ОДЗ исходного неравенства можно не учитывать.',
    verno: false,
    back: 'Неверно: замена сохраняет знак только на ОДЗ. Например, $\\log_2 x$ заменяют на $x-1$, но $x\\le0$ в ответ попасть не может.',
    level: E,
    source: 'zamena-algoritm',
  },
  {
    id: '16-zamena-v',
    task: 16,
    topic: 'zamena',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $(3^x-9)(x+4)\\le0$?',
    back: '$3^x-3^2\\to(3-1)(x-2)$, поэтому $(x-2)(x+4)\\le0$: $x\\in[-4;\\,2]$. Целых — $7$.',
    otvet: '7',
    proverka: () => skolko((x) => (3 ** x - 9) * (x + 4) <= 0),
    level: E,
    source: 'zamena-tablica',
  },
  {
    id: '16-zamena-v2',
    task: 16,
    topic: 'zamena',
    type: 'vychislenie',
    front: 'Найдите наименьшее целое решение неравенства $\\log_{x}(2x+3)\\le2$.',
    back: 'ОДЗ: $x>0$, $x\\ne1$. Замена: $(x-1)(2x+3-x^2)\\le0\\Leftrightarrow(x-1)(3-x)(x+1)\\le0$. С ОДЗ: $(0;\\,1)\\cup[3;\\,+\\infty)$. Наименьшее целое — $3$.',
    otvet: '3',
    proverka: () =>
      naimenshee((x) => x > 0 && x !== 1 && Math.log(2 * x + 3) / Math.log(x) <= 2 + 1e-12),
    level: E,
    source: 'zamena-algoritm',
  },

  /* ── Показательные (глава 9) ── */
  {
    id: '16-pokaz-osnova',
    task: 16,
    topic: 'pokazatelnye',
    type: 'svoystvo',
    front: 'Как перейти от $a^{f}>a^{g}$ к неравенству для показателей?',
    back: 'При $a>1$ — $f>g$, знак **сохраняется**.\nПри $0<a<1$ — $f<g$, знак **меняется**.',
    level: B,
    source: 'pokaz-osnova',
  },
  {
    id: '16-pokaz-l',
    task: 16,
    topic: 'pokazatelnye',
    type: 'verno',
    front: 'Неравенство $\\left(\\frac{1}{3}\\right)^{x}>\\frac{1}{9}$ равносильно $x>2$.',
    verno: false,
    back: 'Неверно: основание $\\frac{1}{3}<1$, знак меняется — $x<2$.',
    level: B,
    source: 'pokaz-osnova',
  },
  {
    id: '16-pokaz-polozhitelno-l',
    task: 16,
    topic: 'pokazatelnye',
    type: 'verno',
    front: 'Неравенство $3^x>-2$ верно при всех $x$.',
    verno: true,
    back: 'Верно: $3^x>0$ при любом $x$, а $0>-2$.',
    level: B,
    source: 'pokaz-osnova',
  },
  {
    id: '16-pokaz-zamena',
    task: 16,
    topic: 'pokazatelnye',
    type: 'svoystvo',
    front: 'В неравенстве с $4^x$ и $2^x$ делают замену $t=2^x$. Какое ограничение у $t$?',
    back: '$t>0$: степень с положительным основанием положительна. Решение для $t$ пересекаем с $t>0$, потом — обратная замена.',
    level: E,
    source: 'pokaz-priemy',
  },
  {
    id: '16-pokaz-v',
    task: 16,
    topic: 'pokazatelnye',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $7^{2x-5}<7^{x-1}$.',
    back: 'Основание $7>1$: $2x-5<x-1$, то есть $x<4$. Наибольшее целое — $3$.',
    otvet: '3',
    proverka: () => naibolshee((x) => 7 ** (2 * x - 5) < 7 ** (x - 1)),
    level: B,
    source: 'pokaz-osnova',
  },
  {
    id: '16-pokaz-v2',
    task: 16,
    topic: 'pokazatelnye',
    type: 'vychislenie',
    front:
      'Сколько целых решений у неравенства $\\left(\\frac{1}{3}\\right)^{x^2-2x}>\\frac{1}{27}$?',
    back: 'Основание меньше $1$: $x^2-2x<3\\Leftrightarrow(x-3)(x+1)<0$, $x\\in(-1;\\,3)$. Целые: $0$, $1$, $2$ — всего $3$.',
    otvet: '3',
    proverka: () => skolko((x) => (1 / 3) ** (x * x - 2 * x) > 1 / 27 + 1e-15),
    level: E,
    source: 'pokaz-osnova',
  },
  {
    id: '16-pokaz-v3',
    task: 16,
    topic: 'pokazatelnye',
    type: 'vychislenie',
    front: 'Найдите наибольшее целое решение неравенства $4^x-3\\cdot2^x-4\\le0$.',
    back: '$t=2^x>0$: $(t-4)(t+1)\\le0$, с $t>0$ — $0<t\\le4$. Значит, $2^x\\le2^2$, $x\\le2$. Наибольшее целое — $2$.',
    otvet: '2',
    proverka: () => naibolshee((x) => 4 ** x - 3 * 2 ** x - 4 <= 0),
    level: E,
    source: 'pokaz-priemy',
  },

  /* ── Логарифмические (глава 10) ── */
  {
    id: '16-log-osnova',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'formula',
    front: 'Чему равносильно $\\log_a f>\\log_a g$ при $a>1$ и при $0<a<1$?',
    back: 'При $a>1$: $\\begin{cases}f>g,\\\\ g>0.\\end{cases}$\nПри $0<a<1$: $\\begin{cases}f<g,\\\\ f>0.\\end{cases}$',
    pochemu:
      'Положительность достаточно потребовать от меньшего выражения — большее положительно само.',
    level: E,
    source: 'log-osnova',
  },
  {
    id: '16-log-chislo',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'formula',
    front: 'Как записать число $b$ логарифмом по основанию $a$?',
    back: '$b=\\log_a a^b$. Например, $2=\\log_3 9$, $-1=\\log_{\\frac{1}{2}}2$.',
    level: B,
    source: 'log-osnova',
  },
  {
    id: '16-log-odz-l',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'verno',
    front: 'Неравенство $\\log_2(x-1)<3$ равносильно неравенству $x-1<8$.',
    verno: false,
    back: 'Неверно: нужно ещё $x-1>0$. Ответ $(1;\\,9)$, а не $(-\\infty;\\,9)$.',
    level: B,
    source: 'log-osnova',
  },
  {
    id: '16-log-kvadrat-l',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'verno',
    front: 'При всех $x\\ne0$ верно $\\log_2 x^2=2\\log_2 x$.',
    verno: false,
    back: 'Неверно: $\\log_2 x^2=2\\log_2|x|$. При $x<0$ правая часть $2\\log_2 x$ не определена.',
    level: E,
    source: 'log-osnova',
  },
  {
    id: '16-log-peremennoe',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'svoystvo',
    front: 'Основание логарифма зависит от $x$. Как решать $\\log_p f>\\log_p g$?',
    back: 'Разобрать два случая: $0<p<1$ (знак меняется) и $p>1$ (знак сохраняется) — или сразу заменить множителем $(p-1)(f-g)>0$ на ОДЗ.',
    level: E,
    source: 'log-peremennoe',
  },
  {
    id: '16-log-tseloe-v',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $\\log_3(x-2)<2$?',
    back: '$0<x-2<9$, то есть $x\\in(2;\\,11)$. Целые: от $3$ до $10$ — всего $8$.',
    otvet: '8',
    proverka: () => skolko((x) => x - 2 > 0 && Math.log(x - 2) / Math.log(3) < 2 - 1e-12),
    level: B,
    source: 'log-osnova',
  },
  {
    id: '16-log-v2',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $\\log_{\\frac{1}{2}}(x+1)\\ge-2$?',
    back: 'Основание меньше $1$: $0<x+1\\le4$, то есть $x\\in(-1;\\,3]$. Целые: $0$, $1$, $2$, $3$ — всего $4$.',
    otvet: '4',
    proverka: () => skolko((x) => x + 1 > 0 && -Math.log2(x + 1) >= -2),
    level: B,
    source: 'log-osnova',
  },
  {
    id: '16-log-v3',
    task: 16,
    topic: 'logarifmicheskie',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $\\log_{2}^{2}x-3\\log_{2}x+2\\le0$?',
    back: '$t=\\log_2 x$: $(t-1)(t-2)\\le0$, $1\\le t\\le2$, то есть $2\\le x\\le4$. Целые: $2$, $3$, $4$ — всего $3$.',
    otvet: '3',
    proverka: () => skolko((x) => x > 0 && Math.log2(x) ** 2 - 3 * Math.log2(x) + 2 <= 0),
    level: E,
    source: 'log-zamena',
  },

  /* ── Комбинированные (глава 11) ── */
  {
    id: '16-komb-plan',
    task: 16,
    topic: 'kombinirovannye',
    type: 'svoystvo',
    front: 'Общий план решения комбинированного неравенства?',
    back: '1) ОДЗ — подробно.\n2) Вид «произведение или дробь $\\vee\\;0$».\n3) Множители постоянного знака — отбросить или учесть отдельно.\n4) Остальные — замена множителя.\n5) Метод интервалов, ответ с учётом ОДЗ.',
    level: E,
    source: 'komb-plan',
  },
  {
    id: '16-komb-postoyannyy',
    task: 16,
    topic: 'kombinirovannye',
    type: 'svoystvo',
    front: 'Что делать с множителями $x^2+4$ и $3^x$ в неравенстве?',
    back: 'Они **положительны** при всех $x$: на них делят, знак неравенства не меняется.',
    level: B,
    source: 'komb-plan',
  },
  {
    id: '16-komb-koren',
    task: 16,
    topic: 'kombinirovannye',
    type: 'formula',
    front: 'Чему равносильно неравенство $f\\cdot\\sqrt{g}\\ge0$?',
    back: 'Совокупности: $g=0$ или $\\begin{cases}g>0,\\\\ f\\ge0.\\end{cases}$',
    pochemu: 'Где корень равен нулю, произведение равно нулю — неравенство уже верно.',
    level: E,
    source: 'komb-koren',
  },
  {
    id: '16-komb-koren-l',
    task: 16,
    topic: 'kombinirovannye',
    type: 'verno',
    front: 'Неравенство $\\sqrt{x+3}\\cdot(5^x-25)\\ge0$ равносильно неравенству $5^x\\ge25$.',
    verno: false,
    back: 'Неверно: делить на корень можно только при $x+3>0$. Точка $x=-3$ тоже решение: ответ $\\{-3\\}\\cup[2;\\,+\\infty)$.',
    level: E,
    source: 'komb-koren',
  },
  {
    id: '16-komb-stepen',
    task: 16,
    topic: 'kombinirovannye',
    type: 'svoystvo',
    front: 'Как решать неравенство вида $x^{\\log_a x}\\vee c$?',
    back: 'Обе части положительны — логарифмируем по основанию $a>1$: $\\log_a^2 x\\vee\\log_a c$. Дальше замена $t=\\log_a x$.',
    level: E,
    source: 'komb-stepen',
  },
  {
    id: '16-komb-v',
    task: 16,
    topic: 'kombinirovannye',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $(4^x-8)\\cdot\\log_3(x+2)\\le0$?',
    back: 'ОДЗ $x>-2$. Замена: $(2x-3)(x+1)\\le0$, $x\\in\\left[-1;\\,\\frac{3}{2}\\right]$. Целые: $-1$, $0$, $1$ — всего $3$.',
    otvet: '3',
    proverka: () => skolko((x) => x + 2 > 0 && (4 ** x - 8) * Math.log(x + 2) <= 0),
    level: E,
    source: 'komb-plan',
  },
  {
    id: '16-komb-v2',
    task: 16,
    topic: 'kombinirovannye',
    type: 'vychislenie',
    front: 'Сколько целых решений у неравенства $\\dfrac{\\log_3(x^2)-2}{\\log_2(x+5)}\\le0$?',
    back: 'Замена: $\\dfrac{(x-3)(x+3)}{x+4}\\le0$, с ОДЗ — $(-5;\\,-4)\\cup[-3;\\,0)\\cup(0;\\,3]$. Целые: $-3$, $-2$, $-1$, $1$, $2$, $3$ — всего $6$.',
    otvet: '6',
    proverka: () =>
      skolko((x) => {
        if (x === 0 || x + 5 <= 0 || x + 5 === 1) return false;
        /* log₃9 в двоичной арифметике чуть больше 2: округляем числитель. */
        const ch = Math.round((Math.log(x * x) / Math.log(3) - 2) * 1e9) / 1e9;
        return ch / Math.log2(x + 5) <= 0;
      }),
    level: E,
    source: 'komb-plan',
  },
  {
    id: '16-komb-v3',
    task: 16,
    topic: 'kombinirovannye',
    type: 'vychislenie',
    front: 'Найдите наименьшее целое решение неравенства $x^{\\log_2 x}\\le16$.',
    back: 'Логарифмируем по основанию $2$: $\\log_2^2 x\\le4$, $-2\\le\\log_2 x\\le2$, то есть $\\frac{1}{4}\\le x\\le4$. Наименьшее целое — $1$.',
    otvet: '1',
    proverka: () => naimenshee((x) => x > 0 && x ** Math.log2(x) <= 16 + 1e-9),
    level: E,
    source: 'komb-stepen',
  },
];

/* ── Проверки формул: случайные x ── */

const proverki: ProverkaFormuly[] = [
  {
    kartochka: '16-razlozhit',
    sluchay: (rnd) => {
      const x = ot(rnd, -50, 50);
      return { poFormule: (x - 3) ** 2, pryamo: x * x - 6 * x + 9 };
    },
  },
  {
    kartochka: '16-vynesti',
    sluchay: (rnd) => {
      const x = ot(rnd, -50, 50);
      return { poFormule: 2 * (x - 3) ** 2, pryamo: (x - 3) * (2 * x - 6) };
    },
  },
];

const KOLODA_16: Koloda = {
  task: 16,
  slug: '16',
  title: 'Неравенства',
  teoriya: 'teoriya/',
  podtemy: [
    { id: 'osnovy', title: 'Основы' },
    { id: 'lineynye', title: 'Линейные' },
    { id: 'kvadratichnye', title: 'Квадратичные' },
    { id: 'intervaly', title: 'Метод интервалов' },
    { id: 'kratnost', title: 'Кратность нулей' },
    { id: 'odz', title: 'Ограничения (ОДЗ)' },
    { id: 'drobnye', title: 'Дробно-рациональные' },
    { id: 'sistemy', title: 'Системы неравенств' },
    { id: 'modul-koren', title: 'Модуль и корень' },
    { id: 'zamena', title: 'Замена множителя' },
    { id: 'pokazatelnye', title: 'Показательные' },
    { id: 'logarifmicheskie', title: 'Логарифмические' },
    { id: 'kombinirovannye', title: 'Комбинированные' },
  ],
  kartochki,
  proverki,
};

export default KOLODA_16;
