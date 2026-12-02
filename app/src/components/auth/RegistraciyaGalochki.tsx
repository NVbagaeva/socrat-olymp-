'use client';

import '@/components/account/account.css';
import { Checkbox } from '@/components/ui';
import { REGISTER_FORM } from '@/content/auth';
import { legalDocs } from '@/content/legal/documents';
import { OFERTA_HREF, rekvizityVidny } from '@/lib/legal/prodavets';

export interface Galochki {
  /** Соглашение (и оферта) и согласие на обработку ПДн — одной галочкой. */
  dokumenty: boolean;
  /** «Мне есть 14 лет, либо регистрация согласована с родителем». */
  vozrast: boolean;
  /** Необязательная: письма о подготовке к ЕГЭ (…_pisma_soglasie.sql). */
  pisma: boolean;
}

/**
 * Галочки регистрации (docs/registraciya.md). По умолчанию сняты; первые
 * две обязательны, третья — письма о подготовке к ЕГЭ — нет.
 * Ссылки открываются в новой вкладке, чтобы не потерять заполненную
 * форму. Первая пишет в журнал согласий два документа — соглашение и
 * согласие на обработку ПДн, вторая — vozrast_14.
 */
export function RegistraciyaGalochki({
  value,
  onChange,
  disabled = false,
}: {
  value: Galochki;
  onChange: (next: Galochki) => void;
  disabled?: boolean;
}) {
  const t = REGISTER_FORM.galochki;
  return (
    <div className="consent-checks">
      <Checkbox
        name="accept-dokumenty"
        checked={value.dokumenty}
        disabled={disabled}
        onChange={(e) => onChange({ ...value, dokumenty: e.target.checked })}
      >
        {t.dokumenty.prinimayu}{' '}
        <a href={legalDocs.soglashenie.href} target="_blank" rel="noopener">
          {t.dokumenty.soglashenie}
        </a>
        {rekvizityVidny ? (
          <>
            {' '}
            {t.dokumenty.i}{' '}
            <a href={OFERTA_HREF} target="_blank" rel="noopener">
              {t.dokumenty.oferta}
            </a>
          </>
        ) : null}
        {t.dokumenty.dayu}{' '}
        <a href={legalDocs.soglasie.href} target="_blank" rel="noopener">
          {t.dokumenty.soglasie}
        </a>{' '}
        {t.dokumenty.po}{' '}
        <a href={legalDocs.politika.href} target="_blank" rel="noopener">
          {t.dokumenty.politika}
        </a>
      </Checkbox>
      <Checkbox
        name="accept-vozrast"
        checked={value.vozrast}
        disabled={disabled}
        onChange={(e) => onChange({ ...value, vozrast: e.target.checked })}
      >
        {t.vozrast}
      </Checkbox>
      <Checkbox
        name="accept-pisma"
        checked={value.pisma}
        disabled={disabled}
        onChange={(e) => onChange({ ...value, pisma: e.target.checked })}
      >
        {t.pisma.tekst} <span className="consent-checks__neobyaz">{t.pisma.neobyaz}</span>
      </Checkbox>
    </div>
  );
}
