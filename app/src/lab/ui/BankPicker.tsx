'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { topicAllowed, urovniPodtipa } from '@/lib/generator/obshchiy/state';
import type { GenSubtype, Level, SourceId } from '@/lib/generator/obshchiy/types';
import { potratitProbnuyu } from '@/lib/tarify/dostup';
import { TARIFY_HREF } from '@/lib/tarify/href';
import { typesetText } from '@/lib/tex';
import { useStore } from '../core/useLab';
import { istochnik, katalogVes, type Istochnik } from '../bank/istochniki';
import { mozhnoNovuyu, type Dostup } from '../bank/pravila';
import { podhodit } from '../bank/razbor';
import { dostupScope, useSostoyanieDoski } from '../bank/rol';
import type { NomerBanka, SobrannayaZadacha, SsylkaZadachi, UrovenBanka } from '../bank/types';
import { vstavitKolonkoy } from '../bank/vstavka';
import { NetZadachi, novyySeed, zadacha } from '../bank/zadacha';
import { Icon } from './icons';
import { usePhone } from './usePhone';

/**
 * «Задача из банка»: уровень → номер (плитки, как в «Собрать вариант»)
 * → подтип/прототип → фильтры генератора → поиск → список задач с
 * предпросмотром. Источник — генератор листов (bank/istochniki.ts).
 * На телефоне — шторка снизу.
 */

const PORCIYA = 8;
const POISK_MAX = 48;
const NEDAVNIE_KEY = 'lab:bank:nedavnie';
const NEDAVNIH_MAX = 6;

interface Nedavniy {
  n: string;
  t: string;
  s: SourceId;
  l: Level[];
  f?: string;
  nomer: string;
  nazvanie: string;
}

function nedavnieIzHranilishcha(): Nedavniy[] {
  try {
    const v = JSON.parse(localStorage.getItem(NEDAVNIE_KEY) ?? '[]') as unknown;
    return Array.isArray(v)
      ? (v as Nedavniy[])
          .filter((x) => typeof x?.n === 'string' && typeof x?.t === 'string')
          .slice(0, NEDAVNIH_MAX)
      : [];
  } catch {
    return [];
  }
}

function zapomnit(n: Nedavniy): Nedavniy[] {
  const next = [n, ...nedavnieIzHranilishcha().filter((x) => !(x.n === n.n && x.t === n.t))].slice(
    0,
    NEDAVNIH_MAX,
  );
  try {
    localStorage.setItem(NEDAVNIE_KEY, JSON.stringify(next));
  } catch {
    /* без хранилища — просто не запомним */
  }
  return next;
}

const tekstBezTex = (s: string) => s.replace(/\$([^$]*)\$/g, '$1');
const htmlNazvaniya = (s: { title: string; titleHtml?: string }) =>
  s.titleHtml ?? typesetText(s.title);

/* ── Предпросмотр задачи ────────────────────────────────────────── */

function useVidno<T extends Element>(): [React.RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [vidno, setVidno] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const el = ref.current;
    if (!el || vidno) return undefined;
    const io = new IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) setVidno(true);
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [vidno]);
  return [ref, vidno];
}

function Prevyu({ z }: { z: SobrannayaZadacha }) {
  return (
    <div className="lab-bank lab-bank--prevyu">
      {z.figureSvg ? (
        <figure className="lab-bank__fig" dangerouslySetInnerHTML={{ __html: z.figureSvg }} />
      ) : null}
      <div className="lab-bank__q" dangerouslySetInnerHTML={{ __html: z.questionHtml }} />
    </div>
  );
}

interface Kartochka {
  key: string;
  ref: SsylkaZadachi;
}

