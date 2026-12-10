'use client';

import { useEffect, useState } from 'react';
import { FieldMessage } from '@/components/ui';
import { Igra } from '@/components/ustnyySchet/Igra';
import { Itogi } from '@/components/ustnyySchet/Itogi';
import { DZ2 } from '@/content/dz2';
import { specUstnyy } from '@/lib/dz2/model';
import type { ElementUchenika } from '@/lib/dz2/uchenik';
import { doslatPodhody, otpravitPodhod, sobratPodhod } from '@/lib/dz2/ustnyyPodhody';
import { NASTROYKI_PO_UMOLCHANIYU, type Nabor } from '@/lib/ustnyySchet/nabor';
import { estPriyom } from '@/lib/ustnyySchet/registry';
import {
  itogi as poschitat,
  type Itogi as ItogiT,
  type Rezhim,
  type Sostoyanie,
} from '@/lib/ustnyySchet/sessiya';
import { naborKey } from '@/lib/ustnyySchet/zapros';
import { zapisatTrenirovku } from '@/lib/ustnyySchet/statistika/store';
import { randomSeed } from '@/lib/randomSeed';
import '@/components/ustnyySchet/ustnyy.css';

const t = DZ2.ustnyy;

/* Подход идёт и в личную статистику устного счёта, как обычная тренировка. */
function zapisatVStatistiku(
  nabor: string,
  rezhim: Rezhim,
  uroven: 1 | 2 | 3,
  st: Sostoyanie,
  ms: number,
  seriya: number,
): void {
  zapisatTrenirovku({
    id: randomSeed(),
    at: Date.now(),
    nabor,
    rezhim,
    uroven,
    hody: st.hody,
    ms,
    seriya,
  });
}

type Ekran =
  | { tip: 'start' }
  | { tip: 'igra'; n: number; rezhim: Rezhim }
  | { tip: 'itogi'; it: ItogiT; rezhim: Rezhim; zapis: 'idet' | 'ok' | 'oshibka'; plus: string };

/**
 * Устный счёт в ДЗ: приёмы, уровень и цель задал учитель. Подход — та
 * же тренировка, что на /ustnyy-schet/; после подхода он уходит в базу
 * целиком (lib/dz2/ustnyyPodhody.ts): база сама считает верные и
 * прибавляет их или секунды, подходов сколько угодно. Неотправленный
 * подход ждёт в браузере и досылается при следующем открытии.
 */
export function UstnyyUchenik({
  e,
  mozhno,
  obnovit,
}: {
  e: ElementUchenika;
  mozhno: boolean;
  obnovit: () => Promise<void>;
}) {
  const s = specUstnyy(e.spec);
  const need = s.cel === 'vremya' ? s.minut * 60 : s.n;
  const ostalos = Math.max(0, need - e.progress.done);
  const nabor: Nabor = { tip: 'priyomy', ids: s.priyomy.filter(estPriyom) };
  const nast = { ...NASTROYKI_PO_UMOLCHANIYU, uroven: s.uroven };
  const [ekran, setEkran] = useState<Ekran>({ tip: 'start' });

  /* Подходы, не дошедшие в прошлый раз (сеть), — дослать. */
  useEffect(() => {
    if (!mozhno) return;
    let alive = true;
    void doslatPodhody()
      .then((n) => (alive && n > 0 ? obnovit() : undefined))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [mozhno, obnovit]);

  /* Подход: серия до цели (не больше 100 примеров) или время до цели (от 30 с). */
  const rezhimPodhoda = (): Rezhim =>
    s.cel === 'vremya'
      ? { tip: 'vremya', sek: Math.min(3600, Math.max(30, ostalos || 60)) }
      : { tip: 'seriya', n: Math.min(100, Math.max(5, ostalos || 10)) };

  const start = () =>
    setEkran((x) => ({
      tip: 'igra',
      n: (x.tip === 'igra' ? x.n : 0) + 1,
      rezhim: rezhimPodhoda(),
    }));

  const klyuchNabora = naborKey(nabor);
  const onKonec = (st: Sostoyanie, ms: number) => {
    if (ekran.tip !== 'igra') return;
    const it = poschitat(st, ms);
    const sek = Math.round(it.ms / 1000);
    zapisatVStatistiku(klyuchNabora, ekran.rezhim, s.uroven, st, ms, it.luchshayaSeriya);
    const plus = s.cel === 'vremya' ? t.plusVremya(sek) : t.plusVerno(it.verno);
    setEkran({ tip: 'itogi', it, rezhim: ekran.rezhim, zapis: 'idet', plus });
    window.scrollTo({ top: 0 });
    otpravitPodhod(sobratPodhod(e.id, ekran.rezhim, sek, st.hody))
      .then(() => obnovit())
      .then(
        () => setEkran((x) => (x.tip === 'itogi' ? { ...x, zapis: 'ok' } : x)),
        () => setEkran((x) => (x.tip === 'itogi' ? { ...x, zapis: 'oshibka' } : x)),
      );
  };

  if (ekran.tip === 'igra') {
    return (
      <div className="dz2-ustnyy-igra">
        <Igra
          key={ekran.n}
          nabor={nabor}
          rezhim={ekran.rezhim}
          nast={nast}
          zvuk={false}
          avto={false}
          onKonec={onKonec}
          onNazad={() => setEkran({ tip: 'start' })}
        />
      </div>
    );
  }

  if (ekran.tip === 'itogi') {
    return (
      <div className="dz2-ustnyy-igra">
        <p className="dz2-ustnyy__zapis" role="status">
          {ekran.zapis === 'idet'
            ? t.zapisyvayu
            : ekran.zapis === 'ok'
              ? t.zapisano(ekran.plus)
              : null}
        </p>
        {ekran.zapis === 'oshibka' ? (
          <FieldMessage tone="error">{t.neZapisano}</FieldMessage>
        ) : null}
        {e.progress.completed ? <p className="dz2-ustnyy__gotovo">{t.gotovo}</p> : null}
        <Itogi
          it={ekran.it}
          rezhim={ekran.rezhim}
          rekord={false}
          prezhniy={null}
          onPovtorit={null}
          onEshche={start}
          onNastroyki={() => setEkran({ tip: 'start' })}
        />
      </div>
    );
  }

  return (
    <div className="dz2-u-ssylka">
      <p>{s.cel === 'vremya' ? t.tekstVremya(s.minut) : t.tekstVerno(s.n)}</p>
      {e.progress.completed ? <p className="dz2-ustnyy__gotovo">{t.gotovo}</p> : null}
      {mozhno && nabor.ids.length > 0 ? (
        <button type="button" className="btn btn--primary" onClick={start}>
          {e.progress.done > 0 ? t.prodolzhit : t.nachat}
        </button>
      ) : null}
    </div>
  );
}
