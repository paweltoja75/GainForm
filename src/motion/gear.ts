import { add, cross, mix3, mul, norm, sub, type V3 } from '../body3d/math';

// Sprzęt: proste bryły składane w sztangi, ławki, wyciągi i maszyny.
export type Tint = 'steel' | 'plate' | 'pad' | 'frame' | 'rubber' | 'wood' | 'wall' | 'hot';
export interface Solid { k: 'cyl' | 'box' | 'sph' | 'tor'; o: V3; x: V3; y: V3; z: V3; c: Tint; bg?: boolean; side?: number } // bg = tło: nie liczy się do kadru
export type Gear = Solid[];
const V = (a: V3, k: number) => mul(norm(a), k);
const side = (d: V3): V3 => Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];

export const cyl = (a: V3, b: V3, r: number, c: Tint = 'steel', bg = false): Solid => { const d = sub(b, a), x = norm(cross(side(norm(d)), d)), z = norm(cross(x, d)); return { k: 'cyl', o: mix3(a, b, .5), x: mul(x, r), y: mul(d, .5), z: mul(z, r), c, bg }; };
export const sph = (o: V3, r: number, c: Tint = 'plate'): Solid => ({ k: 'sph', o, x: [r, 0, 0], y: [0, r, 0], z: [0, 0, r], c });
export const tor = (o: V3, ax: V3, r: number, c: Tint = 'steel'): Solid => { const y = norm(ax), x = norm(cross(side(y), y)), z = cross(x, y); return { k: 'tor', o, x: mul(x, r), y: mul(y, r), z: mul(z, r), c }; };
/** Pudełko: środek, oś długa i oś „góra”, połowy wymiarów (szerokość, wysokość, długość). */
export const box = (o: V3, w: number, h: number, l: number, along: V3 = [0, 0, 1], up: V3 = [0, 1, 0], c: Tint = 'pad', bg = false): Solid => { const z = norm(along), x = norm(cross(up, z)), y = cross(z, x); return { k: 'box', o, x: mul(x, w), y: mul(y, h), z: mul(z, l), c, bg }; };
/** Poduszka między dwoma punktami. */
export const pad = (a: V3, b: V3, w: number, h: number, up: V3, c: Tint = 'pad', bg = false) => box(mix3(a, b, .5), w, h, Math.hypot(...sub(b, a)) / 2, sub(b, a), up, c, bg);

export function barbell(at: V3, ax: V3 = [1, 0, 0], o: { half?: number; r?: number; plates?: number; w?: number } = {}): Gear {
  const u = norm(ax), h = o.half ?? 8.2, r = o.r ?? 2.1, p = (k: number) => add(at, mul(u, k)), g: Gear = [cyl(p(-h), p(h), .15)];
  for (const s of [-1, 1]) for (let i = 0; i < (o.plates ?? 1); i++) { const q = s * ((o.w ?? 5.9) + i * .55); g.push(cyl(p(q - .2), p(q + .2), r * (i ? .8 : 1), 'plate'), cyl(p(q - .24), p(q + .24), r * .28, 'steel')); }
  return g;
}
export function ezbar(at: V3, ax: V3, up: V3): Gear {
  const u = norm(ax), n = norm(up), p = (x: number, y: number) => add(add(at, mul(u, x)), mul(n, y)), pts = [p(-5, 0), p(-2.5, 0), p(-1.6, .35), p(-.8, -.25), p(0, .1), p(.8, -.25), p(1.6, .35), p(2.5, 0), p(5, 0)];
  return [...pts.slice(1).map((q, i) => cyl(pts[i], q, .15)), ...[-1, 1].flatMap(s => [cyl(p(s * 3.7, 0), p(s * 4.1, 0), 1.5, 'plate')])];
}
export function dumbbell(at: V3, ax: V3, s = 1): Gear {
  const u = norm(ax), p = (k: number) => add(at, mul(u, k * s));
  return [cyl(p(-.75), p(.75), .15 * s), ...[-1, 1].flatMap(k => [cyl(p(k * .7), p(k * 1.1), .78 * s, 'plate'), cyl(p(k * 1.1), p(k * 1.4), .6 * s, 'plate')])];
}
/** Kettlebell: uchwyt w punkcie at wzdłuż ax, kula w stronę down. */
export function kettlebell(at: V3, ax: V3, down: V3): Gear { const d = norm(down), n = norm(cross(ax, d)); return [tor(add(at, mul(d, .55)), n, .78, 'steel'), sph(add(at, mul(d, 1.75)), 1.1, 'plate')]; }
export const disc = (at: V3, ax: V3, r = 2, c: Tint = 'plate'): Gear => { const u = V(ax, .22); return [cyl(sub(at, u), add(at, u), r, c), cyl(sub(at, mul(u, 1.15)), add(at, mul(u, 1.15)), r * .25, 'steel')]; };
/** Lina z punktu a do b jako łuk o zwisie s. */
export function rope(a: V3, b: V3, sag = 0, r = .1, c: Tint = 'rubber', n = 6): Gear { const g: Gear = []; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = mix3(a, b, t); q[1] -= sag * 4 * t * (1 - t); g.push(cyl(p, q, r, c)); p = q; } return g; }
export const line = (a: V3, b: V3, r = .09, c: Tint = 'steel') => cyl(a, b, r, c);

