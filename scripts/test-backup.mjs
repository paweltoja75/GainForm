// Test przenoszenia danych: kopia → czysta instalacja → przywrócenie → porównanie. Działa na prawdziwym kodzie aplikacji.
// Każda „instalacja” to osobna pamięć telefonu i na nowo wczytane moduły.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

globalThis.window = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
class Memory {
  m = new Map(); full = 0;
  getItem(k) { return this.m.has(k) ? this.m.get(k) : null; }
  setItem(k, v) { if (this.full && String(v).length > this.full) throw new Error('QuotaExceededError'); this.m.set(k, String(v)); }
  removeItem(k) { this.m.delete(k); }
}
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true, include: [] }, appType: 'custom', logLevel: 'error' });
async function install(memory = new Memory()) {
  globalThis.localStorage = memory;
  server.moduleGraph.invalidateAll();
  const load = f => server.ssrLoadModule('/src/' + f);
  return { memory, store: await load('store.ts'), restore: await load('logic/restore.ts'), file: await load('logic/backupFile.ts'), live: await load('logic/ranking.ts') };
}
const PASSWORD = 'Zażółć gęślą jaźń 7';
const json = x => JSON.parse(JSON.stringify(x));
let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log('✓ ' + name); };

/** Dane w każdym polu stanu, razem z kluczami, których w kopii ma nie być. */
const SECRETS = { gemini: 'AIzaTAJNYKLUCZ', token: 'TAJNYTOKENLIGI', key: 'TAJNYKLUCZLIGI', doc: 'tajnydokumentligi', friendKey: 'TAJNYKLUCZZNAJOMEGO', friendDoc: 'tajnydokumentznajomego' };
function fill(s) {
  s.onboarded = true;
  Object.assign(s.profile, { name: 'Kuba Żółw', age: 27, weight: 70.5, targetWeight: 78, goal: 'masa', injuries: ['bark'], priorities: ['plecy'], dietGoal: 'masa' });
  Object.assign(s.settings, { restSec: 95, theme: 'krew', reminderTime: '18:30', waterBar: false, geminiKey: SECRETS.gemini, lastBackupAt: 5, bar: [{ p: 'moj', d: 'D1', lock: true }], steps: { pull: { ex: 'pullup', at: 3 } }, mini: { move: 'pushup', target: 20, since: '2027-01-01' }, macroOverride: { kcal: 3000, protein: 150, carbs: 400, fat: 80 }, ttsVoice: 4 });
  s.workouts = Array.from({ length: 400 }, (_, i) => ({ id: 'w' + i, date: `2026-${String(i % 12 + 1).padStart(2, '0')}-10`, name: 'Trening A', planId: 'preset_ab', dayId: 'A', startedAt: 1e12 + i, finishedAt: 1e12 + i + 9, minutes: 60, notes: 'Poszło „lekko” 💪', tags: ['rain'], hr: { avg: 120, samples: 3, at: 1 }, exercises: [{ id: 'e' + i, exerciseId: 'bench_bb', note: 'łokcie', superset: 'x', sets: [{ id: 's' + i, w: 82.5, reps: 5, rir: 1, type: 'work', done: true }] }] }));
  s.workouts.push({ id: 'trwa', date: '2027-01-02', name: 'Wolny trening', startedAt: 2e12, exercises: [] });
  s.activeWorkoutId = 'trwa';
  s.plans.push({ id: 'moj', name: 'Mój plan', days: [{ id: 'D1', name: 'Góra', exercises: [{ exerciseId: 'custom_1', sets: 3, repMin: 5, repMax: 8, priority: 'req' }] }] });
  s.activePlanId = 'moj';
  s.customExercises = [{ id: 'custom_1', name: 'Wiosło po mojemu', muscle: 'plecy', secondary: [], equip: 'inne', kind: 'weight', level: 1, compound: true, custom: true }];
  s.quests.push({ id: 'q_1', title: 'Bez słodyczy', icon: '⭐', target: 1, unit: 'raz', step: 1, xp: 10, active: true });
  s.questLog = { '2027-01-01': { water: 2.5, q_1: 1, 'skip:steps': 1 } };
  s.body = [{ date: '2027-01-01', weight: 70.5 }];
  s.game = { freezes: 2, freezeUsedWeeks: ['2026-W50'], seenBadges: ['pierwszy'], badgeRank: { pierwszy: 2 }, themes: ['krew'], events: { sylwester: '2026-12-31' }, feasts: { 'paczek-2027': { n: 40 } }, mates: { 'paczek-2027': { ala: { name: 'Ala', n: 3 } } } };
  const card = { v: 1, id: 'ala', name: 'Ala', at: 1, week: '2026-W52', level: 3, xp: 1, weekXp: 1, weekSessions: 1, weekTonnage: 1, streak: 1, sessions: 1, prs: 1, tonnage: 1, cls: 'x', best: {} };
  const friendKey = { doc: SECRETS.friendDoc, key: SECRETS.friendKey };
  s.friends = [{ card: { ...card, live: friendKey }, importedAt: 7, live: friendKey }];
  s.live = { on: true, doc: SECRETS.doc, key: SECRETS.key, sent: 'x' };
  s.liveAuth = SECRETS.token;
  s.meals = [{ id: 'm', date: '2027-01-01', at: 1, name: 'Jajecznica', kcal: 400, protein: 30, fat: 20, carbs: 5, source: 'photo' }];
  s.tools = [{ id: 't', tool: 'breath', at: 1, date: '2027-01-01', min: 5, name: 'Oddech' }];
  s.extras = [{ id: 'x', date: '2027-01-01', at: 1, title: 'Spacer', icon: '🚶', cat: 'ruch' }];
  s.journal = [{ id: 'j', date: '2027-01-01', at: 1, mood: 4, text: 'Dobry dzień' }];
  s.experts = { channels: [{ id: 'UC1', name: 'Kanał' }], saved: [{ id: 'p', tool: 'breath', title: 'Porada', what: 'x', steps: [], src: { id: 'v', title: 'v', ch: 'c' } }], no: ['n'] };
  s.health = { connected: true, permsV: 3, denied: ['weight'], daysAt: 1, days: { '2027-01-01': { steps: 9000, sleepH: 7.5 } }, sources: { zepp: { at: 1, types: { steps: 1 } } }, ext: [{ id: 'z', at: 1, min: 30, type: 'run', src: 'zepp' }] };
}
const LOCAL = { setbook_device_id: 'moje-id', gainform_exp_links: '[{"v":{"id":"abc"}}]', gainform_exp_notes: '{"abc":{"summary":"ważne"}}', gainform_exp_seen: '["abc"]' };
/** Pola, które z założenia zostają na starym telefonie. */
function portable(s) {
  const c = json(s);
  delete c.settings.geminiKey; delete c.settings.lastBackupAt; delete c.live; delete c.liveAuth;
  c.friends.forEach(f => { delete f.live; delete f.card.live; });
  c.health.connected = false; delete c.health.permsV; delete c.health.denied;
  return c;
}

