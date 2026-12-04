import fs from 'node:fs';
const src = fs.readFileSync('common/dishNames.js','utf8');
// 去掉 import 与依赖 locale 的两个函数，单独测纯映射
const body = src
  .replace(/^import .*$/gm, '')
  .replace(/export function dn\(name\)[\s\S]*?\n}\n/, '')
  .replace(/export function dnWorld\(dish\)[\s\S]*?\n}\n/, '')
  .replace(/export function dishEn/, 'function dishEn')
  .replace(/const zh = .*$/m, '');
const code = body + '\nreturn { dishEn };';
const fn = new Function('zh', code);
const { dishEn } = fn((s) => s);
const need = JSON.parse(fs.readFileSync('../_need.json','utf8'));
let ok=0, fallback=[];
for (const n of need) {
  const r = dishEn(n);
  if (r !== n && !/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(r)) ok++;
  else fallback.push(n + '  ->  ' + r);
}
console.log('need', need.length, 'translated', ok, 'fallback', fallback.length);
fs.writeFileSync('../_fallback.txt', fallback.join('\n'), 'utf8');
console.log(fallback.slice(0,60).join('\n'));
