/**
 * Теория задания №8: откуда берутся тригонометрические формулы.
 *
 * Глава — разделы, раздел — блоки подряд. Формулы — KaTeX в `$…$`,
 * выносные — TeX без долларов. Каждая формула выводится из предыдущей:
 * косинус разности → косинус суммы → синусы → двойной угол → суммы и
 * разности функций.
 */

export interface Primer8 {
  uslovie: string;
  shagi: string[];
  otvet: string;
}

export type Blok8 =
  | { vid: 'p'; text: string }
  | { vid: 'formula'; tex: string }
  | { vid: 'shagi'; punkty: string[] }
  | { vid: 'ramka'; ton: 'zapomni' | 'layfhak'; metka?: string; text: string }
  /** «Важно» — всегда с примером (правило сайта, Callout). */
  | { vid: 'ramka'; ton: 'vazhno'; metka?: string; text: string; primer: Primer8 }
  | { vid: 'primer'; title?: string; primer: Primer8 };

export interface Razdel8 {
  id: string;
  title: string;
  lead?: string;
  bloki: Blok8[];
}

export const TEORIYA_8: Razdel8[] = [
  {
    id: 't8-kosinus-raznosti',
    title: 'Косинус разности',
    lead: 'Все формулы этой главы выводятся из одной — косинуса разности. Её получим из окружности и теоремы косинусов.',
    bloki: [
      {
        vid: 'p',
        text: 'Отметим на единичной окружности точки $A$ и $B$, повёрнутые от оси $Ox$ на углы $\\alpha$ и $\\beta$. По определению синуса и косинуса их координаты: $A(\\cos\\alpha;\\ \\sin\\alpha)$, $B(\\cos\\beta;\\ \\sin\\beta)$. Квадрат расстояния $AB$ найдём двумя способами.',
      },
      {
        vid: 'shagi',
        punkty: [
          '**По координатам.** $AB^2 = (\\cos\\alpha - \\cos\\beta)^2 + (\\sin\\alpha - \\sin\\beta)^2$. Раскрываем скобки и группируем: $\\cos^2\\alpha + \\sin^2\\alpha = 1$ и $\\cos^2\\beta + \\sin^2\\beta = 1$. Остаётся $AB^2 = 2 - 2(\\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta)$.',
          '**По теореме косинусов** в треугольнике $AOB$: $OA = OB = 1$, угол между ними $\\alpha - \\beta$. Значит, $AB^2 = 1^2 + 1^2 - 2 \\cdot 1 \\cdot 1 \\cdot \\cos(\\alpha - \\beta) = 2 - 2\\cos(\\alpha - \\beta)$.',
          '**Приравниваем** два выражения для $AB^2$: $2 - 2\\cos(\\alpha - \\beta) = 2 - 2(\\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta)$. Сокращаем двойки и минусы.',
        ],
      },
      {
        vid: 'formula',
        tex: '\\cos(\\alpha - \\beta) = \\cos\\alpha\\cos\\beta + \\sin\\alpha\\sin\\beta',
      },
      {
        vid: 'ramka',
        ton: 'zapomni',
        text: 'У косинуса разности **знак плюс**: косинусы с косинусами, синусы с синусами, и между ними — знак, противоположный знаку в скобках.',
      },
      {
        vid: 'primer',
        title: 'Косинус нетабличного угла',
        primer: {
          uslovie: 'Найдём $\\cos15^\\circ$.',
          shagi: [
            '$15^\\circ = 45^\\circ - 30^\\circ$ — разность табличных углов.',
            '$\\cos15^\\circ = \\cos45^\\circ\\cos30^\\circ + \\sin45^\\circ\\sin30^\\circ = \\dfrac{\\sqrt2}{2} \\cdot \\dfrac{\\sqrt3}{2} + \\dfrac{\\sqrt2}{2} \\cdot \\dfrac12 = \\dfrac{\\sqrt6 + \\sqrt2}{4}$.',
          ],
          otvet: '$\\cos15^\\circ = \\dfrac{\\sqrt6 + \\sqrt2}{4}$.',
        },
      },
    ],
  },
  {
    id: 't8-summa-i-siny',
    title: 'Косинус суммы, синус суммы и разности',
    lead: 'Остальные три формулы сложения получаются из косинуса разности заменой угла.',
    bloki: [
      {
        vid: 'p',
        text: '**Косинус суммы.** Запишем сумму как разность: $\\alpha + \\beta = \\alpha - (-\\beta)$. Косинус чётный, $\\cos(-\\beta) = \\cos\\beta$, а синус нечётный, $\\sin(-\\beta) = -\\sin\\beta$:',
      },
      {
        vid: 'formula',
        tex: '\\begin{aligned}\\cos(\\alpha + \\beta) &= \\cos\\alpha\\cos(-\\beta) \\\\ &\\quad + \\sin\\alpha\\sin(-\\beta) \\\\ &= \\cos\\alpha\\cos\\beta - \\sin\\alpha\\sin\\beta\\end{aligned}',
      },
      {
        vid: 'p',
        text: '**Синус суммы.** По формуле приведения $\\sin x = \\cos(90^\\circ - x)$. Угол $90^\\circ - (\\alpha + \\beta)$ запишем как $(90^\\circ - \\alpha) - \\beta$ и применим косинус разности. Затем снова приведение: $\\cos(90^\\circ - \\alpha) = \\sin\\alpha$, $\\sin(90^\\circ - \\alpha) = \\cos\\alpha$:',
      },
      {
        vid: 'formula',
        tex: '\\begin{aligned}\\sin(\\alpha + \\beta) &= \\cos\\big((90^\\circ - \\alpha) - \\beta\\big) \\\\ &= \\cos(90^\\circ - \\alpha)\\cos\\beta \\\\ &\\quad + \\sin(90^\\circ - \\alpha)\\sin\\beta \\\\ &= \\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta\\end{aligned}',
      },
      {
        vid: 'p',
        text: '**Синус разности** — та же замена $\\beta \\to -\\beta$, что и для косинуса суммы:',
      },
      {
        vid: 'formula',
        tex: '\\sin(\\alpha - \\beta) = \\sin\\alpha\\cos\\beta - \\cos\\alpha\\sin\\beta',
      },
      {
        vid: 'ramka',
        ton: 'zapomni',
        metka: 'Все четыре вместе',
        text: '$\\sin(\\alpha \\pm \\beta) = \\sin\\alpha\\cos\\beta \\pm \\cos\\alpha\\sin\\beta$ — синус «перемешивает» функции, знак тот же. $\\cos(\\alpha \\pm \\beta) = \\cos\\alpha\\cos\\beta \\mp \\sin\\alpha\\sin\\beta$ — косинус собирает одинаковые функции, знак обратный.',
      },
      {
        vid: 'primer',
        title: 'Свернуть по формуле',
        primer: {
          uslovie:
            'Найдём значение выражения $8\\sin17^\\circ\\cos13^\\circ + 8\\cos17^\\circ\\sin13^\\circ$.',
          shagi: [
            'Углы $17^\\circ$ и $13^\\circ$ не табличные, считать каждый множитель не нужно. Выносим $8$: в скобках $\\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta$ — синус суммы.',
            '$8\\sin(17^\\circ + 13^\\circ) = 8\\sin30^\\circ = 8 \\cdot \\dfrac12 = 4$.',
          ],
          otvet: '$4$.',
        },
      },
      {
        vid: 'ramka',
        ton: 'vazhno',
        text: 'Формулы приведения — частный случай формул сложения. Например, $\\cos(180^\\circ - \\alpha) = \\cos180^\\circ\\cos\\alpha + \\sin180^\\circ\\sin\\alpha = -\\cos\\alpha$. Забыл знак в приведении — выведи его так за полминуты.',
        primer: {
          uslovie: 'Выведем формулу для $\\sin(270^\\circ - \\alpha)$.',
          shagi: [
            'Синус разности: $\\sin(270^\\circ - \\alpha) = \\sin270^\\circ\\cos\\alpha - \\cos270^\\circ\\sin\\alpha$.',
            '$\\sin270^\\circ = -1$, $\\cos270^\\circ = 0$ — второе слагаемое пропадает.',
          ],
          otvet: '$\\sin(270^\\circ - \\alpha) = -\\cos\\alpha$.',
        },
      },
    ],
  },
  {
    id: 't8-dvoynoy',
    title: 'Двойной угол',
    lead: 'Формулы двойного угла — формулы суммы при $\\beta = \\alpha$.',
    bloki: [
      {
        vid: 'formula',
        tex: '\\begin{aligned}\\sin2\\alpha &= \\sin(\\alpha + \\alpha) \\\\ &= \\sin\\alpha\\cos\\alpha + \\cos\\alpha\\sin\\alpha \\\\ &= 2\\sin\\alpha\\cos\\alpha,\\\\ \\cos2\\alpha &= \\cos(\\alpha + \\alpha) \\\\ &= \\cos\\alpha\\cos\\alpha - \\sin\\alpha\\sin\\alpha \\\\ &= \\cos^2\\alpha - \\sin^2\\alpha.\\end{aligned}',
      },
      {
        vid: 'p',
        text: 'У косинуса двойного угла ещё два вида. Заменяем по основному тождеству $\\sin^2\\alpha = 1 - \\cos^2\\alpha$ или $\\cos^2\\alpha = 1 - \\sin^2\\alpha$:',
      },
      { vid: 'formula', tex: '\\cos2\\alpha = 2\\cos^2\\alpha - 1 = 1 - 2\\sin^2\\alpha' },
      {
        vid: 'ramka',
        ton: 'layfhak',
        text: 'Если в выражении $\\sin^2 - \\cos^2$ — это **минус** косинус двойного угла: $\\sin^2\\alpha - \\cos^2\\alpha = -\\cos2\\alpha$. А $(\\sin\\alpha \\pm \\cos\\alpha)^2 = 1 \\pm \\sin2\\alpha$.',
      },
      {
        vid: 'primer',
        primer: {
          uslovie: 'Найдём значение выражения $6\\sin^2 15^\\circ - 6\\cos^2 15^\\circ$.',
          shagi: [
            'Выносим $-6$: $-6(\\cos^2 15^\\circ - \\sin^2 15^\\circ) = -6\\cos30^\\circ$.',
            '$-6 \\cdot \\dfrac{\\sqrt3}{2} = -3\\sqrt3$.',
          ],
          otvet: '$-3\\sqrt3$.',
        },
      },
    ],
  },
  {
    id: 't8-summy-funkciy',
    title: 'Сумма и разность синусов и косинусов',
    lead: 'Сумму функций превращают в произведение: так появляется общий множитель, который сокращается.',
    bloki: [
      {
        vid: 'p',
        text: 'Сложим формулы синуса суммы и синуса разности. Слагаемые $\\cos x\\sin y$ взаимно уничтожаются:',
      },
      { vid: 'formula', tex: '\\sin(x + y) + \\sin(x - y) = 2\\sin x\\cos y' },
      {
        vid: 'p',
        text: 'Теперь обозначим $x + y = \\alpha$, $x - y = \\beta$. Складывая и вычитая эти равенства, находим $x = \\dfrac{\\alpha + \\beta}{2}$ — полусумма, $y = \\dfrac{\\alpha - \\beta}{2}$ — полуразность. Подставляем:',
      },
      {
        vid: 'formula',
        tex: '\\sin\\alpha + \\sin\\beta = 2\\sin\\dfrac{\\alpha + \\beta}{2}\\cos\\dfrac{\\alpha - \\beta}{2}',
      },
      {
        vid: 'p',
        text: 'Так же получаются остальные три. Вычитаем синусы: $\\sin(x + y) - \\sin(x - y) = 2\\cos x\\sin y$. Складываем косинусы: $\\cos(x + y) + \\cos(x - y) = 2\\cos x\\cos y$. Вычитаем косинусы: $\\cos(x + y) - \\cos(x - y) = -2\\sin x\\sin y$. После той же замены:',
      },
      {
        vid: 'formula',
        tex: '\\begin{aligned}\\sin\\alpha - \\sin\\beta &= 2\\cos\\dfrac{\\alpha + \\beta}{2}\\sin\\dfrac{\\alpha - \\beta}{2},\\\\ \\cos\\alpha + \\cos\\beta &= 2\\cos\\dfrac{\\alpha + \\beta}{2}\\cos\\dfrac{\\alpha - \\beta}{2},\\\\ \\cos\\alpha - \\cos\\beta &= -2\\sin\\dfrac{\\alpha + \\beta}{2}\\sin\\dfrac{\\alpha - \\beta}{2}.\\end{aligned}',
      },
      {
        vid: 'ramka',
        ton: 'vazhno',
        text: 'В разности косинусов **минус** перед двойкой. Сомневаешься — проверь на удобных углах.',
        primer: {
          uslovie: 'Проверим знак при $\\alpha = 0$, $\\beta = 90^\\circ$.',
          shagi: [
            'Слева: $\\cos0 - \\cos90^\\circ = 1 - 0 = 1$.',
            'Справа: $-2\\sin45^\\circ\\sin(-45^\\circ) = -2 \\cdot \\dfrac{\\sqrt2}{2} \\cdot \\left(-\\dfrac{\\sqrt2}{2}\\right) = 1$.',
          ],
          otvet: 'Совпало — с минусом формула верна.',
        },
      },
      {
        vid: 'primer',
        primer: {
          uslovie:
            'Найдём значение выражения $\\dfrac{5(\\sin39^\\circ + \\sin15^\\circ)}{\\sin27^\\circ\\cos12^\\circ}$.',
          shagi: [
            'Полусумма углов $\\dfrac{39^\\circ + 15^\\circ}{2} = 27^\\circ$, полуразность $\\dfrac{39^\\circ - 15^\\circ}{2} = 12^\\circ$.',
            '$\\sin39^\\circ + \\sin15^\\circ = 2\\sin27^\\circ\\cos12^\\circ$, и дробь равна $\\dfrac{5 \\cdot 2\\sin27^\\circ\\cos12^\\circ}{\\sin27^\\circ\\cos12^\\circ} = 10$.',
          ],
          otvet: '$10$.',
        },
      },
    ],
  },
];
