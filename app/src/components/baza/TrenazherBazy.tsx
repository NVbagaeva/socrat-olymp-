'use client';

import { useMemo } from 'react';
import './sootvetstvie.css';
import type { GruppaVybora } from '@/components/tasks/trening';
import { TrenazherBanka } from '@/components/tasks/trening/bank/TrenazherBanka';
import { shagiIzEtapov, voprosyIzRazbora } from '@/components/tasks/trening/bank/shagi';
import type { RazdelBanka } from '@/components/tasks/trening/bank/types';
import { OTVET_PODPIS, OTVET_POLE } from '@/content/baza/razdely';
import { tekstyTrenazheraBanka } from '@/content/treningBanka';
import { KLYUCH_BAZY } from '@/lib/baza/bank';
import { brauzerRazdela } from '@/lib/baza/dannye';
import { prochitat, tipOtpechatka } from '@/lib/baza/secret';
import type { Resheno, ZadachaLite } from '@/lib/baza/types';
import { kartinkaBazy } from '@/lib/kartinkiZadach';
import { levelInfo } from '@/lib/level';
import type { KatalogBanka } from '@/lib/trening/bank';

const GRUPP: Record<number, string> = {
  1: 'одной',
  2: 'двух',
  3: 'трёх',
  4: 'четырёх',
  5: 'пяти',
  6: 'шести',
  7: 'семи',
  8: 'восьми',
  9: 'девяти',
  10: 'десяти',
  11: 'одиннадцати',
  12: 'двенадцати',
  13: 'тринадцати',
  14: 'четырнадцати',
  15: 'пятнадцати',
  16: 'шестнадцати',
  17: 'семнадцати',
  18: 'восемнадцати',
  19: 'девятнадцати',
  20: 'двадцати',
};

/**
 * Тренажёр задания базы — общий тренажёр по банку (как у №6, №7, №10
 * профиля): режимы, выбор тем, подсказка-вопросы, разбор по шагам,
 * работа над ошибками. Раздел базы подключается данными: банк и
 * прототипы грузятся по номеру задания (lib/baza/dannye.ts).
 */
export function TrenazherBazy({
  slug,
  base,
  gruppy,
  nazvaniyaTekst,
  katalog,
}: {
  slug: string;
  base: string;
  gruppy: GruppaVybora[];
  nazvaniyaTekst: Record<string, string>;
  katalog: KatalogBanka;
}) {
  const razdel = useMemo<RazdelBanka<ZadachaLite, Resheno>>(() => {
    const b = brauzerRazdela(slug);
    return {
      /* Раздел закладок, истории и сессии — свой у базы. */
      razdel: `baza-${slug}`,
      bazaNo: Number(slug),
      klyuch: KLYUCH_BAZY,
      log: b.log,
      vybor: b.vybor,
      zagruzka: b.zagruzka,
      T: tekstyTrenazheraBanka({
        nomer: Number(slug),
        grupp: GRUPP[gruppy.length] ?? 'нескольких',
        istochniki: { vse: 'Все', fipi: 'Исходные', new: 'Сгенерированные' },
      }),
      proverit: prochitat,
      /* Подсказка в поле — по типу ответа задачи (№6: число, номера, любой). */
      placeholder: (z) => OTVET_POLE[tipOtpechatka(z.seal)],
      podpisOtveta: (z) => OTVET_PODPIS[tipOtpechatka(z.seal)],
      /* Чертёж условия (№12), таблица соответствия: строит прототип на сборке. */
      pod: (z) =>
        z.risunok === undefined ? null : (
          <div
            className="trn-risunok"
            dangerouslySetInnerHTML={{
              /* Таблица соответствия с формулами $…$ (data-tex) — набрать KaTeX. */
              __html: z.risunok.includes(' data-tex>') ? b.zagruzka.nabrat(z.risunok) : z.risunok,
            }}
          />
        ),
      /* Картинка сюжета: справа от условия, общая у задач с тем же сюжетом. */
      kartinka: (z) => {
        const k = kartinkaBazy(`b${slug}`, z.kartinka);
        return k === undefined ? undefined : { src: k.src, src280: k.src280, alt: k.alt };
      },
      shagi: (s) => shagiIzEtapov(s.etapy),
      voprosy: (s) => voprosyIzRazbora(s.hints),
      zadachaHref: (id) =>
        `${levelInfo('base').bankBase}/${slug}/trenazher/?zadacha=${encodeURIComponent(id)}`,
      /* Все задачи строит генератор: выбора «исходные / сгенерированные» нет. */
      bezIstochnika: true,
    };
  }, [slug, gruppy.length]);
  return (
    <TrenazherBanka
      razdel={razdel}
      base={base}
      gruppy={gruppy}
      nazvaniyaTekst={nazvaniyaTekst}
      katalog={katalog}
    />
  );
}
