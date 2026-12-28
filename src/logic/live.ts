import type { AppState, FriendCard, LiveKey } from '../types';
import { FIREBASE } from '../data/firebase';
import { getState, onStateChange, update } from '../store';
import { encodeCard, myCard, validCard } from './ranking';

// Liga na żywo: każdy zapisuje w Firestore jeden dokument ze swoją kartą, zaszyfrowaną kluczem, który jest tylko w kodzie ligi.
// Serwer widzi szyfrogram, czas i anonimowy identyfikator. Bez SDK Firebase, bo wystarczą trzy zapytania REST.
const enc = new TextEncoder(), dec = new TextDecoder();
export const liveReady = () => !!FIREBASE.apiKey && !!FIREBASE.projectId;

const EMU = import.meta.env.VITE_FB_EMU ? 'http://127.0.0.1:' : '';
const AUTH = EMU ? EMU + '9099/identitytoolkit.googleapis.com/v1' : 'https://identitytoolkit.googleapis.com/v1';
const TOKEN = EMU ? EMU + '9099/securetoken.googleapis.com/v1/token' : 'https://securetoken.googleapis.com/v1/token';
const ROOT = `projects/${FIREBASE.projectId}/databases/(default)/documents`;
const DB = (EMU ? EMU + '8080/v1/' : 'https://firestore.googleapis.com/v1/') + ROOT;
const docName = (id: string) => `${ROOT}/liga/${id}`;

const toB64 = (a: Uint8Array) => btoa(String.fromCharCode(...a));
const fromB64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const newKey = (): LiveKey => ({ doc: Array.from(random(16), b => b.toString(16).padStart(2, '0')).join(''), key: toB64(random(32)) });

async function post(url: string, body: unknown, bearer?: string): Promise<unknown> {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(url, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}) }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error('HTTP ' + res.status), { reason: String(j?.error?.message || '') });
    return j;
  } finally { clearTimeout(t); }
}

// ---------- anonimowe logowanie ----------
let session: { token: string; uid: string; until: number } | null = null;
let signing: Promise<{ token: string; uid: string }> | null = null;
/** Konto zniknęło z serwera. Tylko wtedy zakładamy nowe, bo nowe nie może już pisać do starego dokumentu. */
const GONE = /TOKEN_EXPIRED|USER_NOT_FOUND|USER_DISABLED|INVALID_REFRESH_TOKEN/;

function signIn() {
  if (session && Date.now() < session.until) return Promise.resolve(session);
  return signing ||= (async () => {
    const saved = getState().liveAuth;
    if (saved) {
      try {
        const r = await post(`${TOKEN}?key=${FIREBASE.apiKey}`, { grant_type: 'refresh_token', refresh_token: saved }) as { id_token: string; user_id: string; refresh_token: string; expires_in: string };
        if (r.refresh_token !== saved) update(s => { s.liveAuth = r.refresh_token; });
        return session = { token: r.id_token, uid: r.user_id, until: Date.now() + (Number(r.expires_in) - 120) * 1000 };
      } catch (e) { if (!GONE.test((e as { reason?: string }).reason || '')) throw e; }
    }
    const r = await post(`${AUTH}/accounts:signUp?key=${FIREBASE.apiKey}`, { returnSecureToken: true }) as { idToken: string; localId: string; refreshToken: string; expiresIn: string };
    update(s => { s.liveAuth = r.refreshToken; if (saved && s.live) { Object.assign(s.live, newKey()); delete s.live.sent; } });
    return session = { token: r.idToken, uid: r.localId, until: Date.now() + (Number(r.expiresIn) - 120) * 1000 };
  })().finally(() => { signing = null; });
}

// ---------- szyfrowanie ----------
const aes = (key: string) => crypto.subtle.importKey('raw', fromB64(key), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(c: FriendCard, k: LiveKey) {
  const iv = random(12);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(k.doc) }, await aes(k.key), enc.encode(JSON.stringify(c))));
  return toB64(iv) + '.' + toB64(data);
}
async function open(s: string, k: LiveKey): Promise<FriendCard | null> {
  try {
    const [iv, data] = s.split('.').map(fromB64);
    return validCard(JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(k.doc) }, await aes(k.key), data))));
  } catch { return null; }
}

// ---------- mój wynik → serwer ----------
/** Karta bez czasu: wysyłamy tylko wtedy, gdy zmienił się wynik. */
const plain = (c: FriendCard) => JSON.stringify({ ...c, at: 0 });

