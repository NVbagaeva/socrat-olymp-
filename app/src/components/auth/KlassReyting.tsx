'use client';

/**
 * Рейтинг класса в кабинете ученика: место, аватарка и сколько задач
 * верно решено. Имён одноклассников нет — база их ученику не отдаёт
 * (supabase/migrations/20261217120000_klass_reyting.sql).
 */

import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@/components/ui';
import { AvatarIllustration } from '@/components/account/AvatarIllustration';
import { KABINET } from '@/content/auth';
import { randomAvatar, type AvatarConfig } from '@/lib/avatar';
import type { ReytingPeriod, ReytingRow } from '@/lib/auth/klassReyting';

const t = KABINET.student.reyting;
const PERIODS: ReytingPeriod[] = ['nedelya', 'vse'];

/* Без своей аватарки — постоянная «случайная» по строке, чтобы ребята различались. */
function zapasnoy(n: number): AvatarConfig {
  let seed = (n + 1) * 2654435761;
  return randomAvatar(() => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  });
}

export function KlassReyting({ classId, title }: { classId: string; title?: string }) {
  const [period, setPeriod] = useState<ReytingPeriod>('nedelya');
  const [rows, setRows] = useState<ReytingRow[] | null | 'error'>(null);

  useEffect(() => {
    let alive = true;
    void import('@/lib/auth/klassReyting').then(async ({ loadKlassReyting }) => {
      const loaded = await loadKlassReyting(classId, period);
      if (alive) setRows(loaded ?? 'error');
    });
    return () => {
      alive = false;
    };
  }, [classId, period]);

  const nikto = Array.isArray(rows) && rows.every((row) => row.verno === 0);

  return (
    <section className="klass-reyting" data-section="klass-reyting" aria-label={title ?? t.title}>
      <div className="klass-reyting__head">
        <h3 className="klass-reyting__title">{title ?? t.title}</h3>
        <div className="klass-reyting__periods" role="group" aria-label={t.periodLabel}>
          {PERIODS.map((p) => (
            <Button
              key={p}
              size="sm"
              variant={p === period ? 'primary' : 'ghost'}
              aria-pressed={p === period}
              onClick={() => {
                if (p === period) return;
                setRows(null);
                setPeriod(p);
              }}
            >
              {t[p]}
            </Button>
          ))}
        </div>
      </div>
      <p className="klass-reyting__lead">{t.lead}</p>
      {rows === null ? (
        <p className="auth-form__muted">…</p>
      ) : rows === 'error' ? (
        <p className="auth-form__muted">{t.oshibka}</p>
      ) : (
        <>
          {nikto ? <p className="auth-form__text">{t.pusto}</p> : null}
          <ol className="klass-reyting__list">
            {rows.map((row, i) => (
              <li
                key={i}
                className={clsx('klass-reyting__row', row.ya && 'klass-reyting__row--ya')}
                data-ya={row.ya || undefined}
              >
                <span className="klass-reyting__mesto">{row.mesto}</span>
                <AvatarIllustration
                  config={row.avatar ?? zapasnoy(i)}
                  size={40}
                  label={row.ya ? t.ty : t.odnoklassnik(row.mesto)}
                />
                <span className="klass-reyting__kto">{row.ya ? t.ty : null}</span>
                <span className="klass-reyting__verno">{t.verno(row.verno)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
