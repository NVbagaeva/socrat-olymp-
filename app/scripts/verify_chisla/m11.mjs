/* Решатели главы 11 «Числа на круге».
   Расстановки по кругу перебираются как перестановки с закреплённым
   первым элементом (поворот круга не меняет условия), с отсечением по
   уже поставленным соседям. Так перебираются ВСЕ круговые расстановки:
   любую можно повернуть так, чтобы закреплённое число стояло первым.
   Размеры — до 10 чисел (9! = 362 880 расстановок). */

/** Обходит все круговые расстановки чисел nums (nums[0] закреплён первым).
    okPara(x, y) — отсечение по паре соседей (по умолчанию — без отсечения).
    visit(arr) вызывается для каждой полной расстановки (arr не копируется). */
function krug(nums, visit, okPara = () => true) {
  const n = nums.length;
  const arr = [nums[0]];
  const used = new Array(n).fill(false);
  used[0] = true;
  const go = () => {
    if (arr.length === n) {
      if (okPara(arr[n - 1], arr[0])) visit(arr);
      return;
    }
    for (let i = 1; i < n; i += 1) {
      if (used[i] || !okPara(arr[arr.length - 1], nums[i])) continue;
      used[i] = true;
      arr.push(nums[i]);
      go();
      arr.pop();
      used[i] = false;
    }
  };
  go();
}

/** Пары соседей по кругу. */
const sosedi = (a) => a.map((x, i) => [x, a[(i + 1) % a.length]]);
const otDo = (m, n) => Array.from({ length: n - m + 1 }, (_, i) => m + i);
/** Расстановка — перестановка набора nums. */
const perestanovka = (a, nums) =>
  Array.isArray(a) &&
  a.length === nums.length &&
  JSON.stringify([...a].sort((x, y) => x - y)) === JSON.stringify([...nums].sort((x, y) => x - y));
const prostoe = (p) => {
  if (!Number.isInteger(p) || p < 2) return false;
  for (let d = 2; d * d <= p; d += 1) if (p % d === 0) return false;
  return true;
};
const nod = (a, b) => (b === 0 ? a : nod(b, a % b));

/* m11-r: числа 1..10, модули разностей соседей. */
const raznosti = (a) => sosedi(a).map(([x, y]) => Math.abs(x - y));

/* m11-z1: числа 1..8, суммы соседей. */
const summy = (a) => sosedi(a).map(([x, y]) => x + y);

/* m11-z2: делители 36. Частное — простое число. */
const DEL36 = otDo(1, 36).filter((d) => 36 % d === 0);
const delitsya = (x, y) => x % y === 0 || y % x === 0;
const prostoeChastnoe = (x, y) => prostoe(Math.max(x, y) / Math.min(x, y));

/* m11-z4: недельный план — 7 натуральных чисел с данной суммой, перебор всех
   разбиений суммы на 7 натуральных слагаемых (с порядком). */
function nedeli(summa, visit) {
  const d = [];
  const go = (ost) => {
    if (d.length === 6) {
      if (ost >= 1) {
        d.push(ost);
        visit(d);
        d.pop();
      }
      return;
    }
    for (let x = 1; x <= ost - (6 - d.length); x += 1) {
      d.push(x);
      go(ost - x);
      d.pop();
    }
  };
  go(summa);
}
const nedelyaOk = (d) => d.every((_, i) => d[i] + d[(i + 1) % 7] + d[(i + 2) % 7] >= 12);
const nedelyaVerna = (d, summa) =>
  Array.isArray(d) &&
  d.length === 7 &&
  d.every((x) => Number.isInteger(x) && x >= 1) &&
  d.reduce((s, x) => s + x, 0) === summa &&
  nedelyaOk(d);

/* m11-z5: 10 различных чисел из 1..20, НОД соседей > 1. Перебираются все
   C(20, 10) наборов; набор, где у какого-то числа меньше двух возможных
   соседей, отбрасывается сразу; для остальных — поиск круговой расстановки. */
