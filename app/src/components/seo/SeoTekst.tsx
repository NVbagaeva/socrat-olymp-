import Link from 'next/link';
import './seo-tekst.css';

export interface SeoSsylka {
  label: string;
  href: string;
}

export interface SeoRazdel {
  h2: string;
  p: readonly string[];
  /** Список после абзацев. */
  list?: readonly string[];
  /** Ссылки после раздела: «Подробнее о вариантах →». */
  links?: readonly SeoSsylka[];
}

export interface SeoVopros {
  q: string;
  a: string;
  link?: SeoSsylka;
}

export interface SeoTekst {
  sections: readonly SeoRazdel[];
  faq?: { title: string; items: readonly SeoVopros[] };
}

/** Вопросы-ответы для поиска (schema.org FAQPage): те же, что на странице. */
function faqJsonLd(items: readonly SeoVopros[]): string {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((v) => ({
      '@type': 'Question',
      name: v.q,
      acceptedAnswer: { '@type': 'Answer', text: v.a },
    })),
  }).replace(/</g, '\\u003c');
}

/**
 * Текстовый блок посадочной: разделы с H2 и вопросы-ответы.
 *
 * Серверный компонент: весь текст лежит в HTML страницы, поисковику не
 * нужен JS. Вопросы раскрываются нативным <details> — без скрипта и
 * без гидратации; закрытый ответ поисковик всё равно читает.
 * Тексты — content/seo/.
 */
export function SeoTekstBlok({
  tekst,
  kratko = false,
  id,
}: {
  tekst: SeoTekst;
  /** Короткий блок под инструментом: без фона-карточки, мельче. */
  kratko?: boolean;
  /** id для aria-labelledby первого заголовка. */
  id?: string;
}) {
  return (
    <div className={kratko ? 'seo-tekst seo-tekst--kratko' : 'seo-tekst'}>
      {tekst.sections.map((r, i) => (
        <section key={r.h2} className="seo-tekst__razdel" aria-labelledby={`${id ?? 'seo'}-${i}`}>
          <h2 id={`${id ?? 'seo'}-${i}`} className="seo-tekst__h2">
            {r.h2}
          </h2>
          {r.p.map((abzac) => (
            <p key={abzac.slice(0, 40)} className="seo-tekst__p">
              {abzac}
            </p>
          ))}
          {r.list ? (
            <ul className="seo-tekst__list">
              {r.list.map((punkt) => (
                <li key={punkt}>{punkt}</li>
              ))}
            </ul>
          ) : null}
          {r.links ? (
            <p className="seo-tekst__links">
              {r.links.map((l) => (
                <Link key={l.href} className="seo-tekst__link" href={l.href}>
                  {l.label} →
                </Link>
              ))}
            </p>
          ) : null}
        </section>
      ))}
      {tekst.faq ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: faqJsonLd(tekst.faq.items) }}
        />
      ) : null}
      {tekst.faq ? (
        <section className="seo-faq" aria-labelledby={`${id ?? 'seo'}-faq`}>
          <h2 id={`${id ?? 'seo'}-faq`} className="seo-tekst__h2">
            {tekst.faq.title}
          </h2>
          {tekst.faq.items.map((v) => (
            <details key={v.q} className="seo-faq__item">
              <summary className="seo-faq__q">{v.q}</summary>
              <div className="seo-faq__a">
                <p>{v.a}</p>
                {v.link ? (
                  <Link className="seo-tekst__link" href={v.link.href}>
                    {v.link.label} →
                  </Link>
                ) : null}
              </div>
            </details>
          ))}
        </section>
      ) : null}
    </div>
  );
}
