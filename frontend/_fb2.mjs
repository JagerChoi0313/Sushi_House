import fs from 'node:fs';
const fb = fs.readFileSync('../_fallback.txt','utf8').split('\n').filter(Boolean).map(l=>l.split('  ->  ')[0]);
function kind(s){ if(/[\uac00-\ud7af]/.test(s))return'kr'; if(/[\u3040-\u309f\u30a0-\u30ff]/.test(s))return'ja'; if(/[\u4e00-\u9fff]/.test(s))return'zh'; return'latin';}
const g={}; for(const n of fb){const k=kind(n); (g[k]=g[k]||[]).push(n);}
for(const k of Object.keys(g)) console.log(k, g[k].length);
console.log('=== ZH fallback ===');
console.log((g.zh||[]).join('\n'));
