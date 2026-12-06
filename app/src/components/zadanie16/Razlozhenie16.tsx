import { Tex } from '@/components/ui/Tex';
import { Krupno16 } from './Formula16';

/** Деление уголком (x³ − 2x² − 5x + 6) : (x − 1): подчёркивания — черты вычитания. */
const DELENIE_UGOLKOM = [
  '\\begin{array}{rrrr|l}',
  'x^3&-2x^2&-5x&+6&\\underline{\\;x-1\\;}\\\\',
  '\\underline{-(x^3}&\\underline{-x^2)}&&&\\;x^2-x-6\\\\',
  '&-x^2&-5x&&\\\\',
  '&\\underline{-(-x^2}&\\underline{+x)}&&\\\\',
  '&&-6x&+6&\\\\',
  '&&\\underline{-(-6x}&\\underline{+6)}&\\\\',
  '&&&0&',
  '\\end{array}',
].join('');

const methods: [string, string][] = [
  [
    'Общий множитель',
    'Ищите общий множитель всех слагаемых: $6x^3-9x^2=3x^2(2x-3)$. Проверяйте результат раскрытием скобок.',
  ],
  [
    'Группировка',
    '$x^3+2x^2-3x-6=x^2(x+2)-3(x+2)=(x+2)(x^2-3)=(x+2)(x-\\sqrt3)(x+\\sqrt3)$. После группировки проверьте, можно ли продолжить разложение.',
  ],
  [
    'Квадраты суммы и разности',
    '$(a+b)^2=a^2+2ab+b^2$, $(a-b)^2=a^2-2ab+b^2$. Проверьте удвоенное произведение: $4x^2-12x+9=(2x-3)^2$.',
  ],
  [
    'Разность квадратов',
    '$a^2-b^2=(a-b)(a+b)$. Например, $x^4-16=(x-2)(x+2)(x^2+4)$. Последний множитель положителен и действительных корней не имеет.',
  ],
  [
    'Кубы суммы и разности',
    '$(a+b)^3=a^3+3a^2b+3ab^2+b^3$, $(a-b)^3=a^3-3a^2b+3ab^2-b^3$. Куб со стороной $a+b$ распадается на кубы $a^3$, $b^3$, три блока $a^2b$ и три блока $ab^2$.',
  ],
  [
    'Сумма и разность кубов',
    '$a^3+b^3=(a+b)(a^2-ab+b^2)$, $a^3-b^3=(a-b)(a^2+ab+b^2)$. Например, $8x^3-27=(2x-3)(4x^2+6x+9)$. Второй множитель всегда положителен.',
  ],
  [
    'Квадратный трёхчлен',
    'При $D>0$ получаем $ax^2+bx+c=a(x-x_1)(x-x_2)$. При $D=0$ получаем $a(x-x_0)^2$. При $D<0$ действительных линейных множителей нет. Сохраняйте коэффициент $a$.',
  ],
  [
    'Целые корни',
    'У многочлена с целыми коэффициентами целый корень делит свободный член. Если свободный член нулевой, сначала вынесите степень $x$. Для $P(x)=x^3-2x^2-5x+6$ проверяем $\\pm1,\\pm2,\\pm3,\\pm6$. Получаем $P(1)=0$. Каждый кандидат требует подстановки.',
  ],
  [
    'Рациональные корни',
    'Для многочлена с целыми коэффициентами, ненулевыми старшим коэффициентом $a_n$ и свободным членом $a_0$ рациональный корень $p/q$ в несократимой записи удовлетворяет условиям: $p$ делит $a_0$, $q$ делит $a_n$. Для $2x^2-3x+1$ кандидаты $\\pm1,\\pm\\frac12$. Корни $1$ и $\\frac12$.',
  ],
  [
    'Теорема Безу',
    'Остаток от деления $P(x)$ на $x-a$ равен $P(a)$. Из $P(x)=(x-a)Q(x)+r$ при $x=a$ следует $r=P(a)$. Поэтому $P(a)=0$ равносильно наличию множителя $x-a$.',
  ],
  [
    'Деление уголком',
    'Запишите степени по убыванию, пропущенные члены дополните нулями. Делите старший член остатка на старший член делителя, умножайте и вычитайте. Для $(x^3-2x^2-5x+6):(x-1)$ получаем последовательно $x^2$, $-x$, $-6$. Частное $x^2-x-6$, остаток нулевой. Далее $P(x)=(x-1)(x-3)(x+2)$.',
  ],
];

