import { clsx } from 'clsx';
import type { CSSProperties } from 'react';
import type { Rezultat } from '@/content/rezultaty';
import './kruzhki.css';

/**
 * «Кружочки учеников» — круглые плашки с результатами.
 *
 * Три вида под разный объём материала (docs/konkurent-el-ed.md, гипотеза B):
 *   stopka — 3–5 кружков внахлёст + подпись, рядом с кнопкой;
 *   rossyp — сетка кружков с наклейкой балла, отдельной полосой;
 *   bally  — без лиц: крупный балл в круге, имя и год под ним.
 *
 * Пустой список — ничего не выводит. Подпись «N учеников» считается из
 * данных: числа, которого нет в списке, блок не напишет.
 *
 * Серверный компонент, без JS. Движение — только CSS и только при
 * html[data-motion-level='full'] без «Уменьшить движение».
 */

export type KruzhkiVid = 'stopka' | 'rossyp' | 'bally';

const TONA = 4;

function sklonBall(n: number): string {
  const d = n % 100;
  const e = n % 10;
  if (d >= 11 && d <= 14) return 'баллов';
  if (e === 1) return 'балл';
  if (e >= 2 && e <= 4) return 'балла';
  return 'баллов';
}

function inicialy(imya: string): string {
  return imya
    .replace(/[.,]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s.charAt(0).toUpperCase())
    .join('');
}

function podpisBalla(r: Rezultat): string | null {
  if (r.ball === undefined) return null;
  return r.uroven === 'baza' ? `«${r.ball}»` : `${r.ball} ${sklonBall(r.ball)}`;
}

/** Текст для скринридера: «Аня К., 92 балла, ЕГЭ 2026». */
function opisanie(r: Rezultat): string {
  const ball = podpisBalla(r);
  return [r.imya, ball, `ЕГЭ ${r.god}`].filter(Boolean).join(', ');
}

function Krug({ r, i, vid }: { r: Rezultat; i: number; vid: KruzhkiVid }) {
  const ball = podpisBalla(r);
  const lico =
    vid === 'bally' ? (
      <span className="kr__ball-krupno" aria-hidden="true">
        {r.ball ?? inicialy(r.imya)}
      </span>
    ) : r.foto ? (
      /* Фото — ниже первого экрана: лениво. alt пустой — имя в aria-label. */
      <img
        className="kr__foto"
        src={r.foto}
        alt=""
        loading="lazy"
        decoding="async"
        width={96}
        height={96}
      />
    ) : (
      <span className="kr__inicialy" aria-hidden="true">
        {inicialy(r.imya)}
      </span>
    );

  const telo = (
    <>
      <span className={clsx('kr__krug', `kr__krug--ton${i % TONA}`)}>{lico}</span>
      {vid === 'rossyp' && ball ? (
        <span className="kr__nakleyka" aria-hidden="true">
          {ball}
        </span>
      ) : null}
      {vid === 'bally' ? (
        <span className="kr__podpis" aria-hidden="true">
          {r.imya} · {r.god}
        </span>
      ) : null}
    </>
  );

  return (
    <li className="kr__punkt" style={{ '--kr-i': i } as CSSProperties}>
      {r.ssylka ? (
        <a
          className="kr__ssylka"
          href={r.ssylka}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${opisanie(r)} — открыть отзыв`}
        >
          {telo}
        </a>
      ) : (
        <span className="kr__ssylka" role="img" aria-label={opisanie(r)}>
          {telo}
        </span>
      )}
    </li>
  );
}

export function Kruzhki({
  spisok,
  vid = 'rossyp',
  zagolovok,
  maks = vid === 'stopka' ? 5 : 12,
  className,
}: {
  spisok: readonly Rezultat[];
  vid?: KruzhkiVid;
  /** Заголовок полосы (rossyp/bally). Для stopka — подпись сбоку. */
  zagolovok?: string;
  maks?: number;
  className?: string;
}) {
  if (spisok.length === 0) return null;
  const vidny = spisok.slice(0, maks);
  const eshche = spisok.length - vidny.length;

  if (vid === 'stopka') {
    return (
      <div className={clsx('kr kr--stopka', className)}>
        <ul className="kr__ryad" aria-label="Ученики и их результаты">
          {vidny.map((r, i) => (
            <Krug key={`${r.imya}-${r.god}`} r={r} i={i} vid={vid} />
          ))}
          {eshche > 0 ? (
            <li className="kr__punkt">
              <span className="kr__krug kr__krug--eshche">+{eshche}</span>
            </li>
          ) : null}
        </ul>
        {zagolovok ? <p className="kr__tekst">{zagolovok}</p> : null}
      </div>
    );
  }

  return (
    <section
      className={clsx('kr', `kr--${vid}`, className)}
      aria-label={zagolovok ?? 'Результаты учеников'}
    >
      {zagolovok ? <h2 className="kr__zagolovok">{zagolovok}</h2> : null}
      <ul className="kr__setka">
        {vidny.map((r, i) => (
          <Krug key={`${r.imya}-${r.god}`} r={r} i={i} vid={vid} />
        ))}
      </ul>
    </section>
  );
}
