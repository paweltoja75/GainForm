import { add, type V3 } from '../../body3d/math';
import { band, plinth, wall } from '../gear';
import { arms, BK, cos, cycle, DN, F, fk, foot, FR, hold, ik, IN, lk, mir, OUT, pp, seq, sin, toes, UP, type Motion } from '../kit';
import type { Arm, Body, Frame, Leg } from '../solve';
import { palm } from './floor';
import { HIPS, post, supine } from './legs';
import { HIP, type Made } from './press';

// Nadgarstki, biodra i kolana: rozgrzewka i rozciąganie. Ćwiczona jest lewa strona.
const hands = (b: Body): [V3, number][] => [[b.head, 1.5], [b.l.at, 1.7], [b.r.at, 1.7], [b.l.elbow, .9], [b.r.elbow, .9]];
const oneHand = (b: Body): [V3, number][] => [[b.head, 1.2], [b.l.at, 1.9], [b.l.elbow, 1], [b.l.sh, 1]];
const V: Partial<Motion> = { yaw: 40, pitch: .14, see: hands };
/** Wyprostowana ręka z odgiętą dłonią, druga dłoń dociąga. d = dokąd wskazują palce. */
const pull = (d: 1 | -1): Motion => {
  const f = (k: number): Frame => { const h: V3 = [.9, 13, d > 0 ? 4.6 : 5]; return F({ l: ik(h, [.4, -1, 0], IN, { f: [0, d, -.12 - .3 * k], fist: .04 }), r: ik([d > 0 ? .5 : .2, 13 + d * .55, h[2] + (d > 0 ? 1.05 : .5) - .2 * k], [-1, -.5, .1], UP, { f: [1, 0, .05], fist: .25 }) }); };
  return hold(f(0), [], { b: f(1), ...V, yaw: -52 });
};
const flat: V3 = [0, 0, 0], hook: V3 = [0, 96, 66], fist: V3 = [78, 96, 66];
/** Stanie na prawej nodze, lewa wolna. */
const onR = (ll: Leg, o: Partial<Frame> = {}): Frame => F({ p: [.6, 9.72, 0], ...arms(HIPS), ll, rl: mir(foot(.35, 0, 4)), ...o });
const reach: Arm = mir(fk([1, -.3, .15], FR, 12, FR, { fist: .1 }));

