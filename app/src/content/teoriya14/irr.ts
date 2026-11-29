import type { Punkt14 } from '@/lib/zadanie14/teoriyaTipy';

/**
 * Глава «Иррациональные уравнения»: равносильные переходы с корнем и
 * их применение в уравнениях с отбором. Приёмы — по курсу
 * («сторонний курс, том 2, ч. 1», равносильные переходы и
 * комбинированные уравнения) и по пособию А. Х. Шахмейстера
 * «Иррациональные уравнения и неравенства» (практикум 1). Тексты и
 * примеры — свои.
 */

const P1: Punkt14 = {
  id: 't-irr-1-odz',
  no: '4.1',
  title: 'Корень: смысл и ОДЗ',
  bloki: [
    {
      vid: 'p',
      text: 'В школьной программе $\\sqrt{a}$ — **арифметический** корень: определён только при $a\\ge0$ и сам неотрицателен. Из этого два условия, о которых нельзя забывать: подкоренное выражение $\\ge0$ (ОДЗ) и сам корень $\\ge0$.',
    },
    {
      vid: 'ramka',
      ton: 'layfhak',
      text: 'Начинай с ОДЗ: иногда она пустая, и решать ничего не надо.',
      primer: {
        uslovie: 'Решим уравнение $\\sqrt{x-13}-\\sqrt{10-x}=2$.',
        shagi: [
          'ОДЗ: $\\left\\{\\begin{aligned}&x-13\\ge0,\\\\&10-x\\ge0\\end{aligned}\\right.\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&x\\ge13,\\\\&x\\le10.\\end{aligned}\\right.$',
          'Таких $x$ нет — уравнение не определено ни при одном $x$.',
        ],
        otvet: 'корней нет.',
      },
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: 'Корень неотрицателен. Если на ОДЗ правая часть отрицательна, корней нет — возводить в квадрат незачем.',
      primer: {
        uslovie: 'Решим уравнение $\\sqrt{x}+\\sqrt{x-2}=1-x$.',
        shagi: [
          'ОДЗ: $x\\ge2$. Левая часть — сумма корней, она $\\ge0$.',
          'Правая часть при $x\\ge2$ не больше $1-2=-1<0$. Неотрицательное число не равно отрицательному.',
        ],
        otvet: 'корней нет.',
      },
    },
  ],
};

