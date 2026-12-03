'use client';

/**
 * /admin/funnel/ — воронка за период (docs/voronka-analitika.md).
 * Цифры считает база (функция admin_voronka): она же проверяет, что
 * спрашивает администратор, — в браузере закрывать нечего.
 */

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Card, FieldMessage } from '@/components/ui';
import { PODROBNO, PROCHIE, SHAGI, SHAGI_UTM, VORONKA as T } from '@/content/voronka';
import { AUTH_ENABLED, AUTH_HREF } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { rubli, segodnya } from '@/lib/tarify/config';
import './voronka.css';

interface Shag {
  lyudi: number;
  sobytiy: number;
}

interface Otchet {
  shagi: Record<string, Shag>;
  utm: { utm_source: string; shagi: Record<string, number>; oplat: number; summa: number }[];
  nomera: { nomer: string; otkryli: number; probnaya: number; pokazov: number; lyudi: number }[];
  oplat: number;
  summa: number;
  prodleniy?: number;
}

type Sostoyanie =
  { vid: 'gruzim' } | { vid: 'gotovo'; otchet: Otchet } | { vid: 'ne_admin' } | { vid: 'oshibka' };

/** Дата по Москве за `dney` дней до сегодняшней (0 — сегодня). */
function denNazad(dney: number): string {
  return segodnya(new Date(Date.now() - dney * 86400 * 1000));
}

/** «12,5 %»; делить не на что — прочерк. */
function dolya(chast: number, tseloe: number): string {
  if (tseloe <= 0) return '—';
  const p = (chast / tseloe) * 100;
  return `${p.toLocaleString('ru-RU', { maximumFractionDigits: p < 10 ? 1 : 0 })} %`;
}

export function VoronkaScreen() {
  const user = useSessionUser();
  const [s, setS] = useState(() => denNazad(29));
  const [po, setPo] = useState(() => denNazad(0));
  const [sost, setSost] = useState<Sostoyanie>({ vid: 'gruzim' });

  /* Запрос без «Считаю…»: первый идёт из эффекта, а там состояние уже такое. */
  const zaprosit = useCallback((ot: string, doDnya: string) => {
    import('@/lib/auth/client')
      .then(({ getClient }) => getClient())
      .then((supabase) => supabase.rpc('admin_voronka', { p_s: ot, p_po: doDnya }))
      .then(({ data, error }) => {
        if (error !== null) {
          setSost({ vid: error.message.includes('tolko_admin') ? 'ne_admin' : 'oshibka' });
          return;
        }
        setSost({ vid: 'gotovo', otchet: data as Otchet });
      })
      .catch(() => setSost({ vid: 'oshibka' }));
  }, []);
  const zagruzit = (ot: string, doDnya: string) => {
    setSost({ vid: 'gruzim' });
    zaprosit(ot, doDnya);
  };

  const userId = user?.id ?? null;
  useEffect(() => {
    if (userId !== null) zaprosit(denNazad(29), denNazad(0));
  }, [userId, zaprosit]);

  if (!AUTH_ENABLED) return <p>{T.vyklyucheno}</p>;
  if (user === null) {
    return (
      <Card title={T.title}>
        <p>{T.voyti}</p>
        <Link className="btn btn--primary" href={AUTH_HREF.voyti}>
          {T.voytiKnopka}
        </Link>
      </Card>
    );
  }

  const bystro = (dney: number) => {
    const ot = denNazad(dney - 1);
    const doDnya = denNazad(0);
    setS(ot);
    setPo(doDnya);
    zagruzit(ot, doDnya);
  };

  return (
    <div className="vor" data-section="voronka">
      <h1 className="t-h1">{T.title}</h1>
      <p className="t-caption">{T.lead}</p>

      <form
        className="vor__period"
        onSubmit={(e) => {
          e.preventDefault();
          zagruzit(s, po);
        }}
      >
        <label>
          {T.s} <input type="date" value={s} max={po} onChange={(e) => setS(e.target.value)} />
        </label>
        <label>
          {T.po} <input type="date" value={po} min={s} onChange={(e) => setPo(e.target.value)} />
        </label>
        <Button type="submit" size="sm">
          {T.pokazat}
        </Button>
        {T.bystro.map((b) => (
          <button
            key={b.id}
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => bystro(b.dney)}
          >
            {b.nazvanie}
          </button>
        ))}
      </form>

      {sost.vid === 'gruzim' ? <p role="status">{T.gruzim}</p> : null}
      {sost.vid === 'ne_admin' ? <FieldMessage tone="error">{T.neAdmin}</FieldMessage> : null}
      {sost.vid === 'oshibka' ? <FieldMessage tone="error">{T.oshibka}</FieldMessage> : null}
      {sost.vid === 'gotovo' ? <Tablicy otchet={sost.otchet} /> : null}
    </div>
  );
}

const nazvanie = (event: string): string =>
  [...SHAGI, ...PODROBNO].find((sh) => sh.event === event)?.nazvanie ?? event;

