import type { BodyLook, Rgb } from '../body3d/engine';
import type { Exercise } from '../data/exercises';

const PARTS = ['klatka', 'plecy', 'barki', 'biceps', 'triceps', 'przedramiona', 'brzuch', 'posladki', 'czworoglowe', 'dwuglowe', 'lydki', 'kaptury'];
/** Ćwiczenie samych rąk albo barków: w małym kadrze łydki są zbędne. */
export const upper = (ex?: Exercise) => !!ex && ['barki', 'biceps', 'triceps', 'przedramiona', 'kaptury'].includes(ex.muscle);
/** Postać pokazująca ćwiczenie: odsłonięty jest mięsień główny, a pomocnicze są bledsze. */
export function motionLook(ex: Exercise | undefined, accent: Rgb = [.75, .75, .78]): BodyLook {
  const main: Rgb = [1, .025, .02], help: Rgb = [1, .42, 0], grow: Record<string, number> = {}, color: Record<string, Rgb> = {}, show: Record<string, number> = {};
  PARTS.forEach(p => { grow[p] = .62; const m = ex?.muscle === p, h = !!ex?.secondary.includes(p as never); color[p] = m ? main : help; show[p] = m ? 1 : h ? .8 : 0; });
  return { grow, color, show, accent, skin: [.05, .05, .056], neon: true, bare: ['posladki', 'czworoglowe', 'dwuglowe'].includes(ex?.muscle || '') };
}