/** Ławka: środek siedziska na wysokości y, oparcie pod kątem inc w stronę −z. */
export function bench(o: { y?: number; inc?: number; seat?: number; back?: number; z?: number; x?: number } = {}): Gear {
  const y = o.y ?? 4, q = (o.inc ?? 0) * Math.PI / 180, z = o.z ?? 0, x = o.x ?? 0, seat = o.seat ?? 3, back = o.back ?? 7, e: V3 = [x, y + Math.sin(q) * back, z - Math.cos(q) * back];
  const g: Gear = [pad([x, y - .3, z + .05], [x, y - .3, z + seat], 1.45, .3, [0, 1, 0]), pad([x, y - .3 * Math.cos(q), z - .1], e, 1.45, .3, [0, Math.cos(q), Math.sin(q)])];
  const fy = y - .6; g.push(cyl([x, fy, z + seat * .7], [x, .2, z + seat * .7], .2, 'frame'), cyl([x - 1.3, .2, z + seat * .7], [x + 1.3, .2, z + seat * .7], .2, 'frame'));
  const bz = z - Math.max(1.5, Math.cos(q) * back * .75), by = y + Math.tan(Math.min(q, 1.2)) * (z - bz) - .6; g.push(cyl([x, q > 1.2 ? y : by, q > 1.2 ? z - .6 : bz], [x, .2, bz], .2, 'frame'), cyl([x - 1.3, .2, bz], [x + 1.3, .2, bz], .2, 'frame'), cyl([x, .35, bz], [x, .35, z + seat * .7], .18, 'frame'));
  return g;
}
export const plinth = (x: number, z: number, h: number, w = 2.6, l = 2.6, c: Tint = 'wood'): Solid => box([x, h / 2, z], w, h / 2, l, [0, 0, 1], [0, 1, 0], c);
/** Drążek na słupkach. */
export const highbar = (y: number, z = 0, half = 6, posts = true): Gear => [cyl([-half, y, z], [half, y, z], .17), ...(posts ? [-1, 1].map(s => ({ ...cyl([s * half, 0, z], [s * half, y + .2, z], .24, 'frame', true), side: s })) : [])];
/** Poręcze wzdłuż z. */
export const pbars = (y: number, w = 2.6, len = 5, z = 0): Gear => [-1, 1].flatMap(s => [cyl([s * w, y, z - len], [s * w, y, z + len], .2), cyl([s * w, 0, z - len * .8], [s * w, y, z - len * .8], .17, 'frame'), cyl([s * w, 0, z + len * .8], [s * w, y, z + len * .8], .17, 'frame')]);
export const parallette = (x: number, z: number, y = 1.5, l = 1.9): Gear => [cyl([x, y, z - l], [x, y, z + l], .18), ...[-1, 1].flatMap(s => [cyl([x, .15, z + s * l * .8], [x, y, z + s * l * .8], .14, 'frame'), cyl([x - .8, .15, z + s * l * .8], [x + .8, .15, z + s * l * .8], .14, 'frame')])];
/** Kółko gimnastyczne z taśmą do punktu nad nim. */
export const ring = (at: V3, ax: V3, top: V3): Gear => { const u = norm(sub(top, at)), c = add(at, mul(u, .95)); return [tor(c, cross(ax, u), .95, 'wood'), cyl(add(c, mul(u, .95)), add(c, mul(u, 3)), .1, 'rubber'), cyl(add(c, mul(u, 3)), top, .1, 'rubber', true)]; };
/** Słup wyciągu z krążkiem na wysokości y. */
export const tower = (x: number, z: number, y: number, h = 22, dx = 0, dz = 1): Gear => [box([x - dx * .9, h / 2, z - dz * .9], .55, h / 2, .55, [0, 0, 1], [0, 1, 0], 'frame', true), box([x - dx * 1.9, 3.2, z - dz * 1.9], .9, 3.2, .7, [dx, 0, dz], [0, 1, 0], 'plate', true), cyl(add([x, y, z], [-.18 * dz, 0, .18 * dx]), add([x, y, z], [.18 * dz, 0, -.18 * dx]), .5, 'plate', true)];
export const wall = (z: number, h = 19, x0 = -5.5, x1 = 5.5): Solid => box([(x0 + x1) / 2, h / 2, z], (x1 - x0) / 2, h / 2, .2, [0, 0, 1], [0, 1, 0], 'wall', true);
export const band = (a: V3, b: V3): Solid => cyl(a, b, .16, 'hot');
