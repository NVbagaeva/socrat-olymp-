'use client';

import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import '@/components/zima/pingviny.css';
import './bankKnopka.css';

/**
 * Заметная кнопка «Задача из банка» на холсте: оранжевая, как акценты
 * сайта, её держит пингвинёнок (тот же, что в зимнем оформлении,
 * components/zima/Pingviny.tsx, — без анимаций, неподвижный).
 */
/* Куда учитель перетащил кнопку: доли свободного места холста по x и y
   (0 — у левого/верхнего края, 1 — у правого/нижнего). Удобство этого
   браузера, не данные доски. */
const KEY = 'lab:bank:knopka';
type Mesto = { fx: number; fy: number };
const v01 = (x: number) => Math.max(0, Math.min(1, x));

function prochest(): Mesto | null {
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(KEY);
    if (raw === null) return null;
    const m = JSON.parse(raw) as Partial<Mesto>;
    return typeof m.fx === 'number' && typeof m.fy === 'number'
      ? { fx: v01(m.fx), fy: v01(m.fy) }
      : null;
  } catch {
    return null;
  }
}

function zapisat(m: Mesto | null): void {
  try {
    if (m !== null) window.localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    /* Хранилище недоступно — место живёт до перезагрузки. */
  }
}

/** Сдвиг, после которого нажатие считается перетаскиванием, а не кликом. */
const POROG = 6;
/* Отступы от краёв холста: пингвинёнок выступает влево и вверх. */
const SLEVA = 18;
const SVERHU = 22;
const SPRAVA = 8;
const SNIZU = 8;

export function BankKnopka({ onClick }: { onClick: () => void }) {
  const [mesto, setMesto] = useState<Mesto | null>(prochest);
  const [tyanu, setTyanu] = useState(false);
  const drag = useRef<{ x: number; y: number; dx: number; dy: number; poshlo: boolean } | null>(
    null,
  );
  const bylDrag = useRef(false);
  const posledneeMesto = useRef<Mesto | null>(null);

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      dx: e.clientX - r.left,
      dy: e.clientY - r.top,
      poshlo: false,
    };
    bylDrag.current = false;
    /* Сразу: быстрый жест уводит указатель с кнопки раньше порога. */
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (d === null) return;
    if (!d.poshlo) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < POROG) return;
      d.poshlo = true;
      setTyanu(true);
    }
    const b = e.currentTarget;
    const p = b.offsetParent?.getBoundingClientRect();
    if (p === undefined) return;
    const svobodnoX = Math.max(1, p.width - SLEVA - SPRAVA - b.offsetWidth);
    const svobodnoY = Math.max(1, p.height - SVERHU - SNIZU - b.offsetHeight);
    const m = {
      fx: v01((e.clientX - p.left - SLEVA - d.dx) / svobodnoX),
      fy: v01((e.clientY - p.top - SVERHU - d.dy) / svobodnoY),
    };
    posledneeMesto.current = m;
    setMesto(m);
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.poshlo) {
      bylDrag.current = true;
      setTyanu(false);
      zapisat(posledneeMesto.current);
    }
  };

  /* Доля свободного места: left = fx·100% и сдвиг на fx своей ширины —
     кнопка всегда целиком на холсте при любом размере окна. */
  const style =
    mesto === null
      ? undefined
      : {
          left: `calc(${SLEVA}px + (100% - ${SLEVA + SPRAVA}px) * ${mesto.fx})`,
          top: `calc(${SVERHU}px + (100% - ${SVERHU + SNIZU}px) * ${mesto.fy})`,
          right: 'auto',
          transform: `translate(${-mesto.fx * 100}%, ${-mesto.fy * 100}%)`,
        };

  return (
    <button
      type="button"
      className="lab-bkk"
      data-tyanu={tyanu || undefined}
      data-peredvinuta={mesto === null ? undefined : true}
      style={style}
      title="Можно перетащить в другое место доски"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={() => {
        if (bylDrag.current) {
          bylDrag.current = false;
          return;
        }
        onClick();
      }}
    >
      <span className="pingviny lab-bkk__pingviny" aria-hidden="true">
        <svg className="lab-bkk__pingvin" viewBox="0 0 60 80" aria-hidden="true" focusable="false">
          <ellipse className="lab-bkk__lapa" cx="22.5" cy="77" rx="7" ry="2.8" />
          <ellipse className="lab-bkk__lapa" cx="37.5" cy="77" rx="7" ry="2.8" />
          <path
            className="lab-bkk__telo"
            d="M30 31c11.6 0 19 9.6 19 23 0 13.4-8.4 22-19 22s-19-8.6-19-22c0-13.4 7.4-23 19-23z"
          />
          <path
            className="lab-bkk__puzo"
            d="M30 40c7.6 0 12.4 7 12.4 16.4 0 10-5.6 16.4-12.4 16.4s-12.4-6.4-12.4-16.4C17.6 47 22.4 40 30 40z"
          />
          <circle className="lab-bkk__telo" cx="30" cy="25" r="15.5" />
          <path
            className="lab-bkk__puzo"
            d="M30 19.6c-3.6-5.2-13-4.4-13.6 4-.4 6.6 5.6 12.8 13.6 12.8s14-6.2 13.6-12.8c-.6-8.4-10-9.2-13.6-4z"
          />
          <circle className="lab-bkk__glaz" cx="24.6" cy="24.6" r="2.5" />
          <circle className="lab-bkk__glaz" cx="35.4" cy="24.6" r="2.5" />
          <circle className="lab-bkk__iskra" cx="25.5" cy="23.6" r="0.9" />
          <circle className="lab-bkk__iskra" cx="36.3" cy="23.6" r="0.9" />
          <ellipse className="lab-bkk__shcheka" cx="20.4" cy="30" rx="2.8" ry="1.7" />
          <ellipse className="lab-bkk__shcheka" cx="39.6" cy="30" rx="2.8" ry="1.7" />
          <path
            className="lab-bkk__klyuv"
            d="M27 29.4c1.6-1.2 4.4-1.2 6 0-.6 2-1.8 3.4-3 3.4s-2.4-1.4-3-3.4z"
          />
          {/* Крылышко вытянуто вправо и лежит на кнопке — пингвин её держит. */}
          <path
            className="lab-bkk__telo lab-bkk__krylo"
            d="M44 44c6-1.5 12-.5 16 2.5 1.6 1.2 1 3.2-.8 3.4-5 .6-10 .2-15.2-1.4z"
          />
        </svg>
      </span>
      <span className="lab-bkk__tekst">Задача из банка</span>
    </button>
  );
}
