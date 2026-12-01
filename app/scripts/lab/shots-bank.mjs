/* scripts/lab/shots-bank.mjs — по задаче каждого номера банка на доске: скриншоты и проверки
   (KaTeX, выход за край). Запуск: node scripts/lab/shots-bank.mjs <адрес> <папка> [first|mid];
   mid — подтип из середины, с открытыми ответом, решением и подсказкой. */
import { chromium } from 'playwright';
import { bezBanneraCookie } from '../lib/cookie-notice.mjs';
import { openLab } from './server.mjs';
const [base, out, sub = 'first'] = process.argv.slice(2);
const browser = bezBanneraCookie(await chromium.launch());
const { page, errors } = await openLab(browser, base, { w: 1400, h: 1000, touch: false });
await page.waitForFunction(() => !!window.__labBank);
const kat = await page.evaluate(() => window.__labBank.katalog());
const report = [];
for (const n of kat) {
  const info = await page.evaluate(
    async ([id, sub]) => {
      const { config } = await window.__labBank.istochnik(id);
      const all = config.topics.flatMap((t) => t.subtypes);
      const s = sub === 'first' ? all[0] : all[Math.floor(all.length / 2)];
      const lab = window.__lab;
      lab.getState().board.items.forEach((i) => lab.removeItems([i.id]));
      const c = lab.viewCenter();
      const nb = (await window.__labBank.katalog()).find((x) => x.id === id);
      lab.addItem({
        type: 'bankTask',
        x: c.x - 320,
        y: c.y - 380,
        props: {
          ref: { n: id, t: s.id, s: config.sources[0].id, l: [], seed: 'SHOT', k: 0, z: 0 },
          nomer: nb.nomer,
          scope: nb.scope,
          ...(sub === 'first' ? {} : { otvet: true, shagov: 99, podskazka: true }),
        },
      });
      lab.select([]);
      return { t: s.id, title: s.title };
    },
    [n.id, sub],
  );
  const el = page.locator('.lab-canvas .lab-bank').first();
  await page.waitForSelector('.lab-canvas .lab-bank__q', { timeout: 60000 });
  await page.waitForTimeout(700);
  const chk = await page.evaluate(() => {
    const b = document.querySelector('.lab-canvas .lab-bank');
    const q = b.querySelector('.lab-bank__q');
    const fig = b.querySelector('.lab-bank__fig svg');
    const fo = b.closest('foreignObject');
    return {
      katexErr: b.querySelectorAll('.katex-error').length,
      overflowQ: q.scrollWidth > q.clientWidth + 1,
      figOver: fig
        ? fig.getBoundingClientRect().width > b.getBoundingClientRect().width + 1
        : false,
      clipped: fo
        ? b.getBoundingClientRect().height > fo.getBoundingClientRect().height + 2
        : false,
      fig: !!fig,
      d3: !!b.querySelector('.lab-bank__fig--3d'),
    };
  });
  await el.screenshot({ path: `${out}/${n.uroven}-${n.nomer.padStart(2, '0')}-${n.id}.png` });
  report.push({ id: n.id, nomer: n.nomer, uroven: n.uroven, ...info, ...chk });
}
console.log(JSON.stringify(report, null, 0).replace(/},{/g, '},\n{'));
console.log('errors', errors);
await browser.close();
