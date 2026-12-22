'use client';

import '../tools';
import './lab.css';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { emptyBoard, ensureBoardImages, migrateBoard, serializeBoard } from '../core/board';
import { newId } from '../core/ids';
import { decodeBoard } from '../core/share';
import { AUTOSAVE_ID, boardStore, localImageRefs } from '../core/storage';
import { collectImages, imageRefsOf } from '../core/images';
import { cloudUser, isCloudId, cloudSave, shareLoad } from '../core/cloud';
import { pageCount, pageId, pageList } from '../core/pages';
import { AUTH_ENABLED } from '@/lib/auth/config';
import { LabStore } from '../core/store';
import type { Board } from '../core/types';
import { LabContext, useLab, useStore } from '../core/useLab';
import { copyPng, download, exportPng, exportThumb, pngToPdf } from '../core/exportPng';
import { labHref, labTasksHref } from '../paths';
import { InkBack, SideBar } from './Bars';
import { Dock } from './Dock';
import { Canvas, isTyping } from './Canvas';
import { ContextBar } from './ContextBar';
import { BoardsDialog, SaveTaskDialog, ShareDialog, Toast } from './Dialogs';
import { Icon } from './icons';
import { TextEditor } from './TextEditor';
import { insertImages, pasteFromClipboard } from './insertImage';
import { insertPdf, isPdf } from './insertPdf';
import { CollabBadge, CollabContext, CollabDialog, roomFromUrl, useCollabProvider } from './CollabUi';
import { autosaveFitsRoom, setAutosaveRoom } from '../core/collab';
import { ToolPanel } from './ToolPanel';
import { PageBar } from './PageBar';
import { HeaderMenu } from './HeaderMenu';
import { Curtain, LessonTimer } from './LessonTools';
import { HintsDialog, hintsFirstTime } from './Hints';
import { BankSvyaz } from './BankSvyaz';
import { BankPicker } from './BankPicker';
import { BankKnopka } from './BankKnopka';

export interface LabAppProps {
  variant?: 'full' | 'embed';
  /** Доска для задания — вместо автосохранения и ссылки. */
  initialBoard?: Board;
  /** Панель задания справа. */
  aside?: ReactNode;
  /** Не трогать автосохранение (задания, встраивание). */
  noAutosave?: boolean;
  onStore?: (s: LabStore) => void;
}

const SAVED_ID_KEY = 'lab:current';

/** История отмены своей доски — между перезагрузками (store.exportHistory). */
const HISTORY_KEY = 'lab:history';

