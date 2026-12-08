import { matem } from '@/lib/oge/matem';
import type { Zadacha } from '@/lib/oge/chislovaya-pryamaya/tipy';
import { typesetKrupno } from '@/lib/tex';
import { KoordinatnayaPryamaya } from './KoordinatnayaPryamaya';

/**
 * Текст условия с крупными дробями: в задании 7 дроби — сам предмет
 * вопроса (37/7, 9/14), строчные \tfrac в условии и вариантах не
 * читаются. Как «Опорные задачи» №11 — typesetKrupno (lib/tex.ts).
 * В разборе дроби строчные, как везде на сайте (общий Reshenie).
 */
const krupno = (s: string) => typesetKrupno(matem(s.replace(/\\frac/g, '\\dfrac')));

function TekstKrupno({ s }: { s: string }) {
  return <span dangerouslySetInnerHTML={{ __html: krupno(s) }} />;
}

/**
 * Условие задачи задания 7 в порядке ФИПИ: текст, рисунок (координатная
 * прямая), вопрос, варианты «1) … 2) …». Без состояния — для страницы и
 * тренажёра. Абзацы — классы общих карточек (.oge-vopros__tekst).
 */
export function UslovieZadachi({ z }: { z: Zadacha }) {
  return (
    <>
      <p className="oge-vopros__tekst">
        <TekstKrupno s={z.tekst} />
      </p>
      {z.risunok === undefined ? null : (
        <figure className="chp-risunok">
          <KoordinatnayaPryamaya p={z.risunok} />
        </figure>
      )}
      {z.vopros === undefined ? null : (
        <p className="oge-vopros__tekst">
          <TekstKrupno s={z.vopros} />
        </p>
      )}
      {z.varianty === undefined ? null : (
        <ol className="chp-varianty" aria-label="Варианты ответа">
          {z.varianty.map((v, i) => (
            <li key={i}>
              <span className="chp-varianty__nomer">{i + 1})</span>
              <TekstKrupno s={v} />
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
