import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('_names.json','utf8'));
console.log(j.dishes.map(d=>d.id+' '+d.name).join('\n'));
