// Zawartość kopii i przywracanie. Bez części natywnej, żeby cały obieg dało się sprawdzić testem (scripts/test-backup.mjs).
import type { AppState } from '../types';
import { STORAGE_KEY, freshState, getState, migrateLegacy, normalizeState, replaceState } from '../store';
import { BackupError, isBackupFile, unseal } from './backupFile';
import { CURRENT_VERSION } from './update';

/** Dane użytkownika poza głównym stanem: identyfikator w lidze, wrzucone filmy, notatki AI i to, co już obejrzane. */
export const LOCAL_KEYS = ['setbook_device_id', 'gainform_exp_links', 'gainform_exp_notes', 'gainform_exp_seen'];
const BEFORE = 'gainform_przed_przywroceniem', AFTER = 'gainform_po_przywroceniu';

/** Czego używano na starym telefonie, a co nie trafia do kopii. Z tego powstaje lista „włącz od nowa”. */
export interface Had { health: boolean; gemini: boolean; live: boolean; liveFriends: number }
interface Payload { app: 'GainForm'; kind: 'backup'; format: 1; version: string; exportedAt: string; had: Had; data: AppState; local: Record<string, string> }
export interface Parsed { at?: number; version?: string; state: AppState; local?: Record<string, string>; had: Had }

const had = (s: AppState): Had => ({
  health: !!s.health?.connected,
  gemini: !!s.settings?.geminiKey || (s.meals || []).some(m => m.source === 'photo' || m.source === 'voice'),
  live: !!s.live?.on,
  liveFriends: (s.friends || []).filter(f => f.live).length
});

const readLocal = () => Object.fromEntries(LOCAL_KEYS.flatMap(k => { const v = localStorage.getItem(k); return v === null ? [] : [[k, v]]; }));
function writeLocal(l: Record<string, string>) { LOCAL_KEYS.forEach(k => { if (k in l) localStorage.setItem(k, l[k]); else localStorage.removeItem(k); }); }

/** Cały stan bez kluczy i tokenów oraz bez zgód, które dotyczą tylko tego telefonu. */
export function backupText(): string {
  const src = getState(), data = structuredClone(src);
  delete data.settings.geminiKey;
  delete data.settings.lastBackupAt;
  delete data.live;
  delete data.liveAuth;
  data.friends.forEach(f => { delete f.live; delete f.card.live; });
  data.health.connected = false;
  delete data.health.permsV;
  delete data.health.denied;
  const p: Payload = { app: 'GainForm', kind: 'backup', format: 1, version: CURRENT_VERSION, exportedAt: new Date().toISOString(), had: had(src), data, local: readLocal() };
  return JSON.stringify(p);
}

/** Zaszyfrowana kopia albo wcześniejszy plik .json (GainForm, SetBook i dziennik v2). Niczego jeszcze nie zmienia. */
export async function readBackup(file: Uint8Array<ArrayBuffer>, password: string): Promise<Parsed> {
  const text = isBackupFile(file) ? await unseal(file, password) : new TextDecoder().decode(file);
  let o: Partial<Payload> & { logs?: unknown; customPlans?: unknown };
  try { o = JSON.parse(text.trim()); } catch { throw new BackupError('To nie jest plik kopii GainForm.'); }
  if (!o || typeof o !== 'object') throw new BackupError('To nie jest plik kopii GainForm.');
  if (o.kind === 'backup' && Number(o.format) > 1) throw new BackupError('Ta kopia pochodzi z nowszej wersji GainForm. Najpierw zaktualizuj aplikację.');
  const at = Date.parse(o.exportedAt || '') || undefined;
  const d = (o.data || o) as AppState & { logs?: unknown; customPlans?: unknown };
  try {
    if (d.logs || d.customPlans) {
      const { state } = migrateLegacy(d as unknown as Parameters<typeof migrateLegacy>[0], freshState());
      return { at, state, had: had(state) };
    }
    if (Number(d.version) > 3) throw new BackupError('Ta kopia pochodzi z nowszej wersji GainForm. Najpierw zaktualizuj aplikację.');
    if (d.version !== 3 || !Array.isArray(d.workouts) || d.workouts.some(w => !w?.id || !w.date || !Array.isArray(w.exercises))) throw new BackupError('Nie rozpoznano zawartości kopii.');
    const def = freshState();
    const state = normalizeState({ ...d, plans: d.plans || def.plans, quests: d.quests || def.quests });
    return { at, version: o.version, state, local: o.local, had: o.had || had(state) };
  } catch (e) { throw e instanceof BackupError ? e : new BackupError('Zawartość kopii jest uszkodzona.'); }
}

