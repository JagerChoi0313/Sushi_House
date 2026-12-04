import fs from 'node:fs';
const need = JSON.parse(fs.readFileSync('_need.json','utf8'));
fs.writeFileSync('_need.txt', need.join('\n'), 'utf8');
console.log('written', need.length);
