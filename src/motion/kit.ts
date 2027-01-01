import { add, mul, norm, sub, type V3 } from '../body3d/math';
import type { Solid } from './gear';
import { blend, type Arm, type Body, type Frame, type Leg } from './solve';

// Klocki do opisywania ruchów. Patrz opis układu w solve.ts.
export interface Motion {
  at: (t: number) => Frame;                     // klatka w fazie 0–1 (ruch w pętli)
  gear: (b: Body, t: number) => Solid[];
  yaw: number; pitch: number;                   // skąd patrzy kamera: 0 = z przodu, 90 = z boku, 180 = z tyłu
  dur: number; key: number;                     // długość pętli w sekundach i faza na miniaturkę
  zoom?: number; bare?: boolean;
  see?: (b: Body) => [V3, number][];            // zbliżenie: kadr obejmuje tylko te punkty (środek, promień)
}
export type GearSrc = Motion['gear'] | Solid[];
const fn = (g: GearSrc): Motion['gear'] => typeof g === 'function' ? g : () => g;
type Opt = Partial<Omit<Motion, 'at'>>;
const rad = Math.PI / 180;
export const sin = (d: number) => Math.sin(d * rad), cos = (d: number) => Math.cos(d * rad);
export const sm = (t: number) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
export const mx = (v: V3): V3 => [-v[0], v[1], v[2]];
export const mir = <X extends Arm | Leg>(a: X): X => { if (a.mix) return { ...a, mix: [mir(a.mix[0]), mir(a.mix[1]), a.mix[2]] } as X; const o = { ...a } as Record<string, unknown>; for (const k in o) if (Array.isArray(o[k])) o[k] = mx(o[k] as V3); return o as unknown as X; };
export const arms = (l: Arm, r: Arm = mir(l)) => ({ l, r });
export const legs = (ll: Leg, rl: Leg = mir(ll)) => ({ ll, rl });

/** Cała stopa na podłożu o wysokości y. */
export const foot = (x: number, z = 0, yaw = 12, y = 0, k: V3 = [.28, 0, 1]): Leg => ({ a: [x, y + .99, z], k, t: [sin(yaw), 0, cos(yaw)], tb: 0 });
/** Oparcie na palcach: punkt podparcia i kąt uniesienia pięty. */
export const toes = (x: number, z: number, up: number, y = 0, k: V3 = [.1, 0, 1], dir = 1): Leg => ({ a: [x, y + .35 + .64 * cos(up) + 1.28 * sin(up), z + dir * (.64 * sin(up) - 1.28 * cos(up))], k, t: [0, -sin(up), dir * cos(up)], tb: up });
/** Ręka kierunkiem: ramię u, zgięcie x stopni w stronę b, kciuk g. */
export const fk = (u: V3, b: V3, x: number, g: V3, o: Partial<Arm> = {}): Arm => ({ u, b, x, g, ...o });
/** Ręka do celu h z łokciem w stronę e. */
export const ik = (h: V3, e: V3, g: V3, o: Partial<Arm> = {}): Arm => ({ h, e, g, ...o });
export const lk = (u: V3, b: V3, x: number, pt = 0): Leg => ({ u, b, x, pt });
export const IN: V3 = [-1, 0, 0], OUT: V3 = [1, 0, 0], UP: V3 = [0, 1, 0], DN: V3 = [0, -1, 0], FR: V3 = [0, 0, 1], BK: V3 = [0, 0, -1];

/** Ręce luźno wzdłuż tułowia, kciuki w przód. */
export const sides = (out = .22, x = 12): Arm => fk([out, -1, 0], FR, x, FR, { fist: .5 });
export const F = (o: Partial<Frame> = {}): Frame => ({ p: [0, 9.72, 0], rot: [0, 0, 0], sp: [0, 0, 0], ch: [0, 0, 0], hd: [0, 0, 0], ...arms(sides()), ...legs(foot(1.5)), ...o });
/** Pozycja stojąca w przysiadzie: d = o ile biodra niżej, back = cofnięte biodra, lean = pochylenie tułowia. */
export const squatting = (d: number, back: number, lean: number): Pick<Frame, 'p' | 'rot' | 'hd'> => ({ p: [0, 9.72 - d, -back], rot: [lean, 0, 0], hd: [-lean * .45, 0, 0] });
/** Proste ciało przodem do ziemi: od kostek w stronę głowy (+z), a = uniesienie tułowia w stopniach. */
export const prone = (ank: V3, a: number): Pick<Frame, 'p' | 'rot'> => ({ p: [0, ank[1] + 8.7 * sin(a), ank[2] + 8.7 * cos(a)], rot: [90 - a, 0, 0] });
/** Punkt barków dla tułowia o danym pochyleniu. */
export const shoulders = (p: V3, lean: number): V3 => add(p, [0, 4.6 * cos(lean), 4.6 * sin(lean)]);

