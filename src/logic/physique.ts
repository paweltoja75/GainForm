import type { AppState } from '../types';
import { finishedWorkouts, getExercise, parseDate } from '../store';
import type { Muscle } from '../data/exercises';
import { MUSCLE_RECOVERY_H, isCounted, recoveryMap } from './training';

export type Part = Exclude<Muscle, 'calosc'>;
export const PARTS: Part[] = ['klatka', 'plecy', 'barki', 'biceps', 'triceps', 'przedramiona', 'brzuch', 'posladki', 'czworoglowe', 'dwuglowe', 'lydki', 'kaptury'];
export const MAX_PART_LV = 50;

/** Ile serii dzieli start od maksymalnej postaci: przy planie 3× w tygodniu ok. 3 lata. Partie, które rzadziej ćwiczy się osobno, mają mniej. */
const FULL: Record<Part, number> = {
  klatka: 1800, plecy: 1800, barki: 1600, biceps: 1300, triceps: 1500, przedramiona: 900, brzuch: 1100, posladki: 1300, czworoglowe: 1500, dwuglowe: 1300, lydki: 900, kaptury: 900
};
/** Kto zaczyna w aplikacji ze stażem, nie startuje od chudego ludzika. */
const START = { poczatkujacy: 0, sredni: .12, zaawansowany: .24 };

/** Krzywa wzrostu: szybciej na początku, potem coraz wolniej. */
const CURVE = .62;

export interface PartGrowth { part: Part; sets: number; size: number; lv: number; progress: number; left: number }

/**
 * Rozwój partii z całej kariery. Seria robocza liczy się w całości dla partii głównej i w połowie dla pomocniczych
 * (tak samo jak w „Partie mięśniowe w tym tygodniu”), a ćwiczenie na całe ciało daje każdej partii 1/4 serii.
 * Na początku rośnie szybko, potem coraz wolniej, jak w życiu. Nigdy nie maleje.
 */
export function growth(st: AppState): Record<Part, PartGrowth> {
  const sets = Object.fromEntries(PARTS.map(p => [p, 0])) as Record<Part, number>;
  const add = (m: Muscle, n: number) => { if (m === 'calosc') PARTS.forEach(p => { sets[p] += n / 4; }); else sets[m] += n; };
  finishedWorkouts(st).forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st), n = el.sets.filter(isCounted).length;
    if (!n || ex.kind === 'cardio') return;
    add(ex.muscle, n); ex.secondary.forEach(m => add(m, n / 2));
  }));
  const base = START[st.profile.experience] ?? 0;
  return Object.fromEntries(PARTS.map(p => {
    const f = Math.min(1, (sets[p] / FULL[p]) ** CURVE), x = f * (MAX_PART_LV - 1) + 1e-9, lv = 1 + Math.floor(x);
    const need = (l: number) => FULL[p] * ((l - 1) / (MAX_PART_LV - 1)) ** (1 / CURVE), a = need(lv), b = need(lv + 1);
    const top = lv >= MAX_PART_LV;
    return [p, { part: p, sets: sets[p], size: base + (1 - base) * f, lv: Math.min(MAX_PART_LV, lv), progress: top ? 1 : (sets[p] - a) / (b - a), left: top ? 0 : Math.max(1, Math.ceil(b - sets[p] - 1e-6)) }];
  })) as Record<Part, PartGrowth>;
}

/** Wygląd postaci: głównie praca danej partii, a trochę ogólny poziom, żeby cała sylwetka rosła razem z LV. */
export function bodySize(g: Record<Part, PartGrowth>, level: number): Record<Part, number> {
  const all = Math.min(1, (Math.max(0, level - 1) / 59) ** .7);
  return Object.fromEntries(PARTS.map(p => [p, Math.min(1, g[p].size * .82 + all * .18)])) as Record<Part, number>;
}

const FORMS: [number, string, string][] = [
  [0, 'Suchar', 'Rama jest. Teraz trzeba ją obudować.'],
  [.1, 'Zarys', 'Pierwsze kontury już widać.'],
  [.22, 'Rzeźba', 'Mięśnie zaczynają się odcinać.'],
  [.36, 'Atleta', 'Sylwetka mówi sama za siebie.'],
  [.5, 'Masa', 'Koszulki L idą do oddania.'],
  [.65, 'Czołg', 'Zajmujesz półtora miejsca w autobusie.'],
  [.8, 'Tytan', 'Pomniki zazdroszczą proporcji.'],
  [.94, 'Bestia', 'Wyżej jest już tylko legenda.']
];
export interface Form { name: string; line: string; next?: string; toNext: number; avg: number }
export function bodyForm(size: Record<Part, number>): Form {
  const avg = PARTS.reduce((a, p) => a + size[p], 0) / PARTS.length;
  let i = 0; while (i + 1 < FORMS.length && avg >= FORMS[i + 1][0]) i++;
  const n = FORMS[i + 1];
  return { name: FORMS[i][1], line: FORMS[i][2], next: n?.[1], toNext: n ? (avg - FORMS[i][0]) / (n[0] - FORMS[i][0]) : 1, avg };
}

export type RestState = 'ready' | 'mid' | 'tired';
/** Te same progi co w Progresie: od 85% partia jest gotowa. */
export const restState = (pct: number): RestState => pct >= 85 ? 'ready' : pct >= 55 ? 'mid' : 'tired';

/** Partie trenowane w ostatnich 7 dniach, także pomocniczo. Postać pokazuje na nich kolor regeneracji. */
export function trainedRecently(st: AppState, now = Date.now()): Record<Part, boolean> {
  const out = Object.fromEntries(PARTS.map(p => [p, false])) as Record<Part, boolean>;
  finishedWorkouts(st).forEach(w => {
    const h = (now - (w.finishedAt || parseDate(w.date).getTime())) / 3.6e6; if (h < 0 || h > 168) return;
    w.exercises.forEach(el => { if (!el.sets.some(isCounted)) return; const ex = getExercise(el.exerciseId, st); [ex.muscle, ...ex.secondary].forEach(m => { if (m !== 'calosc') out[m] = true; }); });
  });
  return out;
}

/** Za ile godzin partia wróci do 85%. 0 = już gotowa. */
export function hoursToReady(st: AppState, now = Date.now()): Record<Part, number> {
  const out = Object.fromEntries(PARTS.map(p => [p, 0])) as Record<Part, number>;
  let wait = PARTS.filter(p => recoveryMap(st, now)[p] < 85);
  const max = Math.max(...Object.values(MUSCLE_RECOVERY_H));
  for (let h = 3; h <= max && wait.length; h += 3) {
    const r = recoveryMap(st, now + h * 3.6e6);
    wait = wait.filter(p => { if (r[p] < 85) return true; out[p] = h; return false; });
  }
  return out;
}

/** Partie, które urosły po tym treningu (nowy poziom partii). */
export function partLevelUps(st: AppState, workoutId: string): { part: Part; from: number; to: number }[] {
  const a = growth({ ...st, workouts: st.workouts.filter(w => w.id !== workoutId) }), b = growth(st);
  return PARTS.filter(p => b[p].lv > a[p].lv).map(p => ({ part: p, from: a[p].lv, to: b[p].lv })).sort((x, y) => (y.to - y.from) - (x.to - x.from));
}
