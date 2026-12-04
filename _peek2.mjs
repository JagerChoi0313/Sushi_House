import { DatabaseSync } from 'node:sqlite';
const db = new DatabaseSync('database/sushi_house.db');
const rows = db.prepare("SELECT id,region_code,name,name_alt,name_zh,category,ingredients FROM world_dishes WHERE region_code='TW' ORDER BY id LIMIT 8").all();
rows.forEach(r => console.log(JSON.stringify(r, null, 0)));
console.log('--- non-empty name_alt:', db.prepare("SELECT COUNT(*) c FROM world_dishes WHERE name_alt IS NOT NULL AND name_alt<>''").get().c);
console.log('--- total:', db.prepare("SELECT COUNT(*) c FROM world_dishes").get().c);
console.log('--- JP sample:');
db.prepare("SELECT region_code,name,name_alt,name_zh FROM world_dishes WHERE region_code='JP' LIMIT 5").all().forEach(r=>console.log(JSON.stringify(r)));
