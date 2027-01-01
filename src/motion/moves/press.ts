import { add, mix3, mul, norm, type V3 } from '../../body3d/math';
import { band, barbell, bench, cyl, disc, dumbbell, kettlebell, line, pad, tower, type Solid } from '../gear';
import { arms, barDir, between, BK, cos, F, fk, foot, FR, ik, IN, join, legs, lk, mir, mx, OUT, pp, seq, sin, UP, DN, type Motion } from '../kit';
import type { Arm, Body, Frame, Hand } from '../solve';

export type Made = () => Motion;
export type Load = 'bb' | 'db' | 'smith' | 'kb' | 'none';
export const smithRails = (z: number, h = 21): Solid[] => [-1, 1].map(s => cyl([s * 6.9, 0, z], [s * 6.9, h, z], .2, 'frame', true));
export const held = (kind: Load, o = {}): Motion['gear'] => b => kind === 'none' ? [] : kind === 'db' ? [b.l, b.r].flatMap(h => dumbbell(h.at, h.thumb)) : kind === 'kb' ? [b.l, b.r].flatMap(h => kettlebell(h.at, h.thumb, add(mul(h.dir, -.6), mul(h.palm, -.8)))) : barbell(between(b), barDir(b), o);
export const S2 = (b: Body): [Hand, number][] => [[b.l, 1], [b.r, -1]];
/** Uchwyt maszyny w dłoni i ramię dźwigni do osi obrotu po obu stronach. */
export const lever = (pivot: V3, o: V3 = [.9, 0, 0]): Motion['gear'] => b => S2(b).flatMap(([h, s]) => { const e = add(h.at, mul(h.thumb, -.9)), q = add(h.at, [o[0] * s, o[1], o[2]]); return [cyl(add(h.at, mul(h.thumb, .9)), e, .2, 'rubber'), cyl(e, q, .2, 'frame'), cyl(q, [pivot[0] * s, pivot[1], pivot[2]], .24, 'frame')]; });
/** Linki od dłoni do krążków po obu stronach. */
export const cables = (x: number, y: number, z: number, cross = false): Motion['gear'] => b => [...tower(x, z, y, 23, 1, 0), ...tower(-x, z, y, 23, -1, 0), ...S2(b).flatMap(([h, s]) => [cyl(add(h.at, mul(h.thumb, .6)), add(h.at, mul(h.thumb, -.6)), .17, 'rubber'), line(h.at, [(cross ? -s : s) * (x - .5), y, z])])];
const stack = (x = 0, z = -3.4, h = 13): Solid[] => [cyl([x - 1.1, 0, z], [x - 1.1, h, z], .18, 'frame', true), cyl([x + 1.1, 0, z], [x + 1.1, h, z], .18, 'frame', true), { ...pad([x, 0, z], [x, 5, z], 1, .55, FR, 'plate'), bg: true }];

