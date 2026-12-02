# Промо-видео «сайт на экране ноутбука»

1. `cd app && LEGAL_DRAFT=1 pnpm build`, затем `cd app/out && python3 -m http.server 8765`
2. `node make_assets.mjs` — ноутбук, блик, тень, подпись (assets/)
3. `node record.mjs [s1 … s8]` — покадровая запись 1440×900 @2x, 60 к/с (frames/)
4. `python3 compose.py main|vertical|cover` — out/

Playwright берётся из app/node_modules (симлинк node_modules/playwright).
