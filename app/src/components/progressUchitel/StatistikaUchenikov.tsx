'use client';

/**
 * «Статистика учеников» на главной кабинета учителя: по всем классам —
 * сколько задач решил каждый ученик за период, доля верных, активное
 * время и когда заходил последний раз. Имя ведёт на подробный прогресс
 * ученика. Данные — функция базы uchitel_klass (по классу).
 */

import { LinkPoNamereniyu } from '@/components/ui/LinkPoNamereniyu';
import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { Card } from '@/components/ui';
import { PROGRESS } from '@/content/progressUchitel';
import type { KlassView, VariantView } from '@/lib/zhurnal/api';
import { progressUchenikHref, progressVariantHref } from '@/lib/zhurnal/links';
import {
  ISTOCHNIKI_VARIANTA,
  PERIODY,
  dataRu,
  istochnikVarianta,
  periodIz,
  tochnost,
  vremya,
  type PeriodId,
} from '@/lib/zhurnal/vid';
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
  /* Варианты каждого ученика за период: сгенерированные, серии, месяца, выданные. */
  const [varianty, setVarianty] = useState<Map<string, VariantView[]> | null>(null);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const [{ loadTutorClasses }, api] = await Promise.all([
          import('@/lib/dz/api'),
          zhurnalApi(),
        ]);
        const p = { ...periodIz(period), taskNo: null };
        /* Варианты всех учеников — одним запросом и одновременно с классами
           (perf/kabinet.md, № 4); раньше — по запросу на каждого ученика. */
        const vse = api.uchitelVariantyUchenikov(p);
        vse.catch(() => {});
        const classes = await loadTutorClasses();
        const views = await Promise.all(classes.map((c) => api.uchitelKlass(c.id, p)));
        if (!alive) return;
        setKlassy(views);
        const m = new Map<string, VariantView[]>();
        const ids = [...new Set(views.flatMap((v) => v.ucheniki.map((u) => u.id)))];
        try {
          const po = await vse;
          for (const id of ids) m.set(id, po[id] ?? []);
        } catch {
          /* База ещё без uchitel_varianty_uchenikov — как раньше, по ученику. */
          const svodki = await Promise.all(
            ids.map((id) => api.uchitelUchenik(id, p).catch(() => null)),
          );
          svodki.forEach((u, i) => {
            const id = ids[i];
            if (u !== null && id !== undefined) m.set(id, u.svodka.varianty);
          });
        }
        if (!alive) return;
        setVarianty(m);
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
          <ul className="pu-obzor" data-testid="obzor-uchenikov">
            {rows.map((r) => {
              const p = tochnost(r.right, r.solved);
              const vv = varianty?.get(r.id) ?? [];
              return (
                <li key={`${r.classId}:${r.id}`} className="pu-obzor__u">
                  <LinkPoNamereniyu
                    className="pu-obzor__imya"
                    href={progressUchenikHref(r.id, r.classId)}
                  >
                    {r.name}
                  </LinkPoNamereniyu>
                  <span className="t-caption muted">
                    {r.className} ·{' '}
                    {r.lastDay === undefined ? t.nikogda : `${t.zahodil}: ${dataRu(r.lastDay)}`}
                  </span>
                  <dl className="pu-obzor__chisla">
                    <div>
                      <dt>{t.reshil}</dt>
                      <dd>{r.solved}</dd>
                    </div>
                    <div>
                      <dt>{t.verno}</dt>
                      <dd>
                        {r.solved === 0 ? '—' : p === null ? t.malo(r.right, r.solved) : `${p} %`}
                      </dd>
                    </div>
                    <div>
                      <dt>{t.vremya}</dt>
                      <dd>{r.activeMs === 0 ? '—' : vremya(r.activeMs)}</dd>
                    </div>
                  </dl>
                  {vv.length > 0 ? (
                    <div className="pu-obzor__varianty">
                      <span className="t-caption muted">{t.varianty(vv.length)}</span>
                      <ul>
                        {[...vv]
                          .reverse()
                          .slice(0, 5)
                          .map((v) => (
                            <li key={v.id}>
                              <LinkPoNamereniyu href={progressVariantHref(r.id, v.id)}>
                                {v.title ?? ISTOCHNIKI_VARIANTA[istochnikVarianta(v)]}
                              </LinkPoNamereniyu>
                              <span className="t-caption muted">
                                {' '}
                                {v.finished_at === undefined
                                  ? t.nezakonchen
                                  : dataRu(v.finished_at)}
                                {v.primary_score !== undefined && v.max_score !== undefined
                                  ? ` · ${v.primary_score} из ${v.max_score}`
                                  : ''}
                                {v.test_score !== undefined ? ` · ${v.test_score} тест.` : ''}
                              </span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Card>
  );
}
