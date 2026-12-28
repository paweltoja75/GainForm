import { add, align, cross, euler, fromTo, I3, mm, mul, mv, norm, rot, sub, type M3, type V3 } from './math';
import RIG from '../assets/body/rig.json';

/**
 * Poza: kierunki kończyn dla lewej strony postaci (x = na zewnątrz, y = góra, z = przód). Prawa strona to odbicie,
 * chyba że podano ją osobno. Liczby są płaską tablicą, więc między pozami można płynnie przechodzić.
 */
interface Side { ua: V3; fa: V3; twist: number; fist: number; clav: V3; hand: V3; th: V3; ca: V3; legYaw: number }
export interface Pose { hips: V3; spine: V3; chest: V3; head: V3; l: Side; r?: Partial<Side>; turn: number; flex: number }
export type PoseId = 'stand' | 'biceps' | 'lats' | 'most' | 'side' | 'back' | 'abs' | 'ready';

const side = (o: Partial<Side>): Side => ({ ua: [.36, -.93, -.02], fa: [.2, -.93, .3], twist: 15, fist: .45, clav: [0, 0, 0], hand: [0, 0, 0], th: [.12, -.99, .03], ca: [.03, -1, -.08], legYaw: 14, ...o });
export const POSES: Record<PoseId, Pose> = {
  stand: { hips: [0, 0, 0], spine: [0, 0, 0], chest: [-2, 0, 0], head: [2, 0, 0], l: side({}), turn: 0, flex: .1 },
  ready: { hips: [0, 0, 0], spine: [2, 0, 0], chest: [-2, 0, 0], head: [-3, 0, 0], l: side({ ua: [.62, -.78, -.1], fa: [.12, -.9, .42], fist: 1, twist: 10, clav: [0, 0, 4], th: [.2, -.97, .06], legYaw: 20 }), turn: 0, flex: .55 },
  biceps: { hips: [0, 0, 0], spine: [-3, 0, 0], chest: [-5, 0, 0], head: [2, 0, 0], l: side({ ua: [.98, .02, .1], fa: [-.58, .8, .14], fist: 1, twist: -20, clav: [0, 0, 7], th: [.2, -.97, .05], legYaw: 22 }), turn: 0, flex: 1 },
  back: { hips: [0, 0, 0], spine: [-4, 0, 0], chest: [-8, 0, 0], head: [-6, 0, 0], l: side({ ua: [.97, .05, .02], fa: [-.55, .82, .16], fist: 1, twist: -20, clav: [0, 0, 8], th: [.2, -.97, .02], legYaw: 20 }), turn: 180, flex: 1 },
  lats: { hips: [0, 0, 0], spine: [-2, 0, 0], chest: [-6, 0, 0], head: [2, 0, 0], l: side({ ua: [.8, -.56, .2], fa: [-.62, -.62, .48], fist: 1, twist: 40, clav: [0, 6, 6], th: [.2, -.97, .05], legYaw: 22 }), turn: 0, flex: .9 },
  most: { hips: [6, 0, 0], spine: [10, 0, 0], chest: [10, 0, 0], head: [-22, 0, 0], l: side({ ua: [.72, -.52, .46], fa: [-.72, -.36, .6], fist: 1, twist: 20, clav: [0, -12, 8], th: [.24, -.95, .2], ca: [.02, -.98, -.18], legYaw: 24 }), turn: 0, flex: 1 },
  side: { hips: [0, 0, 0], spine: [-3, 8, 0], chest: [-8, 14, 0], head: [2, -38, 0], l: side({ ua: [.32, -.86, -.1], fa: [-.62, .05, .78], fist: 1, twist: 10, clav: [0, -4, 4], th: [.1, -.96, .22], ca: [0, -.92, -.38], legYaw: 6 }), r: { ua: [.4, -.86, .22], fa: [-.75, .1, .66], th: [.12, -.99, -.02], ca: [.03, -.99, -.1] }, turn: 52, flex: 1 },
  abs: { hips: [-4, 0, 0], spine: [8, 0, 0], chest: [8, 0, 0], head: [2, 0, 0], l: side({ ua: [.72, .66, .1], fa: [-.8, .3, -.42], fist: .5, twist: -30, clav: [0, 0, 18], th: [.18, -.97, .1], legYaw: 20 }), turn: 0, flex: 1 }
};

const KEYS: [keyof Side, number][] = [['ua', 3], ['fa', 3], ['twist', 1], ['fist', 1], ['clav', 3], ['hand', 3], ['th', 3], ['ca', 3], ['legYaw', 1]];
/** Poza jako tablica liczb: tułów (12), lewa i prawa strona, obrót całej postaci, napięcie. */
export function flat(p: Pose): number[] {
  const s = (x: Side) => KEYS.flatMap(([k]) => x[k] as number | V3);
  return [...p.hips, ...p.spine, ...p.chest, ...p.head, ...s(p.l), ...s({ ...p.l, ...p.r }), p.turn, p.flex];
}
export const TURN = 12 + 2 * 21, FLEX = TURN + 1;

