import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('_names.json','utf8'));
const dn = new Set(j.dishes.map(x=>x.name));
const all = [...new Set([...j.dishes.map(x=>x.name), ...j.world.map(x=>x.name)])];
// 已有 name_alt 可复用
const altMap = {};
for (const w of j.world) if (w.name_alt && w.name_alt.trim()) altMap[w.name] = w.name_alt.trim();
const need = all.filter(n => !altMap[n]);
console.log('total unique', all.length, 'have alt', Object.keys(altMap).length, 'need', need.length);
fs.writeFileSync('_need.json', JSON.stringify(need));
