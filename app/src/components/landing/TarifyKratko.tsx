import Link from 'next/link';
import { landing } from '@/content/landing';
import { rubli, TARIFY_HREF, TSENA_30, TSENA_DO_EGE } from '@/lib/tarify/config';
import './tarify-kratko.css';

/**
 * Короткий блок цен: три стеклянные плашки — бесплатно, месяц, до ЕГЭ —
 * условие возврата и ссылка на все тарифы. Один тариф для учителя и
 * ученика (docs/tarify-oplata.md), цены — из lib/tarify/config.ts.
 *
 * На главной — отдельной полосой (band); на /dlya-uchitelya/ — внутри
 * страницы (vnutri) со своим заголовком второго уровня.
 */
export function TarifyKratko({ vnutri = false }: { vnutri?: boolean }) {
  const t = landing.tarifyKratko;
  const karty = [
    { id: 'besplatno', ...t.besplatno, tsena: rubli(0) },
    { id: 'mesyac', ...t.mesyac, tsena: rubli(TSENA_30) },
    { id: 'ege', ...t.ege, tsena: rubli(TSENA_DO_EGE) },
  ];
  const soderzhimoe = (
    <>
      <div className="band__head">
        <h2 id="tk-z">{t.title}</h2>
        <p>{t.lead}</p>
      </div>
      <ul className="tk__karty">
        {karty.map((k) => (
          <li key={k.id} className={`tk__karta tk__karta--${k.id}`}>
            <h3 className="tk__nazvanie">{k.nazvanie}</h3>
            <p className="tk__tsena">
              <b>{k.tsena}</b> <span>{k.podpis}</span>
            </p>
            <ul className="tk__punkty">
              {k.punkty.map((p) => (
                <li key={p}>
                  <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                    <path d="M4.5 10.5l3.5 3.5 7.5-8" />
                  </svg>
                  {p}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className="tk__niz">
        <Link className="btn btn--primary" href={TARIFY_HREF}>
          {t.vse}
        </Link>
        <span className="tk__ege">{t.vozvrat}</span>
      </div>
    </>
  );
  if (vnutri) {
    return (
      <section className="tk tk--vnutri" id="tarify-kratko" aria-labelledby="tk-z">
        {soderzhimoe}
      </section>
    );
  }
  return (
    <section className="band tk" id="tarify-kratko" aria-labelledby="tk-z">
      <div className="wrap">{soderzhimoe}</div>
    </section>
  );
}