const P2: Punkt14 = {
  id: 't-irr-2-kvadrat',
  no: '4.2',
  title: 'Корень равен выражению',
  bloki: [
    {
      vid: 'p',
      text: 'Возведение в квадрат — не равносильный переход: из $a=b$ следует $a^2=b^2$, но не наоборот ($(-3)^2=3^2$). Поэтому при возведении появляются **посторонние корни** — те, где правая часть отрицательна.',
    },
    {
      vid: 'p',
      text: 'Равносильность возвращает условие на знак правой части:',
    },
    {
      vid: 'formula',
      tex: '\\sqrt{f}=g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g^2,\\\\&g\\ge0.\\end{aligned}\\right.',
    },
    {
      vid: 'p',
      text: '**Почему не нужно условие $f\\ge0$.** В корнях системы $f=g^2$, а квадрат любого числа неотрицателен — ОДЗ корня выполнена автоматически. В части 1 это можно не писать. В части 2 обоснование пишем: «условие $f\\ge0$ выполнено, так как $f=g^2\\ge0$».',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: 'Возводим в квадрат **только вместе** с условием $g\\ge0$. Без него получим лишние корни.',
      primer: {
        uslovie: 'Решим уравнение $\\sqrt{2x-3}=x-3$.',
        shagi: [
          '$\\sqrt{2x-3}=x-3\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&2x-3=(x-3)^2,\\\\&x-3\\ge0\\end{aligned}\\right.\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&x^2-8x+12=0,\\\\&x\\ge3.\\end{aligned}\\right.$',
          'Корни квадратного уравнения: $x=6$ и $x=2$. Условию $x\\ge3$ отвечает только $x=6$.',
          'Проверим постороннее $x=2$: слева $\\sqrt{1}=1$, справа $2-3=-1$. Без условия его бы записали в ответ.',
        ],
        otvet: '$x=6$.',
      },
    },
    {
      vid: 'primer',
      title: 'Тригонометрия под корнем',
      primer: {
        uslovie: 'Решим уравнение $\\sqrt{1-\\sin x}=\\cos x$.',
        shagi: [
          '$\\left\\{\\begin{aligned}&1-\\sin x=\\cos^2x,\\\\&\\cos x\\ge0.\\end{aligned}\\right.$ Заменяем $\\cos^2x=1-\\sin^2x$: $\\sin x(\\sin x-1)=0$.',
          '$\\sin x=0$ — точки $0$ и $\\pi$; условие $\\cos x\\ge0$ оставляет только $0$. $\\sin x=1$ — точка $\\dfrac{\\pi}{2}$, там $\\cos x=0$, подходит.',
        ],
        otvet: '$x=2\\pi k$, $x=\\dfrac{\\pi}{2}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

const P3: Punkt14 = {
  id: 't-irr-3-koren-koren',
  no: '4.3',
  title: 'Корень равен корню',
  bloki: [
    {
      vid: 'formula',
      tex: '\\sqrt{f}=\\sqrt{g}\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&g\\ge0.\\end{aligned}\\right.',
    },
    {
      vid: 'p',
      text: 'Хватит одного условия: подкоренные выражения равны, значит, если одно неотрицательно, то и другое. Выбирай то, что проще.',
    },
    {
      vid: 'ramka',
      ton: 'zapomni',
      text: 'Условие $\\ge0$ — к одному подкоренному, к более простому.',
      primer: {
        uslovie: 'Решим уравнение $\\sqrt{\\cos 2x}=\\sqrt{-\\sin x}$.',
        shagi: [
          'Проще условие $-\\sin x\\ge0$: $\\left\\{\\begin{aligned}&\\cos 2x=-\\sin x,\\\\&\\sin x\\le0.\\end{aligned}\\right.$',
          '$1-2\\sin^2x=-\\sin x\\ \\Leftrightarrow\\ 2\\sin^2x-\\sin x-1=0$: $\\sin x=1$ или $\\sin x=-\\dfrac{1}{2}$.',
          '$\\sin x=1$ не удовлетворяет $\\sin x\\le0$. Остаётся $\\sin x=-\\dfrac{1}{2}$.',
        ],
        otvet: '$x=-\\dfrac{\\pi}{6}+2\\pi k$, $x=-\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

const P4: Punkt14 = {
  id: 't-irr-4-proizvedenie',
  no: '4.4',
  title: 'Произведение с корнем равно нулю',
  bloki: [
    {
      vid: 'p',
      text: 'Произведение равно нулю, когда хотя бы один множитель равен нулю, **а остальные при этом имеют смысл**. Корень имеет смысл только при неотрицательном подкоренном — поэтому:',
    },
    {
      vid: 'formula',
      tex: 'A\\sqrt{B}=0\\ \\Leftrightarrow\\ \\left[\\begin{aligned}&\\left\\{\\begin{aligned}&A=0,\\\\&B\\ge0,\\end{aligned}\\right.\\\\&B=0.\\end{aligned}\\right.',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: 'Нули множителя $A$ вне ОДЗ корня — **посторонние**. Их отсекает условие $B\\ge0$.',
      primer: {
        uslovie: 'Решим уравнение $(x^2-4)\\sqrt{x+1}=0$.',
        shagi: [
          '$\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&x^2-4=0,\\\\&x+1\\ge0,\\end{aligned}\\right.\\\\&x+1=0\\end{aligned}\\right.\\ \\Leftrightarrow\\ \\left[\\begin{aligned}&\\left\\{\\begin{aligned}&x=\\pm2,\\\\&x\\ge-1,\\end{aligned}\\right.\\\\&x=-1.\\end{aligned}\\right.$',
          '$x=-2$ меньше $-1$: там корень не определён, $x=-2$ — посторонний. Остаются $x=2$ и $x=-1$.',
        ],
        otvet: '$x=-1$, $x=2$.',
      },
    },
    {
      vid: 'primer',
      title: 'В уравнении с отбором',
      primer: {
        uslovie: 'Решим уравнение $(2\\cos x-1)\\sqrt{-\\sin x}=0$.',
        shagi: [
          '$\\left[\\begin{aligned}&\\left\\{\\begin{aligned}&\\cos x=\\dfrac{1}{2},\\\\&\\sin x\\le0,\\end{aligned}\\right.\\\\&\\sin x=0.\\end{aligned}\\right.$',
          '$\\sin x=0$: $x=\\pi k$. Из точек $\\pm\\dfrac{\\pi}{3}$ условию $\\sin x\\le0$ отвечает только $-\\dfrac{\\pi}{3}$.',
        ],
        otvet: '$x=\\pi k$, $x=-\\dfrac{\\pi}{3}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
    {
      vid: 'ramka',
      ton: 'layfhak',
      text: 'Если второй множитель **всегда положителен**, например $\\sqrt{B}+1$, нулём может быть только первый — но условие $B\\ge0$ всё равно остаётся.',
      primer: {
        uslovie: 'Решим уравнение $(2\\sin x-1)\\left(\\sqrt{-\\cos x}+1\\right)=0$.',
        shagi: [
          '$\\sqrt{-\\cos x}+1\\ge1>0$, поэтому $\\left\\{\\begin{aligned}&\\sin x=\\dfrac{1}{2},\\\\&\\cos x\\le0.\\end{aligned}\\right.$',
          'Из точек $\\dfrac{\\pi}{6}$ и $\\dfrac{5\\pi}{6}$ косинус неположителен только во второй.',
        ],
        otvet: '$x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

const P5: Punkt14 = {
  id: 't-irr-5-znamenatel',
  no: '4.5',
  title: 'Корень в знаменателе',
  bloki: [
    {
      vid: 'p',
      text: 'Дробь равна нулю, когда числитель равен нулю, а знаменатель определён и не равен нулю. У корня в знаменателе оба требования сразу дают **строгое** неравенство:',
    },
    {
      vid: 'formula',
      tex: '\\dfrac{A}{\\sqrt{B}}=0\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&A=0,\\\\&B>0.\\end{aligned}\\right.',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: 'Граница $B=0$ не подходит: на окружности её точки выколоты.',
      primer: {
        uslovie: 'Решим уравнение $\\dfrac{\\sin 2x-\\sin x}{\\sqrt{-\\cos x}}=0$.',
        shagi: [
          '$\\left\\{\\begin{aligned}&\\sin x(2\\cos x-1)=0,\\\\&\\cos x<0.\\end{aligned}\\right.$',
          '$\\cos x=\\dfrac{1}{2}$ противоречит $\\cos x<0$. Из точек $\\sin x=0$ — $0$ и $\\pi$ — косинус отрицателен только в $\\pi$.',
        ],
        otvet: '$x=\\pi+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

export const PUNKTY_IRR: Punkt14[] = [P1, P2, P3, P4, P5];
