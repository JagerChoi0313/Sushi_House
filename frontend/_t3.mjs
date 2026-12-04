import fs from 'node:fs';
const src = fs.readFileSync('common/dishNames.js','utf8');
const body = src.replace(/^import .*$/gm,'').replace(/export function dn\(name\)[\s\S]*?\n}\n/,'').replace(/export function dnWorld\(dish\)[\s\S]*?\n}\n/,'').replace(/export function dishEn/,'function dishEn');
const fn = new Function('zh', body + '\nreturn { dishEn, DISH_EN };');
const { dishEn, DISH_EN } = fn((s)=>s);
const need = JSON.parse(fs.readFileSync('../_need.json','utf8'));
const miss = need.filter(n => /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(dishEn(n)));
console.log('DISH_EN', Object.keys(DISH_EN).length, '| need', need.length, '| still miss', miss.length);
console.log(miss.join('\n'));
