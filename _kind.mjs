import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('_names.json','utf8'));
const all = [...new Set([...j.dishes.map(x=>x.name), ...j.world.map(x=>x.name)])];
// classify by script
function kind(s){
  if (/[\uac00-\ud7af]/.test(s)) return 'kr';
  if (/[\u3040-\u309f\u30a0-\u30ff]/.test(s)) return 'ja';
  if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
  return 'latin';
}
const g = {};
for (const n of all){ const k = kind(n); (g[k] = g[k]||[]).push(n); }
for (const k of Object.keys(g)) console.log(k, g[k].length);
console.log('--- ja sample:', g.ja.slice(0,40).join(' | '));
console.log('--- kr sample:', g.kr.slice(0,30).join(' | '));
