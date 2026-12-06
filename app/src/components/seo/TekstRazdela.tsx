import { SeoTekstBlok } from '@/components/seo/SeoTekst';
import { tekstRazdela } from '@/content/seo/razdely';
import { nomerPoKodu } from '@/lib/paths';

/** Текст под вкладкой «О задании» раздела банка (content/seo/razdely.ts). */
export function TekstRazdela({ kod }: { kod: string }) {
  const n = nomerPoKodu(kod);
  const t = n === null ? null : tekstRazdela(n);
  if (t === null) return null;
  return <SeoTekstBlok tekst={t} id={`razdel-seo-${kod}`} />;
}