async function pushOnce() {
  const st = getState(), live = st.live;
  if (!liveReady() || !live) return;
  if (!live.on) {
    if (!live.sent) return;
    const { token } = await signIn();
    if (getState().live?.doc === live.doc) await post(`${DB}:commit`, { writes: [{ delete: docName(live.doc) }] }, token);
    update(s => { if (s.live?.doc !== live.doc) return; if (s.live.on) delete s.live.sent; else delete s.live; });
    return;
  }
  // W trakcie treningu nic się w lidze nie zmienia, a liczenie karty przy każdej serii byłoby zbędne.
  if (st.activeWorkoutId || !st.onboarded) return;
  const card = myCard(st), now = plain(card);
  if (live.sent === now) return;
  const { token, uid } = await signIn();
  const k = getState().live; // logowanie mogło nadać nowy klucz
  if (!k?.on) return;
  await post(`${DB}:commit`, { writes: [{
    update: { name: docName(k.doc), fields: { o: { stringValue: uid }, c: { stringValue: await seal(card, k) } } },
    updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }]
  }] }, token);
  update(s => { if (s.live?.doc === k.doc) s.live.sent = now; });
}

let pushing: Promise<void> | null = null, again = false, timer = 0;
/** Jedna wysyłka naraz. Zmiana w trakcie wysyłania powtarza ją, a brak sieci ponawia za minutę. */
export function pushLive(): Promise<void> {
  clearTimeout(timer);
  if (pushing) { again = true; return pushing; }
  return pushing = pushOnce().catch(() => { timer = window.setTimeout(pushLive, 60e3); }).finally(() => {
    pushing = null;
    if (again) { again = false; pushLive(); }
  });
}

// ---------- wyniki znajomych ← serwer ----------
/** Ostatnio odczytany szyfrogram, żeby nie odszyfrowywać tego samego co 10 s. */
const seen: Record<string, { c: string; card: FriendCard | null }> = {};
let pulling: Promise<boolean> | null = null;
/** Pobiera karty wszystkich znajomych na żywo jednym zapytaniem. Zwraca false, gdy się nie udało. */
export function pullLive(): Promise<boolean> {
  const keys = getState().friends.flatMap(f => f.live ? [f.live] : []);
  if (!liveReady() || !keys.length) return Promise.resolve(true);
  return pulling ||= (async () => {
    try {
      const { token } = await signIn();
      const res = await post(`${DB}:batchGet`, { documents: keys.map(k => docName(k.doc)) }, token) as { found?: { name: string; fields: { c?: { stringValue?: string } } } }[];
      const fresh = new Map<string, FriendCard>();
      for (const r of res) {
        const id = r.found?.name.split('/').pop(), c = r.found?.fields.c?.stringValue, k = keys.find(x => x.doc === id);
        if (!k || !c) continue;
        if (seen[k.doc]?.c !== c) seen[k.doc] = { c, card: await open(c, k) };
        const card = seen[k.doc].card;
        if (card) fresh.set(k.doc, card);
      }
      const news = (s: AppState) => s.friends.filter(f => f.live && (fresh.get(f.live.doc)?.at || 0) > f.card.at);
      // Id zostaje z kodu: po przeniesieniu na nowy telefon znajomy ma inne, a to dalej ta sama osoba.
      if (news(getState()).length) update(s => { news(s).forEach(f => { f.card = { ...fresh.get(f.live!.doc)!, id: f.card.id }; f.importedAt = Date.now(); }); });
      return true;
    } catch { return false; }
    finally { pulling = null; }
  })();
}

// ---------- sterowanie ----------
export function setLive(on: boolean) {
  update(s => { if (s.live) s.live.on = on; else if (on) s.live = { on, ...newKey() }; });
}

/** Kod ligi z kluczem do mojego wyniku. Liga na żywo rusza sama przy pierwszym wysłaniu kodu: wcześniej i tak nikt nie mógłby odczytać karty. */
export function shareCode(extra: Partial<FriendCard> = {}): string {
  if (liveReady() && !getState().live?.on) setLive(true);
  const st = getState(), l = st.live;
  return encodeCard({ ...myCard(st), ...extra, ...(liveReady() && l ? { live: { doc: l.doc, key: l.key } } : {}) });
}

/** Start aplikacji: wysyła zmiany w tle i dociąga wyniki po powrocie do aplikacji oraz po odzyskaniu sieci. */
export function startLive(): () => void {
  if (!liveReady()) return () => {};
  const soon = () => { clearTimeout(timer); timer = window.setTimeout(pushLive, 1000); };
  const sync = () => { pushLive(); if (!document.hidden) pullLive(); };
  const off = onStateChange(soon);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('online', sync);
  sync();
  return () => { off(); clearTimeout(timer); document.removeEventListener('visibilitychange', sync); window.removeEventListener('online', sync); };
}
