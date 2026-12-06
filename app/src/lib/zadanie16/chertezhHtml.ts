/**
 * Чертёж задания №16 строкой HTML — для листов генератора, которые
 * собираются в браузере без React. Та же геометрия (geom16) и та же
 * разметка, что у components/zadanie16/Chertezh16.tsx: классы z16-ch…,
 * линии и штриховка — SVG, подписи — KaTeX поверх рисунка.
 */

import { katex } from '@/lib/graph/katex';
import { geom16, type Chertezh16, type Podpis16 } from './chertezh';

const R = 6;
const UZORY = [
  { id: 's0', ugol: 45, klass: 'z16-ch__hatch' },
  { id: 's1', ugol: -45, klass: 'z16-ch__hatch z16-ch__hatch--2' },
  { id: 's2', ugol: 45, klass: 'z16-ch__hatch z16-ch__hatch--3' },
  { id: 'it', ugol: 45, klass: 'z16-ch__hatch z16-ch__hatch--itog' },
] as const;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

let schetchik = 0;

/** Чертёж строкой. `uid` — префикс узоров штриховки: на листе чертежей много. */
export function chertezhHtml16(spec: Chertezh16, uid = `ch16g${(schetchik += 1)}`): string {
  const g = geom16(spec);
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  const stil = (p: Podpis16): string => {
    const r = p.ramka;
    const cx = (r.x1 + r.x2) / 2;
    const cy = (r.y1 + r.y2) / 2;
    if (p.vid === 'uslovie' || (p.vid === 'os' && g.oy && p.tex === 'y')) {
      return `left:${pct(r.x1, g.w)};top:${pct(cy, g.h)};transform:translate(0, -50%)`;
    }
    if (p.vid === 'os') {
      return `left:${pct(r.x2, g.w)};top:${pct(r.y1, g.h)};transform:translate(-100%, 0)`;
    }
    if (p.vid === 'chislo') {
      return `left:${pct(cx, g.w)};top:${pct(r.y1, g.h)};transform:translate(-50%, 0)`;
    }
    return `left:${pct(cx, g.w)};top:${pct(cy, g.h)};transform:translate(-50%, -50%)`;
  };

  const svg: string[] = [];
  svg.push('<defs>');
  for (const u of UZORY) {
    svg.push(
      `<pattern id="${uid}-${u.id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(${u.ugol})"><line x1="0" y1="0" x2="0" y2="8" class="${u.klass}"/></pattern>`,
    );
  }
  svg.push('</defs>');
  for (const n of g.napravlyayushchie) {
    svg.push(`<line class="z16-ch__punktir" x1="${n.x}" y1="${n.y1}" x2="${n.x}" y2="${n.y2}"/>`);
  }
  for (const r of g.ryady) {
    for (const s of r.shtrikh) {
      const uzor = r.itog ? 'it' : s.sloy === 1 ? 's1' : `s${r.tsvet}`;
      svg.push(
        `<rect x="${s.x1}" y="${r.osY - s.vys}" width="${Math.max(0, s.x2 - s.x1)}" height="${s.vys}" fill="url(#${uid}-${uzor})"/>`,
      );
    }
  }
  for (const d of g.dugi) svg.push(`<path class="z16-ch__duga" d="${d}"/>`);
  if (g.krivaya !== undefined) svg.push(`<path class="z16-ch__krivaya" d="${g.krivaya}"/>`);
  if (g.oy !== undefined) {
    const o = g.oy;
    svg.push(
      `<line class="z16-ch__os" x1="${o.x}" y1="${o.y1}" x2="${o.x}" y2="${o.y2 + 2}"/>`,
      `<path class="z16-ch__strelka" d="M${o.x - 6} ${o.y2 + 12}L${o.x} ${o.y2}L${o.x + 6} ${o.y2 + 12}"/>`,
    );
  }
  if (g.strelkaVniz !== undefined) {
    const s = g.strelkaVniz;
    svg.push(
      `<line class="z16-ch__vniz" x1="${s.x}" y1="${s.y1}" x2="${s.x}" y2="${s.y2 - 2}"/>`,
      `<path class="z16-ch__vniz" d="M${s.x - 6} ${s.y2 - 10}L${s.x} ${s.y2}L${s.x + 6} ${s.y2 - 10}"/>`,
    );
  }
  for (const r of g.ryady) {
    svg.push(`<g class="${r.itog ? 'z16-ch__ryad z16-ch__ryad--itog' : 'z16-ch__ryad'}">`);
    svg.push(`<line class="z16-ch__os" x1="2" y1="${r.osY}" x2="${g.w - 6}" y2="${r.osY}"/>`);
    svg.push(
      `<path class="z16-ch__strelka" d="M${g.w - 16} ${r.osY - 6}L${g.w - 4} ${r.osY}L${g.w - 16} ${r.osY + 6}"/>`,
    );
    for (const t of r.tochki) {
      svg.push(
        `<circle class="${t.zakrashena ? 'z16-ch__tochka' : 'z16-ch__tochka z16-ch__tochka--vykolota'}" cx="${t.cx}" cy="${r.osY}" r="${R}"/>`,
      );
    }
    svg.push('</g>');
  }

  const podpisi = g.podpisi
    .map(
      (p) =>
        `<span class="z16-ch__podpis z16-ch__podpis--${p.vid}" style="${stil(p)}">${katex.renderToString(p.tex, { throwOnError: true })}</span>`,
    )
    .join('');

  return (
    `<figure class="z16-ch" role="img" aria-label="${esc(g.opisanie)}">` +
    `<svg class="z16-ch__svg" viewBox="0 0 ${g.w} ${g.h}" aria-hidden="true" focusable="false">${svg.join('')}</svg>` +
    `${podpisi}</figure>`
  );
}
