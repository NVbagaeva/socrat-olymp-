/**
 * Решение опорной задачи №16 строкой HTML — для листа учителя в
 * генераторе (собирается в браузере, без React). Тексты и порядок шагов
 * — те же, что у components/zadanie16/MetodIntervalov16.tsx и опорной
 * задачи в Teoriya16.tsx: стандартный вид → нули → прямая → знак справа
 * двумя способами → знаки → ответ (с общей прямой, если есть ОДЗ или
 * условие (2)) → обратная замена.
 */

import { katex } from '@/lib/graph/katex';
import { typeset } from '@/lib/tex';
import type { Opornaya16, Razbor16 } from '@/content/teoriya16';
import { chertezhHtml16 } from './chertezhHtml';
import {
  chetnye16,
  koefTex16,
  korni16,
  mnozhestvoTex16,
  nuliTex16,
  nuzhnyyZnak16,
  obshchayaPryamaya16,
  otvetDoOdz16,
  otvetMetoda16,
  peremennaya16,
  probnaya16,
  probnayaTex16,
  pryamayaTochki16,
  pryamayaZnaki16,
  sistemaTex16,
  standartTex16,
  usloviyeSokrashcheniyaTex16,
  znakSprava16,
  ZNAKI_PO_RAZLOZHENIYU,
  type MetodIntervalovReshenie16,
  type ShagPrivedeniya16,
} from './metod';

const STROGO = { '>': true, '<': true, '>=': false, '<=': false } as const;
const ZNAK_SLOVOM = { '+': '«$+$»', '-': '«$-$»' } as const;

const krupno = (tex: string) =>
  `<div class="z16-list-formula">${katex.renderToString(tex, { throwOnError: true, displayMode: true })}</div>`;
const abzac = (text: string) => `<p>${typeset(text)}</p>`;
const zag = (text: string) => `<p class="z16-list-zag">${text}</p>`;

/** «Ответ: x ∈ …». */
export function otvetStrokaHtml16(tex: string): string {
  return `<p class="z16-list-otvet"><b>Ответ:</b> ${katex.renderToString(`x\\in${tex}`, { throwOnError: true })}</p>`;
}

function shagi(xs: readonly ShagPrivedeniya16[]): string {
  return xs
    .map(
      (s) =>
        (s.text === undefined ? '' : abzac(s.text)) + (s.tex === undefined ? '' : krupno(s.tex)),
    )
    .join('');
}

/** Пункты схемы метода интервалов — элементы списка <li>. */
function punktyMetoda(r: MetodIntervalovReshenie16): string[] {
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
  const sokr = (r.sokrashcheno ?? []).length > 0;
  const obshchaya = obshchayaPryamaya16(r);
  const odzSlovo = v === 'x' ? 'ОДЗ' : 'ограничение замены';
  const odzRod = v === 'x' ? 'ОДЗ' : 'ограничения замены';
  const ogr =
    sokr && r.odz !== undefined ? `условие $(2)$ и ${odzSlovo}` : sokr ? 'условие $(2)$' : odzSlovo;
  const sUchetom = [
    sokr ? `**С учётом $(2)$** $${usloviyeSokrashcheniyaTex16(r)}$` : '',
    r.odz === undefined
      ? ''
      : `${sokr ? `и с учётом ${odzRod}` : `**С учётом ${odzRod}**`} $${v}\\in${r.odz}$`,
  ]
    .filter(Boolean)
    .join(' ');

  const out: string[] = [];
  out.push(
    zag('Стандартный вид') +
      abzac(
        `Переносим всё влево: справа $0$, слева — ${zn.length > 0 ? 'дробь' : 'произведение'}, разложенн${zn.length > 0 ? 'ая' : 'ое'} на множители до конца.`,
      ) +
      shagi(r.privedenie ?? []) +
      (sokr
        ? abzac(
            'Сокращаем одинаковые скобки. Сокращать можно, только если они не равны нулю, — поэтому переходим к равносильной системе и нумеруем условия:',
          ) +
          krupno(sistemaTex16(r)) +
          abzac('Решаем неравенство $(1)$ методом интервалов, а условие $(2)$ учтём в ответе.')
        : krupno(standartTex16(r))),
  );
  out.push(
    zag(zn.length > 0 ? 'Нули числителя и знаменателя' : 'Нули множителей') +
      (nuliCh === null
        ? ''
        : abzac(
            `Нули ${zn.length > 0 ? 'числителя' : 'множителей'} — каждую скобку приравниваем к нулю:`,
          ) + krupno(nuliCh)) +
      (nuliZn === null
        ? ''
        : abzac('Нули знаменателя — при них дробь не определена:') + krupno(nuliZn)) +
      (chetnye.length === 0
        ? ''
        : abzac(
            'Скобки в чётной степени помечаем «!»: через их нули знак не меняется. Пометку переносим и на прямую.',
          )),
  );
  out.push(
    zag('Числовая прямая') +
      abzac(
        [
          ch.length === 0
            ? ''
            : strogo
              ? 'Неравенство строгое — нули числителя выколоты.'
              : 'Неравенство нестрогое — нули числителя закрашены.',
          zn.length === 0 ? '' : 'Нули знаменателя выколоты всегда.',
        ]
          .filter(Boolean)
          .join(' '),
      ) +
      chertezhHtml16(pryamayaTochki16(r)),
  );
  out.push(
    zag('Знак в крайнем правом промежутке') +
      abzac(
        `**Способ 1 — знаки коэффициентов при $${v}$.** При $${v}$ правее всех нулей каждая скобка имеет знак своего коэффициента при $${v}$. Заменяем скобки этими знаками и перемножаем:`,
      ) +
      krupno(koefTex16(r)) +
      abzac(
        `**Способ 2 — пробная точка.** Берём число правее всех нулей, например $${v}=${probnaya16(r)}$, и подставляем:`,
      ) +
      krupno(probnayaTex16(r)) +
      abzac(`Оба способа дают ${ZNAK_SLOVOM[sprava]}.`),
  );
  out.push(
    zag('Знаки на промежутках') +
      abzac(ZNAKI_PO_RAZLOZHENIYU) +
      krupno(standartTex16(r)) +
      abzac(
        'Идём справа налево: через нуль нечётной кратности знак меняется' +
          (chetnye.length === 0
            ? '. Чётных кратностей здесь нет — знаки чередуются.'
            : `, через нуль чётной кратности ($${v}=${chetnye.join(`$, $${v}=`)}$, помечен «!») — сохраняется.`),
      ) +
      chertezhHtml16(pryamayaZnaki16(r)),
  );
  out.push(
    zag('Ответ') +
      abzac(
        `Нужен знак ${ZNAK_SLOVOM[nuzhen]}${strogo ? '' : ' или ноль'}: берём промежутки со знаком ${ZNAK_SLOVOM[nuzhen]}${strogo ? '' : ' и закрашенные точки'}.`,
      ) +
      (obshchaya === null
        ? ''
        : abzac(
            `${sokr ? 'Решение $(1)$' : 'Получили'}: $${v}\\in${doOdz}$. ${sUchetom} оставляем только допустимые значения.`,
          ) +
          abzac(
            `Отмечаем на общей прямой: верхняя штриховка — ${sokr ? 'решение $(1)$' : 'решение неравенства'}, нижняя — ${ogr}. В ответ идёт пересечение:`,
          ) +
          chertezhHtml16(obshchaya)) +
      (r.obratnaya === undefined ? otvetStrokaHtml16(otvet) : krupno(`${v}\\in${otvet}`)),
  );
  if (r.obratnaya !== undefined) {
    out.push(
      zag('Обратная замена') + shagi(r.obratnaya.shagi) + otvetStrokaHtml16(r.obratnaya.otvet),
    );
  }
  return out;
}