export default function LabApp({ variant = 'full', initialBoard, aside, noAutosave, onStore }: LabAppProps) {
  const store = useMemo(() => new LabStore(initialBoard ?? emptyBoard(), variant === 'embed'), [initialBoard, variant]);
  const [ready, setReady] = useState(!!initialBoard);

  useEffect(() => {
    onStore?.(store);
    // Для автотестов (scripts/check-lab.mjs): состояние доски без доступа к React.
    (window as unknown as { __lab?: LabStore }).__lab = store;
  }, [store, onStore]);

  /* Загрузка: ссылка ?board=… → автосохранение → пустая доска */
  useEffect(() => {
    if (initialBoard) return;
    let alive = true;
    (async () => {
      const q = new URLSearchParams(location.search);
      const code = q.get('board');
      if (code) {
        try {
          const b = await decodeBoard(code);
          if (!alive) return;
          store.loadBoard(b);
          if (q.get('view') === '1' || variant === 'embed') store.setReadOnly(true);
          setReady(true);
          return;
        } catch {
          store.toast('Ссылка на доску повреждена — открыта пустая доска');
        }
      }
      const short = q.get('s');
      if (short) {
        try {
          const b = await shareLoad(short);
          if (!alive) return;
          if (b) {
            store.loadBoard(b);
            if (q.get('view') === '1' || variant === 'embed') store.setReadOnly(true);
            setReady(true);
            return;
          }
          store.toast('Доска по этой ссылке не найдена: её удалили или ссылка неполная');
        } catch (e) {
          if (!alive) return;
          store.toast(e instanceof Error ? e.message : 'Не получилось открыть доску по ссылке');
        }
      }
      // Ссылка на чужую комнату: своя прошлая доска туда не идёт — доску пришлёт комната
      if (variant === 'full' && !noAutosave && autosaveFitsRoom(roomFromUrl())) {
        const saved = await boardStore.load(AUTOSAVE_ID);
        if (saved && alive) {
          store.loadBoard(saved);
          // «Отменить» работает и после перезагрузки: история своей доски из браузера
          try {
            store.importHistory(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? 'null'));
          } catch {
            /* нет истории — не беда */
          }
        }
      }
      if (alive) setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [store, initialBoard, variant, noAutosave]);

  /* Уборка картинок, на которые не ссылается ни одна доска браузера (images.ts → collectImages) */
  useEffect(() => {
    if (!ready || variant !== 'full') return;
    const gc = (now?: number) =>
      localImageRefs()
        .then((used) => collectImages(imageRefsOf(store.getState().board, used), now))
        .catch(() => 0);
    (window as unknown as { __labGc?: typeof gc }).__labGc = gc;
    // Через 20 с — и когда браузер свободен, чтобы не мешать рисовать
    const idle = (fn: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 10_000 }) : setTimeout(fn, 0));
    const t = window.setTimeout(() => idle(() => void gc()), 20_000);
    return () => window.clearTimeout(t);
  }, [ready, variant, store]);

  /* «На доску» с сайта: задачи из очереди браузера (components/lab/NaDosku.tsx) */
  useEffect(() => {
    if (!ready || variant !== 'full' || !new URLSearchParams(location.search).has('inbox')) return;
    let list: { html: string }[] = [];
    try {
      list = JSON.parse(localStorage.getItem('lab:inbox') ?? '[]') as { html: string }[];
      localStorage.removeItem('lab:inbox');
    } catch {
      return;
    }
    const c = store.viewCenter();
    list.forEach((t, i) => {
      if (typeof t.html === 'string' && t.html) store.addItem({ type: 'problem', x: c.x, y: c.y - 120 + i * 40, props: { html: t.html.slice(0, 200_000) } });
    });
    if (list.length) store.toast(list.length === 1 ? 'Задача на доске — решайте прямо поверх' : `Задач на доске: ${list.length}`);
    const u = new URL(location.href);
    u.searchParams.delete('inbox');
    history.replaceState(null, '', u);
  }, [ready, store, variant]);

  /* Автосохранение */
  useEffect(() => {
    if (variant !== 'full' || noAutosave || !ready) return;
    let t: number | null = null;
    let last = store.getState().board;
    let warned = false;
    let cloudT: number | null = null;
    const keepHistory = () => {
      // Автосохранение помнит комнату, в которой сделано (autosaveFitsRoom)
      setAutosaveRoom(roomFromUrl());
      try {
        localStorage.setItem(HISTORY_KEY, store.exportHistory());
      } catch {
        /* нет места — после перезагрузки истории не будет */
      }
    };
    const save = () => {
      t = null;
      keepHistory();
      void boardStore
        .save(AUTOSAVE_ID, store.getState().board)
        .then(() => store.markSaved())
        .catch(() => {
          // Молча терять работу нельзя: один раз говорим, что доска не сохраняется
          if (!warned) store.toast('Доска не сохраняется: в браузере кончилось место. Скачайте её: Экспорт → Файл доски');
          warned = true;
        });
    };
    // Вкладку закрывают или сворачивают раньше, чем сработала задержка, — сохранить сразу
    const hurry = (leaving: boolean) => {
      if (t === null || (!leaving && document.visibilityState !== 'hidden')) return;
      window.clearTimeout(t);
      t = null;
      if (boardStore.saveNow) {
        keepHistory();
        boardStore.saveNow(AUTOSAVE_ID, store.getState().board);
      } else save();
    };
    const onVisibility = () => hurry(false);
    const onHide = () => hurry(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onHide);
    const unsub = store.subscribe(() => {
      const b = store.getState().board;
      if (b === last || store.getState().readOnly) return;
      // Сдвинули или приблизили доску — сохранять не к спеху; изменили содержимое — через 0,6 с
      const viewOnly = b.items === last.items && b.title === last.title && b.settings === last.settings;
      last = b;
      if (t) window.clearTimeout(t);
      t = window.setTimeout(save, viewOnly ? 2000 : 600);
      // Доска из аккаунта дописывается туда сама — реже, чем в браузер: это запрос на сервер
      if (!viewOnly) {
        if (cloudT) window.clearTimeout(cloudT);
        cloudT = window.setTimeout(() => {
          cloudT = null;
          let id: string | null = null;
          try {
            id = localStorage.getItem(SAVED_ID_KEY);
          } catch {
            /* приватный режим */
          }
          if (id && isCloudId(id) && cloudUser()) void boardStore.save(id, store.getState().board).catch(() => {});
        }, 5000);
      }
    });
    return () => {
      unsub();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onHide);
      if (cloudT) window.clearTimeout(cloudT);
      if (t) window.clearTimeout(t);
    };
  }, [store, variant, noAutosave, ready]);

  return (
    <LabContext.Provider value={store}>
      <Shell variant={variant} aside={aside} ready={ready} />
    </LabContext.Provider>
  );
}

