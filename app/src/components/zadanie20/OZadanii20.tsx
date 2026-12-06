import Link from 'next/link';
import { Tex } from '@/components/ui/Tex';
import { BallPlashka } from '@/components/chast2/BallPlashka';
import { GLAVY_20 } from '@/content/teoriya20';
import { O_ZADANII_20 as T } from '@/content/zadanie20';
import { KRITERII } from '@/content/variantOnline/kriterii';
import { glava20Href, nazvanieGlavy20 } from './Teoriya20';

/**
 * Вкладка «О задании»: что проверяет задание, из чего состоят пункты а,
 * б, в, критерии баллов по демоверсии и план глав теории.
 */
export function OZadanii20({ base }: { base: string }) {
  return (
    <div className="z16-about z20-about">
      <section className="z16-about__lead">
        <h2 className="t-h2 z20-about__title">
          {T.title} <BallPlashka n={4} />
        </h2>
        <p className="z16-about__answer">{T.lead}</p>
        {T.about.map((a) => (
          <p className="z16-about__text" key={a}>
            {a}
          </p>
        ))}
      </section>

      <section aria-labelledby="z20-punkty-title">
        <h3 className="t-h4" id="z20-punkty-title">
          {T.punktyTitle}
        </h3>
        <div className="z20-about__punkty">
          {T.punkty.map((p) => (
            <article className="z20-about__punkt" key={p.bukva}>
              <span className="z20-about__bukva" aria-hidden="true">
                {p.bukva}
              </span>
              <h4 className="z20-about__punkt-title">{p.title}</h4>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="z20-kriterii-title">
        <h3 className="t-h4" id="z20-kriterii-title">
          {T.kriteriiTitle}
        </h3>
        <p className="z16-about__text">{T.kriteriiLead}</p>
        <table className="z20-kriterii">
          <tbody>
            {KRITERII[20].map((k) => (
              <tr key={k.ball}>
                <th scope="row">{k.ball}</th>
                <td>
                  {k.ili.map((s, i) => (
                    <p key={s}>
                      {i > 0 ? <i>или </i> : null}
                      <Tex text={s} />
                    </p>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="z20-plan-title">
        <h3 className="t-h4" id="z20-plan-title">
          {T.plan}
        </h3>
        <ol className="z16-plan">
          {GLAVY_20.map((g, i) => (
            <li className="z16-plan__item" key={g.id}>
              <span className="z16-plan__no" aria-hidden="true">
                {i + 1}
              </span>
              <Link className="z16-plan__title" href={glava20Href(base, g.id)}>
                {nazvanieGlavy20(g.id)}
              </Link>
            </li>
          ))}
        </ol>
        <div className="z20-about__knopki">
          <Link className="btn btn--primary" href={`${base}/teoriya/`}>
            {T.kTeorii}
          </Link>
          <Link className="btn btn--secondary" href={`${base}/trenazher/`}>
            {T.kTrenazheru}
          </Link>
        </div>
      </section>
    </div>
  );
}
