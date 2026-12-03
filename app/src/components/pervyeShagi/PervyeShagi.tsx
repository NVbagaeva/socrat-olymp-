'use client';

/**
 * «Что делать первым» — сразу после регистрации (docs/registraciya.md):
 * три карточки по роли, без текстовой простыни. Не вошёл — на вход.
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PochtaPlashka } from '@/components/auth/PochtaPlashka';
import { KARTOCHKI_UCHENIKA, KARTOCHKI_UCHITELYA, PERVYE_SHAGI as T } from '@/content/pervyeShagi';
import { AUTH_HREF } from '@/lib/auth/config';
import { currentUser, useSessionUser } from '@/lib/auth/session';
import { DZ2_ON } from '@/lib/dz2/config';
import './pervye-shagi.css';

export function PervyeShagi() {
  const user = useSessionUser();
  const router = useRouter();
  useEffect(() => {
    /* При гидратации хук ещё отдаёт null — смотрим само хранилище, иначе
       прямой заход или обновление страницы уводили бы на вход. */
    if (user === null && currentUser() === null) router.replace(AUTH_HREF.voyti);
  }, [user, router]);
  if (user === null) return null;

  const rol = user.role;
  const kartochki = rol === 'tutor' ? KARTOCHKI_UCHITELYA(DZ2_ON) : KARTOCHKI_UCHENIKA;
  return (
    <div className="ps" data-section="pervye-shagi" data-rol={rol}>
      <PochtaPlashka />
      <h1 className="ps__zagolovok">{T.zagolovok[rol]}</h1>
      <p className="ps__lid">{T.lid[rol]}</p>
      <ol className="ps__ryad">
        {kartochki.map((k, i) => (
          <li key={k.id} className="ps__kartochka" data-shag={k.id}>
            <span className="ps__nomer" aria-hidden="true">
              {i + 1}
            </span>
            <span className="ps__shag">{T.shag(i + 1)}</span>
            <h2 className="ps__nazvanie">{k.nazvanie}</h2>
            <p className="ps__tekst">{k.tekst}</p>
            <Link
              className={i === 0 ? 'btn btn--primary' : 'btn btn--secondary'}
              href={k.href}
              data-testid={`pervye-shagi-${k.id}`}
            >
              {k.knopka}
            </Link>
          </li>
        ))}
      </ol>
      <p className="ps__dalshe">
        <Link href={AUTH_HREF.kabinet}>{T.vKabinet}</Link>
      </p>
    </div>
  );
}
