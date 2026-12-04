import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('_names.json','utf8'));
const dn = new Set(j.dishes.map(x=>x.name));
const wn = j.world.map(x=>x.name);
const inD = wn.filter(n=>dn.has(n));
console.log('world names', wn.length, 'unique', new Set(wn).size, 'also in dishes', inD.length);
const onlyW = [...new Set(wn.filter(n=>!dn.has(n)))];
console.log('world-only unique', onlyW.length);
const alt = j.world.filter(x=>x.name_alt && x.name_alt.trim());
console.log('world with name_alt', alt.length, 'unique names', new Set(alt.map(x=>x.name)).size);
// how many world-only names are latin already
function kind(s){ if(/[\uac00-\ud7af]/.test(s))return'kr'; if(/[\u3040-\u309f\u30a0-\u30ff]/.test(s))return'ja'; if(/[\u4e00-\u9fff]/.test(s))return'zh'; return'latin';}
const g={}; for(const n of onlyW){const k=kind(n); g[k]=(g[k]||0)+1;}
console.log('world-only by kind', JSON.stringify(g));