interface BenchOpt { inc?: number; load?: Load; w?: number; tuck?: number; e?: V3; under?: boolean; neutral?: boolean; floor?: boolean; touch?: number; legsUp?: boolean; top?: number; deep?: number; o?: object; yaw?: number }
/** Leżenie na ławce (głowa w stronę −z) o kącie inc. */
export function lying(inc: number, floor = false, legsUp = false) {
  const y = floor ? 0 : 4, n: V3 = [0, cos(inc), sin(inc)], d: V3 = [0, sin(inc), -cos(inc)], p = add([0, y, 0], mul(n, 1.05)), S = add(p, mul(d, 4.6));
  const ll = floor ? foot(1.7, 4.4, 8, 0, [.1, 1, 0]) : legsUp ? lk([.12, .03, 1], DN, 4, 20) : inc < 0 ? { a: [1.2, 1.9, 5.6] as V3, k: [.1, 1, .3] as V3, pt: 10 } : foot(2.3, 3.6, 14);
  const gear = floor ? [] : [...bench({ inc, seat: inc < 0 ? 3.4 : 2.9 }), ...(inc < 0 ? [cyl([-1.9, 2.9, 5.2], [1.9, 2.9, 5.2], .45, 'pad'), cyl([0, 2.9, 5.2], [0, 3.5, 2.6], .2, 'frame')] : [])];
  return { f: { p, rot: [inc - 90, 0, 0] as V3, ...legs(ll) } as Partial<Frame>, S, n, d, gear };
}
function press(o: BenchOpt = {}): Motion {
  const inc = o.inc ?? 0, L = lying(inc, o.floor, o.legsUp), load = o.load ?? 'bb', db = load === 'db', w = o.w ?? (db ? 2.2 : 3.1), touch = o.touch ?? 1;
  const g: V3 = o.neutral ? L.d : o.under ? OUT : IN, top: V3 = add(L.S, [w * (db && !o.top ? .55 : 1), 6, .25]), low = add(add(L.S, mul(L.d, -touch)), mul(L.n, o.deep ?? (db ? 1.3 : 1.75)));
  const bot: V3 = [db && !o.top ? w + 1.5 : w, o.floor ? Math.max(low[1], 3.3) : low[1], low[2]], e: V3 = o.e ?? (o.neutral ? [.5, -1, 1] : [1, -.9, o.tuck ?? .5]), fr = (h: V3) => F({ ...L.f, ...arms(ik(h, e, g)) });
  return pp(fr(top), fr(bot), join(L.gear, held(load === 'smith' ? 'bb' : load, o.o), load === 'smith' ? smithRails(bot[2]) : []), { yaw: o.yaw ?? 52, pitch: .3, dur: 3, key: .2 });
}
/** Rozpiętki: ręce łukiem od boków do środka. */
function fly(inc: number): Motion {
  const L = lying(inc), fr = (u: V3) => F({ ...L.f, ...arms(fk(u, L.n, 22, L.d)) });
  return pp(fr(add(mul(L.n, 1), [-.18, 0, 0])), fr(add(mul(L.n, .02), [1, 0, 0])), join(L.gear, held('db')), { yaw: 40, pitch: .42, dur: 3.2, key: .2 });
}
/** Siedzenie: siedzisko na wysokości y, tułów odchylony o back stopni; oparcie, gdy rest. */
export function sitting(o: { y?: number; back?: number; rest?: boolean; x?: number; fz?: number; h?: number } = {}) {
  const y = o.y ?? 4, b = o.back ?? 6, n: V3 = [0, sin(b), cos(b)], d: V3 = [0, cos(b), -sin(b)], p: V3 = [0, y + 1.02, 0], S = add(p, mul(d, 4.6)), q = add(p, mul(n, -1.35));
  const gear: Solid[] = [pad([0, y - .3, -1.1], [0, y - .3, 2.6], 1.5, .3, UP), cyl([0, y - .6, .6], [0, .2, .6], .3, 'frame'), cyl([0, .25, -2.4], [0, .25, 2.6], .25, 'frame'), cyl([-1.5, .25, 2.4], [1.5, .25, 2.4], .25, 'frame'), ...(o.rest === false ? [] : [pad(add(q, mul(d, -.2)), add(q, mul(d, o.h ?? 6.6)), 1.35, .3, n), cyl(add(q, mul(d, 2.5)), [0, .3, -2.4], .25, 'frame')])];
  return { f: { p, rot: [-b, 0, 0] as V3, ...legs(foot(o.x ?? 1.7, o.fz ?? 4.1, 10)) } as Partial<Frame>, S, n, d, gear };
}
function machine(a: V3, b: V3, e: V3, g: V3, pivot: V3, back = 8, yaw = 48): Motion {
  const s = sitting({ back }), fr = (h: V3) => F({ ...s.f, ...arms(ik(add(s.S, h), e, g)) });
  return pp(fr(a), fr(b), join(s.gear, lever(pivot), stack()), { yaw, pitch: .18, key: .3 });
}
const split = (l = 1.6, r = -2.4): Pick<Frame, 'll' | 'rl'> => legs(foot(1.1, l, 6), { ...mir(foot(1.1, r, 14)), a: [-1.1, 1.5, r], t: [-.15, -.35, 1], tb: 20 });
/** Brama: proste ręce łukiem z pozycji u0 do u1. */
function crossover(u0: V3, u1: V3, y: number, z = -1, o: { lean?: number; one?: boolean; band?: boolean; yaw?: number } = {}): Motion {
  const fr = (u: V3, k: number) => F({ p: [0, 9.3, 0], rot: [o.lean ?? 8, 0, 0], ...split(), l: fk(u, [-.8, .1, .9], k ? 14 : 24, UP), r: o.one ? HIP : mir(fk(u, [-.8, .1, .9], k ? 14 : 24, UP)) });
  const gear: Motion['gear'] = o.band ? b => [band(b.l.at, [1.7, 13.4, -1.2]), band(b.r.at, [-1.7, 13.4, -1.2]), band([1.7, 13.4, -1.2], [-1.7, 13.4, -1.2])] : o.one ? b => [...tower(8.5, z, y, 23, 1, 0), line(b.l.at, [8, y, z]), cyl(add(b.l.at, [0, .6, 0]), add(b.l.at, [0, -.6, 0]), .17, 'rubber')] : cables(8.5, y, z);
  return pp(fr(u0, 0), fr(u1, 1), gear, { yaw: o.yaw ?? 28, pitch: .14, key: .24 });
}
export const HIP: Arm = mir({ ...ik([2.35, -4.4, .5], [1, 0, -.5], [.2, .4, -1], { f: [-.5, -.3, .8], fist: .35 }), c: 1 });
const oneArm = (f: Partial<Frame>, h: V3, e: V3, g: V3) => F({ ...f, l: ik(h, e, g), r: ik([-1.9, 6.6, -.6], [-1, 0, 0], [0, 0, -1], { f: [.8, -.3, .6], fist: .3 }) });
function dbOne(): Motion { const L = lying(0); return pp(oneArm(L.f, add(L.S, [1.6, 6, .2]), [1, -.9, .5], IN), oneArm(L.f, add(L.S, [3.8, 1.3, 1]), [1, -.9, .5], IN), join(L.gear, b => dumbbell(b.l.at, b.l.thumb)), { yaw: 52, pitch: .3, key: .0 }); }
function pullover(bar: boolean): Motion {
  const L = lying(0), fr = (u: V3, x: number) => F({ ...L.f, ...arms(fk(u, [0, 0, -1], x, IN, { fist: bar ? 1 : .55 })) });
  return pp(fr([bar ? .05 : -.33, 1, .1], 10), fr([bar ? .1 : -.33, .12, -1], 24), join(L.gear, b => bar ? barbell(between(b), barDir(b), { r: 1.6 }) : dumbbell(add(between(b), mul(norm(add(b.l.dir, b.r.dir)), 1)), norm(add(b.l.dir, b.r.dir)), 1.15)), { yaw: 72, pitch: .25, key: .3 });
}
/** Wyciskanie nad głowę. */
interface Ohp { load?: Load; w?: number; g0?: V3; g1?: V3; sit?: boolean; start?: V3; end?: V3; e?: V3; one?: boolean; gear?: Motion['gear']; yaw?: number; o?: object; key?: number; base?: Partial<Frame>; extra?: Solid[] }
function ohp(o: Ohp = {}): Motion {
  const s = sitting({ back: 8 }), base: Partial<Frame> = o.base ?? (o.sit ? s.f : {}), y = o.sit ? 9.6 : 14.3, z = o.sit ? -.5 : 0, load = o.load ?? 'bb', db = load !== 'bb' && load !== 'smith', w = o.w ?? (db ? 3.1 : 2.9);
  const a = add(o.start ?? [w, db ? 1.5 : .5, db ? .4 : 1.7], [0, y, z]), b = add(o.end ?? [db ? 1.9 : w, 6.9, -.1], [0, y, z]), e = o.e ?? (db ? [1, -1, .25] : [.6, -1, .5]);
  const one = (h: V3, g: V3) => o.one ? { l: ik(h, e, g), r: HIP } : arms(ik(h, e, g)), fr = (h: V3, g: V3) => F({ ...base, ...one(h, g) });
  return pp(fr(a, o.g0 ?? IN), fr(b, o.g1 ?? o.g0 ?? IN), join(o.sit && !o.base ? s.gear : [], o.extra ?? [], o.gear ?? (bd => o.one ? held(load)(bd, 0).slice(0, load === 'kb' ? 2 : 5) : held(load === 'smith' ? 'bb' : load, o.o)(bd, 0)), load === 'smith' ? smithRails(.9) : []), { yaw: o.yaw ?? 32, pitch: .1, key: o.key ?? .26 });
}
const dip3 = (y: number, lean = 8): Partial<Frame> => ({ p: [0, 9.72 - y, -y * .35], rot: [lean, 0, 0] });
function jerk(kind: 'press' | 'jerk'): Motion {
  const A = (h: V3, d: number): Frame => F({ ...dip3(d, d * 3), ...legs(foot(1.5)), ...arms(ik(h, [.6, -1, .6], IN)) }), rack: V3 = [2.9, 14.8, 1.7], top: V3 = [2.9, 21.1, -.1];
  const low = (h: V3, d: number): V3 => [h[0], h[1] - d, h[2]];
  return seq(kind === 'press' ? [[0, A(rack, 0)], [.5, A(low(rack, 1.3), 1.3)], [.75, A([2.9, 16, 1.4], 0)], [1.25, A(top, 0)], [1.9, A(top, 0)], [2.8, A(rack, 0)], [3.1, A(rack, 0)]] : [[0, A(rack, 0)], [.5, A(low(rack, 1.4), 1.4)], [.75, A([2.9, 17, 1.2], 0)], [1.05, A(low(top, 1.9), 1.9)], [1.5, A(low(top, 1.9), 1.9)], [2.1, A(top, 0)], [2.6, A(top, 0)], [3.4, A(rack, 0)], [3.7, A(rack, 0)]], held('bb'), { yaw: 40, key: kind === 'press' ? .24 : .33 });
}
/** Koniec sztangi zaczepiony przy ziemi: punkt uchwytu idzie po łuku. */
export const mine = (ang: number, x = 0, R = 20.7, z0 = 17.5): V3 => [x, .4 + R * sin(ang), z0 - R * cos(ang)];
export const mineBar = (at: V3, x = 0, z0 = 17.5): Solid[] => { const q: V3 = [x, .4, z0], u = norm(add(at, mul(q, -1))); return [{ ...cyl(add(at, mul(u, .9)), q, .15), bg: true }, cyl(add(at, mul(u, .9)), add(at, mul(u, -9)), .15), cyl(add(at, mul(u, -1.3)), add(at, mul(u, -1.9)), 2, 'plate')]; };