export const BONES: string[] = RIG.bones;
const PARENT: number[] = RIG.parent;
const B = (n: string) => BONES.indexOf(n);
const FLOOR = -8.45;
const THUMB = [35, -20, -1, 0, 45, 55];

/** Z pozy i stawów w spoczynku liczy macierze kości (3×4, wierszami) do pokazania siatki. */
export function solve(a: number[], J: V3[], out: Float32Array) {
  const R: M3[] = BONES.map(() => I3), P: V3[] = BONES.map(() => [0, 0, 0]);
  const set = (n: number, r: M3) => { const p = PARENT[n]; R[n] = r; P[n] = p < 0 ? J[n] : add(P[p], mv(R[p], sub(J[n], J[p]))); };
  set(0, euler(a[0], a[1], a[2]));
  const sp = euler(a[3] / 2, a[4] / 2, a[5] / 2);
  set(B('spine_01'), mm(R[0], sp)); set(B('spine_02'), mm(R[B('spine_01')], sp));
  const chest = mm(R[B('spine_02')], euler(a[6], a[7], a[8])); set(B('spine_03'), chest);
  const hd = euler(a[9] / 2, a[10] / 2, a[11] / 2);
  set(B('neck_01'), mm(chest, hd)); set(B('head'), mm(R[B('neck_01')], hd));
  (['l', 'r'] as const).forEach((s, si) => {
    const o = 12 + si * 21, m = si ? -1 : 1, b = (n: string) => B(n + '_' + s);
    const d = (i: number): V3 => norm([a[i] * m, a[i + 1], a[i + 2]]);
    const cl = b('clavicle'), ua = b('upperarm'), fa = b('lowerarm'), ha = b('hand'), th = b('thigh'), ca = b('calf'), ft = b('foot');
    set(cl, mm(chest, euler(a[o + 8], a[o + 9] * m, a[o + 10] * m)));
    const r1 = sub(J[fa], J[ua]), r2 = sub(J[ha], J[fa]), d1 = d(o), d2 = d(o + 3), tw = a[o + 6] * m, fist = a[o + 7];
    const Ru = align(r1, r2, d1, d2); set(ua, mm(chest, Ru));
    const Rf0 = mm(fromTo(norm(mv(Ru, r2)), d2), Ru), Rf = mm(rot(d2, tw * .5), Rf0); set(fa, mm(chest, Rf));
    const Rh = mm(chest, mm(rot(d2, tw), mm(Rf0, euler(a[o + 11], a[o + 12] * m, a[o + 13] * m)))); set(ha, Rh);
    // Palce zginają się wokół osi w poprzek dłoni, a kciuk zachodzi na nie z boku.
    const fd = norm(sub(J[b('middle_02')], J[b('middle_01')])), palm = norm(cross(sub(J[b('pinky_01')], J[b('index_01')]), fd)), curl = mul(cross(fd, palm), m);
    for (const f of ['index', 'middle', 'ring', 'pinky']) [1, 2, 3].forEach(k => set(b(`${f}_0${k}`), mm(R[k > 1 ? b(`${f}_0${k - 1}`) : ha], rot(curl, fist * [78, 96, 66][k - 1]))));
    [1, 2, 3].forEach(k => set(b(`thumb_0${k}`), mm(R[k > 1 ? b(`thumb_0${k - 1}`) : ha], k === 1 ? mm(rot(fd, fist * THUMB[0] * m), rot(curl, fist * THUMB[1])) : rot(add(mul(palm, THUMB[2]), mul(curl, THUMB[3])), fist * [0, THUMB[4], THUMB[5]][k - 1]))));
    const t1 = norm(sub(J[ca], J[th])), t2 = norm(sub(J[ft], J[ca])), e1 = d(o + 14), e2 = d(o + 17), yaw = rot([0, 1, 0], (a[o + 20] - 8) * m);
    const Rt = mm(fromTo(mv(yaw, t1), e1), yaw), Rc = mm(fromTo(mv(Rt, t2), e2), Rt);
    set(th, Rt); set(ca, Rc); set(ft, yaw); set(b('ball'), yaw);
  });
  // Stopy zawsze na ziemi i w tym samym miejscu, więc ruch nóg kołysze resztą ciała.
  const y = (n: string) => P[B(n)][1] - J[B(n)][1], low = Math.min(y('foot_l'), y('foot_r')), fl = P[B('foot_l')], fr = P[B('foot_r')], mx = (fl[0] + fr[0]) / 2, mz = (fl[2] + fr[2]) / 2;
  BONES.forEach((_, i) => {
    const r = R[i], t = sub(add(P[i], [-mx, -low, -mz]), mv(r, J[i])), k = i * 12;
    out[k] = r[0]; out[k + 1] = r[1]; out[k + 2] = r[2]; out[k + 3] = t[0];
    out[k + 4] = r[3]; out[k + 5] = r[4]; out[k + 6] = r[5]; out[k + 7] = t[1];
    out[k + 8] = r[6]; out[k + 9] = r[7]; out[k + 10] = r[8]; out[k + 11] = t[2];
  });
}
export { FLOOR };
