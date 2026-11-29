'use client';

import { href, LAB } from '@/lib/paths';

/**
 * «На доску»: условие задачи (части с data-na-dosku-chast внутри
 * ближайшего [data-na-dosku]) уходит в очередь браузера, лаборатория
 * открывается в новой вкладке и кладёт задачу на доску
 * (src/lab/tools/draw/problem.tsx). Код лаборатории сюда не тянется.
 */
export const LAB_INBOX = 'lab:inbox';

export function NaDosku({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      className={`na-dosku ${className}`}
      title="Открыть задачу на доске лаборатории: рисовать, чертить, решать вместе"
      onClick={(e) => {
        const root = e.currentTarget.closest('[data-na-dosku]');
        if (!root) return;
        const parts = [...root.querySelectorAll('[data-na-dosku-chast]')].map((el) => el.outerHTML);
        if (!parts.length) return;
        try {
          const q = JSON.parse(localStorage.getItem(LAB_INBOX) ?? '[]') as unknown[];
          localStorage.setItem(LAB_INBOX, JSON.stringify([...q.slice(-9), { html: parts.join(''), at: Date.now() }]));
        } catch {
          return;
        }
        window.open(`${href(LAB)}?inbox=1`, '_blank', 'noopener');
      }}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 4h18v12H3zM8 20h8M12 16v4M7 12l3-3 2 2 4-4" />
      </svg>
      На доску
    </button>
  );
}
