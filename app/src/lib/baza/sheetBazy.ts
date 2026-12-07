/**
 * Печатный лист генератора базы на общем шаблоне lib/sheet: модель листа
 * (generatorBazy.ts) раскладывает общий сборщик lib/sheetList.ts.
 *
 *   Ученик  — условия, у №12 чертёж условия, строка «Ответ: ____».
 *   Учитель — ключ ответов, ответ у каждой задачи и краткий разбор по
 *             этапам решателя прототипа.
 */

import type { GenConfig } from '@/lib/generator/obshchiy/types';
import { shirinaRisunka } from '@/lib/planimetriya/shirina';
import { listSheetSpec, razborKuski, type ListVid } from '@/lib/sheetList';
import type { ModelListaBazy } from './generatorBazy';
import { otvetBazy, razborBazy, risunokHtml, uslovieBazy } from './listBazy';
import type { ZadachiBazy } from './predprosmotrBazy';
import type { ZadachaLite } from './types';

/**
 * Ширина рисунка на листе, мм. Графики, диаграммы и таблицы №3 (движок
 * lib/baza/z03/grafik.ts) читают по клеткам — их печатаем почти в
 * натуральную величину (не шире 100 мм и не выше 80 мм), иначе подписи
 * осей выходят мельче 6 pt.
 */
function shirinaNaListe(svg: string): number {
  if (!svg.includes('data-engine="baza-grafik"')) return shirinaRisunka(svg);
  const w = Number(/width="([0-9.]+)"/.exec(svg)?.[1] ?? 0);
  const h = Number(/height="([0-9.]+)"/.exec(svg)?.[1] ?? 0);
  return Math.round(Math.min(100, w * 0.24, h > 0 ? (80 * w) / h : Infinity));
}

export interface SborkaBazy {
  config: GenConfig;
  model: ModelListaBazy;
  dannye: ZadachiBazy;
}

/** Ширина таблицы соответствия (№2) на листе, мм: под условием, во всю строку. */
const SHIRINA_TABLICY_MM = 150;

/** Наименьший кегль подписи на печатном листе, pt. */
export const MIN_PT_NA_LISTE = 9;
/** Ширина строки листа (тело карточки задачи), мм — шире рисунок не встанет. */
const STROKA_MM = 158;
const MM_V_PT = 25.4 / 72;

/**
 * Ширина графика блока «график + таблица» (№7) на листе, мм: такая, чтобы
 * самая мелкая подпись вышла не меньше MIN_PT_NA_LISTE. Подписи графиков
 * заданы в единицах viewBox (font-size), поэтому ширина считается от
 * самого мелкого кегля: мм на единицу = 9 pt / кегль. Шире строки график
 * не ставим: тогда подписи мельче (это ловит scripts/check-baza.mjs).
 */
export function shirinaGrafikaMm(svg: string): number {
  const w = Number(/viewBox="[-0-9.]+ [-0-9.]+ ([0-9.]+) [0-9.]+"/.exec(svg)?.[1] ?? 0);
  const kegli = [...svg.matchAll(/font-size="([0-9.]+)"/g)].map((m) => Number(m[1]));
  if (w === 0 || kegli.length === 0) return STROKA_MM;
  const mmNaEdinicu = (MIN_PT_NA_LISTE * MM_V_PT) / Math.min(...kegli);
  return Math.min(STROKA_MM, Math.ceil(w * mmNaEdinicu));
}

/** Таблице справа от графика нужно не меньше, мм (две колонки по 9 pt). */
const TABLICA_RYADOM_MM = 60;

/** Графики в блоке «график + таблица» — с шириной на печати. Узкий
    график ставится рядом с таблицей: задача ниже и входит под шапку
    первой страницы. Широкий — над таблицей. */
function grafikiBlokaNaListe(html: string): string {
  let shire = 0;
  const s = html.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g, (svg) => {
    const mm = shirinaGrafikaMm(svg);
    shire = Math.max(shire, mm);
    return svg
      .replace(/ style="max-width:100%;height:auto"/, '')
      .replace(/^<svg\b/, `<svg data-list-mm="${mm}" style="width:${mm}mm;height:auto"`);
  });
  const ryadom = shire > 0 && shire + 4 + TABLICA_RYADOM_MM <= STROKA_MM;
  return ryadom
    ? s.replace(
        '<div class="baza-sootv-blok">',
        '<div class="baza-sootv-blok baza-sootv-blok--ryadom">',
      )
    : s;
}

/** Рисунок условия на листе: чертёж (№12) — по своей ширине, таблица
    соответствия (№2), список утверждений (№8) и блок «график + таблица»
    (№7) — широкими, поэтому под условием. */
function risunokNaListe(risunok: string | undefined) {
  if (risunok === undefined) return null;
  if (risunok.startsWith('<div class="baza-sootv-blok"'))
    return { svg: grafikiBlokaNaListe(risunokHtml(risunok)), width: SHIRINA_TABLICY_MM };
  if (risunok.startsWith('<table') || risunok.startsWith('<ol'))
    return { svg: risunokHtml(risunok), width: SHIRINA_TABLICY_MM };
  return { svg: risunok, width: shirinaNaListe(risunok) };
}

/** Описание листа базы для buildDocument (lib/sheetList.ts). */
export function sheetSpecBazy(o: SborkaBazy, vid: ListVid) {
  const { config, dannye } = o;
  const spec = listSheetSpec<ZadachaLite>(
    {
      chip: config.sheet.chip,
      cls: 'baza',
      model: o.model,
      zadacha: (id) => dannye.zadacha(id),
      id: (z) => z.id,
      uslovie: (z) => ({
        html: uslovieBazy(z),
        figure: risunokNaListe(z.risunok),
      }),
      otvet: (z) => otvetBazy(dannye.reshit(z).otvet),
      razbor: (z) => razborKuski(razborBazy(dannye.reshit(z).etapy), 'baza'),
      teoriya: () => [],
      /* Разобранных примеров у базы нет (generatorBazy.ts). */
      primer: () => '',
    },
    vid,
  );
  /* Курс в шапке и подвале — «Базовая математика», а не профиль. */
  const course = config.sheet.course;
  return {
    ...spec,
    head: { ...spec.head, course },
    foot: { ...spec.foot, course },
  };
}
