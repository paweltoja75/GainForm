// Wyzwania na święta: które są dziś, co z nimi zrobiono. Zapis: game.feasts („id-rok”). Opisy: src/data/feasts.ts.
import type { AppState, FeastLog } from '../types';
import { parseDate, todayStr, update } from '../store';
import { FEASTS, feastById, type Feast } from '../data/feasts';
import { eventsOn, nextEvent } from './events';

export interface FeastNow { feast: Feast; key: string; log: FeastLog; day?: number; confirm?: boolean }

/** No Nut November: dołączyć można do 7 listopada, a wynik potwierdza się od wieczora 30 listopada do 3 grudnia. */
export const NNN_JOIN = 7, NNN_DAYS = 30;
function nnnNow(st: AppState, now: Date): FeastNow | null {
  const today = todayStr(now), y = +today.slice(0, 4), m = +today.slice(5, 7), d = +today.slice(8);
  const key = 'nnn-' + y, log = st.game.feasts?.[key], feast = feastById('nnn')!;
  const nov = m === 11, after = m === 12 && d <= 3;
  if (log?.off || !(nov || after)) return null;
  if (log?.lost || log?.done) return (log.lost || log.done) === today ? { feast, key, log, day: NNN_DAYS } : null;
  if (!log) return nov && d <= NNN_JOIN ? { feast, key, log: { n: 0 } } : null;
  return { feast, key, log, day: nov ? d : NNN_DAYS, confirm: after || (d === NNN_DAYS && now.getHours() >= 20) };
}

/** Wyzwania na ekran Dziś. Zaliczone zostają widoczne do końca dnia, ukryte znikają od razu. */
export function feastsNow(st: AppState, now = new Date()): FeastNow[] {
  const today = todayStr(now), out: FeastNow[] = [];
  eventsOn(today).forEach(id => {
    const feast = feastById(id);
    if (!feast) return;
    const key = id + '-' + today.slice(0, 4), log = st.game.feasts?.[key] || { n: 0 };
    if (!log.off && (!log.done || log.done === today)) out.push({ feast, key, log });
  });
  const n = nnnNow(st, now);
  return n ? [...out, n] : out;
}

export function setFeast(key: string, fn: (l: FeastLog) => void) {
  update(s => { fn((s.game.feasts ||= {})[key] ||= { n: 0 }); });
}
/** Zmienia licznik. Zwraca true, gdy właśnie teraz wyzwanie zostało zaliczone. */
export function addFeast(x: FeastNow, by: number): boolean {
  const n = Math.max(0, x.log.n + by), fin = n >= x.feast.goal, was = !!x.log.done;
  setFeast(x.key, l => { l.n = n; if (fin) l.done ||= todayStr(); else delete l.done; });
  return fin && !was;
}

/** Terminarz: najbliższe najpierw. Przy każdym liczba lat, w których wyzwanie zostało zaliczone. */
export function feastCalendar(st: AppState, today = todayStr()) {
  const nnn = () => { const y = +today.slice(0, 4) + (today.slice(5) > '11-30' ? 1 : 0), from = `${y}-11-01`; return { from, to: `${y}-11-30`, days: Math.max(0, Math.round((parseDate(from).getTime() - parseDate(today).getTime()) / 864e5)) }; };
  return FEASTS.map(feast => ({
    feast, next: feast.id === 'nnn' ? nnn() : nextEvent(feast.id, today),
    wins: Object.entries(st.game.feasts || {}).filter(([k, l]) => l.done && k.slice(0, -5) === feast.id).length
  })).sort((a, b) => a.next.days - b.next.days || a.next.to.localeCompare(b.next.to));
}
