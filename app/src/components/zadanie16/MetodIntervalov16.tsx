import type { ReactNode } from 'react';
import { Tex } from '@/components/ui/Tex';
import {
  chetnye16,
  koefTex16,
  korni16,
  mnozhestvoTex16,
  nuliTex16,
  nuzhnyyZnak16,
  peremennaya16,
  obshchayaPryamaya16,
  otvetDoOdz16,
  otvetMetoda16,
  probnaya16,
  probnayaTex16,
  pryamayaTochki16,
  pryamayaZnaki16,
  sistemaTex16,
  standartTex16,
  ZNAKI_PO_RAZLOZHENIYU,
  usloviyeSokrashcheniyaTex16,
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
  const v = peremennaya16(r);
  const nuliCh = nuliTex16(ch, v);
  const nuliZn = nuliTex16(zn, v);
  const strogo = STROGO[r.znak];
  const sprava = znakSprava16(r);
  const nuzhen = nuzhnyyZnak16(r);
  const chetnye = chetnye16(r);
  const korni = korni16(r);
  const otvet = mnozhestvoTex16(otvetMetoda16(r), korni);
  const doOdz = mnozhestvoTex16(otvetDoOdz16(r), korni);
  const x0 = probnaya16(r);
  const sokr = (r.sokrashcheno ?? []).length > 0;
  const obshchaya = obshchayaPryamaya16(r);
  const uslovie2 = usloviyeSokrashcheniyaTex16(r);
  /* После замены ОДЗ задачи уже учтена, ограничение — условие замены (t > 0). */
  const odzSlovo = v === 'x' ? 'ОДЗ' : 'ограничение замены';
  const ogr =
    sokr && r.odz !== undefined ? `условие $(2)$ и ${odzSlovo}` : sokr ? 'условие $(2)$' : odzSlovo;
  const sUchetom = [
    sokr ? `**С учётом $(2)$** $${uslovie2}$` : '',
    r.odz === undefined
      ? ''
      : `${sokr ? `и с учётом ${v === 'x' ? 'ОДЗ' : 'ограничения замены'}` : `**С учётом ${v === 'x' ? 'ОДЗ' : 'ограничения замены'}**`} $${v}\\in${r.odz}$`,
  ]
    .filter(Boolean)
    .join(' ');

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
        {sokr ? (
          <>
            <p className="z16-card__text">
              <Tex text="Сокращаем одинаковые скобки. Сокращать можно, только если они не равны нулю, — поэтому переходим к равносильной системе и нумеруем условия:" />
            </p>
            <Krupno16 tex={sistemaTex16(r)} />
            <p className="z16-card__text">
              <Tex text="Решаем неравенство $(1)$ методом интервалов, а условие $(2)$ учтём в ответе." />
            </p>
          </>
        ) : (
          <Krupno16 tex={standartTex16(r)} />
        )}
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
            text={`**Способ 1 — знаки коэффициентов при $${v}$.** При $${v}$ правее всех нулей каждая скобка имеет знак своего коэффициента при $${v}$. Заменяем скобки этими знаками и перемножаем:`}
          />
        </p>
        <Krupno16 tex={koefTex16(r)} />
        <p className="z16-card__text">
          <Tex
            text={`**Способ 2 — пробная точка.** Берём число правее всех нулей, например $${v}=${x0}$, и подставляем:`}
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
          <Tex text={ZNAKI_PO_RAZLOZHENIYU} />
        </p>
        <Krupno16 tex={standartTex16(r)} />
        <p className="z16-card__text">
          <Tex
            text={
              'Идём справа налево: через нуль нечётной кратности знак меняется' +
              (chetnye.length === 0
                ? '. Чётных кратностей здесь нет — знаки чередуются.'
                : `, через нуль чётной кратности ($${v}=${chetnye.join(`$, $${v}=`)}$, помечен «!») — сохраняется.`)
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
        {obshchaya === null ? null : (
          <>
            <p className="z16-card__text">
              <Tex
                text={`${sokr ? 'Решение $(1)$' : 'Получили'}: $${v}\\in${doOdz}$. ${sUchetom} оставляем только допустимые значения.`}
              />
            </p>
            <p className="z16-card__text">
              <Tex
                text={`Отмечаем на общей прямой: верхняя штриховка — ${sokr ? 'решение $(1)$' : 'решение неравенства'}, нижняя — ${ogr}. В ответ идёт пересечение:`}
              />
            </p>
            <Chertezh16 spec={obshchaya} />
          </>
        )}
        {r.obratnaya === undefined ? (
          <Otvet16 tex={otvet} />
        ) : (
          <Krupno16 tex={`${v}\\in${otvet}`} />
        )}
      </li>

      {r.obratnaya === undefined ? null : (
        <li>
          <p className="z16-mi__zag">Обратная замена</p>
          {r.obratnaya.shagi.map((s, i) => (
            <div key={i}>
              {s.text === undefined ? null : (
                <p className="z16-card__text">
                  <Tex text={s.text} />
                </p>
              )}
              {s.tex === undefined ? null : <Krupno16 tex={s.tex} />}
            </div>
          ))}
          <Otvet16 tex={r.obratnaya.otvet} />
        </li>
      )}
    </ol>
  );
}
