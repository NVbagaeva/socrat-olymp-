/**
 * Рисунок №2 (готовый SVG движка) в обёртке.
 *
 * Отдельным файлом без KaTeX: его берёт и клиентский PrimerLazy2, а
 * shagi2.tsx импортирует lib/tex — через него katex.js (74 КБ gzip)
 * попадал в первую загрузку вкладки «О задании» №2.
 */
export function RisunokSvg({ svg }: { svg: string }) {
  return <span className="vp-wrap" dangerouslySetInnerHTML={{ __html: svg }} />;
}
