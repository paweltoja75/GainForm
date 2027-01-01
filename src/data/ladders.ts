// Ścieżki kalisteniki: ćwiczenia od najłatwiejszego do najtrudniejszego. Zaliczony krok odblokowuje następny.
// Krok zalicza jeden trening, w którym górna granica wyszła w co najmniej `sets` seriach (logic/ladders.ts).
import type { LadderId } from '../types';
import type { Muscle } from './exercises';

export interface LadderStep {
  id: string; sets: number; min: number; max: number;
  kg?: number;      // krok wymaga dodatkowego ciężaru
  gear?: boolean;   // potrzebny drążek, poręcze, podstawka albo krzesło
  out?: boolean;    // tylko na mocnym, wysokim drążku (siłownia, park), nie na domowej wieży
  side?: boolean;   // powtórzenia na każdą stronę
  also?: [string, number][]; // inne ćwiczenia, które też dowodzą, że krok jest za Tobą: [id, powtórzenia w każdej serii]
}
export interface Ladder { id: LadderId; icon: string; name: string; goal: string; steps: LadderStep[]; floor: [string, number, number] } // floor = zamiennik bez żadnego sprzętu, gdy ścieżka go wymaga

const s = (id: string, sets: number, min: number, max: number, o: Partial<LadderStep> = {}): LadderStep => ({ id, sets, min, max, ...o });
const gear = true, out = true, side = true;

export const LADDERS: Ladder[] = [
  { id: 'pull', icon: '🧗', name: 'Podciąganie', goal: 'muscle up', floor: ['superman_arch', 10, 15], steps: [
    s('pullup_negative', 3, 3, 5, { gear }),
    s('pullup', 3, 5, 8, { gear, also: [['pullup_weighted', 5], ['pullup_plate_band', 5], ['pullup_neutral', 8], ['chinup', 10], ['chinup_weighted', 6]] }),
    s('pullup_explosive', 3, 3, 5, { gear }),
    s('pullup_chest_bar', 3, 3, 5, { gear }),
    s('muscle_up_box', 3, 3, 5, { gear, out }),
    s('muscle_up_negative', 3, 2, 4, { gear, out }),
    s('muscle_up_band', 3, 2, 4, { gear, out }),
    s('muscle_up', 3, 1, 3, { gear, out, also: [['muscle_up_strict', 1]] })
  ] },
  { id: 'push', icon: '🙌', name: 'Pompki', goal: 'pompka na jednej ręce', floor: ['pushup', 10, 15], steps: [
    s('pushup_knee', 3, 8, 12),
    s('pushup', 3, 8, 15, { also: [['pushup_handles', 12], ['pushup_weighted', 8]] }),
    s('pushup_diamond', 3, 6, 12),
    s('pushup_handles_decline', 3, 8, 12, { gear, also: [['pushup_decline', 15]] }),
    s('pushup_archer', 3, 4, 8, { side }),
    s('pseudo_planche_pu', 3, 4, 8),
    s('pushup_one_arm_incline', 3, 3, 6, { gear, side }),
    s('pushup_one_arm', 3, 1, 5, { side })
  ] },
  { id: 'dip', icon: '💺', name: 'Dipy', goal: 'dipy na prostym drążku, górna połowa muscle up', floor: ['pushup_close', 8, 15], steps: [
    s('dips_support_hold', 3, 15, 30, { gear }),
    s('dips_negative', 3, 3, 5, { gear }),
    s('dips_chest', 3, 5, 10, { gear, also: [['dips_triceps', 10], ['dips_weighted', 8]] }),
    s('dips_weighted', 3, 5, 8, { gear, kg: 10 }),
    s('dips_lsit', 3, 4, 8, { gear }),
    s('dips_bar', 3, 5, 8, { gear, out })
  ] },
  { id: 'row', icon: '🚣', name: 'Wiosłowanie i front lever', goal: 'front lever', floor: ['superman_arch', 10, 15], steps: [
    s('australian_row', 3, 8, 12, { gear, also: [['pullup', 10]] }),
    s('australian_row_elevated', 3, 8, 12, { gear, also: [['pullup', 12]] }),
    s('front_lever_tuck', 3, 8, 15, { gear }),
    s('front_lever_row_tuck', 3, 3, 6, { gear }),
    s('front_lever_adv_tuck', 3, 6, 12, { gear }),
    s('front_lever_one_leg', 3, 5, 10, { gear, out }),
    s('front_lever', 3, 2, 5, { gear, out })
  ] },
  { id: 'handstand', icon: '🤸', name: 'Stanie na rękach', goal: 'samodzielne stanie na rękach', floor: ['frog_stand', 10, 20], steps: [
    s('frog_stand', 3, 10, 20),
    s('handstand_wall', 3, 20, 45),
    s('handstand_chest_wall', 3, 20, 40),
    s('handstand_bail', 3, 3, 5),
    s('handstand_heel_pull', 3, 4, 8),
    s('handstand', 3, 5, 15),
    s('handstand_walk', 3, 8, 15)
  ] },
  { id: 'press', icon: '🔺', name: 'Pompki nad głowę', goal: 'pompki w staniu na rękach', floor: ['pike_pushup', 6, 10], steps: [
    s('pike_pushup', 3, 6, 10),
    s('pike_pushup_elevated', 3, 6, 10, { gear }),
    s('wall_walk', 3, 3, 5),
    s('hspu_negative', 3, 3, 5),
    s('hspu_wall', 3, 2, 5),
    s('hspu_deep', 3, 2, 5, { gear })
  ] },
  { id: 'squat', icon: '🦵', name: 'Przysiad na jednej nodze', goal: 'pistol', floor: ['squat_bw', 12, 20], steps: [
    s('squat_bw', 3, 12, 20, { also: [['squat', 5], ['squat_backpack', 12]] }),
    s('bulgarian_bw', 3, 8, 12, { gear, side, also: [['bulgarian_backpack', 8], ['bulgarian', 8]] }),
    s('pistol_assisted', 3, 5, 8, { side }),
    s('pistol_box', 3, 5, 8, { gear, side }),
    s('pistol', 3, 2, 5, { side }),
    s('shrimp_squat', 3, 2, 5, { side })
  ] },
  { id: 'hinge', icon: '🍑', name: 'Tył nóg i pośladki', goal: 'nordic curl', floor: ['glute_bridge', 12, 20], steps: [
    s('glute_bridge', 3, 12, 20, { also: [['deadlift', 5], ['ez_rdl', 12], ['rdl', 8]] }),
    s('glute_bridge_single', 3, 8, 12, { side }),
    s('single_leg_rdl_bw', 3, 8, 12, { side }),
    s('leg_curl_slide', 3, 6, 10),
    s('nordic_negative', 3, 3, 5, { gear }),
    s('nordic_curl', 3, 2, 5, { gear })
  ] },
  { id: 'core', icon: '🧱', name: 'Brzuch', goal: 'dragon flag', floor: ['plank', 30, 60], steps: [
    s('plank', 3, 30, 60),
    s('hollow_hold', 3, 20, 40),
    s('leg_raise_hang', 3, 6, 10, { gear, also: [['captain_chair', 15]] }),
    s('l_sit', 3, 8, 15, { gear }),
    s('toes_to_bar', 3, 4, 8, { gear }),
    s('dragon_flag_negative', 3, 3, 5, { gear }),
    s('dragon_flag', 3, 2, 5, { gear })
  ] }
];
export const getLadder = (id?: string): Ladder | undefined => LADDERS.find(l => l.id === id);

