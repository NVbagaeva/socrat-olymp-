'use client';

/**
 * Кабинет администратора школы (завуча): сводка, учителя с приглашениями,
 * классы и выданные работы — только сводные числа (docs/shkoly.md). Один
 * и тот же экран — в школьном кабинете и примером на /dlya-shkol/ (demo:
 * выдуманные данные, кнопки ничего не меняют).
 *
 * Таблиц нет: на телефоне 360 px строки — карточками с числами в ряд.
 */

import { useId, useState, type FormEvent } from 'react';
import { Button, FieldMessage, Input, Tabs } from '@/components/ui';
import { SHKOLA as T } from '@/content/shkoly';
import type { MoyaShkola } from '@/lib/shkoly/api';
import { den, pilotIdet, posledniyDen, protsent } from '@/lib/shkoly/daty';
import './shkoly.css';

const POCHTA = /^[^\s<>@,;:"'()]+@[^\s<>@,;:"'()]+\.[^\s<>@,;:"'()]+$/;

export interface Deystviya {
  priglasit: (email: string) => Promise<void>;
  otozvat: (id: string) => Promise<void>;
  ubrat: (userId: string) => Promise<void>;
}

type Vkladka = 'uchitelya' | 'klassy' | 'raboty';

function Chisla({ items }: { items: { k: string; v: string | number }[] }) {
  return (
    <dl className="shk-chisla">
      {items.map((x) => (
        <div key={x.k}>
          <dt>{x.k}</dt>
          <dd>{x.v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function KabinetZavucha({
  shkola,
  deystviya,
  demo = false,
  podpisPilota,
}: {
  shkola: MoyaShkola;
  /** Подпись вместо срока пилота — у примера, чтобы не устаревала. */
  podpisPilota?: string;
  /** Нет — пример: кнопки ничего не делают. */
  deystviya?: Deystviya;
  demo?: boolean;
}) {
  const uid = useId();
  const [vkladka, setVkladka] = useState<Vkladka>('uchitelya');
  const uchitelya = shkola.uchitelya ?? [];
  const priglasheniya = shkola.priglasheniya ?? [];
  const klassy = shkola.klassy ?? [];
  const raboty = shkola.raboty ?? [];
  const idet = demo || pilotIdet(shkola.pilot_do);
  const sdano = klassy.filter((k) => k.sdano !== null);
  const sdanoSrednee =
    sdano.length === 0
      ? null
      : Math.round(sdano.reduce((a, k) => a + (k.sdano ?? 0), 0) / sdano.length);

  return (
    <section
      className={demo ? 'shk-kab shk-kab--demo' : 'shk-kab'}
      aria-labelledby={`${uid}-h`}
      data-testid="shk-kab"
    >
      <header className="shk-kab__shapka">
        <p className="shk-kab__nad">{T.zagolovok}</p>
        <h2 id={`${uid}-h`} className="shk-kab__h">
          {shkola.nazvanie}
        </h2>
        <p className={idet ? 'shk-plashka' : 'shk-plashka shk-plashka--konec'}>
          {podpisPilota ??
            (idet
              ? T.pilotDo(posledniyDen(shkola.pilot_do))
              : T.pilotKonchilsya(posledniyDen(shkola.pilot_do)))}
        </p>
      </header>

      <Chisla
        items={[
          { k: T.sv.uchiteley, v: uchitelya.length },
          { k: T.sv.klassov, v: klassy.length },
          { k: T.sv.rabot, v: raboty.length },
          { k: T.sv.sdano, v: protsent(sdanoSrednee) },
        ]}
      />

      <Tabs
        className="shk-kab__vkladki"
        label={T.zagolovok}
        value={vkladka}
        onValueChange={(id) => setVkladka(id as Vkladka)}
        items={[
          { id: 'uchitelya', label: T.vkladki.uchitelya },
          { id: 'klassy', label: T.vkladki.klassy },
          { id: 'raboty', label: T.vkladki.raboty },
        ]}
      />

      {vkladka === 'uchitelya' ? (
        <div className="shk-kab__panel">
          {idet ? <Priglasit deystviya={deystviya} /> : null}
          {uchitelya.length === 0 ? <p className="shk-pusto">{T.pusto.uchitelya}</p> : null}
          <ul className="shk-spisok" data-testid="shk-uchitelya">
            {uchitelya.map((u) => (
              <li key={u.user_id} className="shk-stroka">
                <div className="shk-stroka__verh">
                  <p className="shk-stroka__imya">
                    {u.imya ?? u.email}
                    {u.rol === 'admin' ? <span className="shk-metka">{T.rol.admin}</span> : null}
                    {u.ya ? <span className="shk-metka shk-metka--ya">{T.ya}</span> : null}
                  </p>
                  {u.email !== null && u.imya !== null ? (
                    <p className="shk-stroka__pochta">{u.email}</p>
                  ) : null}
                </div>
                <Chisla
                  items={[
                    { k: T.kol.klassov, v: u.klassov },
                    { k: T.kol.uchenikov, v: u.uchenikov },
                    { k: T.kol.rabot, v: u.rabot },
                  ]}
                />
                {!u.ya && deystviya !== undefined ? (
                  <Ubrat
                    imya={u.imya ?? u.email ?? ''}
                    onUbrat={() => deystviya.ubrat(u.user_id)}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          {priglasheniya.length > 0 ? (
            <>
              <h3 className="shk-kab__h3">{T.zhdut}</h3>
              <ul className="shk-spisok shk-spisok--zhdut" data-testid="shk-priglasheniya">
                {priglasheniya.map((p) => (
                  <li key={p.id} className="shk-stroka shk-stroka--ryad">
                    <p className="shk-stroka__imya">
                      {p.email}
                      {p.rol === 'admin' ? <span className="shk-metka">{T.rol.admin}</span> : null}
                    </p>
                    {deystviya !== undefined ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => void deystviya.otozvat(p.id)}
                      >
                        {T.otozvat}
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      ) : null}

      {vkladka === 'klassy' ? (
        <div className="shk-kab__panel">
          {klassy.length === 0 ? <p className="shk-pusto">{T.pusto.klassy}</p> : null}
          <ul className="shk-spisok" data-testid="shk-klassy">
            {klassy.map((k) => (
              <li key={k.id} className="shk-stroka">
                <div className="shk-stroka__verh">
                  <p className="shk-stroka__imya">{k.klass}</p>
                  {k.uchitel !== null ? <p className="shk-stroka__pochta">{k.uchitel}</p> : null}
                </div>
                <Chisla
                  items={[
                    { k: T.kol.uchenikov, v: k.uchenikov },
                    { k: T.kol.rabot, v: k.rabot },
                    { k: T.kol.sdano, v: protsent(k.sdano) },
                    { k: T.kol.verno, v: protsent(k.verno) },
                  ]}
                />
                {k.sdano !== null ? (
                  <div className="shk-polosa" aria-hidden="true">
                    <span style={{ width: `${k.sdano}%` }} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {vkladka === 'raboty' ? (
        <div className="shk-kab__panel">
          {raboty.length === 0 ? <p className="shk-pusto">{T.pusto.raboty}</p> : null}
          <ul className="shk-spisok" data-testid="shk-raboty">
            {raboty.map((r) => (
              <li key={r.id} className="shk-stroka">
                <div className="shk-stroka__verh">
                  <p className="shk-stroka__imya">{r.nazvanie}</p>
                  <p className="shk-stroka__pochta">
                    {[r.uchitel, (r.klassy ?? []).join(', '), den(r.vydano_at)]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <Chisla
                  items={[
                    { k: T.kol.zadaniy, v: r.zadaniy },
                    { k: T.kol.sdali, v: `${r.sdali} из ${r.poluchateley}` },
                    { k: T.kol.verno, v: protsent(r.verno) },
                    { k: T.kol.srok, v: den(r.srok) ?? T.netDannyh },
                  ]}
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function Priglasit({ deystviya }: { deystviya: Deystviya | undefined }) {
  const uid = useId();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  const [gotovo, setGotovo] = useState<string | null>(null);

  const otpravit = async (e: FormEvent) => {
    e.preventDefault();
    setOshibka(null);
    setGotovo(null);
    const adres = email.trim();
    if (!POCHTA.test(adres)) return setOshibka(T.priglasit.oshibki.bad_email);
    if (deystviya === undefined) return setGotovo(adres);
    setBusy(true);
    try {
      await deystviya.priglasit(adres);
      setGotovo(adres);
      setEmail('');
    } catch (err) {
      const kod = (err as { code?: string }).code ?? 'oshibka';
      setOshibka(
        T.priglasit.oshibki[kod as keyof typeof T.priglasit.oshibki] ?? T.priglasit.oshibki.oshibka,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="shk-priglasit" onSubmit={otpravit} noValidate aria-labelledby={`${uid}-h`}>
      <h3 id={`${uid}-h`} className="shk-kab__h3">
        {T.priglasit.title}
      </h3>
      <p className="shk-priglasit__lead">{T.priglasit.lead}</p>
      <div className="shk-priglasit__ryad">
        <label className="sr-only" htmlFor={`${uid}-e`}>
          {T.priglasit.pochta}
        </label>
        <Input
          id={`${uid}-e`}
          type="email"
          inputMode="email"
          autoComplete="off"
          placeholder={T.priglasit.pochta}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
          data-testid="shk-priglasit-pochta"
        />
        <Button type="submit" loading={busy} data-testid="shk-priglasit">
          {T.priglasit.knopka}
        </Button>
      </div>
      {oshibka !== null ? <FieldMessage tone="error">{oshibka}</FieldMessage> : null}
      {gotovo !== null ? (
        <FieldMessage tone="success" role="status">
          {T.priglasit.gotovo(gotovo)}
        </FieldMessage>
      ) : null}
    </form>
  );
}

function Ubrat({ imya, onUbrat }: { imya: string; onUbrat: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <p className="shk-stroka__ubrat">
      <Button
        size="sm"
        variant="ghost"
        loading={busy}
        onClick={() => {
          if (!window.confirm(T.ubratVopros(imya))) return;
          setBusy(true);
          void onUbrat().finally(() => setBusy(false));
        }}
      >
        {T.ubrat}
      </Button>
    </p>
  );
}