function Shell({ variant, aside, ready }: { variant: 'full' | 'embed'; aside?: ReactNode; ready: boolean }) {
  const store = useStore();
  const lesson = useLab((s) => s.lesson);
  const readOnly = useLab((s) => s.readOnly);
  const svgRef = useRef<SVGSVGElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState(true);
  const [sheet, setSheet] = useState(false);
  // Подсказки по жестам — сами в первый раз (кроме встраивания и ссылки «только посмотреть»)
  const [dialog, setDialog] = useState<null | 'share' | 'boards' | 'task' | 'collab' | 'hints' | 'bank'>(() => (variant === 'full' && !aside && !new URLSearchParams(location.search).has('view') && hintsFirstTime() ? 'hints' : null));

  useKeyboard();
  useFastTap(root);
  const collab = useCollabProvider(ready);

  /* Первая доска — сетка в центре экрана */
  const screen = useLab((s) => s.screen);
  const centered = useRef(false);
  useEffect(() => {
    if (!ready || centered.current || screen.w < 10) return;
    centered.current = true;
    const v = store.getState().board.viewport;
    if (v.x === 0 && v.y === 0 && v.zoom === 1) store.setViewport({ x: screen.w / 2, y: screen.h / 2, zoom: 1 });
  }, [ready, screen, store]);

  const fullscreen = () => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => store.toast('Браузер не разрешил полный экран'));
  };

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && store.getState().lesson) store.setLesson(false);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, [store]);

  // Урок: таймер и шторка
  const [timer, setTimer] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const startLesson = () => {
    store.setLesson(true);
    store.select([]);
    void root.current?.requestFullscreen?.().catch(() => {});
  };

  const embed = variant === 'embed';
  const showChrome = !lesson && !embed;
  return (
    <CollabContext.Provider value={collab}>
    <div ref={root} className="lab" data-lesson={lesson || undefined} data-embed={embed || undefined}>
      {showChrome && <Header onCollab={() => setDialog('collab')} onTask={() => setDialog('task')} onShare={() => setDialog('share')} onBoards={() => setDialog('boards')} onLesson={startLesson} onTimer={() => setTimer(true)} onHints={() => setDialog('hints')} onCurtain={() => setCurtain(true)} svgRef={svgRef} />}
      <div className="lab-body">
        {showChrome && !readOnly && (
          <>
            <aside className="lab-panel" data-open={panel || undefined} aria-label="Инструменты">
              <div className="lab-panel__head">
                <h2>Инструменты</h2>
                <button type="button" className="lab-ibtn" aria-label={panel ? 'Свернуть панель' : 'Развернуть панель'} aria-expanded={panel} onClick={() => setPanel(!panel)}>
                  <Icon name="panel" />
                </button>
              </div>
              {panel && <ToolPanel />}
            </aside>
            <div className="lab-sheet" data-open={sheet || undefined}>
              <button type="button" className="lab-sheet__toggle" aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
                <Icon name="boards" size={18} /> Инструменты
              </button>
              {sheet && (
                <div className="lab-sheet__body" role="dialog" aria-label="Инструменты">
                  <ToolPanel onAdded={() => setSheet(false)} />
                </div>
              )}
            </div>
          </>
        )}
        <main className="lab-main" aria-label="Холст">
          {ready ? <Canvas svgRef={svgRef} /> : <div className="lab-loading">Загружаю доску…</div>}
          <div className="lab-dropzone" aria-hidden="true">
            <Icon name="image" size={28} /> Отпустите — картинка встанет сюда
          </div>
          {!lesson && <ContextBar />}
          <TextEditor />
          {!lesson && !readOnly && !embed && <Dock onBank={() => setDialog('bank')} />}
          {!lesson && !readOnly && !embed && !sheet && <BankKnopka onClick={() => setDialog('bank')} />}
          <SideBar onFullscreen={fullscreen} />
          {!lesson && !embed && <PageBar />}
          {lesson && (
            <div className="lab-lesson-exit lab-lesson-bar">
              <button type="button" className="lab-link" onClick={() => { store.setLesson(false); if (document.fullscreenElement) void document.exitFullscreen(); }}>
                Выйти из режима урока
              </button>
              <button type="button" className="lab-link" aria-pressed={timer} onClick={() => setTimer(!timer)}>
                Таймер
              </button>
              <button type="button" className="lab-link" aria-pressed={curtain} onClick={() => setCurtain(!curtain)}>
                Шторка
              </button>
            </div>
          )}
          {timer && <LessonTimer onClose={() => setTimer(false)} />}
          {curtain && <Curtain onClose={() => setCurtain(false)} />}
          {embed && (
            <a className="lab-embed-open" href={`${labHref()}${typeof location !== 'undefined' ? location.search : ''}`} target="_blank" rel="noopener">
              Открыть в лаборатории
            </a>
          )}
          {readOnly && !embed && <ReadOnlyBar />}
          <Toast />
          {!embed && <CollabBadge onOpen={() => setDialog('collab')}>{!lesson && <InkBack />}</CollabBadge>}
        </main>
        {aside && !lesson && <aside className="lab-aside">{aside}</aside>}
      </div>
      {dialog === 'share' && <ShareDialog onClose={() => setDialog(null)} />}
      {dialog === 'task' && <SaveTaskDialog onClose={() => setDialog(null)} />}
      {dialog === 'boards' && (
        <BoardsDialog
          onClose={() => setDialog(null)}
          onOpen={async (id) => {
            const b = await boardStore.load(id);
            if (b) {
              store.loadBoard(b);
              try {
                localStorage.setItem(SAVED_ID_KEY, id);
              } catch {
                /* нет хранилища */
              }
            }
            setDialog(null);
          }}
        />
      )}
      {dialog === 'collab' && <CollabDialog onClose={() => setDialog(null)} />}
      {dialog === 'hints' && <HintsDialog onClose={() => setDialog(null)} />}
      {dialog === 'bank' && <BankPicker onClose={() => setDialog(null)} />}
      <BankSvyaz />
    </div>
    </CollabContext.Provider>
  );
}

