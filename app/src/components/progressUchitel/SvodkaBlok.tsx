'use client';

/**
 * Сводка за период — общая для учителя и ученика: время, решено,
 * точность по заданиям, тестовый балл по вариантам, слабые типы,
 * календарь активности. Пометок для учителя здесь нет: они только в
 * ленте учителя.
 */

import { nazvanieTipa } from '@/lib/kabinet/catalog';
import Link from 'next/link';
import { clsx } from 'clsx';
import { Card } from '@/components/ui';
import { PROGRESS } from '@/content/progressUchitel';
import type { Svodka } from '@/lib/zhurnal/api';
import {
  ISTOCHNIKI_VARIANTA,
  istochnikVarianta,
  dataRu,
  podpisRazdela,
  sdvig,
  stupen,
  tochnost,
  vremya,
  zadach,
} from '@/lib/zhurnal/vid';
import { Vremya } from './common';

const t = PROGRESS.uchenik;

export function SvodkaBlok({
  s,
  to,
  dney,
  variantHref,
  slabyeTitle = t.slabye,
}: {
  s: Svodka;
  to: string;
  dney: number;
  variantHref: (id: string) => string;
  slabyeTitle?: string;
}) {
  const p = tochnost(s.right, s.solved);
  const podryad = dneyPodryad(s.dni, to);
  const bally = s.varianty.map((v) => v.test_score).filter((b): b is number => b !== undefined);
  const posledniy = bally.at(-1);
  const predposledniy = bally.at(-2);
  return (
    <>
      <div className="pu-geroy">
        <div className="pu-geroy__plitka">
          <span className="pu-geroy__chislo">
            <Vremya active={s.active_ms} total={s.total_ms} />
          </span>
          <span className="pu-geroy__podpis">{t.aktivno}</span>
        </div>
        <div className="pu-geroy__plitka">
          <span className="pu-geroy__chislo">{s.solved}</span>
          <span className="pu-geroy__podpis">{t.reshenoZadach}</span>
        </div>
        <div className="pu-geroy__plitka pu-geroy__plitka--koltso">
          <Koltso p={p} />
          <span className="pu-geroy__podpis">{t.tochnost}</span>
        </div>
        <div className="pu-geroy__plitka">
          <span className="pu-geroy__chislo">{podryad}</span>
          <span className="pu-geroy__podpis">{podryad === 0 ? t.podryadNet : t.podryad}</span>
        </div>
        {posledniy === undefined ? null : (
          <div className="pu-geroy__plitka">
            <span className="pu-geroy__chislo">{posledniy}</span>
            <span className="pu-geroy__podpis">{t.posledniyBall}</span>
            {predposledniy === undefined ? null : (
              <span
                className={clsx(
                  'pu-geroy__delta',
                  posledniy > predposledniy && 'is-up',
                  posledniy < predposledniy && 'is-down',
                )}
              >
                {t.ballDelta(posledniy - predposledniy)}
              </span>
            )}
          </div>
        )}
      </div>

      {s.po_zadaniyam.length === 0 ? null : (
        <Card title={t.osvoenie}>
          <p className="t-caption pu-plitki__lead">{t.osvoenieLead}</p>
          <ul className="pu-plitki">
            {s.po_zadaniyam.map((z) => {
              const pz = tochnost(z.right, z.solved);
              const podpis = podpisRazdela(z.task_no);
              return (
                <li
                  key={z.task_no}
                  className={clsx(
                    'pu-plitka',
                    `pu-cell--${stupen(z.right, z.solved)}`,
                    pz === null && 'pu-cell--malo',
                  )}
                  title={t.plitka(podpis, pz, zadach(z.solved))}
                >
                  <span className="pu-plitka__nomer">{podpis.split(' ')[0]}</span>
                  <span className="pu-plitka__imya">
                    {podpis.split(' ').slice(1).join(' ').replace(/^·\s*/, '')}
                  </span>
                  <span className="pu-plitka__chislo">{pz === null ? '—' : `${pz} %`}</span>
                  <span className="pu-plitka__n">{zadach(z.solved)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <div className="kab-grid">
        <Card title={slabyeTitle}>
          {s.slabye.length === 0 ? (
            <p>{t.slabyePusto}</p>
          ) : (
            <ol className="pu-spisok pu-spisok--num">
              {s.slabye.map((w) => (
                <li key={`${w.task_no}|${w.kind}`}>
                  <span>
                    {podpisRazdela(w.task_no)}: {nazvanieTipa(w.task_no, w.kind)}
                  </span>
                  <span className="t-caption">
                    {Math.round((100 * w.right) / w.solved)} % из {w.solved}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card title={t.varianty}>
          {s.varianty.length === 0 ? (
            <p>{t.variantyPusto}</p>
          ) : (
            <>
              <Dinamika ballY={s.varianty.map((v) => v.test_score ?? null)} />
              <ul className="pu-spisok">
                {[...s.varianty].reverse().map((v) => (
                  <li key={v.id}>
                    <Link href={variantHref(v.id)}>
                      {v.title ?? ISTOCHNIKI_VARIANTA[istochnikVarianta(v)]}
                      {v.finished_at === undefined ? '' : `, ${dataRu(v.finished_at)}`}
                    </Link>
                    <span className="t-caption">
                      {/* Откуда вариант: собранный, серия, повышенной сложности, месяца, от учителя. */}
                      {ISTOCHNIKI_VARIANTA[istochnikVarianta(v)] ?? ''}
                      {v.primary_score !== undefined && v.max_score !== undefined
                        ? ` · ${t.pervichnyy(v.primary_score, v.max_score)}`
                        : ''}
                      {v.test_score !== undefined ? ` · ${t.testovyy(v.test_score)}` : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>

      <Card title={t.kalendar}>
        <Kalendar dni={s.dni} to={to} dney={Math.min(dney, 182)} />
        <p className="pu-legenda" aria-hidden="true">
          {t.menshe}
          {[0, 1, 2, 3, 4, 5].map((l) => (
            <span key={l} className="pu-den" data-l={l} />
          ))}
          {t.bolshe}
        </p>
      </Card>
    </>
  );
}

/** Динамика тестового балла: линия по вариантам, шкала 0–100. */
function Dinamika({ ballY }: { ballY: (number | null)[] }) {
  const tochki = ballY
    .map((b, i) => [i, b] as const)
    .filter((x): x is readonly [number, number] => x[1] !== null);
  if (tochki.length < 2) return null;
  const w = 600;
  const h = 200;
  const pole = { l: 34, r: 16, t: 14, b: 22 };
  const n = Math.max(1, ballY.length - 1);
  const x = (i: number) => pole.l + (i / n) * (w - pole.l - pole.r);
  const y = (b: number) => pole.t + (1 - b / 100) * (h - pole.t - pole.b);
  const liniya = tochki.map(([i, b]) => `${x(i).toFixed(1)},${y(b).toFixed(1)}`).join(' ');
  const [i0] = tochki[0] as readonly [number, number];
  const [iN, bN] = tochki[tochki.length - 1] as readonly [number, number];
  const zalivka = `${x(i0).toFixed(1)},${y(0)} ${liniya} ${x(iN).toFixed(1)},${y(0)}`;
  return (
    <svg
      className="pu-dinamika"
      viewBox={`0 0 ${w} ${h}`}
      role="img"
      aria-label={`Тестовый балл по вариантам: ${tochki.map((p) => p[1]).join(', ')}`}
    >
      <defs>
        <linearGradient id="pu-dinamika-zalivka" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="pu-dinamika__stop" stopOpacity="0.22" />
          <stop offset="1" className="pu-dinamika__stop" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 50, 100].map((b) => (
        <g key={b}>
          <line className="pu-dinamika__setka" x1={pole.l} x2={w - pole.r} y1={y(b)} y2={y(b)} />
          <text className="pu-dinamika__os" x={pole.l - 8} y={y(b) + 4} textAnchor="end">
            {b}
          </text>
        </g>
      ))}
      <polygon points={zalivka} fill="url(#pu-dinamika-zalivka)" />
      <polyline className="pu-dinamika__liniya" points={liniya} />
      {tochki.map(([i, b]) => (
        <g key={i} className="pu-dinamika__tochka">
          <circle cx={x(i)} cy={y(b)} r="14" fill="transparent" />
          <circle cx={x(i)} cy={y(b)} r="4.5" className="pu-dinamika__krug" />
          <title>{`Вариант ${i + 1}: ${b}`}</title>
        </g>
      ))}
      <text className="pu-dinamika__metka" x={x(iN)} y={y(bN) - 12} textAnchor="middle">
        {bN}
      </text>
    </svg>
  );
}

/** Календарь: недели столбцами, дни строками, цвет — сколько решено. */
function Kalendar({ dni, to, dney }: { dni: Svodka['dni']; to: string; dney: number }) {
  const po = new Map(dni.map((d) => [d.day, d]));
  const vse: string[] = [];
  for (let i = dney - 1; i >= 0; i -= 1) vse.push(sdvig(to, i));
  const max = Math.max(1, ...dni.map((d) => d.solved));
  return (
    <div className="pu-kalendar" role="list">
      {vse.map((day) => {
        const d = po.get(day);
        const n = d?.solved ?? 0;
        const l = n === 0 ? 0 : Math.min(5, Math.ceil((5 * n) / max));
        const podpis = t.kalendarDen(dataRu(day), zadach(n), vremya(d?.active_ms ?? 0));
        return (
          <span
            key={day}
            role="listitem"
            className="pu-den"
            data-l={l}
            title={podpis}
            aria-label={podpis}
          />
        );
      })}
    </div>
  );
}

/** Дней подряд с решёнными задачами — до последнего дня периода или накануне. */
function dneyPodryad(dni: Svodka['dni'], to: string): number {
  const est = new Set(dni.filter((d) => d.solved > 0).map((d) => d.day));
  const start = est.has(to) ? 0 : 1;
  if (!est.has(sdvig(to, start))) return 0;
  let n = 0;
  while (est.has(sdvig(to, start + n))) n += 1;
  return n;
}

/** Кольцо доли верных: одна величина, цвет — первичный. */
function Koltso({ p }: { p: number | null }) {
  const r = 26;
  const dlina = 2 * Math.PI * r;
  return (
    <span className="pu-koltso">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="pu-koltso__fon" />
        {p === null ? null : (
          <circle
            cx="32"
            cy="32"
            r={r}
            className="pu-koltso__duga"
            strokeDasharray={`${((dlina * p) / 100).toFixed(1)} ${dlina.toFixed(1)}`}
          />
        )}
      </svg>
      <span className="pu-koltso__chislo">{p === null ? '—' : `${p} %`}</span>
    </span>
  );
}
