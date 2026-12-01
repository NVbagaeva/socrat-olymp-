/**
 * Решение генератора — один блок HTML. Для «решения по шагам» он
 * делится на шаги по блокам верхнего уровня (абзацы, пункты списка,
 * блоки формул). Не делится — один шаг: решение откроется целиком.
 * Без DOM: работает и в тестах (node --test).
 */

const PUSTYE = new Set([
  'br',
  'hr',
  'img',
  'input',
  'meta',
  'link',
  'wbr',
  'col',
  'area',
  'source',
  'path',
  'line',
  'circle',
  'rect',
  'polygon',
  'polyline',
  'ellipse',
  'use',
  'stop',
]);
const SPISKI = new Set(['ol', 'ul']);

interface Kusok {
  tag: string | null;
  html: string;
}

/** Части верхнего уровня: элементы и непустой текст между ними. */
export function chastiVerkhnegoUrovnya(html: string): Kusok[] {
  const out: Kusok[] = [];
  const re = /<\/?([a-zA-Z][\w-]*)\b[^>]*?(\/?)>/g;
  let depth = 0;
  let start = 0;
  let tag: string | null = null;
  let m: RegExpExecArray | null;
  const tekst = (a: number, b: number) => {
    const t = html.slice(a, b);
    if (t.replace(/&nbsp;/g, ' ').trim() !== '') out.push({ tag: null, html: t.trim() });
  };
  while ((m = re.exec(html)) !== null) {
    const name = (m[1] ?? '').toLowerCase();
    const closing = m[0].startsWith('</');
    const self = m[2] === '/' || PUSTYE.has(name);
    if (depth === 0 && !closing) {
      tekst(start, m.index);
      start = m.index;
      tag = name;
      if (self) {
        out.push({ tag: name, html: m[0] });
        start = re.lastIndex;
        continue;
      }
      depth = 1;
      continue;
    }
    if (self) continue;
    depth += closing ? -1 : 1;
    if (depth === 0) {
      out.push({ tag, html: html.slice(start, re.lastIndex) });
      start = re.lastIndex;
    }
  }
  if (depth === 0) tekst(start, html.length);
  else return [{ tag: null, html: html.trim() }];
  return out;
}

/** Пункты списка <ol>/<ul> (каждый — свой <ol start> / <ul>, номер сохраняется). */
function punkty(spisok: Kusok): string[] {
  const otkr = /^<([ou]l)\b([^>]*)>/i.exec(spisok.html);
  if (otkr === null) return [spisok.html];
  const vnutri = spisok.html.slice(otkr[0].length, spisok.html.lastIndexOf('</'));
  const li = chastiVerkhnegoUrovnya(vnutri).filter((k) => k.tag === 'li');
  if (li.length < 2) return [spisok.html];
  const startAttr = /\bstart="?(\d+)/.exec(otkr[2] ?? '');
  const nachalo = startAttr === null ? 1 : Number(startAttr[1]);
  const vid = (otkr[1] ?? 'ol').toLowerCase();
  return li.map((k, i) =>
    vid === 'ol' ? `<ol start="${nachalo + i}">${k.html}</ol>` : `<ul>${k.html}</ul>`,
  );
}

/** Шаги решения: ≥1; один шаг — решение не делится. */
export function shagiResheniya(html: string): string[] {
  const chisto = html.trim();
  if (chisto === '') return [];
  let chasti = chastiVerkhnegoUrovnya(chisto);
  /* Обёртка из одного блока (<div>…</div>) — делим её содержимое. */
  for (let i = 0; i < 3 && chasti.length === 1 && chasti[0]?.tag === 'div'; i += 1) {
    const h = chasti[0].html;
    const vnutri = h.slice(h.indexOf('>') + 1, h.lastIndexOf('</'));
    const glubzhe = chastiVerkhnegoUrovnya(vnutri);
    if (glubzhe.length === 0) break;
    chasti = glubzhe;
  }
  const shagi = chasti.flatMap((k) => (k.tag !== null && SPISKI.has(k.tag) ? punkty(k) : [k.html]));
  /* Текст без тегов и одиночные <br> — не шаги: прилепить к соседу. */
  const out: string[] = [];
  for (const s of shagi) {
    if (/^<br\b/i.test(s) || (out.length > 0 && !/^</.test(s))) {
      out[out.length - 1] = `${out[out.length - 1] ?? ''}${s}`;
    } else out.push(s);
  }
  /* Заголовок без содержания («а)», «Решение») — не шаг: к следующему. */
  const skleeno: string[] = [];
  for (let i = 0; i < out.length; i += 1) {
    const s = out[i]!;
    if (i < out.length - 1 && zagolovok(s)) out[i + 1] = `${s}${out[i + 1]}`;
    else skleeno.push(s);
  }
  return skleeno.length === 0 ? [chisto] : skleeno;
}

/** Короткий заголовок («а)», «Решение:», жирное слово): до трёх слов, без формул и чисел. */
function zagolovok(html: string): boolean {
  if (/class="katex|<svg|<img|\d/.test(html)) return false;
  const t = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .trim();
  if (t.length === 0 || t.length > 24 || t.split(/\s+/).length > 3) return false;
  const zhirnyy = /^<p>\s*<(b|strong)>[^<]*<\/\1>\s*<\/p>$|^<(b|strong)>[^<]*<\/\2>$/.test(
    html.trim(),
  );
  return zhirnyy || /[):]$/.test(t);
}

/** Условие без разметки: для поиска. Формулы KaTeX — по их TeX. */
export function tekstUsloviya(html: string): string {
  return html
    .replace(/<annotation[^>]*>([\s\S]*?)<\/annotation>/g, ' $1 ')
    .replace(/<(style|script)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Совпадение строки поиска с текстом (без регистра, ё = е). */
export function podhodit(tekst: string, zapros: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е');
  const slova = norm(zapros).split(/\s+/).filter(Boolean);
  const t = norm(tekst);
  return slova.every((w) => t.includes(w));
}
