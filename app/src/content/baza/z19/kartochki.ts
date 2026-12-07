/**
 * База, задание «Числа и их свойства»: карточки «Знаю / Не знаю» —
 * признаки делимости, составные делители, остатки, цифры. `source` —
 * якорь раздела вкладки «Теория» (teoriya-<id> из
 * content/baza/z19/teoriya.ts). Ответы карточек-вычислений сверяет
 * pnpm test:baza по полю proverka.
 */

import type { Kartochka, Koloda } from '@/lib/kartochki/tipy';

const B = 'база' as const;
const E = 'важно для ЕГЭ' as const;
const T = (id: string) => `teoriya-${id}`;

const kartochki: Kartochka[] = [
  /* ── Признаки ── */
  {
    id: 'b19-na-4',
    task: 19,
    topic: 'priznaki',
    type: 'formula',
    front: 'Признак делимости на $4$',
    back: 'Число из двух последних цифр делится на $4$',
    level: E,
    source: T('priznaki'),
  },
  {
    id: 'b19-na-8',
    task: 19,
    topic: 'priznaki',
    type: 'formula',
    front: 'Признак делимости на $8$',
    back: 'Число из трёх последних цифр делится на $8$',
    level: E,
    source: T('priznaki'),
  },
  {
    id: 'b19-na-9',
    task: 19,
    topic: 'priznaki',
    type: 'formula',
    front: 'Признак делимости на $9$',
    back: 'Сумма цифр делится на $9$',
    level: B,
    source: T('priznaki'),
  },
  {
    id: 'b19-na-11',
    task: 19,
    topic: 'priznaki',
    type: 'formula',
    front: 'Признак делимости на $11$',
    back: 'Разность сумм цифр на нечётных и на чётных местах делится на $11$',
    level: E,
    source: T('priznaki'),
  },
  {
    id: 'b19-na-25',
    task: 19,
    topic: 'priznaki',
    type: 'formula',
    front: 'Признак делимости на $25$',
    back: 'Две последние цифры $00$, $25$, $50$ или $75$',
    level: B,
    source: T('priznaki'),
  },
  {
    id: 'b19-ostatok-9',
    task: 19,
    topic: 'priznaki',
    type: 'vychislenie',
    front: 'Остаток от деления $7\\,256$ на $9$',
    otvet: '2',
    proverka: () => 7256 % 9,
    back: 'Сумма цифр $20 = 9 \\cdot 2 + 2$, остаток $2$',
    level: E,
    source: T('priznaki'),
  },
  /* ── Составные делители ── */
  {
    id: 'b19-na-12',
    task: 19,
    topic: 'sostavnye',
    type: 'svoystvo',
    front: 'Как проверить делимость на $12$?',
    back: 'На $4$ и на $3$: $12 = 4 \\cdot 3$',
    pochemu: 'Множители должны быть взаимно простыми.',
    level: E,
    source: T('sostavnye'),
  },
  {
    id: 'b19-2-6',
    task: 19,
    topic: 'sostavnye',
    type: 'verno',
    front: 'Если число делится на $2$ и на $6$, то оно делится на $12$',
    verno: false,
    back: 'Неверно',
    pochemu: '$18$ делится на $2$ и на $6$, но не на $12$: $2$ и $6$ не взаимно просты.',
    level: E,
    source: T('sostavnye'),
  },
  {
    id: 'b19-na-45',
    task: 19,
    topic: 'sostavnye',
    type: 'svoystvo',
    front: 'Как проверить делимость на $45$?',
    back: 'Последняя цифра $0$ или $5$ и сумма цифр делится на $9$',
    level: B,
    source: T('sostavnye'),
  },
  {
    id: 'b19-dopisat',
    task: 19,
    topic: 'sostavnye',
    type: 'vychislenie',
    front: 'Какую цифру дописать справа к $472$, чтобы число делилось на $15$?',
    otvet: '5',
    proverka: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].find((c) => (4720 + c) % 15 === 0) ?? -1,
    back: '$4725 = 15 \\cdot 315$; с цифрой $0$ сумма цифр $13$ — не делится на $3$. Ответ: $5$',
    level: B,
    source: T('sostavnye'),
  },
  /* ── Остатки ── */
  {
    id: 'b19-nok',
    task: 19,
    topic: 'ostatki',
    type: 'svoystvo',
    front: 'Число даёт остаток $r$ и при делении на $a$, и при делении на $b$. Какого оно вида?',
    back: '$n = \\text{НОК}(a, b) \\cdot k + r$',
    level: E,
    source: T('ostatki'),
  },
  {
    id: 'b19-nok-124',
    task: 19,
    topic: 'ostatki',
    type: 'vychislenie',
    front: 'Наименьшее трёхзначное число, дающее остаток $4$ при делении на $5$ и на $8$',
    otvet: '124',
    proverka: () => {
      let n = 100;
      while (n % 5 !== 4 || n % 8 !== 4) n += 1;
      return n;
    },
    back: '$40k + 4$: $40 \\cdot 3 + 4 = 124$',
    level: B,
    source: T('ostatki'),
  },
  {
    id: 'b19-ostatok-menshe',
    task: 19,
    topic: 'ostatki',
    type: 'verno',
    front: 'При делении на $4$ число может дать остаток $4$',
    verno: false,
    back: 'Неверно',
    pochemu: 'Остаток всегда меньше делителя: $0$, $1$, $2$ или $3$.',
    level: B,
    source: T('ostatki'),
  },
  /* ── Цифры ── */
  {
    id: 'b19-proizv-nol',
    task: 19,
    topic: 'cifry',
    type: 'verno',
    front: 'Если произведение цифр числа равно $30$, в записи может быть ноль',
    verno: false,
    back: 'Неверно',
    pochemu: 'С нулём произведение цифр равно $0$.',
    level: B,
    source: T('cifry'),
  },
  {
    id: 'b19-summa-proizv',
    task: 19,
    topic: 'cifry',
    type: 'svoystvo',
    front: 'Трёхзначное число, у которого сумма цифр равна произведению',
    back: 'Из цифр $1$, $2$, $3$: например, $123$',
    pochemu: '$1 + 2 + 3 = 1 \\cdot 2 \\cdot 3 = 6$.',
    level: E,
    source: T('cifry'),
  },
  {
    id: 'b19-vycherk',
    task: 19,
    topic: 'cifry',
    type: 'svoystvo',
    front: 'С чего начинать, когда нужно вычеркнуть цифры, чтобы число делилось на $15$?',
    back: 'С последней цифры: оставить в конце $0$ или $5$. Потом подогнать сумму цифр под $3$',
    level: E,
    source: T('vycherkivanie'),
  },
  {
    id: 'b19-otvet',
    task: 19,
    topic: 'cifry',
    type: 'svoystvo',
    front: 'Подходящих чисел несколько. Что писать в ответ?',
    back: 'Любое одно из них',
    pochemu: 'Засчитывается каждое число, подходящее под все условия.',
    level: B,
    source: T('otvet'),
  },
];

export const KOLODA_19: Koloda = {
  task: 19,
  level: 'base',
  slug: '19',
  title: 'Числа и их свойства',
  teoriya: 'teoriya/',
  podtemy: [
    { id: 'priznaki', title: 'Признаки делимости' },
    { id: 'sostavnye', title: 'Составные делители' },
    { id: 'ostatki', title: 'Остатки' },
    { id: 'cifry', title: 'Цифры числа' },
  ],
  kartochki,
};
