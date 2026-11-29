import type { Punkt14 } from '@/lib/zadanie14/teoriyaTipy';

/**
 * Глава «Логарифмические уравнения»: определение логарифма, равенство
 * логарифмов, сумма логарифмов на ОДЗ, произведение и дробь с
 * логарифмом. Приёмы — по курсу («сторонний курс, том 2, ч. 1»:
 * показательные и логарифмические уравнения, комбинированные
 * уравнения). Тексты и примеры — свои.
 */

const P1: Punkt14 = {
  id: 't-log-1-opredelenie',
  no: '5.1',
  title: 'Логарифм равен числу',
  bloki: [
    {
      vid: 'p',
      text: '$\\log_a f$ определён при $f>0$, $a>0$, $a\\ne1$. По определению $\\log_a f=c$ означает $a^c=f$:',
    },
    { vid: 'formula', tex: '\\log_a f=c\\ \\Leftrightarrow\\ f=a^c.' },
    {
      vid: 'p',
      text: '**Почему ОДЗ выполнена автоматически.** ОДЗ уравнения $\\log_a f=c$ — это $f>0$. Но мы решаем уравнение $f=a^c$, а $a^c$ — значение показательной функции с основанием $a>0$, оно **всегда положительно** при любом $c$: $3^2=9$, $2^{-1}=\\dfrac{1}{2}$, $5^0=1$. Значит, в каждом корне уравнения $f=a^c$ выражение $f$ равно положительному числу — условие $f>0$ выполнено само, отдельно решать неравенство не нужно.',
    },
    {
      vid: 'formula',
      tex: '\\log_a f=c\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=a^c,\\\\&f>0\\end{aligned}\\right.\\ \\Leftrightarrow\\ f=a^c,\\quad\\text{так как }a^c>0.',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      metka: 'Как оформлять: часть 1 и часть 2',
      text: 'В **части 1** проверяется только ответ — условие $f>0$ можно опустить. В **части 2** решение оценивают эксперты, и каждый переход должен быть обоснован: **пишем**, что ОДЗ $f>0$ выполнена, и **объясняем почему** — $f=a^c>0$. Без этой фразы переход от логарифма к уравнению $f=a^c$ выглядит как потеря ОДЗ.',
      primer: {
        uslovie: 'Оформим во второй части: $\\log_3(\\sin 2x+\\cos(\\pi-x)+9)=2$.',
        shagi: [
          'По определению логарифма уравнение равносильно $\\sin 2x+\\cos(\\pi-x)+9=3^2$.',
          '**Обоснование ОДЗ:** условие $\\sin 2x+\\cos(\\pi-x)+9>0$ выполнено автоматически, так как для корней этого уравнения выражение равно $3^2=9>0$.',
          'Дальше: $\\cos(\\pi-x)=-\\cos x$, $\\sin 2x-\\cos x=0$, $\\cos x(2\\sin x-1)=0$.',
        ],
        otvet:
          '$x=\\dfrac{\\pi}{2}+\\pi k$, $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
    {
      vid: 'ramka',
      ton: 'zapomni',
      text: 'Логарифм равен **нулю**, когда аргумент равен **единице**: $\\log_a f=0\\ \\Leftrightarrow\\ f=1$.',
      primer: {
        uslovie: 'Решим уравнение $\\log_3(x^2-2x)=1$.',
        shagi: [
          '$x^2-2x=3^1\\ \\Leftrightarrow\\ x^2-2x-3=0$: $x=3$ или $x=-1$.',
          'ОДЗ $x^2-2x>0$ выполнена автоматически: в корнях $x^2-2x=3^1=3>0$. В части 2 эту фразу пишем обязательно.',
        ],
        otvet: '$x=-1$, $x=3$.',
      },
    },
    {
      vid: 'primer',
      title: 'Тригонометрия под логарифмом',
      primer: {
        uslovie: 'Решим уравнение $\\log_3(\\sin 2x+\\cos(\\pi-x)+9)=2$.',
        shagi: [
          '$\\sin 2x+\\cos(\\pi-x)+9=9$; по формуле приведения $\\cos(\\pi-x)=-\\cos x$: $\\sin 2x-\\cos x=0$.',
          '$\\cos x(2\\sin x-1)=0$: $\\cos x=0$ или $\\sin x=\\dfrac{1}{2}$.',
        ],
        otvet:
          '$x=\\dfrac{\\pi}{2}+\\pi k$, $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

const P2: Punkt14 = {
  id: 't-log-2-ravenstvo',
  no: '5.2',
  title: 'Логарифм равен логарифму',
  bloki: [
    {
      vid: 'formula',
      tex: '\\log_a f=\\log_a g\\ \\Leftrightarrow\\ \\left\\{\\begin{aligned}&f=g,\\\\&g>0.\\end{aligned}\\right.',
    },
    {
      vid: 'p',
      text: 'Хватит одного условия: раз $f=g$, то и $f>0$. Берём то выражение, которое проще. Неравенство **строгое** — логарифма нуля нет.',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: '«Отбросить логарифмы» без условия $g>0$ — значит получить посторонние корни.',
      primer: {
        uslovie: 'Решим уравнение $\\log_2(\\cos 2x)=\\log_2(\\sin x)$.',
        shagi: [
          '$\\left\\{\\begin{aligned}&\\cos 2x=\\sin x,\\\\&\\sin x>0.\\end{aligned}\\right.$ $1-2\\sin^2x=\\sin x$: $\\sin x=\\dfrac{1}{2}$ или $\\sin x=-1$.',
          '$\\sin x=-1$ — посторонний: там нет $\\log_2(\\sin x)$. Остаётся $\\sin x=\\dfrac{1}{2}$.',
        ],
        otvet: '$x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
    {
      vid: 'ramka',
      ton: 'layfhak',
      text: 'Если условие положительности стоит на $\\cos x$ или $\\sin x$, на него можно делить — он не ноль.',
      primer: {
        uslovie: 'Решим уравнение $\\log_2(\\sin 2x)=\\log_2\\left(\\sqrt{2}\\cos x\\right)$.',
        shagi: [
          '$\\left\\{\\begin{aligned}&2\\sin x\\cos x=\\sqrt{2}\\cos x,\\\\&\\cos x>0.\\end{aligned}\\right.$ Делим на $\\cos x>0$: $\\sin x=\\dfrac{\\sqrt{2}}{2}$.',
          'Из точек $\\dfrac{\\pi}{4}$ и $\\dfrac{3\\pi}{4}$ косинус положителен только в первой.',
        ],
        otvet: '$x=\\dfrac{\\pi}{4}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

const P3: Punkt14 = {
  id: 't-log-3-summa',
  no: '5.3',
  title: 'Сумма и разность логарифмов',
  bloki: [
    {
      vid: 'formula',
      tex: '\\log_a f+\\log_a g=\\log_a(fg),\\qquad \\log_a f-\\log_a g=\\log_a\\dfrac{f}{g}\\qquad (f>0,\\ g>0).',
    },
    {
      vid: 'p',
      text: 'Справа ОДЗ **шире**: $fg>0$ и при двух отрицательных множителях. Поэтому сначала записываем ОДЗ исходного уравнения — $f>0$ и $g>0$ по отдельности, — и только потом сворачиваем.',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: 'Свернул сумму логарифмов — проверь корни по ОДЗ **каждого** логарифма.',
      primer: {
        uslovie: 'Решим уравнение $\\log_2(-\\sin x)+\\log_2(\\cos x)=-2$.',
        shagi: [
          'ОДЗ: $\\sin x<0$ и $\\cos x>0$ — IV четверть.',
          '$-\\sin x\\cos x=\\dfrac{1}{4}\\ \\Leftrightarrow\\ \\sin 2x=-\\dfrac{1}{2}$: $x=-\\dfrac{\\pi}{12}+\\pi k$ или $x=-\\dfrac{5\\pi}{12}+\\pi k$.',
          'В IV четверти — только точки с чётным $k$. Точки II четверти ($\\dfrac{11\\pi}{12}$, $\\dfrac{7\\pi}{12}$) дают $fg>0$, но оба логарифма там не определены.',
        ],
        otvet:
          '$x=-\\dfrac{\\pi}{12}+2\\pi k$, $x=-\\dfrac{5\\pi}{12}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

const P4: Punkt14 = {
  id: 't-log-4-proizvedenie',
  no: '5.4',
  title: 'Произведение и дробь с логарифмом',
  bloki: [
    {
      vid: 'formula',
      tex: 'A\\cdot\\log_a B=0\\ \\Leftrightarrow\\ \\left[\\begin{aligned}&\\left\\{\\begin{aligned}&A=0,\\\\&B>0,\\end{aligned}\\right.\\\\&B=1.\\end{aligned}\\right.',
    },
    {
      vid: 'p',
      text: 'Нули первого множителя годятся, только если логарифм в них определён. А логарифм равен нулю при $B=1$. Если логарифм в **знаменателе** — наоборот, $B\\ne1$.',
    },
    {
      vid: 'ramka',
      ton: 'vazhno',
      text: 'Нули множителя вне ОДЗ логарифма — посторонние.',
      primer: {
        uslovie: 'Решим уравнение $(2\\cos x-1)\\log_3(-\\sin x)=0$.',
        shagi: [
          'ОДЗ: $\\sin x<0$. $\\log_3(-\\sin x)=0\\ \\Leftrightarrow\\ \\sin x=-1$: $x=-\\dfrac{\\pi}{2}+2\\pi k$.',
          '$\\cos x=\\dfrac{1}{2}$: из точек $\\pm\\dfrac{\\pi}{3}$ в ОДЗ только $-\\dfrac{\\pi}{3}$.',
        ],
        otvet: '$x=-\\dfrac{\\pi}{2}+2\\pi k$, $x=-\\dfrac{\\pi}{3}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
    {
      vid: 'primer',
      title: 'Логарифм в знаменателе',
      primer: {
        uslovie: 'Решим уравнение $\\dfrac{2\\sin^2x-\\sin x}{\\log_3(\\cos x+1)}=0$.',
        shagi: [
          'Знаменатель: $\\cos x+1>0$ и $\\cos x+1\\ne1$, то есть $\\cos x\\ne-1$ и $\\cos x\\ne0$.',
          'Числитель $\\sin x(2\\sin x-1)=0$. Точка $\\pi$ ($\\cos x=-1$) выпадает, $0$ и точки $\\sin x=\\dfrac{1}{2}$ остаются.',
        ],
        otvet:
          '$x=2\\pi k$, $x=\\dfrac{\\pi}{6}+2\\pi k$, $x=\\dfrac{5\\pi}{6}+2\\pi k$, $k\\in\\mathbb{Z}$.',
      },
    },
  ],
};

export const PUNKTY_LOG: Punkt14[] = [P1, P2, P3, P4];
