/**
 * Мягкая проверка почтового домена при регистрации (docs/registraciya.md):
 *
 *   GET /pochta/mx?domen=gmail.com  →  {"ok": true} | {"ok": false}
 *
 * «Нет» — только когда DNS точно ответил, что домена нет или почту он не
 * принимает (нет ни MX, ни A/AAAA): опечатка вроде gmial.com. Любой сбой
 * DNS, таймаут, странный ответ — «да»: регистрация не должна закрыться
 * из-за сети. От ботов защищают скрытое поле формы и предел регистраций
 * с одного IP в базе, а не эта проверка — её легко обойти, она для людей.
 *
 * Приходит только домен, не адрес: персональных данных здесь нет, в
 * журнал ничего не пишется. Ответ кешируется на час.
 */

import { promises as dns } from 'node:dns';

const KESH_MS = 60 * 60 * 1000;
const KESH_MAKS = 2000;
const kesh = new Map();

/** Домен похож на настоящий: латиница, цифры, дефисы, точки, punycode. */
export function domenVeren(d) {
  return (
    typeof d === 'string' &&
    d.length <= 253 &&
    /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/.test(d)
  );
}

const NET_DOMENA = new Set(['ENOTFOUND', 'ENODATA', 'NXDOMAIN']);

async function sprosit(resolve, d) {
  try {
    const mx = await resolve(d, 'MX');
    /* «Null MX» (RFC 7505): домен прямо говорит, что почту не принимает. */
    if (mx.length === 1 && mx[0].exchange === '') return false;
    return mx.length > 0 ? true : null;
  } catch (e) {
    return NET_DOMENA.has(e?.code) ? null : true;
  }
}

/**
 * Принимает ли домен почту. resolve — для проверок (dns.resolve по
 * умолчанию). true — да или неизвестно, false — точно нет.
 */
export async function pochtaPrinimaetsya(d, resolve = (h, t) => dns.resolve(h, t)) {
  const est = kesh.get(d);
  if (est && est.do > Date.now()) return est.ok;
  let ok = await sprosit(resolve, d);
  if (ok === null) {
    /* MX нет: почта по RFC 5321 идёт на A/AAAA. */
    try {
      const a = await resolve(d, 'A').catch(async (e) => {
        if (NET_DOMENA.has(e?.code)) return resolve(d, 'AAAA');
        throw e;
      });
      ok = a.length > 0;
    } catch (e) {
      ok = !NET_DOMENA.has(e?.code);
    }
  }
  if (kesh.size >= KESH_MAKS) kesh.delete(kesh.keys().next().value);
  kesh.set(d, { ok, do: Date.now() + KESH_MS });
  return ok;
}

/** Таймаут: DNS думает дольше 3 секунд — «да». */
function sTaimautom(p, ms = 3000) {
  return Promise.race([p, new Promise((r) => setTimeout(() => r(true), ms).unref?.())]);
}

/** Обработчик /pochta/mx. Возвращает true, если адрес его. */
export async function pochtaMx(req, res, url, resolve) {
  if (url.pathname !== '/pochta/mx') return false;
  const json = (kod, dannye) => {
    res.writeHead(kod, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify(dannye));
  };
  if (req.method !== 'GET') return (json(405, { error: 'method' }), true);
  const d = (url.searchParams.get('domen') ?? '').trim().toLowerCase().replace(/\.$/, '');
  if (!domenVeren(d)) return (json(200, { ok: false }), true);
  const ok = await sTaimautom(pochtaPrinimaetsya(d, resolve));
  return (json(200, { ok }), true);
}
