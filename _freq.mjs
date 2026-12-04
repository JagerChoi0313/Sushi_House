import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('_names.json','utf8'));
const all = [...new Set([...j.dishes.map(x=>x.name), ...j.world.map(x=>x.name)])];
console.log('unique names', all.length);
// count char freq
const freq = new Map();
for (const n of all) for (const ch of n) freq.set(ch, (freq.get(ch)||0)+1);
const top = [...freq.entries()].sort((a,b)=>b[1]-a[1]).slice(0,120);
console.log(top.map(([c,n])=>c+':'+n).join(' '));
