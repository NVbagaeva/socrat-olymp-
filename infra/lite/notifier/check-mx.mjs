#!/usr/bin/env node
/* Проверка notifier/mx.mjs без сети: DNS подменён.
   Запуск: node infra/lite/notifier/check-mx.mjs */
import assert from 'node:assert/strict';
import { domenVeren, pochtaMx, pochtaPrinimaetsya } from './mx.mjs';

const oshibka = (code) => Object.assign(new Error(code), { code });
const DNS = {
  'gmail.com': { MX: [{ exchange: 'gmail-smtp-in.l.google.com', priority: 5 }] },
  'tolko-a.ru': { MX: oshibka('ENODATA'), A: ['203.0.113.1'] },
  'tolko-aaaa.ru': { MX: oshibka('ENODATA'), A: oshibka('ENODATA'), AAAA: ['2001:db8::1'] },
  'gmial.com': { MX: oshibka('ENOTFOUND'), A: oshibka('ENOTFOUND'), AAAA: oshibka('ENOTFOUND') },
  'null-mx.ru': { MX: [{ exchange: '', priority: 0 }] },
  'sboy.ru': { MX: oshibka('ETIMEOUT') },
  'sboy-a.ru': { MX: oshibka('ENODATA'), A: oshibka('ESERVFAIL') },
};
let zaprosov = 0;
const resolve = async (h, t) => {
  zaprosov += 1;
  const v = DNS[h]?.[t];
  if (v === undefined) throw oshibka('ENOTFOUND');
  if (v instanceof Error) throw v;
  return v;
};

assert.equal(await pochtaPrinimaetsya('gmail.com', resolve), true, 'MX есть');
assert.equal(await pochtaPrinimaetsya('tolko-a.ru', resolve), true, 'MX нет, A есть');
assert.equal(await pochtaPrinimaetsya('tolko-aaaa.ru', resolve), true, 'MX нет, AAAA есть');
assert.equal(await pochtaPrinimaetsya('gmial.com', resolve), false, 'домена нет');
assert.equal(await pochtaPrinimaetsya('null-mx.ru', resolve), false, 'null MX');
assert.equal(await pochtaPrinimaetsya('sboy.ru', resolve), true, 'таймаут DNS — пропустить');
assert.equal(await pochtaPrinimaetsya('sboy-a.ru', resolve), true, 'сбой DNS на A — пропустить');
const bylo = zaprosov;
assert.equal(await pochtaPrinimaetsya('gmail.com', resolve), true);
assert.equal(zaprosov, bylo, 'повтор не из кеша');

assert.ok(domenVeren('mail.ru') && domenVeren('xn--80a1acny.xn--p1ai') && domenVeren('school-7.edu.ru'));
assert.ok(!domenVeren('') && !domenVeren('mail') && !domenVeren('a b.ru') && !domenVeren('ru.') && !domenVeren('-a.ru'));

/* Обработчик: метод, плохой домен, ответ. */
function zapros(url, method = 'GET') {
  return new Promise((done) => {
    const res = {
      kod: 0,
      writeHead(k) {
        this.kod = k;
      },
      end(t) {
        done({ kod: this.kod, telo: t ? JSON.parse(t) : null });
      },
    };
    pochtaMx({ method }, res, new URL(url, 'http://notifier'), resolve);
  });
}
assert.equal((await zapros('/pochta/mx?domen=gmail.com')).telo.ok, true);
assert.equal((await zapros('/pochta/mx?domen=GMIAL.COM')).telo.ok, false, 'регистр');
assert.equal((await zapros('/pochta/mx?domen=не домен')).telo.ok, false);
assert.equal((await zapros('/pochta/mx?domen=x.ru', 'POST')).kod, 405);
assert.equal(await pochtaMx({ method: 'GET' }, {}, new URL('/drugoe', 'http://n'), resolve), false);

console.log('Проверка почтового домена (mx.mjs): все проверки прошли');
