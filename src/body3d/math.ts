export type V3 = [number, number, number];
/** Macierz 3×3 zapisana wierszami. */
export type M3 = [number, number, number, number, number, number, number, number, number];
export const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const mm = (a: M3, b: M3): M3 => {
  const o = [] as number[];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]);
  return o as M3;
};
export const mv = (m: M3, v: V3): V3 => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export const rot = (axis: V3, deg: number): M3 => {
  const [x, y, z] = norm(axis), a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
};
/** Obrót: pochylenie do przodu (x), skręt w lewo (y), przechył na bok (z), w stopniach. */
export const euler = (x: number, y: number, z: number): M3 => mm(rot([0, 1, 0], y), mm(rot([1, 0, 0], x), rot([0, 0, 1], z)));
/** Najkrótszy obrót z kierunku a na b. */
export const fromTo = (a: V3, b: V3): M3 => {
  const c = cross(a, b), s = Math.hypot(...c), d = dot(a, b);
  return s < 1e-6 ? I3 : rot(c, Math.atan2(s, d) * 180 / Math.PI);
};
/** Obrót przenoszący parę kierunków (a, b) na (c, d): pierwszy dokładnie, drugi wyznacza płaszczyznę zgięcia. */
export const align = (a: V3, b: V3, c: V3, d: V3): M3 => {
  const f = (p: V3, q: V3) => { const x = norm(p), z = norm(cross(p, q)); return [x, cross(z, x), z]; };
  const A = f(a, b), B = f(c, d), o = [] as number[];
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) o.push(B[0][r] * A[0][k] + B[1][r] * A[1][k] + B[2][r] * A[2][k]);
  return o as M3;
};
