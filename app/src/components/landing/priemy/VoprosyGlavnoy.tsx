import { SeoTekstBlok, type SeoVopros } from '@/components/seo/SeoTekst';
import { TARIFY } from '@/content/tarify';
import type { Level } from '@/lib/level';
import './priemy.css';

/* На главной базы этот вопрос лишний: посетитель уже там. Сравнение по
   началу текста — если вопрос в content/tarify.ts переименуют, он просто
   снова появится на базе, ничего не сломается. */
const TOLKO_PROFIL = 'Подойдёт, если ребёнок сдаёт базу';

/**
 * «Вопросы и ответы» в конце главной — те же вопросы, что на /tarify/
 * (content/tarify.ts → voprosy): новый текст писать не нужно, правка
 * в одном месте меняет обе страницы.
 *
 * Нативный <details> (SeoTekstBlok): без JS, ответы есть в HTML для
 * поиска, с разметкой schema.org FAQPage.
 *
 * kolichestvo — сколько вопросов показать: на главной хватает 5–6,
 * полный список — на тарифах. level='base' — без вопроса «подойдёт ли
 * для базы».
 */
export function VoprosyGlavnoy({
  kolichestvo = 6,
  level = 'profile',
}: {
  kolichestvo?: number;
  level?: Level;
}) {
  const spisok = TARIFY.voprosy.spisok.filter(
    (v) => level === 'profile' || !v.vopros.startsWith(TOLKO_PROFIL),
  );
  const items: SeoVopros[] = spisok.slice(0, kolichestvo).map((v) => ({
    q: v.vopros,
    a: v.otvet,
    ...('ssylka' in v && v.ssylka ? { link: { label: v.ssylka.tekst, href: v.ssylka.href } } : {}),
  }));
  return (
    <section className="pr-voprosy" aria-label={TARIFY.voprosy.zagolovok}>
      <div className="wrap">
        <SeoTekstBlok
          id="glavnaya-voprosy"
          tekst={{ sections: [], faq: { title: TARIFY.voprosy.zagolovok, items } }}
        />
      </div>
    </section>
  );
}
