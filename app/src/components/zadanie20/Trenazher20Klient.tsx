'use client';

import { clsx } from 'clsx';
import { useMemo, useState } from 'react';
import { TRENAZHER_20 as T, UROVNI_20 } from '@/content/zadanie20';
import type { Uroven20 } from '@/content/teoriya20/tipy';
import { punktId20, trenazher20 } from '@/lib/zadanie20/progress';
import { useZapisPunkta20 } from './SpisokZadach20';
import type { ZadachaView20 } from './vid20';
import { Zadacha20 } from './Zadacha20';

const UROVNI: Uroven20[] = ['razminka', 'ege', 'povyshennyy'];

/**
 * Тренажёр: выбор методов и уровня → задачи по одной. Ответ каждого
 * пункта проверяется отдельно; исход пункта уходит в прогресс раздела.
 */
export function Trenazher20Klient({
  zadachi,
  metody,
}: {
  zadachi: ZadachaView20[];
  metody: { n: number; title: string }[];
}) {
  const [vybrano, setVybrano] = useState<ReadonlySet<number>>(new Set());
  const [uroven, setUroven] = useState<Uroven20 | null>(null);
  const [idet, setIdet] = useState(false);
  const [i, setI] = useState(0);
  const progress = trenazher20.useProgress();
  const zapisat = useZapisPunkta20();

  const podhodyat = useMemo(
    () =>
      zadachi.filter(
        (z) =>
          (vybrano.size === 0 || vybrano.has(z.metodGlavnyy)) &&
          (uroven === null || z.uroven === uroven),
      ),
    [zadachi, vybrano, uroven],
  );

  const resheno = (z: ZadachaView20) =>
    z.punkty.filter((p) => progress.outcomes[punktId20(z.id, p.bukva)] === 'right').length;

  function pereklyuchit(n: number) {
    const s = new Set(vybrano);
    if (s.has(n)) s.delete(n);
    else s.add(n);
    setVybrano(s);
  }

  if (idet && podhodyat.length > 0) {
    const z = podhodyat[Math.min(i, podhodyat.length - 1)]!;
    return (
      <div className="z20-tr__ekran">
        <div className="z20-tr__nav">
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => setIdet(false)}>
            {T.kSpisku}
          </button>
          <span className="z20-tr__schet">{T.zadacha(i + 1, podhodyat.length)}</span>
        </div>
        <Zadacha20 key={z.id} z={z} no={T.zadanie} onIshod={(b, ishod) => zapisat(z, b, ishod)} />
        <div className="z20-tr__nav z20-tr__nav--niz">
          <button
            type="button"
            className="btn btn--ghost"
            disabled={i === 0}
            onClick={() => setI(i - 1)}
          >
            {T.nazad}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={i >= podhodyat.length - 1}
            onClick={() => {
              setI(i + 1);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            {T.dalee}
          </button>
        </div>
      </div>
    );
  }

  const vsegoPunktov = podhodyat.length * 3;
  const reshenoPunktov = podhodyat.reduce((s, z) => s + resheno(z), 0);
  return (
    <div className="z20-tr__vybor stk-glass">
      <fieldset className="z20-tr__gruppa">
        <legend className="z20-tr__legend">{T.metody}</legend>
        <div className="z20-chips">
          <button
            type="button"
            className={clsx('z20-chip', vybrano.size === 0 && 'is-on')}
            aria-pressed={vybrano.size === 0}
            onClick={() => setVybrano(new Set())}
          >
            {T.vseMetody}
          </button>
          {metody.map((m) => (
            <button
              type="button"
              key={m.n}
              className={clsx('z20-chip', vybrano.has(m.n) && 'is-on')}
              aria-pressed={vybrano.has(m.n)}
              onClick={() => pereklyuchit(m.n)}
            >
              {`${m.n}. ${m.title}`}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="z20-tr__gruppa">
        <legend className="z20-tr__legend">{T.uroven}</legend>
        <div className="z20-chips">
          <button
            type="button"
            className={clsx('z20-chip', uroven === null && 'is-on')}
            aria-pressed={uroven === null}
            onClick={() => setUroven(null)}
          >
            {T.vseUrovni}
          </button>
          {UROVNI.map((u) => (
            <button
              type="button"
              key={u}
              className={clsx('z20-chip', uroven === u && 'is-on')}
              aria-pressed={uroven === u}
              onClick={() => setUroven(u)}
            >
              {UROVNI_20[u]}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="z20-tr__itog">
        {podhodyat.length === 0
          ? T.pusto
          : `${T.naydeno(podhodyat.length)} · ${T.resheno(reshenoPunktov, vsegoPunktov)}`}
      </p>
      <button
        type="button"
        className="btn btn--primary"
        disabled={podhodyat.length === 0}
        onClick={() => {
          setI(0);
          setIdet(true);
        }}
      >
        {T.nachat}
      </button>
    </div>
  );
}
