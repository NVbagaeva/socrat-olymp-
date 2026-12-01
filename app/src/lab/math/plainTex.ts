/**
 * Формула обычной записью → LaTeX для KaTeX.
 *
 * Ученик пишет так, как набрал бы в калькуляторе или в сообщении:
 *   1/2 + sqrt(x)      → \frac{1}{2}+\sqrt{x}
 *   x^2 - 3x >= 0      → x^{2}-3x\geq 0
 *   (a+b)/(a-b)        → \frac{a+b}{a-b}
 *   root(3, 8) = 2     → \sqrt[3]{8}=2
 *   log_2(x) + sin x   → \log_{2}\left(x\right)+\sin x
 *   |x - 1| <= pi/2    → \left|x-1\right|\leq\frac{\pi}{2}
 *   угол ABC = 30°     → \text{угол }ABC=30^{\circ}
 *
 * Разбор прощает ошибки: незакрытая скобка закрывается сама, лишняя
 * пропускается — на холсте всегда что-то видно, а не «ошибка в формуле».
 */

const GREEK = new Set(['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'pi', 'rho', 'sigma', 'tau', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Gamma', 'Delta', 'Theta', 'Lambda', 'Pi', 'Sigma', 'Phi', 'Psi', 'Omega']);
/** Функции: после них — аргумент (в скобках или одно слово). */
const FUNCS: Record<string, string> = {
  sin: '\\sin', cos: '\\cos', tg: '\\operatorname{tg}', tan: '\\tan', ctg: '\\operatorname{ctg}', cot: '\\cot',
  arcsin: '\\arcsin', arccos: '\\arccos', arctg: '\\operatorname{arctg}', arctan: '\\arctan', arcctg: '\\operatorname{arcctg}',
  log: '\\log', ln: '\\ln', lg: '\\lg', exp: '\\exp', max: '\\max', min: '\\min', lim: '\\lim',
};
const WORDS: Record<string, string> = { inf: '\\infty', infinity: '\\infty', deg: '^{\\circ}' };
/** Многознаковые операторы — сначала длинные. */
const OPS: [string, string][] = [
  ['<=>', '\\Leftrightarrow '], ['<->', '\\leftrightarrow '], ['=>', '\\Rightarrow '], ['->', '\\to '],
  ['>=', '\\geq '], ['<=', '\\leq '], ['!=', '\\neq '], ['<>', '\\neq '], ['+-', '\\pm '], ['-+', '\\mp '],
  ['~=', '\\approx '], ['==', '\\equiv '],
];
const CHAR: Record<string, string> = {
  '*': '\\cdot ', '·': '\\cdot ', '×': '\\times ', '÷': '\\div ', '≤': '\\leq ', '≥': '\\geq ', '≠': '\\neq ',
  '±': '\\pm ', '≈': '\\approx ', '∞': '\\infty ', 'π': '\\pi ', '°': '^{\\circ}', '∠': '\\angle ', '⊥': '\\perp ',
  '∥': '\\parallel ', '△': '\\triangle ', '→': '\\to ', '⇒': '\\Rightarrow ', '⇔': '\\Leftrightarrow ', '∈': '\\in ',
  '∪': '\\cup ', '∩': '\\cap ', '√': '\\sqrt', '%': '\\%', '#': '\\#', '&': '\\&', '$': '\\$', '{': '\\{', '}': '\\}',
  '~': '\\sim ', '\\': '\\backslash ',
};
const CLOSE: Record<string, string> = { '(': ')', '[': ']' };

type Group = { tex: string; bare: string | null };

