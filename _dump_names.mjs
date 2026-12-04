import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
const db = new DatabaseSync('database/sushi_house.db');
const d = db.prepare("SELECT id,name FROM dishes ORDER BY id").all();
const w = db.prepare("SELECT id,region_code,name,name_alt FROM world_dishes ORDER BY id").all();
const cats = db.prepare("SELECT id,name FROM dish_categories ORDER BY id").all();
fs.writeFileSync('_names.json', JSON.stringify({ dishes: d, world: w, cats }, null, 0));
console.log('dishes', d.length, 'world', w.length, 'cats', cats.map(c=>c.name).join(','));