/** Czym dobić partię, która w ostatnich dniach dostała mało serii: [ze sprzętem, bez sprzętu], zakres powtórzeń albo sekund. */
export const WEAK_PICK: Partial<Record<Muscle, { gear: [string, number, number]; floor?: [string, number, number] }>> = {
  plecy: { gear: ['ez_row', 8, 12], floor: ['superman_arch', 10, 15] },
  klatka: { gear: ['pushup_handles', 8, 15], floor: ['pushup', 8, 15] },
  barki: { gear: ['band_lateral', 12, 20], floor: ['pike_pushup', 6, 10] },
  czworoglowe: { gear: ['lunge_reverse_bw', 10, 15], floor: ['lunge_reverse_bw', 10, 15] },
  dwuglowe: { gear: ['ez_rdl', 8, 12], floor: ['leg_curl_slide', 6, 10] },
  posladki: { gear: ['glute_bridge_single', 8, 15], floor: ['glute_bridge_single', 8, 15] },
  brzuch: { gear: ['side_plank', 20, 45], floor: ['side_plank', 20, 45] },
  biceps: { gear: ['curl_ez', 8, 12] },
  triceps: { gear: ['band_pushdown', 12, 15], floor: ['pushup_close', 8, 15] },
  przedramiona: { gear: ['dead_hang', 30, 45] },
  lydki: { gear: ['calf_single', 12, 20], floor: ['calf_single', 12, 20] }
};