function KartochkaZadachi({
  k,
  no,
  otmechena,
  onOtmetit,
  onVstavit,
  onSluchaynaya,
  onDrugieChisla,
  onTekst,
  skryta,
}: {
  k: Kartochka;
  no: number;
  otmechena: boolean;
  onOtmetit: () => void;
  onVstavit: () => void;
  onSluchaynaya: () => void;
  onDrugieChisla: () => void;
  onTekst: (key: string, tekst: string) => void;
  skryta: boolean;
}) {
  const [ref, vidno] = useVidno<HTMLLIElement>();
  const [z, setZ] = useState<SobrannayaZadacha | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const refKey = JSON.stringify(k.ref);
  useEffect(() => {
    if (!vidno) return undefined;
    let alive = true;
    zadacha(JSON.parse(refKey) as SsylkaZadachi)
      .then((r) => {
        if (!alive) return;
        setZ(r);
        onTekst(k.key, r.tekst);
      })
      .catch((e: unknown) => {
        if (alive)
          setErr(
            e instanceof NetZadachi
              ? 'В этом источнике задач этого типа нет — выберите другой источник.'
              : 'Не удалось собрать задачу.',
          );
      });
    return () => {
      alive = false;
    };
  }, [vidno, refKey, k.key, onTekst]);
  return (
    <li ref={ref} className="lab-bk-kartochka" data-on={otmechena || undefined} hidden={skryta}>
      <div className="lab-bk-kartochka__verh">
        <label className="lab-bk-otmetka">
          <input type="checkbox" checked={otmechena} onChange={onOtmetit} />
          <span>Задача {no}</span>
        </label>
      </div>
      <div className="lab-bk-kartochka__prevyu" aria-busy={z === null && err === null}>
        {z !== null ? (
          <Prevyu z={z} />
        ) : err !== null ? (
          <p className="lab-bk-tikho">{err}</p>
        ) : (
          <div className="lab-bk-skelet" aria-hidden="true" />
        )}
      </div>
      <div className="lab-bk-kartochka__knopki">
        <button
          type="button"
          className="lab-btn lab-bk-btn"
          onClick={onVstavit}
          disabled={z === null}
        >
          Вставить
        </button>
        <button
          type="button"
          className="lab-btn lab-btn--ghost lab-bk-btn"
          onClick={onDrugieChisla}
        >
          Другие числа
        </button>
        <button type="button" className="lab-btn lab-btn--ghost lab-bk-btn" onClick={onSluchaynaya}>
          Случайная этого типа
        </button>
      </div>
    </li>
  );
}

/* ── Замок ──────────────────────────────────────────────────────── */

function Zamok({ nomer, dostup }: { nomer: NomerBanka; dostup: Dostup }) {
  return (
    <div className="lab-bk-zamok" role="note">
      <Icon name="lock" size={22} />
      <div>
        <p className="lab-bk-zamok__z">
          {dostup === 'potrachena'
            ? `Пробная задача №${nomer.nomer} уже вставлена`
            : `Задание №${nomer.nomer} — в тарифе «Учитель»`}
        </p>
        <p className="lab-bk-tikho">
          Сколько угодно задач на доску, замена похожей, ответы и решения по шагам. Задания базы
          открыты всем.
        </p>
      </div>
      <a className="lab-btn lab-bk-btn" href={TARIFY_HREF} target="_blank" rel="noopener">
        Посмотреть тарифы
      </a>
    </div>
  );
}

/* ── Окно ───────────────────────────────────────────────────────── */