function krugNod(nabor) {
  for (const x of nabor) if (nabor.filter((y) => y !== x && nod(x, y) > 1).length < 2) return null;
  let nashli = null;
  try {
    krug(
      nabor,
      (arr) => {
        nashli = [...arr];
        throw new Error('stop');
      },
      (x, y) => nod(x, y) > 1,
    );
  } catch (e) {
    if (e.message !== 'stop') throw e;
  }
  return nashli;
}
const nodVerno = (a) =>
  Array.isArray(a) &&
  a.length === 10 &&
  new Set(a).size === 10 &&
  a.every((x) => Number.isInteger(x) && x >= 1 && x <= 20) &&
  sosedi(a).every(([x, y]) => nod(x, y) > 1);

/* m11-z6: вершины и впадины. */
function vershiny(a) {
  const n = a.length;
  const v = [];
  for (let i = 0; i < n; i += 1) {
    const l = a[(i + n - 1) % n];
    const r = a[(i + 1) % n];
    if (a[i] > l && a[i] > r) v.push(a[i]);
    else if (!(a[i] < l && a[i] < r)) return null;
  }
  return v;
}

const RESHATELI = {
  'm11-r': {
    proverka: 'перебор всех 9! круговых расстановок чисел 1…10',
    reshit() {
      let maxMin = 0;
      let maxSum = 0;
      krug(otDo(1, 10), (a) => {
        const r = raznosti(a);
        maxMin = Math.max(maxMin, Math.min(...r));
        maxSum = Math.max(
          maxSum,
          r.reduce((s, x) => s + x, 0),
        );
      });
      return { а: maxMin >= 4, б: maxMin >= 5, в: maxSum };
    },
    primer: {
      а: (pr) => perestanovka(pr, otDo(1, 10)) && Math.min(...raznosti(pr)) >= 4,
      в: (pr, v) => perestanovka(pr, otDo(1, 10)) && raznosti(pr).reduce((s, x) => s + x, 0) === v,
    },
  },

  'm11-z1': {
    proverka: 'перебор всех 7! круговых расстановок чисел 1…8',
    reshit() {
      let vseProstye = false;
      let vseNe9 = false;
      let minMax = Infinity;
      krug(otDo(1, 8), (a) => {
        const s = summy(a);
        if (s.every(prostoe)) vseProstye = true;
        if (s.every((x) => x >= 9)) vseNe9 = true;
        minMax = Math.min(minMax, Math.max(...s));
      });
      return { а: vseProstye, б: vseNe9, в: minMax };
    },
    primer: {
      а: (pr) => perestanovka(pr, otDo(1, 8)) && summy(pr).every(prostoe),
      в: (pr, v) => perestanovka(pr, otDo(1, 8)) && Math.max(...summy(pr)) === v,
    },
  },

  'm11-z2': {
    proverka: 'перебор всех 8! круговых расстановок девяти делителей числа 36',
    reshit() {
      let vseDelyatsya = false;
      let vseProstye = false;
      let maxProstyh = 0;
      krug(DEL36, (a) => {
        const p = sosedi(a);
        if (p.every(([x, y]) => delitsya(x, y))) vseDelyatsya = true;
        const k = p.filter(([x, y]) => delitsya(x, y) && prostoeChastnoe(x, y)).length;
        if (k === 9) vseProstye = true;
        maxProstyh = Math.max(maxProstyh, k);
      });
      return { а: vseDelyatsya, б: vseProstye, в: maxProstyh };
    },
    primer: {
      а: (pr) => perestanovka(pr, DEL36) && sosedi(pr).every(([x, y]) => delitsya(x, y)),
      в: (pr, v) =>
        perestanovka(pr, DEL36) &&
        sosedi(pr).filter(([x, y]) => delitsya(x, y) && prostoeChastnoe(x, y)).length === v,
    },
  },

  'm11-z3': {
    proverka: 'перебор всех 9! круговых расстановок чисел 1…10',
    reshit() {
      const nechyotnyh = new Set();
      let max6 = 0;
      krug(otDo(1, 10), (a) => {
        const p = sosedi(a);
        nechyotnyh.add(p.filter(([x, y]) => (x + y) % 2 === 1).length);
        max6 = Math.max(max6, p.filter(([x, y]) => (x * y) % 6 === 0).length);
      });
      return { а: nechyotnyh.has(6), б: nechyotnyh.has(7), в: max6 };
    },
    primer: {
      а: (pr) =>
        perestanovka(pr, otDo(1, 10)) &&
        sosedi(pr).filter(([x, y]) => (x + y) % 2 === 1).length === 6,
      в: (pr, v) =>
        perestanovka(pr, otDo(1, 10)) &&
        sosedi(pr).filter(([x, y]) => (x * y) % 6 === 0).length === v,
    },
  },

  'm11-z4': {
    proverka: 'перебор всех недельных планов из 7 натуральных чисел с суммой 28 и с суммой 30',
    reshit() {
      let a = false;
      let b = false;
      nedeli(28, (d) => {
        if (!nedelyaOk(d)) return;
        a = true;
        if (d[0] === 5) b = true;
      });
      let maxDen = 0;
      nedeli(30, (d) => {
        if (nedelyaOk(d)) maxDen = Math.max(maxDen, ...d);
      });
      return { а: a, б: b, в: maxDen };
    },
    primer: {
      а: (pr) => nedelyaVerna(pr, 28),
      в: (pr, v) => nedelyaVerna(pr, 30) && Math.max(...pr) === v,
    },
  },

  'm11-z5': {
    proverka:
      'перебор всех наборов из 10 различных чисел от 1 до 20 и поиск круговой расстановки с НОД соседей > 1',
    reshit() {
      let tri = false;
      let sem = false;
      let maxNech = -1;
      const nabor = [];
      const go = (start) => {
        if (nabor.length === 10) {
          const k = nabor.filter((x) => x % 2 === 1).length;
          if (k <= maxNech && !(k === 3 && !tri) && !(nabor.includes(7) && !sem)) return;
          if (krugNod(nabor) === null) return;
          maxNech = Math.max(maxNech, k);
          if (k === 3) tri = true;
          if (nabor.includes(7)) sem = true;
          return;
        }
        for (let x = start; x <= 20 - (9 - nabor.length); x += 1) {
          nabor.push(x);
          go(x + 1);
          nabor.pop();
        }
      };
      go(1);
      return { а: tri, б: sem, в: maxNech };
    },
    primer: {
      а: (pr) => nodVerno(pr) && pr.filter((x) => x % 2 === 1).length === 3,
      в: (pr, v) => nodVerno(pr) && pr.filter((x) => x % 2 === 1).length === v,
    },
  },

  'm11-z6': {
    proverka: 'перебор всех 9! круговых расстановок чисел 1…10',
    reshit() {
      let tri = false;
      let nabor = false;
      let minSum = Infinity;
      krug(otDo(1, 10), (a) => {
        const v = vershiny(a);
        if (v === null) return;
        if (v.includes(3)) tri = true;
        if (JSON.stringify([...v].sort((x, y) => x - y)) === '[3,4,8,9,10]') nabor = true;
        minSum = Math.min(
          minSum,
          v.reduce((s, x) => s + x, 0),
        );
      });
      return { а: tri, б: nabor, в: minSum };
    },
    primer: {
      а: (pr) => perestanovka(pr, otDo(1, 10)) && (vershiny(pr) ?? []).includes(3),
      в: (pr, v) => {
        if (!perestanovka(pr, otDo(1, 10))) return false;
        const ver = vershiny(pr);
        return ver !== null && ver.reduce((s, x) => s + x, 0) === v;
      },
    },
  },
};

export default RESHATELI;
