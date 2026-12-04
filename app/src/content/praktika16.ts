import type { Rabota16 } from './teoriya16';

/** Разные структуры выражений тренируются отдельными работами. */
export const DOP_RABOTY_16: Rabota16[] = [
  {
    id: 'drobnye-r2', title: 'Сокращение и сохранение ограничений',
    zadaniya: Array.from({ length: 10 }, (_, i) => {
      const a = i + 1;
      return {
        id: `sokr-${a}`,
        uslovie: `Решите $\\frac{x^2-${a * a}}{x-${a}}\\le${3 * a}$.`,
        otvet: `(-\\infty;${a})\\cup(${a};${2 * a}]`,
      };
    }),
  },
  {
    id: 'drobnye-r3', title: 'Чётная кратность и отдельная точка',
    zadaniya: Array.from({ length: 10 }, (_, i) => {
      const a = i + 1;
      return {
        id: `krat-${a}`,
        uslovie: `Решите $\\frac{(x-${a})^2}{x+${a}}\\le0$.`,
        otvet: `(-\\infty;-${a})\\cup\\{${a}\\}`,
      };
    }),
  },
  {
    id: 'drobnye-r4', title: 'Три критические точки',
    zadaniya: Array.from({ length: 10 }, (_, i) => {
      const a = i + 1;
      return {
        id: `tri-${a}`,
        uslovie: `Решите $\\frac{(x+${a})(x-${a + 2})}{x-${a + 1}}\\ge0$.`,
        otvet: `[-${a};${a + 1})\\cup[${a + 2};+\\infty)`,
      };
    }),
  },
];
