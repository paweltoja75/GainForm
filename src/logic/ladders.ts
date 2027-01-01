// Domowy trening dobierany na dziś: krok z każdej ścieżki, słabsza partia, obwód albo serie. Postęp liczony z historii treningów.
import type { AppState, LadderId, PlanDay, PlanExercise, Workout } from '../types';
import { MUSCLE_LABEL, type Muscle } from '../data/exercises';
import { LADDERS, WEAK_PICK, getLadder, type Ladder, type LadderStep } from '../data/ladders';
import { finishedWorkouts, getExercise, todayStr } from '../store';
import { isCounted, isScored, recoveryMap } from './training';

export const BETWEEN_SEC = 30, ROUND_SEC = 90;  // przerwa między stacjami i po całej rundzie
const TIRED = 60;       // poniżej tylu procent regeneracji stacja dostaje o serię mniej
export const MIN_WEEK = 4; // tyle serii tygodniowo na partię to rozsądne minimum przy małej ilości czasu (Iversen i in., 2021)

const stepPassedIn = (st: AppState, w: Workout, step: LadderStep): boolean => {
  const ok = (id: string, need: number, kg = 0) => {
    const ex = getExercise(id, st);
    const sets = w.exercises.filter(e => e.exerciseId === id).flatMap(e => e.sets).filter(isScored);
    return sets.filter(s => ((ex.kind === 'time' ? s.sec : s.reps) || 0) >= need && (s.w || 0) >= kg).length >= step.sets;
  };
  return ok(step.id, step.max, step.kg) || (step.also || []).some(([id, n]) => ok(id, n));
};

export interface LadderState { ladder: Ladder; passed: boolean[]; cur: number; done: boolean } // cur = krok do ćwiczenia; done = cała ścieżka za Tobą

/** Następny krok po najwyższym zaliczonym. Wybrany ręcznie krok obowiązuje, dopóki nie zaliczysz go po dniu wyboru. */
export function ladderState(st: AppState, ladder: Ladder): LadderState {
  const ws = finishedWorkouts(st), last = ladder.steps.length - 1;
  const passed = ladder.steps.map(x => ws.some(w => stepPassedIn(st, w, x)));
  const pin = st.settings.steps?.[ladder.id];
  let next = passed.lastIndexOf(true) + 1;
  const at = pin ? ladder.steps.findIndex(x => x.id === pin.ex) : -1;
  if (pin && at >= 0) {
    next = at;
    const since = ws.filter(w => (w.finishedAt || 0) > pin.at);
    const top = ladder.steps.reduce((m, x, i) => i >= at && since.some(w => stepPassedIn(st, w, x)) ? i : m, -1);
    if (top >= 0) next = top + 1;
  }
  return { ladder, passed, cur: Math.min(next, last), done: next > last };
}

/** Krok do zrobienia w domu: bez sprzętu i bez kroków, które wymagają mocnego drążka na zewnątrz. */
export function homeStep(st: AppState, id: LadderId, noGear = false): { exerciseId: string; sets: number; repMin: number; repMax: number } {
  const ladder = getLadder(id)!, { cur } = ladderState(st, ladder);
  for (let i = cur; i >= 0; i--) {
    const x = ladder.steps[i];
    if (!x.out && !(noGear && x.gear)) return { exerciseId: x.id, sets: x.sets, repMin: x.min, repMax: x.max };
  }
  const [exerciseId, repMin, repMax] = ladder.floor;
  return { exerciseId, sets: 3, repMin, repMax };
}

/** Średnia liczba serii na partię w tygodniu, z ostatnich 14 dni. */
function weeklyAvg(st: AppState, now: Date): Partial<Record<Muscle, number>> {
  const d = new Date(now); d.setDate(d.getDate() - 13);
  const from = todayStr(d), out: Partial<Record<Muscle, number>> = {};
  finishedWorkouts(st).filter(w => w.date >= from && w.date <= todayStr(now)).forEach(w => w.exercises.forEach(el => {
    const ex = getExercise(el.exerciseId, st), n = el.sets.filter(isCounted).length / 2;
    out[ex.muscle] = (out[ex.muscle] || 0) + n;
    ex.secondary.forEach(m => { out[m] = (out[m] || 0) + n * 0.5; });
  }));
  return out;
}

export const isSmart = (day?: PlanDay) => !!day?.exercises.some(e => e.ladder || e.weak);

export interface SmartDay extends PlanDay { notes: string[] }

