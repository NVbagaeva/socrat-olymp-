// Прогон контрольных примеров ядра: node laboratoriya/test-core.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const html = readFileSync(new URL('./stereo-lab.html', import.meta.url), 'utf8');
const grab = id => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];
const ctx = vm.createContext({ console, Math });
vm.runInContext(grab('lab-core') + '\n' + grab('lab-core-tests'), ctx);
const res = vm.runInContext('runCoreTests()', ctx);
let g = '';
for (const r of res) {
  if (r.group !== g) { g = r.group; console.log(`\n== ${g}`); }
  console.log(`${r.ok ? '✔' : '✖'} ${r.name}${r.got ? '  →  ' + r.got : ''}`);
}
const bad = res.filter(r => !r.ok).length;
console.log(`\nИтого: ${res.length - bad}/${res.length}`);
process.exit(bad ? 1 : 0);