/** Ruch tam i z powrotem między a i b, z krótkim zatrzymaniem na końcach. */
export function pp(a: Frame, b: Frame, gear: GearSrc = [], o: Opt & { up?: number } = {}): Motion {
  const up = o.up ?? .42, h = .06;
  const at = (t: number) => blend(a, b, t < up ? sm(t / up) : t < up + h ? 1 : t < 1 - h ? 1 - sm((t - up - h) / (1 - h - up - h)) : 0);
  return { at, gear: fn(gear), yaw: 50, pitch: .12, dur: 2.8, key: up + h / 2, ...o };
}
/** Ciąg klatek [czas, klatka]; loop = ostatnia przechodzi w pierwszą, a bez niego ruch wraca tą samą drogą. */
export function seq(ks: [number, Frame][], gear: GearSrc = [], o: Opt & { back?: boolean } = {}): Motion {
  let all = ks; if (o.back) { const T = ks[ks.length - 1][0]; all = [...ks, ...ks.slice(0, -1).reverse().map(([t, f]) => [2 * T + .25 - t, f] as [number, Frame])]; }
  const T = all[all.length - 1][0];
  const at = (t: number) => { const x = t * T; let i = 0; while (i < all.length - 2 && x >= all[i + 1][0]) i++; const [t0, f0] = all[i], [t1, f1] = all[i + 1]; return blend(f0, f1, sm((x - t0) / (t1 - t0 || 1))); };
  return { at, gear: fn(gear), yaw: 50, pitch: .12, dur: T, key: .5, ...o };
}
/** Trzymanie pozycji: lekki ruch między a i b. */
export const hold = (a: Frame, gear: GearSrc = [], o: Opt & { b?: Frame } = {}): Motion => { const { b, ...m } = o; return { at: t => blend(a, b || { ...a, ch: add(a.ch, [1.2, 0, 0]), hd: add(a.hd, [-1, 0, 0]) }, .5 - .5 * Math.cos(t * 2 * Math.PI)), gear: fn(gear), yaw: 50, pitch: .12, dur: 3.4, key: 0, ...m }; };
/** Ruch cykliczny (chód, bieg, pedałowanie): klatka jako funkcja fazy. */
export const cycle = (at: (t: number) => Frame, gear: GearSrc = [], o: Opt = {}): Motion => ({ at, gear: fn(gear), yaw: 60, pitch: .1, dur: 1.1, key: .1, ...o });
export const join = (...g: (Motion['gear'] | Solid[])[]): Motion['gear'] => (b, t) => g.flatMap(x => typeof x === 'function' ? x(b, t) : x);
export const between = (b: Body): V3 => mul(add(b.l.at, b.r.at), .5);
export const barDir = (b: Body): V3 => norm(sub(b.l.at, b.r.at));

export type Shape = 'full' | 'tuck' | 'adv' | 'half' | 'straddle' | 'one' | 'hang' | 'l' | 'lstr' | 'ltuck' | 'v';
/** Ułożenie nóg względem ciała: D = kierunek od bioder do stóp przy prostym ciele, Q = kierunek przodu ciała. */
export function shape(s: Shape, D: V3, Q: V3): { ll: Leg; rl: Leg } {
  const c = (a: number, b: number, x = 0): V3 => norm(add([x, 0, 0], add(mul(D, a), mul(Q, b)))), B: V3 = mul(Q, -1);
  const full = lk(c(1, .02, .05), B, 3, 60), tuck = lk(c(-.45, .9, .12), D, 138, 50);
  switch (s) {
    case 'full': return legs(full);
    case 'tuck': return legs(tuck);
    case 'adv': return legs(lk(c(.1, 1, .12), D, 115, 50));
    case 'half': return legs(lk(c(1, .05, .12), B, 88, 50));
    case 'straddle': return legs(lk(c(.72, .05, .7), B, 2, 60));
    case 'one': return legs(full, mir(tuck));
    case 'hang': return legs(lk(c(1, .06, .06), B, 12, 55));
    case 'l': return legs(lk(c(.02, 1, .05), D, 2, 60));
    case 'lstr': return legs(lk(c(.02, .8, .65), D, 2, 60));
    case 'ltuck': return legs(lk(c(-.1, 1, .1), D, 120, 50));
    case 'v': return legs(lk(c(-.75, .68, .05), D, 2, 60));
  }
}
export const HANG = (s: Shape = 'hang') => shape(s, DN, FR);
/** Chód w miejscu: stopy idą po ziemi do tyłu i wracają w powietrzu. */
export function gait(t: number, o: { s?: number; lift?: number; x?: number; heel?: number; k?: V3 } = {}): { ll: Leg; rl: Leg; bob: number } {
  const s = o.s ?? 2.4, lift = o.lift ?? .9, heel = o.heel ?? 35, one = (q: number): Leg => {
    const st = q < .55, z = st ? s - 2 * s * (q / .55) : -s + 2 * s * sm((q - .55) / .45), y = st ? 0 : Math.sin((q - .55) / .45 * Math.PI) * lift, up = st ? Math.max(0, (q - .38) / .17) * heel : heel * (1 - sm((q - .55) / .35)) - 14 * sm((q - .8) / .2);
    return { a: [o.x ?? .9, .99 + y + Math.max(0, sin(up)) * 1.28, z + (up > 0 ? .64 * sin(up) : 0)], k: o.k ?? [.06, 0, 1], t: [.1, -sin(up), cos(up)], tb: st ? Math.max(0, up) : 0 };
  };
  return { ll: one(t % 1), rl: mir(one((t + .5) % 1)), bob: -Math.abs(Math.cos(t * 2 * Math.PI)) * .1 * s };
}
export const swing = (t: number, amp: number, x: number, out = .2): { l: Arm; r: Arm } => { const k = Math.cos(t * 2 * Math.PI), one = (q: number): Arm => fk([out, -1, q * amp], FR, x, [-.2, .4, 1], { fist: .8 }); return { l: one(-k), r: mir(one(k)) }; };
/** Kierunki ciała obróconego w przód o x stopni: D = do stóp, Q = przód, U = do głowy. */
export const dirs = (x: number): { D: V3; Q: V3; U: V3 } => ({ D: [0, -cos(x), -sin(x)], Q: [0, -sin(x), cos(x)], U: [0, cos(x), sin(x)] });
