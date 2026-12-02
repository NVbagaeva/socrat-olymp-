'use client';

import '@/components/zima/pingviny.css';
import './bankKnopka.css';

/**
 * Заметная кнопка «Задача из банка» на холсте: оранжевая, как акценты
 * сайта, её держит пингвинёнок (тот же, что в зимнем оформлении,
 * components/zima/Pingviny.tsx, — без анимаций, неподвижный).
 */
export function BankKnopka({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="lab-bkk" onClick={onClick}>
      <span className="pingviny lab-bkk__pingviny" aria-hidden="true">
      <svg className="lab-bkk__pingvin" viewBox="0 0 60 80" aria-hidden="true" focusable="false">
        <ellipse className="lab-bkk__lapa" cx="22.5" cy="77" rx="7" ry="2.8" />
        <ellipse className="lab-bkk__lapa" cx="37.5" cy="77" rx="7" ry="2.8" />
        <path className="lab-bkk__telo" d="M30 31c11.6 0 19 9.6 19 23 0 13.4-8.4 22-19 22s-19-8.6-19-22c0-13.4 7.4-23 19-23z" />
        <path className="lab-bkk__puzo" d="M30 40c7.6 0 12.4 7 12.4 16.4 0 10-5.6 16.4-12.4 16.4s-12.4-6.4-12.4-16.4C17.6 47 22.4 40 30 40z" />
        <circle className="lab-bkk__telo" cx="30" cy="25" r="15.5" />
        <path className="lab-bkk__puzo" d="M30 19.6c-3.6-5.2-13-4.4-13.6 4-.4 6.6 5.6 12.8 13.6 12.8s14-6.2 13.6-12.8c-.6-8.4-10-9.2-13.6-4z" />
        <circle className="lab-bkk__glaz" cx="24.6" cy="24.6" r="2.5" />
        <circle className="lab-bkk__glaz" cx="35.4" cy="24.6" r="2.5" />
        <circle className="lab-bkk__iskra" cx="25.5" cy="23.6" r="0.9" />
        <circle className="lab-bkk__iskra" cx="36.3" cy="23.6" r="0.9" />
        <ellipse className="lab-bkk__shcheka" cx="20.4" cy="30" rx="2.8" ry="1.7" />
        <ellipse className="lab-bkk__shcheka" cx="39.6" cy="30" rx="2.8" ry="1.7" />
        <path className="lab-bkk__klyuv" d="M27 29.4c1.6-1.2 4.4-1.2 6 0-.6 2-1.8 3.4-3 3.4s-2.4-1.4-3-3.4z" />
        {/* Крылышко вытянуто вправо и лежит на кнопке — пингвин её держит. */}
        <path className="lab-bkk__telo lab-bkk__krylo" d="M44 44c6-1.5 12-.5 16 2.5 1.6 1.2 1 3.2-.8 3.4-5 .6-10 .2-15.2-1.4z" />
      </svg>
      </span>
      <span className="lab-bkk__tekst">Задача из банка</span>
    </button>
  );
}