export function plainToTex(src: string): string {
  let i = 0;
  const s = src.replace(/\r/g, '');
  const peek = (k = 0) => s[i + k] ?? '';
  const skipSpaces = () => {
    while (peek() === ' ' || peek() === '\t') i++;
  };

  /** Последовательность до закрывающего знака (или конца). */
  function seq(stop: string): string {
    let out = '';
    while (i < s.length) {
      const c = peek();
      if (stop && c === stop) break;
      if (c === ')' || c === ']') {
        if (stop) break;
        i++; // лишняя закрывающая — пропустить
        continue;
      }
      if (c === '\n') {
        out += '\\\\ ';
        i++;
        continue;
      }
      if (c === ' ' || c === '\t') {
        // Пробел разделяет слова («sin x», «3 x»), в формуле его не видно
        skipSpaces();
        if (/[A-Za-z0-9]$/.test(out) && /[A-Za-z0-9]/.test(peek())) out += ' ';
        continue;
      }
      if (stop === '|' && c === '|') break;
      if (stop === ',' && c === ',') break;
      const op = OPS.find(([k]) => s.startsWith(k, i));
      if (op) {
        out += op[1];
        i += op[0].length;
        continue;
      }
      out += fraction();
    }
    return out.replace(/ +$/, '');
  }

  /** Операнд и, если за ним «/», — дробь (цепочка a/b/c — слева направо). */
  function fraction(): string {
    let left = operand();
    for (;;) {
      const save = i;
      skipSpaces();
      if (peek() !== '/' || !startsOperand(peek(1) === ' ' ? peek(2) : peek(1))) {
        i = save;
        break;
      }
      i++;
      skipSpaces();
      const right = operand();
      left = { tex: `\\frac{${left.bare ?? left.tex}}{${right.bare ?? right.tex}}`, bare: null };
    }
    return left.tex;
  }

  function startsOperand(c: string) {
    return !!c && !/[)\]+\-=<>,;:/*·×÷|]/.test(c);
  }

  /** Число, слово, скобки, модуль — и степень / индекс / факториал после них. */
  function operand(): Group {
    let g = primary();
    for (;;) {
      const c = peek();
      if (c === '^' || c === '_') {
        i++;
        skipSpaces();
        const arg = c === '^' && peek() === '-' ? signed() : primary();
        g = { tex: `${g.tex}${c}{${arg.bare ?? arg.tex}}`, bare: null };
      } else if (c === '!') {
        i++;
        g = { tex: g.tex + '!', bare: null };
      } else if (c === '°') {
        i++;
        g = { tex: g.tex + '^{\\circ}', bare: null };
      } else break;
    }
    return g;
  }

  /** Отрицательный показатель: x^-1. */
  function signed(): Group {
    i++;
    const g = primary();
    return { tex: '-' + (g.bare ?? g.tex), bare: null };
  }

  function primary(): Group {
    const c = peek();
    if (!c) return { tex: '', bare: '' };
    if (c === '(' || c === '[') {
      i++;
      const inner = seq(CLOSE[c]!);
      if (peek() === CLOSE[c]) i++;
      const l = c === '(' ? '\\left(' : '\\left[';
      const r = c === '(' ? '\\right)' : '\\right]';
      return { tex: `${l}${inner}${r}`, bare: inner };
    }
    if (c === '|') {
      i++;
      const inner = seq('|');
      if (peek() === '|') i++;
      return { tex: `\\left|${inner}\\right|`, bare: null };
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(?:[.,][0-9]+)?/.exec(s.slice(i))![0];
      i += m.length;
      return { tex: m.replace(',', '{,}'), bare: null };
    }
    if (/[A-Za-z]/.test(c)) return word();
    if (/[А-Яа-яЁё]/.test(c)) {
      // Русские слова — текстом: KaTeX в формуле их иначе не набирает
      const m = /^[А-Яа-яЁё]+(?: +[А-Яа-яЁё]+)*/.exec(s.slice(i))![0];
      i += m.length;
      const space = peek() === ' ' ? ' ' : '';
      return { tex: `\\text{${m}${space}}`, bare: null };
    }
    if (c === '√') {
      i++;
      skipSpaces();
      const arg = operand();
      return { tex: `\\sqrt{${arg.bare ?? arg.tex}}`, bare: null };
    }
    i++;
    if (c in CHAR) return { tex: CHAR[c]!, bare: null };
    return { tex: c, bare: null };
  }

  /** Аргументы функции в скобках через запятую. */
  function args(): string[] {
    i++; // (
    const out: string[] = [];
    for (;;) {
      out.push(seq(','));
      if (peek() === ',') {
        i++;
        continue;
      }
      if (peek() === ')') i++;
      break;
    }
    return out;
  }

  function word(): Group {
    const m = /^[A-Za-z]+/.exec(s.slice(i))![0];
    i += m.length;
    if ((m === 'sqrt' || m === 'root' || m === 'abs') && peek() === '(') {
      const a = args();
      if (m === 'abs') return { tex: `\\left|${a[0] ?? ''}\\right|`, bare: null };
      if (m === 'root' && a.length > 1) return { tex: `\\sqrt[${a[0]}]{${a[1]}}`, bare: null };
      return { tex: `\\sqrt{${a[0] ?? ''}}`, bare: null };
    }
    if (m in FUNCS) {
      let tex = FUNCS[m]!;
      // log_2(x), sin^2 x
      while (peek() === '_' || peek() === '^') {
        const c = peek();
        i++;
        const arg = primary();
        tex += `${c}{${arg.bare ?? arg.tex}}`;
      }
      if (peek() === '(') {
        const g = primary();
        return { tex: tex + g.tex, bare: null };
      }
      return { tex: tex + ' ', bare: null };
    }
    if (GREEK.has(m)) return { tex: `\\${m} `, bare: null };
    if (m in WORDS) return { tex: WORDS[m]!, bare: null };
    // Буквы подряд — произведение или имя точки (AB, xy): как есть
    return { tex: m, bare: null };
  }

  return seq('').trim();
}

/** Похоже ли на LaTeX (а не на обычную запись): тогда переводить не надо. */
export const looksLikeTex = (s: string) => /\\[A-Za-z]/.test(s);