function Header({
  onCollab,
  onTask,
  onShare,
  onBoards,
  onLesson,
  onTimer,
  onCurtain,
  onHints,
  svgRef,
}: {
  onCollab: () => void;
  onTask: () => void;
  onShare: () => void;
  onBoards: () => void;
  onLesson: () => void;
  onTimer: () => void;
  onCurtain: () => void;
  onHints: () => void;
  svgRef: React.RefObject<SVGSVGElement | null>;
}) {
  const store = useStore();
  const title = useLab((s) => s.board.title);
  const readOnly = useLab((s) => s.readOnly);
  const pages = useLab((s) => pageCount(s.board));
  const [exportOpen, setExportOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const exportBtn = useRef<HTMLButtonElement>(null);
  const moreBtn = useRef<HTMLButtonElement>(null);
  const file = useRef<HTMLInputElement>(null);

  const save = async () => {
    let id: string | null = null;
    try {
      id = localStorage.getItem(SAVED_ID_KEY);
    } catch {
      /* приватный режим */
    }
    // Вошли — доска уходит в аккаунт (и доска из браузера при первом сохранении переезжает туда же)
    const account = !!cloudUser();
    // Миниатюра для списка «Мои доски» — с открытой страницы
    const svg = svgRef.current;
    if (svg) {
      try {
        store.setRenderAll(true);
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        store.setThumb(await exportThumb(svg, store.getState().board.items));
      } catch {
        /* без миниатюры */
      } finally {
        store.setRenderAll(false);
      }
    }
    try {
      const board = store.getState().board;
      if (account && (!id || !isCloudId(id))) {
        id = await cloudSave(board);
      } else {
        if (!id || (!account && isCloudId(id))) id = newId();
        await boardStore.save(id, board);
      }
      localStorage.setItem(SAVED_ID_KEY, id);
      store.toast(account ? 'Доска сохранена в аккаунт — откроется на любом устройстве' : AUTH_ENABLED ? 'Доска сохранена в этом браузере. Войдите — и она будет на всех устройствах' : 'Доска сохранена в «Мои доски»');
    } catch (e) {
      store.toast(e instanceof Error ? e.message : 'Не удалось сохранить');
    }
  };

  const exportJson = async () => {
    await ensureBoardImages(store.getState().board);
    const b = serializeBoard(store.getState().board);
    download(new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }), `${b.title || 'доска'}.lab.json`);
    setExportOpen(false);
  };
  const exportImage = async (onlySelection: boolean, as: 'png' | 'pdf' | 'copy' = 'png') => {
    setExportOpen(false);
    const svg = svgRef.current;
    if (!svg) return;
    try {
      const s = store.getState();
      const name = s.board.title || 'доска';
      // На холсте выведены только штрихи у экрана — для картинки нужны все
      store.setRenderAll(true);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      let blob: Blob;
      // PDF доски из нескольких страниц — по листу на каждую непустую страницу
      if (as === 'pdf' && !onlySelection && pageCount(s.board) > 1) {
        const start = pageId(s.board);
        const sheets: Blob[] = [];
        try {
          await ensureBoardImages(s.board);
          for (const p of pageList(store.getState().board)) {
            if (!p.items.length) continue;
            store.goPage(p.id);
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
            sheets.push(await exportPng(svg, store.getState().board.items, null, 3));
          }
        } finally {
          store.goPage(start);
          store.setRenderAll(false);
        }
        if (!sheets.length) throw new Error('пусто');
        download(await pngToPdf(sheets, name), `${name}.pdf`);
        store.toast(`PDF: листов — ${sheets.length}`);
        return;
      }
      try {
        blob = await exportPng(svg, s.board.items, onlySelection ? s.selection : null, as === 'pdf' ? 3 : 2);
      } finally {
        store.setRenderAll(false);
      }
      if (as === 'copy') {
        await copyPng(blob);
        store.toast('Картинка скопирована — вставьте её в документ или чат');
      } else if (as === 'pdf') download(await pngToPdf(blob, name), `${name}.pdf`);
      else download(blob, `${name}.png`);
    } catch {
      store.toast(as === 'copy' ? 'Браузер не разрешил копирование — скачайте PNG' : 'Не получилось собрать файл');
    }
  };
  const open = (f: File) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        store.loadBoard(migrateBoard(JSON.parse(String(r.result))));
        try {
          localStorage.removeItem(SAVED_ID_KEY);
        } catch {
          /* нет хранилища */
        }
        store.toast('Доска открыта');
      } catch (e) {
        store.toast(e instanceof Error && e.message ? `Не открылось: ${e.message}` : 'Это не файл доски');
      }
    };
    r.readAsText(f);
  };

  return (
    <header className="lab-head">
      <label className="lab-title">
        <span className="lab-sr">Название доски</span>
        <input
          value={title}
          maxLength={120}
          readOnly={readOnly}
          onChange={(e) => store.setTitle(e.target.value)}
          aria-label="Название доски"
        />
      </label>
      <SavedBadge />
      <nav className="lab-head__actions" aria-label="Доска">
        <button type="button" className="lab-hbtn lab-hbtn--accent" onClick={onCollab}>
          <Icon name="people" size={18} />
          <span>Вместе</span>
        </button>
        <button type="button" className="lab-hbtn" onClick={onShare}>
          <Icon name="share" size={18} />
          <span>Поделиться</span>
        </button>
        <div className="lab-menu">
          <button ref={exportBtn} type="button" className="lab-hbtn" aria-expanded={exportOpen} aria-haspopup="menu" onClick={() => { setExportOpen(!exportOpen); setMoreOpen(false); }}>
            <Icon name="download" size={18} />
            <span>Экспорт</span>
          </button>
          {exportOpen && (
            <HeaderMenu anchor={exportBtn} onClose={() => setExportOpen(false)}>
              <button type="button" role="menuitem" onClick={() => exportImage(false, 'copy')}>
                Копировать картинку
              </button>
              <button type="button" role="menuitem" onClick={() => exportImage(false)}>
                {pages > 1 ? 'PNG — эта страница' : 'PNG — вся доска'}
              </button>
              <button type="button" role="menuitem" disabled={!store.getState().selection.length} onClick={() => exportImage(true)}>
                PNG — выделенное
              </button>
              <button type="button" role="menuitem" onClick={() => exportImage(false, 'pdf')}>
                {pages > 1 ? `PDF — все страницы (${pages})` : 'PDF — для печати'}
              </button>
              <button type="button" role="menuitem" onClick={exportJson}>
                Файл доски (JSON)
              </button>
            </HeaderMenu>
          )}
        </div>
        <button type="button" className="lab-hbtn" onClick={onLesson}>
          <Icon name="lesson" size={18} />
          <span>Режим урока</span>
        </button>
        <div className="lab-menu">
          <button ref={moreBtn} type="button" className="lab-hbtn" aria-expanded={moreOpen} aria-haspopup="menu" aria-label="Ещё" onClick={() => { setMoreOpen(!moreOpen); setExportOpen(false); }}>
            <Icon name="more" size={18} />
            <span>Ещё</span>
          </button>
          {moreOpen && (
            <HeaderMenu anchor={moreBtn} align="right" onClose={() => setMoreOpen(false)} onClickInside={() => setMoreOpen(false)}>
              {!readOnly && (
                <button type="button" role="menuitem" onClick={save}>
                  <Icon name="save" size={16} /> Сохранить в «Мои доски»
                </button>
              )}
              {!readOnly && (
                <button type="button" role="menuitem" onClick={() => void pasteFromClipboard(store)}>
                  <Icon name="image" size={16} /> Вставить скриншот из буфера
                </button>
              )}
              <button type="button" role="menuitem" onClick={onBoards}>
                <Icon name="boards" size={16} /> Мои доски
              </button>
              <button type="button" role="menuitem" onClick={onTimer}>
                <Icon name="timer" size={16} /> Таймер урока
              </button>
              <button type="button" role="menuitem" onClick={onCurtain}>
                <Icon name="curtain" size={16} /> Шторка
              </button>
              <button type="button" role="menuitem" onClick={onHints}>
                <Icon name="finger" size={16} /> Жесты и клавиши
              </button>
              <button type="button" role="menuitem" onClick={() => file.current?.click()}>
                <Icon name="upload" size={16} /> Открыть файл
              </button>
              <button type="button" role="menuitem" onClick={onTask}>
                <Icon name="check" size={16} /> Сохранить как задание
              </button>
              <a role="menuitem" href={labTasksHref()}>
                <Icon name="tasks" size={16} /> Интерактивные задания
              </a>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (store.getState().board.items.length && !window.confirm('Очистить доску? Сохранённые доски останутся в «Моих досках».')) return;
                  store.loadBoard({ ...emptyBoard(), viewport: store.getState().board.viewport });
                  try {
                    localStorage.removeItem(SAVED_ID_KEY);
                  } catch {
                    /* нет хранилища */
                  }
                }}
              >
                <Icon name="close" size={16} /> Новая доска
              </button>
            </HeaderMenu>
          )}
        </div>
        <input
          ref={file}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) open(f);
            e.target.value = '';
          }}
        />
      </nav>
    </header>
  );
}

