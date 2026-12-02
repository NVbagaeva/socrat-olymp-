/* Ноутбук (SVG → PNG), блик, тень и подпись budetege.ru шрифтом сайта.
   Мировые координаты 3840×2160 (вдвое больше кадра 1920×1080).
   Обобщённый алюминиевый корпус, тонкие рамки, без логотипов. */
import fs from 'node:fs';
import { chromium } from 'playwright';
import { BASE } from './lib.mjs';

const W = 3840, H = 2160, cx = 1920;
/* Крышка: трапеция (вид спереди, чуть сверху — верх крышки дальше). */
const LID = { top: 80, bot: 1880, hwTop: 1366, hwBot: 1384 };
/* Плоская крышка 2768×1802, экран внутри неё. */
const FLAT = { w: 2768, h: 1802, sx: 40, sy: 52, sw: 2688, sh: 1680 };
const lidQuad = [
  [cx - LID.hwTop, LID.top], [cx + LID.hwTop, LID.top],
  [cx + LID.hwBot, LID.bot], [cx - LID.hwBot, LID.bot],
];
fs.writeFileSync('assets/geometry.json', JSON.stringify({ W, H, lidQuad, FLAT }, null, 1));

const P = (pts) => pts.map((p) => p.join(',')).join(' ');
const deckTop = 1880, deckBot = 1968, lipBot = 2006;
const deck = [[cx - 1430, deckTop], [cx + 1430, deckTop], [cx + 1630, deckBot], [cx - 1630, deckBot]];
const lip = [[cx - 1630, deckBot], [cx + 1630, deckBot], [cx + 1606, lipBot], [cx - 1606, lipBot]];
const kb = [[cx - 1180, 1893], [cx + 1180, 1893], [cx + 1290, 1931], [cx - 1290, 1931]];
const tp = [[cx - 400, 1938], [cx + 400, 1938], [cx + 425, 1960], [cx - 425, 1960]];

const laptopSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
 <linearGradient id="deck" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9bdc4"/><stop offset=".25" stop-color="#d9dce1"/><stop offset="1" stop-color="#e9ebee"/></linearGradient>
 <linearGradient id="deckH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".10"/><stop offset=".15" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".10"/></linearGradient>
 <linearGradient id="lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f7"/><stop offset=".35" stop-color="#c7cbd1"/><stop offset="1" stop-color="#8e939b"/></linearGradient>
 <linearGradient id="kb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2d33"/><stop offset="1" stop-color="#4a4e56"/></linearGradient>
 <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dadf"/><stop offset="1" stop-color="#a9aeb6"/></linearGradient>
 <linearGradient id="hinge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
</defs>
<polygon points="${P(deck)}" fill="url(#deck)" stroke="url(#deck)" stroke-width="10" stroke-linejoin="round"/>
<polygon points="${P(deck)}" fill="url(#deckH)"/>
<polygon points="${P(kb)}" fill="url(#kb)" opacity=".55" stroke="#2a2d33" stroke-opacity=".3" stroke-width="6" stroke-linejoin="round"/>
<polygon points="${P(tp)}" fill="#c3c7cd" stroke="#aeb3ba" stroke-width="3" stroke-linejoin="round"/>
<polygon points="${P(lip)}" fill="url(#lip)" stroke="url(#lip)" stroke-width="12" stroke-linejoin="round"/>
<rect x="${cx - 1440}" y="${deckTop}" width="2880" height="16" fill="url(#hinge)"/>
<!-- крышка: алюминиевый кант + чёрное стекло рамки -->
<polygon points="${P(lidQuad)}" fill="url(#rim)" stroke="url(#rim)" stroke-width="72" stroke-linejoin="round"/>
<polygon points="${P(lidQuad.map(([x, y], i) => [x + (i === 0 || i === 3 ? 7 : -7), y + (i < 2 ? 7 : -7)]))}" fill="#0c0d10" stroke="#0c0d10" stroke-width="58" stroke-linejoin="round"/>
<circle cx="${cx}" cy="${LID.top + 24}" r="7" fill="#1d2027"/><circle cx="${cx}" cy="${LID.top + 24}" r="3" fill="#2b3a55"/>
</svg>`;

/* Блик: едва заметная диагональная полоса по экрану. */
const glareSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".42" stop-color="#fff" stop-opacity=".035"/><stop offset=".421" stop-color="#fff" stop-opacity=".0"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<polygon points="${P(lidQuad)}" fill="url(#g)"/></svg>`;

/* Тень под ноутбуком. */
const shadowSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs><filter id="b1" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="46"/></filter>
<filter id="b2" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="10"/></filter></defs>
<ellipse cx="${cx}" cy="${lipBot + 18}" rx="1720" ry="44" fill="#1f2633" opacity=".30" filter="url(#b1)"/>
<ellipse cx="${cx}" cy="${lipBot + 2}" rx="1590" ry="9" fill="#11151c" opacity=".45" filter="url(#b2)"/></svg>`;

fs.mkdirSync('assets', { recursive: true });
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: W, height: H } });
for (const [name, svg] of [['laptop', laptopSvg], ['glare', glareSvg], ['shadow', shadowSvg]]) {
  await pg.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  await pg.screenshot({ path: `assets/${name}.png`, omitBackground: true });
}
/* Подпись шрифтом сайта (Inter из сборки). */
const tp2 = await b.newPage({ viewport: { width: 1600, height: 400 }, deviceScaleFactor: 2 });
await tp2.goto(BASE + '/about/');
await tp2.evaluate(() => document.fonts.ready);
await tp2.evaluate(() => {
  document.body.innerHTML = '<div id="t" style="display:inline-block;padding:10px 24px;font-family:var(--font);font-weight:700;font-size:72px;letter-spacing:-0.02em;color:#14213d">budetege<span style="color:#2f5bd3">.ru</span></div>';
  document.body.style.background = 'transparent';
  document.documentElement.style.background = 'transparent';
});
await tp2.evaluate(() => document.fonts.ready);
await tp2.waitForTimeout(500);
console.log(await tp2.evaluate(() => getComputedStyle(document.getElementById('t')).fontFamily));
await tp2.locator('#t').screenshot({ path: 'assets/text.png', omitBackground: true });
await b.close();