/** Решение с ответом: опорная задача или разбор задания работы. */
type SOtvetom16 = Razbor16 & { otvet: string };

/** Пункты полного решения: шаги до схемы, схема, ответ. */
function punktyOpornoy(o: SOtvetom16): string[] {
  const pered = o.shagi.map(
    (s, i) =>
      typeset(s) +
      (i === o.shagi.length - 1 && o.chertezh !== undefined ? chertezhHtml16(o.chertezh) : ''),
  );
  if (o.mi !== undefined) {
    return [...pered, ...punktyMetoda(o.mi)];
  }
  const hvost =
    (o.chertezh === undefined || o.shagi.length > 0 ? '' : chertezhHtml16(o.chertezh)) +
    otvetStrokaHtml16(o.otvet);
  return pered.length === 0 ? [hvost] : [...pered.slice(0, -1), pered[pered.length - 1] + hvost];
}

/** Полное решение опорной задачи одним списком. */
export function reshenieOpornoyHtml16(o: SOtvetom16): string {
  return `<ol class="z16-list-shagi">${punktyOpornoy(o)
    .map((s) => `<li>${s}</li>`)
    .join('')}</ol>`;
}

/**
 * То же по частям — для листа учителя: длинное решение переносится на
 * следующую страницу между пунктами, нумерация продолжается (start).
 */
export function reshenieOpornoyChasti16(o: SOtvetom16): string[] {
  return punktyOpornoy(o).map(
    (s, i) => `<ol class="z16-list-shagi" start="${i + 1}"><li>${s}</li></ol>`,
  );
}

/**
 * Краткий образец для листа ученика: стандартный вид (или система после
 * сокращения), прямая со знаками, общая прямая с ограничением — и ответ.
 * Полное решение с обоими способами знака — на листе учителя.
 */
export function obrazecKratkoHtml16(o: Opornaya16): string {
  const r = o.mi;
  if (r === undefined) {
    return reshenieOpornoyHtml16(o);
  }
  const sokr = (r.sokrashcheno ?? []).length > 0;
  const obshchaya = obshchayaPryamaya16(r);
  const v = peremennaya16(r);
  const otvet = mnozhestvoTex16(otvetMetoda16(r), korni16(r));
  const pered = o.shagi.map((s) => `<li>${typeset(s)}</li>`).join('');
  const punkty = [
    zag('Стандартный вид') + krupno(sokr ? sistemaTex16(r) : standartTex16(r)),
    zag('Знаки на промежутках') +
      (sokr ? krupno(standartTex16(r)) : '') +
      chertezhHtml16(pryamayaZnaki16(r)),
    ...(obshchaya === null ? [] : [zag('С учётом ограничений') + chertezhHtml16(obshchaya)]),
    r.obratnaya === undefined
      ? otvetStrokaHtml16(otvet)
      : krupno(`${v}\\in${otvet}`) + zag('Обратная замена') + otvetStrokaHtml16(r.obratnaya.otvet),
  ];
  return `<ol class="z16-list-shagi">${pered}${punkty.map((x) => `<li>${x}</li>`).join('')}</ol>`;
}