export function Razlozhenie16() {
  return (
    <details className="z16-card">
      <summary className="z16-card__title">Справочник разложения на множители</summary>
      {methods.map(([title, text]) => (
        <details key={title} className="z16-card">
          <summary className="z16-card__title">{title}</summary>
          <p className="z16-card__text">
            <Tex text={text} />
          </p>
        </details>
      ))}
      <figure>
        <svg
          viewBox="0 0 320 270"
          role="img"
          aria-label="Квадрат суммы, разделённый на четыре части"
          style={{ width: '100%', maxWidth: 320 }}
        >
          <rect
            x="40"
            y="25"
            width="150"
            height="150"
            style={{ fill: 'var(--color-success-soft)' }}
            stroke="currentColor"
          />
          <rect
            x="190"
            y="25"
            width="70"
            height="150"
            style={{ fill: 'var(--color-warning-soft)' }}
            stroke="currentColor"
          />
          <rect
            x="40"
            y="175"
            width="150"
            height="70"
            style={{ fill: 'var(--color-warning-soft)' }}
            stroke="currentColor"
          />
          <rect
            x="190"
            y="175"
            width="70"
            height="70"
            style={{ fill: 'var(--color-spr-def-soft)' }}
            stroke="currentColor"
          />
          <g fill="currentColor" fontSize="22" textAnchor="middle">
            <text x="115" y="110">
              a²
            </text>
            <text x="225" y="110">
              ab
            </text>
            <text x="115" y="218">
              ab
            </text>
            <text x="225" y="218">
              b²
            </text>
            <text x="115" y="20">
              a
            </text>
            <text x="225" y="20">
              b
            </text>
          </g>
        </svg>
        <figcaption>
          <Tex text="Площадь квадрата со стороной $a+b$ равна сумме четырёх площадей. Геометрическое объяснение использует положительные длины, тождество верно для любых действительных $a$ и $b$." />
        </figcaption>
      </figure>
      <details className="z16-card">
        <summary className="z16-card__title">Куб суммы — восемь объёмов</summary>
        <p>
          <Tex text="Разрежем каждое ребро куба длины $a+b$ на части $a$ и $b$. Три плоскости разреза дают восемь прямоугольных блоков. На схеме блоки разнесены для наглядности, одинаковые цвета обозначают равные объёмы." />
        </p>
        <svg
          viewBox="0 0 640 320"
          role="img"
          aria-label="Восемь блоков куба суммы: один a в кубе, три a квадрат b, три a b квадрат и один b в кубе"
          style={{ width: '100%', maxWidth: 640 }}
        >
          {['a³', 'a²b', 'a²b', 'ab²', 'a²b', 'ab²', 'ab²', 'b³'].map((label, i) => {
            const bits = [i & 1, (i >> 1) & 1, (i >> 2) & 1];
            const w = bits[0] ? 42 : 70;
            const h = bits[1] ? 42 : 70;
            const d = bits[2] ? 14 : 26;
            /* Мягкие заливки из палитры: работают и в тёмной теме (pnpm test:tsveta). */
            const fill = [
              'var(--color-success-soft)',
              'var(--color-warning-soft)',
              'var(--color-spr-def-soft)',
              'var(--color-spr-pri-soft)',
            ][bits.reduce((a, b) => a + b, 0)];
            return (
              <g
                key={i}
                transform={`translate(${25 + (i % 4) * 155},${45 + Math.floor(i / 4) * 150})`}
              >
                <path
                  d={`M0 0 L${d} ${-d} H${w + d} L${w} 0 Z`}
                  style={{ fill }}
                  stroke="currentColor"
                />
                <path
                  d={`M${w} 0 L${w + d} ${-d} V${h - d} L${w} ${h} Z`}
                  style={{ fill }}
                  stroke="currentColor"
                />
                <rect width={w} height={h} style={{ fill }} stroke="currentColor" />
                <text x={w / 2} y={h + 30} textAnchor="middle" fill="currentColor" fontSize="22">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
        <p>
          <Tex text="Складываем объёмы: $(a+b)^3=a^3+3a^2b+3ab^2+b^3$. Для разности при $a>b>0$ из куба $a^3$ удаляем три слоя объёма $a^2b$. Попарные пересечения $ab^2$ возвращаем трижды, тройное пересечение $b^3$ снова убираем. Получаем $(a-b)^3=a^3-3a^2b+3ab^2-b^3$." />
        </p>
      </details>
      <details className="z16-card">
        <summary className="z16-card__title">Геометрия квадрата разности</summary>
        <p>
          <Tex text="При $a>b>0$ из квадрата площади $a^2$ убираем две полосы площади $ab$. Их пересечение площадью $b^2$ вычтено дважды, поэтому возвращаем его один раз: $(a-b)^2=a^2-2ab+b^2$." />
        </p>
        <svg
          viewBox="0 0 280 260"
          role="img"
          aria-label="Квадрат a со снятыми полосами ширины b и их общим пересечением"
          style={{ width: '100%', maxWidth: 280 }}
        >
          <rect
            x="20"
            y="20"
            width="220"
            height="220"
            style={{ fill: 'var(--color-success-soft)' }}
            stroke="currentColor"
          />
          <rect
            x="170"
            y="20"
            width="70"
            height="220"
            style={{ fill: 'var(--color-warning-soft)' }}
            stroke="currentColor"
          />
          <rect
            x="20"
            y="170"
            width="220"
            height="70"
            style={{ fill: 'var(--color-warning-soft)' }}
            stroke="currentColor"
          />
          <rect
            x="170"
            y="170"
            width="70"
            height="70"
            style={{ fill: 'var(--color-spr-pri-soft)' }}
            stroke="currentColor"
          />
          <g fill="currentColor" textAnchor="middle" fontSize="20">
            <text x="95" y="100">
              (a − b)²
            </text>
            <text x="205" y="210">
              b²
            </text>
            <text x="205" y="100">
              b
            </text>
            <text x="95" y="210">
              b
            </text>
          </g>
        </svg>
      </details>
      <details className="z16-card">
        <summary className="z16-card__title">Посмотреть запись деления уголком</summary>
        <Krupno16 tex={DELENIE_UGOLKOM} />
        <p>
          <Tex text="Схема Горнера для того же корня $1$: коэффициенты $1,-2,-5,6$ превращаются в $1,-1,-6,0$. Сносим первый коэффициент. Далее каждый раз умножаем предыдущий результат на $1$ и прибавляем следующий коэффициент. Последний результат — остаток, остальные задают частное $x^2-x-6$." />
        </p>
      </details>
    </details>
  );
}