export function summary(s: AppState, local?: Record<string, string>): [string, number][] {
  const count = (k: string) => { try { return Object.keys(JSON.parse(local?.[k] || '[]')).length; } catch { return 0; } };
  return ([
    ['Treningi', s.workouts.length], ['Własne plany', s.plans.filter(p => !p.preset).length], ['Własne ćwiczenia', s.customExercises.length],
    ['Dni z zadaniami', Object.keys(s.questLog).length], ['Własne nawyki', s.quests.filter(q => q.id.startsWith('q_')).length], ['Pomiary wagi', s.body.length], ['Posiłki', s.meals.length],
    ['Sesje narzędzi', s.tools?.length || 0], ['Wpisy w dzienniku', s.journal?.length || 0], ['Znajomi w lidze', s.friends.length],
    ['Zapisane porady', s.experts?.saved.length || 0], ['Wrzucone filmy', count('gainform_exp_links')], ['Notatki z filmów', count('gainform_exp_notes')]
  ] as [string, number][]).filter(([, n]) => n > 0);
}
export const lastWorkout = (s: AppState) => s.workouts.reduce((m, w) => w.date > m ? w.date : m, '');

// ---------- przywracanie ----------
interface Saved { at: number; state: AppState; local: Record<string, string> }
/** Zapisuje stan i sprawdza, czy naprawdę trafił do pamięci telefonu. */
function commit(state: AppState, local?: Record<string, string>) {
  replaceState(state);
  if (local) writeLocal(local);
  if (localStorage.getItem(STORAGE_KEY) !== JSON.stringify(state)) throw new BackupError('Telefon nie zapisał danych. Może brakować miejsca.');
}

/** Zastępuje dane. Obecne zostają odłożone, a przy błędzie od razu wracają. Klucze i zgody tego telefonu się nie zmieniają. */
export function restore(p: Parsed) {
  const cur = getState(), saved: Saved = { at: Date.now(), state: cur, local: readLocal() }, prev = localStorage.getItem(BEFORE);
  const text = JSON.stringify(saved);
  try {
    localStorage.setItem(BEFORE, text);
    if (localStorage.getItem(BEFORE) !== text) throw new Error();
  } catch {
    if (prev !== null) try { localStorage.setItem(BEFORE, prev); } catch { /* poprzednia i tak mogła zostać */ }
    throw new BackupError('Brakuje miejsca, żeby odłożyć obecne dane. Nic nie zmieniono.');
  }
  const next = structuredClone(p.state);
  next.onboarded = true;
  const { connected, permsV, denied } = cur.health;
  next.health = { ...next.health, connected, permsV, denied };
  if (permsV === undefined) delete next.health.permsV;
  if (denied === undefined) delete next.health.denied;
  if (cur.settings.geminiKey) next.settings.geminiKey = cur.settings.geminiKey;
  if (cur.live) { next.live = cur.live; if (cur.liveAuth) next.liveAuth = cur.liveAuth; }
  next.friends.forEach(f => { const k = cur.friends.find(x => x.card.id === f.card.id)?.live; if (k) f.live = k; });
  try {
    commit(next, p.local);
    localStorage.setItem(AFTER, JSON.stringify(p.had));
  } catch (e) {
    replaceState(cur);
    writeLocal(saved.local);
    throw new BackupError((e instanceof BackupError ? e.message : 'Przywracanie się nie udało.') + ' Wróciły poprzednie dane.');
  }
}

const readBefore = (): Saved | null => { try { return JSON.parse(localStorage.getItem(BEFORE) || 'null'); } catch { return null; } };
export const undoAt = (): number | undefined => readBefore()?.at;
/** Cofa ostatnie przywrócenie. */
export function undoRestore() {
  const b = readBefore();
  if (!b) throw new BackupError('Nie ma odłożonych danych.');
  commit(b.state, b.local);
  localStorage.removeItem(BEFORE);
  localStorage.removeItem(AFTER);
}

export const afterRestore = (): Had | null => { try { return JSON.parse(localStorage.getItem(AFTER) || 'null'); } catch { return null; } };
export const afterRestoreDone = () => localStorage.removeItem(AFTER);
