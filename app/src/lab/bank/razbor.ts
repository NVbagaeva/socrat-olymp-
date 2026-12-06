/**
 * Разбор собранной задачи для доски. Без DOM и без алиасов: работает и в
 * тестах (node --test).
 */

/** Этап решения движка (GenShag из lib/generator/obshchiy/types.ts). */
export interface Etap {
  zagolovok: string;
  html: string;
}

/**
 * Шаги решения на доске — только структурой движка (GenTask.shagi). Где её
 * нет — решение целиком одним шагом («Показать решение»): готовое решение
 * по абзацам не делим (docs/math-lab/BANK-NA-DOSKE.md, п. 2).
 */
export function shagiZadachi(t: { shagi?: readonly Etap[]; solutionHtml: string }): string[] {
  const etapy = (t.shagi ?? []).filter((s) => s.html.trim() !== '' || s.zagolovok.trim() !== '');
  if (etapy.length > 0)
    return etapy.map((s) =>
      s.zagolovok.trim() === ''
        ? s.html
        : `<p class="lab-bank__etap">${s.zagolovok}</p>${s.html}`,
    );
  return t.solutionHtml.trim() === '' ? [] : [t.solutionHtml];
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
