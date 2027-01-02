import { add, mul, norm, type V3 } from '../../body3d/math';
import { band, barbell, box, cyl, disc, dumbbell, kettlebell, line, pad, rope, tower, type Solid } from '../gear';
import { arms, barDir, between, BK, cos, DN, F, fk, foot, FR, ik, IN, join, legs, lk, mir, OUT, pp, sin, toes, UP, type GearSrc, type Motion } from '../kit';
import type { Arm, Body, Frame } from '../solve';
import { bed, cp, dbs, HIPS } from './legs';
import { stands, up } from './floor';
import { EZ, held, lever, mine, mineBar, S2, sitting, smithRails, type Made } from './press';

type G = Motion['gear'];
const bb = held('bb');
/** Ławka skośna, na której leży się klatką: inc = kąt oparcia, p = biodra. */
export function proneInc(inc: number, py = 6.4, pz = -1.5): { f: Partial<Frame>; S: V3; U: V3; N: V3; gear: Solid[] } {
  const r = 90 - inc, U: V3 = [0, cos(r), sin(r)], N: V3 = [0, -sin(r), cos(r)], p: V3 = [0, py, pz], a = add(p, mul(N, 1.35));
  const q = add(a, mul(U, 1.5)); return { f: { p, rot: [r, 0, 0], hd: [-12, 0, 0], ...legs(toes(1, pz - 7.6 * U[2] - .2, 48, 0, [.1, -.5, 1])) }, S: add(p, mul(U, 4.6)), U, N, gear: [pad(add(a, mul(U, -1)), add(a, mul(U, 4.2)), 1.25, .3, N), cyl(q, [0, .25, q[2] + .6], .25, 'frame'), cyl([0, .25, q[2] - 2.6], [0, .25, q[2] + 2.6], .22, 'frame'), ...[-2.6, 2.6].map(z => cyl([-1.3, .25, q[2] + z], [1.3, .25, q[2] + z], .22, 'frame'))] };
}
/** Uchwyt między dłońmi na lince: drążek, wąski uchwyt V albo lina. */
export const grip = (kind: 'bar' | 'v' | 'rope' | 'one' | 'two', to: V3 | [V3, V3], ext = .9): G => b => {
  const m = between(b), d = barDir(b), T = (Array.isArray(to[0]) ? to : [to, to]) as [V3, V3], n = norm(add(T[0], mul(m, -1)));
  const h = (x: Body['l']) => cyl(add(x.at, mul(x.thumb, .75)), add(x.at, mul(x.thumb, -.75)), .18, 'rubber');
  if (kind === 'one') return [h(b.l), line(b.l.at, T[0])];
  if (kind === 'two') return [h(b.l), h(b.r), line(b.l.at, T[0]), line(b.r.at, T[1])];
  if (kind === 'bar') return [cyl(add(b.l.at, mul(d, ext)), add(b.r.at, mul(d, -ext)), .17), line(m, T[0])];
  const q = add(m, mul(n, kind === 'v' ? 1.1 : 1)); if (kind === 'v') return [h(b.l), h(b.r), cyl(b.l.at, q, .13), cyl(b.r.at, q, .13), line(q, T[0])];
  return [...[b.l, b.r].flatMap(x => [cyl(q, add(x.at, mul(x.thumb, -.5)), .17, 'wood'), cyl(x.at, add(x.at, mul(x.thumb, -1.1)), .2, 'wood'), cyl(add(x.at, mul(x.thumb, -1.1)), add(x.at, mul(x.thumb, -1.35)), .3, 'rubber')]), line(q, T[0])];
};
/** Wyciąg górny nad siedzącym: słup z przodu i ramię z krążkiem. */
const overhead = (z = 1.3, y = 21.5): Solid[] => [{ ...box([0, 11.5, 6], .55, 11.5, .55, FR, UP, 'frame'), bg: true }, { ...box([0, 23, 3.4], .4, .35, 3.1, FR, UP, 'frame'), bg: true }, { ...box([0, 3.2, 7.2], .9, 3.2, .7, FR, UP, 'plate'), bg: true }, { ...cyl([-.2, y, z], [.2, y, z], .6, 'plate'), bg: true }, cyl([0, 5.2, 5.6], [0, 6.2, 3], .2, 'frame'), cyl([-2, 6.3, 2.9], [2, 6.3, 2.9], .5, 'pad')];
interface Pd { w?: number; g?: V3; e?: V3; kind?: 'bar' | 'v' | 'one' | 'two'; behind?: boolean; yaw?: number; z?: number }
const pulldown = (o: Pd = {}): Motion => {
  const s = sitting({ y: 4, rest: false }), w = o.w ?? 3.6, S: V3 = [0, 9.65, 0], g = o.g ?? IN, e = o.e ?? [1, -1, .1], T: V3 = [0, 21.5, 1.3];
  const f = (k: number): Frame => { const ln = o.behind ? 8 : -4 - 13 * k, rs = 6.1 - Math.sqrt(37 - Math.max(0, w - 2.1) ** 2), z = o.z ?? 1.3; return F({ ...s.f, rot: [ln, 0, 0], hd: [o.behind ? 24 : 0, 0, 0], ...(o.kind === 'one' ? { l: ik(k ? [2.3, 9.9, 1.5] : [.9, 15.6, z], e, g), r: mir(ik([1.7, 5.9, 2.4], [1, 0, -.5], IN, { f: [0, -.2, 1], fist: .1 })) } : arms(ik(k ? [w, S[1] + (o.behind ? 1.1 : o.kind === 'v' ? .1 : .6), o.behind ? -.9 : z + (o.kind === 'v' ? .7 : .35)] : [w, 15.7 - rs, o.behind ? .6 : z], e, g))) }); };
  return pp(f(0), f(1), join(s.gear, overhead(), grip(o.kind ?? 'bar', T)), { yaw: o.yaw ?? 142, pitch: .1, key: .4 });
};
/** Wiosłowanie w opadzie tułowia. */
interface Bent { p?: V3; lean?: number; h0?: V3; h1?: V3; g?: V3; e?: V3; gear?: GearSrc; m?: Partial<Motion>; f?: Partial<Frame>; r?: Arm; lean1?: number }
const bent = (o: Bent = {}): Motion => { const f = (k: number): Frame => { const a = ik(k ? o.h1 ?? [2.6, 8.5, .6] : o.h0 ?? [2.6, 5.15, 1.5], o.e ?? [.5, .5, -1], o.g ?? IN); return F({ p: o.p ?? [0, 8.6, -2.2], rot: [k ? o.lean1 ?? o.lean ?? 56 : o.lean ?? 56, 0, 0], hd: [-16, 0, 0], ...arms(a, o.r), ...legs(foot(1.5, 0, 14)), ...o.f }); }; return pp(f(0), f(1), o.gear ?? bb, { yaw: 55, pitch: .12, key: .42, ...o.m }); };
/** Jedna ręka: kolano i dłoń na ławce. */
const oneDb = (kind: 'bench' | 'stand' | 'meadows'): Motion => {
  const K = kind === 'bench', f = (k: number): Frame => F({ p: [0, K ? 8.8 : 8.3, K ? 0 : -1.8], rot: [K ? 84 : 66, 0, 0], hd: [-14, 0, 0], r: K ? mir(ik([1.7, 4.15, 5], [1, 0, -.6], IN, { f: [0, -.15, 1], fist: 0 })) : mir(ik([1.5, 6.6, 3], [1, .3, -.3], UP, { f: [.2, -.5, .6], fist: .3 })), l: ik(k ? (K ? [2, 8.2, 1.9] : [2.1, 8.1, .9]) : (K ? [2.1, 3.6, 4.9] : [2.1, 4.1, 2.3]), [.3, 1, -1], kind === 'meadows' ? IN : FR), ...(K ? { ll: foot(2.3, -.4, 8), rl: { a: [-.9, 4.75, -4.2], k: [0, -.8, 1], t: [0, -.2, -1] } } : legs(mir(toes(-1.4, -3.4, 32)), mir(foot(1.1, 1.6, 4, 0, [.1, 0, 1])))) });
  return pp(f(0), f(1), join(K ? bed(4, -5.6, 6.6) : [], b => kind === 'bench' ? dumbbell(b.l.at, b.l.thumb) : kind === 'stand' ? kettlebell(b.l.at, b.l.thumb, DN) : mineBar(add(b.l.at, [0, 0, .3]), b.l.at[0], 19)), { yaw: -52, pitch: .12, key: .42 });
};
/** Siedzące wiosłowanie na wyciągu, na maszynie i z gumą. */
const seatRow = (o: { kind?: 'bar' | 'v' | 'one'; w?: number; g?: V3; e?: V3; y1?: number; band?: boolean } = {}): Motion => {
  const y = o.band ? 1.1 : 3.1, w = o.w ?? .5, f = (k: number): Frame => { const a = ik([w, y + (k ? o.y1 ?? 2 : 2.9), k ? 1.7 : 6.7], o.e ?? [.5, -.6, -1], o.g ?? [0, 1, .1]); return F({ p: [0, y, 0], rot: [k ? -4 : 20, 0, 0], ...arms(a, o.kind === 'one' ? mir(ik([1.7, y + 1, 3.2], [1, 0, -.5], IN, { f: [0, -.2, 1], fist: .1 })) : undefined), ...legs(o.band ? { a: [.7, 1, 8.3], k: [.1, 1, 0], t: [.1, 1, .25] } : { a: [1.3, 2.2, 7.1], k: [.15, 1, 0], t: [.1, 1, .35] }) }); };
  return pp(f(0), f(1), join(o.band ? b => [band(b.l.at, add(b.ll.ball, [.2, -.5, .5])), band(b.r.at, add(b.rl.ball, [-.2, -.5, .5])), band(add(b.ll.ball, [.2, -.5, .5]), add(b.rl.ball, [-.2, -.5, .5]))] : [pad([0, 1.75, -1.6], [0, 1.75, 3], 1.5, .3, UP), cyl([0, 1.5, -1], [0, .2, -1], .25, 'frame'), cyl([0, .7, 2.5], [0, .7, 9.6], .25, 'frame'), box([0, 2.6, 8.3], 2.3, .15, 1.5, UP, BK, 'frame'), ...tower(0, 10.5, 5.2, 21, 0, -1)], o.band ? [] : grip(o.kind ?? 'v', [0, 5.2, 10.5])), { yaw: 60, pitch: .14, key: .42 });
};
const machineRow = (a: V3, b: V3, e: V3, g: V3, o: { lean?: number; pivot?: V3; chest?: boolean } = {}): Motion => { const s = sitting({ y: 4, rest: false }), ln = o.lean ?? 4, S: V3 = [0, 5 + 4.6 * cos(ln), 4.6 * sin(ln)], f = (h: V3): Frame => F({ ...s.f, rot: [ln, 0, 0], ...arms(ik(add(S, h), e, g)) }); return pp(f(a), f(b), join(s.gear, b2 => [pad(cp(b2, [0, -3.2, 1.75]), cp(b2, [0, .1, 1.75]), 1.1, .3, FR), cyl(cp(b2, [0, -2.2, 2]), [0, 4, 4], .22, 'frame'), cyl([0, 4, 4], [0, .3, 4], .25, 'frame'), cyl([0, .3, 2], [0, .3, 7.5], .25, 'frame'), cyl([0, .3, 7.5], [0, 15, 7.5], .3, 'frame', true)], lever(o.pivot ?? [2.6, 15, 7.5])), { yaw: 60, pitch: .14, key: .42 }); };
const incRow = (py: number, h1: V3, g: V3, gear: GearSrc, e: V3 = [.5, .6, -1], w = 2): Motion => { const q = proneInc(36, py), f = (h: V3): Frame => F({ ...q.f, ...arms(ik(h, e, g)) }); return pp(f([w, q.S[1] - 5.9, q.S[2] + .4]), f(add(q.S, h1)), join(q.gear, gear), { yaw: 58, pitch: .14, key: .42 }); };
/** T-bar na maszynie: klatka na skośnej poduszce, stopy na podeście, dźwignia z talerzem obraca się przy stopach. */
const tbarM = (g: V3, w: number, e: V3 = [1, .35, -.7]): Motion => {
  const r = 50, U: V3 = [0, cos(r), sin(r)], N: V3 = [0, -sin(r), cos(r)], p: V3 = [0, 8.2, -2], S = add(p, mul(U, 4.6)), A: V3 = [1.25, 2.75, -8.1], t: V3 = [.1, -.42, .9], up = norm([0, .9, .42]), P: V3 = [0, 2, -5.4];
  const H0: V3 = [w, S[1] - 5.5, S[2] + 1.9], turn = (q: V3, a: number): V3 => { const y = q[1] - P[1], z = q[2] - P[2]; return [q[0], P[1] + y * cos(a) + z * sin(a), P[2] + z * cos(a) - y * sin(a)]; }, tilt = (q: V3) => Math.atan2(q[1] - P[1], q[2] - P[2]) * 180 / Math.PI;
  const f = (h: V3): Frame => F({ p, rot: [r, 0, 0], hd: [-22, 0, 0], ...arms(ik(h, e, g)), ...legs({ a: A, k: [.15, -.2, 1], t, tb: 0 }) });
  const a = add(p, mul(N, 1.3)), top = add(a, mul(U, 4.3)), low = add(a, mul(U, -1)), back = add(top, mul(N, .5)), so = add([0, A[1], A[2]], mul(up, -1.15)), Y = H0[1] - 2.5, Z = H0[2];
  const fixed: Solid[] = [pad(low, top, 1.05, .32, N), pad(add(low, mul(N, .6)), back, .35, .25, N, 'frame'), cyl(add(low, mul(N, .6)), [0, 1.2, -6.6], .32, 'frame'),
    box(add(so, mul(norm(t), .5)), 2.5, .16, 1.7, [0, t[1], t[2]], up, 'rubber'), cyl([-2.3, .25, -7.2], [2.3, .25, -7.2], .25, 'frame'), cyl([0, .25, -7.2], [0, .25, 3.4], .25, 'frame'), cyl([0, .25, -6.4], P, .25, 'frame'), cyl([-.45, P[1], P[2]], [.45, P[1], P[2]], .32, 'plate'),
    ...[-1, 1].flatMap(s => [cyl(back, [s * 2.5, .25, 3.4], .24, 'frame'), cyl([s * 2.5, .25, 1], [s * 2.5, .25, 5], .25, 'frame')]), cyl([-2.5, .25, 3.4], [2.5, .25, 3.4], .25, 'frame')];
  return pp(f(H0), f(turn(H0, 21)), join(fixed, b => {
    const q = between(b), T = tilt(q) - tilt(H0), L = (x: number, y: number, z: number) => turn([x, y, z], T), u = w - 1.15;
    return [cyl(P, L(0, Y, Z), .2), cyl(L(0, Y, Z), L(0, Y + .35, Z + 4), .2), cyl(L(0, Y + .15, Z + 1.7), L(0, Y + .2, Z + 2.2), 1.9, 'plate'), cyl(L(-u, Y, Z), L(u, Y, Z), .19, 'frame'),
      ...S2(b).flatMap(([h, s]) => { const k: V3 = [s * u, h.at[1], h.at[2]]; return [cyl(L(s * u, Y, Z), k, .19, 'frame'), ...(Math.abs(g[0]) > .5 ? [cyl(k, [s * (w + .85), h.at[1], h.at[2]], .2, 'rubber')] : [cyl(k, h.at, .16, 'frame'), cyl(add(h.at, mul(h.thumb, .8)), add(h.at, mul(h.thumb, -.8)), .2, 'rubber')])]; })];
  }), { yaw: 68, pitch: .3, key: .1 });
};
/** Ściąganie prostych rąk. */
const straight = (lean: number, u0: V3, u1: V3, kind: 'bar' | 'rope'): Motion => { const f = (u: V3): Frame => F({ p: [0, 9.3, -lean * .035], rot: [lean, 0, 0], hd: [-lean * .4, 0, 0], ...arms(fk(u, UP, 9, kind === 'bar' ? IN : [-.1, .7, .7])), ...legs(foot(1.3, 0, 10)) }); return pp(f(u0), f(u1), join(tower(0, 7.5, 21, 23, 0, -1), grip(kind, [0, 21, 7.5])), { yaw: 62, key: .42 }); };
export const PULL: Record<string, Made> = {
  lat_pulldown: () => pulldown(), lat_pulldown_wide: () => pulldown({ w: 5 }), lat_pulldown_close: () => pulldown({ w: .5, g: BK, kind: 'v', e: [.5, -1, .5], yaw: 40 }), lat_pulldown_under: () => pulldown({ w: 1.9, g: OUT, e: [.25, -1, .5], yaw: 35 }), lat_pulldown_neutral: () => pulldown({ w: 2.2, g: BK, e: [.4, -1, .4], yaw: 38 }), lat_pulldown_behind: () => pulldown({ w: 4.6, behind: true }), lat_pulldown_one: () => pulldown({ kind: 'one', g: BK, e: [.5, -1, .3], yaw: -35 }),
  lat_pulldown_m: () => { const s = sitting({ y: 4, rest: false }), f = (h: V3): Frame => F({ ...s.f, rot: [-5, 0, 0], ...arms(ik(h, [1, -1, .1], [-1, 0, -.3])) }); return pp(f([3.1, 15.4, 1.4]), f([3.3, 10.2, 1.8]), join(s.gear, lever([2.6, 17, 7.5]), [cyl([-2, 6.3, 2.9], [2, 6.3, 2.9], .5, 'pad'), cyl([0, 6.3, 3], [0, 5, 6.5], .2, 'frame'), cyl([0, .3, 2], [0, .3, 7.5], .25, 'frame'), cyl([0, .3, 7.5], [0, 17, 7.5], .35, 'frame', true), cyl([-2.8, 17, 7.5], [2.8, 17, 7.5], .25, 'frame', true)]), { yaw: 138, pitch: .1, key: .4 }); },
  lat_pulldown_band: () => { const f = (k: number): Frame => F({ p: [0, 4.9, 0], rot: [-2 - 6 * k, 0, 0], ...arms(ik(k ? [2.9, 9.9, 1.2] : [2.1, 15.2, 2.2], [1, -1, .1], IN)), ...legs({ a: [.95, .75, -4.4], k: [0, -.6, 1], t: [0, -.2, -1] }) }); return pp(f(0), f(1), b => [band(b.l.at, [.3, 21.5, 4.5]), band(b.r.at, [-.3, 21.5, 4.5]), cyl([-3, 21.6, 4.5], [3, 21.6, 4.5], .2)], { yaw: 132, key: .4 }); },
  straight_arm_pd: () => straight(20, [.02, .35, 1], [.05, -1, .1], 'bar'), pullover_cable: () => straight(46, [.02, .15, 1], [.08, -1, -.25], 'rope'), pullover_m: () => { const s = sitting({ y: 4, back: 8 }), f = (u: V3, b: V3): Frame => F({ ...s.f, ...arms(fk(u, b, 78, IN)) }); return pp(f([.1, 1, .2], [0, .4, -1]), f([.18, -.72, .72], [0, .8, .9]), join(s.gear, b => [cyl(add(b.l.at, [.5, 0, 0]), add(b.r.at, [-.5, 0, 0]), .18), ...S2(b).flatMap(([h, k]) => { const c: V3 = [k * 2.9, h.elbow[1], h.elbow[2]], d = norm(add(h.elbow, mul(h.sh, -1))); return [pad(add(h.elbow, mul(d, .9)), add(add(h.elbow, mul(d, .9)), mul(norm(add(h.wrist, mul(h.elbow, -1))), 2)), .7, .25, mul(d, -1)), cyl(c, add(h.elbow, [0, 0, 0]), .18, 'frame'), cyl(c, [k * 2.9, 9.7, -.3], .2, 'frame')]; }), ...[-1, 1].map(k => cyl([k * 2.9, 9.7, -.3], [k * 2.9, .3, -2.4], .24, 'frame', true))]), { yaw: 62, key: .42 }); },
  // wiosłowanie w opadzie
  row_bb: () => bent(), ez_row: () => bent({ h0: [1.6, 5.15, 1.5], h1: [1.6, 8.3, .7], gear: b => EZ(b) }), row_pendlay: () => bent({ p: [0, 7.5, -2.6], lean: 82, h0: [3, 2.25, 1.9], h1: [3, 6.4, 1.1], e: [1, .6, -.6] }), row_yates: () => bent({ p: [0, 9.2, -1.2], lean: 32, g: OUT, h0: [2, 7.1, 1.3], h1: [2, 9.8, 1], e: [.25, .2, -1] }), row_smith: () => bent({ h0: [2.6, 5.15, 1], h1: [2.6, 8.5, .9], gear: join(bb, smithRails(.95)) }), row_db_two: () => bent({ lean: 62, p: [0, 8.5, -2.4], g: FR, h0: [2.3, 4.7, 1.8], h1: [2.3, 8.2, .3], e: [.3, .6, -1], gear: dbs }), row_kb: () => oneDb('stand'), row_meadows: () => oneDb('meadows'), row_db: () => oneDb('bench'),
  row_tbar: () => tbarM(IN, 2.75), row_tbar_bb: () => bent({ p: [0, 8.2, -2.4], lean: 50, g: [0, .2, 1], h0: [.6, 5.1, 1.7], h1: [.6, 8.3, .9], e: [.5, .3, -1], f: legs(foot(2, 0, 16)), gear: b => { const m = between(b), q: V3 = [0, m[1] - 1, m[2]], P: V3 = [0, .4, -13], u = norm(add(q, mul(P, -1))); return [cyl(P, add(q, mul(u, 3.4)), .15), cyl(add(q, mul(u, 1.6)), add(q, mul(u, 2.3)), 1.9, 'plate'), ...[b.l, b.r].flatMap(h => [cyl(add(h.at, mul(h.thumb, .7)), add(h.at, mul(h.thumb, -.7)), .18, 'rubber'), cyl(h.at, q, .13)])].map((x, i) => i ? x : { ...x, bg: true }); } }),
  row_db_chest: () => incRow(6.4, [2.2, -1.5, -2.5], FR, dbs), row_m_tbar: () => tbarM([0, .25, 1], 2.1, [.6, .3, -1]), row_seal: () => { const f = (k: number): Frame => F({ p: [0, 8.5, 0], rot: [90, 0, 0], hd: [-10, 0, 0], ...arms(ik(k ? [2.9, 6.9, 2.9] : [2.8, 2.7, 4.6], [.7, 1, -.8], IN)), ...legs(lk([.06, -.02, -1], UP, 4, 40)) }); return pp(f(0), f(1), join(bed(7.4, -4.4, 6.6), bb), { yaw: 58, pitch: .12, key: .42 }); },
  row_renegade: () => { const A0 = up({ b: 'db', x: 1.8 }), B = { ...A0, l: ik([2.1, 6.6, -1.9], [.3, 1, -1], FR) }; return pp(A0, B, stands('db', 1.8), { yaw: -55, pitch: .14, key: .42 }); },
  row_cable: () => seatRow(), row_cable_wide: () => seatRow({ kind: 'bar', w: 3.4, g: IN, e: [1, .05, -.8], y1: 3.3 }), row_cable_one: () => ({ ...seatRow({ kind: 'one', w: .9 }), yaw: -56 }), row_band: () => seatRow({ band: true, w: .8 }), row_m: () => machineRow([2, -1.3, 5.6], [2.3, -1.9, .9], [.4, -.4, -1], [0, 1, 0], { pivot: [2.6, 15, 6.5] }), row_m_chest: () => machineRow([2.6, -2.6, 5.1], [2.8, -1.4, .7], [1, .1, -.7], [-1, .1, 0], { lean: 20, pivot: [3.2, .6, 5] }), row_m_high: () => machineRow([2.3, 3.6, 4.6], [2.7, -.6, 1.2], [1, -.8, -.4], [-.9, .3, 0], { pivot: [2.8, 15, 7.5] })
};
export { barbell, disc, HIPS, mine, OUT, rope };
