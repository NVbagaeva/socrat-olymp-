# Математическая лаборатория — план

## Разведка (что есть в проекте)

| Что | Как устроено |
|---|---|
| Фреймворк | Next.js 15 (App Router), `output: 'export'`, `trailingSlash: true` — чистая статика на Apache |
| Язык | TypeScript strict (`noUncheckedIndexedAccess`), React 19 |
| CSS | Tailwind 4 + собственные CSS-файлы на токенах `src/styles/tokens.css` (семантические `--color-*`, `--radius-*`, `--space-*`), тёмная тема `html[data-tema='dark']` |
| Навигация | `src/content/site.ts`: `LINKS` → `site.nav` (широкая шапка) и `site.menu` (бургер) |
| Бэкенд | Supabase (вход, синхронизация кабинета), флаги в `lib/auth/config.ts`; своих API-маршрутов нет (статика) |
| Аналитика | Яндекс.Метрики в коде нет — цели не заводим, оставлен хук `lab/core/analytics.ts` |
| Зависимости | уже есть `three`, `katex` — новых тяжёлых не нужно |
| Тесты | node-скрипты `scripts/check-*.mjs`; юнит-тесты лаборатории — `node --test` (Node 22 сам снимает типы) |
| Деплой | GitHub Actions `deploy.yml` → статическая выгрузка `out/` |

## Архитектура

```
src/lab/
  math/      чистые функции (геометрия, Пик, сечения, развёртки, интервалы,
             вероятность, безопасный парсер выражений) + *.test.ts
  core/      модель Board/Item, миграции, viewport, сцена/z-order, история,
             буфер, хранилище, шаринг (deflate → base64url), реестр
  tools/<категория>/<инструмент>.tsx   один файл = один инструмент
  tools/index.ts                       строчки регистрации
  ui/        LabApp, панели, холст, тулбары, контекстная панель
  tasks/     формат Task, декларативные проверки, 10 стартовых заданий
src/app/lab/            page.tsx (+ tasks/, embed/) — тонкие обёртки с
                        next/dynamic(ssr:false): весь код лаборатории — свой чанк
```

### Контракт инструмента
```ts
interface ToolDef<P> {
  type; category; title; icon; keywords?; version;
  defaultProps(): P; size(props): {w,h};      // bounds в локальных координатах
  render(ctx): ReactNode;                      // SVG-группа в локальной системе
  hitTest?(props, localPoint): boolean;
  contextActions?(item): Action[];
  migrate?(props, fromVersion): P;             // deserialize
  serialize?(props): unknown;
  html?: true;                                 // рендер в foreignObject (3D, формулы)
  edgeSnap?(props): Segment[];                 // рёбра, к которым «липнет» перо
}
```

### Модель данных
`Board { schemaVersion, title, items: Item[], viewport{x,y,zoom}, settings{background, snap, gridSize} }`,
`Item { id, type, x, y, rotation, scale, z, locked, props, v }`. `migrateBoard()` поднимает любую старую версию.

### Рендер
SVG + Pointer Events (обоснование — DECISIONS.md, D2). Вьюпорт — одна `transform` у корневой `<g>`; каждый объект — `memo`-компонент, при перетаскивании меняется только его `transform`.

### 3D
three.js (уже в зависимостях) через `import()` внутри объекта-окна стереометрии.

## Этапы
1. Ядро + рисование + чертёжные инструменты + планиметрия.
2. Стереометрия, числа, дроби.
3. Функции, алгебра, вероятность.
4. Сохранение «Мои доски», шаринг, встраивание, задания, галерея `/lab/tasks`.

Прогресс — `docs/math-lab/PROGRESS.md`.