export const CARE: Record<string, Made> = {
  wrist_circles: () => cycle(t => { const q = t * 360; return F({ ...arms(fk([.2, -1, .15], [-.1, .15, 1], 95, [-.5, 1, 0], { f: [.6 * cos(q), .15 + .6 * sin(q), 1], fist: .85 })) }); }, [], { ...V, yaw: 30, dur: 2.2, key: .2 }),
  wrist_flexor_stretch: () => pull(1),
  wrist_extensor_stretch: () => pull(-1),
  wrist_prayer_stretch: () => { const f = (y: number): Frame => F({ hd: [8, 0, 0], ...arms(ik([.2, y, 3], [1, y < 12.8 ? .35 : -.5, -.1], BK, { f: UP, fist: .02 })) }); return pp(f(13.5), f(12), [], { ...V, dur: 4, key: .46, yaw: 24 }); },
  tendon_glide: () => { const f = (c: V3): Frame => F({ l: fk([.2, -1, .15], [-.1, 1, .45], 125, BK, { curl: c, fist: c === fist ? .6 : .05 }), r: HIP }); return seq([[0, f(flat)], [.5, f(flat)], [1.2, f(hook)], [1.8, f(hook)], [2.5, f(flat)], [2.9, f(flat)], [3.6, f(fist)], [4.2, f(fist)], [4.9, f(flat)]], [], { yaw: -50, pitch: .14, key: .32, see: oneHand }); },
  median_glide: () => { const f = (c: V3, d: V3, g: V3): Frame => F({ l: fk([.25, -1, .15], [.1, .25, 1], 100, g, { curl: c, f: d, fist: c === fist ? .6 : 0 }), r: HIP }), D: V3 = [.1, .15, 1], A = f(fist, D, IN), B = f(flat, D, IN), C = f(flat, [.1, .9, .7], IN), E = f(flat, [.3, -.8, .7], OUT); return seq([[0, A], [.5, A], [1.3, B], [1.6, B], [2.4, C], [2.8, C], [3.3, B], [4.2, E], [4.8, E]], [], { back: true, yaw: -48, pitch: .14, key: .26, see: oneHand }); },
  hip_circles: () => seq([[0, onR(lk([.02, -1, .1], BK, 25, 20))], [.9, onR(lk([.05, .02, 1], DN, 92, 10))], [1.8, onR(lk([1, -.1, .2], DN, 88, 10))], [2.5, onR(lk([.35, -1, -.2], BK, 55, 20))], [3, onR(lk([.02, -1, .1], BK, 25, 20))]], [], { yaw: 12, key: .6 }),
  leg_swing: () => pp(onR(lk([.03, -.85, -.5], BK, 22, 25), { rot: [5, 0, 0], r: reach }), onR(lk([.03, -.62, .8], BK, 8, 5), { rot: [-2, 0, 0], r: reach }), [], { yaw: 62, key: .42, dur: 1.9 }),
  hip_9090: () => { const f = (s: number): Frame => { const l: Leg = { a: [2.5, .8, 3.9], k: s > 0 ? [1, .12, -.1] : s < 0 ? [-1, .3, .5] : [.2, 1, 0], t: [.25, s ? .1 : 0, 1] }, r: Leg = { a: [-2.5, .8, 3.9], k: s < 0 ? [-1, .12, -.1] : s > 0 ? [1, .3, .5] : [-.2, 1, 0], t: [-.25, s ? .1 : 0, 1] }; return F({ p: [0, 1.15, 0], rot: [-26, 0, 0], hd: [14, 0, 0], ...arms(palm(2.2, -3, [.4, .2, -1], 'flat', { f: [.4, 0, -1], g: OUT })), ll: l, rl: r }); }; return seq([[0, f(0)], [.9, f(1)], [1.4, f(1)], [2.3, f(0)], [3.2, f(-1)], [3.7, f(-1)], [4.6, f(0)]], [], { yaw: 28, pitch: .3, key: .26 }); },
  hip_figure4: () => { const f = (z: number): Frame => supine({ hd: [14, 0, 0], ...arms(ik([.1, 3.7, .3 - z], [1, -.2, -.3], UP, { f: [-1, .1, .4], fist: .3 }), ik([-1.9, 3.7, .3 - z], [-1, -.2, -.3], UP, { f: [1, .1, .4], fist: .3 })), ll: { a: [-1.3, 5.5 - z * .1, 1.1 - z], k: [1, .1, -.3], t: [-.5, .7, .5] }, rl: lk([-.03, .97, .16 - z * .23], FR, 92, -5) }); return hold(f(0), [], { b: f(.8), yaw: 52, pitch: .24, key: .5 }); },
  hip_flexor_standing: () => { const f = (z: number): Frame => F({ p: [0, 8.95 - z * .1, z], rot: [-3, 0, 0], ...arms(HIPS), ll: toes(.95, -3, 38, 0, [.05, -.2, 1]), rl: mir(foot(1, 2.8, 4, 0, [.05, .2, 1])) }); return hold(f(-.3), [], { b: f(.7), yaw: -64, key: .5 }); },
  quad_stretch_standing: () => { const f = (x: number): Frame => onR(lk([.02, -1, -.06], BK, x, 50), { r: reach, l: ik([1.6, 8.8, -2.55], [.5, .1, -1], IN, { fist: .7 }) }); return hold(f(138), [], { b: f(142), yaw: 74 }); },
  hamstring_stretch: () => { const f = (x: number): Frame => F({ p: [0, 9.6, -.8], rot: [x, 0, 0], hd: [-x * .4, 0, 0], ...arms(HIPS), ll: { a: [.9, 4.1, 5.6], k: [.05, 1, .2], t: [.05, 1, .25] }, rl: mir(foot(.95, -.5, 6)) }); return hold(f(22), [plinth(.9, 5.7, 3.1, 1.9, 1.5)], { b: f(38), yaw: 64, key: .5 }); },
  calf_stretch_wall: () => { const f = (k: number): Frame => F({ p: [0, 8.75, .2 + .5 * k], rot: [14, 0, 0], hd: [-8, 0, 0], ...arms(ik([1.8, 13, 5.1], [.8, -1, -.3], IN, { f: UP, fist: .02 })), ll: foot(.95, -3.6, 2, 0, [.02, 0, 1]), rl: mir(foot(.95, 2.3, 2, 0, [.05, 0, 1])) }); return hold(f(0), [wall(5.5)], { b: f(1), yaw: -66 }); },
  knee_ext_band: () => { const f = (k: number): Frame => F({ p: [0, 9.66, 0], ...arms(HIPS), ll: k ? foot(1, 0, 4) : toes(1, -.7, 55, 0, [.05, 0, 1]), rl: mir(foot(1, 0, 4)) }); return pp(f(0), f(1), b => [...post(1, 8, 9), band(add(b.ll.knee, [-.55, 0, -.45]), [1, 4.6, 8]), band(add(b.ll.knee, [.55, 0, -.45]), [1, 4.6, 8]), band(add(b.ll.knee, [-.55, 0, -.5]), add(b.ll.knee, [.55, 0, -.5]))], { yaw: 58, key: .0, dur: 2.6 }); }
};
