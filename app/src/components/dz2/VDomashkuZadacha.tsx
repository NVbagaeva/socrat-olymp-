'use client';

/**
 * «В домашку» на отдельной задаче блока — рядом с «На доску». Видна
 * учителю там же, где блочная кнопка. Первое нажатие кладёт блок в
 * корзину с одной отмеченной задачей, следующие — добавляют или снимают
 * задачи блока по одной. Сняли последнюю — блок уходит из корзины.
 */

import { useState } from 'react';
import { clsx } from 'clsx';
import { DZ2 } from '@/content/dz2';
import { svoyaZadacha, useAktivnyyBlok } from '@/lib/dz2/aktivnyyBlok';
import { korzina, useKorzina } from '@/lib/dz2/korzina';
import { vybrannye } from '@/lib/dz2/model';
import { useUchitelDz2 } from './VDomashku';
import '@/components/lab/na-dosku.css';
import './dz2.css';

const t = DZ2.zadacha;

export function VDomashkuZadacha({ zadachaId, className }: { zadachaId: string; className?: string }) {
  const blok = useAktivnyyBlok();
  const vidno = useUchitelDz2(blok?.taskNo ?? -1);
  const k = useKorzina();
  const [idet, setIdet] = useState(false);
  const [oshibka, setOshibka] = useState<string | null>(null);
  if (blok === null || !vidno) return null;

  const element = k.elementy.find((e) => e.key === blok.klyuch);
  const ref = element?.tasks?.find((z) => svoyaZadacha(z.task_ref, zadachaId))?.task_ref;
  const uzhe = element !== undefined && ref !== undefined && vybrannye(element).some((z) => z.task_ref === ref);

  async function nazhat() {
    if (blok === null) return;
    setOshibka(null);
    if (element !== undefined && ref !== undefined) {
      const ostanetsya = vybrannye(element).filter((z) => z.task_ref !== ref).length;
      if (uzhe && ostanetsya === 0) korzina.ubrat(element.key);
      else korzina.otmetit(element.key, ref, !uzhe);
      return;
    }
    if (element !== undefined) {
      setOshibka(t.neIdet);
      return;
    }
    setIdet(true);
    try {
      const e = await blok.element();
      const moy = e.tasks?.find((z) => svoyaZadacha(z.task_ref, zadachaId));
      if (moy === undefined) {
        setOshibka(t.neIdet);
        return;
      }
      korzina.dobavit({ ...e, vybrany: [moy.task_ref] });
    } catch {
      setOshibka(DZ2.knopka.oshibka);
    } finally {
      setIdet(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={clsx('na-dosku', 'dz2-zadacha-knopka', uzhe && 'dz2-zadacha-knopka--v', className)}
        title={uzhe ? t.ubratPodskazka : t.podskazka}
        aria-pressed={uzhe}
        disabled={idet}
        onClick={() => void nazhat()}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {uzhe ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M4 7h16M4 12h10M4 17h7M17 14v6M14 17h6" />}
        </svg>
        {idet ? DZ2.knopka.sobiraem : uzhe ? DZ2.knopka.dobavleno : DZ2.knopka.dobavit}
      </button>
      {oshibka === null ? null : (
        <span className="dz2-knopka__oshibka" role="alert">
          {oshibka}
        </span>
      )}
    </>
  );
}
