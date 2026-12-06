/* Решатель главы «Как оформить решение на полный балл».

   Разбор oformlenie-r: коробки с бусинами, в каждой коробке хотя бы одна
   бусина, количества во всех коробках различны, всего 130 бусин.
   Каждое количество не больше 130, поэтому достаточно перебрать
   различные числа от 1 до 130. Динамика dp[k] — множество сумм, которые
   дают ровно k различных чисел из разрешённого списка; она перебирает
   все подмножества (в сжатом виде), значит ответ точный. */

const VSEGO = 130;

/** Какие количества коробок возможны при данном списке разрешённых чисел. */
function vozmozhnyeKolichestva(razresheno) {
  const dp = [new Set([0])];
  for (const x of razresheno) {
    for (let k = dp.length; k >= 1; k -= 1) {
      for (const s of dp[k - 1] ?? []) {
        if (s + x > VSEGO) continue;
        if (dp[k] === undefined) dp[k] = new Set();
        dp[k].add(s + x);
      }
    }
  }
  const res = [];
  dp.forEach((summy, k) => {
    if (k > 0 && summy.has(VSEGO)) res.push(k);
  });
  return res;
}

const vse = Array.from({ length: VSEGO }, (_, i) => i + 1);
const nechetnye = vse.filter((x) => x % 2 === 1);

/** Набор подходит: натуральные, различные, сумма 130. */
const podhodit = (pr) =>
  Array.isArray(pr) &&
  pr.every((x) => Number.isInteger(x) && x >= 1) &&
  new Set(pr).size === pr.length &&
  pr.reduce((a, b) => a + b, 0) === VSEGO;

const RESHATELI = {
  'oformlenie-r': {
    proverka:
      'динамика по всем наборам различных чисел от 1 до 130 с суммой 130 (отдельно — только нечётных)',
    reshit() {
      const k = vozmozhnyeKolichestva(vse);
      const kNech = vozmozhnyeKolichestva(nechetnye);
      return { а: k.includes(15), б: k.includes(16), в: Math.max(...kNech) };
    },
    primer: {
      а: (pr) => podhodit(pr) && pr.length === 15,
      в: (pr, v) => podhodit(pr) && pr.every((x) => x % 2 === 1) && pr.length === v,
    },
  },
};

export default RESHATELI;
