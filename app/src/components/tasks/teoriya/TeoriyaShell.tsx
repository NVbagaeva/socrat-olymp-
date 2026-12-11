'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { DZ2_ON } from '@/lib/dz2/config';
import { EmptyState, HandNote, Modal } from '@/components/ui';
import { TopicContents, ZamokIkonka } from '@/components/tasks/TopicContents';
import { scrollToSection, useActiveSection } from '@/components/tasks/useActiveSection';
import { markSectionRead } from '@/lib/theoryRead';
import { teoriyaYakor } from '@/lib/paths-teoriya';
import {
  SODERZHANIE,
  TEORIYA_DEKOR,
  type TeoriyaRazdel as RazdelSoderzhaniya,
} from '@/content/veroyatnost-teoriya';

/** Раздел содержания; у подпункта — ещё вёрстка с формулами KaTeX (справочник №1). */
type TeoriyaRazdel = Omit<RazdelSoderzhaniya, 'podpunkty'> & {
  podpunkty?: { id: string; title: string; titleHtml?: string }[];
};

export interface TeoriyaDekor {
  src: string;
  width: number;
  height: number;
  alt: string;
  note: string;
}

/** Декор колонки содержания без картинки-файла: готовый узел (рисунок движка №2). */
export interface TeoriyaDekorUzel {
  kartinka: ReactNode;
  note: string;
}

export interface TeoriyaShellProps {
  /** Название вкладки — заголовок панели (H2). */
  vkladka: string;
  razdely: readonly TeoriyaRazdel[];
  /** Готовые тела разделов по идентификатору. Нет тела — «Материал готовится». */
  tela: Record<string, ReactNode>;
  /**
   * Картинка с подписью под содержанием. Не задана — декор задания
   * №4; другому заданию (№2) нужен свой.
   */
  dekor?: TeoriyaDekor | TeoriyaDekorUzel;
  /** Разделы, до конца которых долистал ученик, запоминаются под этим ключом (lib/theoryRead). */
  trackKey?: string;
  /**
   * Что стоит сразу под заголовком вкладки: подзаголовок, легенда,
   * поиск (справочник №1). Не задано — ничего.
   */
  podZagolovkom?: ReactNode;
  /** Что стоит над заголовком вкладки: «← Назад» и крошки (справочник №1). */
  nadZagolovkom?: ReactNode;
  /**
   * Маленькое действие в липкой полосе «Содержание» (телефон) и рядом
   * с заголовком колонки содержания (компьютер) — «Скачать» справочника
   * №1. Не задано — ничего.
   */
  vSoderzhanii?: ReactNode;
  /**
   * На узком экране «Содержание» раскрывается списком под липкой
   * полосой, а не шторкой (макеты №3). Не задано — шторка, как везде.
   */
  soderzhanieRaskryvashka?: boolean;
  /**
   * Номер хранения раздела: у каждой написанной главы — «В домашку» для
   * учителя (этап 4). Не задан — кнопок нет (теория базы).
   */
  taskNo?: number;
  /**
   * Теория по главам: на странице одна глава (tela — только её тело),
   * содержание ведёт на страницы глав, внизу — соседние главы. Для
   * длинных теорий (№19: 14 глав ≈ 40 МБ одной страницей). Старые
   * ссылки с якорем главы (…/teoriya/#teoriya-<глава>, а также якоря
   * внутри главы «<глава>-…») переводятся на страницу главы.
   */
  poGlavam?: {
    tekushchaya: string;
    hrefs: Readonly<Record<string, string>>;
    /** Якоря, которых нет в подпунктах (прежние карточки), → глава. */
    yakorya?: Readonly<Record<string, string>>;
  };
}

/**
 * «В домашку» у главы (этап 4, docs/kabinet-dz2.md): видна только учителю
 * в разделах выдачи. Отдельным куском и только при флаге новой выдачи:
 * в первую загрузку страниц теории не попадает.
 */
const VDomashkuTeoriya = DZ2_ON
  ? dynamic(() => import('@/components/dz2/knopki').then((m) => m.VDomashkuTeoriya), { ssr: false })
  : null;

/** Якорь раздела на странице — из общих констант (lib/paths.ts). */
function razdelId(id: string): string {
  return teoriyaYakor(id);
}

