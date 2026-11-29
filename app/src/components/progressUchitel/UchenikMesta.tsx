'use client';

/**
 * Вкладки карточки ученика: посещения (заходы на сайт) и разбивка по
 * местам решения — тренажёр по типам, опорные по блокам, остальное
 * (карточки, повышенная сложность, ДЗ, варианты) по разделам. Данные —
 * функция базы uchitel_uchenik_mesta.
 */

import { nazvanieTipa } from '@/lib/kabinet/catalog';
import { clsx } from 'clsx';
import { PROGRESS } from '@/content/progressUchitel';
import type { Mesto, Poseshchenie } from '@/lib/zhurnal/api';
import { MESTA, dataRu, nomerEgeRazdela, podpisRazdela, stupen, vremya } from '@/lib/zhurnal/vid';

const t = PROGRESS.uchenik;

function chasy(iso: string): string {
  return new Date(iso).toLocaleTimeString('ru-RU', {
    timeZone: 'Europe/Moscow',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Protsent({ right, solved }: { right: number; solved: number }) {
  if (solved === 0) return <>—</>;
  const p = Math.round((100 * right) / solved);
  return <span className={clsx('pu-zh__p', `pu-zh__p--${stupen(right, solved)}`)}>{p}%</span>;
}

export function Poseshcheniya({ spisok }: { spisok: readonly Poseshchenie[] }) {
  if (spisok.length === 0) return <p>{t.poseshcheniya.pusto}</p>;
  const vsego = spisok.reduce((a, p) => a + p.active_ms, 0);
  return (
    <>
      <p className="t-caption pu-lead">{t.poseshcheniya.lead}</p>
      <p className="pu-itog-stroka">{t.poseshcheniya.itog(spisok.length, vremya(vsego))}</p>
      <div className="pu-karta-wrap pu-zh-wrap">
        <table className="pu-zh pu-tablitsa">
          <thead>
            <tr>
              <th scope="col" className="pu-zh__imya">
                {t.poseshcheniya.kogda}
              </th>
              <th scope="col">{t.poseshcheniya.dlitelnost}</th>
              <th scope="col">{t.poseshcheniya.aktivno}</th>
              <th scope="col">{t.poseshcheniya.zadach}</th>
              <th scope="col">{t.poseshcheniya.verno}</th>
              <th scope="col" className="pu-tablitsa__tekst">
                {t.poseshcheniya.chto}
              </th>
            </tr>
          </thead>
          <tbody>
            {spisok.map((p) => (
              <tr key={p.nachalo}>
                <th scope="row" className="pu-zh__imya">
                  <span className="pu-tablitsa__data">{dataRu(p.nachalo)}</span>{' '}
                  <span className="t-caption">
                    {chasy(p.nachalo)}–{chasy(p.konets)}
                  </span>
                </th>
                <td>{vremya(new Date(p.konets).getTime() - new Date(p.nachalo).getTime())}</td>
                <td>{vremya(p.active_ms)}</td>
                <td>{p.zadach}</td>
                <td>
                  <Protsent right={p.right} solved={p.solved} />
                </td>
                <td className="pu-tablitsa__tekst">
                  {p.razdely.map((n) => (
                    <span key={n} className="pu-metka" title={podpisRazdela(n)}>
                      №{nomerEgeRazdela(n)}
                    </span>
                  ))}{' '}
                  <span className="t-caption">{p.mesta.map((m) => MESTA[m] ?? m).join(', ')}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Тренажёр по типам, опорные по блокам или всё прочее по местам — по разделам. */
export function PoMestam({
  mesta,
  vid,
}: {
  mesta: readonly Mesto[];
  vid: 'trenazher' | 'opornye' | 'drugoe';
}) {
  const svoi = mesta.filter((m) =>
    vid === 'drugoe' ? m.place !== 'trenazher' && m.place !== 'opornye' : m.place === vid,
  );
  const lead =
    vid === 'trenazher'
      ? t.mesta.leadTrenazher
      : vid === 'opornye'
        ? t.mesta.leadOpornye
        : t.mesta.leadDrugoe;
  if (svoi.length === 0)
    return (
      <>
        <p className="t-caption pu-lead">{lead}</p>
        <p>{t.mesta.pusto}</p>
      </>
    );
  /* По разделам, внутри — по числу задач. */
  const razdely = [...new Set(svoi.map((m) => m.task_no))].sort((a, b) => a - b);
  const kolonka =
    vid === 'trenazher' ? t.mesta.tip : vid === 'opornye' ? t.mesta.blok : t.mesta.gde;
  return (
    <>
      <p className="t-caption pu-lead">{lead}</p>
      {razdely.map((n) => {
        const stroki = svoi.filter((m) => m.task_no === n).sort((a, b) => b.zadach - a.zadach);
        return (
          <section key={n} className="pu-mesto">
            <h3 className="pu-mesto__zag">{podpisRazdela(n)}</h3>
            <div className="pu-karta-wrap pu-zh-wrap">
              <table className="pu-zh pu-tablitsa">
                <thead>
                  <tr>
                    <th scope="col" className="pu-zh__imya">
                      {kolonka}
                    </th>
                    <th scope="col">{t.mesta.zadach}</th>
                    <th scope="col">{t.mesta.verno}</th>
                    <th scope="col">{t.mesta.sPodskazkoy}</th>
                    <th scope="col">{t.mesta.vremya}</th>
                    <th scope="col">{t.mesta.posledniy}</th>
                  </tr>
                </thead>
                <tbody>
                  {stroki.map((m) => (
                    <tr key={`${m.place}|${m.gruppa}`}>
                      <th scope="row" className="pu-zh__imya">
                        {vid === 'drugoe'
                          ? (MESTA[m.place] ?? m.place)
                          : m.gruppa === ''
                            ? '—'
                            : nazvanieTipa(m.task_no, m.gruppa)}
                      </th>
                      <td>{m.zadach}</td>
                      <td>
                        <Protsent right={m.right} solved={m.solved} />
                      </td>
                      <td>{m.hinted}</td>
                      <td>{vremya(m.active_ms)}</td>
                      <td className="t-caption">{dataRu(m.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </>
  );
}
