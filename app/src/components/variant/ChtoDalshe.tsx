'use client';

/**
 * «Лист готов. Что дальше?» — над листами после первого набора в
 * «Собрать вариант» (docs/pervye-minuty.md). Ровно два действия по роли:
 *   учитель — PDF ученика и «Выдать классу как ДЗ» (или лист с ответами,
 *             если новая выдача ДЗ выключена);
 *   ученик  — решать онлайн и PDF;
 *   гость   — PDF и регистрация (после неё — обратно к листу).
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { CHTO_DALSHE as T, REGISTRACIYA_IZ_VARIANTA } from '@/content/pervyyShag';
import { DZ2 } from '@/content/dz2';
import { AUTH_ENABLED, REGISTRATION_OPEN } from '@/lib/auth/config';
import { useSessionUser } from '@/lib/auth/session';
import { DZ2_ON } from '@/lib/dz2/config';
import { korzina } from '@/lib/dz2/korzina';
import { DZ2_HREF } from '@/lib/dz2/links';
import { elementIzVarianta } from '@/lib/dz2/variant';
import type { VariantSet } from '@/lib/variant/types';

export function ChtoDalshe({
  set,
  onPdf,
  onOtvety,
  onOnlayn,
}: {
  set: VariantSet;
  onPdf: () => void;
  onOtvety: () => void;
  onOnlayn: () => void;
}) {
  const user = useSessionUser();
  const router = useRouter();

  function vDz() {
    const e = elementIzVarianta(set, 1, DZ2.variantKnopka.nazvanie(1, set.code));
    if (e === null) {
      onOtvety();
      return;
    }
    korzina.dobavit(e);
    router.push(DZ2_HREF.vydat);
  }

  const pdf = (variant?: 'secondary') => (
    <Button variant={variant} onClick={onPdf} data-testid="chto-dalshe-pdf">
      {T.pdf}
    </Button>
  );
  const otvety = (
    <Button variant="secondary" onClick={onOtvety} data-testid="chto-dalshe-otvety">
      {T.otvety}
    </Button>
  );
  let knopki: React.ReactNode;
  let note: string | null = null;
  if (user?.role === 'student') {
    knopki = (
      <>
        <Button onClick={onOnlayn} data-testid="chto-dalshe-onlayn">
          {T.onlayn}
        </Button>
        {pdf('secondary')}
      </>
    );
  } else if (user?.role === 'tutor') {
    knopki = (
      <>
        {pdf()}
        {/* Домашка кабинета — только для варианта профиля (VariantScreen). */}
        {DZ2_ON && set.uroven !== 'base' ? (
          <Button variant="secondary" onClick={vDz} data-testid="chto-dalshe-dz">
            {T.vDz}
          </Button>
        ) : (
          otvety
        )}
      </>
    );
  } else if (AUTH_ENABLED && REGISTRATION_OPEN) {
    knopki = (
      <>
        {pdf()}
        <Link
          className="btn btn--secondary"
          href={REGISTRACIYA_IZ_VARIANTA}
          data-testid="chto-dalshe-registraciya"
        >
          {T.registraciya}
        </Link>
      </>
    );
    note = T.gostyuNote;
  } else {
    knopki = (
      <>
        {pdf()}
        {otvety}
      </>
    );
  }

  return (
    <div className="var-dalshe" role="region" aria-label={T.zagolovok} data-testid="chto-dalshe">
      <p className="var-dalshe__zag">{T.zagolovok}</p>
      <div className="var-dalshe__knopki">{knopki}</div>
      {note === null ? null : <p className="var-field__note">{note}</p>}
    </div>
  );
}
