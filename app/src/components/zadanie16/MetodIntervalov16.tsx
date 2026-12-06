import type { ReactNode } from 'react';
import { Tex } from '@/components/ui/Tex';
import {
  chetnye16,
  koefTex16,
  korni16,
  mnozhestvoTex16,
  nuliTex16,
  nuzhnyyZnak16,
  otvetDoOdz16,
  otvetMetoda16,
  probnaya16,
  probnayaTex16,
  pryamayaTochki16,
  pryamayaZnaki16,
  standartTex16,
  znakSprava16,
  type MetodIntervalovReshenie16,
} from '@/lib/zadanie16/metod';
import { Chertezh16 } from './Chertezh16';
import { Krupno16, Otvet16 } from './Formula16';

const STROGO = { '>': true, '<': true, '>=': false, '<=': false } as const;
const ZNAK_SLOVOM = { '+': '«$+$»', '-': '«$-$»' } as const;

/**
 * Решение методом интервалов по единой схеме (lib/zadanie16/metod.ts):
 * стандартный вид → нули числителя и знаменателя → прямая → знак в
 * крайнем правом промежутке двумя способами → знаки → ответ.
 */
export function MetodIntervalov16({
  r,
  pered,
}: {
  r: MetodIntervalovReshenie16;
  /** Шаги до схемы (ОДЗ, другой способ) — в том же списке, нумерация сквозная. */
  pered?: ReactNode;
}) {
  const ch = r.mnozhiteli.filter((m) => !m.znamenatel);
  const zn = r.mnozhiteli.filter((m) => m.znamenatel);
  const nuliCh = nuliTex16(ch);
  const nuliZn = nuliTex16(zn);
  const strogo = STROGO[r.znak];
  const sprava = znakSprava16(r);
  const nuzhen = nuzhnyyZnak16(r);
  const chetnye = chetnye16(r);
  const korni = korni16(r);
  const otvet = mnozhestvoTex16(otvetMetoda16(r), korni);
  const doOdz = mnozhestvoTex16(otvetDoOdz16(r), korni);
  const x0 = probnaya16(r);

  return (
    <ol className="z16-shagi z16-mi">
      {pered}
      <li>
        <p className="z16-mi__zag">Стандартный вид</p>
        <p className="z16-card__text">
          <Tex
            text={`Переносим всё влево: справа $0$, слева — ${zn.length > 0 ? 'дробь' : 'произведение'}, разложенн${zn.length > 0 ? 'ая' : 'ое'} на множители до конца.`}
          />
        </p>
        {(r.privedenie ?? []).map((s, i) => (
          <div key={i}>
            {s.text === undefined ? null : (
              <p className="z16-card__text">
                <Tex text={s.text} />
              </p>
            )}
            {s.tex === undefined ? null : <Krupno16 tex={s.tex} />}
          </div>
        ))}
        <Krupno16 tex={standartTex16(r)} />
      </li>

      <li>
        <p className="z16-mi__zag">
          {zn.length > 0 ? 'Нули числителя и знаменателя' : 'Нули множителей'}
        </p>
        {nuliCh === null ? null : (
          <>
            <p className="z16-card__text">
              <Tex
                text={`Нули ${zn.length > 0 ? 'числителя' : 'множителей'} — каждую скобку приравниваем к нулю:`}
              />
            </p>
            <Krupno16 tex={nuliCh} />
          </>
        )}
        {nuliZn === null ? null : (
          <>
            <p className="z16-card__text">Нули знаменателя — при них дробь не определена:</p>
            <Krupno16 tex={nuliZn} />
          </>
        )}
        {chetnye.length === 0 ? null : (
          <p className="z16-card__text">
            <Tex text="Скобки в чётной степени помечаем «!»: через их нули знак не меняется. Пометку переносим и на прямую." />
          </p>
        )}
      </li>

      <li>
        <p className="z16-mi__zag">Числовая прямая</p>
        <p className="z16-card__text">
          <Tex
            text={[
              ch.length === 0
                ? ''
                : strogo
                  ? 'Неравенство строгое — нули числителя выколоты.'
                  : 'Неравенство нестрогое — нули числителя закрашены.',
              zn.length === 0 ? '' : 'Нули знаменателя выколоты всегда.',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        </p>
        <Chertezh16 spec={pryamayaTochki16(r)} />
      </li>

      <li>
        <p className="z16-mi__zag">Знак в крайнем правом промежутке</p>
        <p className="z16-card__text">
          <Tex
            text={`**Способ 1 — знаки коэффициентов при $x$.** При $x$ правее всех нулей каждая скобка имеет знак своего коэффициента при $x$. Заменяем скобки этими знаками и перемножаем:`}
          />
        </p>
        <Krupno16 tex={koefTex16(r)} />
        <p className="z16-card__text">
          <Tex
            text={`**Способ 2 — пробная точка.** Берём число правее всех нулей, например $x=${x0}$, и подставляем:`}
          />
        </p>
        <Krupno16 tex={probnayaTex16(r)} />
        <p className="z16-card__text">
          <Tex text={`Оба способа дают ${ZNAK_SLOVOM[sprava]}.`} />
        </p>
      </li>

      <li>
        <p className="z16-mi__zag">Знаки на промежутках</p>
        <p className="z16-card__text">
          <Tex
            text={
              'Идём справа налево: через нуль нечётной кратности знак меняется' +
              (chetnye.length === 0
                ? '. Чётных кратностей здесь нет — знаки чередуются.'
                : `, через нуль чётной кратности ($x=${chetnye.join('$, $x=')}$, помечен «!») — сохраняется.`)
            }
          />
        </p>
        <Chertezh16 spec={pryamayaZnaki16(r)} />
      </li>

      <li>
        <p className="z16-mi__zag">Ответ</p>
        <p className="z16-card__text">
          <Tex
            text={`Нужен знак ${ZNAK_SLOVOM[nuzhen]}${strogo ? '' : ' или ноль'}: берём промежутки со знаком ${ZNAK_SLOVOM[nuzhen]}${strogo ? '' : ' и закрашенные точки'}.`}
          />
        </p>
        {r.odz === undefined ? null : (
          <p className="z16-card__text">
            <Tex
              text={`Получили $x\\in${doOdz}$. **С учётом ОДЗ** $x\\in${r.odz}$ оставляем только допустимые значения:`}
            />
          </p>
        )}
        <Otvet16 tex={otvet} />
      </li>
    </ol>
  );
}
