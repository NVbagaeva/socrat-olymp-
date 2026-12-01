'use client';

import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons';

/** Таймер урока: 1, 3, 5, 10 минут, +1, пауза; в конце — мигает и тихо звенит. */
export function LessonTimer({ onClose }: { onClose: () => void }) {
  const [total, setTotal] = useState(5 * 60);
  const [left, setLeft] = useState(5 * 60);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (endAt === null) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        setEndAt(null);
        setDone(true);
        ring();
      }
    };
    tick();
    const t = window.setInterval(tick, 250);
    return () => window.clearInterval(t);
  }, [endAt]);
  const set = (sec: number) => {
    setTotal(sec);
    setLeft(sec);
    setDone(false);
    setEndAt(null);
  };
  const running = endAt !== null;
  const toggle = () => {
    if (running) {
      setEndAt(null);
      return;
    }
    setDone(false);
    setEndAt(Date.now() + (left || total) * 1000);
  };
  const plusMinute = () => {
    setDone(false);
    if (endAt !== null) setEndAt(endAt + 60_000);
    else setLeft(left + 60);
  };
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <div className="lab-timer" data-done={done || undefined} data-running={running || undefined} role="timer" aria-label="Таймер урока">
      <span className="lab-timer__time" aria-live={done ? 'assertive' : 'off'}>
        {done ? 'Время!' : `${mm}:${ss}`}
      </span>
      <span className="lab-timer__row">
        <button type="button" className="lab-ibtn" aria-label={running ? 'Пауза' : 'Старт'} onClick={toggle}>
          {running ? 'II' : '▶'}
        </button>
        <button type="button" className="lab-ibtn" aria-label="Добавить минуту" onClick={plusMinute}>
          +1
        </button>
        <button type="button" className="lab-ibtn" aria-label="Сначала" onClick={() => set(total)}>
          ↺
        </button>
        {!running &&
          [1, 3, 5, 10].map((m) => (
            <button key={m} type="button" className="lab-timer__preset" aria-pressed={total === m * 60} onClick={() => set(m * 60)}>
              {m}
            </button>
          ))}
        <button type="button" className="lab-ibtn" aria-label="Закрыть таймер" onClick={onClose}>
          <Icon name="close" size={16} />
        </button>
      </span>
    </div>
  );
}

/** Три коротких сигнала; тишина, если звук недоступен. */
function ring() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    for (let k = 0; k < 3; k++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + k * 0.35);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + k * 0.35 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + k * 0.35 + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + k * 0.35);
      o.stop(ctx.currentTime + k * 0.35 + 0.3);
    }
    window.setTimeout(() => void ctx.close(), 1500);
  } catch {
    /* без звука */
  }
}

/**
 * Шторка: закрывает низ доски; тянут её верхний край вниз — открывается
 * следующий шаг решения. Писать можно в открытой части.
 */
export function Curtain({ onClose }: { onClose: () => void }) {
  const [h, setH] = useState(40); // открытая часть сверху, % высоты холста
  const drag = useRef<{ y: number; h: number; H: number } | null>(null);
  return (
    <div className="lab-curtain" style={{ top: `${h}%` }} aria-label="Шторка">
      <span className="lab-curtain__label">Шторка: тяните край вниз — откроется дальше</span>
      <button type="button" className="lab-ibtn lab-curtain__close" aria-label="Убрать шторку" onClick={onClose}>
        <Icon name="close" size={16} />
      </button>
      <div
        className="lab-curtain__grip"
        role="slider"
        tabIndex={0}
        aria-label="Край шторки"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(h)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') setH(Math.min(100, h + 5));
          if (e.key === 'ArrowUp') setH(Math.max(0, h - 5));
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          const H = e.currentTarget.parentElement?.parentElement?.getBoundingClientRect().height ?? 1;
          drag.current = { y: e.clientY, h, H };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          setH(Math.max(0, Math.min(100, d.h + ((e.clientY - d.y) / d.H) * 100)));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <span aria-hidden="true" />
      </div>
    </div>
  );
}