/**
 * Тап по кнопке срабатывает сразу. Браузер не шлёт click, если палец
 * коснулся кнопки вскоре после движения по экрану (только что провели
 * штрих или сдвинули доску): тап «съедается», и инструмент приходится
 * нажимать второй раз. Поэтому для пальца и стилуса кнопка нажимается
 * по отпусканию, а настоящий click, если он всё-таки придёт, гасится.
 */
function useFastTap(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let down: { el: HTMLElement; x: number; y: number; id: number } | null = null;
    let done: { el: HTMLElement; t: number } | null = null;
    const pick = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('button, a[href], [role="button"]') : null);
    const onDown = (e: PointerEvent) => {
      const b = e.pointerType === 'mouse' ? null : pick(e.target);
      down = b && el.contains(b) ? { el: b, x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
      if (pick(document.elementFromPoint(e.clientX, e.clientY)) !== d.el || (d.el as HTMLButtonElement).disabled) return;
      done = { el: d.el, t: performance.now() };
      d.el.click();
    };
    const onCancel = () => {
      down = null;
    };
    const onClick = (e: MouseEvent) => {
      if (!e.isTrusted || !done || performance.now() - done.t > 700 || !(e.target instanceof Node) || !done.el.contains(e.target)) return;
      done = null;
      e.stopPropagation();
      e.preventDefault();
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
    el.addEventListener('click', onClick, true);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('click', onClick, true);
    };
  }, [root]);
}

