// Pilnuje bazy ćwiczeń: unikalne id, opis wykonania przy każdym ćwiczeniu, istniejące ćwiczenia w gotowych planach
// i plan „Dom bez sprzętu” wyłącznie z ćwiczeń z masą ciała.
import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL('../src/data/' + f, import.meta.url), 'utf8');
const fail = msg => { console.error('check-exercises: ' + msg); process.exit(1); };
const rows = [...read('exercises.ts').matchAll(/^ {4}\['(\w+)', (?:'[^']*'|"[^"]*"), '(\w+)', '([^']+)'/gm)];
const equip = new Map(rows.map(r => [r[1], r[3]]));
if (equip.size < 700 || equip.size !== rows.length) fail(`powtórzone id albo nieczytelna lista (${rows.length} wierszy, ${equip.size} id)`);
const how = [...read('exerciseHow.ts').matchAll(/^(\w+)\|(.+)$/gm)];
const howIds = new Set(how.map(h => h[1]));
if (howIds.size !== how.length) fail('powtórzony opis w exerciseHow.ts');
const missing = [...equip.keys()].filter(id => !howIds.has(id));
if (missing.length) fail('brak opisu wykonania: ' + missing.join(', '));
const extra = [...howIds].filter(id => !equip.has(id));
if (extra.length) fail('opis bez ćwiczenia: ' + extra.join(', '));
const skills = read('skills.ts');
for (const s of skills.matchAll(/name: '([^']+)', steps: \[([^\]]+)\]/g)) {
  const steps = [...s[2].matchAll(/'(\w+)'/g)].map(m => m[1]);
  const bad = steps.filter((id, i) => !equip.has(id) || steps.indexOf(id) !== i);
  if (bad.length) fail(`umiejętność „${s[1]}”: nieznane albo powtórzone ćwiczenie ${bad.join(', ')}`);
}
const presets = read('presets.ts');
const used = s => [...s.matchAll(/\bex\('(\w+)'/g)].map(m => m[1]);
const unknown = used(presets).filter(id => !equip.has(id));
if (unknown.length) fail('nieznane ćwiczenie w planie: ' + unknown.join(', '));
const home = presets.slice(presets.indexOf("id: 'preset_home',"));
const gear = used(home.slice(0, home.indexOf("id: 'preset_", 10))).filter(id => equip.get(id) !== 'masa');
if (gear.length) fail('„Dom bez sprzętu” wymaga sprzętu: ' + gear.join(', '));
const plans = [...presets.matchAll(/\bid: '(preset_\w+)'/g)].map(m => m[1]);
if (new Set(plans).size !== plans.length) fail('powtórzone id planu');
const groups = presets.slice(presets.indexOf('PRESET_GROUPS'));
const lost = plans.filter(id => !groups.includes(`'${id}'`));
if (lost.length) fail('plan bez grupy: ' + lost.join(', '));
// Ścieżki kalisteniki i dobijanie słabszych partii: tylko istniejące ćwiczenia, a krok bez znacznika gear naprawdę bez sprzętu.
const ladders = read('ladders.ts');
const steps = [...ladders.matchAll(/^ {4}s\('(\w+)', (.*)$/gm)];
if (steps.length < 40) fail('nieczytelna lista ścieżek');
const named = [...steps.map(s => s[1]), ...[...ladders.matchAll(/\['([a-z]\w+)', \d+/g)].map(m => m[1])];
const noEx = named.filter(id => !equip.has(id));
if (noEx.length) fail('nieznane ćwiczenie w ścieżce: ' + noEx.join(', '));
const noGear = steps.filter(s => !/\bgear\b/.test(s[2]) && equip.get(s[1]) !== 'masa').map(s => s[1]);
if (noGear.length) fail('krok wymaga sprzętu, a nie ma znacznika gear: ' + noGear.join(', '));
const joints = [...read('joints.ts').matchAll(/\b(?:s|both)\('(\w+)', \d+/g)].map(m => m[1]), noJoint = joints.filter(id => !equip.has(id));
if (joints.length < 40 || noJoint.length) fail('zestawy na stawy: ' + (noJoint.join(', ') || 'nieczytelna lista'));
// Ruch i miniaturka każdego ćwiczenia (src/motion, public/cw). Miniaturki robi: node scripts/motion/render.mjs thumbs id
const moves = readdirSync(new URL('../src/motion/moves/', import.meta.url)).map(f => readFileSync(new URL('../src/motion/moves/' + f, import.meta.url), 'utf8')).join('\n');
const moving = new Set([...moves.matchAll(/(?<![\w.])([a-z]\w*): (?:\(\)|[a-zA-Z_]\w*[,\s(])/g)].map(m => m[1]));
const still = [...equip.keys()].filter(id => !moving.has(id));
if (still.length) fail('brak ruchu w src/motion/moves: ' + still.join(', '));
const pics = new Set(readdirSync(new URL('../public/cw/', import.meta.url)));
const noPic = [...equip.keys()].filter(id => !pics.has(id + '.webp'));
if (noPic.length) fail('brak miniaturki, uruchom: node scripts/motion/render.mjs thumbs ' + noPic.join(','));
const oldPic = [...pics].filter(f => !equip.has(f.replace('.webp', '')));
if (oldPic.length) fail('miniaturka bez ćwiczenia: ' + oldPic.join(', '));
console.log(`check-exercises: OK ${equip.size} ćwiczeń z opisem, ${plans.length} planów`);
