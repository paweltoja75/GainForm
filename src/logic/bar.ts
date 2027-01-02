// Pasek treningów na ekranie Dziś: dni planów głównych (siłownia i dom) oraz dowolnie wiele przypiętych dni z innych planów.
// Zablokowane stoją zawsze na początku i nie da się ich przesunąć ani zdjąć, dopóki się ich nie odblokuje.
import type { AppState, BarItem, Plan, PlanDay } from '../types';
import { getPlan } from '../store';
import { PRESET_GROUPS } from '../data/presets';

export interface BarEntry extends BarItem { plan: Plan; day: PlanDay; main?: 'gym' | 'home'; label: string }

const same = (a: BarItem, p: string, d: string) => a.p === p && a.d === d;
const lockedFirst = (l: BarItem[]) => [...l.filter(x => x.lock), ...l.filter(x => !x.lock)];
const homeId = (st: AppState) => (st.settings.homePlanId !== st.activePlanId ? st.settings.homePlanId : undefined);

export const isMainPlan = (st: AppState, planId?: string) => !!planId && (planId === st.activePlanId || planId === st.settings.homePlanId);

/** Zapisany układ uzupełniony o dni planów głównych, których jeszcze w nim nie ma. Te domyślnie są zablokowane. */
function layout(st: AppState): BarItem[] {
  const out = (st.settings.bar || []).filter(x => getPlan(x.p, st)?.days.some(d => d.id === x.d)).map(x => ({ ...x }));
  let at = 0; // gdzie wstawić plan główny, którego nie ma na pasku: siłownia na początek, dom zaraz po niej
  [st.activePlanId, homeId(st)].forEach(id => getPlan(id || '', st)?.days.forEach(d => {
    const last = out.reduce((n, x, i) => (x.p === id ? i : n), -1);
    if (!out.some(x => same(x, id!, d.id))) out.splice(last >= 0 ? last + 1 : at, 0, { p: id!, d: d.id, lock: last >= 0 ? out[last].lock : true });
    at = out.reduce((n, x, i) => (x.p === id ? i + 1 : n), at);
  }));
  return lockedFirst(out);
}

export function barEntries(st: AppState): BarEntry[] {
  const list = layout(st).map(x => {
    const plan = getPlan(x.p, st)!;
    return { ...x, plan, day: plan.days.find(d => d.id === x.d)!, main: x.p === st.activePlanId ? 'gym' as const : x.p === homeId(st) ? 'home' as const : undefined };
  });
  // Dwa dni o tej samej nazwie z różnych planów: przypięty dostaje w nazwie swój plan.
  return list.map(x => ({ ...x, label: !x.main && list.some(y => y !== x && y.day.name === x.day.name) ? `${x.day.name} · ${x.plan.name}` : x.day.name }));
}

// ---------- zmiany (wywoływane wewnątrz update) ----------
function change(s: AppState, fn: (l: BarItem[]) => BarItem[] | void) { const l = layout(s); s.settings.bar = lockedFirst(fn(l) || l); }

export const isPinned = (st: AppState, p: string, d: string) => layout(st).some(x => same(x, p, d));

export function pinDays(s: AppState, p: string, days: string[]) {
  change(s, l => { days.forEach(d => { if (!l.some(x => same(x, p, d))) l.push({ p, d }); }); });
}
export function unpin(s: AppState, p: string, d: string) { change(s, l => l.filter(x => x.lock || isMainPlan(s, p) || !same(x, p, d))); }

/** Zablokowany trafia na koniec zablokowanych, odblokowany na początek pozostałych. */
export function setLock(s: AppState, p: string, d: string, lock: boolean) {
  change(s, l => {
    const it = l.find(x => same(x, p, d));
    if (!it) return;
    const rest = l.filter(x => x !== it), n = rest.filter(x => x.lock).length;
    rest.splice(n, 0, { ...it, lock });
    return rest;
  });
}
export function moveItem(s: AppState, p: string, d: string, dir: -1 | 1) {
  change(s, l => {
    const i = l.findIndex(x => same(x, p, d)), j = i + dir;
    if (i < 0 || !l[j] || l[i].lock || l[j].lock) return;
    [l[i], l[j]] = [l[j], l[i]];
  });
}
export function setDaily(s: AppState, p: string, d: string, daily: boolean) {
  change(s, l => { const it = l.find(x => same(x, p, d)); if (it) it.daily = daily; });
}

/** Plan, który zniknie z paska po zmianie planu głównego, jeśli ma tam zablokowane dni. Wtedy trzeba zapytać. */
export function lockedOut(st: AppState, slot: 'gym' | 'home', id: string): Plan | undefined {
  const old = slot === 'gym' ? st.activePlanId : homeId(st);
  return old && old !== id && layout(st).some(x => x.p === old && x.lock) ? getPlan(old, st) : undefined;
}

/** Zmiana planu głównego. keep: dni poprzedniego zostają na pasku na swoich miejscach, a nowe stają za nimi. */
export function setMain(s: AppState, slot: 'gym' | 'home', id: string | undefined, keep = false) {
  const old = slot === 'gym' ? s.activePlanId : homeId(s);
  const l = layout(s);
  if (slot === 'gym' && id) { s.activePlanId = id; if (s.settings.homePlanId === id) s.settings.homePlanId = undefined; }
  if (slot === 'home') s.settings.homePlanId = id;
  if (old === id) return;
  const rest = l.filter(x => x.p !== id && (keep || x.p !== old));
  if (keep && id) {
    const at = rest.reduce((n, x, i) => (x.p === old ? i + 1 : n), 0);
    rest.splice(at, 0, ...(getPlan(id, s)?.days || []).map(d => ({ p: id, d: d.id, lock: true })));
  }
  s.settings.bar = lockedFirst(rest);
}

/** Gotowe programy w grupach, bez podanych planów. */
export function planGroups(presets: Plan[]) {
  const grouped = new Set(PRESET_GROUPS.flatMap(g => g.ids));
  return [...PRESET_GROUPS.map(g => ({ name: g.name, note: g.note as string | undefined, list: g.ids.map(id => presets.find(p => p.id === id)).filter((p): p is Plan => !!p) })),
    { name: 'Pozostałe', note: undefined, list: presets.filter(p => !grouped.has(p.id)) }].filter(g => g.list.length);
}
