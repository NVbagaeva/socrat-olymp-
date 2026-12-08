/**
 * ОГЭ, задание 7: точная арифметика чисел задания.
 *
 * Числа задания — обыкновенные дроби, конечные десятичные дроби и
 * квадратные корни. Сравниваются они только точно: дроби — крест-накрест
 * (p₁·q₂ и p₂·q₁), корни — по подкоренным выражениям (√n < k ⇔ n < k²),
 * без плавающей запятой. Числа в задачах малы (числители и знаменатели —
 * до тысяч), произведения далеко от 2⁵³.
 *
 * Здесь же — запись чисел для KaTeX: «0{,}27», «\frac{37}{7}»,
 * «5\frac{2}{7}», «0{,}714\ldots».
 */

/** Обыкновенная дробь p/q, q > 0. Не сокращается: «5/10» в условии — как у ФИПИ. */
export interface Drob {
  readonly p: number;
  readonly q: number;
}

export function drob(p: number, q = 1): Drob {
  if (!Number.isInteger(p) || !Number.isInteger(q) || q === 0) {
    throw new Error(`drob: ${p}/${q} — не дробь`);
  }
  return q < 0 ? { p: -p, q: -q } : { p, q };
}

export function nod(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

export const nok = (a: number, b: number) => (a / nod(a, b)) * b;

/** Знак a − b: −1, 0 или 1 — точно, крест-накрест. */
export function sravnit(a: Drob, b: Drob): -1 | 0 | 1 {
  const d = a.p * b.q - b.p * a.q;
  return d < 0 ? -1 : d > 0 ? 1 : 0;
}

export const menshe = (a: Drob, b: Drob) => sravnit(a, b) < 0;

/** Сокращённая дробь. */
export function sokratit(d: Drob): Drob {
  const g = nod(d.p, d.q) || 1;
  return drob(d.p / g, d.q / g);
}

/** Целая часть «вниз»: ⌊p/q⌋ (для −128/13 это −10). */
export const pol = (d: Drob) => Math.floor(d.p / d.q);

/** Число целое? */
export const celoe = (d: Drob) => d.p % d.q === 0;

/** Дробь — по десятичной записи «0,27», «-0,028», «2,6», «3». */
export function izDesyatichnoy(s: string): Drob {
  const m = /^(-?)(\d+)(?:,(\d+))?$/.exec(s);
  if (m === null) throw new Error(`izDesyatichnoy: «${s}»`);
  const drobnaya = m[3] ?? '';
  const p = Number(`${m[2]}${drobnaya}`);
  return drob(m[1] === '-' ? -p : p, 10 ** drobnaya.length);
}

/**
 * Конечная десятичная запись дроби («0,75», «-2,6», «3») или null, если
 * дробь в конечную не переводится (знаменатель не только из 2 и 5).
 */
export function desyatichnaya(d: Drob): string | null {
  const s = sokratit(d);
  let q = s.q;
  let n = 0;
  let dvoyki = 0;
  let pyaterki = 0;
  while (q % 2 === 0) {
    q /= 2;
    dvoyki += 1;
  }
  while (q % 5 === 0) {
    q /= 5;
    pyaterki += 1;
  }
  if (q !== 1) return null;
  n = Math.max(dvoyki, pyaterki);
  const vse = Math.abs(s.p) * (10 ** n / s.q);
  const cifry = String(vse).padStart(n + 1, '0');
  const cel = cifry.slice(0, cifry.length - n);
  const dr = cifry.slice(cifry.length - n);
  return `${s.p < 0 ? '-' : ''}${cel}${n > 0 ? `,${dr}` : ''}`;
}

/**
 * Первые n знаков после запятой (без округления): 5/7, 3 → «0,714». Для
 * записи «0,714…» — цифры честные, «хвост» отброшен.
 */
export function nachaloDrobi(d: Drob, n: number): string {
  const a = Math.abs(d.p);
  const cel = Math.floor(a / d.q);
  let ost = a % d.q;
  let dr = '';
  for (let i = 0; i < n; i += 1) {
    ost *= 10;
    dr += String(Math.floor(ost / d.q));
    ost %= d.q;
  }
  return `${d.p < 0 ? '-' : ''}${cel}${n > 0 ? `,${dr}` : ''}`;
}

/** Десятичная запись → TeX: «-0,028» → «-0{,}028». */
export const texDes = (s: string) => s.replace(',', '{,}');

/** Дробь в виде \frac: −6/7 → «-\frac{6}{7}», целое — числом. */
export function texDrobi(d: Drob): string {
  if (d.q === 1) return String(d.p);
  return `${d.p < 0 ? '-' : ''}\\frac{${Math.abs(d.p)}}{${d.q}}`;
}

/**
 * Значение дроби в десятичном виде для выкладки: «2{,}75», а если
 * дробь бесконечная — «0{,}714\ldots» (n знаков).
 */
export function texZnacheniya(d: Drob, n = 3): string {
  const des = desyatichnaya(d);
  return des !== null ? texDes(des) : `${texDes(nachaloDrobi(d, n))}\\ldots`;
}

/** Смешанное число: 37/7 → «5\frac{2}{7}», −128/13 → «-9\frac{11}{13}». */
export function smeshannoe(d: Drob): string {
  const a = Math.abs(d.p);
  const cel = Math.floor(a / d.q);
  const ost = a % d.q;
  const z = d.p < 0 ? '-' : '';
  if (ost === 0) return `${z}${cel}`;
  return `${z}${cel === 0 ? '' : cel}\\frac{${ost}}{${d.q}}`;
}

/**
 * Точная запись числа для выкладки: конечная десятичная («1{,}25»),
 * иначе смешанное число или дробь («1\frac{1}{9}», «\frac{5}{6}»).
 */
export function texTochno(d: Drob): string {
  const des = desyatichnaya(d);
  if (des !== null) return texDes(des);
  const s = sokratit(d);
  return Math.abs(s.p) > s.q ? smeshannoe(s) : texDrobi(s);
}

/** Целое число в TeX: «-9». */
export const texCelogo = (n: number) => String(n);

/** Десятичная запись числа k/10ⁿ для TeX, например квадрат 6,5 → «42{,}25». */
export const texChisla = (d: Drob) => {
  const des = desyatichnaya(d);
  if (des === null) throw new Error(`texChisla: ${d.p}/${d.q} не конечная`);
  return texDes(des);
};

/** Число как дробь (обычная запись числа n). */
export const izCelogo = (n: number) => drob(n, 1);

/** Произведение и сумма дробей (без сокращения знаменателя — потом sokratit). */
export const umnozhit = (a: Drob, b: Drob) => sokratit(drob(a.p * b.p, a.q * b.q));
export const slozhit = (a: Drob, b: Drob) => sokratit(drob(a.p * b.q + b.p * a.q, a.q * b.q));
export const vychest = (a: Drob, b: Drob) => slozhit(a, drob(-b.p, b.q));
export const stepen = (a: Drob, k: number) => {
  let r = drob(1);
  for (let i = 0; i < k; i += 1) r = umnozhit(r, a);
  return r;
};
export const obratnoe = (a: Drob) => sokratit(drob(a.q, a.p));

/** Значение для рисунка (только для координат на экране, не для ответа). */
export const naEkran = (d: Drob) => d.p / d.q;

/** Квадрат целого числа? */
export function kvadrat(n: number): boolean {
  const k = Math.round(Math.sqrt(n));
  return k * k === n;
}

/** ⌊√n⌋ — точно, по целым. */
export function korenVniz(n: number): number {
  let k = Math.floor(Math.sqrt(n));
  while (k * k > n) k -= 1;
  while ((k + 1) * (k + 1) <= n) k += 1;
  return k;
}

/**
 * Положение √n относительно числа d (дробь, d ≥ 0): знак √n − d.
 * Точно: √n < d ⇔ n·q² < p².
 */
export function sravnitKoren(n: number, d: Drob): -1 | 0 | 1 {
  if (d.p < 0) return 1;
  const l = n * d.q * d.q;
  const r = d.p * d.p;
  return l < r ? -1 : l > r ? 1 : 0;
}
