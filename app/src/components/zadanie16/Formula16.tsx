import { BLOKI_16 } from '@/content/teoriya16';
import { katex } from '@/lib/graph/katex';

/** Формула крупно (display), набранная на сервере. */
export function Krupno16({ tex }: { tex: string }) {
  const html = katex.renderToString(tex, { throwOnError: true, displayMode: true });
  return <div className="z16-card__formula" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Ответ-множество строчной формулой. */
export function otvetHtml16(tex: string): string {
  return katex.renderToString(tex, { throwOnError: true });
}

/** «Ответ: x ∈ …» — плашкой под примером. */
export function Otvet16({ tex, zacherknut }: { tex: string; zacherknut?: boolean }) {
  return (
    <p className={zacherknut ? 'z16-otvet z16-otvet--neverno' : 'z16-otvet'}>
      <span className="z16-otvet__label">{BLOKI_16.otvet}:</span>{' '}
      <span dangerouslySetInnerHTML={{ __html: otvetHtml16(`x\\in${tex}`) }} />
    </p>
  );
}
