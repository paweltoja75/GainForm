// Cały obieg kopii na prawdziwym Androidzie. Ekranami aplikacji steruje przez WebView (CDP), oknami systemu przez uiautomator.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const [apk, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const PKG = 'pl.trening.dziennik', DIR = '/sdcard/Documents/GainForm', PASSWORD = 'tajne hasło 7', JOB = '470117';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 64e6 });
const sh = c => adb('shell', c).trim();
let n = 0;
const shot = name => { try { writeFileSync(`${out}/${String(++n).padStart(2, '0')}-${name}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 64e6 })); } catch { /* tylko podgląd */ } };
async function until(what, fn, ms = 30000) {
  let last;
  for (const end = Date.now() + ms; Date.now() < end; await sleep(500)) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } }
  shot('brak'); throw new Error(`Nie doczekano się: ${what}. ${last?.message || ''}`);
}

// ---------- okna systemu ----------
function nodes() {
  sh('uiautomator dump /sdcard/ui.xml >/dev/null 2>&1');
  return [...sh('cat /sdcard/ui.xml').matchAll(/<node [^>]*>/g)].map(([s]) => { const g = k => s.match(new RegExp(` ${k}="([^"]*)"`))?.[1] || ''; const b = g('bounds').match(/\d+/g).map(Number); return { text: g('text'), desc: g('content-desc'), on: g('enabled') === 'true', x: (b[0] + b[2]) >> 1, y: (b[1] + b[3]) >> 1 }; });
}
const sysTap = (re, ms) => until('przycisk ' + re, () => { const x = nodes().find(v => v.on && (re.test(v.text) || re.test(v.desc))); if (x) sh(`input tap ${x.x} ${x.y}`); return x; }, ms);
async function chooseFolder() {
  // Okno otwiera się w różnych miejscach: najpierw do pamięci telefonu, potem Documents → GainForm.
  await until('folder GainForm', async () => {
    const all = nodes(), has = re => all.find(v => re.test(v.text));
    if (has(/^(Files in |Pliki w )?GainForm$/) && has(/^use this folder$/i) && !has(/^Documents$/)) return true;
    const next = has(/^GainForm$/) || has(/^Documents$/) || all.find(v => /show roots/i.test(v.desc));
    if (next) { sh(`input tap ${next.x} ${next.y}`); await sleep(1500); }
    return false;
  }, 60000);
  shot('wybor-folderu');
  await sysTap(/^use this folder$/i);
  await sysTap(/^allow$/i);
}

// ---------- ekrany aplikacji ----------
let ws, id = 0;
async function attach() {
  try { ws?.close(); } catch { /* stare połączenie */ }
  const url = await until('WebView', async () => {
    const pid = sh(`pidof ${PKG}`);
    adb('forward', 'tcp:9333', `localabstract:webview_devtools_remote_${pid}`);
    return (await (await fetch('http://127.0.0.1:9333/json')).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl;
  }, 60000);
  ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
}
const js = expr => new Promise((res, rej) => {
  const my = ++id, t = setTimeout(() => rej(new Error('WebView nie odpowiada')), 15000);
  const on = e => { const m = JSON.parse(e.data); if (m.id !== my) return; clearTimeout(t); ws.removeEventListener('message', on); if (m.result?.exceptionDetails) rej(new Error(JSON.stringify(m.result.exceptionDetails).slice(0, 400))); else res(m.result?.result?.value); };
  ws.addEventListener('message', on);
  ws.send(JSON.stringify({ id: my, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true } }));
});
const sees = t => until('tekst „' + t + '”', () => js(`document.body.innerText.toLowerCase().includes(${JSON.stringify(t.toLowerCase())})`));
const tap = t => until('przycisk „' + t + '”', () => js(`(() => { const b = [...document.querySelectorAll('button')].filter(x => !x.disabled && (x.innerText.trim() + ' ' + (x.ariaLabel || '')).includes(${JSON.stringify(t)})).pop(); if (b) b.click(); return !!b; })()`));
const type = (sel, v) => until('pole ' + sel, () => js(`(() => { const i = document.querySelector('${sel}'); if (!i) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, ${JSON.stringify(v)}); i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`));
const open = async () => { sh(`am start -W -n ${PKG}/.MainActivity`); await attach(); await until('start', () => js('!!document.querySelector("#root")?.children.length')); };
const store = async () => JSON.parse(await js(`localStorage.getItem('setbook_v3')`));
const files = () => sh(`ls ${DIR}`).split('\n').map(s => s.trim()).filter(Boolean).sort();
const conf = () => sh(`run-as ${PKG} cat no_backup/gainform-backup.properties`);
const ok = m => console.log('✓ ' + m);
async function install() {
  adb('install', apk);
  sh(`pm grant ${PKG} android.permission.POST_NOTIFICATIONS`);
  await open();
}