function useKeyboard() {
  const store = useStore();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      const s = store.getState();
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && (k === 'z' || k === 'я')) {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if (mod && (k === 'y' || k === 'н')) {
        e.preventDefault();
        store.redo();
        return;
      }
      if (s.readOnly) return;
      if (mod && (k === 'd' || k === 'в')) {
        e.preventDefault();
        store.duplicate();
        return;
      }
      if (mod && (k === 'c' || k === 'с')) {
        store.copy();
        return;
      }
      // Ctrl+V — через событие paste ниже: там видно, картинка в буфере или объекты доски
      if (mod && (k === 'v' || k === 'м')) return;
      // Ctrl+G — сгруппировать, Ctrl+Shift+G — разгруппировать
      if (mod && (k === 'g' || k === 'п')) {
        e.preventDefault();
        if (e.shiftKey) store.ungroupSelection();
        else store.groupSelection();
        return;
      }
      if (mod && (k === 'a' || k === 'ф')) {
        e.preventDefault();
        store.select(s.board.items.map((i) => i.id));
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (s.selection.length) {
          e.preventDefault();
          store.deleteSelection();
        }
        return;
      }
      if (e.key === 'Escape') {
        store.select([]);
        store.setMode('select');
        return;
      }
      const step = e.shiftKey ? 10 : 1;
      const arrows: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      const a = arrows[e.key];
      if (a && s.selection.length) {
        e.preventDefault();
        store.nudge(a[0], a[1]);
      }
    };
    const onPaste = (e: ClipboardEvent) => {
      if (isTyping(e.target) || store.getState().readOnly) return;
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      e.preventDefault();
      if (files.length) void insertImages(store, files);
      else store.paste();
    };
    // Картинки можно перетащить на доску из папки или другого окна: встают там, где их отпустили
    const zone = () => document.querySelector<HTMLElement>('.lab-main');
    let over = 0;
    const lit = (on: boolean) => {
      const el = zone();
      if (!el) return;
      if (on) el.dataset.drop = '1';
      else delete el.dataset.drop;
    };
    const onDrop = (e: DragEvent) => {
      over = 0;
      lit(false);
      const all = [...(e.dataTransfer?.files ?? [])];
      const pdf = all.find(isPdf);
      if (pdf && !store.getState().readOnly) {
        e.preventDefault();
        void insertPdf(store, pdf);
        return;
      }
      const files = all.filter((f) => f.type.startsWith('image/'));
      if (!files.length || store.getState().readOnly) return;
      e.preventDefault();
      const el = document.querySelector('.lab-canvas');
      let at: { x: number; y: number } | undefined;
      if (el) {
        const r = el.getBoundingClientRect();
        const v = store.getState().board.viewport;
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) at = { x: (e.clientX - r.left - v.x) / v.zoom, y: (e.clientY - r.top - v.y) / v.zoom };
      }
      void insertImages(store, files, at);
    };
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files') || store.getState().readOnly) return;
      over++;
      lit(true);
    };
    const onDragLeave = () => {
      over = Math.max(0, over - 1);
      if (!over) lit(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('paste', onPaste);
    window.addEventListener('drop', onDrop);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('dragover', onDragOver);
    };
  }, [store]);
}

