'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { startHref } from '@/content/site';
import { useSessionUser } from '@/lib/auth/session';
import type { Level } from '@/lib/level';
import './priemy.css';

const NABLYUDAT_PO_UMOLCHANIYU = ['.sm', '.pr-final', 'footer'] as const;

/**
 * «Начать бесплатно» снизу экрана на телефоне (< 768 px).
 *
 * На телефоне в шапке этой кнопки нет (auth/StartButton.tsx) — она только
 * на первом экране. Пролистал первый экран — кнопка выезжает снизу;
 * доскроллил до подвала или до финального призыва — уезжает, чтобы
 * не дублировать. Вошедшим не показывается.
 *
 * nablyudat — селекторы блоков, при видимости которых кнопка не нужна:
 * первый экран (там своя кнопка) и финальный призыв, подвал.
 */
export function LipkayaKnopka({
  level = 'profile',
  nablyudat = NABLYUDAT_PO_UMOLCHANIYU,
}: {
  level?: Level;
  nablyudat?: readonly string[];
}) {
  const user = useSessionUser();
  const [vidna, setVidna] = useState(false);

  useEffect(() => {
    const bloki = nablyudat
      .map((s) => document.querySelector(s))
      .filter((e): e is Element => e !== null);
    if (bloki.length === 0) return;
    const vidimye = new Set<Element>();
    const io = new IntersectionObserver((zapisi) => {
      for (const z of zapisi) {
        if (z.isIntersecting) vidimye.add(z.target);
        else vidimye.delete(z.target);
      }
      setVidna(vidimye.size === 0);
    });
    bloki.forEach((b) => io.observe(b));
    return () => io.disconnect();
  }, [nablyudat]);

  if (user !== null) return null;

  return (
    <div
      className="pr-lipkaya"
      data-vidna={vidna ? '' : undefined}
      aria-hidden={vidna ? undefined : true}
    >
      <Link
        className="btn btn--primary pr-lipkaya__btn"
        href={startHref(level)}
        tabIndex={vidna ? undefined : -1}
      >
        Начать бесплатно
      </Link>
    </div>
  );
}
