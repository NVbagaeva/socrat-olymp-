'use client';

import { useId, useState } from 'react';
import { Badge } from '@/components/ui';
import { BallPlashka } from '@/components/chast2/BallPlashka';
import { UROVNI_20, ZADACHA_20 as T, BLOKI_20 } from '@/content/zadanie20';
import type { OtvetPunkta20 } from '@/content/teoriya20/tipy';
import type { PunktView20, ZadachaView20 } from './vid20';

/** Исход пункта для прогресса. */
export type IshodPunkta20 = 'verno' | 'podskazka' | 'reshenie';

const TON = { razminka: 'success', ege: 'info', povyshennyy: 'warning' } as const;

/** Число из ввода: целое, десятичная дробь (точка или запятая), дробь «p/q». Не разобрал — null. */
export function chisloVvoda(vvod: string): [number, number] | null {
  const s = vvod.replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
  const drob = /^(-?\d+)\/(\d+)$/.exec(s);
  if (drob !== null) {
    const q = Number(drob[2]);
    return q === 0 ? null : [Number(drob[1]), q];
  }
  const dec = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (dec === null) return null;
  const frac = dec[3] ?? '';
  const q = 10 ** frac.length;
  const p = Number(`${dec[2]}${frac}`) * (dec[1] === '-' ? -1 : 1);
  return [p, q];
}

/** Совпадает ли ввод с ответом-числом: сравнение дробей крест-накрест. */
export function vernoChislo(vvod: string, otvet: OtvetPunkta20): boolean | null {
  if (otvet.vid !== 'chislo') return null;
  const r = chisloVvoda(vvod);
  if (r === null) return null;
  return r[0] * (otvet.q ?? 1) === otvet.p * r[1];
}

type Itog = 'verno' | 'neverno' | 'format' | null;

function Punkt({
  p,
  zadachaId,
  onIshod,
  pokazatZagotovku,
}: {
  p: PunktView20;
  zadachaId: string;
  onIshod?: (bukva: string, ishod: IshodPunkta20) => void;
  pokazatZagotovku: () => void;
}) {
  const uid = useId().replace(/:/g, '');
  const [vvod, setVvod] = useState('');
  const [vybor, setVybor] = useState<boolean | null>(null);
  const [itog, setItog] = useState<Itog>(null);
  const [podskazok, setPodskazok] = useState(0);
  const [sdalsya, setSdalsya] = useState(false);
  const [oformlenie, setOformlenie] = useState(false);
  const [zapisano, setZapisano] = useState(false);

  const resheno = itog === 'verno' || sdalsya;

  function zapisat(ishod: IshodPunkta20) {
    if (zapisano) return;
    setZapisano(true);
    onIshod?.(p.bukva, ishod);
  }

  function proverit() {
    let ok: boolean | null = null;
    if (p.otvet.vid === 'danet') ok = vybor === null ? null : vybor === p.otvet.da;
    else if (p.otvet.vid === 'chislo') ok = vernoChislo(vvod, p.otvet);
    if (ok === null) {
      setItog(p.otvet.vid === 'chislo' ? 'format' : null);
      return;
    }
    setItog(ok ? 'verno' : 'neverno');
    if (ok) zapisat(podskazok > 0 ? 'podskazka' : 'verno');
  }

  function sdatsya() {
    setSdalsya(true);
    setOformlenie(true);
    pokazatZagotovku();
    zapisat('reshenie');
  }

  const idPolya = `z20-${zadachaId}-${uid}`;
  return (
    <li className="z20-punkt" data-resheno={resheno ? '' : undefined}>
      <p className="z20-punkt__vopros">
        <b className="z20-punkt__bukva">{`${p.bukva})`}</b> {p.vopros}
      </p>

      {p.otvet.vid === 'nabor' ? (
        <div className="z20-punkt__nabor">
          <p className="z20-punkt__note">{T.nabor}</p>
          {sdalsya ? (
            <p className="z16-otvet">
              <span className="z16-otvet__label">{BLOKI_20.otvet}:</span> {p.otvetTekst}
            </p>
          ) : null}
        </div>
      ) : (
        <form
          className="z20-punkt__forma"
          onSubmit={(e) => {
            e.preventDefault();
            proverit();
          }}
        >
          {p.otvet.vid === 'danet' ? (
            <fieldset className="z20-danet" disabled={resheno}>
              <legend className="sr-only">{T.punkt(p.bukva)}</legend>
              {[true, false].map((v) => (
                <label className="z20-danet__variant" key={String(v)}>
                  <input
                    type="radio"
                    name={idPolya}
                    checked={vybor === v}
                    onChange={() => {
                      setVybor(v);
                      setItog(null);
                    }}
                  />
                  <span>{v ? T.da : T.net}</span>
                </label>
              ))}
            </fieldset>
          ) : (
            <>
              <label className="sr-only" htmlFor={idPolya}>
                {T.chislo}
              </label>
              <input
                id={idPolya}
                className="z16-zad__pole z20-punkt__pole"
                value={vvod}
                inputMode="text"
                placeholder={T.chisloPodskazka}
                autoComplete="off"
                spellCheck={false}
                disabled={resheno}
                onChange={(e) => {
                  setVvod(e.target.value);
                  setItog(null);
                }}
              />
            </>
          )}
          {resheno ? null : (
            <button type="submit" className="btn btn--primary btn--sm">
              {T.proverit}
            </button>
          )}
        </form>
      )}

      {itog === 'verno' ? (
        <p className="z20-itog z20-itog--verno" role="status">
          {T.verno}
        </p>
      ) : itog === 'neverno' ? (
        <p className="z20-itog z20-itog--neverno" role="status">
          {T.neverno}
        </p>
      ) : itog === 'format' ? (
        <p className="z20-itog z20-itog--format" role="status">
          {T.neRazobral}
        </p>
      ) : null}

      {podskazok > 0 ? (
        <ol className="z20-podskazki">
          {p.podskazki.slice(0, podskazok).map((s, i) => (
            <li key={i} className="z20-podskazka">
              <span className="z20-podskazka__metka">
                {T.podskazkaTitle(i + 1, p.podskazki.length)}
              </span>
              {s}
            </li>
          ))}
        </ol>
      ) : null}

      <div className="z20-punkt__knopki">
        {!resheno && podskazok < p.podskazki.length ? (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setPodskazok(podskazok + 1)}
          >
            {podskazok === 0 ? T.podskazka : T.eshchePodskazka}
          </button>
        ) : null}
        {resheno ? (
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            aria-expanded={oformlenie}
            onClick={() => {
              setOformlenie(!oformlenie);
              pokazatZagotovku();
            }}
          >
            {oformlenie ? T.skrytOformit : T.oformit}
          </button>
        ) : (
          <button type="button" className="btn btn--ghost btn--sm" onClick={sdatsya}>
            {T.sdatsya}
          </button>
        )}
      </div>

      {oformlenie ? (
        <div className="z20-sloi">
          <section className="z20-sloy z20-sloy--dogadatsya">
            <p className="z16-metka">{BLOKI_20.dogadatsya}</p>
            {p.dogadatsya}
          </section>
          <section className="z20-sloy z20-sloy--zapis">
            <p className="z16-metka">{BLOKI_20.zapis}</p>
            {p.zapis}
            <p className="z16-otvet">
              <span className="z16-otvet__label">{BLOKI_20.otvet}:</span> {p.otvetTekst}
            </p>
          </section>
        </div>
      ) : null}
    </li>
  );
}

