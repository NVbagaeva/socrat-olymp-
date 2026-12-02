/**
 * Текст оферты: src/content/legal/oferta.md с подстановками. Реквизиты —
 * из prodavets.json и operator.json, сроки и цены — из конфига тарифов
 * (lib/tarify/config.ts): поменяли цену там — поменялась и оферта.
 *
 * Чистые функции без обращения к диску: страница читает файл сама
 * (lib/legal/documents.ts), скрипт docs/oferta.md — тоже.
 */

import {
  DO_EGE,
  DO_EGE_KONETS_PRODAZH,
  FLAGI,
  PERIOD_DNEY,
  PLATNYE,
  PROBNYY,
  rubli,
  TSENA_30,
  TSENA_DO_EGE,
  type Rol,
} from '@/lib/tarify/config';
import { prodavets } from './prodavets';

const MESYATSY = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

/** «2027-02-01» → «1 февраля 2027». */
export function dataSlovami(iso: string): string {
  const [g, m, d] = iso.split('-').map(Number);
  return `${d} ${MESYATSY[(m ?? 1) - 1]} ${g}`;
}

const MESYATSY_GDE = [
  'январе',
  'феврале',
  'марте',
  'апреле',
  'мае',
  'июне',
  'июле',
  'августе',
  'сентябре',
  'октябре',
  'ноябре',
  'декабре',
];

/** Предыдущий день: «2027-02-01» → «2027-01-31». */
function nakanune(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Строка списка тарифов: цена за 30 дней и ступени «До ЕГЭ». */
function strokaTarifa(rol: Rol): string {
  const t = PLATNYE[rol];
  const stupeni = t.doEge.map((stupen, i) => {
    const sleduyushchaya = t.doEge[i + 1]?.s ?? DO_EGE_KONETS_PRODAZH;
    const posledniy = nakanune(sleduyushchaya);
    /* Ступень ровно на календарный месяц — «в феврале 2027». */
    const tselyyMesyats =
      stupen.s.endsWith('-01') &&
      sleduyushchaya.endsWith('-01') &&
      stupen.s.slice(0, 7) === posledniy.slice(0, 7);
    const kogda =
      i === 0
        ? `при оплате по ${dataSlovami(posledniy)}`
        : tselyyMesyats
          ? `в ${MESYATSY_GDE[Number(stupen.s.slice(5, 7)) - 1]} ${stupen.s.slice(0, 4)}`
          : `с ${dataSlovami(stupen.s)} по ${dataSlovami(posledniy)}`;
    return `${rubli(stupen.tsena)} ${kogda}`;
  });
  return (
    `- **«${t.nazvanie}»** — ${rubli(t.tsena30)} за ${PERIOD_DNEY} дней. ` +
    `«До ЕГЭ» (доступ до ${dataSlovami(DO_EGE.data)}): ${stupeni.join('; ')}. ` +
    `С ${dataSlovami(DO_EGE_KONETS_PRODAZH)} срок «До ЕГЭ» не продаётся.`
  );
}

/**
 * Один тариф (флаг price_ladder выключен): одна цена для ученика и
 * учителя, роли различаются тем, что открывается.
 */
function odinTarif(): string {
  return (
    `- **Тариф** — ${rubli(TSENA_30)} за ${PERIOD_DNEY} дней или ${rubli(TSENA_DO_EGE)} ` +
    `«До ЕГЭ» (доступ до ${dataSlovami(DO_EGE.data)}). С ${dataSlovami(DO_EGE_KONETS_PRODAZH)} ` +
    'срок «До ЕГЭ» не продаётся.\n' +
    `- Цена одна для ученика и учителя. Ученику Тариф открывает всё для самостоятельной подготовки (Тариф «${PLATNYE.uchenik.nazvanie}»), учителю — ещё и классы, домашние задания и листы учителя (Тариф «${PLATNYE.repetitor.nazvanie}»). Роль выбирается при регистрации.`
  );
}

/** Пробный доступ — с флагом trial_7_days; без него раздел 5 говорит, что его нет. */
const PROBNYY_TEKST = FLAGI.trial7Days
  ? {
      termin: `бесплатный доступ ко всем функциям Тарифа на ${PROBNYY.dney} дней.`,
      dogovor:
        'Для Пробного доступа отдельная оплата не нужна: договор на Пробный доступ заключается, когда Пользователь включает его в Личном кабинете.',
      razdel: [
        `5.1. Пробный доступ открывает все функции Тарифа выбранной роли — «${PLATNYE.uchenik.nazvanie}» или «${PLATNYE.repetitor.nazvanie}» — на ${PROBNYY.dney} дней.`,
        '5.2. Пробный доступ бесплатный и даётся один раз на аккаунт. Привязывать банковскую карту не нужно.',
        '5.3. Когда Пробный доступ заканчивается, аккаунт возвращается к бесплатному доступу. Ничего не списывается, прогресс сохраняется.',
      ].join('\n\n'),
    }
  : {
      termin:
        'бесплатный доступ ко всем функциям Тарифа на ограниченный срок, если Исполнитель его предоставляет (раздел 5).',
      dogovor: 'Пробный доступ сейчас не предоставляется (раздел 5).',
      razdel: [
        '5.1. Пробный доступ сейчас не предоставляется. Если Исполнитель его откроет, условия появятся в новой редакции оферты.',
        '5.2. Без оплаты и без срока открыта часть Сайта — она перечислена на странице тарифов Сайта в колонке «Бесплатно» (пункт 2.3).',
      ].join('\n\n'),
    };

/** Подставить реквизиты, сроки и цены в текст оферты. */
export function zapolnitOfertu(md: string): string {
  const tarify = FLAGI.priceLadder
    ? (['uchenik', 'repetitor'] as const).map(strokaTarifa).join('\n')
    : odinTarif();
  return md
    .replaceAll('[ТАРИФЫ]', tarify)
    .replaceAll(
      '[ЦЕНА_ДО_ЕГЭ]',
      FLAGI.priceLadder
        ? 'Цена Тарифа «До ЕГЭ» зависит от даты оплаты: чем ближе экзамен, тем она ниже.'
        : 'Цена Тарифа «До ЕГЭ» одна при любой дате оплаты до окончания продаж.',
    )
    .replaceAll('[ПРОБНЫЙ_ТЕРМИН]', PROBNYY_TEKST.termin)
    .replaceAll('[ПРОБНЫЙ_ДОГОВОР]', PROBNYY_TEKST.dogovor)
    .replaceAll('[ПРОБНЫЙ_РАЗДЕЛ]', PROBNYY_TEKST.razdel)
    .replaceAll('[ФИО]', prodavets.fio)
    .replaceAll('[СТАТУС]', prodavets.statusPolnostyu)
    .replaceAll('[ИНН]', prodavets.inn)
    .replaceAll('[ПОЧТА]', prodavets.pochta)
    .replaceAll('[ПРОБНЫЙ_ДНЕЙ]', String(PROBNYY.dney))
    .replaceAll('[ПЕРИОД_ДНЕЙ]', String(PERIOD_DNEY))
    .replaceAll('[ДО_ЕГЭ]', dataSlovami(DO_EGE.data));
}
