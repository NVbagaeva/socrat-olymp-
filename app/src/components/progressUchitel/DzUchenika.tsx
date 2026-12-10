'use client';

/**
 * Вкладка «ДЗ» карточки ученика: домашние задания этого учителя,
 * выданные ученику, — статус, срок, выполнено элементов, ответы и верные,
 * время. Каждое ДЗ ведёт в его итоги, «Посмотреть подробнее» — в
 * подробный отчёт по этому ученику (dz2_otchet). Данные — uchitel_uchenik_dz.
 */

import Link from 'next/link';
import { clsx } from 'clsx';
import { Badge } from '@/components/ui';
import { DZ2 } from '@/content/dz2';
import { PROGRESS } from '@/content/progressUchitel';
import { dz2ItogiHref, dz2OtchetHref } from '@/lib/dz2/links';
import type { DzUchenika as Dz } from '@/lib/zhurnal/api';
import { dataRu, stupen, vremya } from '@/lib/zhurnal/vid';

const t = PROGRESS.uchenik.dz;

const TON: Record<string, 'success' | 'warning' | 'error' | 'neutral' | 'info'> = {
  submitted: 'success',
  late: 'warning',
  missed: 'error',
  returned: 'warning',
  in_progress: 'info',
  not_started: 'neutral',
};

export function DzUchenika({ spisok, uchenik }: { spisok: readonly Dz[]; uchenik: string }) {
  if (spisok.length === 0)
    return (
      <>
        <p className="t-caption pu-lead">{t.lead}</p>
        <p>{t.pusto}</p>
      </>
    );
  const sdano = spisok.filter((d) => d.status === 'submitted' || d.status === 'late').length;
  const missed = spisok.filter((d) => d.status === 'missed').length;
  return (
    <>
      <p className="t-caption pu-lead">{t.lead}</p>
      <p className="pu-itog-stroka">{t.itog(spisok.length, sdano, missed)}</p>
      <ul className="pu-dz">
        {spisok.map((d) => {
          const p = d.otvecheno === 0 ? null : Math.round((100 * d.verno) / d.otvecheno);
          return (
            <li key={d.id} className="pu-dz__ryad">
              <div className="pu-dz__verh">
                <Link className="pu-dz__nazvanie" href={dz2ItogiHref(d.id)}>
                  {d.title}
                </Link>
                <Badge tone={TON[d.status] ?? 'neutral'}>{DZ2.itogi.statusy[d.status] ?? d.status}</Badge>
              </div>
              <p className="t-caption pu-dz__daty">
                {[
                  t.vydano(dataRu(d.publish_at)),
                  d.due_at === undefined ? t.bezSroka : t.srok(dataRu(d.due_at, true)),
                  d.submitted_at === undefined ? null : t.sdano(dataRu(d.submitted_at, true)),
                  d.kontrol ? t.kontrol : null,
                ]
                  .filter((x): x is string => x !== null)
                  .join(' · ')}
              </p>
              <p className="pu-dz__chisla">
                <span>{t.elementy(d.vypolneno, d.elementov)}</span>
                {d.otvecheno === 0 ? null : (
                  <span>
                    {t.zadachi(d.otvecheno, d.verno)}{' '}
                    <b className={clsx('pu-zh__p', `pu-zh__p--${stupen(d.verno, d.otvecheno)}`)}>({p}%)</b>
                  </span>
                )}
                {d.seconds === 0 ? null : <span>{vremya(d.seconds * 1000)}</span>}
              </p>
              {uchenik === '' ? null : (
                <Link className="btn btn--secondary btn--sm pu-dz__podrobnee" href={dz2OtchetHref(d.id, uchenik)}>
                  {t.podrobnee}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