/**
 * Задача целиком: условие и три пункта, у каждого — своя проверка,
 * подсказки-вопросы по шагам и «Как это оформить» после решения.
 * Заготовка (общее начало для всех пунктов) открывается вместе с первым
 * оформлением.
 */
export function Zadacha20({
  z,
  no,
  onIshod,
}: {
  z: ZadachaView20;
  /** Номер в списке: «Задача 3». Нет — без номера. */
  no?: number | string;
  onIshod?: (bukva: string, ishod: IshodPunkta20) => void;
}) {
  const [zagotovka, setZagotovka] = useState(false);
  return (
    <article className="z20-zadacha" id={z.id} data-testid={`z20-${z.id}`}>
      <header className="z20-zadacha__head">
        {no === undefined ? null : <span className="z20-zadacha__no">{no}</span>}
        <BallPlashka n={4} />
        <Badge tone={TON[z.uroven]}>{UROVNI_20[z.uroven]}</Badge>
        <span className="z20-zadacha__metody">{z.metody.join(' · ')}</span>
      </header>
      <div className="z20-zadacha__uslovie">{z.uslovie}</div>
      {zagotovka && z.zagotovka !== null ? (
        <section className="z20-sloi z20-zagotovka">
          <p className="z16-metka">{BLOKI_20.zagotovka}</p>
          <div className="z20-sloy z20-sloy--dogadatsya">
            <p className="z16-metka">{BLOKI_20.dogadatsya}</p>
            {z.zagotovka.dogadatsya}
          </div>
          <div className="z20-sloy z20-sloy--zapis">
            <p className="z16-metka">{BLOKI_20.zapis}</p>
            {z.zagotovka.zapis}
          </div>
        </section>
      ) : null}
      <ol className="z20-punkty">
        {z.punkty.map((p) => (
          <Punkt
            key={p.bukva}
            p={p}
            zadachaId={z.id}
            {...(onIshod === undefined ? {} : { onIshod })}
            pokazatZagotovku={() => setZagotovka(true)}
          />
        ))}
      </ol>
    </article>
  );
}
