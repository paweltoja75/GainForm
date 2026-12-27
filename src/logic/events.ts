// Święta i wydarzenia: motyw dostaje ten, kto otworzy aplikację w danym dniu. Zapis: game.events (id → data pierwszego wejścia).
import type { AppState } from '../types';
import { getState, parseDate, todayStr, update } from '../store';

const ymd = (y: number, m: number, d: number) => todayStr(new Date(y, m - 1, d));
const shift = (day: string, n: number) => { const d = parseDate(day); d.setDate(d.getDate() + n); return todayStr(d); };

/** Niedziela Wielkanocna w kalendarzu gregoriańskim (algorytm Meeusa, Jonesa i Butchera). */
export function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return ymd(y, Math.floor(n / 31), n % 31 + 1);
}
const thanksgiving = (y: number) => ymd(y, 11, 22 + (11 - new Date(y, 10, 1).getDay()) % 7); // czwarty czwartek listopada

/** Pierwszy i ostatni dzień wydarzenia w danym roku. */
type Span = (y: number) => [string, string];
const day = (m: number, d: number, to = d): Span => y => [ymd(y, m, d), ymd(y, m, to)];
const EVENTS: Record<string, Span> = {
  nowyrok: day(1, 1), krolowie: day(1, 6), walentynki: day(2, 14), paczek: y => { const d = shift(easter(y), -52); return [d, d]; },
  pizza: day(2, 9), babcia: day(1, 21, 22), kobiety: day(3, 8), mezczyzn: day(3, 10), patryk: day(3, 17), wiosna: day(3, 21), prima: day(4, 1), wielkanoc: y => [easter(y), shift(easter(y), 1)],
  smigus: y => { const d = shift(easter(y), 1); return [d, d]; }, maj3: day(5, 3), matki: day(5, 26), dziecko: day(6, 1), kupala: day(6, 21, 22), lato: day(6, 21, 24), ojciec: day(6, 23), pies: day(7, 1), przyjazn: day(7, 30), wojsko: day(8, 15), chlopak: day(9, 30), kawa: day(10, 1), halloween: day(10, 31), listopad11: day(11, 11),
  dziekczynienie: y => { const d = thanksgiving(y); return [d, d]; }, andrzejki: day(11, 29, 30), barborka: day(12, 4), mikolajki: day(12, 6), swieta: day(12, 24, 30), sylwester: day(12, 31)
};

export const eventsOn = (d: string) => Object.keys(EVENTS).filter(id => { const [a, b] = EVENTS[id](+d.slice(0, 4)); return d >= a && d <= b; });
/** Najbliższy termin: trwający albo następny. */
export function nextEvent(id: string, today = todayStr()): { from: string; to: string; days: number } {
  const y = +today.slice(0, 4), [from, to] = [EVENTS[id](y), EVENTS[id](y + 1)].find(s => s[1] >= today)!;
  return { from, to, days: Math.max(0, Math.round((parseDate(from).getTime() - parseDate(today).getTime()) / 864e5)) };
}
/** „14 lutego (za 49 dni)” */
export function eventLabel(id: string, today = todayStr()): string {
  return spanLabel(nextEvent(id, today));
}
export function spanLabel({ from, to, days }: { from: string; to: string; days: number }): string {
  const f = (d: string, o: Intl.DateTimeFormatOptions) => parseDate(d).toLocaleDateString('pl-PL', o);
  const full: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  const when = from === to ? f(from, full) : from.slice(5, 7) === to.slice(5, 7) ? `${+from.slice(8)}–${f(to, full)}` : `${f(from, full)} – ${f(to, full)}`;
  return `${when} (${days === 0 ? 'dziś' : days === 1 ? 'jutro' : `za ${days} dni`})`;
}

/** Zapisuje wydarzenia trwające w chwili otwarcia aplikacji. Zapis jest tylko wtedy, gdy doszło coś nowego. */
export function noteVisit() {
  const st = getState(), today = todayStr(), fresh = st.onboarded ? eventsOn(today).filter(id => !st.game.events?.[id]) : [];
  if (fresh.length) update(s => { const e = (s.game.events ||= {}); fresh.forEach(id => { e[id] = today; }); });
}
/** Łączy zapisane wejścia i wyzwania z dwóch kopii danych. Przy tym samym wyzwaniu wygrywa dalszy postęp. */
export function mergeEvents(a: AppState['game'], b: AppState['game']): Partial<AppState['game']> {
  const feasts = { ...b.feasts, ...a.feasts };
  Object.entries(b.feasts || {}).forEach(([k, x]) => { const y = a.feasts?.[k]; if (y && !y.done && (x.done || x.n > y.n)) feasts[k] = x; });
  return { ...(a.events || b.events ? { events: { ...b.events, ...a.events } } : {}), ...(a.feasts || b.feasts ? { feasts } : {}), ...(a.mates || b.mates ? { mates: { ...b.mates, ...a.mates } } : {}) };
}