export function BankPicker({ onClose }: { onClose: () => void }) {
  const store = useStore();
  const phone = usePhone();
  useSostoyanieDoski();
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal();
  }, []);

  /** Весь каталог: и номера, где генератора пока нет («появится позже»). */
  const [vesKatalog, setVesKatalog] = useState<NomerBanka[] | null>(null);
  const nomera = useMemo(() => vesKatalog?.filter((n) => !n.pozzhe) ?? null, [vesKatalog]);
  const [oshibka, setOshibka] = useState<string | null>(null);
  useEffect(() => {
    katalogVes().then(setVesKatalog, () =>
      setOshibka('Не удалось загрузить банк. Проверьте связь и откройте окно ещё раз.'),
    );
  }, []);

  const [nedavnie, setNedavnie] = useState<Nedavniy[]>(nedavnieIzHranilishcha);

  const [uroven, setUroven] = useState<UrovenBanka>('profil');
  const [nomerId, setNomerId] = useState<string | null>(null);
  const [zagruzhen, setZagruzhen] = useState<{ id: string; ist: Istochnik } | null>(null);
  const [podtip, setPodtip] = useState<string | null>(null);
  const [source, setSource] = useState<SourceId>('mix');
  const [levels, setLevels] = useState<Level[]>([]);
  const [filtr, setFiltr] = useState<string | undefined>(undefined);
  const [poisk, setPoisk] = useState('');
  /** Список задач: код листа, сколько задач показано, замены по номеру задачи. */
  const [nabor, setNabor] = useState<{
    seed: string;
    skolko: number;
    zameny: Record<number, number>;
  }>(() => ({ seed: novyySeed(), skolko: PORCIYA, zameny: {} }));
  const [otmecheny, setOtmecheny] = useState<string[]>([]);
  const [teksty, setTeksty] = useState<Record<string, string>>({});
  /** Новый список: подтип или фильтры поменялись. */
  const sbrosit = () => {
    setNabor({ seed: novyySeed(), skolko: PORCIYA, zameny: {} });
    setOtmecheny([]);
  };

  const nomer = nomera?.find((n) => n.id === nomerId) ?? null;
  const ist = zagruzhen !== null && zagruzhen.id === nomerId ? zagruzhen.ist : null;
  const dostup = nomer === null ? 'otkryt' : dostupScope(nomer.scope);

  /* Номер выбран — его конфиг и движок. */
  useEffect(() => {
    if (nomerId === null) return undefined;
    let alive = true;
    istochnik(nomerId).then(
      (r) => {
        if (!alive) return;
        setZagruzhen({ id: nomerId, ist: r });
        setSource(r.config.sources[0]?.id ?? 'mix');
        setFiltr(r.config.filtr?.options[0]?.id);
        setLevels([]);
      },
      () => {
        if (alive) setOshibka('Не удалось открыть задание. Попробуйте ещё раз.');
      },
    );
    return () => {
      alive = false;
    };
  }, [nomerId]);

  const podtipy = useMemo(() => {
    if (ist === null) return [];
    return ist.config.topics
      .filter((t) => topicAllowed(t, source))
      .map((t) => ({
        t,
        subtypes: t.subtypes.filter(
          (s) =>
            (levels.length === 0 || urovniPodtipa(s).some((l) => levels.includes(l))) &&
            !(source === 'bank' && s.bank === 0),
        ),
      }))
      .filter((g) => g.subtypes.length > 0);
  }, [ist, source, levels]);

  const ssylka = useCallback(
    (t: string, k: number, seed: string, z = 0): SsylkaZadachi => ({
      n: nomerId ?? '',
      t,
      s: source,
      l: levels,
      ...(filtr === undefined ? {} : { f: filtr }),
      seed,
      k,
      z,
    }),
    [nomerId, source, levels, filtr],
  );

  const list = useMemo<Kartochka[]>(() => {
    if (podtip === null || nomerId === null) return [];
    return Array.from({ length: nabor.skolko }, (_, k) => {
      const ref = ssylka(podtip, k, nabor.seed, nabor.zameny[k] ?? 0);
      return { key: JSON.stringify(ref), ref };
    });
  }, [podtip, nomerId, nabor, ssylka]);

  const eshchyo = useCallback(() => setNabor((n) => ({ ...n, skolko: n.skolko + PORCIYA })), []);

  /* Поиск: подгружать, пока совпадений мало. */
  const pokazany = list.filter((k) => poisk.trim() === '' || podhodit(teksty[k.key] ?? '', poisk));
  const gotovo = list.every((k) => teksty[k.key] !== undefined);
  /* Порции: подгружать, когда низ списка виден. При поиске скрытые
     карточки сжимают список — низ снова виден, и приезжает следующая
     порция (не больше POISK_MAX), пока совпадений мало. */
  const niz = useRef<HTMLDivElement>(null);
  const ishchem = poisk.trim() !== '';
  useEffect(() => {
    const el = niz.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const potolok = ishchem ? POISK_MAX : 200;
    const io = new IntersectionObserver(
      (e) => {
        if (
          e.some((x) => x.isIntersecting) &&
          list.length > 0 &&
          list.length < potolok &&
          (!ishchem || gotovo)
        )
          eshchyo();
      },
      { rootMargin: '120px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [eshchyo, list.length, ishchem, gotovo]);

  const onTekst = useCallback((key: string, t: string) => {
    setTeksty((x) => (x[key] === t ? x : { ...x, [key]: t }));
  }, []);

  /** Вставить на доску; доступ — правилом генератора. */
  const vstavit = (refs: SsylkaZadachi[]) => {
    if (nomer === null || refs.length === 0) return;
    const d = dostupScope(nomer.scope);
    if (!mozhnoNovuyu(d)) return;
    if (d === 'probnaya') potratitProbnuyu(nomer.scope);
    vstavitKolonkoy(
      store,
      refs.map((ref) => ({ nomer, ref })),
    );
    const sub = podtipy.flatMap((g) => g.subtypes).find((s) => s.id === refs[0]!.t);
    setNedavnie(
      zapomnit({
        n: nomer.id,
        t: refs[0]!.t,
        s: source,
        l: levels,
        ...(filtr === undefined ? {} : { f: filtr }),
        nomer: nomer.nomer,
        nazvanie: tekstBezTex(sub?.title ?? ''),
      }),
    );
    store.toast(
      refs.length === 1
        ? 'Задача на доске — решайте прямо поверх'
        : `Задач на доске: ${refs.length}`,
    );
    onClose();
  };

  const vstavitNedavniy = async (n: Nedavniy) => {
    const nb = nomera?.find((x) => x.id === n.n);
    if (!nb) return;
    const d = dostupScope(nb.scope);
    if (!mozhnoNovuyu(d)) {
      setUroven(nb.uroven);
      setNomerId(nb.id);
      return;
    }
    if (d === 'probnaya') potratitProbnuyu(nb.scope);
    vstavitKolonkoy(store, [
      {
        nomer: nb,
        ref: {
          n: n.n,
          t: n.t,
          s: n.s,
          l: n.l,
          ...(n.f === undefined ? {} : { f: n.f }),
          seed: novyySeed(),
          k: 0,
          z: 0,
        },
      },
    ]);
    setNedavnie(zapomnit(n));
    store.toast('Задача на доске — решайте прямо поверх');
    onClose();
  };

  const nomeraUrovnya = (vesKatalog ?? []).filter((n) => n.uroven === uroven);
  const urovni = ist?.config.taskLevel === false ? [] : (ist?.config.levels ?? []);
  const istochniki = ist?.config.sources ?? [];
  const podtipVybran: GenSubtype | undefined = podtipy
    .flatMap((g) => g.subtypes)
    .find((s) => s.id === podtip);

  return (
    <dialog
      ref={dlg}
      className="lab-dialog lab-bk"
      data-phone={phone || undefined}
      aria-label="Задача из банка"
      onClose={onClose}
      onCancel={onClose}
    >
      <div className="lab-dialog__head lab-bk__head">
        {nomerId !== null ? (
          <button
            type="button"
            className="lab-ibtn lab-bk-nazad"
            aria-label="К номерам"
            onClick={() => {
              setNomerId(null);
              setPodtip(null);
              setPoisk('');
              sbrosit();
            }}
          >
            <Icon name="chevron" />
          </button>
        ) : null}
        <h2>{nomer === null ? 'Задача из банка' : `Задание ${nomer.nomer} · ${nomer.nazvanie}`}</h2>
        <button type="button" className="lab-ibtn" aria-label="Закрыть" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div className="lab-bk__body">
        {oshibka !== null ? (
          <p className="lab-bk-oshibka" role="alert">
            {oshibka}
          </p>
        ) : null}
        {nomerId === null ? (
          <>
            {nedavnie.length > 0 ? (
              <section className="lab-bk-blok" aria-label="Недавние типы">
                <h3 className="lab-bk-podzag">Недавние — вставить новую задачу</h3>
                <div className="lab-bk-chipy">
                  {nedavnie.map((n) => (
                    <button
                      key={`${n.n}:${n.t}`}
                      type="button"
                      className="lab-bk-chip"
                      onClick={() => void vstavitNedavniy(n)}
                    >
                      <b>№{n.nomer}</b> {n.nazvanie}
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
            <div className="lab-bk-segm" role="radiogroup" aria-label="Уровень">
              {(['profil', 'baza'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  role="radio"
                  aria-checked={uroven === u}
                  onClick={() => setUroven(u)}
                >
                  {u === 'profil' ? 'Профиль' : 'База'}
                </button>
              ))}
            </div>
            {nomera === null && oshibka === null ? (
              <p className="lab-bk-tikho" role="status">
                Загружаю банк…
              </p>
            ) : null}
            <ul className="lab-bk-plitki">
              {nomeraUrovnya.map((n) => {
                if (n.pozzhe)
                  return (
                    <li key={n.id} className="lab-bk-plitka" data-pozzhe="">
                      <div
                        className="lab-bk-plitka__pusto"
                        aria-label={`Задание ${n.nomer}. ${n.nazvanie}. Появится позже`}
                        role="note"
                      >
                        <span className="lab-bk-plitka__no">{n.nomer}</span>
                        <span className="lab-bk-plitka__name">{n.nazvanie}</span>
                        <span className="lab-bk-plitka__pozzhe">появится позже</span>
                      </div>
                    </li>
                  );
                const d = dostupScope(n.scope);
                const zakryt = !mozhnoNovuyu(d);
                return (
                  <li key={n.id} className="lab-bk-plitka" data-zakryt={zakryt || undefined}>
                    <button
                      type="button"
                      onClick={() => setNomerId(n.id)}
                      aria-label={`Задание ${n.nomer}. ${n.nazvanie}${zakryt ? '. В тарифе «Учитель»' : ''}`}
                    >
                      <span className="lab-bk-plitka__no">{n.nomer}</span>
                      <span className="lab-bk-plitka__name">{n.nazvanie}</span>
                      {zakryt ? (
                        <span className="lab-bk-plitka__zamok" aria-hidden="true">
                          <Icon name="lock" size={16} />
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : nomer !== null && !mozhnoNovuyu(dostup) ? (
          <Zamok nomer={nomer} dostup={dostup} />
        ) : ist === null ? (
          <p className="lab-bk-tikho" role="status">
            Открываю задание…
          </p>
        ) : (
          <>
            {dostup === 'probnaya' ? (
              <p className="lab-bk-tikho">
                Без тарифа в этом задании — одна пробная вставка на доску, как один лист в
                генераторе.
              </p>
            ) : null}
            <div className="lab-bk-filtry">
              {istochniki.length > 1 ? (
                <div className="lab-bk-segm" role="radiogroup" aria-label="Источник">
                  {istochniki.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={source === s.id}
                      title={s.note}
                      onClick={() => {
                        setSource(s.id);
                        sbrosit();
                      }}
                    >
                      {s.short || s.title}
                    </button>
                  ))}
                </div>
              ) : null}
              {urovni.length > 1 ? (
                <div className="lab-bk-segm" role="group" aria-label="Сложность">
                  {urovni.map((u) => (
                    <button
                      key={u.level}
                      type="button"
                      aria-pressed={levels.includes(u.level)}
                      title={u.words}
                      onClick={() => {
                        setLevels((l) =>
                          l.includes(u.level)
                            ? l.filter((x) => x !== u.level)
                            : [...l, u.level].sort(),
                        );
                        sbrosit();
                      }}
                    >
                      {'★'.repeat(u.level)}
                    </button>
                  ))}
                </div>
              ) : null}
              {ist.config.filtr !== undefined ? (
                <label className="lab-field">
                  <span>{ist.config.filtr.title}</span>
                  <select
                    value={filtr}
                    onChange={(e) => {
                      setFiltr(e.target.value);
                      sbrosit();
                    }}
                  >
                    {ist.config.filtr.options.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </div>
            {podtipVybran !== undefined ? (
              <div className="lab-bk-vybran">
                <span className="lab-bk-tikho">
                  {ist.config.topics.some((t) => t.subtypes.length > 1) ? 'Тип' : 'Задачи'}
                </span>
                <b dangerouslySetInnerHTML={{ __html: htmlNazvaniya(podtipVybran) }} />
                <button
                  type="button"
                  className="lab-btn lab-btn--ghost lab-bk-btn"
                  onClick={() => {
                    setPodtip(null);
                    setPoisk('');
                    sbrosit();
                  }}
                >
                  Сменить
                </button>
              </div>
            ) : (
              <section className="lab-bk-blok" aria-label="Подтип или прототип">
                {podtipy.length === 0 ? (
                  <p className="lab-bk-tikho">Нет задач с такими фильтрами.</p>
                ) : (
                  <p className="lab-bk-tikho">Выберите тип задачи:</p>
                )}
                {podtipy.map((g) => (
                  <div key={g.t.id} className="lab-bk-tema">
                    <h3
                      className="lab-bk-podzag"
                      dangerouslySetInnerHTML={{ __html: htmlNazvaniya(g.t) }}
                    />
                    <div className="lab-bk-chipy">
                      {g.subtypes.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          className="lab-bk-chip"
                          onClick={() => {
                            setPodtip(s.id);
                            sbrosit();
                          }}
                          dangerouslySetInnerHTML={{ __html: htmlNazvaniya(s) }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}
            {podtip !== null ? (
              <section className="lab-bk-blok" aria-label="Задачи">
                <label className="lab-bk-poisk">
                  <Icon name="search" size={18} />
                  <input
                    type="search"
                    placeholder="Поиск по условию"
                    value={poisk}
                    onChange={(e) => setPoisk(e.target.value)}
                    aria-label="Поиск по тексту условия"
                  />
                </label>
                {podtipVybran !== undefined &&
                poisk.trim() !== '' &&
                pokazany.length === 0 &&
                list.length >= POISK_MAX ? (
                  <p className="lab-bk-tikho">Ничего не нашлось.</p>
                ) : null}
                <ul className="lab-bk-spisok">
                  {list.map((k, i) => (
                    <KartochkaZadachi
                      key={k.key}
                      k={k}
                      no={i + 1}
                      skryta={!pokazany.includes(k)}
                      otmechena={otmecheny.includes(k.key)}
                      onOtmetit={() =>
                        setOtmecheny((o) =>
                          o.includes(k.key) ? o.filter((x) => x !== k.key) : [...o, k.key],
                        )
                      }
                      onVstavit={() => vstavit([k.ref])}
                      onSluchaynaya={() => vstavit([ssylka(k.ref.t, 0, novyySeed())])}
                      onDrugieChisla={() => {
                        setNabor((n) => ({
                          ...n,
                          zameny: { ...n.zameny, [k.ref.k]: k.ref.z + 1 },
                        }));
                        setOtmecheny((o) => o.filter((x) => x !== k.key));
                      }}
                      onTekst={onTekst}
                    />
                  ))}
                </ul>
                <div ref={niz} className="lab-bk-niz" aria-hidden="true" />
              </section>
            ) : null}
          </>
        )}
      </div>
      {otmecheny.length > 0 ? (
        <div className="lab-bk__niz">
          <button
            type="button"
            className="lab-btn lab-bk-btn lab-bk-btn--shiroko"
            onClick={() => vstavit(list.filter((k) => otmecheny.includes(k.key)).map((k) => k.ref))}
          >
            Вставить отмеченные: {otmecheny.length}
          </button>
        </div>
      ) : null}
    </dialog>
  );
}
