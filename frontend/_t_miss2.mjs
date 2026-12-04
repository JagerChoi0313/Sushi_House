import fs from 'node:fs';
const src = fs.readFileSync('common/dishNames.js','utf8');
const body = src.replace(/^import .*$/gm,'').replace(/export function dn\(name\)[\s\S]*?\n}\n/,'').replace(/export function dnWorld\(dish\)[\s\S]*?\n}\n/,'').replace(/export function dishEn/,'function dishEn');
const fn = new Function('zh', body + '\nreturn { dishEn };');
const { dishEn } = fn((s)=>s);
const need = JSON.parse(fs.readFileSync('../_need.json','utf8'));
function kind(s){ if(/[\uac00-\ud7af]/.test(s))return'kr'; if(/[\u3040-\u309f\u30a0-\u30ff]/.test(s))return'ja'; if(/[\u4e00-\u9fff]/.test(s))return'zh'; return'latin';}
const miss = need.filter(n => /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(dishEn(n)));
const g={}; for(const n of miss){const k=kind(n); (g[k]=g[k]||[]).push(n);}
console.log('total miss', miss.length);
for (const k of Object.keys(g)) console.log(k, g[k].length);
fs.writeFileSync('../_miss.json', JSON.stringify(g,null,1));
console.log('--- ZH sample 30'); console.log((g.zh||[]).slice(0,30).join('\n'));