function Tablicy({ otchet }: { otchet: Otchet }) {
  const lyudi = (event: string) => otchet.shagi[event]?.lyudi ?? 0;
  return (
    <>
      <p className="vor__dengi" data-testid="voronka-dengi">
        <strong>
          {T.dengi(otchet.oplat, rubli(Number(otchet.summa)), Number(otchet.prodleniy ?? 0))}
        </strong>
      </p>

      <TablicaShagov otchet={otchet} shagi={SHAGI} testid="voronka-shagi" />

      <h2 className="t-h2">{T.podrobno}</h2>
      <TablicaShagov otchet={otchet} shagi={PODROBNO} testid="voronka-podrobno" />

      <h2 className="t-h2">{T.prochie}</h2>
      <div className="vor__skroll">
        <table className="vor__t">
          <thead>
            <tr>
              <th scope="col">{T.tablica.shag}</th>
              <th scope="col">{T.tablica.lyudi}</th>
              <th scope="col">{T.tablica.sobytiy}</th>
            </tr>
          </thead>
          <tbody>
            {PROCHIE.map((sh) => (
              <tr key={sh.event} data-event={sh.event}>
                <th scope="row">{sh.nazvanie}</th>
                <td>{lyudi(sh.event)}</td>
                <td>{otchet.shagi[sh.event]?.sobytiy ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="t-h2">{T.utm.zagolovok}</h2>
      {otchet.utm.length === 0 ? (
        <p>{T.utm.pusto}</p>
      ) : (
        <div className="vor__skroll">
          <table className="vor__t" data-testid="voronka-utm">
            <thead>
              <tr>
                <th scope="col">{T.utm.istochnik}</th>
                {SHAGI_UTM.map((sh) => (
                  <th key={sh.event} scope="col">
                    {sh.nazvanie}
                  </th>
                ))}
                <th scope="col">{T.utm.summa}</th>
              </tr>
            </thead>
            <tbody>
              {otchet.utm.map((u) => (
                <tr key={u.utm_source} data-utm={u.utm_source}>
                  <th scope="row">{u.utm_source === '' ? T.utm.bezMetki : u.utm_source}</th>
                  {SHAGI_UTM.map((sh) => (
                    <td key={sh.event}>
                      {u.shagi[sh.event] ?? 0}
                      {sh.event === 'payment_success' ? (
                        <small> · {dolya(u.shagi[sh.event] ?? 0, u.shagi.page_view ?? 0)}</small>
                      ) : null}
                    </td>
                  ))}
                  <td>{rubli(Number(u.summa))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="t-h2">{T.nomera.zagolovok}</h2>
      <p className="t-caption">{T.nomera.lead}</p>
      {otchet.nomera.length === 0 ? (
        <p>{T.nomera.pusto}</p>
      ) : (
        <div className="vor__skroll">
          <table className="vor__t" data-testid="voronka-nomera">
            <thead>
              <tr>
                <th scope="col">{T.nomera.nomer}</th>
                <th scope="col">{T.nomera.pokazov}</th>
                <th scope="col">{T.nomera.lyudi}</th>
                <th scope="col">{T.nomera.otkryli}</th>
                <th scope="col">{T.nomera.probnaya}</th>
              </tr>
            </thead>
            <tbody>
              {otchet.nomera.map((n) => (
                <tr key={n.nomer} data-nomer={n.nomer}>
                  <th scope="row">{/^\d+$/.test(n.nomer) ? `№${n.nomer}` : n.nomer}</th>
                  <td>{n.pokazov}</td>
                  <td>{n.lyudi}</td>
                  <td>{n.otkryli}</td>
                  <td>{n.probnaya}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function TablicaShagov({
  otchet,
  shagi,
  testid,
}: {
  otchet: Otchet;
  shagi: readonly { event: string; nazvanie: string; ot?: string }[];
  testid: string;
}) {
  const lyudi = (event: string) => otchet.shagi[event]?.lyudi ?? 0;
  const vizity = lyudi('page_view');
  return (
    <div className="vor__skroll">
      <table className="vor__t" data-testid={testid}>
        <thead>
          <tr>
            <th scope="col">{T.tablica.shag}</th>
            <th scope="col">{T.tablica.lyudi}</th>
            <th scope="col">{T.tablica.otProshlogo}</th>
            <th scope="col">{T.tablica.otVizita}</th>
            <th scope="col">{T.tablica.sobytiy}</th>
          </tr>
        </thead>
        <tbody>
          {shagi.map((sh) => (
            <tr key={sh.event} data-event={sh.event}>
              <th scope="row">{sh.nazvanie}</th>
              <td>{lyudi(sh.event)}</td>
              <td>
                {sh.ot === undefined ? (
                  '—'
                ) : (
                  <>
                    {dolya(lyudi(sh.event), lyudi(sh.ot))}
                    <small> · от «{nazvanie(sh.ot)}»</small>
                  </>
                )}
              </td>
              <td>{sh.ot === undefined ? '—' : dolya(lyudi(sh.event), vizity)}</td>
              <td>{otchet.shagi[sh.event]?.sobytiy ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
