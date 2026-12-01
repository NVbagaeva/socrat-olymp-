'use client';

/**
 * «Статистика учеников» на главной кабинета учителя: по всем классам —
 * сколько задач решил каждый ученик за период, доля верных, активное
 * время и когда заходил последний раз. Имя ведёт на подробный прогресс
 * ученика. Данные — функция базы uchitel_klass (по классу).
 */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Card } from '@/components/ui';
import { PROGRESS } from '@/content/progressUchitel';
import type { KlassView } from '@/lib/zhurnal/api';
import { progressKlassHref, progressUchenikHref } from '@/lib/zhurnal/links';
import { PERIODY, dataRu, periodIz, tochnost, vremya, type PeriodId } from '@/lib/zhurnal/vid';
import { zhurnalApi } from './common';
import './progressUchitel.css';

const t = PROGRESS.obzor;

interface Stroka {
  id: string;
  name: string;
  classId: string;
  className: string;
  solved: number;
  right: number;
  activeMs: number;
  lastDay: string | undefined;
}

function stroki(klassy: KlassView[]): Stroka[] {
  const out: Stroka[] = [];
  for (const k of klassy) {
    for (const u of k.ucheniki) {
      const moi = k.karta.filter((c) => c.id === u.id);
      out.push({
        id: u.id,
        name: u.name,
        classId: k.class.id,
        className: k.class.name,
        solved: moi.reduce((s, c) => s + c.solved, 0),
        right: moi.reduce((s, c) => s + c.right, 0),
        activeMs: moi.reduce((s, c) => s + c.active_ms, 0),
        lastDay: u.last_day,
      });
    }
  }
  return out.sort((a, b) => b.solved - a.solved || a.name.localeCompare(b.name, 'ru'));
}

export function StatistikaUchenikov() {
  const [period, setPeriod] = useState<PeriodId>('7');
  const [klassy, setKlassy] = useState<KlassView[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const [{ loadTutorClasses }, api] = await Promise.all([
          import('@/lib/dz/api'),
          zhurnalApi(),
        ]);
        const classes = await loadTutorClasses();
        const p = { ...periodIz(period), taskNo: null };
        const views = await Promise.all(classes.map((c) => api.uchitelKlass(c.id, p)));
        if (alive) setKlassy(views);
      } catch {
        if (alive) setError(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [period]);

  const rows = klassy === null ? [] : stroki(klassy);
  const itogo = rows.reduce(
    (s, r) => ({ solved: s.solved + r.solved, right: s.right + r.right, ms: s.ms + r.activeMs }),
    { solved: 0, right: 0, ms: 0 },
  );
  const itogoP = tochnost(itogo.right, itogo.solved);

  return (
    <Card className="kabinet__card" title={t.zagolovok} data-section="statistika-uchenikov">
      <p className="auth-form__text">{t.lead}</p>
      <div className="pu-chips" role="group" aria-label={t.period}>
        {PERIODY.slice(0, 3).map((p) => (
          <button
            key={p.id}
            type="button"
            className={clsx('pu-chip', p.id === period && 'pu-chip--on')}
            aria-pressed={p.id === period}
            onClick={() => {
              if (p.id === period) return;
              setKlassy(null);
              setError(false);
              setPeriod(p.id);
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      {error ? (
        <p className="auth-form__text">{t.oshibka}</p>
      ) : klassy === null ? (
        <p className="pu-zagruzka" role="status">
          {t.zagruzka}
        </p>
      ) : rows.length === 0 ? (
        <p className="auth-form__text">{t.pusto}</p>
      ) : (
        <>
          <p className="auth-form__text" data-field="itogo">
            {t.itogo(itogo.solved, itogoP, vremya(itogo.ms))}
          </p>
          <div className="pu-obzor">
            <table className="pu-tablica">
              <thead>
                <tr>
                  <th scope="col">{t.uchenik}</th>
                  <th scope="col">{t.reshil}</th>
                  <th scope="col">{t.verno}</th>
                  <th scope="col">{t.vremya}</th>
                  <th scope="col">{t.zahodil}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const p = tochnost(r.right, r.solved);
                  return (
                    <tr key={`${r.classId}:${r.id}`}>
                      <th scope="row">
                        <Link href={progressUchenikHref(r.id, r.classId)}>{r.name}</Link>
                        <span className="t-caption muted kab-block">
                          <Link href={progressKlassHref(r.classId)}>{r.className}</Link>
                        </span>
                      </th>
                      <td>{r.solved}</td>
                      <td>
                        {r.solved === 0 ? '—' : p === null ? t.malo(r.right, r.solved) : `${p} %`}
                      </td>
                      <td>{r.activeMs === 0 ? '—' : vremya(r.activeMs)}</td>
                      <td>{r.lastDay === undefined ? t.nikogda : dataRu(r.lastDay)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Card>
  );
}