/**
 * Вкладка «Теория»: разделы подряд и содержание рядом.
 *
 * Разделы лежат на одной странице, а содержание подводит к нужному:
 * так же устроена теория задания №12, и список, его стили и шторка
 * взяты оттуда без копий (TopicContents, .topic-side, .topic-body).
 *
 * От 1024 содержание стоит правой колонкой и липнет при прокрутке,
 * ниже — прячется, а его открывает кнопка. Раздел без тела не
 * пропадает из содержания: он есть в плане темы, просто ещё не
 * написан, и говорит об этом строкой.
 */
export function TeoriyaShell({
  vkladka,
  razdely,
  tela,
  dekor = TEORIYA_DEKOR,
  trackKey,
  podZagolovkom,
  nadZagolovkom,
  vSoderzhanii,
  soderzhanieRaskryvashka = false,
  taskNo,
  poGlavam,
}: TeoriyaShellProps) {
  const router = useRouter();
  const tekushchaya = poGlavam?.tekushchaya;
  /* По главам на странице стоит один раздел — текущая глава. */
  const naStranice = useMemo(
    () => (tekushchaya === undefined ? razdely : razdely.filter((r) => r.id === tekushchaya)),
    [razdely, tekushchaya],
  );
  const pervyy = tekushchaya ?? razdely[0]?.id ?? '';
  const [aktivnyy, setAktivnyy] = useState(pervyy);
  const [shtorka, setShtorka] = useState(false);
  /* Подсветка в содержании и название в липкой полосе следуют за
     экраном — тот же хук, что у теории №12. */
  const ids = useMemo(() => naStranice.map((razdel) => razdel.id), [naStranice]);
  const zakrepit = useActiveSection(ids, razdelId, true, setAktivnyy);
  /* Подпункт на экране — для подсветки в содержании (у кого они есть). */
  const [aktivnyyPodpunkt, setAktivnyyPodpunkt] = useState<string | undefined>(undefined);
  const podIds = useMemo(
    () => naStranice.flatMap((razdel) => (razdel.podpunkty ?? []).map((sub) => sub.id)),
    [naStranice],
  );
  /* Подпункт на экране — последний, чей верх уже поднялся к верхней
     трети экрана: подпункты длинные и идут подряд, «верхний из
     видимых» (useActiveSection) застревал бы на предыдущем. */
  const podKey = podIds.join('|');
  useEffect(() => {
    if (podKey === '') {
      return undefined;
    }
    const order = podKey.split('|');
    let waiting = false;
    function scan() {
      waiting = false;
      const line = window.innerHeight * 0.3;
      let current: string | undefined;
      order.forEach((id) => {
        const node = document.getElementById(id);
        if (node !== null && node.getBoundingClientRect().top <= line) {
          current = id;
        }
      });
      setAktivnyyPodpunkt(current);
    }
    function onScroll() {
      if (waiting) {
        return;
      }
      waiting = true;
      requestAnimationFrame(scan);
    }
    scan();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [podKey]);

  /* Прочитанные разделы — тем же правилом, что у теории №12: раздел
     засчитан, когда его нижний край поднялся выше середины экрана;
     последний — когда долистали до низа страницы. Без ключа ничего
     не считается. */
  useEffect(() => {
    if (trackKey === undefined) {
      return undefined;
    }
    const key = trackKey;
    const last = naStranice[naStranice.length - 1];
    let waiting = false;
    function scan() {
      waiting = false;
      const line = window.innerHeight / 2;
      naStranice.forEach((razdel) => {
        const node = document.getElementById(razdelId(razdel.id));
        if (node !== null && node.getBoundingClientRect().bottom <= line) {
          markSectionRead(key, razdel.id);
        }
      });
      const seen = window.scrollY + window.innerHeight;
      if (last !== undefined && seen >= document.documentElement.scrollHeight - 4) {
        markSectionRead(key, last.id);
      }
    }
    function onScroll() {
      if (waiting) {
        return;
      }
      waiting = true;
      requestAnimationFrame(scan);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [naStranice, trackKey]);

  /* Старые ссылки на одну длинную страницу: якорь другой главы (или
     пункта внутри неё) — на страницу этой главы, с тем же якорем. */
  useEffect(() => {
    if (poGlavam === undefined) return;
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash === '' || document.getElementById(hash) !== null) return;
    /* Глава — по якорю раздела, по приставке «<глава>-…», по подпункту
       содержания (#k-<карточка> у справочника №1) или по таблице якорей. */
    const glava = razdely.find(
      (r) =>
        hash === razdelId(r.id) ||
        hash.startsWith(`${r.id}-`) ||
        r.podpunkty?.some((p) => p.id === hash) === true ||
        poGlavam.yakorya?.[hash] === r.id,
    );
    if (glava === undefined || glava.id === poGlavam.tekushchaya) return;
    const tail = hash === razdelId(glava.id) ? '' : `#${hash}`;
    router.replace(`${poGlavam.hrefs[glava.id] ?? ''}${tail}`);
  }, [poGlavam, razdely, router]);

  const scrollTo = useCallback((id: string) => {
    const node = document.getElementById(razdelId(id));
    if (node === null) {
      return;
    }
    scrollToSection(node);
  }, []);

  function vybrat(id: string): void {
    if (poGlavam !== undefined && id !== poGlavam.tekushchaya) {
      setShtorka(false);
      router.push(poGlavam.hrefs[id] ?? '');
      return;
    }
    setAktivnyy(id);
    zakrepit();
    setShtorka(false);
    /* Шторка закрывается той же отрисовкой: прокрутка идёт следующим
       кадром, когда блокировка прокрутки уже снята. */
    requestAnimationFrame(() => scrollTo(id));
  }

  /* Подпункт открытого раздела (теория №11): элемент на странице по id. */
  function vybratPodpunkt(id: string): void {
    setAktivnyyPodpunkt(id);
    zakrepit();
    setShtorka(false);
    requestAnimationFrame(() => {
      const node = document.getElementById(id);
      if (node !== null) {
        scrollToSection(node);
      }
    });
  }

  const spisok = (
    <TopicContents
      items={[...razdely]}
      active={aktivnyy}
      onSelect={vybrat}
      onSelectPodpunkt={vybratPodpunkt}
      {...(aktivnyyPodpunkt === undefined ? {} : { activePodpunkt: aktivnyyPodpunkt })}
    />
  );
  const otkryto = razdely.find((razdel) => razdel.id === aktivnyy);

  return (
    <>
      {/* Название вкладки — H2 панели: заголовок задания (H1) один на
          все вкладки и живёт в шапке раздела. Разделы теории — на
          уровень ниже. */}
      {nadZagolovkom}
      <h2 className="t-h2 vtab__title">{vkladka}</h2>
      {podZagolovkom}

      {/* Кнопка содержания — только на узком экране, вместо колонки.
          Стоит над сеткой, а не первой ячейкой в ней: в сетке её
          липкость не работала бы — ячейка ростом с саму кнопку, и
          ездить внутри неё некуда. Здесь же кнопка липнет вдоль всей
          панели вкладки. */}
      <div
        className="topic-open vteor-open"
        onKeyDown={(event) => {
          /* Раскрытый список закрывается Escape, как шторка. */
          if (soderzhanieRaskryvashka && event.key === 'Escape') setShtorka(false);
        }}
      >
        <button
          type="button"
          className="topic-open__btn btn btn--secondary btn--sm"
          onClick={() => setShtorka(soderzhanieRaskryvashka ? !shtorka : true)}
          {...(soderzhanieRaskryvashka
            ? { 'aria-expanded': shtorka, 'aria-controls': 'vteor-raskr' }
            : {})}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
          {SODERZHANIE.title}
        </button>
        {otkryto === undefined ? null : <span className="topic-open__now">{otkryto.title}</span>}
        {vSoderzhanii}
        {soderzhanieRaskryvashka ? (
          <div className="vteor-raskr" id="vteor-raskr" hidden={!shtorka}>
            {spisok}
          </div>
        ) : null}
      </div>

      <div className="topic-body topic-body--theory vteor">
        <div className="vteor__main">
          {/* Заголовок с номером рисует оболочка, а не сам раздел:
              номер — это место в содержании, и при переносе раздела
              в соседнее задание он должен пересчитаться сам.
              Ненаписанный раздел не пропадает — он есть в плане темы
              и говорит о себе строкой. */}
          {naStranice.map((razdel) => (
            <article
              className={razdel.skoro ? 'vteor-razdel is-skoro' : 'vteor-razdel'}
              id={razdelId(razdel.id)}
              key={razdel.id}
            >
              <h3 className="vteor-razdel__title">
                <span className="vteor-razdel__no" aria-hidden="true">
                  {razdel.skoro ? <ZamokIkonka /> : (razdel.nomer ?? razdely.indexOf(razdel) + 1)}
                </span>
                {razdel.title}
              </h3>
              {VDomashkuTeoriya !== null &&
              taskNo !== undefined &&
              !razdel.skoro &&
              tela[razdel.id] !== undefined ? (
                <div className="dz2-ryad">
                  <VDomashkuTeoriya taskNo={taskNo} glava={razdel.id} nazvanie={razdel.title} />
                </div>
              ) : null}
              {tela[razdel.id] ?? (
                <EmptyState
                  title={SODERZHANIE.gotovitsya}
                  description={SODERZHANIE.gotovitsyaText}
                />
              )}
            </article>
          ))}
          {poGlavam === undefined ? null : (
            <SosedniGlavy
              razdely={razdely}
              tekushchaya={poGlavam.tekushchaya}
              hrefs={poGlavam.hrefs}
            />
          )}
        </div>

        <aside className="topic-side" aria-label={SODERZHANIE.title}>
          {vSoderzhanii === undefined ? (
            <h3 className="topic-side__title">{SODERZHANIE.title}</h3>
          ) : (
            <div className="vteor-side__head">
              <h3 className="topic-side__title">{SODERZHANIE.title}</h3>
              {vSoderzhanii}
            </div>
          )}
          <p className="vteor-side__lead">{SODERZHANIE.lead}</p>
          {spisok}

          {/* Картинка с подписью под содержанием — из макета: колонка
              не обрывается списком. На узком экране колонки нет, и
              декор не показывается вовсе. */}
          <div className="vteor-side__decor" aria-hidden="true">
            {'src' in dekor ? (
              <Image
                className="vteor-side__kartinka"
                src={dekor.src}
                alt={dekor.alt}
                width={dekor.width}
                height={dekor.height}
              />
            ) : (
              <div className="vteor-side__kartinka">{dekor.kartinka}</div>
            )}
            <HandNote className="topic-side__note">{dekor.note}</HandNote>
          </div>
        </aside>
      </div>

      {/* Шторка: то же окно, что у содержания задания №12. */}
      <Modal
        open={shtorka && !soderzhanieRaskryvashka}
        onClose={() => setShtorka(false)}
        className="contents-sheet"
        closeLabel="Закрыть содержание"
        title={SODERZHANIE.title}
        description={SODERZHANIE.lead}
      >
        {spisok}
      </Modal>
    </>
  );
}

/** Соседние главы внизу страницы главы (теория по главам). */
function SosedniGlavy({
  razdely,
  tekushchaya,
  hrefs,
}: {
  razdely: readonly TeoriyaRazdel[];
  tekushchaya: string;
  hrefs: Readonly<Record<string, string>>;
}) {
  const i = razdely.findIndex((r) => r.id === tekushchaya);
  const pred = i > 0 ? razdely[i - 1] : undefined;
  const sled = i >= 0 && i < razdely.length - 1 ? razdely[i + 1] : undefined;
  if (pred === undefined && sled === undefined) return null;
  return (
    <nav className="vteor-sosedi" aria-label={SODERZHANIE.title}>
      {pred === undefined ? (
        <span />
      ) : (
        <Link className="btn btn--secondary vteor-sosedi__pred" href={hrefs[pred.id] ?? ''}>
          ← {pred.nomer ?? i}. {pred.title}
        </Link>
      )}
      {sled === undefined ? null : (
        <Link className="btn btn--primary vteor-sosedi__sled" href={hrefs[sled.id] ?? ''}>
          {sled.nomer ?? i + 2}. {sled.title} →
        </Link>
      )}
    </nav>
  );
}
