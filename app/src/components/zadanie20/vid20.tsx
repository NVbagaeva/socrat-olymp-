import type { ReactNode } from 'react';
import { Tex } from '@/components/ui/Tex';
import { Etapy19, Uslovie19 } from '@/components/zadanie19/Chasti19';
import type { Etap20, OtvetPunkta20, Zadacha20 } from '@/content/teoriya20/tipy';
import { METODY_20 } from '@/content/teoriya20/metody';
import type { Uroven20 } from '@/content/teoriya20/tipy';

/**
 * Задача а-б-в, набранная на сервере: формулы свёрстаны KaTeX на сборке,
 * в браузер уходит готовая вёрстка и ответы пунктов для проверки.
 */

export interface PunktView20 {
  bukva: string;
  vopros: ReactNode;
  otvet: OtvetPunkta20;
  otvetTekst: ReactNode;
  podskazki: ReactNode[];
  dogadatsya: ReactNode;
  zapis: ReactNode;
}

export interface ZadachaView20 {
  id: string;
  nazvanie: string;
  uroven: Uroven20;
  /** Методы задачи словами: «Метод 1. Оценка плюс пример». */
  metody: string[];
  metodGlavnyy: number;
  uslovie: ReactNode;
  zagotovka: { dogadatsya: ReactNode; zapis: ReactNode } | null;
  punkty: PunktView20[];
}

function Abzacy({ text }: { text: readonly string[] }) {
  return (
    <>
      {text.map((t) => (
        <p className="z16-card__text" key={t}>
          <Tex text={t} />
        </p>
      ))}
    </>
  );
}

function Zapis({ etapy }: { etapy: readonly Etap20[] }) {
  return <Etapy19 etapy={etapy} />;
}

export function zadachaView20(z: Zadacha20): ZadachaView20 {
  return {
    id: z.id,
    nazvanie: z.nazvanie,
    uroven: z.uroven,
    metody: z.metody.map((m) => `${m}. ${METODY_20[m - 1] ?? ''}`),
    metodGlavnyy: z.metody[0] ?? 0,
    uslovie: <Uslovie19 text={z.uslovie} />,
    zagotovka:
      z.zagotovka === undefined
        ? null
        : {
            dogadatsya: <Abzacy text={z.zagotovka.dogadatsya} />,
            zapis: <Zapis etapy={z.zagotovka.zapis} />,
          },
    punkty: z.punkty.map((p) => ({
      bukva: p.bukva,
      vopros: <Tex text={p.vopros} />,
      otvet: p.otvet,
      otvetTekst: <Tex text={p.otvetTekst} />,
      podskazki: p.podskazki.map((s) => <Tex text={s} key={s} />),
      dogadatsya: <Abzacy text={p.dogadatsya} />,
      zapis: <Zapis etapy={p.zapis} />,
    })),
  };
}