try {
  sh(`rm -rf ${DIR}; mkdir -p ${DIR}`);
  // Emulator bez karty graficznej wywraca się na WebGL (postać 3D). Kopia go nie potrzebuje.
  sh(`echo '_ --disable-3d-apis' > /data/local/tmp/webview-command-line`);
  await install();
  await sees('Przywróć z kopii');

  // Dane starego telefonu, razem z kluczem, którego w kopii ma nie być.
  await js(`(() => { const w = Array.from({ length: 30 }, (_, i) => ({ id: 'w' + i, date: '2026-12-' + String(i + 1).padStart(2, '0'), name: 'Trening A', finishedAt: 1, exercises: [{ id: 'e' + i, exerciseId: 'bench_bb', sets: [{ id: 's' + i, w: 80, reps: 5, type: 'work', done: true }] }] }));
    window.__d = { version: 3, onboarded: true, profile: { name: 'Żaneta', weight: 61.5 }, settings: { restSec: 95, geminiKey: 'AIzaTAJNE' }, workouts: w, plans: [], quests: [], questLog: { '2026-12-30': { water: 2 } }, journal: [{ id: 'j', date: '2026-12-30', at: 1, text: 'Dobry dzień' }] };
    // Aplikacja zapisuje swój stan przy zamykaniu strony, więc dane podmieniamy tuż po tym zapisie.
    const put = () => localStorage.setItem('setbook_v3', JSON.stringify(window.__d)); window.addEventListener('pagehide', put); document.addEventListener('visibilitychange', put); location.reload(); })()`).catch(() => {});
  await sleep(3000); await attach();
  await until('dane starego telefonu', async () => (await store()).profile.name === 'Żaneta');
  const closePopups = () => js(`document.querySelectorAll('.sheet-bg').forEach(b => b.click())`);
  await sleep(1500);
  for (let i = 0; i < 12; i++) { await closePopups(); await sleep(300); }
  assert.ok(!sh(`run-as ${PKG} ls no_backup`).includes('gainform-backup'), 'domyślnie wyłączona');

  await tap('Profil'); await tap('Kopia z hasłem i nowy telefon');
  await tap('Kopia raz w tygodniu');
  await type('#bk-a', PASSWORD); await type('#bk-c', PASSWORD);
  await sleep(300); await tap('Wybierz folder');
  await chooseFolder();
  await until('pierwsza kopia', () => files().length === 1, 60000);
  const first = files()[0];
  assert.match(first, /^gainform-\d{4}-\d{2}-\d{2}-\d{4}\.backup$/);
  assert.match(conf(), /okAt=\d+/);
  assert.ok(!conf().includes('tajne'), 'hasło nie jest zapisane');
  await sees('Ostatnia udana kopia'); await sleep(1000); shot('ekran-kopii');
  ok('wybór folderu i pierwsza kopia: ' + first);

  for (let i = 1; i <= 6; i++) sh(`cp ${DIR}/${first} ${DIR}/gainform-2026-0${i}-01-1200.backup`);
  sh(`echo notatki > ${DIR}/gainform-2025-01-01-1200.backup; echo x > ${DIR}/inny.txt`);
  const minute = () => sh('date +%H%M');
  const was = minute(); await until('następna minuta', () => minute() !== was, 70000);
  await tap('Zrób kopię teraz');
  await until('sprzątanie', () => files().length === 7, 30000);
  const after = files();
  assert.ok(after.includes(first) && after.includes('inny.txt') && after.includes('gainform-2025-01-01-1200.backup') && !after.includes('gainform-2026-03-01-1200.backup') && after.includes('gainform-2026-04-01-1200.backup'), after.join());
  ok('zostaje 5 ostatnich, obce pliki nietknięte');

  // Kopia w tle: proces aplikacji zabity, minął tydzień.
  await js(`document.querySelector('.full-head .btn').click()`);
  sh('input keyevent HOME'); await sleep(3000);
  const kill = async () => until('zamknięcie aplikacji', async () => { sh(`am kill ${PKG}`); await sleep(1000); return !sh(`pidof ${PKG} || true`); });
  await kill();
  sh(`run-as ${PKG} sed -i 's/^okAt=.*/okAt=1000/' no_backup/gainform-backup.properties`);
  const was2 = minute(); await until('następna minuta', () => minute() !== was2, 70000);
  const before = files();
  sh(`cmd jobscheduler run -f ${PKG} ${JOB}`);
  await until('kopia w tle', () => files().some(f => !before.includes(f)) && !/okAt=1000\b/.test(conf()), 30000);
  const last = files().filter(f => /^gainform-20(2[7-9]|[3-9])/.test(f) || !before.includes(f)).pop();
  assert.equal(files().length, 7);
  ok('kopia co tydzień przy zamkniętej aplikacji: ' + last);

  const source = await (async () => { await open(); return store(); })();
  sh('input keyevent HOME'); await sleep(3000); await kill();

  // Folder zniknął: ostrzeżenie w powiadomieniu i na ekranie Dziś.
  sh(`mv ${DIR} /sdcard/Documents/Schowek`);
  sh(`run-as ${PKG} sed -i 's/^okAt=.*/okAt=1000/' no_backup/gainform-backup.properties`);
  sh(`cmd jobscheduler run -f ${PKG} ${JOB}`);
  await until('powód błędu', () => /error=/.test(conf()));
  await until('powiadomienie', () => sh('dumpsys notification --noredact').includes('Kopia zapasowa się nie udała'));
  await open(); await sees('Kopia zapasowa się nie udała'); await sleep(1000); shot('ostrzezenie');
  ok('nieudana kopia ostrzega');
  sh(`mv /sdcard/Documents/Schowek ${DIR}`);

  // Nowy telefon: odinstalowanie usuwa wszystko oprócz folderu.
  adb('uninstall', PKG);
  await install();
  await sees('Masz kopię danych?');
  await tap('Przywróć z kopii'); await tap('Wybierz plik kopii');
  await until('plik kopii w oknie systemu', async () => {
    const all = nodes(), at = re => all.find(v => re.test(v.text));
    const file = at(new RegExp('^' + last.replaceAll('.', '\\.') + '$'));
    const next = file || at(/^GainForm$/) || at(/^Documents$/) || at(/sdk_gphone|Internal storage/i) || all.find(v => /show roots/i.test(v.desc));
    if (next) { sh(`input tap ${next.x} ${next.y}`); await sleep(1500); }
    return !!file;
  }, 90000);
  await type('#bk-r', PASSWORD); await sleep(300); await tap('Pokaż, co jest w kopii');
  await sees('Żaneta'); shot('podglad');
  await tap('Przywróć te dane');
  await sleep(3000); await attach();
  await sees('Dane są na miejscu'); await sleep(1000); shot('po-przywroceniu');
  const restored = await store();
  for (const s of [source, restored]) { delete s.settings.geminiKey; delete s.settings.lastBackupAt; delete s.health; delete s.game.events; }
  assert.deepEqual(restored, source);
  assert.equal(restored.workouts.length, 30);
  ok('czysta instalacja i przywrócenie: dane takie same');
} catch (e) {
  shot('blad');
  try { console.log('Ekran systemu:', nodes().map(x => x.text || x.desc).filter(Boolean).join(' | ')); } catch { /* tylko diagnostyka */ }
  try { console.log('Aplikacja:', (await js('document.body.innerText')).slice(0, 1500)); } catch { /* tylko diagnostyka */ }
  try { writeFileSync(out + '/ui.xml', sh('cat /sdcard/ui.xml')); writeFileSync(out + '/logcat.txt', adb('logcat', '-d', '-t', '3000')); console.log(files().join('\n')); console.log(conf()); } catch { /* tylko diagnostyka */ }
  try { console.log(adb('logcat', '-d', '-b', 'crash', '-t', '60')); } catch { /* tylko diagnostyka */ }
  console.error(e); process.exit(1);
}
process.exit(0);
