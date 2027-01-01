// Codzienne minimum: parę powtórzeń dziennie, nawet w dzień bez treningu. Liczy się każdy dzień z choćby jednym powtórzeniem.
import type { AppState } from '../types';
import { finishedWorkouts, todayStr } from '../store';
import { isCounted } from './training';

export type MiniMove = 'pushup' | 'squat' | 'pullup' | 'handstand';
export const MINI: Record<MiniMove, { icon: string; name: string; unit: string; target: number; step: number; raise: number; match: RegExp; how: string }> = {
  pushup: { icon: '💪', name: 'Pompki', unit: 'pompek', target: 20, step: 10, raise: 5, match: /^pushup(?!_(wall|scap))|^pseudo_planche_pu$/, how: 'pushup' },
  squat: { icon: '🦵', name: 'Przysiady', unit: 'przysiadów', target: 30, step: 10, raise: 5, match: /^(squat_bw|pistol|shrimp_squat|bulgarian_bw)/, how: 'squat_bw' },
  pullup: { icon: '🧗', name: 'Podciąganie', unit: 'podciągnięć', target: 5, step: 1, raise: 1, match: /^(pullup|chinup)(?!_negative)/, how: 'pullup' },
  handstand: { icon: '🤸', name: 'Stanie na rękach', unit: 's', target: 30, step: 10, raise: 10, match: /^(handstand(_wall|_walk)?|frog_stand)$/, how: 'handstand_wall' }
};
export const miniKey = (m: MiniMove) => 'mini:' + m;
export const miniCfg = (st: AppState) => st.settings.mini || { move: 'pushup' as MiniMove, target: MINI.pushup.target, since: '' };

/** Wynik dnia: to, co dodasz na Dziś, plus to samo ćwiczenie z treningu, żeby nie wpisywać go drugi raz. */
export function miniOn(st: AppState, date: string, move: MiniMove): number {
  const manual = st.questLog[date]?.[miniKey(move)] || 0;
  return manual + finishedWorkouts(st).filter(w => w.date === date).reduce((n, w) => n + w.exercises.filter(e => MINI[move].match.test(e.exerciseId))
    .reduce((a, e) => a + e.sets.filter(isCounted).reduce((b, s) => b + ((move === 'handstand' ? s.sec : s.reps) || 0), 0), 0), 0);
}

export interface MiniState { move: MiniMove; target: number; today: number; streak: number; raiseTo?: number }
export function miniState(st: AppState, now = new Date()): MiniState {
  const { move, target, since } = miniCfg(st);
  const day = (back: number) => { const d = new Date(now); d.setDate(d.getDate() - back); return todayStr(d); };
  const any = (date: string) => (Object.keys(MINI) as MiniMove[]).some(m => (st.questLog[date]?.[miniKey(m)] || 0) > 0) || miniOn(st, date, move) > 0;
  let streak = any(day(0)) ? 1 : 0;
  for (let i = 1; i < 3650 && any(day(i)); i++) streak++;
  // Tydzień z pełnym celem bez ani jednej przerwy: można dołożyć.
  const week = Array.from({ length: 7 }, (_, i) => day(i)).every(d => d >= since && miniOn(st, d, move) >= target);
  return { move, target, today: miniOn(st, day(0), move), streak, raiseTo: week ? target + MINI[move].raise : undefined };
}