/** Dzień z domowego planu zamieniony na konkretne ćwiczenia na dziś. Zwykły dzień wraca bez zmian. */
export function smartDay(st: AppState, day: PlanDay, now = new Date()): SmartDay {
  if (!isSmart(day)) return { ...day, notes: [] };
  const noGear = !!st.settings.homeNoGear, circuit = st.settings.homeMode !== 'sets';
  const rec = recoveryMap(st, now.getTime()), notes: string[] = [], less = new Set<Muscle>();
  const out: PlanExercise[] = [];
  const add = (e: PlanExercise, x: Pick<PlanExercise, 'exerciseId' | 'repMin' | 'repMax'> & { sets?: number }) => {
    if (out.some(y => y.exerciseId === x.exerciseId)) return;
    const m = getExercise(x.exerciseId, st).muscle, tired = rec[m] < TIRED;
    if (tired) less.add(m);
    const inRound = circuit && !!e.station;
    out.push({
      exerciseId: x.exerciseId, repMin: x.repMin, repMax: x.repMax, sets: Math.max(2, (x.sets ?? e.sets) - (tired ? 1 : 0)), priority: e.priority,
      restSec: inRound ? BETWEEN_SEC : e.restSec, ...(inRound ? { station: true } : {})
    });
  };
  day.exercises.filter(e => !e.weak).forEach(e => {
    if (e.ladder) add(e, homeStep(st, e.ladder, noGear));
    else if (!noGear || getExercise(e.exerciseId, st).equip === 'masa') add(e, e);
  });
  const slot = day.exercises.find(e => e.weak);
  if (slot) {
    const avg = weeklyAvg(st, now), today = new Set(out.filter(e => e.priority === 'req').map(e => getExercise(e.exerciseId, st).muscle));
    const weak = (Object.keys(WEAK_PICK) as Muscle[]).filter(m => (avg[m] || 0) < MIN_WEEK && rec[m] >= TIRED && !today.has(m) && (!noGear || WEAK_PICK[m]!.floor))
      .sort((a, b) => (avg[a] || 0) - (avg[b] || 0))[0];
    const pick = weak && (noGear ? WEAK_PICK[weak]!.floor! : WEAK_PICK[weak]!.gear);
    // Ta sama rzecz mogła być w dniu jako opcjonalna: wtedy przechodzi do obowiązkowych.
    if (pick) {
      const i = out.findIndex(e => e.exerciseId === pick[0]);
      if (i >= 0) out.splice(i, 1);
      add(slot, { exerciseId: pick[0], repMin: pick[1], repMax: pick[2] });
      const e = out.pop()!, at = out.findIndex(x => x.priority === 'opt');
      out.splice(at < 0 ? out.length : at, 0, e);
      notes.push(`Dogrywka: ${MUSCLE_LABEL[weak].toLowerCase()}. Ostatnio mało serii na tę partię.`);
    }
  }
  if (less.size) notes.push(`O serię mniej, bo jeszcze odpoczywa: ${[...less].map(m => MUSCLE_LABEL[m].toLowerCase()).join(', ')}.`);
  return { id: day.id, name: day.name, exercises: out, notes };
}

/** Kroki zaliczone właśnie tym treningiem i to, co się przez nie odblokowało. */
export function unlockedBy(st: AppState, workoutId: string): { ladder: Ladder; passed: LadderStep; next?: LadderStep }[] {
  const w = st.workouts.find(x => x.id === workoutId);
  if (!w) return [];
  const before = { ...st, workouts: st.workouts.filter(x => x.id !== workoutId) };
  return LADDERS.flatMap(l => {
    const a = ladderState(before, l), b = ladderState(st, l);
    const moved = b.cur > a.cur || (b.done && !a.done);
    return moved ? [{ ladder: l, passed: l.steps[b.done ? b.cur : b.cur - 1], next: b.done ? undefined : l.steps[b.cur] }] : [];
  });
}

/** Po serii w obwodzie: następna stacja z najmniejszą liczbą zrobionych rund. Dłuższa przerwa dopiero po całej rundzie. */
export function circuitStep(w: Workout, logId: string): { rest: number; goTo?: string; finished: boolean } {
  const all = w.exercises.filter(e => e.circuit);
  const done = (e: Workout['exercises'][number]) => e.sets.filter(s => s.done && s.type !== 'warmup').length;
  const left = all.filter(e => e.sets.some(s => !s.done));
  if (!left.length) return { rest: 0, finished: true };
  const min = Math.min(...left.map(done)), mine = done(all.find(e => e.id === logId)!);
  return { rest: min < mine ? BETWEEN_SEC : ROUND_SEC, goTo: left.find(e => done(e) === min)!.id, finished: false };
}

export const stepLabel = (st: AppState, x: LadderStep) =>
  `${x.sets}×${x.max}${getExercise(x.id, st).kind === 'time' ? ' s' : ''}${x.side ? ' na stronę' : ''}${x.kg ? ` z +${x.kg} kg` : ''}`;
