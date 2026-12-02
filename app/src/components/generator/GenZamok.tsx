'use client';

import { useEffect } from 'react';
import { GEN_UI } from '@/content/generatorUi';
import { VOZVRAT_7_DNEY } from '@/content/legal/vozvrat';
import { LidRaskryt } from '@/components/lid/LidRaskryt';
import { LISTY_UCHITELYA, listUchitelyaSrc } from '@/content/paywallListy';
import { assetUrl } from '@/lib/assetUrl';
import { useSessionUser } from '@/lib/auth/session';
import {
  nomeraGeneratorov,
  PAYMENTS_ENABLED,
  rubli,
  TARIFY_HREF,
  tsena,
  type Rol,
  type Srok,
} from '@/lib/tarify/config';
import { OPLATA_HREF } from '@/lib/tarify/href';
import { track } from '@/lib/voronka/track';
import { GenSheet } from './GenOverlay';
import './zamok.css';

const T = GEN_UI.dostup;

/** Общий снимок трёх листов — если у генератора нет своего снимка. */
const OBSHCHIY = { src: assetUrl('/variant/tri-lista-720.webp'), w: 720, h: 540 };

const oplataHref = (srok: Srok) => `${OPLATA_HREF.oplata}?srok=${srok}`;

/**
 * Окно тарифов после пробной генерации (docs/registraciya.md): что
 * внутри — настоящий снимок листа учителя этого задания, — и две кнопки
 * с ценой: «до ЕГЭ» главная, месяц вторая. Цена — по роли из конфига
 * тарифов. Оплата выключена — одна кнопка «Посмотреть тарифы».
 */
export function ProbnayaPotrachena({
  tekst,
  nomer,
  scope,
  onClose,
}: {
  tekst: string;
  /** Номер задания для статистики: где упёрлись в ограничение. */
  nomer: string;
  /** Область генератора — по ней снимок листа учителя. */
  scope?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    track('paywall_shown', { nomer, vid: 'probnaya' });
  }, [nomer]);
  const user = useSessionUser();
  const rol: Rol = user?.role === 'student' ? 'uchenik' : 'repetitor';
  const doEge = tsena(rol, 'ege');
  const mesyac = tsena(rol, 'd30');
  const svoy = scope === undefined ? null : listUchitelyaSrc(scope);
  const kartinka =
    svoy !== null && scope !== undefined
      ? { src: assetUrl(svoy), ...LISTY_UCHITELYA[scope]! }
      : OBSHCHIY;

  return (
    <GenSheet
      title={T.potrachena.title}
      onClose={onClose}
      foot={
        <div className="gen-zamok__knopki">
          {PAYMENTS_ENABLED && (doEge !== null || mesyac !== null) ? (
            <>
              {doEge !== null ? (
                <a
                  className="btn btn--primary btn--lg"
                  href={oplataHref('ege')}
                  data-testid="paywall-ege"
                >
                  {T.potrachena.doEge(rubli(doEge))}
                </a>
              ) : null}
              {mesyac !== null ? (
                <a
                  className="btn btn--secondary btn--lg"
                  href={oplataHref('d30')}
                  data-testid="paywall-mesyac"
                >
                  {T.potrachena.mesyac(rubli(mesyac))}
                </a>
              ) : null}
            </>
          ) : (
            <a className="btn btn--primary btn--lg" href={TARIFY_HREF}>
              {T.tarify}
            </a>
          )}
          <button type="button" className="gen-zamok__ostatsya" onClick={onClose}>
            {T.ponyatno}
          </button>
        </div>
      }
    >
      <div className="gen-zamok__paywall" data-testid="paywall">
        <figure className="gen-zamok__list">
          <img
            src={kartinka.src}
            alt={T.potrachena.kartinkaAlt}
            width={kartinka.w}
            height={kartinka.h}
            decoding="async"
          />
        </figure>
        <p>{tekst}</p>
        {PAYMENTS_ENABLED ? <p className="gen-zamok__vozvrat">{VOZVRAT_7_DNEY}</p> : null}
        <p className="gen-zamok__besplatnye">{T.potrachena.besplatnye(nomeraGeneratorov())}</p>
        <LidRaskryt mesto="paywall" />
      </div>
    </GenSheet>
  );
}
