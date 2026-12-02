'use client';

/**
 * Лид-магнит на выходе со страницы тарифов без оплаты (docs/lid-magnit.md).
 *
 * Не окно поверх первого экрана, а карточка у нижнего края с крестиком:
 *   • компьютер — курсор ушёл за верхний край окна (к вкладкам и адресу);
 *   • телефон — человек пробыл на странице 45 секунд и не нажал оплату.
 * Один раз за сеанс; не показывается, если нажата кнопка оплаты или
 * почту в этом браузере уже оставили. Форма подгружается только перед
 * показом.
 */

import { useEffect, useState, type ComponentType } from 'react';
import { LID_TEXT as T } from '@/content/lidMagnit';
import { LID_VKL } from '@/lib/lid/config';
import type { LidForma as LidFormaTip } from './LidForma';

const POKAZANO = 'budetege:lid:vyhod';
const OTPRAVLEN = 'budetege:lid:otpravlen';
const TELEFON_SEK = 45;

function mozhno(): boolean {
  try {
    return (
      window.sessionStorage.getItem(POKAZANO) === null &&
      window.localStorage.getItem(OTPRAVLEN) === null
    );
  } catch {
    return false;
  }
}

export function LidVyhod() {
  const [Forma, setForma] = useState<ComponentType<Parameters<typeof LidFormaTip>[0]> | null>(null);
  const [zakryto, setZakryto] = useState(false);

  useEffect(() => {
    if (!LID_VKL || !mozhno()) return undefined;
    let otmena = false;
    const pokazat = () => {
      if (otmena || !mozhno()) return;
      otmena = true;
      try {
        window.sessionStorage.setItem(POKAZANO, '1');
      } catch {
        /* без хранилища */
      }
      void import('./LidForma').then((m) => setForma(() => m.LidForma));
    };
    const naVyhod = (e: MouseEvent) => {
      if (e.relatedTarget === null && e.clientY <= 0) pokazat();
    };
    const oplata = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-oplata]')) otmena = true;
    };
    const telefon = window.matchMedia('(pointer: coarse)').matches;
    const taymer = telefon ? window.setTimeout(pokazat, TELEFON_SEK * 1000) : undefined;
    document.addEventListener('mouseout', naVyhod);
    document.addEventListener('click', oplata, true);
    return () => {
      otmena = true;
      window.clearTimeout(taymer);
      document.removeEventListener('mouseout', naVyhod);
      document.removeEventListener('click', oplata, true);
    };
  }, []);

  if (Forma === null || zakryto) return null;
  return (
    <div className="lid-vyhod" role="dialog" aria-label={T.vyhod.zagolovok} data-testid="lid-vyhod">
      <button
        type="button"
        className="lid-vyhod__zakryt"
        aria-label={T.vyhod.zakryt}
        onClick={() => setZakryto(true)}
      >
        ×
      </button>
      <p className="lid-vyhod__zagolovok">{T.vyhod.zagolovok}</p>
      <Forma mesto="tarify" zagolovok={false} vlozhennaya />
    </div>
  );
}