try {
  const old = await install();
  old.store.update(fill);
  Object.entries(LOCAL).forEach(([k, v]) => old.memory.setItem(k, v));
  old.memory.setItem('gainform_exp_feed', 'pamięć podręczna');
  const source = json(old.store.getState());
  const text = old.restore.backupText();
  const key = await old.file.deriveKey(PASSWORD);
  const backup = await old.file.seal(text, key);

  await test('każde pole stanu jest w danych testowych, więc nowe pole nie ominie kopii po cichu', () => {
    const fresh = Object.keys(old.store.freshState());
    fresh.forEach(k => assert.ok(k in source, k));
    assert.deepEqual(Object.keys(JSON.parse(text).data).sort(), Object.keys(source).filter(k => k !== 'live' && k !== 'liveAuth').sort());
  });

  await test('w kopii nie ma kluczy ani tokenów', () => {
    Object.entries(SECRETS).forEach(([k, v]) => assert.ok(!text.includes(v), k));
    const walk = (o, path = '') => { if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { assert.ok(!/token|password|haslo|secret|^pin$|geminiKey|liveAuth/i.test(k), path + k); walk(v, path + k + '.'); }); };
    walk(JSON.parse(text));
  });

  await test('bez hasła z pliku nie da się nic odczytać', async () => {
    const raw = new TextDecoder('latin1').decode(backup);
    ['Kuba', 'GainForm', 'workouts', '2027-01', 'bench_bb', PASSWORD].forEach(w => assert.ok(!raw.includes(w), w));
    await assert.rejects(old.restore.readBackup(backup, 'złe hasło'), /Złe hasło/);
    await assert.rejects(old.restore.readBackup(backup, ''), /Złe hasło/);
    const again = await old.file.seal(text, key);
    assert.notDeepEqual(again.slice(29, 41), backup.slice(29, 41), 'każda kopia ma nowy IV');
  });

  await test('uszkodzony, ucięty i obcy plik jest odrzucany', async () => {
    const bad = backup.slice(); bad[bad.length >> 1] ^= 1;
    await assert.rejects(old.restore.readBackup(bad, PASSWORD), /uszkodzony/);
    await assert.rejects(old.restore.readBackup(backup.slice(0, 1000), PASSWORD), /uszkodzony/);
    await assert.rejects(old.restore.readBackup(backup.slice(0, 20), PASSWORD), /uszkodzony/);
    await assert.rejects(old.restore.readBackup(new TextEncoder().encode('notatki'), ''), /To nie jest plik kopii/);
    await assert.rejects(old.restore.readBackup(new TextEncoder().encode('{"a":1}'), ''), /Nie rozpoznano/);
  });

  await test('kopia → czysta instalacja → przywrócenie → te same dane, także po ponownym uruchomieniu', async () => {
    const fresh = await install();
    assert.equal(fresh.store.getState().workouts.length, 0);
    const p = await fresh.restore.readBackup(backup, PASSWORD);
    assert.ok(Math.abs(Date.now() - p.at) < 60e3);
    assert.equal(Object.fromEntries(fresh.restore.summary(p.state, p.local))['Treningi'], 401);
    assert.equal(fresh.store.getState().workouts.length, 0, 'podgląd niczego nie zmienia');
    fresh.restore.restore(p);
    const again = await install(fresh.memory);
    assert.deepEqual(json(again.store.getState()), portable(source));
    Object.entries(LOCAL).forEach(([k, v]) => assert.equal(again.memory.getItem(k), v));
    assert.equal(again.memory.getItem('gainform_exp_feed'), null);
    assert.deepEqual(again.restore.afterRestore(), { health: true, gemini: true, live: true, liveFriends: 1 });
  });

  await test('przywrócenie na telefonie z danymi odkłada je, zostawia jego klucze i da się cofnąć', async () => {
    const phone = await install();
    phone.store.update(s => { s.onboarded = true; s.profile.name = 'Inny'; s.settings.geminiKey = 'NOWY'; s.live = { on: true, doc: 'd', key: 'k' }; s.liveAuth = 't'; s.health.connected = true; });
    phone.store.flush();
    phone.memory.setItem('setbook_device_id', 'inny-id');
    const before = json(phone.store.getState());
    phone.restore.restore(await phone.restore.readBackup(backup, PASSWORD));
    const s = phone.store.getState();
    assert.deepEqual([s.profile.name, s.settings.geminiKey, s.live.doc, s.liveAuth, s.health.connected], ['Kuba Żółw', 'NOWY', 'd', 't', true]);
    phone.restore.undoRestore();
    const again = await install(phone.memory);
    assert.deepEqual(json(again.store.getState()), before);
    assert.equal(again.memory.getItem('setbook_device_id'), 'inny-id');
    assert.equal(again.restore.undoAt(), undefined);
  });

  await test('gdy brakuje miejsca, zostają obecne dane', async () => {
    const phone = await install();
    phone.store.update(s => { s.onboarded = true; s.profile.name = 'Inny'; });
    phone.store.flush();
    const before = json(phone.store.getState()), p = await phone.restore.readBackup(backup, PASSWORD);
    phone.memory.full = phone.memory.getItem(phone.store.STORAGE_KEY).length + 2000; // odłożenie się mieści, duża kopia już nie
    assert.throws(() => phone.restore.restore(p), /Wróciły poprzednie dane/);
    assert.deepEqual(json(phone.store.getState()), before);
    assert.deepEqual(JSON.parse(phone.memory.getItem(phone.store.STORAGE_KEY)), before);
    phone.memory.full = 100;
    assert.throws(() => phone.restore.restore(p), /Nic nie zmieniono/);
    assert.deepEqual(JSON.parse(phone.memory.getItem(phone.store.STORAGE_KEY)), before);
  });

  await test('kopie ze starszych wersji: 3.0 z brakującymi polami, zwykły .json i dziennik v2', async () => {
    const app = await install(), enc = new TextEncoder();
    const w = { id: 'a', date: '2026-12-20', name: 'Trening A', finishedAt: 1, exercises: [{ id: 'e', exerciseId: 'bench_bb', sets: [{ id: 's', w: 60, reps: 5, type: 'work', done: true }] }] };
    const v30 = { version: 3, onboarded: true, profile: { name: 'Stary' }, settings: { restSec: 77 }, workouts: [w], plans: [], quests: [{ id: 'creatine', title: 'Kreatyna', icon: '', target: 4, unit: '', step: 1, xp: 1, active: true }], questLog: { '2026-12-20': { creatine: 4 } } };
    const sealed = await app.file.seal(JSON.stringify({ app: 'GainForm', kind: 'backup', format: 1, version: '3.0.0', exportedAt: '2026-12-20T10:00:00Z', data: v30 }), key);
    for (const p of [await app.restore.readBackup(sealed, PASSWORD), await app.restore.readBackup(enc.encode(JSON.stringify({ app: 'SetBook', format: 3, exportedAt: '2026-12-20T10:00:00Z', data: v30 })), '')]) {
      app.restore.restore(p);
      const s = app.store.getState();
      assert.deepEqual([s.profile.name, s.settings.restSec, s.settings.waterEveryH, s.workouts.length, s.settings.creatineCaps, s.questLog['2026-12-20'].creatine], ['Stary', 77, 2, 1, 4, 1]);
      assert.ok(s.plans.some(x => x.id === 'preset_ab') && Array.isArray(s.friends) && Array.isArray(s.meals));
    }
    const v2 = { logs: { '2026-11-01': { planId: 'A', entries: { x: { _name: 'Moje ćwiczenie', rows: [{ w: 50, r: 8, done: true }] } } } } };
    const p2 = await app.restore.readBackup(enc.encode(JSON.stringify(v2)), '');
    assert.equal(p2.state.workouts.length, 1);
    const newer = await app.file.seal(JSON.stringify({ app: 'GainForm', kind: 'backup', format: 2, data: {} }), key);
    await assert.rejects(app.restore.readBackup(newer, PASSWORD), /nowszej wersji/);
  });

  const dir = mkdtempSync(join(tmpdir(), 'rot-'));
  try {
    const java = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8' });
    const c = java('javac', ['-encoding', 'UTF-8', '-d', dir, 'native/backup/android/src/main/java/pl/gainform/backup/Rotation.java', 'native/backup/test/RotationTest.java']);
    if (c.error) { if (process.env.CI) throw c.error; console.log('– pominięto test folderu: brak Javy'); }
    else {
      assert.equal(c.status, 0, c.stderr);
      const r = java('java', ['-cp', dir, 'pl.gainform.backup.RotationTest']);
      await test('folder: nazwa tymczasowa, sprawdzenie, 5 ostatnich, obce pliki nietknięte', () => assert.equal(r.status, 0, r.stderr));
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log(`Kopia zapasowa: ${n} testów OK`);
} finally { await server.close(); }
process.exit(0);