/** «Сохранено» в шапке: автосохранение видно, а не подразумевается. */
function SavedBadge() {
  const savedAt = useLab((s) => s.savedAt);
  const readOnly = useLab((s) => s.readOnly);
  if (readOnly || !savedAt) return null;
  return (
    <span className="lab-saved" role="status" title="Доска сохраняется в этом браузере автоматически">
      <Icon name="check" size={14} /> Сохранено в {new Date(savedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
    </span>
  );
}

/** Полоса «только просмотр»: указка и — если это не запрет учителя — «Редактировать копию». */
function ReadOnlyBar() {
  const store = useStore();
  const mode = useLab((s) => s.mode);
  const collab = useContext(CollabContext)?.collab ?? null;
  const byTeacher = !!collab && collab.myRole === 'view';
  return (
    <div className="lab-readonly">
      {byTeacher ? 'Учитель включил «только смотреть».' : 'Только просмотр.'}{' '}
      <button type="button" className="lab-link" aria-pressed={mode === 'laser'} onClick={() => store.setMode(mode === 'laser' ? 'select' : 'laser')}>
        {mode === 'laser' ? 'Убрать указку' : 'Указка'}
      </button>
      {!byTeacher && (
        <>
          {' · '}
          <button type="button" className="lab-link" onClick={() => store.setReadOnly(false)}>
            Редактировать копию
          </button>
        </>
      )}
    </div>
  );
}
