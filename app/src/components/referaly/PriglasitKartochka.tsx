'use client';

/**
 * Кабинет: «Пригласить друга» (docs/referaly.md) — личная ссылка с
 * кнопками «Скопировать» и «Поделиться», итоги приглашений. Ученику и
 * учителю, только с флагом рекомендаций (REFERALY_VKL).
 */

import { useEffect, useId, useState } from 'react';
import { Button, Card, FieldMessage } from '@/components/ui';
import { PRIGLASIT as T } from '@/content/referaly';
import { OFERTA_HREF, rekvizityVidny } from '@/lib/legal/prodavets';
import { moyaSsylka, type MoyaSsylka } from '@/lib/referaly/api';
import { lichnayaSsylka, REFERALY_VKL } from '@/lib/referaly/config';
import { track } from '@/lib/voronka/track';
import './referaly.css';

export function PriglasitKartochka() {
  const id = useId();
  const [s, setS] = useState<MoyaSsylka | null>(null);
  const [oshibka, setOshibka] = useState(false);
  const [skopirovano, setSkopirovano] = useState(false);

  useEffect(() => {
    if (!REFERALY_VKL) return undefined;
    let zhiv = true;
    moyaSsylka()
      .then((x) => zhiv && setS(x))
      .catch(() => zhiv && setOshibka(true));
    return () => {
      zhiv = false;
    };
  }, []);

  if (!REFERALY_VKL || (s === null && !oshibka)) return null;
  if (s === null) {
    return (
      <Card className="kabinet__card" title={T.title} data-section="priglasit">
        <FieldMessage tone="error">{T.oshibka}</FieldMessage>
      </Card>
    );
  }

  const ssylka = lichnayaSsylka(window.location.origin, s.kod);
  /* Карточка рисуется только в браузере (после ответа базы) — navigator есть. */
  const mozhnoPodelitsya = typeof navigator.share === 'function';

  const kopirovat = async () => {
    try {
      await navigator.clipboard.writeText(ssylka);
    } catch {
      /* Буфер закрыт — выделяем поле, человек скопирует сам. */
      (document.getElementById(`${id}-s`) as HTMLInputElement | null)?.select();
      return;
    }
    setSkopirovano(true);
    track('referral_link_copy', { kak: 'kopiya' });
    window.setTimeout(() => setSkopirovano(false), 3000);
  };

  const podelitsya = () => {
    navigator
      .share({ title: 'Будет на ЕГЭ', text: T.shareTekst, url: ssylka })
      .then(() => track('referral_link_copy', { kak: 'podelitsya' }))
      .catch(() => {});
  };

  return (
    <Card className="kabinet__card ref-kart" title={T.title} data-section="priglasit">
      <p className="auth-form__text">{T.lead}</p>
      <label className="ref-kart__metka" htmlFor={`${id}-s`}>
        {T.ssylkaMetka}
      </label>
      <input
        id={`${id}-s`}
        className="input ref-kart__ssylka"
        value={ssylka}
        readOnly
        onFocus={(e) => e.target.select()}
        data-testid="ref-ssylka"
      />
      <div className="ref-kart__knopki">
        <Button onClick={() => void kopirovat()} data-testid="ref-kopirovat">
          {T.kopirovat}
        </Button>
        {mozhnoPodelitsya ? (
          <Button variant="secondary" onClick={podelitsya}>
            {T.podelitsya}
          </Button>
        ) : null}
      </div>
      <p className="ref-kart__status" role="status" aria-live="polite">
        {skopirovano ? T.skopirovano : ''}
      </p>
      <p className="t-caption" data-testid="ref-itogi">
        {T.itogi(s.priglasheno, s.oplatili)}
        {s.dney_polucheno > 0 ? ` ${T.polucheno(s.dney_polucheno)}` : ''}
      </p>
      {s.bonusov >= s.limit ? <p className="t-caption">{T.limit(s.limit)}</p> : null}
      {s.menya_priglasili ? (
        <p className="t-caption">{s.moy_bonus ? T.moyBonus : T.menyaPriglasili}</p>
      ) : null}
      {rekvizityVidny ? (
        <p className="t-caption">
          <a href={OFERTA_HREF} target="_blank" rel="noopener">
            {T.pravila}
          </a>
        </p>
      ) : null}
    </Card>
  );
}
