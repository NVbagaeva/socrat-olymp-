import { AppShell } from '@/components/layout/AppShell';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { DLYA_SHKOL as T } from '@/content/shkoly';
import { PRIMER_PODPIS, PRIMER_SHKOLY } from '@/content/shkolyPrimer';
import { KabinetZavucha } from './KabinetZavucha';
import { ZayavkaForma } from './ZayavkaForma';
import './shkoly.css';

/** Якоря блоков страницы. */
const PILOT = 'pilot';
const PRIMER = 'kabinet-zavucha';

/**
 * /dlya-shkol/ — для школ и учебных центров (docs/shkoly.md): что
 * получает кафедра → настоящий экран кабинета завуча на выдуманных
 * данных → как проходит пилот → форма заявки → вопросы.
 */
export function DlyaShkol() {
  return (
    <AppShell active="teacher">
      <main className="app-main shk">
        <Breadcrumbs items={[{ label: 'Главная', href: '/' }, { label: T.crumb }]} />

        <header className="shk-geroy">
          <p className="shk-geroy__nad">{T.nadzagolovok}</p>
          <h1 className="t-h1 shk-geroy__h1">{T.h1}</h1>
          <p className="shk-geroy__lead">{T.lead}</p>
          <div className="shk-geroy__knopki">
            <a className="btn btn--primary btn--lg" href={`#${PILOT}`} data-testid="shk-k-forme">
              {T.knopka}
            </a>
            <a className="btn btn--secondary btn--lg" href={`#${PRIMER}`}>
              {T.knopkaVtoraya}
            </a>
          </div>
        </header>

        <section className="shk-blok" aria-labelledby="shk-chto">
          <h2 id="shk-chto" className="t-h2 shk-h2">
            {T.chto.title}
          </h2>
          <ul className="shk-karty">
            {T.chto.items.map((x) => (
              <li key={x.title} className="shk-karta">
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="shk-blok" id={PRIMER} aria-labelledby="shk-kab">
          <h2 id="shk-kab" className="t-h2 shk-h2">
            {T.kabinet.title}
          </h2>
          <p className="shk-lead">{T.kabinet.lead}</p>
          <figure className="shk-primer">
            <KabinetZavucha shkola={PRIMER_SHKOLY} demo podpisPilota={PRIMER_PODPIS} />
            <figcaption>{T.kabinet.podpis}</figcaption>
          </figure>
        </section>

        <section className="shk-blok" aria-labelledby="shk-shagi">
          <h2 id="shk-shagi" className="t-h2 shk-h2">
            {T.shagi.title}
          </h2>
          <ol className="shk-shagi">
            {T.shagi.items.map((s, i) => (
              <li key={s.title} className="shk-shag">
                <span className="shk-shag__n" aria-hidden="true">
                  {i + 1}
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <ZayavkaForma id={PILOT} />

        <section className="shk-blok" aria-labelledby="shk-voprosy">
          <h2 id="shk-voprosy" className="t-h2 shk-h2">
            {T.vopros.title}
          </h2>
          <dl className="shk-voprosy">
            {T.vopros.items.map((v) => (
              <div key={v.q}>
                <dt>{v.q}</dt>
                <dd>{v.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </AppShell>
  );
}
