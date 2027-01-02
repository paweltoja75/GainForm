// Kopia na telefonie. Po każdej zmianie danych aplikacja odkłada świeży zaszyfrowany plik, a część natywna (native/backup)
// zapisuje go w wybranym folderze: po naciśnięciu przycisku albo raz w tygodniu, także przy zamkniętej aplikacji.
import { useSyncExternalStore } from 'react';
import { registerPlugin } from '@capacitor/core';
import { isNative } from '../native';
import { getState, onStateChange } from '../store';
import { BackupError, deriveKey, fromB64, seal, toB64, type BackupKey } from './backupFile';
import { backupText } from './restore';
import { syncWater } from './water';

export interface BackupStatus { enabled: boolean; folder: string; folderOk: boolean; okAt: number; okName: string; error: string; errorAt: number }
interface BackupPlugin {
  status(): Promise<BackupStatus>;
  pickFolder(): Promise<BackupStatus & { picked: boolean }>;
  setKey(o: { key: string; salt: string; iterations: number }): Promise<BackupStatus>;
  getKey(): Promise<{ key: string; salt: string; iterations: number }>;
  stage(o: { data: string }): Promise<void>;
  fail(o: { reason: string }): Promise<BackupStatus>;
  run(o: { onlyIfDue: boolean }): Promise<BackupStatus>;
  disable(): Promise<BackupStatus>;
}
const Backup = registerPlugin<BackupPlugin>('Backup');

// ---------- stan dla ekranów ----------
let status: BackupStatus | null = null;
const subs = new Set<() => void>();
function show(s: BackupStatus) { status = s; subs.forEach(f => f()); return s; }
export const useBackup = () => useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => status);

/** Powód ostrzeżenia albo pusty tekst. Osiem dni bez kopii też jest ostrzeżeniem, bo Android mógł zatrzymać zadanie w tle. */
export function backupProblem(s: BackupStatus | null, now = Date.now()): string {
  if (!s?.enabled) return '';
  if (s.error) return s.error;
  if (!s.folderOk) return 'Nie ma dostępu do folderu kopii. Wybierz go ponownie.';
  return s.okAt && now - s.okAt > 8 * 864e5 ? 'Od ponad tygodnia nie powstała nowa kopia.' : '';
}

// ---------- przygotowanie pliku ----------
let key: BackupKey | null = null;
let queue: Promise<unknown> = Promise.resolve();
/** Jedna rzecz naraz, żeby starszy plik nie nadpisał nowszego. */
function inTurn<T>(fn: () => Promise<T>): Promise<T> {
  const p = queue.then(fn);
  queue = p.catch(() => {});
  return p;
}
const why = (e: unknown, d: string) => (e as Error)?.message || d;

async function stage() {
  try {
    if (!key) {
      const k = await Backup.getKey();
      key = { raw: fromB64(k.key), salt: fromB64(k.salt), iterations: k.iterations };
    }
    await Backup.stage({ data: toB64(await seal(backupText(), key)) });
  } catch (e) {
    show(await Backup.fail({ reason: why(e, 'Nie udało się przygotować kopii.') }));
    throw e;
  }
}
const stageSoon = () => inTurn(async () => { if (status?.enabled) await stage(); }).catch(() => { /* powód jest już w stanie */ });

async function write(onlyIfDue: boolean) {
  await syncWater(); // woda dopisana z powiadomienia też ma być w kopii
  return inTurn(async () => { await stage(); return show(await Backup.run({ onlyIfDue })); });
}

/** „Zrób kopię teraz”. Rzuca błąd z powodem, gdy kopia się nie udała. */
export async function backupToFolder() {
  const s = await write(false);
  if (s.error) throw new BackupError(s.error);
}

export async function pickFolder(): Promise<boolean> {
  const { picked, ...s } = await Backup.pickFolder();
  show(s);
  return picked;
}

export async function setPassword(password: string) {
  const k = await deriveKey(password);
  await inTurn(async () => { show(await Backup.setKey({ key: toB64(k.raw), salt: toB64(k.salt), iterations: k.iterations })); key = k; });
}

export async function disableBackup() {
  await inTurn(async () => { key = null; show(await Backup.disable()); });
}

/** Start aplikacji. Gdy kopia jest wyłączona, nie robi nic poza odczytem stanu. */
export function startBackup(): () => void {
  if (!isNative()) return () => {};
  let timer = 0;
  const check = async () => {
    try { if (show(await Backup.status()).enabled) await write(true); } catch (e) { console.error('Kopia zapasowa', e); }
  };
  const soon = () => { clearTimeout(timer); if (!getState().activeWorkoutId) timer = window.setTimeout(stageSoon, 4000); };
  const vis = () => { clearTimeout(timer); if (document.hidden) stageSoon(); else check(); };
  const off = onStateChange(soon);
  document.addEventListener('visibilitychange', vis);
  check();
  return () => { off(); clearTimeout(timer); document.removeEventListener('visibilitychange', vis); };
}
