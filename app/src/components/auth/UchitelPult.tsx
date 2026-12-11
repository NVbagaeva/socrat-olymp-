/**
 * «Пульт» учителя — первое, что он видит в кабинете: приветствие и
 * четыре главных действия крупными стеклянными плитками. Остальное
 * (классы, ДЗ, статистика, коды комплектов) — ниже, карточками.
 */

import { LinkPoNamereniyu } from '@/components/ui/LinkPoNamereniyu';
import { KABINET } from '@/content/auth';
import { VARIANT_HREF } from '@/content/variant';
import { DZ_HREF } from '@/lib/dz/links';
import { DZ2_ON } from '@/lib/dz2/config';
import { DZ2_HREF } from '@/lib/dz2/links';
import './uchitel-pult.css';

const t = KABINET.tutor.pult;

/** Приветствие по времени суток посетителя. */
function privetstvie(chas: number): string {
  if (chas < 5) return t.privet.noch;
  if (chas < 12) return t.privet.utro;
  if (chas < 18) return t.privet.den;
  return t.privet.vecher;
}

type Ikonka = 'dz' | 'variant' | 'klassy' | 'itogi';

const DEYSTVIYA: { id: Ikonka; href: string }[] = [
  { id: 'dz', href: DZ2_ON ? DZ2_HREF.vydat : DZ_HREF.vydat },
  { id: 'variant', href: VARIANT_HREF },
  { id: 'klassy', href: DZ_HREF.klass },
  { id: 'itogi', href: DZ2_ON ? DZ2_HREF.spisok : DZ_HREF.kabinet },
];

export function UchitelPult({ imya, chas }: { imya: string; chas: number }) {
  return (
    <section className="pult" aria-labelledby="pult-zag">
      <div className="pult__shapka">
        <h2 id="pult-zag" className="pult__zag">
          {privetstvie(chas)}
          {imya !== '' ? `, ${imya.split(' ')[0]}` : ''}
        </h2>
        <p className="pult__lead">{t.lead}</p>
      </div>
      <ul className="pult__deystviya">
        {DEYSTVIYA.map((d) => (
          <li key={d.id}>
            <LinkPoNamereniyu className={`pult__plitka pult__plitka--${d.id}`} href={d.href}>
              <span className="pult__ikonka" aria-hidden="true">
                <Ikona id={d.id} />
              </span>
              <span className="pult__nazvanie">{t.deystviya[d.id].nazvanie}</span>
              <span className="pult__opisanie">{t.deystviya[d.id].opisanie}</span>
              <span className="pult__strelka" aria-hidden="true">
                →
              </span>
            </LinkPoNamereniyu>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Ikona({ id }: { id: Ikonka }) {
  const p = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg viewBox="0 0 24 24" width="26" height="26">
      {id === 'dz' ? (
        <g {...p}>
          <path d="M8 4h8l3 3v13H5V4h3" />
          <path d="M9 12l2 2 4-4" />
        </g>
      ) : id === 'variant' ? (
        <g {...p}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </g>
      ) : id === 'klassy' ? (
        <g {...p}>
          <circle cx="9" cy="9" r="3" />
          <circle cx="17" cy="10" r="2.5" />
          <path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5M14.5 15.2c.8-.5 1.7-.7 2.5-.7 2 0 3.5 1.2 4 3.5" />
        </g>
      ) : (
        <g {...p}>
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </g>
      )}
    </svg>
  );
}
