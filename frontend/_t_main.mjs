import fs from 'node:fs';
const src = fs.readFileSync('common/dishNames.js','utf8');
const body = src.replace(/^import .*$/gm,'').replace(/export function dn\(name\)[\s\S]*?\n}\n/,'').replace(/export function dnWorld\(dish\)[\s\S]*?\n}\n/,'').replace(/export function dishEn/,'function dishEn');
const fn = new Function('zh', body + '\nreturn { dishEn, DISH_EN };');
const { dishEn, DISH_EN } = fn((s)=>s);
const j = JSON.parse(fs.readFileSync('../_names.json','utf8'));
const dn = [...new Set(j.dishes.map(x=>x.name))];
let miss=[], ok=0;
for (const n of dn) { const r = dishEn(n); if (!/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(r)) ok++; else miss.push(n); }
console.log('主菜单 unique', dn.length, 'translated', ok, 'miss', miss.length);
console.log(miss.join('\n'));
console.log('DISH_EN keys', Object.keys(DISH_EN).length);
