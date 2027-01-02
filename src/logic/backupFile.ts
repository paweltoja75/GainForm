// Plik kopii: nagłówek (znacznik, liczba rund, sól, IV) i dane zaszyfrowane AES-256-GCM kluczem z hasła (PBKDF2-SHA-256).
// Jawnie zapisane są tylko parametry szyfrowania. Data kopii i jej zawartość są już w zaszyfrowanej części.
export const MAGIC = 'GFBACKUP';
export const ITERATIONS = 600_000;
export const MIN_PASSWORD = 8;
const HEAD = MAGIC.length + 1 + 4 + 16 + 12; // znacznik, wersja pliku, rundy, sól, IV

const enc = new TextEncoder(), dec = new TextDecoder();
type Bytes = Uint8Array<ArrayBuffer>;
/** Surowy klucz z hasła. Na telefonie leży w systemowym sejfie na klucze, a hasła nie zapisujemy nigdzie. */
export interface BackupKey { raw: Bytes; salt: Bytes; iterations: number }

export class BackupError extends Error {}

export function toB64(a: Uint8Array): string {
  let s = '';
  for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
  return btoa(s);
}
export const fromB64 = (s: string): Bytes => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function deriveKey(password: string, salt: Bytes = crypto.getRandomValues(new Uint8Array(16)), iterations = ITERATIONS): Promise<BackupKey> {
  // NFKC: to samo hasło z polskimi znakami wpisane na innej klawiaturze ma dać ten sam klucz.
  const base = await crypto.subtle.importKey('raw', enc.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const raw = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256));
  return { raw, salt, iterations };
}
const aes = (raw: Bytes) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

export const isBackupFile = (b: Uint8Array) => b.length >= MAGIC.length && dec.decode(b.subarray(0, MAGIC.length)) === MAGIC;

/** Szyfruje i od razu sprawdza, czy wynik da się odczytać. */
export async function seal(text: string, k: BackupKey): Promise<Bytes> {
  const head = new Uint8Array(HEAD), iv = crypto.getRandomValues(new Uint8Array(12));
  head.set(enc.encode(MAGIC));
  head[8] = 1;
  new DataView(head.buffer).setUint32(9, k.iterations);
  head.set(k.salt, 13);
  head.set(iv, 29);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, await aes(k.raw), enc.encode(text)));
  const out = new Uint8Array(HEAD + body.length);
  out.set(head);
  out.set(body, HEAD);
  if (await openWith(out, k.raw) !== text) throw new BackupError('Kopia nie przeszła sprawdzenia.');
  return out;
}

async function openWith(file: Bytes, raw: Bytes): Promise<string> {
  const head = file.slice(0, HEAD);
  return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: head.slice(29, 41), additionalData: head }, await aes(raw), file.slice(HEAD)));
}

export async function unseal(file: Bytes, password: string): Promise<string> {
  if (!isBackupFile(file) || file.length < HEAD + 16) throw new BackupError('Plik kopii jest uszkodzony albo niepełny.');
  if (file[8] !== 1) throw new BackupError('Ta kopia pochodzi z nowszej wersji GainForm. Najpierw zaktualizuj aplikację.');
  const iterations = new DataView(file.buffer, file.byteOffset).getUint32(9);
  if (iterations < 1000 || iterations > 10_000_000) throw new BackupError('Plik kopii jest uszkodzony.');
  const k = await deriveKey(password, file.slice(13, 29), iterations);
  try { return await openWith(file, k.raw); } catch { throw new BackupError('Złe hasło albo uszkodzony plik.'); }
}