export const PRESS: Record<string, Made> = {
  bench_bb: () => press(), bench_incline_bb: () => press({ inc: 32, touch: .6 }), bench_decline_bb: () => press({ inc: -18, touch: 1.4 }), bench_close_bb: () => press({ w: 1.7, e: [.25, -1, 1], touch: 1.3 }),
  bench_db: () => press({ load: 'db' }), bench_incline_db: () => press({ load: 'db', inc: 32, touch: .5 }), bench_decline_db: () => press({ load: 'db', inc: -18, touch: 1.3 }),
  bench_smith: () => press({ load: 'smith' }), bench_incline_smith: () => press({ load: 'smith', inc: 32, touch: .6 }), bench_decline_smith: () => press({ load: 'smith', inc: -18, touch: 1.4 }), bench_close_smith: () => press({ load: 'smith', w: 1.7, e: [.25, -1, 1], touch: 1.3 }),
  bench_pause: () => ({ ...press({ touch: 1.15 }), key: .44 }), bench_larsen: () => press({ legsUp: true }), bench_wide: () => press({ w: 4.5, tuck: .1, touch: .8 }), bench_reverse: () => press({ under: true, w: 2.6, e: [.3, -1, .9], touch: 1.6 }), bench_guillotine: () => press({ w: 3.8, tuck: -.2, touch: -.5, deep: 1.7, yaw: 75 }),
  floor_bench_bb: () => press({ floor: true }), floor_bench_db: () => press({ floor: true, load: 'db' }),
  bench_db_neutral: () => press({ load: 'db', neutral: true, w: 2.1, top: 1, touch: 1.2 }), bench_db_squeeze: () => press({ load: 'db', neutral: true, w: .85, top: 1, touch: .9, deep: 2.5, e: [1, -.7, .6], yaw: 35 }), bench_db_one: dbOne,
  bench_jm: () => press({ w: 1.7, e: [.2, .15, 1], touch: -.1, deep: 3.2, yaw: 78 }),
  bench_tate: () => { const L = lying(0), fr = (h: V3, g: V3) => F({ ...L.f, ...arms(ik(add(L.S, h), [1, .25, .35], g)) }); return pp(fr([1, 5.9, .4], [-.1, 0, -1]), fr([1.15, 2.6, .9], [0, -.9, -.4]), join(L.gear, held('db')), { yaw: 30, pitch: .32, key: .3 }); },
  chest_press_m: () => machine([2.9, -1.1, 1.9], [2.3, -1.1, 6.2], [1, -.3, -.6], IN, [3.4, 15, -1.5]), incline_press_m: () => machine([2.9, -.2, 1.9], [2.1, 3.3, 5.2], [1, -.7, -.3], IN, [3.4, 15, -2.5], 22), bench_decline_m: () => machine([3, -2.1, 1.6], [2.2, -3.4, 5.1], [1, .2, -.8], IN, [3.4, 15, -1.5]),
  dips_machine: () => machine([3, -2.4, 1.3], [3, -5.6, 1.4], [.3, .5, -1], FR, [3.5, 9, -3.2], 4, 62), shoulder_press_m: () => machine([3, .6, 1.2], [2.3, 6.6, .9], [1, -1, .2], IN, [3.4, 11, -3.4], 8, 40),
  fly_db: () => fly(0), fly_incline_db: () => fly(32), fly_decline_db: () => fly(-18),
  pec_deck: () => { const s = sitting({ back: 4 }), fr = (u: V3) => F({ ...s.f, ...arms(fk(u, [-.6, 0, 1], 22, UP)) }); return pp(fr([1, -.05, -.12]), fr([-.12, -.05, 1]), join(s.gear, b => S2(b).flatMap(([h, sd]) => { const q: V3 = [h.at[0], 16.2, h.at[2]]; return [cyl(add(h.at, [0, -1, 0]), q, .2, 'rubber'), cyl(q, [sd * 2.1, 16.2, -.6], .24, 'frame')]; }), [cyl([-2.1, 16.2, -.6], [2.1, 16.2, -.6], .3, 'frame'), cyl([0, 16.2, -.6], [0, .3, -2.4], .3, 'frame', true)]), { yaw: 32, pitch: .2, key: .28 }); },
  cable_fly: () => crossover([1, -.02, .12], [-.05, -.38, 1], 14.5), cable_fly_low: () => crossover([.75, -.85, .05], [-.12, -.02, 1], 1.2), cable_fly_high: () => crossover([1, .45, .1], [-.05, -1, .75], 20.5, -1, { lean: 16 }),
  cable_fly_one: () => crossover([1, 0, .12], [-.3, -.25, 1], 14, -.6, { one: true, yaw: 18 }), fly_band: () => crossover([1, 0, .05], [-.1, -.1, 1], 0, 0, { band: true }),
  cable_fly_bench: () => { const m = fly(0); const L = lying(0); return { ...m, yaw: 28, gear: join(L.gear, cables(9, 1.2, L.S[2])), zoom: .95 }; },
  pullover_db: () => pullover(false), pullover_bb: () => pullover(true),
  svend_press: () => { const fr = (h: V3, f: V3) => F({ ...arms(ik(h, [1, -.25, -.3], [0, .9, -.3], { f, fist: 0 })) }); return pp(fr([.32, 13, 2.9], [0, .6, 1]), fr([.32, 13.2, 6.3], [0, .15, 1]), b => disc(add(between(b), mul(b.l.dir, .5)), OUT, 1.5), { yaw: 48, key: .42 }); },
  bench_cable: () => { const fr = (h: V3) => F({ p: [0, 9.3, 0], rot: [9, 0, 0], ...split(), ...arms(ik(h, [1, -.3, -.5], IN)) }); return pp(fr([3, 12.6, 2.1]), fr([1.5, 12.9, 6.6]), cables(7.5, 13.5, -4.5), { yaw: 42, key: .3 }); },
  bench_band: () => { const fr = (h: V3) => F({ ...arms(ik(h, [1, -.35, -.5], IN)) }); return pp(fr([3, 12.9, 1.9]), fr([1.7, 13.2, 6]), b => [band(b.l.at, [1.9, 13.2, -1.3]), band(b.r.at, [-1.9, 13.2, -1.3]), band([1.9, 13.2, -1.3], [-1.9, 13.2, -1.3])], { yaw: 48, key: .42 }); },
  ohp: () => ohp(), ohp_seated_bb: () => ohp({ sit: true }), ohp_db: () => ohp({ load: 'db' }), ohp_db_seated: () => ohp({ load: 'db', sit: true }), ohp_smith: () => ohp({ load: 'smith', sit: true }), ez_ohp: () => ohp({ w: 1.9, e: [.5, -1, .6], gear: b => EZ(b) }),
  arnold_press: () => ohp({ load: 'db', start: [1.2, .7, 2.5], g0: OUT, g1: IN, e: [.5, -1, .7], key: .03 }), ohp_db_one: () => ohp({ load: 'db', one: true }), ohp_kb: () => ohp({ load: 'kb', one: true, g0: [-.3, 0, -1], g1: [-.5, 0, -1], start: [2.3, .9, 1.5] }),
  ohp_cable: () => ohp({ load: 'none', gear: cables(6, 1.2, 0), e: [1, -1, 0] }), ohp_band: () => ohp({ load: 'none', gear: b => [band(b.l.at, [1.7, .3, .6]), band(b.r.at, [-1.7, .3, .6])] }),
  ohp_z: () => ohp({ base: { p: [0, 1.15, 0], rot: [0, 0, 0], ...legs(lk([.28, .02, 1], UP, 0, 0)) }, start: [2.9, -8.1, 1.7], end: [2.9, -1.7, .1], yaw: 48 }),
  ohp_behind_neck: () => ohp({ w: 4, start: [4, 1, -1.3], end: [4, 6.3, -.4], e: [1, -1, -.2], yaw: 150, key: .1 }),
  ohp_bradford: () => { const fr = (h: V3, hd = 0) => F({ hd: [hd, 0, 0], ...arms(ik(h, [1, -1, .1], IN)) }); return seq([[0, fr([3.8, 14.8, 1.7])], [.9, fr([3.8, 19, .3])], [1.7, fr([3.8, 15.6, -1.3], 12)], [2.1, fr([3.8, 15.6, -1.3], 12)], [3, fr([3.8, 19, .3])], [3.8, fr([3.8, 14.8, 1.7])], [4.1, fr([3.8, 14.8, 1.7])]], held('bb'), { yaw: 62, key: .22 }); },
  ohp_viking: () => { const fr = (k: number) => F({ rot: [7 * k, 0, 0], ...arms(ik([2.3, 14.3 + 3.6 * k, 2.3 + 2.9 * k], [.7, -1, .2], IN)) }); return pp(fr(0), fr(1), b => { const m = between(b), q: V3 = [0, m[1], m[2] + .6]; return [cyl(add(b.l.at, [.6, 0, 0]), add(b.r.at, [-.6, 0, 0]), .19, 'rubber'), cyl(m, q, .2, 'frame'), ...mineBar(q)]; }, { yaw: 55, key: .36 }); },
  ohp_cuban: () => { const fr = (u: V3, b: V3, x: number) => F({ ...arms(fk(u, b, x, IN)) }); return seq([[0, fr([.3, -1, .1], DN, 4)], [1, fr([1, 0, .05], DN, 88)], [1.3, fr([1, 0, .05], DN, 88)], [1.8, fr([1, 0, .05], FR, 88)], [2.2, fr([1, 0, .05], UP, 88)], [2.5, fr([1, 0, .05], UP, 88)], [3.3, fr([.25, 1, 0], UP, 6)], [3.7, fr([.25, 1, 0], UP, 6)], [4.6, fr([1, 0, .05], UP, 88)], [5.1, fr([1, 0, .05], FR, 88)], [5.5, fr([1, 0, .05], DN, 88)], [6.3, fr([.3, -1, .1], DN, 4)], [6.5, fr([.3, -1, .1], DN, 4)]], held('db'), { yaw: 22, key: .28 }); },
  push_press: () => jerk('press'), ohp_push_jerk: () => jerk('jerk'),
  landmine_press: () => { const fr = (a: number, l: number) => F({ rot: [l, 0, 0], ...split(1.4, -2.2), l: ik(mine(a, 1.9), [.5, -1, -.2], [-1, .1, .1]), r: HIP }); return pp(fr(41.5, 6), fr(54, 13), b => mineBar(b.l.at, 1.9), { yaw: 58, key: .4 }); }
};
export function EZ(b: Body): Solid[] { const u = barDir(b), m = between(b), n = norm(b.l.dir), p = (x: number, y = 0): V3 => add(add(m, mul(u, x)), mul(n, y)), pts = [p(-4.6), p(-2.6), p(-1.7, .4), p(-.8, -.2), p(0, .15), p(.8, -.2), p(1.7, .4), p(2.6), p(4.6)]; return [...pts.slice(1).map((q, i) => cyl(pts[i], q, .15)), ...[-1, 1].map(s => cyl(p(s * 3.3), p(s * 3.75), 1.5, 'plate'))]; }
export { BK, mix3, mx, UP };
